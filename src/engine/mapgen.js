// 스테이지 맵 생성 — 시드 결정론. 노드 15~18 · 지형 3~4 · 순찰 부대 1~3.
import { ENEMIES, THEME_POOL } from '../data/enemies.js';
import { TERRAIN } from '../data/balance.js';
import { enemyStats } from './calc.js';
import { rng, rollInt } from './prng.js';

const COLS = 6;
const ROWS = 3;

function nodeAt(col, row, jitterX, jitterY) {
  return {
    x: Math.min(0.95, Math.max(0.05, 0.075 + col * (0.85 / (COLS - 1)) + jitterX)),
    y: Math.min(0.86, Math.max(0.14, 0.20 + row * 0.31 + jitterY))
  };
}

export function generateMap(G, floorDef) {
  const seed = G.seed + ':' + floorDef.floor + ':' + (G.progress.mapSeq || 0);
  const r = rng(seed, 'map');
  const nodes = [];
  const edges = [];
  const idOf = function (c, row) { return 'n' + c + '_' + row; };
  const terrainPool = floorDef.terrains && floorDef.terrains.length ? floorDef.terrains : ['plain', 'canal', 'highland'];
  for (let c = 0; c < COLS; c++) {
    for (let row = 0; row < ROWS; row++) {
      const jx = (r() - 0.5) * 0.035;
      const jy = (r() - 0.5) * 0.05;
      const p = nodeAt(c, row, jx, jy);
      const t = terrainPool[Math.floor(r() * terrainPool.length) % terrainPool.length];
      nodes.push({
        id: idOf(c, row), col: c, row: row, x: p.x, y: p.y,
        type: 'plain', terrain: t, visited: false, spotted: false,
        hold: 0, done: false
      });
    }
  }
  const byId = {};
  for (let i = 0; i < nodes.length; i++) byId[nodes[i].id] = nodes[i];

  const addEdge = function (a, b, cost) {
    if (!byId[a] || !byId[b]) return;
    if (a === b) return;
    for (let i = 0; i < edges.length; i++) if ((edges[i][0] === a && edges[i][1] === b) || (edges[i][0] === b && edges[i][1] === a)) return;
    edges.push([a, b, cost || 7]);
  };
  for (let c = 0; c < COLS; c++) {
    for (let row = 0; row < ROWS; row++) {
      if (c < COLS - 1) addEdge(idOf(c, row), idOf(c + 1, row), 6 + Math.floor(r() * 4));
      if (row < ROWS - 1) addEdge(idOf(c, row), idOf(c, row + 1), 6 + Math.floor(r() * 4));
      if (c < COLS - 1 && row < ROWS - 1 && r() < 0.45) addEdge(idOf(c, row), idOf(c + 1, row + 1), 9 + Math.floor(r() * 4));
      if (c < COLS - 1 && row > 0 && r() < 0.35) addEdge(idOf(c, row), idOf(c + 1, row - 1), 9 + Math.floor(r() * 4));
    }
  }

  const start = byId[idOf(0, 1)];
  start.type = 'start';
  const goal = byId[idOf(COLS - 1, 1)];
  goal.type = 'goal';
  const caps = [byId[idOf(3, 0)], byId[idOf(3, 2)]];
  if (floorDef.quest === 'capture') for (let i = 0; i < caps.length; i++) caps[i].type = 'capture';
  if (floorDef.quest === 'retrieve') {
    goal.type = 'goal';
    goal.relic = true;
  }
  if (floorDef.quest === 'recon') {
    const pool = [byId[idOf(1, 0)], byId[idOf(2, 2)], byId[idOf(4, 0)], byId[idOf(4, 2)]];
    for (let i = 0; i < (floorDef.recon || 3); i++) if (pool[i]) { pool[i].type = 'recon'; pool[i].recon = true; }
  }
  // 보급·함정·은신처
  const supplyC = byId[idOf(2, 1)];
  supplyC.type = 'supply';
  const trapC = byId[idOf(2, 0)];
  trapC.type = 'trap';
  const hideC = byId[idOf(1, 2)];
  hideC.type = 'hide';
  const shrineC = byId[idOf(4, 1)];
  shrineC.type = 'shrine';
  shrineC.terrain = 'shrine';

  // 순찰 부대
  const pool = THEME_POOL[floorDef.theme] || THEME_POOL.ash;
  const patrols = [];
  const squadCount = Math.max(1, floorDef.squads || 1);
  const perSquadHp = floorDef.budget / squadCount;
  const totalUnits = floorDef.enemyCount || 4;
  for (let s = 0; s < squadCount; s++) {
    const count = s === squadCount - 1 ? totalUnits - Math.floor(totalUnits / squadCount) * (squadCount - 1) : Math.floor(totalUnits / squadCount);
    const n = Math.max(1, count);
    const types = [];
    let wsum = 0;
    for (let i = 0; i < n; i++) {
      let id = pool[Math.floor(r() * pool.length) % pool.length];
      if (floorDef.boss && s === squadCount - 1 && i === 0) id = 'dragon';
      types.push(id);
      wsum += (ENEMIES[id] ? ENEMIES[id].hpW : 1);
    }
    const units = [];
    for (let i = 0; i < n; i++) {
      const def = ENEMIES[types[i]] || ENEMIES.slime;
      const share = (perSquadHp * (def.hpW || 1)) / wsum;
      const st = enemyStats(floorDef.floor, def, n, share, floorDef.boss && s === squadCount - 1 && i === 0);
      st.uid = 'e' + s + '_' + i;
      st.enemyId = def.id;
      st.slot = i;
      units.push(st);
    }
    let route;
    if (floorDef.quest === 'survive') route = [idOf(1, 1), idOf(2, 1), idOf(1, 2), idOf(2, 2)];
    else if (s === 0) route = floorDef.floor === 1 ? [idOf(2, 1), idOf(1, 1), idOf(1, 2), idOf(2, 2)] : [idOf(2, 2), idOf(3, 1), idOf(4, 2), idOf(3, 0)];
    else if (s === 1) route = [idOf(4, 0), idOf(5, 0), idOf(4, 1)];
    else route = [idOf(3, 1), idOf(4, 2), idOf(5, 2)];
    patrols.push({
      id: 'p' + s, route: route, idx: 0, node: route[0], prog: 0, t: 1.5 + s * 1.2,
      units: units, alive: true, cp: Math.round(perSquadHp * 1.2), seed: seed + ':p' + s,
      boss: !!(floorDef.boss && s === squadCount - 1), spotted: false, chasing: 0
    });
    const rn = byId[route[0]];
    if (rn) rn.type = rn.type === 'plain' ? 'patrol' : rn.type;
  }

  const quest = floorDef.quest;
  const main = { kind: quest, need: 1, have: 0, nodes: [] };
  if (quest === 'exterminate') { main.need = patrols.length; }
  if (quest === 'capture') { main.need = 2; main.nodes = caps.map(function (n) { return n.id; }); }
  if (quest === 'recon') { main.need = floorDef.recon || 3; }
  if (quest === 'survive') { main.need = floorDef.surviveSec || 60; }
  if (quest === 'retrieve') { main.need = 1; main.nodes = [goal.id]; }
  if (quest === 'escort') { main.need = 1; main.nodes = [goal.id]; }

  const map = {
    floor: floorDef.floor, name: floorDef.name, seed: seed, quest: quest, boss: !!floorDef.boss,
    nodes: nodes, edges: edges, start: start.id, goal: goal.id,
    patrols: patrols, time: 0, timeLimit: floorDef.timeLimit || 200,
    done: false, result: null, log: [], tick: 0, speed: 1,
    squad: { node: start.id, from: start.id, to: null, prog: 0, path: [], goal: goal.id, hp: 1, moving: false, hidden: false, trail: [start.id] },
    objectives: { main: main, bonus: { kind: 'recon', need: 2, have: 0 } },
    insight: 0, visionMarks: 0, startedAt: G.lastSeenAt, npc: quest === 'escort' ? { hp: 280, maxHp: 280, at: start.id } : null,
    lastEvent: '부대가 성역의 문을 나섰습니다.'
  };
  // 재생석 학습: 순찰 경로가 지도에 표시된다.
  const best = bestInsight(G, floorDef.floor);
  if (best >= 2) {
    map.insight = best;
    for (let i = 0; i < patrols.length; i++) patrols[i].spotted = true;
    map.visionMarks = 1;
    map.log.push({ t: 0, kind: 'note', text: '재생석의 기억이 지도에 겹쳐집니다. 순찰 경로가 보입니다.' });
  }
  start.visited = true;
  return map;
}

