import * as THREE from 'three';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const CHRYS_PALETTES = {
  amber: { inner: '#B86E18', mid: '#D48C2E', outer: '#E5A848', rim: '#F2C46D' },
  cream: { inner: '#D8C5AE', mid: '#E8DAC6', outer: '#F3EAE0', rim: '#FDFBF7' },
  plum: { inner: '#68304B', mid: '#864362', outer: '#A35C7D', rim: '#BF7E9C' }
};

export function createChrysanthemumFlower({ variant = 'amber', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(CHRYS_PALETTES, variant, 'amber');
  const col = (c) => color || c;

  flower.add(createCalyx('#51774C', [0.18, 0.10, 0.18]));

  // 4 dense staggered tiers of slender curved spoon/quill petals (54 petals)
  const tiers = [
    { count: 8, r: 0.035, y: 0.07, tilt: 0.22, yaw: 0.1, w: 0.068, l: 0.19, c: col(base.inner) },
    { count: 12, r: 0.075, y: 0.05, tilt: 0.56, yaw: 0.3, w: 0.076, l: 0.24, c: col(base.mid) },
    { count: 16, r: 0.115, y: 0.025, tilt: 0.94, yaw: 0.15, w: 0.080, l: 0.27, c: col(base.outer) },
    { count: 18, r: 0.145, y: 0.0, tilt: 1.28, yaw: 0.4, w: 0.082, l: 0.28, c: col(base.rim) }
  ];

  for (const t of tiers) {
    placeRadialRing(flower, {
      count: t.count, radius: t.r, y: t.y, tilt: t.tilt, yawOffset: t.yaw,
      buildPetal: () => createSculptedPetal({
        kind: 'pointed', width: t.w, length: t.l, thickness: 0.016, cup: 0.024, arch: -0.025,
        color: t.c
      })
    });
  }

  addLegoStem(flower, { stemLength, radius: 0.034 });
  flower.scale.setScalar(scale);
  return flower;
}
