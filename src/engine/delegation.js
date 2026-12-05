// 요정의 의사결정. G를 고치지 않고 Intent만 돌려준다(R-14).
import { PRESETS, PRESET_LIST, RANGES } from '../data/delegation.js';
import { FLOOR_MAP } from '../data/floors.js';
import { JOBS } from '../data/jobs.js';
import { BOSS_FLOORS } from '../data/bosses.js';

export function validatePreset(p) {
  if (!p || !p.id) return { ok: false, why: '프리셋이 없습니다' };
  const s = p.sortie || {};
  if (s.fatigueMax < RANGES.fatigueMax[0] || s.fatigueMax > RANGES.fatigueMax[1]) return { ok: false, why: '피로 상한 범위를 벗어났습니다' };
  if (s.hpPctMin < RANGES.hpPctMin[0] || s.hpPctMin > RANGES.hpPctMin[1]) return { ok: false, why: 'HP 기준 범위를 벗어났습니다' };
  if (p.target && p.target.safeMargin < RANGES.safeMargin[0]) return { ok: false, why: '안전 여유가 너무 큽니다' };
  if (p.target && p.target.scout && p.target.scout.stopBefore !== 'boss') return { ok: false, why: '정찰 정지 지점은 보스 직전 고정입니다' };
  if (p.target && p.target.bossFloor !== 'hold') return { ok: false, why: '보스층은 마스터만 갑니다' };
  if (p.budget && p.budget.maxBattlesPerDay > RANGES.maxBattlesPerDay[1]) return { ok: false, why: '하루 전투 상한을 넘었습니다' };
  return { ok: true };
}

export function presetOf(G) {
  const id = G.delegation.activePreset;
  if (!id) return null;
  return G.delegation.presets[id] || PRESETS[id] || null;
}

export function isBossFloor(floor) { return BOSS_FLOORS.indexOf(floor) >= 0 || (floor % 5 === 0); }

export function partyCombat(G, partyIndex) {
  const ids = G.progress.parties[partyIndex] || [];
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    if (!h) continue;
    const job = JOBS[h.job];
    if (!job || !job.combat) continue;
    if (h.status !== 'alive') continue;
    out.push(h);
  }
  return out;
}

// 매 분 호출. 반환: null | {kind:'sortie'|'rest'|'train'|'eat'|'report', ...}
export function decide(G, now) {
  const preset = presetOf(G);
  if (!preset) return null;
  if (G.world.haltUntil && now < G.world.haltUntil) return null;
  const today = G.delegation.today;
  if (today.halt) return null;
  if (today.battles >= (preset.budget.maxBattlesPerDay || 0)) return null;
  if (preset.target.mode === 'rest') return { kind: 'rest', hours: 1 };

  const party = partyCombat(G, preset.sortie.partyIndex || 0);
  if (party.length < (preset.sortie.minPartySize || 1)) return { kind: 'rest', hours: 1, why: 'party' };
  for (let i = 0; i < party.length; i++) {
    if (party[i].fatigue > preset.sortie.fatigueMax) return { kind: 'rest', hours: 2, why: 'fatigue' };
    if (party[i].status !== 'alive') return { kind: 'rest', hours: 2, why: 'condition' };
    if (party[i].morale < 35) return { kind: 'rest', hours: 2, why: 'morale' };
  }

  const best = G.progress.bestFloor;
  const margin = preset.target.safeMargin || 3;
  let floor = 0;

  if (preset.target.mode === 'mixed' && preset.target.daydungeon) {
    const need = G.progress.floor;
    if (need >= 6 && need <= best && !isBossFloor(need)) floor = need;
  }
  if (!floor) {
    const safe = best - margin;
    if (safe >= 1) {
      floor = safe;
      if (isBossFloor(floor)) floor = Math.max(1, floor - 1);
    }
  }
  if (!floor) {
    // 아직 여유가 없다 — 보스 직전에서 대기
    if (G.progress.bestFloor >= 1) return { kind: 'report', line: '보스입니다. 여기서 멈추겠습니다.' };
    return { kind: 'rest', hours: 2 };
  }
  const def = FLOOR_MAP[floor];
  if (!def) return { kind: 'rest', hours: 1 };
  return {
    kind: 'sortie',
    floor: floor,
    presetId: preset.id,
    partyIndex: preset.sortie.partyIndex || 0,
    stance: 'hold',
    reason: 'safeFarm'
  };
}

export function clonePreset(id) {
  const p = PRESETS[id];
  if (!p) return null;
  return JSON.parse(JSON.stringify(p));
}

export function listPresets(G) {
  const out = [];
  for (let i = 0; i < PRESET_LIST.length; i++) {
    const id = PRESET_LIST[i];
    const p = PRESETS[id];
    const unlocked = !p.unlock || G.progress.unlocks.indexOf(p.unlock) >= 0;
    out.push({ id: id, name: p.name, unlocked: unlocked, unlock: p.unlock });
  }
  return out;
}
