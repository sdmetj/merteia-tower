// 스테이지 맵 렌더 — 노드·간선·지형·순찰·부대 토큰.
import { TERRAIN } from '../data/balance.js';

const TERRAIN_COLOR = {
  plain: '#2A2E33', canal: '#1E3A4A', highland: '#3A3226', narrow: '#2C2A2C',
  mist: '#2E2440', ruin: '#332C26', shrine: '#3C3520'
};

export function mapPad(W, H) {
  return { px: W * 0.06, py: H * 0.10, pw: W * 0.88, ph: H * 0.80 };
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
  return bd < 26 ? best : null;
}

export function drawMap(ctx, W, H, G, t) {
  const map = G.map;
  if (!map) return;
  const now = t / 1000;
  const p = mapPad(W, H);
  const byId = {};
  for (let i = 0; i < map.nodes.length; i++) byId[map.nodes[i].id] = map.nodes[i];

  // 배경
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0B0E13');
  bg.addColorStop(1, '#07090D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(217,188,130,0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // 간선
  for (let i = 0; i < map.edges.length; i++) {
    const a = byId[map.edges[i][0]], b = byId[map.edges[i][1]];
    if (!a || !b) continue;
    const sa = nodeScreen(map, a, W, H), sb = nodeScreen(map, b, W, H);
    const known = a.visited || b.visited || map.squad.node === a.id || map.squad.node === b.id;
    ctx.strokeStyle = known ? 'rgba(217,188,130,0.20)' : 'rgba(140,150,170,0.10)';
    ctx.setLineDash(known ? [] : [3, 4]);
    ctx.lineWidth = known ? 1.6 : 1;
    ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y); ctx.stroke();
  }
  ctx.setLineDash([]);

  // 부대 경로
  const sq = map.squad;
  if (sq.path && sq.path.length) {
    let prev = sq.moving ? sq.from : sq.node;
    ctx.strokeStyle = 'rgba(127,214,196,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    const ps = nodeScreen(map, byId[prev], W, H);
    ctx.moveTo(ps.x, ps.y);
    for (let i = 0; i < sq.path.length; i++) {
      const s = nodeScreen(map, byId[sq.path[i]], W, H);
      ctx.lineTo(s.x, s.y);
    }
    if (sq.moving && sq.to) { const s2 = nodeScreen(map, byId[sq.to], W, H); ctx.lineTo(s2.x, s2.y); }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 노드
  for (let i = 0; i < map.nodes.length; i++) {
    const n = map.nodes[i];
    const s = nodeScreen(map, n, W, H);
    const spotted = n.visited || n.spotted || map.insight >= 2;
    const r = n.type === 'goal' ? 15 : 11;
    ctx.fillStyle = spotted ? (TERRAIN_COLOR[n.terrain] || '#262A30') : '#14171C';
    ctx.strokeStyle = spotted ? 'rgba(217,188,130,0.45)' : 'rgba(120,130,150,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (n.type === 'goal') {
      ctx.strokeStyle = 'rgba(244,224,174,0.8)';
      ctx.beginPath(); ctx.arc(s.x, s.y, r + 4, 0, Math.PI * 2); ctx.stroke();
    }
    if (n.type === 'capture') {
      ctx.strokeStyle = 'rgba(127,214,196,0.8)';
      ctx.beginPath(); ctx.arc(s.x, s.y, r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, (n.hold || 0) / 6)); ctx.stroke();
    }
    if (n.type === 'recon' && !n.done && spotted) {
      ctx.strokeStyle = 'rgba(124,156,232,0.8)';
      ctx.beginPath(); ctx.arc(s.x, s.y, r + 2, 0, Math.PI * 2); ctx.stroke();
    }
    // 아이콘
    ctx.fillStyle = spotted ? 'rgba(240,232,210,0.88)' : 'rgba(160,168,182,0.5)';
    ctx.font = '10px system-ui';
    ctx.textAlign = 'center';
    const icon = n.type === 'goal' ? '◆' : n.type === 'capture' ? '▲' : n.type === 'recon' ? '◈' : n.type === 'supply' ? '＋' : n.type === 'trap' ? '!' : n.type === 'shrine' ? '✧' : n.type === 'hide' ? '⌂' : '';
    if (icon) ctx.fillText(icon, s.x, s.y + 3.5);
  }

  // 순찰
  for (let i = 0; i < map.patrols.length; i++) {
    const pt = map.patrols[i];
    if (!pt.alive) continue;
    const n = byId[pt.node];
    if (!n) continue;
    const s = nodeScreen(map, n, W, H);
    const shown = map.insight >= 2 || pt.spotted || n.visited;
    if (!shown) continue;
    const bob = Math.sin(now * 3 + i) * 1.5;
    ctx.fillStyle = pt.boss ? 'rgba(228,87,76,0.95)' : 'rgba(214,110,96,0.85)';
    ctx.beginPath();
    ctx.moveTo(s.x + 13, s.y - 9 + bob); ctx.lineTo(s.x + 20, s.y + bob); ctx.lineTo(s.x + 13, s.y + 9 + bob); ctx.lineTo(s.x + 6, s.y + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0A0D12'; ctx.font = 'bold 8px system-ui';
    ctx.fillText(String(pt.units.length), s.x + 13, s.y + 3 + bob);
    if (pt.boss) { ctx.fillStyle = 'rgba(228,87,76,0.9)'; ctx.font = '8px system-ui'; ctx.fillText('BOSS', s.x + 13, s.y - 13); }
  }

  // 부대 토큰
  let sx, sy;
  if (sq.moving && sq.to) {
    const a = nodeScreen(map, byId[sq.from], W, H), b = nodeScreen(map, byId[sq.to], W, H);
    const terr = TERRAIN[(byId[sq.to] || {}).terrain] || TERRAIN.plain;
    const k = Math.min(1, sq.prog / (6 * terr.move));
    sx = a.x + (b.x - a.x) * k; sy = a.y + (b.y - a.y) * k;
  } else {
    const n = byId[sq.node]; const s = nodeScreen(map, n, W, H); sx = s.x; sy = s.y;
  }
  const pulse = 1 + 0.08 * Math.sin(now * 4);
  ctx.fillStyle = 'rgba(127,214,196,0.18)';
  ctx.beginPath(); ctx.arc(sx, sy, 20 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7FD6C4';
  ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#062024'; ctx.font = 'bold 8px system-ui';
  ctx.fillText('부대', sx, sy + 3);

  // 시야 원
  ctx.strokeStyle = 'rgba(127,214,196,0.14)';
  ctx.beginPath(); ctx.arc(sx, sy, 44, 0, Math.PI * 2); ctx.stroke();

  ctx.textAlign = 'left';
}

export function mapHud(G) {
  const m = G.map;
  if (!m) return '';
  const o = m.objectives.main;
  const label = { exterminate: '적 부대 섬멸', capture: '거점 점령', recon: '조사 후 귀환', survive: '버티기', retrieve: '유물 회수', escort: '사절 호위' }[m.quest] || m.quest;
  return label + ' ' + Math.min(o.have, o.need) + '/' + o.need;
}
