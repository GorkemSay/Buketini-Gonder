import assert from 'node:assert/strict';
import test from 'node:test';
import { SESSION_COOKIE_NAME } from '../server/app.js';
import { startLocalServer } from '../server/localDev.js';
import { computeIyzicoWebhookSignature, hmacSha256Hex } from '../server/payments/crypto.js';
import { sha256Hex } from '../server/security/crypto.js';
import { createSignedSessionToken } from '../server/security/oauth.js';

async function makeUserSession(app, accountId, email) {
  const { user } = await app.repo.findOrCreateOAuthUser({
    provider: 'google',
    providerAccountId: accountId,
    email,
    displayName: 'Test Buyer'
  });
  const raw = `pay_tok_${accountId}_${Math.random().toString(36).slice(2)}`;
  await app.repo.createSession({
    id: await sha256Hex(raw),
    userId: user.id,
    expiresAt: new Date(Date.now() + 600_000).toISOString()
  });
  const signed = await createSignedSessionToken(raw, 'dummy-payment-session-salt');
  return { user, cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(signed)}` };
}

test('hosted checkout, signed webhooks (Lemon Squeezy, Paddle, iyzico), idempotency, and instant entitlement unlock', async (t) => {
  const paymentFetch = async (url) => {
    if (url.includes('lemonsqueezy.com')) {
      return new Response(JSON.stringify({
        data: { id: 'ls_chk_01', attributes: { url: 'https://checkout.lemonsqueezy.com/buy/test' } }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({}), { status: 500 });
  };

  const srv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    paymentFetch,
    env: {
      NODE_ENV: 'development',
      SESSION_SECRET: 'dummy-payment-session-salt',
      PAYMENT_PROVIDER: 'lemonsqueezy',
      PAYMENT_API_KEY: 'dummy-payment-api-key',
      PAYMENT_SECRET_KEY: 'dummy-payment-secret-val',
      PAYMENT_WEBHOOK_SECRET: 'dummy-webhook-secret-val'
    }
  });
  t.after(async () => { await srv.close(); });

  const api = (pathname, { method = 'GET', body, rawBody, headers = {}, cookie } = {}) =>
    fetch(`${srv.baseUrl}${pathname}`, {
      method,
      headers: {
        ...(body !== undefined || rawBody !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {}),
        ...headers
      },
      ...(rawBody !== undefined ? { body: rawBody } : body !== undefined ? { body: JSON.stringify(body) } : {})
    });

  // 1. Public config exposes safe metadata only
  const cfg = await (await api('/api/payments/config')).json();
  assert.equal(cfg.configured, true);
  assert.equal(cfg.provider, 'lemonsqueezy');
  assert.equal(cfg.mockEnabled, false);
  assert.equal(cfg.secret, undefined);

  const buyer = await makeUserSession(srv.app, 'buyer-1', 'buyer@example.com');

  // 2. Checkout guards: guest 401, free bouquet 400, valid premium 201 with server-authoritative price
  assert.equal((await api('/api/payments/checkout', { method: 'POST', body: { bouquetId: 'kristal-ay-niluferi' } })).status, 401);
  assert.equal((await api('/api/payments/checkout', { method: 'POST', body: { bouquetId: 'pembe-zambak-gul' }, cookie: buyer.cookie })).status, 400);
  const chkRes = await api('/api/payments/checkout', {
    method: 'POST',
    body: { bouquetId: 'kristal-ay-niluferi', returnTo: '/hesabim' },
    cookie: buyer.cookie
  });
  assert.equal(chkRes.status, 201);
  const chk = await chkRes.json();
  assert.equal(chk.amountMinor, 199);
  assert.equal(chk.currency, 'USD');
  assert.equal(chk.checkoutUrl, 'https://checkout.lemonsqueezy.com/buy/test');

  // Before webhook, creating a gift with premium bouquet is forbidden (403)
  const premiumGiftBody = {
    locale: 'tr',
    envelope: { recipientName: 'Ada', addressedTo: 'Sevgili Ada', deliveryTag: 'Özel', postageText: '1', sealLabel: 'Aç' },
    letter: { dateLabel: 'Bugün', greeting: 'Merhaba', paragraphs: ['Özel hediye'], closing: 'Sevgiler', signature: 'Alıcı' },
    atmosphere: { defaultMood: 'starlight', defaultSnow: false, defaultChimes: false },
    bouquets: [{ kind: 'catalog', bouquetId: 'kristal-ay-niluferi', title: 'Kristal Ay Nilüferi', personalNote: 'Not' }]
  };
  assert.equal((await api('/api/gifts', { method: 'POST', body: premiumGiftBody, cookie: buyer.cookie })).status, 403);

  // 3. Lemon Squeezy signed webhook + replay idempotency
  const lsPayload = JSON.stringify({
    meta: { event_name: 'order_created', custom_data: { user_id: buyer.user.id, bouquet_id: 'kristal-ay-niluferi' } },
    data: { id: 'ord_1001', attributes: { status: 'paid', total: 199, currency: 'USD', order_number: 1001 } }
  });
  assert.equal((await api('/api/payments/webhook', { method: 'POST', rawBody: lsPayload })).status, 401);
  const lsSig = await hmacSha256Hex(lsPayload, 'dummy-webhook-secret-val');
  assert.equal((await api('/api/payments/webhook', { method: 'POST', rawBody: `${lsPayload} `, headers: { 'x-signature': lsSig } })).status, 401);

  const wh1 = await api('/api/payments/webhook', { method: 'POST', rawBody: lsPayload, headers: { 'x-signature': lsSig } });
  assert.equal(wh1.status, 200);
  const wh1Data = await wh1.json();
  assert.equal(wh1Data.ok, true);
  assert.equal(wh1Data.idempotent, false);
  assert.equal(wh1Data.unlocked, true);

  // Replay exact same event -> idempotent true, no duplicate error
  const wh2 = await api('/api/payments/webhook', { method: 'POST', rawBody: lsPayload, headers: { 'x-signature': lsSig } });
  assert.equal(wh2.status, 200);
  assert.equal((await wh2.json()).idempotent, true);

  // Already-owned checkout returns 200 alreadyOwned
  const ownedChk = await api('/api/payments/checkout', { method: 'POST', body: { bouquetId: 'kristal-ay-niluferi' }, cookie: buyer.cookie });
  assert.equal(ownedChk.status, 200);
  assert.equal((await ownedChk.json()).alreadyOwned, true);

  // Now creating a gift with kristal-ay-niluferi succeeds (201)
  assert.equal((await api('/api/gifts', { method: 'POST', body: premiumGiftBody, cookie: buyer.cookie })).status, 201);

  // 4. Paddle webhook signature (rejects stale ts, accepts fresh ts)
  const paddleBody = JSON.stringify({
    event_id: 'evt_paddle_1',
    event_type: 'transaction.completed',
    data: {
      id: 'txn_1',
      status: 'completed',
      custom_data: { user_id: buyer.user.id, bouquet_id: 'altin-safak-kiraz-cicegi' },
      details: { totals: { total: '249', currency_code: 'USD' } }
    }
  });
  const staleTs = Math.floor(Date.now() / 1000) - 900;
  const staleH1 = await hmacSha256Hex(`${staleTs}:${paddleBody}`, 'dummy-webhook-secret-val');
  assert.equal((await api('/api/payments/webhook/paddle', { method: 'POST', rawBody: paddleBody, headers: { 'paddle-signature': `ts=${staleTs};h1=${staleH1}` } })).status, 401);

  const freshTs = Math.floor(Date.now() / 1000);
  const freshH1 = await hmacSha256Hex(`${freshTs}:${paddleBody}`, 'dummy-webhook-secret-val');
  const paddleRes = await api('/api/payments/webhook/paddle', { method: 'POST', rawBody: paddleBody, headers: { 'paddle-signature': `ts=${freshTs};h1=${freshH1}` } });
  assert.equal(paddleRes.status, 200);
  assert.equal((await paddleRes.json()).unlocked, true);

  // 5. iyzico webhook signature (X-IYZ-Signature-V3)
  const iyzPayloadObj = {
    iyziEventType: 'API_AUTH',
    paymentId: 'iyz_pay_77',
    paymentConversationId: `${buyer.user.id}:isiltili-gece-laleleri:nonce1`,
    status: 'SUCCESS',
    paidPrice: '19.00',
    currency: 'TRY'
  };
  const iyzRaw = JSON.stringify(iyzPayloadObj);
  const iyzSig = await computeIyzicoWebhookSignature(iyzPayloadObj, 'dummy-webhook-secret-val');
  const iyzRes = await api('/api/payments/webhook/iyzico', { method: 'POST', rawBody: iyzRaw, headers: { 'x-iyz-signature-v3': iyzSig } });
  assert.equal(iyzRes.status, 200);
  assert.equal((await iyzRes.json()).unlocked, true);

  const ents = await srv.app.repo.listUserEntitlements(buyer.user.id);
  assert.equal(ents.length, 3);

  // 6. Underpaid webhook is rejected (400) and refund webhook revokes entitlement
  const underpaidPayload = JSON.stringify({
    meta: { event_name: 'order_created', custom_data: { user_id: buyer.user.id, bouquet_id: 'kehribar-kalpli-zambaklar' } },
    data: { id: 'ord_underpaid', attributes: { status: 'paid', total: 10, currency: 'USD', order_number: 1002 } }
  });
  const underpaidSig = await hmacSha256Hex(underpaidPayload, 'dummy-webhook-secret-val');
  assert.equal((await api('/api/payments/webhook', { method: 'POST', rawBody: underpaidPayload, headers: { 'x-signature': underpaidSig } })).status, 400);

  const refundPayload = JSON.stringify({
    meta: { event_name: 'order_refunded', custom_data: { user_id: buyer.user.id, bouquet_id: 'kristal-ay-niluferi' } },
    data: { id: 'ord_1001_ref', attributes: { status: 'refunded', total: 199, currency: 'USD', order_number: 1001 } }
  });
  const refundSig = await hmacSha256Hex(refundPayload, 'dummy-webhook-secret-val');
  const refRes = await api('/api/payments/webhook', { method: 'POST', rawBody: refundPayload, headers: { 'x-signature': refundSig } });
  assert.equal(refRes.status, 200);
  const entsAfterRefund = await srv.app.repo.listUserEntitlements(buyer.user.id);
  assert.equal(entsAfterRefund.length, 2);
});

test('mock payment provider is strictly blocked in production and works in development', async (t) => {
  const prodSrv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: { NODE_ENV: 'production', SESSION_SECRET: 'dummy-payment-session-salt', PAYMENT_PROVIDER: 'mock' }
  });
  const devSrv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: { NODE_ENV: 'development', SESSION_SECRET: 'dummy-payment-session-salt', PAYMENT_PROVIDER: 'mock' }
  });
  t.after(async () => {
    await prodSrv.close();
    await devSrv.close();
  });

  const prodCfg = await (await fetch(`${prodSrv.baseUrl}/api/payments/config`)).json();
  assert.equal(prodCfg.configured, false);
  assert.equal(prodCfg.mockEnabled, false);
  assert.equal((await fetch(`${prodSrv.baseUrl}/api/payments/mock-complete`, { method: 'POST' })).status, 404);

  const devUser = await makeUserSession(devSrv.app, 'dev-buyer', 'devbuyer@example.com');
  const devRes = await fetch(`${devSrv.baseUrl}/api/payments/mock-complete`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: devUser.cookie },
    body: JSON.stringify({ bouquetId: 'kehribar-kalpli-zambaklar' })
  });
  assert.equal(devRes.status, 200);
  const devBody = await devRes.json();
  assert.equal(devBody.unlocked, true);
  assert.ok(devBody.entitlements.includes('kehribar-kalpli-zambaklar'));
});
