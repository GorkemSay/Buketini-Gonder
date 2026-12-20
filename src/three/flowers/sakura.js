import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';
import { createSculptedPetal, createStamenCluster, placeRadialRing } from './petalGeometries.js';

function createSakuraBlossom(color = '#F6CDD7', sc = 1.0) {
  const bloom = new THREE.Group();
  placeRadialRing(bloom, {
    count: 5, radius: 0.016, y: 0, tilt: 1.28, yawOffset: 0.2,
    buildPetal: () => createSculptedPetal({
      kind: 'notched', width: 0.115, length: 0.145, thickness: 0.014, cup: 0.022, arch: 0.015,
      color
    })
  });
  bloom.add(createStamenCluster({
    count: 7, radius: 0.036, height: 0.068,
    filamentColor: '#E57A98', antherColor: '#F2C963', pistilColor: null
  }));
  bloom.scale.setScalar(sc);
  return bloom;
}

export function createSakuraFlower({ color = '#F6CDD7', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const branchMat = getLegoMaterial('#6D5247', { roughness: 0.52, clearcoat: 0.14 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, 0),
    new THREE.Vector3(0.05, 0.14, 0.03),
    new THREE.Vector3(-0.04, 0.36, -0.02),
    new THREE.Vector3(0.06, 0.56, 0.04)
  ]);
  flower.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 6, false), branchMat));

  const placements = [
    { pos: [0.06, 0.10, 0.06], rot: [0.45, 0.4, -0.25], sc: 1.0 },
    { pos: [-0.07, 0.18, 0.04], rot: [0.35, -0.5, 0.35], sc: 0.94 },
    { pos: [0.05, 0.26, -0.06], rot: [-0.42, 0.8, -0.20], sc: 0.96 },
    { pos: [-0.06, 0.34, 0.05], rot: [0.40, -0.3, 0.28], sc: 0.92 },
    { pos: [0.07, 0.42, 0.02], rot: [0.22, 0.6, -0.35], sc: 0.88 },
    { pos: [-0.02, 0.48, -0.05], rot: [-0.30, -0.4, 0.18], sc: 0.84 },
    { pos: [0.06, 0.56, 0.04], rot: [0.15, 0.2, -0.12], sc: 0.86 }
  ];
  for (const pl of placements) {
    const b = createSakuraBlossom(color, pl.sc);
    b.position.set(...pl.pos);
    b.rotation.set(...pl.rot);
    flower.add(b);
  }

  const budMat = getLegoMaterial('#E594AA', { roughness: 0.28, clearcoat: 0.48 });
  for (const [bx, by, bz] of [[0.09, 0.32, 0.06], [-0.08, 0.42, -0.02], [0.03, 0.60, 0.06]]) {
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), budMat);
    bud.position.set(bx, by, bz);
    flower.add(bud);
  }

  addLegoStem(flower, { stemLength, radius: 0.022, stemColor: '#6D5247', withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
