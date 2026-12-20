import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const boxGeoCache = new Map();
const studGeoCache = new Map();
const materialCache = new Map();

const TEXTURE_MAP_KEYS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap',
  'emissiveMap', 'alphaMap', 'aoMap', 'bumpMap'
];

export function getBeveledBoxGeometry(w, h, d, radius = 0.018, segments = 2) {
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${radius.toFixed(3)}_${segments}`;
  if (!boxGeoCache.has(key)) {
    const r = Math.min(radius, w * 0.28, h * 0.28, d * 0.28);
    const geo = new RoundedBoxGeometry(w, h, d, segments, r);
    geo.userData.sharedCache = true;
    boxGeoCache.set(key, geo);
  }
  return boxGeoCache.get(key);
}

export function getStudGeometry(radius = 0.045, height = 0.032) {
  const key = `${radius.toFixed(3)}_${height.toFixed(3)}`;
  if (!studGeoCache.has(key)) {
    const geo = new THREE.CylinderGeometry(radius * 0.96, radius, height, 14);
    geo.userData.sharedCache = true;
    studGeoCache.set(key, geo);
  }
  return studGeoCache.get(key);
}

export function getLegoMaterial(hex, opts = {}) {
  const {
    emissive = null,
    emissiveIntensity = 0,
    roughness = 0.17,
    clearcoat = 0.85,
    clearcoatRoughness = 0.14,
    metalness = 0.02,
    opacity = 1.0,
    transparent = false,
    transmission = 0,
    ior = 1.45,
    thickness = 0,
    iridescence = 0,
    iridescenceIOR = 1.3
  } = opts;

  const key = [
    hex, emissive || '', emissiveIntensity.toFixed(2),
    roughness.toFixed(2), clearcoat.toFixed(2), metalness.toFixed(2),
    opacity.toFixed(2), transparent ? 1 : 0,
    transmission.toFixed(2), ior.toFixed(2), thickness.toFixed(2),
    iridescence.toFixed(2), iridescenceIOR.toFixed(2)
  ].join('_');

  if (!materialCache.has(key)) {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness,
      transparent: transparent || opacity < 1,
      opacity,
      ...(transmission > 0 ? { transmission, ior, thickness } : {}),
      ...(iridescence > 0 ? { iridescence, iridescenceIOR } : {}),
      ...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity } : {})
    });
    mat.userData.sharedCache = true;
    if (emissive && emissiveIntensity > 0) {
      mat.userData.baseEmissiveIntensity = emissiveIntensity;
      mat.userData.isLuminousBrick = true;
    }
    materialCache.set(key, mat);
  }
  return materialCache.get(key);
}

export function createLegoBrick({
  size = [0.24, 0.09, 0.32],
  color = '#F5B8C8',
  studs = null,
  studRadius = null,
  matOpts = {},
  castShadow = true,
  receiveShadow = true
}) {
  const [w, h, d] = size;
  const group = new THREE.Group();
  const mat = getLegoMaterial(color, matOpts);

  const body = new THREE.Mesh(getBeveledBoxGeometry(w, h, d), mat);
  body.castShadow = castShadow;
  body.receiveShadow = receiveShadow;
  group.add(body);

  if (studs) {
    const [nx, nz] = studs;
    const sr = studRadius || Math.min(w / nx, d / nz) * 0.30;
    const sh = Math.min(0.036, Math.max(0.022, sr * 0.72));
    const sGeo = getStudGeometry(sr, sh);

    for (let ix = 0; ix < nx; ix += 1) {
      for (let iz = 0; iz < nz; iz += 1) {
        const lx = nx === 1 ? 0 : ((ix / (nx - 1)) - 0.5) * (w - sr * 2.5);
        const lz = nz === 1 ? 0 : ((iz / (nz - 1)) - 0.5) * (d - sr * 2.5);
        const stud = new THREE.Mesh(sGeo, mat);
        stud.position.set(lx, h * 0.5 + sh * 0.45, lz);
        stud.castShadow = false;
        stud.receiveShadow = receiveShadow;
        group.add(stud);
      }
    }
  }

  return group;
}

export function registerBuildable(obj, order, explodeVec = null, explodeRot = null) {
  const pos = obj.position.clone();
  const rot = obj.rotation.clone();

  let offset = explodeVec;
  if (!offset) {
    const horiz = new THREE.Vector3(pos.x, 0, pos.z);
    if (horiz.lengthSq() < 0.001) {
      horiz.set(Math.random() - 0.5, 0, Math.random() - 0.5);
    }
    horiz.normalize();
    offset = new THREE.Vector3(
      horiz.x * (0.55 + order * 1.15),
      1.15 + order * 1.55,
      horiz.z * (0.55 + order * 1.15)
    );
  }

  obj.userData.buildable = true;
  obj.userData.buildOrder = THREE.MathUtils.clamp(order, 0.02, 0.96);
  obj.userData.assembledPos = pos;
  obj.userData.assembledRot = rot;
  obj.userData.explodeOffset = offset;
  obj.userData.explodeRot = explodeRot || new THREE.Euler(
    (Math.random() - 0.5) * 0.65,
    (Math.random() - 0.5) * 0.85,
    (Math.random() - 0.5) * 0.65
  );
  return obj;
}

export function applyBuildProgress(bouquetRoot, progress) {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  bouquetRoot.traverse((child) => {
    if (!child.userData || !child.userData.buildable) return;
    const order = child.userData.buildOrder;
    const localT = THREE.MathUtils.clamp((p - order * 0.66) / 0.34, 0, 1);

    if (localT <= 0.001) {
      child.visible = false;
      return;
    }
    child.visible = true;

    const ease = 1 - Math.pow(1 - localT, 3);
    const inv = 1 - ease;
    const ap = child.userData.assembledPos;
    const eo = child.userData.explodeOffset;
    const ar = child.userData.assembledRot;
    const er = child.userData.explodeRot;

    child.position.set(ap.x + eo.x * inv, ap.y + eo.y * inv, ap.z + eo.z * inv);
    child.rotation.set(ar.x + er.x * inv, ar.y + er.y * inv, ar.z + er.z * inv);
    child.scale.setScalar(0.25 + 0.75 * ease);
  });
}

function disposeMaterial(mat, disposedTextures) {
  if (!mat || mat.userData?.sharedCache) return;
  for (const key of TEXTURE_MAP_KEYS) {
    const tex = mat[key];
    if (tex && !tex.userData?.sharedCache && !disposedTextures.has(tex)) {
      disposedTextures.add(tex);
      tex.dispose?.();
    }
  }
  mat.dispose?.();
}

export function disposeObject3D(root) {
  if (!root) return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  const disposedTextures = new Set();

  root.traverse((child) => {
    const geo = child.geometry;
    if (geo && !geo.userData?.sharedCache && !disposedGeos.has(geo)) {
      disposedGeos.add(geo);
      geo.dispose?.();
    }
    const mat = child.material;
    if (!mat) return;
    const list = Array.isArray(mat) ? mat : [mat];
    for (const item of list) {
      if (item && !item.userData?.sharedCache && !disposedMats.has(item)) {
        disposedMats.add(item);
        disposeMaterial(item, disposedTextures);
      }
    }
  });
}
