import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const MAGNOLIA_PALETTES = {
  ivory: { inner: '#FCF9F2', outer: '#F2E7D8', cone: '#D9AE42' },
  'rose-blush': { inner: '#F7D9E3', outer: '#E5A2B8', cone: '#D9AE42' }
};

export function createMagnoliaFlower({ variant = 'ivory', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(MAGNOLIA_PALETTES, variant, 'ivory');
  const innerCol = color || base.inner;
  const outerCol = color || base.outer;

  flower.add(createCalyx('#685648', [0.16, 0.11, 0.16]));

  // Signature golden magnolia carpel/stamen cone spire
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.24, 10),
    getLegoMaterial(base.cone, { roughness: 0.36, clearcoat: 0.28 })
  );
  cone.position.y = 0.14;
  flower.add(cone);

  // 3 tall upright inner goblet petals
  placeRadialRing(flower, {
    count: 3, radius: 0.07, y: 0.01, tilt: 0.28, yawOffset: 0,
    buildPetal: () => createSculptedPetal({
      kind: 'cupped', width: 0.24, length: 0.44, thickness: 0.024, cup: 0.072, arch: -0.02,
      color: innerCol, castShadow: true
    })
  });

  // 6 broad sweeping outer silky petals
  placeRadialRing(flower, {
    count: 6, radius: 0.105, y: -0.01, tilt: 0.78, yawOffset: Math.PI / 6,
    buildPetal: (i) => createSculptedPetal({
      kind: 'cupped', width: 0.26, length: 0.48, thickness: 0.022, cup: 0.064, arch: 0.03,
      color: outerCol, stud: i % 2 === 0, studRadius: 0.020, castShadow: true
    })
  });

  addLegoStem(flower, { stemLength, radius: 0.034, stemColor: '#685648' });
  flower.scale.setScalar(scale);
  return flower;
}
