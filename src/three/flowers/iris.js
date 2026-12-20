import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const IRIS_PALETTES = {
  'royal-violet': { std: '#7B60B8', fall: '#583E91', beard: '#F2BF38' },
  sky: { std: '#8EB6E6', fall: '#6893C8', beard: '#F2C544' },
  'ivory-gold': { std: '#FAF4E6', fall: '#EBDCB8', beard: '#DF9B24' }
};

export function createIrisFlower({ variant = 'royal-violet', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(IRIS_PALETTES, variant, 'royal-violet');
  const stdCol = color || base.std;
  const fallCol = color || base.fall;

  flower.add(createCalyx('#537B50', [0.15, 0.14, 0.15]));

  // 3 upright arching iris "standards" meeting in a dome
  placeRadialRing(flower, {
    count: 3, radius: 0.045, y: 0.04, tilt: 0.14, yawOffset: 0,
    buildPetal: () => createSculptedPetal({
      kind: 'ruffled', width: 0.22, length: 0.40, thickness: 0.018, cup: 0.068, arch: -0.05,
      color: stdCol, castShadow: true
    })
  });

  // 3 wide drooping reflexed "falls" with bright golden fuzzy beards
  const beardMat = getLegoMaterial(base.beard, { roughness: 0.50, clearcoat: 0.15 });
  const beardGeo = new THREE.CapsuleGeometry(0.018, 0.14, 6, 8);
  placeRadialRing(flower, {
    count: 3, radius: 0.06, y: 0.01, tilt: 1.48, yawOffset: Math.PI / 3,
    buildPetal: () => {
      const g = new THREE.Group();
      g.add(createSculptedPetal({
        kind: 'ruffled', width: 0.24, length: 0.42, thickness: 0.018, cup: 0.032, arch: 0.10, curl: 0.06,
        color: fallCol, stud: true, studRadius: 0.018, castShadow: true
      }));
      const beard = new THREE.Mesh(beardGeo, beardMat);
      beard.position.set(0, 0.14, 0.025);
      g.add(beard);
      return g;
    }
  });

  addLegoStem(flower, { stemLength, radius: 0.032 });
  flower.scale.setScalar(scale);
  return flower;
}
