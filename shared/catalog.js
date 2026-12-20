import {
  CUSTOM_BUILDER_LIMITS,
  FLOWERS,
  FOLIAGE,
  MOODS,
  OCCASIONS,
  RIBBON_PALETTE,
  WRAPS
} from './catalog/flowers.js';
import { CURATED_BOUQUETS } from './catalog/bouquets.js';

export {
  CURATED_BOUQUETS,
  CUSTOM_BUILDER_LIMITS,
  FLOWERS,
  FOLIAGE,
  MOODS,
  OCCASIONS,
  RIBBON_PALETTE,
  WRAPS
};

const FLOWER_MAP = new Map(FLOWERS.map((item) => [item.id, item]));
const FOLIAGE_MAP = new Map(FOLIAGE.map((item) => [item.id, item]));
const WRAP_MAP = new Map(WRAPS.map((item) => [item.id, item]));
const BOUQUET_MAP = new Map(CURATED_BOUQUETS.map((item) => [item.id, item]));

export const FREE_FLOWER_IDS = Object.freeze(
  FLOWERS.filter((item) => item.tier === 'free').map((item) => item.id)
);

export const FREE_MAIN_FLOWER_IDS = Object.freeze(
  FLOWERS.filter((item) => item.tier === 'free' && item.role === 'main').map((item) => item.id)
);

export const FREE_FILLER_FLOWER_IDS = Object.freeze(
  FLOWERS.filter((item) => item.tier === 'free' && item.role === 'filler').map((item) => item.id)
);

export const FREE_FOLIAGE_IDS = Object.freeze(
  FOLIAGE.filter((item) => item.tier === 'free').map((item) => item.id)
);

export const FREE_WRAP_IDS = Object.freeze(
  WRAPS.filter((item) => item.tier === 'free').map((item) => item.id)
);

export const PREMIUM_WRAP_IDS = Object.freeze(
  WRAPS.filter((item) => item.tier === 'premium').map((item) => item.id)
);

export const FREE_BOUQUET_IDS = Object.freeze(
  CURATED_BOUQUETS.filter((item) => item.tier === 'free').map((item) => item.id)
);

export const PREMIUM_BOUQUET_IDS = Object.freeze(
  CURATED_BOUQUETS.filter((item) => item.tier === 'premium').map((item) => item.id)
);

export const ALL_BOUQUET_IDS = Object.freeze(CURATED_BOUQUETS.map((item) => item.id));

export function getFlowerById(id) {
  return FLOWER_MAP.get(id) ?? null;
}

export function getFoliageById(id) {
  return FOLIAGE_MAP.get(id) ?? null;
}

export function getWrapById(id) {
  return WRAP_MAP.get(id) ?? null;
}

export function getBouquetById(id) {
  return BOUQUET_MAP.get(id) ?? null;
}

export function isFreeFlowerId(id) {
  const flower = FLOWER_MAP.get(id);
  return Boolean(flower && flower.tier === 'free');
}

export function isFreeWrapId(id) {
  const wrap = WRAP_MAP.get(id);
  return Boolean(wrap && wrap.tier === 'free');
}

export function isPremiumBouquetId(id) {
  const bouquet = BOUQUET_MAP.get(id);
  return Boolean(bouquet && bouquet.tier === 'premium');
}
