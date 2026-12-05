// 층 진행·해금 판정·보스 페널티. 해금은 줄지 않는다.
import { UNLOCKS } from '../data/unlocks.js';
import { FLOOR_MAP } from '../data/floors.js';
import { FLOOR_REQ } from '../data/balance.js';
import { gainReward } from './economy.js';
import { startLayout } from './lobby.js';

export function hasUnlock(G, id) { return G.progress.unlocks.indexOf(id) >= 0; }

export function isOpen(G, feature) {
  const list = G.progress.unlocks;
  for (let i = 0; i < UNLOCKS.length; i++) {
    const u = UNLOCKS[i];
    if (list.indexOf(u.id) < 0) continue;
    if (u.opens.indexOf(feature) >= 0) return true;
  }
  return false;
}

function triggerMet(G, u) {
  const t = u.trigger;
  if (t.after) {
    if (t.after === 'lobby_built_once') { if (!G.progress.flags.lobby_built_once) return false; }
    else if (!hasUnlock(G, t.after)) return false;
  }
  if (t.type === 'start') return true;
  if (t.type === 'tutorialDone') return !!G.progress.flags.tutorialDone;
  if (t.type === 'floorClear') return G.progress.cleared.indexOf(t.value) >= 0;
  if (t.type === 'bossClear') return G.progress.cleared.indexOf(t.value) >= 0;
  if (t.type === 'firstDeath') return G.stats.deaths > 0;
  if (t.type === 'bonusGoal') return !!G.progress.flags['bonus' + t.value];
  return false;
}

export function checkUnlocks(G) {
  const added = [];
  let guard = 0;
  let changed = true;
  while (changed && guard < 10) {
    changed = false;
    guard++;
    for (let i = 0; i < UNLOCKS.length; i++) {
      const u = UNLOCKS[i];
      if (hasUnlock(G, u.id)) continue;
      if (triggerMet(G, u)) {
        G.progress.unlocks.push(u.id);
        added.push(u.id);
        changed = true;
      }
    }
  }
  if (added.indexOf('lobby_free') >= 0) {
    const F1 = G.lobby.F1;
    if (!F1 || !F1.tiles || !F1.tiles.plaza) startLayout(G);
  }
  return added;
}

export function reqCP(floor) { return FLOOR_REQ[Math.min(FLOOR_REQ.length - 1, Math.max(0, floor - 1))]; }

export function canEnter(G, floor) {
  if (floor < 1 || floor > 100) return { ok: false, why: '없는 층입니다' };
  if (floor > G.progress.bestFloor + 1) return { ok: false, why: '아직 열리지 않은 층입니다' };
  return { ok: true };
}

// 전투 승리 반영. 중복 보상 방지를 위해 cleared에 먼저 기록한다.
export function onBattleWin(G, floor, battleResult) {
  const def = FLOOR_MAP[floor];
  const first = G.progress.cleared.indexOf(floor) < 0;
  const out = { first: first, reward: null, unlocks: [], floor: floor };
  if (first) {
    G.progress.cleared.push(floor);
    if (floor > G.progress.bestFloor) G.progress.bestFloor = floor;
    if (floor >= G.progress.floor) G.progress.floor = Math.min(100, floor + 1);
    if (def) out.reward = gainReward(G, def.reward);
    if (G.stats.bestFloor < floor) G.stats.bestFloor = floor;
  } else if (def) {
    out.reward = gainReward(G, { gold: Math.round(def.reward.gold * 0.3), frag: Math.round(def.reward.frag * 0.3) });
  }
  if (floor === 13 && battleResult && battleResult.deaths && battleResult.deaths.length === 0) G.progress.flags.bonus13 = true;
  if (floor === 5 && G.progress.roomName === null && !G.master.roomName) G.progress.flags.roomOffered = true;
  out.unlocks = checkUnlocks(G);
  return out;
}

export function onBattleFail(G, floor, retreat) {
  if (retreat) return { floor: G.progress.floor, drop: 0 };
  const drop = 1;
  G.progress.floor = Math.max(1, G.progress.floor - drop);
  return { floor: G.progress.floor, drop: drop };
}

export function markTutorialDone(G) {
  G.progress.flags.tutorialDone = true;
  G.progress.tutorial.done = true;
  G.progress.tutorial.step = 'done';
  return checkUnlocks(G);
}

export function markLobbyBuilt(G) {
  if (!G.progress.flags.lobby_built_once) {
    G.progress.flags.lobby_built_once = true;
    return checkUnlocks(G);
  }
  return [];
}

export function setRoomName(G, name) {
  G.master.roomName = name;
  G.progress.flags.room_named = true;
  return checkUnlocks(G);
}

// 테스트용: 층 해금 점프
export function devJumpFloor(G, floor) {
  for (let f = 1; f <= floor; f++) {
    if (G.progress.cleared.indexOf(f) < 0) G.progress.cleared.push(f);
  }
  G.progress.bestFloor = Math.max(G.progress.bestFloor, floor);
  G.progress.floor = Math.min(100, floor + 1);
  if (floor >= 5) G.progress.flags.lobby_built_once = true;
  return checkUnlocks(G);
}
