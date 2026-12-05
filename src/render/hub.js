// 성역(가로) — 절차적 하늘·땅 위에 건물 스프라이트와 걷는 치비.
import { buildArt, chibi, charArt, drawFit } from './assets.js';
import { FACILITIES, START_LAYOUT } from '../data/facilities.js';
import { PERSONA_NAME } from '../data/heroes.js';

function pos(G, f) {
  const p = (G.sanctum.layout && G.sanctum.layout[f.id]) || START_LAYOUT[f.id] || f;
  return p;
}

function seeded(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}


function drawPine(ctx, x, y, h, tint) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, h * 0.20, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tint || '#0E1A16';
  for (let i = 0; i < 3; i++) {
    const w = h * (0.26 - i * 0.05);
    const yy = y - h * (0.18 + i * 0.24);
    ctx.beginPath(); ctx.moveTo(x, yy - h * 0.34); ctx.lineTo(x - w, yy); ctx.lineTo(x + w, yy); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(150,175,140,0.08)';
  ctx.beginPath(); ctx.moveTo(x, y - h * 0.92); ctx.lineTo(x - h * 0.08, y - h * 0.55); ctx.lineTo(x + h * 0.02, y - h * 0.55); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPlaza(ctx, W, H, now) {
  const cx = W * 0.46, cy = H * 0.80;
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, W * 0.34);
  g.addColorStop(0, 'rgba(217,188,130,0.10)');
  g.addColorStop(1, 'rgba(217,188,130,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.36, H * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(217,188,130,0.13)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.24, H * 0.085, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.15, H * 0.052, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * W * 0.15, cy + Math.sin(a) * H * 0.052);
    ctx.lineTo(cx + Math.cos(a) * W * 0.24, cy + Math.sin(a) * H * 0.085);
    ctx.stroke();
  }
  // fountain
  ctx.fillStyle = 'rgba(30,38,52,0.9)';
  ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.045, H * 0.022, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(127,214,196,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy - 2, W * 0.032, H * 0.014, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const t = (now * 0.6 + i * 1.3) % 1;
    ctx.fillStyle = 'rgba(150,220,205,' + (0.35 * (1 - t)) + ')';
    ctx.fillRect(cx - 1, cy - 4 - t * 14, 1.5, 2);
  }
  // paths
  ctx.strokeStyle = 'rgba(217,188,130,0.07)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const paths = [[0.815, 0.64, 0.55, 0.78], [0.60, 0.50, 0.50, 0.78], [0.135, 0.57, 0.40, 0.80], [0.345, 0.64, 0.40, 0.79]];
  for (let i = 0; i < paths.length; i++) {
    const p = paths[i];
    ctx.beginPath(); ctx.moveTo(W * p[0], H * p[1]);
    ctx.quadraticCurveTo(W * (p[0] + p[2]) / 2, H * (p[1] + p[3]) / 2 - 8, W * p[2], H * p[3]);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHub(ctx, W, H, G, t) {
  const now = t / 1000;
  // 하늘
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070B14');
  sky.addColorStop(0.45, '#0B1220');
  sky.addColorStop(0.72, '#141A24');
  sky.addColorStop(1, '#0A0C10');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 별
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const sx = seeded(i) * W;
    const sy = seeded(i + 91) * H * 0.55;
    const a = 0.25 + 0.35 * Math.abs(Math.sin(now * 0.4 + i));
    ctx.fillStyle = 'rgba(230,224,200,' + a + ')';
    ctx.fillRect(sx, sy, 1.2, 1.2);
  }
  ctx.restore();

  // 달
  const mx = W * 0.24, my = H * 0.17, mr = Math.min(W, H) * 0.045;
  const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4);
  glow.addColorStop(0, 'rgba(220,210,175,0.30)');
  glow.addColorStop(1, 'rgba(220,210,175,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(mx, my, mr * 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(236,228,202,0.85)';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,172,145,0.35)';
  ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.22, 0, Math.PI * 2); ctx.fill();

  // 먼 산
  ctx.fillStyle = '#0B1018';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.62);
  for (let x = 0; x <= W; x += W / 24) {
    const y = H * 0.62 - Math.abs(Math.sin(x * 0.006)) * H * 0.07 - seeded(x) * H * 0.02;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  // 탑 실루엣 (오른쪽)
  drawTower(ctx, W * 0.855, H * 0.12, W * 0.075, H * 0.48, now);

  // 땅
  const ground = ctx.createLinearGradient(0, H * 0.42, 0, H);
  ground.addColorStop(0, '#15181D');
  ground.addColorStop(1, '#0A0B0E');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.46);
  for (let x = 0; x <= W; x += W / 30) ctx.lineTo(x, H * 0.46 + Math.sin(x * 0.02) * 5);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  // 성역 바닥 판석
  ctx.save();
  ctx.strokeStyle = 'rgba(217,188,130,0.055)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const y = H * (0.56 + i * 0.034);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();

  drawPlaza(ctx, W, H, now);
  const trees = [[0.025, 0.44, 30], [0.29, 0.42, 26], [0.735, 0.42, 22], [0.985, 0.46, 32], [0.985, 0.66, 26], [0.02, 0.88, 28]];
  trees.sort(function (a, b) { return a[1] - b[1]; });
  for (let i = 0; i < trees.length; i++) drawPine(ctx, W * trees[i][0], H * trees[i][1], trees[i][2], '#0C1613');

  // 건물 — y 순 정렬
  const list = FACILITIES.filter(function (f) {
    if (f.id === 'submaster' && G.sanctum.lv < 5) return false;
    if (f.id === 'altar' && G.sanctum.lv < 6) return false;
    if (f.id === 'mine' && G.sanctum.lv < 2) return false;
    return true;
  }).map(function (f) { return { f: f, p: pos(G, f) }; });
  list.sort(function (a, b) { return a.p.y - b.p.y; });
  for (let i = 0; i < list.length; i++) {
    const f = list[i].f;
    const p = list[i].p;
    const w = Math.max(34, f.w * W);
    const h = w * 0.95;
    const x = p.x * W - w / 2;
    const y = p.y * H - h;
    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(p.x * W, p.y * H, w * 0.42, w * 0.10, 0, 0, Math.PI * 2); ctx.fill();
    if (f.sprite) {
      const ok = drawFit(ctx, buildArt(f.sprite), x, y, w, h, true);
      if (!ok) {
        ctx.fillStyle = '#1A2130'; ctx.fillRect(x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.7);
        ctx.strokeStyle = 'rgba(217,188,130,0.5)'; ctx.strokeRect(x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.7);
      }
    } else {
      // 추모비
      ctx.fillStyle = '#20262F';
      ctx.fillRect(p.x * W - w * 0.12, y + h * 0.15, w * 0.24, h * 0.85);
      ctx.fillStyle = 'rgba(217,188,130,0.35)';
      ctx.fillRect(p.x * W - w * 0.16, y + h * 0.08, w * 0.32, h * 0.08);
    }
    // 불빛
    const flick = 0.5 + 0.5 * Math.sin(now * 3 + i * 1.7);
    ctx.fillStyle = 'rgba(240,196,120,' + (0.05 + flick * 0.05) + ')';
    ctx.beginPath(); ctx.ellipse(p.x * W, p.y * H - h * 0.15, w * 0.55, h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }

  // 걷는 치비
  const walkers = [];
  for (let i = 0; i < G.order.length && walkers.length < 5; i++) {
    const h = G.heroes[G.order[i]];
    if (h && h.status !== 'injured') walkers.push(h);
  }
  for (let i = 0; i < walkers.length; i++) {
    const h = walkers[i];
    const phase = now * 0.12 + i * 1.9;
    const cx = W * (0.28 + 0.10 * i) + Math.sin(phase) * W * 0.07;
    const cy = H * (0.82 + 0.025 * (i % 3)) + Math.cos(phase * 1.7) * 2;
    const size = Math.min(62, Math.max(38, H * 0.18));
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 1, size * 0.22, size * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 7;
    const ok = drawFit(ctx, chibi(h.art), cx - size / 2, cy - size, size, size, true);
    ctx.restore();
    if (!ok) {
      ctx.fillStyle = '#2A3346'; ctx.fillRect(cx - size * 0.2, cy - size, size * 0.4, size);
    }
    if (h.lastEvent === 'petition') {
      ctx.fillStyle = 'rgba(10,14,22,0.9)';
      ctx.strokeStyle = 'rgba(217,188,130,0.5)';
      const bw = 46, bh = 14;
      ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy - size - 16, bw, bh, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#D9BC82'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('…청원', cx, cy - size - 6);
    }
  }

  // 횃불 입자
  for (let i = 0; i < 18; i++) {
    const px = seeded(i * 3.3) * W;
    const py = H * 0.55 + seeded(i * 7.1) * H * 0.35 - ((now * 8 + i * 20) % (H * 0.25));
    ctx.fillStyle = 'rgba(230,190,120,' + (0.10 + 0.10 * seeded(i)) + ')';
    ctx.fillRect(px, py, 1.3, 1.3);
  }
  ctx.textAlign = 'left';
}

function drawTower(ctx, x, y, w, h, now) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,9,14,0.92)';
  ctx.beginPath();
  ctx.moveTo(x - w, y + h);
  ctx.lineTo(x - w * 0.55, y + h * 0.22);
  ctx.lineTo(x - w * 0.2, y + h * 0.36);
  ctx.lineTo(x, y);
  ctx.lineTo(x + w * 0.2, y + h * 0.36);
  ctx.lineTo(x + w * 0.55, y + h * 0.22);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(232,198,130,' + (0.25 + 0.1 * Math.sin(now * 1.3)) + ')';
  ctx.fillRect(x - 1, y + h * 0.46, 2.5, 4);
  ctx.fillRect(x - 1, y + h * 0.62, 2.5, 4);
  ctx.restore();
}
