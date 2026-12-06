// 모든 상태 변경의 단일 입구 — dispatch(G, action) → { events }
import { SUMMON, ASCEND_COST, ASCEND, TALENT, TALENT_DIST, TEREHEN, SCREENING, ECONOMY, VISION, STAR_CAP, SYNTH } from '../data/balance.js';
import { HERO_BY_ID, PERSONA_NAME } from '../data/heroes.js';
import { JOBS, JOB_LIST, FAMILY_NAME } from '../data/jobs.js';
import { SKILLS, JOB_SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { FLOOR_MAP, FLOORS, REWARD } from '../data/floors.js';
import { FACILITIES, FACILITY_BY_ID } from '../data/facilities.js';
import { TRAITS, TRAIT_STEPS, TRAIT_MAX, REGIMES } from '../data/traits.js';
import { addHero, addSynthHero, removeHero, log, setParty, aliveHeroes, makeStone, starterSwap } from './state.js';
import { synthMatReason, boostPreview, combineNeed, combineGold, combinePool, makeSynthHeroSpec } from './synth.js';
import { heroStats, expToNext, statCap, jobFit, cpOf, bpOf } from './calc.js';
import { generateMap, mapTick, nodeById, findPath, bestInsight } from './mapgen.js';
import { recordVision, manualScreen, autoScreen } from './vision.js';
import { formFactions, socialEvent, purge, appointSubmaster, dismissSubmaster, submasterRuling, lawForPersona } from './society.js';
import { advance } from './worldClock.js';
import { rng } from './prng.js';
import { iGa } from './josa.js';

function ev(kind, payload) { return { kind: kind, payload: payload || {} }; }

export function dispatch(G, action) {
  const events = [];
  const now = G.lastSeenAt;
  switch (action.type) {
    case 'STARTER': {
      if (starterSwap(G, action.id)) {
        events.push(ev('starter:done', { id: action.id }));
        events.push(ev('toast', { text: action.id === 'h_002' ? '라나가 합류했습니다.' : '엘렌이 합류했습니다.' }));
      }
      break;
    }
    case 'SUMMON': return doSummon(G, action, events);
    case 'GIFT': return doGift(G, action, events);
    case 'EQUIP': return doEquip(G, action, events);
    case 'USE_STONE': return doUseStone(G, action, events);
    case 'APPRAISE': return doAppraise(G, action, events);
    case 'JOB': return doJob(G, action, events);
    case 'PROMOTE': return doPromote(G, action, events);
    case 'SYNTH_BOOST': return doSynthBoost(G, action, events);
    case 'SYNTH_COMBINE': return doSynthCombine(G, action, events);
    case 'TRAIN': return doTrain(G, action, events);
    case 'REST': return doRest(G, action, events);
    case 'MINE': return doMine(G, action, events);
    case 'BUY': return doBuy(G, action, events);
    case 'SET_PARTY': {
      setParty(G, G.activeParty, action.slots || []);
      G.parties[G.activeParty].leader = action.leader || (G.parties[G.activeParty].slots[0] || {}).hero || null;
      events.push(ev('party:changed'));
      break;
    }
    case 'SET_LEADER': {
      const p = G.parties[G.activeParty];
      if (G.heroes[action.hero]) p.leader = action.hero;
      events.push(ev('party:changed'));
      break;
    }
    case 'SET_POLICY': {
      if (SCREENING[action.policy]) { G.sanctum.screening = action.policy; log(G, now, '기록의 방', '상영 기조를 「' + SCREENING[action.policy].name + '」으로 바꿨습니다.'); }
      break;
    }
    case 'SET_REGIME': {
      if (REGIMES[action.regime]) { G.sanctum.regime = action.regime; log(G, now, '전술소', '규율을 「' + REGIMES[action.regime].name + '」으로 정했습니다.'); }
      break;
    }
    case 'START_MAP': return doStartMap(G, action, events);
    case 'MAP_TICK': return doMapTick(G, action, events);
    case 'INTERVENE': return doIntervene(G, action, events);
    case 'CLASH_END': return doClashEnd(G, action, events);
    case 'SETTLE_MAP': {
      if (G.map && G.map.done && !G.map.settled) {
        G.map.settled = true;
        settleMap(G, action.result || G.map.result, events);
      }
      break;
    }
    case 'MAP_RETREAT': return doMapRetreat(G, events);
    case 'LAYOUT': {
      if (action.id && FACILITY_BY_ID[action.id]) {
        G.sanctum.layout[action.id] = { x: Math.max(0.03, Math.min(0.97, action.x)), y: Math.max(0.12, Math.min(0.9, action.y)) };
      }
      break;
    }
    case 'APPOINT': return doAppoint(G, action, events);
    case 'DISMISS': {
      const r = dismissSubmaster(G, now);
      events.push(ev('toast', { text: r.text }));
      break;
    }
    case 'PURGE': return doPurge(G, action, events);
    case 'ADVANCE': {
      const res = advance(G, action.to, { maxUnits: action.maxUnits || 60000 });
      G.lastSeenAt = action.to;
      events.push(ev('world:report', res.report));
      break;
    }
    case 'SOCIAL': {
      formFactions(G, now);
      const lines = socialEvent(G, now + (action.nudge || 0));
      if (lines) events.push(ev('social:event', { lines: lines }));
      break;
    }
    case 'RULING': {
      const t = submasterRuling(G, now);
      if (t) events.push(ev('toast', { text: t }));
      break;
    }
    case 'ACK_TUTORIAL': {
      G.progress.tutorial.step = action.step || 99;
      if (action.done) G.progress.tutorial.done = true;
      break;
    }
    case 'SPEED': {
      G.settings.speed = action.speed === 2 ? 2 : 1;
      if (G.map) G.map.speed = G.settings.speed;
      break;
    }
    default: break;
  }
  return { events: events };
}

// ── 소환 ─────────────────────────────────────────────
function doSummon(G, action, events) {
  const ten = !!action.ten;
  const free = ten && G.tickets && G.tickets.ten > 0;
  const cost = ten ? SUMMON.ten : SUMMON.single;
  if (!free && G.wallet.frag < cost) {
    events.push(ev('toast', { text: '뫼비우스 파편이 부족합니다. (' + cost + ' 필요)' }));
    events.push(ev('summon:fail', { need: cost, have: G.wallet.frag }));
    return { events: events };
  }
  if (free) G.tickets.ten -= 1;
  else G.wallet.frag -= cost;
  const owned = {};
  for (let i = 0; i < G.order.length; i++) owned[G.order[i]] = 1;
  const heroes = [];
  const n = ten ? 10 : 1;
  for (let i = 0; i < n; i++) {
    let star = rollStar(G, 'sum' + G.stats.summons + '_' + i);
    if (ten && i === n - 1 && star < SUMMON.guaranteeTen) star = SUMMON.guaranteeTen;
    const pool = [];
    for (let j = 0; j < ROSTER_IDS.length; j++) {
      const id = ROSTER_IDS[j];
      const def = HERO_BY_ID[id];
      if (!def || owned[id]) continue;
      if (def.star === star && id !== TEREHEN.id) pool.push(id);
    }
    if (!pool.length) {
      // 해당 성급이 모두 소진되면 가까운 성급에서
      for (let s = 1; s <= 5 && !pool.length; s++) {
        for (let j = 0; j < ROSTER_IDS.length; j++) {
          const id = ROSTER_IDS[j]; const def = HERO_BY_ID[id];
          if (def && !owned[id] && def.star === s && id !== TEREHEN.id) pool.push(id);
        }
      }
    }
    if (!pool.length) { G.wallet.frag += 40; continue; }
    const id = pool[Math.floor(rng(G.seed, 'pool' + G.stats.summons + '_' + i)() * pool.length) % pool.length];
    owned[id] = 1;
    const h = addHero(G, id, G.lastSeenAt);
    if (h) heroes.push(h);
  }
  G.stats.summons += n;
  if (!free) { /* cost already */ }
  // 빈 자리 자동 편성
  const p = G.parties[G.activeParty];
  let frontN = p.slots.filter(function (s) { return s.row === 'front'; }).length;
  let backN = p.slots.filter(function (s) { return s.row === 'back'; }).length;
  for (let i = 0; i < heroes.length; i++) {
    if (p.slots.length >= 6) break;
    if (p.slots.some(function (s) { return s.hero === heroes[i].id; })) continue;
    const job = JOBS[heroes[i].job.id];
    let row = job && job.row === 'back' ? 'back' : 'front';
    if (row === 'front' && frontN >= 3) row = 'back';
    if (row === 'back' && backN >= 3) row = 'front';
    if ((row === 'front' ? frontN : backN) >= 3) continue;
    if (row === 'front') frontN++; else backN++;
    p.slots.push({ hero: heroes[i].id, row: row });
    if (!p.leader) p.leader = heroes[i].id;
  }
  log(G, G.lastSeenAt, '소환진', ten ? '10연차 소환 — ' + heroes.map(function (h) { return h.name; }).join(', ') : heroes.length ? iGa(heroes[0].name) + ' 문을 넘었습니다.' : '아무도 오지 않았습니다.');
  events.push(ev('summon:done', { heroes: heroes.map(function (h) { return { id: h.id, name: h.name, star: h.star, talent: h.talent, talentKnown: h.talentKnown, art: h.art, job: h.job.id, title: h.title }; }), free: free, cost: free ? 0 : cost }));
  return { events: events };
}

const ROSTER_IDS = Object.keys(HERO_BY_ID);

function rollStar(G, salt) {
  const r = rng(G.seed, salt)() * 100;
  let acc = 0;
  const keys = [1, 2, 3, 4, 5];
  for (let i = 0; i < keys.length; i++) {
    acc += SUMMON.rate[keys[i]];
    if (r < acc) return keys[i];
  }
  return 1;
}

// ── 아이템 건네기 ──────────────────────────────────
function doGift(G, action, events) {
  const h = G.heroes[action.hero];
  const itemId = action.item;
  const item = ITEMS[itemId];
  if (!h) return { events: [ev('toast', { text: '영웅이 없습니다.' })] };
  if (!item) return { events: [ev('toast', { text: '그런 아이템은 없습니다.' })] };
  const have = G.items[itemId] || 0;
  if (have <= 0) return { events: [ev('toast', { text: item.name + '이(가) 없습니다.' })] };

  if (itemId === TEREHEN.secretItem) {
    if (h.id === TEREHEN.id && !h.secretAwakened) {
      h.secretAwakened = true;
      h.talentKnown = true;
      h.traits = h.traits || {};
      h.traits.t_bloom = 1;
      h.talent = 'EX';
      h.fakeGrade = null;
      h.title = TEREHEN.title;
      h.apt.command = Math.max(2, h.apt.command || 0);
      h.skills = (h.skills || []).concat(['sk_bloom']).filter(function (v, i, a) { return a.indexOf(v) === i; });
      h.trust = Math.min(100, h.trust + TEREHEN.awakenTrust);
      h.resolve = Math.min(100, h.resolve + TEREHEN.awakenResolve);
      h.potential = Math.min(0.15, (h.potential || 0) + 0.05);
      h.mind.push({ kind: 'awaken', text: '검집이 울었습니다. 손끝에서 빛이 새어 나왔습니다.', at: G.lastSeenAt, salience: 100 });
      G.items[itemId] -= 1;
      G.stats.awakenings++;
      log(G, G.lastSeenAt, '숙소', '테레헨의 검집이 울었다. 규격 외의 재능이 개화했다 — 「' + TEREHEN.title + '」.');
      events.push(ev('terchen:awaken', { heroId: h.id, name: h.name, title: TEREHEN.title, text: '빛바랜 흑철 검집 안쪽에서 작은 십자가 빛났습니다. 테레헨의 눈동자에 같은 모양이 떠올랐습니다.' }));
      return { events: events };
    }
    // 다른 영웅에게는 평범한 잡템 — 소모하지 않는다.
    h.trust = Math.min(100, h.trust + 1);
    events.push(ev('toast', { text: h.name + '은(는) 낡은 검집을 잠깐 들여다보다 돌려주었습니다. 아무 일도 일어나지 않았습니다.' }));
    return { events: events };
  }
  const r = applyItem(G, h, item, nowOr(G));
  if (!r.ok) return { events: [ev('toast', { text: r.text })] };
  G.items[itemId] -= 1;
  log(G, G.lastSeenAt, '숙소', h.name + '에게 ' + item.name + '을(를) 건넸다. ' + r.text);
  events.push(ev('gift:done', { heroId: h.id, item: itemId, text: r.text }));
  events.push(ev('toast', { text: r.text }));
  return { events: events };
}

function nowOr(G) { return G.lastSeenAt; }

function applyItem(G, h, item, now) {
  if (item.kind === 'gift') {
    h.trust = Math.min(100, h.trust + 8);
    h.resolve = Math.min(100, h.resolve + 6);
    return { ok: true, text: '신뢰 +8, 투지 +6.' };
  }
  if (item.kind === 'potion') {
    h.status = h.status === 'tainted' ? 'tainted' : 'alive';
    h.condition.injuryUntil = 0;
    h.fatigue = Math.max(0, h.fatigue - 10);
    return { ok: true, text: '부상이 나았다. 피로 −10.' };
  }
  if (item.kind === 'food') {
    h.fatigue = Math.max(0, h.fatigue - 45);
    h.morale = Math.min(100, h.morale + 6);
    return { ok: true, text: '피로 −45, 사기 +6.' };
  }
  if (item.kind === 'purify') {
    h.contamination = Math.max(0, (h.contamination || 0) - 50);
    if (h.status === 'tainted' && h.contamination < 100) h.status = 'alive';
    return { ok: true, text: '오염 −50.' };
  }
  if (item.kind === 'stone') {
    return { ok: false, text: '승급석은 가방이나 영웅 상세에서 승급 의식에 씁니다.' };
  }
  return { ok: false, text: '지금은 사용할 수 없습니다.' };
}

function doEquip(G, action, events) {
  const h = G.heroes[action.hero];
  const item = ITEMS[action.item];
  if (!h || !item || item.kind !== 'gear') return { events: [ev('toast', { text: '장비 아이템이 아닙니다.' })] };
  if ((G.items[item.id] || 0) <= 0) return { events: [ev('toast', { text: item.name + '이(가) 없습니다.' })] };
  h.gear = h.gear || {};
  const old = h.gear[item.slot || 'weapon'];
  if (old) G.items[old] = (G.items[old] || 0) + 1;
  h.gear[item.slot || 'weapon'] = item.id;
  G.items[item.id] -= 1;
  h.trust = Math.min(100, h.trust + 1);
  log(G, G.lastSeenAt, '숙소', h.name + '에게 ' + item.name + '을(를) 쥐여 주었습니다.');
  events.push(ev('gift:done', { heroId: h.id, text: h.name + ' — ' + item.name + ' 장착.' }));
  events.push(ev('toast', { text: h.name + '이(가) ' + item.name + '을(를) 장착했습니다.' }));
  return { events: events };
}

function doUseStone(G, action, events) {
  const r = manualScreen(G, action.stone, action.hero);
  if (!r.ok) return { events: [ev('toast', { text: r.text })] };
  events.push(ev('stone:done', { text: r.text, heroId: action.hero }));
  events.push(ev('toast', { text: r.text }));
  return { events: events };
}

function doAppraise(G, action, events) {
  const h = G.heroes[action.hero];
  if (!h) return { events: [ev('toast', { text: '영웅이 없습니다.' })] };
  if (h.talentKnown) return { events: [ev('toast', { text: '이미 감정을 마쳤습니다.' })] };
  if (h.id === TEREHEN.id && !h.secretAwakened) {
    if (G.wallet.gold < 200) return { events: [ev('toast', { text: '금이 부족합니다. (200 필요)' })] };
    G.wallet.gold -= 200;
    h.talentKnown = true;
    h.fakeGrade = 'C';
    h.trust = Math.min(100, h.trust + 2);
    log(G, G.lastSeenAt, '훈련소', h.name + '의 적성 감정 — 재능 C, 주적성 ' + FAMILY_NAME[mainFamily(h)] + '.');
    events.push(ev('appraise:done', { heroId: h.id, grade: 'C', fake: true, name: h.name, latent: null, text: h.name + '의 재능은 C — 평범 이하. 주적성은 ' + FAMILY_NAME[mainFamily(h)] + '.' }));
    return { events: events };
  }
  const t = TALENT[h.talent] || TALENT.B;
  const cost = h.talent === 'S' || h.talent === 'EX' ? 800 : 200;
  if (G.wallet.gold < cost) return { events: [ev('toast', { text: '금이 부족합니다. (' + cost + ' 필요)' })] };
  G.wallet.gold -= cost;
  h.talentKnown = true;
  h.latentKnown = !!h.latentApt;
  h.trust = Math.min(100, h.trust + 2);
  log(G, G.lastSeenAt, '훈련소', h.name + '의 적성 감정 — 재능 ' + h.talent + ', 주적성 ' + mainFamily(h) + '.');
  events.push(ev('appraise:done', { heroId: h.id, grade: h.talent, name: h.name, latent: h.latentApt || null, text: h.name + '의 재능은 ' + h.talent + ' — ' + t.name + '. 주적성은 ' + FAMILY_NAME[mainFamily(h)] + '.' }));
  return { events: events };
}

export function mainFamily(h) {
  const apt = h.apt || {};
  let best = 'sword', bv = -1;
  for (const k in apt) if (apt[k] > bv) { bv = apt[k]; best = k; }
  return best;
}

function doJob(G, action, events) {
  const h = G.heroes[action.hero];
  const job = JOBS[action.job];
  if (!h || !job) return { events: [ev('toast', { text: '그 보직으로는 옮길 수 없습니다.' })] };
  if (h.job.id === job.id) return { events: [ev('toast', { text: '이미 그 보직입니다.' })] };
  const fit = jobFit({ apt: h.apt, latentKnown: h.latentKnown, latentApt: h.latentApt, id: h.id, secretAwakened: h.secretAwakened }, job.id);
  h.jobHistory.push({ id: h.job.id, from: h.job.since, to: G.lastSeenAt, why: 'change' });
  h.job = { id: job.id, since: G.lastSeenAt, battles: 0, changed: true };
  const add = (JOB_SKILLS[job.id] || []);
  for (let i = 0; i < add.length; i++) if (h.skills.indexOf(add[i]) < 0) h.skills.push(add[i]);
  if (h.skills.length > 4) h.skills = h.skills.slice(0, 4);
  h.mind.push({ kind: 'job_change', text: job.name + '으로 보직을 옮겼습니다.', at: G.lastSeenAt });
  if (fit < 0.7) h.trust = Math.max(0, h.trust - 3);
  log(G, G.lastSeenAt, '전술소', h.name + '의 보직을 ' + job.name + '으로 바꿨다. 적합도 ' + Math.round(fit * 100) + '%.');
  events.push(ev('job:done', { text: h.name + ' → ' + job.name + ' (적합도 ' + Math.round(fit * 100) + '%)', fit: fit }));
  return { events: events };
}

function doPromote(G, action, events) {
  const h = G.heroes[action.hero];
  if (!h) return { events: [ev('toast', { text: '영웅이 없습니다.' })] };
  if (h.status === 'tainted') return { events: [ev('toast', { text: '오염된 영웅은 승급할 수 없습니다. 정화의 물이 필요합니다.' })] };
  const cap = statCap(h.starNow);
  if (h.level < cap) return { events: [ev('toast', { text: '레벨 상한(' + cap + ')에 먼저 도달해야 합니다.' })] };
  if (h.starNow >= 7) return { events: [ev('toast', { text: '이미 ★7입니다.' })] };
  const cost = ASCEND_COST[h.starNow];
  if (!cost) return { events: [ev('toast', { text: '더는 승급할 수 없습니다.' })] };
  if ((G.items.it_promote || 0) < cost.stone) return { events: [ev('toast', { text: '승급석이 부족합니다. (' + cost.stone + ' 필요)' })] };
  if (G.wallet.gold < cost.gold) return { events: [ev('toast', { text: '금이 부족합니다. (' + cost.gold + ' 필요)' })] };
  const t = TALENT[h.talent] || TALENT.B;
  let fail = 0;
  if (h.starNow >= 3) fail = h.starNow === 3 ? ASCEND.fail4 : h.starNow === 4 ? ASCEND.fail5 : ASCEND.fail6;
  fail = Math.max(0.02, fail - t.ascend);
  G.items.it_promote -= cost.stone;
  G.wallet.gold -= cost.gold;
  const r = rng(G.seed, 'promote' + h.id + h.starNow + G.stats.promoted)();
  if (r < fail) {
    h.contamination = Math.min(100, (h.contamination || 0) + ASCEND.contamination);
    if (h.contamination >= ASCEND.taintAt) h.status = 'tainted';
    log(G, G.lastSeenAt, '합성제단', h.name + '의 승급 의식이 실패했다. 오염 +' + ASCEND.contamination + (h.status === 'tainted' ? ' — 기록이 진짜였습니다.' : ''));
    events.push(ev('promote:fail', { heroId: h.id, text: '승급 의식이 흔들렸습니다. ' + h.name + '의 오염이 ' + h.contamination + '까지 올라갔습니다.' + (h.status === 'tainted' ? ' 영상이 진짜였습니다. 스탯 −20%, 승급 불가.' : '') }));
    return { events: events };
  }
  h.starNow += 1;
  G.stats.promoted++;
  h.trust = Math.min(100, h.trust + 3);
  log(G, G.lastSeenAt, '합성제단', iGa(h.name) + ' ' + h.starNow + '성이 되었습니다.');
  events.push(ev('promote:ok', { heroId: h.id, star: h.starNow, text: iGa(h.name) + ' ' + h.starNow + '성이 되었습니다. 상한 Lv' + statCap(h.starNow) + '.' }));
  return { events: events };
}

// ── 합성제단 ───────────────────────────────────────

// 조합으로 태어난 영웅이 부대에 빈 자리가 있으면 들어간다.
function autoSlot(G, h) {
  const p = G.parties[G.activeParty];
  if (!p || p.slots.length >= 6) return false;
  const job = JOBS[h.job.id] || JOBS.swordsman;
  let front = 0, back = 0;
  for (let i = 0; i < p.slots.length; i++) {
    if (p.slots[i].row === 'back') back++; else front++;
  }
  let row = job.row === 'back' ? 'back' : 'front';
  if ((row === 'front' ? front : back) >= 3) row = row === 'front' ? 'back' : 'front';
  if ((row === 'front' ? front : back) >= 3) return false;
  p.slots.push({ hero: h.id, row: row });
  if (!p.leader) p.leader = h.id;
  return true;
}

function pct(v) { return Math.round((v || 0) * 100); }

// 강화 합성 — 베이스 1명 + 재료 1~3명. 경험·영구 보정·확률 계승.
function doSynthBoost(G, action, events) {
  const base = G.heroes[action.base];
  if (!base || base.status === 'dead') return { events: [ev('toast', { text: '베이스 영웅을 먼저 고르세요.', bad: true })] };
  const raw = Array.isArray(action.mats) ? action.mats : [];
  const ids = [];
  for (let i = 0; i < raw.length; i++) if (raw[i] && ids.indexOf(raw[i]) < 0) ids.push(raw[i]);
  if (ids.length < SYNTH.boost.minMats) return { events: [ev('toast', { text: '재료 영웅을 1명 이상 고르세요.', bad: true })] };
  if (ids.length > SYNTH.boost.maxMats) return { events: [ev('toast', { text: '재료는 최대 3명까지입니다.', bad: true })] };
  const mats = [];
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    const why = synthMatReason(G, h, base.id);
    if (why) return { events: [ev('toast', { text: why, bad: true })] };
    mats.push(h);
  }
  const pv = boostPreview(G, base, mats);
  if (G.wallet.gold < pv.gold) return { events: [ev('toast', { text: '금이 부족합니다. (' + pv.gold + ' 필요)', bad: true })] };

  G.wallet.gold -= pv.gold;
  G.sanctum.fear = Math.min(100, (G.sanctum.fear || 0) + pv.fear);
  G.stats.synth = (G.stats.synth || 0) + 1;
  G.stats.synthBoost = (G.stats.synthBoost || 0) + 1;

  const levelBefore = base.level;
  const matNames = mats.map(function (h) { return h.name; });

  // 계승 — 재료마다 굴리고, 특성 1개·스킬 1개까지만.
  let gotTrait = null, gotSkill = null;
  base.traits = base.traits || {};
  base.skills = base.skills || [];
  for (let i = 0; i < mats.length; i++) {
    const m = mats[i];
    const chance = Math.min(0.85, SYNTH.boost.inheritBase + SYNTH.boost.inheritPerStar * m.starNow);
    if (rng(G.seed, 'synthinh' + G.stats.synth + base.id + i)() >= chance) continue;
    if (!gotTrait) {
      const keys = Object.keys(m.traits || {});
      for (let k = 0; k < keys.length; k++) {
        if (!base.traits[keys[k]] && TRAITS[keys[k]]) {
          base.traits[keys[k]] = 1;
          gotTrait = { id: keys[k], name: TRAITS[keys[k]].name, from: m.name };
          break;
        }
      }
    }
    if (!gotTrait && !gotSkill) {
      for (let k = 0; k < (m.skills || []).length; k++) {
        const sid = m.skills[k];
        if (SKILLS[sid] && base.skills.indexOf(sid) < 0 && base.skills.length < 4) {
          base.skills.push(sid);
          gotSkill = { id: sid, name: SKILLS[sid].name, from: m.name };
          break;
        }
      }
    }
    if (gotTrait && gotSkill) break;
  }

  // 영구 보정
  const cur = base.synthBonus || { atk: 0, def: 0, hp: 0 };
  base.synthBonus = {
    atk: Math.round(((cur.atk || 0) + pv.atk) * 1000) / 1000,
    def: Math.round(((cur.def || 0) + pv.def) * 1000) / 1000,
    hp: Math.round(((cur.hp || 0) + pv.hp) * 1000) / 1000
  };
  const ups = addExp(G, base, pv.exp);
  base.mind.push({ kind: 'synth', text: matNames.join(', ') + '을(를) 제단에서 삼켰습니다.', at: G.lastSeenAt, salience: 60 });
  if (base.mind.length > 12) base.mind.shift();

  // 재료 소멸
  for (let i = 0; i < mats.length; i++) removeHero(G, mats[i].id, 'synth', G.lastSeenAt, '합성제단');

  let text = iGa(base.name) + ' 강화 합성을 마쳤습니다. 재료 ' + matNames.join(', ') + '. 경험 +' + pv.exp +
    ', 공 +' + pct(pv.atk) + '% · 방 +' + pct(pv.def) + '% · HP +' + pct(pv.hp) + '%';
  if (gotTrait) text += ', 특성 「' + gotTrait.name + '」 계승';
  if (gotSkill) text += ', 스킬 「' + gotSkill.name + '」 계승';
  log(G, G.lastSeenAt, '합성제단', text + '.');
  events.push(ev('synth:boost', {
    baseId: base.id, name: base.name, star: base.starNow, levelBefore: levelBefore, levelAfter: base.level, ups: ups,
    exp: pv.exp, gold: pv.gold, fear: pv.fear, bonus: { atk: pv.atk, def: pv.def, hp: pv.hp },
    trait: gotTrait, skill: gotSkill, mats: matNames,
    text: text
  }));
  events.push(ev('party:changed'));
  return { events: events };
}

