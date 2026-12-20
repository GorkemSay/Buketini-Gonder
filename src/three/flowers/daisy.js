import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';

const DAISY_PALETTES = {
  white: { petal: '#FAF8F2', center: '#EAB938' },
  chamomile: { petal: '#F3E7C8', center: '#DCA12A' }
};

function buildDaisyHead(petalHex, centerHex, headScale = 1.0) {
  const head = new THREE.Group();

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    getLegoMaterial(centerHex, { roughness: 0.42, clearcoat: 0.28 })
  );
  center.position.y = 0.01;
  head.add(center);

  const count = 10;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const petal = createLegoBrick({
      size: [0.068, 0.032, 0.19],
      color: petalHex,
      studs: [1, 1],
      studRadius: 0.020,
      castShadow: false
    });
    petal.position.set(Math.cos(a) * 0.175, 0.015, Math.sin(a) * 0.175);
    petal.rotation.set(0.08, -a + Math.PI / 2, 0);
    head.add(petal);
  }

  head.scale.setScalar(headScale);
  return head;
}

export function createDaisyFlower({ variant = 'white', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(DAISY_PALETTES, variant, 'white');
  const petalHex = color || base.petal;

  flower.add(buildDaisyHead(petalHex, base.center, 1.0));

  // Companion smaller daisy bud on a delicate side sprig
  const twigMat = getLegoMaterial('#6D9361', { roughness: 0.36, clearcoat: 0.25 });
  const sideTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.26, 6), twigMat);
  sideTwig.position.set(0.11, -0.02, 0.06);
  sideTwig.rotation.z = -0.62;
  flower.add(sideTwig);

  const budHead = buildDaisyHead(petalHex, base.center, 0.62);
  budHead.position.set(0.20, 0.07, 0.06);
  budHead.rotation.z = -0.32;
  flower.add(budHead);

  addLegoStem(flower, { stemLength, radius: 0.024, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
