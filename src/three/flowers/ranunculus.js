import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const RANUNCULUS_PALETTES = {
  apricot: { a: '#E5956B', b: '#F0B28E', c: '#F8CEB5', eye: '#7C9456' },
  blush: { a: '#DD95A3', b: '#EAB8C0', c: '#F5D5DC', eye: '#7C9456' },
  butter: { a: '#E3C35F', b: '#F2DC96', c: '#FAF0CA', eye: '#8AA15C' }
};

export function createRanunculusFlower({ variant = 'apricot', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(RANUNCULUS_PALETTES, variant, 'apricot');

  flower.add(createCalyx('#5B8257', [0.18, 0.12, 0.18]));

  const eye = createLegoBrick({ size: [0.075, 0.08, 0.075], color: base.eye, studs: [1, 1], studRadius: 0.025 });
  eye.position.y = 0.095;
  flower.add(eye);

  // Tight concentric 4-ring tissue rosette
  const rings = [
    { count: 4, r: 0.068, y: 0.105, w: 0.11, h: 0.12, tilt: 0.12, col: color || base.a, phase: 0.0 },
    { count: 6, r: 0.115, y: 0.092, w: 0.13, h: 0.13, tilt: 0.28, col: color || base.a, phase: 0.4 },
    { count: 8, r: 0.168, y: 0.072, w: 0.145, h: 0.13, tilt: 0.46, col: color || base.b, phase: 0.2 },
    { count: 10, r: 0.222, y: 0.048, w: 0.155, h: 0.12, tilt: 0.68, col: color || base.c, phase: 0.6 }
  ];

  for (const r of rings) {
    for (let i = 0; i < r.count; i += 1) {
      const a = (i / r.count) * Math.PI * 2 + r.phase;
      const p = createLegoBrick({ size: [r.w, r.h, 0.036], color: r.col, studs: [1, 1], studRadius: 0.021 });
      p.position.set(Math.cos(a) * r.r, r.y, Math.sin(a) * r.r);
      p.rotation.set(r.tilt, -a + Math.PI / 2 + 0.16, 0);
      flower.add(p);
    }
  }

  addLegoStem(flower, { stemLength, radius: 0.030 });
  flower.scale.setScalar(scale);
  return flower;
}
