// 층 = 스테이지 맵. 1~20층 손 설계, 21층 이후는 공식 확장 데이터.
// budget: 층 전체 적 HP 합계(설계 §7.4). squads: 적 부대 수.
export const FLOORS = [
  { floor: 1, name: '잿빛 입구', quest: 'exterminate', theme: 'ash', budget: 400, squads: 1, enemyCount: 3, boss: false, timeLimit: 180, terrains: ['plain', 'ruin', 'shrine'], learn: '전열이 막고 후열이 쏜다', intro: '무너진 입구에 슬라임 몇이 굴러다닌다. 첫 부대를 세워라.' },
  { floor: 2, name: '무너진 담', quest: 'exterminate', theme: 'ash', budget: 520, squads: 1, enemyCount: 5, boss: false, timeLimit: 180, terrains: ['plain', 'canal', 'highland'], learn: '원거리는 후열을 노린다', intro: '담장 사이로 고블린이 숨는다. 순찰을 피하거나 베어 넘겨라.' },
  { floor: 3, name: '젖은 수로', quest: 'capture', theme: 'ash', budget: 700, squads: 2, enemyCount: 5, boss: false, timeLimit: 210, terrains: ['canal', 'narrow', 'plain'], learn: '좁은 지형에서는 수가 줄어든다', intro: '물길이 갈라진다. 거점 둘을 잡아 수로를 장악하라.' },
  { floor: 4, name: '고블린 둥지', quest: 'exterminate', theme: 'ash', budget: 850, squads: 2, enemyCount: 6, boss: false, timeLimit: 210, terrains: ['ruin', 'mist', 'plain'], learn: '힐러를 먼저 끊어라', intro: '둥지의 순찰대가 두 갈래로 돈다. 한 부대씩 끊어라.' },
  { floor: 5, name: '붉은 달의 생존', quest: 'survive', theme: 'ash', budget: 1000, squads: 1, enemyCount: 3, boss: true, timeLimit: 120, surviveSec: 70, terrains: ['narrow', 'shrine', 'ruin'], learn: '버티는 것도 싸움이다', intro: '붉은 달이 뜬다. 70초를 버티면 문이 열린다. 보스가 온다.' },
  { floor: 6, name: '늑대의 길', quest: 'exterminate', theme: 'mine', budget: 1250, squads: 2, enemyCount: 6, boss: false, timeLimit: 210, terrains: ['plain', 'highland', 'mist'], learn: '기동력은 후열 저격으로 막는다', intro: '늑대가 길을 따라 달린다. 순찰 경로를 읽어라.' },
  { floor: 7, name: '거미줄 회랑', quest: 'capture', theme: 'mine', budget: 1450, squads: 2, enemyCount: 6, boss: false, timeLimit: 210, terrains: ['narrow', 'mist', 'ruin'], learn: '상태이상은 회복으로 갚는다', intro: '거미줄이 거점을 덮었다. 거점 둘을 되찾아라.' },
  { floor: 8, name: '버려진 병영', quest: 'exterminate', theme: 'mine', budget: 1700, squads: 2, enemyCount: 8, boss: false, timeLimit: 220, terrains: ['ruin', 'plain', 'shrine'], learn: '진형을 유지하라', intro: '해골 병사들이 진형을 갖췄다. 수가 아니라 진형이 이긴다.' },
  { floor: 9, name: '대형의 그림자', quest: 'exterminate', theme: 'mine', budget: 1950, squads: 2, enemyCount: 5, boss: false, timeLimit: 220, terrains: ['highland', 'canal', 'ruin'], learn: '큰 적은 도발로 묶는다', intro: '골렘이 길을 막는다. 수호자를 앞에 세워라.' },
  { floor: 10, name: '성문 방어', quest: 'survive', theme: 'mine', budget: 2250, squads: 2, enemyCount: 4, boss: true, timeLimit: 150, surviveSec: 90, terrains: ['narrow', 'shrine', 'plain'], learn: '거점 HP와 우선순위', intro: '성문이 열린다. 검은 사제가 뒤에서 힐을 한다. 90초를 버텨라.' },
  { floor: 11, name: '해골 회랑', quest: 'exterminate', theme: 'ruin', budget: 2700, squads: 2, enemyCount: 8, boss: false, timeLimit: 220, terrains: ['narrow', 'ruin', 'mist'], learn: '재생하는 적은 불로 마무리한다', intro: '해골이 다시 일어난다. 술사의 불을 아껴라.' },
  { floor: 12, name: '망령의 물길', quest: 'recon', theme: 'ruin', budget: 3100, squads: 2, enemyCount: 7, boss: false, timeLimit: 210, recon: 3, terrains: ['canal', 'mist', 'highland'], learn: '마법 피해에는 저항이 답이다', intro: '망령이 물길을 떠돈다. 조사 지점 셋을 확인하고 돌아와라.' },
  { floor: 13, name: '알집', quest: 'retrieve', theme: 'ruin', budget: 3500, squads: 3, enemyCount: 8, boss: false, timeLimit: 240, terrains: ['narrow', 'mist', 'ruin'], learn: '오브젝트를 먼저 깨라', intro: '유물이 알집 깊이 있다. 회수자를 지켜라.' },
  { floor: 14, name: '후열 습격', quest: 'exterminate', theme: 'ruin', budget: 4000, squads: 3, enemyCount: 9, boss: false, timeLimit: 240, terrains: ['ruin', 'highland', 'plain'], learn: '핀으로 후열을 모아라', intro: '박쥐가 후열을 노린다. 후열을 고지에 세워라.' },
  { floor: 15, name: '사절 호위', quest: 'escort', theme: 'ruin', budget: 4500, squads: 3, enemyCount: 7, boss: true, timeLimit: 240, terrains: ['plain', 'canal', 'shrine'], learn: '이동 경로를 지켜라', intro: '사절을 목표 노드까지 데려가라. 사절이 느리다.' },
  { floor: 16, name: '골렘의 문', quest: 'exterminate', theme: 'dragon', budget: 5100, squads: 1, enemyCount: 2, boss: false, timeLimit: 200, terrains: ['narrow', 'highland', 'ruin'], learn: '물리 면역 1페이즈', intro: '거대한 골렘 둘이 문을 지킨다. 정예 부대 하나로 뚫어라.' },
  { floor: 17, name: '혼성 부대', quest: 'exterminate', theme: 'dragon', budget: 5800, squads: 2, enemyCount: 9, boss: false, timeLimit: 240, terrains: ['plain', 'mist', 'highland'], learn: '전방위 대응', intro: '용병과 해골, 버섯이 섞였다. 순서를 정하라.' },
  { floor: 18, name: '쌍둥이 기사', quest: 'capture', theme: 'dragon', budget: 6500, squads: 2, enemyCount: 6, boss: false, timeLimit: 240, terrains: ['narrow', 'shrine', 'ruin'], learn: '둘 중 하나가 힐을 한다', intro: '두 기사가 거점을 나눠 지킨다. 힐하는 쪽을 먼저 끊어라.' },
  { floor: 19, name: '수호자', quest: 'exterminate', theme: 'dragon', budget: 7300, squads: 1, enemyCount: 3, boss: false, timeLimit: 230, terrains: ['highland', 'narrow', 'ruin'], learn: '간섭력 소모를 견뎌라', intro: '세 골렘이 길을 막는다. 간섭력을 아껴라.' },
  { floor: 20, name: '흑철룡 카이라', quest: 'exterminate', theme: 'dragon', budget: 8200, squads: 1, enemyCount: 3, boss: true, timeLimit: 240, terrains: ['ruin', 'highland', 'mist'], learn: '브레스 전조를 읽어라', intro: '흑철룡 카이라. 브레스가 오기 전에 후열을 흩어라.' }
];

