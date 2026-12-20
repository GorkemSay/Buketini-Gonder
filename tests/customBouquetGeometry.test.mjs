import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CURATED_BOUQUETS } from '../shared/catalog.js';
import { assembleCustomBouquet } from '../src/three/bouquets/customAssembler.js';
import { loadCatalogBouquet } from '../src/three/bouquets/index.js';

function innerWrapperRadiusAtY(y) {
  const yWaist = 0.16;
  const yTop = 1.82;
  const frac = Math.max(0, (y - yWaist) / (yTop - yWaist));
  return 0.375 + Math.pow(frac, 1.12) * 1.24;
}

function assertStrictlyInsideWrapper(group, label, maxCheckY = 1.70) {
  const v = new THREE.Vector3();
  group.updateMatrixWorld(true);
  for (let c = 1; c < group.children.length; c += 1) {
    group.children[c].traverse((obj) => {
      if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
      const pos = obj.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        assert.ok(v.y >= 0.16, `${label}: vertex poked below waist (y=${v.y.toFixed(3)})`);
        if (v.y < maxCheckY) {
          const r = Math.hypot(v.x, v.z);
          const limit = innerWrapperRadiusAtY(v.y);
          assert.ok(
            r < limit,
            `${label}: vertex poked outside wrapper at y=${v.y.toFixed(3)} (r=${r.toFixed(3)} >= ${limit.toFixed(3)})`
          );
        }
      }
    });
  }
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
      mainFlowers: [{ flowerId: 'stargazer-lily', count: 4 }, { flowerId: 'sunflower', count: 4 }, { flowerId: 'hydrangea', count: 3 }],
      fillers: [{ flowerId: 'lavender', count: 2 }, { flowerId: 'daisy', count: 2 }],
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
  },
  {
    name: 'Set C new sculpted flowers + olive-branch foliage',
    recipe: {
      mainFlowers: [{ flowerId: 'camellia', count: 3 }, { flowerId: 'dahlia', count: 3 }, { flowerId: 'calla-lily', count: 2 }],
      fillers: [{ flowerId: 'hyacinth', count: 2 }, { flowerId: 'mimosa', count: 2 }],
      foliageId: 'olive-branch',
      wrapId: 'sage-matte',
      ribbonHex: '#d9be9c'
    }
  },
  {
    name: 'max 25-stem: 5 wide main varieties + 3 fillers',
    recipe: {
      mainFlowers: [
        { flowerId: 'stargazer-lily', count: 5 }, { flowerId: 'sunflower', count: 4 }, { flowerId: 'hydrangea', count: 4 },
        { flowerId: 'peony', count: 3 }, { flowerId: 'lotus', count: 3 }
      ],
      fillers: [{ flowerId: 'lavender', count: 2 }, { flowerId: 'daisy', count: 2 }, { flowerId: 'babys-breath', count: 2 }],
      foliageId: 'fern',
      wrapId: 'kraft-paper',
      ribbonHex: '#4f7359'
    }
  },
  {
    name: 'max 25-stem: 3 main varieties at 9/9/1 + 3 fillers at 6',
    recipe: {
      mainFlowers: [{ flowerId: 'rose', count: 9 }, { flowerId: 'magnolia', count: 9 }, { flowerId: 'tulip', count: 1 }],
      fillers: [{ flowerId: 'mimosa', count: 6 }],
      foliageId: 'eucalyptus',
      wrapId: 'blush-tissue',
      ribbonHex: '#bf6350'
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
  for (const { name, recipe } of TEST_RECIPES) {
    const built = assembleCustomBouquet(recipe);
    assertStrictlyInsideWrapper(built.group, name, 1.72);
  }
});

test('All 12 curated free shop bouquets keep stems & foliage strictly inside wrapper', async () => {
  const freeBouquets = CURATED_BOUQUETS.filter((b) => b.tier === 'free');
  assert.equal(freeBouquets.length, 12);
  for (const b of freeBouquets) {
    const built = await loadCatalogBouquet(b.id);
    assertStrictlyInsideWrapper(built.group, b.id, 1.70);
  }
});

test('All 4 premium shop bouquets build cleanly with strict wrapper containment', async () => {
  const wrappedIds = new Set(['isiltili-gece-laleleri', 'kehribar-kalpli-zambaklar']);
  const premBouquets = CURATED_BOUQUETS.filter((b) => b.tier === 'premium');
  assert.equal(premBouquets.length, 4);
  for (const b of premBouquets) {
    const built = await loadCatalogBouquet(b.id);
    assert.ok(built.lights.length > 0, `${b.id}: expected premium PointLights`);
    assert.equal(built.pins.length, 3, `${b.id}: expected 3 pins`);
    if (typeof built.update === 'function') built.update(0.016, 1.5, 'starlight');
    if (wrappedIds.has(b.id)) {
      assertStrictlyInsideWrapper(built.group, b.id, 1.70);
    }
  }
});
