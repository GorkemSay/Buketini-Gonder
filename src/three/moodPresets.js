import * as THREE from 'three';
import { t } from '../i18n/index.js';

export const MOOD_PRESETS = Object.freeze({
  morning: {
    bg: new THREE.Color('#E8F0EA'),
    fog: new THREE.Color('#E8F0EA'),
    fogDensity: 0.030,
    hemiSky: new THREE.Color('#FFFFFF'),
    hemiGround: new THREE.Color('#CAD6CB'),
    hemiInt: 1.05,
    keyColor: new THREE.Color('#FFFBF5'),
    keyInt: 1.65,
    fillColor: new THREE.Color('#DCEEE4'),
    fillInt: 0.65,
    rimColor: new THREE.Color('#FFE8F0'),
    rimInt: 0.55,
    bloomStrength: 0.14,
    bloomThreshold: 0.92,
    luminousEmissiveScale: 0.42,
    bouquetLightScale: 0.25,
    exposure: 1.06,
    envIntensity: 0.58
  },
  golden: {
    bg: new THREE.Color('#F5D7C2'),
    fog: new THREE.Color('#F3D3BE'),
    fogDensity: 0.033,
    hemiSky: new THREE.Color('#FFF0D6'),
    hemiGround: new THREE.Color('#C89E8E'),
    hemiInt: 0.95,
    keyColor: new THREE.Color('#FFD7A0'),
    keyInt: 1.95,
    fillColor: new THREE.Color('#F6C3C0'),
    fillInt: 0.65,
    rimColor: new THREE.Color('#FFE0A6'),
    rimInt: 0.95,
    bloomStrength: 0.24,
    bloomThreshold: 0.84,
    luminousEmissiveScale: 0.72,
    bouquetLightScale: 0.55,
    exposure: 1.08,
    envIntensity: 0.58
  },
  starlight: {
    bg: new THREE.Color('#0E131D'),
    fog: new THREE.Color('#101320'),
    fogDensity: 0.036,
    hemiSky: new THREE.Color('#6F7AA8'),
    hemiGround: new THREE.Color('#231628'),
    hemiInt: 0.55,
    keyColor: new THREE.Color('#DCE2FF'),
    keyInt: 0.85,
    fillColor: new THREE.Color('#A85B8E'),
    fillInt: 0.42,
    rimColor: new THREE.Color('#FF9BD2'),
    rimInt: 0.85,
    bloomStrength: 0.40,
    bloomThreshold: 0.68,
    luminousEmissiveScale: 1.06,
    bouquetLightScale: 1.05,
    exposure: 1.04,
    envIntensity: 0.34
  }
});

export function createWebGLFallbackElement() {
  const wrapper = document.createElement('div');
  wrapper.className = 'webgl-fallback';

  const inner = document.createElement('div');
  inner.className = 'webgl-fallback-inner';

  const icon = document.createElement('span');
  icon.className = 'webgl-fallback-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '✿';

  const title = document.createElement('p');
  title.className = 'font-serif-display webgl-fallback-title';
  title.textContent = t('brand.conservatory');

  const desc = document.createElement('p');
  desc.className = 'webgl-fallback-desc';
  desc.textContent = t('stage.webglError');

  inner.append(icon, title, desc);
  wrapper.append(inner);
  return wrapper;
}

export function createLightRig(preset) {
  const hemiLight = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt);
  const keyLight = new THREE.DirectionalLight(preset.keyColor, preset.keyInt);
  keyLight.position.set(4.2, 6.8, 4.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, { near: 1, far: 18, left: -3.4, right: 3.4, top: 4.2, bottom: -2.4 });
  keyLight.shadow.bias = -0.0005;

  const fillLight = new THREE.DirectionalLight(preset.fillColor, preset.fillInt);
  fillLight.position.set(-4.5, 2.8, 3.2);
  const rimLight = new THREE.DirectionalLight(preset.rimColor, preset.rimInt);
  rimLight.position.set(-1.5, 4.6, -5.0);
  return { hemiLight, keyLight, fillLight, rimLight };
}

export function syncLuminousMaterials(bouquet, moodKey) {
  if (!bouquet) return;
  const preset = MOOD_PRESETS[moodKey];
  bouquet.group?.traverse((child) => {
    if (child.isMesh && child.material?.userData?.isLuminousBrick) {
      child.material.emissiveIntensity =
        child.material.userData.baseEmissiveIntensity * preset.luminousEmissiveScale;
    }
  });
  for (const lt of bouquet.lights || []) {
    lt.intensity = (lt.userData.baseIntensity || 1.5) * preset.bouquetLightScale;
  }
}
