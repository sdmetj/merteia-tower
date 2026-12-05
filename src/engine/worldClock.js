// 단일 시간축. 대기실 일상 + 요정 위임 + 교전이 한 루프에서 흐른다(P-1).
import { TRAIN_EXP_PER_HOUR } from '../data/balance.js';
import { FLOOR_MAP } from '../data/floors.js';
import { FLOOR_TYPE_NAME } from '../data/floors.js';
import { JOBS } from '../data/jobs.js';
import { hash32 } from './prng.js';
import { heroStats } from './calc.js';
import { synergyMods, levelOf } from './lobby.js';
import { addExp, applyBattle } from './roster.js';
import { onBattleWin, onBattleFail, checkUnlocks } from './progression.js';
import { resetDailyIfNeeded, gainReward } from './economy.js';
import { decide } from './delegation.js';
import { runBattle } from './sim.js';
import { societyTick } from './society.js';

export function tzOffset(G) {
  return G.settings && typeof G.settings.tzOffset === 'number' ? G.settings.tzOffset : 540;
}

export function clockParts(G, ms) {
  const tz = tzOffset(G) * 60000;
  const d = ms + tz;
  const day = Math.floor(d / 86400000);
  const rem = d - day * 86400000;
  const hh = Math.floor(rem / 3600000);
  const mm = Math.floor((rem % 3600000) / 60000);
  return { day: day, hh: hh, mm: mm };
}

export function fmtClock(G, ms) {
  const p = clockParts(G, ms);
  return (p.hh < 10 ? '0' : '') + p.hh + ':' + (p.mm < 10 ? '0' : '') + p.mm;
}

function pushJournal(G, ctx, entry) {
  G.journal.push(entry);
  if (ctx) ctx.lines.push(entry);
  if (G.journal.length > 200) G.journal.shift();
}

function partyStats(G, partyIndex) {
  const ids = G.progress.parties[partyIndex] || [];
  const mods = { synergy: 0, food: 0.06 * Math.max(0, levelOf(G, 'mess')) };
  const out = [];
  const used = [];
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    if (!h) continue;
    const job = JOBS[h.job];
    if (!job || !job.combat || h.status !== 'alive') continue;
    out.push(heroStats(G, h, mods));
    used.push(h.id);
  }
  return { stats: out, ids: used };
}

function runSortie(G, intent, ctx) {
  const floor = intent.floor;
  const def = FLOOR_MAP[floor];
  if (!def) return null;
  const ps = partyStats(G, intent.partyIndex);
  if (ps.stats.length === 0) return null;
  const now = G.world.simT;
  const setup = {
    floor: floor, type: def.type, party: ps.stats, stance: intent.stance || 'hold',
    bestFloor: G.progress.bestFloor
  };
  const seed = hash32(G.seed, Math.floor(now / 60000), floor, intent.partyIndex, G.stats.battles + 1);
  const S = runBattle(setup, seed);
  const result = S.result;
  const duration = Math.max(30, S.tick) * 100;
  G.world.simT = Math.min(now + duration, now + 180000);
  G.stats.battles++;
  G.delegation.today.battles++;
  const ev = applyBattle(G, ps.ids, result, floor);
  pushJournal(G, ctx, {
    t: G.world.simT, place: '요정', kind: 'sortie',
    s: floor + '층 ' + (FLOOR_TYPE_NAME[def.type] || '') + ' — ' + (result.win ? '승' : '패') + ' ' + Math.round(S.tick / 10) + '초'
  });
  if (result.win) {
    const w = onBattleWin(G, floor, result);
    if (w.reward) pushJournal(G, ctx, { t: G.world.simT, place: '보상', kind: 'reward', s: '골드 +' + (w.reward.gold || 0) + ' · 파편 +' + (w.reward.frag || 0) });
    ctx.wins++;
  } else {
    onBattleFail(G, floor, result.retreat);
    ctx.losses++;
  }
  if (ev.traits && ev.traits.length > 0) {
    for (let i = 0; i < ev.traits.length; i++) {
      const tr = ev.traits[i];
      pushJournal(G, ctx, { t: G.world.simT, place: '각성', kind: 'awaken', s: tr.name + ' — 특성 「' + tr.traitName + '」 각성.' });
      G.world.bubbles.push({ heroId: tr.heroId, name: tr.name, text: '…몸이 기억하고 있어.', at: G.world.simT, kind: 'awaken' });
    }
  }
  if (ev.deaths.length > 0) {
    for (let i = 0; i < ev.deaths.length; i++) {
      ctx.deaths.push(ev.deaths[i]);
      pushJournal(G, ctx, { t: G.world.simT, place: floor + '층', kind: 'death', s: ev.deaths[i] + ' 사망' });
    }
    G.delegation.today.deaths += ev.deaths.length;
    G.world.haltUntil = G.world.simT + 24 * 3600000;
    pushJournal(G, ctx, { t: G.world.simT, place: '요정', kind: 'halt', s: '사망이 발생해 24시간 멈춥니다. 마스터, 보고를 열어주세요.' });
    G.delegation.today.halt = true;
  }
  return result;
}

