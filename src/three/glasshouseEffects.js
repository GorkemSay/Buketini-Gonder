import * as THREE from 'three';

function createBeamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255, 245, 224, 0.28)');
  g.addColorStop(0.55, 'rgba(255, 236, 200, 0.11)');
  g.addColorStop(1, 'rgba(255, 236, 200, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const hg = ctx.createLinearGradient(0, 0, 128, 0);
  hg.addColorStop(0, 'rgba(0,0,0,0)');
  hg.addColorStop(0.28, 'rgba(0,0,0,1)');
  hg.addColorStop(0.72, 'rgba(0,0,0,1)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createGlasshouseEffects(bayCount = 8) {
  const root = new THREE.Group();
  const disposables = [];

  // 1. Soft volumetric sunbeams (Morning Mist & Golden Hour)
  const beamsGroup = new THREE.Group();
  const beamTex = createBeamTexture();
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: new THREE.Color('#FFE5BD'),
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  disposables.push(beamTex, beamMat);

  const beamConfigs = [
    { x: -2.4, y: 2.9, z: -6.2, w: 2.4, h: 10.5, rz: -0.32, ry: 0.12 },
    { x: 0.6, y: 3.1, z: -6.8, w: 2.8, h: 11.0, rz: -0.28, ry: 0.0 },
    { x: 3.2, y: 2.7, z: -6.0, w: 2.2, h: 10.0, rz: -0.34, ry: -0.18 }
  ];
  for (const b of beamConfigs) {
    const geo = new THREE.PlaneGeometry(b.w, b.h);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, beamMat);
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.set(0, b.ry, b.rz);
    beamsGroup.add(mesh);
  }
  root.add(beamsGroup);

  // 2. 360° draped fairy-light garlands & star dome (Starlight Mode)
  const starlightGroup = new THREE.Group();
  const wireMat = new THREE.MeshBasicMaterial({
    color: '#D4B694',
    transparent: true,
    opacity: 0.24
  });
  const baseBulbMat = new THREE.MeshBasicMaterial({
    color: '#FFE3B0',
    transparent: true,
    opacity: 0.95
  });
  const bulbGeo = new THREE.SphereGeometry(0.062, 10, 10);
  disposables.push(wireMat, baseBulbMat, bulbGeo);

  const fairyBulbs = [];
  const garlandRadius = 9.45;
  const garlandY = 4.25;

  for (let i = 0; i < bayCount; i += 1) {
    const a0 = (i / bayCount) * Math.PI * 2;
    const a1 = ((i + 1) / bayCount) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;

    const p0 = new THREE.Vector3(Math.sin(a0) * garlandRadius, garlandY + 0.35, -Math.cos(a0) * garlandRadius);
    const pm = new THREE.Vector3(Math.sin(am) * (garlandRadius - 0.15), garlandY - 0.72, -Math.cos(am) * (garlandRadius - 0.15));
    const p1 = new THREE.Vector3(Math.sin(a1) * garlandRadius, garlandY + 0.35, -Math.cos(a1) * garlandRadius);

    const curve = new THREE.QuadraticBezierCurve3(p0, pm, p1);
    const wireGeo = new THREE.TubeGeometry(curve, 16, 0.010, 5, false);
    disposables.push(wireGeo);
    starlightGroup.add(new THREE.Mesh(wireGeo, wireMat));

    for (let k = 1; k < 6; k += 1) {
      const mat = baseBulbMat.clone();
      disposables.push(mat);
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.copy(curve.getPoint(k / 6));
      bulb.position.y -= 0.055;
      bulb.userData.phase = Math.random() * Math.PI * 2;
      starlightGroup.add(bulb);
      fairyBulbs.push(bulb);
    }
  }

  const starCount = 180;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    const r = 16.5 + Math.random() * 5.0;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = 0.4 + r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#FFF2DC',
    size: 0.11,
    transparent: true,
    opacity: 0.74,
    depthWrite: false
  });
  disposables.push(starGeo, starMat);
  starlightGroup.add(new THREE.Points(starGeo, starMat));
  root.add(starlightGroup);

  // 3. Floating conservatory pollen / fireflies
  const moteCount = 52;
  const motePos = new Float32Array(moteCount * 3);
  const moteBase = [];
  for (let i = 0; i < moteCount; i += 1) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.8 + Math.random() * 5.2;
    const x = Math.cos(ang) * rad;
    const y = -0.6 + Math.random() * 5.2;
    const z = Math.sin(ang) * rad;
    motePos[i * 3] = x;
    motePos[i * 3 + 1] = y;
    motePos[i * 3 + 2] = z;
    moteBase.push({ x, y, z, phase: Math.random() * Math.PI * 2, speed: 0.4 + Math.random() * 0.6 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#FFE5B4',
    size: 0.055,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  disposables.push(moteGeo, moteMat);
  root.add(new THREE.Points(moteGeo, moteMat));

  let currentMood = 'golden';

  function setMood(mood) {
    currentMood = mood;
    if (mood === 'morning') {
      beamMat.color.set('#FFFFFF');
      beamMat.opacity = 0.30;
      beamsGroup.visible = true;
      starlightGroup.visible = false;
      moteMat.color.set('#FFFFFF');
      moteMat.opacity = 0.36;
    } else if (mood === 'golden') {
      beamMat.color.set('#FFDFB0');
      beamMat.opacity = 0.38;
      beamsGroup.visible = true;
      starlightGroup.visible = false;
      moteMat.color.set('#FFE6B5');
      moteMat.opacity = 0.52;
    } else {
      beamsGroup.visible = false;
      starlightGroup.visible = true;
      moteMat.color.set('#FFD8A0');
      moteMat.opacity = 0.72;
    }
  }

  function update(elapsed) {
    const pos = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i += 1) {
      const m = moteBase[i];
      pos.setXYZ(
        i,
        m.x + Math.sin(elapsed * 0.45 * m.speed + m.phase) * 0.25,
        m.y + Math.cos(elapsed * 0.35 * m.speed + m.phase) * 0.22,
        m.z + Math.sin(elapsed * 0.30 * m.speed + m.phase * 1.4) * 0.18
      );
    }
    pos.needsUpdate = true;

    if (currentMood === 'starlight') {
      for (const b of fairyBulbs) {
        const tw = 0.72 + 0.28 * Math.sin(elapsed * 2.2 + b.userData.phase);
        b.scale.setScalar(0.88 + 0.22 * tw);
        b.material.opacity = 0.65 + 0.35 * tw;
      }
      starMat.opacity = 0.55 + 0.25 * Math.sin(elapsed * 1.1);
    }
  }

  function dispose() {
    for (const item of disposables) {
      item.dispose?.();
    }
  }

  return { root, setMood, update, dispose };
}
