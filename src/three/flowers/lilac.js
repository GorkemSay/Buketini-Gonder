import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';

const LILAC_PALETTES = {
  classic: { dark: '#9B7BB8', mid: '#B395CF', light: '#CBB3E0' },
  white: { dark: '#E4DDE8', mid: '#F4F0F5', light: '#FFFFFF' }
};

export function createLilacFlower({ variant = 'classic', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LILAC_PALETTES, variant, 'classic');
  const cols = color ? [color, color, color] : [base.dark, base.mid, base.light];
  const panicleH = 0.80;

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.030, panicleH, 6),
    getLegoMaterial('#64825D', { roughness: 0.36, clearcoat: 0.30 })
  );
  core.position.y = panicleH * 0.45;
  flower.add(core);

  // 5 conical tiers tapering upward
  const tiers = [
    { y: 0.14, count: 6, r: 0.155, sz: 0.115 },
    { y: 0.30, count: 5, r: 0.130, sz: 0.105 },
    { y: 0.46, count: 4, r: 0.100, sz: 0.095 },
    { y: 0.61, count: 3, r: 0.068, sz: 0.085 },
    { y: 0.74, count: 1, r: 0.000, sz: 0.080 }
  ];

  tiers.forEach((tier, ti) => {
    for (let i = 0; i < tier.count; i += 1) {
      const a = (i / tier.count) * Math.PI * 2 + ti * 0.55;
      const floret = createLegoBrick({
        size: [tier.sz, tier.sz * 0.72, tier.sz],
        color: cols[(i + ti) % cols.length],
        studs: [2, 2],
        studRadius: tier.sz * 0.17,
        castShadow: ti < 3
      });
      floret.position.set(Math.cos(a) * tier.r, tier.y, Math.sin(a) * tier.r);
      floret.rotation.set(0.28, -a, 0.18);
      flower.add(floret);
    }
  });

  addLegoStem(flower, { stemLength, radius: 0.032 });
  flower.scale.setScalar(scale);
  return flower;
}
