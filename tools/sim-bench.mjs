#!/usr/bin/env node
// 월드 클럭 정산 예산 실측 — 10시간/72시간/30일.
import { makeState } from './fixture.mjs';
import { advance } from '../src/engine/worldClock.js';

const T0 = 1764900000000;

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function run(hours, maxUnits) {
  const G = makeState(1849203, T0);
  const t1 = T0 + hours * 3600000;
  const start = process.hrtime.bigint();
  const r = advance(G, t1, { maxUnits: maxUnits || 60000 });
  const end = process.hrtime.bigint();
  const ms = Number(end - start) / 1e6;
  return { ms: ms, report: r, G: G };
}

const cases = [
  { hours: 10, maxUnits: 60000 },
  { hours: 10, maxUnits: 12000 },
  { hours: 72, maxUnits: 120000 },
  { hours: 24 * 30, maxUnits: 400000 }
];

console.log('hour\tmaxUnits\tms\tbattles\twins\tlosses\tdeaths\tunits\tlines');
let fail = 0;
for (const c of cases) {
  const r = run(c.hours, c.maxUnits);
  console.log([c.hours, c.maxUnits, r.ms.toFixed(1), r.report.battles, r.report.wins, r.report.losses, r.report.deaths.length, r.report.units, r.report.lines.length].join('\t'));
  const budget = c.hours <= 10 ? 80 : c.hours <= 72 ? 150 : 220;
  if (r.ms > budget) { console.error('FAIL 예산 초과: ' + r.ms.toFixed(1) + 'ms > ' + budget + 'ms'); fail++; }
}
if (fail) process.exit(1);
console.log('OK 월드 클럭 예산 통과');
