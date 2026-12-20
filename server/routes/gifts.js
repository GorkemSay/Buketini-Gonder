import {
  abuseReportSchema,
  createGiftSchema,
  unlockGiftSchema,
  updateGiftSchema,
  validateGiftEntitlements
} from '../../shared/schemas.js';
import { generateGiftSlug, hashSecret, lockHashNeedsUpgrade, sha256Hex, verifySecret } from '../security/crypto.js';
import { readLimitedText } from '../security/body.js';
import { getClientIp } from '../security/rateLimit.js';
import { jsonResponse } from '../security/headers.js';
import { extractTurnstileToken, stripTurnstileFields, verifyTurnstile } from '../security/turnstile.js';

const MAX_BODY_BYTES = 64 * 1024;
const SLUG_RE = /^[A-Za-z0-9_-]{8,64}$/;

async function readJsonBody(request) {
  const { text, tooLarge } = await readLimitedText(request, MAX_BODY_BYTES);
  if (tooLarge) {
    return { errorResponse: jsonResponse({ error: 'payload_too_large' }, { status: 413 }) };
  }
  if (!text.trim()) {
    return { errorResponse: jsonResponse({ error: 'invalid_json' }, { status: 400 }) };
  }
  try {
    return { data: JSON.parse(text) };
  } catch {
    return { errorResponse: jsonResponse({ error: 'invalid_json' }, { status: 400 }) };
  }
}

async function getOwnedBouquetIds(repo, user) {
  if (!user) return [];
  const rows = await repo.listUserEntitlements(user.id);
  return rows.map((row) => row.bouquet_id);
}

function toPublicGiftResponse(row) {
  const payload = JSON.parse(row.payload_json);
  return {
    slug: row.slug,
    locked: false,
    hasLock: Boolean(row.lock_hash),
    lockHint: row.lock_hint || '',
    openCount: row.open_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    gift: { ...payload, lock: null }
  };
}

function toLockedGiftResponse(row) {
  const payload = JSON.parse(row.payload_json);
  return {
    slug: row.slug,
    locked: true,
    hasLock: true,
    lockHint: row.lock_hint || '',
    locale: row.locale,
    envelope: payload.envelope,
    atmosphere: { defaultMood: payload.atmosphere?.defaultMood || 'golden' },
    createdAt: row.created_at
  };
}

async function enforceLimit(rateLimiter, key, limit, windowMs) {
  const res = await rateLimiter.check({ key, limit, windowMs });
  if (res.allowed) return null;
  return jsonResponse(
    { error: 'rate_limited', retryAfterSec: res.retryAfterSec },
    { status: 429, headers: { 'Retry-After': String(res.retryAfterSec) } }
  );
}

export async function handleCreateGift(request, ctx) {
  const ip = getClientIp(request);
  const limited = await enforceLimit(ctx.rateLimiter, `create:${ip}`, 15, 15 * 60_000);
  if (limited) return limited;

  const { data, errorResponse } = await readJsonBody(request);
  if (errorResponse) return errorResponse;

  const tsRes = await verifyTurnstile(request, {
    env: ctx.env,
    token: extractTurnstileToken(request, data),
    expectedAction: 'create_gift',
    clientIp: ip,
    turnstileFetch: ctx.turnstileFetch || fetch
  });
  if (!tsRes.ok) return jsonResponse({ error: tsRes.error }, { status: tsRes.status });

  const parsed = createGiftSchema.safeParse(stripTurnstileFields(data));
  if (!parsed.success) {
    return jsonResponse({ error: 'validation_failed', issues: parsed.error.issues }, { status: 400 });
  }

  const ownedIds = await getOwnedBouquetIds(ctx.repo, ctx.user);
  const ent = validateGiftEntitlements(parsed.data, ownedIds);
  if (!ent.ok) {
    return jsonResponse(
      { error: 'premium_entitlement_required', missingPremiumIds: ent.missingPremiumIds },
      { status: 403 }
    );
  }

  let lockSalt = null;
  let lockHash = null;
  let lockHint = null;
  if (parsed.data.lock) {
    const hashed = await hashSecret(parsed.data.lock.secret);
    lockSalt = hashed.salt;
    lockHash = hashed.hash;
    lockHint = parsed.data.lock.hint || '';
  }

  const storedPayload = { ...parsed.data, lock: null };
  const slug = generateGiftSlug();
  const row = await ctx.repo.createGift({
    slug,
    ownerUserId: ctx.user?.id ?? null,
    locale: parsed.data.locale,
    payloadJson: JSON.stringify(storedPayload),
    lockSalt,
    lockHash,
    lockHint
  });

  return jsonResponse(
    {
      slug: row.slug,
      url: `/g/${row.slug}`,
      hasLock: Boolean(row.lock_hash),
      createdAt: row.created_at
    },
    { status: 201 }
  );
}

