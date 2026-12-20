import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const LISIANTHUS_PALETTES = {
  champagne: { inner: '#F5E7DA', outer: '#EBD5C4', rim: '#DFC1AA' },
  lavender: { inner: '#DDD0EB', outer: '#C9B3DC', rim: '#B296CC' },
  rose: { inner: '#F1C6D3', outer: '#E3A1B4', rim: '#D2829A' }
};

export function createLisianthusFlower({ variant = 'champagne', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LISIANTHUS_PALETTES, variant, 'champagne');
  const innerCol = color || base.inner;
  const outerCol = color || base.outer;

  flower.add(createCalyx('#60875C', [0.14, 0.13, 0.14]));

  // Subtle pale-yellow pistil
  const pistil = createLegoBrick({ size: [0.065, 0.09, 0.065], color: '#EAD37E', studs: [1, 1], studRadius: 0.024 });
  pistil.position.y = 0.08;
  flower.add(pistil);

  // 5 inner upright ruffled petals
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const p = createLegoBrick({ size: [0.18, 0.19, 0.05], color: innerCol, studs: [2, 1], studRadius: 0.023 });
    p.position.set(Math.cos(a) * 0.115, 0.10, Math.sin(a) * 0.115);
    p.rotation.set(0.18, -a + Math.PI / 2 + 0.16, 0);
    flower.add(p);
  }

  // 5 recurved outer bell-cup petals
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 5;
    const p = createLegoBrick({ size: [0.22, 0.21, 0.052], color: i % 2 === 0 ? outerCol : base.rim, studs: [2, 1], studRadius: 0.024 });
    p.position.set(Math.cos(a) * 0.185, 0.075, Math.sin(a) * 0.185);
    p.rotation.set(0.46, -a + Math.PI / 2, 0);
    flower.add(p);
  }

  // Delicate unopened side bud
  const twig = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.016, 0.28, 6),
    getLegoMaterial('#6B9166', { roughness: 0.34, clearcoat: 0.28 })
  );
  twig.position.set(0.14, 0.0, 0.06);
  twig.rotation.z = -0.58;
  flower.add(twig);

  const bud = createLegoBrick({ size: [0.10, 0.15, 0.10], color: outerCol, studs: [1, 1], studRadius: 0.028 });
  bud.position.set(0.24, 0.10, 0.06);
  bud.rotation.z = -0.35;
  flower.add(bud);

  addLegoStem(flower, { stemLength, radius: 0.028 });
  flower.scale.setScalar(scale);
  return flower;
}
