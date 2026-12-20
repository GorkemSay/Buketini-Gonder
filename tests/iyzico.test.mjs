import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { SESSION_COOKIE_NAME, createApiApp } from '../server/app.js';
import { createRepository } from '../server/db/repository.js';
import { hmacSha256Hex } from '../server/payments/crypto.js';
import { IYZICO_INIT_PATH, IYZICO_RETRIEVE_PATH, computeIyzicoHppSignature, formatIyzicoPrice } from '../server/payments/iyzico.js';
import { sha256Hex } from '../server/security/crypto.js';
import { createSignedSessionToken } from '../server/security/oauth.js';

const BASE = 'https://app.test';
const API_BASE = 'https://iyzico.test';
const SESSION_SECRET = 'dummy-iyzico-session-salt';
const IYZ_SECRET = 'dummy-iyzico-secret-val';

/** Fake iyzico API. `retrieve` decides what the retrieve endpoint answers. */
function createFakeIyzico() {
  const fake = {
    calls: [],
    retrieve: null,
    down: false,
    async fetch(url, init) {
      const body = JSON.parse(init.body);
      fake.calls.push({ url, headers: init.headers, body, rawBody: init.body });
      if (fake.down) return new Response('down', { status: 503 });
      if (url === `${API_BASE}${IYZICO_INIT_PATH}`) {
        return Response.json({ status: 'success', token: `tok_${fake.calls.length}_abcdef`, paymentPageUrl: 'https://pay.iyzico.test/x' });
      }
      if (url === `${API_BASE}${IYZICO_RETRIEVE_PATH}`) {
        return Response.json({ status: 'success', token: body.token, ...fake.retrieve });
      }
      return new Response('nf', { status: 404 });
    }
  };
  return fake;
}

async function setup(envExtra = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const repo = createRepository(db);
  const iyz = createFakeIyzico();
  const app = createApiApp({
    repo,
    paymentFetch: iyz.fetch,
    env: {
      NODE_ENV: 'development',
      SESSION_SECRET,
      APP_URL: BASE,
      PAYMENT_PROVIDER: 'iyzico',
      PAYMENT_API_KEY: 'dummy-iyzico-api-key',
      PAYMENT_SECRET_KEY: IYZ_SECRET,
      PAYMENT_API_BASE: API_BASE,
      ...envExtra
    }
  });
  const { user } = await repo.findOrCreateOAuthUser({ provider: 'google', providerAccountId: 'buyer-1', email: 'buyer@x.test', displayName: 'Ada Lovelace' });
  const raw = `iyz_tok_${Math.random().toString(36).slice(2)}`;
  await repo.createSession({ id: await sha256Hex(raw), userId: user.id, expiresAt: new Date(Date.now() + 600_000).toISOString() });
  const cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(await createSignedSessionToken(raw, SESSION_SECRET))}`;
  const call = (path, { method = 'GET', body, form, headers = {}, withCookie = false } = {}) => app.fetch(new Request(`${BASE}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(form !== undefined ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
      ...(withCookie ? { cookie } : {}),
      ...headers
    },
    ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    ...(form !== undefined ? { body: new URLSearchParams(form).toString() } : {})
  }));
  const startCheckout = async (bouquetId = 'isiltili-gece-laleleri') => {
    const res = await call('/api/payments/checkout', { method: 'POST', body: { bouquetId }, withCookie: true });
    assert.equal(res.status, 201);
    return res.json();
  };
  const owned = async () => (await repo.listUserEntitlements(user.id)).map((r) => r.bouquet_id);
  return { app, repo, iyz, user, call, startCheckout, owned };
}

const PAID = { paymentStatus: 'SUCCESS', fraudStatus: 1, paidPrice: '19.0', currency: 'TRY', basketId: 'isiltili-gece-laleleri', paymentId: 'p1' };

test('iyzico: price formatting matches the SDK style', () => {
  assert.equal(formatIyzicoPrice(1900), '19.0');
  assert.equal(formatIyzicoPrice(1950), '19.5');
  assert.equal(formatIyzicoPrice(1999), '19.99');
});

test('iyzico: checkout init sends a signed, complete request and records a pending checkout', async () => {
  const { iyz, repo, startCheckout, owned } = await setup();
  const chk = await startCheckout();
  assert.equal(chk.provider, 'iyzico');
  assert.equal(chk.checkoutUrl, 'https://pay.iyzico.test/x');

  const { headers, body, rawBody } = iyz.calls[0];
  assert.equal(body.price, '19.0');
  assert.equal(body.paidPrice, '19.0');
  assert.equal(body.currency, 'TRY');
  assert.equal(body.callbackUrl, `${BASE}/api/payments/iyzico/callback`);
  assert.equal(body.basketItems[0].price, '19.0');
  assert.equal(body.basketItems[0].itemType, 'VIRTUAL');
  for (const f of ['id', 'name', 'surname', 'identityNumber', 'email', 'registrationAddress', 'city', 'country']) assert.ok(body.buyer[f], `buyer.${f}`);
  for (const f of ['contactName', 'city', 'country', 'address']) assert.ok(body.billingAddress[f], `billingAddress.${f}`);

  // IYZWSv2: base64("apiKey:..&randomKey:..&signature:HMAC(secret, rnd + path + body)")
  const decoded = atob(headers.Authorization.replace('IYZWSv2 ', ''));
  const [, rnd, sig] = decoded.match(/^apiKey:dummy-iyzico-api-key&randomKey:(\d+)&signature:([0-9a-f]{64})$/);
  assert.equal(headers['x-iyzi-rnd'], rnd);
  assert.equal(sig, await hmacSha256Hex(`${rnd}${IYZICO_INIT_PATH}${rawBody}`, IYZ_SECRET));

  const row = await repo.getPaymentByCheckoutId('iyzico', chk.checkoutId);
  assert.equal(row.status, 'pending');
  assert.equal(row.amount_minor, 1900);
  assert.deepEqual(await owned(), []);
});

