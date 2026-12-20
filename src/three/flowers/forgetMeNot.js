import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

function createBlossom(color = '#7FAFE3', sc = 1.0) {
  const bloom = new THREE.Group();
  placeRadialRing(bloom, {
    count: 5, radius: 0.012, y: 0, tilt: 1.42, yawOffset: 0.1,
    buildPetal: () => createSculptedPetal({
      kind: 'cupped', width: 0.082, length: 0.105, thickness: 0.012, cup: 0.014, arch: 0.008,
      color
    })
  });
  const corona = new THREE.Mesh(
    new THREE.TorusGeometry(0.024, 0.008, 6, 12),
    getLegoMaterial('#FFFFFF', { roughness: 0.25 })
  );
  corona.rotation.x = Math.PI / 2;
  corona.position.y = 0.014;
  bloom.add(corona);

  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 8, 6),
    getLegoMaterial('#F2C53D', { roughness: 0.30 })
  );
  eye.position.y = 0.016;
  bloom.add(eye);
  bloom.scale.setScalar(sc);
  return bloom;
}

export function createForgetMeNotFlower({ color = '#7FAFE3', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const twigMat = getLegoMaterial('#5D8458', { roughness: 0.36 });
  const UP = new THREE.Vector3(0, 1, 0);

  const nodes = [
    [0, 0.28, 0, 1.0],
    [0.12, 0.22, 0.08, 0.92], [-0.13, 0.21, 0.07, 0.90],
    [0.06, 0.23, -0.12, 0.88], [-0.10, 0.16, -0.11, 0.84],
    [0.14, 0.14, -0.05, 0.82], [-0.04, 0.15, 0.14, 0.84]
  ];

  for (const [bx, by, bz, sc] of nodes) {
    const end = new THREE.Vector3(bx, by, bz);
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, end.length(), 5), twigMat);
    twig.position.copy(end).multiplyScalar(0.5);
    twig.quaternion.setFromUnitVectors(UP, end.clone().normalize());
    flower.add(twig);

    const b = createBlossom(color, sc);
    b.position.copy(end);
    b.quaternion.setFromUnitVectors(UP, end.clone().add(new THREE.Vector3(0, 0.22, 0)).normalize());
    flower.add(b);
  }

  addLegoStem(flower, { stemLength, radius: 0.022, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
