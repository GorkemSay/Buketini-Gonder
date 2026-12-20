import { readLimitedText } from '../security/body.js';
import { randomTokenBase64Url, sha256Hex } from '../security/crypto.js';
import { SECURITY_HEADERS, buildCookieHeader, jsonResponse, parseCookies } from '../security/headers.js';
import {
  OAUTH_PROVIDERS, OAUTH_STATE_COOKIE_NAME, buildProviderAuthUrl, createPkcePair,
  createSignedSessionToken, decodeBase64UrlJson, decodeJwtPayload, encodeBase64UrlJson,
  isDevMockAuthEnabled, sanitizeReturnTo, shouldUseSecureCookies, signValue,
  timingSafeEqualString, verifySignedValue
} from '../security/oauth.js';

const SESSION_COOKIE_NAME = 'bk_session';
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const OAUTH_STATE_MAX_AGE_SECONDS = 600;
const TOKEN_ENDPOINTS = Object.freeze({
  google: 'https://oauth2.googleapis.com/token',
  apple: 'https://appleid.apple.com/auth/token'
});

const getSessionSecret = (env) => (typeof env?.SESSION_SECRET === 'string' && env.SESSION_SECRET.trim() ? env.SESSION_SECRET : null);

function getProviderConfig(provider, env = {}) {
  if (provider === 'google' && env.GOOGLE_CLIENT_ID) {
    return { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET || '' };
  }
  if (provider === 'apple' && env.APPLE_CLIENT_ID) {
    return { clientId: env.APPLE_CLIENT_ID, clientSecret: env.APPLE_CLIENT_SECRET || '' };
  }
  return null;
}

const resolveCallbackUrl = (req, provider, env) =>
  `${(env?.APP_URL || new URL(req.url).origin).replace(/\/+$/, '')}/api/auth/callback/${provider}`;

function redirectResponse(location, setCookies = []) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
  for (const cookie of setCookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

const clearCookie = (name, request, env, path = '/', sameSite = 'Lax') =>
  buildCookieHeader(name, '', { maxAge: 0, httpOnly: true, secure: shouldUseSecureCookies(request, env), sameSite, path });

const serializeUser = (user) => ({
  id: user.id,
  email: user.email || null,
  displayName: user.display_name,
  avatarUrl: user.avatar_url || null
});

async function createSessionCookieForUser(userId, request, ctx) {
  const secret = getSessionSecret(ctx.env);
  if (!secret) throw new Error('SESSION_SECRET_MISSING');
  const rawToken = randomTokenBase64Url(32);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();
  await ctx.repo.createSession({ id: await sha256Hex(rawToken), userId, expiresAt });
  if (Math.random() < 0.1 && typeof ctx.repo.purgeExpiredSessions === 'function') {
    ctx.repo.purgeExpiredSessions().catch(() => {});
  }
  const signed = await createSignedSessionToken(rawToken, secret);
  return buildCookieHeader(SESSION_COOKIE_NAME, signed, {
    maxAge: SESSION_MAX_AGE_SECONDS, httpOnly: true, secure: shouldUseSecureCookies(request, ctx.env), sameSite: 'Lax', path: '/'
  });
}

async function readCallbackParams(request, url) {
  if (request.method.toUpperCase() !== 'POST') {
    return {
      code: url.searchParams.get('code') || '',
      state: url.searchParams.get('state') || '',
      error: url.searchParams.get('error') || '',
      userJson: ''
    };
  }
  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/x-www-form-urlencoded')) {
    return { code: '', state: '', error: 'invalid_content_type', userJson: '' };
  }
  const { text, tooLarge } = await readLimitedText(request, 16 * 1024);
  if (tooLarge) return { code: '', state: '', error: 'payload_too_large', userJson: '' };
  const form = new URLSearchParams(text);
  return { code: form.get('code') || '', state: form.get('state') || '', error: form.get('error') || '', userJson: form.get('user') || '' };
}

const VALID_ISSUERS = Object.freeze({
  google: new Set(['https://accounts.google.com', 'accounts.google.com']),
  apple: new Set(['https://appleid.apple.com'])
});

function validateIdTokenClaims(provider, claims, expectedClientId) {
  if (!claims || typeof claims !== 'object') return false;
  if (claims.iss && !VALID_ISSUERS[provider]?.has(String(claims.iss))) return false;
  if (claims.aud !== undefined) {
    const audList = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audList.includes(expectedClientId)) return false;
  }
  if (claims.exp !== undefined) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(Number(claims.exp)) || Number(claims.exp) <= nowSec - 60) return false;
  }
  return true;
}

