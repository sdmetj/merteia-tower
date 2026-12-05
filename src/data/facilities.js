// 시설 카탈로그(13종 + 장식 5종). footprint는 회전 시 w·h를 교환한다.
export const FACILITIES = {
  plaza: { id: 'plaza', name: '광장', w: 6, h: 4, rot: false, pass: true, lvMax: 1, layer: 1, art: 'build/castle', desc: '성역의 입구. 건설 접수와 이동의 중심.', cost: null },
  lodging: { id: 'lodging', name: '숙소', w: 5, h: 4, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/inn', desc: '수용과 층별 서열. 피로를 회복한다.', cost: { gold: 400, mat: { wood: 20, stone: 10 } } },
  training: { id: 'training', name: '훈련소', w: 4, h: 3, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/barracks', desc: '방치 훈련으로 시간당 EXP를 준다.', cost: { gold: 350, mat: { wood: 16, stone: 8 } } },
  mess: { id: 'mess', name: '식당', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/bakery', desc: '식사 버프로 출전 전 공격을 올린다.', cost: { gold: 300, mat: { wood: 12, cloth: 4 } } },
  forge: { id: 'forge', name: '대장간', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/forge', desc: '장비 제작과 강화.', cost: { gold: 380, mat: { stone: 14, ore: 8 } } },
  armory: { id: 'armory', name: '무기고', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 2, art: 'build/knights', desc: '장비 보관과 세트 효과.', cost: { gold: 420, mat: { ore: 12, wood: 10 } } },
  tactics: { id: 'tactics', name: '전술소', w: 3, h: 3, rot: true, pass: false, lvMax: 10, layer: 1, art: 'build/guild', desc: '파티 슬롯과 보스 힌트.', cost: { gold: 500, mat: { wood: 18, stone: 12 } } },
  altar: { id: 'altar', name: '합성제단', w: 2, h: 2, rot: true, pass: false, lvMax: 5, layer: 1, art: 'build/magic', desc: '승급과 합성. 숙소 옆에 두면 불만이 는다.', cost: { gold: 600, mat: { stone: 16, ore: 6 } } },
  research: { id: 'research', name: '연구실', w: 3, h: 2, rot: true, pass: false, lvMax: 10, layer: 2, art: 'build/herbal', desc: '마법사 성장과 마법 전수.', cost: { gold: 460, mat: { herb: 0, cloth: 8, stone: 10 } } },
  alchemy: { id: 'alchemy', name: '연금술실', w: 2, h: 3, rot: true, pass: false, lvMax: 10, layer: 2, art: 'build/herbal', desc: '포션 제작.', cost: { gold: 440, mat: { cloth: 8, ore: 6 } } },
  school: { id: 'school', name: '모집소', w: 3, h: 2, rot: true, pass: false, lvMax: 5, layer: 2, art: 'build/school', desc: '다른 성역의 영웅을 영입한다.', cost: { gold: 900, mat: { wood: 20, stone: 20 } } },
  memorial: { id: 'memorial', name: '추모비', w: 2, h: 1, rot: true, pass: false, lvMax: 1, layer: 1, art: 'build/wall', desc: '사망자의 이름을 새긴다. 사기 상한 +3(전술소 인접).', cost: { gold: 250, mat: { stone: 12 } } },
  fountain: { id: 'fountain', name: '분수대', w: 2, h: 2, rot: true, pass: false, lvMax: 1, layer: 1, art: 'build/onsen', desc: '장식. 식당과 붙이면 사기 +1/일.', cost: { gold: 200, mat: { stone: 10 } } },
  well: { id: 'well', name: '우물', w: 1, h: 1, rot: false, pass: false, lvMax: 1, layer: 1, art: 'build/wall', desc: '장식.', cost: { gold: 120, mat: { stone: 6 } } },
  flower: { id: 'flower', name: '화단', w: 1, h: 2, rot: true, pass: true, lvMax: 1, layer: 1, art: 'build/weaver', desc: '장식. 걸어서 지나갈 수 있다.', cost: { gold: 80, mat: { wood: 4 } } },
  lamp: { id: 'lamp', name: '가로등', w: 1, h: 1, rot: false, pass: false, lvMax: 1, layer: 1, art: 'build/wall', desc: '장식. 밤을 밝힌다.', cost: { gold: 60, mat: { ore: 2 } } },
  banner: { id: 'banner', name: '깃발', w: 1, h: 1, rot: false, pass: false, lvMax: 1, layer: 1, art: 'build/weaver', desc: '장식. 소속을 표시한다.', cost: { gold: 60, mat: { cloth: 4 } } }
};

export const BUILD_ORDER = ['lodging', 'training', 'mess', 'forge', 'tactics', 'altar', 'research', 'armory', 'alchemy', 'school', 'memorial', 'fountain', 'well', 'flower', 'lamp', 'banner'];

// 인접 시너지 — 저장하지 않고 매번 계산한다.
export const SYNERGIES = [
  { id: 'S1', a: 'forge', b: 'armory', label: '제작 동선', value: 0.10, text: '제작 속도 +10%' },
  { id: 'S2', a: 'lodging', b: 'mess', label: '생활 동선', value: 0.10, text: '회복량 +10%' },
  { id: 'S3', a: 'training', b: 'plaza', label: '훈련장 구획', value: 0.08, text: '훈련 EXP +8%' },
  { id: 'S4', a: 'tactics', b: 'memorial', label: '왜 싸우는가', value: 3, text: '사기 상한 +3' },
  { id: 'S5', a: 'fountain', b: 'mess', label: '휴식 공간', value: 1, text: '사기 +1/일' },
  { id: 'N1', a: 'altar', b: 'lodging', label: '무례한 이웃', value: -1, text: '합성 슬픔 +1, 불만 ×1.2', negative: true }
];

export const LAYER_NAME = { 1: '1F 광장', 2: '2F 생활·제작', 3: '3F 공격대', 4: '4F 저택' };
export const GRID_W = 16;
export const GRID_H = 10;

// 5층 보스 클리어 직후 자동 배치
export const START_LAYOUT = {
  F1: {
    plaza: { x: 5, y: 3, rot: 0 },
    lodging: { x: 0, y: 0, rot: 0 },
    training: { x: 0, y: 7, rot: 0 },
    mess: { x: 6, y: 8, rot: 0 },
    forge: { x: 13, y: 1, rot: 0 },
    memorial: { x: 10, y: 1, rot: 0 },
    fountain: { x: 13, y: 6, rot: 0 }
  },
  decor: [{ id: 'lamp', x: 4, y: 5, rot: 0 }, { id: 'lamp', x: 11, y: 8, rot: 0 }]
};

export const LAYER_UNLOCK = { 1: 0, 2: 15, 3: 35, 4: 55 };
