import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createApiApp } from '../server/app.js';
import { createGiftHtmlResponse, injectGiftMetaTags } from '../server/seo/metaTags.js';
import { matchRoute } from '../src/router.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_HTML = readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');

test('Router: /m/:slug resolves as masked gift and /g/:slug as direct gift', () => {
  const maskedRoute = matchRoute('/m/abc_123-XYZ');
  assert.equal(maskedRoute.name, 'gift');
  assert.equal(maskedRoute.slug, 'abc_123-XYZ');
  assert.equal(maskedRoute.masked, true);

  const directRoute = matchRoute('/g/abc_123-XYZ');
  assert.equal(directRoute.name, 'gift');
  assert.equal(directRoute.slug, 'abc_123-XYZ');
  assert.equal(directRoute.masked, false);
});

test('Social preview: masked /m/:slug HTML hides bouquet spoilers and sets noindex', async () => {
  const injected = injectGiftMetaTags(INDEX_HTML, { masked: true, origin: 'https://example.com' });
  assert.ok(injected.includes('<title>Sana Özel Bir Mesaj Var</title>'));
  assert.ok(injected.includes('property="og:title" content="Sana Özel Bir Mesaj Var"'));
  assert.ok(injected.includes('property="og:image" content="https://example.com/og-envelope.png"'));
  assert.ok(injected.includes('name="robots" content="noindex, nofollow"'));
  assert.equal(/buket|bouquet|lego/i.test(injected), false, 'Masked preview HTML must not spoil bouquet/LEGO');

  const res = createGiftHtmlResponse(INDEX_HTML, { masked: true, origin: 'https://example.com' });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('API: /api/public-config exposes normalized SHARE_ORIGIN and /m/:slug serves safe OG HTML', async () => {
  const app = createApiApp({
    repo: {},
    env: {
      SHARE_ORIGIN: 'https://sanaozel.example/',
      TURNSTILE_SITE_KEY: '0x4AAAAAA_public_site_key',
      TURNSTILE_SECRET_KEY: 'dummy-ts-key'
    },
    indexHtml: INDEX_HTML
  });

  const cfgRes = await app.fetch(new Request('https://app.example/api/public-config'));
  assert.equal(cfgRes.status, 200);
  const cfg = await cfgRes.json();
  assert.equal(cfg.shareOrigin, 'https://sanaozel.example');
  assert.equal(cfg.turnstileSiteKey, '0x4AAAAAA_public_site_key');
  assert.equal('turnstileSecretKey' in cfg, false);

  const htmlRes = await app.fetch(new Request('https://sanaozel.example/m/secret123'));
  assert.equal(htmlRes.status, 200);
  assert.equal(htmlRes.headers.get('x-robots-tag'), 'noindex, nofollow');
  const html = await htmlRes.text();
  assert.ok(html.includes('Sana Özel Bir Mesaj Var'));
  assert.ok(html.includes('https://sanaozel.example/og-envelope.png'));
  assert.equal(/buket|bouquet|lego/i.test(html), false);
});
