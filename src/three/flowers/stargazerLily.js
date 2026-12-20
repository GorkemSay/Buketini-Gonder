import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, placeRadialRing } from './petalGeometries.js';

const LILY_PALETTES = {
  magenta: { throat: '#C84B7A', mid: '#F2B8CD', tip: '#FFF7FA', speckle: '#7E1B42' },
  'soft-pink': { throat: '#DE6E93', mid: '#F7C6D6', tip: '#FFFFFF', speckle: '#A3365B' }
};

export function createStargazerLilyFlower({ variant = 'soft-pink', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LILY_PALETTES, variant, 'soft-pink');
  const throat = color || base.throat;

  flower.add(createCalyx('#5F885C', [0.16, 0.13, 0.16]));

  // 6 sculpted arching lanceolate petals (inner 3 + outer 3 staggered) with rosy throat overlay
  const buildLilyPetal = (isOuter) => {
    const pGroup = new THREE.Group();
    const main = createSculptedPetal({
      kind: 'pointed', width: isOuter ? 0.28 : 0.25, length: 0.78, thickness: 0.022,
      cup: 0.035, arch: 0.14, curl: 0.16, color: base.tip, stud: !isOuter, studRadius: 0.020, castShadow: true
    });
    pGroup.add(main);

    const stripe = createSculptedPetal({
      kind: 'pointed', width: 0.14, length: 0.50, thickness: 0.014,
      cup: 0.018, arch: 0.07, curl: 0.04, color: base.mid
    });
    stripe.position.set(0, 0.05, 0.016);
    pGroup.add(stripe);

    const innerThroat = createSculptedPetal({
      kind: 'pointed', width: 0.11, length: 0.28, thickness: 0.014,
      cup: 0.012, arch: 0.02, curl: 0, color: throat
    });
    innerThroat.position.set(0, 0.02, 0.025);
    pGroup.add(innerThroat);

    const dotMat = getLegoMaterial(base.speckle, { roughness: 0.4 });
    const dotGeo = new THREE.SphereGeometry(0.014, 6, 6);
    for (const [dx, dy] of [[-0.03, 0.18], [0.03, 0.22], [-0.02, 0.29], [0.025, 0.33]]) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(dx, dy, 0.034);
      pGroup.add(dot);
    }
    return pGroup;
  };

  placeRadialRing(flower, { count: 3, radius: 0.04, y: 0.02, tilt: 0.96, yawOffset: 0, buildPetal: () => buildLilyPetal(false) });
  placeRadialRing(flower, { count: 3, radius: 0.05, y: -0.01, tilt: 1.08, yawOffset: Math.PI / 3, buildPetal: () => buildLilyPetal(true) });

  // 6 graceful curved stamens with dark mahogany anthers + central green pistil
  const filMat = getLegoMaterial('#C9D67A', { roughness: 0.28 });
  const anthMat = getLegoMaterial('#4F212B', { roughness: 0.36 });
  for (let k = 0; k < 6; k += 1) {
    const sg = new THREE.Group();
    sg.rotation.y = (k / 6) * Math.PI * 2 + 0.25;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.03, 0.02),
      new THREE.Vector3(0, 0.21, 0.10),
      new THREE.Vector3(0, 0.37, 0.21)
    ]);
    sg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.013, 6, false), filMat));
    const anther = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.052, 6, 8), anthMat);
    anther.position.set(0, 0.38, 0.22);
    anther.rotation.x = 0.75;
    sg.add(anther);
    flower.add(sg);
  }

  const pistil = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.40, 8), getLegoMaterial('#84AC68'));
  pistil.position.y = 0.21;
  flower.add(pistil);

  addLegoStem(flower, { stemLength, radius: 0.038 });
  flower.scale.setScalar(scale);
  return flower;
}
