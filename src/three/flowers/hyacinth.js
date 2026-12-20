import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const HYACINTH_PALETTES = {
  cobalt: { p1: '#566EB8', p2: '#6C86D0', p3: '#8AA2E2' },
  pink: { p1: '#D8829E', p2: '#E89DB6', p3: '#F4BCD0' },
  cream: { p1: '#E5DCCB', p2: '#F5EFE2', p3: '#FFFFFF' }
};

export function createHyacinthFlower({ variant = 'cobalt', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(HYACINTH_PALETTES, variant, 'cobalt');
  const shades = [color || base.p1, color || base.p2, color || base.p3];

  const stalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.020, 0.028, 0.62, 8),
    getLegoMaterial('#567E52', { roughness: 0.36 })
  );
  stalk.position.y = 0.26;
  flower.add(stalk);

  // Dense cylindrical raceme of 24 spiraled 6-pointed star bell blossoms
  const UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 24; i += 1) {
    const t = i / 23;
    const a = i * 2.39996;
    const r = 0.095 * (1 - t * 0.32);
    const y = 0.0 + t * 0.54;
    const dir = new THREE.Vector3(Math.cos(a), 0.28 + t * 0.55, Math.sin(a)).normalize();

    const bell = new THREE.Group();
    bell.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    bell.quaternion.setFromUnitVectors(UP, dir);

    const sz = 0.062 * (1 - t * 0.22);
    placeRadialRing(bell, {
      count: 6, radius: 0.010, y: 0, tilt: 1.18, yawOffset: i * 0.3,
      buildPetal: () => createSculptedPetal({
        kind: 'pointed', width: sz, length: sz * 1.35, thickness: 0.012, cup: 0.015, arch: 0.025,
        color: shades[i % shades.length]
      })
    });
    flower.add(bell);
  }

  addLegoStem(flower, { stemLength, radius: 0.030, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
