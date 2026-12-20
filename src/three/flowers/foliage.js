import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';

export function createEucalyptusSprig({ scale = 1.0, length = 1.35 } = {}) {
  const sprig = new THREE.Group();
  const stemMat = getLegoMaterial('#658370', { roughness: 0.38, clearcoat: 0.26 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, length * 0.35, 0.02),
    new THREE.Vector3(-0.04, length * 0.72, -0.02),
    new THREE.Vector3(0.02, length, 0.01)
  ]);
  sprig.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 6, false), stemMat));

  const pairs = 7;
  for (let i = 0; i < pairs; i += 1) {
    const t = 0.18 + (i / (pairs - 1)) * 0.78;
    const pt = curve.getPoint(t);
    const sz = 0.17 * (1 - t * 0.42);
    const twist = (i % 2) * (Math.PI * 0.42);
    for (const side of [-1, 1]) {
      const leaf = createLegoBrick({
        size: [sz, 0.026, sz * 1.12],
        color: (i + (side > 0 ? 0 : 1)) % 2 === 0 ? '#6C8D79' : '#7E9E8A',
        studs: [1, 1],
        studRadius: sz * 0.22,
        matOpts: { roughness: 0.44, clearcoat: 0.22 }
      });
      leaf.position.set(
        pt.x + Math.cos(twist) * side * (sz * 0.62),
        pt.y,
        pt.z + Math.sin(twist) * side * (sz * 0.62)
      );
      leaf.rotation.set(0.28, twist, side * -0.45);
      sprig.add(leaf);
    }
  }

  sprig.scale.setScalar(scale);
  return sprig;
}

export function createFernFrond({ scale = 1.0, length = 1.40 } = {}) {
  const frond = new THREE.Group();
  const rachisMat = getLegoMaterial('#4A6E53', { roughness: 0.36, clearcoat: 0.28 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, length * 0.36, 0.06),
    new THREE.Vector3(0, length * 0.72, 0.18),
    new THREE.Vector3(0, length, 0.34)
  ]);
  frond.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.018, 6, false), rachisMat));

  const pairs = 7;
  for (let i = 0; i < pairs; i += 1) {
    const t = 0.20 + (i / (pairs - 1)) * 0.76;
    const pt = curve.getPoint(t);
    const w = 0.28 * (1 - t * 0.58);
    for (const side of [-1, 1]) {
      const pinna = createLegoBrick({
        size: [w, 0.022, 0.068],
        color: i % 2 === 0 ? '#4F7359' : '#608669',
        studs: [1, 1],
        studRadius: 0.018,
        matOpts: { roughness: 0.38, clearcoat: 0.28 },
        castShadow: i < 4
      });
      pinna.position.set(pt.x + side * (w * 0.5 + 0.015), pt.y, pt.z);
      pinna.rotation.set(0.18, side * -0.22, side * -0.18);
      frond.add(pinna);
    }
  }

  frond.scale.setScalar(scale);
  return frond;
}

export function createFoliageSprig(foliageId, options = {}) {
  if (foliageId === 'eucalyptus') return createEucalyptusSprig(options);
  if (foliageId === 'fern') return createFernFrond(options);
  throw new Error(`Unknown foliage ID: "${foliageId}".`);
}
