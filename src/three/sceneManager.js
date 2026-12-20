import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createGlasshouseEnvironment } from './glasshouse.js';
import { createSnowSystem } from './snowSystem.js';
import { applyBuildProgress, disposeObject3D } from './legoMaterials.js';
import { MOOD_PRESETS, createLightRig, createWebGLFallbackElement, syncLuminousMaterials } from './moodPresets.js';

const DEFAULT_CAM_POS = new THREE.Vector3(0.35, 2.38, 6.95);

function createNoopApi() {
  const noop = () => {};
  return {
    setMood: noop, loadBouquet: async () => false, setBuildProgress: noop,
    setPins: noop, setSnow: noop, setAutoRotate: noop, zoomBy: noop,
    focusCameraOn: noop, resetCamera: noop, dispose: noop
  };
}

function disposeBouquetInstance(instance) {
  if (!instance) return;
  instance.dispose?.();
  if (instance.group) disposeObject3D(instance.group);
}

export function createConservatoryScene(container, options = {}) {
  const opts = typeof options === 'function' ? { onPinsProject: options } : (options || {});
  const { onPinsProject = null, onLoadingChange = null, initialMood = 'golden' } = opts;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch {
    container.appendChild(createWebGLFallbackElement());
    return createNoopApi();
  }

  const moodInit = MOOD_PRESETS[initialMood] ? initialMood : 'golden';
  const initPreset = MOOD_PRESETS[moodInit];
  const scene = new THREE.Scene();
  scene.background = initPreset.bg.clone();
  scene.fog = new THREE.FogExp2(initPreset.fog, initPreset.fogDensity);

  // Size from the container but never pin the canvas to a pixel width: a fixed
  // inline width stops CSS grid tracks from shrinking on rotate/resize.
  const width = Math.max(1, container.clientWidth || 320);
  const height = Math.max(1, container.clientHeight || 420);
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
  camera.position.copy(DEFAULT_CAM_POS);

  renderer.setSize(width, height, false);
  Object.assign(renderer.domElement.style, { display: 'block', width: '100%', height: '100%' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = initPreset.exposure;
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envTarget.texture;
  scene.environmentIntensity = initPreset.envIntensity;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height), initPreset.bloomStrength, 0.52, initPreset.bloomThreshold
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.16, 0);
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.065, enablePan: false,
    minDistance: 3.2, maxDistance: 8.8, minPolarAngle: 0.12, maxPolarAngle: 1.72,
    autoRotate: true, autoRotateSpeed: 0.72
  });

  let cameraTween = null;
  controls.addEventListener('start', () => { cameraTween = null; });

  const lights = createLightRig(initPreset);
  scene.add(lights.hemiLight, lights.keyLight, lights.fillLight, lights.rimLight);

  const glasshouse = createGlasshouseEnvironment();
  const snow = createSnowSystem();
  scene.add(glasshouse.root, snow.group);

  let activeBouquet = null;
  let activeMood = moodInit;
  let buildProgress = 1.0;
  let activePins = [];
  let loadToken = 0;
  let disposed = false;

  function setMood(moodKey) {
    const p = MOOD_PRESETS[moodKey];
    if (!p || disposed) return;
    activeMood = moodKey;
    scene.background.copy(p.bg);
    scene.fog.color.copy(p.fog);
    scene.fog.density = p.fogDensity;
    lights.hemiLight.color.copy(p.hemiSky);
    lights.hemiLight.groundColor.copy(p.hemiGround);
    lights.hemiLight.intensity = p.hemiInt;
    lights.keyLight.color.copy(p.keyColor);
    lights.keyLight.intensity = p.keyInt;
    lights.fillLight.color.copy(p.fillColor);
    lights.fillLight.intensity = p.fillInt;
    lights.rimLight.color.copy(p.rimColor);
    lights.rimLight.intensity = p.rimInt;
    bloomPass.strength = p.bloomStrength;
    bloomPass.threshold = p.bloomThreshold;
    renderer.toneMappingExposure = p.exposure;
    scene.environmentIntensity = p.envIntensity;
    glasshouse.setMood(moodKey);
    snow.setMood(moodKey);
    syncLuminousMaterials(activeBouquet, moodKey);
  }

  async function loadBouquet(loaderOrBouquet, { pins, buildProgress: nextBuild } = {}) {
    if (disposed) return false;
    const token = ++loadToken;
    onLoadingChange?.(true);
    try {
      const next = typeof loaderOrBouquet === 'function' ? await loaderOrBouquet() : await loaderOrBouquet;
      if (disposed || token !== loadToken) { disposeBouquetInstance(next); return false; }
      if (activeBouquet) { scene.remove(activeBouquet.group); disposeBouquetInstance(activeBouquet); }
      activeBouquet = next;
      if (typeof nextBuild === 'number') buildProgress = THREE.MathUtils.clamp(nextBuild, 0, 1);
      activePins = Array.isArray(pins) ? pins : (next?.pins || []);
      if (next?.group) {
        scene.add(next.group);
        syncLuminousMaterials(next, activeMood);
        applyBuildProgress(next.group, buildProgress);
      }
      return true;
    } finally {
      if (!disposed && token === loadToken) onLoadingChange?.(false);
    }
  }

  function setBuildProgress(val) {
    buildProgress = THREE.MathUtils.clamp(val, 0, 1);
    if (activeBouquet?.group) applyBuildProgress(activeBouquet.group, buildProgress);
  }

  function zoomBy(factor) {
    cameraTween = null;
    const dir = camera.position.clone().sub(controls.target);
    dir.setLength(THREE.MathUtils.clamp(dir.length() * factor, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(dir);
  }

  function focusCameraOn({ yaw = 0, pitch = 0, dist = 5.4 } = {}) {
    const phi = THREE.MathUtils.clamp(Math.PI / 2 - pitch, 0.25, 1.55);
    cameraTween = {
      from: camera.position.clone(),
      to: new THREE.Vector3(
        controls.target.x + dist * Math.sin(phi) * Math.sin(yaw),
        controls.target.y + dist * Math.cos(phi),
        controls.target.z + dist * Math.sin(phi) * Math.cos(yaw)
      ),
      t: 0
    };
  }

  function resetCamera() {
    cameraTween = { from: camera.position.clone(), to: DEFAULT_CAM_POS.clone(), t: 0 };
    controls.autoRotate = true;
  }

  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w < 1 || h < 1) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
  });
  ro.observe(container);

  const clock = new THREE.Clock();
  const tempVec = new THREE.Vector3();
  const camToCenter = new THREE.Vector3();
  let rafId = null;

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    if (cameraTween) {
      cameraTween.t = Math.min(1, cameraTween.t + dt * 2.2);
      camera.position.lerpVectors(cameraTween.from, cameraTween.to, 1 - Math.pow(1 - cameraTween.t, 3));
      if (cameraTween.t >= 1) cameraTween = null;
    }
    if (activeBouquet?.group) {
      activeBouquet.group.position.y = Math.sin(elapsed * 1.15) * 0.018;
      activeBouquet.update?.(dt, elapsed, activeMood);
    }
    controls.update();
    glasshouse.update(elapsed);
    snow.update(dt, elapsed);
    composer.render();

    if (onPinsProject && activePins.length > 0 && activeBouquet?.group) {
      const w = container.clientWidth;
      const h = container.clientHeight;
      const centerDist = camToCenter.copy(controls.target).sub(camera.position).length();
      const bobY = activeBouquet.group.position.y;
      onPinsProject(activePins.map((pin) => {
        tempVec.set(pin.pos[0], pin.pos[1] + bobY, pin.pos[2]);
        const pinDist = tempVec.distanceTo(camera.position);
        tempVec.project(camera);
        return {
          pin, x: (tempVec.x * 0.5 + 0.5) * w, y: (-tempVec.y * 0.5 + 0.5) * h,
          visible: tempVec.z < 1 && buildProgress >= 0.94, behind: pinDist > centerDist + 0.45
        };
      }));
    }
  }

  const startLoop = () => { if (!disposed && rafId === null) { clock.start(); animate(); } };
  const stopLoop = () => { if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } clock.stop(); };
  const onVisibilityChange = () => { if (document.hidden) stopLoop(); else startLoop(); };
  document.addEventListener('visibilitychange', onVisibilityChange);

  function dispose() {
    if (disposed) return;
    disposed = true;
    loadToken += 1;
    stopLoop();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    ro.disconnect();
    if (activeBouquet) { scene.remove(activeBouquet.group); disposeBouquetInstance(activeBouquet); activeBouquet = null; }
    glasshouse.dispose(); snow.dispose(); envTarget.dispose(); pmrem.dispose();
    composer.dispose?.(); controls.dispose(); renderer.dispose();
    renderer.domElement.parentNode?.removeChild(renderer.domElement);
  }

  setMood(moodInit);
  if (!document.hidden) startLoop();

  return {
    setMood, loadBouquet, setBuildProgress,
    setPins: (pins = []) => { activePins = Array.isArray(pins) ? pins : []; },
    setSnow: (enabled) => { snow.setEnabled(enabled); },
    setAutoRotate: (enabled) => { controls.autoRotate = Boolean(enabled); },
    zoomBy, focusCameraOn, resetCamera, dispose
  };
}
