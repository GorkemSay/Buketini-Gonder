import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';

const STOCK_PALETTES = {
  mauve: { primary: '#C59CB9', light: '#DCC0D4', tip: '#C8DEC2' },
  peach: { primary: '#E8B59A', light: '#F3D0BC', tip: '#CBE0C4' },
  cream: { primary: '#F4ECE2', light: '#FFFFFF', tip: '#D9E8D3' }
};

export function createStockFlower({ variant = 'mauve', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(STOCK_PALETTES, variant, 'mauve');
  const primary = color || base.primary;
  const spireH = 0.88;

  const core = createLegoBrick({ size: [0.052, spireH, 0.052], color: '#6E9169', studs: null });
  core.position.y = spireH * 0.44;
  flower.add(core);

  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const frac = 0.14 + (i / (count - 1)) * 0.82;
    const ang = i * 2.15;
    const r = 0.092 * (1 - (i / count) * 0.52);
    const sz = 0.135 - i * 0.007;
    const col = i >= count - 2 ? base.tip : (i % 2 === 0 ? primary : base.light);

    const floret = createLegoBrick({
      size: [sz, sz * 0.72, sz],
      color: col,
      studs: [1, 1],
      studRadius: sz * 0.28
    });
    floret.position.set(Math.cos(ang) * r, spireH * frac, Math.sin(ang) * r);
    floret.rotation.set(0.18, ang, 0.12);
    flower.add(floret);
  }

  addLegoStem(flower, { stemLength, radius: 0.028 });
  flower.scale.setScalar(scale);
  return flower;
}
