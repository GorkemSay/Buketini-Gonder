import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiApp } from '../server/app.js';
import { createRepository } from '../server/db/repository.js';
import { LOCK_HASH_ITERATIONS, hashSecret, verifySecret } from '../server/security/crypto.js';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const BASE = 'https://app.test';

function makeApp(env = {}, opts = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const repo = createRepository(db);
  return createApiApp({
    repo,
    env: { NODE_ENV: 'development', SESSION_SECRET: 'dummy-hardening-salt', ...env },
    ...opts
  });
}

function giftBody(lock = null) {
  return {
    locale: 'tr',
    envelope: { recipientName: 'Ada', addressedTo: 'Sevgili Ada', deliveryTag: 'Özel', postageText: '1', sealLabel: 'Aç' },
    letter: { greeting: 'Merhaba', paragraphs: ['Test'], closing: 'Sevgiler', signature: 'Ben' },
    bouquets: [{ kind: 'catalog', bouquetId: 'pembe-zambak-gul', title: 'Pembe', personalNote: '' }],
    ...(lock ? { lock } : {})
  };
}

const post = (app, path, body, headers = {}) => app.fetch(new Request(`${BASE}${path}`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body)
}));

test('Hardening: Worker-generated API responses carry HSTS', async () => {
  const app = makeApp();
  const res = await app.fetch(new Request(`${BASE}/api/health`));
  assert.match(res.headers.get('strict-transport-security') || '', /max-age=\d+/);
});

test('Hardening: chunked bodies without Content-Length are capped at 64 KB', async () => {
  const app = makeApp();
  const chunk = new TextEncoder().encode('x'.repeat(16 * 1024));
  let sent = 0;
  const stream = new ReadableStream({
    pull(controller) {
      if (sent >= 10) { controller.close(); return; }
      sent += 1;
      controller.enqueue(chunk);
    }
  });
  const req = new Request(`${BASE}/api/gifts`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: stream, duplex: 'half'
  });
  assert.equal(req.headers.get('content-length'), null);
  const res = await app.fetch(req);
  assert.equal(res.status, 413);
  assert.ok(sent < 10, 'reader must stop pulling once the cap is exceeded');
});

test('Hardening: unlock attempts are capped per gift across rotating IPs', async () => {
  const app = makeApp();
  const created = await post(app, '/api/gifts', giftBody({ secret: '1234', hint: '' }));
  assert.equal(created.status, 201);
  const { slug } = await created.json();

  const statuses = [];
  for (let i = 0; i < 21; i += 1) {
    const res = await post(app, `/api/gifts/${slug}/unlock`, { secret: 'wrong' }, { 'cf-connecting-ip': `10.0.0.${i}` });
    statuses.push(res.status);
  }
  assert.deepEqual(statuses.slice(0, 20), Array(20).fill(403));
  assert.equal(statuses[20], 429);

  // Even the right PIN from a fresh IP is throttled for this gift now.
  const fresh = await post(app, `/api/gifts/${slug}/unlock`, { secret: '1234' }, { 'cf-connecting-ip': '10.9.9.9' });
  assert.equal(fresh.status, 429);
});

async function legacyPbkdf2(secret, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' }, key, 256);
  return Buffer.from(bits).toString('hex');
}

test('Hardening: gift lock hashing fits the Workers CPU budget', async () => {
  assert.ok(LOCK_HASH_ITERATIONS <= 25_000, 'lock hashing must stay well under the 10 ms Free-plan CPU limit');
  const { salt, hash } = await hashSecret('1234');
  assert.match(salt, new RegExp(`^pbkdf2\\$${LOCK_HASH_ITERATIONS}\\$[0-9a-f]{32}$`));
  assert.equal(await verifySecret('1234', salt, hash), true);
  assert.equal(await verifySecret('4321', salt, hash), false);
  assert.equal(await verifySecret('1234', 'pbkdf2$10$abcd', hash), false, 'reject absurdly low round counts');
});

test('Hardening: legacy 100k-round locks still open and are upgraded on unlock', async () => {
  const app = makeApp();
  const created = await post(app, '/api/gifts', giftBody({ secret: 'eski-sifre', hint: '' }));
  const { slug } = await created.json();

  // Rewrite the row to the pre-upgrade format: bare hex salt + 100k rounds.
  const legacySalt = '00112233445566778899aabbccddeeff';
  await app.repo.updateGiftLock(slug, { lockSalt: legacySalt, lockHash: await legacyPbkdf2('eski-sifre', legacySalt) });

  const wrong = await post(app, `/api/gifts/${slug}/unlock`, { secret: 'yanlis' });
  assert.equal(wrong.status, 403);
  assert.equal((await app.repo.getGiftBySlug(slug)).lock_salt, legacySalt, 'failed attempts must not touch the hash');

  const ok = await post(app, `/api/gifts/${slug}/unlock`, { secret: 'eski-sifre' });
  assert.equal(ok.status, 200);
  const row = await app.repo.getGiftBySlug(slug);
  assert.match(row.lock_salt, new RegExp(`^pbkdf2\\$${LOCK_HASH_ITERATIONS}\\$`));

  const again = await post(app, `/api/gifts/${slug}/unlock`, { secret: 'eski-sifre' });
  assert.equal(again.status, 200);
});

