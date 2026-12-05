// 테스트 픽스처 — 가로 v3 세이브.
import { createGame } from '../src/engine/state.js';
import { addHero, setParty } from '../src/engine/state.js';

export function makeState(seed, t0) {
  const G = createGame(seed, t0);
  G.master.starterChosen = true;
  G.progress.tutorial.done = true;
  G.lastSeenAt = t0;
  const ids = ['h_003', 'h_005', 'h_007', 'h_012', 'h_016', 'h_019'];
  for (const id of ids) addHero(G, id, t0);
  for (const id of ids) {
    const h = G.heroes[id];
    if (!h) continue;
    h.level = 12;
    h.starNow = Math.max(h.starNow, 3);
    h.fatigue = 5;
    h.morale = 80;
    h.trust = 60;
  }
  setParty(G, 0, [
    { hero: 'h_001', row: 'front' }, { hero: 'h_003', row: 'front' }, { hero: 'h_045', row: 'front' },
    { hero: 'h_004', row: 'back' }, { hero: 'h_007', row: 'back' }, { hero: 'h_015', row: 'back' }
  ]);
  G.progress.bestFloor = 6;
  G.progress.floor = 6;
  for (let f = 1; f <= 6; f++) if (G.progress.cleared.indexOf(f) < 0) G.progress.cleared.push(f);
  G.sanctum.lv = 6;
  G.items.it_promote = 5;
  G.items.it_hilts = 1;
  G.wallet.frag = 1200;
  return G;
}
