import * as THREE from 'three';
import {
  createWoodTextures,
  createTermehTextures,
  createHammeredBrassBump,
  createMinakariPlatterTexture,
  createPomegranateSkinTextures,
  createPomegranateCutTexture,
  createWatermelonRindTextures,
  createWatermelonFleshTexture,
  createCakeSideTexture,
  createCakeTopTexture,
  createGlowTexture,
} from './textures.js';

/** Exact top surface Y of the dark walnut & velvet book cradle (رحل کوتاه / بالشتک مخمل). */
export const TABLE_SUPPORT_Y = 0.14;

/** Top surface Y of the woven Persian Termeh runner resting on the walnut tabletop (y = 0). */
export const RUNNER_TOP_Y = 0.028;

/** Authoritative coordinates of table props so main.js & cameras align with zero overlap. */
export const TABLE_LAYOUT = {
  supportY: TABLE_SUPPORT_Y,
  runnerTopY: RUNNER_TOP_Y,
  tableRadius: 6.55,
  tableCenter: { x: 0, z: -0.18 },
  cradle: { x: 0, y: 0, z: 0.85, topY: TABLE_SUPPORT_Y, width: 2.66, depth: 3.16 },
  watermelonWhole: { x: -3.48, y: RUNNER_TOP_Y + 0.664, z: -1.42 },
  watermelonPlatter: { x: -3.32, y: RUNNER_TOP_Y, z: 1.06, radius: 0.90 },
  ajilBowl: { x: -1.58, y: RUNNER_TOP_Y, z: -1.52, radius: 0.58 },
  yaldaCake: { x: 0.0, y: RUNNER_TOP_Y, z: -2.28, plateRadius: 0.94 },
  teaGlass: { x: 1.46, y: RUNNER_TOP_Y, z: -1.36, saucerRadius: 0.32 },
  sugarDish: { x: 2.04, y: RUNNER_TOP_Y, z: -1.16, radius: 0.19 },
  candlestickLeft: { x: -2.72, y: RUNNER_TOP_Y, z: -0.30, baseRadius: 0.34 },
  candlestickRight: { x: 2.74, y: RUNNER_TOP_Y, z: -0.30, baseRadius: 0.34 },
  pomegranatePlatter: { x: 3.12, y: RUNNER_TOP_Y, z: 1.14, radius: 0.78 },
  pomegranatesWhole: [
    { x: 3.74, z: -0.12, radius: 0.38 },
    { x: 3.48, z: -1.04, radius: 0.32 },
    { x: 2.68, z: -1.86, radius: 0.30 },
  ],
};

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeRoundedRectShape(width, height, radius) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createTeardropFlameGeometry(radius = 0.052, height = 0.19) {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.65, height * 0.14),
    new THREE.Vector2(radius, height * 0.34),
    new THREE.Vector2(radius * 0.84, height * 0.58),
    new THREE.Vector2(radius * 0.44, height * 0.8),
    new THREE.Vector2(0.001, height),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

/**
 * High-craft persistent Shab-e Yalda feast table (سفرهٔ شب یلدا), handcrafted
 * dark walnut & velvet book cradle (رحل کوتاه / بالشتک مخمل), and seamless
 * starry midnight Shiraz sky dome with warm lantern bokeh.
 */
