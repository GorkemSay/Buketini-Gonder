import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const HIBISCUS_PALETTES = {
  'coral-red': { petal: '#E04C56', throat: '#8F162A', column: '#C92A44' },
  'sunset-gold': { petal: '#F0B34C', throat: '#B83424', column: '#D95632' },
  pink: { petal: '#EA7DA0', throat: '#A82654', column: '#D64876' }
};

export function createHibiscusFlower({ variant = 'coral-red', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(HIBISCUS_PALETTES, variant, 'coral-red');
  const petalCol = color || base.petal;

  flower.add(createCalyx('#4D764A', [0.16, 0.11, 0.16]));

  // 5 broad tropical ruffled petals with deep crimson throat base
  placeRadialRing(flower, {
    count: 5, radius: 0.06, y: 0.02, tilt: 1.08, yawOffset: 0.2,
    buildPetal: (i) => {
      const g = new THREE.Group();
      g.add(createSculptedPetal({
        kind: 'ruffled', width: 0.32, length: 0.42, thickness: 0.018, cup: 0.045, arch: 0.06,
        color: petalCol, stud: i % 2 === 0, studRadius: 0.018, castShadow: true
      }));
      const throat = createSculptedPetal({
        kind: 'pointed', width: 0.14, length: 0.18, thickness: 0.014, cup: 0.015, arch: 0.01,
        color: base.throat
      });
      throat.position.set(0, 0.01, 0.018);
      g.add(throat);
      return g;
    }
  });

  // Signature protruding central staminal column with golden pollen puffs
  const colMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.024, 0.42, 8),
    getLegoMaterial(base.column, { roughness: 0.30, clearcoat: 0.45 })
  );
  colMesh.position.y = 0.22;
  flower.add(colMesh);

  const puffGeo = new THREE.SphereGeometry(0.022, 7, 6);
  const puffMat = getLegoMaterial('#F5CE42', { roughness: 0.40 });
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    const p = new THREE.Mesh(puffGeo, puffMat);
    p.position.set(Math.cos(a) * 0.036, 0.33 + (k % 3) * 0.032, Math.sin(a) * 0.036);
    flower.add(p);
  }

  addLegoStem(flower, { stemLength, radius: 0.032 });
  flower.scale.setScalar(scale);
  return flower;
}
