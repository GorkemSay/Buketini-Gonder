import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const HYDRANGEA_PALETTES = {
  sky: { a: '#8FB4D9', b: '#ACCBE8', c: '#799EC8' },
  blush: { a: '#E2A9BE', b: '#F0C7D6', c: '#D492AA' },
  cream: { a: '#F1EEE7', b: '#FAF8F4', c: '#E1DDD0' }
};

export function createHydrangeaFlower({ variant = 'sky', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(HYDRANGEA_PALETTES, variant, 'sky');
  const cols = color ? [color, color, color] : [base.a, base.b, base.c];

  flower.add(createCalyx('#5B8256', [0.22, 0.14, 0.22]));

  // Fibonacci spherical dome of 18 cross-studded florets
  const count = 18;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const phi = Math.acos(1 - t * 0.72);
    const theta = i * goldenAngle;
    const r = 0.29;
    const pos = new THREE.Vector3(
      r * Math.sin(phi) * Math.cos(theta),
      0.08 + r * Math.cos(phi) * 0.85,
      r * Math.sin(phi) * Math.sin(theta)
    );

    const floret = createLegoBrick({
      size: [0.13, 0.055, 0.13],
      color: cols[i % cols.length],
      studs: [2, 2],
      studRadius: 0.022
    });
    floret.position.copy(pos);
    floret.lookAt(pos.clone().multiplyScalar(2));
    floret.rotateX(Math.PI / 2);
    flower.add(floret);
  }

  addLegoStem(flower, { stemLength, radius: 0.038 });
  flower.scale.setScalar(scale);
  return flower;
}
