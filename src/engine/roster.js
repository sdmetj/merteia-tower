// 성장·승급·합성·전투 후 처리. 재료 삭제는 fuse 안에서만 일어난다.
import { STAR_CAP, ASCEND_COST, FUSION, STAR_NAME } from '../data/balance.js';
import { JOBS } from '../data/jobs.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { expToNext } from './calc.js';
import { TRAITS, TRAIT_STEPS, TRAIT_MAX } from '../data/traits.js';

export function addExp(G, h, amount, log) {
  let gained = 0;
  const cap = STAR_CAP[Math.min(7, h.starNow)];
  h.exp += amount;
  while (h.level < cap && h.exp >= expToNext(h.level)) {
    h.exp -= expToNext(h.level);
    h.level++;
    gained++;
  }
  if (h.level >= cap) h.exp = Math.min(h.exp, expToNext(cap) - 1);
  if (gained > 0 && log) log.push({ kind: 'levelup', heroId: h.id, name: h.name, levels: gained });
  return gained;
}

// 전투·대련 경험 → 특성 각성. role/row로 후보를 정하고 결정론적으로 고른다.
export function grantCombatExp(G, h, amount, events, opts) {
  if (!h || amount < 0) return null;
  h.combatExp = (h.combatExp || 0) + amount;
  if (!h.traits) h.traits = {};
  let idx = Object.keys(h.traits).length;
  if (idx >= TRAIT_MAX) return null;
  let threshold = TRAIT_STEPS[Math.min(TRAIT_STEPS.length - 1, idx)];
  if (h.combatExp < threshold) return null;
  const job = JOBS[h.job] || {};
  const role = job.role || 'melee';
  let pool;
  if (opts && opts.spar) pool = ['t_duelist', 't_calm', 't_vanguard', 't_survival'];
  else if (role === 'tank') pool = ['t_guardian', 't_iron_will', 't_survival', 't_vanguard'];
  else if (role === 'ranged') pool = ['t_marksman', 't_calm', 't_survival', 't_blooded'];
  else if (role === 'magic' || role === 'healer') pool = ['t_calm', 't_survival', 't_iron_will', 't_marksman'];
  else pool = ['t_vanguard', 't_blooded', 't_survival', 't_duelist'];
  let pick = null;
  for (let i = 0; i < pool.length; i++) {
    if (!h.traits[pool[i]]) { pick = pool[i]; break; }
  }
  if (!pick) return null;
  const t = TRAITS[pick];
  if (!t) return null;
  h.traits[pick] = 1;
  G.stats.awakenings = (G.stats.awakenings || 0) + 1;
  h.morale = Math.min(100, h.morale + 4);
  const ev = { kind: 'trait', heroId: h.id, name: h.name, trait: pick, traitName: t.name, line: t.desc };
  if (events) {
    if (!events.traits) events.traits = [];
    events.traits.push(ev);
  }
  return ev;
}

export function canAscend(G, h) {
  if (!h || h.status !== 'alive') return { ok: false, why: '출전할 수 없는 영웅입니다' };
  if (h.starNow >= 6) return { ok: false, why: '★6은 거역의 서로만 오릅니다' };
  const cap = STAR_CAP[h.starNow];
  if (h.level < cap) return { ok: false, why: '만렙(' + cap + ')이 아닙니다' };
  const cost = ASCEND_COST[h.starNow];
  if (G.wallet.gold < cost.gold) return { ok: false, why: '골드가 부족합니다' };
  const stone = G.wallet.stone[h.element] || 0;
  if (stone < cost.stone) return { ok: false, why: '속성석이 부족합니다 (' + stone + '/' + cost.stone + ')' };
  return { ok: true, cost: cost };
}

export function ascend(G, id) {
  const h = G.heroes[id];
  const c = canAscend(G, h);
  if (!c.ok) return c;
  G.wallet.gold -= c.cost.gold;
  G.wallet.stone[h.element] -= c.cost.stone;
  const carry = Math.floor(h.exp * 0.2);
  h.starNow++;
  h.level = 1;
  h.exp = 0;
  addExp(G, h, carry);
  h.morale = Math.min(100, h.morale + 10);
  return { ok: true, star: h.starNow, name: h.name };
}

export function fusionPreview(G, targetId, matIds) {
  const t = G.heroes[targetId];
  if (!t) return { ok: false, why: '대상이 없습니다' };
  if (!matIds || matIds.length < 1) return { ok: false, why: '재료를 고르세요' };
  let expSum = 0;
  let pot = 0;
  let gold = 0;
  const names = [];
  for (let i = 0; i < matIds.length; i++) {
    const m = G.heroes[matIds[i]];
    if (!m) return { ok: false, why: '재료가 없습니다' };
    if (m.id === t.id) return { ok: false, why: '자기 자신은 재료가 될 수 없습니다' };
    if (m.starNow > t.starNow) return { ok: false, why: '대상보다 높은 성급은 쓸 수 없습니다' };
    if (m.starNow >= 6) return { ok: false, why: '★6은 합성 재료가 될 수 없습니다' };
    expSum += Math.floor((m.exp + m.level * 20) * 0.5);
    pot += m.starNow * FUSION.potCarry;
    gold += Math.floor((m.exp + m.level * 20) * 0.5);
    names.push(m.name);
  }
  const carry = Math.floor(expSum * FUSION.expCarry[Math.min(4, matIds.length)]);
  const newPot = Math.min(FUSION.potMax, t.potential + pot);
  return { ok: true, target: t, materials: names, exp: carry, potential: newPot, gold: gold, skillChance: FUSION.skillChance };
}

