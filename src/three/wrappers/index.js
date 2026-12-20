import { isFreeWrapId } from '../../../shared/catalog.js';
import { createFloristWrapper } from './floristWrapper.js';
import {
  createFrostedCrystalDomeBase,
  createPearlGoldFiligreeBase,
  createVelvetObsidianLuminousWrap
} from './premiumBases.js';

export const FREE_WRAP_PRESETS = Object.freeze({
  'blush-tissue': {
    outerHex: '#E8C4BE',
    innerHex: '#F9EAE6',
    defaultRibbonHex: '#BF6350',
    roughnessOuter: 0.66,
    roughnessInner: 0.72,
    clearcoat: 0.08,
    sheen: 0.45
  },
  'cream-linen': {
    outerHex: '#EFE5D8',
    innerHex: '#FAF6F0',
    defaultRibbonHex: '#D9BE9C',
    roughnessOuter: 0.78,
    roughnessInner: 0.84,
    clearcoat: 0.04,
    sheen: 0.55
  },
  'kraft-paper': {
    outerHex: '#C29C76',
    innerHex: '#DBC0A0',
    defaultRibbonHex: '#4C6F5B',
    roughnessOuter: 0.86,
    roughnessInner: 0.88,
    clearcoat: 0.02,
    sheen: 0.25
  },
  'sage-matte': {
    outerHex: '#889E8C',
    innerHex: '#CBD8CD',
    defaultRibbonHex: '#F3ECE2',
    roughnessOuter: 0.74,
    roughnessInner: 0.78,
    clearcoat: 0.05,
    sheen: 0.40
  },
  'classic-charcoal': {
    outerHex: '#44464B',
    innerHex: '#6E7077',
    defaultRibbonHex: '#7B2F3D',
    roughnessOuter: 0.62,
    roughnessInner: 0.68,
    clearcoat: 0.10,
    sheen: 0.50
  }
});

/**
 * Builds a free florist wrapper. Strictly rejects premium/unknown wrap IDs
 * and forces bowGlow = false so premium luminous finishes cannot be cloned.
 */
export function createFreeWrapper(wrapId, options = {}) {
  if (!isFreeWrapId(wrapId)) {
    throw new Error(`Wrap "${wrapId}" is not available as a free wrapper.`);
  }
  const preset = FREE_WRAP_PRESETS[wrapId];
  const {
    ribbonHex = preset.defaultRibbonHex,
    bowHex = null,
    baseR,
    waistR,
    topR,
    yTop,
    backFlare,
    sheets
  } = options;

  const group = createFloristWrapper({
    outerHex: preset.outerHex,
    innerHex: preset.innerHex,
    roughnessOuter: preset.roughnessOuter,
    roughnessInner: preset.roughnessInner,
    clearcoat: preset.clearcoat,
    sheen: preset.sheen,
    ribbonHex,
    bowHex,
    bowGlow: false,
    bowEmissiveHex: null,
    waistTrimHex: null,
    ...(baseR !== undefined ? { baseR } : {}),
    ...(waistR !== undefined ? { waistR } : {}),
    ...(topR !== undefined ? { topR } : {}),
    ...(yTop !== undefined ? { yTop } : {}),
    ...(backFlare !== undefined ? { backFlare } : {}),
    ...(sheets !== undefined ? { sheets } : {})
  });
  return { group, lights: [] };
}

export function createPremiumCollectorBase(wrapId, options = {}) {
  if (wrapId === 'velvet-obsidian-luminous') {
    return createVelvetObsidianLuminousWrap(options);
  }
  if (wrapId === 'frosted-crystal-dome') {
    return createFrostedCrystalDomeBase(options);
  }
  if (wrapId === 'pearl-gold-filigree') {
    return createPearlGoldFiligreeBase(options);
  }
  throw new Error(`Wrap "${wrapId}" is not a valid premium collector base.`);
}

export function createWrapperById(wrapId, options = {}) {
  if (isFreeWrapId(wrapId)) {
    return createFreeWrapper(wrapId, options);
  }
  return createPremiumCollectorBase(wrapId, options);
}
