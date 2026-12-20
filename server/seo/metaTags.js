import { SECURITY_HEADERS } from '../security/headers.js';

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function normalizeShareOrigin(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

export function getGiftPreviewMeta({ masked = true, origin = '' } = {}) {
  const safeOrigin = normalizeShareOrigin(origin);
  const image = safeOrigin ? `${safeOrigin}/og-envelope.png` : '/og-envelope.png';
  if (masked) {
    return {
      siteName: 'Özel Teslimat',
      title: 'Sana Özel Bir Mesaj Var',
      description: 'Açmak için dokun — sadece senin için hazırlandı.',
      image
    };
  }
  return {
    siteName: 'Özel Teslimat',
    title: 'Sana Özel Bir Hediye',
    description: 'Açmak için dokun — senin için özel bir sürpriz hazırlandı.',
    image
  };
}

export function injectGiftMetaTags(html, { masked = true, origin = '' } = {}) {
  const meta = getGiftPreviewMeta({ masked, origin });
  const titleText = escapeAttr(meta.title);
  const descText = escapeAttr(meta.description);
  const siteText = escapeAttr(meta.siteName);
  const imgUrl = escapeAttr(meta.image);

  let out = String(html || '');
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${titleText}</title>`);
  out = out.replace(/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${descText}" />`);
  out = out.replace(/<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${titleText}" />`);
  out = out.replace(/<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${descText}" />`);
  out = out.replace(/<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${imgUrl}" />`);

  const extraTags = [
    `<meta name="robots" content="noindex, nofollow" />`,
    `<meta property="og:site_name" content="${siteText}" />`,
    `<meta name="twitter:title" content="${titleText}" />`,
    `<meta name="twitter:description" content="${descText}" />`,
    `<meta name="twitter:image" content="${imgUrl}" />`
  ].join('\n    ');

  if (/<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `    ${extraTags}\n  </head>`);
  }
  return out;
}

export function createGiftHtmlResponse(html, { masked = true, origin = '' } = {}) {
  const body = injectGiftMetaTags(html, { masked, origin });
  const headers = new Headers(SECURITY_HEADERS);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'private, no-store');
  headers.set('x-robots-tag', 'noindex, nofollow');
  return new Response(body, { status: 200, headers });
}
