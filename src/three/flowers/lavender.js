import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

function createLavenderSpike(mainCol, lightCol, calyxCol, height = 0.62) {
  const spike = new THREE.Group();
  const stalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.016, height, 6),
    getLegoMaterial('#628460', { roughness: 0.40 })
  );
  stalk.position.y = height * 0.5;
  spike.add(stalk);

  const whorls = 7;
  for (let i = 0; i < whorls; i += 1) {
    const t = i / (whorls - 1);
    const y = 0.08 + t * (height - 0.12);
    const sz = 0.056 * (1 - t * 0.34);
    placeRadialRing(spike, {
      count: i === whorls - 1 ? 4 : 6,
      radius: 0.018 * (1 - t * 0.3),
      y,
      tilt: 0.55,
      yawOffset: i * 0.52,
      buildPetal: (k) => createSculptedPetal({
        kind: 'cupped', width: sz, length: sz * 1.45, thickness: 0.016, cup: 0.018, arch: 0.01,
        color: k % 3 === 0 ? lightCol : k % 4 === 0 ? calyxCol : mainCol
      })
    });
  }
  return spike;
}

export function createLavenderFlower({ color = '#8F77B5', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const mainSpike = createLavenderSpike(color, '#AE98D1', '#6E5A94', 0.64);
  flower.add(mainSpike);

  const sideSpike = createLavenderSpike(color, '#AE98D1', '#6E5A94', 0.50);
  sideSpike.position.set(0.08, 0.02, 0.04);
  sideSpike.rotation.set(0.14, 0.5, -0.22);
  flower.add(sideSpike);

  addLegoStem(flower, { stemLength, radius: 0.022, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
