const listeners = new Set();

export function matchRoute(rawPath = '/') {
  const [pathOnly, queryString = ''] = String(rawPath || '/').split('?');
  const cleaned = pathOnly.length > 1 ? pathOnly.replace(/\/+$/, '') : '/';
  const params = new URLSearchParams(queryString);

  if (cleaned === '/' || cleaned === '') {
    return { name: 'home', path: '/', params, query: Object.fromEntries(params.entries()) };
  }
  if (cleaned === '/dukkan') {
    return { name: 'shop', path: cleaned, params, query: Object.fromEntries(params.entries()) };
  }
  if (cleaned === '/tasarla') {
    return { name: 'builder', path: cleaned, params, query: Object.fromEntries(params.entries()) };
  }
  if (cleaned === '/studyo') {
    return { name: 'studio', path: cleaned, params, query: Object.fromEntries(params.entries()) };
  }
  if (cleaned === '/gizlilik') {
    return { name: 'privacy', path: cleaned, params, query: Object.fromEntries(params.entries()) };
  }
  if (cleaned === '/hesabim') {
    return { name: 'account', path: cleaned, params, query: Object.fromEntries(params.entries()) };
  }
  const giftMatch = cleaned.match(/^\/(g|m)\/([A-Za-z0-9_-]{1,64})$/);
  if (giftMatch) {
    return {
      name: 'gift',
      path: cleaned,
      slug: giftMatch[2],
      masked: giftMatch[1] === 'm',
      params,
      query: Object.fromEntries(params.entries())
    };
  }
  return { name: 'home', path: '/', params, query: Object.fromEntries(params.entries()) };
}

export function getCurrentRoute() {
  if (typeof window === 'undefined') {
    return matchRoute('/');
  }
  return matchRoute(`${window.location.pathname}${window.location.search}`);
}

function notify() {
  const route = getCurrentRoute();
  for (const listener of listeners) {
    listener(route);
  }
}

export function navigate(targetPath, { replace = false } = {}) {
  if (typeof window === 'undefined') return matchRoute(targetPath);
  const current = `${window.location.pathname}${window.location.search}`;
  if (current !== targetPath) {
    if (replace) window.history.replaceState({}, '', targetPath);
    else window.history.pushState({}, '', targetPath);
  }
  notify();
  window.scrollTo({ top: 0, behavior: 'auto' });
  return getCurrentRoute();
}

export function onRouteChange(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', notify);
}
