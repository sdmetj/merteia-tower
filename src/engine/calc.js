// 파생 스탯·CP·적 스케일의 단일 파이프라인. 파생값은 저장하지 않는다.
// 표시 BP = 성급 기저 + 10 × 재능계수 × (Lv−1)  — 성급은 출발선, 재능은 도달점.
import { JOBS, FAMILY_JOBS } from '../data/jobs.js';
import { BASE_BP, TALENT, STAR_CAP, CP_W, FAIL, RETREAT_HP } from '../data/balance.js';
import { TRAITS, LAWS } from '../data/traits.js';
import { SKILLS, JOB_SKILLS, JOB_PP } from '../data/skills.js';
import { ITEMS } from '../data/items.js';

export function expToNext(lv) { return 30 + lv * 12; }
export function statCap(starNow) { return STAR_CAP[Math.max(1, Math.min(7, starNow || 1))]; }
export function talentOf(h) { return TALENT[h.talent] || TALENT.B; }

export function bpOf(h) {
  const t = talentOf(h);
  const base = BASE_BP[Math.max(1, Math.min(7, h.starNow || h.star || 1))] || 100;
  return Math.round(base + 10 * t.coef * (Math.max(1, h.level) - 1));
}

export function traitBonus(h) {
  const out = { hp: 0, atk: 0, def: 0, mag: 0, res: 0, spd: 0, crit: 0 };
  const ids = Object.keys((h && h.traits) || {});
  for (let i = 0; i < ids.length; i++) {
    const t = TRAITS[ids[i]];
    if (!t || !t.effect) continue;
    for (const k in t.effect) out[k] = (out[k] || 0) + t.effect[k];
  }
  return out;
}

// 직업 적합도 — 주적성 1.0 / 부적성 0.85 / 비적성 0.6. 잠재 적성은 +0.1.
export function jobFit(h, jobId) {
  const job = JOBS[jobId] || JOBS.swordsman;
  const apt = (h && h.apt) || {};
  let v = apt[job.family] || 0;
  if (!v && h && h.latentKnown && h.latentApt === job.family) v = 2;
  let fit = v >= 3 ? 1.0 : v >= 2 ? 0.92 : v >= 1 ? 0.85 : 0.6;
  if (h && h.job && h.job.id === jobId && h.job.battles < 3 && h.job.changed) fit *= 0.8;
  if (h && h.secretAwakened && job.family === 'command' && h.id === 'h_061') fit = Math.max(fit, 0.95);
  return fit;
}

export function hornMods(h) {
  if (h.horn === 'outer') return { atk: 1.05, mag: 1.05 };
  if (h.horn === 'left') return { atk: 1.03, mag: 1.0 };
  if (h.horn === 'right') return { atk: 1.0, mag: 1.03 };
  return { atk: 1.0, mag: 1.0 };
}

