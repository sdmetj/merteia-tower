// 상태의 모양·생성·정규화. state는 data만 import한다.
import { SAVE_SCHEMA, DATA_VERSION, TALENT, TEREHEN, STAR_CAP } from '../data/balance.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { JOBS } from '../data/jobs.js';
import { SKILLS, JOB_SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { iGa } from './josa.js';

export function createGame(seed, now) {
  const G = {
    schema: SAVE_SCHEMA,
    seed: seed >>> 0,
    createdAt: now,
    lastSeenAt: now,
    dataVersion: DATA_VERSION,
    master: { name: '지휘자', starterChosen: false, interference: 100, interferenceMax: 100 },
    sanctum: {
      name: '잿빛 성역', lv: 3, fear: 0, regime: 'balanced', screening: 'selective',
      submaster: null, law: null, rulings: [], factions: [], purgeCount: 0,
      mourningUntil: 0, rumor: '성역이 조용합니다. 아직 아무 일도 일어나지 않았습니다.',
      layout: {}, clears: 0
    },
    wallet: { gold: 720, frag: 240 },
    tickets: { ten: 1 },
    items: { it_hilts: 1, it_oathstone: 0, it_promote: 0, it_potion: 1, it_meal: 1, it_purify: 0 },
    stones: [],
    heroes: {},
    order: [],
    dead: {},
    memorial: [],
    parties: [{ id: 'p1', name: '제1부대', slots: [], leader: null }],
    activeParty: 0,
    progress: { floor: 1, bestFloor: 0, cleared: [], tutorial: { step: 0, done: false }, claimed: {} },
    map: null,
    visions: [],
    journal: [],
    stats: { battles: 0, wins: 0, deaths: 0, summons: 0, purges: 0, duels: 0, spars: 0, awakenings: 0, promoted: 0, visionsScreen: 0, synth: 0, synthBoost: 0, synthCombine: 0 },
    settings: { speed: 1, sfx: true, fx: true, hand: 'right' },
    lastMineAt: 0,
    lastSocialAt: now,
    flags: {}
  };
  // 시작 영웅: ★5(엘렌) · 테레헨 · ★1 둘
  addHero(G, 'h_001', now);
  addHero(G, TEREHEN.id, now);
  addHero(G, 'h_045', now);
  addHero(G, 'h_051', now);
  setParty(G, 0, [
    { hero: 'h_001', row: 'front' }, { hero: 'h_045', row: 'front' }, { hero: TEREHEN.id, row: 'front' },
    { hero: 'h_051', row: 'back' }
  ]);
  G.parties[0].leader = 'h_001';
  G.stones.push(makeStone(G, { kind: 'guide', floor: 1, title: '잿빛 입구 — 첫 기록', tags: ['전열', '기본'], insightBase: 1, auto: false }));
  log(G, now, '성역', '영웅 넷이 문 앞에 섰습니다. 이름도, 쓸모도 아직 모릅니다.');
  return G;
}

export function makeStone(G, opt) {
  const id = 'vs_' + (G.stones.length + 1) + '_' + Math.floor((G.seed + G.stones.length * 7919) % 9973);
  return {
    id: id, kind: opt.kind || 'guide', floor: opt.floor || 1, title: opt.title || (opt.floor + '층의 기록'),
    tags: opt.tags || [], deaths: opt.deaths || [], insightBase: opt.insightBase || 1,
    fearBase: opt.fearBase || 0, truthful: opt.truthful !== false, dur: opt.dur || 60,
    audience: [], createdAt: opt.at || G.lastSeenAt, auto: !!opt.auto, watched: [], note: opt.note || ''
  };
}

export function addHero(G, rosterId, now) {
  const def = HERO_BY_ID[rosterId];
  if (!def || G.heroes[rosterId]) return G.heroes[rosterId] || null;
  const jobId = def.job;
  const skills = [];
  for (let i = 0; i < (def.skills || []).length; i++) if (SKILLS[def.skills[i]] && skills.indexOf(def.skills[i]) < 0) skills.push(def.skills[i]);
  const base = JOB_SKILLS[jobId] || [];
  for (let i = 0; i < base.length; i++) if (skills.indexOf(base[i]) < 0) skills.push(base[i]);
  const h = {
    id: def.id, name: def.name, star: def.star, starNow: def.star,
    level: 1, exp: 0, potential: 0,
    talent: def.talent || 'B', talentKnown: false,
    apt: Object.assign({ sword: 0, bow: 0, magic: 0, heal: 0, command: 0, craft: 0 }, def.apt || {}),
    latentApt: def.latentApt || null, latentKnown: false,
    job: { id: jobId, since: now, battles: 0, changed: false },
    jobHistory: [{ id: jobId, from: now, to: null, why: 'birth' }],
    skills: skills.slice(0, 3),
    element: def.element, horn: def.horn, hornCut: def.hornCut || null, origin: def.origin,
    persona: (def.persona || []).slice(), art: def.art, title: def.title || null, look: def.look || null,
    fatigue: 0, morale: 60, trust: 45, fear: 0, resolve: 20, contamination: 0,
    status: 'alive', condition: { injuryUntil: 0 },
    traits: {}, combatExp: 0, mind: [], rel: {}, battles: 0, sparWins: 0, gear: {},
    secretAwakened: false, debutAt: now, lastEvent: null
  };
  G.heroes[h.id] = h;
  G.order.push(h.id);
  return h;
}

// 합성제단의 조합으로 태어난 영웅. 로스터 def가 없는 새 개체다.
export function addSynthHero(G, spec, now) {
  const base = Object.keys(G.heroes).length + 1;
  let id = 's_' + base;
  let k = 1;
  while (G.heroes[id]) { id = 's_' + base + '_' + (k++); }
  const jobId = spec.job || 'swordsman';
  const h = {
    id: id, name: spec.name || '이름 없는 자', star: spec.star, starNow: spec.star,
    level: 1, exp: 0, potential: 0,
    talent: spec.talent || 'B', talentKnown: true,
    apt: Object.assign({ sword: 0, bow: 0, magic: 0, heal: 0, command: 0, craft: 0 }, spec.apt || {}),
    latentApt: spec.latentApt || null, latentKnown: false,
    job: { id: jobId, since: now, battles: 0, changed: false },
    jobHistory: [{ id: jobId, from: now, to: null, why: 'synth' }],
    skills: (spec.skills || []).slice(0, 3),
    element: spec.element || 'light', horn: spec.horn || 'pair', hornCut: null, origin: 'synth',
    persona: (spec.persona || ['calm', 'kind']).slice(), art: spec.art || 'n39', title: spec.title || '제단이 빚은 자', look: null,
    fatigue: 0, morale: 60, trust: 45, fear: 0, resolve: 20, contamination: 0,
    status: 'alive', condition: { injuryUntil: 0 },
    traits: {}, combatExp: 0, mind: [{ kind: 'synth', text: '합성제단의 불꽃에서 태어났습니다.', at: now }], rel: {}, battles: 0, sparWins: 0, gear: {},
    synthBonus: { atk: 0, def: 0, hp: 0 }, synth: { made: true, from: spec.from || 'synth' },
    secretAwakened: false, debutAt: now, lastEvent: null
  };
  G.heroes[h.id] = h;
  G.order.push(h.id);
  return h;
}

export function setParty(G, pi, slots) {
  const p = G.parties[pi] || G.parties[0];
  const seen = {};
  const rows = { front: 0, back: 0 };
  p.slots = [];
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (!G.heroes[s.hero] || seen[s.hero]) continue;
    if (p.slots.length >= 6) break;
    let row = s.row === 'back' ? 'back' : 'front';
    if (rows[row] >= 3) row = row === 'front' ? 'back' : 'front';
    if (rows[row] >= 3) continue;
    rows[row]++;
    seen[s.hero] = 1;
    p.slots.push({ hero: s.hero, row: row });
  }
  return p;
}

