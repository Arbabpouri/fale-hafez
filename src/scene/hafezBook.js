import * as THREE from 'three';
import {
  createBookCoverTextures,
  createPageEdgeTexture,
  createBlankPageTexture,
  renderUnifiedGhazalPageCanvas,
  renderMeaningPageCanvas,
  createGlowTexture,
  loadImage,
} from './textures.js';

export const BOOK_DIMS = {
  boardWidth: 2.08,
  boardHeight: 2.82,
  pageWidth: 1.88,
  pageHeight: 2.58,
  coverThickness: 0.048,
  pageStackThickness: 0.34,
  totalClosedHalfThickness: 0.34 / 2 + 0.048, // 0.218
  // Compatibility aliases for consumers reading width/height
  width: 2.08,
  height: 2.82,
};

const PAGE_SPINE_INSET = 0.08;
const PAGE_CENTER_X = -(BOOK_DIMS.pageWidth / 2 + PAGE_SPINE_INSET); // -1.02 (fore-edge overhang = 0.12)

/**
 * Create a curved single-page plane with smooth parabolic arch along u (spine -> fore-edge).
 */
function createCurvedPageGeometry(width, height, archHeight = 0.068, flipSide = 1, segX = 32, segY = 6) {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const rawU = flipSide > 0 ? (x + width / 2) / width : (width / 2 - x) / width;
    const u = Math.max(0, Math.min(1, rawU));
    const curve = Math.sin(Math.pow(u, 0.82) * Math.PI) * archHeight;
    pos.setZ(i, curve);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Update curved vertices for a flexible turning leaf with diagonal outer-corner peel lag.
 */
function updateFlexLeafGeometry(geo, baseXY, width, height, archAmp, peelLagAmp) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = baseXY[i * 2];
    const y = baseXY[i * 2 + 1];
    // Spine sits on +X side of leaf mesh; fore-edge sits on -X side
    const u = Math.max(0, Math.min(1, (width / 2 - x) / width));
    const v = Math.max(-1, Math.min(1, y / (height / 2)));
    const arch = Math.sin(Math.pow(u, 0.86) * Math.PI) * archAmp;
    // Slight diagonal curl so the lower outer corner peels gracefully behind/ahead of the top
    const peel = Math.pow(u, 1.35) * ((1 - v) * 0.5) * peelLagAmp;
    pos.setZ(i, arch + peel);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

/**
 * Museum-grade Persian RTL 3D hardcover Divan-e Hafez with:
 * - Portrait of Khwaja Hafez Shirazi embedded inside central oval Toranj medallion
 * - Proper leather board overhang around smaller gilded page block (zero z-fighting)
 * - Sculpted curved spine with 5 raised gold hub ribs & Shirazeh headbands
 * - Ornate brass corner bosses & non-intersecting fore-edge clasp tabs
 * - Unified single-page Tazhib rendering (full poem + meaning/tabeer together)
 * - Realistic single-leaf 32x6 flexible curved 3D page turn with diagonal peel curl
 */
export function buildHafezBook(scene) {
  const {
    boardWidth: BW,
    boardHeight: BH,
    pageWidth: PW,
    pageHeight: PH,
    coverThickness: CT,
    pageStackThickness: PT,
  } = BOOK_DIMS;

  const anchor = new THREE.Group();
  anchor.name = 'HafezBookAnchor';
  scene.add(anchor);

  const centerOffset = new THREE.Group();
  centerOffset.position.set(BW / 2, 0, 0);
  anchor.add(centerOffset);

  const coverTex = createBookCoverTextures(null);
  const edgeTex = createPageEdgeTexture();
  const blankPageTex = createBlankPageTexture();

  // Load genuine public-domain Hafez miniature portrait & stamp onto cover medallion
  let currentPortrait = null;
  function setPortraitImage(img) {
    if (!img) return;
    currentPortrait = img;
    coverTex.redrawFrontPortrait(img);
  }
  loadImage('./assets/images/hafez_portrait.jpg').then((img) => {
    if (img) setPortraitImage(img);
  });

  const leatherSideMat = new THREE.MeshStandardMaterial({
    color: 0x3b0813,
    roughness: 0.6,
    metalness: 0.14,
  });
  const frontCoverOuterMat = new THREE.MeshStandardMaterial({
    map: coverTex.frontMap,
    bumpMap: coverTex.frontBump,
    bumpScale: 0.022,
    metalnessMap: coverTex.frontMetal,
    metalness: 0.84,
    roughness: 0.34,
  });
  const backCoverOuterMat = new THREE.MeshStandardMaterial({
    map: coverTex.backMap,
    roughness: 0.44,
    metalness: 0.35,
  });
  const innerPasteDownMat = new THREE.MeshStandardMaterial({
    color: 0x260912,
    roughness: 0.86,
    metalness: 0.04,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    map: coverTex.spineMap,
    roughness: 0.42,
    metalness: 0.36,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    map: edgeTex,
    roughness: 0.46,
    metalness: 0.48,
  });
  const edgeFlatMat = new THREE.MeshStandardMaterial({
    color: 0xdcc38f,
    roughness: 0.64,
    metalness: 0.28,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3be68,
    roughness: 0.22,
    metalness: 0.94,
    clearcoat: 0.36,
  });

  // --- Sculpted rounded leather spine + 5 raised gold hub ribs ---
  // Built in local frame where bulge faces +Z, then rotated +PI/2 around Y so bulge faces +X (spine side)
  const spineOuterRadius = PT / 2 + CT + 0.002; // 0.220
  const spineGroup = new THREE.Group();
  spineGroup.rotation.y = Math.PI / 2;
  spineGroup.scale.set(1, 1, 0.56);

  const spineMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(spineOuterRadius, spineOuterRadius, BH, 28, 1, false, -Math.PI / 2, Math.PI),
    spineMat
  );
  spineMesh.castShadow = true;
  spineMesh.receiveShadow = true;
  spineGroup.add(spineMesh);

  // 4 raised gold-tooled spine hub ribs flanking a clean central title panel (zero line crossing title!)
  for (const ry of [-1.02, -0.58, 0.58, 1.02]) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(spineOuterRadius + 0.002, 0.011, 10, 28, Math.PI),
      goldMat
    );
    rib.rotation.x = Math.PI / 2; // arc lies in XZ plane bulging toward +Z (rotated to +X)
    rib.position.y = ry;
    spineGroup.add(rib);
  }
  centerOffset.add(spineGroup);

  // Thin flat leather gutter bridge behind spine seam when open (prevents light crack between stacks)
  const openGutterBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, BH - 0.01, 0.022),
    leatherSideMat
  );
  openGutterBridge.position.set(0, 0, -0.022);
  openGutterBridge.visible = false;
  centerOffset.add(openGutterBridge);

  // Woven crimson-gold Shirazeh headbands tucked strictly inside board overhang height
  const headBandMat = new THREE.MeshStandardMaterial({ color: 0xa1152b, roughness: 0.62, metalness: 0.22 });
  const headBandGoldMat = new THREE.MeshStandardMaterial({ color: 0xdfb860, roughness: 0.42, metalness: 0.65 });
  const makeShirazeh = (ySign) => {
    const g = new THREE.Group();
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.028, PT - 0.014), headBandMat);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.071, 0.008, PT - 0.012), headBandGoldMat);
    g.add(band, stripe);
    g.position.set(-0.048, ySign * (PH / 2 + 0.014), 0);
    return g;
  };
  const headBandTop = makeShirazeh(1);
  const headBandBot = makeShirazeh(-1);
  centerOffset.add(headBandTop, headBandBot);

  // Helper: ornate brass corner boss pinned cleanly onto outer board corner (zero z-fighting)
  const addCornerBoss = (parent, x, y, sx, sy, zCenter, faceSign) => {
    const cGroup = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.21 * sx, 0);
    shape.quadraticCurveTo(0.09 * sx, 0.04 * sy, 0.078 * sx, 0.078 * sy);
    shape.quadraticCurveTo(0.04 * sx, 0.09 * sy, 0, 0.21 * sy);
    shape.closePath();

    const plateDepth = CT + 0.012;
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: plateDepth,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
      }),
      goldMat
    );
    mesh.position.z = -plateDepth / 2;
    cGroup.add(mesh);

    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), goldMat);
    pin.position.set(0.056 * sx, 0.056 * sy, faceSign * (plateDepth / 2 + 0.005));
    cGroup.add(pin);

    cGroup.position.set(x, y, zCenter);
    parent.add(cGroup);
  };

  // --- Front cover pivot (swings 0 -> +0.94*PI to reveal RIGHT page) ---
  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, 0, PT / 2);
  centerOffset.add(frontPivot);

  const frontBoard = new THREE.Mesh(
    new THREE.BoxGeometry(BW, BH, CT),
    [leatherSideMat, leatherSideMat, leatherSideMat, leatherSideMat, frontCoverOuterMat, innerPasteDownMat]
  );
  frontBoard.position.set(-BW / 2, 0, CT / 2);
  frontBoard.castShadow = true;
  frontBoard.receiveShadow = true;
  frontPivot.add(frontBoard);

  addCornerBoss(frontPivot, -BW, BH / 2, 1, -1, CT / 2, 1);
  addCornerBoss(frontPivot, -BW, -BH / 2, 1, 1, CT / 2, 1);

  // Brass fore-edge clasp tabs mounted cleanly on outer edge overhang (never intersect page block at x=-1.96!)
  for (const cy of [-0.56, 0.56]) {
    const claspPlate = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.088, 0.018), goldMat);
    claspPlate.position.set(-BW + 0.048, cy, CT + 0.009);
    const claspLip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.072, CT + 0.018), goldMat);
    claspLip.position.set(-BW - 0.009, cy, CT / 2 + 0.005);
    frontPivot.add(claspPlate, claspLip);
  }

  // --- Back cover pivot (swings 0 -> -0.06*PI to reveal LEFT page) ---
  const backPivot = new THREE.Group();
  backPivot.position.set(0, 0, -PT / 2);
  centerOffset.add(backPivot);

  const backBoard = new THREE.Mesh(
    new THREE.BoxGeometry(BW, BH, CT),
    [leatherSideMat, leatherSideMat, leatherSideMat, leatherSideMat, innerPasteDownMat, backCoverOuterMat]
  );
  backBoard.position.set(-BW / 2, 0, -CT / 2);
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;
  backPivot.add(backBoard);

  addCornerBoss(backPivot, -BW, BH / 2, 1, -1, -CT / 2, -1);
  addCornerBoss(backPivot, -BW, -BH / 2, 1, 1, -CT / 2, -1);

  // --- Closed unified gilded page block (strictly smaller than covers!) ---
  const closedBlock = new THREE.Mesh(
    new THREE.BoxGeometry(PW, PH, PT),
    [edgeFlatMat, edgeMat, edgeMat, edgeMat, edgeFlatMat, edgeFlatMat]
  );
  closedBlock.position.set(PAGE_CENTER_X, 0, 0);
  closedBlock.castShadow = true;
  closedBlock.receiveShadow = true;
  centerOffset.add(closedBlock);

  // Subtle glowing slice indicator gliding along fore-edge
  const edgeHighlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, PH - 0.02, 0.016),
    new THREE.MeshBasicMaterial({ color: 0xffe488, transparent: true, opacity: 0.0, depthWrite: false })
  );
  edgeHighlight.position.set(-PW - PAGE_SPINE_INSET - 0.005, 0, 0);
  centerOffset.add(edgeHighlight);

  // --- Split dynamic page stacks (strictly bounded, zero clipping!) ---
  const rightStack = new THREE.Mesh(
    new THREE.BoxGeometry(PW, PH, 1),
    [edgeFlatMat, edgeMat, edgeMat, edgeMat, edgeFlatMat, edgeFlatMat]
  );
  rightStack.position.set(PAGE_CENTER_X, 0, -0.08);
  rightStack.castShadow = true;
  rightStack.receiveShadow = true;
  rightStack.visible = false;
  frontPivot.add(rightStack);

  const leftStack = new THREE.Mesh(
    new THREE.BoxGeometry(PW, PH, 1),
    [edgeFlatMat, edgeMat, edgeMat, edgeMat, edgeFlatMat, edgeFlatMat]
  );
  leftStack.position.set(PAGE_CENTER_X, 0, 0.08);
  leftStack.castShadow = true;
  leftStack.receiveShadow = true;
  leftStack.visible = false;
  backPivot.add(leftStack);

  // --- Retina-sharp 1536x2160 Dynamic Canvas Textures ---
  const rightCanvas = document.createElement('canvas');
  rightCanvas.width = 1536;
  rightCanvas.height = 2160;
  const rightTex = new THREE.CanvasTexture(rightCanvas);
  rightTex.colorSpace = THREE.SRGBColorSpace;
  rightTex.anisotropy = 8;

  const leftCanvas = document.createElement('canvas');
  leftCanvas.width = 1536;
  leftCanvas.height = 2160;
  const leftTex = new THREE.CanvasTexture(leftCanvas);
  leftTex.colorSpace = THREE.SRGBColorSpace;
  leftTex.anisotropy = 8;

  // RIGHT active page (FrontSide, positive scale, rotated PI around Y so front faces -Z -> viewer when open!)
  const rightPageGeo = createCurvedPageGeometry(PW - 0.01, PH - 0.01, 0.068, 1);
  const rightPageMesh = new THREE.Mesh(
    rightPageGeo,
    new THREE.MeshStandardMaterial({
      map: rightTex,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );
  rightPageMesh.rotation.y = Math.PI;
  rightPageMesh.position.set(PAGE_CENTER_X, 0, -0.09);
  rightPageMesh.receiveShadow = true;
  rightPageMesh.visible = false;
  frontPivot.add(rightPageMesh);

  // LEFT active page (FrontSide, positive scale, faces +Z -> viewer!)
  const leftPageGeo = createCurvedPageGeometry(PW - 0.01, PH - 0.01, 0.068, -1);
  const leftPageMesh = new THREE.Mesh(
    leftPageGeo,
    new THREE.MeshStandardMaterial({
      map: leftTex,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );
  leftPageMesh.position.set(PAGE_CENTER_X, 0, 0.09);
  leftPageMesh.receiveShadow = true;
  leftPageMesh.visible = false;
  backPivot.add(leftPageMesh);

  // --- Crimson silk ribbon bookmark (notched swallowtail) ---
  const ribbonShape = new THREE.Shape();
  ribbonShape.moveTo(-0.042, 0.2);
  ribbonShape.lineTo(0.042, 0.2);
  ribbonShape.lineTo(0.042, -0.34);
  ribbonShape.lineTo(0, -0.22);
  ribbonShape.lineTo(-0.042, -0.34);
  ribbonShape.closePath();
  const ribbon = new THREE.Mesh(
    new THREE.ShapeGeometry(ribbonShape),
    new THREE.MeshStandardMaterial({ color: 0x991127, roughness: 0.54, side: THREE.DoubleSide })
  );
  ribbon.position.set(-0.26, -BH / 2 - 0.04, 0.01);
  ribbon.rotation.set(0.22, 0, 0.03);
  centerOffset.add(ribbon);

  // --- Single flexible high-segment curved 3D turning leaf (32 x 6, dual back-to-back faces) ---
  const leafW = PW - 0.015;
  const leafH = PH - 0.015;
  const leafFrontGeo = createCurvedPageGeometry(leafW, leafH, 0.06, -1, 32, 6);
  const leafBackGeo = createCurvedPageGeometry(leafW, leafH, 0.06, -1, 32, 6);

  // Cache resting (x, y) coords for zero-GC dynamic curvature updates
  const leafBaseXY = new Float32Array(leafFrontGeo.attributes.position.count * 2);
  for (let i = 0; i < leafFrontGeo.attributes.position.count; i++) {
    leafBaseXY[i * 2] = leafFrontGeo.attributes.position.getX(i);
    leafBaseXY[i * 2 + 1] = leafFrontGeo.attributes.position.getY(i);
  }

  const leafFrontCanvas = document.createElement('canvas');
  leafFrontCanvas.width = 768;
  leafFrontCanvas.height = 1080;
  const leafFrontTex = new THREE.CanvasTexture(leafFrontCanvas);
  leafFrontTex.colorSpace = THREE.SRGBColorSpace;
  leafFrontTex.anisotropy = 4;

  const leafBackCanvas = document.createElement('canvas');
  leafBackCanvas.width = 768;
  leafBackCanvas.height = 1080;
  const leafBackTex = new THREE.CanvasTexture(leafBackCanvas);
  leafBackTex.colorSpace = THREE.SRGBColorSpace;
  leafBackTex.anisotropy = 4;

  // Initialize leaf faces with cream parchment so even standalone turns look crisp
  leafFrontCanvas.getContext('2d').fillStyle = '#f4e6c6';
  leafFrontCanvas.getContext('2d').fillRect(0, 0, 768, 1080);
  leafBackCanvas.getContext('2d').fillStyle = '#f2e2bc';
  leafBackCanvas.getContext('2d').fillRect(0, 0, 768, 1080);
  leafFrontTex.needsUpdate = true;
  leafBackTex.needsUpdate = true;

  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, 0, 0.025);
  flipPivot.visible = false;
  centerOffset.add(flipPivot);

  const flipLeafFront = new THREE.Mesh(
    leafFrontGeo,
    new THREE.MeshStandardMaterial({
      map: leafFrontTex,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );
  flipLeafFront.position.set(PAGE_CENTER_X, 0, 0.0012);
  flipLeafFront.castShadow = true;

  // Back face flipped horizontally via UVs by rotating PI around Y? Wait:
  // If we use BackSide on identical geometry offset -0.0012, UV mirrors naturally unless flipped;
  // Instead use BackSide with negative UV repeat? Even cleaner: scale.x = -1 with FrontSide + mirrored normals OR just use blank back texture/flipped canvas draw!
  const flipLeafBack = new THREE.Mesh(
    leafBackGeo,
    new THREE.MeshStandardMaterial({
      map: leafBackTex,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.BackSide,
    })
  );
  flipLeafBack.position.set(PAGE_CENTER_X, 0, -0.0012);
  flipLeafBack.castShadow = true;
  flipPivot.add(flipLeafFront, flipLeafBack);

  function snapshotToLeafCanvas(dstCanvas, srcCanvas, flipHorizontal = false) {
    const ctx = dstCanvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, dstCanvas.width, dstCanvas.height);
    if (flipHorizontal) {
      ctx.translate(dstCanvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(srcCanvas, 0, 0, dstCanvas.width, dstCanvas.height);
    ctx.restore();
  }

  // --- Golden sparkle burst at clicked gilded page edge ---
  const sparkTex = createGlowTexture('#fffbe0', 'rgba(255,205,90,0.9)', 'rgba(255,140,20,0)');
  const sparkCount = 32;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkVel = Array.from({ length: sparkCount }, () => new THREE.Vector3());
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.16,
    map: sparkTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkles = new THREE.Points(sparkGeo, sparkMat);
  centerOffset.add(sparkles);

  let sparkAge = 99;
  let openProgress = 0;
  let currentSpreadFrac = 0.5;
  let currentGhazal = null;
  let currentTime = 0;

  const turnState = {
    active: false,
    startTime: 0,
    duration: 0.78,
    dir: 1, // +1: forward in RTL (left -> right), -1: backward in RTL (right -> left)
    onMidway: null,
    midwayFired: false,
    onDone: null,
  };

  function applyOpenGeometry() {
    const e = Math.max(0, Math.min(1, openProgress));
    frontPivot.rotation.y = e * Math.PI * 0.94;
    // Symmetric open V-spread: backPivot rotates +0.06*PI so BOTH outer fore-edges lift forward toward +Z!
    backPivot.rotation.y = e * Math.PI * 0.06;

    frontPivot.position.z = (PT / 2) * (1 - e);
    backPivot.position.z = (-PT / 2) * (1 - e);
    centerOffset.position.x = (BW / 2) * (1 - e);

    spineGroup.position.z = -e * 0.09;
    spineGroup.scale.set(1, 1, 0.56 * (1 - e * 0.42));
    spineGroup.visible = e < 0.78;
    openGutterBridge.visible = e >= 0.35;
    headBandTop.visible = e < 0.3;
    headBandBot.visible = e < 0.3;

    const showSplit = e > 0.05;
    closedBlock.visible = !showSplit;
    rightStack.visible = showSplit;
    leftStack.visible = showSplit;
    rightPageMesh.visible = showSplit;
    leftPageMesh.visible = showSplit;

    if (showSplit) {
      // Keep split stacks gently balanced so dark leather board overhang & corner bosses remain framed on BOTH sides
      const rThick = Math.max(0.022, PT * (0.06 + 0.42 * currentSpreadFrac));
      const lThick = Math.max(0.022, PT * (0.06 + 0.42 * (1 - currentSpreadFrac)));

      rightStack.scale.z = rThick;
      rightStack.position.z = -rThick / 2 - 0.002;
      frontBoard.position.z = CT / 2;
      rightPageMesh.position.z = -rThick - 0.008;

      leftStack.scale.z = lThick;
      leftStack.position.z = lThick / 2 + 0.002;
      backBoard.position.z = -CT / 2;
      leftPageMesh.position.z = lThick + 0.008;

      // Clear curved resting page arches (arch height = 0.068) completely with zero clipping
      flipPivot.position.z = Math.max(rThick, lThick) + 0.078;
    }

    ribbon.position.x = showSplit ? 0 : -0.26;
    ribbon.position.y = showSplit ? -BH / 2 - 0.09 : -BH / 2 - 0.04;
    ribbon.position.z = showSplit ? 0.032 : 0.01;
  }

  /**
   * Display TWO adjacent ghazals simultaneously across the Right & Left pages (unified poem + meaning each).
   * modeMap can be:
   *   - { rightStatus, leftStatus, rightLabel, leftLabel }
   *   - or { [ghazalNumber]: 'selected' | 'unselected' | 'preview' | 'neutral' }
   */
  function showDualSpread(rightGhazal, leftGhazal, modeMap = {}) {
    const rStatus =
      modeMap.rightStatus ||
      (rightGhazal && modeMap[rightGhazal.number]) ||
      'neutral';
    const lStatus =
      modeMap.leftStatus ||
      (leftGhazal && modeMap[leftGhazal.number]) ||
      'neutral';
    const rLabel = modeMap.rightLabel || (rStatus === 'preview' ? 'صفحهٔ راست' : '');
    const lLabel = modeMap.leftLabel || (lStatus === 'preview' ? 'صفحهٔ چپ' : '');

    if (rStatus === 'selected') currentGhazal = rightGhazal;
    else if (lStatus === 'selected') currentGhazal = leftGhazal;
    else currentGhazal = rightGhazal || leftGhazal || null;

    const refNum = (rightGhazal?.number ?? leftGhazal?.number ?? 1) - 1;
    currentSpreadFrac = Math.max(0, Math.min(1, refNum / 494));

    if (rightGhazal) {
      renderUnifiedGhazalPageCanvas(rightCanvas, rightGhazal, {
        isRightPage: true,
        status: rStatus,
        sideLabel: rLabel,
      });
    }
    if (leftGhazal) {
      renderUnifiedGhazalPageCanvas(leftCanvas, leftGhazal, {
        isRightPage: false,
        status: lStatus,
        sideLabel: lLabel,
      });
    }
    rightTex.needsUpdate = true;
    leftTex.needsUpdate = true;
    applyOpenGeometry();
  }

  /** Display the Right vs Left choice spread before revealing the chosen Faal. */
  function showChoiceSpread(rightGhazal, leftGhazal) {
    showDualSpread(rightGhazal, leftGhazal, {
      rightStatus: 'preview',
      leftStatus: 'preview',
      rightLabel: 'صفحهٔ راست',
      leftLabel: 'صفحهٔ چپ',
    });
  }

  /** Display a single ghazal using the unified Tazhib page renderer on the right page + full tabeer on left. */
  function showGhazal(ghazal) {
    if (!ghazal) return;
    currentGhazal = ghazal;
    currentSpreadFrac = Math.max(0, Math.min(1, (ghazal.number - 1) / 494));
    renderUnifiedGhazalPageCanvas(rightCanvas, ghazal, {
      isRightPage: true,
      status: 'selected',
    });
    renderMeaningPageCanvas(leftCanvas, ghazal);
    rightTex.needsUpdate = true;
    leftTex.needsUpdate = true;
    applyOpenGeometry();
  }

  /**
   * Realistic single-leaf flexible curved 3D page turn (0.78s ease-in-out sweep).
   * direction > 0: Persian RTL forward (LEFT page sweeps up to RIGHT: -0.06π -> +0.94π).
   * direction < 0: Persian RTL backward (RIGHT page sweeps up to LEFT: +0.94π -> -0.06π).
   */
  function cancelTurn() {
    if (!turnState.active) return;
    turnState.active = false;
    turnState.midwayFired = false;
    turnState.onMidway = null;
    turnState.onDone = null;
    flipPivot.visible = false;
  }

  function playSingleLeafTurn(direction = 1, onDone = null, incomingRightGhazal = null, incomingLeftGhazal = null, options = {}) {
    // Flush any active turn cleanly before starting a new one (prevents stale callbacks & pops)
    if (turnState.active) {
      const prevDone = turnState.onDone;
      cancelTurn();
      if (prevDone) prevDone();
    }

    const dir = direction >= 0 ? 1 : -1;

    if (dir > 0) {
      snapshotToLeafCanvas(leafFrontCanvas, leftCanvas, false);
      if (incomingRightGhazal) {
        const tmp = document.createElement('canvas');
        tmp.width = 768;
        tmp.height = 1080;
        renderUnifiedGhazalPageCanvas(tmp, incomingRightGhazal, { isRightPage: true, status: options.rightStatus || 'neutral' });
        snapshotToLeafCanvas(leafBackCanvas, tmp, true);
      } else {
        snapshotToLeafCanvas(leafBackCanvas, rightCanvas, true);
      }
    } else {
      snapshotToLeafCanvas(leafBackCanvas, rightCanvas, true);
      if (incomingLeftGhazal) {
        const tmp = document.createElement('canvas');
        tmp.width = 768;
        tmp.height = 1080;
        renderUnifiedGhazalPageCanvas(tmp, incomingLeftGhazal, { isRightPage: false, status: options.leftStatus || 'neutral' });
        snapshotToLeafCanvas(leafFrontCanvas, tmp, false);
      } else {
        snapshotToLeafCanvas(leafFrontCanvas, leftCanvas, false);
      }
    }
    leafFrontTex.needsUpdate = true;
    leafBackTex.needsUpdate = true;

    turnState.active = true;
    turnState.startTime = currentTime;
    turnState.duration = options.duration ?? 0.78;
    turnState.dir = dir;
    turnState.midwayFired = false;
    turnState.onMidway = typeof options.onMidway === 'function' ? options.onMidway : null;
    turnState.onDone = typeof onDone === 'function' ? onDone : null;

    flipPivot.visible = true;
    flipPivot.rotation.y = dir > 0 ? Math.PI * 0.06 : Math.PI * 0.94;
  }

  // Compatibility alias for callers using legacy triggerPageRiffle(count, dir)
  function triggerPageRiffle(_count = 1, dir = 1) {
    playSingleLeafTurn(dir);
  }

  function setOpenProgress(p) {
    openProgress = Math.max(0, Math.min(1, p));
    applyOpenGeometry();
  }

  function setEdgeHighlight(fraction, opacity) {
    const f = Math.max(0, Math.min(1, fraction));
    // Persian RTL: f=0 (page 3, front cover) -> +Z (screen RIGHT); f=1 (page 991, back cover) -> -Z (screen LEFT)
    edgeHighlight.position.z = (0.5 - f) * (PT - 0.03);
    edgeHighlight.material.opacity = Math.max(0, Math.min(1, opacity));
  }

  function emitEdgeSparkles(fraction) {
    const f = Math.max(0, Math.min(1, fraction));
    const z = (0.5 - f) * (PT - 0.03);
    const edgeX = -PW - PAGE_SPINE_INSET - 0.01;
    const pos = sparkGeo.attributes.position;
    for (let i = 0; i < sparkCount; i++) {
      pos.setXYZ(i, edgeX, (Math.random() - 0.5) * 0.42, z);
      sparkVel[i].set(-0.38 - Math.random() * 0.85, (Math.random() - 0.5) * 1.15, (Math.random() - 0.5) * 0.85);
    }
    pos.needsUpdate = true;
    sparkAge = 0;
    sparkMat.opacity = 1.0;
  }

  function update(elapsed, dt) {
    currentTime = elapsed;

    if (turnState.active) {
      const rawT = (elapsed - turnState.startTime) / turnState.duration;
      const t = Math.max(0, Math.min(1, rawT));

      if (t >= 0.48 && !turnState.midwayFired) {
        turnState.midwayFired = true;
        if (turnState.onMidway) turnState.onMidway();
      }

      if (t >= 1) {
        turnState.active = false;
        flipPivot.visible = false;
        const done = turnState.onDone;
        turnState.onDone = null;
        turnState.onMidway = null;
        if (done) done();
      } else {
        // Smooth cubic ease-in-out sweep across the symmetric V-spread (+0.06π <-> +0.94π)
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(Math.max(0, -2 * t + 2), 3) / 2;
        const startA = turnState.dir > 0 ? Math.PI * 0.06 : Math.PI * 0.94;
        const endA = turnState.dir > 0 ? Math.PI * 0.94 : Math.PI * 0.06;
        flipPivot.rotation.y = startA + (endA - startA) * eased;

        const archAmp = 0.06 + Math.sin(t * Math.PI) * 0.14;
        const peelLag = Math.sin(t * Math.PI) * 0.048;
        updateFlexLeafGeometry(leafFrontGeo, leafBaseXY, leafW, leafH, archAmp, peelLag);
        updateFlexLeafGeometry(leafBackGeo, leafBaseXY, leafW, leafH, archAmp, peelLag);
      }
    }

    if (sparkAge < 1.2) {
      sparkAge += dt;
      const pos = sparkGeo.attributes.position;
      for (let i = 0; i < sparkCount; i++) {
        pos.setXYZ(
          i,
          pos.getX(i) + sparkVel[i].x * dt,
          pos.getY(i) + sparkVel[i].y * dt,
          pos.getZ(i) + sparkVel[i].z * dt
        );
      }
      pos.needsUpdate = true;
      sparkMat.opacity = Math.max(0, 1 - sparkAge / 1.2);
    }
  }

  applyOpenGeometry();

  return {
    anchor,
    centerOffset,
    BOOK_DIMS,
    showDualSpread,
    showChoiceSpread,
    showGhazal,
    playSingleLeafTurn,
    cancelTurn,
    triggerPageRiffle,
    setOpenProgress,
    getOpenProgress: () => openProgress,
    getCurrentGhazal: () => currentGhazal,
    setEdgeHighlight,
    emitEdgeSparkles,
    setPortraitImage,
    getPortraitImage: () => currentPortrait,
    update,
  };
}
