import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const PEONY_PALETTES = {
  blush: { inner: '#E89AB0', mid: '#EFB5C4', outer: '#F8D4DD', core: '#F3CF6E' },
  ivory: { inner: '#EFE2D4', mid: '#F5ECE3', outer: '#FCF8F4', core: '#EBC86E' },
  coral: { inner: '#D87266', mid: '#E3877B', outer: '#F0ABA1', core: '#F2C963' }
};

export function createPeonyFlower({ variant = 'blush', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(PEONY_PALETTES, variant, 'blush');

  flower.add(createCalyx('#597F54', [0.22, 0.13, 0.22]));

  // Golden tucked stamen heart
  const core = createLegoBrick({ size: [0.12, 0.09, 0.12], color: base.core, studs: [2, 2], studRadius: 0.020 });
  core.position.y = 0.085;
  flower.add(core);

  // Sumptuous 3-tier cupped peony globe
  const rings = [
    { count: 5, r: 0.11, y: 0.13, w: 0.19, h: 0.18, d: 0.058, tilt: 0.16, col: color || base.inner, phase: 0.2 },
    { count: 7, r: 0.19, y: 0.10, w: 0.21, h: 0.19, d: 0.058, tilt: 0.36, col: color || base.mid, phase: 0.5 },
    { count: 9, r: 0.28, y: 0.05, w: 0.22, h: 0.18, d: 0.056, tilt: 0.62, col: color || base.outer, phase: 0.0 }
  ];

  for (const r of rings) {
    for (let i = 0; i < r.count; i += 1) {
      const a = (i / r.count) * Math.PI * 2 + r.phase;
      const p = createLegoBrick({ size: [r.w, r.h, r.d], color: r.col, studs: [2, 1], studRadius: 0.025 });
      p.position.set(Math.cos(a) * r.r, r.y, Math.sin(a) * r.r);
      p.rotation.set(r.tilt, -a + Math.PI / 2 + 0.12, 0);
      flower.add(p);
    }
  }

  addLegoStem(flower, { stemLength, radius: 0.036 });
  flower.scale.setScalar(scale);
  return flower;
}
