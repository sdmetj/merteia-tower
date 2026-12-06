// 재생석 — 자동 기록 → 기조에 따른 자동 상영 → 학습·공포·투지·오염.
import { VISION, SCREENING, TEREHEN } from '../data/balance.js';
import { JOBS } from '../data/jobs.js';
import { log, makeStone } from './state.js';
import { bestInsight } from './mapgen.js';
import { iGa, josaSuffix } from './josa.js';

export function recordVision(G, info) {
  if (!info || (!info.deaths || !info.deaths.length) && !info.firstClear) {
    // 사망도 첫 클리어도 아니면 기록은 남기되 보관하지 않는다 (일지 1줄만)
    if (info && info.win) log(G, G.lastSeenAt, '기록의 방', info.floor + '층의 교전 기록이 스쳐 갔습니다. 보관할 만한 것은 없었습니다.');
    return null;
  }
  const kind = (info.deaths && info.deaths.length) ? 'relic' : 'guide';
  const tags = [];
  if (info.deaths && info.deaths.length) tags.push('사망');
  if (info.win) tags.push('클리어');
  if (info.boss) tags.push('보스');
  if (info.patrolType) tags.push(info.patrolType);
  const stone = makeStone(G, {
    kind: kind, floor: info.floor,
    title: info.floor + '층 ' + (info.name || '') + ' — ' + (kind === 'relic' ? '남겨진 기록' : '공략 기록'),
    tags: tags, deaths: info.deaths || [], insightBase: kind === 'relic' ? 1 : 1,
    fearBase: VISION.kinds[kind].fear, at: G.lastSeenAt, auto: true, dur: 60
  });
  G.stones.push(stone);
  if (G.stones.length > VISION.cap) {
    // 오래된 것부터 밀어낸다. 밀려난 석은 1줄 요약만 연대기에 남는다.
    const old = G.stones.shift();
    log(G, G.lastSeenAt, '기록의 방', '보관 12칸이 찼습니다. 「' + old.title + '」을(를) 폐기했습니다. 한 줄만 남습니다.');
  }
  log(G, G.lastSeenAt, '기록의 방', '재생석 1개를 기록했습니다: ' + stone.title + '.');
  return stone;
}

function aptFit(h, stone) {
  const job = JOBS[h.job.id] || JOBS.swordsman;
  if (!stone.tags || !stone.tags.length) return 0.9;
  if (stone.tags.indexOf('궁') >= 0 && job.family === 'bow') return 1;
  if (stone.tags.indexOf('검') >= 0 && job.family === 'sword') return 1;
  if (stone.tags.indexOf('마법') >= 0 && job.family === 'magic') return 1;
  if (stone.tags.indexOf('사망') >= 0) return 1;
  return 0.9;
}

function addInsight(h, stone, level) {
  const cur = (h.mind || []).filter(function (m) { return m.kind === 'insight' && m.floor === stone.floor; })[0];
  if (cur) cur.level = Math.min(3, Math.max(cur.level, level));
  else {
    h.mind.push({ kind: 'insight', floor: stone.floor, level: level, tag: (stone.tags || [])[0] || '전술', text: stone.title, at: stone.createdAt });
    if (h.mind.length > 12) h.mind.shift();
  }
}

export function screenPolicy(G, stone, policy) {
  const out = { audience: [], lines: [] };
  if (policy === 'archive') return out;
  const list = [];
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    if (!h || h.status === 'dead' || h.status === 'tainted') continue;
    const fit = aptFit(h, stone);
    if (policy === 'selective' && fit < 0.89) continue;
    if (policy === 'restrained' && (h.fear >= 60 || h.level < 2)) continue;
    list.push({ h: h, fit: fit });
  }
  for (let i = 0; i < list.length; i++) {
    const h = list[i].h;
    applyEffect(G, h, stone, list[i].fit, policy === 'full' ? 1 : 0.85, out.lines);
    out.audience.push(h.id);
  }
  stone.audience = out.audience;
  stone.screenedAt = G.lastSeenAt;
  G.stats.visionsScreen++;
  return out;
}

