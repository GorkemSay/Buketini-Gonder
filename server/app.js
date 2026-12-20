import { normalizeSqlAdapter } from './db/adapter.js';
import { createRepository } from './db/repository.js';
import { sha256Hex } from './security/crypto.js';
import { jsonResponse, parseCookies } from './security/headers.js';
import { verifySignedSessionToken } from './security/oauth.js';
import { createMemoryRateLimiter, createSqlRateLimiter, getClientIp } from './security/rateLimit.js';
import { createGiftHtmlResponse, normalizeShareOrigin } from './seo/metaTags.js';
import {
  handleAuthCallback,
  handleAuthLogout,
  handleAuthMe,
  handleAuthStart,
  handleDevLogin,
  handleGetMyGift,
  handleListMyGifts
} from './routes/auth.js';
import {
  handleCreateGift,
  handleCreateReport,
  handleDeleteGift,
  handleGetGift,
  handleUnlockGift,
  handleUpdateGift
} from './routes/gifts.js';
import {
  handleCreateCheckout,
  handleGetPaymentConfig,
  handleMockCompleteCheckout,
  handlePaymentWebhook
} from './routes/payments.js';
import { handleIyzicoCallback } from './routes/iyzico.js';

export const SESSION_COOKIE_NAME = 'bk_session';

function isTrustedOrigin(request, env, url) {
  const originHeader = request.headers.get('origin');
  if (!originHeader) return true;
  const normalized = normalizeShareOrigin(originHeader);
  if (!normalized) return false;
  const allowed = new Set([url.origin]);
  const appOrigin = normalizeShareOrigin(env?.APP_URL || '');
  const shareOrigin = normalizeShareOrigin(env?.SHARE_ORIGIN || '');
  if (appOrigin) allowed.add(appOrigin);
  if (shareOrigin) allowed.add(shareOrigin);
  return allowed.has(normalized);
}

const EXTERNAL_CALLBACK_RE = /^\/api\/(?:payments\/webhook(?:\/|$)|payments\/iyzico\/callback$|auth\/callback\/)/;

/**
 * Optional first-line gate using a platform rate-limit binding (for example the
 * free Cloudflare Workers Rate Limiting API: env.API_RATE_LIMITER.limit({ key })).
 * It runs before any database access, so floods are refused without D1 writes.
 * Server-to-server payment webhooks are exempt. Fails open if the binding errors.
 */
async function passesEdgeRateLimit(request, env, path) {
  const limiter = env?.API_RATE_LIMITER;
  if (!limiter || typeof limiter.limit !== 'function') return true;
  if (path === '/api/payments/webhook' || path.startsWith('/api/payments/webhook/')) return true;
  try {
    const { success } = await limiter.limit({ key: getClientIp(request) });
    return success !== false;
  } catch (err) {
    console.warn('edge rate limiter unavailable:', err?.message || err);
    return true;
  }
}

