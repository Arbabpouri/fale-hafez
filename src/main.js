import * as THREE from 'three';
import { HafezStore } from './data/hafezStore.js';
import { SoundEngine } from './utils/audio.js';
import { toPersianDigits } from './utils/persian.js';
import { createSceneManager } from './scene/sceneManager.js';
import { buildYaldaTable, TABLE_SUPPORT_Y, TABLE_LAYOUT } from './scene/yaldaTable.js';
import { buildHafezBook, BOOK_DIMS } from './scene/hafezBook.js';
import { buildPointer } from './scene/pointer.js';
import { createScrollOverlay } from './ui/scrollOverlay.js';
import { createSearchDrawer } from './ui/searchDrawer.js';
import { createReaderModal } from './ui/readerModal.js';

const STATE = {
  LOADING: 'LOADING',
  INTRO_PICKUP: 'INTRO_PICKUP',
  SCROLL_PROMPT: 'SCROLL_PROMPT',
  NIYAT_GLIDE: 'NIYAT_GLIDE',
  STOP_AND_OPEN: 'STOP_AND_OPEN',
  CHOOSE_SIDE: 'CHOOSE_SIDE',
  REVEAL_SELECTED: 'REVEAL_SELECTED',
  READING: 'READING',
};

const CRADLE_Z = TABLE_LAYOUT?.cradle?.z ?? 0.85;

// Mathematically grounded poses (+0.025 clears outer brass corner boss pins so ZERO sinking!)
const BOOK_POSE = {
  tablePos: new THREE.Vector3(0, TABLE_SUPPORT_Y + BOOK_DIMS.totalClosedHalfThickness + 0.025, CRADLE_Z),
  tableRot: new THREE.Euler(-Math.PI / 2, 0, 0),
  tableOpenPos: new THREE.Vector3(
    0,
    TABLE_SUPPORT_Y + BOOK_DIMS.coverThickness + 0.032,
    CRADLE_Z
  ),
  tableOpenRot: new THREE.Euler(-Math.PI / 2, 0, 0),
  holdPos: new THREE.Vector3(0, 2.34, 1.32),
  holdRot: new THREE.Euler(-0.14, 0, 0),
  glidePos: new THREE.Vector3(0, 2.26, 1.28),
  glideRot: new THREE.Euler(-0.16, 0.86, 0.03),
  readPos: new THREE.Vector3(0, 2.26, 1.3),
  readRot: new THREE.Euler(-0.18, 0, 0),
};

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerpEuler(target, from, to, t) {
  target.set(
    from.x + (to.x - from.x) * t,
    from.y + (to.y - from.y) * t,
    from.z + (to.z - from.z) * t
  );
}

function showToast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

