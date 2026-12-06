// 합성제단 규칙 — 판정·미리보기·새 영웅 설계만. 상태 변경은 engine/actions.js가 한다.
// data는 상수만 import한다(순수 규칙 계층).
import { SYNTH, TALENT, TALENT_DIST, TEREHEN } from '../data/balance.js';
import { HERO_BY_ID, PERSONAS } from '../data/heroes.js';
import { JOBS, JOB_LIST } from '../data/jobs.js';
import { JOB_SKILLS } from '../data/skills.js';
import { rng } from './prng.js';

const ELEMENTS = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
const FAMILIES = ['sword', 'bow', 'magic', 'heal', 'command', 'craft'];
const HORNS = ['pair', 'left', 'right', 'none'];

// 조합으로 태어나는 영웅의 이름·작화 풀. 로스터와 겹치지 않는 이름부터 쓴다.
const SYNTH_NAMES = [
  '세리나', '발트리온', '오르넬', '이레아', '다그마르', '키르헨', '루벨', '아셀', '노엘라', '브리안',
  '하스텔', '미르넬', '카르멘', '레오넬', '시엘', '타리안', '베스나', '오딘', '아르넬', '젠'
];
const SYNTH_ARTS = ['n39', 'n43', 'iseul', 'n41', 'n46', 'n33', 'n51', 'n56', 'n24', 'n26'];

export function inParty(G, id) {
  for (let i = 0; i < G.parties.length; i++) {
    const p = G.parties[i];
    for (let j = 0; j < p.slots.length; j++) if (p.slots[j].hero === id) return true;
  }
  return false;
}

export function isSubmaster(G, id) {
  return !!(G.sanctum && G.sanctum.submaster && G.sanctum.submaster.id === id);
}

// 재료로 쓸 수 없는 이유. 빈 문자열이면 쓸 수 있다.
// star를 주면 그 성급만 허용한다(조합 합성).
export function synthMatReason(G, h, baseId, star) {
  if (!h) return '없는 영웅입니다.';
  if (h.status === 'dead') return '이미 떠난 영웅입니다.';
  if (baseId && h.id === baseId) return '베이스 영웅과 같은 사람입니다.';
  if (h.id === TEREHEN.id) return '이 영웅은 재료로 쓸 수 없습니다.';
  if (h.starNow > SYNTH.matStarMax) return '★5 이상은 재료로 쓸 수 없습니다.';
  if (star && h.starNow !== star) return '같은 성급만 재료로 쓸 수 있습니다.';
  if (inParty(G, h.id)) return '부대에 편성된 영웅은 재료로 쓸 수 없습니다.';
  if (isSubmaster(G, h.id)) return '서브마스터는 재료로 쓸 수 없습니다.';
  return '';
}

export function matCandidates(G, baseId, star) {
  const out = [];
  for (let i = 0; i < G.order.length; i++) {
    const h = G.heroes[G.order[i]];
    if (!h) continue;
    if (synthMatReason(G, h, baseId, star)) continue;
    out.push(h);
  }
  return out;
}

export function boostExpOf(h) {
  const b = SYNTH.boost;
  return Math.round((b.expBase + h.level * b.expPerLevel) * (1 + h.starNow * b.expStarMul));
}

// 보너스 배분 — 공격 1.0 / 방어 0.8 / HP 1.2 비율, 항목마다 상한까지.
export function boostBonusOf(base, mats) {
  const b = SYNTH.boost;
  const cur = base.synthBonus || { atk: 0, def: 0, hp: 0 };
  let add = 0;
  for (let i = 0; i < mats.length; i++) add += b.bonusPerStar * mats[i].starNow;
  const cap = b.bonusCap;
  const atk = Math.min(cap, (cur.atk || 0) + add);
  const def = Math.min(cap, (cur.def || 0) + add * 0.8);
  const hp = Math.min(cap, (cur.hp || 0) + add * 1.2);
  return { atk: atk, def: def, hp: hp, added: { atk: atk - (cur.atk || 0), def: def - (cur.def || 0), hp: hp - (cur.hp || 0) } };
}

export function boostInheritChance(mats) {
  const b = SYNTH.boost;
  let none = 1;
  for (let i = 0; i < mats.length; i++) none *= 1 - Math.min(0.85, b.inheritBase + b.inheritPerStar * mats[i].starNow);
  return 1 - none;
}

