import * as THREE from 'three';

function createSoftSnowflakeTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.38, 'rgba(255, 252, 250, 0.82)');
  g.addColorStop(0.72, 'rgba(255, 248, 252, 0.22)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createSnowSystem() {
  const group = new THREE.Group();
  const tex = createSoftSnowflakeTexture();

  const layers = [
    { count: 160, size: 0.14, speedMin: 0.35, speedMax: 0.72, spreadX: 9.5, spreadZ: 8.5, baseOpacity: 0.78 },
    { count: 55, size: 0.30, speedMin: 0.22, speedMax: 0.45, spreadX: 7.5, spreadZ: 6.5, baseOpacity: 0.44 }
  ];

  const systems = layers.map((cfg) => {
    const positions = new Float32Array(cfg.count * 3);
    const velocities = new Float32Array(cfg.count);
    const phases = new Float32Array(cfg.count);

    for (let i = 0; i < cfg.count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * cfg.spreadX;
      positions[i * 3 + 1] = -2.2 + Math.random() * 8.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * cfg.spreadZ;
      velocities[i] = cfg.speedMin + Math.random() * (cfg.speedMax - cfg.speedMin);
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      map: tex,
      color: new THREE.Color('#FFFFFF'),
      size: cfg.size,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geo, mat);
    group.add(points);
    return { points, geo, mat, velocities, phases, cfg };
  });

  let enabled = false;
  let currentOpacityMix = 0;

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function setMood(mood) {
    const color =
      mood === 'golden'
        ? '#FFF1DC'
        : mood === 'starlight'
          ? '#FBE8F4'
          : '#FFFFFF';
    for (const s of systems) {
      s.mat.color.set(color);
      s.mat.blending = mood === 'morning' ? THREE.NormalBlending : THREE.AdditiveBlending;
    }
  }

  function update(dt, elapsed) {
    const targetMix = enabled ? 1 : 0;
    currentOpacityMix += (targetMix - currentOpacityMix) * Math.min(1, dt * 3.8);

    group.visible = currentOpacityMix > 0.005;
    if (!group.visible) return;

    for (const s of systems) {
      s.mat.opacity = s.cfg.baseOpacity * currentOpacityMix;
      const pos = s.geo.attributes.position;
      for (let i = 0; i < s.cfg.count; i += 1) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);

        y -= s.velocities[i] * dt;
        x += Math.sin(elapsed * 0.7 + s.phases[i]) * 0.16 * dt;
        z += Math.cos(elapsed * 0.55 + s.phases[i] * 1.3) * 0.10 * dt;

        if (y < -2.3) {
          y = 6.0 + Math.random() * 0.6;
          x = (Math.random() - 0.5) * s.cfg.spreadX;
          z = (Math.random() - 0.5) * s.cfg.spreadZ;
        }
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }
  }

  function dispose() {
    for (const s of systems) {
      s.geo.dispose();
      s.mat.dispose();
    }
    tex.dispose();
  }

  return { group, setEnabled, setMood, update, dispose };
}
