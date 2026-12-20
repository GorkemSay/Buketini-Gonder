import * as THREE from 'three';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const CAMELLIA_PALETTES = {
  crimson: { c1: '#8E1D33', c2: '#AE2B43', c3: '#C43B52', c4: '#D9566C', c5: '#E87689' },
  blush: { c1: '#CF748A', c2: '#E08FA2', c3: '#F1B2C0', c4: '#F7C9D4', c5: '#FDE2E8' },
  white: { c1: '#E5DFD6', c2: '#EFEAE2', c3: '#F6F3EC', c4: '#FCFBF8', c5: '#FFFFFF' }
};

export function createCamelliaFlower({ variant = 'blush', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(CAMELLIA_PALETTES, variant, 'blush');
  const col = (c) => color || c;

  flower.add(createCalyx('#4D744C', [0.18, 0.10, 0.18]));

  // Formal double imbricated geometric rosette (5 ultra-neat concentric tiers)
  const tiers = [
    { count: 5, r: 0.032, y: 0.075, tilt: 0.10, yaw: 0.0, w: 0.11, l: 0.15, c: col(base.c1) },
    { count: 7, r: 0.068, y: 0.062, tilt: 0.30, yaw: 0.3, w: 0.14, l: 0.18, c: col(base.c2) },
    { count: 9, r: 0.108, y: 0.044, tilt: 0.56, yaw: 0.15, w: 0.16, l: 0.21, c: col(base.c3) },
    { count: 11, r: 0.148, y: 0.022, tilt: 0.86, yaw: 0.4, w: 0.18, l: 0.23, c: col(base.c4) },
    { count: 13, r: 0.182, y: 0.0, tilt: 1.18, yaw: 0.1, w: 0.19, l: 0.24, c: col(base.c5) }
  ];

  for (const t of tiers) {
    placeRadialRing(flower, {
      count: t.count, radius: t.r, y: t.y, tilt: t.tilt, yawOffset: t.yaw,
      buildPetal: (i) => createSculptedPetal({
        kind: 'cupped', width: t.w, length: t.l, thickness: 0.018, cup: 0.038, arch: 0.015,
        color: t.c, stud: t.count === 11 && i % 4 === 0, studRadius: 0.016, castShadow: t.count <= 9
      })
    });
  }

  addLegoStem(flower, { stemLength, radius: 0.034 });
  flower.scale.setScalar(scale);
  return flower;
}
