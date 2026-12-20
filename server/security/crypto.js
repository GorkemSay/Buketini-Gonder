/**
 * Edge-portable Web Crypto helpers (Node & Workers compatible, zero node:crypto imports).
 */

const ENCODER = new TextEncoder();
const PBKDF2_ITERATIONS = 100_000;

function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function randomTokenBase64Url(byteLength = 32) {
  const buf = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(buf);
  return bytesToBase64Url(buf);
}

/**
 * Generates a 128-bit cryptographic random gift slug (22 base64url chars).
 */
export function generateGiftSlug() {
  return randomTokenBase64Url(16);
}

export async function sha256Hex(input) {
  const data = ENCODER.encode(String(input));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export function timingSafeEqualHex(a, b) {
  const ba = hexToBytes(a);
  const bb = hexToBytes(b);
  if (!ba || !bb || ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i += 1) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

/*
 * Gift lock (PIN/passphrase) hashing.
 * Workers Free allows ~10 ms CPU per request; 100k PBKDF2 rounds alone took ~9 ms.
 * New hashes use 20k rounds and store the round count in the salt column as
 * "pbkdf2$<rounds>$<saltHex>". Older rows hold a bare hex salt (100k rounds) and
 * still verify; callers re-hash them after a successful unlock.
 */
export const LOCK_HASH_ITERATIONS = 20_000;
const LEGACY_LOCK_HASH_ITERATIONS = PBKDF2_ITERATIONS;
const SALT_FIELD_RE = /^pbkdf2\$(\d{1,7})\$([0-9a-fA-F]+)$/;

function parseSaltField(saltField) {
  if (typeof saltField !== 'string' || !saltField) return null;
  const m = SALT_FIELD_RE.exec(saltField);
  if (m) {
    const iterations = Number(m[1]);
    if (iterations < 1000) return null;
    return { saltHex: m[2], iterations };
  }
  return { saltHex: saltField, iterations: LEGACY_LOCK_HASH_ITERATIONS };
}

async function derivePbkdf2Hex(secret, saltBytes, iterations) {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    ENCODER.encode(String(secret)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function hashSecret(secret) {
  const saltBytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(saltBytes);
  const hash = await derivePbkdf2Hex(secret, saltBytes, LOCK_HASH_ITERATIONS);
  return { salt: `pbkdf2$${LOCK_HASH_ITERATIONS}$${bytesToHex(saltBytes)}`, hash };
}

export async function verifySecret(secret, saltField, expectedHashHex) {
  if (!secret || !saltField || !expectedHashHex) return false;
  const parsed = parseSaltField(saltField);
  const saltBytes = parsed ? hexToBytes(parsed.saltHex) : null;
  if (!saltBytes) return false;
  const derived = await derivePbkdf2Hex(secret, saltBytes, parsed.iterations);
  return timingSafeEqualHex(derived, expectedHashHex);
}

export function lockHashNeedsUpgrade(saltField) {
  const parsed = parseSaltField(saltField);
  return Boolean(parsed) && parsed.iterations !== LOCK_HASH_ITERATIONS;
}
