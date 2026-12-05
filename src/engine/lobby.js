// 성역 그리드: 배치·회전·이동·통행 BFS·인접 시너지. 저장은 {id,x,y,rot}뿐.
import { FACILITIES, SYNERGIES, GRID_W, GRID_H, START_LAYOUT, LAYER_UNLOCK } from '../data/facilities.js';

export function footprint(id, rot) {
  const f = FACILITIES[id];
  if (!f) return { w: 1, h: 1 };
  return (rot % 2 === 1) ? { w: f.h, h: f.w } : { w: f.w, h: f.h };
}

export function layerOf(G, layer) {
  const key = 'F' + layer;
  if (!G.lobby[key]) G.lobby[key] = { tiles: {}, decor: [] };
  return G.lobby[key];
}

export function facilitiesOf(G, layer) {
  const L = layerOf(G, layer);
  const out = [];
  const keys = Object.keys(L.tiles);
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    const t = L.tiles[id];
    out.push({ id: id, x: t.x, y: t.y, rot: t.rot || 0, def: FACILITIES[id] });
  }
  return out;
}

export function occupancy(G, layer, ignoreId) {
  const occ = new Int8Array(GRID_W * GRID_H);
  const list = facilitiesOf(G, layer);
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (f.id === ignoreId) continue;
    const fp = footprint(f.id, f.rot);
    for (let y = f.y; y < f.y + fp.h; y++) {
      for (let x = f.x; x < f.x + fp.w; x++) {
        if (x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) occ[y * GRID_W + x] = 1;
      }
    }
  }
  const L = layerOf(G, layer);
  for (let i = 0; i < L.decor.length; i++) {
    const d = L.decor[i];
    if (d.id === ignoreId) continue;
    const f = FACILITIES[d.id];
    if (!f) continue;
    const fp = footprint(d.id, d.rot || 0);
    for (let y = d.y; y < d.y + fp.h; y++) {
      for (let x = d.x; x < d.x + fp.w; x++) {
        if (x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) occ[y * GRID_W + x] = 1;
      }
    }
  }
  return occ;
}

// 통행 마스크: 시설 중 pass=false는 막힌다. 화단은 통행 가능.
export function walkMask(G, layer) {
  const occ = occupancy(G, layer);
  const mask = new Uint8Array(GRID_W * GRID_H);
  for (let i = 0; i < mask.length; i++) mask[i] = occ[i] ? 0 : 1;
  return mask;
}

export function plazaOf(G, layer) {
  const L = layerOf(G, layer);
  if (L.tiles.plaza) return L.tiles.plaza;
  return null;
}

export function distanceField(G, layer) {
  const mask = walkMask(G, layer);
  const dist = new Int16Array(GRID_W * GRID_H);
  for (let i = 0; i < dist.length; i++) dist[i] = -1;
  const p = plazaOf(G, layer);
  if (!p) return dist;
  // 광장의 통행 타일(입구)에서 시작 — 광장 자체는 막힘이므로 인접 통행 타일
  const starts = [];
  const fp = footprint('plaza', p.rot || 0);
  for (let y = p.y; y < p.y + fp.h; y++) {
    for (let x = p.x; x < p.x + fp.w; x++) {
      const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
      for (let k = 0; k < 4; k++) {
        const nx = nb[k][0], ny = nb[k][1];
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        if (mask[ny * GRID_W + nx]) starts.push(ny * GRID_W + nx);
      }
    }
  }
  const q = [];
  for (let i = 0; i < starts.length; i++) {
    if (dist[starts[i]] === -1) { dist[starts[i]] = 0; q.push(starts[i]); }
  }
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    const cx = cur % GRID_W, cy = Math.floor(cur / GRID_W);
    const nb = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
    for (let k = 0; k < 4; k++) {
      const nx = nb[k][0], ny = nb[k][1];
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const idx = ny * GRID_W + nx;
      if (!mask[idx] || dist[idx] !== -1) continue;
      dist[idx] = dist[cur] + 1;
      q.push(idx);
    }
  }
  return dist;
}

function entranceTiles(f) {
  const fp = footprint(f.id, f.rot || 0);
  const out = [];
  for (let y = f.y; y < f.y + fp.h; y++) {
    for (let x = f.x; x < f.x + fp.w; x++) {
      const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
      for (let k = 0; k < 4; k++) {
        const nx = nb[k][0], ny = nb[k][1];
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        out.push(ny * GRID_W + nx);
      }
    }
  }
  return out;
}

