// 직업 12종 — 6계열 × 2. 값은 계수이며 스탯은 engine/calc.js가 계산한다.
// family: sword·bow·magic·heal·command·craft / row: front·back / ap·pp: 행동력·반응력
export const JOBS = {
  swordsman: {
    id: 'swordsman', name: '검사', family: 'sword', role: '근접 딜러', row: 'front', main: 'atk',
    hp: 1.10, atk: 1.20, def: 0.90, mag: 0.30, res: 0.80, spd: 4, range: 1,
    ap: 3, pp: 2, title: '전열에서 적을 베는 근접 딜러',
    desc: '연격·참격·결투 선언으로 전열을 밀어냅니다.'
  },
  guardian: {
    id: 'guardian', name: '수호자', family: 'sword', role: '탱커', row: 'front', main: 'def',
    hp: 1.38, atk: 0.85, def: 1.38, mag: 0.30, res: 1.00, spd: -2, range: 1,
    ap: 2, pp: 3, title: '방벽과 도발로 후열을 지킵니다',
    desc: '도발·방벽·엄호로 후열이 맞기 전에 앞을 막습니다.'
  },
  archer: {
    id: 'archer', name: '궁수', family: 'bow', role: '원거리 딜러', row: 'back', main: 'atk',
    hp: 0.95, atk: 1.16, def: 0.72, mag: 0.35, res: 0.85, spd: 10, range: 4,
    ap: 3, pp: 2, title: '멀리서 후열을 노리는 사수',
    desc: '관통 사격과 다중 사격으로 적 후열을 먼저 끊습니다.'
  },
  hunter: {
    id: 'hunter', name: '사냥꾼', family: 'bow', role: '기동 저격', row: 'back', main: 'atk',
    hp: 0.90, atk: 1.22, def: 0.68, mag: 0.35, res: 0.80, spd: 16, range: 3,
    ap: 3, pp: 1, title: '빠르게 파고들어 급소를 노립니다',
    desc: '급소·추적·은신으로 측면과 도망자를 쫓습니다.'
  },
  sorcerer: {
    id: 'sorcerer', name: '술사', family: 'magic', role: '광역 마법', row: 'back', main: 'mag',
    hp: 0.85, atk: 0.45, def: 0.60, mag: 1.38, res: 1.05, spd: 2, range: 3,
    ap: 3, pp: 1, title: '원소를 다루는 광역 술사',
    desc: '화염·빙결·연쇄로 밀집한 적을 태웁니다.'
  },
  hexer: {
    id: 'hexer', name: '주술사', family: 'magic', role: '약화·저주', row: 'back', main: 'mag',
    hp: 0.90, atk: 0.45, def: 0.65, mag: 1.22, res: 1.15, spd: 4, range: 3,
    ap: 2, pp: 2, title: '쇠약과 독으로 적을 무너뜨립니다',
    desc: '쇠약·독안개·봉인으로 적의 판단을 흐립니다.'
  },
  priest: {
    id: 'priest', name: '사제', family: 'heal', role: '회복', row: 'back', main: 'mag',
    hp: 0.92, atk: 0.42, def: 0.75, mag: 1.18, res: 1.28, spd: 5, range: 3,
    ap: 3, pp: 2, title: '믿음으로 아군을 세웁니다',
    desc: '치유·축복·정화로 쓰러지기 전에 살립니다.'
  },
  cleric: {
    id: 'cleric', name: '성직자', family: 'heal', role: '부활·정화', row: 'back', main: 'mag',
    hp: 0.98, atk: 0.45, def: 0.82, mag: 1.10, res: 1.32, spd: 2, range: 3,
    ap: 2, pp: 3, title: '한 번은 죽음을 되돌립니다',
    desc: '부활·성역·해독. 전투마다 한 번, 쓰러진 자를 일으킵니다.'
  },
  knight: {
    id: 'knight', name: '기사', family: 'command', role: '부대장·엄호', row: 'front', main: 'def',
    hp: 1.25, atk: 0.92, def: 1.25, mag: 0.40, res: 1.00, spd: 1, range: 1,
    ap: 2, pp: 3, title: '부대를 묶고 진형을 만듭니다',
    desc: '진형·집결·방패벽. 부대장으로 앉히면 지도 판단이 좋아집니다.'
  },
  rider: {
    id: 'rider', name: '기수', family: 'command', role: '돌격·재배치', row: 'front', main: 'atk',
    hp: 1.08, atk: 1.12, def: 0.88, mag: 0.30, res: 0.80, spd: 12, range: 1,
    ap: 3, pp: 2, title: '돌격으로 판을 뒤집습니다',
    desc: '돌격·측면 이동·추격으로 먼저 붙어 순서를 뺏습니다.'
  },
  smith: {
    id: 'smith', name: '대장장이', family: 'craft', role: '장비·수리', row: 'front', main: 'atk',
    hp: 1.05, atk: 1.00, def: 1.00, mag: 0.40, res: 0.80, spd: 2, range: 1,
    ap: 2, pp: 1, title: '무기를 고치고 화염병을 던집니다',
    desc: '무기 강화·수리·화염병으로 전투를 돕고, 시설 산출도 맡습니다.'
  },
  cook: {
    id: 'cook', name: '요리사', family: 'craft', role: '비전투(식사)', row: 'back', main: 'mag',
    hp: 1.00, atk: 0.55, def: 0.80, mag: 0.60, res: 0.90, spd: 4, range: 3,
    ap: 1, pp: 1, title: '성역의 부엌을 지킵니다',
    desc: '식사 버프와 비상식량으로 대기실을 먹입니다.'
  }
};

export const JOB_LIST = ['swordsman', 'guardian', 'archer', 'hunter', 'sorcerer', 'hexer', 'priest', 'cleric', 'knight', 'rider', 'smith', 'cook'];

export const FAMILY_NAME = { sword: '검', bow: '궁', magic: '마법', heal: '치유', command: '지휘', craft: '생산' };
export const FAMILY_JOBS = {
  sword: ['swordsman', 'guardian'],
  bow: ['archer', 'hunter'],
  magic: ['sorcerer', 'hexer'],
  heal: ['priest', 'cleric'],
  command: ['knight', 'rider'],
  craft: ['smith', 'cook']
};
export const LEGACY_JOB = {
  warrior: 'swordsman', knight: 'guardian', archer: 'archer', rogue: 'hunter', mage: 'sorcerer',
  priest: 'priest', cook: 'cook', smith: 'smith', carpenter: 'smith', gatherer: 'hunter', instructor: 'knight'
};
