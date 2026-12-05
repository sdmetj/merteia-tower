// 성역의 살아있는 사회 — 자율 대련·갈등·사적 결투·특성 각성.
// 월드 클럭이 시간을 흘릴 때만 호출된다. 모든 확률은 시드 결정론(roll)을 쓴다.
import { roll } from './prng.js';
import { JOBS } from '../data/jobs.js';
import { REGIMES, TRAITS, TRAIT_MAX } from '../data/traits.js';
import { synergies, levelOf } from './lobby.js';
import { grantCombatExp, addExp } from './roster.js';

let currentHour = 0;

const SPAR_LINES = [
  '와, 방금 봤어?',
  '한 번 더. 이번엔 진짜로.',
  '…아직 안 끝났어.',
  '네 발놀림, 어디서 배웠어?',
  '숨이 차네. 좋은데.'
];
const CONFLICT_LINES = [
  '그 말, 다시 해 봐.',
  '네가 뭘 안다고.',
  '나는 그렇게 안 싸워.',
  '명령이면 명령이라고 해.',
  '…됐어. 혼자 할게.'
];

function aliveHeroes(G) {
  const out = [];
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    if (h && h.status !== 'dead') out.push(h);
  }
  return out;
}

function combatHeroes(G) {
  const out = [];
  const list = aliveHeroes(G);
  for (let i = 0; i < list.length; i++) {
    const job = JOBS[list[i].job];
    if (job && job.combat) out.push(list[i]);
  }
  return out;
}

function pickPair(G, hour, salt, pool) {
  if (pool.length < 2) return null;
  const a = Math.floor(roll(G.seed, hour, salt, 1) * pool.length) % pool.length;
  let b = Math.floor(roll(G.seed, hour, salt, 2) * pool.length) % pool.length;
  let guard = 0;
  while (pool[b].id === pool[a].id && guard < pool.length) { b = (b + 1) % pool.length; guard++; }
  if (pool[b].id === pool[a].id) return null;
  return [pool[a], pool[b]];
}

function lineFor(seed, hour, salt, arr) {
  return arr[Math.floor(roll(seed, hour, salt, 9) * arr.length) % arr.length];
}

function hasBatchim(name) {
  const t = String(name || '');
  if (!t.length) return false;
  const c = t.charCodeAt(t.length - 1);
  if (c < 0xAC00 || c > 0xD7A3) return false;
  return (c - 0xAC00) % 28 !== 0;
}

function subject(name) { return name + (hasBatchim(name) ? '이' : '가'); }
function withAnd(name) { return name + (hasBatchim(name) ? '과' : '와'); }

function incompat(a, b) {
  let score = 0;
  const pa = a.persona || [];
  const pb = b.persona || [];
  const has = function (p, x) { return p.indexOf(x) >= 0; };
  if (has(pa, 'fierce') && has(pb, 'timid')) score += 2;
  if (has(pb, 'fierce') && has(pa, 'timid')) score += 2;
  if (has(pa, 'proud') && has(pb, 'proud')) score += 2;
  if (has(pa, 'mad') || has(pb, 'mad')) score += 2;
  if ((has(pa, 'stubborn') && has(pb, 'lazy')) || (has(pb, 'stubborn') && has(pa, 'lazy'))) score += 1;
  if (has(pa, 'kind') && has(pb, 'mad')) score += 1;
  if ((has(pa, 'cunning') && has(pb, 'oath')) || (has(pb, 'cunning') && has(pa, 'oath'))) score += 1;
  return score;
}

function bubble(G, out, h, text, kind) {
  out.bubbles.push({ heroId: h.id, name: h.name, text: text, at: (currentHour || 1) * 3600000, kind: kind });
}

