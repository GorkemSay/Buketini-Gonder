import * as THREE from 'three';
import { getLegoMaterial, getStudGeometry } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

export function createSunflowerFlower({ color = '#E8B431', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();

  // Green sepal backing cup
  const backing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.11, 0.10, 14),
    getLegoMaterial('#51784B', { roughness: 0.36, clearcoat: 0.30 })
  );
  backing.position.y = -0.05;
  flower.add(backing);

  // Dark textured espresso seed head dome
  const centerMat = getLegoMaterial('#432816', { roughness: 0.58, clearcoat: 0.12 });
  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.10, 18), centerMat);
  center.position.y = 0.035;
  center.castShadow = true;
  flower.add(center);

  // Concentric Fibonacci seed studs + golden pollen halo
  const seedGeo = getStudGeometry(0.024, 0.022);
  const darkSeedMat = getLegoMaterial('#2F1B0E', { roughness: 0.62, clearcoat: 0.08 });
  const pollenMat = getLegoMaterial('#A86B22', { roughness: 0.45, clearcoat: 0.18 });
  for (let i = 0; i < 18; i += 1) {
    const r = 0.035 + Math.sqrt(i / 18) * 0.155;
    const a = i * 2.39996;
    const s = new THREE.Mesh(seedGeo, i > 11 ? pollenMat : darkSeedMat);
    s.position.set(Math.cos(a) * r, 0.092 - (r * 0.06), Math.sin(a) * r);
    flower.add(s);
  }

  // 2 staggered rings of 16 sculpted pointed golden/amber ray petals
  placeRadialRing(flower, {
    count: 16, radius: 0.20, y: 0.035, tilt: 1.38, yawOffset: 0,
    buildPetal: (i) => createSculptedPetal({
      kind: 'pointed', width: 0.115, length: 0.34, thickness: 0.018, cup: 0.014, arch: 0.03,
      color, stud: i % 4 === 0, studRadius: 0.016, castShadow: true
    })
  });
  placeRadialRing(flower, {
    count: 16, radius: 0.21, y: 0.01, tilt: 1.50, yawOffset: Math.PI / 16,
    buildPetal: () => createSculptedPetal({
      kind: 'pointed', width: 0.105, length: 0.32, thickness: 0.016, cup: 0.012, arch: 0.04,
      color: '#D59B20'
    })
  });

  // Green involucre bracts under the petals
  placeRadialRing(flower, {
    count: 10, radius: 0.17, y: -0.02, tilt: 1.72, yawOffset: 0.18,
    buildPetal: () => createSculptedPetal({
      kind: 'pointed', width: 0.09, length: 0.20, thickness: 0.014, cup: 0.01, arch: 0.02,
      color: '#4F7749', matOpts: { roughness: 0.38, clearcoat: 0.26 }
    })
  });

  addLegoStem(flower, { stemLength, radius: 0.040 });
  flower.scale.setScalar(scale);
  return flower;
}
