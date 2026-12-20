import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial, registerBuildable } from '../../legoMaterials.js';
import { createPremiumCollectorBase } from '../../wrappers/index.js';

function buildRadiantLegoLily(scale = 1.0) {
  const lily = new THREE.Group();

  const calyx = createLegoBrick({ size: [0.20, 0.16, 0.20], color: '#1C6B40', studs: null });
  calyx.position.y = -0.07;
  lily.add(calyx);

  // Amber glowing heart LED gem brick
  const amberHeart = createLegoBrick({
    size: [0.24, 0.14, 0.24], color: '#FFD46B', studs: [1, 1], studRadius: 0.055, castShadow: false,
    matOpts: { emissive: '#FFB338', emissiveIntensity: 1.95, roughness: 0.12, clearcoat: 0.95 }
  });
  amberHeart.position.y = 0.04;
  lily.add(amberHeart);

  for (let i = 0; i < 6; i += 1) {
    const isOuter = i % 2 === 1;
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 6) * Math.PI * 2;
    pivot.position.y = isOuter ? -0.025 : 0.025;

    const t1 = createLegoBrick({
      size: [0.22, 0.068, 0.28], color: '#F24D9C', studs: [2, 2], studRadius: 0.032,
      matOpts: { emissive: '#FF7D48', emissiveIntensity: 0.78, roughness: 0.14, clearcoat: 0.95 }
    });
    t1.position.set(0, 0.07, 0.20);
    t1.rotation.x = -0.32;
    pivot.add(t1);

    const t2 = createLegoBrick({
      size: [0.28, 0.064, 0.30], color: '#EC2F8E', studs: [2, 2], studRadius: 0.036,
      matOpts: { emissive: '#FF389C', emissiveIntensity: 0.65, roughness: 0.14, clearcoat: 0.95 }
    });
    t2.position.set(0, 0.125, 0.44);
    t2.rotation.x = -0.04;
    pivot.add(t2);

    for (const side of [-1, 1]) {
      const rail = createLegoBrick({
        size: [0.052, 0.048, 0.26], color: '#FFD7EC', studs: [1, 2], studRadius: 0.018, castShadow: false,
        matOpts: { emissive: '#FF9AD0', emissiveIntensity: 0.58, roughness: 0.12 }
      });
      rail.position.set(side * 0.14, 0.132, 0.46);
      rail.rotation.x = -0.04;
      pivot.add(rail);
    }

    const t3 = createLegoBrick({
      size: [0.22, 0.058, 0.26], color: '#FF7EC4', studs: [2, 1], studRadius: 0.034,
      matOpts: { emissive: '#FF58B0', emissiveIntensity: 0.56, roughness: 0.14, clearcoat: 0.92 }
    });
    t3.position.set(0, 0.085, 0.68);
    t3.rotation.x = 0.28;
    pivot.add(t3);

    const t4 = createLegoBrick({
      size: [0.13, 0.050, 0.18], color: '#FFD2EB', studs: [1, 1], studRadius: 0.030,
      matOpts: { emissive: '#FF86C8', emissiveIntensity: 0.50, roughness: 0.14 }
    });
    t4.position.set(0, -0.01, 0.85);
    t4.rotation.x = 0.60;
    pivot.add(t4);

    lily.add(pivot);
  }

  const stamMat = getLegoMaterial('#FFD36B', { emissive: '#FFB838', emissiveIntensity: 0.85, roughness: 0.2 });
  const anthMat = getLegoMaterial('#35101C', { roughness: 0.35 });
  for (let k = 0; k < 5; k += 1) {
    const sg = new THREE.Group();
    sg.rotation.y = (k / 5) * Math.PI * 2 + 0.3;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0.02),
      new THREE.Vector3(0, 0.22, 0.10),
      new THREE.Vector3(0, 0.36, 0.19)
    ]);
    sg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.015, 6, false), stamMat));
    const ant = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.052, 6, 8), anthMat);
    ant.position.set(0, 0.37, 0.20);
    ant.rotation.x = 0.72;
    sg.add(ant);
    lily.add(sg);
  }

  lily.scale.setScalar(scale);
  return lily;
}

export function createKehribarKalpliZambaklarBouquet() {
  const root = new THREE.Group();
  const wrapper = createPremiumCollectorBase('velvet-obsidian-luminous', {
    ribbonHex: '#EE3391', bowHex: '#FF52AC', bowEmissiveHex: '#FF60B4',
    baseR: 0.54, waistR: 0.38, topR: 1.72, yWaist: 0.18, yTop: 1.86, backFlare: 0.50, sheets: 22
  });
  root.add(wrapper.group);

  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    const leaf = createLegoBrick({
      size: [0.18, 0.62, 0.065], color: i % 2 === 0 ? '#1C6F42' : '#258250',
      studs: [1, 1], studRadius: 0.032
    });
    leaf.position.set(Math.cos(a) * 0.96, 1.58, Math.sin(a) * 0.96);
    leaf.rotation.set(Math.sin(a) * 0.42, -a + Math.PI / 2, -Math.cos(a) * 0.42);
    registerBuildable(leaf, 0.32 + (i / 14) * 0.10);
    root.add(leaf);
  }

  const specs = [
    { p: [0.0, 2.62, -0.04], r: [0.08, 0.18, 0.0], sc: 1.02 },
    { p: [0.54, 2.22, 0.72], r: [0.50, -0.24, -0.28], sc: 0.95 },
    { p: [-0.58, 2.20, 0.68], r: [0.48, 0.24, 0.30], sc: 0.94 },
    { p: [-0.98, 2.10, -0.06], r: [0.10, 0.44, 0.56], sc: 0.88 },
    { p: [0.98, 2.12, -0.08], r: [0.10, -0.44, -0.56], sc: 0.88 },
    { p: [-0.52, 2.18, -0.78], r: [-0.50, 0.20, 0.26], sc: 0.90 },
    { p: [0.54, 2.20, -0.76], r: [-0.48, -0.20, -0.26], sc: 0.90 }
  ];

  specs.forEach((l, idx) => {
    const lily = buildRadiantLegoLily(l.sc);
    lily.position.set(...l.p);
    lily.rotation.set(...l.r);
    registerBuildable(lily, 0.46 + (idx / specs.length) * 0.46);
    root.add(lily);
  });

  const amberLight = new THREE.PointLight('#FFBE55', 2.4, 6.2, 1.5);
  amberLight.position.set(0, 2.40, 0.35);
  amberLight.userData.baseIntensity = 2.6;

  const magentaLight = new THREE.PointLight('#FF4BA6', 1.9, 6.8, 1.5);
  magentaLight.position.set(0, 2.15, -0.2);
  magentaLight.userData.baseIntensity = 2.1;

  const bowLight = new THREE.PointLight('#FF4CA8', 0.95, 3.6, 1.7);
  bowLight.position.set(0, 0.22, 0.85);
  bowLight.userData.baseIntensity = 1.15;

  root.add(amberLight, magentaLight, bowLight);

  return {
    group: root,
    lights: [amberLight, magentaLight, bowLight],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.74, 0.04], camera: { yaw: 0.06, pitch: 0.32, dist: 5.0 } },
      { id: 'pin-2', pos: [0.58, 2.28, 0.78], camera: { yaw: 0.62, pitch: 0.22, dist: 4.9 } },
      { id: 'pin-3', pos: [-0.36, 0.90, 0.68], camera: { yaw: -0.45, pitch: -0.02, dist: 5.4 } }
    ]
  };
}
