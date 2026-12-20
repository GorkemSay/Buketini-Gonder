import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial, registerBuildable } from '../legoMaterials.js';
import { createFloristWrapper } from './floristWrapper.js';

function createLuminousRingMaterial(hex, intensity = 0.85) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    emissive: new THREE.Color(hex),
    emissiveIntensity: intensity,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9
  });
  mat.userData.baseEmissiveIntensity = intensity;
  mat.userData.isLuminousBrick = true;
  return mat;
}

/**
 * Premium #1: Velvet Obsidian wrap with brushed gold waist trim & luminous satin bow.
 */
export function createVelvetObsidianLuminousWrap({
  ribbonHex = '#E59BB8',
  bowHex = '#F7C2D6',
  bowEmissiveHex = '#FF9EC6',
  waistTrimHex = '#D4B47C',
  ...overrides
} = {}) {
  const group = createFloristWrapper({
    outerHex: '#1E1B26',
    innerHex: '#352E44',
    ribbonHex,
    bowHex,
    bowEmissiveHex,
    bowGlow: true,
    roughnessOuter: 0.56,
    roughnessInner: 0.62,
    clearcoat: 0.16,
    sheen: 0.85,
    sheenColor: '#56496C',
    waistTrimHex,
    ...overrides
  });
  return { group, lights: [] };
}

/**
 * Premium #2: Frosted Iridescent Crystal Bell-Jar Dome & luminous collector plinth.
 */
export function createFrostedCrystalDomeBase({
  accentHex = '#8FE3F0',
  rimHex = '#D7EEF6',
  domeRadius = 1.62,
  domeHeight = 2.55
} = {}) {
  const group = new THREE.Group();
  const yBase = -1.16;

  // Stepped obsidian & pearl-silver collector pedestal
  const darkMat = getLegoMaterial('#1E222E', { roughness: 0.24, clearcoat: 0.72, metalness: 0.18 });
  const silverMat = getLegoMaterial('#BFCAD4', { roughness: 0.22, clearcoat: 0.65, metalness: 0.62 });

  const lowerTier = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.82, 0.18, 36), darkMat);
  lowerTier.position.y = yBase + 0.09;
  lowerTier.castShadow = true;
  lowerTier.receiveShadow = true;
  registerBuildable(lowerTier, 0.04, new THREE.Vector3(0, -0.7, 0));
  group.add(lowerTier);

  const upperTier = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.72, 0.12, 36), darkMat);
  upperTier.position.y = yBase + 0.24;
  upperTier.receiveShadow = true;
  registerBuildable(upperTier, 0.08, new THREE.Vector3(0, -0.5, 0));
  group.add(upperTier);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.028, 12, 48), silverMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = yBase + 0.30;
  registerBuildable(trimRing, 0.12, new THREE.Vector3(0, 0.25, 0));
  group.add(trimRing);

  // Decorative perimeter LEGO brick studs around pedestal rim
  const brickCount = 12;
  for (let i = 0; i < brickCount; i += 1) {
    const a = (i / brickCount) * Math.PI * 2;
    const brick = createLegoBrick({
      size: [0.22, 0.06, 0.18],
      color: i % 2 === 0 ? '#2D3547' : '#A9BDC9',
      studs: [2, 1],
      matOpts: { metalness: i % 2 === 0 ? 0.16 : 0.45, roughness: 0.22 }
    });
    brick.position.set(Math.cos(a) * 1.48, yBase + 0.33, Math.sin(a) * 1.48);
    brick.rotation.y = -a + Math.PI / 2;
    registerBuildable(brick, 0.14 + (i / brickCount) * 0.06);
    group.add(brick);
  }

  // Luminous cyan-pearl inner halo ring + soft upward glow light
  const haloMat = createLuminousRingMaterial(accentHex, 0.95);
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.032, 12, 48), haloMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = yBase + 0.32;
  registerBuildable(haloRing, 0.18, new THREE.Vector3(0, 0.45, 0));
  group.add(haloRing);

  const glowLight = new THREE.PointLight(new THREE.Color(accentHex), 0.85, 4.6, 1.8);
  glowLight.position.set(0, yBase + 0.65, 0);
  glowLight.userData.baseIntensity = 0.85;
  group.add(glowLight);

  // Frosted iridescent crystal bell-jar dome descending at finale (order 0.90)
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(rimHex),
    roughness: 0.14,
    metalness: 0.02,
    transmission: 0.78,
    ior: 1.48,
    thickness: 0.22,
    iridescence: 0.45,
    iridescenceIOR: 1.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const domeGroup = new THREE.Group();
  const cylH = Math.max(0.8, domeHeight - domeRadius * 0.55);
  const domeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius, domeRadius, cylH, 40, 1, true),
    domeMat
  );
  domeBody.position.y = yBase + 0.30 + cylH * 0.5;
  domeGroup.add(domeBody);

  const domeCap = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
    domeMat
  );
  domeCap.scale.y = 0.78;
  domeCap.position.y = yBase + 0.30 + cylH;
  domeGroup.add(domeCap);

  const finialMat = getLegoMaterial(accentHex, {
    emissive: accentHex, emissiveIntensity: 0.62, roughness: 0.12, iridescence: 0.55
  });
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), finialMat);
  finial.position.y = yBase + 0.30 + cylH + domeRadius * 0.78 + 0.08;
  domeGroup.add(finial);

  registerBuildable(domeGroup, 0.90, new THREE.Vector3(0, 2.2, 0), new THREE.Euler(0, 0.35, 0));
  group.add(domeGroup);

  return { group, lights: [glowLight] };
}

