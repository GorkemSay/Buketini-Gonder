import * as THREE from 'three';
import { createLegoBrick, getLegoMaterial, registerBuildable } from '../../legoMaterials.js';
import { createPremiumCollectorBase } from '../../wrappers/index.js';

function buildLuminousSakuraBlossom(scale = 1.0) {
  const blossom = new THREE.Group();
  const heart = createLegoBrick({
    size: [0.095, 0.068, 0.095], color: '#FFE08A', studs: [1, 1], studRadius: 0.026, castShadow: false,
    matOpts: { emissive: '#FFC257', emissiveIntensity: 1.65, roughness: 0.12, clearcoat: 0.95 }
  });
  heart.position.y = 0.028;
  blossom.add(heart);

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const petal = createLegoBrick({
      size: [0.13, 0.04, 0.17], color: '#F9C4D6', studs: [1, 1], studRadius: 0.026, castShadow: false,
      matOpts: {
        emissive: '#FF9EC2', emissiveIntensity: 0.56,
        roughness: 0.14, clearcoat: 0.94, iridescence: 0.35
      }
    });
    petal.position.set(Math.cos(a) * 0.135, 0.015, Math.sin(a) * 0.135);
    petal.rotation.set(0.14, -a + Math.PI / 2, 0);
    blossom.add(petal);
  }
  blossom.scale.setScalar(scale);
  return blossom;
}

