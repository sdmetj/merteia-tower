// 상태의 모양·생성·정규화. state는 data만 import한다.
import { SAVE_SCHEMA, DATA_VERSION, STAR_CAP } from '../data/balance.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { JOBS } from '../data/jobs.js';
import { FACILITIES, START_LAYOUT } from '../data/facilities.js';

export function createState(seed, now) {
  const G = {
    schema: SAVE_SCHEMA,
    saveId: 's_' + (seed % 100000).toString(36),
    seed: seed,
    createdAt: now,
    lastSeenAt: now,
    dataVersion: DATA_VERSION,
    master: { name: '지휘자', roomName: null, interference: 100, interferenceMax: 100, regime: 'balanced' },
    progress: {
      floor: 1, bestFloor: 0, loopFrom: null,
      cleared: [], bonus: [], hints: [],
      unlocks: ['summon_circle', 'fairy'], unlockSeen: [],
      phase: 1, ending: null,
      tutorial: { step: 'summon', done: false },
      parties: [[], [], []], partyActive: 0,
      partyRow: [{}, {}, {}],
      flags: { lobby_built_once: false, room_named: false, bonus13: false }
    },
    wallet: {
      gold: 900, fragment: 300, shard: 0,
      stone: { fire: 0, water: 0, wind: 0, earth: 0, light: 0, dark: 0 },
      mat: { wood: 40, stone: 30, ore: 10, leather: 4, cloth: 6, herb: 4 },
      food: { grain: 5, meat: 2, herb: 3 }
    },
    heroes: {},
    order: [],
    dead: {},
    fusionLog: [],
    lobby: { F1: { tiles: {}, decor: [] }, F2: { tiles: {}, decor: [] }, F3: null, F4: null, workers: {}, nextBuildId: 1 },
    facilities: {},
    world: { simT: now, lastTickAt: now, tier: 'A', queue: [], sorties: [], haltUntil: null, settleCount: 0, bubbles: [], socTick: 0 },
    delegation: { activePreset: null, presets: {}, today: { day: Math.floor(now / 86400000), battles: 0, potions: 0, deaths: 0, halt: false, tickets: 0 } },
    journal: [],
    battle: null,
    events: { pending: [], fusionGrief: 0, grievance: {}, promise: [] },
    log: [],
    stats: { playMs: 0, battles: 0, deaths: 0, fusions: 0, bestFloor: 0, expeditions: 0, summons: 0, spars: 0, conflicts: 0, duels: 0, awakenings: 0 },
    settings: { speed: 1, sfx: true, bgm: true, reduceFx: false }
  };
  seedStarterHeroes(G, now);
  seedHome(G);
  return G;
}

// 튜토리얼 시작 영웅 2명: ★2 전사 + ★3 궁수
function seedStarterHeroes(G, now) {
  addHeroFromRoster(G, 'h_045', now);
  addHeroFromRoster(G, 'h_015', now);
  G.progress.parties[0] = ['h_045', 'h_015'];
  G.progress.partyRow[0] = { h_045: 'front', h_015: 'back' };
}

// 성역은 처음부터 서 있다. 건설·자유 배치는 5층 보스 뒤에 열리지만, 집은 이미 있다.
export function seedHome(G) {
  const F1 = G.lobby.F1;
  const keys = Object.keys(START_LAYOUT.F1);
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    if (!FACILITIES[id]) continue;
    const p = START_LAYOUT.F1[id];
    F1.tiles[id] = { x: p.x, y: p.y, rot: p.rot || 0 };
  }
  for (let i = 0; i < START_LAYOUT.decor.length; i++) {
    const d = START_LAYOUT.decor[i];
    F1.decor.push({ id: d.id, x: d.x, y: d.y, rot: d.rot || 0 });
  }
  G.facilities = {
    lodging: { lv: 1 }, training: { lv: 1 }, mess: { lv: 1 }, forge: { lv: 1 },
    tactics: { lv: 1 }, memorial: { lv: 1 }, altar: { lv: 1 }, fountain: { lv: 1 }
  };
}

export function addHeroFromRoster(G, rosterId, now) {
  const def = HERO_BY_ID[rosterId];
  if (!def) return null;
  G.heroes[rosterId] = {
    id: rosterId, name: def.name, star: def.star, job: def.job, element: def.element,
    horn: def.horn, hornCut: def.hornCut || null, origin: def.origin, persona: def.persona.slice(),
    skillIds: def.skillIds.slice(), art: def.art, title: def.title || null,
    level: 1, exp: 0, starNow: def.star, potential: 0,
    fatigue: 0, morale: 60, trust: 40, rel: {},
    combatExp: 0, traits: {}, sparWins: 0,
    gear: {}, gearPlus: {}, inscription: null, inscLv: 0,
    status: 'alive', layer: 1, room: null, condition: { injuryUntil: 0, taintedUntil: 0 },
    memorial: null, debutAt: now
  };
  G.order.push(rosterId);
  return G.heroes[rosterId];
}

