import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';

function buildSakuraBlossom(petalHex, centerHex, blossomScale = 1.0) {
  const b = new THREE.Group();
  const center = createLegoBrick({ size: [0.06, 0.045, 0.06], color: centerHex, studs: [1, 1], studRadius: 0.018, castShadow: false });
  center.position.y = 0.02;
  b.add(center);

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const p = createLegoBrick({ size: [0.088, 0.03, 0.115], color: petalHex, studs: [1, 1], studRadius: 0.020, castShadow: false });
    p.position.set(Math.cos(a) * 0.095, 0.01, Math.sin(a) * 0.095);
    p.rotation.set(0.12, -a + Math.PI / 2, 0);
    b.add(p);
  }
  b.scale.setScalar(blossomScale);
  return b;
}

/**
 * Classic daytime wood-twig sakura sprig (non-luminous — distinct from premium pearl-gold sakura bonsai).
 */
export function createSakuraFlower({ color = '#F6CDD7', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const twigMat = getLegoMaterial('#6D4E42', { roughness: 0.56, clearcoat: 0.12 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.24, 0.03),
    new THREE.Vector3(-0.04, 0.50, -0.04),
    new THREE.Vector3(0.06, 0.70, 0.02)
  ]);
  flower.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 6, false), twigMat));

  const blossoms = [
    { pos: [0.11, 0.18, 0.08], rot: [0.55, 0.4, -0.2], sc: 1.0 },
    { pos: [-0.08, 0.36, 0.09], rot: [0.65, -0.3, 0.25], sc: 0.92 },
    { pos: [0.09, 0.50, -0.09], rot: [-0.5, 0.5, -0.2], sc: 0.88 },
    { pos: [0.04, 0.66, 0.07], rot: [0.35, 0.1, 0.1], sc: 0.78 }
  ];
  for (const bl of blossoms) {
    const mesh = buildSakuraBlossom(color, '#DE7B95', bl.sc);
    mesh.position.set(...bl.pos);
    mesh.rotation.set(...bl.rot);
    flower.add(mesh);
  }

  for (const [bx, by, bz] of [[-0.08, 0.58, -0.02], [0.12, 0.33, -0.04]]) {
    const bud = createLegoBrick({ size: [0.06, 0.065, 0.06], color: '#EEA2B5', studs: [1, 1], studRadius: 0.018, castShadow: false });
    bud.position.set(bx, by, bz);
    flower.add(bud);
  }

  addLegoStem(flower, { stemLength, radius: 0.024, stemColor: '#6D4E42', withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
