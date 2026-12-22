import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * Calibrated camera presets for every Fale-Hafez state:
 * - intro:  Warm establishing shot of the Yalda feast & closed Divan on its velvet cradle.
 * - book:   Balanced hero framing of the Divan with flickering Yalda feast glowing around it.
 * - glide:  Crisp 3/4 view showcasing the thick gilded left page edge (+Z front/page 1 on RIGHT,
 *           -Z back/page 992 on LEFT) so the pointer gliding right→left cleanly raises page numbers.
 * - choice: Frontal reading zoom framing BOTH overhanging leather covers & choice cards with margin.
 * - page:   Crisp reading spread zoom framing both open pages & leather rims cleanly.
 * - table:  Elevated showcase angle displaying the entire Yalda table spread including cake,
 *           crystal Estekan tea glass + sugar dish, ajil bowl, watermelon, pomegranates,
 *           candlesticks, and the open Divan resting on its foreground cradle.
 */
export const CAMERA_PRESETS = {
  intro: {
    pos: new THREE.Vector3(0, 3.32, 6.22),
    target: new THREE.Vector3(0, 0.72, 0.12),
    fitWidth: 6.4,
  },
  book: {
    pos: new THREE.Vector3(0, 2.75, 7.15),
    target: new THREE.Vector3(0, 1.78, 1.05),
    fitWidth: 4.5,
  },
  glide: {
    pos: new THREE.Vector3(-1.62, 2.56, 5.58),
    target: new THREE.Vector3(-0.28, 2.15, 1.45),
    fitWidth: 3.1,
  },
  choice: {
    pos: new THREE.Vector3(0, 2.86, 6.28),
    target: new THREE.Vector3(0, 2.16, 1.3),
    fitWidth: 4.25,
  },
  page: {
    pos: new THREE.Vector3(0, 2.68, 6.02),
    target: new THREE.Vector3(0, 2.22, 1.3),
    fitWidth: 4.8,
  },
  table: {
    pos: new THREE.Vector3(0.0, 5.95, 7.05),
    target: new THREE.Vector3(0.0, 0.48, -0.22),
    fitWidth: 8.9,
  },
};

const FOV_DEG = 44;
const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(FOV_DEG * 0.5));

/**
 * Sets up the WebGL renderer, selective UnrealBloomPass post-processing,
 * warm-vs-cool lighting, environment reflections, bounded OrbitControls,
 * and aspect-aware smooth camera transitions.
 */
export function createSceneManager(container) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x11060b);
  scene.fog = new THREE.FogExp2(0x14070e, 0.032);

  const camera = new THREE.PerspectiveCamera(FOV_DEG, width / height, 0.1, 70);
  camera.position.copy(CAMERA_PRESETS.intro.pos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Calibrated selective bloom: threshold 1.2 keeps parchment pages & brass clasps razor-sharp
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.14,
    0.34,
    1.2
  );
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  // Studio environment reflections for brass, crystal glass, gold leaf & pomegranates
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  // --- Cinematic warm-vs-cool Shiraz Yalda lighting ---
  const hemi = new THREE.HemisphereLight(0xffd7a8, 0x24101b, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe1b0, 1.56);
  keyLight.position.set(3.5, 7.2, 5.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2.0;
  keyLight.shadow.camera.far = 19.0;
  const d = 5.4;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x8faed9, 0.8);
  rimLight.position.set(-4.6, 4.4, -3.8);
  scene.add(rimLight);

  // Gentle front reading fill so Nastaliq ink stays razor-clear
  const readFill = new THREE.PointLight(0xfff0d4, 1.85, 11.5, 1.4);
  readFill.position.set(0, 3.05, 4.65);
  scene.add(readFill);

  // --- Bounded OrbitControls ---
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(CAMERA_PRESETS.intro.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = true;
  controls.panSpeed = 0.55;
  controls.minDistance = 2.15;
  controls.maxDistance = 13.5;
  controls.minPolarAngle = 0.32;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.maxAzimuthAngle = Math.PI * 0.48;
  controls.minAzimuthAngle = -Math.PI * 0.48;
  controls.update();

  let camGoal = null;
  controls.addEventListener('start', () => {
    camGoal = null;
  });

  function flyTo(presetName, durationScale = 1) {
    const preset = CAMERA_PRESETS[presetName];
    if (!preset) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const aspect = Math.max(0.4, w / Math.max(1, h));

    const baseOffset = preset.pos.clone().sub(preset.target);
    const baseDist = baseOffset.length();
    const visibleWidthAtBase = 2 * baseDist * TAN_HALF_FOV * aspect;
    const requiredBoost = preset.fitWidth
      ? Math.max(1, (preset.fitWidth / Math.max(0.1, visibleWidthAtBase)) * 1.12)
      : 1;
    const aspectBoost = aspect < 0.78 ? 1.48 : aspect < 1.05 ? 1.24 : aspect < 1.28 ? 1.1 : 1;
    const distScale = Math.min(controls.maxDistance / baseDist, Math.max(requiredBoost, aspectBoost));

    const offset = baseOffset.multiplyScalar(distScale);
    camGoal = {
      pos: preset.target.clone().add(offset),
      target: preset.target.clone(),
      speed: 3.1 / Math.max(0.35, durationScale),
    };
  }

  function zoomBy(factor) {
    camGoal = null;
    const dir = camera.position.clone().sub(controls.target);
    const nextLen = Math.max(controls.minDistance, Math.min(controls.maxDistance, dir.length() * factor));
    dir.setLength(nextLen);
    camera.position.copy(controls.target).add(dir);
    controls.update();
  }

  function update(dt) {
    if (camGoal) {
      const k = 1 - Math.exp(-camGoal.speed * dt);
      camera.position.lerp(camGoal.pos, k);
      controls.target.lerp(camGoal.target, k);
      if (camera.position.distanceTo(camGoal.pos) < 0.015 && controls.target.distanceTo(camGoal.target) < 0.015) {
        camera.position.copy(camGoal.pos);
        controls.target.copy(camGoal.target);
        camGoal = null;
      }
    }
    controls.update();
  }

  function render() {
    composer.render();
  }

  function onResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    bloomPass.resolution.set(Math.floor(w * pr), Math.floor(h * pr));
  }
  window.addEventListener('resize', onResize);

  function dispose() {
    window.removeEventListener('resize', onResize);
    controls.dispose();
    envTex.dispose();
    bloomPass.dispose();
    composer.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    flyTo,
    zoomBy,
    update,
    render,
    dispose,
  };
}
