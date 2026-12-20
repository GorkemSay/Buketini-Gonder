import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial, registerBuildable } from '../../legoMaterials.js';
import { createPremiumCollectorBase } from '../../wrappers/index.js';
import { addLeafCollar, orientAlongAxis } from '../free/bouquetLayout.js';

function buildGlowingLegoTulip(scale = 1.0, stemLength = 1.18) {
  const tulip = new THREE.Group();

  const stemMat = getLegoMaterial('#277C43', { roughness: 0.22, clearcoat: 0.75 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, stemLength, 12), stemMat);
  stem.position.y = -stemLength * 0.5;
  stem.castShadow = true;
  tulip.add(stem);

  const collar = createLegoBrick({ size: [0.15, 0.08, 0.15], color: '#2B8A4B', studs: null });
  collar.position.y = -0.05;
  tulip.add(collar);

  for (let i = 0; i < 3; i += 1) {
    const lg = new THREE.Group();
    lg.rotation.y = (i / 3) * Math.PI * 2 + 0.4;
    const low = createLegoBrick({ size: [0.12, 0.44, 0.055], color: i % 2 === 0 ? '#2B894A' : '#21713D', studs: null });
    low.position.set(0, -0.58, 0.11);
    low.rotation.x = 0.22;
    const up = createLegoBrick({ size: [0.09, 0.34, 0.048], color: '#349956', studs: [1, 1], studRadius: 0.022 });
    up.position.set(0, -0.28, 0.17);
    up.rotation.x = 0.08;
    lg.add(low, up);
    tulip.add(lg);
  }

  // Warm golden-amber glowing LED base brick
  const amberBase = createLegoBrick({
    size: [0.27, 0.17, 0.27], color: '#FFBA7A', studs: null, castShadow: false,
    matOpts: { emissive: '#FFC95C', emissiveIntensity: 1.55, roughness: 0.14, clearcoat: 0.9 }
  });
  amberBase.position.y = 0.07;
  tulip.add(amberBase);

  const innerCore = createLegoBrick({
    size: [0.21, 0.36, 0.21], color: '#FF98CC', studs: [1, 1], studRadius: 0.055,
    matOpts: { emissive: '#FF70B8', emissiveIntensity: 0.72, roughness: 0.15 }
  });
  innerCore.position.y = 0.28;
  tulip.add(innerCore);

  // 8 vertical interlocking ribbed pink LEGO brick staves
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const r = 0.168;
    const isAlt = i % 2 === 0;

    const lower = createLegoBrick({
      size: [0.125, 0.19, 0.088], color: isAlt ? '#FF80B4' : '#FF91BF', studs: null,
      matOpts: { emissive: '#FF8A68', emissiveIntensity: 0.56, roughness: 0.16, clearcoat: 0.92 }
    });
    lower.position.set(Math.cos(a) * (r * 0.92), 0.15, Math.sin(a) * (r * 0.92));
    lower.rotation.set(-0.10, -a + Math.PI / 2, 0, 'YXZ');
    tulip.add(lower);

    const upper = createLegoBrick({
      size: [0.125, 0.28, 0.084], color: isAlt ? '#FF66B3' : '#FF82C4', studs: [1, 1], studRadius: 0.036,
      matOpts: { emissive: '#FF4CA3', emissiveIntensity: 0.48, roughness: 0.15, clearcoat: 0.92 }
    });
    upper.position.set(Math.cos(a) * r, 0.37 + (isAlt ? 0.025 : 0), Math.sin(a) * r);
    upper.rotation.set(0, -a + Math.PI / 2, 0);
    tulip.add(upper);
  }

  tulip.scale.setScalar(scale);
  return tulip;
}

export function createIsiltiliGeceLaleleriBouquet() {
  const root = new THREE.Group();
  const wrapper = createPremiumCollectorBase('velvet-obsidian-luminous', {
    ribbonHex: '#E62D86', bowHex: '#FF4EA5', bowEmissiveHex: '#FF5CB0',
    baseR: 0.50, waistR: 0.35, topR: 1.66, yWaist: 0.20, yTop: 1.84, backFlare: 0.42
  });
  root.add(wrapper.group);

  addLeafCollar(root, {
    count: 14, radius: 0.82, y: 1.70,
    primary: '#185A34', secondary: '#217142', accent: '#2C8A52'
  });

  const specs = [{ p: [0.0, 2.52, 0.0], yaw: 0.3, sc: 1.02 }];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    specs.push({ p: [Math.cos(a) * 0.48, 2.38, Math.sin(a) * 0.48], yaw: a, sc: 0.99 });
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.18;
    specs.push({ p: [Math.cos(a) * 0.82, 2.16 + (i % 2 === 0 ? 0.08 : -0.04), Math.sin(a) * 0.82], yaw: a, sc: 0.95 });
  }

  specs.forEach((t, idx) => {
    const headPos = new THREE.Vector3(...t.p);
    const anchorPos = new THREE.Vector3(t.p[0] * 0.16, 0.38, t.p[2] * 0.16);
    const tulip = buildGlowingLegoTulip(t.sc, Math.min(1.65, headPos.distanceTo(anchorPos)));
    tulip.position.copy(headPos);
    orientAlongAxis(tulip, anchorPos, headPos, t.yaw);
    registerBuildable(tulip, 0.40 + (idx / specs.length) * 0.50);
    root.add(tulip);
  });

  const warmHeartLight = new THREE.PointLight('#FFB968', 2.2, 6.0, 1.6);
  warmHeartLight.position.set(0, 2.15, 0.1);
  warmHeartLight.userData.baseIntensity = 2.4;

  const pinkCrownLight = new THREE.PointLight('#FF5CA8', 1.8, 6.5, 1.5);
  pinkCrownLight.position.set(0, 2.95, 0.35);
  pinkCrownLight.userData.baseIntensity = 2.0;

  const bowGlowLight = new THREE.PointLight('#FF4BA2', 0.9, 3.5, 1.8);
  bowGlowLight.position.set(0, 0.25, 0.85);
  bowGlowLight.userData.baseIntensity = 1.1;

  root.add(warmHeartLight, pinkCrownLight, bowGlowLight);

  return {
    group: root,
    lights: [warmHeartLight, pinkCrownLight, bowGlowLight],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.74, 0.10], camera: { yaw: 0.05, pitch: 0.28, dist: 4.9 } },
      { id: 'pin-2', pos: [0.0, 0.24, 0.54], camera: { yaw: 0.18, pitch: -0.06, dist: 4.6 } },
      { id: 'pin-3', pos: [0.84, 2.34, 0.42], camera: { yaw: 0.96, pitch: 0.22, dist: 5.1 } }
    ]
  };
}
