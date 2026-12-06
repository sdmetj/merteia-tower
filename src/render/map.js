// 스테이지 맵 렌더 — 지형 지도 위에 길과 거점, 순찰, 부대 깃발을 올린다.
import { TERRAIN } from '../data/balance.js';
import { img, drawCover } from './assets.js';

// 거점 종류별 표식 — 지도만 봐도 무엇을 하러 가는 곳인지 읽히게.
const MARK = {
  start: { icon: 'flag', label: '출발', color: '#8FD3C4' },
  goal: { icon: 'crown', label: '목표', color: '#F2D48B' },
  capture: { icon: 'banner', label: '거점', color: '#7FD6C4' },
  recon: { icon: 'lens', label: '조사', color: '#9DB4F0' },
  supply: { icon: 'box', label: '보급', color: '#E8BE7E' },
  shrine: { icon: 'gem', label: '성소', color: '#C4A8F0' },
  trap: { icon: 'warn', label: '위험', color: '#E8A090' },
  hide: { icon: 'leaf', label: '은신처', color: '#A9CF92' },
  patrol: { icon: 'swords', label: '적 순찰', color: '#E2796B' },
  plain: { icon: '', label: '', color: '#C8CEDA' }
};

export function mapPad(W, H) {
  return { px: W * 0.06, py: H * 0.13, pw: W * 0.88, ph: H * 0.74 };
}

export function nodeScreen(map, n, W, H) {
  const p = mapPad(W, H);
  return { x: p.px + n.x * p.pw, y: p.py + n.y * p.ph };
}

export function nodeAt(map, mx, my, W, H) {
  let best = null, bd = 1e9;
  for (let i = 0; i < map.nodes.length; i++) {
    const s = nodeScreen(map, map.nodes[i], W, H);
    const d = Math.hypot(mx - s.x, my - s.y);
    if (d < bd) { bd = d; best = map.nodes[i]; }
  }
  return bd < 30 ? best : null;
}

