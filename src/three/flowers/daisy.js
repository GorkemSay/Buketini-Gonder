import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const DAISY_PALETTES = {
  white: { petal: '#FAF8F2', center: '#EBB632', ring: '#D69B1E' },
  chamomile: { petal: '#F5EAD0', center: '#E5A826', ring: '#C98A16' }
};

function createSingleDaisy(petalCol, centerCol, ringCol, bloomScale = 1.0) {
  const head = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    getLegoMaterial(centerCol, { roughness: 0.42, clearcoat: 0.24 })
  );
  dome.position.y = 0.01;
  head.add(dome);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.014, 6, 16),
    getLegoMaterial(ringCol, { roughness: 0.46 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.022;
  head.add(rim);

  placeRadialRing(head, {
    count: 14, radius: 0.072, y: 0.015, tilt: 1.48, yawOffset: 0,
    buildPetal: () => createSculptedPetal({
      kind: 'pointed', width: 0.068, length: 0.21, thickness: 0.014, cup: 0.010, arch: 0.022,
      color: petalCol
    })
  });

  head.scale.setScalar(bloomScale);
  return head;
}

export function createDaisyFlower({ variant = 'white', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(DAISY_PALETTES, variant, 'white');
  const petalCol = color || base.petal;
  const stemMat = getLegoMaterial('#5D8458', { roughness: 0.36 });

  // Main daisy head + 2 charming companion blooms on branched stems
  const main = createSingleDaisy(petalCol, base.center, base.ring, 1.0);
  main.position.y = 0.16;
  flower.add(main);

  const branches = [
    { pos: [0.16, 0.06, 0.08], rot: [0.28, 0.4, -0.32], sc: 0.82 },
    { pos: [-0.15, 0.09, -0.07], rot: [-0.22, -0.5, 0.30], sc: 0.76 }
  ];
  for (const br of branches) {
    const end = new THREE.Vector3(...br.pos);
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, end.length(), 6), stemMat);
    twig.position.copy(end).multiplyScalar(0.5);
    twig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().normalize());
    flower.add(twig);

    const sub = createSingleDaisy(petalCol, base.center, base.ring, br.sc);
    sub.position.copy(end);
    sub.rotation.set(...br.rot);
    flower.add(sub);
  }

  addLegoStem(flower, { stemLength, radius: 0.026 });
  flower.scale.setScalar(scale);
  return flower;
}
