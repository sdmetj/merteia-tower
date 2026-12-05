// 직업 11종 — 전투직 6 / 비전투직 5. 값은 계수이며 스탯은 engine/calc.js가 계산한다.
export const JOBS = {
  warrior: {
    id: 'warrior', name: '전사', role: 'melee', combat: true, main: 'ATK',
    hp: 1.25, atk: 1.10, def: 1.00, mag: 0.30, res: 0.80, spd: 6, range: 1, move: 1.0,
    desc: '전열에서 적을 베는 근접 딜러.'
  },
  knight: {
    id: 'knight', name: '기사', role: 'tank', combat: true, main: 'DEF',
    hp: 1.45, atk: 0.85, def: 1.40, mag: 0.40, res: 1.00, spd: 2, range: 1, move: 0.8,
    desc: '도발과 방벽으로 후열을 지킨다.'
  },
  archer: {
    id: 'archer', name: '궁수', role: 'ranged', combat: true, main: 'ATK',
    hp: 0.95, atk: 1.15, def: 0.70, mag: 0.35, res: 0.85, spd: 10, range: 4, move: 1.0,
    desc: '멀리서 후열을 노리는 원거리 딜러.'
  },
  rogue: {
    id: 'rogue', name: '도적', role: 'melee', combat: true, main: 'ATK',
    hp: 0.90, atk: 1.20, def: 0.65, mag: 0.35, res: 0.80, spd: 14, range: 1, move: 1.2,
    desc: '빠르게 파고들어 급소를 노린다.'
  },
  mage: {
    id: 'mage', name: '마법사', role: 'magic', combat: true, main: 'MAG',
    hp: 0.85, atk: 0.80, def: 0.60, mag: 1.35, res: 1.10, spd: 2, range: 3, move: 0.9,
    desc: '씨앗을 피워 광역 마법을 쏟는다. 훈련소가 아닌 연구실에서 성장한다.'
  },
  priest: {
    id: 'priest', name: '사제', role: 'healer', combat: true, main: 'MAG',
    hp: 0.90, atk: 0.65, def: 0.75, mag: 1.15, res: 1.30, spd: 4, range: 3, move: 0.9,
    desc: '믿음의 개화로 아군을 살린다. 전투당 1회 부활.'
  },
  carpenter: {
    id: 'carpenter', name: '목수', role: 'work', combat: false, main: 'DEF', facility: 'build',
    hp: 1.0, atk: 0.7, def: 0.9, mag: 0.2, res: 0.6, spd: 4, range: 1, move: 1.0,
    desc: '건설 시간을 줄인다.'
  },
  cook: {
    id: 'cook', name: '요리사', role: 'work', combat: false, main: 'MAG', facility: 'mess',
    hp: 1.0, atk: 0.6, def: 0.7, mag: 0.7, res: 0.8, spd: 4, range: 1, move: 1.0,
    desc: '식당 버프 등급을 올린다.'
  },
  smith: {
    id: 'smith', name: '대장장이', role: 'work', combat: false, main: 'DEF', facility: 'forge',
    hp: 1.0, atk: 0.8, def: 1.0, mag: 0.2, res: 0.6, spd: 3, range: 1, move: 1.0,
    desc: '장비 제작과 강화를 맡는다.'
  },
  instructor: {
    id: 'instructor', name: '교관', role: 'work', combat: false, main: 'DEF', facility: 'training',
    hp: 1.0, atk: 0.7, def: 0.9, mag: 0.3, res: 0.7, spd: 4, range: 1, move: 1.0,
    desc: '훈련소 EXP를 올린다.'
  },
  gatherer: {
    id: 'gatherer', name: '채집가', role: 'work', combat: false, main: 'SPD', facility: 'gather',
    hp: 1.0, atk: 0.6, def: 0.7, mag: 0.2, res: 0.6, spd: 8, range: 1, move: 1.0,
    desc: '재료 수급을 올린다.'
  }
};

export const JOB_LIST = ['warrior', 'knight', 'archer', 'rogue', 'mage', 'priest', 'carpenter', 'cook', 'smith', 'instructor', 'gatherer'];