function themeOf(map) {
  const t = (map && map.floorsDef && map.floorsDef.theme) || 'ash';
  if (t === 'ruin' || t === 'deep' || t === 'dragon') return 'hall';
  return 'field';
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function chip(ctx, x, y, text, color, bg) {
  ctx.font = '700 9px system-ui,sans-serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 12, h = 15;
  ctx.fillStyle = bg || 'rgba(6,9,13,0.78)';
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = color || '#EDE6D6';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.textBaseline = 'alphabetic';
}

// ── 벡터 아이콘 — 이모지 대신 또렷한 선으로 그린다. (s = 중심 반지름 기준 크기)
function drawIcon(ctx, kind, cx, cy, s, color) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.3, s * 0.17);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const p = s; // 기준 길이
  if (kind === 'flag') {
    ctx.beginPath(); ctx.moveTo(cx - p * 0.35, cy + p * 0.75); ctx.lineTo(cx - p * 0.35, cy - p * 0.8); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - p * 0.35, cy - p * 0.78);
    ctx.lineTo(cx + p * 0.72, cy - p * 0.48);
    ctx.lineTo(cx - p * 0.35, cy - p * 0.16);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'crown') {
    ctx.beginPath();
    ctx.moveTo(cx - p * 0.75, cy + p * 0.45);
    ctx.lineTo(cx - p * 0.55, cy - p * 0.55);
    ctx.lineTo(cx - p * 0.18, cy + p * 0.02);
    ctx.lineTo(cx, cy - p * 0.72);
    ctx.lineTo(cx + p * 0.18, cy + p * 0.02);
    ctx.lineTo(cx + p * 0.55, cy - p * 0.55);
    ctx.lineTo(cx + p * 0.75, cy + p * 0.45);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'banner') {
    ctx.beginPath(); ctx.moveTo(cx - p * 0.5, cy + p * 0.8); ctx.lineTo(cx - p * 0.5, cy - p * 0.75); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - p * 0.42, cy - p * 0.72);
    ctx.lineTo(cx + p * 0.62, cy - p * 0.72);
    ctx.lineTo(cx + p * 0.62, cy + p * 0.1);
    ctx.lineTo(cx + p * 0.1, cy - p * 0.12);
    ctx.lineTo(cx - p * 0.42, cy + p * 0.1);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'lens') {
    ctx.beginPath(); ctx.arc(cx - p * 0.15, cy - p * 0.15, p * 0.52, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + p * 0.24, cy + p * 0.24); ctx.lineTo(cx + p * 0.72, cy + p * 0.72); ctx.stroke();
  } else if (kind === 'box') {
    roundRect(ctx, cx - p * 0.72, cy - p * 0.42, p * 1.44, p * 1.06, Math.max(1.5, p * 0.14));
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - p * 0.72, cy + p * 0.02); ctx.lineTo(cx + p * 0.72, cy + p * 0.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - p * 0.16, cy - p * 0.02); ctx.lineTo(cx - p * 0.16, cy + p * 0.34); ctx.lineTo(cx + p * 0.16, cy + p * 0.34); ctx.lineTo(cx + p * 0.16, cy - p * 0.02); ctx.stroke();
  } else if (kind === 'tent') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - p * 0.72);
    ctx.lineTo(cx + p * 0.8, cy + p * 0.62);
    ctx.lineTo(cx - p * 0.8, cy + p * 0.62);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - p * 0.05); ctx.lineTo(cx + p * 0.26, cy + p * 0.62);
    ctx.lineTo(cx - p * 0.26, cy + p * 0.62); ctx.closePath(); ctx.fill();
  } else if (kind === 'gem') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - p * 0.72);
    ctx.lineTo(cx + p * 0.7, cy - p * 0.1);
    ctx.lineTo(cx, cy + p * 0.75);
    ctx.lineTo(cx - p * 0.7, cy - p * 0.1);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,16,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - p * 0.7, cy - p * 0.1); ctx.lineTo(cx + p * 0.7, cy - p * 0.1); ctx.stroke();
  } else if (kind === 'warn') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - p * 0.75);
    ctx.lineTo(cx + p * 0.82, cy + p * 0.62);
    ctx.lineTo(cx - p * 0.82, cy + p * 0.62);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - p * 0.2); ctx.lineTo(cx, cy + p * 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + p * 0.4, p * 0.09, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(cx - p * 0.6, cy + p * 0.62);
    ctx.quadraticCurveTo(cx - p * 0.7, cy - p * 0.55, cx + p * 0.65, cy - p * 0.6);
    ctx.quadraticCurveTo(cx + p * 0.55, cy + p * 0.55, cx - p * 0.6, cy + p * 0.62);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'swords') {
    ctx.beginPath(); ctx.moveTo(cx - p * 0.65, cy + p * 0.65); ctx.lineTo(cx + p * 0.6, cy - p * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + p * 0.65, cy + p * 0.65); ctx.lineTo(cx - p * 0.6, cy - p * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - p * 0.6, cy + p * 0.2); ctx.lineTo(cx - p * 0.2, cy + p * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + p * 0.6, cy + p * 0.2); ctx.lineTo(cx + p * 0.2, cy + p * 0.6); ctx.stroke();
  }
  ctx.restore();
}

