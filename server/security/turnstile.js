/**
 * Edge-portable Cloudflare Turnstile Siteverify middleware (pure Web Fetch).
 * Gracefully skipped in local development when TURNSTILE_SECRET_KEY is absent;
 * strictly fails closed in production.
 */

export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

export function extractTurnstileToken(request, bodyObj = null) {
  const fromHeader =
    request?.headers?.get('x-turnstile-token') ||
    request?.headers?.get('cf-turnstile-response') ||
    '';
  if (fromHeader && typeof fromHeader === 'string' && fromHeader.trim()) {
    return fromHeader.trim();
  }
  if (bodyObj && typeof bodyObj === 'object') {
    const fromBody = bodyObj.turnstileToken || bodyObj['cf-turnstile-response'] || '';
    if (typeof fromBody === 'string' && fromBody.trim()) {
      return fromBody.trim();
    }
  }
  return '';
}

export function stripTurnstileFields(bodyObj) {
  if (!bodyObj || typeof bodyObj !== 'object' || Array.isArray(bodyObj)) return bodyObj;
  const copy = { ...bodyObj };
  delete copy.turnstileToken;
  delete copy['cf-turnstile-response'];
  return copy;
}

export function getExpectedTurnstileHostnames(env = {}) {
  const isProd = env?.NODE_ENV === 'production';
  const raw = String(env?.TURNSTILE_HOSTNAMES || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  if (raw.length === 0 && env?.APP_URL) {
    try {
      raw.push(new URL(env.APP_URL).hostname.toLowerCase());
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const filtered = isProd ? raw.filter((h) => !LOCAL_HOSTS.has(h)) : raw;
  return new Set(filtered);
}

export async function verifyTurnstile(
  request,
  { env = {}, token = '', expectedAction = null, clientIp = '', turnstileFetch = fetch } = {}
) {
  const secret = String(env?.TURNSTILE_SECRET_KEY || env?.TURNSTILE_SECRET || '').trim();
  if (!secret) {
    if (env?.NODE_ENV === 'production') {
      return { ok: false, status: 503, error: 'turnstile_not_configured' };
    }
    return { ok: true, skipped: true };
  }

  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) {
    return { ok: false, status: 403, error: 'turnstile_token_missing' };
  }

  const body = new URLSearchParams({ secret, response: token });
  if (clientIp && clientIp !== 'unknown') {
    body.set('remoteip', clientIp);
  }

  let result;
  try {
    const res = await turnstileFetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: body.toString()
    });
    if (!res.ok) return { ok: false, status: 403, error: 'turnstile_verification_failed' };
    result = await res.json();
  } catch {
    return { ok: false, status: 403, error: 'turnstile_verification_failed' };
  }

  if (!result || result.success !== true) {
    return { ok: false, status: 403, error: 'turnstile_verification_failed' };
  }
  if (expectedAction && result.action !== expectedAction) {
    return { ok: false, status: 403, error: 'turnstile_action_mismatch' };
  }

  const expectedHostnames = getExpectedTurnstileHostnames(env);
  if (expectedHostnames.size > 0) {
    const host = String(result.hostname || '').toLowerCase();
    if (!expectedHostnames.has(host)) {
      return { ok: false, status: 403, error: 'turnstile_hostname_mismatch' };
    }
  }

  return { ok: true, skipped: false };
}
