/**
 * Edge-portable Web Crypto HMAC helpers for payment providers (zero node:crypto).
 */

import { timingSafeEqualHex } from '../security/crypto.js';

const ENCODER = new TextEncoder();

function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function signHmacRaw(message, secret) {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    ENCODER.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, ENCODER.encode(String(message)));
  return new Uint8Array(sig);
}

export async function hmacSha256Hex(message, secret) {
  return bytesToHex(await signHmacRaw(message, secret));
}

export async function hmacSha256Base64(message, secret) {
  return bytesToBase64(await signHmacRaw(message, secret));
}

export async function verifyHmacHexSignature(rawBody, signatureHeader, secret) {
  if (!rawBody || !signatureHeader || !secret) return false;
  const cleaned = String(signatureHeader).trim().replace(/^sha256=/i, '');
  const expected = await hmacSha256Hex(rawBody, secret);
  return timingSafeEqualHex(cleaned, expected);
}

export async function verifyPaddleSignature(
  rawBody,
  headerValue,
  secret,
  { maxAgeSec = 300, nowSec = Math.floor(Date.now() / 1000) } = {}
) {
  if (!rawBody || !headerValue || !secret) return false;
  let ts = null;
  let h1 = null;
  for (const part of String(headerValue).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k === 'ts' && /^\d+$/.test(v)) ts = Number(v);
    if (k === 'h1') h1 = v;
  }
  if (!ts || !h1) return false;
  if (Math.abs(nowSec - ts) > maxAgeSec) return false;
  const expected = await hmacSha256Hex(`${ts}:${rawBody}`, secret);
  return timingSafeEqualHex(h1, expected);
}

export async function computeIyzicoWebhookSignature(payload, secretKey) {
  const canonical = `${secretKey}${payload?.iyziEventType || ''}${payload?.paymentId || ''}${payload?.paymentConversationId || ''}${payload?.status || ''}`;
  return hmacSha256Hex(canonical, secretKey);
}

export async function verifyIyzicoWebhookSignature(rawBody, payload, signatureHeader, secretKey) {
  if (!signatureHeader || !secretKey) return false;
  const cleaned = String(signatureHeader).trim();
  const expectedV3 = await computeIyzicoWebhookSignature(payload, secretKey);
  if (timingSafeEqualHex(cleaned, expectedV3)) return true;
  return verifyHmacHexSignature(rawBody, cleaned, secretKey);
}
