import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';

const CALLA_PALETTES = {
  ivory: { spathe: '#FAF7F0', spadix: '#EAB838' },
  'blush-pink': { spathe: '#EEC2CF', spadix: '#EAB838' },
  gold: { spathe: '#EFC65A', spadix: '#C47E1A' }
};

let cachedSpatheGeo = null;

function getCallaSpatheGeometry() {
  if (cachedSpatheGeo) return cachedSpatheGeo;
  // Sculpted open-seam trumpet cone with graceful sweeping lip
  const geo = new THREE.CylinderGeometry(0.24, 0.042, 0.54, 24, 10, true, 0, Math.PI * 1.92);
  geo.translate(0, 0.27, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / 0.54, 0, 1);
    const a = Math.atan2(z, x);
    // Elongate back lip gracefully into a curved calla point
    const backBoost = Math.max(0, -Math.sin(a)) * 0.24 * Math.pow(t, 1.4);
    const flare = 1 + Math.pow(t, 1.8) * 0.35;
    pos.setXYZ(i, x * flare, y + backBoost, z * flare - Math.pow(t, 2.2) * 0.08);
  }
  geo.computeVertexNormals();
  geo.userData.sharedCache = true;
  cachedSpatheGeo = geo;
  return geo;
}

export function createCallaLilyFlower({ variant = 'ivory', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(CALLA_PALETTES, variant, 'ivory');

  const spatheMat = getLegoMaterial(color || base.spathe, { roughness: 0.20, clearcoat: 0.68 });
  spatheMat.side = THREE.DoubleSide;
  const spathe = new THREE.Mesh(getCallaSpatheGeometry(), spatheMat);
  spathe.castShadow = true;
  flower.add(spathe);

  const spadix = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.032, 0.42, 10),
    getLegoMaterial(base.spadix, { roughness: 0.42, clearcoat: 0.24 })
  );
  spadix.position.set(0, 0.24, 0.015);
  spadix.rotation.x = 0.08;
  flower.add(spadix);

  addLegoStem(flower, { stemLength, radius: 0.036, withLeaves: false });
  flower.scale.setScalar(scale);
  return flower;
}
