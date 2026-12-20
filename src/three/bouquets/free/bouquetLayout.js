import * as THREE from 'three';
import { getLegoMaterial, registerBuildable } from '../../legoMaterials.js';
import { createFreeWrapper } from '../../wrappers/index.js';
import { createFoliageSprig, createFreeFlower } from '../../flowers/index.js';
import { createSculptedPetal, placeRadialRing } from '../../flowers/petalGeometries.js';

export function addLeafCollar(root, {
  count = 14,
  radius = 0.84,
  y = 1.72,
  primary = '#4E7553',
  secondary = '#638C66',
  accent = '#78A07A'
} = {}) {
  const collarGroup = new THREE.Group();

  // Inner matte botanical moss cushion hides bare stems when viewed from above
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.72, radius * 0.40, 0.26, 18),
    getLegoMaterial('#3F6044', { roughness: 0.62, clearcoat: 0.10 })
  );
  cushion.position.y = y - 0.16;
  collarGroup.add(cushion);

  // Inner upward-cupped sculpted leaf ring
  placeRadialRing(collarGroup, {
    count: Math.max(8, Math.round(count * 0.75)),
    radius: radius * 0.56,
    y: y - 0.04,
    tilt: 0.72,
    yawOffset: 0.2,
    buildPetal: (i) =>
      createSculptedPetal({
        kind: 'leaf',
        width: 0.22,
        length: 0.42,
        thickness: 0.020,
        cup: 0.022,
        arch: 0.045,
        color: i % 2 === 0 ? primary : secondary,
        matOpts: { roughness: 0.36, clearcoat: 0.30 }
      })
  });

  // Outer gracefully arching sculpted leaf rosette
  placeRadialRing(collarGroup, {
    count,
    radius: radius * 0.78,
    y: y - 0.08,
    tilt: 1.05,
    buildPetal: (i) =>
      createSculptedPetal({
        kind: 'leaf',
        width: 0.24,
        length: 0.44,
        thickness: 0.020,
        cup: 0.020,
        arch: 0.055,
        color: i % 3 === 0 ? accent : i % 2 === 0 ? secondary : primary,
        stud: i % 3 === 0,
        studRadius: 0.024,
        matOpts: { roughness: 0.34, clearcoat: 0.32 }
      })
  });

  registerBuildable(collarGroup, 0.30);
  root.add(collarGroup);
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