// 조합 합성 — 같은 성급 3~4명 → 상위 성급 1명.
function doSynthCombine(G, action, events) {
  const star = Math.floor(Number(action.star) || 0);
  const need = combineNeed(star);
  if (!need) return { events: [ev('toast', { text: '조합은 ★1~★4에서만 할 수 있습니다.', bad: true })] };
  const raw = Array.isArray(action.mats) ? action.mats : [];
  const ids = [];
  for (let i = 0; i < raw.length; i++) if (raw[i] && ids.indexOf(raw[i]) < 0) ids.push(raw[i]);
  if (ids.length !== need) return { events: [ev('toast', { text: '★' + star + ' 재료는 ' + need + '명이어야 합니다.', bad: true })] };
  const mats = [];
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    const why = synthMatReason(G, h, null, star);
    if (why) return { events: [ev('toast', { text: why, bad: true })] };
    mats.push(h);
  }
  const gold = combineGold(star);
  if (G.wallet.gold < gold) return { events: [ev('toast', { text: '금이 부족합니다. (' + gold + ' 필요)', bad: true })] };

  G.wallet.gold -= gold;
  G.sanctum.fear = Math.min(100, (G.sanctum.fear || 0) + SYNTH.combine.fearPerMat * need);
  G.stats.synth = (G.stats.synth || 0) + 1;
  G.stats.synthCombine = (G.stats.synthCombine || 0) + 1;

  const target = star + 1;
  const pool = combinePool(G, target);
  let born = null;
  let summonedFromPool = false;
  if (pool.length) {
    const pick = pool[Math.floor(rng(G.seed, 'synthpool' + G.stats.synth + '_' + star)() * pool.length) % pool.length];
    born = addHero(G, pick.id, G.lastSeenAt);
    summonedFromPool = true;
  } else {
    born = addSynthHero(G, makeSynthHeroSpec(G, target), G.lastSeenAt);
  }
  const matNames = mats.map(function (h) { return h.name; });
  for (let i = 0; i < mats.length; i++) removeHero(G, mats[i].id, 'synth', G.lastSeenAt, '합성제단');
  const slotted = autoSlot(G, born);

  const text = matNames.join(', ') + '을(를) 하나로 엮어 조합 합성 — ★' + target + ' ' + iGa(born.name) + ' 태어났습니다.' +
    ' (비용 금 ' + gold + ', 공포 +' + (SYNTH.combine.fearPerMat * need) + ')';
  log(G, G.lastSeenAt, '합성제단', text);
  events.push(ev('synth:combine', {
    star: target, fromStar: star, need: need, gold: gold, mats: matNames,
    hero: { id: born.id, name: born.name, star: born.starNow, talent: born.talent, art: born.art, job: born.job.id, title: born.title },
    fromPool: summonedFromPool, slotted: slotted, text: text
  }));
  events.push(ev('party:changed'));
  return { events: events };
}

