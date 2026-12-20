import assert from 'node:assert/strict';
import test from 'node:test';
import { startLocalServer } from '../server/localDev.js';

function sampleGift(extra = {}) {
  return {
    locale: 'tr',
    envelope: { recipientName: 'Ada', addressedTo: 'Sevgili Ada', deliveryTag: 'Özel', postageText: '1', sealLabel: 'Aç' },
    letter: { dateLabel: 'Bugün', greeting: 'Merhaba', paragraphs: ['Test mektubu'], closing: 'Sevgiler', signature: 'Gönderen' },
    atmosphere: { defaultMood: 'golden', defaultSnow: false, defaultChimes: false },
    bouquets: [{ kind: 'catalog', bouquetId: 'pembe-zambak-gul', title: 'Pembe Zambak', personalNote: 'Not' }],
    ...extra
  };
}

test('Turnstile skips in local dev when unconfigured and fails closed in production', async (t) => {
  const devSrv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: { NODE_ENV: 'development', SESSION_SECRET: 'dummy-turnstile-salt' }
  });
  const prodUnconfiguredSrv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: { NODE_ENV: 'production', SESSION_SECRET: 'dummy-turnstile-salt' }
  });
  t.after(async () => {
    await devSrv.close();
    await prodUnconfiguredSrv.close();
  });

  const devRes = await fetch(`${devSrv.baseUrl}/api/gifts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(sampleGift())
  });
  assert.equal(devRes.status, 201);

  const prodRes = await fetch(`${prodUnconfiguredSrv.baseUrl}/api/gifts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(sampleGift())
  });
  assert.equal(prodRes.status, 503);
  assert.equal((await prodRes.json()).error, 'turnstile_not_configured');
});

test('Turnstile enforces token, action, hostname, and fails closed on upstream error', async (t) => {
  let mockResponse = { status: 200, body: { success: true, action: 'create_gift', hostname: 'buket.example' } };
  const turnstileFetch = async () =>
    new Response(JSON.stringify(mockResponse.body), {
      status: mockResponse.status,
      headers: { 'Content-Type': 'application/json' }
    });

  const srv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    turnstileFetch,
    env: {
      NODE_ENV: 'production',
      SESSION_SECRET: 'dummy-turnstile-salt',
      TURNSTILE_SECRET_KEY: 'dummy-ts-key',
      TURNSTILE_HOSTNAMES: 'buket.example,localhost'
    }
  });
  t.after(async () => { await srv.close(); });

  const postGift = (headers = {}, extraBody = {}) =>
    fetch(`${srv.baseUrl}/api/gifts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(sampleGift(extraBody))
    });

  // Missing token -> 403
  assert.equal((await postGift()).status, 403);

  // Siteverify returns success: false -> 403
  mockResponse = { status: 200, body: { success: false, action: 'create_gift', hostname: 'buket.example' } };
  assert.equal((await postGift({ 'x-turnstile-token': 'tok-bad' })).status, 403);

  // Action mismatch -> 403
  mockResponse = { status: 200, body: { success: true, action: 'wrong_action', hostname: 'buket.example' } };
  assert.equal((await postGift({ 'x-turnstile-token': 'tok-act' })).status, 403);

  // Production strips localhost from expected hostnames -> 403
  mockResponse = { status: 200, body: { success: true, action: 'create_gift', hostname: 'localhost' } };
  assert.equal((await postGift({ 'x-turnstile-token': 'tok-local' })).status, 403);

  // Upstream 500 -> fail closed 403
  mockResponse = { status: 500, body: {} };
  assert.equal((await postGift({ 'x-turnstile-token': 'tok-err' })).status, 403);

  // Valid token + action + production hostname -> 201
  mockResponse = { status: 200, body: { success: true, action: 'create_gift', hostname: 'buket.example' } };
  const okGift = await postGift({ 'x-turnstile-token': 'tok-valid-1' });
  assert.equal(okGift.status, 201);
  const { slug } = await okGift.json();

  // Valid body cf-turnstile-response on /api/reports with action report_gift -> 201
  mockResponse = { status: 200, body: { success: true, action: 'report_gift', hostname: 'buket.example' } };
  const okReport = await fetch(`${srv.baseUrl}/api/reports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ slug, reason: 'spam', details: 'test', 'cf-turnstile-response': 'tok-valid-2' })
  });
  assert.equal(okReport.status, 201);
});
