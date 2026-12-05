// 테스트 픽스처 — 10시간 정산용 세이브.
import { createState, addHeroFromRoster } from '../src/engine/state.js';
import { PRESETS } from '../src/data/delegation.js';

export function makeState(seed, t0) {
  const G = createState(seed, t0);
  G.progress.tutorial.done = true;
  G.progress.flags.tutorialDone = true;
  G.progress.flags.lobby_built_once = true;
  const ids = ['h_045', 'h_015', 'h_019', 'h_027', 'h_051'];
  for (const id of ids) if (!G.heroes[id]) addHeroFromRoster(G, id, t0);
  for (const id of ids) {
    const h = G.heroes[id];
    h.level = 14;
    h.starNow = Math.max(h.starNow, 3);
    h.fatigue = 5;
    h.morale = 80;
  }
  G.order = Object.keys(G.heroes);
  G.progress.parties[0] = ids.slice();
  G.progress.bestFloor = 10;
  G.progress.floor = 8;
  for (let f = 1; f <= 10; f++) if (G.progress.cleared.indexOf(f) < 0) G.progress.cleared.push(f);
  G.progress.unlocks = ['summon_circle', 'fairy', 'climb_basic', 'stance_basic', 'expedition', 'battle_log', 'shop_basic', 'memorial', 'autonomy', 'room_name', 'lobby_free', 'facility_core', 'delegation_basic', 'daydungeon', 'ascend', 'party2', 'hostility', 'fusion', 'delegation_daydungeon'];
  G.lobby.F1 = { tiles: { plaza: { x: 5, y: 3, rot: 0 }, lodging: { x: 0, y: 0, rot: 0 }, training: { x: 0, y: 7, rot: 0 }, mess: { x: 6, y: 8, rot: 0 } }, decor: [] };
  G.facilities = { lodging: { lv: 2 }, training: { lv: 2 }, mess: { lv: 2 }, forge: { lv: 1 }, memorial: { lv: 1 } };
  G.delegation.presets.farm_safe = JSON.parse(JSON.stringify(PRESETS.farm_safe));
  G.delegation.activePreset = 'farm_safe';
  G.delegation.today = { day: Math.floor(t0 / 86400000), battles: 0, potions: 0, deaths: 0, halt: false, tickets: 0 };
  G.world.simT = t0;
  G.world.lastTickAt = t0;
  G.journal = [];
  return G;
}
