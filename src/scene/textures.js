import * as THREE from 'three';
import { toPersianDigits } from '../utils/persian.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, maxAnisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Realistic human skin PBR maps (subtle olive-peach tone, pores, delicate warmth & subsurface feel) */
export function createSkinTextures() {
  const cColor = makeCanvas(1024, 1024);
  const cBump = makeCanvas(1024, 1024);
  const cRough = makeCanvas(1024, 1024);
  const ctx = cColor.getContext('2d');
  const btx = cBump.getContext('2d');
  const rtx = cRough.getContext('2d');
  const rng = seededRand(202501);

  // Warm natural Persian olive-peach base with subtle tonal blotches
  ctx.fillStyle = '#cfa07e';
  ctx.fillRect(0, 0, 1024, 1024);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 1024, 1024);
  rtx.fillStyle = '#9e9e9e'; // ~0.62 roughness base
  rtx.fillRect(0, 0, 1024, 1024);

  // Natural mottled undertone variations (warm rose + soft golden olive)
  for (let i = 0; i < 220; i++) {
    const x = rng() * 1024;
    const y = rng() * 1024;
    const rad = 28 + rng() * 96;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const tone = i % 3;
    if (tone === 0) g.addColorStop(0, 'rgba(182, 108, 86, 0.11)');
    else if (tone === 1) g.addColorStop(0, 'rgba(222, 178, 138, 0.10)');
    else g.addColorStop(0, 'rgba(148, 118, 92, 0.08)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    // Soft oiliness variations on roughness map
    const rg = rtx.createRadialGradient(x, y, 2, x, y, rad);
    rg.addColorStop(0, i % 2 === 0 ? 'rgba(130,130,130,0.22)' : 'rgba(185,185,185,0.2)');
    rg.addColorStop(1, 'transparent');
    rtx.fillStyle = rg;
    rtx.beginPath();
    rtx.arc(x, y, rad, 0, Math.PI * 2);
    rtx.fill();
  }

  // Subtle dorsal vein hints (very soft cool-olive under-skin tint)
  ctx.strokeStyle = 'rgba(110, 108, 112, 0.08)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const sx = 120 + i * 145;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.bezierCurveTo(sx + 40, 320, sx - 35, 650, sx + 22, 1024);
    ctx.stroke();
  }

  // Fine skin micro-creases & pores
  for (let i = 0; i < 16000; i++) {
    const px = rng() * 1024;
    const py = rng() * 1024;
    const d = 1 + rng() * 1.4;
    const dark = rng() > 0.45;
    ctx.fillStyle = dark ? 'rgba(135, 86, 62, 0.07)' : 'rgba(244, 210, 182, 0.05)';
    ctx.fillRect(px, py, d, d);
    btx.fillStyle = dark ? 'rgba(92, 92, 92, 0.25)' : 'rgba(165, 165, 165, 0.22)';
    btx.fillRect(px, py, d, d);
  }

  // Delicate fine horizontal skin lines (knuckle/joint crease microtexture)
  btx.strokeStyle = 'rgba(72, 72, 72, 0.14)';
  ctx.strokeStyle = 'rgba(130, 82, 58, 0.06)';
  btx.lineWidth = 1.2;
  ctx.lineWidth = 1;
  for (let y = 0; y < 1024; y += 22) {
    btx.beginPath();
    ctx.beginPath();
    btx.moveTo(0, y);
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) {
      const jy = y + Math.sin(x * 0.03 + y * 0.1) * 3.5;
      btx.lineTo(x, jy);
      ctx.lineTo(x, jy);
    }
    btx.stroke();
    ctx.stroke();
  }

  return {
    map: configureTexture(cColor, { repeatX: 1, repeatY: 1 }),
    bumpMap: configureTexture(cBump, { srgb: false }),
    roughnessMap: configureTexture(cRough, { srgb: false }),
  };
}

/** Royal Persian velvet brocade cuff fabric */
export function createBrocadeCuffTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#132038';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle silk damask diamond pattern
  ctx.strokeStyle = 'rgba(218, 178, 92, 0.22)';
  ctx.lineWidth = 2;
  for (let y = -64; y < 576; y += 64) {
    for (let x = -64; x < 576; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 32, y);
      ctx.lineTo(x + 64, y + 32);
      ctx.lineTo(x + 32, y + 64);
      ctx.lineTo(x, y + 32);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = 'rgba(220, 180, 96, 0.16)';
      ctx.beginPath();
      ctx.arc(x + 32, y + 32, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return configureTexture(c, { repeatX: 2, repeatY: 2 });
}

/** Hammered antique Persian brass bump map */
export function createHammeredBrassBump() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rng = seededRand(808);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 10 + rng() * 14;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(65,65,65,0.45)');
    g.addColorStop(0.7, 'rgba(150,150,150,0.32)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTexture(c, { repeatX: 2, repeatY: 2, srgb: false });
}

/** Dark varnished walnut wood tabletop (albedo + bump) */
export function createWoodTextures() {
  const c = makeCanvas(1024, 1024);
  const b = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  const rng = seededRand(42);

  const base = ctx.createLinearGradient(0, 0, 1024, 1024);
  base.addColorStop(0, '#3e2113');
  base.addColorStop(0.5, '#2b150c');
  base.addColorStop(1, '#3b1e11');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 1024);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 1024, 1024);

  for (let y = 0; y < 1024; y += 2) {
    const shade = 20 + Math.floor(rng() * 28);
    ctx.strokeStyle = `rgba(${shade + 36}, ${shade + 9}, ${Math.max(4, shade - 8)}, ${0.18 + rng() * 0.18})`;
    ctx.lineWidth = 1 + rng() * 2.5;
    btx.strokeStyle = rng() > 0.5 ? 'rgba(105,105,105,0.3)' : 'rgba(155,155,155,0.28)';
    btx.lineWidth = 1.2;
    ctx.beginPath();
    btx.beginPath();
    const wave = rng() * Math.PI * 2;
    const amp = 4 + rng() * 10;
    ctx.moveTo(0, y);
    btx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) {
      const py = y + Math.sin(x * 0.008 + wave) * amp;
      ctx.lineTo(x, py);
      btx.lineTo(x, py);
    }
    ctx.stroke();
    btx.stroke();
  }

  ctx.strokeStyle = 'rgba(12, 5, 2, 0.55)';
  ctx.lineWidth = 2.5;
  btx.strokeStyle = '#202020';
  btx.lineWidth = 3;
  for (let y = 256; y < 1024; y += 256) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
    btx.beginPath();
    btx.moveTo(0, y);
    btx.lineTo(1024, y);
    btx.stroke();
  }

  for (let i = 0; i < 7; i++) {
    const kx = rng() * 1024;
    const ky = rng() * 1024;
    const kr = 28 + rng() * 44;
    const g = ctx.createRadialGradient(kx, ky, 4, kx, ky, kr);
    g.addColorStop(0, 'rgba(18, 8, 3, 0.52)');
    g.addColorStop(0.6, 'rgba(72, 38, 18, 0.2)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(kx, ky, kr * 2.2, kr * 0.55, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: configureTexture(c, { repeatX: 2, repeatY: 2 }),
    bumpMap: configureTexture(b, { repeatX: 2, repeatY: 2, srgb: false }),
  };
}

