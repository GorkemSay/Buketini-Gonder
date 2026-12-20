import { normalizeSqlAdapter } from './adapter.js';

const nowIso = () => new Date().toISOString();

function randomId() {
  return globalThis.crypto.randomUUID();
}

export function createRepository(dbInput) {
  const db = normalizeSqlAdapter(dbInput);

  // ---- Users & OAuth ----
  async function getUserById(id) {
    return db.first('SELECT * FROM users WHERE id = ?', [id]);
  }

  async function getUserByEmail(email) {
    if (!email) return null;
    return db.first('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
  }

  async function findOrCreateOAuthUser({
    provider,
    providerAccountId,
    email = null,
    emailVerified = true,
    displayName,
    avatarUrl = null
  }) {
    const existingLink = await db.first(
      `SELECT u.* FROM oauth_accounts oa
       JOIN users u ON u.id = oa.user_id
       WHERE oa.provider = ? AND oa.provider_account_id = ?`,
      [provider, providerAccountId]
    );
    if (existingLink) {
      return { user: existingLink, created: false };
    }

    const normEmail = email ? email.toLowerCase() : null;
    let user = normEmail && emailVerified ? await getUserByEmail(normEmail) : null;
    let created = false;
    const ts = nowIso();

    if (!user) {
      const userId = randomId();
      const storedEmail = normEmail && emailVerified ? normEmail : null;
      await db.run(
        `INSERT INTO users (id, email, display_name, avatar_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, storedEmail, displayName || 'Kullanıcı', avatarUrl, ts, ts]
      );
      user = await getUserById(userId);
      created = true;
    }

    await db.run(
      `INSERT OR IGNORE INTO oauth_accounts (id, user_id, provider, provider_account_id, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [randomId(), user.id, provider, providerAccountId, ts]
    );
    return { user, created };
  }

  // ---- Sessions ----
  async function createSession({ id, userId, expiresAt }) {
    const ts = nowIso();
    await db.run(
      `INSERT INTO sessions (id, user_id, expires_at, created_at)
       VALUES (?, ?, ?, ?)`,
      [id, userId, expiresAt, ts]
    );
    return { id, user_id: userId, expires_at: expiresAt, created_at: ts };
  }

  async function getSessionWithUser(sessionId, currentTimeIso = nowIso()) {
    const row = await db.first(
      `SELECT s.id AS session_id, s.expires_at, s.created_at AS session_created_at,
              u.id, u.email, u.display_name, u.avatar_url, u.created_at, u.updated_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`,
      [sessionId, currentTimeIso]
    );
    if (!row) return null;
    return {
      session: { id: row.session_id, expires_at: row.expires_at, created_at: row.session_created_at },
      user: {
        id: row.id,
        email: row.email,
        display_name: row.display_name,
        avatar_url: row.avatar_url,
        created_at: row.created_at,
        updated_at: row.updated_at
      }
    };
  }

  async function deleteSession(sessionId) {
    const res = await db.run('DELETE FROM sessions WHERE id = ?', [sessionId]);
    return res.changes > 0;
  }

  async function purgeExpiredSessions(currentTimeIso = nowIso()) {
    const res = await db.run('DELETE FROM sessions WHERE expires_at <= ?', [currentTimeIso]);
    return res.changes;
  }

  // ---- Payments & Entitlements ----
  async function recordPaymentIdempotent({
    userId,
    provider,
    providerEventId,
    providerCheckoutId = null,
    bouquetId,
    amountMinor,
    currency,
    status
  }) {
    const existing = await db.first(
      'SELECT * FROM payments WHERE provider_event_id = ?',
      [providerEventId]
    );
    if (existing) {
      return { payment: existing, inserted: false };
    }

    const id = randomId();
    const ts = nowIso();
    const res = await db.run(
      `INSERT OR IGNORE INTO payments
        (id, user_id, provider, provider_event_id, provider_checkout_id, bouquet_id, amount_minor, currency, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, provider, providerEventId, providerCheckoutId, bouquetId, amountMinor, currency, status, ts, ts]
    );
    const payment = await db.first('SELECT * FROM payments WHERE provider_event_id = ?', [providerEventId]);
    return { payment, inserted: res.changes > 0 };
  }

  async function createPendingCheckout({ userId, provider, checkoutId, bouquetId, amountMinor, currency }) {
    const id = randomId();
    const ts = nowIso();
    await db.run(
      `INSERT INTO payments
        (id, user_id, provider, provider_event_id, provider_checkout_id, bouquet_id, amount_minor, currency, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [id, userId, provider, `${provider}-checkout:${checkoutId}`, checkoutId, bouquetId, amountMinor, currency, ts, ts]
    );
    return db.first('SELECT * FROM payments WHERE id = ?', [id]);
  }

  async function getPaymentByCheckoutId(provider, checkoutId) {
    return db.first('SELECT * FROM payments WHERE provider = ? AND provider_checkout_id = ?', [provider, checkoutId]);
  }

  async function setPaymentStatus(id, status) {
    await db.run('UPDATE payments SET status = ?, updated_at = ? WHERE id = ?', [status, nowIso(), id]);
    return db.first('SELECT * FROM payments WHERE id = ?', [id]);
  }

  async function grantEntitlement({ userId, bouquetId, source = 'purchase', paymentId = null }) {
    const id = randomId();
    const ts = nowIso();
    const res = await db.run(
      `INSERT OR IGNORE INTO entitlements (id, user_id, bouquet_id, source, payment_id, granted_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, userId, bouquetId, source, paymentId, ts]
    );
    const row = await db.first(
      'SELECT * FROM entitlements WHERE user_id = ? AND bouquet_id = ?',
      [userId, bouquetId]
    );
    return { entitlement: row, inserted: res.changes > 0 };
  }

  async function listUserEntitlements(userId) {
    return db.all(
      'SELECT * FROM entitlements WHERE user_id = ? ORDER BY granted_at DESC',
      [userId]
    );
  }

  async function revokeEntitlement({ userId, bouquetId }) {
    const res = await db.run(
      'DELETE FROM entitlements WHERE user_id = ? AND bouquet_id = ?',
      [userId, bouquetId]
    );
    return res.changes > 0;
  }

  // ---- Gifts ----
  async function createGift({
    slug,
    ownerUserId = null,
    locale = 'tr',
    payloadJson,
    lockSalt = null,
    lockHash = null,
    lockHint = null
  }) {
    const id = randomId();
    const ts = nowIso();
    await db.run(
      `INSERT INTO gifts
        (id, slug, owner_user_id, locale, payload_json, lock_salt, lock_hash, lock_hint, open_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [id, slug, ownerUserId, locale, payloadJson, lockSalt, lockHash, lockHint, ts, ts]
    );
    return getGiftBySlug(slug);
  }

  async function getGiftBySlug(slug) {
    return db.first('SELECT * FROM gifts WHERE slug = ?', [slug]);
  }

  async function listGiftsByOwner(ownerUserId) {
    return db.all(
      'SELECT * FROM gifts WHERE owner_user_id = ? ORDER BY created_at DESC',
      [ownerUserId]
    );
  }

  async function updateGiftBySlug(slug, fields) {
    const existing = await getGiftBySlug(slug);
    if (!existing) return null;
    const ts = nowIso();
    await db.run(
      `UPDATE gifts
       SET locale = ?, payload_json = ?, lock_salt = ?, lock_hash = ?, lock_hint = ?, updated_at = ?
       WHERE slug = ?`,
      [
        fields.locale ?? existing.locale,
        fields.payloadJson ?? existing.payload_json,
        fields.lockSalt !== undefined ? fields.lockSalt : existing.lock_salt,
        fields.lockHash !== undefined ? fields.lockHash : existing.lock_hash,
        fields.lockHint !== undefined ? fields.lockHint : existing.lock_hint,
        ts,
        slug
      ]
    );
    return getGiftBySlug(slug);
  }

  async function updateGiftLock(slug, { lockSalt, lockHash }) {
    await db.run('UPDATE gifts SET lock_salt = ?, lock_hash = ? WHERE slug = ?', [lockSalt, lockHash, slug]);
  }

  async function incrementGiftOpenCount(slug) {
    await db.run(
      'UPDATE gifts SET open_count = open_count + 1, updated_at = ? WHERE slug = ?',
      [nowIso(), slug]
    );
  }

  async function deleteGiftBySlug(slug) {
    const res = await db.run('DELETE FROM gifts WHERE slug = ?', [slug]);
    return res.changes > 0;
  }

  // ---- Abuse Reports ----
  async function createAbuseReport({ giftSlug, reason, details = '', reporterIpHash = null }) {
    const id = randomId();
    const ts = nowIso();
    await db.run(
      `INSERT INTO abuse_reports (id, gift_slug, reason, details, reporter_ip_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, giftSlug, reason, details, reporterIpHash, ts]
    );
    return db.first('SELECT * FROM abuse_reports WHERE id = ?', [id]);
  }

  async function listAbuseReportsBySlug(giftSlug) {
    return db.all(
      'SELECT * FROM abuse_reports WHERE gift_slug = ? ORDER BY created_at DESC',
      [giftSlug]
    );
  }

  return {
    getUserById,
    getUserByEmail,
    findOrCreateOAuthUser,
    createSession,
    getSessionWithUser,
    deleteSession,
    purgeExpiredSessions,
    recordPaymentIdempotent,
    createPendingCheckout,
    getPaymentByCheckoutId,
    setPaymentStatus,
    grantEntitlement,
    revokeEntitlement,
    listUserEntitlements,
    createGift,
    getGiftBySlug,
    listGiftsByOwner,
    updateGiftBySlug,
    updateGiftLock,
    incrementGiftOpenCount,
    deleteGiftBySlug,
    createAbuseReport,
    listAbuseReportsBySlug
  };
}
