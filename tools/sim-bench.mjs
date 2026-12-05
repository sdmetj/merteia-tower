#!/usr/bin/env node
// 부재중 정산 예산 실측 — 10시간 / 72시간 / 30일.
import { makeState } from './fixture.mjs';
import { advance } from '../src/engine/worldClock.js';

const T0 = 1764900000000;

function run(hours) {
  const G = makeState(1849203, T0);
  const t1 = T0 + hours * 3600000;
  const start = process.hrtime.bigint();
  const r = advance(G, t1, { maxUnits: 60000 });
  const end = process.hrtime.bigint();
  return { ms: Number(end - start) / 1e6, report: r.report, G: G };
}

console.log('hours\tevents\tdeaths\tstones\ttrains\tms');
let fail = 0;
for (const h of [10, 72, 24 * 30]) {
  const r = run(h);
  console.log([h, r.report.events, r.report.deaths, r.report.stones, r.report.trains, r.ms.toFixed(1)].join('\t'));
  const budget = h <= 10 ? 80 : h <= 72 ? 200 : 600;
  if (r.ms > budget) { console.error('FAIL 예산 초과: ' + r.ms.toFixed(1) + 'ms > ' + budget + 'ms'); fail++; }
}
if (fail) process.exit(1);
console.log('OK 부재중 정산 예산 통과');