test('iyzico: callback unlocks only after retrieve confirms payment, fraud check and amount', async () => {
  const { iyz, call, startCheckout, owned } = await setup();
  const chk = await startCheckout();

  // Fraud review pending: no unlock yet.
  iyz.retrieve = { ...PAID, fraudStatus: 0 };
  let res = await call('/api/payments/iyzico/callback', { method: 'POST', form: { token: chk.checkoutId }, headers: { origin: 'https://sandbox-api.iyzipay.com' } });
  assert.equal(res.status, 303);
  assert.match(res.headers.get('location'), /checkout_pending=1/);
  assert.deepEqual(await owned(), []);

  // Underpaid: never unlock.
  iyz.retrieve = { ...PAID, paidPrice: '1.0' };
  res = await call('/api/payments/iyzico/callback', { method: 'POST', form: { token: chk.checkoutId } });
  assert.match(res.headers.get('location'), /checkout_pending=1/);
  assert.deepEqual(await owned(), []);

  // Approved and matching: unlock.
  iyz.retrieve = PAID;
  res = await call('/api/payments/iyzico/callback', { method: 'POST', form: { token: chk.checkoutId } });
  assert.equal(res.headers.get('location'), `${BASE}/hesabim?checkout_success=1&bouquet=isiltili-gece-laleleri`);
  assert.deepEqual(await owned(), ['isiltili-gece-laleleri']);
});

test('iyzico: unknown tokens and failed payments never unlock', async () => {
  const { iyz, call, startCheckout, owned } = await setup();
  iyz.retrieve = PAID;
  let res = await call('/api/payments/iyzico/callback', { method: 'POST', form: { token: 'tok_not_ours_123' } });
  assert.match(res.headers.get('location'), /checkout_failed=1/);

  const chk = await startCheckout();
  iyz.retrieve = { ...PAID, paymentStatus: 'FAILURE' };
  res = await call('/api/payments/iyzico/callback', { method: 'POST', form: { token: chk.checkoutId } });
  assert.match(res.headers.get('location'), /checkout_failed=1/);

  // Once failed, a later "success" answer is ignored.
  iyz.retrieve = PAID;
  res = await call('/api/payments/iyzico/callback', { method: 'POST', form: { token: chk.checkoutId } });
  assert.match(res.headers.get('location'), /checkout_failed=1/);
  assert.deepEqual(await owned(), []);
});

test('iyzico: webhook needs a valid signature and is only a trigger to re-check', async () => {
  const { iyz, call, startCheckout, owned } = await setup();
  const chk = await startCheckout();
  const payload = { iyziEventType: 'CHECKOUT_FORM_AUTH', iyziPaymentId: 9, token: chk.checkoutId, paymentConversationId: 'c', status: 'SUCCESS' };
  const sig = await computeIyzicoHppSignature(payload, IYZ_SECRET);

  assert.equal((await call('/api/payments/webhook', { method: 'POST', body: payload })).status, 401);
  assert.equal((await call('/api/payments/webhook', { method: 'POST', body: payload, headers: { 'x-iyz-signature-v3': '00'.repeat(32) } })).status, 401);

  // Signed "SUCCESS" is not enough if iyzico's own record says otherwise.
  iyz.retrieve = { ...PAID, paymentStatus: 'FAILURE' };
  let res = await call('/api/payments/webhook', { method: 'POST', body: payload, headers: { 'x-iyz-signature-v3': sig } });
  assert.equal(res.status, 200);
  assert.deepEqual(await owned(), []);

  const chk2 = await startCheckout();
  const payload2 = { ...payload, token: chk2.checkoutId };
  iyz.retrieve = PAID;
  res = await call('/api/payments/webhook', { method: 'POST', body: payload2, headers: { 'x-iyz-signature-v3': await computeIyzicoHppSignature(payload2, IYZ_SECRET) } });
  assert.equal((await res.json()).state, 'paid');
  assert.deepEqual(await owned(), ['isiltili-gece-laleleri']);

  // iyzico unreachable: 502 so iyzico retries later.
  const chk3 = await startCheckout('kehribar-kalpli-zambaklar');
  const payload3 = { ...payload, token: chk3.checkoutId };
  iyz.down = true;
  res = await call('/api/payments/webhook', { method: 'POST', body: payload3, headers: { 'x-iyz-signature-v3': await computeIyzicoHppSignature(payload3, IYZ_SECRET) } });
  assert.equal(res.status, 502);
});

test('Edge rate-limit gate refuses floods before any database work; webhooks are exempt', async () => {
  let blocked = true;
  const limiter = { async limit() { return { success: !blocked }; } };
  const { call } = await setup({ API_RATE_LIMITER: limiter });

  const res = await call('/api/gifts/AAAAAAAAAAAAAAAAAAAAAA');
  assert.equal(res.status, 429);
  assert.equal(res.headers.get('retry-after'), '60');
  assert.equal((await call('/api/payments/webhook', { method: 'POST', body: {} })).status, 401);

  blocked = false;
  assert.equal((await call('/api/gifts/AAAAAAAAAAAAAAAAAAAAAA')).status, 404);

  // A broken binding fails open rather than taking the site down.
  const { call: call2 } = await setup({ API_RATE_LIMITER: { async limit() { throw new Error('boom'); } } });
  assert.equal((await call2('/api/health')).status, 200);
});
