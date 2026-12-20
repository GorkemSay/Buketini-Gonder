/**
 * Cached procedural sculpted LEGO-Botanical petal, leaf, and stamen builders.
 * All geometries carry userData.sharedCache = true for 60 FPS rendering & safe disposal.
 */

import * as THREE from 'three';
import { getLegoMaterial, getStudGeometry } from '../legoMaterials.js';

const petalGeoCache = new Map();

function buildPetalShape(kind, w, len) {
  const hw = w * 0.5;
  const shape = new THREE.Shape();

  if (kind === 'pointed') {
    shape.moveTo(-hw * 0.28, 0);
    shape.quadraticCurveTo(-hw * 1.05, len * 0.36, -hw * 0.62, len * 0.74);
    shape.quadraticCurveTo(-hw * 0.22, len * 0.94, 0, len);
    shape.quadraticCurveTo(hw * 0.22, len * 0.94, hw * 0.62, len * 0.74);
    shape.quadraticCurveTo(hw * 1.05, len * 0.36, hw * 0.28, 0);
    shape.closePath();
    return shape;
  }

  if (kind === 'ruffled') {
    shape.moveTo(-hw * 0.34, 0);
    shape.quadraticCurveTo(-hw * 1.04, len * 0.48, -hw * 0.88, len * 0.84);
    shape.quadraticCurveTo(-hw * 0.56, len * 1.04, -hw * 0.28, len * 0.90);
    shape.quadraticCurveTo(0, len * 1.06, hw * 0.28, len * 0.90);
    shape.quadraticCurveTo(hw * 0.56, len * 1.04, hw * 0.88, len * 0.84);
    shape.quadraticCurveTo(hw * 1.04, len * 0.48, hw * 0.34, 0);
    shape.closePath();
    return shape;
  }

  if (kind === 'notched') {
    shape.moveTo(-hw * 0.28, 0);
    shape.quadraticCurveTo(-hw * 1.05, len * 0.45, -hw * 0.72, len * 0.90);
    shape.quadraticCurveTo(-hw * 0.32, len * 1.04, 0, len * 0.84);
    shape.quadraticCurveTo(hw * 0.32, len * 1.04, hw * 0.72, len * 0.90);
    shape.quadraticCurveTo(hw * 1.05, len * 0.45, hw * 0.28, 0);
    shape.closePath();
    return shape;
  }

  if (kind === 'leaf') {
    shape.moveTo(-hw * 0.18, 0);
    shape.quadraticCurveTo(-hw * 1.02, len * 0.32, -hw * 0.72, len * 0.70);
    shape.quadraticCurveTo(-hw * 0.28, len * 0.92, 0, len);
    shape.quadraticCurveTo(hw * 0.28, len * 0.92, hw * 0.72, len * 0.70);
    shape.quadraticCurveTo(hw * 1.02, len * 0.32, hw * 0.18, 0);
    shape.closePath();
    return shape;
  }

  // Default: 'cupped' broad rounded rose/peony/tulip petal
  shape.moveTo(-hw * 0.34, 0);
  shape.quadraticCurveTo(-hw * 1.08, len * 0.42, -hw * 0.88, len * 0.80);
  shape.quadraticCurveTo(-hw * 0.48, len * 1.04, 0, len);
  shape.quadraticCurveTo(hw * 0.48, len * 1.04, hw * 0.88, len * 0.80);
  shape.quadraticCurveTo(hw * 1.08, len * 0.42, hw * 0.34, 0);
  shape.closePath();
  return shape;
}

