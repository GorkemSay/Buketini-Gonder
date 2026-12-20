import * as THREE from 'three';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const RANUNCULUS_PALETTES = {
  apricot: { c1: '#CC6E46', c2: '#E08C62', c3: '#EEAC84', c4: '#F7C9AC', c5: '#FCE2D0' },
  blush: { c1: '#BD6476', c2: '#D48394', c3: '#E5A3B1', c4: '#F2C4CE', c5: '#FAE0E6' },
  butter: { c1: '#C99B30', c2: '#DFB64E', c3: '#EECF76', c4: '#F7E19E', c5: '#FCF0C6' }
};

export function createRanunculusFlower({ variant = 'apricot', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(RANUNCULUS_PALETTES, variant, 'apricot');
  const col = (c) => color || c;

  flower.add(createCalyx('#577D52', [0.16, 0.10, 0.16]));

  // Iconic ultra-dense 5-ring spiral ranunculus dome (45 cupped petals)
  const rings = [
    { count: 4, r: 0.025, y: 0.06, tilt: 0.02, yaw: 0.1, w: 0.11, l: 0.16, c: col(base.c1) },
    { count: 6, r: 0.058, y: 0.05, tilt: 0.18, yaw: 0.4, w: 0.14, l: 0.19, c: col(base.c2) },
    { count: 9, r: 0.098, y: 0.035, tilt: 0.36, yaw: 0.2, w: 0.17, l: 0.21, c: col(base.c3) },
    { count: 12, r: 0.142, y: 0.015, tilt: 0.58, yaw: 0.5, w: 0.19, l: 0.22, c: col(base.c4) },
    { count: 14, r: 0.182, y: -0.005, tilt: 0.84, yaw: 0.15, w: 0.20, l: 0.22, c: col(base.c5) }
  ];

  for (const r of rings) {
    placeRadialRing(flower, {
      count: r.count, radius: r.r, y: r.y, tilt: r.tilt, yawOffset: r.yaw, twist: 0.08,
      buildPetal: (i) => createSculptedPetal({
        kind: 'cupped', width: r.w, length: r.l, thickness: 0.016, cup: 0.048, arch: 0.015,
        color: r.c, stud: r.count === 12 && i % 4 === 0, studRadius: 0.015, castShadow: r.count <= 9
      })
    });
  }

  addLegoStem(flower, { stemLength, radius: 0.030 });
  flower.scale.setScalar(scale);
  return flower;
}
