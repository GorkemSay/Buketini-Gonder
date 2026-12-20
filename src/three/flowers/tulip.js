import * as THREE from 'three';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, createStamenCluster, placeRadialRing } from './petalGeometries.js';

const TULIP_PALETTES = {
  coral: { outer: '#DC725E', inner: '#EC9786', anther: '#3E2723' },
  'pastel-pink': { outer: '#EDB0BE', inner: '#F7CED8', anther: '#D9A738' },
  butter: { outer: '#F0CE70', inner: '#FAE4A6', anther: '#8C5319' },
  lilac: { outer: '#B498CE', inner: '#D0BBE4', anther: '#D9A738' }
};

export function createTulipFlower({ variant = 'pastel-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(TULIP_PALETTES, variant, 'pastel-pink');
  const outer = color || base.outer;
  const inner = color || base.inner;

  flower.add(createCalyx('#5B8356', [0.14, 0.10, 0.14]));

  // Botanical stamen & pistil heart inside the tulip goblet
  flower.add(createStamenCluster({
    count: 6, radius: 0.048, height: 0.20,
    filamentColor: '#E5DF94', antherColor: base.anther, pistilColor: '#8FB56E'
  }));

  // 3 tall inner cupped chalice petals
  placeRadialRing(flower, {
    count: 3, radius: 0.065, y: 0.0, tilt: 0.16, yawOffset: 0,
    buildPetal: () => createSculptedPetal({
      kind: 'cupped', width: 0.25, length: 0.42, thickness: 0.022, cup: 0.075, arch: -0.045, curl: 0.01,
      color: inner, castShadow: true
    })
  });

  // 3 wide outer overlapping goblet petals
  placeRadialRing(flower, {
    count: 3, radius: 0.095, y: -0.01, tilt: 0.24, yawOffset: Math.PI / 3,
    buildPetal: () => createSculptedPetal({
      kind: 'cupped', width: 0.28, length: 0.44, thickness: 0.024, cup: 0.082, arch: -0.035, curl: 0.015,
      color: outer, stud: true, studRadius: 0.020, castShadow: true
    })
  });

  addLegoStem(flower, { stemLength, radius: 0.034 });
  flower.scale.setScalar(scale);
  return flower;
}
