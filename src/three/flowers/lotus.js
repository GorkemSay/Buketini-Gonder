import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';

const LOTUS_PALETTES = {
  'dawn-pink': { inner: '#E2A4B6', outer: '#ECC0CC', tip: '#F8E3E8', pod: '#E3B94B' },
  'pure-white': { inner: '#EFECE6', outer: '#F7F4EE', tip: '#FFFFFF', pod: '#E3BD52' }
};

/**
 * Classic daytime opaque ABS lotus (strictly non-luminous — distinct from premium crystal moon lotus).
 */
export function createLotusFlower({ variant = 'dawn-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LOTUS_PALETTES, variant, 'dawn-pink');

  // Golden flat-topped seed pod
  const pod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.075, 0.12, 10),
    getLegoMaterial(base.pod, { roughness: 0.42, clearcoat: 0.28 })
  );
  pod.position.y = 0.06;
  flower.add(pod);

  const seedCap = createLegoBrick({ size: [0.13, 0.035, 0.13], color: '#C99B32', studs: [2, 2], studRadius: 0.02, castShadow: false });
  seedCap.position.y = 0.13;
  flower.add(seedCap);

  // 6 inner upright cupped petals
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const p = createLegoBrick({ size: [0.15, 0.044, 0.26], color: color || base.inner, studs: [1, 2], studRadius: 0.024 });
    p.position.set(Math.cos(a) * 0.19, 0.11, Math.sin(a) * 0.19);
    p.rotation.set(-0.62, -a + Math.PI / 2, 0);
    flower.add(p);
  }

  // 8 outer wide spreading petals
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const p = createLegoBrick({ size: [0.17, 0.042, 0.30], color: color || (i % 2 === 0 ? base.outer : base.tip), studs: [2, 2], studRadius: 0.022 });
    p.position.set(Math.cos(a) * 0.28, 0.04, Math.sin(a) * 0.28);
    p.rotation.set(-0.18, -a + Math.PI / 2, 0);
    flower.add(p);
  }

  // 6 deep-green lotus base sepals
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    const s = createLegoBrick({ size: [0.13, 0.04, 0.22], color: '#4E7A55', studs: [1, 1], studRadius: 0.022 });
    s.position.set(Math.cos(a) * 0.20, -0.02, Math.sin(a) * 0.20);
    s.rotation.set(0.18, -a + Math.PI / 2, 0);
    flower.add(s);
  }

  addLegoStem(flower, { stemLength, radius: 0.038, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
