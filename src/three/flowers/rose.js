import * as THREE from 'three';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const ROSE_PALETTES = {
  crimson: { heart: '#6B121D', inner: '#941E2B', mid: '#B8323E', outer: '#CE4A56' },
  blush: { heart: '#C9687E', inner: '#DF8B9E', mid: '#F0B2C0', outer: '#F9D2DC' },
  cream: { heart: '#CEB497', inner: '#E3CFB8', mid: '#F2E5D5', outer: '#FAF4EC' }
};

export function createRoseFlower({ variant = 'blush', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(ROSE_PALETTES, variant, 'blush');
  const col = (fallback) => color || fallback;

  flower.add(createCalyx('#567C50', [0.16, 0.11, 0.16]));

  // Tightly furled 3-petal heart bud
  placeRadialRing(flower, {
    count: 3, radius: 0.032, y: 0.04, tilt: -0.06, twist: 0.22,
    buildPetal: () => createSculptedPetal({
      kind: 'cupped', width: 0.14, length: 0.22, thickness: 0.022, cup: 0.05, arch: -0.02,
      color: col(base.heart), castShadow: true
    })
  });

  // 4 lush staggered sculpted whorls (inner -> mid -> outer -> reflexed rim)
  const whorls = [
    { count: 5, r: 0.072, y: 0.025, tilt: 0.16, twist: 0.18, yaw: 0.35, w: 0.19, l: 0.24, cup: 0.055, arch: 0.02, curl: 0.01, c: col(base.inner), stud: false },
    { count: 7, r: 0.125, y: 0.01, tilt: 0.38, twist: 0.14, yaw: 0.12, w: 0.22, l: 0.26, cup: 0.052, arch: 0.04, curl: 0.025, c: col(base.mid), stud: true },
    { count: 9, r: 0.175, y: -0.005, tilt: 0.64, twist: 0.08, yaw: 0.44, w: 0.25, l: 0.27, cup: 0.048, arch: 0.06, curl: 0.045, c: col(base.outer), stud: false }
  ];

  for (const w of whorls) {
    placeRadialRing(flower, {
      count: w.count, radius: w.r, y: w.y, tilt: w.tilt, yawOffset: w.yaw, twist: w.twist,
      buildPetal: (i) => createSculptedPetal({
        kind: 'cupped', width: w.w, length: w.l, thickness: 0.020, cup: w.cup, arch: w.arch, curl: w.curl,
        color: w.c, stud: w.stud && i % 2 === 0, studRadius: 0.018, castShadow: true
      })
    });
  }

  // 5 pointed green sepals hugging the underside
  placeRadialRing(flower, {
    count: 5, radius: 0.07, y: -0.03, tilt: 1.32, yawOffset: 0.25,
    buildPetal: () => createSculptedPetal({
      kind: 'pointed', width: 0.095, length: 0.24, thickness: 0.016, cup: 0.01, arch: 0.04,
      color: '#547A4F', matOpts: { roughness: 0.36, clearcoat: 0.30 }
    })
  });

  addLegoStem(flower, { stemLength, radius: 0.032 });
  flower.scale.setScalar(scale);
  return flower;
}
