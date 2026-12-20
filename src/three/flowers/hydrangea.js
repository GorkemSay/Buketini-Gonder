import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const HYDRANGEA_PALETTES = {
  sky: { p1: '#85AED8', p2: '#A2C5E8', p3: '#7498C8', eye: '#F6F3E8' },
  blush: { p1: '#DF9FB6', p2: '#EEBCCD', p3: '#CE86A0', eye: '#FFF8F2' },
  cream: { p1: '#EFECE3', p2: '#FAF8F3', p3: '#E2DDD0', eye: '#DCE3B8' }
};

export function createHydrangeaFlower({ variant = 'sky', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(HYDRANGEA_PALETTES, variant, 'sky');
  const shades = [color || base.p1, color || base.p2, color || base.p3];

  // Inner hidden stem sphere
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    getLegoMaterial('#62845E', { roughness: 0.45 })
  );
  core.position.y = 0.14;
  flower.add(core);

  // 24 sculpted 4-petal hydrangea florets arranged in a lush Fibonacci dome
  const eyeGeo = new THREE.SphereGeometry(0.018, 6, 6);
  const eyeMat = getLegoMaterial(base.eye, { roughness: 0.30, clearcoat: 0.40 });
  const UP = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < 24; i += 1) {
    const phi = Math.acos(1 - (i + 0.5) / 28);
    const theta = i * 2.39996;
    const r = 0.255;
    const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
    const floret = new THREE.Group();
    floret.position.set(dir.x * r, 0.14 + dir.y * r * 0.86, dir.z * r);
    floret.quaternion.setFromUnitVectors(UP, dir);

    const fCol = shades[i % shades.length];
    placeRadialRing(floret, {
      count: 4, radius: 0.012, y: 0, tilt: 1.32, yawOffset: i * 0.45,
      buildPetal: () => createSculptedPetal({
        kind: 'notched', width: 0.115, length: 0.115, thickness: 0.014, cup: 0.020, arch: 0.012,
        color: fCol
      })
    });
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.y = 0.015;
    floret.add(eye);
    flower.add(floret);
  }

  // 4 broad sculpted basal hydrangea leaves
  placeRadialRing(flower, {
    count: 4, radius: 0.12, y: -0.02, tilt: 1.28, yawOffset: 0.4,
    buildPetal: () => createSculptedPetal({
      kind: 'leaf', width: 0.18, length: 0.28, thickness: 0.016, cup: 0.015, arch: 0.03,
      color: '#4F7750', matOpts: { roughness: 0.36 }
    })
  });

  addLegoStem(flower, { stemLength, radius: 0.038 });
  flower.scale.setScalar(scale);
  return flower;
}
