import * as THREE from 'three';
import { getLegoMaterial, getStudGeometry } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, createStamenCluster, placeRadialRing } from './petalGeometries.js';

const LOTUS_PALETTES = {
  'dawn-pink': { inner: '#DE9BB0', mid: '#ECC0CC', outer: '#F7DCE4', pod: '#E3C25B' },
  'pure-white': { inner: '#EFECE3', mid: '#F7F4EE', outer: '#FFFFFF', pod: '#DFBF58' }
};

export function createLotusFlower({ variant = 'dawn-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LOTUS_PALETTES, variant, 'dawn-pink');
  const col = (c) => color || c;

  flower.add(createCalyx('#537A50', [0.18, 0.10, 0.18]));

  // Golden lotus seed receptacle with tiny seed studs
  const podMat = getLegoMaterial(base.pod, { roughness: 0.36, clearcoat: 0.24 });
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.052, 0.11, 12), podMat);
  pod.position.y = 0.065;
  flower.add(pod);

  const seedGeo = getStudGeometry(0.014, 0.012);
  const seedMat = getLegoMaterial('#9B7A22', { roughness: 0.45 });
  for (let s = 0; s < 6; s += 1) {
    const a = (s / 6) * Math.PI * 2;
    const dot = new THREE.Mesh(seedGeo, seedMat);
    dot.position.set(Math.cos(a) * 0.048, 0.125, Math.sin(a) * 0.048);
    flower.add(dot);
  }

  flower.add(createStamenCluster({
    count: 10, radius: 0.095, height: 0.14,
    filamentColor: '#F3DC84', antherColor: '#E5A82E', pistilColor: null
  }));

  // 3 staggered rings of 8 sculpted boat-shaped pointed lotus petals
  const rings = [
    { count: 8, r: 0.09, y: 0.02, tilt: 0.36, yaw: 0, w: 0.16, l: 0.30, c: col(base.inner) },
    { count: 8, r: 0.13, y: 0.005, tilt: 0.72, yaw: Math.PI / 8, w: 0.19, l: 0.35, c: col(base.mid) },
    { count: 8, r: 0.16, y: -0.01, tilt: 1.08, yaw: 0, w: 0.21, l: 0.36, c: col(base.outer) }
  ];

  for (const r of rings) {
    placeRadialRing(flower, {
      count: r.count, radius: r.r, y: r.y, tilt: r.tilt, yawOffset: r.yaw,
      buildPetal: (i) => createSculptedPetal({
        kind: 'pointed', width: r.w, length: r.l, thickness: 0.020, cup: 0.052, arch: -0.02,
        color: r.c, stud: r.tilt === 0.72 && i % 2 === 0, studRadius: 0.018, castShadow: true
      })
    });
  }

  addLegoStem(flower, { stemLength, radius: 0.036 });
  flower.scale.setScalar(scale);
  return flower;
}
