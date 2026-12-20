import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';

function buildTinyBlossom(petalHex) {
  const b = new THREE.Group();
  const center = createLegoBrick({ size: [0.042, 0.035, 0.042], color: '#F2C94C', studs: [1, 1], studRadius: 0.014, castShadow: false });
  center.position.y = 0.018;
  b.add(center);

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const p = createLegoBrick({ size: [0.062, 0.024, 0.072], color: petalHex, studs: [1, 1], studRadius: 0.015, castShadow: false });
    p.position.set(Math.cos(a) * 0.062, 0.01, Math.sin(a) * 0.062);
    p.rotation.set(0.08, -a + Math.PI / 2, 0);
    b.add(p);
  }
  return b;
}

const OFFSETS = [
  [0, 0.34, 0],
  [0.14, 0.24, 0.09],
  [-0.14, 0.22, 0.08],
  [0.06, 0.16, -0.15],
  [-0.10, 0.12, -0.10]
];

export function createForgetMeNotFlower({ color = '#7EB2DC', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const twigMat = getLegoMaterial('#6F9368', { roughness: 0.38, clearcoat: 0.24 });

  for (let i = 0; i < OFFSETS.length; i += 1) {
    const [bx, by, bz] = OFFSETS[i];
    const end = new THREE.Vector3(bx, by, bz);
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.014, end.length(), 6), twigMat);
    twig.position.copy(end).multiplyScalar(0.5);
    twig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().normalize());
    flower.add(twig);

    const b = buildTinyBlossom(i % 2 === 0 ? color : '#9AC5E8');
    b.position.set(bx, by, bz);
    b.rotation.set(0.25 * (i % 2 ? 1 : -1), i * 0.9, 0.18 * (i % 3 - 1));
    flower.add(b);
  }

  addLegoStem(flower, { stemLength, radius: 0.020, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
