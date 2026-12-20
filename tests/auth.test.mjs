import assert from 'node:assert/strict';
import test from 'node:test';
import { startLocalServer } from '../server/localDev.js';
import { encodeBase64UrlJson } from '../server/security/oauth.js';

const TEST_SECRET = 'dummy-oauth-test-salt';

function makeFakeJwt(payload) {
  const header = encodeBase64UrlJson({ alg: 'RS256', typ: 'JWT' });
  const body = encodeBase64UrlJson(payload);
  return `${header}.${body}.fakesig`;
}

function getCookiePair(res, name) {
  const all = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const raw of all) {
    const first = raw.split(';')[0];
    if (first.startsWith(`${name}=`)) return { pair: first, raw };
  }
  return null;
}

test('OAuth PKCE Google & Apple flows, signed cookies, logout, dev-login guard, and /api/me/gifts', async (t) => {
  const capturedTokenCalls = [];
  const oauthFetch = async (url, init) => {
    const params = new URLSearchParams(init.body);
    capturedTokenCalls.push({ url, params });
    if (url.includes('googleapis.com')) {
      return new Response(JSON.stringify({
        id_token: makeFakeJwt({
          iss: 'https://accounts.google.com',
          aud: 'dummy-google-client',
          exp: Math.floor(Date.now() / 1000) + 3600,
          sub: 'google-sub-123',
          email: 'ada@example.com',
          email_verified: true,
          name: 'Ada Lovelace',
          picture: 'https://example.com/ada.png'
        })
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({
      id_token: makeFakeJwt({
        iss: 'https://appleid.apple.com',
        aud: 'dummy-apple-client',
        exp: Math.floor(Date.now() / 1000) + 3600,
        sub: 'apple-sub-456',
        email: 'appleuser@example.com',
        email_verified: true
      })
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  const srv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    oauthFetch,
    env: {
      NODE_ENV: 'development',
      SESSION_SECRET: TEST_SECRET,
      GOOGLE_CLIENT_ID: 'dummy-google-client',
      GOOGLE_CLIENT_SECRET: 'dummy-google-val',
      APPLE_CLIENT_ID: 'dummy-apple-client',
      DEV_MOCK_AUTH: 'false'
    }
  });
  t.after(async () => { await srv.close(); });

  const req = (pathname, opts = {}) =>
    fetch(`${srv.baseUrl}${pathname}`, { redirect: 'manual', ...opts });

  // 1. Google OAuth start sets signed HttpOnly state cookie and PKCE S256 redirect
  const gStart = await req('/api/auth/google?returnTo=//evil.example/phish');
  assert.equal(gStart.status, 302);
  const gLoc = new URL(gStart.headers.get('location'));
  assert.equal(gLoc.origin, 'https://accounts.google.com');
  assert.equal(gLoc.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(gLoc.searchParams.get('code_challenge'));
  const gState = gLoc.searchParams.get('state');
  const gStateCookie = getCookiePair(gStart, 'bk_oauth_state');
  assert.ok(gStateCookie);
  assert.ok(/HttpOnly/i.test(gStateCookie.raw));
  assert.ok(/SameSite=Lax/i.test(gStateCookie.raw));

  // 2. Reject missing or mismatched OAuth state
  const badState1 = await req(`/api/auth/callback/google?code=abc&state=${gState}`);
  assert.equal(badState1.status, 400);
  const badState2 = await req('/api/auth/callback/google?code=abc&state=wrong', {
    headers: { cookie: gStateCookie.pair }
  });
  assert.equal(badState2.status, 400);

  // 3. Valid Google callback sanitizes open redirect -> /hesabim and issues signed bk_session
  const gCb = await req(`/api/auth/callback/google?code=gcode1&state=${encodeURIComponent(gState)}`, {
    headers: { cookie: gStateCookie.pair }
  });
  assert.equal(gCb.status, 302);
  assert.equal(gCb.headers.get('location'), '/hesabim');
  assert.equal(capturedTokenCalls[0].params.get('code'), 'gcode1');
  assert.ok(capturedTokenCalls[0].params.get('code_verifier'));

  const sessionCookie = getCookiePair(gCb, 'bk_session');
  assert.ok(sessionCookie);
  assert.ok(/HttpOnly/i.test(sessionCookie.raw));
  assert.ok(/SameSite=Lax/i.test(sessionCookie.raw));

  // 4. /api/auth/me works with valid cookie and rejects tampered cookie
  const meOk = await (await req('/api/auth/me', { headers: { cookie: sessionCookie.pair } })).json();
  assert.equal(meOk.authenticated, true);
  assert.equal(meOk.user.email, 'ada@example.com');
  assert.equal(meOk.user.displayName, 'Ada Lovelace');
  assert.equal(meOk.devMockAuthEnabled, false);

  const meTampered = await (await req('/api/auth/me', {
    headers: { cookie: `${sessionCookie.pair.slice(0, -1)}x` }
  })).json();
  assert.equal(meTampered.authenticated, false);

  // 5. /api/me/gifts requires auth & lists owner gifts
  assert.equal((await req('/api/me/gifts')).status, 401);
  const giftRes = await req('/api/gifts', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: sessionCookie.pair },
    body: JSON.stringify({
      locale: 'tr',
      envelope: { recipientName: 'Deniz', addressedTo: 'Sevgili Deniz', deliveryTag: 'Özel', postageText: '1', sealLabel: 'Aç' },
      letter: { dateLabel: 'Bugün', greeting: 'Merhaba', paragraphs: ['Test notu'], closing: 'Sevgiler', signature: 'Ada' },
      atmosphere: { defaultMood: 'golden', defaultSnow: false, defaultChimes: false },
      bouquets: [{ kind: 'catalog', bouquetId: 'pembe-zambak-gul', title: 'Pembe Zambak', personalNote: 'Not' }]
    })
  });
  assert.equal(giftRes.status, 201);
  const { gifts } = await (await req('/api/me/gifts', { headers: { cookie: sessionCookie.pair } })).json();
  assert.equal(gifts.length, 1);
  assert.equal(gifts[0].recipientName, 'Deniz');
  assert.equal(gifts[0].bouquetCount, 1);

  // 6. Apple OAuth form_post callback
  const aStart = await req('/api/auth/apple?returnTo=/studyo');
  assert.equal(aStart.status, 302);
  const aLoc = new URL(aStart.headers.get('location'));
  assert.equal(aLoc.origin, 'https://appleid.apple.com');
  assert.equal(aLoc.searchParams.get('response_mode'), 'form_post');
  const aStateCookie = getCookiePair(aStart, 'bk_oauth_state');
  const form = new URLSearchParams({
    code: 'acode1',
    state: aLoc.searchParams.get('state'),
    user: JSON.stringify({ name: { firstName: 'Ece', lastName: 'Yılmaz' }, email: 'appleuser@example.com' })
  });
  const aCb = await req('/api/auth/callback/apple', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: aStateCookie.pair },
    body: form.toString()
  });
  assert.equal(aCb.status, 302);
  assert.equal(aCb.headers.get('location'), '/studyo');
  const appleSession = getCookiePair(aCb, 'bk_session');
  const aMe = await (await req('/api/auth/me', { headers: { cookie: appleSession.pair } })).json();
  assert.equal(aMe.authenticated, true);
  assert.equal(aMe.user.displayName, 'Ece Yılmaz');

  // 6b. Owner-only GET /api/me/gifts/:slug returns locked gift without incrementing openCount
  const lockedGiftRes = await req('/api/gifts', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: sessionCookie.pair },
    body: JSON.stringify({
      locale: 'tr',
      envelope: { recipientName: 'Mert', addressedTo: 'Sevgili Mert', deliveryTag: 'Özel', postageText: '1', sealLabel: 'Aç' },
      letter: { dateLabel: 'Bugün', greeting: 'Selam', paragraphs: ['Gizli düzenleme metni'], closing: 'Sevgiler', signature: 'Ada' },
      atmosphere: { defaultMood: 'starlight', defaultSnow: true, defaultChimes: false },
      lock: { secret: '4321', hint: 'Sayı' },
      bouquets: [{ kind: 'catalog', bouquetId: 'pembe-zambak-gul', title: 'Pembe Zambak', personalNote: 'Not' }]
    })
  });
  assert.equal(lockedGiftRes.status, 201);
  const { slug: lockedSlug } = await lockedGiftRes.json();
  assert.equal((await req(`/api/me/gifts/${lockedSlug}`)).status, 401);
  assert.equal((await req(`/api/me/gifts/${lockedSlug}`, { headers: { cookie: appleSession.pair } })).status, 403);
  const ownerEditRes = await req(`/api/me/gifts/${lockedSlug}`, { headers: { cookie: sessionCookie.pair } });
  assert.equal(ownerEditRes.status, 200);
  const ownerEditData = await ownerEditRes.json();
  assert.equal(ownerEditData.hasLock, true);
  assert.equal(ownerEditData.openCount, 0);
  assert.equal(ownerEditData.gift.letter.paragraphs[0], 'Gizli düzenleme metni');

  // 7. Logout invalidates DB session & clears cookie
  const logoutRes = await req('/api/auth/logout', {
    method: 'POST',
    headers: { cookie: sessionCookie.pair }
  });
  assert.equal(logoutRes.status, 200);
  const afterLogout = await (await req('/api/auth/me', { headers: { cookie: sessionCookie.pair } })).json();
  assert.equal(afterLogout.authenticated, false);

  // 8. DEV_MOCK_AUTH disabled -> 404
  assert.equal((await req('/api/auth/dev-login', { method: 'POST' })).status, 404);
});

test('DEV_MOCK_AUTH works only when explicitly enabled outside production', async (t) => {
  const prodSrv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: { NODE_ENV: 'production', SESSION_SECRET: TEST_SECRET, DEV_MOCK_AUTH: 'true' }
  });
  const devSrv = await startLocalServer({
    dbPath: ':memory:',
    port: 0,
    env: { NODE_ENV: 'development', SESSION_SECRET: TEST_SECRET, DEV_MOCK_AUTH: 'true' }
  });
  t.after(async () => {
    await prodSrv.close();
    await devSrv.close();
  });

  const prodRes = await fetch(`${prodSrv.baseUrl}/api/auth/dev-login`, { method: 'POST' });
  assert.equal(prodRes.status, 404);

  const devRes = await fetch(`${devSrv.baseUrl}/api/auth/dev-login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'local@example.com', displayName: 'Test Kullanıcı' })
  });
  assert.equal(devRes.status, 200);
  const body = await devRes.json();
  assert.equal(body.authenticated, true);
  assert.equal(body.user.displayName, 'Test Kullanıcı');
  const devCookie = getCookiePair(devRes, 'bk_session');
  assert.ok(devCookie);
});
