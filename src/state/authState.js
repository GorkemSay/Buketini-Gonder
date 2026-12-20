import { fetchAuthMe } from '../api/authClient.js';

const subscribers = new Set();

let authState = {
  loaded: false,
  authenticated: false,
  user: null,
  devMockAuthEnabled: false,
  apiOffline: false
};

function notify() {
  const snapshot = getAuthState();
  for (const listener of subscribers) {
    listener(snapshot);
  }
}

export function getAuthState() {
  return {
    ...authState,
    user: authState.user ? { ...authState.user } : null
  };
}

export function setAuthSnapshot(data = {}, { apiOffline = false } = {}) {
  authState = {
    loaded: true,
    authenticated: Boolean(data.authenticated && data.user),
    user: data.user ? { ...data.user } : null,
    devMockAuthEnabled: Boolean(data.devMockAuthEnabled),
    apiOffline: Boolean(apiOffline)
  };
  notify();
  return getAuthState();
}

export async function refreshAuth() {
  const res = await fetchAuthMe();
  if (res.networkError || !res.ok) {
    return setAuthSnapshot(
      { authenticated: false, user: null, devMockAuthEnabled: false },
      { apiOffline: res.networkError }
    );
  }
  return setAuthSnapshot(res.data || {}, { apiOffline: false });
}

export function onAuthChange(listener) {
  if (typeof listener !== 'function') return () => {};
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}