function doTrain(G, action, events) {
  const cost = 60;
  if (G.wallet.gold < cost) return { events: [ev('toast', { text: '금이 부족합니다.' })] };
  G.wallet.gold -= cost;
  const p = G.parties[G.activeParty];
  let ups = 0;
  for (let i = 0; i < p.slots.length; i++) {
    const h = G.heroes[p.slots[i].hero];
    if (!h || h.status === 'injured') continue;
    if (addExp(G, h, 40)) ups++;
    h.fatigue = Math.min(100, h.fatigue + 8);
  }
  log(G, G.lastSeenAt, '훈련소', '부대를 훈련시켰다. 경험 +40.');
  if (ups) events.push(ev('toast', { text: '훈련을 마쳤습니다. ' + ups + '명이 레벨업했습니다.' }));
  else events.push(ev('toast', { text: '훈련을 마쳤습니다. 경험 +40.' }));
  events.push(ev('party:changed'));
  return { events: events };
}

function doRest(G, action, events) {
  const p = G.parties[G.activeParty];
  for (let i = 0; i < p.slots.length; i++) {
    const h = G.heroes[p.slots[i].hero];
    if (!h) continue;
    h.fatigue = Math.max(0, h.fatigue - 25);
    h.morale = Math.min(100, h.morale + 5);
  }
  log(G, G.lastSeenAt, '숙소', '부대가 숙소에서 쉬었습니다.');
  events.push(ev('toast', { text: '숙소에서 쉬었습니다. 피로 −25.' }));
  return { events: events };
}