function killInSanctuary(G, h, cause, out) {
  if (!G.dead[h.id]) G.stats.deaths = (G.stats.deaths || 0) + 1;
  G.dead[h.id] = {
    id: h.id, name: h.name, star: h.star, starNow: h.starNow, job: h.job,
    floor: 0, cause: cause, at: G.world.simT,
    lastLine: lineFor(G.seed, Math.floor(G.world.simT / 3600000), h.id.length, ['…미안.', '먼저 갑니다.', '싸우지 말았어야 했는데.'])
  };
  h.status = 'dead';
  const oi = G.order.indexOf(h.id);
  if (oi >= 0) G.order.splice(oi, 1);
  for (let k = 0; k < G.progress.parties.length; k++) {
    const idx = G.progress.parties[k].indexOf(h.id);
    if (idx >= 0) G.progress.parties[k].splice(idx, 1);
    if (G.progress.partyRow[k]) delete G.progress.partyRow[k][h.id];
  }
  G.stats.duels = (G.stats.duels || 0) + 1;
  out.lines.push({ kind: 'death', place: '성역', s: h.name + ' — 성역의 결투 끝에 사망. 추모록에 기록했습니다.' });
  bubble(G, out, h, '…', 'death');
}

// 한 시간 단위로 호출. 반환값은 일지 줄과 말풍선.
export function societyTick(G, hour) {
  currentHour = hour;
  const out = { lines: [], bubbles: [] };
  if (!G.progress.tutorial || !G.progress.tutorial.done) return out;
  const list = combatHeroes(G);
  if (list.length < 2) return out;
  const regime = REGIMES[G.master.regime] || REGIMES.balanced;
  const hasTraining = levelOf(G, 'training') > 0;
  const hasTactics = levelOf(G, 'tactics') > 0;
  const hasMess = levelOf(G, 'mess') > 0;
  const hasFountain = levelOf(G, 'fountain') > 0;
  const syn = synergies(G, 1);
  let tension = 0;
  for (let i = 0; i < syn.length; i++) if (syn[i].negative) tension += 1;

  // 자율 대련 — 훈련소가 있고 규율이 방임일수록 잦다.
  const sparChance = 0.17 * regime.spar * (hasTraining ? 1.8 : 0.55) * (1 + tension * 0.25);
  if (roll(G.seed, hour, 1, 101) < sparChance) {
    const pair = pickPair(G, hour, 11, list);
    if (pair) {
      const a = pair[0];
      const b = pair[1];
      const ja = JOBS[a.job] || {};
      const jb = JOBS[b.job] || {};
      const pa = (ja.atk || 1) * (1 + a.level / 40) + a.sparWins * 0.2;
      const pb = (jb.atk || 1) * (1 + b.level / 40) + b.sparWins * 0.2;
      const ra = roll(G.seed, hour, 12, 1);
      const winner = (ra * (pa + pb) < pa) ? a : b;
      const loser = winner === a ? b : a;
      winner.sparWins = (winner.sparWins || 0) + 1;
      const gainW = 10 + Math.round(roll(G.seed, hour, 13, 1) * 8);
      const gainL = 6 + Math.round(roll(G.seed, hour, 13, 2) * 6);
      grantCombatExp(G, winner, gainW, null, { spar: true });
      grantCombatExp(G, loser, gainL, null, { spar: true });
      winner.fatigue = Math.min(100, winner.fatigue + 2);
      loser.fatigue = Math.min(100, loser.fatigue + 3);
      winner.morale = Math.min(100, winner.morale + 2);
      G.stats.spars = (G.stats.spars || 0) + 1;
      const verb = roll(G.seed, hour, 14, 1) < 0.5 ? '대련에서 눌렀다' : '대련을 받아냈다';
      out.lines.push({ kind: 'spar', place: '광장', s: a.name + ' · ' + b.name + ' 자율 대련 — ' + subject(winner.name) + ' ' + verb + '. 둘 다 전투 경험을 얻었다.' });
      bubble(G, out, loser, lineFor(G.seed, hour, 15, SPAR_LINES), 'spar');
      if (roll(G.seed, hour, 16, 1) < 0.35) bubble(G, out, winner, lineFor(G.seed, hour, 17, SPAR_LINES), 'spar');
    }
  }

  // 갈등 — 성격 충돌. 전술소·식당이 완충하고, 제단이 숙소 옆이면 불이 붙는다.
  let conflictChance = 0.12 * regime.conflict;
  if (hasTactics) conflictChance *= 0.65;
  if (hasMess) conflictChance *= 0.85;
  if (hasFountain) conflictChance *= 0.95;
  conflictChance *= (1 + tension * 0.6);
  if (roll(G.seed, hour, 2, 202) < conflictChance) {
    const pair = pickPair(G, hour, 21, list);
    if (pair) {
      const a = pair[0];
      const b = pair[1];
      if (a && b) {
        const bad = incompat(a, b);
        G.stats.conflicts = (G.stats.conflicts || 0) + 1;
        const strict = G.master.regime === 'strict';
        const loose = G.master.regime === 'loose';
        if (strict && roll(G.seed, hour, 22, 1) < 0.75) {
          a.morale = Math.max(0, a.morale - 2);
          b.morale = Math.max(0, b.morale - 2);
          a.trust = Math.max(0, a.trust - 1);
          b.trust = Math.max(0, b.trust - 1);
          out.lines.push({ kind: 'conflict', place: '전술소', s: a.name + ' · ' + b.name + '의 언쟁을 규율이 제지했다. 둘 다 입을 닫았다.' });
          bubble(G, out, b, '…명령이면 명령이라고 해.', 'conflict');
        } else if (!loose && bad < 2) {
          a.morale = Math.max(0, a.morale - 3);
          b.morale = Math.max(0, b.morale - 3);
          a.rel[b.id] = Math.max(-100, (a.rel[b.id] || 0) - 4);
          b.rel[a.id] = Math.max(-100, (b.rel[a.id] || 0) - 4);
          out.lines.push({ kind: 'conflict', place: '성역', s: withAnd(a.name) + ' ' + subject(b.name) + ' 말다툼했다. 사기가 조금 가라앉았다.' });
          bubble(G, out, a, lineFor(G.seed, hour, 23, CONFLICT_LINES), 'conflict');
        } else {
          // 사적 결투 — 부상, 낮은 확률로 사망.
          const injA = 2 + Math.floor(roll(G.seed, hour, 24, 1) * 4);
          const injB = 2 + Math.floor(roll(G.seed, hour, 24, 2) * 4);
          a.status = 'injured'; a.condition.injuryUntil = G.world.simT + injA * 3600000;
          b.status = 'injured'; b.condition.injuryUntil = G.world.simT + injB * 3600000;
          a.fatigue = Math.min(100, a.fatigue + 12);
          b.fatigue = Math.min(100, b.fatigue + 12);
          a.morale = Math.max(0, a.morale - 6);
          b.morale = Math.max(0, b.morale - 6);
          a.rel[b.id] = Math.max(-100, (a.rel[b.id] || 0) - 12);
          b.rel[a.id] = Math.max(-100, (b.rel[a.id] || 0) - 12);
          grantCombatExp(G, a, 8, null, { spar: true });
          grantCombatExp(G, b, 8, null, { spar: true });
          const deathRoll = roll(G.seed, hour, 25, 1);
          const deathP = 0.015 * regime.injury * (1 + bad * 0.2);
          out.lines.push({ kind: 'duel', place: '성역', s: a.name + ' · ' + b.name + ' 사적 결투 — 둘 다 부상. 규율: ' + regime.name });
          bubble(G, out, a, '칼을 뽑을 생각은 없었어.', 'duel');
          if (deathRoll < deathP) {
            const victim = roll(G.seed, hour, 26, 1) < 0.5 ? a : b;
            killInSanctuary(G, victim, '성역의 결투', out);
          }
        }
      }
    }
  }

  // 경험은 쌓였는데 특성이 없는 영웅 — 조용히 각성.
  for (let i = 0; i < list.length; i++) {
    const h = list[i];
    if (Object.keys(h.traits || {}).length >= TRAIT_MAX) continue;
    const before = Object.keys(h.traits || {}).length;
    const ev = grantCombatExp(G, h, 0, null, { spar: false });
    if (ev && Object.keys(h.traits).length > before) {
      out.lines.push({ kind: 'awaken', place: '성역', s: h.name + ' — 특성 「' + ev.traitName + '」 각성.' });
      bubble(G, out, h, '…몸이 기억하고 있어.', 'awaken');
    }
  }

  // 훈련소의 조용한 성장 — 전투직은 시간마다 조금씩.
  const trainLv = levelOf(G, 'training');
  if (trainLv > 0) {
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (h.status !== 'alive' || h.fatigue >= 70) continue;
      addExp(G, h, Math.max(1, Math.round(trainLv * 0.8 * regime.train)), null);
    }
  }
  return out;
}
