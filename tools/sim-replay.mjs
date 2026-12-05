#!/usr/bin/env node
// 결정론 검증 — 부재중 정산·스테이지 맵·교전·소환 재현.
import { makeState } from './fixture.mjs';
import { advance } from '../src/engine/worldClock.js';
import { dispatch, clashSetup } from '../src/engine/actions.js';
import { createClash, runClashToEnd, resolveClash } from '../src/engine/clash.js';
import { createGame } from '../src/engine/state.js';

const T0 = 1764900000000;
let fail = 0;

function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// T-1: advance 2회 동일
const a = makeState(777001, T0);
const b = makeState(777001, T0);
const ra = advance(a, T0 + 10 * 3600000, { maxUnits: 60000 });
const rb = advance(b, T0 + 10 * 3600000, { maxUnits: 60000 });
const same = eq(ra.lines, rb.lines) && a.wallet.gold === b.wallet.gold && a.sanctum.lv === b.sanctum.lv &&
  eq(a.order.map(function (id) { return a.heroes[id] ? a.heroes[id].level : -1; }), b.order.map(function (id) { return b.heroes[id] ? b.heroes[id].level : -1; }));
if (!same) { console.error('FAIL T-1 advance 결정론 불일치'); fail++; }
else console.log('OK T-1 advance 2회 일치 — 줄 ' + ra.lines.length + ', 사건 ' + ra.report.events + ', 골드 ' + a.wallet.gold);

// T-5: 청크 분할 결과 동일 (1시간씩)
const c = makeState(777001, T0);
const chunkLines = [];
for (let h = 1; h <= 10; h++) {
  const r = advance(c, T0 + h * 3600000, { maxUnits: 100 });
  chunkLines.push.apply(chunkLines, r.lines);
}
const sameChunk = eq(chunkLines, ra.lines) && c.wallet.gold === a.wallet.gold && c.lastSeenAt === a.lastSeenAt;
if (!sameChunk) { console.error('FAIL T-5 청크 분할 불일치'); fail++; }
else console.log('OK T-5 청크 10개 결과 동일');

// T-2: 맵 경로 완전 일치 (같은 시드·같은 틱)
function mapRun(seed) {
  const G = makeState(seed, T0);
  dispatch(G, { type: 'START_MAP', floor: 3 });
  const trace = [];
  for (let i = 0; i < 80; i++) {
    const r = dispatch(G, { type: 'MAP_TICK', dt: 0.5 });
    if (G.map.pending) break;
    trace.push(G.map.squad.node + ':' + G.map.patrols.map(function (p) { return p.node; }).join(','));
  }
  return { G: G, trace: trace };
}
const m1 = mapRun(424242);
const m2 = mapRun(424242);
if (!eq(m1.trace, m2.trace)) { console.error('FAIL T-2 맵 경로 불일치'); fail++; }
else console.log('OK T-2 맵 경로 100% 일치 — ' + m1.trace.length + '틱, 부대 ' + m1.G.map.squad.node);

// T-3: 교전 재현 + 결과 일치
const setup = clashSetup(m1.G, m1.G.map.pending ? m1.G.map.pending.patrol : m1.G.map.patrols[0].id, {});
if (setup && setup.allies.length) {
  const B1 = runClashToEnd(createClash(setup));
  const B2 = runClashToEnd(createClash(setup));
  const R1 = resolveClash(B1, 'balanced', null);
  const R2 = resolveClash(B2, 'balanced', null);
  const ok = B1.win === B2.win && B1.round === B2.round && R1.text === R2.text && eq(R1.allies.map(function (x) { return [x.name, x.hp, x.death]; }), R2.allies.map(function (x) { return [x.name, x.hp, x.death]; }));
  if (!ok) { console.error('FAIL T-3 교전 재현 불일치'); fail++; }
  else console.log('OK T-3 교전 재현 — ' + (B1.win ? '승' : '패') + ' ' + B1.round + '라운드, ' + R1.text);
} else { console.error('FAIL T-3 교전 세팅 없음'); fail++; }

// T-4: 1층 클리어 — 자율 이동으로 100% 조우 (1시드)
function playFloor(seed) {
  const G = makeState(seed, T0);
  dispatch(G, { type: 'START_MAP', floor: 1 });
  let guard = 0;
  while (!G.map.done && guard < 500) {
    const r = dispatch(G, { type: 'MAP_TICK', dt: 0.5 });
    guard++;
    for (const e of r.events) if (e.kind === 'map:encounter') return { G: G, encounter: e.payload.patrol };
  }
  return { G: G, encounter: null };
}
const p1 = playFloor(90210);
if (!p1.encounter) { console.error('FAIL T-4 1층 조우 실패'); fail++; }
else console.log('OK T-4 1층 자율 조우 — ' + p1.encounter + ' (' + p1.G.map.squad.node + ')');

// T-6: 시계 되돌림
const d = makeState(555, T0);
advance(d, T0 + 3600000, { maxUnits: 60000 });
const goldBefore = d.wallet.gold;
const back = advance(d, T0, { maxUnits: 60000 });
if (d.wallet.gold !== goldBefore || !back.lines.some(function (l) { return l.kind === 'halt'; })) { console.error('FAIL T-6 시계 되돌림 처리'); fail++; }
else console.log('OK T-6 시계 되돌림 — 적립 0 + 정지 1줄');

// T-7: 소환 재현 (같은 시드 10연 두 번)
function summonRun() {
  const G = createGame(616161, T0);
  const r = dispatch(G, { type: 'SUMMON', ten: true });
  return r.events.filter(function (e) { return e.kind === 'summon:done'; })[0].payload.heroes.map(function (h) { return h.id; });
}
const s1 = summonRun(), s2 = summonRun();
if (!eq(s1, s2) || new Set(s1).size !== s1.length) { console.error('FAIL T-7 소환 재현/중복'); fail++; }
else console.log('OK T-7 소환 재현 — ' + s1.length + '명, 중복 0');

if (fail) { console.error(fail + '건 실패'); process.exit(1); }
console.log('OK 결정론 검증 통과');
