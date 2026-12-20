import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, createStamenCluster, placeRadialRing } from './petalGeometries.js';

const POPPY_PALETTES = {
  scarlet: { petal: '#D9382E', throat: '#241515' },
  apricot: { petal: '#F09A6E', throat: '#3A2318' },
  white: { petal: '#F7F4EE', throat: '#2B2226' }
};

export function createPoppyFlower({ variant = 'scarlet', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(POPPY_PALETTES, variant, 'scarlet');
  const petalCol = color || base.petal;

  flower.add(createCalyx('#4E734A', [0.14, 0.10, 0.14]));

  // Velvety dark poppy seed capsule + midnight-black stamen halo
  const pod = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 12, 8),
    getLegoMaterial('#3B5438', { roughness: 0.55, clearcoat: 0.12 })
  );
  pod.position.y = 0.065;
  flower.add(pod);

  flower.add(createStamenCluster({
    count: 12, radius: 0.092, height: 0.12,
    filamentColor: base.throat, antherColor: '#1E1A22', pistilColor: null
  }));

  // 2 staggered rings of 3 broad silky ruffled cupped bowl petals (6 total)
  placeRadialRing(flower, {
    count: 3, radius: 0.07, y: 0.02, tilt: 0.66, yawOffset: 0,
    buildPetal: () => createSculptedPetal({
      kind: 'ruffled', width: 0.34, length: 0.36, thickness: 0.016, cup: 0.075, arch: 0.03,
      color: petalCol, castShadow: true
    })
  });
  placeRadialRing(flower, {
    count: 3, radius: 0.085, y: 0.0, tilt: 0.88, yawOffset: Math.PI / 3,
    buildPetal: () => createSculptedPetal({
      kind: 'ruffled', width: 0.36, length: 0.38, thickness: 0.016, cup: 0.072, arch: 0.04,
      color: petalCol, stud: true, studRadius: 0.018, castShadow: true
    })
  });

  addLegoStem(flower, { stemLength, radius: 0.028 });
  flower.scale.setScalar(scale);
  return flower;
}