/** Rich crimson/gold/turquoise Persian Termeh table runner (albedo + weave bump) */
export function createTermehTextures() {
  const c = makeCanvas(2048, 1024);
  const b = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  const rng = seededRand(99);

  const bg = ctx.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#490915');
  bg.addColorStop(0.18, '#731122');
  bg.addColorStop(0.5, '#620e1d');
  bg.addColorStop(0.82, '#731122');
  bg.addColorStop(1, '#490915');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 2048, 1024);

  btx.fillStyle = '#757575';
  btx.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 3) {
    btx.fillStyle = y % 6 === 0 ? 'rgba(180,180,180,0.22)' : 'rgba(65,65,65,0.2)';
    btx.fillRect(0, y, 1024, 1.5);
  }
  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,215,140,0.032)' : 'rgba(15,0,5,0.08)';
    ctx.fillRect(rng() * 2048, rng() * 1024, 5, 1.5);
  }

  const drawBorder = (yBase, dir) => {
    ctx.fillStyle = '#122c4f';
    ctx.fillRect(0, yBase, 2048, dir * 136);
    ctx.strokeStyle = '#dfb55c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, yBase + dir * 8);
    ctx.lineTo(2048, yBase + dir * 8);
    ctx.moveTo(0, yBase + dir * 130);
    ctx.lineTo(2048, yBase + dir * 130);
    ctx.stroke();

    ctx.strokeStyle = '#f2d38a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, yBase + dir * 20);
    ctx.lineTo(2048, yBase + dir * 20);
    ctx.moveTo(0, yBase + dir * 118);
    ctx.lineTo(2048, yBase + dir * 118);
    ctx.stroke();

    for (let x = 44; x < 2048; x += 88) {
      const cy = yBase + dir * 68;
      ctx.fillStyle = '#dfb55c';
      ctx.beginPath();
      ctx.moveTo(x, cy - 32);
      ctx.lineTo(x + 28, cy);
      ctx.lineTo(x, cy + 32);
      ctx.lineTo(x - 28, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1d6c82';
      ctx.beginPath();
      ctx.moveTo(x, cy - 18);
      ctx.lineTo(x + 15, cy);
      ctx.lineTo(x, cy + 18);
      ctx.lineTo(x - 15, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#8b1526';
      ctx.beginPath();
      ctx.arc(x, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawBorder(0, 1);
  drawBorder(1024, -1);

  // Detailed Persian Paisley (بته‌جقه) tapestry
  const drawBoteh = (cx, cy, scale, flip = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale * flip, scale);

    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.bezierCurveTo(46, 48, 56, -8, 22, -38);
    ctx.bezierCurveTo(4, -56, -32, -62, -16, -28);
    ctx.bezierCurveTo(-38, -12, -44, 42, 0, 56);
    ctx.fillStyle = 'rgba(218, 175, 86, 0.24)';
    ctx.fill();
    ctx.strokeStyle = '#e5c16f';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.bezierCurveTo(28, 30, 34, -4, 12, -22);
    ctx.bezierCurveTo(2, -32, -18, -32, -10, -12);
    ctx.bezierCurveTo(-22, -2, -26, 26, 0, 38);
    ctx.fillStyle = '#18546d';
    ctx.fill();
    ctx.strokeStyle = '#f2d68d';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let k = -1; k <= 1; k++) {
      ctx.fillStyle = '#f5d98e';
      ctx.beginPath();
      ctx.arc(k * 7, 10 - Math.abs(k) * 5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#b4182f';
    ctx.beginPath();
    ctx.arc(0, 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  for (let row = 0; row < 2; row++) {
    for (let x = 112; x < 2048; x += 224) {
      drawBoteh(x + (row % 2) * 112, row === 0 ? 336 : 688, 1.05, row === 0 ? 1 : -1);
    }
  }

  // Ornate central woven oval medallion
  ctx.save();
  ctx.translate(1024, 512);
  ctx.strokeStyle = 'rgba(232, 194, 112, 0.58)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 260, 126, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 224, 98, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(34, 122, 148, 0.65)';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false }),
  };
}

/** Persian Mina-kari painted ceramic platter texture */
export function createMinakariPlatterTexture() {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5efe2';
  ctx.fillRect(0, 0, 1024, 1024);

  const cx = 512;
  const cy = 512;
  // Concentric lapis & turquoise borders
  const rings = [
    [504, '#13315c', 36],
    [452, '#24829c', 22],
    [420, '#d8ae58', 10],
    [220, '#13315c', 8],
    [186, '#24829c', 6],
  ];
  for (const [r, col, lw] of rings) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Floral petals radiating around plate rim
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 330, cy + Math.sin(a) * 330);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? '#184274' : '#268499';
    ctx.beginPath();
    ctx.ellipse(0, -18, 18, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e8ca';
    ctx.beginPath();
    ctx.ellipse(0, -14, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b41d31';
    ctx.beginPath();
    ctx.arc(0, -24, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Central Shamsa rosette
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#153a69' : '#29869b';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(28, -80, 0, -155);
    ctx.quadraticCurveTo(-28, -80, 0, 0);
    ctx.fill();
    ctx.strokeStyle = '#dfb55c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#dfb55c';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();

  return configureTexture(c);
}

/** Glossy deep crimson pomegranate peel (albedo + bump) */
export function createPomegranateSkinTextures() {
  const c = makeCanvas(512, 512);
  const b = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  const rng = seededRand(7);

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#5e0514');
  g.addColorStop(0.28, '#9f1024');
  g.addColorStop(0.65, '#860c1f');
  g.addColorStop(1, '#4c0512');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 90; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 16 + rng() * 52;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, rng() > 0.4 ? 'rgba(205, 58, 36, 0.17)' : 'rgba(55, 4, 14, 0.24)');
    rg.addColorStop(1, 'transparent');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 2400; i++) {
    const px = rng() * 512;
    const py = rng() * 512;
    const warm = rng() > 0.48;
    ctx.fillStyle = warm ? 'rgba(220, 145, 72, 0.14)' : 'rgba(40, 2, 8, 0.2)';
    ctx.fillRect(px, py, 2, 2);
    btx.fillStyle = warm ? 'rgba(155,155,155,0.35)' : 'rgba(95,95,95,0.35)';
    btx.fillRect(px, py, 2.2, 2.2);
  }

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false }),
  };
}