export function bestInsight(G, floor) {
  let best = 0;
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    if (!h || !h.mind) continue;
    for (let j = 0; j < h.mind.length; j++) {
      const m = h.mind[j];
      if (m && m.kind === 'insight' && m.floor === floor && m.level > best) best = m.level;
    }
  }
  return best;
}

export function neighbors(map, nodeId) {
  const out = [];
  for (let i = 0; i < map.edges.length; i++) {
    const e = map.edges[i];
    if (e[0] === nodeId) out.push({ id: e[1], cost: e[2] });
    else if (e[1] === nodeId) out.push({ id: e[0], cost: e[2] });
  }
  return out;
}

export function nodeById(map, id) {
  for (let i = 0; i < map.nodes.length; i++) if (map.nodes[i].id === id) return map.nodes[i];
  return null;
}

// 최소 비용 경로 (지형 비용 반영)
export function findPath(map, fromId, toId) {
  const nodes = {};
  for (let i = 0; i < map.nodes.length; i++) nodes[map.nodes[i].id] = map.nodes[i];
  const dist = {}, prev = {}, seen = {};
  dist[fromId] = 0;
  const queue = [fromId];
  while (queue.length) {
    queue.sort(function (a, b) { return (dist[a] || 1e9) - (dist[b] || 1e9); });
    const cur = queue.shift();
    if (seen[cur]) continue;
    seen[cur] = 1;
    if (cur === toId) break;
    const nb = neighbors(map, cur);
    for (let i = 0; i < nb.length; i++) {
      const n = nodes[nb[i].id];
      const terr = TERRAIN[n.terrain] || TERRAIN.plain;
      const cost = nb[i].cost * terr.move;
      const nd = (dist[cur] || 0) + cost;
      if (dist[nb[i].id] == null || nd < dist[nb[i].id]) {
        dist[nb[i].id] = nd;
        prev[nb[i].id] = cur;
        queue.push(nb[i].id);
      }
    }
  }
  if (dist[toId] == null) return [];
  const path = [];
  let cur = toId;
  while (cur && cur !== fromId) { path.unshift(cur); cur = prev[cur]; }
  return path;
}

