import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { createSculptedPetal } from './petalGeometries.js';

export function createEucalyptusSprig({ scale = 1.0, length = 1.35 } = {}) {
  const sprig = new THREE.Group();
  const stemMat = getLegoMaterial('#5F7E6A', { roughness: 0.38, clearcoat: 0.26 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, length * 0.36, 0.02),
    new THREE.Vector3(-0.03, length * 0.72, -0.02),
    new THREE.Vector3(0.015, length, 0.01)
  ]);
  sprig.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 6, false), stemMat));

  const pairs = 8;
  for (let i = 0; i < pairs; i += 1) {
    const t = 0.16 + (i / (pairs - 1)) * 0.80;
    const pt = curve.getPoint(t);
    const sz = 0.175 * (1 - t * 0.40);
    const twist = (i % 2) * (Math.PI * 0.46);
    for (const side of [-1, 1]) {
      const leaf = createSculptedPetal({
        kind: 'cupped',
        width: sz * 0.98,
        length: sz * 1.18,
        thickness: 0.016,
        cup: 0.018,
        arch: 0.022,
        color: (i + (side > 0 ? 0 : 1)) % 2 === 0 ? '#658874' : '#7DA18C',
        stud: i % 3 === 0,
        studRadius: sz * 0.13,
        matOpts: { roughness: 0.40, clearcoat: 0.24 }
      });
      const pivot = new THREE.Group();
      pivot.position.copy(pt);
      pivot.rotation.y = twist + (side > 0 ? 0 : Math.PI);
      leaf.position.set(0, 0, 0.018);
      leaf.rotation.x = 1.08;
      pivot.add(leaf);
      sprig.add(pivot);
    }
  }

  sprig.scale.setScalar(scale);
  return sprig;
}

export function createFernFrond({ scale = 1.0, length = 1.40 } = {}) {
  const frond = new THREE.Group();
  const rachisMat = getLegoMaterial('#46694E', { roughness: 0.36, clearcoat: 0.28 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, length * 0.36, 0.05),
    new THREE.Vector3(0, length * 0.72, 0.16),
    new THREE.Vector3(0, length, 0.30)
  ]);
  frond.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.015, 6, false), rachisMat));

  const pairs = 9;
  for (let i = 0; i < pairs; i += 1) {
    const t = 0.16 + (i / (pairs - 1)) * 0.80;
    const pt = curve.getPoint(t);
    const bladeLen = 0.27 * (1 - t * 0.56);
    for (const side of [-1, 1]) {
      const pinna = createSculptedPetal({
        kind: 'leaf',
        width: 0.072 * (1 - t * 0.35),
        length: bladeLen,
        thickness: 0.014,
        cup: 0.008,
        arch: 0.025,
        color: i % 2 === 0 ? '#4B7154' : '#5E8666',
        matOpts: { roughness: 0.36, clearcoat: 0.28 }
      });
      const pivot = new THREE.Group();
      pivot.position.copy(pt);
      pivot.rotation.y = side > 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
      pinna.position.set(0, 0, 0.012);
      pinna.rotation.x = 1.18;
      pivot.add(pinna);
      frond.add(pivot);
    }
  }

  frond.scale.setScalar(scale);
  return frond;
}

export function createOliveBranch({ scale = 1.0, length = 1.38 } = {}) {
  const branch = new THREE.Group();
  const twigMat = getLegoMaterial('#6F6352', { roughness: 0.48, clearcoat: 0.16 });
  const oliveMat = getLegoMaterial('#566E42', { roughness: 0.30, clearcoat: 0.50 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, length * 0.35, 0.02),
    new THREE.Vector3(-0.02, length * 0.70, -0.01),
    new THREE.Vector3(0.02, length, 0.01)
  ]);
  branch.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.016, 6, false), twigMat));

  const pairs = 8;
  for (let i = 0; i < pairs; i += 1) {
    const t = 0.18 + (i / (pairs - 1)) * 0.78;
    const pt = curve.getPoint(t);
    const twist = (i % 2) * (Math.PI * 0.5);
    for (const side of [-1, 1]) {
      const leaf = createSculptedPetal({
        kind: 'leaf',
        width: 0.072 * (1 - t * 0.30),
        length: 0.24 * (1 - t * 0.34),
        thickness: 0.014,
        cup: 0.010,
        arch: 0.018,
        color: side > 0 ? '#6F8769' : '#859C7E',
        matOpts: { roughness: 0.42, clearcoat: 0.22 }
      });
      const pivot = new THREE.Group();
      pivot.position.copy(pt);
      pivot.rotation.y = twist + (side > 0 ? 0 : Math.PI);
      leaf.position.set(0, 0, 0.014);
      leaf.rotation.x = 0.86;
      pivot.add(leaf);
      branch.add(pivot);
    }
  }

  // 3 tiny sculptural matte olive drupes tucked near the upper nodes
  const oliveGeo = new THREE.SphereGeometry(0.032, 8, 8);
  oliveGeo.scale(0.85, 1.25, 0.85);
  for (const t of [0.46, 0.64, 0.78]) {
    const pt = curve.getPoint(t);
    const ol = new THREE.Mesh(oliveGeo, oliveMat);
    ol.position.set(pt.x + 0.035, pt.y - 0.01, pt.z + 0.025);
    branch.add(ol);
  }

  branch.scale.setScalar(scale);
  return branch;
}

export function createFoliageSprig(foliageId, options = {}) {
  if (foliageId === 'eucalyptus') return createEucalyptusSprig(options);
  if (foliageId === 'fern') return createFernFrond(options);
  if (foliageId === 'olive-branch') return createOliveBranch(options);
  throw new Error(`Unknown foliage ID: "${foliageId}".`);
}