function doMine(G, action, events) {
  if (G.sanctum.lv < 2) return { events: [ev('toast', { text: '광산은 성역 Lv2부터 열립니다.' })] };
  if (G.lastMineAt && G.lastSeenAt - G.lastMineAt < ECONOMY.mineCooldownMin * 60000) {
    const left = Math.ceil((ECONOMY.mineCooldownMin * 60000 - (G.lastSeenAt - G.lastMineAt)) / 60000);
    return { events: [ev('toast', { text: '광산이 식었습니다. ' + left + '분 뒤에 다시 캘 수 있습니다.' })] };
  }
  G.lastMineAt = G.lastSeenAt;
  const kinds = ['guide', 'relic', 'external', 'revelation', 'fake'];
  const kind = kinds[Math.floor(rng(G.seed, 'mine' + G.lastMineAt)() * kinds.length) % kinds.length];
  const floor = 1 + Math.floor(rng(G.seed, 'minef' + G.lastMineAt)() * Math.max(1, G.progress.bestFloor || 1));
  const st = makeStone(G, { kind: kind, floor: floor, title: floor + '층의 채굴 기록', tags: ['채굴'], insightBase: 1, fearBase: VISION.kinds[kind].fear, at: G.lastSeenAt, auto: false });
  G.stones.push(st);
  if (G.stones.length > VISION.cap) G.stones.shift();
  const gold = 40 + Math.floor(rng(G.seed, 'mineg' + G.lastMineAt)() * 60);
  G.wallet.gold += gold;
  log(G, G.lastSeenAt, '광산', '재생석 1개를 캐냈다. 금 +' + gold + '.');
  events.push(ev('mine:done', { stone: st, gold: gold, text: '재생석 「' + st.title + '」을(를) 캐냈습니다. 금 +' + gold + '.' }));
  return { events: events };
}

