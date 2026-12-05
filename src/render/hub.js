// 성역(가로) — 《픽 미 업!》 원작풍 밝은 타운홀. 단계별 베이스 위에 건물 스프라이트와 걷는 치비.
import { img, drawCover, buildArt, chibi, drawFit } from './assets.js';
import { FACILITIES, START_LAYOUT } from '../data/facilities.js';

const STAGE_SRC = [
  'assets/lobby/lobby_day_lv1.webp',  // Lv1~3 — 목책·흙바닥·천막
  'assets/lobby/lobby_day_lv3.webp',  // Lv4~5 — 목조+석조 혼재, 공사 중
  'assets/lobby/lobby_day_lv6.webp'   // Lv6+  — 하얀 석조 성벽 광장
];
let stageNow = 0;
let stagePrev = 0;
let fadeStart = -1e9;

function stageFor(lv) {
  if (lv >= 6) return 2;   // 하얀 석조 성벽 광장
  if (lv >= 4) return 1;   // 목조+석조, 공사 중
  return 0;                // 목책·흙바닥 천막
}

function pos(G, f) {
  return (G.sanctum.layout && G.sanctum.layout[f.id]) || START_LAYOUT[f.id] || f;
}

function seeded(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function drawStage(ctx, W, H, idx) {
  if (drawCover(ctx, img(STAGE_SRC[idx]), 0, 0, W, H)) return true;
  // 이미지가 아직 없을 때의 대체 하늘
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#7FC4EC');
  sky.addColorStop(0.55, '#CFE9F5');
  sky.addColorStop(0.62, '#8FBF6E');
  sky.addColorStop(1, '#5E8C4A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  return false;
}

function drawLight(ctx, W, H, now) {
  // 오른쪽 위 햇빛
  const sun = ctx.createRadialGradient(W * 0.86, -H * 0.1, 10, W * 0.86, -H * 0.1, W * 0.55);
  sun.addColorStop(0, 'rgba(255,248,214,0.36)');
  sun.addColorStop(0.5, 'rgba(255,244,205,0.10)');
  sun.addColorStop(1, 'rgba(255,244,205,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);
  // 가장자리 비네트 — UI 가독성
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.55, Math.min(W, H) * 0.35, W * 0.5, H * 0.55, Math.max(W, H) * 0.72);
  vig.addColorStop(0, 'rgba(10,16,22,0)');
  vig.addColorStop(1, 'rgba(10,16,22,0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  // 바닥 그늘 — 건물과 UI가 뜨지 않게
  const gr = ctx.createLinearGradient(0, H * 0.6, 0, H);
  gr.addColorStop(0, 'rgba(20,26,18,0)');
  gr.addColorStop(1, 'rgba(20,26,18,0.26)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, H * 0.6, W, H * 0.4);
  // 부유하는 빛가루
  for (let i = 0; i < 16; i++) {
    const px = (seeded(i * 3.3) * W + now * 4 * (0.3 + seeded(i))) % W;
    const py = H * 0.25 + seeded(i * 7.1) * H * 0.6 - ((now * 9 + i * 27) % (H * 0.4));
    ctx.fillStyle = 'rgba(255,248,214,' + (0.12 + 0.10 * seeded(i)) + ')';
    ctx.beginPath(); ctx.arc(px, py, 1.2 + seeded(i * 5) * 1.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawHub(ctx, W, H, G, t) {
  const now = t / 1000;
  const want = stageFor(G.sanctum.lv || 1);
  if (want !== stageNow) {
    stagePrev = stageNow;
    stageNow = want;
    fadeStart = now;
  }
  const k = Math.min(1, (now - fadeStart) / 0.7);
  if (k >= 1) {
    drawStage(ctx, W, H, stageNow);
  } else {
    drawStage(ctx, W, H, stagePrev);
    ctx.save();
    ctx.globalAlpha = k;
    drawStage(ctx, W, H, stageNow);
    ctx.restore();
  }

  // 성역 바닥 그림자·광원 정리
  drawLight(ctx, W, H, now);

  // 건물 — y 순 정렬 (뒤쪽부터)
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
    const w = Math.max(34, f.w * W * 1.05);
    const h = w * 0.95;
    const x = p.x * W - w / 2;
    const y = p.y * H - h;
    ctx.save();
    ctx.fillStyle = 'rgba(24,32,20,0.32)';
    ctx.beginPath(); ctx.ellipse(p.x * W, p.y * H + 1, w * 0.44, w * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    if (f.sprite) {
      const ok = drawFit(ctx, buildArt(f.sprite), x, y, w, h, true);
      if (!ok) {
        ctx.fillStyle = '#E8DFC9'; ctx.fillRect(x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.7);
        ctx.strokeStyle = 'rgba(120,96,58,0.7)'; ctx.strokeRect(x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.7);
      }
    } else {
      // 추모비
      ctx.fillStyle = '#CFC7B4';
      ctx.fillRect(p.x * W - w * 0.12, y + h * 0.15, w * 0.24, h * 0.85);
      ctx.fillStyle = 'rgba(120,96,58,0.5)';
      ctx.fillRect(p.x * W - w * 0.16, y + h * 0.08, w * 0.32, h * 0.08);
    }
    // 아래쪽 부드러운 접지 그림자
    ctx.fillStyle = 'rgba(24,32,20,0.18)';
    ctx.beginPath(); ctx.ellipse(p.x * W, p.y * H, w * 0.34, w * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 걷는 치비
  const walkers = [];
  for (let i = 0; i < G.order.length && walkers.length < 5; i++) {
    const h = G.heroes[G.order[i]];
    if (h && h.status !== 'injured') walkers.push(h);
  }
  for (let i = 0; i < walkers.length; i++) {
    const h = walkers[i];
    const phase = now * 0.18 + i * 1.9;
    const cx = W * (0.3 + 0.09 * i) + Math.sin(phase) * W * 0.055;
    const cy = H * (0.83 + 0.02 * (i % 3)) + Math.abs(Math.sin(phase * 2)) * -2;
    const size = Math.min(56, Math.max(34, H * 0.16));
    ctx.fillStyle = 'rgba(24,32,20,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 1, size * 0.2, size * 0.055, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(20,26,18,0.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    const ok = drawFit(ctx, chibi(h.art), cx - size / 2, cy - size, size, size, true);
    ctx.restore();
    if (!ok) {
      ctx.fillStyle = '#3A4458'; ctx.fillRect(cx - size * 0.18, cy - size, size * 0.36, size);
    }
    if (h.lastEvent === 'petition') {
      const bw = 46, bh = 14;
      ctx.fillStyle = 'rgba(255,252,242,0.95)';
      ctx.strokeStyle = 'rgba(120,96,58,0.55)';
      ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy - size - 16, bw, bh, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5C4626'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('…청원', cx, cy - size - 6);
    }
  }

  // 꽃잎 — 아주 옅게
  for (let i = 0; i < 10; i++) {
    const px = (seeded(i * 11) * W + now * 10) % W;
    const py = (seeded(i * 17) * H + now * 14) % H;
    ctx.fillStyle = 'rgba(255,235,225,0.35)';
    ctx.beginPath(); ctx.ellipse(px, py, 2, 1.2, now + i, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'left';
}
