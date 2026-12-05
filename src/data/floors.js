// 1~20층 손 설계 + 21~100층 템플릿. 층 정의는 불변 데이터.
export const FLOORS = [
  { floor: 1, name: '잿빛 입구', type: 'exterminate', theme: 'ash', enemies: [{ id: 'slime', n: 3 }], timeLimit: 90, boss: null, reward: { gold: 300, frag: 30, mat: { wood: 4 } }, learn: '전열과 후열의 차이' },
  { floor: 2, name: '무너진 담', type: 'exterminate', theme: 'ash', enemies: [{ id: 'slime', n: 4 }, { id: 'goblin', n: 1 }], timeLimit: 90, boss: null, reward: { gold: 350, frag: 60, mat: { wood: 6 } }, learn: '원거리는 후열을 노린다' },
  { floor: 3, name: '젖은 수로', type: 'exterminate', theme: 'ash', enemies: [{ id: 'goblin', n: 5 }], timeLimit: 90, boss: null, reward: { gold: 400, frag: 90, mat: { wood: 10 } }, learn: '좁은 지형에서는 수가 줄어든다' },
  { floor: 4, name: '고블린 둥지', type: 'exterminate', theme: 'ash', enemies: [{ id: 'goblin', n: 5 }, { id: 'mushroom', n: 1 }], timeLimit: 90, boss: null, reward: { gold: 450, frag: 120, mat: { stone: 8 } }, learn: '힐러를 먼저 끊어라' },
  { floor: 5, name: '붉은 달의 생존', type: 'survive', theme: 'ash', enemies: [{ id: 'goblin', n: 3 }], waves: [{ at: 0, list: [{ id: 'goblin', n: 3 }] }, { at: 35, list: [{ id: 'goblin', n: 2 }, { id: 'wolf', n: 1 }] }, { at: 65, list: [{ id: 'wolf', n: 2 }, { id: 'goblin', n: 1 }] }], timeLimit: 90, boss: 'b_05', reward: { gold: 600, frag: 300, shard: 300, mat: { ore: 6 } }, learn: '버티는 것도 싸움이다' },
  { floor: 6, name: '늑대의 길', type: 'exterminate', theme: 'mine', enemies: [{ id: 'wolf', n: 6 }], timeLimit: 90, boss: null, reward: { gold: 520, frag: 180, mat: { leather: 6 } }, learn: '기동력은 도적으로 막는다' },
  { floor: 7, name: '거미줄 회랑', type: 'exterminate', theme: 'mine', enemies: [{ id: 'spider', n: 6 }], timeLimit: 90, boss: null, reward: { gold: 560, frag: 210, mat: { cloth: 8 } }, learn: '상태이상은 회복으로 갚는다' },
  { floor: 8, name: '버려진 병영', type: 'exterminate', theme: 'mine', enemies: [{ id: 'skeleton', n: 6 }, { id: 'grunt', n: 2 }], timeLimit: 100, boss: null, reward: { gold: 600, frag: 240, mat: { ore: 10 } }, learn: '진형을 유지하라' },
  { floor: 9, name: '대형의 그림자', type: 'exterminate', theme: 'mine', enemies: [{ id: 'golem', n: 1 }, { id: 'goblin', n: 4 }], timeLimit: 110, boss: null, reward: { gold: 700, frag: 270, mat: { ore: 14 } }, learn: '큰 적은 어그로로 묶는다' },
  { floor: 10, name: '성문 방어', type: 'defend', theme: 'mine', enemies: [{ id: 'skeleton', n: 3 }, { id: 'blackpriest', n: 1 }], waves: [{ at: 0, list: [{ id: 'skeleton', n: 3 }] }, { at: 25, list: [{ id: 'blackpriest', n: 1 }, { id: 'skeleton', n: 2 }] }, { at: 55, list: [{ id: 'grunt', n: 3 }] }], gateHp: 1500, timeLimit: 120, boss: 'b_10', reward: { gold: 900, frag: 300, shard: 300, stone: { water: 6, earth: 6 }, mat: { stone: 20 } }, learn: '거점 HP와 우선순위' },
  { floor: 11, name: '해골 회랑', type: 'exterminate', theme: 'ruin', enemies: [{ id: 'skeleton', n: 8 }], timeLimit: 110, boss: null, reward: { gold: 800, frag: 330, mat: { ore: 16 } }, learn: '재생하는 적은 불로 마무리한다' },
  { floor: 12, name: '망령의 물길', type: 'exterminate', theme: 'ruin', enemies: [{ id: 'wraith', n: 5 }, { id: 'ghost', n: 2 }], timeLimit: 110, boss: null, reward: { gold: 850, frag: 360, mat: { cloth: 12 } }, learn: '마법 피해에는 저항이 답이다' },
  { floor: 13, name: '알집', type: 'exterminate', theme: 'ruin', enemies: [{ id: 'spider', n: 8 }], timeLimit: 110, boss: null, reward: { gold: 900, frag: 390, mat: { leather: 12 } }, learn: '오브젝트를 먼저 깨라' },
  { floor: 14, name: '후열 습격', type: 'exterminate', theme: 'ruin', enemies: [{ id: 'grunt', n: 5 }, { id: 'bat', n: 4 }], timeLimit: 110, boss: null, reward: { gold: 950, frag: 420, mat: { leather: 14 } }, learn: '핀으로 후열을 모아라' },
  { floor: 15, name: '사절 호위', type: 'escort', theme: 'ruin', enemies: [{ id: 'grunt', n: 4 }, { id: 'wolf', n: 3 }], waves: [{ at: 0, list: [{ id: 'grunt', n: 4 }] }, { at: 40, list: [{ id: 'wolf', n: 3 }] }], npcHp: 420, timeLimit: 120, boss: 'b_15', reward: { gold: 1200, frag: 450, shard: 250, mat: { cloth: 16 } }, learn: '이동 경로를 지켜라' },
  { floor: 16, name: '골렘의 문', type: 'exterminate', theme: 'dragon', enemies: [{ id: 'golem', n: 2 }], timeLimit: 130, boss: null, reward: { gold: 1100, frag: 480, mat: { ore: 22 } }, learn: '물리 면역 1페이즈' },
  { floor: 17, name: '혼성 부대', type: 'exterminate', theme: 'dragon', enemies: [{ id: 'grunt', n: 4 }, { id: 'skeleton', n: 3 }, { id: 'mushroom', n: 2 }], timeLimit: 120, boss: null, reward: { gold: 1200, frag: 510, mat: { ore: 18, stone: 18 } }, learn: '전방위 대응' },
  { floor: 18, name: '쌍둥이 기사', type: 'exterminate', theme: 'dragon', enemies: [{ id: 'guard', n: 2 }, { id: 'skeleton', n: 4 }], timeLimit: 130, boss: null, reward: { gold: 1300, frag: 540, mat: { ore: 22 } }, learn: '둘 중 하나가 힐을 한다' },
  { floor: 19, name: '수호자', type: 'exterminate', theme: 'dragon', enemies: [{ id: 'golem', n: 3 }], timeLimit: 140, boss: null, reward: { gold: 1500, frag: 570, mat: { ore: 26 } }, learn: '간섭력 소모를 견뎌라' },
  { floor: 20, name: '흑철룡 카이라', type: 'boss', theme: 'dragon', enemies: [{ id: 'imp', n: 2 }, { id: 'wisp', n: 1 }], timeLimit: 180, boss: 'b_20', reward: { gold: 2400, frag: 600, shard: 900, stone: { fire: 10, dark: 10 }, mat: { ore: 40 } }, learn: '브레스 전조 2초를 읽어라' }
];

