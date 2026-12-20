let configPromise = null;
let scriptPromise = null;

export async function loadPublicConfig() {
  if (configPromise) return configPromise;
  const fallback = { shareOrigin: '', turnstileSiteKey: '', authProviders: { google: false, apple: false } };
  if (typeof fetch !== 'function') return fallback;
  configPromise = fetch('/api/public-config', { credentials: 'same-origin' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => ({
      shareOrigin: typeof data?.shareOrigin === 'string' ? data.shareOrigin : '',
      turnstileSiteKey: typeof data?.turnstileSiteKey === 'string' ? data.turnstileSiteKey.trim() : '',
      authProviders: {
        google: Boolean(data?.authProviders?.google),
        apple: Boolean(data?.authProviders?.apple)
      }
    }))
    .catch(() => fallback);
  return configPromise;
}

function loadTurnstileScript() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  if (window.turnstile && typeof window.turnstile.render === 'function') {
    return Promise.resolve(window.turnstile);
  }
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-turnstile-api="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.turnstile || null), { once: true });
      existing.addEventListener('error', () => resolve(null), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.turnstileApi = '1';
    script.addEventListener('load', () => resolve(window.turnstile || null), { once: true });
    script.addEventListener('error', () => resolve(null), { once: true });
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Runs a Turnstile check in containerEl and resolves with its token ('' when
 * Turnstile is not configured or the check fails). onChallenge fires only when
 * a check actually starts, so callers can show a "verifying…" message.
 */
export async function getTurnstileToken(containerEl, { action = 'create_gift', onChallenge = null } = {}) {
  const { turnstileSiteKey } = await loadPublicConfig();
  if (!turnstileSiteKey) return '';
  if (!containerEl) return '';

  onChallenge?.();
  const api = await loadTurnstileScript();
  if (!api || typeof api.render !== 'function') return '';

  return new Promise((resolve) => {
    let settled = false;
    let widgetId = null;
    const finish = (token) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (widgetId !== null && typeof api.remove === 'function') {
        try { api.remove(widgetId); } catch {}
      }
      containerEl.replaceChildren();
      resolve(token || '');
    };
    const timer = setTimeout(() => finish(''), 45_000);
    containerEl.replaceChildren();
    try {
      widgetId = api.render(containerEl, {
        sitekey: turnstileSiteKey,
        action,
        theme: 'light',
        callback: (token) => finish(token),
        'error-callback': () => finish(''),
        'expired-callback': () => finish('')
      });
    } catch {
      finish('');
    }
  });
}