/**
 * Premium #3: Brushed Pearl-Gold Filigree Bonsai-Bouquet Base with studded moss bed.
 */
export function createPearlGoldFiligreeBase({
  goldHex = '#D4B47C',
  vesselHex = '#2B2630',
  mossHex = '#425E4A'
} = {}) {
  const group = new THREE.Group();
  const yBase = -1.16;

  const goldMat = getLegoMaterial(goldHex, {
    metalness: 0.72, roughness: 0.24, clearcoat: 0.55, clearcoatRoughness: 0.18
  });
  const vesselMat = getLegoMaterial(vesselHex, { roughness: 0.34, clearcoat: 0.45, metalness: 0.14 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.30, 0.18, 8), vesselMat);
  plinth.position.y = yBase + 0.09;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  registerBuildable(plinth, 0.04, new THREE.Vector3(0, -0.7, 0));
  group.add(plinth);

  const vessel = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.76, 0.42, 28), vesselMat);
  vessel.position.y = yBase + 0.39;
  vessel.castShadow = true;
  vessel.receiveShadow = true;
  registerBuildable(vessel, 0.10, new THREE.Vector3(0, -0.4, 0));
  group.add(vessel);

  // 8 sculpted brushed pearl-gold filigree arch ribs cradling the vessel
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.16, yBase + 0.16, Math.sin(a) * 1.16),
      new THREE.Vector3(Math.cos(a) * 1.06, yBase + 0.34, Math.sin(a) * 1.06),
      new THREE.Vector3(Math.cos(a) * 1.09, yBase + 0.56, Math.sin(a) * 1.09),
      new THREE.Vector3(Math.cos(a) * 0.96, yBase + 0.62, Math.sin(a) * 0.96)
    ]);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.026, 8, false), goldMat);
    rib.castShadow = true;
    registerBuildable(rib, 0.14 + i * 0.015, new THREE.Vector3(Math.cos(a) * 0.6, 0.25, Math.sin(a) * 0.6));
    group.add(rib);
  }

  const goldRim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.032, 12, 40), goldMat);
  goldRim.rotation.x = Math.PI / 2;
  goldRim.position.y = yBase + 0.60;
  registerBuildable(goldRim, 0.22, new THREE.Vector3(0, 0.4, 0));
  group.add(goldRim);

  const glowMat = createLuminousRingMaterial('#FFD89B', 0.72);
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.020, 10, 40), glowMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = yBase + 0.58;
  registerBuildable(glowRing, 0.24, new THREE.Vector3(0, 0.35, 0));
  group.add(glowRing);

  const mossBed = createLegoBrick({
    size: [1.34, 0.09, 1.34],
    color: mossHex,
    studs: [5, 5],
    studRadius: 0.048,
    matOpts: { roughness: 0.44, clearcoat: 0.28 }
  });
  mossBed.position.y = -0.58;
  registerBuildable(mossBed, 0.26, new THREE.Vector3(0, 0.35, 0));
  group.add(mossBed);

  const warmLight = new THREE.PointLight(new THREE.Color('#FFD9A0'), 0.70, 4.2, 1.8);
  warmLight.position.set(0, -0.35, 0);
  warmLight.userData.baseIntensity = 0.70;
  group.add(warmLight);

  return { group, lights: [warmLight] };
}
