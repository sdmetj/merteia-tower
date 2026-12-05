// 모든 수치의 단일 출처. 밸런스는 이 파일만 고친다.
export const DATA_VERSION = '2026-12-05.1';
export const SAVE_SCHEMA = 1;

export const STAR_MULT = [0, 1.00, 1.35, 1.80, 2.30, 3.00, 4.00, 5.60];
export const STAR_CAP = [0, 10, 20, 30, 40, 60, 99, 150];
export const STAR_NAME = ['', '★1', '★2', '★3', '★4', '★5', '★6', '★7'];

// 승급: 현재 성급 → 다음. {stone, gold}
export const ASCEND_COST = {
  1: { stone: 10, gold: 500 },
  2: { stone: 25, gold: 1500 },
  3: { stone: 60, gold: 5000 },
  4: { stone: 140, gold: 15000 },
  5: { stone: 320, gold: 40000 },
  6: { stone: 700, gold: 120000 }
};

export const CP_W = { hp: 0.2, atk: 4, def: 3, mag: 3, res: 3, spd: 1 };

// 층별 요구 CP (1~100)
export const FLOOR_REQ = [700, 1000, 1350, 1700, 2000, 2300, 2600, 2900, 3200, 3500, 3800, 4100, 4400, 4700, 5000, 5400, 5800, 6200, 6600, 7000, 7500, 8000, 8500, 9000, 9500, 10200, 10900, 11600, 12300, 13000, 13900, 14800, 15700, 16600, 17500, 18600, 19700, 20800, 21900, 23000, 24400, 25800, 27200, 28600, 30000, 31600, 33200, 34800, 36400, 38000, 40000, 42000, 44000, 46000, 48000, 50400, 52800, 55200, 57600, 60000, 63000, 66000, 69000, 72000, 75000, 78400, 81800, 85200, 88600, 92000, 96000, 100000, 104000, 108000, 112000, 116600, 121200, 125800, 130400, 135000, 140400, 145800, 151200, 156600, 162000, 168600, 175200, 181800, 188400, 195000, 203000, 211000, 219000, 227000, 235000, 244000, 253000, 262000, 271000, 280000];

// 소환
export const SUMMON = {
  free: { name: '뫼비우스 서먼', cost: 100, cost10: 900, pool: [1, 2, 3], rate: { 1: 55, 2: 33, 3: 12 } },
  premium: { name: '이름의 문', cost: 300, cost10: 2700, pool: [3, 4, 5], rate: { 3: 74.5, 4: 22, 5: 3.5 }, pity: 60 }
};

// 합성
export const FUSION = {
  expCarry: [0, 0.30, 0.45, 0.60, 0.75],
  potCarry: 0.005,
  potMax: 0.15,
  skillChance: 0.40,
  moraleCost: 5,
  partyMoraleCost: 10,
  griefPer: 1
};

// 간섭력
export const INTERFERENCE = {
  max: 100, start: 30, regenPerSec: 1.2,
  heal: { id: 'heal', name: '응급 보급', cost: 25, uses: 2, desc: '대상 1명 HP 25% 회복' },
  morale: { id: 'morale', name: '사기 진작', cost: 20, uses: 2, desc: '파티 공격·이속 +15%, 10초' },
  rally: { id: 'rally', name: '집결 핀', cost: 15, uses: 3, desc: '아군 집결, 사거리 +1' },
  retreat: { id: 'retreat', name: '강제 후퇴', cost: 30, uses: 1, desc: '패배 처리, 사망 없음' }
};

export const STANCES = {
  charge: { id: 'charge', name: '전면 돌격', atk: 1.20, spd: 1.15, def: 0.85, dmgTaken: 1.0, desc: '공격 +20%, 방어 −15%' },
  hold: { id: 'hold', name: '거점 수비', atk: 1.0, spd: 0.75, def: 1.25, dmgTaken: 0.90, desc: '방어 +25%, 받는 피해 −10%' },
  focus: { id: 'focus', name: '보스 집중', atk: 1.10, spd: 1.0, def: 1.0, dmgTaken: 1.0, desc: '보스를 우선 노린다' },
  objective: { id: 'objective', name: '오브젝트 우선', atk: 0.85, spd: 1.10, def: 1.0, dmgTaken: 1.0, desc: '목표를 먼저 처리한다' },
  retreat: { id: 'retreat', name: '긴급 후퇴', atk: 0.0, spd: 1.0, def: 1.0, dmgTaken: 0.70, desc: '8초 무방비, 받는 피해 −30%' }
};

export const ELEMENT_CHART = {
  fire: { wind: 1.2, water: 0.85, fire: 0.85, earth: 1.0, light: 1.0, dark: 1.0 },
  water: { fire: 1.2, wind: 0.85, water: 0.85, earth: 1.0, light: 1.0, dark: 1.0 },
  wind: { earth: 1.2, fire: 0.85, wind: 0.85, water: 1.0, light: 1.0, dark: 1.0 },
  earth: { water: 1.2, fire: 1.0, wind: 0.85, earth: 0.85, light: 1.0, dark: 1.0 },
  light: { dark: 1.25, light: 0.85, fire: 1.0, water: 1.0, wind: 1.0, earth: 1.0 },
  dark: { light: 1.25, dark: 0.85, fire: 1.0, water: 1.0, wind: 1.0, earth: 1.0 }
};

// 적 스케일(층)
export const ENEMY_SCALE = { hp: 0.24, atk: 0.10, def: 0.08, spd: 0.004 };

// 전투
export const BATTLE = {
  tickMs: 100,
  decisionTicks: 5,
  attackBaseTicks: 18,
  critBase: 0.05,
  critMul: 1.5,
  allyStart: 30
};

// 하루 예산
export const DAILY = { battles: 24, potions: 4, daydungeonTickets: 3 };

// 성장 (EXP 곡선은 engine/calc.js의 expToNext가 계산한다)
export const TRAIN_EXP_PER_HOUR = 6;

// 경제
export const IDLE = { goldPerHour: 18, matPerHour: 2, fragmentPerHour: 6 };

// 요일 던전 — index = JS getDay() (0=일: 전속성, 1=월: 화 … 6=토: 암)
export const DAY_ELEMENT = ['all', 'fire', 'water', 'wind', 'earth', 'light', 'dark'];
export const DAY_STONE = { fire: 6, water: 6, wind: 6, earth: 6, light: 6, dark: 6 };

// 상점 — 4층에서 열린다. 게임 재화만 쓴다(현질 없음).
export const SHOP = {
  items: [
    { id: 'wood', name: '목재', mat: 'wood', buy: 5, sell: 2 },
    { id: 'stone', name: '석재', mat: 'stone', buy: 6, sell: 2 },
    { id: 'ore', name: '광석', mat: 'ore', buy: 20, sell: 8 },
    { id: 'leather', name: '가죽', mat: 'leather', buy: 18, sell: 7 },
    { id: 'cloth', name: '천', mat: 'cloth', buy: 14, sell: 5 },
    { id: 'herb', name: '약초', mat: 'herb', buy: 12, sell: 4 },
    { id: 'grain', name: '곡물', mat: 'grain', food: true, buy: 25, sell: 9 }
  ],
  buyQty: 10,
  sellQty: 10
};
