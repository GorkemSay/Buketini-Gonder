import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const STOCK_PALETTES = {
  mauve: { main: '#C59CB9', light: '#DDC0D4', bud: '#9F7494' },
  peach: { main: '#E8B59A', light: '#F5D2BE', bud: '#D19374' },
  cream: { main: '#F4ECE2', light: '#FDF9F4', bud: '#DECDBB' }
};

export function createStockFlower({ variant = 'mauve', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(STOCK_PALETTES, variant, 'mauve');
  const mainCol = color || base.main;

  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.026, 0.72, 8),
    getLegoMaterial('#5D8458', { roughness: 0.36 })
  );
  spine.position.y = 0.26;
  flower.add(spine);

  // 16 spiraled 4-petal sculpted ruffled florets ascending the stock spire
  for (let i = 0; i < 16; i += 1) {
    const t = i / 15;
    const a = i * 2.39996;
    const r = 0.095 * (1 - t * 0.58);
    const y = -0.02 + t * 0.56;
    const floret = new THREE.Group();
    floret.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    floret.rotation.set(0.35, -a, 0, 'YXZ');

    const sz = 0.105 * (1 - t * 0.34);
    placeRadialRing(floret, {
      count: 4, radius: 0.014, y: 0, tilt: 1.05, yawOffset: i * 0.4,
      buildPetal: () => createSculptedPetal({
        kind: 'ruffled', width: sz, length: sz * 1.15, thickness: 0.014, cup: 0.018, arch: 0.015,
        color: i % 3 === 0 ? base.light : mainCol
      })
    });
    flower.add(floret);
  }

  // 4 unopened pastel buds crowning the spire tip
  const budGeo = new THREE.SphereGeometry(0.036, 8, 6);
  const budMat = getLegoMaterial(base.bud, { roughness: 0.28, clearcoat: 0.45 });
  for (let b = 0; b < 4; b += 1) {
    const a = (b / 4) * Math.PI * 2;
    const bud = new THREE.Mesh(budGeo, budMat);
    bud.position.set(Math.cos(a) * 0.024, 0.58 + b * 0.025, Math.sin(a) * 0.024);
    flower.add(bud);
  }

  addLegoStem(flower, { stemLength, radius: 0.030 });
  flower.scale.setScalar(scale);
  return flower;
}