function doBuy(G, action, events) {
  const item = ITEMS[action.item];
  if (!item) return { events: [ev('toast', { text: '상점에 없는 물건입니다.' })] };
  const qty = Math.max(1, Math.min(99, action.qty || 1));
  const cost = item.price * qty;
  if (G.wallet.gold < cost) return { events: [ev('toast', { text: '금이 부족합니다.' })] };
  G.wallet.gold -= cost;
  G.items[item.id] = (G.items[item.id] || 0) + qty;
  events.push(ev('toast', { text: item.name + ' ×' + qty + ' 구매했습니다. 금 −' + cost + '.' }));
  return { events: events };
}

// ── 스테이지 맵 ─────────────────────────────────────
function doStartMap(G, action, events) {
  const floor = action.floor || G.progress.floor;
  const def = FLOOR_MAP[floor];
  if (!def) return { events: [ev('toast', { text: '없는 층입니다.' })] };
  if (floor > (G.progress.bestFloor || 0) + 1) return { events: [ev('toast', { text: '이전 층을 먼저 클리어해야 합니다.' })] };
  const p = G.parties[G.activeParty];
  if (!p.slots.length) return { events: [ev('toast', { text: '부대가 비어 있습니다. 편성부터 해 주세요.' })] };
  const ready = p.slots.filter(function (s) { const h = G.heroes[s.hero]; return h && h.status !== 'injured'; });
  if (!ready.length) return { events: [ev('toast', { text: '출격할 수 있는 영웅이 없습니다. 부상자를 쉬게 해 주세요.' })] };
  G.progress.mapSeq = (G.progress.mapSeq || 0) + 1;
  G.map = generateMap(G, def);
  G.map.party = p.slots.map(function (s) { return s.hero; });
  G.map.leader = p.leader || p.slots[0].hero;
  G.map.floorsDef = { floor: def.floor, name: def.name, quest: def.quest, theme: def.theme, boss: def.boss };
  G.progress.floor = floor;
  log(G, G.lastSeenAt, '탑의 문', floor + '층 「' + def.name + '」에 부대를 올렸습니다. ' + def.intro);
  events.push(ev('map:start', { floor: floor, map: G.map }));
  return { events: events };
}

