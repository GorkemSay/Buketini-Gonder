import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem } from './stemHelper.js';

export function createLavenderFlower({ color = '#8F77B5', scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const spikeLen = 0.62;

  const coreStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.024, spikeLen, 6),
    getLegoMaterial('#6F876A', { roughness: 0.40, clearcoat: 0.22 })
  );
  coreStem.position.y = spikeLen * 0.46;
  flower.add(coreStem);

  const whorls = 6;
  for (let w = 0; w < whorls; w += 1) {
    const frac = w / (whorls - 1);
    const y = 0.04 + frac * (spikeLen - 0.08);
    const buds = frac > 0.78 ? 2 : 3;
    const r = 0.056 * (1 - frac * 0.42);
    const sz = 0.072 * (1 - frac * 0.25);
    const hueCol = w === whorls - 1 ? '#A690C8' : (w % 2 === 0 ? color : '#7E66A6');

    for (let i = 0; i < buds; i += 1) {
      const a = (i / buds) * Math.PI * 2 + w * 0.9;
      const bud = createLegoBrick({
        size: [sz * 0.85, sz * 1.15, sz * 0.85],
        color: hueCol,
        studs: [1, 1],
        studRadius: sz * 0.28,
        castShadow: false
      });
      bud.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      bud.rotation.set(0.32, -a, 0.22);
      flower.add(bud);
    }
  }

  addLegoStem(flower, { stemLength, radius: 0.020, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