export function activeSquad(G) {
  const p = G.parties[G.activeParty] || G.parties[0];
  return p ? p.slots : [];
}

export function aliveHeroes(G) {
  const out = [];
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    if (h && h.status !== 'dead') out.push(h);
  }
  return out;
}

export function heroCombatReady(h) {
  return h && h.status !== 'dead' && h.status !== 'injured';
}

export function removeHero(G, id, cause, at, where) {
  const h = G.heroes[id];
  if (!h) return null;
  const rec = {
    id: h.id, name: h.name, star: h.starNow, job: h.job.id, level: h.level,
    cause: cause || 'unknown', at: at || G.lastSeenAt, where: where || '전장',
    title: h.title, look: h.look, art: h.art
  };
  G.dead[id] = rec;
  G.memorial.push(rec);
  if (G.sanctum.submaster && G.sanctum.submaster.id === id) G.sanctum.submaster = null;
  delete G.heroes[id];
  const oi = G.order.indexOf(id);
  if (oi >= 0) G.order.splice(oi, 1);
  for (let i = 0; i < G.parties.length; i++) {
    const p = G.parties[i];
    p.slots = p.slots.filter(function (s) { return s.hero !== id; });
    if (p.leader === id) p.leader = p.slots.length ? p.slots[0].hero : null;
  }
  G.progress.cleared = G.progress.cleared || [];
  G.stats.deaths++;
  log(G, at || G.lastSeenAt, where || '전장', iGa(h.name) + ' 사라졌습니다. ' + (cause === 'duel' ? '대기실의 결투였습니다.' : cause === 'purge' ? '합성제단에 바쳐졌습니다.' : cause === 'synth' ? '합성제단의 재료가 되었습니다.' : '전장에서 돌아오지 못했습니다.'));
  return rec;
}

