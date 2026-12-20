import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const LILAC_PALETTES = {
  classic: { p1: '#9C7ABD', p2: '#B395CF', p3: '#CCB5E2', eye: '#F4ECF8' },
  white: { p1: '#EAE4EE', p2: '#F4F0F5', p3: '#FFFFFF', eye: '#E5DFB5' }
};

export function createLilacFlower({ variant = 'classic', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LILAC_PALETTES, variant, 'classic');
  const shades = [color || base.p1, color || base.p2, color || base.p3];

  const rachis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.024, 0.62, 6),
    getLegoMaterial('#5B7F56', { roughness: 0.38 })
  );
  rachis.position.y = 0.24;
  flower.add(rachis);

  // Conical panicle of 28 delicate 4-petal sculpted lilac star florets
  const UP = new THREE.Vector3(0, 1, 0);
  const eyeGeo = new THREE.SphereGeometry(0.012, 6, 6);
  const eyeMat = getLegoMaterial(base.eye, { roughness: 0.30 });

  for (let i = 0; i < 28; i += 1) {
    const t = i / 27;
    const a = i * 2.39996;
    const r = 0.145 * (1 - t * 0.72) + (i % 2) * 0.02;
    const y = -0.02 + t * 0.56;
    const dir = new THREE.Vector3(Math.cos(a) * 0.85, 0.48 + t * 0.45, Math.sin(a) * 0.85).normalize();

    const floret = new THREE.Group();
    floret.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    floret.quaternion.setFromUnitVectors(UP, dir);

    const sz = 0.072 * (1 - t * 0.28);
    placeRadialRing(floret, {
      count: 4, radius: 0.008, y: 0, tilt: 1.30, yawOffset: i * 0.5,
      buildPetal: () => createSculptedPetal({
        kind: 'cupped', width: sz, length: sz * 1.15, thickness: 0.012, cup: 0.014, arch: 0.01,
        color: shades[i % shades.length]
      })
    });
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.y = 0.01;
    floret.add(eye);
    flower.add(floret);
  }

  addLegoStem(flower, { stemLength, radius: 0.030 });
  flower.scale.setScalar(scale);
  return flower;
}
