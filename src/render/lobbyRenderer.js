// 성역 렌더 — y 정렬, 315° 그림자, 선택·고스트 표시.
import { LOBBY_TILE, LOBBY_W, LOBBY_H, lobbyTileToPx } from './camera.js';
import { buildImage, heroChibi, ready, tinted } from './sprites.js';
import { C } from './palette.js';
import { footprint, facilitiesOf, layerOf } from '../engine/lobby.js';
import { FACILITIES } from '../data/facilities.js';
import { HERO_BY_ID } from '../data/heroes.js';

const walk = { layer: 1, actors: [] };

function actorTargets(G, layer) {
  const list = facilitiesOf(G, layer);
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const fp = footprint(list[i].id, list[i].rot);
    out.push({ x: list[i].x + fp.w / 2, y: list[i].y + fp.h - 0.2 });
  }
  if (out.length === 0) out.push({ x: 8, y: 5 });
  return out;
}

function updateActors(G, layer, now) {
  if (walk.layer !== layer || walk.actors.length === 0) {
    walk.layer = layer;
    walk.actors = [];
    const ids = G.order.slice(0, 8);
    for (let i = 0; i < ids.length; i++) {
      if (!G.heroes[ids[i]]) continue;
      walk.actors.push({ id: ids[i], x: 6 + (i % 5), y: 4 + (i % 3), tx: 6, ty: 4, next: 0 });
    }
  }
  const targets = actorTargets(G, layer);
  for (let i = 0; i < walk.actors.length; i++) {
    const a = walk.actors[i];
    if (now > a.next) {
      const t = targets[(i * 7 + Math.floor(now / 9000)) % targets.length];
      a.tx = t.x + (i % 3) * 0.6 - 0.6;
      a.ty = t.y + (i % 2) * 0.3;
      a.next = now + 6000 + (i % 4) * 900;
    }
    a.x += (a.tx - a.x) * 0.02;
    a.y += (a.ty - a.y) * 0.02;
  }
}

export function renderLobby(ctx, G, layer, opts, now) {
  const W = LOBBY_W * LOBBY_TILE;
  const H = LOBBY_H * LOBBY_TILE;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#101a20');
  g.addColorStop(1, '#0b131a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 바닥 타일
  for (let y = 0; y < LOBBY_H; y++) {
    for (let x = 0; x < LOBBY_W; x++) {
      const alt = (x + y) % 2 === 0;
      ctx.fillStyle = alt ? '#131e25' : '#111a21';
      ctx.fillRect(x * LOBBY_TILE, y * LOBBY_TILE, LOBBY_TILE, LOBBY_TILE);
    }
  }
  if (opts && opts.edit) {
    ctx.strokeStyle = 'rgba(76,111,255,0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= LOBBY_W; x++) {
      ctx.beginPath(); ctx.moveTo(x * LOBBY_TILE + 0.5, 0); ctx.lineTo(x * LOBBY_TILE + 0.5, H); ctx.stroke();
    }
    for (let y = 0; y <= LOBBY_H; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * LOBBY_TILE + 0.5); ctx.lineTo(W, y * LOBBY_TILE + 0.5); ctx.stroke();
    }
  }

  updateActors(G, layer, now);
  const list = facilitiesOf(G, layer);
  const L = layerOf(G, layer);

  // 시설+장식+영웅을 y로 정렬해 그린다
  const objs = [];
  for (let i = 0; i < list.length; i++) objs.push({ kind: 'fac', y: list[i].y + footprint(list[i].id, list[i].rot).h, data: list[i] });
  for (let i = 0; i < L.decor.length; i++) {
    const d = L.decor[i];
    objs.push({ kind: 'decor', y: d.y + footprint(d.id, d.rot).h, data: d });
  }
  if (!(opts && opts.hideHeroes)) {
    for (let i = 0; i < walk.actors.length; i++) objs.push({ kind: 'hero', y: walk.actors[i].y, data: walk.actors[i] });
  }
  objs.sort(function (a, b) { return a.y - b.y; });

  for (let i = 0; i < objs.length; i++) {
    const o = objs[i];
    if (o.kind === 'fac') drawFacility(ctx, o.data, opts);
    else if (o.kind === 'decor') drawDecor(ctx, o.data);
    else drawWalker(ctx, o.data);
  }

  if (opts && opts.ghost) drawGhost(ctx, opts.ghost);

  if (layer === 1 && list.length === 0) {
    ctx.fillStyle = C.text2;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('5층 보스를 넘기면 이 터가 열립니다', W / 2, H / 2);
  }
}

