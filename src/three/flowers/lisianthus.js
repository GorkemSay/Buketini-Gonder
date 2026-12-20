import * as THREE from 'three';
import { getLegoMaterial } from '../legoMaterials.js';
import { addLegoStem, createCalyx, resolveVariant } from './stemHelper.js';
import { createSculptedPetal, createStamenCluster, placeRadialRing } from './petalGeometries.js';

const LISIANTHUS_PALETTES = {
  champagne: { inner: '#DEC1AB', mid: '#EBD5C4', outer: '#F8EDE4' },
  lavender: { inner: '#B296CA', mid: '#C9B3DC', outer: '#E3D5EF' },
  rose: { inner: '#CE8199', mid: '#E3A1B4', outer: '#F4CBD7' }
};

export function createLisianthusFlower({ variant = 'champagne', color, scale = 1.0, stemLength = 0 } = {}) {
  const flower = new THREE.Group();
  const base = resolveVariant(LISIANTHUS_PALETTES, variant, 'champagne');
  const col = (c) => color || c;

  flower.add(createCalyx('#587E53', [0.15, 0.11, 0.15]));
  flower.add(createStamenCluster({
    count: 5, radius: 0.042, height: 0.12,
    filamentColor: '#E5DF94', antherColor: '#E0AE38', pistilColor: '#87AE6A'
  }));

  // Inner ruffled swirl + outer wide cupped bell petals
  placeRadialRing(flower, {
    count: 5, radius: 0.068, y: 0.02, tilt: 0.26, yawOffset: 0.2, twist: 0.14,
    buildPetal: () => createSculptedPetal({
      kind: 'ruffled', width: 0.19, length: 0.26, thickness: 0.018, cup: 0.052, arch: 0.02,
      color: col(base.inner), castShadow: true
    })
  });
  placeRadialRing(flower, {
    count: 7, radius: 0.125, y: 0.0, tilt: 0.58, yawOffset: 0.55, twist: 0.08,
    buildPetal: (i) => createSculptedPetal({
      kind: 'ruffled', width: 0.23, length: 0.29, thickness: 0.018, cup: 0.050, arch: 0.045,
      color: i % 2 === 0 ? col(base.mid) : col(base.outer), stud: i % 3 === 0, studRadius: 0.017
    })
  });

  // Delicate companion side bud on forked twig
  const twig = new THREE.Mesh(
    new THREE.CylinderGeometry(0.010, 0.013, 0.26, 6),
    getLegoMaterial('#5D8458', { roughness: 0.36 })
  );
  twig.position.set(0.11, -0.02, 0.04);
  twig.rotation.z = -0.62;
  flower.add(twig);

  const bud = new THREE.Group();
  bud.position.set(0.19, 0.08, 0.06);
  bud.rotation.z = -0.45;
  placeRadialRing(bud, {
    count: 3, radius: 0.022, y: 0, tilt: -0.05,
    buildPetal: () => createSculptedPetal({
      kind: 'cupped', width: 0.085, length: 0.14, thickness: 0.014, cup: 0.03, arch: -0.01,
      color: col(base.inner)
    })
  });
  flower.add(bud);

  addLegoStem(flower, { stemLength, radius: 0.028 });
  flower.scale.setScalar(scale);
  return flower;
}
