import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';

function buildOrchidBloom(petalHex, scale = 1.0) {
  const bloom = new THREE.Group();

  // 2 broad lateral butterfly wings
  for (const side of [-1, 1]) {
    const wing = createLegoBrick({ size: [0.22, 0.046, 0.19], color: petalHex, studs: [2, 2], studRadius: 0.022 });
    wing.position.set(side * 0.15, 0.02, 0);
    wing.rotation.set(0.18, side * 0.16, side * -0.14);
    bloom.add(wing);
  }

  // Dorsal top sepal + 2 lower angled sepals
  const topSepal = createLegoBrick({ size: [0.15, 0.044, 0.19], color: '#FFFFFF', studs: [1, 2], studRadius: 0.022 });
  topSepal.position.set(0, 0.12, -0.06);
  topSepal.rotation.x = 0.85;
  bloom.add(topSepal);

  for (const side of [-1, 1]) {
    const low = createLegoBrick({ size: [0.11, 0.042, 0.18], color: petalHex, studs: [1, 1], studRadius: 0.022 });
    low.position.set(side * 0.085, -0.09, 0.03);
    low.rotation.set(-0.62, side * 0.28, 0);
    bloom.add(low);
  }

  // Golden-blush labellum lip
  const lip = createLegoBrick({ size: [0.09, 0.075, 0.11], color: '#E8B85C', studs: [1, 1], studRadius: 0.022 });
  lip.position.set(0, -0.01, 0.07);
  bloom.add(lip);

  const throatDot = createLegoBrick({ size: [0.05, 0.035, 0.06], color: '#CF8494', studs: null, castShadow: false });
  throatDot.position.set(0, 0.015, 0.085);
  bloom.add(throatDot);

  bloom.scale.setScalar(scale);
  return bloom;
}

export function createWhiteOrchidFlower({ color = '#F8F5EF', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();

  // Arching orchid spray stem carrying 3 blooms + 1 terminal bud
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.10, 0),
    new THREE.Vector3(0.06, 0.22, 0.04),
    new THREE.Vector3(0.18, 0.50, 0.08),
    new THREE.Vector3(0.32, 0.64, 0.10)
  ]);
  const spray = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 14, 0.020, 6, false),
    getLegoMaterial('#5E8458', { roughness: 0.34, clearcoat: 0.36 })
  );
  flower.add(spray);

  const placements = [
    { pos: [0.02, 0.12, 0.11], rot: [0.32, 0.18, 0], sc: 1.05 },
    { pos: [0.14, 0.39, 0.14], rot: [0.22, 0.36, -0.12], sc: 0.92 },
    { pos: [0.26, 0.57, 0.14], rot: [0.16, 0.48, -0.18], sc: 0.78 }
  ];
  for (const pl of placements) {
    const b = buildOrchidBloom(color, pl.sc);
    b.position.set(...pl.pos);
    b.rotation.set(...pl.rot);
    flower.add(b);
  }

  const bud = createLegoBrick({ size: [0.07, 0.09, 0.07], color: '#E8EEE4', studs: [1, 1], studRadius: 0.02 });
  bud.position.set(0.34, 0.66, 0.10);
  bud.rotation.z = -0.6;
  flower.add(bud);

  addLegoStem(flower, { stemLength, radius: 0.032 });
  flower.scale.setScalar(scale);
  return flower;
}
