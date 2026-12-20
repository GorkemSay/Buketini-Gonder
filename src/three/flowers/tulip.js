import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const TULIP_PALETTES = {
  coral: { outer: '#E07A67', inner: '#EC9B8B', center: '#F2C14E' },
  'pastel-pink': { outer: '#F0B6C2', inner: '#F7D0D8', center: '#F2CF6B' },
  butter: { outer: '#F2D37C', inner: '#F9E3A6', center: '#D4942A' },
  lilac: { outer: '#B99FD1', inner: '#D2BEE4', center: '#F2CF6B' }
};

/**
 * Classic matte/glossy cupped LEGO tulip (non-luminous — distinct from premium glowing tulips).
 */
export function createTulipFlower({ variant = 'pastel-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(TULIP_PALETTES, variant, 'pastel-pink');
  const outer = color || base.outer;
  const inner = color || base.inner;

  flower.add(createCalyx('#60885B', [0.15, 0.11, 0.15]));

  // Center pollen stud
  const stamen = createLegoBrick({
    size: [0.09, 0.10, 0.09],
    color: base.center,
    studs: [1, 1],
    studRadius: 0.032,
    matOpts: { roughness: 0.34, clearcoat: 0.35 }
  });
  stamen.position.y = 0.09;
  flower.add(stamen);

  // 3 inner upright cupped petals
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;

    const pLow = createLegoBrick({ size: [0.18, 0.22, 0.06], color: inner, studs: [2, 1], studRadius: 0.025 });
    pLow.position.set(0, 0.12, 0.105);
    pLow.rotation.x = 0.14;
    pivot.add(pLow);

    const pTip = createLegoBrick({ size: [0.15, 0.16, 0.055], color: inner, studs: [1, 1], studRadius: 0.028 });
    pTip.position.set(0, 0.29, 0.105);
    pTip.rotation.x = -0.18;
    pivot.add(pTip);

    flower.add(pivot);
  }

  // 3 outer overlapping goblet petals
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 3;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;

    const pLow = createLegoBrick({ size: [0.20, 0.24, 0.064], color: outer, studs: [2, 1], studRadius: 0.026 });
    pLow.position.set(0, 0.11, 0.135);
    pLow.rotation.x = 0.20;
    pivot.add(pLow);

    const pTip = createLegoBrick({ size: [0.16, 0.15, 0.055], color: outer, studs: [1, 1], studRadius: 0.028 });
    pTip.position.set(0, 0.28, 0.14);
    pTip.rotation.x = -0.12;
    pivot.add(pTip);

    flower.add(pivot);
  }

  addLegoStem(flower, { stemLength, radius: 0.036 });
  flower.scale.setScalar(scale);
  return flower;
}
