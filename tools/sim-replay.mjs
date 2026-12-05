#!/usr/bin/env node
// 결정론 검증 — 같은 시드 2회 100% 일치, 청크 분할 불변, 전투 재현.
import { makeState } from './fixture.mjs';
import { advance } from '../src/engine/worldClock.js';
import { runBattle } from '../src/engine/sim.js';
import { heroStats } from '../src/engine/calc.js';
import { FLOOR_MAP } from '../src/data/floors.js';

const T0 = 1764900000000;
let fail = 0;

function clone(o) { return JSON.parse(JSON.stringify(o)); }

// T-1: advance 2회 동일
const a = makeState(777001, T0);
const b = makeState(777001, T0);
const ra = advance(a, T0 + 10 * 3600000, { maxUnits: 60000 });
const rb = advance(b, T0 + 10 * 3600000, { maxUnits: 60000 });
const same = JSON.stringify(ra.lines) === JSON.stringify(rb.lines) && a.progress.floor === b.progress.floor && a.wallet.gold === b.wallet.gold;
if (!same) { console.error('FAIL T-1 advance 결정론 불일치'); fail++; }
else console.log('OK T-1 advance 2회 일치 — 줄 ' + ra.lines.length + ', 골드 ' + a.wallet.gold);

// T-5: 청크 분할(maxUnits 3000) 결과 동일
const c = makeState(777001, T0);
let guard = 0;
let r;
const chunkLines = [];
do {
  r = advance(c, T0 + 10 * 3600000, { maxUnits: 40 });
  chunkLines.push.apply(chunkLines, r.lines);
  guard++;
} while (!r.done && guard < 400);
const sameChunk = JSON.stringify(chunkLines) === JSON.stringify(ra.lines) && c.wallet.gold === a.wallet.gold && c.progress.floor === a.progress.floor && c.world.simT === a.world.simT;
if (!sameChunk) { console.error('FAIL T-5 청크 분할 불일치 (청크 ' + guard + ')'); fail++; }
else console.log('OK T-5 청크 ' + guard + '개 결과 동일');

// T-2/T-3: 전투 재현 + quickWin 대조
function setup(floor) {
  const G = makeState(99001, T0);
  const party = ['h_045', 'h_015', 'h_019', 'h_027', 'h_051'].map(function (id) { return heroStats(G, G.heroes[id], { synergy: 0, food: 0 }); });
  return { floor: floor, type: FLOOR_MAP[floor].type, party: party, stance: 'hold' };
}
for (const floor of [1, 5, 10, 20]) {
  const s = setup(floor);
  const r1 = runBattle(s, 424242);
  const r2 = runBattle(s, 424242);
  const eq = r1.result.win === r2.result.win && r1.result.ticks === r2.result.ticks && JSON.stringify(r1.result.deaths) === JSON.stringify(r2.result.deaths);
  if (!eq) { console.error('FAIL T-2 전투 재현 불일치 ' + floor + '층'); fail++; }
  else console.log('OK T-2 ' + floor + '층 재현 — ' + (r1.result.win ? '승' : '패') + ' ' + (r1.result.ticks / 10).toFixed(1) + '초, 사망 ' + r1.result.deaths.length);
}

// T-6: 시계 되돌림
const d = makeState(555, T0);
advance(d, T0 + 3600000, { maxUnits: 60000 });
const goldBefore = d.wallet.gold;
const back = advance(d, T0, { maxUnits: 60000 });
if (d.wallet.gold !== goldBefore || !back.lines.some(function (l) { return l.kind === 'halt'; })) { console.error('FAIL T-6 시계 되돌림 처리'); fail++; }
else console.log('OK T-6 시계 되돌림 — 적립 0 + 정지 1줄');

if (fail) { console.error(fail + '건 실패'); process.exit(1); }
console.log('OK 결정론 검증 통과');