export function mapTick(G, dt) {
  const map = G.map;
  if (!map || map.done || map.pending) return [];
  const events = [];
  map.time += dt;
  map.tick++;
  const squad = map.squad;
  const node = nodeById(map, squad.node);

  // 부대 이동
  if (squad.moving && squad.to) {
    squad.prog += dt;
    const dest = nodeById(map, squad.to);
    const terr = TERRAIN[dest.terrain] || TERRAIN.plain;
    const cost = (dt * 1.0) / (6 * terr.move);
    if (squad.prog >= 6 * terr.move) {
      squad.moving = false;
      squad.from = squad.node;
      squad.node = squad.to;
      squad.to = null;
      squad.prog = 0;
      dest.visited = true;
      if (!squad.trail) squad.trail = [squad.node];
      squad.trail.push(dest.id);
      if (squad.trail.length > 14) squad.trail.shift();
      events.push({ kind: 'move', node: dest.id, text: '부대가 ' + terrainLabel(dest) + '에 도착했습니다.' });
      arrive(G, map, dest, events);
      if (squad.path.length) {
        const next = squad.path.shift();
        startMove(map, next);
      }
    }
  } else {
    // 목표가 없으면 부대장이 정한다 (자율 이동 AI)
    if (!squad.path.length) chooseGoal(G, map, events);
    if (squad.path.length) startMove(map, squad.path.shift());
    // 추격 중 순찰이 움직이면 4틱마다 경로를 다시 잡는다
    if (map.quest === 'exterminate' && map.tick % 4 === 0 && !squad.moving) {
      chooseGoal(G, map, events);
      if (squad.path.length) startMove(map, squad.path.shift());
    }
  }

  // 순찰 이동
  for (let i = 0; i < map.patrols.length; i++) {
    const p = map.patrols[i];
    if (!p.alive) continue;
    p.prog += dt * (p.chasing > 0 ? 1.25 : 1);
    p.chasing = Math.max(0, p.chasing - dt);
    if (p.prog >= 7) {
      p.prog = 0;
      p.idx = (p.idx + 1) % p.route.length;
      p.node = p.route[p.idx];
      const pn = nodeById(map, p.node);
      if (pn) pn.spotted = true;
      if (p.node === squad.node) {
        events.push({ kind: 'encounter', patrol: p.id });
      }
      // 인접 조우 — 순찰이 부대를 발견하면 50%로 붙는다
      const adj = neighbors(map, squad.node);
      let near = false;
      for (let j = 0; j < adj.length; j++) if (adj[j].id === p.node) near = true;
      if (near && map.quest !== 'recon') {
        p.spotted = true;
        if (rng(map.seed, 'ambush' + map.tick + p.id)() < 0.55) events.push({ kind: 'encounter', patrol: p.id });
        else events.push({ kind: 'near', patrol: p.id });
      }
    }
    // 순찰과 같은 노드면 조우
    if (p.node === squad.node && !squad.moving) events.push({ kind: 'encounter', patrol: p.id });
  }

  // 근접 조우 — 매 틱 확률 (순찰이 부대를 발견하면 붙는다)
  if (!map.pending && map.quest !== 'recon') {
    for (let i = 0; i < map.patrols.length; i++) {
      const p = map.patrols[i];
      if (!p.alive) continue;
      let near = p.node === squad.node;
      if (!near) {
        const adj = neighbors(map, squad.node);
        for (let j = 0; j < adj.length; j++) if (adj[j].id === p.node) { near = true; break; }
      }
      if (!near) continue;
      if (map.time - (p.lastNear || -9) < 1.6) continue;
      p.lastNear = map.time;
      if (rng(map.seed, 'meet' + map.tick + p.id)() < 0.55) {
        events.push({ kind: 'encounter', patrol: p.id });
        break;
      }
    }
  }

  // 지형 효과
  if (node && node.terrain === 'mist' && map.tick % 5 === 0) {
    events.push({ kind: 'mist', text: '독안개가 부대를 갉아먹고 있습니다.' });
  }
  if (node && node.type === 'shrine' && !node.done) {
    node.done = true;
    events.push({ kind: 'shrine', text: '성소의 빛이 부대의 상처를 감쌌습니다.' });
  }
  if (node && node.type === 'trap' && !node.done) {
    node.done = true;
    events.push({ kind: 'trap', text: '숨겨진 함정이 터졌습니다. 부대가 잠시 멈춥니다.' });
  }
  if (node && node.type === 'supply' && !node.done) {
    node.done = true;
    events.push({ kind: 'supply', text: '보급 상자를 발견했습니다. 마력 +10.' });
  }

  // 거점 유지
  if (node && node.type === 'capture') {
    node.hold += dt;
    if (map.quest === 'capture') {
      const held = map.nodes.filter(function (n) { return n.type === 'capture' && n.hold >= 6; }).length;
      map.objectives.main.have = held;
    }
  }

  // 생존
  if (map.quest === 'survive') {
    map.objectives.main.have = Math.min(map.objectives.main.need, Math.floor(map.time));
  }

  // 목표 판정
  checkObjectives(G, map, events);

  // 시간 초과
  if (!map.done && map.time > map.timeLimit) {
    map.done = true;
    map.result = { win: false, reason: 'timeout', text: '제한 시간이 끝났습니다. 부대가 후퇴합니다.' };
    events.push({ kind: 'end', result: map.result });
  }
  return events;
}

