import { createRepository } from './db/repository.js';
import { sha256Hex } from './security/crypto.js';
import { jsonResponse, parseCookies } from './security/headers.js';
import { createMemoryRateLimiter } from './security/rateLimit.js';
import {
  handleCreateGift,
  handleCreateReport,
  handleDeleteGift,
  handleGetGift,
  handleUnlockGift,
  handleUpdateGift
} from './routes/gifts.js';

export const SESSION_COOKIE_NAME = 'bk_session';

export function createApiApp({
  db = null,
  repo = null,
  rateLimiter = createMemoryRateLimiter(),
  env = {},
  extraRoutes = null
} = {}) {
  const repository = repo || createRepository(db);

  async function resolveSession(request) {
    const cookies = parseCookies(request.headers.get('cookie'));
    const rawToken = cookies[SESSION_COOKIE_NAME];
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

        if (path === '/api/health') {
          if (method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, { status: 405 });
          return jsonResponse({ ok: true, service: 'buketini-gonder' });
        }

        const sessionInfo = await resolveSession(request);
        const ctx = {
          repo: repository,
          rateLimiter,
          env,
          session: sessionInfo?.session ?? null,
          user: sessionInfo?.user ?? null,
          url
        };

        if (typeof extraRoutes === 'function') {
          const handled = await extraRoutes(request, path, method, ctx);
          if (handled) return handled;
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
