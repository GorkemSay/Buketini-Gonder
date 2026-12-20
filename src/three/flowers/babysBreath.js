import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';

const BLOSSOM_OFFSETS = [
  [0, 0.36, 0, 0.088],
  [0.14, 0.28, 0.09, 0.080],
  [-0.15, 0.27, 0.08, 0.078],
  [0.06, 0.29, -0.15, 0.082],
  [-0.12, 0.22, -0.13, 0.072],
  [0.21, 0.18, -0.06, 0.074],
  [-0.22, 0.16, 0.02, 0.070],
  [0.10, 0.16, 0.19, 0.072],
  [-0.04, 0.19, 0.21, 0.068],
  [0.16, 0.09, 0.10, 0.064],
  [-0.11, 0.10, -0.19, 0.064]
];

export function createBabysBreathFlower({ color = '#F6F5F0', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const twigMat = getLegoMaterial('#7E9B77', { roughness: 0.38, clearcoat: 0.25 });

  for (let i = 0; i < BLOSSOM_OFFSETS.length; i += 1) {
    const [bx, by, bz, sz] = BLOSSOM_OFFSETS[i];

    // Delicate connecting micro-twig from center node (0, 0, 0) to floret
    const start = new THREE.Vector3(0, 0, 0);
    const end = new THREE.Vector3(bx, by, bz);
    const len = end.length();
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, len, 6), twigMat);
    twig.position.copy(start).addScaledVector(end, 0.5);
    twig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().normalize());
    flower.add(twig);

    const floret = createLegoBrick({
      size: [sz, sz * 0.72, sz],
      color: i % 3 === 0 ? color : '#FFFDF8',
      studs: [1, 1],
      studRadius: sz * 0.32,
      castShadow: false
    });
    floret.position.set(bx, by, bz);
    floret.rotation.set(0.2 * (i % 2 ? 1 : -1), i * 0.85, 0.15 * (i % 3 - 1));
    flower.add(floret);
  }

  addLegoStem(flower, { stemLength, radius: 0.022, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