export function fuse(G, targetId, matIds) {
  if (G.progress.unlocks.indexOf('fusion') < 0) return { ok: false, why: '합성이 아직 열리지 않았습니다' };
  const p = fusionPreview(G, targetId, matIds);
  if (!p.ok) return p;
  const t = G.heroes[targetId];
  t.potential = p.potential;
  addExp(G, t, p.exp);
  for (let i = 0; i < matIds.length; i++) {
    const m = G.heroes[matIds[i]];
    G.fusionLog.push({ target: t.id, material: m.id, name: m.name, star: m.starNow, at: G.world.simT });
    G.events.fusionGrief += FUSION.griefPer;
    delete G.heroes[m.id];
    for (let k = 0; k < 3; k++) {
      const pi = G.progress.parties[k].indexOf(m.id);
      if (pi >= 0) G.progress.parties[k].splice(pi, 1);
    }
  }
  const all = Object.keys(G.heroes);
  for (let i = 0; i < all.length; i++) {
    const h = G.heroes[all[i]];
    if (h.id === t.id) continue;
    let cost = FUSION.moraleCost;
    if (G.progress.parties[0].indexOf(h.id) >= 0) cost = FUSION.partyMoraleCost;
    h.morale = Math.max(0, h.morale - cost);
    h.trust = Math.max(0, h.trust - 2);
  }
  G.stats.fusions++;
  const kept = G.heroes[targetId];
  return { ok: true, name: t.name, deleted: p.materials, exp: p.exp, star: kept.starNow };
}

// 전투 결과 반영: 성장·피로·사기·사망. 보상은 progression/economy가 준다.
export function applyBattle(G, partyIds, result, floor) {
  const events = { levelups: [], deaths: [], traits: [], fatigue: 0 };
  for (let i = 0; i < partyIds.length; i++) {
    const h = G.heroes[partyIds[i]];
    if (!h) continue;
    if (h.status !== 'alive') continue;
    addExp(G, h, Math.round(20 + 6 * floor), events.levelups);
    const combatGain = Math.round(12 + 5 * floor + (result.win ? 10 : 4) + (i < 3 ? 6 : 0));
    grantCombatExp(G, h, combatGain, events, { spar: false });
    h.fatigue = Math.min(100, h.fatigue + 8);
    h.morale = Math.max(0, Math.min(100, h.morale + (result.win ? 3 : -5)));
    for (let k = 0; k < partyIds.length; k++) {
      if (k === i) continue;
      const other = partyIds[k];
      h.rel[other] = Math.min(100, (h.rel[other] || 0) + 1);
    }
  }
  const dead = result.deaths || [];
  for (let i = 0; i < dead.length; i++) {
    const d = dead[i];
    const h = G.heroes[d.heroId];
    if (!h) continue;
    G.dead[d.heroId] = {
      id: d.heroId, name: h.name, star: h.star, starNow: h.starNow, job: h.job,
      floor: floor, cause: result.reason || '탑', lastLine: lastLineOf(h),
      at: G.world.simT, partySize: partyIds.length
    };
    delete G.heroes[d.heroId];
    const oi = G.order.indexOf(d.heroId);
    if (oi >= 0) G.order.splice(oi, 1);
    for (let k = 0; k < 3; k++) {
      const pi = G.progress.parties[k].indexOf(d.heroId);
      if (pi >= 0) G.progress.parties[k].splice(pi, 1);
      if (G.progress.partyRow[k]) delete G.progress.partyRow[k][d.heroId];
    }
    G.stats.deaths++;
    events.deaths.push(d.name);
    const others = Object.keys(G.heroes);
    for (let k = 0; k < others.length; k++) {
      const o = G.heroes[others[k]];
      o.morale = Math.max(0, o.morale - (partyIds.indexOf(o.id) >= 0 ? 12 : 4));
    }
  }
  return events;
}

export function lastLineOf(h) {
  const job = JOBS[h.job];
  if (job && !job.combat) return '…밥은 해뒀습니다.';
  if (h.persona && h.persona.indexOf('loyal') >= 0) return '…뒤는 맡긴다.';
  if (h.persona && h.persona.indexOf('fierce') >= 0) return '…아직, 안 끝났어.';
  if (h.persona && h.persona.indexOf('timid') >= 0) return '…무서웠어요.';
  return '…그래도 여기까지 왔네.';
}

export function gift(G, id, amount) {
  const h = G.heroes[id];
  if (!h) return { ok: false };
  if (G.wallet.gold < amount) return { ok: false, why: '골드가 부족합니다' };
  G.wallet.gold -= amount;
  h.trust = Math.min(100, h.trust + Math.round(amount / 100));
  h.morale = Math.min(100, h.morale + 5);
  return { ok: true, trust: h.trust };
}

export function starLabel(h) { return STAR_NAME[Math.min(7, h.starNow)]; }

export function rosterDef(id) { return HERO_BY_ID[id]; }
