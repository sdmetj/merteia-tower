// 시설 카탈로그 — 세로 성역(10×16). 특수 시설(탑의 문·소환진)은 건설 대상이 아니다.
export const FACILITIES = {
  gate: { id: 'gate', name: '탑의 문', w: 3, h: 3, rot: false, pass: false, lvMax: 1, layer: 1, art: null, special: 'dungeon', desc: '백층의 탑으로 통하는 차원문. 층을 고르고 출정한다.', cost: null },
  summon: { id: 'summon', name: '소환진', w: 3, h: 3, rot: false, pass: true, lvMax: 1, layer: 1, art: null, special: 'summon', desc: '이름을 부르는 마법진. 같은 이름은 두 번 불려오지 않는다.', cost: null },
  plaza: { id: 'plaza', name: '광장', w: 4, h: 4, rot: false, pass: true, lvMax: 1, layer: 1, art: 'build/castle', desc: '성역의 중심. 영웅들이 여기서 만나고 대련한다.', cost: null },
  lodging: { id: 'lodging', name: '숙소', w: 4, h: 4, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/inn', desc: '수용과 층별 서열. 피로를 회복한다.', cost: { gold: 400, mat: { wood: 20, stone: 10 } } },
  training: { id: 'training', name: '훈련소', w: 3, h: 3, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/barracks', desc: '방치 훈련으로 시간당 EXP를 준다. 자율 대련이 활발해진다.', cost: { gold: 350, mat: { wood: 16, stone: 8 } } },
  mess: { id: 'mess', name: '식당', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/bakery', desc: '식사 버프로 출전 전 공격을 올린다. 갈등을 눌러준다.', cost: { gold: 300, mat: { wood: 12, cloth: 4 } } },
  forge: { id: 'forge', name: '대장간', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/forge', desc: '장비 제작과 강화. 영웅의 잠재력을 단련한다.', cost: { gold: 380, mat: { stone: 14, ore: 8 } } },
  tactics: { id: 'tactics', name: '전술소', w: 3, h: 3, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/guild', desc: '파티 슬롯과 보스 힌트. 성역의 규율을 정한다.', cost: { gold: 500, mat: { wood: 18, stone: 12 } } },
  altar: { id: 'altar', name: '합성제단', w: 2, h: 2, rot: true, pass: false, lvMax: 5, layer: 1, art: 'build/magic', desc: '승급과 합성. 숙소 옆에 두면 불만이 는다.', cost: { gold: 600, mat: { stone: 16, ore: 6 } } },
  research: { id: 'research', name: '연구실', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 2, art: 'build/herbal', desc: '마법사 성장과 마법 전수.', cost: { gold: 460, mat: { cloth: 8, stone: 10 } } },
  armory: { id: 'armory', name: '무기고', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 2, art: 'build/knights', desc: '장비 보관과 세트 효과.', cost: { gold: 420, mat: { ore: 12, wood: 10 } } },
  alchemy: { id: 'alchemy', name: '연금술실', w: 2, h: 3, rot: true, pass: false, lvMax: 10, layer: 2, art: 'build/herbal', desc: '포션 제작.', cost: { gold: 440, mat: { cloth: 8, ore: 6 } } },
  school: { id: 'school', name: '모집소', w: 3, h: 2, rot: true, pass: false, lvMax: 5, layer: 2, art: 'build/school', desc: '다른 성역의 영웅을 영입한다.', cost: { gold: 900, mat: { wood: 20, stone: 20 } } },
  memorial: { id: 'memorial', name: '추모비', w: 2, h: 1, rot: true, pass: false, lvMax: 1, layer: 1, art: 'build/wall', desc: '사망자의 이름을 새긴다. 사기 상한 +3(전술소 인접).', cost: { gold: 250, mat: { stone: 12 } } },
  fountain: { id: 'fountain', name: '분수대', w: 2, h: 2, rot: true, pass: false, lvMax: 1, layer: 1, art: 'build/onsen', desc: '장식. 식당과 붙이면 사기 +1/일.', cost: { gold: 200, mat: { stone: 10 } } },
  well: { id: 'well', name: '우물', w: 1, h: 1, rot: false, pass: false, lvMax: 1, layer: 1, art: 'build/wall', desc: '장식.', cost: { gold: 120, mat: { stone: 6 } } },
  flower: { id: 'flower', name: '화단', w: 1, h: 2, rot: true, pass: true, lvMax: 1, layer: 1, art: 'build/weaver', desc: '장식. 걸어서 지나갈 수 있다.', cost: { gold: 80, mat: { wood: 4 } } },
  lamp: { id: 'lamp', name: '가로등', w: 1, h: 1, rot: false, pass: false, lvMax: 1, layer: 1, art: 'build/wall', desc: '장식. 밤을 밝힌다.', cost: { gold: 60, mat: { ore: 2 } } },
  banner: { id: 'banner', name: '깃발', w: 1, h: 1, rot: false, pass: false, lvMax: 1, layer: 1, art: 'build/weaver', desc: '장식. 소속을 표시한다.', cost: { gold: 60, mat: { cloth: 4 } } }
};

// 하단 건설 드로어 순서 — 특수 시설은 제외한다.
export const BUILD_ORDER = ['lodging', 'training', 'mess', 'forge', 'tactics', 'altar', 'memorial', 'fountain', 'well', 'flower', 'lamp', 'banner', 'armory', 'research', 'alchemy', 'school'];

// 인접 시너지 — 저장하지 않고 매번 계산한다.
export const SYNERGIES = [
  { id: 'S1', a: 'forge', b: 'armory', label: '제작 동선', value: 0.10, text: '제작 속도 +10%' },
  { id: 'S2', a: 'lodging', b: 'mess', label: '생활 동선', value: 0.10, text: '회복량 +10%' },
  { id: 'S3', a: 'training', b: 'plaza', label: '훈련장 구획', value: 0.08, text: '훈련 EXP +8%' },
  { id: 'S4', a: 'tactics', b: 'memorial', label: '왜 싸우는가', value: 3, text: '사기 상한 +3' },
  { id: 'S5', a: 'fountain', b: 'mess', label: '휴식 공간', value: 1, text: '사기 +1/일' },
  { id: 'N1', a: 'altar', b: 'lodging', label: '무례한 이웃', value: -1, text: '합성 슬픔 +1, 불만 ×1.2', negative: true }
];

export const LAYER_NAME = { 1: '1F 성역', 2: '2F 생활·제작', 3: '3F 공격대', 4: '4F 저택' };
export const GRID_W = 10;
export const GRID_H = 16;

// 시작 성역 — 세로 화면에 맞춘 배치. 탑의 문(위)에서 소환진(아래)까지.
export const START_LAYOUT = {
  F1: {
    gate: { x: 3, y: 0, rot: 0 },
    lodging: { x: 0, y: 3, rot: 0 },
    mess: { x: 6, y: 4, rot: 0 },
    forge: { x: 6, y: 6, rot: 0 },
    altar: { x: 0, y: 7, rot: 0 },
    plaza: { x: 3, y: 8, rot: 0 },
    memorial: { x: 7, y: 9, rot: 0 },
    tactics: { x: 7, y: 10, rot: 0 },
    training: { x: 0, y: 10, rot: 0 },
    fountain: { x: 0, y: 13, rot: 0 },
    summon: { x: 3, y: 13, rot: 0 }
  },
  decor: [
    { id: 'lamp', x: 9, y: 0, rot: 0 },
    { id: 'banner', x: 0, y: 0, rot: 0 },
    { id: 'flower', x: 9, y: 3, rot: 0 },
    { id: 'lamp', x: 9, y: 6, rot: 0 },
    { id: 'flower', x: 9, y: 12, rot: 0 },
    { id: 'lamp', x: 6, y: 15, rot: 0 },
    { id: 'well', x: 9, y: 15, rot: 0 },
    { id: 'banner', x: 0, y: 15, rot: 0 }
  ]
};

export const LAYER_UNLOCK = { 1: 0, 2: 15, 3: 35, 4: 55 };
