import * as THREE from 'three';
import { customBouquetRecipeSchema } from '../../../shared/schemas.js';
import { FREE_FOLIAGE_IDS, FREE_WRAP_IDS, getFlowerById, getWrapById } from '../../../shared/catalog.js';
import { registerBuildable } from '../legoMaterials.js';
import { createFreeWrapper } from '../wrappers/index.js';
import { createFoliageSprig, createFreeFlower } from '../flowers/index.js';
import { addLeafCollar } from './free/bouquetLayout.js';

const GOLDEN_ANGLE = 2.399963229728653;
const UP = new THREE.Vector3(0, 1, 0);

function orientAlongAxis(obj, fromPos, toPos, twistRad = 0) {
  const dir = toPos.clone().sub(fromPos).normalize();
  const qAlign = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const qTwist = new THREE.Quaternion().setFromAxisAngle(UP, twistRad);
  obj.quaternion.copy(qAlign).multiply(qTwist);
}

const WIDE_BLOOM_SCALE = Object.freeze({
  'stargazer-lily': 0.80,
  sunflower: 0.88,
  hydrangea: 0.90,
  peony: 0.92,
  lotus: 0.90,
  chrysanthemum: 0.92,
  'white-orchid': 0.94,
  dahlia: 0.90,
  magnolia: 0.90,
  hibiscus: 0.90,
  camellia: 0.94
});

function hashRecipe(parsed) {
  const key = JSON.stringify({
    m: parsed.mainFlowers.map((f) => [f.flowerId, f.variantId || '', f.count]),
    f: parsed.fillers.map((f) => [f.flowerId, f.variantId || '', f.count]),
    fol: parsed.foliageId,
    w: parsed.wrapId,
    r: parsed.ribbonHex.toLowerCase()
  });
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function interleaveStems(entries) {
  const queues = entries.map((e) =>
    Array.from({ length: e.count }, () => ({ flowerId: e.flowerId, variantId: e.variantId }))
  );
  const out = [];
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      if (q.length > 0) {
        out.push(q.shift());
        added = true;
      }
    }
  }
  return out;
}

function buildDeterministicExplode(pos, order, idx) {
  const horiz = new THREE.Vector3(pos.x, 0, pos.z);
  if (horiz.lengthSq() < 0.001) {
    const a = idx * 1.1;
    horiz.set(Math.cos(a), 0, Math.sin(a));
  } else {
    horiz.normalize();
  }
  const offset = new THREE.Vector3(
    horiz.x * (0.58 + order * 1.08),
    1.10 + order * 1.45,
    horiz.z * (0.58 + order * 1.08)
  );
  const rot = new THREE.Euler(
    Math.sin(idx * 1.7) * 0.28,
    Math.cos(idx * 2.1) * 0.36,
    Math.sin(idx * 2.9) * 0.26
  );
  return { offset, rot };
}

function createPinCamera(pos, dist = 5.0) {
  const yaw = Math.atan2(pos[0], pos[2] || 0.001);
  const clampedDist = Math.max(4.6, Math.min(5.5, dist));
  return {
    yaw: Number(yaw.toFixed(3)),
    pitch: Number((pos[1] > 2.15 ? 0.28 : 0.16).toFixed(3)),
    dist: Number(clampedDist.toFixed(2))
  };
}

function roundVec3(v) {
  return [Number(v[0].toFixed(3)), Number(v[1].toFixed(3)), Number(v[2].toFixed(3))];
}

export function estimateCustomPieceCount(recipe) {
  const parsed = customBouquetRecipeSchema.parse(recipe);
  const basePieces = 58; // wrapper + collar + 5 foliage sprigs
  const flowerPieces = [...parsed.mainFlowers, ...parsed.fillers].reduce((sum, entry) => {
    const def = getFlowerById(entry.flowerId);
    return sum + (def?.pieceEstimate ?? 14) * entry.count;
  }, 0);
  return basePieces + flowerPieces;
}

export function extractCustomSwatches(recipe) {
  const parsed = customBouquetRecipeSchema.parse(recipe);
  const colors = [];
  for (const entry of [...parsed.mainFlowers, ...parsed.fillers]) {
    const def = getFlowerById(entry.flowerId);
    const variant = entry.variantId
      ? def?.variants.find((v) => v.id === entry.variantId)
      : def?.variants[0];
    if (variant?.hex && !colors.includes(variant.hex)) {
      colors.push(variant.hex);
    }
  }
  const wrap = getWrapById(parsed.wrapId);
  if (wrap?.hex && !colors.includes(wrap.hex)) colors.push(wrap.hex);
  if (!colors.includes(parsed.ribbonHex)) colors.push(parsed.ribbonHex);
  return colors.slice(0, 5);
}

