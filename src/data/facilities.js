// 성역 건물 — 가로 16:9 안의 비율 좌표(%). sprite는 assets/build/{sprite}.webp.
export const FACILITIES = [
  { id: 'tower', name: '탑의 문', icon: '🗼', sprite: 'castle', x: 0.815, y: 0.52, w: 0.17, desc: '층을 고르고 부대를 올립니다.', open: 0 },
  { id: 'summon', name: '소환진', icon: '✦', sprite: 'magic', x: 0.615, y: 0.34, w: 0.115, desc: '이름의 문에서 영웅을 부릅니다.', open: 0 },
  { id: 'lodging', name: '숙소', icon: '🛏', sprite: 'inn', x: 0.135, y: 0.36, w: 0.10, desc: '영웅이 쉬고 말을 섞습니다.', open: 0 },
  { id: 'training', name: '훈련소', icon: '⚔', sprite: 'knights', x: 0.345, y: 0.55, w: 0.105, desc: '훈련과 적성 감정.', open: 0 },
  { id: 'mess', name: '식당', icon: '🍲', sprite: 'bakery', x: 0.485, y: 0.63, w: 0.09, desc: '식사로 피로를 덜어 냅니다.', open: 0 },
  { id: 'forge', name: '대장간', icon: '⚒', sprite: 'forge', x: 0.235, y: 0.68, w: 0.085, desc: '장비 단련과 물약.', open: 0 },
  { id: 'tactics', name: '전술소', icon: '♜', sprite: 'guild', x: 0.705, y: 0.70, w: 0.095, desc: '규율과 부대 지시.', open: 0 },
  { id: 'archive', name: '기록의 방', icon: '▣', sprite: 'school', x: 0.445, y: 0.31, w: 0.09, desc: '재생석을 보관하고 상영합니다.', open: 0 },
  { id: 'altar', name: '합성제단', icon: '☩', sprite: 'wall', x: 0.885, y: 0.33, w: 0.075, desc: '승급·합성·처분.', open: 1 },
  { id: 'mine', name: '광산', icon: '⛏', sprite: 'wall', x: 0.055, y: 0.62, w: 0.07, desc: '재생석을 캐냅니다.', open: 2 },
  { id: 'submaster', name: '서브마스터의 방', icon: '♛', sprite: 'barracks', x: 0.10, y: 0.82, w: 0.085, desc: '대리자와 자치 법.', open: 5 },
  { id: 'memorial', name: '추모비', icon: '✝', sprite: null, x: 0.925, y: 0.82, w: 0.05, desc: '떠난 자들의 이름.', open: 0 }
];

export const FACILITY_BY_ID = {};
for (let i = 0; i < FACILITIES.length; i++) FACILITY_BY_ID[FACILITIES[i].id] = FACILITIES[i];

// 성역 레벨 → 건물 해금은 open(레벨)으로 판단한다.
export const SANCTUM_LV_UP_PER_CLEAR = 0.5;

// 시작 배치(비율 좌표). 배치 모드는 건물을 옮겨 저장한다.
export const START_LAYOUT = {
  tower: { x: 0.815, y: 0.64 }, summon: { x: 0.60, y: 0.50 }, lodging: { x: 0.135, y: 0.57 },
  training: { x: 0.345, y: 0.64 }, mess: { x: 0.485, y: 0.69 }, forge: { x: 0.235, y: 0.73 },
  tactics: { x: 0.705, y: 0.73 }, archive: { x: 0.445, y: 0.47 }, altar: { x: 0.885, y: 0.48 },
  mine: { x: 0.06, y: 0.72 }, submaster: { x: 0.10, y: 0.84 }, memorial: { x: 0.93, y: 0.82 }
};