export function getSculptedPetalGeometry({
  kind = 'cupped',
  width = 0.18,
  length = 0.24,
  thickness = 0.022,
  cup = 0.04,
  arch = 0.04,
  curl = 0.015
} = {}) {
  const key = `${kind}_${width.toFixed(3)}_${length.toFixed(3)}_${thickness.toFixed(3)}_${cup.toFixed(3)}_${arch.toFixed(3)}_${curl.toFixed(3)}`;
  if (petalGeoCache.has(key)) return petalGeoCache.get(key);

  const shape = buildPetalShape(kind, width, length);
  const bevelSize = Math.min(0.011, width * 0.055);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.34,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 8,
    steps: 4
  });

  geo.translate(0, 0, -thickness * 0.5);
  const pos = geo.attributes.position;
  const halfW = Math.max(0.01, width * 0.5);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / Math.max(0.01, length), 0, 1);
    const nx = x / halfW;
    const cupDelta = -cup * (nx * nx) * Math.sin(t * Math.PI);
    const archDelta = arch * (t * t) - curl * (t * t * t);
    const ruffleDelta = kind === 'ruffled' ? Math.sin(nx * 5.2) * 0.009 * (t * t) : 0;
    const veinDelta = kind === 'leaf' || kind === 'pointed' ? Math.abs(nx) * -0.014 * Math.sin(t * Math.PI) : 0;
    pos.setZ(i, z + cupDelta + archDelta + ruffleDelta + veinDelta);
  }
  geo.computeVertexNormals();
  geo.userData.sharedCache = true;
  petalGeoCache.set(key, geo);
  return geo;
}

export function createSculptedPetal({
  kind = 'cupped',
  width = 0.18,
  length = 0.24,
  thickness = 0.022,
  cup = 0.04,
  arch = 0.04,
  curl = 0.015,
  color = '#F2BAC5',
  stud = false,
  studRadius = 0.020,
  matOpts = {},
  castShadow = false
} = {}) {
  const mat = getLegoMaterial(color, { roughness: 0.20, clearcoat: 0.62, ...matOpts });
  const geo = getSculptedPetalGeometry({ kind, width, length, thickness, cup, arch, curl });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;

  if (!stud) return mesh;

  const group = new THREE.Group();
  group.add(mesh);
  const sGeo = getStudGeometry(studRadius, studRadius * 0.68);
  const studMesh = new THREE.Mesh(sGeo, mat);
  studMesh.rotation.x = Math.PI / 2;
  studMesh.position.set(0, length * 0.34, thickness * 0.55);
  group.add(studMesh);
  return group;
}

/**
 * Places `count` petals/elements with exact Y-pivot radial symmetry (no XYZ Euler skew).
 */
export function placeRadialRing(parent, {
  count,
  radius = 0,
  y = 0,
  tilt = 0.4,
  yawOffset = 0,
  twist = 0,
  buildPetal
}) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + yawOffset;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;
    const item = buildPetal(i, a);
    if (!item) continue;
    item.position.set(0, y, radius);
    item.rotation.x = tilt;
    if (twist) item.rotation.z = twist;
    pivot.add(item);
    parent.add(pivot);
  }
}

export function createStamenCluster({
  count = 6,
  radius = 0.055,
  height = 0.14,
  filamentColor = '#D5DF86',
  antherColor = '#E6A82E',
  pistilColor = '#7EA664'
} = {}) {
  const cluster = new THREE.Group();
  const filMat = getLegoMaterial(filamentColor, { roughness: 0.32, clearcoat: 0.32 });
  const anthMat = getLegoMaterial(antherColor, { roughness: 0.42, clearcoat: 0.22 });
  const filGeo = new THREE.CylinderGeometry(0.008, 0.010, height, 6);
  const anthGeo = new THREE.SphereGeometry(0.019, 8, 6);

  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;
    const fil = new THREE.Mesh(filGeo, filMat);
    fil.position.set(0, height * 0.48, radius * 0.45);
    fil.rotation.x = 0.22;
    pivot.add(fil);

    const anth = new THREE.Mesh(anthGeo, anthMat);
    anth.position.set(0, height * 0.95, radius);
    pivot.add(anth);
    cluster.add(pivot);
  }

  if (pistilColor) {
    const pistil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.017, height * 1.05, 8),
      getLegoMaterial(pistilColor, { roughness: 0.34, clearcoat: 0.30 })
    );
    pistil.position.y = height * 0.52;
    cluster.add(pistil);
  }
  return cluster;
}