export function normalize(G) {
  G.schema = G.schema || SAVE_SCHEMA;
  G.master = G.master || {};
  if (!G.master.regime) G.master.regime = 'balanced';
  G.progress = G.progress || {};
  G.progress.cleared = G.progress.cleared || [];
  G.progress.bonus = G.progress.bonus || [];
  G.progress.hints = G.progress.hints || [];
  G.progress.unlocks = G.progress.unlocks || ['summon_circle', 'fairy'];
  G.progress.unlockSeen = G.progress.unlockSeen || [];
  G.progress.parties = G.progress.parties || [[], [], []];
  while (G.progress.parties.length < 3) G.progress.parties.push([]);
  for (let i = 0; i < G.progress.parties.length; i++) {
    G.progress.parties[i] = G.progress.parties[i].filter(function (id) { return !!G.heroes[id]; });
  }
  G.progress.partyRow = G.progress.partyRow || [{}, {}, {}];
  while (G.progress.partyRow.length < 3) G.progress.partyRow.push({});
  G.progress.partyActive = G.progress.partyActive || 0;
  G.progress.flags = G.progress.flags || {};
  if (!G.progress.tutorial) G.progress.tutorial = { step: 'done', done: true };
  G.world = G.world || { simT: G.lastSeenAt, lastTickAt: G.lastSeenAt, tier: 'A', queue: [], sorties: [], haltUntil: null, settleCount: 0 };
  G.world.sorties = [];
  G.world.queue = [];
  G.world.bubbles = G.world.bubbles || [];
  if (typeof G.world.socTick !== 'number') G.world.socTick = Math.floor((G.world.simT || 0) / 3600000);
  G.delegation = G.delegation || { activePreset: null, presets: {}, today: { day: Math.floor(G.world.simT / 86400000), battles: 0, potions: 0, deaths: 0, halt: false } };
  G.delegation.today = G.delegation.today || { day: Math.floor(G.world.simT / 86400000), battles: 0, potions: 0, deaths: 0, halt: false };
  G.events = G.events || { pending: [], fusionGrief: 0, grievance: {}, promise: [] };
  G.journal = G.journal || [];
  G.order = G.order || Object.keys(G.heroes);
  G.order = G.order.filter(function (id) { return !!G.heroes[id]; });
  G.dead = G.dead || {};
  G.fusionLog = G.fusionLog || [];
  G.lobby = G.lobby || { F1: { tiles: {}, decor: [] }, F2: { tiles: {}, decor: [] }, F3: null, F4: null, workers: {}, nextBuildId: 1 };
  G.lobby.F1 = G.lobby.F1 || { tiles: {}, decor: [] };
  if (!G.lobby.F1.tiles) G.lobby.F1.tiles = {};
  if (!G.lobby.F1.decor) G.lobby.F1.decor = [];
  if (!G.facilities) G.facilities = {};
  if (!G.lobby.F1.tiles || Object.keys(G.lobby.F1.tiles).length === 0) seedHome(G);
  G.battle = null;
  if (!G.stats) G.stats = {};
  if (typeof G.stats.spars !== 'number') G.stats.spars = 0;
  if (typeof G.stats.conflicts !== 'number') G.stats.conflicts = 0;
  if (typeof G.stats.duels !== 'number') G.stats.duels = 0;
  if (typeof G.stats.awakenings !== 'number') G.stats.awakenings = 0;
  for (const id of Object.keys(G.heroes)) {
    const h = G.heroes[id];
    const def = HERO_BY_ID[id];
    if (def) {
      h.name = def.name; h.star = def.star; h.job = def.job; h.element = def.element;
      h.horn = def.horn; h.hornCut = def.hornCut || null; h.origin = def.origin;
      h.persona = def.persona.slice(); h.skillIds = def.skillIds.slice(); h.art = def.art; h.title = def.title || null;
    }
    if (!h.starNow) h.starNow = h.star ? h.star : 1;
    if (h.trust == null) h.trust = 40;
    if (h.morale == null) h.morale = 60;
    if (h.fatigue == null) h.fatigue = 0;
    if (!h.rel) h.rel = {};
    if (!h.condition) h.condition = { injuryUntil: 0, taintedUntil: 0 };
    if (typeof h.combatExp !== 'number') h.combatExp = 0;
    if (!h.traits) h.traits = {};
    if (typeof h.sparWins !== 'number') h.sparWins = 0;
    if (h.starNow > 7) h.starNow = 7;
    const cap = STAR_CAP[h.starNow];
    if (h.level > cap) h.level = cap;
    // 파티 행 정보가 없으면 직업으로 보정한다.
    for (let pi = 0; pi < G.progress.parties.length; pi++) {
      const party = G.progress.parties[pi] || [];
      if (party.indexOf(h.id) < 0) continue;
      if (!G.progress.partyRow[pi]) G.progress.partyRow[pi] = {};
      if (!G.progress.partyRow[pi][h.id]) {
        const job = JOBS[h.job];
        G.progress.partyRow[pi][h.id] = (job && (job.role === 'tank' || job.role === 'melee') ? 'front' : 'back');
      }
    }
  }
  return G;
}
