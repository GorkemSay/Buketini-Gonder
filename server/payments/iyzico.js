/**
 * Minimal iyzico Checkout Form client (pure Web Fetch + Web Crypto, no SDK).
 * Docs: https://docs.iyzico.com/en/payment-methods/checkoutform
 *
 * Trust model: nothing that arrives from the browser callback or the webhook
 * body is trusted. Both only hand us a `token`; the payment result, amount and
 * fraud status are always read back from iyzico's retrieve API with our keys.
 */
import { hmacSha256Hex, verifyHmacHexSignature } from './crypto.js';
import { timingSafeEqualHex } from '../security/crypto.js';

export const IYZICO_INIT_PATH = '/payment/iyzipos/checkoutform/initialize/auth/ecom';
export const IYZICO_RETRIEVE_PATH = '/payment/iyzipos/checkoutform/auth/ecom/detail';
const DEFAULT_SANDBOX_BASE = 'https://sandbox-api.iyzipay.com';

// iyzico requires buyer identity/address fields even for digital goods. We do
// not collect them, so neutral placeholders are sent (confirm with iyzico).
const PLACEHOLDER_IDENTITY_NUMBER = '11111111111';
const PLACEHOLDER_CITY = 'Istanbul';
const PLACEHOLDER_COUNTRY = 'Turkey';
const PLACEHOLDER_ADDRESS = 'Dijital urun - teslimat adresi yok';

export function getIyzicoBaseUrl(env = {}) {
  return String(env.PAYMENT_API_BASE || DEFAULT_SANDBOX_BASE).replace(/\/+$/, '');
}

/** "19" -> "19.0", 19.5 -> "19.5" (format used by iyzico's own SDKs). */
export function formatIyzicoPrice(amountMinor) {
  const str = (Number(amountMinor) / 100).toFixed(2).replace(/0+$/, '');
  return str.endsWith('.') ? `${str}0` : str;
}

export function parseIyzicoAmountMinor(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : null;
}

function randomKey() {
  const buf = new Uint8Array(8);
  globalThis.crypto.getRandomValues(buf);
  return `${Date.now()}${Array.from(buf, (b) => (b % 10).toString()).join('')}`;
}

async function iyzicoPost(env, uriPath, payload, paymentFetch) {
  const body = JSON.stringify(payload);
  const rnd = randomKey();
  const signature = await hmacSha256Hex(`${rnd}${uriPath}${body}`, env.PAYMENT_SECRET_KEY);
  const auth = btoa(`apiKey:${env.PAYMENT_API_KEY}&randomKey:${rnd}&signature:${signature}`);
  const res = await paymentFetch(`${getIyzicoBaseUrl(env)}${uriPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `IYZWSv2 ${auth}`, 'x-iyzi-rnd': rnd },
    body,
    signal: AbortSignal.timeout(15_000)
  });
  if (!res.ok) throw new Error(`IYZICO_HTTP_${res.status}`);
  return res.json();
}

function splitName(displayName) {
  const parts = String(displayName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { name: 'Destekci', surname: 'Kullanici' };
  if (parts.length === 1) return { name: parts[0].slice(0, 50), surname: parts[0].slice(0, 50) };
  return { name: parts.slice(0, -1).join(' ').slice(0, 50), surname: parts.at(-1).slice(0, 50) };
}

export async function initializeIyzicoCheckout(env, {
  user, bouquet, amountMinor, conversationId, callbackUrl, clientIp, paymentFetch = fetch
}) {
  const price = formatIyzicoPrice(amountMinor);
  const { name, surname } = splitName(user.display_name);
  const address = { contactName: `${name} ${surname}`, city: PLACEHOLDER_CITY, country: PLACEHOLDER_COUNTRY, address: PLACEHOLDER_ADDRESS };
  const data = await iyzicoPost(env, IYZICO_INIT_PATH, {
    locale: 'tr',
    conversationId,
    price,
    paidPrice: price,
    currency: 'TRY',
    basketId: bouquet.id,
    paymentGroup: 'PRODUCT',
    callbackUrl,
    enabledInstallments: [1],
    buyer: {
      id: user.id,
      name,
      surname,
      identityNumber: PLACEHOLDER_IDENTITY_NUMBER,
      email: user.email || `${user.id}@users.invalid`,
      registrationAddress: PLACEHOLDER_ADDRESS,
      city: PLACEHOLDER_CITY,
      country: PLACEHOLDER_COUNTRY,
      ...(clientIp ? { ip: clientIp } : {})
    },
    billingAddress: address,
    shippingAddress: address,
    basketItems: [{
      id: bouquet.id,
      name: String(bouquet.nameTr || bouquet.id).slice(0, 100),
      category1: 'Dijital Buket',
      itemType: 'VIRTUAL',
      price
    }]
  }, paymentFetch);
  if (data?.status !== 'success' || !data?.token || !data?.paymentPageUrl) {
    throw new Error(`IYZICO_INIT_FAILED:${data?.errorCode || 'unknown'}`);
  }
  return { token: String(data.token), paymentPageUrl: String(data.paymentPageUrl) };
}

/**
 * Asks iyzico for the authoritative result of a checkout token.
 * Returns { state: 'paid' | 'failed' | 'pending', paymentId, paidMinor, currency, basketId, token }.
 * Throws on transport errors so callers can retry later.
 */
export async function retrieveIyzicoCheckout(env, { token, conversationId, paymentFetch = fetch }) {
  const data = await iyzicoPost(env, IYZICO_RETRIEVE_PATH, { locale: 'tr', conversationId, token }, paymentFetch);
  if (data?.status !== 'success') throw new Error(`IYZICO_RETRIEVE_FAILED:${data?.errorCode || 'unknown'}`);
  const paymentStatus = String(data.paymentStatus || '').toUpperCase();
  const fraudStatus = Number(data.fraudStatus);
  let state = 'pending';
  if (paymentStatus === 'SUCCESS' && fraudStatus === 1) state = 'paid';
  else if (paymentStatus === 'FAILURE' || fraudStatus === -1) state = 'failed';
  return {
    state,
    paymentId: data.paymentId ? String(data.paymentId) : '',
    paidMinor: parseIyzicoAmountMinor(data.paidPrice),
    currency: String(data.currency || '').toUpperCase(),
    basketId: String(data.basketId || ''),
    token: String(data.token || '')
  };
}

/** Checkout Form (HPP) webhook signature: HMAC-SHA256(secretKey, secretKey+iyziEventType+iyziPaymentId+token+paymentConversationId+status), hex. */
export async function computeIyzicoHppSignature(payload, secretKey) {
  const msg = `${secretKey}${payload?.iyziEventType ?? ''}${payload?.iyziPaymentId ?? ''}${payload?.token ?? ''}${payload?.paymentConversationId ?? ''}${payload?.status ?? ''}`;
  return hmacSha256Hex(msg, secretKey);
}

export async function verifyIyzicoHppSignature(rawBody, payload, headerValue, secretKey) {
  if (!headerValue || !secretKey) return false;
  const provided = String(headerValue).trim().toLowerCase();
  if (timingSafeEqualHex(provided, await computeIyzicoHppSignature(payload, secretKey))) return true;
  return verifyHmacHexSignature(rawBody, provided, secretKey);
}
