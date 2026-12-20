import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkFileContent, checkFilePath } from '../scripts/check-public-safety.mjs';
import { SESSION_COOKIE_NAME } from '../server/app.js';
import { startLocalServer } from '../server/localDev.js';
import { sha256Hex } from '../server/security/crypto.js';
import { createSignedSessionToken } from '../server/security/oauth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '..', 'src');

function listJsFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listJsFiles(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

function makeGift(overrides = {}) {
  return {
    locale: 'tr',
    envelope: { recipientName: 'Ada', addressedTo: 'Sevgili Ada', deliveryTag: 'Özel', postageText: '1', sealLabel: 'Aç' },
    letter: { dateLabel: 'Bugün', greeting: 'Merhaba', paragraphs: ['Test mektubu'], closing: 'Sevgiler', signature: 'Gönderen' },
    atmosphere: { defaultMood: 'golden', defaultSnow: false, defaultChimes: false },
    bouquets: [{ kind: 'catalog', bouquetId: 'pembe-zambak-gul', title: 'Pembe Zambak', personalNote: 'Not', secretPs: '', pins: [{ id: 'p1', label: 'Gül', text: 'Not' }] }],
    ...overrides
  };
}

test('Security: static DOM XSS sink audit across src/', () => {
  const forbidden = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval)\b|\bnew\s+Function\b/;
  const files = listJsFiles(SRC_DIR);
  assert.ok(files.length > 20);
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    assert.equal(forbidden.test(content), false, `Unsafe sink found in ${path.relative(SRC_DIR, file)}`);
  }
});

