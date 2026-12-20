import { tr } from './tr.js';
import { en } from './en.js';

const STORAGE_KEY = 'buketini_locale';
const DEFAULT_LOCALE = 'tr';

export const SUPPORTED_LOCALES = Object.freeze(['tr', 'en']);

const locales = {
  tr,
  en
};

let currentLocale = DEFAULT_LOCALE;
const subscribers = new Set();

function resolveInitialLocale() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && Object.prototype.hasOwnProperty.call(locales, saved)) {
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  return DEFAULT_LOCALE;
}

currentLocale = resolveInitialLocale();

function lookupPath(dictionary, key) {
  if (!dictionary || typeof key !== 'string') {
    return undefined;
  }
  const parts = key.split('.');
  let node = dictionary;
  for (const part of parts) {
    if (node && typeof node === 'object' && Object.prototype.hasOwnProperty.call(node, part)) {
      node = node[part];
    } else {
      return undefined;
    }
  }
  return typeof node === 'string' ? node : undefined;
}

function interpolate(template, params) {
  if (!params || typeof params !== 'object') {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, token) => {
    if (Object.prototype.hasOwnProperty.call(params, token)) {
      return String(params[token]);
    }
    return match;
  });
}

export function registerLocale(code, dictionary) {
  if (typeof code !== 'string' || !code.trim() || !dictionary || typeof dictionary !== 'object') {
    return;
  }
  locales[code] = dictionary;
}

export function getLocale() {
  return currentLocale;
}

export function setLocale(code) {
  if (!Object.prototype.hasOwnProperty.call(locales, code)) {
    return false;
  }
  currentLocale = code;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, code);
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = code;
  }
  for (const listener of subscribers) {
    listener(code);
  }
  return true;
}

export function onLocaleChange(listener) {
  if (typeof listener !== 'function') {
    return () => {};
  }
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

export function t(key, params = {}) {
  const active = lookupPath(locales[currentLocale], key);
  const fallback = currentLocale !== DEFAULT_LOCALE ? lookupPath(locales[DEFAULT_LOCALE], key) : undefined;
  const resolved = active ?? fallback;
  if (resolved === undefined) {
    return key;
  }
  return interpolate(resolved, params);
}

export function formatPercent(value) {
  const numeric = Math.round(Number(value));
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return currentLocale === 'tr' ? `%${safe}` : `${safe}%`;
}
