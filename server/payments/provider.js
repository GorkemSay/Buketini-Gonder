import { randomTokenBase64Url } from '../security/crypto.js';
import {
  hmacSha256Hex,
  verifyHmacHexSignature,
  verifyIyzicoWebhookSignature,
  verifyPaddleSignature
} from './crypto.js';

export const SUPPORTED_PAYMENT_PROVIDERS = Object.freeze(['iyzico', 'lemonsqueezy', 'paddle', 'mock']);

export function getPricingForProvider(provider, bouquet) {
  if (String(provider || '').toLowerCase() === 'iyzico') {
    return { amountMinor: Math.round((bouquet?.priceTry || 0) * 100), currency: 'TRY' };
  }
  return { amountMinor: bouquet?.priceUsdCents || 0, currency: 'USD' };
}

export function isMockPaymentsEnabled(env = {}) {
  return String(env.PAYMENT_PROVIDER || '').toLowerCase().trim() === 'mock' && env.NODE_ENV !== 'production';
}

function resolveProviderName(env = {}) {
  const raw = String(env.PAYMENT_PROVIDER || '').toLowerCase().trim();
  if (!SUPPORTED_PAYMENT_PROVIDERS.includes(raw)) return 'unconfigured';
  if (raw === 'mock' && env.NODE_ENV === 'production') return 'unconfigured';
  return raw;
}

function isProviderConfigured(provider, env = {}) {
  if (provider === 'mock') return isMockPaymentsEnabled(env);
  if (provider === 'iyzico') return Boolean(env.PAYMENT_API_KEY && env.PAYMENT_SECRET_KEY);
  if (provider === 'lemonsqueezy' || provider === 'paddle') return Boolean(env.PAYMENT_API_KEY);
  return false;
}

function normalizeStatus(provider, rawStatus, eventName) {
  const s = String(rawStatus || '').toLowerCase();
  const e = String(eventName || '').toLowerCase();
  if (provider === 'lemonsqueezy') {
    if (e === 'order_created' || s === 'paid') return 'paid';
    if (e === 'order_refunded' || s === 'refunded') return 'refunded';
    return 'pending';
  }
  if (provider === 'paddle') {
    if (e === 'transaction.completed' || s === 'completed' || s === 'paid') return 'paid';
    if (e === 'transaction.payment_failed' || s === 'failed') return 'failed';
    if (e.includes('refund') || s === 'refunded') return 'refunded';
    return 'pending';
  }
  if (provider === 'iyzico') {
    if (s === 'success') return 'paid';
    if (s === 'failure' || s === 'failed') return 'failed';
    if (s === 'refunded') return 'refunded';
    return 'pending';
  }
  if (s === 'paid' || s === 'failed' || s === 'refunded') return s;
  return 'pending';
}

function parseIyzicoConversation(convId) {
  const parts = String(convId || '').split(':');
  if (parts.length >= 2) return { userId: parts[0], bouquetId: parts[1] };
  return { userId: '', bouquetId: '' };
}