function drawFacility(ctx, f, opts) {
  const fp = footprint(f.id, f.rot);
  const p = lobbyTileToPx(f.x, f.y);
  const w = fp.w * LOBBY_TILE;
  const h = fp.h * LOBBY_TILE;
  const def = FACILITIES[f.id];

  if (f.id === 'plaza') {
    ctx.fillStyle = 'rgba(30,43,62,0.95)';
    ctx.fillRect(p.x + 1, p.y + 1, w - 2, h - 2);
    ctx.strokeStyle = 'rgba(76,111,255,0.35)';
    ctx.lineWidth = 1;
    for (let gx = p.x + LOBBY_TILE; gx < p.x + w; gx += LOBBY_TILE) {
      ctx.beginPath(); ctx.moveTo(gx + 0.5, p.y + 2); ctx.lineTo(gx + 0.5, p.y + h - 2); ctx.stroke();
    }
    for (let gy = p.y + LOBBY_TILE; gy < p.y + h; gy += LOBBY_TILE) {
      ctx.beginPath(); ctx.moveTo(p.x + 2, gy + 0.5); ctx.lineTo(p.x + w - 2, gy + 0.5); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(127,224,196,0.85)';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('광장', p.x + w / 2, p.y + h / 2 + 3);
    return;
  }

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(p.x + 3, p.y + 7, w - 5, h - 8);
  const img = buildImage(def ? def.art : 'build/castle');
  let drawn = false;
  if (ready(img)) {
    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    let ww = w;
    let hh = ww * ih / iw;
    const maxH = h * 0.92;
    if (hh > maxH) { hh = maxH; ww = hh * iw / ih; }
    const x = p.x + (w - ww) / 2;
    const y = p.y + h - hh;
    ctx.save();
    ctx.filter = 'saturate(0.9) brightness(0.98)';
    ctx.drawImage(img, x, y, ww, hh);
    ctx.restore();
    drawn = true;
  }
  if (!drawn) {
    ctx.fillStyle = '#1e2a3c';
    ctx.fillRect(p.x + 2, p.y + 2, w - 4, h - 4);
  }
  // 이름표
  ctx.fillStyle = 'rgba(8,12,20,0.72)';
  ctx.fillRect(p.x + 2, p.y + h - 11, w - 4, 9);
  ctx.fillStyle = '#C9D4E6';
  ctx.font = '8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def ? def.name : f.id, p.x + w / 2, p.y + h - 4);

  if (opts && opts.selected === f.id) {
    ctx.strokeStyle = C.point;
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x + 1, p.y + 1, w - 2, h - 2);
  }
  if (def && def.lvMax > 1) {
    const lv = (opts && opts.levels && opts.levels[f.id]) ? opts.levels[f.id] : 1;
    ctx.fillStyle = 'rgba(10,15,24,0.85)';
    ctx.fillRect(p.x + 2, p.y + 2, 17, 11);
    ctx.fillStyle = C.amber;
    ctx.font = 'bold 8px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('L' + lv, p.x + 4, p.y + 10);
  }
}

function drawDecor(ctx, d) {
  const fp = footprint(d.id, d.rot);
  const p = lobbyTileToPx(d.x, d.y);
  const img = buildImage(FACILITIES[d.id] ? FACILITIES[d.id].art : 'build/wall');
  tinted(ctx, img, p.x, p.y, fp.w * LOBBY_TILE, fp.h * LOBBY_TILE);
}

function drawWalker(ctx, a) {
  const p = lobbyTileToPx(a.x, a.y);
  const h = HERO_BY_ID[a.id];
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(p.x + 8, p.y + 16, 6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const img = heroChibi(h ? h.art : 'astrea');
  if (!tinted(ctx, img, p.x - 1, p.y - 10, 20, 24)) {
    ctx.fillStyle = '#4C6FFF';
    ctx.fillRect(p.x + 3, p.y - 2, 8, 14);
  }
}

function drawGhost(ctx, ghost) {
  const fp = footprint(ghost.id, ghost.rot || 0);
  const p = lobbyTileToPx(ghost.x, ghost.y);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = ghost.ok ? C.point : C.danger;
  ctx.fillRect(p.x + 1, p.y + 1, fp.w * LOBBY_TILE - 2, fp.h * LOBBY_TILE - 2);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ghost.ok ? C.point : C.danger;
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x + 1, p.y + 1, fp.w * LOBBY_TILE - 2, fp.h * LOBBY_TILE - 2);
  ctx.restore();
}

export function resetLobbyView() { walk.actors = []; walk.layer = 0; }
