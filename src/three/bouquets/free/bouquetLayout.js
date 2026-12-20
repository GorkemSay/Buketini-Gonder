import * as THREE from 'three';
import { createLegoBrick, registerBuildable } from '../../legoMaterials.js';
import { createFreeWrapper } from '../../wrappers/index.js';
import { createFoliageSprig, createFreeFlower } from '../../flowers/index.js';

export function addLeafCollar(root, {
  count = 14,
  radius = 0.94,
  y = 1.66,
  primary = '#688B64',
  secondary = '#7D9E77'
} = {}) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const leaf = createLegoBrick({
      size: [0.22, 0.058, 0.44],
      color: i % 2 === 0 ? primary : secondary,
      studs: [1, 3],
      studRadius: 0.034
    });
    leaf.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    leaf.rotation.set(0.35 * Math.sin(a), -a + Math.PI / 2, -0.35 * Math.cos(a));
    registerBuildable(leaf, 0.28 + (i / count) * 0.08);
    root.add(leaf);
  }
}

export function addFoliageRing(root, foliageId, placements = []) {
  for (let i = 0; i < placements.length; i += 1) {
    const pl = placements[i];
    const sprig = createFoliageSprig(foliageId, { scale: pl.scale ?? 0.95, length: pl.length ?? 1.25 });
    sprig.position.set(...pl.pos);
    if (pl.rot) sprig.rotation.set(...pl.rot);
    registerBuildable(sprig, pl.order ?? (0.36 + (i / Math.max(1, placements.length)) * 0.12));
    root.add(sprig);
  }
}

export function placeFlowers(root, items = []) {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const flower = createFreeFlower(item.id, {
      variant: item.variant,
      scale: item.scale ?? 1.0,
      stemLength: item.stemLength ?? 1.5
    });
    flower.position.set(...item.pos);
    if (item.rot) flower.rotation.set(...item.rot);
    registerBuildable(flower, item.order ?? (0.48 + (i / Math.max(1, items.length)) * 0.42));
    root.add(flower);
  }
}

export function buildCuratedFreeBouquet({
  wrapId,
  ribbonHex,
  wrapOptions = {},
  collar = {},
  foliageId = 'eucalyptus',
  foliage = [],
  flowers = [],
  pins = []
}) {
  const group = new THREE.Group();
  const wrapper = createFreeWrapper(wrapId, { ribbonHex, ...wrapOptions });
  group.add(wrapper.group);
  addLeafCollar(group, collar);
  if (foliage.length > 0) addFoliageRing(group, foliageId, foliage);
  placeFlowers(group, flowers);
  return { group, lights: [], pins };
}
