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

export async function hashSecret(secret, saltHex = null) {
  const saltBytes = saltHex ? hexToBytes(saltHex) : new Uint8Array(16);
  if (!saltBytes) throw new Error('Invalid salt.');
  if (!saltHex) globalThis.crypto.getRandomValues(saltBytes);

  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    ENCODER.encode(String(secret)),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );

  return {
    salt: bytesToHex(saltBytes),
    hash: bytesToHex(new Uint8Array(bits))
  };
}

export async function verifySecret(secret, saltHex, expectedHashHex) {
  if (!secret || !saltHex || !expectedHashHex) return false;
  const derived = await hashSecret(secret, saltHex);
  return timingSafeEqualHex(derived.hash, expectedHashHex);
}
