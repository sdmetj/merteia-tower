// 모든 수치의 단일 출처. 밸런스는 이 파일만 고친다. (data: 함수 금지)
export const DATA_VERSION = '2026-12-06.v4.2';
export const SAVE_SCHEMA = 3;
export const SAVE_KEY = 'merteia.v3.save';

export const STAR_NAME = ['', '★1', '★2', '★3', '★4', '★5', '★6', '★7'];
// 태생 성급 = 출발선. 기저 BP.
export const BASE_BP = [0, 100, 118, 140, 166, 197, 234, 280];
// 재능 = 도달점·기울기. EX는 테레헨 전용.
export const TALENT = {
  EX: { grade: 'EX', coef: 1.75, score: 1.6, slots: 2, ascend: 0, tau: -0.06, name: '이변' },
  S: { grade: 'S', coef: 1.32, score: 1.0, slots: 1, ascend: 0.15, tau: -0.04, name: '천재' },
  A: { grade: 'A', coef: 1.18, score: 0.5, slots: 1, ascend: 0.05, tau: -0.02, name: '인재' },
  B: { grade: 'B', coef: 1.05, score: 0, slots: 0, ascend: 0, tau: 0, name: '평범' },
  C: { grade: 'C', coef: 0.95, score: -0.5, slots: 0, ascend: -0.05, tau: 0.02, name: '평범 이하' },
  D: { grade: 'D', coef: 0.85, score: -1.0, slots: -1, ascend: -0.10, tau: 0.04, name: '둔재' }
};
export const TALENT_GRADES = ['S', 'A', 'B', 'C', 'D'];
// 성급별 재능 분포 (가중치)
export const TALENT_DIST = {
  1: { S: 3, A: 10, B: 27, C: 35, D: 25 },
  2: { S: 4, A: 12, B: 28, C: 34, D: 22 },
  3: { S: 6, A: 15, B: 29, C: 31, D: 19 },
  4: { S: 9, A: 18, B: 30, C: 28, D: 15 },
  5: { S: 12, A: 22, B: 30, C: 24, D: 12 }
};

// 현재 성급별 레벨 상한 (태생과 무관 — 승급으로 열린다)
export const STAR_CAP = [0, 20, 30, 40, 50, 60, 80, 100];

// 승급: 현재 성급 → 다음. {stone, gold}
export const ASCEND_COST = {
  1: { stone: 1, gold: 260 },
  2: { stone: 2, gold: 700 },
  3: { stone: 3, gold: 1600 },
  4: { stone: 5, gold: 3800 },
  5: { stone: 8, gold: 9000 },
  6: { stone: 12, gold: 22000 }
};
// 4성 이상 승급 실패 → 오염 분기
export const ASCEND = { failBase: 0, fail4: 0.18, fail5: 0.25, fail6: 0.32, contamination: 40, taintAt: 100 };

// 합성제단 — 강화 합성(베이스 + 재료 1~3) / 조합 합성(같은 성급 3~4 → 상위 성급 1)
// ★5 이상·부대 편성 중·서브마스터는 재료로 쓰지 않는다(실수 방지).
export const SYNTH = {
  matStarMax: 4,
  boost: {
    minMats: 1, maxMats: 3,
    goldPerMat: 120,
    fearPerMat: 2,
    expBase: 60, expPerLevel: 10, expStarMul: 0.4,
    bonusPerStar: 0.02, bonusCap: 0.30,
    inheritBase: 0.20, inheritPerStar: 0.05
  },
  combine: {
    need: { 1: 3, 2: 3, 3: 4, 4: 4 },
    gold: { 1: 300, 2: 600, 3: 1200, 4: 2400 },
    fearPerMat: 1
  }
};

export const CP_W = { hp: 0.22, atk: 4.2, def: 3.4, mag: 3.2, res: 3.0, spd: 1.0 };

// 소환 — 재화 희소화. 10연차가 사건이 되도록.
export const SUMMON = {
  single: 100,
  ten: 900,
  poolStar: [1, 2, 3, 4, 5],
  rate: { 1: 54.8, 2: 33, 3: 10, 4: 2, 5: 0.2 },
  guaranteeTen: 3
};

// 전투·실패 3단
export const BATTLE = { maxAp: 3, tick: 0.6, rounds: 12 };
export const FAIL = {
  strict: { name: '엄격', death: 0.25, retreat: 0.15, reward: 1.15, awak: 0.9 },
  balanced: { name: '균형', death: 0.08, retreat: 0.35, reward: 1.0, awak: 1.0 },
  loose: { name: '방임', death: 0.20, retreat: 0.05, reward: 0.9, awak: 1.3 }
};
export const RETREAT_HP = 0.25;
export const INJURY_DAYS = 3;