export function boostPreview(G, base, mats) {
  let exp = 0;
  for (let i = 0; i < mats.length; i++) exp += boostExpOf(mats[i]);
  const bonus = boostBonusOf(base, mats);
  return {
    count: mats.length,
    gold: SYNTH.boost.goldPerMat * mats.length,
    fear: SYNTH.boost.fearPerMat * mats.length,
    exp: exp,
    atk: bonus.added.atk,
    def: bonus.added.def,
    hp: bonus.added.hp,
    chance: boostInheritChance(mats)
  };
}

export function combineNeed(star) { return SYNTH.combine.need[star] || 0; }
export function combineGold(star) { return SYNTH.combine.gold[star] || 0; }
export function combineMaxStar() { return SYNTH.matStarMax; }

// 상위 성급 로스터 풀 — 아직 보유하지 않은 영웅. 없으면 빈 배열(능력치 보정 생성으로 넘어간다).
export function combinePool(G, targetStar) {
  const out = [];
  const ids = Object.keys(HERO_BY_ID);
  for (let i = 0; i < ids.length; i++) {
    const def = HERO_BY_ID[ids[i]];
    if (!def || def.star !== targetStar) continue;
    if (def.id === TEREHEN.id) continue;
    if (G.heroes[def.id]) continue;
    out.push(def);
  }
  return out;
}

// 로스터가 소진됐을 때 쓰는 생성 영웅 설계도. 결정론적(rng)이다.
export function makeSynthHeroSpec(G, star) {
  const s = Math.max(1, Math.min(7, star));
  const dist = TALENT_DIST[Math.min(5, s)] || TALENT_DIST[1];
  const seedSalt = 'synthgen' + s + '_' + ((G.stats && G.stats.synth) || 0) + '_' + G.order.length;
  const r = rng(G.seed, seedSalt);
  const grades = ['S', 'A', 'B', 'C', 'D'];
  const roll = r() * 100;
  let acc = 0, talent = 'B';
  for (let i = 0; i < grades.length; i++) {
    acc += dist[grades[i]] || 0;
    if (roll < acc) { talent = grades[i]; break; }
  }
  const jobId = JOB_LIST[Math.floor(r() * JOB_LIST.length) % JOB_LIST.length];
  const job = JOBS[jobId] || JOBS.swordsman;
  const jr = rng(G.seed, seedSalt + '_apt');
  const apt = { sword: 0, bow: 0, magic: 0, heal: 0, command: 0, craft: 0 };
  apt[job.family] = 3;
  const second = FAMILIES[Math.floor(jr() * FAMILIES.length) % FAMILIES.length];
  if (second !== job.family) apt[second] = 1;
  const jr2 = rng(G.seed, seedSalt + '_latent');
  let latentApt = null;
  if (jr2() < 0.25) {
    for (let i = 0; i < FAMILIES.length; i++) {
      if (FAMILIES[i] !== job.family && apt[FAMILIES[i]] === 0) { latentApt = FAMILIES[i]; break; }
    }
  }
  const er = rng(G.seed, seedSalt + '_look');
  const element = ELEMENTS[Math.floor(er() * ELEMENTS.length) % ELEMENTS.length];
  let horn = HORNS[Math.floor(er() * HORNS.length) % HORNS.length];
  // 마법 계열은 뿔이 없으면 마법이 0이 되므로 뿔을 준다.
  if (job.family === 'magic' && horn === 'none') horn = 'right';
  const art = SYNTH_ARTS[Math.floor(er() * SYNTH_ARTS.length) % SYNTH_ARTS.length];
  const p1 = PERSONAS[Math.floor(er() * PERSONAS.length) % PERSONAS.length];
  let p2 = PERSONAS[Math.floor(er() * PERSONAS.length) % PERSONAS.length];
  if (p2 === p1) p2 = PERSONAS[(PERSONAS.indexOf(p1) + 3) % PERSONAS.length];
  const used = {};
  for (let i = 0; i < G.order.length; i++) if (G.heroes[G.order[i]]) used[G.heroes[G.order[i]].name] = 1;
  let name = '';
  for (let i = 0; i < SYNTH_NAMES.length; i++) if (!used[SYNTH_NAMES[i]]) { name = SYNTH_NAMES[i]; break; }
  if (!name) name = '이름 없는 자 ' + (Object.keys(G.heroes).length + 1);
  return {
    name: name, star: s, job: jobId, talent: talent, apt: apt, latentApt: latentApt,
    element: element, horn: horn, art: art, persona: [p1, p2],
    skills: (JOB_SKILLS[jobId] || []).slice(0, 2),
    title: '제단이 빚은 자', from: 'synth'
  };
}

export { SYNTH, TALENT };