export function canPlace(G, layer, id, x, y, rot, ignoreId) {
  const def = FACILITIES[id];
  if (!def) return { ok: false, why: '없는 시설입니다' };
  const unlockFloor = LAYER_UNLOCK[layer] || 0;
  if (unlockFloor > 0 && G.progress.unlocks.indexOf('lobby.layer' + layer) < 0 && layer > 1) return { ok: false, why: '이 층은 아직 잠겨 있습니다' };
  const fp = footprint(id, rot || 0);
  if (x < 0 || y < 0 || x + fp.w > GRID_W || y + fp.h > GRID_H) return { ok: false, why: '그리드 밖입니다' };
  const occ = occupancy(G, layer, ignoreId);
  for (let yy = y; yy < y + fp.h; yy++) {
    for (let xx = x; xx < x + fp.w; xx++) {
      if (occ[yy * GRID_W + xx]) return { ok: false, why: '다른 시설과 겹칩니다' };
    }
  }
  const list = facilitiesOf(G, layer);
  const decorId = id === 'well' || id === 'lamp' || id === 'banner' || id === 'flower';
  if (!decorId && list.length >= 10 && !ignoreId) return { ok: false, why: '층당 시설은 10개까지입니다' };
  // 통행 연결: 광장과 이 시설의 입구가 같은 통행 영역
  if (id !== 'plaza') {
    const test = { id: id, x: x, y: y, rot: rot || 0 };
    const ent = entranceTiles(test);
    const p = plazaOf(G, layer);
    if (p) {
      const dist = distanceField(G, layer);
      let reachable = false;
      for (let i = 0; i < ent.length; i++) if (dist[ent[i]] >= 0) reachable = true;
      if (!reachable && def.pass !== true) return { ok: false, why: '길이 막힙니다' };
    }
  }
  return { ok: true };
}

export function place(G, layer, id, x, y, rot) {
  if (FACILITIES[id] && FACILITIES[id].special) return { ok: false, why: '탑의 문과 소환진은 옮길 수 있지만 새로 지을 수는 없습니다' };
  const c = canPlace(G, layer, id, x, y, rot, null);
  if (!c.ok) return c;
  const L = layerOf(G, layer);
  if (FACILITIES[id].lvMax === 1 && (id === 'fountain' || id === 'well' || id === 'lamp' || id === 'banner' || id === 'flower')) {
    L.decor.push({ id: id, x: x, y: y, rot: rot || 0 });
  } else {
    L.tiles[id] = { x: x, y: y, rot: rot || 0 };
  }
  return { ok: true };
}

export function move(G, layer, id, x, y) {
  const L = layerOf(G, layer);
  const t = L.tiles[id];
  if (!t) {
    for (let i = 0; i < L.decor.length; i++) {
      if (L.decor[i].id === id) {
        const d = L.decor[i];
        const c = canPlace(G, layer, id, x, y, d.rot, id);
        if (!c.ok) return c;
        d.x = x; d.y = y;
        return { ok: true };
      }
    }
    return { ok: false, why: '없는 시설입니다' };
  }
  const c = canPlace(G, layer, id, x, y, t.rot, id);
  if (!c.ok) return c;
  t.x = x; t.y = y;
  return { ok: true };
}

export function rotate(G, layer, id) {
  const L = layerOf(G, layer);
  const t = L.tiles[id];
  if (!t) return { ok: false, why: '없는 시설입니다' };
  if (!FACILITIES[id].rot) return { ok: false, why: '회전할 수 없습니다' };
  const nr = (t.rot + 1) % 4;
  const c = canPlace(G, layer, id, t.x, t.y, nr, id);
  if (!c.ok) return c;
  t.rot = nr;
  return { ok: true, rot: nr };
}

export function buildCost(id, level) {
  const f = FACILITIES[id];
  if (!f || !f.cost) return null;
  const m = Math.pow(1.45, Math.max(0, level - 1));
  const mat = {};
  const keys = Object.keys(f.cost.mat || {});
  for (let i = 0; i < keys.length; i++) mat[keys[i]] = Math.ceil(f.cost.mat[keys[i]] * m);
  return { gold: Math.ceil(f.cost.gold * m), mat: mat };
}

export function canAffordCost(G, cost) {
  if (!cost) return { ok: false, why: '비용이 없습니다' };
  if (G.wallet.gold < cost.gold) return { ok: false, why: '골드가 부족합니다' };
  const keys = Object.keys(cost.mat);
  for (let i = 0; i < keys.length; i++) {
    if ((G.wallet.mat[keys[i]] || 0) < cost.mat[keys[i]]) return { ok: false, why: keys[i] + ' 재료가 부족합니다' };
  }
  return { ok: true };
}

