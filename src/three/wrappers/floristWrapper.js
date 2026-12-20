import * as THREE from 'three';
import { getBeveledBoxGeometry, registerBuildable } from '../legoMaterials.js';

export function createSatinBow({
  waistR = 0.36,
  yWaist = 0.16,
  ribbonHex = '#E5AEBD',
  bowHex = null,
  bowGlow = false,
  bowEmissiveHex = null
}) {
  const resolvedBowHex = bowHex || ribbonHex;
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(ribbonHex),
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.65,
    clearcoatRoughness: 0.20,
    sheen: 1.0,
    sheenColor: new THREE.Color(resolvedBowHex),
    side: THREE.DoubleSide,
    ...(bowGlow
      ? { emissive: new THREE.Color(bowEmissiveHex || resolvedBowHex), emissiveIntensity: 0.36 }
      : {})
  });
  if (bowGlow) {
    ribbonMat.userData.baseEmissiveIntensity = 0.36;
    ribbonMat.userData.isLuminousBrick = true;
  }

  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, yWaist, 0);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(waistR + 0.042, waistR + 0.048, 0.16, 28, 1, true),
    ribbonMat
  );
  band.castShadow = true;
  bowGroup.add(band);

  const bowZ = waistR + 0.075;
  const knot = new THREE.Mesh(getBeveledBoxGeometry(0.16, 0.15, 0.12, 0.05, 3), ribbonMat);
  knot.position.set(0, 0, bowZ);
  knot.castShadow = true;
  bowGroup.add(knot);

  const loopGeo = new THREE.TorusGeometry(0.18, 0.068, 12, 24);
  loopGeo.scale(1.38, 0.72, 0.48);

  const leftLoop = new THREE.Mesh(loopGeo, ribbonMat);
  leftLoop.position.set(-0.24, 0.03, bowZ + 0.01);
  leftLoop.rotation.set(0.12, 0.36, 0.18);
  leftLoop.castShadow = true;
  bowGroup.add(leftLoop);

  const rightLoop = new THREE.Mesh(loopGeo, ribbonMat);
  rightLoop.position.set(0.24, 0.03, bowZ + 0.01);
  rightLoop.rotation.set(0.12, -0.36, -0.18);
  rightLoop.castShadow = true;
  bowGroup.add(rightLoop);

  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.04, -0.02, bowZ),
      new THREE.Vector3(side * 0.16, -0.24, bowZ + 0.08),
      new THREE.Vector3(side * 0.28, -0.52, bowZ + 0.14),
      new THREE.Vector3(side * 0.36, -0.78, bowZ + 0.11)
    ]);
    const tailGeo = new THREE.TubeGeometry(curve, 16, 0.055, 8, false);
    tailGeo.scale(1.0, 1.0, 0.25);
    const tail = new THREE.Mesh(tailGeo, ribbonMat);
    tail.castShadow = true;
    bowGroup.add(tail);
  }

  registerBuildable(bowGroup, 0.26, new THREE.Vector3(0, 0.15, 1.05), new THREE.Euler(0.2, 0, 0.15));
  return bowGroup;
}

