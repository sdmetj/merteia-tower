// 시간 경과·부재중 정산 — 마스터가 없는 동안 성역은 누군가의 성격대로 굴러간다.
import { OFFLINE, SOCIETY } from '../data/balance.js';
import { statCap, expToNext } from './calc.js';
import { log, makeStone, aliveHeroes } from './state.js';
import { socialEvent, submasterRuling, fearEffects, formFactions } from './society.js';

export function clockParts(t) {
  const d = new Date(t); // @allow-time
  return { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes() };
}

export function advance(G, to, opts) {
  const from = G.lastSeenAt || G.createdAt || to;
  const lines = [];
  const report = { hours: 0, events: 0, deaths: 0, stones: 0, trains: 0, lines: lines, units: 0 };
  if (to <= from) {
    lines.push({ kind: 'halt', text: '시계가 뒤로 갔습니다. 정산하지 않습니다.' });
    report.units = 1;
    return { lines: lines, report: report, done: true };
  }
  const capTo = from + OFFLINE.maxHours * 3600000;
  const end = Math.min(to, capTo);
  const hours = Math.floor((end - from) / 3600000);
  formFactions(G, from);
  const maxEvents = 60;
  for (let i = 1; i <= hours; i++) {
    const t = from + i * 3600000;
    G.lastSeenAt = t;
    report.hours++;
    const list = aliveHeroes(G);
    // 회복·훈련
    for (let j = 0; j < list.length; j++) {
      const h = list[j];
      h.fatigue = Math.max(0, h.fatigue - OFFLINE.fatiguePerHour);
      if (h.morale < 60) h.morale = Math.min(60, h.morale + 1);
      if (h.status === 'injured' && h.condition && h.condition.injuryUntil && h.condition.injuryUntil <= t) {
        h.status = 'alive';
        h.condition.injuryUntil = 0;
        lines.push({ kind: 'heal', text: h.name + '의 부상이 나았습니다.' });
      }
      if (h.status === 'alive' && h.level < statCap(h.starNow)) {
        h.exp = (h.exp || 0) + OFFLINE.trainExpPerHour;
        while (h.level < statCap(h.starNow) && h.exp >= expToNext(h.level)) {
          h.exp -= expToNext(h.level);
          h.level++;
          report.trains++;
        }
      }
    }
    const absHour = Math.floor(t / 3600000);
    // 광산 — 4시간마다 (절대 시각 기준)
    if (absHour % OFFLINE.stonePerHours === 0 && G.sanctum.lv >= 2) {
      if (G.stones.length < 12) {
        const st = makeStone(G, { kind: 'guide', floor: Math.max(1, G.progress.bestFloor || 1), title: '부재중 채굴 기록', tags: ['채굴'], insightBase: 1, at: t, auto: true });
        G.stones.push(st);
        report.stones++;
        lines.push({ kind: 'stone', text: '광산에서 재생석 1개가 나왔습니다.' });
      }
    }
    // 사회 — 시간당 40% (서브마스터가 있으면 30% 감소)
    const chance = (G.sanctum.submaster ? 0.28 : 0.4);
    if (list.length >= SOCIETY.factionAt && report.events < maxEvents && absHour % 3 === 0) {
      const evs = socialEvent(G, t);
      if (evs && evs.length && absHour % 6 === 0) {
        report.events++;
        lines.push({ kind: 'social', text: evs[0] });
      } else if (evs && evs.length) {
        report.events++;
      }
    }
    if (G.sanctum.submaster && absHour % 6 === 0 && report.events < maxEvents) {
      const ruling = submasterRuling(G, t);
      if (ruling) { report.events++; if (absHour % 12 === 0) lines.push({ kind: 'ruling', text: ruling }); }
    }
    // 공포 감쇠
    if (absHour % 24 === 0 && G.sanctum.fear > 0 && (!G.sanctum.lastPurge || t - G.sanctum.lastPurge > 3 * 86400000)) {
      G.sanctum.fear = Math.max(0, G.sanctum.fear - 1);
    }
  }
  G.lastSeenAt = to;
  report.deaths = G.stats.deaths;
  report.units = report.hours;
  report.fear = G.sanctum.fear;
  report.effects = fearEffects(G);
  if (hours > 0) log(G, to, '성역', hours + '시간이 흘렀습니다. ' + (lines.length ? lines[0].text : '조용했습니다.'));
  return { lines: lines, report: report, done: true };
}