function extractIdentity(provider, tokenData, appleUserJson, expectedClientId) {
  const claims = decodeJwtPayload(tokenData?.id_token);
  if (!validateIdTokenClaims(provider, claims, expectedClientId)) return null;
  const providerAccountId = typeof claims.sub === 'string' && claims.sub ? claims.sub : '';
  let email = typeof claims.email === 'string' ? claims.email : null;
  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  let displayName = typeof claims.name === 'string' ? claims.name : '';
  if (provider === 'apple' && appleUserJson) {
    try {
      const parsed = JSON.parse(appleUserJson);
      if (!email && typeof parsed?.email === 'string') email = parsed.email;
      const fullName = [parsed?.name?.firstName, parsed?.name?.lastName].filter(Boolean).join(' ').trim();
      if (!displayName && fullName) displayName = fullName;
    } catch { /* ignore malformed optional Apple user payload */ }
  }
  return {
    providerAccountId,
    email,
    emailVerified,
    displayName: displayName || (email ? email.split('@')[0] : 'Kullanıcı'),
    avatarUrl: typeof claims.picture === 'string' ? claims.picture : null
  };
}

export async function handleAuthStart(request, provider, ctx) {
  if (!OAUTH_PROVIDERS.includes(provider)) return jsonResponse({ error: 'unsupported_provider' }, { status: 404 });
  const secret = getSessionSecret(ctx.env);
  if (!secret) return jsonResponse({ error: 'session_not_configured' }, { status: 503 });
  const config = getProviderConfig(provider, ctx.env);
  if (!config) return jsonResponse({ error: 'oauth_provider_not_configured' }, { status: 503 });

  const state = randomTokenBase64Url(24);
  const { codeVerifier, codeChallenge } = await createPkcePair();
  const returnTo = sanitizeReturnTo(ctx.url.searchParams.get('returnTo'));
  const redirectUri = resolveCallbackUrl(request, provider, ctx.env);
  const signedState = await signValue(encodeBase64UrlJson({ provider, state, codeVerifier, returnTo }), secret);
  const secure = shouldUseSecureCookies(request, ctx.env);
  const stateCookie = buildCookieHeader(OAUTH_STATE_COOKIE_NAME, signedState, {
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS, httpOnly: true, secure, sameSite: provider === 'apple' && secure ? 'None' : 'Lax', path: '/api/auth'
  });
  return redirectResponse(buildProviderAuthUrl(provider, { clientId: config.clientId, redirectUri, state, codeChallenge }), [stateCookie]);
}

export async function handleAuthCallback(request, provider, ctx) {
  if (!OAUTH_PROVIDERS.includes(provider)) return jsonResponse({ error: 'unsupported_provider' }, { status: 404 });
  const secret = getSessionSecret(ctx.env);
  if (!secret) return jsonResponse({ error: 'session_not_configured' }, { status: 503 });
  const config = getProviderConfig(provider, ctx.env);
  if (!config) return jsonResponse({ error: 'oauth_provider_not_configured' }, { status: 503 });

  const secure = shouldUseSecureCookies(request, ctx.env);
  const clearedState = clearCookie(OAUTH_STATE_COOKIE_NAME, request, ctx.env, '/api/auth', provider === 'apple' && secure ? 'None' : 'Lax');
  const params = await readCallbackParams(request, ctx.url);
  if (params.error) return jsonResponse({ error: 'oauth_denied' }, { status: 400, headers: { 'Set-Cookie': clearedState } });

  const cookies = parseCookies(request.headers.get('cookie'));
  const stateData = decodeBase64UrlJson(await verifySignedValue(cookies[OAUTH_STATE_COOKIE_NAME], secret));
  if (!stateData || stateData.provider !== provider || !params.state || !timingSafeEqualString(params.state, stateData.state) || !params.code) {
    return jsonResponse({ error: 'invalid_oauth_state' }, { status: 400, headers: { 'Set-Cookie': clearedState } });
  }

  const tokenBody = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code,
    redirect_uri: resolveCallbackUrl(request, provider, ctx.env),
    client_id: config.clientId,
    code_verifier: stateData.codeVerifier
  });
  if (config.clientSecret) tokenBody.set('client_secret', config.clientSecret);

  const tokenRes = await (ctx.oauthFetch || fetch)(TOKEN_ENDPOINTS[provider], {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenBody.toString()
  });
  if (!tokenRes.ok) return jsonResponse({ error: 'oauth_token_exchange_failed' }, { status: 502, headers: { 'Set-Cookie': clearedState } });

  const identity = extractIdentity(provider, await tokenRes.json(), params.userJson, config.clientId);
  if (!identity || !identity.providerAccountId) return jsonResponse({ error: 'oauth_identity_missing' }, { status: 502, headers: { 'Set-Cookie': clearedState } });

  const { user } = await ctx.repo.findOrCreateOAuthUser({ provider, ...identity });
  const sessionCookie = await createSessionCookieForUser(user.id, request, ctx);
  return redirectResponse(sanitizeReturnTo(stateData.returnTo), [sessionCookie, clearedState]);
}

