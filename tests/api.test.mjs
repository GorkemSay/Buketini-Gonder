import assert from 'node:assert/strict';
import test from 'node:test';
import { startLocalServer } from '../server/localDev.js';
import { SESSION_COOKIE_NAME } from '../server/app.js';
import { sha256Hex } from '../server/security/crypto.js';
import { createSignedSessionToken } from '../server/security/oauth.js';

const TEST_SESSION_SECRET = 'dummy-local-test-salt';

function makeSampleGift(overrides = {}) {
  return {
    locale: 'tr',
    envelope: {
      recipientName: 'Ada',
      addressedTo: 'Sevgili Ada',
      deliveryTag: 'Özel Teslimat',
      postageText: '1 Buket',
      sealLabel: 'Aç'
    },
    letter: {
      dateLabel: 'Sana Özel',
      greeting: 'Merhaba,',
      paragraphs: ['Çok gizli ve özel bir mektup.'],
      closing: 'Sevgiyle,',
      signature: 'Gönderen'
    },
    atmosphere: {
      defaultMood: 'golden',
      defaultSnow: false,
      defaultChimes: false
    },
    bouquets: [
      {
        kind: 'catalog',
        bouquetId: 'pembe-zambak-gul',
        title: 'Pembe Zambak & Gül',
        personalNote: 'Güzel bir not.',
        secretPs: 'Gizli not.',
        pins: [{ id: 'pin-1', label: 'Zambak', text: 'Sıcak bir gülümseme.' }]
      }
    ],
    ...overrides
  };
}

