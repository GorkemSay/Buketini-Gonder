/**
 * Pure Web Crypto OAuth 2.0 / OIDC & signed-cookie helpers (edge-portable, zero node:crypto).
 */

import { bytesToBase64Url, randomTokenBase64Url, timingSafeEqualHex } from './crypto.js';

const ENCODER = new TextEncoder();
const DECODER = new TextDecoder();

export const OAUTH_PROVIDERS = Object.freeze(['google', 'apple']);
export const OAUTH_STATE_COOKIE_NAME = 'bk_oauth_state';

function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function encodeBase64UrlJson(value) {
  return bytesToBase64Url(ENCODER.encode(JSON.stringify(value)));
}

export function decodeBase64UrlJson(encoded) {
  if (typeof encoded !== 'string' || !encoded) return null;
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return JSON.parse(DECODER.decode(bytes));
  } catch {
    return null;
  }
}

export function decodeJwtPayload(jwt) {
  if (typeof jwt !== 'string') return null;
  const parts = jwt.split('.');
  if (parts.length !== 3) return null;
  return decodeBase64UrlJson(parts[1]);
}

async function importHmacKey(secret) {
  return globalThis.crypto.subtle.importKey(
    'raw',
    ENCODER.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
}

async function hmacSha256Hex(message, secret) {
  const key = await importHmacKey(secret);
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, ENCODER.encode(String(message)));
  return bytesToHex(new Uint8Array(sig));
}

export async function signValue(payload, secret) {
  if (typeof payload !== 'string' || !payload || typeof secret !== 'string' || !secret) {
    throw new Error('Cannot sign empty payload or missing secret.');
  }
  const sigHex = await hmacSha256Hex(payload, secret);
  return `${payload}.${sigHex}`;
}

export async function verifySignedValue(signed, secret) {
  if (typeof signed !== 'string' || typeof secret !== 'string' || !secret) return null;
  const dotIdx = signed.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === signed.length - 1) return null;
  const payload = signed.slice(0, dotIdx);
  const providedSig = signed.slice(dotIdx + 1);
  const expectedSig = await hmacSha256Hex(payload, secret);
  return timingSafeEqualHex(providedSig, expectedSig) ? payload : null;
}

export async function createSignedSessionToken(rawToken, secret) {
  return signValue(rawToken, secret);
}

export async function verifySignedSessionToken(cookieVal, secret) {
  return verifySignedValue(cookieVal, secret);
}

export async function createPkcePair() {
  const codeVerifier = randomTokenBase64Url(32);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', ENCODER.encode(codeVerifier));
  const codeChallenge = bytesToBase64Url(new Uint8Array(digest));
  return { codeVerifier, codeChallenge };
}

export function timingSafeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = ENCODER.encode(a);
  const bb = ENCODER.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i += 1) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

export function sanitizeReturnTo(value, fallback = '/hesabim') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback;
  if (/[\r\n\\]/.test(trimmed)) return fallback;
  return trimmed;
}

export function shouldUseSecureCookies(request, env = {}) {
  if (env.NODE_ENV === 'production') return true;
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function isDevMockAuthEnabled(env = {}) {
  return env.DEV_MOCK_AUTH === 'true' && env.NODE_ENV !== 'production';
}

export function buildProviderAuthUrl(provider, { clientId, redirectUri, state, codeChallenge }) {
  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: 'select_account'
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }
  if (provider === 'apple') {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      response_mode: 'form_post',
      scope: 'name email',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    });
    return `https://appleid.apple.com/auth/authorize?${params.toString()}`;
  }
  throw new Error(`Unsupported OAuth provider: ${provider}`);
}