export function createApiApp({
  db = null,
  repo = null,
  rateLimiter = null,
  env = {},
  oauthFetch = null,
  paymentFetch = null,
  turnstileFetch = null,
  extraRoutes = null,
  indexHtml = null
} = {}) {
  const repository = repo || createRepository(db);
  const activeRateLimiter = rateLimiter || (db ? createSqlRateLimiter(normalizeSqlAdapter(db)) : createMemoryRateLimiter());

  async function resolveSession(request) {
    const secret = typeof env?.SESSION_SECRET === 'string' && env.SESSION_SECRET.trim()
      ? env.SESSION_SECRET
      : null;
    if (!secret) return null;
    const cookies = parseCookies(request.headers.get('cookie'));
    const cookieVal = cookies[SESSION_COOKIE_NAME];
    if (!cookieVal) return null;
    const rawToken = await verifySignedSessionToken(cookieVal, secret);
    if (!rawToken) return null;
    const tokenHash = await sha256Hex(rawToken);
    return repository.getSessionWithUser(tokenHash);
  }

  return {
    repo: repository,
    async fetch(request) {
      try {
        const url = new URL(request.url);
        const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : '/';
        const method = request.method.toUpperCase();

        if (path.startsWith('/api/') && !(await passesEdgeRateLimit(request, env, path))) {
          return jsonResponse({ error: 'rate_limited', retryAfterSec: 60 }, { status: 429, headers: { 'Retry-After': '60' } });
        }

        if (path === '/api/health') {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return jsonResponse({ ok: true, service: 'buketini-gonder' });
        }

        if (path === '/api/public-config') {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return jsonResponse({
            shareOrigin: normalizeShareOrigin(env?.SHARE_ORIGIN || ''),
            turnstileSiteKey: String(env?.TURNSTILE_SITE_KEY || '').trim(),
            authProviders: {
              google: Boolean(env?.GOOGLE_CLIENT_ID),
              apple: Boolean(env?.APPLE_CLIENT_ID)
            }
          });
        }

        const isMutating = method === 'POST' || method === 'PATCH' || method === 'DELETE';
        const isExternalCallback = EXTERNAL_CALLBACK_RE.test(path);
        if (isMutating && !isExternalCallback && request.headers.get('cookie') && !isTrustedOrigin(request, env, url)) {
          return jsonResponse({ error: 'invalid_origin' }, { status: 403 });
        }

        if (method === 'GET' && /^\/(?:m|g)\/[A-Za-z0-9_-]{1,64}$/.test(path) && indexHtml) {
          const html = typeof indexHtml === 'function' ? await indexHtml() : indexHtml;
          if (typeof html === 'string' && html.length > 0) {
            return createGiftHtmlResponse(html, { masked: path.startsWith('/m/'), origin: url.origin });
          }
        }

        const sessionInfo = await resolveSession(request);
        const ctx = {
          repo: repository,
          rateLimiter: activeRateLimiter,
          env,
          oauthFetch,
          paymentFetch,
          turnstileFetch,
          session: sessionInfo?.session ?? null,
          user: sessionInfo?.user ?? null,
          url
        };

        if (typeof extraRoutes === 'function') {
          const handled = await extraRoutes(request, path, method, ctx);
          if (handled) return handled;
        }

        if (path === '/api/auth/google' || path === '/api/auth/apple') {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleAuthStart(request, path.split('/').pop(), ctx);
        }

        const callbackMatch = path.match(/^\/api\/auth\/callback\/([^/]+)$/);
        if (callbackMatch) {
          if (method !== 'GET' && method !== 'POST') {
            return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          }
          return await handleAuthCallback(request, callbackMatch[1], ctx);
        }

        if (path === '/api/auth/me') {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleAuthMe(request, ctx);
        }

        if (path === '/api/auth/logout') {
          if (method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleAuthLogout(request, ctx);
        }

        if (path === '/api/auth/dev-login') {
          if (method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleDevLogin(request, ctx);
        }

        if (path === '/api/me/gifts') {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleListMyGifts(request, ctx);
        }

        const myGiftMatch = path.match(/^\/api\/me\/gifts\/([^/]+)$/);
        if (myGiftMatch) {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleGetMyGift(request, myGiftMatch[1], ctx);
        }

        if (path === '/api/payments/config') {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleGetPaymentConfig(request, ctx);
        }

        if (path === '/api/payments/checkout') {
          if (method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleCreateCheckout(request, ctx);
        }

        if (path === '/api/payments/webhook') {
          if (method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handlePaymentWebhook(request, null, ctx);
        }

        const webhookMatch = path.match(/^\/api\/payments\/webhook\/([^/]+)$/);
        if (webhookMatch) {
          if (method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handlePaymentWebhook(request, webhookMatch[1], ctx);
        }

        if (path === '/api/payments/iyzico/callback') {
          if (method !== 'POST' && method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleIyzicoCallback(request, ctx);
        }

        if (path === '/api/payments/mock-complete') {
          if (method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return await handleMockCompleteCheckout(request, ctx);
        }

        if (path === '/api/gifts') {
          if (method === 'POST') return await handleCreateGift(request, ctx);
          return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
        }

        const unlockMatch = path.match(/^\/api\/gifts\/([^/]+)\/unlock$/);
        if (unlockMatch) {
          if (method === 'POST') return await handleUnlockGift(request, unlockMatch[1], ctx);
          return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
        }

        const giftMatch = path.match(/^\/api\/gifts\/([^/]+)$/);
        if (giftMatch) {
          const slug = giftMatch[1];
          if (method === 'GET') return await handleGetGift(request, slug, ctx);
          if (method === 'PATCH') return await handleUpdateGift(request, slug, ctx);
          if (method === 'DELETE') return await handleDeleteGift(request, slug, ctx);
          return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
        }

        if (path === '/api/reports') {
          if (method === 'POST') return await handleCreateReport(request, ctx);
          return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
        }

        return jsonResponse({ error: 'not_found' }, { status: 404 });
      } catch (err) {
        console.error('API error:', err?.message || err);
        return jsonResponse({ error: 'internal_error' }, { status: 500 });
      }
    }
  };
}
