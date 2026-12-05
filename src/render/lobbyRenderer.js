// 성역 렌더 — 세로 10×16. 정적인 것(하늘·탑·바닥·건물·라벨)은 오프스크린에 1회 캐싱하고,
// 매 프레임은 캐시 복사 + 살아있는 것(불빛·입자·영웅·말풍선·마법진)만 그린다.
import { lobbyLayout, tileRect } from './camera.js';
import { buildImage, heroChibi, ready, artGeneration } from './sprites.js';
import { C } from './palette.js';
import { footprint, facilitiesOf, layerOf, levelOf, synergies } from '../engine/lobby.js';
import { FACILITIES } from '../data/facilities.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { hash32 } from '../engine/prng.js';

const cache = { key: '', canvas: null, w: 0, h: 0, dpr: 1 };
let pendingLabels = [];
const walk = { actors: [], key: '' };
const bubbles = { seen: {} };
const particles = [];

function makeParticles() {
  particles.length = 0;
  for (let i = 0; i < 34; i++) {
    particles.push({
      x: (hash32(i, 3, 7, 1, 2) % 1000) / 1000,
      y: (hash32(i, 5, 9, 3, 4) % 1000) / 1000,
      sp: 0.004 + (hash32(i, 11, 13, 5, 6) % 100) / 26000,
      ph: (hash32(i, 17, 19, 7, 8) % 628) / 100,
      r: 0.7 + (hash32(i, 23, 29, 9, 10) % 100) / 90,
      gold: (hash32(i, 31, 37, 11, 12) % 100) > 38
    });
  }
}
makeParticles();

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function pill(ctx, x, y, text, opts) {
  opts = opts || {};
  ctx.font = '600 ' + (opts.size || 9.5) + 'px "Pretendard", -apple-system, system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 16;
  const h = 17;
  const px = x - w / 2;
  const py = y - h;
  ctx.fillStyle = opts.plaque ? 'rgba(6,9,14,0.88)' : 'rgba(5,8,13,0.78)';
  rr(ctx, px, py, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = opts.hot ? 'rgba(217,188,130,0.62)' : opts.plaque ? 'rgba(217,188,130,0.30)' : 'rgba(217,188,130,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (opts.dot) {
    ctx.fillStyle = opts.dot;
    ctx.beginPath();
    ctx.arc(px + 7, py + h / 2, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = opts.color || '#EDE8DC';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + (opts.dot ? 12 : 8), py + h / 2 + 0.5);
  ctx.textBaseline = 'alphabetic';
  return { x: px, y: py, w: w, h: h };
}

function buildCacheKey(G, layout, dpr) {
  const list = facilitiesOf(G, 1);
  let k = Math.round(layout.w) + 'x' + Math.round(layout.h) + '@' + dpr + '|' + G.seed + '|a' + artGeneration();
  for (let i = 0; i < list.length; i++) {
    k += '|' + list[i].id + ',' + list[i].x + ',' + list[i].y + ',' + list[i].rot + ',' + (levelOf(G, list[i].id) || 0);
  }
  const L = layerOf(G, 1);
  for (let i = 0; i < L.decor.length; i++) k += '|d' + L.decor[i].id + L.decor[i].x + ',' + L.decor[i].y + ',' + L.decor[i].rot;
  k += '|' + (G.master.roomName || '');
  return k;
}

function drawSky(ctx, G, layout) {
  const W = layout.w;
  const gy = layout.y0;
  const g = ctx.createLinearGradient(0, 0, 0, gy + 90);
  g.addColorStop(0, '#04060b');
  g.addColorStop(0.45, '#080d17');
  g.addColorStop(0.8, '#101827');
  g.addColorStop(1, '#161e2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, gy + 90);

  // 별
  for (let i = 0; i < 90; i++) {
    const x = (hash32(i, 2, 3, 5, 7) % 1000) / 1000 * W;
    const y = (hash32(i, 11, 13, 17, 19) % 1000) / 1000 * gy * 0.92;
    const a = 0.18 + (hash32(i, 23, 29, 31, 37) % 60) / 200;
    ctx.fillStyle = 'rgba(220,226,240,' + a.toFixed(2) + ')';
    ctx.fillRect(x, y, 1.1, 1.1);
  }
  // 달
  const mx = W * 0.79;
  const my = gy * 0.30;
  const mr = Math.max(13, W * 0.045);
  const mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.7);
  mg.addColorStop(0, 'rgba(240,228,190,0.26)');
  mg.addColorStop(1, 'rgba(240,228,190,0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, mr * 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#E8E2CC';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,175,160,0.35)';
  ctx.beginPath(); ctx.arc(mx - mr * 0.25, my + mr * 0.15, mr * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + mr * 0.3, my - mr * 0.2, mr * 0.14, 0, Math.PI * 2); ctx.fill();

  // 원경 능선과 폐허 도시
  ctx.fillStyle = 'rgba(10,15,23,0.96)';
  ctx.beginPath();
  ctx.moveTo(0, gy + 6);
  for (let x = 0; x <= W; x += W / 14) {
    const n = hash32(Math.round(x), 3, 5, 7, 9) % 100;
    ctx.lineTo(x, gy - 6 - n * 0.22);
  }
  ctx.lineTo(W, gy + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(7,11,17,0.98)';
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * W + ((hash32(i, 5, 7, 9, 11) % 20) - 10);
    const hh = 14 + (hash32(i, 13, 17, 19, 23) % 46);
    const ww = 8 + (hash32(i, 29, 31, 37, 41) % 16);
    ctx.fillRect(x, gy - hh, ww, hh + 6);
    if (i % 3 === 0) {
      ctx.fillStyle = 'rgba(217,188,130,0.30)';
      ctx.fillRect(x + ww * 0.4, gy - hh * 0.6, 1.6, 1.6);
      ctx.fillStyle = 'rgba(7,11,17,0.98)';
    }
  }
}

function drawTower(ctx, G, layout) {
  let gate = null;
  const list = facilitiesOf(G, 1);
  for (let i = 0; i < list.length; i++) if (list[i].id === 'gate') gate = list[i];
  const cx = layout.x0 + (gate ? (gate.x + 1.5) * layout.tw : layout.w / 2);
  const baseY = layout.y0 + (gate ? (gate.y + 2.4) * layout.th : layout.y0 + 80);
  const topY = Math.max(58, layout.y0 * 0.40);
  const bw = layout.tw * 2.7;
  const tw = layout.tw * 1.35;
  const midY = topY + (baseY - topY) * 0.55;

  const halo = ctx.createRadialGradient(cx, baseY - (baseY - topY) * 0.55, 8, cx, baseY - (baseY - topY) * 0.55, bw * 1.5);
  halo.addColorStop(0, 'rgba(90,120,170,0.16)');
  halo.addColorStop(1, 'rgba(90,120,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - bw * 1.6, topY - 20, bw * 3.2, baseY - topY + 20);
  const grad = ctx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
  grad.addColorStop(0, '#101724');
  grad.addColorStop(0.45, '#1b2434');
  grad.addColorStop(0.75, '#151d2a');
  grad.addColorStop(1, '#0b111a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2, baseY);
  ctx.lineTo(cx - tw / 2 - 8, midY);
  ctx.lineTo(cx - tw / 2 - 2, topY + 26);
  ctx.lineTo(cx - tw * 0.24, topY + 6);
  ctx.lineTo(cx, topY - 12);
  ctx.lineTo(cx + tw * 0.24, topY + 6);
  ctx.lineTo(cx + tw / 2 + 2, topY + 26);
  ctx.lineTo(cx + tw / 2 + 8, midY);
  ctx.lineTo(cx + bw / 2, baseY);
  ctx.closePath();
  ctx.fill();
  // 층별 테두리
  const tiers = [0.18, 0.42, 0.68];
  for (let i = 0; i < tiers.length; i++) {
    const ty = baseY - (baseY - topY) * tiers[i];
    const ww = bw * (1 - tiers[i] * 0.5);
    ctx.strokeStyle = 'rgba(217,188,130,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - ww / 2, ty);
    ctx.lineTo(cx + ww / 2, ty);
    ctx.stroke();
    ctx.fillStyle = 'rgba(28,38,52,0.9)';
    for (let b = 0; b < 5; b++) {
      const bx = cx - ww / 2 + (b + 0.5) * ww / 5;
      ctx.fillRect(bx - 2.4, ty - 4, 4.8, 4);
    }
  }
  ctx.strokeStyle = 'rgba(217,188,130,0.30)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 창
  for (let r = 0; r < 11; r++) {
    const t = r / 11;
    const y = baseY - (baseY - topY - 12) * t;
    const w = bw * (1 - t * 0.56);
    const cols = r < 4 ? 3 : 2;
    for (let c = 0; c < cols; c++) {
      const x = cx - w / 2 + w * (c + 0.5) / cols;
      const lit = hash32(r, c, 7, 11, 13) % 100 > 38;
      ctx.fillStyle = lit ? 'rgba(240,206,140,0.82)' : 'rgba(60,72,92,0.5)';
      ctx.fillRect(x - 2, y - 3, 4, 5.6);
      if (lit) {
        ctx.fillStyle = 'rgba(240,206,140,0.16)';
        ctx.fillRect(x - 4, y - 5, 8, 10);
      }
    }
  }
  // 뾰족 지붕과 등불
  ctx.strokeStyle = 'rgba(217,188,130,0.45)';
  ctx.beginPath(); ctx.moveTo(cx, topY - 30); ctx.lineTo(cx, topY - 8); ctx.stroke();
  const gl = ctx.createRadialGradient(cx, topY - 30, 1, cx, topY - 30, 26);
  gl.addColorStop(0, 'rgba(228,120,110,0.85)');
  gl.addColorStop(1, 'rgba(228,120,110,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(cx, topY - 30, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FF8A7C';
  ctx.beginPath(); ctx.arc(cx, topY - 30, 3.2, 0, Math.PI * 2); ctx.fill();

  // 안개
  const fog = ctx.createLinearGradient(0, baseY - 50, 0, baseY + 20);
  fog.addColorStop(0, 'rgba(90,110,140,0)');
  fog.addColorStop(1, 'rgba(90,110,140,0.10)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, baseY - 50, layout.w, 70);
}

function drawGround(ctx, G, layout) {
  const W = layout.w;
  const y0 = layout.y0;
  const bottom = y0 + layout.gh;
  // 성역 바닥 판
  const pg = ctx.createLinearGradient(0, y0 - 22, 0, bottom + 24);
  pg.addColorStop(0, '#1a232e');
  pg.addColorStop(0.15, '#141c26');
  pg.addColorStop(1, '#0a0f16');
  ctx.fillStyle = pg;
  ctx.fillRect(0, y0 - 26, W, bottom - y0 + 66);
  // 성벽 난간
  ctx.fillStyle = '#0c1119';
  ctx.fillRect(0, y0 - 34, W, 12);
  ctx.fillStyle = 'rgba(217,188,130,0.10)';
  ctx.fillRect(0, y0 - 34, W, 1);
  for (let x = 0; x < W; x += 26) {
    ctx.fillStyle = 'rgba(40,52,68,0.8)';
    ctx.fillRect(x, y0 - 46, 12, 12);
  }

  for (let y = 0; y < layout.gh / layout.th; y++) {
    for (let x = 0; x < 10; x++) {
      const r = tileRect(layout, x, y, 1, 1);
      const hsh = hash32(x, y, G.seed & 255, 3, 5) % 100;
      const path = (x >= 3 && x <= 6 && y >= 2 && y <= 12) || (x >= 2 && x <= 7 && (y === 12 || y === 13));
      ctx.fillStyle = path ? (hsh > 50 ? '#202731' : '#1c232d') : (hsh > 50 ? '#141c26' : '#111821');
      ctx.fillRect(r.x, r.y, r.w + 0.4, r.h + 0.4);
      if (path) {
        ctx.fillStyle = 'rgba(217,188,130,0.035)';
        ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.018)';
      ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1);
      if (hsh > 88) {
        ctx.fillStyle = 'rgba(60,74,92,0.28)';
        ctx.fillRect(r.x + r.w * 0.3, r.y + r.h * 0.5, r.w * 0.18, 1);
      }
    }
  }
  // 중앙 통로 — 문에서 광장, 광장에서 소환진
  ctx.fillStyle = 'rgba(201,178,130,0.055)';
  ctx.fillRect(layout.x0 + 3 * layout.tw, y0 + 2 * layout.th, 4 * layout.tw, 6 * layout.th);
  ctx.fillRect(layout.x0 + 3 * layout.tw, y0 + 11 * layout.th, 3 * layout.tw, 5 * layout.th);
  ctx.fillStyle = 'rgba(201,178,130,0.10)';
  ctx.fillRect(layout.x0 + 3 * layout.tw, y0 + 2 * layout.th, 1, 6 * layout.th);
  ctx.fillRect(layout.x0 + 7 * layout.tw, y0 + 2 * layout.th, 1, 6 * layout.th);

  // 먼 쪽 안개
  const fg = ctx.createLinearGradient(0, y0, 0, y0 + 120);
  fg.addColorStop(0, 'rgba(8,12,19,0.55)');
  fg.addColorStop(1, 'rgba(8,12,19,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, y0, W, 120);
}

function drawBuilding(ctx, G, f, layout) {
  const def = FACILITIES[f.id];
  if (!def) return;
  const fp = footprint(f.id, f.rot);
  const r = tileRect(layout, f.x, f.y, fp.w, fp.h);
  const lv = levelOf(G, f.id) || 1;

  // 대지 — 놓인 자리가 설계된 터로 보이게
  ctx.save();
  ctx.fillStyle = 'rgba(24,31,42,0.55)';
  rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,188,130,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(217,188,130,0.06)';
  ctx.fillRect(r.x + 4, r.y + r.h - 4, r.w - 8, 2);
  ctx.restore();

  // 접지 그림자
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, r.y + r.h - 3, r.w * 0.44, r.h * 0.14 + 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (f.id === 'gate') { drawGate(ctx, G, f, layout, r); return; }
  if (f.id === 'summon') { drawSummonBase(ctx, f, layout, r); return; }

  const img = buildImage(def.art);
  let topY = r.y;
  if (ready(img)) {
    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    let ww = r.w * 0.90;
    let hh = ww * ih / iw;
    const maxH = r.h * 1.04;
    if (hh > maxH) { hh = maxH; ww = hh * iw / ih; }
    const x = r.x + (r.w - ww) / 2;
    const y = r.y + r.h - hh + 2;
    topY = y;
    ctx.save();
    ctx.filter = 'saturate(0.92) brightness(0.94)';
    ctx.drawImage(img, x, y, ww, hh);
    ctx.restore();
    // 아래쪽 어둠 접지
    const ag = ctx.createLinearGradient(0, y + hh * 0.75, 0, y + hh);
    ag.addColorStop(0, 'rgba(6,9,14,0)');
    ag.addColorStop(1, 'rgba(6,9,14,0.44)');
    ctx.fillStyle = ag;
    ctx.fillRect(x, y + hh * 0.75, ww, hh * 0.25);
  } else {
    ctx.fillStyle = '#1b2534';
    rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 6);
    ctx.fill();
  }

  // 레벨 표시
  pendingLabels.push({ x: r.x + r.w / 2, y: r.y + r.h - 6, plaque: true, name: def.name + (def.lvMax > 1 ? ' · ' + lv : ''), dot: '#D9BC82' });
}

function drawGate(ctx, G, f, layout, r) {
  const cx = r.x + r.w / 2;
  const base = r.y + r.h;
  const w = r.w * 0.92;
  const h = r.h * 1.22;
  // 계단
  ctx.fillStyle = '#1b2431';
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, base);
  ctx.lineTo(cx - w * 0.36, base - 10);
  ctx.lineTo(cx + w * 0.36, base - 10);
  ctx.lineTo(cx + w / 2, base);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,188,130,0.20)';
  ctx.stroke();
  // 기둥
  ctx.fillStyle = '#101823';
  ctx.fillRect(cx - w * 0.42, base - h * 0.86, w * 0.16, h * 0.8);
  ctx.fillRect(cx + w * 0.26, base - h * 0.86, w * 0.16, h * 0.8);
  ctx.strokeStyle = 'rgba(217,188,130,0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - w * 0.42, base - h * 0.86, w * 0.16, h * 0.8);
  ctx.strokeRect(cx + w * 0.26, base - h * 0.86, w * 0.16, h * 0.8);
  // 상인방
  ctx.fillStyle = '#0d141d';
  ctx.fillRect(cx - w * 0.5, base - h * 0.98, w, h * 0.15);
  ctx.strokeStyle = 'rgba(217,188,130,0.42)';
  ctx.strokeRect(cx - w * 0.5, base - h * 0.98, w, h * 0.15);
  // 문틀 안쪽
  ctx.fillStyle = '#05080e';
  ctx.fillRect(cx - w * 0.26, base - h * 0.84, w * 0.52, h * 0.78);
  // 소용돌이(정적 베이스)
  const pg = ctx.createRadialGradient(cx, base - h * 0.44, 2, cx, base - h * 0.44, w * 0.28);
  pg.addColorStop(0, 'rgba(122,180,220,0.55)');
  pg.addColorStop(0.45, 'rgba(70,110,180,0.30)');
  pg.addColorStop(1, 'rgba(20,30,55,0)');
  ctx.fillStyle = pg;
  ctx.fillRect(cx - w * 0.26, base - h * 0.84, w * 0.52, h * 0.78);
  // 룬
  ctx.fillStyle = 'rgba(217,188,130,0.55)';
  ctx.font = '700 7px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('I  ·  II  ·  III', cx, base - h * 0.08);

  pendingLabels.push({ x: cx, y: r.y - 10, plaque: true, name: '탑의 문', dot: '#E47A6E', hot: true });
}

function drawSummonBase(ctx, f, layout, r) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const rad = Math.min(r.w, r.h) * 0.46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(217,188,130,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(127,214,196,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, rad * 0.78, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, rad * 0.44, 0, Math.PI * 2); ctx.stroke();
  // 삼각 룬
  ctx.strokeStyle = 'rgba(217,188,130,0.38)';
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + k * Math.PI * 2 / 3;
    const a2 = a + Math.PI * 2 / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rad * 0.92, Math.sin(a) * rad * 0.92);
    ctx.lineTo(Math.cos(a2) * rad * 0.92, Math.sin(a2) * rad * 0.92);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(217,188,130,0.10)';
  ctx.beginPath(); ctx.arc(0, 0, rad * 0.92, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  pendingLabels.push({ x: cx, y: r.y + r.h - 6, plaque: true, name: '소환진', dot: '#7FD6C4', hot: true });
}

const PROPS = [
  { x: 1.7, y: 2.2, t: 'pine', s: 1.05 }, { x: 7.5, y: 2.3, t: 'pine', s: 0.92 },
  { x: 8.7, y: 3.2, t: 'rock', s: 0.8 }, { x: 1.2, y: 9.3, t: 'pine', s: 0.9 },
  { x: 8.8, y: 5.4, t: 'bush', s: 1.0 }, { x: 8.7, y: 8.8, t: 'pine', s: 1.0 },
  { x: 2.1, y: 13.3, t: 'bush', s: 0.9 }, { x: 7.4, y: 14.4, t: 'pine', s: 1.08 },
  { x: 8.9, y: 14.2, t: 'rock', s: 0.7 }, { x: 1.2, y: 15.3, t: 'bush', s: 0.8 },
  { x: 6.9, y: 3.0, t: 'rock', s: 0.6 }, { x: 2.3, y: 12.6, t: 'bush', s: 0.7 }
];

function drawProp(ctx, p, layout) {
  const x = layout.x0 + (p.x + 0.5) * layout.tw;
  const y = layout.y0 + (p.y + 0.9) * layout.th;
  const sc = p.s * (layout.tw / 39);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 13 * sc, 4 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.t === 'pine') {
    ctx.fillStyle = '#131a1d';
    ctx.fillRect(x - 1.2 * sc, y - 10 * sc, 2.4 * sc, 10 * sc);
    for (let k = 0; k < 3; k++) {
      const w = (16 - k * 3.5) * sc;
      const yy = y - (12 + k * 10) * sc;
      ctx.fillStyle = k === 0 ? '#18261f' : k === 1 ? '#1b2c23' : '#203428';
      ctx.beginPath();
      ctx.moveTo(x, yy - 15 * sc);
      ctx.lineTo(x - w, yy + 4 * sc);
      ctx.lineTo(x + w, yy + 4 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(127,214,196,0.10)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (p.t === 'bush') {
    ctx.fillStyle = '#182620';
    ctx.beginPath();
    ctx.arc(x - 5 * sc, y - 4 * sc, 6 * sc, 0, Math.PI * 2);
    ctx.arc(x + 3 * sc, y - 3 * sc, 5 * sc, 0, Math.PI * 2);
    ctx.arc(x, y - 7 * sc, 5.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(127,214,196,0.08)';
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1c232b';
    ctx.beginPath();
    ctx.moveTo(x - 9 * sc, y);
    ctx.lineTo(x - 5 * sc, y - 9 * sc);
    ctx.lineTo(x + 3 * sc, y - 11 * sc);
    ctx.lineTo(x + 9 * sc, y - 3 * sc);
    ctx.lineTo(x + 6 * sc, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,188,130,0.10)';
    ctx.stroke();
  }
  ctx.restore();
}

function drawDecor(ctx, d, layout) {
  const def = FACILITIES[d.id];
  if (!def) return;
  const fp = footprint(d.id, d.rot || 0);
  const r = tileRect(layout, d.x, d.y, fp.w, fp.h);
  if (d.id === 'lamp') {
    const cx = r.x + r.w * 0.5;
    ctx.fillStyle = '#0e141d';
    ctx.fillRect(cx - 1.5, r.y + r.h * 0.35, 3, r.h * 0.6);
    const gl = ctx.createRadialGradient(cx, r.y + r.h * 0.3, 1, cx, r.y + r.h * 0.3, 20);
    gl.addColorStop(0, 'rgba(240,200,130,0.55)');
    gl.addColorStop(1, 'rgba(240,200,130,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(cx, r.y + r.h * 0.3, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F0C882';
    ctx.beginPath(); ctx.arc(cx, r.y + r.h * 0.3, 2.4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (d.id === 'flower') {
    ctx.fillStyle = 'rgba(28,44,36,0.55)';
    rr(ctx, r.x + 4, r.y + 5, r.w - 8, r.h - 10, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(127,214,196,0.12)';
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(217,188,130,0.55)' : 'rgba(150,180,160,0.45)';
      ctx.beginPath();
      ctx.arc(r.x + 7 + (i % 2) * (r.w - 14), r.y + 9 + i * (r.h - 18) / 4, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (d.id === 'banner') {
    ctx.fillStyle = '#0e141d';
    ctx.fillRect(r.x + r.w * 0.45, r.y, 2, r.h);
    ctx.fillStyle = 'rgba(140,60,60,0.85)';
    ctx.beginPath();
    ctx.moveTo(r.x + r.w * 0.45 + 2, r.y + 2);
    ctx.lineTo(r.x + r.w * 0.45 + 13, r.y + 5);
    ctx.lineTo(r.x + r.w * 0.45 + 2, r.y + 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(217,188,130,0.75)';
    ctx.fillRect(r.x + r.w * 0.45 + 5, r.y + 6, 2, 2);
    return;
  }
  const img = buildImage(def.art);
  if (ready(img)) {
    ctx.save();
    ctx.filter = 'saturate(0.8) brightness(0.9)';
    ctx.drawImage(img, r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(60,74,92,0.5)';
    ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
  }
}

// 건물 + 장식 + 영웅을 y 순서로 그리는 게 아니라, 건물/장식은 캐시에 한 번에 그린다.
function drawStatic(ctx, G, layout) {
  pendingLabels = [];
  drawSky(ctx, G, layout);
  drawTower(ctx, G, layout);
  drawGround(ctx, G, layout);
  const L = layerOf(G, 1);
  const list = facilitiesOf(G, 1);
  const objs = [];
  for (let i = 0; i < list.length; i++) objs.push({ kind: 'f', y: list[i].y + footprint(list[i].id, list[i].rot).h, d: list[i] });
  for (let i = 0; i < L.decor.length; i++) objs.push({ kind: 'd', y: L.decor[i].y + footprint(L.decor[i].id, L.decor[i].rot || 0).h, d: L.decor[i] });
  for (let i = 0; i < PROPS.length; i++) objs.push({ kind: 'p', y: PROPS[i].y, d: PROPS[i] });
  objs.sort(function (a, b) { return a.y - b.y; });
  for (let i = 0; i < objs.length; i++) {
    if (objs[i].kind === 'f') drawBuilding(ctx, G, objs[i].d, layout);
    else if (objs[i].kind === 'd') drawDecor(ctx, objs[i].d, layout);
    else drawProp(ctx, objs[i].d, layout);
  }
  // 라벨은 건물 위에 따로 그려 지붕에 가리지 않게 한다.
  for (let i = 0; i < pendingLabels.length; i++) {
    const l = pendingLabels[i];
    pill(ctx, l.x, l.y, l.name, { dot: l.dot, hot: l.hot, plaque: true });
  }
  // 비네트
  const vg = ctx.createRadialGradient(layout.w / 2, layout.h * 0.52, layout.h * 0.18, layout.w / 2, layout.h * 0.52, layout.h * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, layout.w, layout.h);
}

function ensureCache(G, layout, dpr) {
  const key = buildCacheKey(G, layout, dpr);
  if (cache.key === key && cache.canvas) return;
  const w = Math.max(1, Math.round(layout.w));
  const h = Math.max(1, Math.round(layout.h));
  const c = cache.canvas || document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  drawStatic(g, G, layout);
  cache.canvas = c;
  cache.key = key;
  cache.w = w;
  cache.h = h;
  cache.dpr = dpr;
}

function updateActors(G, now) {
  const aliveIds = [];
  for (let i = 0; i < G.order.length && aliveIds.length < 9; i++) {
    const h = G.heroes[G.order[i]];
    if (h && h.status !== 'dead') aliveIds.push(h.id);
  }
  const key = G.seed + ':' + aliveIds.join(',') + ':' + (G.master.roomName || '');
  const want = aliveIds.length;
  if (walk.key !== key || walk.actors.length !== want) {
    walk.key = key;
    walk.actors = [];
    const routes = [
      [[3.2, 12.2], [6.4, 12.2], [6.4, 8.6], [3.2, 8.6]],
      [[4.5, 5.2], [6.2, 4.6], [6.6, 7.2], [4.8, 7.6]],
      [[2.2, 15.0], [7.4, 15.0], [7.4, 13.2], [2.2, 13.2]],
      [[1.0, 9.2], [2.0, 9.2], [2.0, 12.4], [1.0, 12.4]]
    ];
    for (let i = 0; i < want; i++) {
      walk.actors.push({
        id: aliveIds[i],
        route: routes[i % routes.length],
        phase: (hash32(i, 5, 7, 11, 13) % 1000) / 1000,
        speed: 0.9 + (hash32(i, 17, 19, 23, 29) % 60) / 100
      });
    }
  }
  for (let i = 0; i < walk.actors.length; i++) {
    const a = walk.actors[i];
    const r = a.route;
    const total = r.length;
    const t = ((now / 1000) * a.speed * 0.09 + a.phase) % total;
    const seg = Math.floor(t);
    const f = t - seg;
    const p0 = r[seg % total];
    const p1 = r[(seg + 1) % total];
    const ease = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    a.x = p0[0] + (p1[0] - p0[0]) * ease;
    a.y = p0[1] + (p1[1] - p0[1]) * ease;
    a.flip = p1[0] < p0[0];
    a.bob = Math.sin(now / 190 + i * 1.7) * 1.2;
    a.moving = Math.abs(Math.sin(now / 500 + i)) > 0.25;
  }
}

function drawActors(ctx, G, layout, now) {
  updateActors(G, now);
  for (let i = 0; i < walk.actors.length; i++) {
    const a = walk.actors[i];
    const h = HERO_BY_ID[a.id];
    if (!h) continue;
    const x = layout.x0 + (a.x + 0.5) * layout.tw;
    const y = layout.y0 + (a.y + 0.95) * layout.th;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 12, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = heroChibi(h.art);
    const w = 40;
    const hh = 45;
    if (ready(img)) {
      ctx.save();
      ctx.filter = 'saturate(0.96) brightness(1.02)';
      if (a.flip) {
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -w / 2, y - hh + a.bob, w, hh);
      } else {
        ctx.drawImage(img, x - w / 2, y - hh + a.bob, w, hh);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#3a4a68';
      ctx.fillRect(x - 7, y - 26, 14, 26);
    }
    a.sx = x;
    a.sy = y;
  }
}

function drawLiving(ctx, G, layout, now) {
  // 마법진 회전
  const list = facilitiesOf(G, 1);
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (f.id === 'summon') {
      const fp = footprint('summon', 0);
      const r = tileRect(layout, f.x, f.y, fp.w, fp.h);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const rad = Math.min(r.w, r.h) * 0.46;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(now / 7000);
      ctx.strokeStyle = 'rgba(127,214,196,0.42)';
      ctx.lineWidth = 1;
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rad * 0.82, Math.sin(a) * rad * 0.82);
        ctx.lineTo(Math.cos(a) * rad * 0.95, Math.sin(a) * rad * 0.95);
        ctx.stroke();
      }
      ctx.restore();
      const pulse = 0.16 + Math.sin(now / 900) * 0.05;
      const pg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      pg.addColorStop(0, 'rgba(127,214,196,' + pulse.toFixed(2) + ')');
      pg.addColorStop(1, 'rgba(127,214,196,0)');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
    }
    if (f.id === 'gate') {
      const fp = footprint('gate', 0);
      const r = tileRect(layout, f.x, f.y, fp.w, fp.h);
      const cx = r.x + r.w / 2;
      const base = r.y + r.h;
      const w = r.w * 0.52;
      const hh = r.h * 0.78;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - w / 2, base - hh, w, hh);
      ctx.clip();
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = 'rgba(150,200,240,' + (0.16 + k * 0.06) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const rr2 = w * (0.16 + k * 0.12);
        for (let a = 0; a < Math.PI * 4; a += 0.12) {
          const rad2 = rr2 * (1 + a / 26);
          const xx = cx + Math.cos(a + now / (700 + k * 220)) * rad2;
          const yy = base - hh / 2 + Math.sin(a + now / (700 + k * 220)) * rad2 * 0.7;
          if (a === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 촛불 흔들림
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const fx = X_LIGHTS[i];
    const fy = Y_LIGHTS[i];
    if (fx == null) continue;
    const x = layout.x0 + fx * layout.tw;
    const y = layout.y0 + fy * layout.th;
    const fl = 0.06 + Math.abs(Math.sin(now / 300 + i)) * 0.05;
    const gl = ctx.createRadialGradient(x, y, 1, x, y, 46);
    gl.addColorStop(0, 'rgba(242,196,120,' + fl.toFixed(3) + ')');
    gl.addColorStop(1, 'rgba(242,196,120,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // 부유 입자
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const x = (p.x * layout.w + Math.sin(now / 2600 + p.ph) * 14 + layout.w) % layout.w;
    const y = layout.y0 + (((p.y * 1000 + now * p.sp) % 1000) / 1000) * layout.gh;
    const a = 0.10 + 0.30 * (1 - Math.abs(y - (layout.y0 + layout.gh * 0.5)) / (layout.gh * 0.7));
    ctx.fillStyle = p.gold ? 'rgba(240,210,150,' + Math.max(0.05, a).toFixed(2) + ')' : 'rgba(140,220,210,' + Math.max(0.04, a * 0.8).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
const X_LIGHTS = [9.5, 9.5, 9.5, 6.5, 0.5, 0.5];
const Y_LIGHTS = [0.5, 6.5, 12.5, 15.5, 15.5, 0.5];

function drawBubbles(ctx, G, layout, now) {
  const list = G.world.bubbles || [];
  if (list.length === 0) return;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    const key = b.heroId + ':' + b.at + ':' + (b.text || '');
    if (!bubbles.seen[key]) {
      if (Object.keys(bubbles.seen).length > 40) bubbles.seen = {};
      bubbles.seen[key] = now;
    }
    const age = (now - bubbles.seen[key]) / 1000;
    if (age > 8) continue;
    let actor = null;
    for (let k = 0; k < walk.actors.length; k++) if (walk.actors[k].id === b.heroId) actor = walk.actors[k];
    if (!actor || !actor.sx) continue;
    const alpha = age < 6 ? 1 : 1 - (age - 6) / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 9.5px "Pretendard", -apple-system, system-ui, sans-serif';
    const tw = Math.min(180, ctx.measureText(b.text).width);
    const w = tw + 18;
    const h = 24;
    const x = Math.max(6, Math.min(layout.w - w - 6, actor.sx - w / 2));
    const y = actor.sy - 46 - Math.min(30, age * 2);
    ctx.fillStyle = 'rgba(9,13,21,0.92)';
    rr(ctx, x, y, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,188,130,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(actor.sx - 4, y + h);
    ctx.lineTo(actor.sx, y + h + 5);
    ctx.lineTo(actor.sx + 4, y + h);
    ctx.closePath();
    ctx.fillStyle = 'rgba(9,13,21,0.92)';
    ctx.fill();
    ctx.fillStyle = '#EDE8DC';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, x + 9, y + h / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }
}

function drawEdit(ctx, G, layout, opts) {
  if (!opts || !opts.edit) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(110,150,232,0.20)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 10; x++) {
    const px = layout.x0 + x * layout.tw + 0.5;
    ctx.beginPath(); ctx.moveTo(px, layout.y0); ctx.lineTo(px, layout.y0 + layout.gh); ctx.stroke();
  }
  for (let y = 0; y <= 16; y++) {
    const py = layout.y0 + y * layout.th + 0.5;
    ctx.beginPath(); ctx.moveTo(layout.x0, py); ctx.lineTo(layout.x0 + layout.gw, py); ctx.stroke();
  }
  // 시너지 하이라이트
  const list = facilitiesOf(G, 1);
  const syn = synergies(G, 1);
  for (let i = 0; i < syn.length; i++) {
    const a = list.filter(function (f) { return f.id === syn[i].a; })[0];
    const b = list.filter(function (f) { return f.id === syn[i].b; })[0];
    if (!a || !b) continue;
    const fa = footprint(a.id, a.rot);
    const fb = footprint(b.id, b.rot);
    const ra = tileRect(layout, a.x, a.y, fa.w, fa.h);
    const rb = tileRect(layout, b.x, b.y, fb.w, fb.h);
    const col = syn[i].negative ? 'rgba(228,87,76,0.55)' : 'rgba(127,214,196,0.55)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(ra.x + ra.w / 2, ra.y + ra.h / 2);
    ctx.lineTo(rb.x + rb.w / 2, rb.y + rb.h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = col;
    ctx.strokeRect(ra.x + 1, ra.y + 1, ra.w - 2, ra.h - 2);
    ctx.strokeRect(rb.x + 1, rb.y + 1, rb.w - 2, rb.h - 2);
  }
  if (opts.selected) {
    const f = list.filter(function (x) { return x.id === opts.selected; })[0];
    if (f) {
      const fp = footprint(f.id, f.rot);
      const r = tileRect(layout, f.x, f.y, fp.w, fp.h);
      ctx.strokeStyle = '#D9BC82';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      ctx.fillStyle = 'rgba(217,188,130,0.08)';
      ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
  }
  if (opts.ghost) {
    const fp = footprint(opts.ghost.id, opts.ghost.rot || 0);
    const r = tileRect(layout, opts.ghost.x, opts.ghost.y, fp.w, fp.h);
    ctx.fillStyle = opts.ghost.ok ? 'rgba(110,150,232,0.25)' : 'rgba(228,87,76,0.22)';
    ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    ctx.strokeStyle = opts.ghost.ok ? '#6E96E8' : '#E4574C';
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  }
  // 이동 가능 표시
  if (opts.pick) {
    ctx.fillStyle = 'rgba(217,188,130,0.05)';
    ctx.fillRect(layout.x0, layout.y0, layout.gw, layout.gh);
  }
  ctx.restore();
}

export function renderLobby(ctx, G, layer, opts, now, w, h, dpr) {
  const layout = lobbyLayout(w, h);
  ensureCache(G, layout, dpr || 1);
  if (cache.canvas) {
    ctx.drawImage(cache.canvas, 0, 0, cache.w, cache.h);
  }
  drawLiving(ctx, G, layout, now);
  drawActors(ctx, G, layout, now);
  drawBubbles(ctx, G, layout, now);
  drawEdit(ctx, G, layout, opts);
  return layout;
}

export function hitFacility(G, px, py, layout) {
  const p = { x: (px - layout.x0) / layout.tw, y: (py - layout.y0) / layout.th };
  const list = facilitiesOf(G, 1);
  for (let i = list.length - 1; i >= 0; i--) {
    const f = list[i];
    const fp = footprint(f.id, f.rot);
    if (p.x >= f.x && p.x < f.x + fp.w && p.y >= f.y && p.y < f.y + fp.h) return f;
  }
  return null;
}

export function pickHeroAt(px, py, layout) {
  let best = null;
  let bd = 26;
  for (let i = 0; i < walk.actors.length; i++) {
    const a = walk.actors[i];
    if (!a.sx) continue;
    const d = Math.hypot(px - a.sx, py - (a.sy - 14));
    if (d < bd) { bd = d; best = a; }
  }
  return best ? { id: best.id, x: best.sx, y: best.sy } : null;
}

export function resetLobbyView() {
  walk.actors = [];
  walk.key = '';
  cache.key = '';
  bubbles.seen = {};
}
