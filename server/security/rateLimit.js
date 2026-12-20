/**
 * Platform-agnostic sliding/fixed-window rate limiter.
 * Supports both in-memory (dev/tests) and persistent SQL/D1 storage (Workers).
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

export function createSqlRateLimiter(db) {
  const fallback = createMemoryRateLimiter();
  return {
    async check({ key, limit, windowMs }) {
      const now = Date.now();
      const nextReset = now + windowMs;
      try {
        await db.run(
          `INSERT INTO rate_limits (key, count, reset_at)
           VALUES (?, 1, ?)
           ON CONFLICT(key) DO UPDATE SET
             count = CASE WHEN reset_at <= ? THEN 1 ELSE count + 1 END,
             reset_at = CASE WHEN reset_at <= ? THEN ? ELSE reset_at END`,
          [key, nextReset, now, now, nextReset]
        );
        const row = await db.first('SELECT count, reset_at FROM rate_limits WHERE key = ?', [key]);
        if (Math.random() < 0.02) {
          db.run('DELETE FROM rate_limits WHERE reset_at <= ?', [now]).catch(() => {});
        }
        const count = Number(row?.count ?? 1);
        const resetAt = Number(row?.reset_at ?? nextReset);
        const allowed = count <= limit;
        return {
          allowed,
          remaining: Math.max(0, limit - count),
          retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((resetAt - now) / 1000))
        };
      } catch {
        return fallback.check({ key, limit, windowMs });
      }
    }
  };
}
