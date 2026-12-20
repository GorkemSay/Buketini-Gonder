import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';
import { createSculptedPetal } from './petalGeometries.js';

function createOrchidBlossom(color = '#FAF8F3') {
  const bloom = new THREE.Group();

  // 3 pointed outer sepals (dorsal + 2 lower lateral)
  for (const [rx, ry, rz] of [[-0.25, 0, 0], [0.22, 0, 2.25], [0.22, 0, -2.25]]) {
    const sepal = createSculptedPetal({
      kind: 'pointed', width: 0.18, length: 0.30, thickness: 0.018, cup: 0.025, arch: 0.03,
      color: '#F3EFE6'
    });
    sepal.rotation.set(rx, ry, rz, 'YXZ');
    bloom.add(sepal);
  }

  // 2 broad rounded lateral moth-wing petals
  for (const side of [-1, 1]) {
    const wing = createSculptedPetal({
      kind: 'cupped', width: 0.28, length: 0.32, thickness: 0.020, cup: 0.045, arch: 0.02,
      color, stud: true, studRadius: 0.018, castShadow: true
    });
    wing.rotation.set(-0.12, side * 0.18, side * 1.32, 'YXZ');
    wing.position.set(side * 0.03, 0.01, 0.02);
    bloom.add(wing);
  }

  // Sculpted golden-speckled labellum (lip) & central column
  const lip = createSculptedPetal({
    kind: 'ruffled', width: 0.14, length: 0.19, thickness: 0.022, cup: 0.05, arch: 0.04,
    color: '#E6B84C', matOpts: { roughness: 0.26 }
  });
  lip.rotation.x = 2.15;
  lip.position.set(0, -0.02, 0.055);
  bloom.add(lip);

  const column = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 8, 8),
    getLegoMaterial('#F4D27A', { roughness: 0.28 })
  );
  column.position.set(0, 0.01, 0.06);
  bloom.add(column);

  return bloom;
}

export function createWhiteOrchidFlower({ color = '#FAF8F3', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const stemMat = getLegoMaterial('#567B52', { roughness: 0.34 });

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, 0),
    new THREE.Vector3(0, 0.18, 0.04),
    new THREE.Vector3(0, 0.42, 0.14),
    new THREE.Vector3(0, 0.56, 0.28)
  ]);
  flower.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 12, 0.018, 6, false), stemMat));

  const placements = [
    { pos: [0, 0.08, 0.05], rot: [0.22, 0.15, 0], sc: 1.02 },
    { pos: [-0.07, 0.28, 0.12], rot: [0.35, -0.28, 0.1], sc: 0.94 },
    { pos: [0.06, 0.44, 0.20], rot: [0.48, 0.22, -0.08], sc: 0.86 }
  ];
  for (const pl of placements) {
    const b = createOrchidBlossom(color);
    b.position.set(...pl.pos);
    b.rotation.set(...pl.rot);
    b.scale.setScalar(pl.sc);
    flower.add(b);
  }

  // 2 unopened pearl buds at the arching tip
  const budMat = getLegoMaterial('#F2EDE2', { roughness: 0.24, clearcoat: 0.55 });
  for (const [bx, by, bz, r] of [[0, 0.54, 0.27, 0.045], [0.02, 0.58, 0.33, 0.034]]) {
    const bud = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), budMat);
    bud.position.set(bx, by, bz);
    flower.add(bud);
  }

  addLegoStem(flower, { stemLength, radius: 0.028 });
  flower.scale.setScalar(scale);
  return flower;
}