export async function handleAuthMe(_request, ctx) {
  const devMockAuthEnabled = isDevMockAuthEnabled(ctx.env);
  if (!ctx.user) return jsonResponse({ authenticated: false, user: null, entitlements: [], devMockAuthEnabled });
  const entRows = await ctx.repo.listUserEntitlements(ctx.user.id);
  return jsonResponse({ authenticated: true, user: serializeUser(ctx.user), entitlements: entRows.map((r) => r.bouquet_id), devMockAuthEnabled });
}

export async function handleAuthLogout(request, ctx) {
  if (ctx.session?.id) await ctx.repo.deleteSession(ctx.session.id);
  return jsonResponse({ ok: true }, { headers: { 'Set-Cookie': clearCookie(SESSION_COOKIE_NAME, request, ctx.env, '/') } });
}

export async function handleDevLogin(request, ctx) {
  if (!isDevMockAuthEnabled(ctx.env)) return jsonResponse({ error: 'not_found' }, { status: 404 });
  if (!getSessionSecret(ctx.env)) return jsonResponse({ error: 'session_not_configured' }, { status: 503 });

  let body = {};
  try {
    const { text: raw = '', tooLarge } = await readLimitedText(request, 16 * 1024);
    if (tooLarge) return jsonResponse({ error: 'payload_too_large' }, { status: 413 });
    if (raw.trim()) body = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: 'invalid_json' }, { status: 400 });
  }
  const email = typeof body.email === 'string' && body.email.includes('@') ? body.email.trim() : 'dev@local.invalid';
  const displayName = typeof body.displayName === 'string' && body.displayName.trim() ? body.displayName.trim().slice(0, 80) : 'Yerel Geliştirici';
  const providerAccountId = typeof body.providerAccountId === 'string' && body.providerAccountId.trim() ? body.providerAccountId.trim() : `dev:${email.toLowerCase()}`;

  const { user } = await ctx.repo.findOrCreateOAuthUser({ provider: 'dev', providerAccountId, email, displayName });
  const sessionCookie = await createSessionCookieForUser(user.id, request, ctx);
  const entRows = await ctx.repo.listUserEntitlements(user.id);
  return jsonResponse({ authenticated: true, user: serializeUser(user), entitlements: entRows.map((r) => r.bouquet_id) }, { headers: { 'Set-Cookie': sessionCookie } });
}

const SLUG_RE = /^[A-Za-z0-9_-]{8,64}$/;

export async function handleListMyGifts(_request, ctx) {
  if (!ctx.user) return jsonResponse({ error: 'auth_required' }, { status: 401 });
  const rows = await ctx.repo.listGiftsByOwner(ctx.user.id);
  const gifts = rows.map((row) => {
    let payload = {};
    try { payload = JSON.parse(row.payload_json); } catch { payload = {}; }
    const bouquets = Array.isArray(payload.bouquets) ? payload.bouquets : [];
    return {
      slug: row.slug,
      locale: row.locale,
      recipientName: payload.envelope?.recipientName || '',
      addressedTo: payload.envelope?.addressedTo || '',
      bouquetCount: bouquets.length,
      bouquetTitles: bouquets.map((b) => b.title).filter(Boolean),
      isLocked: Boolean(row.lock_hash),
      openCount: row.open_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  });
  return jsonResponse({ gifts });
}

export async function handleGetMyGift(_request, slug, ctx) {
  if (!ctx.user) return jsonResponse({ error: 'auth_required' }, { status: 401 });
  if (!SLUG_RE.test(slug)) return jsonResponse({ error: 'not_found' }, { status: 404 });
  const row = await ctx.repo.getGiftBySlug(slug);
  if (!row) return jsonResponse({ error: 'not_found' }, { status: 404 });
  if (row.owner_user_id !== ctx.user.id) return jsonResponse({ error: 'forbidden' }, { status: 403 });
  const payload = JSON.parse(row.payload_json);
  return jsonResponse({
    slug: row.slug,
    hasLock: Boolean(row.lock_hash),
    lockHint: row.lock_hint || '',
    openCount: row.open_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    gift: { ...payload, lock: null }
  });
}
