import * as THREE from 'three';
import { getLegoMaterial, registerBuildable } from '../../legoMaterials.js';
import { createPremiumCollectorBase } from '../../wrappers/index.js';
import { createSculptedPetal, placeRadialRing } from '../../flowers/petalGeometries.js';

function buildCrystalLotus(scale = 1.0) {
  const lotus = new THREE.Group();

  // Luminous cyan-pearl LED gem heart
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 1),
    getLegoMaterial('#C9F8FF', {
      emissive: '#7CE8FA', emissiveIntensity: 1.85,
      roughness: 0.08, clearcoat: 1.0, iridescence: 0.85, iridescenceIOR: 1.38
    })
  );
  core.position.y = 0.22;
  lotus.add(core);

  const innerCrystalOpts = {
    roughness: 0.10, clearcoat: 1.0, metalness: 0.04,
    transmission: 0.62, ior: 1.52, thickness: 0.18,
    iridescence: 0.82, iridescenceIOR: 1.36,
    emissive: '#8CE7F5', emissiveIntensity: 0.68, opacity: 0.90, transparent: true
  };
  const outerCrystalOpts = {
    roughness: 0.12, clearcoat: 1.0, metalness: 0.04,
    transmission: 0.56, ior: 1.48, thickness: 0.16,
    iridescence: 0.92, iridescenceIOR: 1.34,
    emissive: '#B6B4FF', emissiveIntensity: 0.44, opacity: 0.88, transparent: true
  };

  // 3 concentric sculpted crystal petal bowls with exact Y-pivot symmetry
  const rings = [
    { count: 6, r: 0.14, y: 0.12, w: 0.20, l: 0.38, tilt: 0.48, col: '#E8FBFF', opts: innerCrystalOpts, phase: 0 },
    { count: 8, r: 0.19, y: 0.08, w: 0.23, l: 0.46, tilt: 0.86, col: '#CBEFF7', opts: outerCrystalOpts, phase: Math.PI / 8 },
    { count: 10, r: 0.23, y: 0.04, w: 0.24, l: 0.50, tilt: 1.22, col: '#E5E2FA', opts: outerCrystalOpts, phase: 0.12 }
  ];

  for (const ring of rings) {
    placeRadialRing(lotus, {
      count: ring.count, radius: ring.r, y: ring.y, tilt: ring.tilt, yawOffset: ring.phase,
      buildPetal: (i) => createSculptedPetal({
        kind: 'pointed', width: ring.w, length: ring.l, thickness: 0.024, cup: 0.055, arch: -0.02,
        color: ring.col, stud: ring.count === 8 && i % 2 === 0, studRadius: 0.020, matOpts: ring.opts
      })
    });
  }

  lotus.scale.setScalar(scale);
  return lotus;
}

export function createKristalAyNiluferiBouquet() {
  const root = new THREE.Group();
  const base = createPremiumCollectorBase('frosted-crystal-dome', {
    accentHex: '#8FE3F0', rimHex: '#D7EEF6', domeRadius: 1.62, domeHeight: 2.55
  });
  root.add(base.group);

  // Translucent midnight-teal rippled water disc inside pedestal
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#193C4C', roughness: 0.08, metalness: 0.12,
    clearcoat: 1.0, transmission: 0.35, transparent: true, opacity: 0.88
  });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.05, 36), waterMat);
  water.position.y = -0.82;
  registerBuildable(water, 0.22, new THREE.Vector3(0, -0.35, 0));
  root.add(water);

  // 2 studded emerald-teal lily pads floating on the surface
  for (const [px, pz, rad, ry] of [[-0.68, 0.44, 0.44, 0.4], [0.72, -0.36, 0.38, 2.2]]) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad, 0.04, 24, 1, false, 0, Math.PI * 1.84),
      getLegoMaterial('#245E5E', { roughness: 0.32, clearcoat: 0.52 })
    );
    pad.position.set(px, -0.78, pz);
    pad.rotation.y = ry;
    registerBuildable(pad, 0.30, new THREE.Vector3(px * 0.5, 0.2, pz * 0.5));
    root.add(pad);
  }

  // Levitating hero crystal lotus + 2 companion crystal buds
  const heroLotus = buildCrystalLotus(1.08);
  heroLotus.position.set(0, -0.22, 0);
  registerBuildable(heroLotus, 0.52, new THREE.Vector3(0, 1.25, 0));
  root.add(heroLotus);

  const budL = buildCrystalLotus(0.46);
  budL.position.set(-0.74, -0.48, 0.38);
  budL.rotation.set(0.18, 0.5, 0.22);
  registerBuildable(budL, 0.64);
  root.add(budL);

  const budR = buildCrystalLotus(0.40);
  budR.position.set(0.76, -0.52, -0.32);
  budR.rotation.set(-0.14, -0.6, -0.20);
  registerBuildable(budR, 0.70);
  root.add(budR);

  // 32 orbiting aurora fireflies inside the bell-jar dome (non-shared geo/mat for clean disposal)
  const fireflyCount = 32;
  const fPos = new Float32Array(fireflyCount * 3);
  const fMeta = [];
  for (let i = 0; i < fireflyCount; i += 1) {
    const angle = (i / fireflyCount) * Math.PI * 2;
    const radius = 0.58 + (i % 5) * 0.16;
    const baseY = -0.38 + (i % 8) * 0.22;
    fMeta.push({ angle, radius, baseY, speed: 0.32 + (i % 4) * 0.14, phase: i * 0.7 });
    fPos[i * 3] = Math.cos(angle) * radius;
    fPos[i * 3 + 1] = baseY;
    fPos[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    color: '#A6F4FF', size: 0.085, transparent: true, opacity: 0.92,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  const fireflies = new THREE.Points(fGeo, fMat);
  root.add(fireflies);

  const cyanLight = new THREE.PointLight('#7CE8FA', 2.1, 5.8, 1.5);
  cyanLight.position.set(0, 0.48, 0.15);
  cyanLight.userData.baseIntensity = 2.3;

  const auroraLight = new THREE.PointLight('#BFA8FF', 1.35, 5.2, 1.6);
  auroraLight.position.set(-0.45, 1.05, -0.35);
  auroraLight.userData.baseIntensity = 1.5;

  root.add(cyanLight, auroraLight);

  function update(_dt, elapsed) {
    const pos = fGeo.attributes.position;
    for (let i = 0; i < fireflyCount; i += 1) {
      const m = fMeta[i];
      const a = m.angle + elapsed * m.speed;
      pos.setXYZ(
        i,
        Math.cos(a) * m.radius,
        m.baseY + Math.sin(elapsed * 1.3 + m.phase) * 0.14,
        Math.sin(a) * m.radius
      );
    }
    pos.needsUpdate = true;
    heroLotus.rotation.y = elapsed * 0.18;
    heroLotus.position.y = heroLotus.userData.assembledPos.y + Math.sin(elapsed * 1.4) * 0.04;
  }

  return {
    group: root,
    lights: [...base.lights, cyanLight, auroraLight],
    pins: [
      { id: 'pin-1', pos: [0.0, 0.14, 0.05], camera: { yaw: 0.05, pitch: 0.24, dist: 4.8 } },
      { id: 'pin-2', pos: [1.18, 0.68, 0.92], camera: { yaw: 0.78, pitch: 0.16, dist: 5.4 } },
      { id: 'pin-3', pos: [-0.62, 0.82, 0.42], camera: { yaw: -0.68, pitch: 0.28, dist: 5.2 } }
    ],
    update
  };
}