function applyEffect(G, h, stone, fit, mult, lines) {
  const base = VISION.kinds[stone.kind] || VISION.kinds.guide;
  const awareness = 0.7 + Math.min(4, h.star) * 0.06;
  const lvl = Math.min(3, Math.round((stone.insightBase || 1) * fit * awareness * mult));
  if (lvl > 0) addInsight(h, stone, Math.max(1, lvl));
  const fear = Math.round((stone.fearBase || base.fear || 8) * (1 - Math.min(0.6, h.resolve / 150)) * mult);
  h.fear = Math.max(0, Math.min(100, (h.fear || 0) + fear));
  const res = base.resolve || 0;
  if (res) h.resolve = Math.max(0, Math.min(100, (h.resolve || 0) + Math.round(res * mult)));
  if (base.care) h.trust = Math.max(0, Math.min(100, h.trust + base.care));
  if (base.contamination) {
    h.contamination = Math.min(100, (h.contamination || 0) + base.contamination);
    if (h.contamination >= 100) { h.status = 'tainted'; h.contamination = 100; }
  }
  if (stone.kind === 'relic' && stone.deaths && stone.deaths.length) {
    h.mind.push({ kind: 'death_party', text: iGa(stone.deaths[0].name) + ' 쓰러지는 것을 봤습니다.', at: G.lastSeenAt, salience: 80, floor: stone.floor });
    if (h.mind.length > 12) h.mind.shift();
  }
  if (lines) lines.push(h.name + ' — 통찰 ' + Math.max(1, lvl) + ', 공포 ' + fear + (base.care ? ', 신뢰 ' + base.care : ''));
}

export function manualScreen(G, stoneId, heroId) {
  const stone = G.stones.filter(function (s) { return s.id === stoneId; })[0];
  const h = G.heroes[heroId];
  if (!stone) return { ok: false, text: '재생석이 없습니다.' };
  if (!h) return { ok: false, text: '영웅이 없습니다.' };
  if (h.status === 'tainted') return { ok: false, text: h.name + '은(는) 오염되어 기록을 볼 수 없습니다.' };
  const fit = aptFit(h, stone);
  const lines = [];
  applyEffect(G, h, stone, fit, 1, lines);
  stone.watched.push(h.id);
  G.stones = G.stones.filter(function (s) { return s.id !== stoneId; });
  G.lastSeenAt = G.lastSeenAt;
  log(G, G.lastSeenAt, '기록의 방', iGa(h.name) + ' 「' + stone.title + '」' + josaSuffix(stone.title, 'eul') + ' 직접 봤습니다. ' + lines.join(' '));
  return { ok: true, text: iGa(h.name) + ' 「' + stone.title + '」' + josaSuffix(stone.title, 'eul') + ' 봤습니다. ' + (lines[0] || ''), hero: h };
}

export function autoScreen(G, stone) {
  const policy = G.sanctum.screening || 'selective';
  const cfg = SCREENING[policy] || SCREENING.selective;
  const res = screenPolicy(G, stone, policy);
  if (!res.audience.length) return res;
  // 대상이 된 자는 '내 기록이 약이 됐다' 기억, 빠진 자는 불만
  for (let i = 0; i < res.audience.length; i++) {
    const h = G.heroes[res.audience[i]];
    if (!h) continue;
    h.trust = Math.max(0, Math.min(100, h.trust + cfg.care));
  }
  if (cfg.fairness) {
    for (let i = 0; i < G.order.length; i++) {
      const h = G.heroes[G.order[i]];
      if (h && res.audience.indexOf(h.id) < 0 && h.status !== 'tainted') h.trust = Math.max(0, Math.min(100, h.trust + cfg.fairness));
    }
  }
  G.sanctum.fear = Math.max(0, Math.min(100, G.sanctum.fear + Math.round(cfg.fear * 0.4)));
  log(G, G.lastSeenAt, '기록의 방', '「' + stone.title + '」가 ' + cfg.name + '으로 재생되었습니다. ' + res.audience.length + '명이 봤습니다.');
  return res;
}

export function visionSummary(G) {
  const byFloor = {};
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    for (let j = 0; j < (h.mind || []).length; j++) {
      const m = h.mind[j];
      if (m.kind === 'insight') byFloor[m.floor] = Math.max(byFloor[m.floor] || 0, m.level);
    }
  }
  return byFloor;
}

export { bestInsight, TEREHEN };