export function buildYaldaTable(scene) {
  const group = new THREE.Group();
  group.name = 'YaldaTable';
  scene.add(group);

  const rng = seededRand(13790930);
  const dummy = new THREE.Object3D();

  // --- Shared procedural textures (existing exports only) ---
  const woodTex = createWoodTextures();
  const termehTex = createTermehTextures();
  const brassBump = createHammeredBrassBump();
  const minakariTex = createMinakariPlatterTexture();
  const pomSkin = createPomegranateSkinTextures();
  const pomCutTex = createPomegranateCutTexture();
  const wmRind = createWatermelonRindTextures();
  const wmFleshTex = createWatermelonFleshTexture();
  const cakeSideTex = createCakeSideTexture();
  const cakeTopTex = createCakeTopTexture();
  const flameGlowTex = createGlowTexture('#fffce6', 'rgba(255,176,62,0.78)', 'rgba(255,88,12,0)');
  const steamTex = createGlowTexture('rgba(255,246,232,0.36)', 'rgba(255,235,212,0.14)', 'rgba(255,235,212,0)');
  const bokehTex = createGlowTexture('#fff0c4', 'rgba(255,192,94,0.46)', 'rgba(255,136,38,0)');

  // --- Shared PBR materials ---
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdfb45e,
    roughness: 0.25,
    metalness: 0.92,
    bumpMap: brassBump,
    bumpScale: 0.0085,
    clearcoat: 0.28,
    clearcoatRoughness: 0.22,
  });
  const smoothBrassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6be6b,
    roughness: 0.18,
    metalness: 0.95,
    clearcoat: 0.32,
  });
  const antiqueBrassMat = new THREE.MeshStandardMaterial({
    color: 0xba8f40,
    roughness: 0.36,
    metalness: 0.88,
    bumpMap: brassBump,
    bumpScale: 0.006,
  });
  const darkWalnutMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b4530,
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.011,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
  const cradleWalnutMat = new THREE.MeshPhysicalMaterial({
    color: 0x523120,
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.42,
    clearcoatRoughness: 0.26,
  });
  const platterMat = new THREE.MeshPhysicalMaterial({
    map: minakariTex,
    roughness: 0.16,
    metalness: 0.06,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  });

  // =========================================================================
  // 1. WALNUT TABLETOP & CARVED BRASS GALLERY RIM (top surface y = 0.000)
  // =========================================================================
  const tR = TABLE_LAYOUT.tableRadius;
  const tCz = TABLE_LAYOUT.tableCenter.z;

  const tabletop = new THREE.Mesh(
    new THREE.CylinderGeometry(tR, tR + 0.18, 0.28, 96),
    darkWalnutMat
  );
  tabletop.position.set(0, -0.14, tCz);
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // Turned lower wooden apron skirt
  const tableApron = new THREE.Mesh(
    new THREE.CylinderGeometry(tR - 0.18, tR - 0.34, 0.34, 72),
    cradleWalnutMat
  );
  tableApron.position.set(0, -0.44, tCz);
  group.add(tableApron);

  // Outer carved brass rim molding + fine recessed inlay ring
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(tR + 0.02, 0.068, 20, 112), smoothBrassMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.set(0, -0.022, tCz);
  group.add(outerRim);

  const rimStep = new THREE.Mesh(new THREE.TorusGeometry(tR - 0.09, 0.026, 12, 112), antiqueBrassMat);
  rimStep.rotation.x = Math.PI / 2;
  rimStep.position.set(0, 0.002, tCz);
  group.add(rimStep);

  const inlayRing = new THREE.Mesh(new THREE.RingGeometry(tR - 0.42, tR - 0.36, 96), smoothBrassMat);
  inlayRing.rotation.x = -Math.PI / 2;
  inlayRing.position.set(0, 0.002, tCz);
  group.add(inlayRing);

  // 28 instanced decorative brass rim studs around the carved tabletop lip
  const studGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const studInst = new THREE.InstancedMesh(studGeo, smoothBrassMat, 28);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * (tR - 0.09), 0.02, tCz + Math.sin(a) * (tR - 0.09));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 0.55, 1);
    dummy.updateMatrix();
    studInst.setMatrixAt(i, dummy.matrix);
  }
  studInst.instanceMatrix.needsUpdate = true;
  group.add(studInst);

  // =========================================================================
  // 2. WOVEN PERSIAN TERMEH RUNNER & SILK GOLD TASSELS (top y = 0.028)
  // =========================================================================
  const runnerW = 8.8;
  const runnerD = 5.65;
  const runnerCz = -0.32;

  const runnerMat = new THREE.MeshPhysicalMaterial({
    map: termehTex.map,
    bumpMap: termehTex.bumpMap,
    bumpScale: 0.009,
    roughness: 0.84,
    metalness: 0.1,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xc99242),
    sheenRoughness: 0.65,
  });
  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(runnerW, RUNNER_TOP_Y, runnerD),
    runnerMat
  );
  runner.position.set(0, RUNNER_TOP_Y / 2, runnerCz);
  runner.receiveShadow = true;
  group.add(runner);

  // Woven gold selvedge piping cords along long front & back edges
  const pipeGeo = new THREE.CylinderGeometry(0.015, 0.015, runnerW + 0.02, 10);
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0xe3ba62, roughness: 0.36, metalness: 0.78 });
  for (const pz of [runnerCz - runnerD / 2, runnerCz + runnerD / 2]) {
    const pipe = new THREE.Mesh(pipeGeo, pipeMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, RUNNER_TOP_Y * 0.62, pz);
    group.add(pipe);
  }

  // Instanced silk gold fringe tassels with knotted brass header beads on both ends
  const tasselCountPerSide = 29;
  const tasselGeo = new THREE.CylinderGeometry(0.012, 0.021, 0.28, 8);
  const tasselKnotGeo = new THREE.SphereGeometry(0.022, 8, 6);
  const tasselMat = new THREE.MeshStandardMaterial({ color: 0xe2b85f, roughness: 0.42, metalness: 0.7 });
  const tasselInst = new THREE.InstancedMesh(tasselGeo, tasselMat, tasselCountPerSide * 2);
  const knotInst = new THREE.InstancedMesh(tasselKnotGeo, smoothBrassMat, tasselCountPerSide * 2);
  let tIdx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < tasselCountPerSide; i++) {
      const z = runnerCz + (i / (tasselCountPerSide - 1) - 0.5) * (runnerD - 0.24);
      dummy.position.set(side * (runnerW / 2 + 0.145), 0.014, z);
      dummy.rotation.set(0, (rng() - 0.5) * 0.08, side * Math.PI / 2);
      dummy.scale.set(1, 0.94 + rng() * 0.14, 1);
      dummy.updateMatrix();
      tasselInst.setMatrixAt(tIdx, dummy.matrix);

      dummy.position.set(side * (runnerW / 2 + 0.012), 0.016, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 0.78, 1);
      dummy.updateMatrix();
      knotInst.setMatrixAt(tIdx, dummy.matrix);
      tIdx++;
    }
  }
  tasselInst.instanceMatrix.needsUpdate = true;
  knotInst.instanceMatrix.needsUpdate = true;
  group.add(tasselInst, knotInst);

  // =========================================================================
  // 3. HANDCRAFTED WALNUT & BRASS-INLAID VELVET BOOK CRADLE (top = 0.140)
  //    Zero upward protrusions above TABLE_SUPPORT_Y so closed AND flat-open
  //    Divan both rest cleanly with zero sinking or collision!
  // =========================================================================
  const cradleGroup = new THREE.Group();
  cradleGroup.name = 'BookCradle';
  cradleGroup.position.set(TABLE_LAYOUT.cradle.x, 0, TABLE_LAYOUT.cradle.z);
  const cW = TABLE_LAYOUT.cradle.width;
  const cD = TABLE_LAYOUT.cradle.depth;

  // 4 low turned brass bun feet seated cleanly on the Termeh runner (y: 0.028 → 0.056)
  const footPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.075, 0),
    new THREE.Vector2(0.115, 0.014),
    new THREE.Vector2(0.095, 0.028),
    new THREE.Vector2(0.01, 0.028),
  ];
  const bunFootGeo = new THREE.LatheGeometry(footPts, 18);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(bunFootGeo, smoothBrassMat);
      foot.position.set(sx * (cW / 2 - 0.18), RUNNER_TOP_Y, sz * (cD / 2 - 0.18));
      foot.castShadow = true;
      cradleGroup.add(foot);
    }
  }

  // Beveled dark walnut base plinth (y: 0.050 → 0.104)
  const plinthShape = makeRoundedRectShape(cW, cD, 0.12);
  const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.006,
    bevelSegments: 3,
  });
  plinthGeo.rotateX(-Math.PI / 2);
  const plinth = new THREE.Mesh(plinthGeo, cradleWalnutMat);
  plinth.position.y = 0.056;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  cradleGroup.add(plinth);

  // Recessed inlaid brass skirt molding ring (y ≈ 0.078)
  const brassBandShape = makeRoundedRectShape(cW + 0.042, cD + 0.042, 0.13);
  const brassBandHole = makeRoundedRectShape(cW - 0.03, cD - 0.03, 0.1);
  brassBandShape.holes.push(brassBandHole);
  const brassBandGeo = new THREE.ExtrudeGeometry(brassBandShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
  });
  brassBandGeo.rotateX(-Math.PI / 2);
  const brassBand = new THREE.Mesh(brassBandGeo, smoothBrassMat);
  brassBand.position.y = 0.072;
  cradleGroup.add(brassBand);

  // Upper beveled walnut frame rim (y: 0.098 → 0.126)
  const upperRimShape = makeRoundedRectShape(cW - 0.05, cD - 0.05, 0.11);
  const upperRimGeo = new THREE.ExtrudeGeometry(upperRimShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.005,
    bevelSegments: 2,
  });
  upperRimGeo.rotateX(-Math.PI / 2);
  const upperRim = new THREE.Mesh(upperRimGeo, smoothBrassMat);
  upperRim.position.y = 0.098;
  upperRim.receiveShadow = true;
  cradleGroup.add(upperRim);

  // Plush crimson-burgundy velvet cushion inset — FLAT resting plane EXACTLY at TABLE_SUPPORT_Y = 0.14
  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b0918,
    roughness: 0.92,
    metalness: 0.03,
    sheen: 0.82,
    sheenColor: new THREE.Color(0xb82e4a),
    sheenRoughness: 0.58,
  });
  const cushionShape = makeRoundedRectShape(cW - 0.15, cD - 0.15, 0.09);
  const cushionGeo = new THREE.ExtrudeGeometry(cushionShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.008,
    bevelSegments: 3,
  });
  cushionGeo.rotateX(-Math.PI / 2);
  // After rotateX(-PI/2), y runs from -bevelThickness (-0.008) to depth + bevelThickness (0.034).
  // Placing at y = TABLE_SUPPORT_Y - 0.034 puts the top surface EXACTLY at TABLE_SUPPORT_Y (0.140)!
  const cushion = new THREE.Mesh(cushionGeo, velvetMat);
  cushion.position.y = TABLE_SUPPORT_Y - 0.034;
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  cradleGroup.add(cushion);

  // Subtle brass corner accent caps flush below top resting surface
  const capShape = new THREE.Shape();
  capShape.moveTo(0, 0);
  capShape.lineTo(0.24, 0);
  capShape.lineTo(0.24, 0.048);
  capShape.lineTo(0.048, 0.048);
  capShape.lineTo(0.048, 0.24);
  capShape.lineTo(0, 0.24);
  capShape.closePath();
  const capGeo = new THREE.ExtrudeGeometry(capShape, { depth: 0.056, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 });
  capGeo.rotateX(-Math.PI / 2);
  // After rotateX(-PI/2), local bracket spans +X and -Z, so orient each corner inward.
  const bx = cW / 2 + 0.016;
  const bz = cD / 2 + 0.016;
  for (const [cx, cz, ry] of [
    [-bx, bz, 0],
    [-bx, -bz, -Math.PI / 2],
    [bx, -bz, Math.PI],
    [bx, bz, Math.PI / 2],
  ]) {
    const cap = new THREE.Mesh(capGeo, antiqueBrassMat);
    cap.rotation.y = ry;
    cap.position.set(cx, 0.056, cz);
    cradleGroup.add(cap);
  }

  // Subtle recessed golden tufting rosettes inside velvet top (flush at 0.140, visible when book lifts!)
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0xd9ad52, roughness: 0.35, metalness: 0.85 });
  const tuftGeo = new THREE.CylinderGeometry(0.022, 0.014, 0.004, 12);
  for (const tx of [-0.56, 0.56]) {
    for (const tz of [-0.72, 0, 0.72]) {
      const tuft = new THREE.Mesh(tuftGeo, tuftMat);
      tuft.position.set(tx, TABLE_SUPPORT_Y - 0.002, tz);
      cradleGroup.add(tuft);
    }
  }
  group.add(cradleGroup);

  // =========================================================================
  // 4. WHOLE 5-LOBED GLOSSY POMEGRANATES & HAMMERED BRASS ARIL PLATTER
  // =========================================================================
  const pomSkinMat = new THREE.MeshPhysicalMaterial({
    map: pomSkin.map,
    bumpMap: pomSkin.bumpMap,
    bumpScale: 0.011,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.82,
    clearcoatRoughness: 0.16,
  });
  const pomCutMat = new THREE.MeshPhysicalMaterial({
    map: pomCutTex,
    roughness: 0.15,
    clearcoat: 0.88,
  });
  const arilMat = new THREE.MeshPhysicalMaterial({
    color: 0xcf0d2c,
    roughness: 0.09,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: 0x3b030c,
    emissiveIntensity: 0.36,
  });
  const arilGeo = new THREE.OctahedronGeometry(0.032, 1);

  const createPomegranate = (radius = 0.35) => {
    const pGroup = new THREE.Group();
    const geo = new THREE.SphereGeometry(radius, 36, 28);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const lobe = 1 + 0.052 * Math.cos(angle * 5) * (1 - Math.abs(y / radius) * 0.62);
      x *= lobe;
      z *= lobe;
      y *= 0.89;
      if (y < -radius * 0.65) y *= 0.9;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, pomSkinMat);
    body.castShadow = true;
    body.receiveShadow = true;
    pGroup.add(body);

    // Flared 6-petal calyx crown (تاج انار)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.125, radius * 0.34, 6), pomSkinMat);
      petal.position.set(Math.cos(a) * radius * 0.105, radius * 0.91, Math.sin(a) * radius * 0.105);
      petal.rotation.z = -Math.cos(a) * 0.48;
      petal.rotation.x = Math.sin(a) * 0.48;
      pGroup.add(petal);
    }
    const stamenCore = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.088, radius * 0.068, radius * 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.9 })
    );
    stamenCore.position.y = radius * 0.86;
    pGroup.add(stamenCore);
    return pGroup;
  };

  TABLE_LAYOUT.pomegranatesWhole.forEach((cfg, idx) => {
    const pom = createPomegranate(cfg.radius);
    pom.position.set(cfg.x, RUNNER_TOP_Y + cfg.radius * 0.86, cfg.z);
    const rots = [
      [0.12, 0.55, -0.08],
      [-0.16, 1.38, 0.14],
      [0.09, -0.68, 0.18],
    ];
    pom.rotation.set(...rots[idx]);
    group.add(pom);
  });

  // Fluted hammered brass platter + tilted halved pomegranate + 112 instanced ruby arils
  const pp = TABLE_LAYOUT.pomegranatePlatter;
  const pomPlatePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.46, 0),
    new THREE.Vector2(0.56, 0.032),
    new THREE.Vector2(0.75, 0.075),
    new THREE.Vector2(0.78, 0.105),
    new THREE.Vector2(0.73, 0.108),
    new THREE.Vector2(0.54, 0.055),
    new THREE.Vector2(0.01, 0.048),
  ];
  const pomPlate = new THREE.Mesh(new THREE.LatheGeometry(pomPlatePts, 48), brassMat);
  pomPlate.position.set(pp.x, pp.y, pp.z);
  pomPlate.castShadow = true;
  pomPlate.receiveShadow = true;
  group.add(pomPlate);

  const halfPom = new THREE.Group();
  const halfShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 32, 20, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    pomSkinMat
  );
  halfShell.castShadow = true;
  halfShell.receiveShadow = true;
  const halfFace = new THREE.Mesh(new THREE.CircleGeometry(0.358, 32), pomCutMat);
  halfFace.rotation.x = -Math.PI / 2;
  halfFace.position.y = 0.018;
  halfPom.add(halfShell, halfFace);

  const arilCount = 112;
  const arilInst = new THREE.InstancedMesh(arilGeo, arilMat, arilCount);
  for (let i = 0; i < arilCount; i++) {
    const a = (i * 2.399963) % (Math.PI * 2);
    const r = Math.sqrt((i + 1) / arilCount) * 0.295;
    dummy.position.set(Math.cos(a) * r, 0.024 + rng() * 0.022, Math.sin(a) * r);
    dummy.rotation.set(rng() * 3.1, rng() * 3.1, rng() * 3.1);
    dummy.scale.set(1.0 + rng() * 0.34, 0.78, 0.85 + rng() * 0.3);
    dummy.updateMatrix();
    arilInst.setMatrixAt(i, dummy.matrix);
  }
  arilInst.instanceMatrix.needsUpdate = true;
  halfPom.add(arilInst);
  halfPom.position.set(pp.x - 0.02, pp.y + 0.32, pp.z - 0.02);
  halfPom.rotation.set(0.46, -0.56, 0.14);
  halfPom.updateMatrixWorld(true);
  const halfMinY = new THREE.Box3().setFromObject(halfPom).min.y;
  halfPom.position.y += (pp.y + 0.049) - halfMinY;
  group.add(halfPom);

  // 14 scattered glistening ruby arils resting cleanly on the brass platter surface
  const looseArils = new THREE.InstancedMesh(arilGeo, arilMat, 14);
  const looseOffsets = [
    [-0.36, 0.22], [-0.28, 0.38], [0.34, 0.28], [0.22, 0.44],
    [-0.14, 0.48], [0.42, -0.06], [0.36, 0.12], [-0.42, -0.08],
    [0.08, 0.49], [-0.22, 0.28], [0.18, 0.36], [0.46, 0.16],
    [-0.32, 0.06], [0.28, -0.26],
  ];
  looseOffsets.forEach(([ox, oz], i) => {
    dummy.position.set(pp.x + ox, pp.y + 0.072, pp.z + oz);
    dummy.rotation.set(rng() * 2, rng() * 3, rng() * 2);
    dummy.scale.set(1.18, 0.78, 0.92);
    dummy.updateMatrix();
    looseArils.setMatrixAt(i, dummy.matrix);
  });
  looseArils.instanceMatrix.needsUpdate = true;
  group.add(looseArils);

  // =========================================================================
  // 5. WHOLE RIBBED STRIPED WATERMELON + MINA-KARI PLATTER & 3 JUICY WEDGES
  // =========================================================================
  const wmMat = new THREE.MeshPhysicalMaterial({
    map: wmRind.map,
    bumpMap: wmRind.bumpMap,
    bumpScale: 0.011,
    roughness: 0.26,
    clearcoat: 0.56,
    clearcoatRoughness: 0.22,
  });
  const wmGeo = new THREE.SphereGeometry(0.74, 48, 34);
  const wmPos = wmGeo.attributes.position;
  for (let i = 0; i < wmPos.count; i++) {
    const x = wmPos.getX(i);
    const y = wmPos.getY(i);
    const z = wmPos.getZ(i);
    const a = Math.atan2(z, x);
    const rib = 1 + 0.017 * Math.cos(a * 12);
    wmPos.setXYZ(i, x * rib * 1.15, y * 0.9, z * rib * 0.95);
  }
  wmGeo.computeVertexNormals();
  const watermelon = new THREE.Mesh(wmGeo, wmMat);
  const wmPosLayout = TABLE_LAYOUT.watermelonWhole;
  watermelon.position.set(wmPosLayout.x, wmPosLayout.y, wmPosLayout.z);
  watermelon.rotation.set(0.08, 0.52, -0.06);
  watermelon.castShadow = true;
  watermelon.receiveShadow = true;
  group.add(watermelon);

  // Curved dry stem curling out of the watermelon crown
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.63, 0),
    new THREE.Vector3(0.03, 0.71, -0.02),
    new THREE.Vector3(0.11, 0.76, 0.05),
    new THREE.Vector3(0.15, 0.72, 0.11),
  ]);
  const wmStem = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 12, 0.024, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x4a3b1e, roughness: 0.85 })
  );
  watermelon.add(wmStem);

  // Painted Persian Mina-kari ceramic platter (cobalt glazed lathe rim + undistorted circular enamel disc)
  const ceramicRimMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f3b72,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });
  const wp = TABLE_LAYOUT.watermelonPlatter;
  const wpPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.62, 0),
    new THREE.Vector2(0.72, 0.045),
    new THREE.Vector2(0.88, 0.095),
    new THREE.Vector2(0.91, 0.12),
    new THREE.Vector2(0.85, 0.122),
    new THREE.Vector2(0.68, 0.065),
    new THREE.Vector2(0.01, 0.055),
  ];
  const wmPlatter = new THREE.Mesh(new THREE.LatheGeometry(wpPts, 52), ceramicRimMat);
  wmPlatter.position.set(wp.x, wp.y, wp.z);
  wmPlatter.castShadow = true;
  wmPlatter.receiveShadow = true;
  group.add(wmPlatter);

  // Undistorted radial Mina-kari enamel surface seated cleanly inside the raised lip
  const wmDiscGeo = new THREE.CircleGeometry(0.81, 52);
  wmDiscGeo.rotateX(-Math.PI / 2);
  const wdp = wmDiscGeo.attributes.position;
  for (let i = 0; i < wdp.count; i++) {
    const r = Math.hypot(wdp.getX(i), wdp.getZ(i));
    wdp.setY(i, Math.pow(r / 0.81, 2.4) * 0.05);
  }
  wmDiscGeo.computeVertexNormals();
  const wmDisc = new THREE.Mesh(wmDiscGeo, platterMat);
  wmDisc.position.set(wp.x, wp.y + 0.061, wp.z);
  wmDisc.receiveShadow = true;
  group.add(wmDisc);

  // Brass rim ring hugging the Mina-kari ceramic lip
  const wmPlatterRim = new THREE.Mesh(new THREE.TorusGeometry(0.885, 0.014, 10, 56), smoothBrassMat);
  wmPlatterRim.rotation.x = Math.PI / 2;
  wmPlatterRim.position.set(wp.x, wp.y + 0.118, wp.z);
  group.add(wmPlatterRim);

  // 3 multi-layer juicy watermelon wedges with white pith band & 3D black seeds on both faces
  const wmFleshMat = new THREE.MeshPhysicalMaterial({
    map: wmFleshTex,
    roughness: 0.2,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });
  const wmPithMat = new THREE.MeshStandardMaterial({ color: 0xecf0d8, roughness: 0.56 });
  const seedMat = new THREE.MeshPhysicalMaterial({ color: 0x160a06, roughness: 0.18, clearcoat: 0.75 });
  const seedGeo = new THREE.SphereGeometry(0.021, 8, 6);

  const createWatermelonSlice = () => {
    const slice = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.43);
    shape.lineTo(-0.39, -0.17);
    shape.quadraticCurveTo(0, -0.34, 0.39, -0.17);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      bevelSegments: 2,
    });
    const flesh = new THREE.Mesh(geo, [wmFleshMat, wmPithMat]);
    flesh.castShadow = true;
    flesh.receiveShadow = true;
    slice.add(flesh);

    // Cream-white inner pith arc + dark green striped outer rind arc
    const pithArc = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.036, 10, 24, 1.38), wmPithMat);
    pithArc.position.set(0, 0.17, 0.07);
    pithArc.rotation.z = -Math.PI / 2 - 0.69;
    slice.add(pithArc);

    const rindArc = new THREE.Mesh(new THREE.TorusGeometry(0.488, 0.052, 10, 24, 1.38), wmMat);
    rindArc.position.set(0, 0.17, 0.07);
    rindArc.rotation.z = -Math.PI / 2 - 0.69;
    rindArc.castShadow = true;
    slice.add(rindArc);

    // 3D black teardrop seeds embedded on both faces
    const seedCoords = [
      [-0.14, 0.08], [0.14, 0.08], [0, 0.19], [-0.21, -0.05], [0.21, -0.05], [0, -0.08],
    ];
    seedCoords.forEach(([sx, sy]) => {
      for (const faceZ of [0.153, -0.013]) {
        const sd = new THREE.Mesh(seedGeo, seedMat);
        sd.scale.set(0.82, 1.35, 0.45);
        sd.position.set(sx, sy, faceZ);
        slice.add(sd);
      }
    });
    return slice;
  };

  // Auto-seat each wedge cleanly onto the Mina-kari platter surface (zero sinking/floating)
  [
    { ox: -0.22, oz: -0.16, rx: -0.62, ry: 0.42, rz: 0.18, seatOffset: 0.068 },
    { ox: 0.25, oz: 0.06, rx: -0.82, ry: -0.34, rz: -0.14, seatOffset: 0.068 },
    { ox: -0.04, oz: 0.29, rx: -1.18, ry: 0.85, rz: 0.16, seatOffset: 0.072 },
  ].forEach((cfg) => {
    const sl = createWatermelonSlice();
    sl.position.set(wp.x + cfg.ox, wp.y + 0.45, wp.z + cfg.oz);
    sl.rotation.set(cfg.rx, cfg.ry, cfg.rz);
    sl.updateMatrixWorld(true);
    const minY = new THREE.Box3().setFromObject(sl).min.y;
    sl.position.y += (wp.y + cfg.seatOffset) - minY;
    group.add(sl);
  });

  // =========================================================================
  // 6. TALL ARTISAN YALDA CAKE ON FLUTED BRASS PEDESTAL (center-back hero)
  // =========================================================================
  const ck = TABLE_LAYOUT.yaldaCake;
  const cakeStand = new THREE.Group();
  cakeStand.position.set(ck.x, ck.y, ck.z);

  const standPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.62, 0),
    new THREE.Vector2(0.56, 0.065),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.14, 0.26),
    new THREE.Vector2(0.20, 0.38),
    new THREE.Vector2(0.125, 0.48),
    new THREE.Vector2(0.34, 0.56),
    new THREE.Vector2(0.92, 0.60),
    new THREE.Vector2(0.96, 0.645),
    new THREE.Vector2(0.90, 0.65),
    new THREE.Vector2(0.01, 0.61),
  ];
  const standMesh = new THREE.Mesh(new THREE.LatheGeometry(standPts, 48), brassMat);
  standMesh.castShadow = true;
  standMesh.receiveShadow = true;
  cakeStand.add(standMesh);

  // Scalloped pearl brass beads ringing pedestal plate rim
  const beadGeo = new THREE.SphereGeometry(0.025, 8, 6);
  const beadInst = new THREE.InstancedMesh(beadGeo, smoothBrassMat, 32);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.94, 0.625, Math.sin(a) * 0.94);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    beadInst.setMatrixAt(i, dummy.matrix);
  }
  beadInst.instanceMatrix.needsUpdate = true;
  cakeStand.add(beadInst);

  const cakeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.775, 0.72, 48),
    [
      new THREE.MeshStandardMaterial({ map: cakeSideTex, roughness: 0.5 }),
      new THREE.MeshPhysicalMaterial({ map: cakeTopTex, roughness: 0.22, clearcoat: 0.74 }),
      new THREE.MeshStandardMaterial({ map: cakeSideTex, roughness: 0.52 }),
    ]
  );
  cakeBody.position.y = 0.99;
  cakeBody.castShadow = true;
  cakeBody.receiveShadow = true;
  cakeStand.add(cakeBody);

  // Instanced buttercream piped rosettes ringing cake top & base (36 rosettes)
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff6e4, roughness: 0.58 });
  const rosetteGeo = new THREE.ConeGeometry(0.076, 0.115, 9);
  const rosettes = new THREE.InstancedMesh(rosetteGeo, creamMat, 36);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.68, 1.39, Math.sin(a) * 0.68);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 0.96, 1);
    dummy.updateMatrix();
    rosettes.setMatrixAt(i, dummy.matrix);

    dummy.position.set(Math.cos(a) * 0.79, 0.67, Math.sin(a) * 0.79);
    dummy.scale.set(0.84, 0.76, 0.84);
    dummy.updateMatrix();
    rosettes.setMatrixAt(i + 18, dummy.matrix);
  }
  rosettes.instanceMatrix.needsUpdate = true;
  cakeStand.add(rosettes);

  // Instanced glossy 3D pomegranate glaze drips (22 drips)
  const glazeMat = new THREE.MeshPhysicalMaterial({ color: 0x990e24, roughness: 0.1, clearcoat: 1.0 });
  const dripGeo = new THREE.CapsuleGeometry(0.025, 0.085, 6, 10);
  const drips = new THREE.InstancedMesh(dripGeo, glazeMat, 22);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.12;
    const dLen = 0.65 + (i % 4) * 0.42;
    dummy.position.set(Math.cos(a) * 0.758, 1.29 - dLen * 0.042, Math.sin(a) * 0.758);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, dLen, 0.72);
    dummy.updateMatrix();
    drips.setMatrixAt(i, dummy.matrix);
  }
  drips.instanceMatrix.needsUpdate = true;
  cakeStand.add(drips);

  // Lush crown of 3D ruby arils + curved mint leaves
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2b6e28, roughness: 0.42, side: THREE.DoubleSide });
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.08, 0.09, 0, 0.23);
  leafShape.quadraticCurveTo(-0.08, 0.09, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 6);
  // Subtle upward curl along leaf tip
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const ly = lPos.getY(i);
    const lx = lPos.getX(i);
    lPos.setZ(i, Math.pow(ly / 0.23, 2) * 0.055 + Math.abs(lx) * 0.18);
  }
  leafGeo.computeVertexNormals();

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const berry = new THREE.Mesh(arilGeo, arilMat);
    berry.position.set(Math.cos(a) * 0.24, 1.37, Math.sin(a) * 0.24);
    berry.scale.setScalar(1.55);
    cakeStand.add(berry);

    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(a + 0.26) * 0.26, 1.36, Math.sin(a + 0.26) * 0.26);
    leaf.rotation.set(-Math.PI / 2 + 0.25, 0, -a - 0.26);
    cakeStand.add(leaf);
  }

  // Tall beeswax golden taper candle on cake
  const cakeCandleHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.085, 0.04, 18), smoothBrassMat);
  cakeCandleHolder.position.y = 1.365;
  cakeStand.add(cakeCandleHolder);

  const cakeCandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.029, 0.035, 0.54, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4dc98, roughness: 0.36, metalness: 0.2 })
  );
  cakeCandle.position.y = 1.65;
  cakeCandle.castShadow = true;
  cakeStand.add(cakeCandle);
  group.add(cakeStand);

  // =========================================================================
  // 7. HAMMERED BRASS AJIL BOWL (InstancedMesh nuts — 5 clean draw calls!)
  // =========================================================================
  const aj = TABLE_LAYOUT.ajilBowl;
  const ajilBowl = new THREE.Group();
  ajilBowl.position.set(aj.x, aj.y, aj.z);

  const bowlPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.36, 0.045),
    new THREE.Vector2(0.50, 0.17),
    new THREE.Vector2(0.58, 0.35),
    new THREE.Vector2(0.60, 0.385),
    new THREE.Vector2(0.54, 0.385),
    new THREE.Vector2(0.43, 0.17),
    new THREE.Vector2(0.01, 0.08),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 44), brassMat);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  ajilBowl.add(bowl);

  const nutGeo = new THREE.SphereGeometry(0.068, 12, 10);
  const nutTypes = [
    { color: 0xe0d2b2, rough: 0.54, clear: 0.12, sx: 1.38, sy: 0.72, sz: 0.86, count: 14 }, // pistachio shell
    { color: 0x6f9134, rough: 0.42, clear: 0.18, sx: 1.15, sy: 0.65, sz: 0.78, count: 12 }, // emerald kernel
    { color: 0xa26932, rough: 0.48, clear: 0.1, sx: 1.56, sy: 0.55, sz: 0.72, count: 12 },  // toasted almond
    { color: 0x6b3818, rough: 0.62, clear: 0.08, sx: 1.25, sy: 0.82, sz: 1.05, count: 10 }, // walnut half
    { color: 0x820c21, rough: 0.2, clear: 0.78, sx: 0.85, sy: 0.62, sz: 0.85, count: 12 },  // ruby barberry
  ];
  const totalNuts = nutTypes.reduce((sum, n) => sum + n.count, 0);
  let placed = 0;
  nutTypes.forEach((def) => {
    const inst = new THREE.InstancedMesh(
      nutGeo,
      new THREE.MeshPhysicalMaterial({ color: def.color, roughness: def.rough, clearcoat: def.clear }),
      def.count
    );
    for (let j = 0; j < def.count; j++) {
      const i = placed++;
      const a = (i * 2.399963) % (Math.PI * 2);
      const r = Math.sqrt((i + 0.5) / totalNuts) * 0.43;
      dummy.position.set(Math.cos(a) * r, 0.275 + (1 - r / 0.47) * 0.145, Math.sin(a) * r);
      dummy.rotation.set(i * 0.55, i * 0.92, i * 0.34);
      dummy.scale.set(def.sx, def.sy, def.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(j, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    ajilBowl.add(inst);
  });
  group.add(ajilBowl);

  // =========================================================================
  // 8. CRYSTAL ESTEKAN TEA GLASS + MINA-KARI SAUCER + BRASS SUGAR CUBES DISH
  //    Clearly visible in the open pocket between cake & right candlestick!
  // =========================================================================
  const tg = TABLE_LAYOUT.teaGlass;
  const sd = TABLE_LAYOUT.sugarDish;
  const teaGroup = new THREE.Group();
  teaGroup.position.set(tg.x, tg.y, tg.z);

  const saucerPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.24, 0.025),
    new THREE.Vector2(0.32, 0.056),
    new THREE.Vector2(0.31, 0.064),
    new THREE.Vector2(0.20, 0.028),
    new THREE.Vector2(0.01, 0.025),
  ];
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 36), ceramicRimMat);
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  const saucerDiscGeo = new THREE.CircleGeometry(0.285, 36);
  saucerDiscGeo.rotateX(-Math.PI / 2);
  const sdp = saucerDiscGeo.attributes.position;
  for (let i = 0; i < sdp.count; i++) {
    const r = Math.hypot(sdp.getX(i), sdp.getZ(i));
    sdp.setY(i, Math.pow(r / 0.285, 2.2) * 0.026);
  }
  saucerDiscGeo.computeVertexNormals();
  const saucerDisc = new THREE.Mesh(saucerDiscGeo, platterMat);
  saucerDisc.position.y = 0.03;
  saucerDisc.receiveShadow = true;
  const saucerRim = new THREE.Mesh(new THREE.TorusGeometry(0.314, 0.011, 10, 40), smoothBrassMat);
  saucerRim.rotation.x = Math.PI / 2;
  saucerRim.position.y = 0.062;

  // Delicate brass teaspoon resting cleanly across the outer saucer rim (outside glass base)
  const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.28, 8), smoothBrassMat);
  spoonHandle.rotation.z = Math.PI / 2;
  spoonHandle.rotation.y = 0.72;
  spoonHandle.position.set(-0.27, 0.072, 0.21);
  const spoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), smoothBrassMat);
  spoonBowl.scale.set(1.32, 0.25, 0.85);
  spoonBowl.position.set(-0.18, 0.064, 0.14);
  spoonBowl.rotation.y = 0.72;

  // Waist-pinched Persian Estekan crystal glass
  const glassPts = [
    new THREE.Vector2(0.01, 0.035),
    new THREE.Vector2(0.115, 0.035),
    new THREE.Vector2(0.128, 0.16),
    new THREE.Vector2(0.092, 0.28),
    new THREE.Vector2(0.145, 0.47),
  ];
  const glass = new THREE.Mesh(
    new THREE.LatheGeometry(glassPts, 36),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      metalness: 0.06,
      transparent: true,
      opacity: 0.26,
      ior: 1.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const teaRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.009, 8, 36), smoothBrassMat);
  teaRim.rotation.x = Math.PI / 2;
  teaRim.position.y = 0.47;
  const teaWaistBand = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.006, 8, 32), smoothBrassMat);
  teaWaistBand.rotation.x = Math.PI / 2;
  teaWaistBand.position.y = 0.28;

  const teaLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.104, 0.29, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x8f1c09,
      roughness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
      emissive: 0x3b0802,
      emissiveIntensity: 0.32,
    })
  );
  teaLiquid.position.y = 0.215;
  teaGroup.add(saucer, saucerDisc, saucerRim, spoonHandle, spoonBowl, teaLiquid, glass, teaWaistBand, teaRim);
  group.add(teaGroup);

  // Adjacent brass dish with 3 crystalline sugar cubes (قند)
  const qandGroup = new THREE.Group();
  qandGroup.position.set(sd.x, sd.y, sd.z);
  const qandPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.13, 0),
    new THREE.Vector2(0.19, 0.036),
    new THREE.Vector2(0.18, 0.042),
    new THREE.Vector2(0.11, 0.018),
    new THREE.Vector2(0.01, 0.018),
  ];
  const qandDish = new THREE.Mesh(new THREE.LatheGeometry(qandPts, 28), brassMat);
  qandDish.castShadow = true;
  qandDish.receiveShadow = true;
  qandGroup.add(qandDish);

  const sugarMat = new THREE.MeshPhysicalMaterial({
    color: 0xfcf6ea,
    roughness: 0.62,
    clearcoat: 0.22,
    clearcoatRoughness: 0.48,
  });
  const sugarGeo = new THREE.BoxGeometry(0.072, 0.062, 0.072);
  [
    [-0.042, 0.052, -0.025, 0.22],
    [0.045, 0.052, 0.028, -0.35],
    [0.002, 0.112, 0.002, 0.64],
  ].forEach(([qx, qy, qz, qr]) => {
    const cube = new THREE.Mesh(sugarGeo, sugarMat);
    cube.position.set(qx, qy, qz);
    cube.rotation.y = qr;
    cube.castShadow = true;
    qandGroup.add(cube);
  });
  group.add(qandGroup);

  // Gentle rising steam curls from the hot Persian tea
  const steamSprites = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0.24, depthWrite: false })
    );
    sp.position.set(tg.x, tg.y + 0.52 + i * 0.14, tg.z);
    sp.scale.set(0.24, 0.34, 1);
    sp.userData = { phase: i * 1.07, baseX: tg.x, baseZ: tg.z, baseY: tg.y + 0.5 };
    steamSprites.push(sp);
    group.add(sp);
  }

  // =========================================================================
  // 9. TWO ORNATE BRASS LALEH CANDLESTICKS + LAYERED HDR TEARDROP FLAMES
  // =========================================================================
  const candles = [];
  const waxMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7ebd2,
    roughness: 0.44,
    clearcoat: 0.14,
  });
  const flameOuterGeo = createTeardropFlameGeometry(0.052, 0.195);
  const flameCoreGeo = createTeardropFlameGeometry(0.028, 0.125);
  // Subtle HDR boost (> 1.2) so ONLY candle flames trigger UnrealBloomPass!
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.75, 1.02, 0.32),
    toneMapped: false,
    transparent: true,
    opacity: 0.9,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.15, 1.78, 1.05),
    toneMapped: false,
  });
  const lalehGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffefd4,
    roughness: 0.06,
    transparent: true,
    opacity: 0.19,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const addCandlestick = (cfg, height = 1.22, lightIntensity = 7.0, distance = 11.5) => {
    const holder = new THREE.Group();
    holder.position.set(cfg.x, cfg.y, cfg.z);

    const hPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.34, 0),
      new THREE.Vector2(0.31, 0.055),
      new THREE.Vector2(0.24, 0.115),
      new THREE.Vector2(0.105, 0.25),
      new THREE.Vector2(0.175, 0.42),
      new THREE.Vector2(0.095, 0.56),
      new THREE.Vector2(0.12, height * 0.62),
      new THREE.Vector2(0.082, height * 0.7),
      new THREE.Vector2(0.215, height * 0.8),
      new THREE.Vector2(0.23, height * 0.84),
      new THREE.Vector2(0.135, height * 0.86),
    ];
    const base = new THREE.Mesh(new THREE.LatheGeometry(hPts, 36), brassMat);
    base.castShadow = true;
    base.receiveShadow = true;
    holder.add(base);

    const taperBottomY = height * 0.86;
    const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.078, 0.54, 18), waxMat);
    taper.position.y = taperBottomY + 0.27;
    taper.castShadow = true;
    holder.add(taper);

    // Sculpted melted wax drips down the taper shoulder
    for (let d = 0; d < 4; d++) {
      const a = d * 1.65 + cfg.x * 0.5;
      const len = 0.09 + (d % 2) * 0.09;
      const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, len, 4, 8), waxMat);
      drip.position.set(Math.cos(a) * 0.068, taperBottomY + 0.51 - len * 0.52, Math.sin(a) * 0.068);
      holder.add(drip);
    }

    // Tulip glass hurricane shade (شیشهٔ لاله) with delicate brass rim rings
    const lalehPts = [
      new THREE.Vector2(0.126, height * 0.85),
      new THREE.Vector2(0.228, height * 0.85 + 0.27),
      new THREE.Vector2(0.216, height * 0.85 + 0.58),
      new THREE.Vector2(0.158, height * 0.85 + 0.8),
      new THREE.Vector2(0.194, height * 0.85 + 0.96),
    ];
    holder.add(new THREE.Mesh(new THREE.LatheGeometry(lalehPts, 30), lalehGlassMat));

    const lalehCollar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.012, 8, 28), smoothBrassMat);
    lalehCollar.rotation.x = Math.PI / 2;
    lalehCollar.position.y = height * 0.855;
    holder.add(lalehCollar);

    const lalehTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.008, 8, 28), smoothBrassMat);
    lalehTopRing.rotation.x = Math.PI / 2;
    lalehTopRing.position.y = height * 0.85 + 0.96;
    holder.add(lalehTopRing);

    // Tiny charred wick + layered teardrop flame + delicate additive halo + flickering warm point light
    const wick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.007, 0.032, 6),
      new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.95 })
    );
    wick.position.y = taperBottomY + 0.55;
    holder.add(wick);

    const flameY = taperBottomY + 0.56;
    const flameGroup = new THREE.Group();
    flameGroup.position.y = flameY;
    const fOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    const fCore = new THREE.Mesh(flameCoreGeo, flameCoreMat);
    fCore.position.y = 0.018;
    flameGroup.add(fOuter, fCore);
    holder.add(flameGroup);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flameGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.position.y = flameY + 0.09;
    glow.scale.set(0.76, 0.92, 1);
    holder.add(glow);

    const light = new THREE.PointLight(0xffb156, lightIntensity, distance, 1.48);
    light.position.y = flameY + 0.16;
    holder.add(light);

    group.add(holder);
    candles.push({ flame: flameGroup, glow, light, baseIntensity: lightIntensity, phase: cfg.x * 2.1 + cfg.z * 1.3 });
  };

  addCandlestick(TABLE_LAYOUT.candlestickLeft, 1.2, 6.8, 11.2);
  addCandlestick(TABLE_LAYOUT.candlestickRight, 1.28, 7.1, 11.6);

  // Cake candle wick & flame
  const cakeWick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.005, 0.025, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.95 })
  );
  cakeWick.position.set(ck.x, ck.y + 1.93, ck.z);
  group.add(cakeWick);

  const cakeFlameGroup = new THREE.Group();
  cakeFlameGroup.position.set(ck.x, ck.y + 1.94, ck.z);
  const cfOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
  cfOuter.scale.setScalar(0.68);
  const cfCore = new THREE.Mesh(flameCoreGeo, flameCoreMat);
  cfCore.scale.setScalar(0.68);
  cfCore.position.y = 0.012;
  cakeFlameGroup.add(cfOuter, cfCore);
  group.add(cakeFlameGroup);

  const cakeGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: flameGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  cakeGlow.position.set(ck.x, ck.y + 1.98, ck.z);
  cakeGlow.scale.set(0.52, 0.64, 1);
  group.add(cakeGlow);

  const cakeLight = new THREE.PointLight(0xffad4f, 4.0, 8.2, 1.48);
  cakeLight.position.set(ck.x, ck.y + 2.08, ck.z);
  group.add(cakeLight);
  candles.push({ flame: cakeFlameGroup, glow: cakeGlow, light: cakeLight, baseIntensity: 4.0, phase: 4.1 });

  // =========================================================================
  // 10. SCATTERED CURVED DAMASK ROSE PETALS (1 InstancedMesh draw call)
  // =========================================================================
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, -0.055);
  petalShape.quadraticCurveTo(0.068, -0.02, 0.058, 0.045);
  petalShape.quadraticCurveTo(0, 0.082, -0.058, 0.045);
  petalShape.quadraticCurveTo(-0.068, -0.02, 0, -0.055);
  const petalGeo = new THREE.ShapeGeometry(petalShape, 5);
  const pPos = petalGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    pPos.setZ(i, (px * px + py * py) * 3.8);
  }
  petalGeo.computeVertexNormals();
  const petalMat = new THREE.MeshStandardMaterial({ color: 0x9b1b3c, roughness: 0.68, side: THREE.DoubleSide });
  const petalCoords = [
    [-1.78, 1.72], [-1.96, 1.92], [1.74, 1.76], [2.04, 1.96],
    [-2.08, 0.56], [2.12, 0.52], [-1.98, -0.78], [1.14, -1.04],
    [1.36, -0.84], [-0.98, -1.02], [-0.46, -0.96], [2.42, -0.92],
    [-2.32, -1.16], [0.88, -1.62], [-0.92, -2.02], [1.28, -2.24],
    [0.08, 2.52], [-0.82, 2.48],
  ];
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCoords.length);
  petalCoords.forEach(([px, pz], idx) => {
    dummy.position.set(px, RUNNER_TOP_Y + 0.008, pz);
    dummy.rotation.set(-Math.PI / 2 + Math.sin(idx) * 0.08, 0, idx * 1.18);
    dummy.scale.set(1.05 + rng() * 0.25, 0.92 + rng() * 0.2, 1);
    dummy.updateMatrix();
    petalInst.setMatrixAt(idx, dummy.matrix);
  });
  petalInst.instanceMatrix.needsUpdate = true;
  group.add(petalInst);

  // =========================================================================
  // 11. SEAMLESS STARRY MIDNIGHT SKY DOME + LANTERN BOKEH + GOLDEN DUST MOTES
  //     Zero hard rectangular backdrop edges from any camera angle!
  // =========================================================================
  const skyDomeGeo = new THREE.SphereGeometry(28, 48, 32);
  const skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x091026) },
      uMid: { value: new THREE.Color(0x161938) },
      uHorizon: { value: new THREE.Color(0x1b0912) },
      uGlow: { value: new THREE.Color(0x3a1c28) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -0.25, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(-0.08, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.24, 0.88, h));
        float dh = h - 0.04;
        float warmArc = exp(-(dh * dh) * 26.0) * max(0.0, -vDir.z);
        col = mix(col, uGlow, warmArc * 0.42);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
  group.add(skyDome);

  // Subtle distant twinkling Shiraz stars in the upper hemisphere
  const starCount = 180;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = 0.22 + rng() * 1.1; // upper sky arc
    const r = 24.5;
    starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsMat = new THREE.PointsMaterial({
    size: 0.14,
    map: flameGlowTex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: 0xdce8ff,
  });
  group.add(new THREE.Points(starGeo, starsMat));

  // Delicate warm fairy lantern bokeh arranged in a gentle distant arc
  const bokehGroup = new THREE.Group();
  [
    [-5.6, 3.6, -6.2, 1.25], [-3.1, 4.5, -7.2, 0.96], [-0.4, 4.1, -7.8, 1.38],
    [2.5, 4.4, -7.0, 0.95], [5.4, 3.5, -6.1, 1.22], [1.1, 2.5, -6.4, 0.84],
    [-4.1, 2.2, -5.8, 0.84], [4.0, 2.1, -5.9, 0.86],
    [-1.6, 2.9, -6.8, 0.65], [3.3, 3.0, -6.9, 0.62],
  ].forEach(([bx, by, bz, sc], i) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: bokehTex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    s.position.set(bx, by, bz);
    s.scale.set(sc, sc, 1);
    s.userData = { phase: i * 0.92, baseScale: sc, baseY: by };
    bokehGroup.add(s);
  });
  group.add(bokehGroup);

  // Drifting golden dust motes rising gently through the warm candlelight
  const moteCount = 140;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rng() - 0.5) * 10.4;
    motePos[i * 3 + 1] = 0.25 + rng() * 5.6;
    motePos[i * 3 + 2] = -4.6 + rng() * 7.2;
    motePhase[i] = rng() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      size: 0.068,
      map: flameGlowTex,
      transparent: true,
      opacity: 0.64,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: 0xffd78c,
    })
  );
  group.add(motes);

  // =========================================================================
  // ANIMATION UPDATE LOOP
  // =========================================================================
  function update(elapsed, dt = 0.016) {
    const step = Math.min(0.05, Math.max(0.001, dt));
    for (const c of candles) {
      const f1 = Math.sin(elapsed * 7.1 + c.phase);
      const f2 = Math.sin(elapsed * 13.4 + c.phase * 1.9);
      const flicker = 1 + f1 * 0.075 + f2 * 0.048;
      c.light.intensity = c.baseIntensity * flicker;
      c.flame.scale.set(1 + f2 * 0.055, 0.94 + f1 * 0.13, 1 + f2 * 0.055);
      c.flame.rotation.z = f1 * 0.065;
      c.glow.material.opacity = 0.68 + f1 * 0.12;
    }

    for (const sp of steamSprites) {
      const life = (elapsed * 0.25 + sp.userData.phase) % 1;
      sp.position.y = sp.userData.baseY + life * 0.92;
      sp.position.x = sp.userData.baseX + Math.sin(elapsed * 1.35 + sp.userData.phase * 3) * 0.068 * life;
      sp.material.opacity = Math.sin(life * Math.PI) * 0.24;
      const sc = 0.2 + life * 0.36;
      sp.scale.set(sc, sc * 1.25, 1);
    }

    for (const b of bokehGroup.children) {
      b.position.y = b.userData.baseY + Math.sin(elapsed * 0.52 + b.userData.phase) * 0.11;
      const pulse = 0.92 + Math.sin(elapsed * 1.05 + b.userData.phase) * 0.09;
      b.scale.set(b.userData.baseScale * pulse, b.userData.baseScale * pulse, 1);
    }

    starsMat.opacity = 0.62 + Math.sin(elapsed * 0.75) * 0.12;

    const posAttr = moteGeo.getAttribute('position');
    for (let i = 0; i < moteCount; i++) {
      let y = posAttr.getY(i) + 0.12 * step;
      if (y > 6.0) y = 0.25;
      const x = posAttr.getX(i) + Math.sin(elapsed * 0.48 + motePhase[i]) * 0.065 * step;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
  }

  return { group, update, supportY: TABLE_SUPPORT_Y, layout: TABLE_LAYOUT };
}