function accumulate(G, from, ms, ctx) {
  const hours = ms / 3600000;
  if (hours <= 0) return;
  const trainLv = Math.max(0, levelOf(G, 'training'));
  const syn = synergyMods(G, 1);
  const ids = Object.keys(G.heroes);
  let expEach = 0;
  if (trainLv > 0) expEach = Math.round(TRAIN_EXP_PER_HOUR * trainLv * hours * (1 + syn.trainingExp));
  const endT = from + ms;
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    if (!h) continue;
    if (h.status === 'injured' && h.condition && h.condition.injuryUntil <= endT) {
      h.status = 'alive';
      if (ctx) pushJournal(G, ctx, { t: endT, place: '숙소', s: h.name + '의 부상이 나았다.' });
    }
    if (h.status === 'dead') continue;
    if (h.status !== 'alive' && h.status !== 'injured') continue;
    h.fatigue = Math.max(0, h.fatigue - hours * 4);
    if (h.fatigue < 70 && expEach > 0) addExp(G, h, expEach, null);
    h.morale = Math.max(30, Math.min(100, h.morale + hours * 0.4));
  }
  const gold = Math.round(18 * hours);
  const mat = Math.round(2 * hours);
  const frag = Math.round(6 * hours);
  G.wallet.gold += gold;
  G.wallet.fragment += frag;
  G.wallet.mat.wood = (G.wallet.mat.wood || 0) + mat;
  G.wallet.mat.stone = (G.wallet.mat.stone || 0) + Math.round(mat * 0.6);
  G.wallet.mat.ore = (G.wallet.mat.ore || 0) + Math.round(mat * 0.4);
  // 일지는 호출 경계가 아니라 시계(2시간 경계)에만 의존한다 — 청크 분할 불변.
  const h0 = Math.floor(from / 3600000);
  const h1 = Math.floor((from + ms) / 3600000);
  for (let hh = h0 + 1; hh <= h1; hh++) {
    // 성역의 사회 — 자율 대련·갈등·각성. 한 시간 단위로만 흐른다.
    const soc = societyTick(G, hh);
    if (soc && ctx) {
      for (let k = 0; k < soc.lines.length; k++) {
        const line = soc.lines[k];
        pushJournal(G, ctx, { t: hh * 3600000, place: line.place, kind: line.kind, s: line.s });
      }
      for (let k = 0; k < soc.bubbles.length; k++) {
        G.world.bubbles.push(soc.bubbles[k]);
      }
    }
    if (hh % 2 !== 0) continue;
    const expTxt = trainLv > 0 ? ('훈련 +' + Math.round(TRAIN_EXP_PER_HOUR * trainLv * 2 * (1 + syn.trainingExp)) + ' EXP · ') : '';
    pushJournal(G, ctx, {
      t: hh * 3600000, place: '성역', kind: 'lobby',
      s: expTxt + '채집 골드 +36, 목재 +4'
    });
  }
}

export function advance(G, to, opts) {
  opts = opts || {};
  const maxUnits = opts.maxUnits || 12000;
  const ctx = { lines: [], battles: 0, wins: 0, losses: 0, deaths: [], units: 0, from: G.world.simT, done: true };
  if (to < G.world.simT) {
    G.world.haltUntil = G.world.simT + 24 * 3600000;
    pushJournal(G, ctx, { t: G.world.simT, place: '요청', kind: 'halt', s: '시계를 되돌리셨네요. 이번엔 못 세어드렸습니다.' });
    return finishReport(G, ctx, to, true);
  }
  let guard = 0;
  while (G.world.simT < to) {
    if (ctx.units >= maxUnits) { ctx.done = false; break; }
    guard++;
    if (guard > 4000) break;
    resetDailyIfNeeded(G);
    const now = G.world.simT;
    let intent = null;
    if (G.delegation.activePreset) intent = decide(G, now);
    if (intent && intent.kind === 'sortie') {
      if (to - now < 45000) { G.world.simT = to; break; }
      const r = runSortie(G, intent, ctx);
      if (r) {
        ctx.battles++;
        ctx.units += 20 + (r.ticks || 60);
      } else {
        G.world.simT = Math.min(to, now + 30 * 60000);
        ctx.units += 2;
      }
    } else {
      let hours = (intent && intent.hours) ? intent.hours : 1;
      if (!G.delegation.activePreset) hours = 6;
      const jump = Math.min(to - now, hours * 3600000);
      accumulate(G, now, jump, ctx);
      G.world.simT += jump;
      ctx.units += 1 + hours;
      if (intent && intent.kind === 'report') {
        pushJournal(G, ctx, { t: now, place: '요정', kind: 'fairy', s: intent.line });
      }
    }
  }
  if (G.world.simT > to) G.world.simT = to;
  // 말풍선은 최근 6시간, 12개까지만 남긴다.
  const cutoff = G.world.simT - 6 * 3600000;
  const bub = [];
  for (let i = 0; i < (G.world.bubbles || []).length; i++) {
    if (G.world.bubbles[i].at >= cutoff) bub.push(G.world.bubbles[i]);
  }
  G.world.bubbles = bub.slice(-12);
  G.world.lastTickAt = G.world.simT;
  G.world.sorties = [];
  checkUnlocks(G);
  return finishReport(G, ctx, to, ctx.done);
}

function finishReport(G, ctx, to, done) {
  const lines = ctx.lines.slice(-120);
  return {
    done: done,
    from: ctx.from,
    to: G.world.simT,
    target: to,
    hours: Math.max(0, Math.round((G.world.simT - ctx.from) / 360000) / 10),
    battles: ctx.battles,
    wins: ctx.wins,
    losses: ctx.losses,
    deaths: ctx.deaths,
    lines: lines,
    floor: G.progress.floor,
    bestFloor: G.progress.bestFloor,
    units: ctx.units
  };
}

export function nextWakeAt(G) {
  return G.world.simT + 60000;
}

export function startSortie(G, floor, partyIndex, presetId) {
  const now = G.world.simT;
  const intent = { kind: 'sortie', floor: floor, partyIndex: partyIndex || 0, presetId: presetId || 'manual', stance: 'hold' };
  const ctx = { lines: [], battles: 0, wins: 0, losses: 0, deaths: [] };
  const r = runSortie(G, intent, ctx);
  return { result: r, lines: ctx.lines };
}