function drawBackdrop(ctx, W, H, map, now) {
  const hall = themeOf(map) === 'hall';
  const entry = img(hall ? 'assets/map/stage_hall.webp' : 'assets/map/stage_field.webp');
  const ok = drawCover(ctx, entry, 0, 0, W, H);
  if (!ok) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (hall) { g.addColorStop(0, '#1B2230'); g.addColorStop(1, '#0D1119'); }
    else { g.addColorStop(0, '#3C4A34'); g.addColorStop(1, '#1C2418'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // 지도 위에 얇은 막 — 표식이 배경에 묻히지 않을 만큼만.
  ctx.fillStyle = hall ? 'rgba(9,12,20,0.10)' : 'rgba(10,14,10,0.15)';
  ctx.fillRect(0, 0, W, H);
  // 위·아래 UI 띠 그라데이션
  const top = ctx.createLinearGradient(0, 0, 0, H * 0.24);
  top.addColorStop(0, 'rgba(4,7,11,0.88)'); top.addColorStop(1, 'rgba(4,7,11,0)');
  ctx.fillStyle = top; ctx.fillRect(0, 0, W, H * 0.24);
  const bot = ctx.createLinearGradient(0, H * 0.74, 0, H);
  bot.addColorStop(0, 'rgba(4,7,11,0)'); bot.addColorStop(1, 'rgba(4,7,11,0.9)');
  ctx.fillStyle = bot; ctx.fillRect(0, H * 0.74, W, H * 0.26);
  // 가장자리 비네트
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  void now;
}

function drawRoad(ctx, a, b, hot) {
  // 길 — 걸어 본 길은 흙길로, 아직 밟지 않은 길은 가는 점선으로.
  ctx.lineCap = 'round';
  if (hot) {
    ctx.strokeStyle = 'rgba(24,19,12,0.52)';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,225,188,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(226,216,192,0.20)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawMap(ctx, W, H, G, t) {
  const map = G.map;
  if (!map) return;
  const now = t / 1000;
  const byId = {};
  for (let i = 0; i < map.nodes.length; i++) byId[map.nodes[i].id] = map.nodes[i];
  const sq = map.squad;
  const here = byId[sq.node] || map.nodes[0];

  drawBackdrop(ctx, W, H, map, now);

  // 지나온 길 — 부대가 밟은 자취를 옅은 청록으로 남긴다.
  const trail = sq.trail || [];
  if (trail.length > 1) {
    ctx.strokeStyle = 'rgba(127,214,196,0.26)';
    ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < trail.length; i++) {
      const n = byId[trail[i]];
      if (!n) continue;
      const s = nodeScreen(map, n, W, H);
      if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    }
    ctx.stroke();
  }

  // 길(간선)
  for (let i = 0; i < map.edges.length; i++) {
    const a = byId[map.edges[i][0]], b = byId[map.edges[i][1]];
    if (!a || !b) continue;
    const sa = nodeScreen(map, a, W, H), sb = nodeScreen(map, b, W, H);
    const walkable = a.visited && b.visited;
    const near = (a.id === here.id || b.id === here.id);
    drawRoad(ctx, sa, sb, walkable || near);
  }

  // 정한 경로 — 앞으로 갈 길
  if (sq.path && sq.path.length) {
    const prev = sq.moving && sq.from ? sq.from : sq.node;
    ctx.strokeStyle = 'rgba(141,234,214,0.9)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -now * 18;
    ctx.beginPath();
    const ps = nodeScreen(map, byId[prev] || here, W, H);
    ctx.moveTo(ps.x, ps.y);
    for (let i = 0; i < sq.path.length; i++) {
      const n = byId[sq.path[i]]; if (!n) continue;
      const s = nodeScreen(map, n, W, H);
      ctx.lineTo(s.x, s.y);
    }
    if (sq.moving && sq.to && byId[sq.to]) {
      const s2 = nodeScreen(map, byId[sq.to], W, H);
      ctx.lineTo(s2.x, s2.y);
    }
    ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  }

  // 거점 표식
  for (let i = 0; i < map.nodes.length; i++) {
    const n = map.nodes[i];
    const s = nodeScreen(map, n, W, H);
    const m = MARK[n.type] || MARK.plain;
    const goalNode = n.type === 'goal';
    const isHere = n.id === here.id;
    const plain = n.type === 'plain' || n.type === 'patrol';
    const dim = n.visited && !goalNode && !isHere;
    const r = plain ? 5.6 : (goalNode ? 15 : 12);

    ctx.save();
    if (dim) ctx.globalAlpha = 0.72;
    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + r * 0.7, r * 0.9, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    // 목표는 은은한 광
    if (goalNode) {
      const pulse = 0.55 + 0.45 * Math.sin(now * 2.4);
      const gl = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 32);
      gl.addColorStop(0, 'rgba(244,224,174,' + (0.36 * pulse) + ')');
      gl.addColorStop(1, 'rgba(244,224,174,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(s.x, s.y, 32, 0, Math.PI * 2); ctx.fill();
    }
    if (plain) {
      // 지나갈 수 있는 빈 땅 — 작고 조용한 점
      ctx.fillStyle = n.visited ? 'rgba(24,28,24,0.55)' : 'rgba(14,17,20,0.5)';
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = n.visited ? 'rgba(238,226,194,0.5)' : 'rgba(200,206,218,0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.stroke();
    } else {
      // 목적이 있는 거점 — 어두운 바탕에 색 테두리와 아이콘
      const bg = ctx.createRadialGradient(s.x, s.y - r * 0.4, 1, s.x, s.y, r);
      bg.addColorStop(0, 'rgba(18,23,30,0.94)');
      bg.addColorStop(1, 'rgba(8,11,16,0.94)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = m.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.stroke();
      drawIcon(ctx, m.icon, s.x, s.y + 0.5, r * 0.62, m.color);
    }

    // 거점 점령 진행
    if (n.type === 'capture' && (n.hold || 0) > 0) {
      ctx.strokeStyle = 'rgba(127,214,196,0.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, (n.hold || 0) / 6));
      ctx.stroke();
    }
    if (n.type === 'recon' && !n.done) {
      ctx.strokeStyle = 'rgba(157,180,240,0.8)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(s.x, s.y, r + 4, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (dim) ctx.globalAlpha = 1;

    // 이름표 — 목적이 있는 거점에만. 부대가 서 있는 자리는 깃발이 대신한다.
    if (m.label && !plain && !isHere) {
      chip(ctx, s.x, s.y + r + 11, m.label, '#F2EADA');
    }
    ctx.restore();
  }

  // 순찰 부대
  for (let i = 0; i < map.patrols.length; i++) {
    const pt = map.patrols[i];
    if (!pt.alive) continue;
    const n = byId[pt.node];
    if (!n) continue;
    const shown = map.insight >= 2 || pt.spotted || n.visited;
    if (!shown) continue;
    const s = nodeScreen(map, n, W, H);
    const bob = Math.sin(now * 3 + i) * 1.6;
    const bx = s.x + 17, by = s.y - 14 + bob;
    ctx.save();
    ctx.fillStyle = pt.boss ? 'rgba(58,16,14,0.95)' : 'rgba(44,16,14,0.92)';
    ctx.strokeStyle = pt.boss ? 'rgba(240,110,96,0.95)' : 'rgba(210,120,104,0.9)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, bx - 15, by - 8, 30, 16, 8); ctx.fill(); ctx.stroke();
    drawIcon(ctx, 'swords', bx - 7, by, 5.2, '#F0B4A6');
    ctx.fillStyle = '#FFF0E8';
    ctx.font = '700 9px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(pt.units.length), bx + 5, by + 0.5);
    if (pt.boss) {
      ctx.fillStyle = 'rgba(240,120,104,0.98)'; ctx.font = '700 7.5px system-ui,sans-serif';
      ctx.fillText('BOSS', bx, by - 14);
    }
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  // 부대 — 아군 깃발
  let sx, sy;
  if (sq.moving && sq.to && byId[sq.from] && byId[sq.to]) {
    const a = nodeScreen(map, byId[sq.from], W, H), b = nodeScreen(map, byId[sq.to], W, H);
    const terr = TERRAIN[(byId[sq.to] || {}).terrain] || TERRAIN.plain;
    const k = Math.min(1, sq.prog / (6 * terr.move));
    sx = a.x + (b.x - a.x) * k; sy = a.y + (b.y - a.y) * k;
  } else {
    const s = nodeScreen(map, here, W, H);
    sx = s.x; sy = s.y;
  }
  const pulse = 1 + 0.07 * Math.sin(now * 4);
  ctx.fillStyle = 'rgba(127,214,196,0.16)';
  ctx.beginPath(); ctx.arc(sx, sy, 19 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(127,214,196,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(sx, sy, 17 * pulse, 0, Math.PI * 2); ctx.stroke();
  // 깃대 — 거점 위로 세운다
  const poleTop = sy - 20;
  ctx.strokeStyle = '#E9FFF9'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx, sy + 6); ctx.lineTo(sx, poleTop); ctx.stroke();
  const flap = Math.sin(now * 6) * 2.2;
  ctx.fillStyle = '#7FD6C4';
  ctx.strokeStyle = 'rgba(6,32,36,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, poleTop);
  ctx.quadraticCurveTo(sx + 11, poleTop + 2 + flap, sx + 19, poleTop + 6 + flap * 0.4);
  ctx.quadraticCurveTo(sx + 11, poleTop + 10 + flap, sx, poleTop + 13);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.textAlign = 'left';
}

export function mapHud(G) {
  const m = G.map;
  if (!m) return '';
  const o = m.objectives.main;
  const label = { exterminate: '적 부대 섬멸', capture: '거점 점령', recon: '조사 후 귀환', survive: '버티기', retrieve: '유물 회수', escort: '사절 호위' }[m.quest] || m.quest;
  return label + ' ' + Math.min(o.have, o.need) + '/' + o.need;
}
