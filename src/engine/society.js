// 대기실 정치 — 파벌·텃세·결투·처분·서브마스터. 살아 있는 성역.
import { SOCIETY, TEREHEN } from '../data/balance.js';
import { PERSONA_TONE, PERSONA_NAME } from '../data/heroes.js';
import { JOBS } from '../data/jobs.js';
import { LAWS } from '../data/traits.js';
import { rng } from './prng.js';
import { log, removeHero, aliveHeroes } from './state.js';
import { iGa, eulReul } from './josa.js';

const FACTION_NAMES = {
  hot: ['붉은 무리', '들불의 패거리', '검은 낙인'],
  cool: ['잿빛 회랑', '차가운 손', '그림자 값'],
  soft: ['부엌 사람들', '온기의 무리', '작은 성가'],
  order: ['옛 맹세', '성벽의 사람들', '규율의 자리']
};

export function formFactions(G, now) {
  const list = aliveHeroes(G).filter(function (h) { return h.status !== 'dead'; });
  if (list.length < SOCIETY.factionAt) return [];
  if (G.sanctum.factions && G.sanctum.factions.length) return G.sanctum.factions;
  const groups = {};
  for (let i = 0; i < list.length; i++) {
    const h = list[i];
    const tone = PERSONA_TONE[(h.persona || [])[0]] || 'cool';
    (groups[tone] = groups[tone] || []).push(h);
  }
  const tones = Object.keys(groups).sort(function (a, b) { return groups[b].length - groups[a].length; });
  const factions = [];
  for (let i = 0; i < Math.min(2, tones.length); i++) {
    const tone = tones[i];
    const members = groups[tone];
    if (members.length < 3) continue;
    members.sort(function (a, b) { return (b.level + b.starNow) - (a.level + a.starNow); });
    const names = FACTION_NAMES[tone] || FACTION_NAMES.cool;
    factions.push({
      id: 'f' + (i + 1), name: names[Math.floor(rng(G.seed, 'fname' + tone)() * names.length) % names.length],
      tone: tone, leader: members[0].id, members: members.map(function (h) { return h.id; }),
      cohesion: 40 + Math.floor(rng(G.seed, 'coh' + tone)() * 30), demand: i === 0 ? 'front_line' : 'food', ignored: 0, since: now
    });
  }
  G.sanctum.factions = factions;
  if (factions.length) log(G, now, '대기실', '「' + factions[0].name + '」가 생겼습니다. 리더는 ' + (G.heroes[factions[0].leader] ? G.heroes[factions[0].leader].name : '?') + '입니다.');
  return factions;
}

export function factionOf(G, id) {
  const fs = G.sanctum.factions || [];
  for (let i = 0; i < fs.length; i++) if (fs[i].members.indexOf(id) >= 0) return fs[i];
  return null;
}

function toneLine(h, kind) {
  const p = (h.persona || ['calm'])[0];
  if (kind === 'spar') return p === 'fierce' ? '한 번 더 붙자고 했습니다.' : '조용히 검을 맞댔습니다.';
  if (kind === 'conflict') return p === 'proud' ? '고개를 들지 않았습니다.' : '말을 아꼈습니다.';
  if (kind === 'duel') return p === 'mad' ? '웃으면서 칼을 뽑았습니다.' : '결투를 청했습니다.';
  return '';
}

