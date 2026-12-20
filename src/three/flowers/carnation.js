import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const CARNATION_PALETTES = {
  'rose-pink': { outer: '#E290A0', mid: '#D97C8C', inner: '#C46273' },
  ivory: { outer: '#F6EFE6', mid: '#EFE4D6', inner: '#E5D3BE' },
  ruby: { outer: '#BD3F56', mid: '#A63348', inner: '#832134' }
};

export function createCarnationFlower({ variant = 'rose-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(CARNATION_PALETTES, variant, 'rose-pink');
  const outer = color || base.outer;
  const mid = color || base.mid;
  const inner = color || base.inner;

  // Bulbous green carnation calyx
  flower.add(createCalyx('#5A8357', [0.16, 0.16, 0.16]));

  // 3 concentric ruffled rings of tilted beveled plates
  const rings = [
    { count: 5, radius: 0.08, y: 0.12, w: 0.13, h: 0.14, d: 0.048, tilt: 0.25, col: inner, phase: 0.2 },
    { count: 7, radius: 0.145, y: 0.10, w: 0.15, h: 0.14, d: 0.046, tilt: 0.48, col: mid, phase: 0.5 },
    { count: 9, radius: 0.21, y: 0.07, w: 0.16, h: 0.13, d: 0.044, tilt: 0.72, col: outer, phase: 0.0 }
  ];

  for (const r of rings) {
    for (let i = 0; i < r.count; i += 1) {
      const a = (i / r.count) * Math.PI * 2 + r.phase;
      const ruffle = Math.sin(i * 2.4) * 0.08;
      const plate = createLegoBrick({
        size: [r.w, r.h, r.d],
        color: r.col,
        studs: [2, 1],
        studRadius: 0.022
      });
      plate.position.set(Math.cos(a) * r.radius, r.y + ruffle * 0.12, Math.sin(a) * r.radius);
      plate.rotation.set(r.tilt + ruffle, -a + Math.PI / 2, ruffle * 0.8);
      flower.add(plate);
    }
  }

  addLegoStem(flower, { stemLength, radius: 0.03 });
  flower.scale.setScalar(scale);
  return flower;
}