// 21~100층 — 템플릿(6종) × 파라미터. 5층 단위 보스.
const THEMES = ['ruin', 'dragon', 'empire', 'abyss', 'rift', 'fragment', 'fallen', 'divine'];
const TYPES = ['exterminate', 'exterminate', 'survive', 'exterminate', 'defend', 'exterminate', 'escort', 'exterminate', 'boss'];
const POOLS = [
  ['grunt', 'skeleton', 'mushroom'],
  ['wolf', 'spider', 'wraith'],
  ['guard', 'grunt', 'ghost'],
  ['golem', 'serpent', 'imp'],
  ['wraith', 'ghost', 'wisp'],
  ['dragon', 'imp', 'golem'],
  ['serpent', 'treant', 'spider'],
  ['skeleton', 'guard', 'blackpriest']
];
for (let f = 21; f <= 100; f++) {
  const isBoss = f % 5 === 0;
  const type = isBoss ? 'boss' : TYPES[f % TYPES.length];
  const pool = POOLS[Math.floor((f - 21) / 10) % POOLS.length];
  const n = Math.min(10, 4 + Math.floor(f / 12));
  const list = [{ id: pool[0], n: n }, { id: pool[1], n: Math.max(1, Math.floor(n / 2)) }];
  if (type === 'survive' || type === 'defend' || type === 'escort') list[0].n = Math.min(6, 3 + Math.floor(f / 25));
  if (isBoss) list.push({ id: 'dragon', n: 1 });
  const themes = THEMES[Math.min(THEMES.length - 1, Math.floor((f - 21) / 10))];
  FLOORS.push({
    floor: f, name: (isBoss ? '보스 ' : '') + f + '층', type: type, theme: themes, enemies: list,
    waves: (type === 'survive' || type === 'defend' || type === 'escort') ? [
      { at: 0, list: [{ id: pool[0], n: Math.min(5, 3 + Math.floor(f / 30)) }] },
      { at: 35, list: [{ id: pool[1], n: Math.min(4, 2 + Math.floor(f / 40)) }] }
    ] : null,
    gateHp: 1200 + f * 30, npcHp: 380 + f * 8, timeLimit: isBoss ? 180 : 110,
    boss: isBoss ? 'b_generic' : null,
    reward: { gold: 600 + Math.floor(f * 90), frag: 30 * f, shard: isBoss ? 300 : 0, mat: { ore: 4 + Math.floor(f / 5) } },
    learn: isBoss ? '보스전 — 스탠스를 바꿔라' : null
  });
}

export const FLOOR_MAP = {};
for (let i = 0; i < FLOORS.length; i++) FLOOR_MAP[FLOORS[i].floor] = FLOORS[i];

export const FLOOR_TYPE_NAME = {
  exterminate: '섬멸', survive: '생존', defend: '수비', escort: '호위', boss: '토벌'
};