// 마력(개입 자원)
export const INTERFERENCE = {
  max: 100, start: 100, regenPerMin: 6,
  supply: { id: 'supply', name: '응급 보급', cost: 25, uses: 2, desc: '대상 1명의 HP를 25% 회복합니다' },
  cheer: { id: 'cheer', name: '사기 진작', cost: 20, uses: 2, desc: '10초 동안 부대 공격 +15%' },
  rally: { id: 'rally', name: '집결', cost: 15, uses: 3, desc: '물러난 영웅과 후열을 전열로 되돌립니다' },
  retreat: { id: 'retreat', name: '강제 후퇴', cost: 30, uses: 1, desc: '부대를 불러들입니다. 사망은 없습니다' },
  reroute: { id: 'reroute', name: '경로 변경', cost: 10, uses: 3, desc: '지도에서 고른 지점으로 경로를 바꿉니다' },
  priority: { id: 'priority', name: '목표 변경', cost: 15, uses: 2, desc: '주 목표와 보조 목표의 우선순위를 바꿉니다' }
};

// 상영 기조
export const SCREENING = {
  full: { id: 'full', name: '전면 상영', desc: '전원에게 보여줍니다. 학습 효과는 크지만 공포와 불만도 함께 커집니다.', learn: 1, fear: 14, care: -7, fairness: 0 },
  selective: { id: 'selective', name: '선별 상영', desc: '적성과 직책이 맞는 자에게만 보여줍니다. 권장 기본값.', learn: 1, fear: 9, care: -3, fairness: -4 },
  restrained: { id: 'restrained', name: '절제 상영', desc: '공포가 높은 자와 신참은 빼고 보여줍니다. 학습 −30%.', learn: 0.7, fear: 4, care: 2, fairness: 0 },
  archive: { id: 'archive', name: '보관 전용', desc: '자동 상영은 없습니다. 마스터가 직접 꺼냅니다.', learn: 0, fear: 0, care: 0, fairness: 0 }
};

export const QUEST_NAME = {
  exterminate: '섬멸', capture: '거점 점령', escort: '호위', recon: '정찰', survive: '생존', retrieve: '회수'
};
export const TERRAIN = {
  plain: { id: 'plain', name: '평지', place: '초원', move: 1.0, desc: '특별한 효과가 없습니다' },
  canal: { id: 'canal', name: '수로', place: '물길', move: 1.4, desc: '이동 −30% · 마법 피해 +10%' },
  highland: { id: 'highland', name: '고지', place: '언덕', move: 1.2, desc: '원거리 사거리 +1' },
  narrow: { id: 'narrow', name: '좁은 길', place: '좁은 갈림길', move: 1.1, desc: '한 부대만 교전' },
  mist: { id: 'mist', name: '독안개', place: '안개 지대', move: 1.15, desc: '10초마다 HP −2%' },
  ruin: { id: 'ruin', name: '폐허', place: '무너진 폐허', move: 1.05, desc: '은신 가능 · 기습 +15%' },
  shrine: { id: 'shrine', name: '성소', place: '성소', move: 1.0, desc: '1회 HP 30% 회복' }
};
export const NODE_NAME = {
  start: '출발', goal: '목표', patrol: '적 순찰', capture: '거점', supply: '보급',
  trap: '위험', hide: '은신처', ruin: '폐허', shrine: '성소', recon: '조사 지점'
};

// 사회·정치
export const SOCIETY = {
  factionAt: 7,
  eventEveryMin: 22,
  duelDeath: 0.04,
  lynchDeath: 0.03,
  purgeFear: 12,
  purgeTrust: -8,
  mourningDays: 3,
  purgeMourningDays: 5
};

// 재생석
export const VISION = {
  cap: 12,
  kinds: {
    relic: { id: 'relic', name: '유품석', fear: 14, resolve: 8, insight: 1, care: -7 },
    guide: { id: 'guide', name: '공략석', fear: 2, resolve: 5, insight: 1, care: 1 },
    revelation: { id: 'revelation', name: '계시석', fear: 6, resolve: 12, insight: 1, contamination: 5 },
    truth: { id: 'truth', name: '진본 계시석', fear: 18, resolve: 6, insight: 2, contamination: 30, care: -3 },
    external: { id: 'external', name: '외부석', fear: 8, resolve: 10, insight: 1, fairness: -2 },
    fake: { id: 'fake', name: '조작석', fear: 6, resolve: 0, insight: 1, contamination: 8 }
  }
};

// 테레헨 — 비밀 개화 1성 EX
export const TEREHEN = {
  id: 'h_061',
  secretItem: 'it_hilts',
  awakenTrust: 20,
  awakenResolve: 20,
  title: '십자가의 백안',
  skill: 'sk_bloom'
};

// 층별 예산(설계 §7.4). 1~20층 손 설계.
export const FLOOR_BUDGET = [0, 400, 520, 700, 850, 1000, 1250, 1450, 1700, 1950, 2250, 2700, 3100, 3500, 4000, 4500, 5100, 5800, 6500, 7300, 8200];

// 하루·오프라인
export const OFFLINE = { maxHours: 30 * 24, trainExpPerHour: 3, fatiguePerHour: 4, stonePerHours: 4 };

// 경제
export const ECONOMY = {
  mineCooldownMin: 25,
  mineStoneChance: 1,
  shop: { hilts: 250, stone: 140, potion: 60, promotion: 900 }
};

// 버전
export const BUILD = 'v4.2.0';
