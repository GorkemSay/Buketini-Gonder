import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';

const LILY_PALETTES = {
  magenta: { throat: '#C84B7A', dot: '#8D244D', mid: '#F2B8CD', rib: '#DC729A', tip: '#FFF7FA' },
  'soft-pink': { throat: '#DE6E93', dot: '#B8456C', mid: '#F7C6D6', rib: '#E788A8', tip: '#FFFFFF' }
};

export function createStargazerLilyFlower({ variant = 'soft-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LILY_PALETTES, variant, 'soft-pink');
  const throat = color || base.throat;

  flower.add(createCalyx('#638C60', [0.18, 0.14, 0.18]));

  // 6 graceful multi-plate arching LEGO petals
  for (let i = 0; i < 6; i += 1) {
    const isOuter = i % 2 === 1;
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 6) * Math.PI * 2;
    pivot.position.y = isOuter ? -0.02 : 0.02;

    const seg1 = createLegoBrick({ size: [0.22, 0.065, 0.30], color: throat, studs: [1, 2], studRadius: 0.042 });
    seg1.position.set(0, 0.06, 0.20);
    seg1.rotation.x = -0.34;
    pivot.add(seg1);

    const dot = createLegoBrick({ size: [0.055, 0.025, 0.14], color: base.dot, studs: null, castShadow: false });
    dot.position.set(0, 0.095, 0.24);
    dot.rotation.x = -0.34;
    pivot.add(dot);

    const seg2 = createLegoBrick({ size: [0.27, 0.062, 0.32], color: base.mid, studs: [2, 2], studRadius: 0.038 });
    seg2.position.set(0, 0.13, 0.45);
    seg2.rotation.x = -0.08;
    pivot.add(seg2);

    const rib = createLegoBrick({ size: [0.085, 0.035, 0.24], color: base.rib, studs: [1, 2], studRadius: 0.024, castShadow: false });
    rib.position.set(0, 0.162, 0.44);
    rib.rotation.x = -0.08;
    pivot.add(rib);

    const seg3 = createLegoBrick({ size: [0.22, 0.058, 0.28], color: base.tip, studs: [2, 1], studRadius: 0.036 });
    seg3.position.set(0, 0.11, 0.70);
    seg3.rotation.x = 0.24;
    pivot.add(seg3);

    const seg4 = createLegoBrick({ size: [0.13, 0.050, 0.18], color: '#FFFFFF', studs: [1, 1], studRadius: 0.032 });
    seg4.position.set(0, 0.03, 0.88);
    seg4.rotation.x = 0.56;
    pivot.add(seg4);

    flower.add(pivot);
  }

  // Curved stamens with dark mahogany anthers
  const filamentMat = getLegoMaterial('#C9D67A', { roughness: 0.28 });
  const antherMat = getLegoMaterial('#4F212B', { roughness: 0.35 });
  for (let k = 0; k < 6; k += 1) {
    const sg = new THREE.Group();
    sg.rotation.y = (k / 6) * Math.PI * 2 + 0.25;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.03, 0.02),
      new THREE.Vector3(0, 0.20, 0.10),
      new THREE.Vector3(0, 0.36, 0.20)
    ]);
    sg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.015, 6, false), filamentMat));
    const anther = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.055, 6, 8), antherMat);
    anther.position.set(0, 0.37, 0.21);
    anther.rotation.x = 0.75;
    sg.add(anther);
    flower.add(sg);
  }

  const pistil = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.38, 8), getLegoMaterial('#84AC68'));
  pistil.position.y = 0.20;
  flower.add(pistil);

  addLegoStem(flower, { stemLength, radius: 0.04 });
  flower.scale.setScalar(scale);
  return flower;
}
