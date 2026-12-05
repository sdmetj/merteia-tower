// 유일한 상태 변경 입구. main·ui·render는 이 함수만 부른다.
import { SUMMON, ASCEND_COST, BATTLE, FUSION } from '../data/balance.js';
import { ROSTER, HERO_BY_ID } from '../data/heroes.js';
import { JOBS } from '../data/jobs.js';
import { FLOOR_MAP } from '../data/floors.js';
import { UNLOCK_BY_ID } from '../data/unlocks.js';
import { PRESETS } from '../data/delegation.js';
import { roll } from './prng.js';
import { createBattle, step as simStep, setStance, intervene, runBattle } from './sim.js';
import { heroStats, partyCP } from './calc.js';
import { addHeroFromRoster } from './state.js';
import { ascend, fuse, gift, applyBattle } from './roster.js';
import { canEnter, onBattleWin, onBattleFail, checkUnlocks, markTutorialDone, markLobbyBuilt, setRoomName, devJumpFloor } from './progression.js';
import { advance, clockParts } from './worldClock.js';
import { resetDailyIfNeeded, daydungeonTickets, todayElement } from './economy.js';
import { place, move, rotate, buildCost, canAffordCost, payCost, upgrade, facilityEffect } from './lobby.js';
import { validatePreset, clonePreset } from './delegation.js';
import { STAR_CAP } from '../data/balance.js';

function ev(kind, payload) { return { kind: kind, payload: payload || {} }; }

function combatParty(G, index) {
  const ids = G.progress.parties[index] || [];
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    if (!h) continue;
    const job = JOBS[h.job];
    if (!job || !job.combat) continue;
    if (h.status !== 'alive') continue;
    out.push(heroStats(G, h, { synergy: 0, food: 0 }));
  }
  return out;
}

function pickHeroForStar(G, star) {
  const pool = ROSTER.filter(function (r) { return r.star === star && !G.heroes[r.id]; });
  if (pool.length === 0) return null;
  return pool[0];
}

function addSummoned(G, def) {
  const h = addHeroFromRoster(G, def.id, G.world.simT);
  if (!h) return null;
  // 파티 자동 편성(전투직 + 빈자리)
  const job = JOBS[def.job];
  if (job && job.combat) {
    for (let pi = 0; pi < 3; pi++) {
      const party = G.progress.parties[pi];
      if (party.length < 5 && (pi === 0 || G.progress.unlocks.indexOf('party.slot' + (pi + 1)) >= 0)) {
        party.push(h.id);
        break;
      }
    }
  }
  return h;
}

function doSummon(G, mode, count) {
  const s = SUMMON[mode];
  const cost = count === 10 ? s.cost10 : s.cost;
  const walletKey = mode === 'free' ? 'fragment' : 'shard';
  if (G.wallet[walletKey] < cost) return [ev('toast', { text: (mode === 'free' ? '뫼비우스 파편' : '별의 조각') + '이 부족합니다' })];
  G.wallet[walletKey] -= cost;
  const out = [ev('summon:start', { mode: mode, count: count })];
  const gained = [];
  for (let i = 0; i < count; i++) {
    G.stats.summons++;
    let star = 1;
    if (mode === 'free') {
      const r = roll(G.seed, G.stats.summons, 11, i) * 100;
      star = r < 55 ? 1 : r < 88 ? 2 : 3;
    } else {
      const r = roll(G.seed, G.stats.summons, 13, i) * 100;
      star = r < 74.5 ? 3 : r < 96.5 ? 4 : 5;
      G.progress.pity = (G.progress.pity || 0) + 1;
      if (star === 5) G.progress.pity = 0;
      else if (G.progress.pity >= 60) { star = 5; G.progress.pity = 0; }
    }
    let def = pickHeroForStar(G, star);
    if (!def) def = pickHeroForStar(G, star - 1) || pickHeroForStar(G, star + 1) || null;
    if (!def) {
      G.wallet.gold += 300;
      gained.push({ name: '운명의 잔향', star: star, refund: true });
      continue;
    }
    const h = addSummoned(G, def);
    if (h) {
      gained.push({ id: h.id, name: h.name, star: h.starNow, job: h.job, art: h.art, element: h.element });
      out.push(ev('summon:hero', { hero: gained[gained.length - 1] }));
    }
  }
  if (G.progress.tutorial.step === 'summon') {
    G.progress.tutorial.step = 'battle';
    out.push(ev('tutorial:next', { step: 'battle' }));
  }
  out.push(ev('summon:done', { heroes: gained, mode: mode }));
  return out;
}