function normalizePreviewRecipe(recipe) {
  const safeList = (arr) =>
    Array.isArray(arr)
      ? arr.filter((e) => e && typeof e.flowerId === 'string' && getFlowerById(e.flowerId)?.tier === 'free' && Number(e.count) > 0)
        .map((e) => ({ flowerId: e.flowerId, variantId: e.variantId, count: Math.min(15, Math.floor(Number(e.count))) }))
      : [];
  const wrapId = FREE_WRAP_IDS.includes(recipe?.wrapId) ? recipe.wrapId : 'blush-tissue';
  const foliageId = FREE_FOLIAGE_IDS.includes(recipe?.foliageId) ? recipe.foliageId : 'eucalyptus';
  const ribbonHex = typeof recipe?.ribbonHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(recipe.ribbonHex)
    ? recipe.ribbonHex
    : '#bf6350';
  return {
    mainFlowers: safeList(recipe?.mainFlowers),
    fillers: safeList(recipe?.fillers),
    foliageId,
    wrapId,
    ribbonHex
  };
}

/**
 * Deterministically assembles a validated free custom bouquet recipe into a lush,
 * zero-clipping 360° LEGO bouquet with auto-generated 3D pin anchors.
 * When allowEmptyPreview is true, 0 stems renders ONLY the empty wrapper + ribbon bow.
 */
