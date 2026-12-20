/**
 * Thin browser client for /api/gifts endpoints.
 * Falls back cleanly when running static frontend without the API server.
 */

export async function requestJson(url, options = {}) {
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data, networkError: false };
  } catch {
    return { ok: false, status: 0, data: null, networkError: true };
  }
}

export async function publishGift(giftPayload, { turnstileToken = '' } = {}) {
  return requestJson('/api/gifts', {
    method: 'POST',
    headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : {},
    body: JSON.stringify(giftPayload)
  });
}

export async function fetchGiftBySlug(slug) {
  return requestJson(`/api/gifts/${encodeURIComponent(slug)}`, { method: 'GET' });
}

export async function unlockGiftBySlug(slug, secret) {
  return requestJson(`/api/gifts/${encodeURIComponent(slug)}/unlock`, {
    method: 'POST',
    body: JSON.stringify({ secret })
  });
}

export async function updateGift(slug, patchPayload) {
  return requestJson(`/api/gifts/${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    body: JSON.stringify(patchPayload)
  });
}

export async function deleteGift(slug) {
  return requestJson(`/api/gifts/${encodeURIComponent(slug)}`, {
    method: 'DELETE'
  });
}

export async function submitAbuseReport({ slug, reason, details = '', turnstileToken = '' }) {
  return requestJson('/api/reports', {
    method: 'POST',
    headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : {},
    body: JSON.stringify({ slug, reason, details })
  });
}
