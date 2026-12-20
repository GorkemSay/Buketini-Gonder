import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { assembleCustomBouquet } from '../src/three/bouquets/customAssembler.js';

function innerWrapperRadiusAtY(y) {
  const yWaist = 0.16;
  const yTop = 1.82;
  const frac = Math.max(0, (y - yWaist) / (yTop - yWaist));
  return 0.375 + Math.pow(frac, 1.12) * 1.24;
}

const TEST_RECIPES = [
  {
    name: 'default rose + tulip + babys-breath + eucalyptus',
    recipe: {
      mainFlowers: [{ flowerId: 'rose', variantId: 'blush', count: 3 }, { flowerId: 'tulip', variantId: 'pastel-pink', count: 3 }],
      fillers: [{ flowerId: 'babys-breath', variantId: 'snow', count: 2 }],
      foliageId: 'eucalyptus',
      wrapId: 'blush-tissue',
      ribbonHex: '#bf6350'
    }
  },
  {
    name: 'max 15-stem wide blooms + fern',
    recipe: {
      mainFlowers: [
        { flowerId: 'stargazer-lily', count: 4 },
        { flowerId: 'sunflower', count: 4 },
        { flowerId: 'hydrangea', count: 3 }
      ],
      fillers: [
        { flowerId: 'lavender', count: 2 },
        { flowerId: 'daisy', count: 2 }
      ],
      foliageId: 'fern',
      wrapId: 'kraft-paper',
      ribbonHex: '#4f7359'
    }
  },
  {
    name: 'minimal 5-stem single variety + eucalyptus',
    recipe: {
      mainFlowers: [{ flowerId: 'peony', count: 5 }],
      fillers: [],
      foliageId: 'eucalyptus',
      wrapId: 'cream-linen',
      ribbonHex: '#c84b7a'
    }
  }
];

test('Empty custom bouquet preview renders only the empty wrapper with zero flowers/stems', () => {
  const empty = assembleCustomBouquet(
    { mainFlowers: [], fillers: [], foliageId: 'eucalyptus', wrapId: 'blush-tissue', ribbonHex: '#bf6350' },
    { allowEmptyPreview: true }
  );
  assert.equal(empty.group.children.length, 1);
  assert.equal(empty.meta.totalStems, 0);
  assert.equal(empty.pins.length, 0);
});

test('Custom bouquet stems and foliage stay strictly inside wrapping paper cone', () => {
  const v = new THREE.Vector3();

  for (const { name, recipe } of TEST_RECIPES) {
    const built = assembleCustomBouquet(recipe);
    built.group.updateMatrixWorld(true);

    // Child 0 is the wrapper; inspect all stems, flowers, collar, and foliage (index >= 1)
    for (let c = 1; c < built.group.children.length; c += 1) {
      built.group.children[c].traverse((obj) => {
        if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
        const pos = obj.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 1) {
          v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
          assert.ok(v.y >= 0.16, `${name}: vertex poked below waist (y=${v.y.toFixed(3)})`);
          if (v.y < 1.72) {
            const r = Math.hypot(v.x, v.z);
            const limit = innerWrapperRadiusAtY(v.y);
            assert.ok(
              r < limit,
              `${name}: vertex poked outside wrapper at y=${v.y.toFixed(3)} (r=${r.toFixed(3)} >= ${limit.toFixed(3)})`
            );
          }
        }
      });
    }
  }
});
