/**
 * Platform-agnostic sliding-window rate limiter interface.
 * Edge deployments can swap this for KV/Durable Object/WAF rate limiting.
 */

export function getClientIp(request) {
  const forwarded = request.headers.get('cf-connecting-ip')
    || request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for');
  if (!forwarded) return '127.0.0.1';
  return forwarded.split(',')[0].trim() || '127.0.0.1';
}

export function createMemoryRateLimiter({ maxKeys = 5000 } = {}) {
  const buckets = new Map();

  function pruneIfNeeded(now) {
    if (buckets.size < maxKeys) return;
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) buckets.delete(key);
    }
  }

  return {
    async check({ key, limit, windowMs }) {
      const now = Date.now();
      pruneIfNeeded(now);
      let entry = buckets.get(key);
      if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + windowMs };
        buckets.set(key, entry);
      }
      entry.count += 1;
      const allowed = entry.count <= limit;
      return {
        allowed,
        remaining: Math.max(0, limit - entry.count),
        retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
      };
    }
  };
}