test('Security: XSS payloads, premium bypass, anti-clone, PIN throttle, and invalid webhook rejection', async (t) => {
  const srv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: {
      NODE_ENV: 'development',
      SESSION_SECRET: 'dummy-security-suite-salt',
      PAYMENT_PROVIDER: 'lemonsqueezy',
      PAYMENT_API_KEY: 'dummy-payment-api-key',
      PAYMENT_SECRET_KEY: 'dummy-payment-secret-val',
      PAYMENT_WEBHOOK_SECRET: 'dummy-webhook-secret-val'
    }
  });
  t.after(async () => { await srv.close(); });

  const api = (pathname, { method = 'GET', body, rawBody, headers = {}, ip = '198.51.100.10', cookie } = {}) =>
    fetch(`${srv.baseUrl}${pathname}`, {
      method,
      headers: {
        'x-forwarded-for': ip,
        ...(body !== undefined || rawBody !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {}),
        ...headers
      },
      ...(rawBody !== undefined ? { body: rawBody } : body !== undefined ? { body: JSON.stringify(body) } : {})
    });

  // Create authenticated unentitled user
  const { user } = await srv.app.repo.findOrCreateOAuthUser({
    provider: 'google',
    providerAccountId: 'sec-user-1',
    email: 'sec@example.com',
    displayName: 'Sec User'
  });
  const rawTok = 'sec_raw_token_123456';
  await srv.app.repo.createSession({ id: await sha256Hex(rawTok), userId: user.id, expiresAt: new Date(Date.now() + 600_000).toISOString() });
  const signedTok = await createSignedSessionToken(rawTok, 'dummy-security-suite-salt');
  const userCookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(signedTok)}`;

  // 1. XSS payloads stored safely as JSON with strict security headers
  const xssStr = '<img src=x onerror=alert(1)><script>alert(1)</script>';
  const xssGift = makeGift({
    envelope: { recipientName: xssStr.slice(0, 60), addressedTo: xssStr, deliveryTag: 'Özel', postageText: '1', sealLabel: 'Aç' },
    letter: { dateLabel: 'Bugün', greeting: xssStr, paragraphs: [xssStr], closing: 'Sevgiler', signature: xssStr.slice(0, 60) },
    bouquets: [{ kind: 'catalog', bouquetId: 'pembe-zambak-gul', title: xssStr.slice(0, 80), personalNote: xssStr, secretPs: xssStr, pins: [{ id: 'p1', label: '<b>Pin</b>', text: xssStr }] }]
  });
  const xssCreate = await api('/api/gifts', { method: 'POST', body: xssGift, cookie: userCookie });
  assert.equal(xssCreate.status, 201);
  const { slug: xssSlug } = await xssCreate.json();

  const xssGet = await api(`/api/gifts/${xssSlug}`);
  assert.equal(xssGet.status, 200);
  assert.ok(xssGet.headers.get('content-type')?.includes('application/json'));
  assert.equal(xssGet.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(xssGet.headers.get('x-frame-options'), 'DENY');
  assert.equal(xssGet.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.ok(xssGet.headers.get('content-security-policy')?.includes("script-src 'self'"));
  assert.ok(xssGet.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"));

  // 2. Premium entitlement bypass rejected for ALL 4 premium bouquets + PATCH + unsigned cookie
  const premiumIds = ['isiltili-gece-laleleri', 'kehribar-kalpli-zambaklar', 'kristal-ay-niluferi', 'altin-safak-kiraz-cicegi'];
  for (const pid of premiumIds) {
    const premPayload = makeGift({ bouquets: [{ kind: 'catalog', bouquetId: pid, title: 'Prem', personalNote: 'x' }] });
    assert.equal((await api('/api/gifts', { method: 'POST', body: premPayload, ip: '198.51.100.11' })).status, 403);
    assert.equal((await api('/api/gifts', { method: 'POST', body: premPayload, ip: '198.51.100.12', cookie: userCookie })).status, 403);
  }
  assert.equal((await api(`/api/gifts/${xssSlug}`, {
    method: 'PATCH',
    body: { bouquets: [{ kind: 'catalog', bouquetId: 'kristal-ay-niluferi', title: 'Bypass', personalNote: 'x' }] },
    cookie: userCookie
  })).status, 403);
  assert.equal((await api(`/api/gifts/${xssSlug}`, {
    method: 'PATCH',
    body: { locale: 'en' },
    cookie: `${SESSION_COOKIE_NAME}=${rawTok}`
  })).status, 401);

  // 3. Anti-clone rejection for all 3 premium wraps & unknown shader fields
  for (const wrapId of ['velvet-obsidian-luminous', 'frosted-crystal-dome', 'pearl-gold-filigree']) {
    const clone = makeGift({
      bouquets: [{
        kind: 'custom', title: 'Clone', personalNote: 'x',
        recipe: { mainFlowers: [{ flowerId: 'rose', count: 5 }], fillers: [], foliageId: 'eucalyptus', wrapId, ribbonHex: '#bf6350' }
      }]
    });
    assert.equal((await api('/api/gifts', { method: 'POST', body: clone, ip: '198.51.100.13' })).status, 400);
  }
  const unknownPropClone = makeGift({
    bouquets: [{
      kind: 'custom', title: 'Glow', personalNote: 'x',
      recipe: { mainFlowers: [{ flowerId: 'rose', count: 5 }], fillers: [], foliageId: 'eucalyptus', wrapId: 'cream-linen', ribbonHex: '#bf6350', emissive: true }
    }]
  });
  assert.equal((await api('/api/gifts', { method: 'POST', body: unknownPropClone, ip: '198.51.100.14' })).status, 400);

  // 4. PIN brute-force throttle + leak-free locked GET
  const lockRes = await api('/api/gifts', { method: 'POST', body: makeGift({ lock: { secret: '7788', hint: 'Sayı' } }), ip: '198.51.100.15' });
  const { slug: lockSlug } = await lockRes.json();
  const lockedView = await (await api(`/api/gifts/${lockSlug}`, { ip: '198.51.100.16' })).json();
  assert.equal(lockedView.locked, true);
  assert.equal(lockedView.gift, undefined);
  assert.equal(lockedView.lock_hash, undefined);
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await api(`/api/gifts/${lockSlug}/unlock`, { method: 'POST', body: { secret: '0000' }, ip: '198.51.100.16' })).status, 403);
  }
  const throttled = await api(`/api/gifts/${lockSlug}/unlock`, { method: 'POST', body: { secret: '7788' }, ip: '198.51.100.16' });
  assert.equal(throttled.status, 429);
  assert.ok(Number(throttled.headers.get('retry-after')) >= 1);

  // 5. Invalid webhook signatures rejected across all 3 providers with zero entitlements granted
  const fakeWh = JSON.stringify({ meta: { event_name: 'order_created', custom_data: { user_id: user.id, bouquet_id: 'kristal-ay-niluferi' } }, data: { id: 'f1', attributes: { status: 'paid' } } });
  assert.equal((await api('/api/payments/webhook/lemonsqueezy', { method: 'POST', rawBody: fakeWh, headers: { 'x-signature': 'deadbeef' } })).status, 401);
  assert.equal((await api('/api/payments/webhook/paddle', { method: 'POST', rawBody: fakeWh, headers: { 'paddle-signature': 'ts=100;h1=deadbeef' } })).status, 401);
  // iyzico webhooks are refused outright unless iyzico is the active provider
  // (signature checks with iyzico active are covered in tests/iyzico.test.mjs).
  assert.equal((await api('/api/payments/webhook/iyzico', { method: 'POST', rawBody: fakeWh, headers: { 'x-iyz-signature-v3': 'deadbeef' } })).status, 404);
  assert.equal((await srv.app.repo.listUserEntitlements(user.id)).length, 0);
});

test('Security: public-safety scanner catches forbidden paths and leaked secrets', () => {
  for (const badPath of ['wrangler.toml', '.wrangler/state', '.env', '.dev.vars', 'DEPLOYMENT_PRIVATE_GUIDE.md', 'cert.key']) {
    assert.ok(checkFilePath(badPath).length > 0, `Expected path violation for ${badPath}`);
  }
  assert.equal(checkFilePath('.env.example').length, 0);

  const secretSamples = [
    '-----BEGIN ' + 'PRIVATE KEY-----',
    'database_' + 'id = "1234567890abcdef12345678"',
    '[[d1_' + 'databases]]',
    'TURNSTILE_SECRET_' + 'KEY=1234567890abcdef1234',
    'GOCSPX' + '-1234567890abcdefghij1234',
    'whsec' + '_1234567890abcdef1234',
    'SESSION_' + 'SECRET=superRealSecretValue12345'
  ];
  for (const sample of secretSamples) {
    assert.ok(checkFileContent('sample.txt', sample).length > 0, `Expected content violation for ${sample.slice(0, 12)}`);
  }
});
