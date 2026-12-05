// 파생 스탯·CP·적 스케일의 단일 파이프라인. 파생값은 저장하지 않는다(R-5).
import { JOBS } from '../data/jobs.js';
import { STAR_MULT, STAR_CAP, CP_W, ENEMY_SCALE, BATTLE } from '../data/balance.js';
import { TRAITS } from '../data/traits.js';

export function expToNext(lv) { return 40 + lv * 14; }

export function statCap(starNow) { return STAR_CAP[Math.min(7, starNow)]; }

// 각성한 특성의 합산 보정. 저장된 파생값이 아니라 매번 계산한다.
export function traitBonus(h) {
  const out = { hp: 0, atk: 0, def: 0, mag: 0, res: 0, spd: 0, crit: 0 };
  const ids = Object.keys((h && h.traits) || {});
  for (let i = 0; i < ids.length; i++) {
    const t = TRAITS[ids[i]];
    if (!t || !t.effect) continue;
    const lv = h.traits[ids[i]] || 1;
    for (const k in t.effect) out[k] = (out[k] || 0) + t.effect[k] * lv;
  }
  return out;
}

function hornMods(h) {
  if (h.horn === 'left') return { atk: 1.03, mag: 1.0 };
  if (h.horn === 'right') return { atk: 1.0, mag: 1.03 };
  if (h.horn === 'pair') return { atk: 1.01, mag: 1.01 };
  if (h.horn === 'outer') return { atk: 1.05, mag: 1.05 };
  return { atk: 1.0, mag: 1.0 };
}

// G는 읽기만. mods = { synergy: 0~0.3, food: 0~0.2 }
export function heroStats(G, h, mods) {
  const job = JOBS[h.job] || JOBS.warrior;
  const lv = h.level;
  const sm = STAR_MULT[Math.min(7, h.starNow)] || 1;
  const pot = 1 + (h.potential || 0);
  const syn = 1 + Math.min(0.30, (mods && mods.synergy) || 0);
  const food = 1 + Math.min(0.20, (mods && mods.food) || 0);
  let cond = 1;
  if (h.fatigue >= 80) cond -= 0.15;
  if (h.morale < 40) cond -= 0.10;
  if (h.status === 'injured') cond -= 0.2;
  if (h.status === 'tainted') cond = 0;
  const horn = hornMods(h);
  const tb = traitBonus(h);
  const mul = sm * pot * syn * food * cond;
  const tm = 1 + Math.min(0.6, tb.hp);
  const am = 1 + Math.min(0.6, tb.atk);
  const dm = 1 + Math.min(0.6, tb.def);
  const mm = 1 + Math.min(0.6, tb.mag);
  const rm = 1 + Math.min(0.6, tb.res);
  const sm2 = 1 + Math.min(0.4, tb.spd);
  const hp = Math.round((60 + 9 * lv) * job.hp * mul * tm);
  const atk = Math.round((8 + 1.6 * lv) * job.atk * mul * horn.atk * am);
  const def = Math.round((4 + 0.9 * lv) * job.def * mul * dm);
  const mag = h.hornCut === 'right' || h.horn === 'none' ? 0 : Math.round((8 + 1.5 * lv) * job.mag * mul * horn.mag * mm);
  const res = Math.round((4 + 0.8 * lv) * job.res * mul * rm);
  const spd = Math.round((80 + job.spd + 0.3 * lv) * sm2 * (1 - (h.fatigue >= 80 ? 0.1 : 0)));
  const range = job.range;
  return {
    id: h.id, name: h.name, job: h.job, role: job.role, combat: job.combat,
    level: lv, star: h.starNow, element: h.element, horn: h.horn, art: h.art,
    hp: Math.max(1, hp), atk: Math.max(1, atk), def: Math.max(0, def),
    mag: Math.max(0, mag), res: Math.max(0, res), spd: Math.max(20, spd),
    range: range, move: job.move, skillIds: h.skillIds || [],
    fatigue: h.fatigue, morale: h.morale, trust: h.trust,
    crit: tb.crit || 0, traits: Object.keys(h.traits || {}),
    combatExp: h.combatExp || 0, status: h.status
  };
}

export function cpOf(s) {
  return Math.round(s.hp * CP_W.hp + s.atk * CP_W.atk + s.def * CP_W.def + s.mag * CP_W.mag + s.res * CP_W.res + s.spd * CP_W.spd);
}

export function heroCP(G, h, mods) { return cpOf(heroStats(G, h, mods)); }

// 인연 보정 최대 +6%
export function partyCP(G, ids, mods) {
  let sum = 0;
  let pairs = 0;
  let bonus = 0;
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    if (!h || h.status === 'dead') continue;
    sum += heroCP(G, h, mods);
  }
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = G.heroes[ids[i]];
      const b = G.heroes[ids[j]];
      if (!a || !b) continue;
      pairs++;
      const rel = (a.rel && a.rel[ids[j]]) || 0;
      if (rel >= 40) bonus += 0.01;
    }
  }
  if (bonus > 0.06) bonus = 0.06;
  return Math.round(sum * (1 + bonus));
}

export function enemyStats(floor, def, bossMul) {
  const k = floor - 1;
  const hpMul = bossMul ? bossMul.hp : 1;
  const atkMul = bossMul ? bossMul.atk : 1;
  // 초반 3층은 조금 더 버티게 — 관전할 시간을 준다.
  const early = floor <= 1 ? 3.0 : floor <= 2 ? 2.4 : floor <= 3 ? 1.7 : 1;
  return {
    name: def.name, art: def.art, role: def.role, range: def.range,
    hp: Math.round(def.hp * 1.8 * (1 + ENEMY_SCALE.hp * k) * hpMul * early),
    atk: Math.round(def.atk * 0.85 * (1 + ENEMY_SCALE.atk * k) * atkMul),
    def: Math.round(def.def * (1 + ENEMY_SCALE.def * k)),
    mag: Math.round((def.mag || 0) * (1 + ENEMY_SCALE.atk * k) * atkMul),
    res: Math.round((def.res || 0) * (1 + ENEMY_SCALE.def * k)),
    spd: Math.round(def.spd * (1 + ENEMY_SCALE.spd * k)),
    skill: def.skill || null
  };
}

export function critChance(spd) { return Math.min(0.30, BATTLE.critBase + spd / 4000); }

export function elementMul(a, b) {
  const row = { fire: 1, water: 1, wind: 1, earth: 1, light: 1, dark: 1 };
  return row; // placeholder — 실제 표는 sim이 ELEMENT_CHART에서 읽는다
}
