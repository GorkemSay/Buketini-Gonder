import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const DAHLIA_PALETTES = {
  burgundy: { c1: '#5C1129', c2: '#7A1B3A', c3: '#982B4F', c4: '#B8456A', core: '#E6B242' },
  peach: { c1: '#C9664A', c2: '#DF8064', c3: '#EF9B7E', c4: '#F8BC9F', core: '#EAB844' },
  ivory: { c1: '#D8C8B4', c2: '#E8DDD0', c3: '#F4EBE0', c4: '#FDFBF7', core: '#DFB654' }
};

export function createDahliaFlower({ variant = 'burgundy', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(DAHLIA_PALETTES, variant, 'burgundy');
  const col = (c) => color || c;

  flower.add(createCalyx('#4D744C', [0.18, 0.10, 0.18]));

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    getLegoMaterial(base.core, { roughness: 0.38, clearcoat: 0.25 })
  );
  core.position.y = 0.07;
  flower.add(core);

  // 4 dense geometric starburst tiers of rolled quill petals (62 petals)
  const tiers = [
    { count: 10, r: 0.045, y: 0.07, tilt: 0.24, yaw: 0.0, w: 0.068, l: 0.18, c: col(base.c1) },
    { count: 14, r: 0.088, y: 0.052, tilt: 0.56, yaw: 0.22, w: 0.078, l: 0.23, c: col(base.c2) },
    { count: 18, r: 0.132, y: 0.028, tilt: 0.92, yaw: 0.10, w: 0.082, l: 0.26, c: col(base.c3) },
    { count: 20, r: 0.168, y: 0.002, tilt: 1.28, yaw: 0.30, w: 0.084, l: 0.28, c: col(base.c4) }
  ];

  for (const t of tiers) {
    placeRadialRing(flower, {
      count: t.count, radius: t.r, y: t.y, tilt: t.tilt, yawOffset: t.yaw,
      buildPetal: () => createSculptedPetal({
        kind: 'pointed', width: t.w, length: t.l, thickness: 0.016, cup: 0.036, arch: -0.012,
        color: t.c
      })
    });
  }

  addLegoStem(flower, { stemLength, radius: 0.036 });
  flower.scale.setScalar(scale);
  return flower;
}
