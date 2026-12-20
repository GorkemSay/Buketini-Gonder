import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const CARNATION_PALETTES = {
  'rose-pink': { core: '#B65066', inner: '#CD687D', mid: '#DF8396', outer: '#EDA5B4' },
  ivory: { core: '#DFCDBA', inner: '#EBE0D3', mid: '#F4EDE4', outer: '#FCF8F4' },
  ruby: { core: '#6F182A', inner: '#8F2438', mid: '#AD344A', outer: '#C94D62' }
};

export function createCarnationFlower({ variant = 'rose-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(CARNATION_PALETTES, variant, 'rose-pink');
  const col = (c) => color || c;

  // Signature tall tubular carnation calyx
  const calyx = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.068, 0.22, 10),
    getLegoMaterial('#567D56', { roughness: 0.36, clearcoat: 0.28 })
  );
  calyx.position.y = -0.10;
  flower.add(calyx);

  // 4 dense ruffled scalloped tiers forming a rich carnation pom-pom
  const tiers = [
    { count: 5, r: 0.03, y: 0.06, tilt: 0.14, yaw: 0.2, w: 0.15, l: 0.20, c: col(base.core) },
    { count: 8, r: 0.075, y: 0.04, tilt: 0.42, yaw: 0.5, w: 0.18, l: 0.22, c: col(base.inner) },
    { count: 11, r: 0.12, y: 0.015, tilt: 0.72, yaw: 0.1, w: 0.19, l: 0.23, c: col(base.mid) },
    { count: 13, r: 0.15, y: -0.01, tilt: 1.05, yaw: 0.35, w: 0.19, l: 0.22, c: col(base.outer) }
  ];

  for (const t of tiers) {
    placeRadialRing(flower, {
      count: t.count, radius: t.r, y: t.y, tilt: t.tilt, yawOffset: t.yaw,
      buildPetal: (i) => createSculptedPetal({
        kind: 'ruffled', width: t.w, length: t.l, thickness: 0.016, cup: 0.028, arch: 0.03,
        color: t.c, stud: t.count === 11 && i % 3 === 0, studRadius: 0.016, castShadow: t.count <= 8
      })
    });
  }

  addLegoStem(flower, { stemLength, radius: 0.030 });
  flower.scale.setScalar(scale);
  return flower;
}