export function createPaymentAdapter(env = {}, { paymentFetch = fetch } = {}) {
  const providerName = resolveProviderName(env);
  const isConfigured = isProviderConfigured(providerName, env);

  function getPricing(bouquet) {
    return getPricingForProvider(providerName, bouquet);
  }

  async function createHostedCheckout({ user, bouquet, successUrl, cancelUrl }) {
    const { amountMinor, currency } = getPricing(bouquet);
    if (providerName === 'mock') {
      const checkoutId = `mock_chk_${randomTokenBase64Url(12)}`;
      const sep = successUrl.includes('?') ? '&' : '?';
      return {
        checkoutId,
        checkoutUrl: `${successUrl}${sep}mock_checkout=1&bouquetId=${encodeURIComponent(bouquet.id)}&checkoutId=${encodeURIComponent(checkoutId)}`,
        provider: 'mock',
        amountMinor,
        currency
      };
    }

    if (providerName === 'iyzico') {
      const base = (env.PAYMENT_API_BASE || 'https://sandbox-api.iyzipay.com').replace(/\/+$/, '');
      const uriPath = '/payment/iyzipos/checkoutform/initialize/auth/ecom';
      const nonce = randomTokenBase64Url(8);
      const conversationId = `${user.id}:${bouquet.id}:${nonce}`;
      const bodyStr = JSON.stringify({
        locale: 'tr',
        conversationId,
        price: (amountMinor / 100).toFixed(2),
        paidPrice: (amountMinor / 100).toFixed(2),
        currency: 'TRY',
        basketId: bouquet.id,
        callbackUrl: successUrl,
        buyer: { id: user.id, name: user.display_name || 'Kullanıcı', email: user.email || 'user@example.invalid' }
      });
      const sigHex = await hmacSha256Hex(`${nonce}${uriPath}${bodyStr}`, env.PAYMENT_SECRET_KEY);
      const authToken = btoa(`apiKey:${env.PAYMENT_API_KEY}&randomKey:${nonce}&signature:${sigHex}`);
      const res = await paymentFetch(`${base}${uriPath}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `IYZWSv2 ${authToken}` },
        body: bodyStr
      });
      if (!res.ok) throw new Error('PAYMENT_PROVIDER_ERROR');
      const data = await res.json();
      if (!data?.paymentPageUrl) throw new Error('PAYMENT_CHECKOUT_URL_MISSING');
      return { checkoutId: data.token || conversationId, checkoutUrl: data.paymentPageUrl, provider: 'iyzico', amountMinor, currency };
    }

    if (providerName === 'lemonsqueezy') {
      const base = (env.PAYMENT_API_BASE || 'https://api.lemonsqueezy.com').replace(/\/+$/, '');
      const res = await paymentFetch(`${base}/v1/checkouts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/vnd.api+json',
          Accept: 'application/vnd.api+json',
          Authorization: `Bearer ${env.PAYMENT_API_KEY}`
        },
        body: JSON.stringify({
          data: {
            type: 'checkouts',
            attributes: {
              custom_price: amountMinor,
              product_options: { redirect_url: successUrl },
              checkout_data: { email: user.email || undefined, custom: { user_id: user.id, bouquet_id: bouquet.id } }
            }
          }
        })
      });
      if (!res.ok) throw new Error('PAYMENT_PROVIDER_ERROR');
      const data = await res.json();
      const checkoutUrl = data?.data?.attributes?.url;
      if (!checkoutUrl) throw new Error('PAYMENT_CHECKOUT_URL_MISSING');
      return { checkoutId: String(data?.data?.id || randomTokenBase64Url(10)), checkoutUrl, provider: 'lemonsqueezy', amountMinor, currency };
    }

    if (providerName === 'paddle') {
      const base = (env.PAYMENT_API_BASE || 'https://sandbox-api.paddle.com').replace(/\/+$/, '');
      const res = await paymentFetch(`${base}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.PAYMENT_API_KEY}` },
        body: JSON.stringify({
          custom_data: { user_id: user.id, bouquet_id: bouquet.id },
          checkout: { url: successUrl },
          items: [{ quantity: 1, price: { unit_price: { amount: String(amountMinor), currency_code: currency }, description: bouquet.nameTr } }]
        })
      });
      if (!res.ok) throw new Error('PAYMENT_PROVIDER_ERROR');
      const data = await res.json();
      const checkoutUrl = data?.data?.checkout?.url || cancelUrl;
      return { checkoutId: String(data?.data?.id || randomTokenBase64Url(10)), checkoutUrl, provider: 'paddle', amountMinor, currency };
    }

    throw new Error('PAYMENTS_NOT_CONFIGURED');
  }

  async function verifyAndParseWebhook(request, rawBody, providerOverride = null) {
    const provider = (providerOverride || providerName || '').toLowerCase().trim();
    if (!SUPPORTED_PAYMENT_PROVIDERS.includes(provider) || (provider === 'mock' && !isMockPaymentsEnabled(env))) {
      return { ok: false, status: 404, error: 'unsupported_payment_provider' };
    }
    const secret = env.PAYMENT_WEBHOOK_SECRET || (provider === 'iyzico' ? env.PAYMENT_SECRET_KEY : '');
    if (!secret) return { ok: false, status: 503, error: 'webhook_not_configured' };

    let parsed;
    try { parsed = JSON.parse(rawBody); } catch { return { ok: false, status: 400, error: 'invalid_json' }; }

    let verified = false;
    if (provider === 'lemonsqueezy') {
      verified = await verifyHmacHexSignature(rawBody, request.headers.get('x-signature'), secret);
    } else if (provider === 'paddle') {
      verified = await verifyPaddleSignature(rawBody, request.headers.get('paddle-signature'), secret);
    } else if (provider === 'iyzico') {
      verified = await verifyIyzicoWebhookSignature(rawBody, parsed, request.headers.get('x-iyz-signature-v3'), secret);
    } else if (provider === 'mock') {
      verified = await verifyHmacHexSignature(rawBody, request.headers.get('x-mock-signature'), secret);
    }
    if (!verified) return { ok: false, status: 401, error: 'invalid_webhook_signature' };

    if (provider === 'lemonsqueezy') {
      const custom = parsed?.meta?.custom_data || {};
      const attrs = parsed?.data?.attributes || {};
      return {
        ok: true,
        event: {
          provider,
          providerEventId: `ls:${parsed?.meta?.event_name || 'evt'}:${parsed?.data?.id || ''}`,
          providerCheckoutId: String(attrs.order_number || parsed?.data?.id || ''),
          userId: String(custom.user_id || ''),
          bouquetId: String(custom.bouquet_id || ''),
          amountMinor: Number.isFinite(Number(attrs.total)) ? Number(attrs.total) : null,
          currency: String(attrs.currency || 'USD').toUpperCase(),
          status: normalizeStatus(provider, attrs.status, parsed?.meta?.event_name)
        }
      };
    }

    if (provider === 'paddle') {
      const custom = parsed?.data?.custom_data || {};
      const totals = parsed?.data?.details?.totals || {};
      return {
        ok: true,
        event: {
          provider,
          providerEventId: String(parsed?.event_id || `paddle:${parsed?.data?.id || ''}`),
          providerCheckoutId: String(parsed?.data?.id || ''),
          userId: String(custom.user_id || ''),
          bouquetId: String(custom.bouquet_id || ''),
          amountMinor: Number.isFinite(Number(totals.total)) ? Number(totals.total) : null,
          currency: String(totals.currency_code || parsed?.data?.currency_code || 'USD').toUpperCase(),
          status: normalizeStatus(provider, parsed?.data?.status, parsed?.event_type)
        }
      };
    }

    if (provider === 'iyzico') {
      // The iyzico V3 signature only covers iyziEventType, paymentId,
      // paymentConversationId and status. Never read user, bouquet or amount
      // from other (unsigned) body fields: user + bouquet come from the signed
      // conversationId our server created, and the price was fixed server-side
      // when that checkout form was initialized.
      const conv = parseIyzicoConversation(parsed?.paymentConversationId);
      return {
        ok: true,
        event: {
          provider,
          providerEventId: `iyz:${parsed?.paymentId || ''}:${parsed?.iyziEventType || 'evt'}`,
          providerCheckoutId: String(parsed?.paymentId || ''),
          userId: conv.userId,
          bouquetId: conv.bouquetId,
          amountMinor: null,
          currency: 'TRY',
          priceBoundAtCheckout: true,
          status: normalizeStatus(provider, parsed?.status, parsed?.iyziEventType)
        }
      };
    }

    return {
      ok: true,
      event: {
        provider: 'mock',
        providerEventId: String(parsed?.eventId || ''),
        providerCheckoutId: String(parsed?.checkoutId || ''),
        userId: String(parsed?.userId || ''),
        bouquetId: String(parsed?.bouquetId || ''),
        amountMinor: Number.isFinite(Number(parsed?.amountMinor)) ? Number(parsed.amountMinor) : null,
        currency: String(parsed?.currency || 'USD').toUpperCase(),
        status: normalizeStatus('mock', parsed?.status, '')
      }
    };
  }

  return {
    providerName,
    isConfigured,
    currency: providerName === 'iyzico' ? 'TRY' : 'USD',
    mockEnabled: isMockPaymentsEnabled(env),
    getPricing,
    createHostedCheckout,
    verifyAndParseWebhook
  };
}