export function createAltinSafakKirazCicegiBouquet() {
  const root = new THREE.Group();
  const base = createPremiumCollectorBase('pearl-gold-filigree', {
    goldHex: '#D4B47C', vesselHex: '#2B2630', mossHex: '#3B5844'
  });
  root.add(base.group);

  const goldBranchMat = getLegoMaterial('#DFBF84', {
    metalness: 0.78, roughness: 0.22, clearcoat: 0.65, clearcoatRoughness: 0.16
  });

  // Sculpted bonsai trunk + 5 sweeping pearl-gold metallic branches
  const branchCurves = [
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.58, 0), new THREE.Vector3(-0.08, 0.20, 0.06), new THREE.Vector3(0.06, 0.98, -0.02), new THREE.Vector3(0.14, 1.72, -0.08)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 0.28, 0.04), new THREE.Vector3(-0.56, 0.76, 0.26), new THREE.Vector3(-1.02, 1.18, 0.38)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0.04, 0.52, -0.02), new THREE.Vector3(0.58, 0.94, 0.22), new THREE.Vector3(1.06, 1.28, 0.30)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0.0, 0.78, -0.04), new THREE.Vector3(-0.48, 1.32, -0.34), new THREE.Vector3(-0.88, 1.66, -0.44)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0.08, 1.02, -0.04), new THREE.Vector3(0.52, 1.48, -0.28), new THREE.Vector3(0.86, 1.78, -0.36)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 0.90, 0.04), new THREE.Vector3(0.02, 1.36, 0.52), new THREE.Vector3(-0.08, 1.56, 0.84)])
  ];

  branchCurves.forEach((curve, i) => {
    const r = i === 0 ? 0.082 : 0.042;
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, r, 8, false), goldBranchMat);
    mesh.castShadow = true;
    registerBuildable(mesh, 0.30 + i * 0.05, new THREE.Vector3(0, 0.6, 0));
    root.add(mesh);
  });

  // 18 glowing luminous sakura blossoms clustered along the golden boughs
  const blossomAnchors = [
    [0.14, 1.76, -0.06, 1.10], [-0.12, 1.84, 0.04, 0.98], [0.34, 1.64, 0.14, 0.96],
    [-0.96, 1.24, 0.40, 1.05], [-0.72, 1.02, 0.34, 0.94], [-0.52, 0.84, 0.44, 0.88],
    [1.02, 1.34, 0.32, 1.04], [0.76, 1.12, 0.36, 0.94], [0.58, 1.02, 0.08, 0.90],
    [-0.86, 1.70, -0.44, 1.02], [-0.58, 1.48, -0.36, 0.94], [-0.40, 1.28, -0.22, 0.88],
    [0.84, 1.82, -0.36, 1.00], [0.60, 1.62, -0.30, 0.92], [0.42, 1.40, -0.20, 0.86],
    [-0.08, 1.60, 0.86, 1.02], [0.16, 1.46, 0.68, 0.92], [-0.26, 1.44, 0.62, 0.90]
  ];

  blossomAnchors.forEach(([x, y, z, sc], idx) => {
    const bl = buildLuminousSakuraBlossom(sc);
    bl.position.set(x, y, z);
    bl.rotation.set(0.32 * Math.sin(idx), idx * 1.1, 0.28 * Math.cos(idx));
    registerBuildable(bl, 0.56 + (idx / blossomAnchors.length) * 0.34);
    root.add(bl);
  });

  // 28 falling luminous sakura petals (InstancedMesh with non-shared geo/mat)
  const petalCount = 28;
  const pGeo = new THREE.BoxGeometry(0.085, 0.018, 0.062);
  const pMat = new THREE.MeshPhysicalMaterial({
    color: '#FFD4E2', emissive: '#FF9EC2', emissiveIntensity: 0.72,
    roughness: 0.16, clearcoat: 0.8, transparent: true, opacity: 0.90
  });
  const fallingPetals = new THREE.InstancedMesh(pGeo, pMat, petalCount);
  const dummy = new THREE.Object3D();
  const seeds = Array.from({ length: petalCount }, (_, i) => ({
    x: ((i * 73) % 100) / 100 * 2.4 - 1.2,
    z: ((i * 41) % 100) / 100 * 2.2 - 1.1,
    y0: (i / petalCount) * 2.4 - 0.5,
    speed: 0.26 + (i % 5) * 0.08,
    phase: i * 0.9
  }));
  root.add(fallingPetals);

  const dawnGoldLight = new THREE.PointLight('#FFD592', 2.0, 5.8, 1.5);
  dawnGoldLight.position.set(0.0, 1.65, 0.28);
  dawnGoldLight.userData.baseIntensity = 2.2;

  const sakuraPinkLight = new THREE.PointLight('#FF9EC2', 1.4, 5.2, 1.6);
  sakuraPinkLight.position.set(-0.55, 1.25, 0.45);
  sakuraPinkLight.userData.baseIntensity = 1.6;

  root.add(dawnGoldLight, sakuraPinkLight);

  function update(_dt, elapsed) {
    for (let i = 0; i < petalCount; i += 1) {
      const s = seeds[i];
      const y = 1.95 - ((s.y0 + elapsed * s.speed) % 2.55);
      dummy.position.set(
        s.x + Math.sin(elapsed * 0.9 + s.phase) * 0.18,
        y,
        s.z + Math.cos(elapsed * 0.7 + s.phase) * 0.14
      );
      dummy.rotation.set(elapsed * 0.8 + s.phase, elapsed * 0.6, Math.sin(elapsed + s.phase) * 0.7);
      dummy.scale.setScalar(0.85 + 0.2 * Math.sin(s.phase + elapsed));
      dummy.updateMatrix();
      fallingPetals.setMatrixAt(i, dummy.matrix);
    }
    fallingPetals.instanceMatrix.needsUpdate = true;
  }

  return {
    group: root,
    lights: [...base.lights, dawnGoldLight, sakuraPinkLight],
    pins: [
      { id: 'pin-1', pos: [0.52, 1.04, 0.18], camera: { yaw: 0.48, pitch: 0.18, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.94, 1.32, 0.42], camera: { yaw: -0.78, pitch: 0.24, dist: 5.2 } },
      { id: 'pin-3', pos: [0.0, -0.72, 1.06], camera: { yaw: 0.12, pitch: -0.10, dist: 4.8 } }
    ],
    update
  };
}
