// Phase 1 로스터 60명 (여 39 / 남 21). ★5 4명 = 엘렌·라나·벨로아(여) + 리아노르(남).
// 외형은 베타 임시 대체(assets/chars, assets/chibi의 art 키). 정식 도트가 나오면 data/placeholder.js만 교체한다.
export const ROSTER = [
  // ★5
  { id: 'h_001', name: '엘렌', star: 5, job: 'warrior', element: 'light', horn: 'outer', origin: 'demon', persona: ['fierce', 'loyal'], skillIds: ['sk_execute', 'sk_slash'], art: 'astrea', title: '한 자루의 검' },
  { id: 'h_002', name: '라나', star: 5, job: 'warrior', element: 'fire', horn: 'left', hornCut: 'right', origin: 'demon', persona: ['proud', 'stubborn'], skillIds: ['sk_duel', 'sk_backstab'], art: 'kaya', title: '값을 매기는 자', look: '적색 단발 · 왼뿔 + 잘린 오른뿔' },
  { id: 'h_003', name: '벨로아', star: 5, job: 'knight', element: 'light', horn: 'pair', origin: 'tiasel', persona: ['kind', 'oath'], skillIds: ['sk_holy', 'sk_taunt'], art: 'n13', title: '백금의 성역' },
  { id: 'h_004', name: '리아노르', star: 5, job: 'archer', element: 'wind', horn: 'right', origin: 'tiasel', persona: ['calm', 'calculating'], skillIds: ['sk_pierce', 'sk_multishot'], art: 'ria', title: '백은의 눈' },
  // ★4
  { id: 'h_005', name: '세리안', star: 4, job: 'knight', element: 'earth', horn: 'pair', origin: 'tiasel', persona: ['stubborn', 'loyal'], skillIds: ['sk_bulwark', 'sk_taunt'], art: 'lize', title: '폐허의 파수꾼' },
  { id: 'h_006', name: '아델하이트', star: 4, job: 'mage', element: 'water', horn: 'right', origin: 'arcadia', persona: ['calm', 'cunning'], skillIds: ['sk_frost', 'sk_meteor'], art: 'n39', title: '푸른 탐구자' },
  { id: 'h_007', name: '카린', star: 4, job: 'priest', element: 'light', horn: 'pair', origin: 'church', persona: ['kind', 'loyal'], skillIds: ['sk_heal', 'sk_bless'], art: 'n60', title: '믿음의 개화' },
  { id: 'h_008', name: '미레아', star: 4, job: 'rogue', element: 'dark', horn: 'left', origin: 'via', persona: ['cunning', 'cheerful'], skillIds: ['sk_backstab', 'sk_poison'], art: 'n43', title: '은빛매의 눈' },
  { id: 'h_009', name: '이슬비', star: 4, job: 'mage', element: 'wind', horn: 'right', origin: 'arcadia', persona: ['calm', 'kind'], skillIds: ['sk_chain', 'sk_frost'], art: 'iseul', title: '바람의 서기' },
  { id: 'h_010', name: '로젠', star: 4, job: 'warrior', element: 'fire', horn: 'left', origin: 'via', persona: ['fierce', 'mad'], skillIds: ['sk_whirl', 'sk_quake'], art: 'rosetta', title: '붉은 낙인' },
  { id: 'h_011', name: '발렌', star: 4, job: 'knight', element: 'earth', horn: 'pair', origin: 'tiasel', persona: ['loyal', 'stubborn'], skillIds: ['sk_guard', 'sk_bulwark'], art: 'rowen', title: '성벽의 방패' },
  { id: 'h_012', name: '도른', star: 4, job: 'warrior', element: 'fire', horn: 'left', origin: 'via', persona: ['fierce', 'proud'], skillIds: ['sk_charge', 'sk_slash'], art: 'ruta', title: '들불의 용병' },
  { id: 'h_013', name: '카이엘', star: 4, job: 'archer', element: 'wind', horn: 'right', origin: 'arcadia', persona: ['calm', 'lazy'], skillIds: ['sk_pierce', 'sk_volley'], art: 'noa', title: '바람을 읽는 자' },
  { id: 'h_014', name: '세드릭', star: 4, job: 'mage', element: 'dark', horn: 'right', origin: 'demon', persona: ['cunning', 'calm'], skillIds: ['sk_fireball', 'sk_meteor'], art: 'n41', title: '검은 씨앗' },
  // ★3
  { id: 'h_015', name: '아린', star: 3, job: 'archer', element: 'wind', horn: 'right', origin: 'via', persona: ['cheerful', 'kind'], skillIds: ['sk_multishot'], art: 'arin', title: '바람의 사냥꾼' },
  { id: 'h_016', name: '루나', star: 3, job: 'mage', element: 'water', horn: 'right', origin: 'arcadia', persona: ['calm', 'timid'], skillIds: ['sk_frost'], art: 'luna', title: '호수의 씨앗' },
  { id: 'h_017', name: '벨', star: 3, job: 'cook', element: 'earth', horn: 'none', origin: 'via', persona: ['kind', 'lazy'], skillIds: [], art: 'bell', title: '성역의 부엌' },
  { id: 'h_018', name: '그레타', star: 3, job: 'instructor', element: 'earth', horn: 'pair', origin: 'tiasel', persona: ['stubborn', 'kind'], skillIds: [], art: 'greta', title: '훈련장의 채찍' },
  { id: 'h_019', name: '세라', star: 3, job: 'priest', element: 'light', horn: 'pair', origin: 'church', persona: ['kind', 'oath'], skillIds: ['sk_heal'], art: 'sera', title: '작은 성가' },
  { id: 'h_020', name: '미오', star: 3, job: 'rogue', element: 'wind', horn: 'left', origin: 'via', persona: ['cheerful', 'lazy'], skillIds: ['sk_poison'], art: 'mio', title: '골목의 바람' },
  { id: 'h_021', name: '리제', star: 3, job: 'mage', element: 'fire', horn: 'right', origin: 'arcadia', persona: ['proud', 'fierce'], skillIds: ['sk_fireball'], art: 'n33', title: '불씨의 자존' },
  { id: 'h_022', name: '카나', star: 3, job: 'warrior', element: 'water', horn: 'left', origin: 'demon', persona: ['calm', 'stubborn'], skillIds: ['sk_slash'], art: 'kanna', title: '차가운 검' },
  { id: 'h_023', name: '테오', star: 3, job: 'knight', element: 'earth', horn: 'pair', origin: 'tiasel', persona: ['loyal', 'kind'], skillIds: ['sk_taunt'], art: 'nadia', title: '문을 지키는 자' },
  { id: 'h_024', name: '하네스', star: 3, job: 'mage', element: 'wind', horn: 'right', origin: 'arcadia', persona: ['calm', 'cunning'], skillIds: ['sk_chain'], art: 'n46', title: '번개의 필체' },
  { id: 'h_025', name: '로크', star: 3, job: 'rogue', element: 'dark', horn: 'left', origin: 'via', persona: ['cunning', 'mad'], skillIds: ['sk_backstab'], art: 'n51', title: '그림자 값' },
  { id: 'h_026', name: '에반', star: 3, job: 'smith', element: 'earth', horn: 'pair', origin: 'via', persona: ['loyal', 'lazy'], skillIds: [], art: 'tomi', title: '모루의 맹세' },
  // ★2
  { id: 'h_027', name: '도티', star: 2, job: 'warrior', element: 'fire', horn: 'left', origin: 'via', persona: ['fierce', 'cheerful'], skillIds: ['sk_whirl'], art: 'doti', title: null },
  { id: 'h_028', name: '모카', star: 2, job: 'archer', element: 'earth', horn: 'right', origin: 'via', persona: ['calm', 'kind'], skillIds: ['sk_pierce'], art: 'moka', title: null },
  { id: 'h_029', name: '에우나', star: 2, job: 'priest', element: 'light', horn: 'pair', origin: 'church', persona: ['kind', 'timid'], skillIds: ['sk_heal'], art: 'eunha', title: null },
  { id: 'h_030', name: '히나', star: 2, job: 'gatherer', element: 'water', horn: 'none', origin: 'via', persona: ['cheerful', 'lazy'], skillIds: [], art: 'hina', title: null },
  { id: 'h_031', name: '클로에', star: 2, job: 'mage', element: 'water', horn: 'right', origin: 'arcadia', persona: ['timid', 'calm'], skillIds: ['sk_frost'], art: 'chloe', title: null },
  { id: 'h_032', name: '아리아', star: 2, job: 'cook', element: 'earth', horn: 'none', origin: 'tiasel', persona: ['kind', 'cheerful'], skillIds: [], art: 'aria', title: null },
  { id: 'h_033', name: '노아', star: 2, job: 'rogue', element: 'wind', horn: 'left', origin: 'via', persona: ['calm', 'cunning'], skillIds: ['sk_poison'], art: 'n21', title: null },
  { id: 'h_034', name: '셀린', star: 2, job: 'knight', element: 'earth', horn: 'pair', origin: 'tiasel', persona: ['loyal', 'kind'], skillIds: ['sk_guard'], art: 'n24', title: null },
  { id: 'h_035', name: '나디아', star: 2, job: 'carpenter', element: 'earth', horn: 'none', origin: 'via', persona: ['lazy', 'kind'], skillIds: [], art: 'n18', title: null },
  { id: 'h_036', name: '시온', star: 2, job: 'warrior', element: 'fire', horn: 'left', origin: 'via', persona: ['fierce', 'mad'], skillIds: ['sk_charge'], art: 'n25', title: null },
  { id: 'h_037', name: '렌', star: 2, job: 'archer', element: 'wind', horn: 'right', origin: 'arcadia', persona: ['calm', 'lazy'], skillIds: ['sk_multishot'], art: 'n26', title: null },
  { id: 'h_038', name: '카이', star: 2, job: 'knight', element: 'water', horn: 'pair', origin: 'tiasel', persona: ['stubborn', 'loyal'], skillIds: ['sk_bulwark'], art: 'n55', title: null },
  { id: 'h_039', name: '유진', star: 2, job: 'gatherer', element: 'earth', horn: 'none', origin: 'via', persona: ['lazy', 'cunning'], skillIds: [], art: 'n65', title: null },
  { id: 'h_040', name: '하루', star: 2, job: 'rogue', element: 'dark', horn: 'left', origin: 'demon', persona: ['cunning', 'cheerful'], skillIds: ['sk_backstab'], art: 'n56', title: null },
  { id: 'h_041', name: '벨크', star: 2, job: 'cook', element: 'water', horn: 'none', origin: 'tiasel', persona: ['kind', 'lazy'], skillIds: [], art: 'n06', title: null },
  { id: 'h_042', name: '메이', star: 2, job: 'smith', element: 'fire', horn: 'none', origin: 'via', persona: ['stubborn', 'cheerful'], skillIds: [], art: 'n08', title: null },
  // ★1
  { id: 'h_043', name: '밥순', star: 1, job: 'cook', element: 'earth', horn: 'none', origin: 'via', persona: ['kind', 'lazy'], skillIds: [], art: 'n12', title: null },
  { id: 'h_044', name: '순이', star: 1, job: 'gatherer', element: 'water', horn: 'none', origin: 'tiasel', persona: ['lazy', 'kind'], skillIds: [], art: 'n16', title: null },
  { id: 'h_045', name: '돌쇠', star: 1, job: 'warrior', element: 'earth', horn: 'left', origin: 'via', persona: ['stubborn', 'loyal'], skillIds: ['sk_slash'], art: 'n20', title: null },
  { id: 'h_046', name: '쇠돌', star: 1, job: 'smith', element: 'fire', horn: 'none', origin: 'via', persona: ['loyal', 'lazy'], skillIds: [], art: 'n31', title: null },
  { id: 'h_047', name: '말순', star: 1, job: 'cook', element: 'fire', horn: 'none', origin: 'via', persona: ['cheerful', 'kind'], skillIds: [], art: 'n32', title: null },
  { id: 'h_048', name: '복순', star: 1, job: 'gatherer', element: 'earth', horn: 'none', origin: 'via', persona: ['timid', 'kind'], skillIds: [], art: 'n37', title: null },
  { id: 'h_049', name: '금자', star: 1, job: 'gatherer', element: 'water', horn: 'none', origin: 'via', persona: ['kind', 'timid'], skillIds: [], art: 'n42', title: null },
  { id: 'h_050', name: '금순', star: 1, job: 'cook', element: 'water', horn: 'none', origin: 'tiasel', persona: ['kind', 'timid'], skillIds: [], art: 'n44', title: null },
  { id: 'h_051', name: '영자', star: 1, job: 'archer', element: 'earth', horn: 'right', origin: 'tiasel', persona: ['stubborn', 'kind'], skillIds: ['sk_pierce'], art: 'n47', title: null },
  { id: 'h_052', name: '만복', star: 1, job: 'carpenter', element: 'wind', horn: 'none', origin: 'via', persona: ['lazy', 'cheerful'], skillIds: [], art: 'n48', title: null },
  { id: 'h_053', name: '춘심', star: 1, job: 'priest', element: 'light', horn: 'pair', origin: 'church', persona: ['kind', 'cheerful'], skillIds: ['sk_heal'], art: 'n52', title: null },
  { id: 'h_054', name: '삼돌', star: 1, job: 'warrior', element: 'earth', horn: 'left', origin: 'via', persona: ['loyal', 'stubborn'], skillIds: ['sk_slash'], art: 'n54', title: null },
  { id: 'h_055', name: '옥순', star: 1, job: 'cook', element: 'light', horn: 'none', origin: 'church', persona: ['kind', 'oath'], skillIds: [], art: 'n58', title: null },
  { id: 'h_056', name: '봉순', star: 1, job: 'gatherer', element: 'wind', horn: 'none', origin: 'via', persona: ['lazy', 'calm'], skillIds: [], art: 'n61', title: null },
  { id: 'h_057', name: '미숙', star: 1, job: 'rogue', element: 'dark', horn: 'left', origin: 'via', persona: ['timid', 'lazy'], skillIds: ['sk_backstab'], art: 'n62', title: null },
  { id: 'h_058', name: '학수', star: 1, job: 'warrior', element: 'water', horn: 'left', origin: 'tiasel', persona: ['calm', 'loyal'], skillIds: ['sk_slash'], art: 'n63', title: null },
  { id: 'h_059', name: '순돌', star: 1, job: 'gatherer', element: 'earth', horn: 'none', origin: 'via', persona: ['cheerful', 'lazy'], skillIds: [], art: 'n67', title: null },
  { id: 'h_060', name: '영숙', star: 1, job: 'cook', element: 'light', horn: 'none', origin: 'church', persona: ['kind', 'stubborn'], skillIds: [], art: 'n70', title: null }
];

export const HERO_BY_ID = {};
for (let i = 0; i < ROSTER.length; i++) HERO_BY_ID[ROSTER[i].id] = ROSTER[i];

export const PERSONAS = ['calm', 'fierce', 'timid', 'lazy', 'loyal', 'proud', 'kind', 'cunning', 'mad', 'oath', 'stubborn', 'cheerful'];

export const PERSONA_NAME = {
  calm: '냉정', fierce: '호전', timid: '겁쟁이', lazy: '게으름', loyal: '충성', proud: '오만',
  kind: '상냥', cunning: '계산적', mad: '광기', oath: '의리', stubborn: '완고', cheerful: '낙천'
};

export const ORIGIN_NAME = { tiasel: '신성 타이셀', arcadia: '마도 아르카디아', via: '자유도시 연맹', church: '하이레프티아 교단', demon: '악마족' };
export const HORN_NAME = { pair: '쌍뿔', left: '왼뿔', right: '오른뿔', outer: '외뿔', none: '무뿔' };
export const ELEMENT_NAME = { fire: '화', water: '수', wind: '풍', earth: '지', light: '광', dark: '암' };
