import { getPricingForProvider } from '../payments/provider.js';
import { initializeIyzicoCheckout, retrieveIyzicoCheckout, verifyIyzicoHppSignature } from '../payments/iyzico.js';
import { readLimitedText } from '../security/body.js';
import { randomTokenBase64Url } from '../security/crypto.js';
import { SECURITY_HEADERS, jsonResponse } from '../security/headers.js';
import { getClientIp } from '../security/rateLimit.js';

const TOKEN_RE = /^[A-Za-z0-9_-]{8,200}$/;

const appBase = (request, env) => (env?.APP_URL || new URL(request.url).origin).replace(/\/+$/, '');

function redirectTo(location) {
  return new Response(null, { status: 303, headers: { Location: location, 'Cache-Control': 'no-store', ...SECURITY_HEADERS } });
}

export async function startIyzicoCheckout(request, ctx, bouquet) {
  const { amountMinor, currency } = getPricingForProvider('iyzico', bouquet);
  if (!amountMinor) return jsonResponse({ error: 'invalid_bouquet' }, { status: 400 });
  const base = appBase(request, ctx.env);
  const ip = getClientIp(request);
  const { token, paymentPageUrl } = await initializeIyzicoCheckout(ctx.env, {
    user: ctx.user,
    bouquet,
    amountMinor,
    conversationId: `${ctx.user.id}:${bouquet.id}:${randomTokenBase64Url(8)}`,
    callbackUrl: `${base}/api/payments/iyzico/callback`,
    clientIp: ip === '127.0.0.1' ? '' : ip,
    paymentFetch: ctx.paymentFetch || fetch
  });
  await ctx.repo.createPendingCheckout({
    userId: ctx.user.id, provider: 'iyzico', checkoutId: token, bouquetId: bouquet.id, amountMinor, currency
  });
  return jsonResponse({ checkoutId: token, checkoutUrl: paymentPageUrl, provider: 'iyzico', amountMinor, currency, bouquetId: bouquet.id }, { status: 201 });
}

/**
 * Settles one checkout token against iyzico's retrieve API.
 * Returns { state: 'paid' | 'failed' | 'pending' | 'unknown', bouquetId }.
 * Throws when iyzico cannot be reached, so callers can let iyzico retry.
 */
export async function finalizeIyzicoToken(token, ctx) {
  if (!TOKEN_RE.test(String(token || ''))) return { state: 'unknown', bouquetId: '' };
  const payment = await ctx.repo.getPaymentByCheckoutId('iyzico', token);
  if (!payment) return { state: 'unknown', bouquetId: '' };
  if (payment.status === 'failed' || payment.status === 'refunded') {
    return { state: 'failed', bouquetId: payment.bouquet_id };
  }

  if (payment.status !== 'paid') {
    const result = await retrieveIyzicoCheckout(ctx.env, {
      token, conversationId: payment.id, paymentFetch: ctx.paymentFetch || fetch
    });
    const matches = result.token === token
      && result.basketId === payment.bouquet_id
      && result.currency === payment.currency
      && result.paidMinor !== null
      && result.paidMinor >= payment.amount_minor;
    if (result.state === 'paid' && !matches) {
      // Charged but not matching what we sold: never unlock, keep for manual review.
      console.error('iyzico payment mismatch for checkout', payment.id);
      return { state: 'pending', bouquetId: payment.bouquet_id };
    }
    if (result.state === 'pending') return { state: 'pending', bouquetId: payment.bouquet_id };
    if (result.state === 'failed') {
      await ctx.repo.setPaymentStatus(payment.id, 'failed');
      return { state: 'failed', bouquetId: payment.bouquet_id };
    }
    await ctx.repo.setPaymentStatus(payment.id, 'paid');
  }

  await ctx.repo.grantEntitlement({
    userId: payment.user_id, bouquetId: payment.bouquet_id, source: 'purchase', paymentId: payment.id
  });
  return { state: 'paid', bouquetId: payment.bouquet_id };
}

/** iyzico redirects the buyer's browser here with a form POST carrying `token`. */
export async function handleIyzicoCallback(request, ctx) {
  const base = appBase(request, ctx.env);
  let token = '';
  if (request.method.toUpperCase() === 'POST') {
    const { text = '', tooLarge } = await readLimitedText(request, 8 * 1024);
    if (!tooLarge) token = new URLSearchParams(text).get('token') || '';
  } else {
    token = ctx.url.searchParams.get('token') || '';
  }

  let outcome;
  try {
    outcome = await finalizeIyzicoToken(token, ctx);
  } catch (err) {
    console.error('iyzico callback verification error:', err?.message || err);
    outcome = { state: 'pending', bouquetId: '' };
  }
  if (outcome.state === 'paid') {
    return redirectTo(`${base}/hesabim?checkout_success=1&bouquet=${encodeURIComponent(outcome.bouquetId)}`);
  }
  if (outcome.state === 'pending') return redirectTo(`${base}/hesabim?checkout_pending=1`);
  return redirectTo(`${base}/hesabim?checkout_failed=1`);
}

/** Server-to-server notification. Only used as a trigger to re-check the token. */
export async function handleIyzicoWebhook(request, rawBody, ctx) {
  const secret = String(ctx.env?.PAYMENT_SECRET_KEY || '');
  if (!secret) return jsonResponse({ error: 'webhook_not_configured' }, { status: 503 });
  let payload;
  try { payload = JSON.parse(rawBody); } catch { return jsonResponse({ error: 'invalid_json' }, { status: 400 }); }

  const ok = await verifyIyzicoHppSignature(rawBody, payload, request.headers.get('x-iyz-signature-v3'), secret);
  if (!ok) return jsonResponse({ error: 'invalid_webhook_signature' }, { status: 401 });
  if (!payload?.token) return jsonResponse({ ok: true, ignored: 'no_checkout_token' });

  try {
    const outcome = await finalizeIyzicoToken(String(payload.token), ctx);
    return jsonResponse({ ok: true, state: outcome.state });
  } catch (err) {
    console.error('iyzico webhook verification error:', err?.message || err);
    return jsonResponse({ error: 'verification_unavailable' }, { status: 502 });
  }
}