function doMapTick(G, action, events) {
  const map = G.map;
  if (!map || map.done) return { events: events };
  if (map.pending) return { events: events };
  const dt = Math.max(0.1, Math.min(3, action.dt || 0.5));
  G.master.interference = Math.min(100, (G.master.interference || 0) + dt * 0.1);
  const list = mapTick(G, dt);
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (map.pending) break;
    if (e.kind === 'encounter') {
      if (!map.pending) {
        map.pending = { patrol: e.patrol };
        events.push(ev('map:encounter', { patrol: e.patrol }));
      }
    } else if (e.kind === 'end') {
      events.push(ev('map:end', { result: map.result }));
    } else if (e.kind === 'supply') {
      G.master.interference = Math.min(100, G.master.interference + 10);
      map.lastEvent = e.text;
    } else if (e.kind === 'trap') {
      map.squad.delay = 3;
      map.lastEvent = e.text;
    } else if (e.kind === 'mist') {
      map.lastEvent = e.text;
    } else if (e.kind === 'shrine') {
      map.lastEvent = e.text;
    } else if (e.kind === 'recon' || e.kind === 'move' || e.kind === 'plan' || e.kind === 'relic') {
      map.lastEvent = e.text;
    }
  }
  events.push(ev('map:tick', { map: map, list: list }));
  return { events: events };
}