export function log(G, at, where, text) {
  G.journal.unshift({ at: at, where: where, text: text });
  if (G.journal.length > 120) G.journal.length = 120;
}

export function normalize(G) {
  if (!G || !G.heroes) return G;
  G.schema = SAVE_SCHEMA;
  G.sanctum = G.sanctum || {};
  if (!G.sanctum.layout) G.sanctum.layout = {};
  if (typeof G.sanctum.fear !== 'number') G.sanctum.fear = 0;
  if (!G.sanctum.factions) G.sanctum.factions = [];
  if (!G.sanctum.rulings) G.sanctum.rulings = [];
  G.master = G.master || { name: '지휘자', interference: 100, interferenceMax: 100 };
  G.progress = G.progress || { floor: 1, bestFloor: 0, cleared: [], tutorial: { step: 0, done: false } };
  G.progress.cleared = G.progress.cleared || [];
  G.items = G.items || {};
  G.tickets = G.tickets || { ten: 0 };
  G.stones = G.stones || [];
  G.visions = G.visions || [];
  G.journal = G.journal || [];
  G.stats = G.stats || {};
  if (typeof G.stats.synth !== 'number') G.stats.synth = 0;
  G.parties = G.parties || [{ id: 'p1', name: '제1부대', slots: [], leader: null }];
  for (let i = 0; i < G.parties.length; i++) {
    const p = G.parties[i];
    p.slots = (p.slots || []).filter(function (s) { return !!G.heroes[s.hero]; });
  }
  G.order = (G.order || Object.keys(G.heroes)).filter(function (id) { return !!G.heroes[id]; });
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    if (!h.job || typeof h.job === 'string') h.job = { id: h.job || 'swordsman', since: G.lastSeenAt, battles: 0, changed: false };
    if (!h.apt) h.apt = { sword: 0, bow: 0, magic: 0, heal: 0, command: 0, craft: 0 };
    if (!h.mind) h.mind = [];
    if (typeof h.fear !== 'number') h.fear = 0;
    if (typeof h.resolve !== 'number') h.resolve = 20;
    if (typeof h.contamination !== 'number') h.contamination = 0;
    if (!h.condition) h.condition = { injuryUntil: 0 };
    if (!h.traits) h.traits = {};
    if (!h.rel) h.rel = {};
    if (!h.gear) h.gear = {};
    if (!h.synthBonus) h.synthBonus = { atk: 0, def: 0, hp: 0 };
    if (!h.skills || !h.skills.length) h.skills = (JOB_SKILLS[h.job.id] || []).slice();
    if (h.starNow > 7) h.starNow = 7;
    const cap = STAR_CAP[Math.max(1, h.starNow)];
    if (h.level > cap) h.level = cap;
    if (h.status === 'injured' && h.condition.injuryUntil && h.condition.injuryUntil < G.lastSeenAt) h.status = 'alive';
    // V4 이름·칭호 마이그레이션 — 옛 세이브의 한국식 임시 이름을 판타지 이름으로 맞춘다.
    const def = HERO_BY_ID[h.id];
    if (def) {
      if (h.secretAwakened) { if (def.id === TEREHEN.id) h.title = TEREHEN.title; }
      else { h.name = def.name; h.title = def.title; }
    }
  }
  if (G.map && !G.map.done) G.map = G.map;
  return G;
}

export function starterSwap(G, id) {
  if (G.master.starterChosen) return false;
  if (id !== 'h_001' && id !== 'h_002') return false;
  if (id === 'h_001') { G.master.starterChosen = true; return true; }
  // 엘렌 → 라나 교체
  const was = G.heroes.h_001;
  if (!was) return false;
  delete G.heroes.h_001;
  G.order = G.order.filter(function (x) { return x !== 'h_001'; });
  addHero(G, 'h_002', G.lastSeenAt);
  for (let i = 0; i < G.parties.length; i++) {
    const p = G.parties[i];
    for (let j = 0; j < p.slots.length; j++) if (p.slots[j].hero === 'h_001') p.slots[j].hero = 'h_002';
    if (p.leader === 'h_001') p.leader = 'h_002';
  }
  G.master.starterChosen = true;
  log(G, G.lastSeenAt, '소환진', '라나가 문을 넘었습니다. 값을 매기는 자의 첫 발소리입니다.');
  return true;
}