export async function handleGetGift(request, slug, ctx) {
  if (!SLUG_RE.test(slug)) return jsonResponse({ error: 'not_found' }, { status: 404 });
  const ip = getClientIp(request);
  const limited = await enforceLimit(ctx.rateLimiter, `get:${ip}`, 60, 60_000);
  if (limited) return limited;

  const row = await ctx.repo.getGiftBySlug(slug);
  if (!row) return jsonResponse({ error: 'not_found' }, { status: 404 });

  if (row.lock_hash) {
    return jsonResponse(toLockedGiftResponse(row));
  }
  await ctx.repo.incrementGiftOpenCount(slug);
  return jsonResponse(toPublicGiftResponse({ ...row, open_count: Number(row.open_count || 0) + 1 }));
}

export async function handleUnlockGift(request, slug, ctx) {
  if (!SLUG_RE.test(slug)) return jsonResponse({ error: 'not_found' }, { status: 404 });
  const ip = getClientIp(request);
  // Strict brute-force limits: 5 attempts per 15 minutes per IP + slug, plus a
  // per-gift ceiling across all IPs so rotating addresses cannot keep guessing.
  const limited = await enforceLimit(ctx.rateLimiter, `unlock:${ip}:${slug}`, 5, 15 * 60_000)
    || await enforceLimit(ctx.rateLimiter, `unlock-gift:${slug}`, 20, 60 * 60_000);
  if (limited) return limited;

  const { data, errorResponse } = await readJsonBody(request);
  if (errorResponse) return errorResponse;

  const parsed = unlockGiftSchema.safeParse(data);
  if (!parsed.success) {
    return jsonResponse({ error: 'validation_failed', issues: parsed.error.issues }, { status: 400 });
  }

  const row = await ctx.repo.getGiftBySlug(slug);
  if (!row) return jsonResponse({ error: 'not_found' }, { status: 404 });

  if (row.lock_hash) {
    const ok = await verifySecret(parsed.data.secret, row.lock_salt, row.lock_hash);
    if (!ok) return jsonResponse({ error: 'invalid_secret' }, { status: 403 });
    if (lockHashNeedsUpgrade(row.lock_salt) && typeof ctx.repo.updateGiftLock === 'function') {
      // Legacy 100k-round hash: re-hash once with the cheaper current cost.
      const upgraded = await hashSecret(parsed.data.secret);
      await ctx.repo.updateGiftLock(slug, { lockSalt: upgraded.salt, lockHash: upgraded.hash });
    }
  }

  await ctx.repo.incrementGiftOpenCount(slug);
  return jsonResponse(toPublicGiftResponse({ ...row, open_count: Number(row.open_count || 0) + 1 }));
}