const THEMES = ['deep', 'dragon', 'ruin', 'mine', 'ash'];
const QUESTS = ['exterminate', 'exterminate', 'capture', 'recon', 'survive', 'retrieve', 'escort'];
for (let f = 21; f <= 40; f++) {
  const isBoss = f % 5 === 0;
  const budget = Math.round(8200 * Math.pow(1.115, f - 20));
  const quest = isBoss ? 'exterminate' : QUESTS[f % QUESTS.length];
  FLOORS.push({
    floor: f, name: (isBoss ? '심연 ' : '') + f + '층', quest: quest, theme: THEMES[f % THEMES.length],
    budget: budget, squads: Math.min(3, 2 + Math.floor((f - 20) / 25)), enemyCount: Math.min(9, 4 + Math.floor(f / 6)),
    boss: isBoss, timeLimit: isBoss ? 180 : 240, surviveSec: 60, recon: 3,
    terrains: ['plain', 'mist', 'highland'], learn: isBoss ? '보스의 전조를 읽어라' : null,
    intro: isBoss ? '더 깊은 층의 문지기가 기다린다.' : f + '층. 공기가 무겁다.'
  });
}

export const FLOOR_MAP = {};
for (let i = 0; i < FLOORS.length; i++) FLOOR_MAP[FLOORS[i].floor] = FLOORS[i];

export const REWARD = {
  gold: 260,
  frag: 24,
  perFloorFrag: 6,
  perFloorGold: 70,
  stoneAt: [5, 10, 15, 20, 25, 30, 35, 40],
  visionEvery: 1
};
