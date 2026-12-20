import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial } from '../legoMaterials.js';

export function resolveVariant(paletteMap, variantId, fallbackKey) {
  if (variantId && Object.prototype.hasOwnProperty.call(paletteMap, variantId)) {
    return paletteMap[variantId];
  }
  return paletteMap[fallbackKey];
}

export function createCalyx(color = '#638C60', size = [0.16, 0.12, 0.16]) {
  const calyx = createLegoBrick({ size, color, studs: [1, 1], studRadius: size[0] * 0.24 });
  calyx.position.y = -size[1] * 0.5;
  return calyx;
}

export function addLegoStem(group, {
  stemLength = 0,
  radius = 0.032,
  stemColor = '#5F845A',
  leafColor = '#6E9567',
  withLeaves = true
} = {}) {
  if (!stemLength || stemLength <= 0) return group;

  const stemMat = getLegoMaterial(stemColor, { roughness: 0.32, clearcoat: 0.42 });
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.9, radius, stemLength, 8),
    stemMat
  );
  stem.position.y = -stemLength * 0.5;
  stem.castShadow = true;
  stem.receiveShadow = true;
  group.add(stem);

  if (withLeaves && stemLength >= 0.7) {
    for (const side of [-1, 1]) {
      const leaf = createLegoBrick({
        size: [0.12, 0.04, 0.28],
        color: leafColor,
        studs: [1, 2],
        studRadius: 0.024,
        matOpts: { roughness: 0.28, clearcoat: 0.48 }
      });
      leaf.position.set(side * 0.09, -stemLength * (side > 0 ? 0.38 : 0.56), 0);
      leaf.rotation.set(0.32, side * Math.PI * 0.42, side * -0.45);
      group.add(leaf);
    }
  }

  return group;
}
