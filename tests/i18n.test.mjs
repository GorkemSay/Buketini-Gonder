import assert from 'node:assert/strict';
import test from 'node:test';
import { CURATED_BOUQUETS, FLOWERS, FOLIAGE, RIBBON_PALETTE, WRAPS } from '../shared/catalog.js';
import { BOUQUETS_EN, CATALOG_ITEMS_EN, FLOWERS_EN, localizeBouquet, localizeFlowerName, localizeItemName } from '../src/i18n/catalogLocale.js';
import { en } from '../src/i18n/en.js';
import { formatPercent, getLocale, setLocale, t } from '../src/i18n/index.js';
import { tr } from '../src/i18n/tr.js';

function flattenKeys(obj, prefix = '') {
  const out = new Map();
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [k, v] of flattenKeys(value, full)) {
        out.set(k, v);
      }
    } else {
      out.set(full, value);
    }
  }
  return out;
}

function extractPlaceholders(str) {
  return [...String(str).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

test('i18n: tr.js and en.js have 100% key and placeholder parity', () => {
  const trFlat = flattenKeys(tr);
  const enFlat = flattenKeys(en);

  for (const [key, trVal] of trFlat.entries()) {
    assert.ok(enFlat.has(key), `Missing English key: ${key}`);
    const enVal = enFlat.get(key);
    assert.equal(typeof trVal, 'string', `Expected string in tr.js for ${key}`);
    assert.equal(typeof enVal, 'string', `Expected string in en.js for ${key}`);
    assert.ok(trVal.trim().length > 0, `Empty tr.js value for ${key}`);
    assert.ok(enVal.trim().length > 0, `Empty en.js value for ${key}`);
    assert.deepEqual(
      extractPlaceholders(enVal),
      extractPlaceholders(trVal),
      `Placeholder mismatch for key: ${key}`
    );
  }

  for (const key of enFlat.keys()) {
    assert.ok(trFlat.has(key), `Extra English key not in tr.js: ${key}`);
  }
});

test('i18n: setLocale switches translations, percent formatting, and catalog localization', () => {
  const original = getLocale();
  try {
    assert.equal(setLocale('en'), true);
    assert.equal(getLocale(), 'en');
    assert.equal(t('nav.shop'), 'Bouquet Shop');
    assert.equal(formatPercent(75), '75%');
    assert.equal(localizeBouquet(CURATED_BOUQUETS[0]).name, 'Pink Lily & Rose');
    assert.equal(localizeFlowerName(FLOWERS[0]), 'Rose');
    assert.equal(localizeItemName(FOLIAGE[0]), 'Eucalyptus');

    assert.equal(setLocale('tr'), true);
    assert.equal(getLocale(), 'tr');
    assert.equal(t('nav.shop'), 'Buket Dükkanı');
    assert.equal(formatPercent(75), '%75');
    assert.equal(localizeBouquet(CURATED_BOUQUETS[0]).name, 'Pembe Zambak & Gül');
  } finally {
    setLocale(original);
  }
});

test('i18n: English catalog maps cover every curated bouquet, flower, foliage, wrap, and ribbon', () => {
  for (const b of CURATED_BOUQUETS) {
    assert.ok(BOUQUETS_EN[b.id], `Missing BOUQUETS_EN entry for ${b.id}`);
    assert.ok(BOUQUETS_EN[b.id].name.length > 0);
    assert.ok(BOUQUETS_EN[b.id].meaningText.length > 0);
  }
  for (const f of FLOWERS) {
    assert.ok(FLOWERS_EN[f.id], `Missing FLOWERS_EN entry for ${f.id}`);
  }
  for (const item of [...FOLIAGE, ...WRAPS, ...RIBBON_PALETTE]) {
    assert.ok(CATALOG_ITEMS_EN[item.id], `Missing CATALOG_ITEMS_EN entry for ${item.id}`);
  }
});

test('i18n: Turkish copy uses standard "a" (no circumflex â/Â)', () => {
  const trFlat = flattenKeys(tr);
  for (const [key, val] of trFlat.entries()) {
    assert.equal(/[âÂ]/.test(val), false, `Circumflex a found in tr.${key}: ${val}`);
  }
  const catalogJson = JSON.stringify({ CURATED_BOUQUETS, FLOWERS, FOLIAGE, WRAPS, RIBBON_PALETTE });
  assert.equal(/[âÂ]/.test(catalogJson), false, 'Circumflex a found in catalog data');
});