export function createFloristWrapper({
  outerHex = '#F6DBE2',
  innerHex = '#FFF2F5',
  ribbonHex = '#E5AEBD',
  bowHex = null,
  bowGlow = false,
  bowEmissiveHex = null,
  baseR = 0.50,
  waistR = 0.36,
  topR = 1.62,
  yBase = -1.16,
  yWaist = 0.16,
  yTop = 1.88,
  backFlare = 0.56,
  sheets = 20,
  roughnessOuter = 0.66,
  roughnessInner = 0.72,
  clearcoat = 0.08,
  sheen = 0.45,
  sheenColor = null,
  waistTrimHex = null
} = {}) {
  const wrapperGroup = new THREE.Group();

  const paperMatOuter = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(outerHex),
    roughness: roughnessOuter,
    metalness: 0.02,
    clearcoat,
    sheen,
    sheenColor: new THREE.Color(sheenColor || innerHex),
    side: THREE.DoubleSide
  });

  const paperMatInner = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(innerHex),
    roughness: roughnessInner,
    metalness: 0.01,
    sheen: sheen * 0.78,
    sheenColor: new THREE.Color(sheenColor || innerHex),
    side: THREE.DoubleSide
  });

  // Lower tapered skirt cone (yBase -> yWaist)
  const skirtH = yWaist - yBase;
  const lowerGeo = new THREE.CylinderGeometry(waistR, baseR, skirtH, 28, 4, true);
  const lPos = lowerGeo.attributes.position;
  for (let i = 0; i < lPos.count; i += 1) {
    const x = lPos.getX(i);
    const y = lPos.getY(i);
    const z = lPos.getZ(i);
    const a = Math.atan2(z, x);
    const t = (y + skirtH * 0.5) / skirtH;
    const ripple = Math.sin(a * 9) * 0.024 * (1 - t * 0.6);
    const r = Math.hypot(x, z) + ripple;
    lPos.setX(i, Math.cos(a) * r);
    lPos.setZ(i, Math.sin(a) * r);
  }
  lowerGeo.computeVertexNormals();
  const lowerMesh = new THREE.Mesh(lowerGeo, paperMatOuter);
  lowerMesh.position.y = (yBase + yWaist) * 0.5;
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  registerBuildable(lowerMesh, 0.08, new THREE.Vector3(0, -0.6, 0), new THREE.Euler(0, 0.2, 0));
  wrapperGroup.add(lowerMesh);

  // Finished closed base cap
  const baseCap = new THREE.Mesh(new THREE.CircleGeometry(baseR * 0.98, 24), paperMatOuter);
  baseCap.rotation.x = Math.PI / 2;
  baseCap.position.y = yBase + 0.01;
  registerBuildable(baseCap, 0.06, new THREE.Vector3(0, -0.7, 0), new THREE.Euler(0, 0, 0));
  wrapperGroup.add(baseCap);

  // Overlapping curved florist fan sheets rising from waist
  for (let i = 0; i < sheets; i += 1) {
    const a = (i / sheets) * Math.PI * 2;
    const isOuterLayer = i % 2 === 0;
    const backFactor = Math.max(0, -Math.sin(a));
    const sheetH = (yTop - yWaist) + backFactor * backFlare + (isOuterLayer ? 0.14 : -0.04);
    const bottomW = (Math.PI * 2 * waistR / sheets) * 2.15;
    const topW = (Math.PI * 2 * topR / sheets) * (isOuterLayer ? 2.45 : 2.15);

    const shape = new THREE.Shape();
    shape.moveTo(-bottomW * 0.5, 0);
    shape.lineTo(bottomW * 0.5, 0);
    shape.quadraticCurveTo(topW * 0.44, sheetH * 0.6, topW * 0.5, sheetH * 0.92);
    shape.quadraticCurveTo(0, sheetH * 1.06, -topW * 0.5, sheetH * 0.92);
    shape.quadraticCurveTo(-topW * 0.44, sheetH * 0.6, -bottomW * 0.5, 0);

    const geo = new THREE.ShapeGeometry(shape, 6);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k += 1) {
      const px = pos.getX(k);
      const py = pos.getY(k);
      const frac = py / Math.max(0.01, sheetH);
      const flareOut = Math.pow(frac, 1.12) * (topR - waistR + (isOuterLayer ? 0.12 : -0.06) + backFactor * 0.18);
      pos.setZ(k, flareOut - (px * px) * 0.18);
    }
    geo.computeVertexNormals();

    const sheetMesh = new THREE.Mesh(geo, isOuterLayer ? paperMatOuter : paperMatInner);
    const rStart = waistR + (isOuterLayer ? 0.015 : -0.015);
    sheetMesh.position.set(Math.cos(a) * rStart, yWaist - 0.02, Math.sin(a) * rStart);
    sheetMesh.rotation.y = -a + Math.PI / 2;
    sheetMesh.castShadow = true;
    sheetMesh.receiveShadow = true;
    registerBuildable(
      sheetMesh,
      0.12 + (i / sheets) * 0.10,
      new THREE.Vector3(Math.cos(a) * 0.9, 0.35, Math.sin(a) * 0.9),
      new THREE.Euler(0.2, 0.2, 0.15)
    );
    wrapperGroup.add(sheetMesh);
  }

  // Optional metallic waist trim ring (premium velvet obsidian edition)
  if (waistTrimHex) {
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(waistTrimHex),
      metalness: 0.80,
      roughness: 0.24,
      clearcoat: 0.6
    });
    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(waistR + 0.056, 0.016, 10, 40), trimMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = yWaist + 0.088;
    registerBuildable(trimRing, 0.24, new THREE.Vector3(0, 0.4, 0), new THREE.Euler(0, 0.4, 0));
    wrapperGroup.add(trimRing);
  }

  wrapperGroup.add(createSatinBow({ waistR, yWaist, ribbonHex, bowHex, bowGlow, bowEmissiveHex }));
  return wrapperGroup;
}