function doIntervene(G, action, events) {
  const map = G.map;
  const kind = action.kind;
  if (!map) return { events: events };
  let cost = 0;
  if (kind === 'reroute') cost = 10;
  else if (kind === 'priority') cost = 15;
  else if (kind === 'retreat') cost = 30;
  if (G.master.interference < cost) return { events: [ev('toast', { text: '마력이 부족합니다.' })] };
  if (kind === 'reroute' && action.node) {
    // 이동 중에 경로를 바꾸면 지금 향하던 지점에 먼저 닿은 것으로 정리한다.
    // 그대로 두면 부대가 방금 떠난 자리로 되돌아간 것처럼 튀어 보인다.
    const sq = map.squad;
    if (sq.moving && sq.to) {
      const reached = nodeById(map, sq.to);
      sq.node = sq.to;
      if (reached) {
        reached.visited = true;
        if (!sq.trail) sq.trail = [];
        sq.trail.push(reached.id);
        if (sq.trail.length > 14) sq.trail.shift();
      }
    }
    sq.moving = false;
    sq.to = null;
    sq.prog = 0;
    const path = findPath(map, sq.node, action.node);
    if (path.length) {
      sq.path = path;
      sq.goal = action.node;
      G.master.interference -= cost;
      events.push(ev('toast', { text: '경로를 바꿨습니다.' }));
    } else {
      events.push(ev('toast', { text: '이미 그 자리에 있습니다.' }));
    }
  } else if (kind === 'priority') {
    map.objectives.main.priority = (map.objectives.main.priority || 'main') === 'main' ? 'bonus' : 'main';
    G.master.interference -= cost;
    events.push(ev('toast', { text: '목표 우선순위를 바꿨습니다.' }));
  } else if (kind === 'retreat') {
    G.master.interference -= cost;
    map.done = true;
    map.result = { win: false, reason: 'retreat', text: '마스터가 부대를 불러들였습니다.' };
    events.push(ev('map:end', { result: map.result }));
  }
  return { events: events };
}

function doMapRetreat(G, events) {
  const map = G.map;
  if (!map) return { events: events };
  map.done = true;
  map.result = { win: false, reason: 'retreat', text: '부대가 스스로 물러났습니다. 사망은 없습니다.' };
  events.push(ev('map:end', { result: map.result }));
  return { events: events };
}

// 교전 세팅 — UI가 clash를 만들 때 사용
export function clashSetup(G, patrolId, boosts) {
  const map = G.map;
  const patrol = map.patrols.filter(function (p) { return p.id === patrolId; })[0];
  if (!patrol) return null;
  const allies = [];
  const p = G.parties[G.activeParty];
  for (let i = 0; i < p.slots.length; i++) {
    const s = p.slots[i];
    const h = G.heroes[s.hero];
    if (!h || h.status === 'injured' || h.status === 'dead') continue;
    const meta = heroStats(G, h, { law: G.sanctum.law });
    meta.row = s.row;
    meta.persona = (h.persona || [])[0] || 'calm';
    let ins = 0;
    for (let j = 0; j < (h.mind || []).length; j++) if (h.mind[j].kind === 'insight' && h.mind[j].floor === map.floor) ins = Math.max(ins, h.mind[j].level);
    meta.insight = ins;
    allies.push(meta);
  }
  return {
    allies: allies, enemies: patrol.units.map(function (u) { return Object.assign({}, u, { hp: u.hp, maxHp: u.maxHp }); }),
    seed: G.seed + ':clash:' + map.tick + ':' + patrolId, floor: map.floor,
    regime: G.sanctum.regime, law: G.sanctum.law, patrolId: patrolId,
    brief: '전열이 막고 후열이 쏜다. 부대장은 ' + (G.heroes[map.leader] ? G.heroes[map.leader].name : '?') + '.'
  };
}

function doClashEnd(G, action, events) {
  const map = G.map;
  if (!map) return { events: events };
  const patrol = map.patrols.filter(function (p) { return p.id === action.patrol; })[0];
  const res = action.result;
  if (!patrol || !res) return { events: events };
  const p = G.parties[G.activeParty];
  // 영웅 결과 반영
  for (let i = 0; i < res.allies.length; i++) {
    const r = res.allies[i];
    const h = G.heroes[r.id];
    if (!h) continue;
    h.battles = (h.battles || 0) + 1;
    h.job.battles = (h.job.battles || 0) + 1;
    if (r.death) {
      removeHero(G, r.id, 'battle', G.lastSeenAt, map.floor + '층');
      events.push(ev('hero:death', { id: r.id, name: r.name }));
      continue;
    }
    if (r.injury) {
      h.status = h.status === 'tainted' ? 'tainted' : 'injured';
      h.condition.injuryUntil = G.lastSeenAt + 3 * 86400000;
      h.fatigue = Math.min(100, h.fatigue + 18);
    } else {
      h.fatigue = Math.min(100, h.fatigue + 9);
    }
    h.morale = Math.max(0, h.morale - (res.win ? 2 : 7));
    h.trust = Math.max(0, Math.min(100, h.trust + (res.win ? 1 : -2)));
    h.resolve = Math.min(100, h.resolve + (res.win ? 3 : 1));
    if (r.dealt > 0) {
      h.combatExp = (h.combatExp || 0) + Math.round(r.dealt / 12) + 6;
      checkTrait(G, h, events);
    }
    if (res.win) addExp(G, h, 30 + map.floor * 8);
  }
  if (res.win) {
    patrol.alive = false;
    map.lastEvent = '적 부대 ' + res.enemiesDown + '기를 쓰러뜨렸습니다.';
    log(G, G.lastSeenAt, map.floor + '층', '교전에서 이겼습니다. ' + res.text);
  } else {
    map.lastEvent = '부대가 밀려났습니다. ' + res.text;
    log(G, G.lastSeenAt, map.floor + '층', '교전에서 밀렸습니다. ' + res.text);
    // 패배하면 부대는 방금 떠나온 지점으로 한 칸 물러난다.
    if (!map.squad.moving) {
      const back = nodeById(map, map.squad.from || map.start);
      if (back && back.id !== map.squad.node) {
        map.squad.node = back.id;
        map.squad.from = back.id;
        if (Array.isArray(map.squad.trail) && map.squad.trail.length > 1) map.squad.trail.pop();
      }
    }
    map.squad.path = [];
    map.squad.moving = false;
    map.squad.to = null;
    map.squad.prog = 0;
  }
  map.pending = null;
  map.lastClash = { win: res.win, at: G.lastSeenAt };
  // 사망·첫 클리어 기록은 맵 종료에서 한 번에
  map.clashCount = (map.clashCount || 0) + 1;
  if (res.deaths && res.deaths.length) map.deathLog = (map.deathLog || []).concat(res.deaths.map(function (d) { return { id: d.id, name: d.name }; }));
  // 파티가 전멸했으면 패배
  const left = p.slots.filter(function (s) { return !!G.heroes[s.hero]; });
  if (!left.length) {
    map.done = true;
    map.result = { win: false, reason: 'wipe', text: '부대가 전멸했습니다.' };
    events.push(ev('map:end', { result: map.result }));
  }
  events.push(ev('clash:applied', { win: res.win }));
  return { events: events };
}

