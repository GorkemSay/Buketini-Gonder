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

const UP = new THREE.Vector3(0, 1, 0);

export function orientAlongAxis(obj, fromPos, toPos, twistRad = 0) {
  const dir = toPos.clone().sub(fromPos).normalize();
  const qAlign = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const qTwist = new THREE.Quaternion().setFromAxisAngle(UP, twistRad);
  obj.quaternion.copy(qAlign).multiply(qTwist);
}

export function addFoliageRing(root, foliageId, placements = []) {
  const tipR = foliageId === 'fern' ? 0.72 : 0.84;
  for (let i = 0; i < placements.length; i += 1) {
    const pl = placements[i];
    const a = Math.atan2(pl.pos[2], pl.pos[0]);
    const basePos = new THREE.Vector3(Math.cos(a) * 0.22, 0.68, Math.sin(a) * 0.22);
    const tipPos = new THREE.Vector3(Math.cos(a) * tipR, 1.94, Math.sin(a) * tipR);
    const sprig = createFoliageSprig(foliageId, {
      scale: Math.min(0.90, pl.scale ?? 0.88),
      length: basePos.distanceTo(tipPos)
    });
    sprig.position.copy(basePos);
    orientAlongAxis(sprig, basePos, tipPos, -a + Math.PI * 0.5);
    registerBuildable(sprig, pl.order ?? (0.36 + (i / Math.max(1, placements.length)) * 0.12));
    root.add(sprig);
  }
}

export function placeFlowers(root, items = []) {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const rawR = Math.hypot(item.pos[0], item.pos[2]);
    const a = Math.atan2(item.pos[2], item.pos[0]);
    const clampedR = Math.min(0.86, rawR);
    const x = rawR > 0.001 ? Math.cos(a) * clampedR : 0;
    const z = rawR > 0.001 ? Math.sin(a) * clampedR : 0;
    const headY = Math.max(1.98, item.pos[1]);
    const headPos = new THREE.Vector3(x, headY, z);
    const anchorPos = new THREE.Vector3(x * 0.16, 0.30, z * 0.16);

    const scale = item.scale ?? 1.0;
    const flower = createFreeFlower(item.id, {
      variant: item.variant,
      scale,
      stemLength: headPos.distanceTo(anchorPos) / Math.max(0.5, scale)
    });
    flower.position.copy(headPos);
    orientAlongAxis(flower, anchorPos, headPos, -a + (item.rot?.[1] ?? 0));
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
  const safeWrap = {
    ...wrapOptions,
    yTop: Math.min(wrapOptions.yTop ?? 1.82, 1.84),
    backFlare: Math.min(wrapOptions.backFlare ?? 0.48, 0.52)
  };
  const wrapper = createFreeWrapper(wrapId, { ribbonHex, ...safeWrap });
  group.add(wrapper.group);
  addLeafCollar(group, {
    count: 14,
    y: 1.72,
    ...collar,
    radius: Math.min(0.86, collar.radius ?? 0.84)
  });
  if (foliage.length > 0) addFoliageRing(group, foliageId, foliage);
  placeFlowers(group, flowers);
  return { group, lights: [], pins };
}
