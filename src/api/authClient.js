import { requestJson } from './giftsClient.js';

export function getOAuthStartUrl(provider, returnTo = '/hesabim') {
  return `/api/auth/${encodeURIComponent(provider)}?returnTo=${encodeURIComponent(returnTo)}`;
}

export async function fetchAuthMe() {
  return requestJson('/api/auth/me', { method: 'GET' });
}

export async function logoutSession() {
  return requestJson('/api/auth/logout', { method: 'POST' });
}

export async function devMockLogin(payload = {}) {
  return requestJson('/api/auth/dev-login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function fetchMyGifts() {
  return requestJson('/api/me/gifts', { method: 'GET' });
}

export async function fetchMyGiftForEdit(slug) {
  return requestJson(`/api/me/gifts/${encodeURIComponent(slug)}`, { method: 'GET' });
}