export function dispatch(G, action) {
  const events = [];
  switch (action.type) {
    case 'TUTORIAL_SUMMON': {
      if (G.progress.tutorial.step !== 'summon') return { G: G, events: [ev('toast', { text: '이미 지나간 단계입니다' })] };
      if (!G.heroes.h_001 || !G.heroes.h_015) { /* starter */ }
      const h = addHeroFromRoster(G, 'h_019', G.world.simT);
      if (G.progress.parties[0].indexOf('h_019') < 0 && G.progress.parties[0].length < 5) G.progress.parties[0].push('h_019');
      G.progress.tutorial.step = 'fusion_demo';
      events.push(ev('tutorial:summoned', { hero: h ? { id: h.id, name: h.name, star: h.starNow, art: h.art, job: h.job } : null }));
      break;
    }
    case 'TUTORIAL_FUSION_DEMO': {
      G.progress.tutorial.step = 'battle';
      events.push(ev('tutorial:fusion', {}));
      break;
    }
    case 'TUTORIAL_DONE': {
      const added = markTutorialDone(G);
      events.push(ev('unlock:new', { ids: added }));
      break;
    }
    case 'SUMMON': {
      events.push.apply(events, doSummon(G, action.mode || 'free', action.count || 1));
      break;
    }
    case 'BATTLE_START': {
      const floor = action.floor || G.progress.floor;
      const enter = canEnter(G, floor);
      if (!enter.ok) { events.push(ev('toast', { text: enter.why })); break; }
      const party = combatParty(G, G.progress.partyActive || 0);
      if (party.length === 0) { events.push(ev('toast', { text: '출전할 전투직이 없습니다' })); break; }
      const def = FLOOR_MAP[floor];
      const seed = (G.seed ^ (floor * 7919) ^ (G.stats.battles * 104729)) >>> 0;
      G.battle = createBattle({ floor: floor, type: def.type, party: party, stance: action.stance || 'hold', bestFloor: G.progress.bestFloor }, seed);
      G.battle.heroIds = G.progress.parties[G.progress.partyActive || 0].slice();
      G.battle.floor = floor;
      events.push(ev('battle:start', { floor: floor, type: def.type, name: def.name }));
      break;
    }
    case 'BATTLE_STEP': {
      const S = G.battle;
      if (!S) break;
      const n = Math.min(30, Math.max(1, Math.round((action.ms || 100) / BATTLE.tickMs)));
      for (let i = 0; i < n && !S.over; i++) simStep(S);
      if (S.over) events.push(ev('battle:over', { win: S.result.win, result: S.result }));
      break;
    }
    case 'BATTLE_STANCE': {
      if (!G.battle) break;
      setStance(G.battle, action.stance);
      events.push(ev('battle:stance', { stance: action.stance }));
      break;
    }
    case 'BATTLE_INTERVENE': {
      if (!G.battle) break;
      const r = intervene(G.battle, action.kind);
      events.push(ev('toast', { text: r.msg }));
      break;
    }
    case 'BATTLE_END': {
      const S = G.battle;
      if (!S || !S.over) break;
      const floor = S.floor;
      const result = S.result;
      const heroIds = S.heroIds || [];
      const evs = applyBattle(G, heroIds, result, floor);
      let prog = null;
      if (result.win) prog = onBattleWin(G, floor, result);
      else prog = onBattleFail(G, floor, result.retreat);
      G.stats.playMs += result.ticks * 100;
      G.world.simT += result.ticks * 100;
      G.world.lastTickAt = G.world.simT;
      G.battle = null;
      const idSet = {};
      for (let i = 0; i < heroIds.length; i++) idSet[heroIds[i]] = true;
      events.push(ev('battle:end', {
        win: result.win, floor: floor, reward: prog && prog.reward, first: !!(prog && prog.first),
        deaths: evs.deaths, levelups: evs.levelups, unlocks: prog ? prog.unlocks : [],
        retreat: result.retreat, reason: result.reason
      }));
      if (prog && prog.unlocks && prog.unlocks.length) {
        for (let i = 0; i < prog.unlocks.length; i++) events.push(ev('unlock:new', { ids: [prog.unlocks[i]] }));
      }
      break;
    }
    case 'HERO_ASCEND': {
      const r = ascend(G, action.id);
      events.push(ev('toast', { text: r.ok ? r.name + ' → ★' + r.star : r.why }));
      if (r.ok) events.push(ev('hero:ascend', { id: action.id, star: r.star }));
      break;
    }
    case 'HERO_FUSE': {
      const r = fuse(G, action.target, action.mats || []);
      events.push(ev('toast', { text: r.ok ? r.name + ' 합성 완료 — ' + r.deleted.length + '명이 사라졌습니다' : r.why }));
      if (r.ok) events.push(ev('hero:fused', { target: action.target, deleted: r.deleted }));
      break;
    }
    case 'HERO_GIFT': {
      const r = gift(G, action.id, action.amount || 200);
      events.push(ev('toast', { text: r.ok ? '신뢰 +' + (action.amount || 200) / 100 : (r.why || '실패') }));
      break;
    }
    case 'PARTY_ASSIGN': {
      const party = G.progress.parties[action.partyIndex || 0];
      const h = G.heroes[action.id];
      if (!h) break;
      const job = JOBS[h.job];
      if (!job || !job.combat) { events.push(ev('toast', { text: '비전투직은 출전할 수 없습니다' })); break; }
      const idx = party.indexOf(action.id);
      if (idx >= 0) { party.splice(idx, 1); events.push(ev('party:changed', {})); break; }
      if (party.length >= 5) { events.push(ev('toast', { text: '파티는 5명까지입니다' })); break; }
      party.push(action.id);
      events.push(ev('party:changed', {}));
      break;
    }
    case 'PARTY_REMOVE': {
      const party = G.progress.parties[action.partyIndex || 0];
      const idx = party.indexOf(action.id);
      if (idx >= 0) party.splice(idx, 1);
      events.push(ev('party:changed', {}));
      break;
    }
    case 'PARTY_ACTIVE': {
      G.progress.partyActive = action.index || 0;
      events.push(ev('party:changed', {}));
      break;
    }
    case 'LOBBY_PLACE': {
      const r = place(G, action.layer || 1, action.id, action.x, action.y, action.rot || 0);
      events.push(ev('toast', { text: r.ok ? '배치했습니다' : r.why }));
      if (r.ok) { events.push(ev('lobby:changed', {})); events.push(ev('unlock:new', { ids: markLobbyBuilt(G) })); }
      break;
    }
    case 'LOBBY_MOVE': {
      const r = move(G, action.layer || 1, action.id, action.x, action.y);
      events.push(ev('toast', { text: r.ok ? '옮겼습니다' : r.why }));
      if (r.ok) events.push(ev('lobby:changed', {}));
      break;
    }
    case 'LOBBY_ROTATE': {
      const r = rotate(G, action.layer || 1, action.id);
      events.push(ev('toast', { text: r.ok ? '회전' : r.why }));
      if (r.ok) events.push(ev('lobby:changed', {}));
      break;
    }
    case 'FACILITY_BUILD': {
      const id = action.id;
      const lv = (G.facilities[id] && G.facilities[id].lv) || 0;
      const cost = buildCost(id, Math.max(1, lv + 1));
      const aff = canAffordCost(G, cost);
      if (!aff.ok) { events.push(ev('toast', { text: aff.why })); break; }
      if (lv === 0) {
        payCost(G, cost);
        G.facilities[id] = { lv: 1 };
        events.push(ev('toast', { text: '건설했습니다' }));
        events.push(ev('unlock:new', { ids: markLobbyBuilt(G) }));
      } else {
        const r = upgrade(G, id);
        events.push(ev('toast', { text: r.ok ? '업그레이드 Lv' + r.lv : r.why }));
      }
      events.push(ev('lobby:changed', {}));
      break;
    }
    case 'DELEGATION_SET': {
      const preset = clonePreset(action.presetId) || (G.delegation.presets[action.presetId] || null);
      if (!preset) { events.push(ev('toast', { text: '알 수 없는 프리셋입니다' })); break; }
      if (action.tweaks) {
        const t = action.tweaks;
        if (typeof t.fatigueMax === 'number') preset.sortie.fatigueMax = Math.min(80, Math.max(20, t.fatigueMax));
        if (typeof t.hpPctMin === 'number') preset.sortie.hpPctMin = Math.min(90, Math.max(30, t.hpPctMin));
        if (typeof t.maxBattlesPerDay === 'number') preset.budget.maxBattlesPerDay = Math.min(36, Math.max(0, t.maxBattlesPerDay));
        if (typeof t.safeMargin === 'number') preset.target.safeMargin = Math.min(10, Math.max(1, t.safeMargin));
      }
      const v = validatePreset(preset);
      if (!v.ok) { events.push(ev('toast', { text: v.why })); break; }
      G.delegation.presets[preset.id] = preset;
      G.delegation.activePreset = preset.id;
      G.world.haltUntil = null;
      G.delegation.today.halt = false;
      events.push(ev('delegation:set', { id: preset.id }));
      events.push(ev('toast', { text: '맡겼습니다. 닫아도 계속됩니다.' }));
      break;
    }
    case 'DELEGATION_HALT': {
      G.delegation.activePreset = null;
      events.push(ev('toast', { text: '위임을 멈췄습니다. 진행 중 교전은 끝까지 갑니다.' }));
      break;
    }
    case 'WORLD_ADVANCE': {
      const to = action.to || G.world.simT;
      const r = advance(G, to, { maxUnits: action.maxUnits || 12000 });
      events.push(ev('world:report', r));
      break;
    }
    case 'UNLOCK_SEEN': {
      if (G.progress.unlockSeen.indexOf(action.id) < 0) G.progress.unlockSeen.push(action.id);
      break;
    }
    case 'ROOM_NAME': {
      const name = (action.name || '').slice(0, 12);
      if (name.length < 2) { events.push(ev('toast', { text: '두 글자 이상 지어주세요' })); break; }
      const added = setRoomName(G, name);
      events.push(ev('toast', { text: '성역의 이름은 「' + name + '」' }));
      events.push(ev('unlock:new', { ids: added }));
      break;
    }
    case 'DEV_CLOCK': {
      const r = advance(G, G.world.simT + (action.ms || 0), { maxUnits: 60000 });
      events.push(ev('world:report', r));
      break;
    }
    case 'DEV_FLOOR': {
      const added = devJumpFloor(G, action.floor || 5);
      events.push(ev('toast', { text: action.floor + '층 해금' }));
      for (let i = 0; i < added.length; i++) events.push(ev('unlock:new', { ids: [added[i]] }));
      break;
    }
    case 'DEV_CURRENCY': {
      G.wallet.gold += 10000;
      G.wallet.fragment += 2000;
      G.wallet.shard += 1000;
      G.wallet.mat.wood += 60;
      G.wallet.mat.stone += 60;
      G.wallet.mat.ore += 60;
      G.wallet.mat.leather += 30;
      G.wallet.mat.cloth += 30;
      const els = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
      for (let i = 0; i < els.length; i++) G.wallet.stone[els[i]] += 30;
      events.push(ev('toast', { text: '테스트 재화 지급' }));
      break;
    }
    case 'DEV_LEVEL': {
      for (const id in G.heroes) {
        const h = G.heroes[id];
        h.level = Math.min(STAR_CAP[h.starNow], (action.level || 20));
        h.exp = 0;
      }
      events.push(ev('toast', { text: '영웅 레벨 조정' }));
      break;
    }
    case 'SHOP_BUY': {
      events.push(ev('toast', { text: '상점은 베타에서 준비 중입니다' }));
      break;
    }
    case 'NEW_GAME':
    case 'IMPORT':
      events.push(ev('system:save', { kind: action.type }));
      break;
    default:
      events.push(ev('toast', { text: '알 수 없는 액션: ' + action.type }));
  }
  return { G: G, events: events };
}
