import * as THREE from 'three';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, createStamenCluster, placeRadialRing } from './petalGeometries.js';

const PEONY_PALETTES = {
  blush: { inner: '#DF85A0', mid: '#EDA5BA', outer: '#F6C6D4', rim: '#FCE3EB', core: '#F3CF6E' },
  ivory: { inner: '#E8D8C6', mid: '#F2E7DA', outer: '#F9F3EB', rim: '#FFFFFF', core: '#EBC86E' },
  coral: { inner: '#CE6257', mid: '#DE7B70', outer: '#EC9E95', rim: '#F6C2BC', core: '#F2C963' }
};

export function createPeonyFlower({ variant = 'blush', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(PEONY_PALETTES, variant, 'blush');
  const col = (c) => color || c;

  flower.add(createCalyx('#567C50', [0.20, 0.12, 0.20]));

  // Golden tucked stamen heart
  flower.add(createStamenCluster({
    count: 8, radius: 0.055, height: 0.13,
    filamentColor: '#F5DF8A', antherColor: base.core, pistilColor: null
  }));

  // 4 sumptuous overlapping sculpted peony tiers (35 petals)
  const rings = [
    { count: 5, r: 0.055, y: 0.03, tilt: 0.18, yaw: 0.2, w: 0.18, l: 0.24, kind: 'ruffled', c: col(base.inner) },
    { count: 8, r: 0.105, y: 0.02, tilt: 0.42, yaw: 0.55, w: 0.22, l: 0.27, kind: 'cupped', c: col(base.mid) },
    { count: 10, r: 0.16, y: 0.005, tilt: 0.68, yaw: 0.1, w: 0.24, l: 0.28, kind: 'ruffled', c: col(base.outer) },
    { count: 12, r: 0.21, y: -0.015, tilt: 0.96, yaw: 0.35, w: 0.25, l: 0.28, kind: 'cupped', c: col(base.rim) }
  ];

  for (const r of rings) {
    placeRadialRing(flower, {
      count: r.count, radius: r.r, y: r.y, tilt: r.tilt, yawOffset: r.yaw,
      buildPetal: (i) => createSculptedPetal({
        kind: r.kind, width: r.w, length: r.l, thickness: 0.018, cup: 0.055, arch: 0.035,
        color: r.c, stud: r.count === 10 && i % 3 === 0, studRadius: 0.018, castShadow: r.count <= 8
      })
    });
  }

  placeRadialRing(flower, {
    count: 5, radius: 0.08, y: -0.035, tilt: 1.38, yawOffset: 0.15,
    buildPetal: () => createSculptedPetal({
      kind: 'pointed', width: 0.10, length: 0.24, thickness: 0.016, cup: 0.01, arch: 0.03,
      color: '#52784E', matOpts: { roughness: 0.38 }
    })
  });

  addLegoStem(flower, { stemLength, radius: 0.036 });
  flower.scale.setScalar(scale);
  return flower;
}
