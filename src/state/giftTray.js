import { CUSTOM_BUILDER_LIMITS, getBouquetById, getFlowerById } from '../../shared/catalog.js';
import { customBouquetRecipeSchema, giftBouquetItemSchema } from '../../shared/schemas.js';

const STORAGE_KEY = 'buketini_gift_tray_v1';
const subscribers = new Set();

export const DEFAULT_CUSTOM_RECIPE = Object.freeze({
  mainFlowers: Object.freeze([
    Object.freeze({ flowerId: 'rose', variantId: 'blush', count: 3 }),
    Object.freeze({ flowerId: 'tulip', variantId: 'pastel-pink', count: 3 })
  ]),
  fillers: Object.freeze([
    Object.freeze({ flowerId: 'babys-breath', variantId: 'snow', count: 2 })
  ]),
  foliageId: 'eucalyptus',
  wrapId: 'blush-tissue',
  ribbonHex: '#bf6350'
});

function cloneRecipe(recipe) {
  return {
    mainFlowers: recipe.mainFlowers.map((e) => ({ ...e })),
    fillers: recipe.fillers.map((e) => ({ ...e })),
    foliageId: recipe.foliageId,
    wrapId: recipe.wrapId,
    ribbonHex: recipe.ribbonHex
  };
}

export function cloneDefaultRecipe() {
  return cloneRecipe(DEFAULT_CUSTOM_RECIPE);
}

function readPersistedTray() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = [];
    for (const item of parsed.slice(0, CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift)) {
      const check = giftBouquetItemSchema.safeParse(item);
      if (check.success) valid.push(check.data);
    }
    return valid;
  } catch {
    return [];
  }
}

let trayItems = readPersistedTray();

function persistAndNotify() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trayItems));
    }
  } catch {
    // Ignore storage quota/access errors.
  }
  const snapshot = getTray();
  for (const listener of subscribers) {
    listener(snapshot);
  }
}

export function getTray() {
  return trayItems.map((item) => structuredClone(item));
}

export function createCustomTrayItem(recipe, { title, personalNote } = {}) {
  const validRecipe = customBouquetRecipeSchema.parse(recipe);
  const firstMain = getFlowerById(validRecipe.mainFlowers[0]?.flowerId);
  const fallbackTitle = firstMain ? `${firstMain.nameTr} Özel Buket` : 'Özel Buketim';
  return giftBouquetItemSchema.parse({
    kind: 'custom',
    title: (title || fallbackTitle).trim().slice(0, 80) || fallbackTitle,
    personalNote: (personalNote || 'Sana özel özenle seçtiğim LEGO çiçeklerden oluşuyor.').trim().slice(0, 800),
    secretPs: '',
    pins: [
      { id: 'pin-1', label: 'Taç Çiçek', text: 'Bu buketin kalbindeki en özel anlam.' },
      { id: 'pin-2', label: 'Yan Detay', text: 'Özenle seçtiğim her renk senin için.' },
      { id: 'pin-3', label: 'Küçük Not', text: 'Hiç solmayan güzel bir hatıra.' }
    ],
    recipe: validRecipe
  });
}

export function createCatalogTrayItem(bouquetId) {
  const bouquet = getBouquetById(bouquetId);
  if (!bouquet) {
    throw new Error(`Unknown bouquet ID: "${bouquetId}".`);
  }
  return giftBouquetItemSchema.parse({
    kind: 'catalog',
    bouquetId: bouquet.id,
    title: bouquet.nameTr,
    personalNote: bouquet.defaultPersonalNoteTr,
    secretPs: bouquet.defaultSecretPsTr,
    pins: bouquet.defaultPins.map((p) => ({ id: p.id, label: p.label, text: p.text }))
  });
}

export function addToTray(item) {
  if (trayItems.length >= CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift) {
    return { ok: false, reason: 'tray_full' };
  }
  const parsed = giftBouquetItemSchema.safeParse(item);
  if (!parsed.success) {
    return { ok: false, reason: 'invalid_item' };
  }
  trayItems = [...trayItems, parsed.data];
  persistAndNotify();
  return { ok: true, count: trayItems.length };
}

export function updateTrayItem(index, patch) {
  if (index < 0 || index >= trayItems.length || !patch || typeof patch !== 'object') {
    return { ok: false, reason: 'invalid_index' };
  }
  const merged = { ...trayItems[index], ...patch };
  const parsed = giftBouquetItemSchema.safeParse(merged);
  if (!parsed.success) {
    return { ok: false, reason: 'invalid_item', error: parsed.error };
  }
  trayItems = trayItems.map((item, i) => (i === index ? parsed.data : item));
  persistAndNotify();
  return { ok: true, item: parsed.data };
}

export function removeFromTray(index) {
  if (index < 0 || index >= trayItems.length) return false;
  trayItems = trayItems.filter((_, i) => i !== index);
  persistAndNotify();
  return true;
}

export function moveTrayItem(fromIndex, toIndex) {
  if (
    fromIndex < 0 || fromIndex >= trayItems.length ||
    toIndex < 0 || toIndex >= trayItems.length ||
    fromIndex === toIndex
  ) {
    return false;
  }
  const next = [...trayItems];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  trayItems = next;
  persistAndNotify();
  return true;
}

export function replaceTray(items) {
  if (!Array.isArray(items)) return { ok: false, count: 0 };
  const valid = [];
  for (const item of items.slice(0, CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift)) {
    const check = giftBouquetItemSchema.safeParse(item);
    if (check.success) valid.push(check.data);
  }
  if (valid.length === 0) return { ok: false, count: 0 };
  trayItems = valid;
  persistAndNotify();
  return { ok: true, count: trayItems.length };
}

export function clearTray() {
  trayItems = [];
  persistAndNotify();
}

export function onTrayChange(listener) {
  if (typeof listener !== 'function') return () => {};
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}
