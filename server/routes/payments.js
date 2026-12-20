import { z } from 'zod';
import { getBouquetById } from '../../shared/catalog.js';
import { createPaymentAdapter, getPricingForProvider, isMockPaymentsEnabled } from '../payments/provider.js';
import { readLimitedText } from '../security/body.js';
import { handleIyzicoWebhook, startIyzicoCheckout } from './iyzico.js';
import { randomTokenBase64Url } from '../security/crypto.js';
import { jsonResponse } from '../security/headers.js';
import { sanitizeReturnTo } from '../security/oauth.js';

const MAX_BODY_BYTES = 64 * 1024;

const checkoutRequestSchema = z.object({
  bouquetId: z.string().trim().min(1).max(80),
  returnTo: z.string().max(200).optional()
});

const mockCompleteSchema = z.object({
  bouquetId: z.string().trim().min(1).max(80),
  checkoutId: z.string().trim().max(120).optional()
});

async function readRawBody(request) {
  const { text, tooLarge } = await readLimitedText(request, MAX_BODY_BYTES);
  if (tooLarge) return { errorResponse: jsonResponse({ error: 'payload_too_large' }, { status: 413 }) };
  return { text };
}

function getAdapter(ctx) {
  return createPaymentAdapter(ctx.env, { paymentFetch: ctx.paymentFetch || fetch });
}

export async function handleGetPaymentConfig(_request, ctx) {
  const adapter = getAdapter(ctx);
  return jsonResponse({
    configured: adapter.isConfigured,
    provider: adapter.providerName,
    currency: adapter.currency,
    mockEnabled: adapter.mockEnabled
  });
}

export async function handleCreateCheckout(request, ctx) {
  if (!ctx.user) return jsonResponse({ error: 'auth_required' }, { status: 401 });
  const limitRes = await ctx.rateLimiter.check({ key: `checkout:${ctx.user.id}`, limit: 10, windowMs: 15 * 60_000 });
  if (!limitRes.allowed) {
    return jsonResponse({ error: 'rate_limited', retryAfterSec: limitRes.retryAfterSec }, {
      status: 429,
      headers: { 'Retry-After': String(limitRes.retryAfterSec) }
    });
  }

  const { text, errorResponse } = await readRawBody(request);
  if (errorResponse) return errorResponse;
  let body;
  try { body = JSON.parse(text); } catch { return jsonResponse({ error: 'invalid_json' }, { status: 400 }); }

  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) return jsonResponse({ error: 'validation_failed', issues: parsed.error.issues }, { status: 400 });

  const bouquet = getBouquetById(parsed.data.bouquetId);
  if (!bouquet || bouquet.tier !== 'premium') {
    return jsonResponse({ error: 'invalid_bouquet' }, { status: 400 });
  }

  const owned = await ctx.repo.listUserEntitlements(ctx.user.id);
  if (owned.some((row) => row.bouquet_id === bouquet.id)) {
    return jsonResponse({ alreadyOwned: true, bouquetId: bouquet.id });
  }

  const adapter = getAdapter(ctx);
  if (!adapter.isConfigured) {
    return jsonResponse({ error: 'payments_not_configured' }, { status: 503 });
  }

  if (adapter.providerName === 'iyzico') {
    try {
      return await startIyzicoCheckout(request, ctx, bouquet);
    } catch (err) {
      console.error('iyzico checkout init error:', err?.message || err);
      return jsonResponse({ error: 'payment_provider_error' }, { status: 502 });
    }
  }

  const base = (ctx.env?.APP_URL || new URL(request.url).origin).replace(/\/+$/, '');
  const safeReturn = sanitizeReturnTo(parsed.data.returnTo, '/hesabim');
  const checkout = await adapter.createHostedCheckout({
    user: ctx.user,
    bouquet,
    successUrl: `${base}${safeReturn}`,
    cancelUrl: `${base}/dukkan?filter=support`
  });
  return jsonResponse({ ...checkout, bouquetId: bouquet.id }, { status: 201 });
}

