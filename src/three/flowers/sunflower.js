import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';

export function createSunflowerFlower({ color = '#E8B431', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();

  // Green sepal backing disc
  const backing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.13, 0.10, 12),
    getLegoMaterial('#557C4F', { roughness: 0.34, clearcoat: 0.35 })
  );
  backing.position.y = -0.05;
  flower.add(backing);

  // Dark textured brown studded seed center
  const centerMat = getLegoMaterial('#4A2E1B', { roughness: 0.56, clearcoat: 0.12 });
  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.11, 16), centerMat);
  center.position.y = 0.04;
  center.castShadow = true;
  flower.add(center);

  // Center seed micro-studs (inner ring + outer ring)
  const seedRing = createLegoBrick({
    size: [0.22, 0.045, 0.22],
    color: '#3B2314',
    studs: [2, 2],
    studRadius: 0.034,
    matOpts: { roughness: 0.58, clearcoat: 0.10 },
    castShadow: false
  });
  seedRing.position.y = 0.10;
  flower.add(seedRing);

  // 2 staggered rings of 12 bright golden beveled ray petals
  const petalRings = [
    { count: 12, radius: 0.33, y: 0.025, w: 0.105, d: 0.28, pitch: 0.14, col: color, phase: 0 },
    { count: 12, radius: 0.35, y: 0.005, w: 0.095, d: 0.26, pitch: 0.26, col: '#D89F24', phase: Math.PI / 12 }
  ];

  for (const r of petalRings) {
    for (let i = 0; i < r.count; i += 1) {
      const a = (i / r.count) * Math.PI * 2 + r.phase;
      const petal = createLegoBrick({
        size: [r.w, 0.042, r.d],
        color: r.col,
        studs: [1, 2],
        studRadius: 0.024
      });
      petal.position.set(Math.cos(a) * r.radius, r.y, Math.sin(a) * r.radius);
      petal.rotation.set(r.pitch, -a + Math.PI / 2, 0);
      flower.add(petal);
    }
  }

  // Slight forward tilt so sunflower faces hero camera nicely
  flower.rotation.x = 0.22;
  addLegoStem(flower, { stemLength, radius: 0.044 });
  flower.scale.setScalar(scale);
  return flower;
}