function terrainLabel(n) {
  const t = TERRAIN[(n && n.terrain) || 'plain'] || TERRAIN.plain;
  return t.place || t.name;
}

function startMove(map, toId) {
  const squad = map.squad;
  squad.from = squad.node;
  squad.to = toId;
  squad.moving = true;
  squad.prog = 0;
}

function arrive(G, map, node, events) {
  if (node.type === 'recon' && !node.done) {
    node.done = true;
    map.objectives.main.have = map.nodes.filter(function (n) { return n.type === 'recon' && n.done; }).length;
    events.push({ kind: 'recon', text: '조사 지점을 확인했습니다. (' + map.objectives.main.have + '/' + map.objectives.main.need + ')' });
  }
  if (node.type === 'goal' && map.quest === 'retrieve' && !map.relic) {
    map.relic = true;
    events.push({ kind: 'relic', text: '유물을 회수했습니다. 출발 지점으로 돌아가세요.' });
    map.squad.goal = map.start;
  }
  if (node.type === 'goal' && map.quest === 'escort') {
    map.objectives.main.have = 1;
  }
  // 조우 — 같은 노드 또는 한 다리 건너의 순찰
  for (let i = 0; i < map.patrols.length; i++) {
    const p = map.patrols[i];
    if (!p.alive) continue;
    if (p.node === node.id) { events.push({ kind: 'encounter', patrol: p.id }); break; }
    const adj = neighbors(map, node.id);
    let near = false;
    for (let j = 0; j < adj.length; j++) if (adj[j].id === p.node) near = true;
    if (near && map.quest !== 'recon') { events.push({ kind: 'near', patrol: p.id }); break; }
  }
}