function checkTrait(G, h, events) {
  const owned = Object.keys(h.traits || {});
  if (owned.length >= TRAIT_MAX) return;
  for (let i = 0; i < TRAIT_STEPS.length; i++) {
    if (h.combatExp >= TRAIT_STEPS[i] && owned.length < TRAIT_MAX) {
      const pool = ['t_survival', 't_vanguard', 't_marksman', 't_guardian', 't_blooded', 't_iron_will', 't_calm'];
      const pick = pool[Math.floor(rng(G.seed, 'trait' + h.id + i)() * pool.length) % pool.length];
      if (!h.traits[pick]) {
        h.traits[pick] = 1;
        events.push(ev('trait', { heroId: h.id, name: h.name, trait: pick, traitName: TRAITS[pick].name }));
      }
      break;
    }
  }
}

function addExp(G, h, amount) {
  let up = 0;
  h.exp = (h.exp || 0) + amount;
  const cap = statCap(h.starNow);
  while (h.level < cap) {
    const need = expToNext(h.level);
    if (h.exp < need) break;
    h.exp -= need;
    h.level++;
    up++;
  }
  if (h.level >= cap) h.exp = Math.min(h.exp, expToNext(h.level));
  return up > 0;
}

// 맵 종료 정산 — 보상·기록·해금
export function settleMap(G, result, events) {
  const map = G.map;
  if (!map) return;
  const def = FLOOR_MAP[map.floor] || { name: map.name, floor: map.floor };
  const win = !!(result && result.win);
  const first = win && (G.progress.cleared || []).indexOf(map.floor) < 0;
  if (win) {
    if (first) G.progress.cleared.push(map.floor);
    G.progress.bestFloor = Math.max(G.progress.bestFloor || 0, map.floor);
    const gold = Math.round((REWARD.gold + map.floor * REWARD.perFloorGold) * (win ? 1 : 0.3));
    const frag = Math.round(REWARD.frag + map.floor * REWARD.perFloorFrag);
    G.wallet.gold += gold;
    G.wallet.frag += frag;
    G.sanctum.clears = (G.sanctum.clears || 0) + 1;
    G.sanctum.lv = Math.max(G.sanctum.lv, 3 + Math.floor(G.progress.cleared.length / 2));
    let extra = '';
    if (REWARD.stoneAt.indexOf(map.floor) >= 0) {
      G.items.it_promote = (G.items.it_promote || 0) + 1;
      extra += ' 승급석 +1.';
    }
    if (map.floor === 1 && !G.progress.claimed.hilts) {
      G.progress.claimed.hilts = true;
      G.items.it_hilts = (G.items.it_hilts || 0) + 1;
      extra += ' 빛바랜 흑철 검집 +1.';
    }
    // 재생석 보너스
    if (map.floor % 2 === 0 || first) {
      const st = makeStone(G, { kind: first ? 'guide' : 'external', floor: map.floor, title: map.floor + '층 ' + (map.name || '') + ' — ' + (first ? '첫 공략' : '재공략'), tags: ['클리어'], insightBase: 1, at: G.lastSeenAt, auto: true });
      G.stones.push(st);
      if (G.stones.length > VISION.cap) G.stones.shift();
      extra += ' 재생석 +1.';
    }
    log(G, G.lastSeenAt, '탑의 문', map.floor + '층 「' + (map.name || def.name) + '」를 클리어했습니다. 금 +' + gold + ', 파편 +' + frag + '.' + extra);
    // 재생석 기록·자동 상영
    const stone = recordVision(G, { floor: map.floor, name: map.name, win: true, firstClear: first, deaths: map.deathLog || [], boss: def.boss });
    if (stone) autoScreen(G, stone);
    formFactions(G, G.lastSeenAt);
    events.push(ev('map:settled', { win: true, gold: gold, frag: frag, first: first, extra: extra, floor: map.floor }));
  } else {
    const gold = Math.round((REWARD.gold + map.floor * REWARD.perFloorGold) * 0.3);
    G.wallet.gold += gold;
    log(G, G.lastSeenAt, '탑의 문', map.floor + '층에서 후퇴했습니다. 금 +' + gold + ' (30%).');
    const stone = recordVision(G, { floor: map.floor, name: map.name, win: false, firstClear: false, deaths: map.deathLog || [], boss: def.boss });
    if (stone) autoScreen(G, stone);
    events.push(ev('map:settled', { win: false, gold: gold, frag: 0, first: false, extra: '', floor: map.floor }));
  }
  G.stats.battles += 1;
  if (win) G.stats.wins += 1;
  G.master.interference = Math.min(100, G.master.interference + (win ? 20 : 8));
  map.done = true;
  map.result = result;
  G.map = map;
}

function doAppoint(G, action, events) {
  const r = appointSubmaster(G, action.hero, G.lastSeenAt);
  events.push(ev('toast', { text: r.text }));
  if (r.ok) events.push(ev('submaster:changed'));
  return { events: events };
}

function doPurge(G, action, events) {
  const r = purge(G, action.hero, G.lastSeenAt);
  events.push(ev(r.ok ? 'purge:done' : 'toast', { text: r.text, ok: r.ok }));
  return { events: events };
}
