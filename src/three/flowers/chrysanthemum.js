import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const CHRYSANTHEMUM_PALETTES = {
  amber: { inner: '#C97F26', mid: '#DF9F44', outer: '#EEBC6A' },
  cream: { inner: '#D8C7AE', mid: '#EFE5D6', outer: '#FBF7F0' },
  plum: { inner: '#7B405B', mid: '#9E5D7A', outer: '#BC7F9B' }
};

export function createChrysanthemumFlower({ variant = 'amber', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(CHRYSANTHEMUM_PALETTES, variant, 'amber');

  flower.add(createCalyx('#537A4F', [0.20, 0.12, 0.20]));

  const core = createLegoBrick({ size: [0.10, 0.09, 0.10], color: color || base.inner, studs: [1, 1], studRadius: 0.028 });
  core.position.y = 0.11;
  flower.add(core);

  // Dense 3-ring pom-pom cushion
  const rings = [
    { count: 8, r: 0.095, y: 0.125, d: 0.14, tilt: -0.35, col: color || base.inner, phase: 0.0 },
    { count: 12, r: 0.175, y: 0.092, d: 0.18, tilt: -0.05, col: color || base.mid, phase: 0.26 },
    { count: 14, r: 0.255, y: 0.048, d: 0.20, tilt: 0.26, col: color || base.outer, phase: 0.12 }
  ];

  for (const r of rings) {
    for (let i = 0; i < r.count; i += 1) {
      const a = (i / r.count) * Math.PI * 2 + r.phase;
      const petal = createLegoBrick({
        size: [0.064, 0.036, r.d],
        color: r.col,
        studs: [1, 1],
        studRadius: 0.019,
        castShadow: r.count > 10
      });
      petal.position.set(Math.cos(a) * r.r, r.y, Math.sin(a) * r.r);
      petal.rotation.set(r.tilt, -a + Math.PI / 2, 0);
      flower.add(petal);
    }
  }

  addLegoStem(flower, { stemLength, radius: 0.034 });
  flower.scale.setScalar(scale);
  return flower;
}
