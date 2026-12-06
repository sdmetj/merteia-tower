// 층 = 스테이지 맵. 1~20층 손 설계, 21층 이후는 공식 확장 데이터.
// budget: 층 전체 적 HP 합계(설계 §7.4). squads: 적 부대 수.
export const FLOORS = [
  { floor: 1, name: '잿빛 입구', quest: 'exterminate', theme: 'ash', budget: 400, squads: 1, enemyCount: 3, boss: false, timeLimit: 180, terrains: ['plain', 'ruin', 'shrine'], learn: '전열이 막고 후열이 쏩니다', intro: '무너진 입구에 슬라임 몇이 굴러다닙니다. 첫 부대를 올려 보세요.' },
  { floor: 2, name: '무너진 담', quest: 'exterminate', theme: 'ash', budget: 520, squads: 1, enemyCount: 5, boss: false, timeLimit: 180, terrains: ['plain', 'canal', 'highland'], learn: '원거리 적은 후열을 노립니다', intro: '담장 사이로 고블린이 숨어 있습니다. 순찰을 피해도, 베고 지나가도 됩니다.' },
  { floor: 3, name: '젖은 수로', quest: 'capture', theme: 'ash', budget: 700, squads: 2, enemyCount: 5, boss: false, timeLimit: 210, terrains: ['canal', 'narrow', 'plain'], learn: '좁은 지형에서는 수가 줄어듭니다', intro: '물길이 갈라집니다. 거점 두 곳을 잡아 수로를 장악하세요.' },
  { floor: 4, name: '고블린 둥지', quest: 'exterminate', theme: 'ash', budget: 850, squads: 2, enemyCount: 6, boss: false, timeLimit: 210, terrains: ['ruin', 'mist', 'plain'], learn: '힐러를 먼저 끊으세요', intro: '순찰대가 두 갈래로 돌고 있습니다. 한 부대씩 끊어 내세요.' },
  { floor: 5, name: '붉은 달의 생존', quest: 'survive', theme: 'ash', budget: 1000, squads: 1, enemyCount: 3, boss: true, timeLimit: 120, surviveSec: 70, terrains: ['narrow', 'shrine', 'ruin'], learn: '버티는 것도 싸움입니다', intro: '붉은 달이 뜹니다. 70초만 버티면 문이 열립니다. 보스가 옵니다.' },
  { floor: 6, name: '늑대의 길', quest: 'exterminate', theme: 'mine', budget: 1250, squads: 2, enemyCount: 6, boss: false, timeLimit: 210, terrains: ['plain', 'highland', 'mist'], learn: '기동력은 후열 저격으로 막습니다', intro: '늑대가 길을 따라 달립니다. 순찰 경로를 먼저 읽어 두세요.' },
  { floor: 7, name: '거미줄 회랑', quest: 'capture', theme: 'mine', budget: 1450, squads: 2, enemyCount: 6, boss: false, timeLimit: 210, terrains: ['narrow', 'mist', 'ruin'], learn: '상태이상은 회복으로 풉니다', intro: '거미줄이 거점을 덮었습니다. 두 곳을 되찾으세요.' },
  { floor: 8, name: '버려진 병영', quest: 'exterminate', theme: 'mine', budget: 1700, squads: 2, enemyCount: 8, boss: false, timeLimit: 220, terrains: ['ruin', 'plain', 'shrine'], learn: '진형을 유지하세요', intro: '해골 병사들이 진형을 갖췄습니다. 수보다 진형이 이깁니다.' },
  { floor: 9, name: '대형의 그림자', quest: 'exterminate', theme: 'mine', budget: 1950, squads: 2, enemyCount: 5, boss: false, timeLimit: 220, terrains: ['highland', 'canal', 'ruin'], learn: '큰 적은 도발로 묶습니다', intro: '골렘이 길을 막고 있습니다. 수호자를 앞에 세우세요.' },
  { floor: 10, name: '성문 방어', quest: 'survive', theme: 'mine', budget: 2250, squads: 2, enemyCount: 4, boss: true, timeLimit: 150, surviveSec: 90, terrains: ['narrow', 'shrine', 'plain'], learn: '거점 HP와 우선순위를 보세요', intro: '성문이 열립니다. 검은 사제가 뒤에서 힐을 넣습니다. 90초를 버티세요.' },
  { floor: 11, name: '해골 회랑', quest: 'exterminate', theme: 'ruin', budget: 2700, squads: 2, enemyCount: 8, boss: false, timeLimit: 220, terrains: ['narrow', 'ruin', 'mist'], learn: '되살아나는 적은 불로 마무리합니다', intro: '쓰러진 해골이 다시 일어납니다. 술사의 불을 아껴 두세요.' },
  { floor: 12, name: '망령의 물길', quest: 'recon', theme: 'ruin', budget: 3100, squads: 2, enemyCount: 7, boss: false, timeLimit: 210, recon: 3, terrains: ['canal', 'mist', 'highland'], learn: '마법 피해에는 저항이 답입니다', intro: '망령이 물길을 떠돕니다. 조사 지점 세 곳을 확인하고 돌아오세요.' },
  { floor: 13, name: '알집', quest: 'retrieve', theme: 'ruin', budget: 3500, squads: 3, enemyCount: 8, boss: false, timeLimit: 240, terrains: ['narrow', 'mist', 'ruin'], learn: '소환체부터 끊으세요', intro: '유물이 알집 깊숙이 있습니다. 회수하는 영웅을 지켜 주세요.' },
  { floor: 14, name: '후열 습격', quest: 'exterminate', theme: 'ruin', budget: 4000, squads: 3, enemyCount: 9, boss: false, timeLimit: 240, terrains: ['ruin', 'highland', 'plain'], learn: '후열을 한데 모아 지키세요', intro: '박쥐 떼가 후열을 노립니다. 후열을 언덕에 세우세요.' },
  { floor: 15, name: '사절 호위', quest: 'escort', theme: 'ruin', budget: 4500, squads: 3, enemyCount: 7, boss: true, timeLimit: 240, terrains: ['plain', 'canal', 'shrine'], learn: '지나갈 길을 먼저 지키세요', intro: '사절을 목표 지점까지 모셔야 합니다. 사절은 느립니다.' },
  { floor: 16, name: '골렘의 문', quest: 'exterminate', theme: 'dragon', budget: 5100, squads: 1, enemyCount: 2, boss: false, timeLimit: 200, terrains: ['narrow', 'highland', 'ruin'], learn: '물리 면역 1페이즈를 버티세요', intro: '거대한 골렘 둘이 문을 지킵니다. 정예 한 부대로 뚫으세요.' },
  { floor: 17, name: '혼성 부대', quest: 'exterminate', theme: 'dragon', budget: 5800, squads: 2, enemyCount: 9, boss: false, timeLimit: 240, terrains: ['plain', 'mist', 'highland'], learn: '사방을 동시에 상대해야 합니다', intro: '용병과 해골, 버섯이 섞여 있습니다. 잡는 순서를 정하세요.' },
  { floor: 18, name: '쌍둥이 기사', quest: 'capture', theme: 'dragon', budget: 6500, squads: 2, enemyCount: 6, boss: false, timeLimit: 240, terrains: ['narrow', 'shrine', 'ruin'], learn: '둘 중 하나가 힐을 합니다', intro: '두 기사가 거점을 나눠 지킵니다. 힐하는 쪽부터 끊으세요.' },
  { floor: 19, name: '수호자', quest: 'exterminate', theme: 'dragon', budget: 7300, squads: 1, enemyCount: 3, boss: false, timeLimit: 230, terrains: ['highland', 'narrow', 'ruin'], learn: '마력 소모를 견뎌야 합니다', intro: '골렘 셋이 길을 막습니다. 마력을 아껴 쓰세요.' },
  { floor: 20, name: '흑철룡 카이라', quest: 'exterminate', theme: 'dragon', budget: 8200, squads: 1, enemyCount: 3, boss: true, timeLimit: 240, terrains: ['ruin', 'highland', 'mist'], learn: '브레스 전조를 읽으세요', intro: '흑철룡 카이라가 기다립니다. 브레스가 오기 전에 후열을 흩으세요.' }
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
    terrains: ['plain', 'mist', 'highland'], learn: isBoss ? '보스의 전조를 읽으세요' : null,
    intro: isBoss ? '더 깊은 층의 문지기가 기다립니다.' : f + '층입니다. 공기가 무겁습니다.'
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