test('Hardening: edge rate-limit gate refuses floods before any database work', async () => {
  let blocked = true;
  const app = makeApp({ API_RATE_LIMITER: { async limit() { return { success: !blocked }; } } });
  const res = await app.fetch(new Request(`${BASE}/api/gifts/AAAAAAAAAAAAAAAAAAAAAA`));
  assert.equal(res.status, 429);
  assert.equal(res.headers.get('retry-after'), '60');

  blocked = false;
  assert.equal((await app.fetch(new Request(`${BASE}/api/gifts/AAAAAAAAAAAAAAAAAAAAAA`))).status, 404);

  // A broken binding fails open rather than taking the site down.
  const broken = makeApp({ API_RATE_LIMITER: { async limit() { throw new Error('boom'); } } });
  assert.equal((await broken.fetch(new Request(`${BASE}/api/health`))).status, 200);
});

test('Hardening: a corrupt stored gift returns a clean 500 instead of throwing', async () => {
  const { handleGetMyGift } = await import('../server/routes/auth.js');
  const slug = 'AAAAAAAAAAAAAAAAAAAAAA';
  const brokenRow = { slug, owner_user_id: 'u1', payload_json: '{broken', lock_hash: null, open_count: 0 };
  const ctx = { user: { id: 'u1' }, repo: { getGiftBySlug: async () => brokenRow } };
  const own = await handleGetMyGift(new Request(`${BASE}/api/me/gifts/${slug}`), slug, ctx);
  assert.equal(own.status, 500);
  assert.equal((await own.json()).error, 'gift_unreadable');

  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const repo = createRepository(db);
  await repo.createGift({ slug, payloadJson: JSON.stringify(giftBody()) });
  db.prepare('UPDATE gifts SET payload_json = ? WHERE slug = ?').run('not json', slug);
  const app = createApiApp({ repo, env: { NODE_ENV: 'development', SESSION_SECRET: 'dummy-hardening-salt' } });
  const res = await app.fetch(new Request(`${BASE}/api/gifts/${slug}`));
  assert.equal(res.status, 500);
  assert.equal((await res.json()).error, 'gift_unreadable');
  assert.equal((await repo.getGiftBySlug(slug)).open_count, 0);
});

test('Hardening: a partial PATCH keeps fields it does not mention', async () => {
  const { updateGiftSchema } = await import('../shared/schemas.js');
  const onlyLocale = updateGiftSchema.parse({ locale: 'en' });
  assert.deepEqual(Object.keys(onlyLocale), ['locale']);
  const onlyBouquets = updateGiftSchema.parse({ bouquets: giftBody().bouquets });
  assert.equal(onlyBouquets.locale, undefined);
  assert.equal(onlyBouquets.atmosphere, undefined);
  assert.equal(updateGiftSchema.safeParse({ unknown: 1 }).success, false);
});

test('Builder limits: 5 main varieties, 3 fillers and 25 stems are the ceiling', async () => {
  const { customBouquetRecipeSchema } = await import('../shared/schemas.js');
  const recipe = (mainFlowers, fillers) => ({ mainFlowers, fillers, foliageId: 'eucalyptus', wrapId: 'blush-tissue', ribbonHex: '#bf6350' });
  const mains5 = ['rose', 'tulip', 'peony', 'lotus', 'iris'].map((flowerId) => ({ flowerId, count: 4 }));
  const fillers3 = ['lavender', 'daisy', 'mimosa'].map((flowerId, i) => ({ flowerId, count: i === 0 ? 3 : 1 }));
  assert.equal(customBouquetRecipeSchema.safeParse(recipe(mains5, fillers3)).success, true); // 20 + 5 = 25
  const over = fillers3.map((f, i) => (i === 1 ? { ...f, count: 2 } : f));
  assert.equal(customBouquetRecipeSchema.safeParse(recipe(mains5, over)).success, false); // 26 stems
  const mains6 = [...mains5.map((m) => ({ ...m, count: 1 })), { flowerId: 'poppy', count: 1 }];
  assert.equal(customBouquetRecipeSchema.safeParse(recipe(mains6, [])).success, false);
  const fillers4 = [...fillers3.map((f) => ({ ...f, count: 1 })), { flowerId: 'sakura', count: 1 }];
  assert.equal(customBouquetRecipeSchema.safeParse(recipe(mains5.map((m) => ({ ...m, count: 1 })), fillers4)).success, false);
});