function chooseGoal(G, map, events) {
  const squad = map.squad;
  const cur = nodeById(map, squad.node);
  let goal = map.goal;
  if (map.quest === 'recon') {
    let best = null, bd = 1e9;
    for (let i = 0; i < map.nodes.length; i++) {
      const n = map.nodes[i];
      if (n.type === 'recon' && !n.done) {
        const path = findPath(map, cur.id, n.id);
        const d = path.length;
        if (d < bd) { bd = d; best = n.id; }
      }
    }
    goal = best || map.start;
  } else if (map.quest === 'capture') {
    let best = null, bd = 1e9;
    for (let i = 0; i < map.nodes.length; i++) {
      const n = map.nodes[i];
      if (n.type === 'capture' && n.hold < 6) {
        const path = findPath(map, cur.id, n.id);
        if (path.length < bd) { bd = path.length; best = n.id; }
      }
    }
    goal = best || map.goal;
  } else if (map.quest === 'retrieve' && map.relic) {
    goal = map.start;
  } else if (map.quest === 'survive') {
    goal = map.start;
    return; // 제자리에서 버틴다
  } else if (map.quest === 'exterminate') {
    // 가장 가까운 살아 있는 순찰대 쪽으로
    let best = null, bd = 1e9;
    for (let i = 0; i < map.patrols.length; i++) {
      const p = map.patrols[i];
      if (!p.alive) continue;
      const path = findPath(map, cur.id, p.node);
      if (path.length < bd) { bd = path.length; best = p.node; }
    }
    goal = best || map.goal;
  } else {
    goal = map.goal;
  }
  if (!goal || goal === cur.id) return;
  const path = findPath(map, cur.id, goal);
  if (path.length) {
    squad.path = path;
    squad.goal = goal;
    events.push({ kind: 'plan', text: '부대가 ' + terrainLabel(nodeById(map, goal)) + ' 쪽으로 방향을 잡았습니다.' });
  }
}

export function checkObjectives(G, map, events) {
  if (map.done) return;
  const o = map.objectives.main;
  if (map.quest === 'exterminate') {
    o.have = map.patrols.filter(function (p) { return !p.alive; }).length;
    if (o.have >= o.need) {
      map.done = true;
      map.result = { win: true, reason: 'clear', text: '적 부대를 모두 쓰러뜨렸습니다. 다음 층이 열립니다.' };
      events.push({ kind: 'end', result: map.result });
    }
  } else if (map.quest === 'capture') {
    if (o.have >= o.need) {
      map.done = true;
      map.result = { win: true, reason: 'clear', text: '거점 두 곳을 모두 장악했습니다.' };
      events.push({ kind: 'end', result: map.result });
    }
  } else if (map.quest === 'recon') {
    if (o.have >= o.need && map.squad.node === map.start) {
      map.done = true;
      map.result = { win: true, reason: 'clear', text: '조사 지점을 모두 확인하고 돌아왔습니다.' };
      events.push({ kind: 'end', result: map.result });
    } else if (o.have >= o.need) {
      map.squad.goal = map.start;
      if (!map.squad.moving && !map.squad.path.length) {
        const path = findPath(map, map.squad.node, map.start);
        if (path.length) { map.squad.path = path; startMove(map, path.shift()); }
      }
    }
  } else if (map.quest === 'survive') {
    if (o.have >= o.need) {
      map.done = true;
      map.result = { win: true, reason: 'clear', text: '버텨냈습니다. 문이 열립니다.' };
      events.push({ kind: 'end', result: map.result });
    }
  } else if (map.quest === 'retrieve') {
    if (map.relic && map.squad.node === map.start && !map.squad.moving) {
      map.done = true;
      map.result = { win: true, reason: 'clear', text: '유물을 가지고 돌아왔습니다.' };
      events.push({ kind: 'end', result: map.result });
    }
  } else if (map.quest === 'escort') {
    if (map.objectives.main.have >= 1 && map.squad.node === map.goal && !map.squad.moving) {
      map.done = true;
      map.result = { win: true, reason: 'clear', text: '사절이 목표 지점에 도착했습니다.' };
      events.push({ kind: 'end', result: map.result });
    }
  }
}