export function assembleCustomBouquet(recipe, { allowEmptyPreview = false } = {}) {
  const parsed = allowEmptyPreview
    ? normalizePreviewRecipe(recipe)
    : customBouquetRecipeSchema.parse(recipe);
  const seed = hashRecipe(parsed);
  const angleOffset = ((seed % 360) * Math.PI) / 180;

  const group = new THREE.Group();
  const wrapper = createFreeWrapper(parsed.wrapId, {
    ribbonHex: parsed.ribbonHex,
    baseR: 0.52, waistR: 0.39, topR: 1.74, yTop: 1.82, backFlare: 0.48, sheets: 20
  });
  group.add(wrapper.group);

  const mainQueue = interleaveStems(parsed.mainFlowers);
  const fillerQueue = interleaveStems(parsed.fillers);
  if (allowEmptyPreview && mainQueue.length + fillerQueue.length === 0) {
    const wrapDef = getWrapById(parsed.wrapId);
    return {
      group,
      lights: [],
      pins: [],
      meta: {
        pieceCount: 0,
        swatches: [wrapDef?.hex, parsed.ribbonHex].filter(Boolean),
        totalStems: 0
      }
    };
  }

  addLeafCollar(group, { count: 14, radius: 0.84, y: 1.72 });
  const tipRadius = parsed.foliageId === 'fern' ? 0.72 : 0.84;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + angleOffset * 0.25;
    const basePos = new THREE.Vector3(Math.cos(a) * 0.22, 0.68, Math.sin(a) * 0.22);
    const tipPos = new THREE.Vector3(Math.cos(a) * tipRadius, 1.94, Math.sin(a) * tipRadius);
    const sprig = createFoliageSprig(parsed.foliageId, { scale: 0.88, length: basePos.distanceTo(tipPos) });
    sprig.position.copy(basePos);
    orientAlongAxis(sprig, basePos, tipPos, -a + Math.PI * 0.5);
    registerBuildable(sprig, 0.36 + i * 0.024);
    group.add(sprig);
  }

  const placedMain = [];
  const placedFiller = [];
  // Past 16 stems the dome widens (same bloom density) and blooms shrink a touch,
  // so a full 25-stem bouquet stays airy instead of overlapping.
  const totalStems = mainQueue.length + fillerQueue.length;
  const spread = Math.sqrt(Math.max(1, totalStems / 16));
  const crowdScale = Math.pow(spread, -0.4);

  // Main flowers: Vogel golden-angle phyllotaxis dome with exact waist-converging stems
  for (let i = 0; i < mainQueue.length; i += 1) {
    const stem = mainQueue[i];
    const isCrown = i === 0;
    const t = mainQueue.length <= 1 ? 0 : i / (mainQueue.length - 1);
    const radius = isCrown ? 0 : (0.30 + Math.sqrt(t) * 0.56) * spread;
    const angle = angleOffset + i * GOLDEN_ANGLE;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = isCrown ? 2.42 : 2.38 - Math.pow(radius / (0.86 * spread), 1.35) * 0.38;
    const baseScale = (WIDE_BLOOM_SCALE[stem.flowerId] ?? 0.98) * crowdScale;
    const scale = isCrown ? Math.min(1.06, baseScale * 1.06) : baseScale;
    const order = 0.48 + (i / Math.max(1, mainQueue.length)) * 0.34;

    const headPos = new THREE.Vector3(x, y, z);
    const anchorPos = new THREE.Vector3(x * 0.16, 0.28, z * 0.16);
    const flower = createFreeFlower(stem.flowerId, {
      variant: stem.variantId,
      scale,
      stemLength: headPos.distanceTo(anchorPos)
    });
    flower.position.copy(headPos);
    orientAlongAxis(flower, anchorPos, headPos, -angle + (isCrown ? 0.12 : 0));
    const ex = buildDeterministicExplode(flower.position, order, i);
    registerBuildable(flower, order, ex.offset, ex.rot);
    group.add(flower);
    placedMain.push({ pos: [x, y, z], stem });
  }

  // Filler stems: interstitial outer/mid pockets with exact waist-converging stems
  for (let j = 0; j < fillerQueue.length; j += 1) {
    const stem = fillerQueue[j];
    const angle = angleOffset + Math.PI * 0.5 + j * GOLDEN_ANGLE;
    const frac = fillerQueue.length <= 1 ? 0.5 : j / (fillerQueue.length - 1);
    const radius = Math.min(0.84, 0.42 + (j % 2 === 0 ? 0.16 : 0.38) * (0.85 + frac * 0.15)) * spread;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = 2.18 - (Math.hypot(x, z) / (0.86 * spread)) * 0.16;
    const order = 0.82 + (j / Math.max(1, fillerQueue.length)) * 0.10;

    const headPos = new THREE.Vector3(x, y, z);
    const anchorPos = new THREE.Vector3(x * 0.16, 0.30, z * 0.16);
    const flower = createFreeFlower(stem.flowerId, {
      variant: stem.variantId,
      scale: 0.92 * crowdScale,
      stemLength: headPos.distanceTo(anchorPos)
    });
    flower.position.copy(headPos);
    orientAlongAxis(flower, anchorPos, headPos, -angle);
    const ex = buildDeterministicExplode(flower.position, order, mainQueue.length + j);
    registerBuildable(flower, order, ex.offset, ex.rot);
    group.add(flower);
    placedFiller.push({ pos: [x, y, z], stem });
  }

  // Deterministic 3 pin anchors framed on crown, side accent, and bow/filler
  const p1Raw = placedMain[0]
    ? [placedMain[0].pos[0], placedMain[0].pos[1] + 0.16, placedMain[0].pos[2] + 0.04]
    : [0, 2.45, 0.05];
  const p2Entry = placedMain[Math.min(placedMain.length - 1, Math.max(1, Math.floor(placedMain.length * 0.45)))];
  const p2Raw = p2Entry
    ? [p2Entry.pos[0], p2Entry.pos[1] + 0.12, p2Entry.pos[2]]
    : [0.48, 2.08, 0.42];
  const p3Entry = placedFiller[0] || placedMain[placedMain.length - 1];
  const p3Raw = p3Entry
    ? [p3Entry.pos[0], p3Entry.pos[1] + 0.10, p3Entry.pos[2]]
    : [0, 0.24, 0.50];

  const pins = [
    { id: 'pin-1', pos: roundVec3(p1Raw), camera: createPinCamera(p1Raw, 4.9) },
    { id: 'pin-2', pos: roundVec3(p2Raw), camera: createPinCamera(p2Raw, 5.1) },
    { id: 'pin-3', pos: roundVec3(p3Raw), camera: createPinCamera(p3Raw, 5.2) }
  ];

  return {
    group,
    lights: [],
    pins,
    meta: {
      pieceCount: allowEmptyPreview ? 0 : estimateCustomPieceCount(parsed),
      swatches: allowEmptyPreview ? [] : extractCustomSwatches(parsed),
      totalStems: mainQueue.length + fillerQueue.length
    }
  };
}
