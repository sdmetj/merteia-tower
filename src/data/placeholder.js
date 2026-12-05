// 베타 임시 이미지 매핑 — 이미지 생성 0회. 정식 도트가 나오면 이 파일만 교체한다.
// 출처: 《아스테리아》 /workspace/isekai-village/assets (정식 승인 아트가 아니다).
export const BETA = true;
export const NOTE = '베타 임시 대체 — 아스테리아 에셋. 정식 《던전 슬래셔》 도트로 교체 예정.';

export const ART_BASE = {
  chars: 'assets/chars/',
  chibi: 'assets/chibi/',
  mon: 'assets/mon/',
  build: 'assets/build/',
  unit: 'assets/unit/',
  map: 'assets/map/'
};
export const ART_EXT = '.webp';

// 영웅 art 키 (chars·chibi 공통 파일명)
export const HERO_ARTS = [
  'astrea', 'kaya', 'n13', 'ria', 'lize', 'n39', 'n60', 'n43', 'iseul', 'rosetta',
  'rowen', 'ruta', 'noa', 'n41', 'arin', 'luna', 'bell', 'greta', 'sera', 'mio',
  'n33', 'kanna', 'nadia', 'n46', 'n51', 'tomi', 'doti', 'moka', 'eunha', 'hina',
  'chloe', 'aria', 'n21', 'n24', 'n18', 'n25', 'n26', 'n55', 'n65', 'n56',
  'n06', 'n08', 'n12', 'n16', 'n20', 'n31', 'n32', 'n37', 'n42', 'n44',
  'n47', 'n48', 'n52', 'n54', 'n58', 'n61', 'n62', 'n63', 'n67', 'n70'
];

export const MON_ARTS = ['bat', 'dragon', 'ghost', 'goblin', 'golem', 'imp', 'mushroom', 'serpent', 'skeleton', 'slime', 'spider', 'treant', 'wisp', 'wolf', 'wraith'];
export const UNIT_ARTS = ['enemy_grunt', 'enemy_guard', 'infantry', 'knight'];
export const BUILD_ARTS = ['bakery', 'barracks', 'castle', 'forge', 'guild', 'herbal', 'inn', 'knights', 'magic', 'onsen', 'school', 'wall', 'weaver'];
export const MAP_ARTS = ['map_base', 'continent'];

export const FALLBACK = { hero: 'astrea', mon: 'slime', build: 'castle' };

// 톤 통일용 후처리 1회(채도 −10%, 어두운 오버레이) — 에셋 자체는 수정하지 않는다.
export const TONE = { saturate: 0.9, overlay: 'rgba(10,15,24,0.18)' };