// G는 읽기만. mods = { synergy, food, cheer, law }
export function heroStats(G, h, mods) {
  const job = JOBS[h.job && h.job.id ? h.job.id : h.job] || JOBS.swordsman;
  const fit = jobFit(h, job.id);
  const bp = Math.round(bpOf(h) * (0.75 + 0.25 * fit) * (1 + (h.potential || 0)) );
  const t = talentOf(h);
  const tb = traitBonus(h);
  const horn = hornMods(h);
  const gear = h.gear && h.gear.weapon && ITEMS[h.gear.weapon] ? ITEMS[h.gear.weapon].effect || {} : {};
  let cond = 1;
  if (h.fatigue >= 80) cond -= 0.15;
  else if (h.fatigue >= 50) cond -= 0.06;
  if (h.morale < 40) cond -= 0.10;
  if (h.status === 'injured') cond -= 0.20;
  if (h.status === 'tainted') cond *= 0.80;
  const syn = 1 + Math.min(0.25, (mods && mods.synergy) || 0);
  const food = 1 + Math.min(0.20, (mods && mods.food) || 0);
  const cheer = 1 + ((mods && mods.cheer) || 0);
  const law = (mods && mods.law && LAWS[mods.law]) ? LAWS[mods.law] : null;
  const mul = cond * syn * food * cheer;
  const sb = h.synthBonus || {};
  const sAtk = 1 + Math.min(0.30, sb.atk || 0);
  const sDef = 1 + Math.min(0.30, sb.def || 0);
  const sHp = 1 + Math.min(0.30, sb.hp || 0);
  const hp = Math.round(bp * 2.15 * job.hp * mul * (1 + Math.min(0.6, tb.hp)) * sHp);
  const atk = Math.round(bp * 0.30 * job.atk * mul * horn.atk * (1 + Math.min(0.6, tb.atk)) * (1 + (gear.atk || 0)) * sAtk);
  const def = Math.round(bp * 0.16 * job.def * mul * (1 + Math.min(0.6, tb.def)) * sDef);
  const mag = (h.hornCut === 'right' || h.horn === 'none') ? 0 : Math.round(bp * 0.28 * job.mag * mul * horn.mag * (1 + Math.min(0.6, tb.mag)) * (1 + (gear.mag || 0)));
  const res = Math.round(bp * 0.14 * job.res * mul * (1 + Math.min(0.6, tb.res)));
  const spd = Math.round((62 + (h.level || 1) * 0.6 + job.spd) * (1 + Math.min(0.4, tb.spd)) * (1 + (gear.spd || 0)) * (h.fatigue >= 80 ? 0.9 : 1));
  const skills = (h.skills || []).filter(function (id) { return !!SKILLS[id]; });
  const ai = 0.28 - 0.04 * t.score;
  return {
    id: h.id, name: h.name, job: job.id, jobName: job.name, family: job.family, role: job.role,
    level: h.level, star: h.starNow || h.star, talent: h.talent, talentKnown: !!h.talentKnown,
    element: h.element, horn: h.horn, art: h.art, row: job.row, main: job.main,
    bp: bp, hp: Math.max(1, hp), maxHp: Math.max(1, hp), atk: Math.max(1, atk), def: Math.max(0, def),
    mag: Math.max(0, mag), res: Math.max(0, res), spd: Math.max(20, spd),
    range: job.range, ap: job.ap, pp: job.pp, ppKind: JOB_PP[job.id] ? JOB_PP[job.id].id : null,
    skills: skills.length ? skills : (JOB_SKILLS[job.id] || []).slice(),
    fit: fit, tau: ai, crit: 0.05 + (tb.crit || 0),
    fatigue: h.fatigue, morale: h.morale, trust: h.trust, fear: h.fear || 0,
    traits: Object.keys(h.traits || {}), status: h.status, secretAwakened: !!h.secretAwakened,
    synthBonus: { atk: sb.atk || 0, def: sb.def || 0, hp: sb.hp || 0 }
  };
}

export function cpOf(s) {
  return Math.round(s.hp * CP_W.hp + s.atk * CP_W.atk + s.def * CP_W.def + s.mag * CP_W.mag + s.res * CP_W.res + s.spd * CP_W.spd);
}

export function heroCP(G, h, mods) { return cpOf(heroStats(G, h, mods)); }

export function bossBonus(floor) {
  return { hp: 1.35, atk: 1.28 };
}

// 적 부대 스탯 — 층 예산을 부대 수로 나누고, 템플릿 HP 비중으로 분배한다.
export function enemyStats(floor, def, squadSize, hpShare, isBoss) {
  const k = floor - 1;
  const HP_MUL = 2.0;
  const ATK_MUL = 1.3;
  const atk = Math.round((6.5 + floor * 3.1) * (def.atk || 1) * (1 + 0.012 * k) * ATK_MUL);
  const hp = Math.max(30, Math.round(hpShare * HP_MUL));
  const boss = isBoss ? bossBonus(floor) : { hp: 1, atk: 1 };
  return {
    name: def.name, art: def.art, role: def.role, range: def.range, row: def.row,
    hp: Math.round(hp * boss.hp), maxHp: Math.round(hp * boss.hp),
    atk: Math.round(atk * boss.atk), def: Math.round((2.5 + floor * 1.55) * (def.def || 1)),
    mag: Math.round((2 + floor * 1.7) * (def.mag || 0)), res: Math.round((2 + floor * 1.2) * (def.res || 0)),
    spd: Math.round((def.spd || 60) + floor * 1.2), ap: 2, pp: 1,
    skill: def.skill || null, boss: !!isBoss
  };
}

export function critChance(spd) { return Math.min(0.30, 0.05 + spd / 4000); }

export function elementMul(a, b) {
  const chart = {
    fire: { wind: 1.2, water: 0.85 }, water: { fire: 1.2, wind: 0.85 },
    wind: { earth: 1.2, fire: 0.85 }, earth: { water: 1.2, wind: 0.85 },
    light: { dark: 1.25 }, dark: { light: 1.25 }
  };
  const row = chart[a];
  if (!row) return 1;
  return row[b] || 1;
}

export function failureRule(regime, law) {
  const base = FAIL[regime] || FAIL.balanced;
  const d = base.death + (law && LAWS[law] ? LAWS[law].death : 0);
  return { death: Math.max(0.01, Math.min(0.6, d)), retreat: base.retreat, reward: base.reward, name: base.name };
}

export { RETREAT_HP };
