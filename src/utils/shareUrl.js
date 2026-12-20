function cleanOrigin(raw) {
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

let cachedShareOrigin = cleanOrigin(
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_SHARE_ORIGIN) || ''
);
let fetchPromise = null;

export function getShareOrigin() {
  return cachedShareOrigin;
}

export async function loadShareOrigin() {
  if (cachedShareOrigin) return cachedShareOrigin;
  if (fetchPromise) return fetchPromise;
  if (typeof fetch !== 'function') return '';
  fetchPromise = fetch('/api/public-config', { credentials: 'same-origin' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      const next = cleanOrigin(data?.shareOrigin || '');
      if (next) cachedShareOrigin = next;
      return cachedShareOrigin;
    })
    .catch(() => '')
    .finally(() => { fetchPromise = null; });
  return fetchPromise;
}

export function buildGiftShareUrl(slug, { masked = true, origin = '' } = {}) {
  const safeSlug = encodeURIComponent(String(slug || 'onizleme'));
  const fallbackOrigin = cleanOrigin(origin) || (typeof window !== 'undefined' ? window.location.origin : '');
  const base = masked ? (cachedShareOrigin || fallbackOrigin) : fallbackOrigin;
  const prefix = masked ? '/m/' : '/g/';
  return `${base}${prefix}${safeSlug}`;
}