export function payCost(G, cost) {
  G.wallet.gold -= cost.gold;
  const keys = Object.keys(cost.mat);
  for (let i = 0; i < keys.length; i++) G.wallet.mat[keys[i]] -= cost.mat[keys[i]];
}

export function levelOf(G, id) {
  return (G.facilities[id] && G.facilities[id].lv) || 0;
}

// 인접 시너지 — 저장 없이 매번 계산(파생).
export function synergies(G, layer) {
  const list = facilitiesOf(G, layer);
  const out = [];
  for (let s = 0; s < SYNERGIES.length; s++) {
    const def = SYNERGIES[s];
    const a = list.filter(function (f) { return f.id === def.a; })[0];
    const b = list.filter(function (f) { return f.id === def.b; })[0];
    if (!a || !b) continue;
    if (!adjacent(a, b)) continue;
    out.push({ id: def.id, a: def.a, b: def.b, label: def.label, text: def.text, value: def.value, negative: !!def.negative });
  }
  return out;
}

function adjacent(a, b) {
  const fa = footprint(a.id, a.rot || 0);
  const fb = footprint(b.id, b.rot || 0);
  for (let ay = a.y; ay < a.y + fa.h; ay++) {
    for (let ax = a.x; ax < a.x + fa.w; ax++) {
      for (let by = b.y; by < b.y + fb.h; by++) {
        for (let bx = b.x; bx < b.x + fb.w; bx++) {
          if (Math.abs(ax - bx) + Math.abs(ay - by) === 1) return true;
        }
      }
    }
  }
  return false;
}

export function synergyMods(G, layer) {
  const syn = synergies(G, layer || 1);
  const mods = { trainingExp: 0.08, recovery: 0.1, craft: 0.1, moraleCap: 0, moralePerDay: 0, negative: 0, list: syn };
  for (let i = 0; i < syn.length; i++) {
    if (syn[i].negative) { mods.negative++; continue; }
    if (syn[i].id === 'S1') mods.craft += 0;
    if (syn[i].id === 'S2') mods.recovery += 0;
    if (syn[i].id === 'S3') mods.trainingExp += 0;
  }
  return mods;
}

export function startLayout(G) {
  const F1 = layerOf(G, 1);
  const keys = Object.keys(START_LAYOUT.F1);
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    if (!FACILITIES[id]) continue;
    const p = START_LAYOUT.F1[id];
    F1.tiles[id] = { x: p.x, y: p.y, rot: p.rot || 0 };
  }
  F1.decor = [];
  for (let i = 0; i < START_LAYOUT.decor.length; i++) {
    const d = START_LAYOUT.decor[i];
    F1.decor.push({ id: d.id, x: d.x, y: d.y, rot: d.rot || 0 });
  }
  G.facilities = {
    lodging: { lv: 1 }, training: { lv: 1 }, mess: { lv: 1 }, forge: { lv: 1 },
    tactics: { lv: 1 }, memorial: { lv: 1 }, altar: { lv: 1 }, fountain: { lv: 1 }
  };
}

// 영웅 도보: 거리장 경사 하강. 없으면 -1.
export function pathStep(G, layer, x, y) {
  const dist = distanceField(G, layer);
  const idx = y * GRID_W + x;
  if (dist[idx] < 0) return -1;
  const self = dist[idx];
  const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  for (let k = 0; k < 4; k++) {
    const nx = nb[k][0], ny = nb[k][1];
    if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
    const ni = ny * GRID_W + nx;
    if (dist[ni] >= 0 && dist[ni] === self - 1) return { x: nx, y: ny };
  }
  return null;
}

export function upgrade(G, id) {
  const def = FACILITIES[id];
  const lv = levelOf(G, id);
  if (!def || lv <= 0) return { ok: false, why: '먼저 건설하세요' };
  if (lv >= def.lvMax) return { ok: false, why: '최대 레벨입니다' };
  const cost = buildCost(id, lv + 1);
  const aff = canAffordCost(G, cost);
  if (!aff.ok) return aff;
  payCost(G, cost);
  G.facilities[id].lv = lv + 1;
  return { ok: true, lv: lv + 1 };
}

export function facilityEffect(G, id) {
  const lv = levelOf(G, id);
  if (id === 'training') return { expPerHour: 6 * Math.max(1, lv) * (1 + synergyMods(G, 1).trainingExp) };
  if (id === 'lodging') return { capacity: 20 + 18 * Math.max(1, lv) };
  if (id === 'mess') return { buff: 0.06 * Math.max(1, lv) };
  if (id === 'forge') return { craft: 0.1 * Math.max(1, lv) };
  if (id === 'tactics') return { party: 1 + Math.floor(lv / 4), hints: lv };
  return {};
}