export async function handlePaymentWebhook(request, providerOverride, ctx) {
  const { text, errorResponse } = await readRawBody(request);
  if (errorResponse) return errorResponse;

  const adapter = getAdapter(ctx);
  const webhookProvider = String(providerOverride || adapter.providerName || '').toLowerCase();
  if (webhookProvider === 'iyzico') {
    if (adapter.providerName !== 'iyzico') return jsonResponse({ error: 'unsupported_payment_provider' }, { status: 404 });
    return handleIyzicoWebhook(request, text, ctx);
  }
  const parsedRes = await adapter.verifyAndParseWebhook(request, text, providerOverride);
  if (!parsedRes.ok) {
    return jsonResponse({ error: parsedRes.error }, { status: parsedRes.status || 400 });
  }

  const { event } = parsedRes;
  if (!event.providerEventId || !event.userId || !event.bouquetId) {
    return jsonResponse({ error: 'incomplete_webhook_event' }, { status: 400 });
  }

  const bouquet = getBouquetById(event.bouquetId);
  if (!bouquet || bouquet.tier !== 'premium') {
    return jsonResponse({ error: 'invalid_bouquet' }, { status: 400 });
  }
  const user = await ctx.repo.getUserById(event.userId);
  if (!user) {
    return jsonResponse({ error: 'unknown_user' }, { status: 400 });
  }

  const expectedPricing = getPricingForProvider(event.provider, bouquet);
  if (event.status === 'paid') {
    if (
      event.currency !== expectedPricing.currency ||
      event.amountMinor === null ||
      event.amountMinor < expectedPricing.amountMinor
    ) {
      return jsonResponse({ error: 'payment_amount_mismatch' }, { status: 400 });
    }
  }

  const { payment, inserted } = await ctx.repo.recordPaymentIdempotent({
    userId: user.id,
    provider: event.provider,
    providerEventId: event.providerEventId,
    providerCheckoutId: event.providerCheckoutId || null,
    bouquetId: bouquet.id,
    amountMinor: event.amountMinor ?? expectedPricing.amountMinor,
    currency: event.currency || expectedPricing.currency,
    status: event.status
  });

  // A replayed event id must never be re-pointed at another user or bouquet:
  // always act on what was stored the first time this event was recorded.
  if (!inserted && (payment.user_id !== user.id || payment.bouquet_id !== bouquet.id)) {
    return jsonResponse({ error: 'webhook_event_conflict' }, { status: 409 });
  }

  const unlocked = payment.status === 'paid';
  if (unlocked) {
    await ctx.repo.grantEntitlement({
      userId: payment.user_id,
      bouquetId: payment.bouquet_id,
      source: event.provider === 'mock' ? 'dev' : 'purchase',
      paymentId: payment.id
    });
  } else if (payment.status === 'refunded' && typeof ctx.repo.revokeEntitlement === 'function') {
    await ctx.repo.revokeEntitlement({ userId: payment.user_id, bouquetId: payment.bouquet_id });
  }

  return jsonResponse({
    ok: true,
    idempotent: !inserted,
    paymentId: payment.id,
    status: payment.status,
    unlocked
  });
}

export async function handleMockCompleteCheckout(request, ctx) {
  if (!isMockPaymentsEnabled(ctx.env)) {
    return jsonResponse({ error: 'not_found' }, { status: 404 });
  }
  if (!ctx.user) return jsonResponse({ error: 'auth_required' }, { status: 401 });

  const { text, errorResponse } = await readRawBody(request);
  if (errorResponse) return errorResponse;
  let body;
  try { body = JSON.parse(text); } catch { return jsonResponse({ error: 'invalid_json' }, { status: 400 }); }

  const parsed = mockCompleteSchema.safeParse(body);
  if (!parsed.success) return jsonResponse({ error: 'validation_failed', issues: parsed.error.issues }, { status: 400 });

  const bouquet = getBouquetById(parsed.data.bouquetId);
  if (!bouquet || bouquet.tier !== 'premium') {
    return jsonResponse({ error: 'invalid_bouquet' }, { status: 400 });
  }

  const adapter = getAdapter(ctx);
  const pricing = adapter.getPricing(bouquet);
  const checkoutId = parsed.data.checkoutId || `mock_chk_${randomTokenBase64Url(10)}`;
  const { payment } = await ctx.repo.recordPaymentIdempotent({
    userId: ctx.user.id,
    provider: 'mock',
    providerEventId: `mock:${ctx.user.id}:${bouquet.id}:${checkoutId}`,
    providerCheckoutId: checkoutId,
    bouquetId: bouquet.id,
    amountMinor: pricing.amountMinor,
    currency: pricing.currency,
    status: 'paid'
  });

  await ctx.repo.grantEntitlement({
    userId: ctx.user.id,
    bouquetId: bouquet.id,
    source: 'dev',
    paymentId: payment.id
  });
  const entRows = await ctx.repo.listUserEntitlements(ctx.user.id);
  return jsonResponse({
    ok: true,
    bouquetId: bouquet.id,
    unlocked: true,
    entitlements: entRows.map((r) => r.bouquet_id)
  });
}