async function init() {
  const container = document.getElementById('scene-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingStatus = document.getElementById('loading-status');
  const loadingProgress = document.getElementById('loading-progress');

  const hudTop = document.getElementById('hud-top');
  const hudPageBadge = document.getElementById('hud-page-badge');
  const niyatBanner = document.getElementById('niyat-banner');
  const niyatPageIndicator = document.getElementById('niyat-page-indicator');
  const niyatDirArrow = document.getElementById('niyat-dir-arrow');
  const choiceOverlay = document.getElementById('choice-overlay');
  const btnChooseRight = document.getElementById('btn-choose-right');
  const btnChooseLeft = document.getElementById('btn-choose-left');
  const choiceRightMeta = document.getElementById('choice-right-meta');
  const choiceLeftMeta = document.getElementById('choice-left-meta');
  const readingBar = document.getElementById('reading-bar');
  const cameraControls = document.getElementById('camera-controls');

  const btnMusic = document.getElementById('btn-music');
  const iconMusicOn = document.getElementById('icon-music-on');
  const iconMusicOff = document.getElementById('icon-music-off');
  const btnSound = document.getElementById('btn-sound');
  const iconSoundOff = document.getElementById('icon-sound-off');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const btnRestart = document.getElementById('btn-restart');
  const btnFalAgain = document.getElementById('btn-fal-again');
  const btnPrevSpread = document.getElementById('btn-prev-spread');
  const btnNextSpread = document.getElementById('btn-next-spread');
  const btnOpenReader = document.getElementById('btn-open-reader');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnCamBook = document.getElementById('btn-cam-book');
  const btnCamPage = document.getElementById('btn-cam-page');
  const btnCamTable = document.getElementById('btn-cam-table');

  const sound = new SoundEngine();
  const store = new HafezStore();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Attempt soft background Persian music (gracefully retries on first gesture if autoplay is blocked)
  sound.startBackgroundMusic();

  // 1. Load Nastaliq & UI fonts before Canvas rendering
  loadingProgress.style.width = '24%';
  loadingStatus.textContent = 'در حال بارگذاری خط نستعلیق و فونت‌ها…';
  try {
    await Promise.allSettled([
      document.fonts.load('48px IranNastaliq'),
      document.fonts.load('24px Vazirmatn'),
    ]);
    await document.fonts.ready;
  } catch {
    // Graceful fallback handled by CSS/Canvas font stacks
  }

  // 2. Load searchable Divan-e Hafez JSON
  loadingProgress.style.width = '56%';
  loadingStatus.textContent = 'در حال نمایه‌سازی ۴۹۵ غزل دیوان حافظ…';
  await store.load('./data/hafez_book.json');

  // 3. Build 3D Yalda scene, gilded Hafez book (with portrait cover), and ceremonial pointer
  loadingProgress.style.width = '84%';
  loadingStatus.textContent = 'در حال چیدمان سفرهٔ شب یلدا و جلد مصور حافظ…';
  const sceneMgr = createSceneManager(container);
  const yaldaTable = buildYaldaTable(sceneMgr.scene);
  const hafezBook = buildHafezBook(sceneMgr.scene);
  const pointer = buildPointer(hafezBook.anchor);

  hafezBook.anchor.position.copy(BOOK_POSE.tablePos);
  hafezBook.anchor.rotation.copy(BOOK_POSE.tableRot);
  hafezBook.setOpenProgress(0);
  hafezBook.showDualSpread(store.getByNumber(1), store.getByNumber(2), {
    rightStatus: 'selected',
    leftStatus: 'unselected',
  });
  pointer.setVisible(false);

  let state = STATE.LOADING;
  let stateTime = 0;
  let glideFraction = 0;
  let prevGlideFraction = 0;
  let chosenFraction = 0.5;
  let lastTickGhazal = -1;
  let viewingTable = false;
  let stopSnapshotPos = new THREE.Vector3();
  let stopSnapshotRot = new THREE.Euler();

  // Left vs Right candidates shown on the dual open spread
  let rightCandidate = store.getByNumber(1);
  let leftCandidate = store.getByNumber(2);
  let selectedGhazal = store.getByNumber(1);
  let chosenSide = null; // null | 'right' | 'left'

  function updatePageBadge(ghazal, side = null) {
    if (!ghazal) {
      hudPageBadge.hidden = true;
      return;
    }
    hudPageBadge.hidden = false;
    const prefix = side === 'right' ? 'فال صفحهٔ راست • ' : side === 'left' ? 'فال صفحهٔ چپ • ' : '';
    hudPageBadge.textContent = `${prefix}${ghazal.title} • ص ${toPersianDigits(ghazal.poemPage)}`;
  }

  function renderActiveDualSpread(side) {
    const modeMap =
      side === 'right'
        ? { rightStatus: 'selected', leftStatus: 'unselected' }
        : side === 'left'
          ? { rightStatus: 'unselected', leftStatus: 'selected' }
          : { rightStatus: 'neutral', leftStatus: 'neutral' };
    hafezBook.showDualSpread(rightCandidate, leftCandidate, modeMap);
  }

  function enterState(next) {
    state = next;
    stateTime = 0;
    container.classList.toggle('mode-glide', next === STATE.NIYAT_GLIDE);

    if (next === STATE.INTRO_PICKUP) {
      viewingTable = false;
      hudTop.hidden = false;
      cameraControls.hidden = false;
      niyatBanner.hidden = true;
      choiceOverlay.hidden = true;
      readingBar.hidden = true;
      hudPageBadge.hidden = true;
      chosenSide = null;
      hafezBook.setOpenProgress(0);
      hafezBook.setEdgeHighlight(0, 0);
      pointer.setVisible(false);
      sceneMgr.flyTo('book', 1.15);
    } else if (next === STATE.SCROLL_PROMPT) {
      pointer.setVisible(false);
      scrollOverlay.show();
    } else if (next === STATE.NIYAT_GLIDE) {
      viewingTable = false;
      niyatBanner.hidden = false;
      choiceOverlay.hidden = true;
      readingBar.hidden = true;
      hudPageBadge.hidden = true;
      chosenSide = null;
      glideFraction = 0.04;
      prevGlideFraction = 0.04;
      lastTickGhazal = -1;
      hafezBook.setOpenProgress(0);
      pointer.setVisible(true);
      sceneMgr.flyTo('glide', 0.9);
      sound.playChime(0.45);
    } else if (next === STATE.STOP_AND_OPEN) {
      niyatBanner.hidden = true;
      choiceOverlay.hidden = true;
      stopSnapshotPos.copy(hafezBook.anchor.position);
      stopSnapshotRot.copy(hafezBook.anchor.rotation);
      chosenFraction = glideFraction;

      const base = store.getByEdgeFraction(chosenFraction);
      // Maintain exact RTL spread order even at boundary #495
      if (base.number >= store.count) {
        rightCandidate = store.getByNumber(store.count - 1);
        leftCandidate = base;
      } else {
        rightCandidate = base;
        leftCandidate = store.getByNumber(base.number + 1);
      }
      selectedGhazal = rightCandidate;

      hafezBook.showChoiceSpread(rightCandidate, leftCandidate);
      hafezBook.emitEdgeSparkles(chosenFraction);
      sound.playPageFlip(0.5);
      sound.playChime(0.62);
      sceneMgr.flyTo('choice', 0.95);
    } else if (next === STATE.CHOOSE_SIDE) {
      pointer.setVisible(false);
      choiceRightMeta.textContent = `صفحهٔ ${toPersianDigits(rightCandidate.poemPage)}`;
      choiceLeftMeta.textContent = `صفحهٔ ${toPersianDigits(leftCandidate.poemPage)}`;
      choiceOverlay.hidden = false;
      readingBar.hidden = true;
      hafezBook.setEdgeHighlight(chosenFraction, 0);
      hafezBook.setOpenProgress(1);
    } else if (next === STATE.REVEAL_SELECTED) {
      choiceOverlay.hidden = true;
      pointer.setVisible(false);
      sound.playPageFlip(0.48);
      sound.playChime(0.88);
      sceneMgr.flyTo('page', 0.9);
    } else if (next === STATE.READING) {
      niyatBanner.hidden = true;
      choiceOverlay.hidden = true;
      readingBar.hidden = false;
      pointer.setVisible(false);
      hafezBook.setEdgeHighlight(chosenFraction, 0);
      hafezBook.setOpenProgress(1);
      updatePageBadge(selectedGhazal, chosenSide);
    }
  }

  function selectChosenSide(side) {
    if (state !== STATE.CHOOSE_SIDE) return;
    chosenSide = side;
    selectedGhazal = side === 'right' ? rightCandidate : leftCandidate;
    // Play a natural single-leaf curved turn revealing BOTH unified pages (selected + neighbor)
    const dir = side === 'right' ? -1 : 1;
    hafezBook.playSingleLeafTurn(
      dir,
      () => {
        renderActiveDualSpread(chosenSide);
      },
      rightCandidate,
      leftCandidate,
      {
        rightStatus: chosenSide === 'right' ? 'selected' : 'unselected',
        leftStatus: chosenSide === 'left' ? 'selected' : 'unselected',
        onMidway: () => renderActiveDualSpread(chosenSide),
        duration: reducedMotion ? 0.16 : 0.78,
      }
    );
    enterState(STATE.REVEAL_SELECTED);
  }

  function openSpecificGhazal(ghazal, playFlip = true, sideOverride = 'right') {
    viewingTable = false;
    pointer.setVisible(false);
    scrollOverlay.hide();
    choiceOverlay.hidden = true;

    const prevNum = selectedGhazal?.number ?? 1;
    const dir = ghazal.number < prevNum ? -1 : 1;

    // Maintain exact RTL reading order (right = earlier ghazal, left = next ghazal)
    if (ghazal.number >= store.count) {
      rightCandidate = store.getByNumber(store.count - 1);
      leftCandidate = ghazal;
      chosenSide = 'left';
    } else if (sideOverride === 'left' && ghazal.number > 1) {
      rightCandidate = store.getByNumber(ghazal.number - 1);
      leftCandidate = ghazal;
      chosenSide = 'left';
    } else {
      rightCandidate = ghazal;
      leftCandidate = store.getByNumber(ghazal.number + 1);
      chosenSide = 'right';
    }
    selectedGhazal = ghazal;
    chosenFraction = Math.max(0, Math.min(1, (rightCandidate.number - 1) / (store.count - 1)));

    hafezBook.anchor.position.copy(BOOK_POSE.readPos);
    hafezBook.anchor.rotation.copy(BOOK_POSE.readRot);
    hafezBook.setOpenProgress(1);

    if (playFlip) {
      sound.playPageFlip(0.45);
      hafezBook.playSingleLeafTurn(
        dir,
        () => {
          renderActiveDualSpread(chosenSide);
        },
        rightCandidate,
        leftCandidate,
        {
          rightStatus: chosenSide === 'right' ? 'selected' : 'unselected',
          leftStatus: chosenSide === 'left' ? 'selected' : 'unselected',
          onMidway: () => renderActiveDualSpread(chosenSide),
          duration: reducedMotion ? 0.16 : 0.72,
        }
      );
    } else {
      hafezBook.cancelTurn();
      renderActiveDualSpread(chosenSide);
    }

    enterState(STATE.READING);
    sceneMgr.flyTo('page', 0.85);
  }

  function startFalAgain() {
    hafezBook.cancelTurn();
    viewingTable = false;
    searchDrawer.close();
    readerModal.close();
    scrollOverlay.hide();
    choiceOverlay.hidden = true;
    hafezBook.anchor.position.copy(BOOK_POSE.glidePos);
    hafezBook.anchor.rotation.copy(BOOK_POSE.glideRot);
    enterState(STATE.NIYAT_GLIDE);
    showToast('دوباره نیت کنید و هرگاه آماده بودید روی کتاب کلیک کنید.');
  }

  const scrollOverlay = createScrollOverlay({
    onConfirm: () => {
      sound.unlock();
      enterState(STATE.NIYAT_GLIDE);
    },
  });
  const readerModal = createReaderModal({ onToast: showToast });
  const searchDrawer = createSearchDrawer({
    store,
    onSelectGhazal: (g) => openSpecificGhazal(g, true, 'right'),
  });

  btnChooseRight.addEventListener('click', () => selectChosenSide('right'));
  btnChooseLeft.addEventListener('click', () => selectChosenSide('left'));

  let pointerDownPos = null;
  container.addEventListener('pointerdown', (e) => {
    sound.unlock();
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });
  container.addEventListener('pointerup', (e) => {
    if (state !== STATE.NIYAT_GLIDE || !pointerDownPos) return;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (dist < 14) {
      enterState(STATE.STOP_AND_OPEN);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;
    if (readerModal.isOpen() || document.body.classList.contains('search-drawer-open')) return;
    if (state === STATE.NIYAT_GLIDE && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      enterState(STATE.STOP_AND_OPEN);
    } else if (state === STATE.CHOOSE_SIDE && e.key === 'ArrowRight') {
      selectChosenSide('right');
    } else if (state === STATE.CHOOSE_SIDE && e.key === 'ArrowLeft') {
      selectChosenSide('left');
    } else if (state === STATE.READING && e.key === 'ArrowLeft') {
      if (selectedGhazal.number < store.count) openSpecificGhazal(store.getByNumber(selectedGhazal.number + 1), true, 'right');
    } else if (state === STATE.READING && e.key === 'ArrowRight') {
      if (selectedGhazal.number > 1) openSpecificGhazal(store.getByNumber(selectedGhazal.number - 1), true, 'right');
    } else if (e.key === '+' || e.key === '=') {
      sceneMgr.zoomBy(0.84);
    } else if (e.key === '-') {
      sceneMgr.zoomBy(1.18);
    }
  });

  function syncMusicIcons(on) {
    btnMusic.setAttribute('aria-pressed', String(on));
    iconMusicOn.hidden = !on;
    iconMusicOff.hidden = on;
  }

  btnMusic.addEventListener('click', () => {
    const on = sound.toggleMusic();
    syncMusicIcons(on);
    showToast(on ? 'آهنگ سنتی شب یلدا پخش می‌شود.' : 'آهنگ پس‌زمینه متوقف شد.');
  });

  btnSound.addEventListener('click', () => {
    const on = sound.toggleSfx();
    btnSound.setAttribute('aria-pressed', String(on));
    iconSoundOn.hidden = !on;
    iconSoundOff.hidden = on;
    showToast(on ? 'صدای ورق‌زدن و تیک فعال شد.' : 'صداهای افکت خاموش شد.');
  });

  btnFalAgain.addEventListener('click', startFalAgain);

  btnRestart.addEventListener('click', () => {
    hafezBook.cancelTurn();
    viewingTable = false;
    searchDrawer.close();
    readerModal.close();
    scrollOverlay.hide();
    choiceOverlay.hidden = true;
    hafezBook.anchor.position.copy(BOOK_POSE.tablePos);
    hafezBook.anchor.rotation.copy(BOOK_POSE.tableRot);
    enterState(STATE.INTRO_PICKUP);
  });

  btnPrevSpread.addEventListener('click', () => {
    if (!selectedGhazal || selectedGhazal.number <= 1) return;
    openSpecificGhazal(store.getByNumber(selectedGhazal.number - 1), true, 'right');
  });
  btnNextSpread.addEventListener('click', () => {
    if (!selectedGhazal || selectedGhazal.number >= store.count) return;
    openSpecificGhazal(store.getByNumber(selectedGhazal.number + 1), true, 'right');
  });
  btnOpenReader.addEventListener('click', () => {
    readerModal.open(selectedGhazal);
  });

  btnZoomIn.addEventListener('click', () => sceneMgr.zoomBy(0.82));
  btnZoomOut.addEventListener('click', () => sceneMgr.zoomBy(1.22));
  btnCamBook.addEventListener('click', () => {
    viewingTable = false;
    sceneMgr.flyTo('book', 0.8);
  });
  btnCamPage.addEventListener('click', () => {
    viewingTable = false;
    sceneMgr.flyTo('page', 0.8);
  });
  btnCamTable.addEventListener('click', () => {
    viewingTable = true;
    sceneMgr.flyTo('table', 0.85);
  });

  loadingProgress.style.width = '100%';
  setTimeout(() => {
    loadingOverlay.classList.add('is-hidden');
    enterState(STATE.INTRO_PICKUP);
  }, 300);

  const clock = new THREE.Clock();
  const readFloatPos = new THREE.Vector3();
  let lastElapsed = 0;

  function animate() {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();
    const dt = Math.min(0.05, Math.max(0.001, elapsed - lastElapsed));
    lastElapsed = elapsed;
    stateTime += dt;

    yaldaTable.update(elapsed, dt);

    if (state === STATE.INTRO_PICKUP) {
      const pickupDur = reducedMotion ? 0.5 : 2.8;
      const t = Math.min(1, stateTime / pickupDur);
      if (t < 0.25) {
        hafezBook.anchor.position.copy(BOOK_POSE.tablePos);
        hafezBook.anchor.rotation.copy(BOOK_POSE.tableRot);
      } else {
        const lift = easeInOutCubic((t - 0.25) / 0.75);
        hafezBook.anchor.position.lerpVectors(BOOK_POSE.tablePos, BOOK_POSE.holdPos, lift);
        hafezBook.anchor.position.y += Math.sin(lift * Math.PI) * 0.24;
        lerpEuler(hafezBook.anchor.rotation, BOOK_POSE.tableRot, BOOK_POSE.holdRot, lift);
      }
      if (t >= 1) enterState(STATE.SCROLL_PROMPT);
    } else if (state === STATE.SCROLL_PROMPT) {
      hafezBook.anchor.position.set(
        BOOK_POSE.holdPos.x,
        BOOK_POSE.holdPos.y + Math.sin(elapsed * 1.3) * 0.025,
        BOOK_POSE.holdPos.z
      );
      hafezBook.anchor.rotation.copy(BOOK_POSE.holdRot);
    } else if (state === STATE.NIYAT_GLIDE) {
      const blend = easeInOutCubic(Math.min(1, stateTime / 0.85));
      hafezBook.anchor.position.lerpVectors(BOOK_POSE.holdPos, BOOK_POSE.glidePos, blend);
      lerpEuler(hafezBook.anchor.rotation, BOOK_POSE.holdRot, BOOK_POSE.glideRot, blend);

      // RIGHT -> LEFT (fraction 0 -> 1): page number INCREASES (3 -> 991)
      // LEFT -> RIGHT (fraction 1 -> 0): page number DECREASES (991 -> 3)
      prevGlideFraction = glideFraction;
      glideFraction = 0.5 + 0.48 * Math.sin(stateTime * 0.46 - Math.PI / 2);
      const movingRightToLeft = glideFraction >= prevGlideFraction;

      const previewGhazal = store.getByEdgeFraction(glideFraction);
      if (previewGhazal.number !== lastTickGhazal) {
        lastTickGhazal = previewGhazal.number;
        niyatDirArrow.textContent = movingRightToLeft ? '← افزایش صفحه' : 'کاهش صفحه →';
        niyatPageIndicator.textContent = `صفحهٔ ${toPersianDigits(previewGhazal.poemPage)} • ${previewGhazal.title}`;
        sound.playPageTick();
      }
      pointer.setGlidePose(glideFraction, blend, elapsed, 0);
      hafezBook.setEdgeHighlight(glideFraction, blend * 0.92);
    } else if (state === STATE.STOP_AND_OPEN) {
      const dur = reducedMotion ? 0.45 : 1.7;
      const t = Math.min(1, stateTime / dur);
      if (t < 0.22) {
        pointer.setGlidePose(chosenFraction, 1, elapsed, Math.sin((t / 0.22) * Math.PI));
        hafezBook.setEdgeHighlight(chosenFraction, 1 - t * 2);
      } else {
        const openT = easeInOutCubic((t - 0.22) / 0.78);
        hafezBook.anchor.position.lerpVectors(stopSnapshotPos, BOOK_POSE.readPos, openT);
        lerpEuler(hafezBook.anchor.rotation, stopSnapshotRot, BOOK_POSE.readRot, openT);
        hafezBook.setOpenProgress(openT);
        hafezBook.setEdgeHighlight(chosenFraction, Math.max(0, 1 - openT * 3));
        pointer.setHiddenPose(elapsed);
        if (openT > 0.35) pointer.setVisible(false);
      }
      if (t >= 1) enterState(STATE.CHOOSE_SIDE);
    } else if (state === STATE.CHOOSE_SIDE) {
      hafezBook.anchor.position.set(
        BOOK_POSE.readPos.x,
        BOOK_POSE.readPos.y + Math.sin(elapsed * 1.1) * 0.015,
        BOOK_POSE.readPos.z
      );
    } else if (state === STATE.REVEAL_SELECTED) {
      const dur = reducedMotion ? 0.2 : 0.85;
      if (stateTime >= dur) enterState(STATE.READING);
    } else if (state === STATE.READING) {
      let targetPos;
      if (viewingTable) {
        targetPos = BOOK_POSE.tableOpenPos;
      } else {
        readFloatPos.set(
          BOOK_POSE.readPos.x,
          BOOK_POSE.readPos.y + Math.sin(elapsed * 1.1) * 0.012,
          BOOK_POSE.readPos.z
        );
        targetPos = readFloatPos;
      }
      const targetRot = viewingTable ? BOOK_POSE.tableOpenRot : BOOK_POSE.readRot;
      const k = 1 - Math.exp(-4.5 * dt);
      hafezBook.anchor.position.lerp(targetPos, k);
      hafezBook.anchor.rotation.x += (targetRot.x - hafezBook.anchor.rotation.x) * k;
      hafezBook.anchor.rotation.y += (targetRot.y - hafezBook.anchor.rotation.y) * k;
      hafezBook.anchor.rotation.z += (targetRot.z - hafezBook.anchor.rotation.z) * k;
    }

    hafezBook.update(elapsed, dt);
    sceneMgr.update(dt);
    sceneMgr.render();
  }

  // Expose debug helpers for QA testing & screenshot capture
  window.__faleHafez = {
    getState: () => state,
    getGlideFraction: () => glideFraction,
    getCurrentPage: () => store.getByEdgeFraction(glideFraction)?.poemPage,
    jumpToScroll: () => {
      hafezBook.anchor.position.copy(BOOK_POSE.holdPos);
      hafezBook.anchor.rotation.copy(BOOK_POSE.holdRot);
      enterState(STATE.SCROLL_PROMPT);
    },
    jumpToGlide: () => {
      scrollOverlay.hide();
      enterState(STATE.NIYAT_GLIDE);
    },
    jumpToGhazal: (num, side = 'right') => openSpecificGhazal(store.getByNumber(num), false, side),
    openReader: () => readerModal.open(selectedGhazal),
    setCamera: (preset) => {
      viewingTable = preset === 'table';
      sceneMgr.flyTo(preset, 0.01);
    },
    search: (q) => store.search(q).length,
    getCurrentGhazalNumber: () => selectedGhazal?.number,
    getChosenSide: () => chosenSide,
  };

  animate();
}

init().catch((err) => {
  console.error(err);
  const status = document.getElementById('loading-status');
  if (status) {
    status.textContent = `خطا در راه‌اندازی: ${err.message}. لطفاً صفحه را از طریق سرور محلی (مثل python3 -m http.server) باز کنید.`;
  }
});