export function socialEvent(G, now) {
  const list = aliveHeroes(G);
  if (list.length < 3) return null;
  const r = rng(G.seed, 'soc' + Math.floor(now / 60000));
  const roll = r();
  const a = list[Math.floor(rng(G.seed, 'sa' + Math.floor(now / 60000))() * list.length) % list.length];
  const others = list.filter(function (h) { return h.id !== a.id; });
  const b = others[Math.floor(rng(G.seed, 'sb' + Math.floor(now / 60000))() * others.length) % others.length];
  if (!b) return null;
  const regime = G.sanctum.regime || 'balanced';
  const strict = regime === 'strict';
  const loose = regime === 'loose';
  const evade = G.sanctum.submaster ? 0.3 : 0;
  const events = [];
  if (roll < (strict ? 0.22 : 0.34)) {
    // 대련
    const g = rng(G.seed, 'spar' + now)();
    const winner = g < 0.5 ? a : b;
    const loser = winner.id === a.id ? b : a;
    winner.combatExp += 12; winner.sparWins = (winner.sparWins || 0) + 1;
    winner.trust = Math.min(100, winner.trust + 1);
    loser.trust = Math.max(0, loser.trust - 1);
    loser.fatigue = Math.min(100, loser.fatigue + 4);
    G.stats.spars++;
    if (winner.combatExp > 40 && Math.floor(winner.combatExp / 60) > Object.keys(winner.traits || {}).length && Object.keys(winner.traits).length < 3) {
      winner.traits.t_duelist = 1;
      events.push(iGa(winner.name) + ' 「대련의 기질」에 눈떴습니다.');
    }
    events.unshift('대련 — ' + iGa(winner.name) + ' ' + eulReul(loser.name) + ' 눌렀습니다. ' + toneLine(loser, 'spar'));
  } else if (roll < (strict ? 0.55 : 0.58)) {
    // 갈등
    a.trust = Math.max(0, a.trust - 3); b.trust = Math.max(0, b.trust - 3);
    a.morale = Math.max(0, a.morale - 4); b.morale = Math.max(0, b.morale - 4);
    events.push('말다툼 — ' + a.name + '과 ' + iGa(b.name) + ' 부딪혔습니다. ' + toneLine(a, 'conflict'));
  } else if (roll < (loose ? 0.72 : 0.66)) {
    // 사적 결투 (예고된 확률)
    G.stats.duels++;
    const death = rng(G.seed, 'duel' + now)() < SOCIETY.duelDeath * (loose ? 1.6 : 1) * (strict ? 0.5 : 1);
    const loser = a.level <= b.level ? a : b;
    const winner = loser.id === a.id ? b : a;
    events.push('사적 결투 — ' + winner.name + '과 ' + loser.name + '이(가) 붙었습니다. 목숨이 걸린 승부였습니다.');
    if (death) {
      events.push(iGa(loser.name) + ' 대기실에서 숨졌습니다. 영구 소멸입니다.');
      removeHero(G, loser.id, 'duel', now, '대기실');
      G.sanctum.fear = Math.min(100, G.sanctum.fear + 10);
      G.sanctum.mourningUntil = now + SOCIETY.mourningDays * 86400000;
    } else {
      loser.status = 'injured';
      loser.condition.injuryUntil = now + 2 * 86400000;
      loser.fatigue = Math.min(100, loser.fatigue + 15);
    }
  } else if (roll < (loose ? 0.78 : 0.72)) {
    // 텃세·린치
    const fs = G.sanctum.factions || [];
    let victim = a;
    if (fs.length) {
      const biggest = fs.slice().sort(function (x, y) { return y.members.length - x.members.length; })[0];
      const outsider = list.filter(function (h) { return biggest.members.indexOf(h.id) < 0; })[0];
      if (outsider) victim = outsider;
    }
    const death = rng(G.seed, 'lynch' + now)() < SOCIETY.lynchDeath * (strict ? 0.4 : 1);
    events.push('텃세 — ' + iGa(victim.name) + ' 무리에 둘러싸였습니다.');
    if (death) {
      removeHero(G, victim.id, 'lynch', now, '숙소');
      G.sanctum.fear = Math.min(100, G.sanctum.fear + 8);
      G.sanctum.mourningUntil = now + SOCIETY.mourningDays * 86400000;
      events.push(iGa(victim.name) + ' 숙소에서 숨졌습니다.');
    } else {
      victim.fear = Math.min(100, victim.fear + 8);
      victim.trust = Math.max(0, victim.trust - 6);
      victim.fatigue = Math.min(100, victim.fatigue + 8);
    }
    if (evade) events.push('서브마스터가 개입해 사건이 짧게 끝났습니다.');
  } else {
    // 청원
    const h = a;
    const job = JOBS[h.job.id] || JOBS.swordsman;
    const fams = ['sword', 'bow', 'magic', 'heal', 'command', 'craft'];
    let target = null;
    for (let i = 0; i < fams.length; i++) if (h.apt && h.apt[fams[i]] >= 3 && fams[i] !== job.family) target = fams[i];
    const line = target ? iGa(h.name) + ' "' + (target === 'heal' ? '저, 사람을 살릴 수 있을까요' : target === 'command' ? '제가 부대를 맡아도 될까요' : '다른 길을 걷고 싶어요') + '"라고 청했습니다.' : iGa(h.name) + ' 다음 출격에 후열을 원한다고 말했습니다.';
    events.push('청원 — ' + line);
    h.lastEvent = 'petition';
  }
  for (let i = 0; i < events.length; i++) log(G, now, '대기실', events[i]);
  G.sanctum.rumor = events[0] || G.sanctum.rumor;
  return events;
}