export async function handleUpdateGift(request, slug, ctx) {
  if (!ctx.user) return jsonResponse({ error: 'auth_required' }, { status: 401 });
  if (!SLUG_RE.test(slug)) return jsonResponse({ error: 'not_found' }, { status: 404 });

  const existing = await ctx.repo.getGiftBySlug(slug);
  if (!existing) return jsonResponse({ error: 'not_found' }, { status: 404 });
  if (existing.owner_user_id !== ctx.user.id) {
    return jsonResponse({ error: 'forbidden' }, { status: 403 });
  }

  const { data, errorResponse } = await readJsonBody(request);
  if (errorResponse) return errorResponse;

  const patchParsed = updateGiftSchema.safeParse(data);
  if (!patchParsed.success) {
    return jsonResponse({ error: 'validation_failed', issues: patchParsed.error.issues }, { status: 400 });
  }

  const currentPayload = JSON.parse(existing.payload_json);
  const merged = {
    ...currentPayload,
    ...patchParsed.data,
    lock: patchParsed.data.lock !== undefined ? patchParsed.data.lock : null
  };
  const fullParsed = createGiftSchema.safeParse(merged);
  if (!fullParsed.success) {
    return jsonResponse({ error: 'validation_failed', issues: fullParsed.error.issues }, { status: 400 });
  }

  const ownedIds = await getOwnedBouquetIds(ctx.repo, ctx.user);
  const ent = validateGiftEntitlements(fullParsed.data, ownedIds);
  if (!ent.ok) {
    return jsonResponse(
      { error: 'premium_entitlement_required', missingPremiumIds: ent.missingPremiumIds },
      { status: 403 }
    );
  }

  const updateFields = {
    locale: fullParsed.data.locale,
    payloadJson: JSON.stringify({ ...fullParsed.data, lock: null })
  };
  if (patchParsed.data.lock === null) {
    updateFields.lockSalt = null;
    updateFields.lockHash = null;
    updateFields.lockHint = null;
  } else if (patchParsed.data.lock) {
    const hashed = await hashSecret(patchParsed.data.lock.secret);
    updateFields.lockSalt = hashed.salt;
    updateFields.lockHash = hashed.hash;
    updateFields.lockHint = patchParsed.data.lock.hint || '';
  }

  const updated = await ctx.repo.updateGiftBySlug(slug, updateFields);
  return jsonResponse(toPublicGiftResponse(updated));
}

export async function handleDeleteGift(_request, slug, ctx) {
  if (!ctx.user) return jsonResponse({ error: 'auth_required' }, { status: 401 });
  if (!SLUG_RE.test(slug)) return jsonResponse({ error: 'not_found' }, { status: 404 });

  const existing = await ctx.repo.getGiftBySlug(slug);
  if (!existing) return jsonResponse({ error: 'not_found' }, { status: 404 });
  if (existing.owner_user_id !== ctx.user.id) {
    return jsonResponse({ error: 'forbidden' }, { status: 403 });
  }

  await ctx.repo.deleteGiftBySlug(slug);
  return jsonResponse({ deleted: true, slug });
}

export async function handleCreateReport(request, ctx) {
  const ip = getClientIp(request);
  const limited = await enforceLimit(ctx.rateLimiter, `report:${ip}`, 10, 60 * 60_000);
  if (limited) return limited;

  const { data, errorResponse } = await readJsonBody(request);
  if (errorResponse) return errorResponse;

  const tsRes = await verifyTurnstile(request, {
    env: ctx.env,
    token: extractTurnstileToken(request, data),
    expectedAction: 'report_gift',
    clientIp: ip,
    turnstileFetch: ctx.turnstileFetch || fetch
  });
  if (!tsRes.ok) return jsonResponse({ error: tsRes.error }, { status: tsRes.status });

  const parsed = abuseReportSchema.safeParse(stripTurnstileFields(data));
  if (!parsed.success) {
    return jsonResponse({ error: 'validation_failed', issues: parsed.error.issues }, { status: 400 });
  }

  const ipSalt = ctx.env?.SESSION_SECRET || 'buketini-ip-salt';
  const reporterIpHash = await sha256Hex(`${ipSalt}:${ip}`);
  const row = await ctx.repo.createAbuseReport({
    giftSlug: parsed.data.slug,
    reason: parsed.data.reason,
    details: parsed.data.details,
    reporterIpHash
  });
  return jsonResponse({ reported: true, id: row.id }, { status: 201 });
}
