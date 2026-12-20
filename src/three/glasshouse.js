import * as THREE from 'three';
import { createGlasshouseEffects } from './glasshouseEffects.js';

export function createGlasshouseEnvironment() {
  const root = new THREE.Group();
  const disposables = [];
  const track = (item) => {
    disposables.push(item);
    return item;
  };

  // 1. Travertine & brushed-brass botanical plinth
  const plinthGroup = new THREE.Group();
  const stoneMat = track(new THREE.MeshStandardMaterial({
    color: new THREE.Color('#EFE7DC'),
    roughness: 0.72,
    metalness: 0.04
  }));
  const brassMat = track(new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFA76E'),
    roughness: 0.28,
    metalness: 0.78
  }));

  const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(1.36, 1.44, 0.42, 36)), stoneMat);
  drum.position.y = -1.43;
  drum.receiveShadow = true;
  plinthGroup.add(drum);

  const brassRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.37, 0.028, 12, 48)), brassMat);
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = -1.21;
  plinthGroup.add(brassRing);

  const brassFoot = new THREE.Mesh(track(new THREE.TorusGeometry(1.45, 0.022, 10, 48)), brassMat);
  brassFoot.rotation.x = Math.PI / 2;
  brassFoot.position.y = -1.62;
  plinthGroup.add(brassFoot);

  const topDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(1.34, 1.36, 0.05, 36)), stoneMat);
  topDisc.position.y = -1.20;
  topDisc.receiveShadow = true;
  plinthGroup.add(topDisc);

  const shadowMat = track(new THREE.ShadowMaterial({ opacity: 0.14 }));
  const shadowFloor = new THREE.Mesh(track(new THREE.CircleGeometry(10.6, 48)), shadowMat);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -1.64;
  shadowFloor.receiveShadow = true;
  plinthGroup.add(shadowFloor);
  root.add(plinthGroup);

  // 2. 360° circular Victorian glasshouse pavilion (radius 10.8)
  const pavilionGroup = new THREE.Group();
  pavilionGroup.position.y = -1.64;

  const mullionMat = track(new THREE.MeshStandardMaterial({
    color: new THREE.Color('#B59A84'),
    roughness: 0.48,
    metalness: 0.42,
    transparent: true,
    opacity: 0.46
  }));

  const glassPaneMat = track(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFF8F2'),
    roughness: 0.25,
    metalness: 0.0,
    transparent: true,
    opacity: 0.075,
    side: THREE.DoubleSide,
    depthWrite: false
  }));

  const pavRadius = 10.8;
  const bayCount = 8;
  const pillarH = 5.4;
  const chordW = 2 * pavRadius * Math.sin(Math.PI / bayCount);
  const archR = chordW * 0.44;
  const tubeR = 0.048;

  const colGeo = track(new THREE.CylinderGeometry(tubeR, tubeR * 1.18, pillarH, 10));
  const outerArcGeo = track(new THREE.TorusGeometry(archR, tubeR * 0.9, 10, 36, Math.PI));
  const innerArcGeo = track(new THREE.TorusGeometry(archR * 0.86, tubeR * 0.48, 8, 32, Math.PI));
  const barGeo = track(new THREE.CylinderGeometry(tubeR * 0.48, tubeR * 0.48, chordW, 8));
  const spokeGeo = track(new THREE.CylinderGeometry(tubeR * 0.36, tubeR * 0.36, archR, 6));

  const glassShape = new THREE.Shape();
  glassShape.moveTo(-chordW * 0.48, 0);
  glassShape.lineTo(chordW * 0.48, 0);
  glassShape.lineTo(chordW * 0.48, pillarH);
  glassShape.absarc(0, pillarH, archR, 0, Math.PI, false);
  glassShape.lineTo(-chordW * 0.48, 0);
  const glassGeo = track(new THREE.ShapeGeometry(glassShape, 20));

  for (let i = 0; i < bayCount; i += 1) {
    const angle = (i / bayCount) * Math.PI * 2;
    const bay = new THREE.Group();
    const apothem = pavRadius * Math.cos(Math.PI / bayCount);

    bay.position.set(Math.sin(angle) * apothem, 0, -Math.cos(angle) * apothem);
    bay.rotation.y = -angle;

    const col = new THREE.Mesh(colGeo, mullionMat);
    col.position.set(-chordW * 0.5, pillarH * 0.5, 0);
    bay.add(col);

    const outerArc = new THREE.Mesh(outerArcGeo, mullionMat);
    outerArc.position.set(0, pillarH, 0);
    bay.add(outerArc);

    const innerArc = new THREE.Mesh(innerArcGeo, mullionMat);
    innerArc.position.set(0, pillarH, 0);
    bay.add(innerArc);

    for (let s = 1; s <= 5; s += 1) {
      const sa = (s / 6) * Math.PI;
      const spoke = new THREE.Mesh(spokeGeo, mullionMat);
      spoke.position.set(Math.cos(sa) * archR * 0.5, pillarH + Math.sin(sa) * archR * 0.5, 0);
      spoke.rotation.z = sa - Math.PI / 2;
      bay.add(spoke);
    }

    for (const hFrac of [0.36, 0.70, 1.0]) {
      const bar = new THREE.Mesh(barGeo, mullionMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, pillarH * hFrac, 0);
      bay.add(bar);
    }

    const glass = new THREE.Mesh(glassGeo, glassPaneMat);
    glass.position.z = -0.05;
    bay.add(glass);

    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-chordW * 0.5, pillarH, 0),
      new THREE.Vector3(-chordW * 0.34, pillarH + 2.8, apothem * 0.34),
      new THREE.Vector3(-chordW * 0.14, pillarH + 4.4, apothem * 0.72),
      new THREE.Vector3(0, pillarH + 4.9, apothem - 1.6)
    ]);
    const domeRib = new THREE.Mesh(
      track(new THREE.TubeGeometry(ribCurve, 20, tubeR * 0.55, 6, false)),
      mullionMat
    );
    bay.add(domeRib);

    pavilionGroup.add(bay);
  }

  const oculusRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.65, tubeR * 0.65, 8, 36)),
    mullionMat
  );
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.y = pillarH + 4.9;
  pavilionGroup.add(oculusRing);

  const upperEaveRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(pavRadius * 0.96, tubeR * 0.6, 8, 48)),
    mullionMat
  );
  upperEaveRing.rotation.x = Math.PI / 2;
  upperEaveRing.position.y = pillarH;
  pavilionGroup.add(upperEaveRing);
  root.add(pavilionGroup);

  const effects = createGlasshouseEffects(bayCount);
  root.add(effects.root);

  function setMood(mood) {
    if (mood === 'morning') {
      stoneMat.color.set('#F2EEE6');
      mullionMat.color.set('#8CA394');
      mullionMat.opacity = 0.40;
      glassPaneMat.color.set('#FFFFFF');
      glassPaneMat.opacity = 0.09;
    } else if (mood === 'golden') {
      stoneMat.color.set('#EFE5D8');
      mullionMat.color.set('#BA977D');
      mullionMat.opacity = 0.44;
      glassPaneMat.color.set('#FFF2E2');
      glassPaneMat.opacity = 0.08;
    } else {
      stoneMat.color.set('#3A3446');
      mullionMat.color.set('#84768E');
      mullionMat.opacity = 0.32;
      glassPaneMat.color.set('#443C58');
      glassPaneMat.opacity = 0.06;
    }
    effects.setMood(mood);
  }

  function dispose() {
    effects.dispose();
    for (const item of disposables) {
      item.dispose?.();
    }
  }

  setMood('golden');
  return { root, setMood, update: effects.update, dispose };
}
