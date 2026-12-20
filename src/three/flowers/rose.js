import * as THREE from 'three';
import { createLegoBrick } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const ROSE_PALETTES = {
  crimson: { outer: '#B8323E', mid: '#9B2430', heart: '#741621' },
  blush: { outer: '#F2BAC5', mid: '#E498A8', heart: '#D17488' },
  cream: { outer: '#F6EDE2', mid: '#EADBC8', heart: '#DAC3A8' }
};

export function createRoseFlower({ variant = 'blush', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(ROSE_PALETTES, variant, 'blush');
  const outer = color || base.outer;
  const mid = color || base.mid;
  const heart = color || base.heart;

  flower.add(createCalyx('#5E8458', [0.18, 0.12, 0.18]));

  // Tight spiral rosebud core
  const core = createLegoBrick({ size: [0.16, 0.18, 0.16], color: heart, studs: [1, 1], studRadius: 0.046 });
  core.position.y = 0.09;
  flower.add(core);

  // Inner spiral ring (4 angled beveled plates)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const p = createLegoBrick({ size: [0.20, 0.19, 0.068], color: mid, studs: [2, 1], studRadius: 0.026 });
    p.position.set(Math.cos(a) * 0.125, 0.08, Math.sin(a) * 0.125);
    p.rotation.set(0.14, -a + Math.PI / 2 + 0.22, 0);
    flower.add(p);
  }

  // Outer lush cupped petal ring (6 wider plates)
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const p = createLegoBrick({ size: [0.22, 0.20, 0.072], color: outer, studs: [2, 1], studRadius: 0.028 });
    p.position.set(Math.cos(a) * 0.215, 0.05, Math.sin(a) * 0.215);
    p.rotation.set(0.32, -a + Math.PI / 2 + 0.18, 0);
    flower.add(p);
  }

  // 4 green sepals fanning beneath outer petals
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const sepal = createLegoBrick({ size: [0.10, 0.045, 0.22], color: '#587F54', studs: [1, 1], studRadius: 0.024 });
    sepal.position.set(Math.cos(a) * 0.14, -0.04, Math.sin(a) * 0.14);
    sepal.rotation.set(0.45, -a + Math.PI / 2, 0);
    flower.add(sepal);
  }

  addLegoStem(flower, { stemLength });
  flower.scale.setScalar(scale);
  return flower;
}
