import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const UP = new THREE.Vector3(0, 1, 0);

const CLOUD_NODES = [
  [0, 0.42, 0, 1.0],
  [0.14, 0.36, 0.08, 0.94], [-0.15, 0.35, 0.09, 0.92], [0.05, 0.38, -0.15, 0.96],
  [-0.13, 0.28, -0.14, 0.88], [0.22, 0.26, -0.07, 0.88], [-0.23, 0.24, 0.02, 0.85],
  [0.11, 0.24, 0.20, 0.86], [-0.05, 0.27, 0.21, 0.84], [0.18, 0.17, 0.11, 0.80],
  [-0.12, 0.18, -0.20, 0.80], [0.02, 0.30, 0.08, 0.88], [-0.08, 0.31, -0.06, 0.86],
  [0.24, 0.32, 0.06, 0.78], [-0.20, 0.32, -0.09, 0.78], [0.12, 0.34, -0.18, 0.82],
  [-0.16, 0.20, 0.14, 0.76], [0.08, 0.15, -0.16, 0.74]
];

export function createBabysBreathFlower({ color = '#F8F7F2', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const twigMat = getLegoMaterial('#789872', { roughness: 0.38, clearcoat: 0.22 });
  const centerMat = getLegoMaterial('#F2E5B0', { roughness: 0.36 });
  const centerGeo = new THREE.SphereGeometry(0.015, 6, 6);

  for (let i = 0; i < CLOUD_NODES.length; i += 1) {
    const [bx, by, bz, sc] = CLOUD_NODES[i];
    const end = new THREE.Vector3(bx, by, bz);
    const len = end.length();
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, len, 5), twigMat);
    twig.position.copy(end).multiplyScalar(0.5);
    twig.quaternion.setFromUnitVectors(UP, end.clone().normalize());
    flower.add(twig);

    const floret = new THREE.Group();
    floret.position.copy(end);
    floret.quaternion.setFromUnitVectors(UP, end.clone().add(new THREE.Vector3(0, 0.25, 0)).normalize());

    placeRadialRing(floret, {
      count: 5, radius: 0.006, y: 0, tilt: 1.25, yawOffset: i * 0.6,
      buildPetal: () => createSculptedPetal({
        kind: 'cupped', width: 0.046 * sc, length: 0.056 * sc, thickness: 0.010, cup: 0.010, arch: 0.008,
        color: i % 3 === 0 ? color : '#FFFFFF'
      })
    });
    const dot = new THREE.Mesh(centerGeo, centerMat);
    dot.position.y = 0.008;
    floret.add(dot);
    flower.add(floret);
  }

  addLegoStem(flower, { stemLength, radius: 0.020, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