// 징벌적 합성 — 영구 소멸 + 공포 전파
export function purge(G, targetId, now) {
  const t = G.heroes[targetId];
  if (!t) return { ok: false, text: '대상이 없습니다.' };
  if (t.starNow >= 6) return { ok: false, text: '★6은 재료로 쓸 수 없습니다.' };
  const name = t.name;
  removeHero(G, targetId, 'purge', now, '합성제단');
  G.sanctum.purgeCount = (G.sanctum.purgeCount || 0) + 1;
  G.sanctum.fear = Math.min(100, G.sanctum.fear + SOCIETY.purgeFear);
  G.sanctum.lastPurge = now;
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    h.trust = Math.max(0, h.trust - 4);
    h.resolve = Math.max(0, h.resolve - 5);
    h.mind.push({ kind: 'purge_witness', text: iGa(name) + ' 제단에 바쳐졌습니다.', at: now, salience: 95 });
    if (h.mind.length > 12) h.mind.shift();
    if (G.sanctum.fear >= 60 && h.trust <= 30) h.betrayal = true;
  }
  G.stats.purges++;
  let text = iGa(name) + ' 사라졌습니다. 대기실이 조용해졌습니다. 공포 +' + SOCIETY.purgeFear + '.';
  if (G.sanctum.purgeCount >= 3) text += ' 세 번째입니다. 누군가 마스터를 다르게 보기 시작했습니다.';
  log(G, now, '합성제단', text);
  return { ok: true, text: text };
}

export function lawForPersona(h) {
  const p = (h.persona || ['calm'])[0];
  if (p === 'fierce' || p === 'proud' || p === 'mad') return 'strict';
  if (p === 'kind' || p === 'oath') return 'warm';
  if (p === 'cunning') return 'pragma';
  return 'free';
}

export function appointSubmaster(G, heroId, now) {
  const h = G.heroes[heroId];
  if (!h) return { ok: false, text: '영웅이 없습니다.' };
  if (G.sanctum.lv < 5) return { ok: false, text: '성역 Lv5부터 서브마스터의 방이 열립니다.' };
  if (h.trust < 50) return { ok: false, text: h.name + '의 신뢰가 부족합니다. (50 필요)' };
  const law = lawForPersona(h);
  G.sanctum.submaster = { id: heroId, since: now, law: law, authority: 60, loyalty: Math.max(40, h.trust) };
  G.sanctum.law = law;
  h.trust = Math.min(100, h.trust + 4);
  log(G, now, '서브마스터의 방', h.name + '을(를) 서브마스터로 앉혔습니다. 자치 법은 「' + LAWS[law].name + '」입니다.');
  return { ok: true, text: iGa(h.name) + ' 서브마스터가 되었습니다. ' + LAWS[law].desc };
}

export function dismissSubmaster(G, now) {
  const s = G.sanctum.submaster;
  if (!s) return { ok: false, text: '서브마스터가 없습니다.' };
  const h = G.heroes[s.id];
  G.sanctum.submaster = null;
  G.sanctum.law = null;
  if (h) h.trust = Math.max(0, h.trust - 10);
  log(G, now, '서브마스터의 방', (h ? h.name : '서브마스터') + '을(를) 해임했습니다. 대기실이 술렁였습니다.');
  return { ok: true, text: '해임했습니다. 권위가 흔들립니다.' };
}

export function submasterRuling(G, now) {
  const s = G.sanctum.submaster;
  if (!s) return null;
  const list = aliveHeroes(G);
  if (list.length < 2) return null;
  const r = rng(G.seed, 'ruling' + Math.floor(now / 3600000));
  const target = list[Math.floor(r() * list.length) % list.length];
  if (target.id === s.id) return null;
  const law = LAWS[s.law] || LAWS.free;
  const kind = law.id === 'strict' ? '감금' : law.id === 'warm' ? '치료 우선' : law.id === 'pragma' ? '성과 독촉' : '대련 허가';
  let text = '';
  if (kind === '감금') { target.fatigue = Math.min(100, target.fatigue + 25); target.trust = Math.max(0, target.trust - 2); text = target.name + '을(를) 하루 감금했습니다.'; }
  else if (kind === '치료 우선') { target.fatigue = Math.max(0, target.fatigue - 20); target.hpBoost = 1; text = target.name + '을(를) 회복실로 보냈습니다.'; }
  else if (kind === '성과 독촉') { target.morale = Math.max(0, target.morale - 3); target.resolve = Math.min(100, target.resolve + 3); text = target.name + '에게 다음 층을 맡겼습니다.'; }
  else { target.combatExp += 8; text = target.name + '의 대련을 허가했습니다.'; }
  G.sanctum.rulings.unshift({ at: now, target: target.id, kind: kind, text: text });
  if (G.sanctum.rulings.length > 8) G.sanctum.rulings.length = 8;
  log(G, now, '서브마스터의 방', '재판 — ' + text);
  return text;
}

export function fearEffects(G) {
  const fear = G.sanctum.fear || 0;
  return {
    comply: Math.min(0.12, fear * 0.002),
    tau: fear * 0.0006,
    awaken: 1 - fear / 700,
    fear: fear
  };
}

export { TEREHEN };
