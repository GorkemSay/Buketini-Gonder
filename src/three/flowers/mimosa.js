import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';

const UP = new THREE.Vector3(0, 1, 0);

const PUFF_NODES = [
  [0, 0.44, 0, 0.044], [0.11, 0.38, 0.06, 0.042], [-0.12, 0.37, 0.07, 0.040],
  [0.04, 0.40, -0.11, 0.042], [-0.10, 0.30, -0.10, 0.038], [0.16, 0.28, -0.05, 0.040],
  [-0.17, 0.26, 0.02, 0.038], [0.09, 0.26, 0.15, 0.040], [-0.04, 0.28, 0.16, 0.038],
  [0.14, 0.19, 0.09, 0.036], [-0.10, 0.20, -0.15, 0.036], [0.02, 0.33, 0.06, 0.040],
  [-0.07, 0.34, -0.05, 0.038], [0.19, 0.34, 0.04, 0.036], [-0.16, 0.34, -0.07, 0.036],
  [0.09, 0.36, -0.14, 0.038], [-0.13, 0.22, 0.11, 0.035], [0.06, 0.17, -0.13, 0.034],
  [0.15, 0.24, -0.12, 0.035], [-0.06, 0.18, 0.14, 0.034], [0.0, 0.24, -0.05, 0.038],
  [0.08, 0.30, 0.12, 0.037], [-0.14, 0.29, 0.08, 0.036], [0.05, 0.42, 0.08, 0.036]
];

export function createMimosaFlower({ color = '#F4C83C', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const twigMat = getLegoMaterial('#6B8C68', { roughness: 0.40 });
  const puffMat1 = getLegoMaterial(color, { roughness: 0.46, clearcoat: 0.18 });
  const puffMat2 = getLegoMaterial('#F9D85E', { roughness: 0.46, clearcoat: 0.18 });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);

  for (let i = 0; i < PUFF_NODES.length; i += 1) {
    const [bx, by, bz, r] = PUFF_NODES[i];
    const end = new THREE.Vector3(bx, by, bz);
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.010, end.length(), 5), twigMat);
    twig.position.copy(end).multiplyScalar(0.5);
    twig.quaternion.setFromUnitVectors(UP, end.clone().normalize());
    flower.add(twig);

    const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? puffMat1 : puffMat2);
    puff.position.copy(end);
    puff.scale.setScalar(r);
    flower.add(puff);
  }

  addLegoStem(flower, { stemLength, radius: 0.022, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