/** Halved pomegranate cross-section packed with ruby arils */
export function createPomegranateCutTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rng = seededRand(2026);

  ctx.fillStyle = '#7e0a1a';
  ctx.beginPath();
  ctx.arc(256, 256, 254, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ead7ad';
  ctx.beginPath();
  ctx.arc(256, 256, 236, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#40020b';
  ctx.beginPath();
  ctx.arc(256, 256, 214, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 480; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * 204;
    const x = 256 + Math.cos(angle) * dist;
    const y = 256 + Math.sin(angle) * dist;
    const r = 6.5 + rng() * 8;
    ctx.fillStyle = `rgb(${150 + Math.floor(rng() * 85)}, ${6 + Math.floor(rng() * 18)}, ${24 + Math.floor(rng() * 22)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.72 + rng() * 0.28), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 218, 0.58)';
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.24, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#efe0bc';
  ctx.lineWidth = 10;
  for (let k = 0; k < 5; k++) {
    const a = k * ((Math.PI * 2) / 5) + 0.3;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.quadraticCurveTo(256 + Math.cos(a + 0.14) * 115, 256 + Math.sin(a + 0.14) * 115, 256 + Math.cos(a) * 225, 256 + Math.sin(a) * 225);
    ctx.stroke();
  }
  ctx.fillStyle = '#efe0bc';
  ctx.beginPath();
  ctx.arc(256, 256, 18, 0, Math.PI * 2);
  ctx.fill();
  return configureTexture(c);
}

/** Dark green striped watermelon rind (albedo + bump) */
export function createWatermelonRindTextures() {
  const c = makeCanvas(512, 512);
  const b = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const btx = b.getContext('2d');
  const rng = seededRand(13);

  ctx.fillStyle = '#153d1c';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 42) {
    ctx.fillStyle = '#538a42';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      const jitter = Math.sin(y * 0.045 + x * 0.1) * 8 + (rng() - 0.5) * 4;
      ctx.lineTo(x + jitter + 12, y);
    }
    for (let y = 512; y >= 0; y -= 32) {
      const jitter = Math.sin(y * 0.045 + x * 0.1) * 8 + (rng() - 0.5) * 4;
      ctx.lineTo(x + jitter - 4, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 2000; i++) {
    const px = rng() * 512;
    const py = rng() * 512;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(130, 175, 100, 0.12)' : 'rgba(10, 30, 12, 0.15)';
    ctx.fillRect(px, py, 2, 2);
    btx.fillStyle = rng() > 0.5 ? 'rgba(145,145,145,0.28)' : 'rgba(105,105,105,0.28)';
    btx.fillRect(px, py, 2.5, 2.5);
  }
  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false }),
  };
}

/** Juicy watermelon wedge cross-section */
export function createWatermelonFleshTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rng = seededRand(55);

  const g = ctx.createRadialGradient(256, 420, 20, 256, 256, 430);
  g.addColorStop(0, '#ba152d');
  g.addColorStop(0.62, '#de293e');
  g.addColorStop(0.84, '#f0a29e');
  g.addColorStop(0.92, '#edf2de');
  g.addColorStop(1, '#1e5026');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 175, 165, 0.18)' : 'rgba(115, 10, 24, 0.15)';
    ctx.fillRect(rng() * 512, rng() * 395, 2.5, 2.5);
  }

  ctx.fillStyle = '#180c08';
  [145, 225, 305].forEach((yRow, ri) => {
    const count = 5 - ri;
    for (let i = 0; i < count; i++) {
      const px = 120 + (272 / Math.max(1, count - 1)) * i + (rng() - 0.5) * 26;
      const py = yRow + (rng() - 0.5) * 22;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((px - 256) * 0.004);
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  return configureTexture(c);
}

/** Artisan Yalda cake frosting with pomegranate glaze drip */
export function createCakeSideTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const rng = seededRand(88);

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#fff8eb');
  g.addColorStop(1, '#ecd6b1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  for (let y = 16; y < 256; y += 18) {
    ctx.strokeStyle = 'rgba(208, 174, 128, 0.42)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#920e23';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 42);
  for (let x = 512; x >= 0; x -= 28) {
    const drip = 38 + (rng() > 0.35 ? 24 + rng() * 78 : 8 + rng() * 14);
    ctx.quadraticCurveTo(x - 7, drip, x - 14, drip + 12);
    ctx.quadraticCurveTo(x - 21, drip, x - 28, 42);
  }
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = rng() > 0.3 ? '#5e8f31' : '#b2172c';
    ctx.fillRect(rng() * 512, 220 + rng() * 34, 3 + rng() * 3, 3 + rng() * 3);
  }
  return configureTexture(c);
}

export function createCakeTopTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rng = seededRand(77);

  ctx.fillStyle = '#fff5e3';
  ctx.fillRect(0, 0, 512, 512);
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 232);
  g.addColorStop(0, '#c81c36');
  g.addColorStop(0.78, '#8d0e22');
  g.addColorStop(1, '#5e0614');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(256, 256, 228, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 140; i++) {
    const a = rng() * Math.PI * 2;
    const r = 35 + rng() * 155;
    ctx.fillStyle = rng() > 0.32 ? '#df1e3a' : '#6f9d3a';
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 4 + rng() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTexture(c);
}

export function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Museum-grade Safavid/Qajar illuminated Tazhib cover renderer with optional Hafez portrait */
function drawPersianCoverArt(ctx, w, h, { isFront = true, mode = 'color', portraitImg = null } = {}) {
  const rng = seededRand(isFront ? 101 : 202);
  const isBump = mode === 'bump';
  const isMetal = mode === 'metal';

  if (isBump) {
    ctx.fillStyle = '#282828';
    ctx.fillRect(0, 0, w, h);
  } else if (isMetal) {
    ctx.fillStyle = '#0f0f0f';
    ctx.fillRect(0, 0, w, h);
  } else {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#5a0e1d');
    bg.addColorStop(0.5, '#3b0813');
    bg.addColorStop(1, '#24040a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Fine Moroccan leather pebble grain
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 208, 170, 0.028)' : 'rgba(8, 0, 2, 0.09)';
      ctx.fillRect(rng() * w, rng() * h, 2.5, 2.5);
    }
  }

  const gold = isBump ? '#f0f0f0' : isMetal ? '#dcdcdc' : '#e6c26c';
  const goldDeep = isBump ? '#b5b5b5' : isMetal ? '#9e9e9e' : '#c0933c';
  const lapis = isBump ? '#858585' : isMetal ? '#1c1c1c' : '#122c55';
  const turq = isBump ? '#969696' : isMetal ? '#242424' : '#1d7188';
  const ruby = isBump ? '#787878' : isMetal ? '#202020' : '#7b1123';

  // Four-tier ornamental gold border (جدول و گره‌چینی حاشیه)
  ctx.strokeStyle = gold;
  ctx.lineWidth = 14;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  ctx.strokeStyle = lapis;
  ctx.lineWidth = 34;
  ctx.strokeRect(80, 80, w - 160, h - 160);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(98, 98, w - 196, h - 196);
  ctx.strokeStyle = goldDeep;
  ctx.lineWidth = 3;
  ctx.strokeRect(114, 114, w - 228, h - 228);

  // Geometric gold chain / floral cartouches inside the lapis border band
  const drawBorderDiamond = (cx, cy, r = 11) => {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = turq;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let x = 132; x <= w - 132; x += 52) {
    drawBorderDiamond(x, 80, 11);
    drawBorderDiamond(x, h - 80, 11);
  }
  for (let y = 132; y <= h - 132; y += 52) {
    drawBorderDiamond(80, y, 11);
    drawBorderDiamond(w - 80, y, 11);
  }

  // Intricate corner Lachak (لچک تذهیب) with swirling Eslimi vines
  const drawLachak = (cx, cy, sx, sy) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(295, 0);
    ctx.quadraticCurveTo(165, 46, 130, 130);
    ctx.quadraticCurveTo(46, 165, 0, 295);
    ctx.closePath();
    ctx.fillStyle = lapis;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.lineTo(208, 14);
    ctx.quadraticCurveTo(112, 40, 86, 86);
    ctx.quadraticCurveTo(40, 112, 14, 208);
    ctx.closePath();
    ctx.strokeStyle = goldDeep;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.strokeStyle = gold;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(28, 28);
    ctx.bezierCurveTo(108, 22, 136, 74, 88, 88);
    ctx.bezierCurveTo(74, 136, 22, 108, 28, 28);
    ctx.stroke();

    ctx.fillStyle = turq;
    ctx.beginPath();
    ctx.arc(60, 60, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(60, 60, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawLachak(116, 116, 1, 1);
  drawLachak(w - 116, 116, -1, 1);
  drawLachak(116, h - 116, 1, -1);
  drawLachak(w - 116, h - 116, -1, -1);

  // Subtle gold embossed symmetrical Safavid floral vine sprays flanking the central medallion
  ctx.strokeStyle = isBump ? '#646464' : isMetal ? '#444444' : 'rgba(232, 194, 108, 0.34)';
  ctx.fillStyle = isBump ? '#787878' : isMetal ? '#4d4d4d' : 'rgba(232, 194, 108, 0.30)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const yy = 710 + i * 340;
    for (const side of [-1, 1]) {
      const bx = w / 2 + side * 525;
      ctx.beginPath();
      ctx.moveTo(bx - side * 14, yy - 76);
      ctx.quadraticCurveTo(bx + side * 44, yy, bx - side * 14, yy + 76);
      ctx.stroke();
      for (const dy of [-38, 0, 38]) {
        ctx.beginPath();
        ctx.ellipse(bx + side * 20, yy + dy, 15, 6.5, side * (dy === 0 ? 0.12 : dy < 0 ? -0.45 : 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(bx + side * 42, yy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Compact Sar-Toranj pendants (سرترنج بالا و پایین) with generous clearance from titles
  const drawSarToranj = (cx, cy, flip = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, flip);
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.bezierCurveTo(88, -26, 86, 26, 0, 60);
    ctx.bezierCurveTo(-86, 26, -88, -26, 0, -58);
    ctx.fillStyle = lapis;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(50, -14, 48, 16, 0, 38);
    ctx.bezierCurveTo(-48, 16, -50, -14, 0, -36);
    ctx.fillStyle = ruby;
    ctx.fill();
    ctx.strokeStyle = goldDeep;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = turq;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (isFront) {
    drawSarToranj(w / 2, 198, 1);
    drawSarToranj(w / 2, h - 198, -1);

    // Subtle flanking golden ornamental rules beside top title
    ctx.strokeStyle = goldDeep;
    ctx.lineWidth = 2.5;
    for (const dy of [376, 1712]) {
      ctx.beginPath();
      ctx.moveTo(235, dy);
      ctx.lineTo(395, dy);
      ctx.moveTo(w - 395, dy);
      ctx.lineTo(w - 235, dy);
      ctx.stroke();
      for (const rx of [235, w - 235]) {
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.arc(rx, dy, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top title «دیوان» cleanly ABOVE oval medallion (zero overlap!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillStyle = isBump ? '#ffffff' : isMetal ? '#f4f4f4' : '#f7df96';
    if (!isBump && !isMetal) {
      ctx.shadowColor = 'rgba(18, 2, 6, 0.72)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
    }
    ctx.font = '148px IranNastaliq, "Noto Nastaliq Urdu", serif';
    ctx.fillText('دیوان', w / 2, 374);

    // Bottom title «حافظ شیرازی» cleanly BELOW oval medallion (zero overlap!)
    ctx.font = '136px IranNastaliq, "Noto Nastaliq Urdu", serif';
    ctx.fillText('حافظ شیرازی', w / 2, 1712);
    ctx.restore();

    // Central illuminated oval Toranj medallion embedding Hafez's portrait
    ctx.save();
    ctx.translate(w / 2, 1054);

    // Outer 24-petal scalloped gold & lapis halo (spans ±502px vertically: 552..1556)
    ctx.beginPath();
    const rays = 24;
    for (let i = 0; i < rays * 2; i++) {
      const a = (i / (rays * 2)) * Math.PI * 2;
      const rx = i % 2 === 0 ? 426 : 382;
      const ry = i % 2 === 0 ? 502 : 460;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = lapis;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 10;
    ctx.stroke();

    // Middle arabesque pearl ring
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? turq : gold;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 360, Math.sin(a) * 438, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner portrait recess base
    const ovalRX = 320;
    const ovalRY = 404;
    ctx.beginPath();
    ctx.ellipse(0, 0, ovalRX, ovalRY, 0, 0, Math.PI * 2);
    ctx.fillStyle = isBump ? '#3a3a3a' : isMetal ? '#141414' : '#2a0d12';
    ctx.fill();

    if (portraitImg && mode === 'color') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, ovalRX - 6, ovalRY - 6, 0, 0, Math.PI * 2);
      ctx.clip();

      // Cover-fit portrait slightly shifted upward so Hafez's face, turban & Divan shine
      const iw = portraitImg.naturalWidth || portraitImg.width || 1;
      const ih = portraitImg.naturalHeight || portraitImg.height || 1;
      const scale = Math.max((ovalRX * 2) / iw, (ovalRY * 2) / ih) * 1.04;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = -dw / 2 + 8;
      const dy = -dh / 2 + 12;
      ctx.drawImage(portraitImg, dx, dy, dw, dh);

      // Gentle museum warm-sepia glaze blending miniature naturally with gold & burgundy
      ctx.fillStyle = 'rgba(196, 146, 72, 0.08)';
      ctx.fillRect(-ovalRX, -ovalRY, ovalRX * 2, ovalRY * 2);

      // Soft museum oval vignette into the embossed gold bezel rings
      ctx.save();
      ctx.scale(1, ovalRY / ovalRX);
      const vig = ctx.createRadialGradient(0, -18, ovalRX * 0.42, 0, 0, ovalRX * 1.02);
      vig.addColorStop(0, 'rgba(28, 10, 6, 0)');
      vig.addColorStop(0.68, 'rgba(34, 12, 8, 0.16)');
      vig.addColorStop(0.88, 'rgba(34, 8, 12, 0.56)');
      vig.addColorStop(1, 'rgba(22, 4, 8, 0.88)');
      ctx.fillStyle = vig;
      ctx.beginPath();
      ctx.arc(0, 0, ovalRX * 1.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    } else if (mode === 'color') {
      // Ornate Shamsa rosette fallback while portrait finishes loading
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(230, 194, 108, 0.32)' : 'rgba(29, 113, 136, 0.35)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(32, -135, 0, -280);
        ctx.quadraticCurveTo(-32, -135, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#e6c26c';
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Embossed double gold bezel rings sealing the portrait medallion
    ctx.beginPath();
    ctx.ellipse(0, 0, ovalRX, ovalRY, 0, 0, Math.PI * 2);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, ovalRX - 14, ovalRY - 14, 0, 0, Math.PI * 2);
    ctx.strokeStyle = goldDeep;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, ovalRX + 14, ovalRY + 14, 0, 0, Math.PI * 2);
    ctx.strokeStyle = goldDeep;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Top & bottom jewel clasps on bezel
    for (const py of [-ovalRY - 2, ovalRY + 2]) {
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(0, py, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = turq;
      ctx.beginPath();
      ctx.arc(0, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Rich back cover with classic Toranj + Shamsa star
    drawSarToranj(w / 2, 315, 1);
    drawSarToranj(w / 2, h - 315, -1);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.beginPath();
    const rays = 24;
    for (let i = 0; i < rays * 2; i++) {
      const a = (i / (rays * 2)) * Math.PI * 2;
      const rx = i % 2 === 0 ? 450 : 400;
      const ry = i % 2 === 0 ? 580 : 528;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = lapis;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, 344, 452, 0, 0, Math.PI * 2);
    ctx.fillStyle = ruby;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 8;
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? gold : turq;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(36, -120, 0, -250);
      ctx.quadraticCurveTo(-36, -120, 0, 0);
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lapis;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function createBookCoverTextures(portraitImg = null) {
  const frontColor = makeCanvas(1536, 2160);
  const frontBump = makeCanvas(1536, 2160);
  const frontMetal = makeCanvas(1536, 2160);
  const backColor = makeCanvas(1536, 2160);

  drawPersianCoverArt(frontColor.getContext('2d'), 1536, 2160, { isFront: true, mode: 'color', portraitImg });
  drawPersianCoverArt(frontBump.getContext('2d'), 1536, 2160, { isFront: true, mode: 'bump', portraitImg });
  drawPersianCoverArt(frontMetal.getContext('2d'), 1536, 2160, { isFront: true, mode: 'metal', portraitImg });
  drawPersianCoverArt(backColor.getContext('2d'), 1536, 2160, { isFront: false, mode: 'color' });

  // Spine leather with 5 raised stitched gold bands
  const spineCanvas = makeCanvas(384, 2160);
  const sctx = spineCanvas.getContext('2d');
  const sg = sctx.createLinearGradient(0, 0, 384, 0);
  sg.addColorStop(0, '#1f0309');
  sg.addColorStop(0.5, '#59101f');
  sg.addColorStop(1, '#1f0309');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 384, 2160);

  for (const y of [170, 390, 560, 1600, 1770, 1990]) {
    sctx.fillStyle = '#dfb860';
    sctx.fillRect(0, y, 384, 24);
    sctx.fillStyle = '#163560';
    sctx.fillRect(0, y + 24, 384, 14);
    sctx.fillStyle = '#dfb860';
    sctx.fillRect(0, y + 38, 384, 8);
  }
  sctx.save();
  sctx.translate(192, 1080);
  sctx.rotate(-Math.PI / 2);
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.direction = 'rtl';
  sctx.fillStyle = '#f5dc93';
  sctx.font = '122px IranNastaliq, "Noto Nastaliq Urdu", serif';
  sctx.fillText('دیوان حافظ شیرازی', 0, 0);
  sctx.restore();

  const frontMap = configureTexture(frontColor);
  const frontBumpTex = configureTexture(frontBump, { srgb: false });
  const frontMetalTex = configureTexture(frontMetal, { srgb: false });

  function redrawFrontPortrait(img) {
    // Only frontColor displays portraitImg (bump/metal maps stay identical — avoids ~26 MB redraw!)
    drawPersianCoverArt(frontColor.getContext('2d'), 1536, 2160, { isFront: true, mode: 'color', portraitImg: img });
    frontMap.needsUpdate = true;
  }

  return {
    frontMap,
    frontBump: frontBumpTex,
    frontMetal: frontMetalTex,
    backMap: configureTexture(backColor),
    spineMap: configureTexture(spineCanvas),
    redrawFrontPortrait,
  };
}

/** Gilded layered paper-edge texture showing hundreds of individual sheets */
export function createPageEdgeTexture() {
  const c = makeCanvas(256, 1024);
  const ctx = c.getContext('2d');
  const rng = seededRand(333);

  ctx.fillStyle = '#e5cfa0';
  ctx.fillRect(0, 0, 256, 1024);
  for (let x = 0; x < 256; x += 2) {
    const shade = 192 + Math.floor(rng() * 52);
    const goldTint = rng() > 0.65;
    ctx.fillStyle = goldTint
      ? `rgba(${shade + 18}, ${shade - 12}, ${shade - 90}, 0.92)`
      : `rgba(${shade}, ${shade - 20}, ${shade - 62}, 0.94)`;
    ctx.fillRect(x, 0, 2, 1024);
  }
  const vg = ctx.createLinearGradient(0, 0, 0, 1024);
  vg.addColorStop(0, 'rgba(84, 48, 12, 0.36)');
  vg.addColorStop(0.08, 'transparent');
  vg.addColorStop(0.92, 'transparent');
  vg.addColorStop(1, 'rgba(84, 48, 12, 0.36)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 1024);
  return configureTexture(c);
}

/** Shared high-DPI illuminated Tazhib page frame with Sarlowh crown & marginalia vine */
function drawIlluminatedPageBase(ctx, w, h, { isRightPage = true, pageNumber = 1, seed = 1 } = {}) {
  const rng = seededRand(seed);

  ctx.fillStyle = '#f5e8c8';
  ctx.fillRect(0, 0, w, h);

  // Cotton rag paper depth & spine gutter shadow
  const paperGrad = ctx.createLinearGradient(isRightPage ? 0 : w, 0, isRightPage ? w : 0, 0);
  paperGrad.addColorStop(0, 'rgba(116, 74, 28, 0.28)');
  paperGrad.addColorStop(0.11, 'rgba(182, 140, 82, 0.06)');
  paperGrad.addColorStop(0.84, 'rgba(255, 249, 232, 0.22)');
  paperGrad.addColorStop(1, 'rgba(148, 106, 48, 0.16)');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 2800; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(140, 96, 44, 0.042)' : 'rgba(255, 252, 240, 0.07)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 3.5, 1.5);
  }

  // Triple-ruled illuminated Tazhib Jadval borders
  const padX = 76;
  const padY = 82;
  ctx.strokeStyle = '#9a6e22';
  ctx.lineWidth = 5;
  ctx.strokeRect(padX, padY, w - padX * 2, h - padY * 2);

  ctx.strokeStyle = '#153462';
  ctx.lineWidth = 8;
  ctx.strokeRect(padX + 12, padY + 12, w - (padX + 12) * 2, h - (padY + 12) * 2);

  ctx.strokeStyle = '#d3a64c';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(padX + 24, padY + 24, w - (padX + 24) * 2, h - (padY + 24) * 2);

  // Subtle gold marginalia scroll (تشعیر) along outer margin
  const outerX = isRightPage ? w - 42 : 42;
  ctx.strokeStyle = 'rgba(188, 142, 54, 0.35)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(outerX, 220);
  for (let y = 260; y <= h - 220; y += 80) {
    ctx.quadraticCurveTo(outerX + (y % 160 === 0 ? 18 : -18), y - 20, outerX, y);
  }
  ctx.stroke();

  // Four jewel corner medallions
  const corners = [
    [padX + 12, padY + 12],
    [w - padX - 12, padY + 12],
    [padX + 12, h - padY - 12],
    [w - padX - 12, h - padY - 12],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#d5a84e';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c6c84';
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8e2a3';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Page footer badge
  ctx.fillStyle = '#623514';
  ctx.font = '600 32px Vazirmatn, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText(`۞  ${toPersianDigits(pageNumber)}  ۞`, w / 2, h - 42);
}

/**
 * Clean Sarlowh (سرلوح مذهب) crown dome banner at top of illuminated page.
 * Crown arch & decorative dots sit strictly ABOVE the top edge; ONLY one outer gold
 * stroke frames the cartouche so ZERO lines or dots ever cross tall IranNastaliq letters!
 */
function drawSarlowh(
  ctx,
  w,
  titleText,
  primaryColor = '#153462',
  { topY = 178, height = 152, fontSize = 62 } = {}
) {
  const cx = w / 2;
  const cartX = 180;
  const cartW = w - 360;
  const radius = height / 2;

  ctx.save();

  // 1. Crown dome arch drawn strictly ABOVE topY (bottom joins under the cartouche)
  ctx.fillStyle = primaryColor;
  ctx.strokeStyle = '#d8ae54';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 290, topY + 28);
  ctx.quadraticCurveTo(cx - 240, topY - 46, cx - 125, topY - 58);
  ctx.quadraticCurveTo(cx, topY - 102, cx + 125, topY - 58);
  ctx.quadraticCurveTo(cx + 240, topY - 46, cx + 290, topY + 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden crown petal dots strictly ABOVE top edge (minimum ~34px above topY)
  for (let i = -3; i <= 3; i++) {
    ctx.fillStyle = i === 0 ? '#238ba3' : '#f4d689';
    ctx.beginPath();
    ctx.arc(cx + i * 36, topY - 52 + Math.abs(i) * 4.5, i === 0 ? 10.5 : 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Solid filled pill cartouche layered OVER crown base (covers join seam completely!)
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.roundRect(cartX, topY, cartW, height, radius);
  ctx.fill();

  // Single crisp OUTER gold border only (zero inner border near text!)
  ctx.strokeStyle = '#dfb55c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(cartX, topY, cartW, height, radius);
  ctx.stroke();

  // Small decorative turquoise-gold diamond end-caps far left & right (well clear of title text)
  for (const ex of [cartX + 54, cartX + cartW - 54]) {
    const ey = topY + height / 2;
    ctx.fillStyle = '#dfb55c';
    ctx.beginPath();
    ctx.moveTo(ex, ey - 13);
    ctx.lineTo(ex + 13, ey);
    ctx.lineTo(ex, ey + 13);
    ctx.lineTo(ex - 13, ey);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1f7c92';
    ctx.beginPath();
    ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Clean vertically centered IranNastaliq title (auto-fits width cleanly)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#fbe8b0';
  const maxTextW = cartW - 190;
  let fs = fontSize;
  ctx.font = `${fs}px IranNastaliq, "Noto Nastaliq Urdu", serif`;
  while (fs > 40 && ctx.measureText(titleText).width > maxTextW) {
    fs -= 2;
    ctx.font = `${fs}px IranNastaliq, "Noto Nastaliq Urdu", serif`;
  }
  ctx.fillText(titleText, cx, topY + height * 0.50);
  ctx.restore();
}

function wrapLinesRTL(ctx, text, maxWidth, maxLines = 40) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';
  let truncated = false;
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) {
        truncated = true;
        current = '';
        break;
      }
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  if (truncated && lines.length) {
    let last = lines[lines.length - 1].replace(/[،؛.,:\s]+$/, '');
    while (last.length > 4 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, last.lastIndexOf(' ') > 0 ? last.lastIndexOf(' ') : last.length - 1);
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function drawWrappedRTL(ctx, text, x, startY, maxWidth, lineHeight, maxLines = 40) {
  const lines = wrapLinesRTL(ctx, text, maxWidth, maxLines);
  let y = startY;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function drawSealPill(ctx, cx, cy, label, { bg, border, text, width = 390, height = 50, fontSize = 26 } = {}) {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - width / 2, cy - height / 2, width, height, height / 2);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = text;
  ctx.font = `700 ${fontSize}px Vazirmatn, sans-serif`;
  ctx.fillText(label, cx, cy + 1);
  ctx.restore();
}

function drawSelectedGoldenHalo(ctx, w, h) {
  ctx.save();
  const padX = 56;
  const padY = 62;
  ctx.shadowColor = 'rgba(244, 198, 72, 0.85)';
  ctx.shadowBlur = 28;
  ctx.strokeStyle = '#f5cf64';
  ctx.lineWidth = 10;
  ctx.strokeRect(padX, padY, w - padX * 2, h - padY * 2);

  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#fff0b2';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(padX + 12, padY + 12, w - (padX + 12) * 2, h - (padY + 12) * 2);
  ctx.restore();
}

/**
 * Render the illuminated "CHOOSE_SIDE" sealed spread page (صفحهٔ راست یا چپ).
 */
export function renderChoicePreviewPageCanvas(canvas, ghazal, sideLabel, isRightPage) {
  renderUnifiedGhazalPageCanvas(canvas, ghazal, {
    isRightPage,
    status: 'preview',
    sideLabel,
  });
}

/**
 * Unified single-page Tazhib renderer (1536x2160 logical coordinates, scales cleanly to any canvas size):
 * Shows BOTH the FULL ghazal poem AND its concise meaning (shortMeaning + brief tabeer)
 * TOGETHER on ONE single illuminated page, with clean status styling for:
 *   'neutral' | 'selected' | 'unselected' | 'preview'
 */
export function renderUnifiedGhazalPageCanvas(
  canvas,
  ghazal,
  { isRightPage = true, status = 'neutral', sideLabel = '' } = {}
) {
  const cw = canvas.width;
  const ch = canvas.height;
  const ctx = canvas.getContext('2d');
  const w = 1536;
  const h = 2160;

  ctx.save();
  ctx.clearRect(0, 0, cw, ch);
  ctx.scale(cw / w, ch / h);

  const accent = isRightPage ? '#153462' : '#7b1426';
  const pageNum = ghazal.poemPage || ghazal.number * 2 + 1;

  drawIlluminatedPageBase(ctx, w, h, {
    isRightPage,
    pageNumber: pageNum,
    seed: ghazal.number * 37 + (isRightPage ? 3 : 7),
  });

  if (status === 'selected') {
    drawSelectedGoldenHalo(ctx, w, h);
  }

  // --- Preview state: sealed Tazhib mystery page inviting user's choice ---
  if (status === 'preview') {
    const headerTitle = sideLabel || (isRightPage ? 'صفحهٔ راست' : 'صفحهٔ چپ');
    drawSarlowh(ctx, w, headerTitle, accent, { topY: 184, height: 152, fontSize: 62 });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#6c2430';
    ctx.font = '600 30px Vazirmatn, sans-serif';
    ctx.fillText(`صفحهٔ ${toPersianDigits(pageNum)}   ۞   ${toPersianDigits(ghazal.beytCount)} بیت`, w / 2, 392);

    ctx.save();
    ctx.translate(w / 2, h / 2 + 24);
    const rays = 16;
    ctx.beginPath();
    for (let i = 0; i < rays * 2; i++) {
      const a = (i / (rays * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? 326 : 272;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.strokeStyle = '#d9ad54';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 224, 0, Math.PI * 2);
    ctx.fillStyle = '#f5e6c2';
    ctx.fill();
    ctx.strokeStyle = '#9c7124';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 200, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(182, 134, 48, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillStyle = accent;
    ctx.font = '144px IranNastaliq, "Noto Nastaliq Urdu", serif';
    ctx.fillText(isRightPage ? 'راست' : 'چپ', 0, -44);

    ctx.fillStyle = '#5c3114';
    ctx.font = '600 40px Vazirmatn, sans-serif';
    ctx.fillText(`غزل ${toPersianDigits(ghazal.number)}`, 0, 96);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#4e2710';
    ctx.font = '60px IranNastaliq, "Noto Nastaliq Urdu", serif';
    ctx.fillText('انتخاب با نیت شما', w / 2, h - 224);

    ctx.restore();
    return;
  }

  // --- Full Unified Ghazal Page (poem + shortMeaning + trimmed tabeer) ---
  const sarlowhTitle = ghazal.title || `غزل شمارهٔ ${toPersianDigits(ghazal.number)}`;
  drawSarlowh(ctx, w, sarlowhTitle, accent, { topY: 172, height: 150, fontSize: 64 });

  const hasBadge = status === 'selected' || status === 'unselected';
  const metaY = hasBadge ? 416 : 368;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#7b1a2c';
  ctx.font = '600 28px Vazirmatn, sans-serif';
  ctx.fillText(
    `باب «${ghazal.sectionLetter}»   •   ${toPersianDigits(ghazal.beytCount)} بیت   •   صفحهٔ ${toPersianDigits(pageNum)}`,
    w / 2,
    metaY
  );

  // Dynamic poem vs meaning vertical split so EVERY ghazal (1..25 beyts!) breathes cleanly
  const beyts = ghazal.beyts || [];
  const count = Math.max(1, beyts.length);
  const useNastaliq = count <= 10;
  const poemTop = hasBadge ? (useNastaliq ? 464 : 454) : (useNastaliq ? 426 : 416);
  let poemBottom = 1326;
  if (count >= 17) poemBottom = 1580;
  else if (count >= 15) poemBottom = 1526;
  else if (count >= 11) poemBottom = 1480;
  else if (count >= 9) poemBottom = 1404;

  const poemAvailH = poemBottom - poemTop;
  const rowStep = poemAvailH / count;

  let basePoemFont;
  if (useNastaliq) {
    basePoemFont = Math.min(55, Math.max(38, Math.floor(rowStep * 0.5)));
    if (count >= 9) basePoemFont = Math.min(basePoemFont, 48);
  } else {
    basePoemFont = Math.min(36, Math.max(24, Math.floor(rowStep * 0.56)));
    if (count >= 17) basePoemFont = Math.min(basePoemFont, 27);
  }

  const colPad = 130;
  const innerW = w - colPad * 2;
  const centerGap = 60;
  const maxColW = (innerW - centerGap) / 2;
  const rightCenter = w - colPad - maxColW / 2;
  const leftCenter = colPad + maxColW / 2;

  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';

  for (let i = 0; i < beyts.length; i++) {
    const b = beyts[i];
    const y = poemTop + rowStep * (i + 0.5);

    const drawFit = (text, cx) => {
      let fs = basePoemFont;
      const minFs = useNastaliq ? 28 : 19;
      ctx.font = useNastaliq
        ? `${fs}px IranNastaliq, "Noto Nastaliq Urdu", serif`
        : `600 ${fs}px Vazirmatn, sans-serif`;
      while (fs > minFs && ctx.measureText(text).width > maxColW) {
        fs -= 1.5;
        ctx.font = useNastaliq
          ? `${fs}px IranNastaliq, "Noto Nastaliq Urdu", serif`
          : `600 ${fs}px Vazirmatn, sans-serif`;
      }
      ctx.fillStyle = '#1f0e06';
      ctx.textAlign = 'center';
      ctx.fillText(text, cx, y);
    };

    drawFit(b.mesra1, rightCenter);
    drawFit(b.mesra2, leftCenter);

    // Delicate Shamsa diamond separating hemistichs
    const dr = count >= 17 ? 5 : 7;
    ctx.fillStyle = '#b98936';
    ctx.beginPath();
    ctx.moveTo(w / 2, y - dr);
    ctx.lineTo(w / 2 + dr, y);
    ctx.lineTo(w / 2, y + dr);
    ctx.lineTo(w / 2 - dr, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w / 2, y, Math.max(1.8, dr * 0.34), 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle ornamental divider between poem and meaning card
  const divY = poemBottom + 28;
  ctx.strokeStyle = 'rgba(156, 110, 38, 0.65)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(230, divY);
  ctx.lineTo(w / 2 - 40, divY);
  ctx.moveTo(w / 2 + 40, divY);
  ctx.lineTo(w - 230, divY);
  ctx.stroke();
  ctx.fillStyle = '#9a6818';
  ctx.textAlign = 'center';
  ctx.font = '28px Vazirmatn, sans-serif';
  ctx.fillText('❖', w / 2, divY + 1);

  // --- Anchored Meaning & Tabeer Box in Lower Zone ---
  const boxX = 128;
  const boxW = w - 256;
  const boxTop = poemBottom + 56;
  const boxBottom = h - 128;
  const boxH = Math.max(240, boxBottom - boxTop);

  ctx.fillStyle = 'rgba(255, 249, 234, 0.72)';
  ctx.strokeStyle = status === 'selected' ? 'rgba(218, 166, 52, 0.92)' : 'rgba(176, 128, 48, 0.6)';
  ctx.lineWidth = status === 'selected' ? 4 : 3;
  ctx.beginPath();
  ctx.roundRect(boxX, boxTop, boxW, boxH, 24);
  ctx.fill();
  ctx.stroke();

  const innerPadX = 36;
  const textMaxW = boxW - innerPadX * 2;
  const textRight = boxX + boxW - innerPadX;

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = accent;
  ctx.font = '700 30px Vazirmatn, sans-serif';
  ctx.fillText('۞  معنی و تعبیر', textRight, boxTop + 40);

  // Compose shortMeaning + concise tabeer fitted safely inside remaining card height
  const bodyTop = boxTop + 82;
  const bodyAvailH = Math.max(120, boxBottom - 26 - bodyTop);
  const shortText = (ghazal.shortMeaning || '').trim();
  const tabeerText = (ghazal.tabeer || '').trim();

  // Auto-select readable font size that fits shortMeaning fully + as much tabeer as cleanly fits
  const fontCandidates = [30, 28, 26, 24, 22];
  let chosenFs = 22;
  let chosenLh = 35;
  let shortLines = [];
  let tabeerLines = [];

  for (const fs of fontCandidates) {
    const lh = Math.round(fs * 1.56);
    const maxTotalLines = Math.max(2, Math.floor(bodyAvailH / lh));
    ctx.font = `500 ${fs}px Vazirmatn, sans-serif`;
    const sLines = shortText ? wrapLinesRTL(ctx, shortText, textMaxW, maxTotalLines) : [];
    const leftover = maxTotalLines - sLines.length - (sLines.length && tabeerText ? 1 : 0);
    const fitsShort = shortText ? sLines.length < maxTotalLines || sLines[sLines.length - 1].slice(-1) !== '…' : true;
    if (fitsShort && (leftover >= 2 || fs === 22)) {
      chosenFs = fs;
      chosenLh = lh;
      shortLines = sLines;
      if (tabeerText && leftover >= 1) {
        tabeerLines = wrapLinesRTL(ctx, tabeerText, textMaxW, leftover);
      } else {
        tabeerLines = [];
      }
      break;
    }
    if (fs === 22) {
      chosenFs = 22;
      chosenLh = lh;
      shortLines = sLines;
      tabeerLines = [];
    }
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#1f0c04';
  ctx.font = `500 ${chosenFs}px Vazirmatn, sans-serif`;
  let curY = bodyTop + chosenLh * 0.4;
  for (const line of shortLines) {
    ctx.fillText(line, textRight, curY);
    curY += chosenLh;
  }

  if (tabeerLines.length) {
    curY += Math.round(chosenLh * 0.35);
    ctx.strokeStyle = 'rgba(176, 128, 48, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(boxX + 60, curY - chosenLh * 0.52);
    ctx.lineTo(boxX + boxW - 60, curY - chosenLh * 0.52);
    ctx.stroke();

    ctx.fillStyle = '#3b1f10';
    ctx.font = `500 ${Math.max(20, chosenFs - 2)}px Vazirmatn, sans-serif`;
    for (const line of tabeerLines) {
      ctx.fillText(line, textRight, curY);
      curY += chosenLh;
    }
  }

  // --- Status overlay & quiet/hero top seal pill ---
  if (status === 'unselected') {
    // Subtle warm muted parchment wash keeping underlying text clearly legible
    ctx.fillStyle = 'rgba(222, 204, 170, 0.42)';
    ctx.fillRect(0, 0, w, h);

    drawSealPill(ctx, w / 2, 360, 'غزل مجاور • انتخاب نشده', {
      bg: 'rgba(110, 88, 60, 0.88)',
      border: '#d6be90',
      text: '#f8efdc',
      width: 390,
      height: 46,
      fontSize: 23,
    });
  } else if (status === 'selected') {
    drawSealPill(ctx, w / 2, 360, '✦  فال برگزیدهٔ شما  ✦', {
      bg: '#8a1226',
      border: '#f3cf6c',
      text: '#fff2be',
      width: 396,
      height: 48,
      fontSize: 25,
    });
  }

  ctx.restore();
}

/**
 * Render the RIGHT book page (ghazal poem) onto a 1536x2160 high-DPI canvas.
 */
export function renderPoemPageCanvas(canvas, ghazal) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  drawIlluminatedPageBase(ctx, w, h, {
    isRightPage: true,
    pageNumber: ghazal.poemPage,
    seed: ghazal.number * 17,
  });

  drawSarlowh(ctx, w, ghazal.title, '#153462', { topY: 178, height: 150, fontSize: 62 });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#7f1a2c';
  ctx.font = '600 32px Vazirmatn, sans-serif';
  ctx.fillText(`باب «${ghazal.sectionLetter}»   ۞   ${toPersianDigits(ghazal.beytCount)} بیت`, w / 2, 372);

  const beyts = ghazal.beyts;
  const count = beyts.length;
  const availTop = 428;
  const availBottom = h - 180;
  const availH = availBottom - availTop;
  const rowStep = availH / count;
  const maxMesraLen = Math.max(...beyts.flatMap((b) => [b.mesra1.length, b.mesra2.length]));

  const useNastaliq = count <= 14;
  let fontSize;
  if (useNastaliq) {
    fontSize = Math.min(72, Math.max(44, Math.floor(rowStep * 0.46)));
    if (maxMesraLen > 38) fontSize = Math.min(fontSize, 54);
    if (count >= 11) fontSize = Math.min(fontSize, 56);
  } else {
    fontSize = Math.min(42, Math.max(28, Math.floor(rowStep * 0.48)));
  }

  ctx.fillStyle = '#1f0e06';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';

  const colPad = 148;
  const innerW = w - colPad * 2;
  const rightCenter = w - colPad - innerW * 0.24;
  const leftCenter = colPad + innerW * 0.24;

  for (let i = 0; i < count; i++) {
    const b = beyts[i];
    const y = availTop + rowStep * (i + 0.5);

    ctx.font = useNastaliq
      ? `${fontSize}px IranNastaliq, "Noto Nastaliq Urdu", serif`
      : `600 ${fontSize}px Vazirmatn, sans-serif`;

    const maxColW = innerW * 0.465;
    const drawFit = (text, cx) => {
      let fs = fontSize;
      while (fs > 24 && ctx.measureText(text).width > maxColW) {
        fs -= 2;
        ctx.font = useNastaliq
          ? `${fs}px IranNastaliq, "Noto Nastaliq Urdu", serif`
          : `600 ${fs}px Vazirmatn, sans-serif`;
      }
      ctx.textAlign = 'center';
      ctx.fillText(text, cx, y);
    };

    drawFit(b.mesra1, rightCenter);
    drawFit(b.mesra2, leftCenter);

    ctx.fillStyle = '#b98936';
    ctx.beginPath();
    ctx.moveTo(w / 2, y - 8);
    ctx.lineTo(w / 2 + 8, y);
    ctx.lineTo(w / 2, y + 8);
    ctx.lineTo(w / 2 - 8, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#153462';
    ctx.beginPath();
    ctx.arc(w / 2, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f0e06';
  }
}

/**
 * Render the LEFT book page (meaning & interpretation) onto a 1536x2160 high-DPI canvas.
 */
export function renderMeaningPageCanvas(canvas, ghazal) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  drawIlluminatedPageBase(ctx, w, h, {
    isRightPage: false,
    pageNumber: ghazal.meaningPage,
    seed: ghazal.number * 29 + 5,
  });

  drawSarlowh(ctx, w, 'تعبیر و معنی فال', '#7b1426', { topY: 178, height: 150, fontSize: 62 });

  const textRight = w - 160;
  const textMaxW = w - 320;
  let y = 398;

  ctx.textAlign = 'right';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#7b1426';
  ctx.font = '700 40px Vazirmatn, sans-serif';
  ctx.fillText('۞  معنی و خلاصهٔ فال', textRight, y);
  y += 72;

  const shortText = ghazal.shortMeaning || ghazal.tabeer;
  ctx.font = '500 38px Vazirmatn, sans-serif';
  const sLines = wrapLinesRTL(ctx, shortText, textMaxW - 44, 8);
  const boxH = sLines.length * 66 + 52;
  ctx.fillStyle = 'rgba(255, 250, 236, 0.65)';
  ctx.strokeStyle = 'rgba(176, 128, 48, 0.58)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(138, y - 36, w - 276, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1f0c04';
  drawWrappedRTL(ctx, shortText, textRight - 22, y + 18, textMaxW - 44, 66, 8);
  y += boxH + 64;

  // Ornamental divider
  ctx.strokeStyle = 'rgba(156, 110, 38, 0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(260, y);
  ctx.lineTo(w - 260, y);
  ctx.stroke();
  ctx.fillStyle = '#8b5e18';
  ctx.textAlign = 'center';
  ctx.font = '36px Vazirmatn, sans-serif';
  ctx.fillText('❖', w / 2, y + 2);
  y += 84;

  ctx.textAlign = 'right';
  ctx.fillStyle = '#152f59';
  ctx.font = '700 40px Vazirmatn, sans-serif';
  ctx.fillText('۞  تعبیر فال', textRight, y);
  y += 76;

  ctx.fillStyle = '#1f0c04';
  ctx.font = '500 37px Vazirmatn, sans-serif';
  y = drawWrappedRTL(ctx, ghazal.tabeer, textRight, y, textMaxW, 65, 12);
  y += 42;

  if (ghazal.themes && ghazal.themes.length) {
    let chipX = textRight;
    const chipY = Math.min(y + 28, h - 320);
    ctx.font = '600 30px Vazirmatn, sans-serif';
    for (const label of ghazal.themes) {
      const tw = ctx.measureText(label).width + 54;
      if (chipX - tw < 145) break;
      ctx.fillStyle = 'rgba(123, 20, 38, 0.12)';
      ctx.strokeStyle = 'rgba(123, 20, 38, 0.48)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(chipX - tw, chipY - 32, tw, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5c0e1c';
      ctx.textAlign = 'center';
      ctx.fillText(label, chipX - tw / 2, chipY + 2);
      chipX -= tw + 20;
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#52290e';
  ctx.font = '600 30px Vazirmatn, sans-serif';
  ctx.fillText('برای خواندن نتیجهٔ تفأل به تفکیک نیت‌ها، دکمهٔ «مطالعهٔ کامل» را بزنید.', w / 2, h - 170);
}

/** Neutral cream parchment texture for mid-turn flipping leaves */
export function createBlankPageTexture() {
  const c = makeCanvas(512, 720);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#dfc798');
  g.addColorStop(0.2, '#f5e8c8');
  g.addColorStop(0.85, '#f2e2bc');
  g.addColorStop(1, '#e1c896');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 720);
  ctx.strokeStyle = 'rgba(176, 128, 48, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 34, 448, 652);
  return configureTexture(c);
}

/** Soft radial glow sprite for candle flames & golden sparkle motes */
export function createGlowTexture(inner = '#fff8cf', mid = 'rgba(255,168,54,0.55)', outer = 'rgba(255,90,10,0)') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.32, mid);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return configureTexture(c);
}