async function createSessionCookie(app, providerAccountId, email) {
  const { user } = await app.repo.findOrCreateOAuthUser({
    provider: 'google',
    providerAccountId,
    email,
    displayName: email.split('@')[0]
  });
  const rawToken = `tok_${providerAccountId}_${Math.random().toString(36).slice(2)}`;
  const expiresAt = new Date(Date.now() + 600_000).toISOString();
  await app.repo.createSession({
    id: await sha256Hex(rawToken),
    userId: user.id,
    expiresAt
  });
  const signedToken = await createSignedSessionToken(rawToken, TEST_SESSION_SECRET);
  return { user, cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(signedToken)}` };
}

test('full HTTP gift CRUD, security headers, entitlements, PIN throttle, and reports', async (t) => {
  const srv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: { SESSION_SECRET: 'dummy-local-test-salt' }
  });
  t.after(async () => { await srv.close(); });

  const apiFetch = (pathname, { method = 'GET', body, ip = '10.0.1.1', cookie, rawBody } = {}) =>
    fetch(`${srv.baseUrl}${pathname}`, {
      method,
      headers: {
        'x-forwarded-for': ip,
        ...(body !== undefined || rawBody !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {})
      },
      ...(rawBody !== undefined ? { body: rawBody } : body !== undefined ? { body: JSON.stringify(body) } : {})
    });

  // 1. Health check & strict security headers
  const healthRes = await apiFetch('/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(healthRes.headers.get('referrer-policy'), 'no-referrer');
  assert.ok(healthRes.headers.get('content-security-policy')?.includes("default-src 'self'"));

  const owner = await createSessionCookie(srv.app, 'owner-1', 'owner@example.com');
  const other = await createSessionCookie(srv.app, 'other-1', 'other@example.com');

  // 2. Free gift create (catalog + custom) & read + open counter
  const mixedGift = makeSampleGift({
    bouquets: [
      makeSampleGift().bouquets[0],
      {
        kind: 'custom',
        title: 'Özel Tasarım',
        personalNote: 'Senin için.',
        secretPs: '',
        pins: [],
        recipe: {
          mainFlowers: [{ flowerId: 'rose', variantId: 'blush', count: 3 }, { flowerId: 'tulip', variantId: 'butter', count: 2 }],
          fillers: [],
          foliageId: 'eucalyptus',
          wrapId: 'cream-linen',
          ribbonHex: '#bf6350'
        }
      }
    ]
  });
  const createRes = await apiFetch('/api/gifts', { method: 'POST', body: mixedGift, cookie: owner.cookie });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.slug.length, 22);

  const read1 = await apiFetch(`/api/gifts/${created.slug}`);
  assert.equal(read1.status, 200);
  const read1Body = await read1.json();
  assert.equal(read1Body.openCount, 1);
  assert.equal(read1Body.gift.bouquets.length, 2);

  // 3. Anti-clone rejection, invalid JSON, oversize body
  const cloneGift = makeSampleGift({
    bouquets: [{
      kind: 'custom', title: 'Clone', personalNote: 'x',
      recipe: {
        mainFlowers: [{ flowerId: 'rose', count: 5 }],
        fillers: [], foliageId: 'eucalyptus',
        wrapId: 'velvet-obsidian-luminous', ribbonHex: '#bf6350'
      }
    }]
  });
  assert.equal((await apiFetch('/api/gifts', { method: 'POST', body: cloneGift })).status, 400);
  assert.equal((await apiFetch('/api/gifts', { method: 'POST', rawBody: '{bad-json' })).status, 400);
  assert.equal((await apiFetch('/api/gifts', { method: 'POST', rawBody: 'x'.repeat(70 * 1024) })).status, 413);

  // 4. Premium entitlement enforcement
  const premGift = makeSampleGift({
    bouquets: [{ kind: 'catalog', bouquetId: 'kristal-ay-niluferi', title: 'Kristal Nilüfer', personalNote: 'Destek' }]
  });
  assert.equal((await apiFetch('/api/gifts', { method: 'POST', body: premGift, cookie: owner.cookie })).status, 403);
  await srv.app.repo.grantEntitlement({ userId: owner.user.id, bouquetId: 'kristal-ay-niluferi' });
  assert.equal((await apiFetch('/api/gifts', { method: 'POST', body: premGift, cookie: owner.cookie })).status, 201);

  // 5. PIN-locked gift + leak-free GET + brute-force 429 throttle
  const lockedPayload = makeSampleGift({ lock: { secret: '2026', hint: 'Tanışma yılı' } });
  const lockCreate = await apiFetch('/api/gifts', { method: 'POST', body: lockedPayload, ip: '10.0.2.1', cookie: owner.cookie });
  assert.equal(lockCreate.status, 201);
  const { slug: lockSlug } = await lockCreate.json();

  const rawRow = await srv.app.repo.getGiftBySlug(lockSlug);
  assert.ok(!rawRow.payload_json.includes('2026'));

  const lockedGet = await (await apiFetch(`/api/gifts/${lockSlug}`, { ip: '10.0.2.2' })).json();
  assert.equal(lockedGet.locked, true);
  assert.equal(lockedGet.gift, undefined);
  assert.equal(lockedGet.lockHint, 'Tanışma yılı');

  for (let i = 0; i < 5; i += 1) {
    assert.equal((await apiFetch(`/api/gifts/${lockSlug}/unlock`, { method: 'POST', body: { secret: '9999' }, ip: '10.0.2.2' })).status, 403);
  }
  const throttled = await apiFetch(`/api/gifts/${lockSlug}/unlock`, { method: 'POST', body: { secret: '2026' }, ip: '10.0.2.2' });
  assert.equal(throttled.status, 429);
  assert.ok(Number(throttled.headers.get('retry-after')) >= 1);

  const unlocked = await apiFetch(`/api/gifts/${lockSlug}/unlock`, { method: 'POST', body: { secret: '2026' }, ip: '10.0.2.9' });
  assert.equal(unlocked.status, 200);
  assert.equal((await unlocked.json()).gift.letter.paragraphs[0], 'Çok gizli ve özel bir mektup.');

  // 6. Owner-only PATCH & DELETE + entitlement re-check on PATCH
  assert.equal((await apiFetch(`/api/gifts/${created.slug}`, { method: 'PATCH', body: { locale: 'en' } })).status, 401);
  assert.equal((await apiFetch(`/api/gifts/${created.slug}`, { method: 'PATCH', body: { locale: 'en' }, cookie: other.cookie })).status, 403);
  const unownedPremPatch = { bouquets: [{ kind: 'catalog', bouquetId: 'altin-safak-kiraz-cicegi', title: 'Altın', personalNote: 'x' }] };
  assert.equal((await apiFetch(`/api/gifts/${created.slug}`, { method: 'PATCH', body: unownedPremPatch, cookie: owner.cookie })).status, 403);
  assert.equal((await apiFetch(`/api/gifts/${created.slug}`, { method: 'PATCH', body: { locale: 'en' }, cookie: owner.cookie })).status, 200);
  assert.equal((await apiFetch(`/api/gifts/${created.slug}`, { method: 'DELETE', cookie: other.cookie })).status, 403);
  assert.equal((await apiFetch(`/api/gifts/${created.slug}`, { method: 'DELETE', cookie: owner.cookie })).status, 200);
  assert.equal((await apiFetch(`/api/gifts/${created.slug}`)).status, 404);

  // 7. Abuse reports hash client IP
  const repRes = await apiFetch('/api/reports', { method: 'POST', body: { slug: lockSlug, reason: 'spam', details: 'test' }, ip: '203.0.113.42' });
  assert.equal(repRes.status, 201);
  const reports = await srv.app.repo.listAbuseReportsBySlug(lockSlug);
  assert.equal(reports.length, 1);
  assert.ok(reports[0].reporter_ip_hash && !reports[0].reporter_ip_hash.includes('203.0.113.42'));
});
