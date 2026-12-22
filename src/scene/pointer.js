import * as THREE from 'three';
import { BOOK_DIMS } from './hafezBook.js';
import { createGlowTexture } from './textures.js';

/**
 * Create a subtle deep lapis-lazuli lacquer barrel texture inlaid with delicate gold rings.
 */
function createLapisInlayTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 256, 0);
  bg.addColorStop(0, '#0a1c3f');
  bg.addColorStop(0.5, '#173f78');
  bg.addColorStop(1, '#0a1c3f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle natural gold pyrite flecks typical of Badakhshan lapis lazuli
  let seed = 1389;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 420; i++) {
    const x = rng() * 256;
    const y = rng() * 512;
    const r = 0.7 + rng() * 1.9;
    ctx.fillStyle = rng() > 0.3 ? 'rgba(232, 198, 112, 0.36)' : 'rgba(65, 165, 192, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate diagonal gold spiral inlay across the lapis shaft
  ctx.strokeStyle = 'rgba(235, 196, 98, 0.72)';
  ctx.lineWidth = 4;
  for (let k = -2; k < 6; k++) {
    ctx.beginPath();
    ctx.moveTo(0, k * 128);
    ctx.lineTo(256, k * 128 + 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Persian ceremonial book-pointer stylus (قلم‌نشانک مذهب طلایی):
 * - Tapered lathe-turned brass nib, deep lapis-lazuli inlay shaft & pearl-ivory finial
 * - Turquoise cabochon collar rings
 * - Glowing golden contact pinpoint locked EXACTLY to gilded page edge slice (fraction - 0.5) * (PT - 0.03)
 * - Gracefully swaying crimson silk tassel (منگولهٔ ابریشمی) hanging vertically under gravity
 */
export function buildPointer(bookAnchor) {
  const pointerGroup = new THREE.Group();
  pointerGroup.name = 'PersianPointerStylus';
  bookAnchor.add(pointerGroup);

  // Local stylus origin (0,0,0) IS the exact golden contact tip touching the gilded fore-edge!
  // Stylus body extends straight along -X so tilt rotations pivot cleanly AROUND the tip!
  const stylusBody = new THREE.Group();
  stylusBody.rotation.z = Math.PI / 2; // rotates lathe +Y axis onto -X (tip stays at exact origin!)
  pointerGroup.add(stylusBody);

  const lapisTex = createLapisInlayTexture();

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8c468,
    roughness: 0.2,
    metalness: 0.94,
    clearcoat: 0.42,
    clearcoatRoughness: 0.16,
  });
  const tipGlowGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffe08a,
    emissive: 0xffb838,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.85,
  });
  const lapisMat = new THREE.MeshPhysicalMaterial({
    map: lapisTex,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.86,
    clearcoatRoughness: 0.14,
  });
  const ivoryMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4ebd8,
    roughness: 0.3,
    metalness: 0.04,
    clearcoat: 0.58,
    clearcoatRoughness: 0.22,
  });
  const turquoiseMat = new THREE.MeshPhysicalMaterial({
    color: 0x229cb0,
    roughness: 0.2,
    metalness: 0.08,
    clearcoat: 0.82,
    clearcoatRoughness: 0.15,
  });
  const silkTasselMat = new THREE.MeshStandardMaterial({
    color: 0x9b1228,
    roughness: 0.72,
    metalness: 0.08,
  });
  const silkDarkMat = new THREE.MeshStandardMaterial({
    color: 0x6e0919,
    roughness: 0.78,
    metalness: 0.05,
  });

  // 1. Precision tapered brass nib (y: 0.0 -> 0.18)
  const nibPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.011, 0.025),
    new THREE.Vector2(0.019, 0.075),
    new THREE.Vector2(0.032, 0.14),
    new THREE.Vector2(0.044, 0.162),
    new THREE.Vector2(0.036, 0.182),
  ];
  const nib = new THREE.Mesh(new THREE.LatheGeometry(nibPts, 24), tipGlowGoldMat);
  nib.castShadow = true;
  stylusBody.add(nib);

  // 2. Turquoise cabochon collar ring (y: 0.185 -> 0.255)
  const collarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.039, 0.072, 24), goldMat);
  collarBase.position.y = 0.22;
  stylusBody.add(collarBase);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 12, 10), turquoiseMat);
    gem.position.set(Math.cos(a) * 0.041, 0.22, Math.sin(a) * 0.041);
    gem.scale.set(1, 0.85, 1);
    stylusBody.add(gem);
  }

  // 3. Tapered deep lapis-lazuli inlay barrel (y: 0.255 -> 0.84)
  const lapisPts = [
    new THREE.Vector2(0.038, 0.255),
    new THREE.Vector2(0.044, 0.42),
    new THREE.Vector2(0.047, 0.62),
    new THREE.Vector2(0.042, 0.84),
  ];
  const lapisBarrel = new THREE.Mesh(new THREE.LatheGeometry(lapisPts, 24), lapisMat);
  lapisBarrel.castShadow = true;
  stylusBody.add(lapisBarrel);

  // Inlaid brass spacer rings along lapis shaft
  for (const ry of [0.26, 0.45, 0.66, 0.845]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0055, 10, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    stylusBody.add(ring);
  }

  // 4. Ornate mid pearl-ivory & gold fluted grip (y: 0.85 -> 1.18)
  const ivoryPts = [
    new THREE.Vector2(0.042, 0.85),
    new THREE.Vector2(0.048, 0.96),
    new THREE.Vector2(0.045, 1.09),
    new THREE.Vector2(0.035, 1.18),
  ];
  const ivoryGrip = new THREE.Mesh(new THREE.LatheGeometry(ivoryPts, 24), ivoryMat);
  ivoryGrip.castShadow = true;
  stylusBody.add(ivoryGrip);

  // Tiny turquoise accent pips around grip collar
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    const pip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), turquoiseMat);
    pip.position.set(Math.cos(a) * 0.045, 0.895, Math.sin(a) * 0.045);
    stylusBody.add(pip);
  }

  // 5. Rear turned brass teardrop finial + eyelet ring (y: 1.18 -> 1.44)
  const finialPts = [
    new THREE.Vector2(0.036, 1.18),
    new THREE.Vector2(0.048, 1.215),
    new THREE.Vector2(0.032, 1.255),
    new THREE.Vector2(0.046, 1.32),
    new THREE.Vector2(0.024, 1.39),
    new THREE.Vector2(0.005, 1.42),
  ];
  const finial = new THREE.Mesh(new THREE.LatheGeometry(finialPts, 24), goldMat);
  finial.castShadow = true;
  stylusBody.add(finial);

  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0045, 10, 20), goldMat);
  eyelet.position.y = 1.435;
  stylusBody.add(eyelet);

  // 6. Anchor node for the hanging crimson silk tassel (always counter-rotated to hang straight DOWN!)
  const tasselAnchor = new THREE.Group();
  tasselAnchor.position.set(0, 1.435, 0);
  stylusBody.add(tasselAnchor);

  const tasselSwing = new THREE.Group();
  tasselAnchor.add(tasselSwing);

  // Braided cord
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 10), silkTasselMat);
  cord.position.y = -0.07;
  tasselSwing.add(cord);

  // Gold-wrapped tassel crown cap
  const tasselCap = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.006, 0.0),
        new THREE.Vector2(0.028, -0.03),
        new THREE.Vector2(0.034, -0.06),
        new THREE.Vector2(0.028, -0.072),
      ],
      18
    ),
    goldMat
  );
  tasselCap.position.y = -0.13;
  tasselSwing.add(tasselCap);

  // Layered crimson silk skirt
  const skirtPts = [
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.038, -0.08),
    new THREE.Vector2(0.048, -0.22),
    new THREE.Vector2(0.056, -0.34),
    new THREE.Vector2(0.046, -0.37),
    new THREE.Vector2(0.0, -0.35),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 20), silkTasselMat);
  skirt.position.y = -0.2;
  tasselSwing.add(skirt);

  // Delicate outer silk strand flutes for tactile richness
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0085, 0.31, 8), i % 2 === 0 ? silkDarkMat : silkTasselMat);
    strand.position.set(Math.cos(a) * 0.036, -0.365, Math.sin(a) * 0.036);
    strand.rotation.z = -Math.cos(a) * 0.08;
    strand.rotation.x = Math.sin(a) * 0.08;
    tasselSwing.add(strand);
  }

  // 7. Soft glowing golden aura sprite locked at exact contact pinpoint (0, 0, 0)
  const tipGlowTex = createGlowTexture('#fffce2', 'rgba(255,204,88,0.92)', 'rgba(255,148,22,0)');
  const tipGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tipGlowTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tipGlow.scale.set(0.24, 0.24, 1);
  pointerGroup.add(tipGlow);

  const { boardWidth: BW, pageWidth: PW, pageStackThickness: PT } = BOOK_DIMS;
  const PAGE_SPINE_INSET = 0.08;
  // IMPORTANT: closedBlock lives inside centerOffset (position.x = +BW/2 when closed),
  // whereas pointerGroup attaches to bookAnchor! Compute fore-edge X in bookAnchor space:
  const FORE_EDGE_X = BW / 2 - (PW + PAGE_SPINE_INSET + 0.008); // +1.04 - 1.968 = -0.928

  let lastFraction = 0.5;
  let lastElapsed = 0;
  let smoothVelZ = 0;

  function setVisible(visible) {
    pointerGroup.visible = Boolean(visible);
  }

  /**
   * Place the stylus pinpoint cleanly on the exact gilded page slice:
   *   z = (fraction - 0.5) * (PT - 0.03)
   * Note: zero crossing in front of cover or open pages!
   */
  function setGlidePose(fraction, blend = 1, elapsed = 0, tapIn = 0) {
    const f = Math.max(0, Math.min(1, fraction));
    const b = Math.max(0, Math.min(1, blend));
    const dt = Math.max(0.001, Math.min(0.1, elapsed - lastElapsed || 0.016));
    const rawVelZ = (f - lastFraction) / dt;
    smoothVelZ += (rawVelZ - smoothVelZ) * Math.min(1, dt * 8);
    lastFraction = f;
    lastElapsed = elapsed;

    // Gentle vertical glide wave along the fore-edge height
    const edgeY = Math.sin(elapsed * 1.45) * 0.14;
    // Persian RTL edge mapping: f=0 (page 3, front cover) is +Z (screen RIGHT); f=1 (page 991, back cover) is -Z (screen LEFT).
    // Moving RIGHT -> LEFT (+Z -> -Z) increases page number; LEFT -> RIGHT decreases it!
    const edgeZ = (0.5 - f) * (PT - 0.03);
    const slideBack = (1 - b) * 0.85;
    const edgeX = FORE_EDGE_X - slideBack + tapIn * 0.038;

    pointerGroup.position.set(edgeX, edgeY, edgeZ);
    // Gentle ergonomic downward angle toward the gilded edge; stays fully left (-X) of cover!
    const tiltZ = -0.24 - (1 - b) * 0.12;
    const yawY = 0.1 + Math.sin(elapsed * 0.9) * 0.02;
    pointerGroup.rotation.set(0, yawY, tiltZ);

    // Keep tassel hanging strictly vertically downward in book space regardless of stylus orientation
    // stylusBody has +PI/2 around Z, pointerGroup has tiltZ around Z -> net Z rotation is PI/2 + tiltZ
    tasselAnchor.rotation.set(0, 0, -(Math.PI / 2 + tiltZ));
    // Gentle pendulum sway driven by glide velocity + calm candlelight breeze (clamped so tassel never touches book)
    const breeze = Math.sin(elapsed * 2.55) * 0.065;
    const lagX = Math.max(-0.22, Math.min(0.22, -smoothVelZ * 0.45));
    tasselSwing.rotation.set(lagX + Math.sin(elapsed * 1.9) * 0.035, 0, breeze);

    pointerGroup.visible = b > 0.01;
    pointerGroup.scale.setScalar(0.76 * (0.88 + b * 0.12));
    tipGlow.material.opacity = b * (0.68 + Math.sin(elapsed * 7.2) * 0.18 + tapIn * 0.35);
    tipGlow.scale.setScalar(0.24 + tapIn * 0.14);
  }

  /**
   * Tuck stylus gracefully off to the outer left side & hide cleanly.
   */
  function setHiddenPose(elapsed = 0) {
    lastElapsed = elapsed;
    tipGlow.material.opacity = 0;
    pointerGroup.visible = false;
  }

  setHiddenPose(0);

  return {
    pointerGroup,
    setVisible,
    setGlidePose,
    setHiddenPose,
  };
}
