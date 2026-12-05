// 적 정의 — 베타는 assets/mon, assets/unit의 임시 이미지를 쓴다(생성 0회).
export const ENEMIES = {
  slime: { id: 'slime', name: '슬라임', art: 'mon/slime', hp: 46, atk: 7, def: 2, mag: 0, res: 2, spd: 60, range: 1, role: 'melee', skill: null },
  goblin: { id: 'goblin', name: '고블린', art: 'mon/goblin', hp: 54, atk: 9, def: 3, mag: 0, res: 2, spd: 78, range: 1, role: 'melee', skill: null },
  wolf: { id: 'wolf', name: '갈기늑대', art: 'mon/wolf', hp: 62, atk: 11, def: 3, mag: 0, res: 3, spd: 96, range: 1, role: 'melee', skill: null },
  spider: { id: 'spider', name: '거미', art: 'mon/spider', hp: 48, atk: 10, def: 2, mag: 0, res: 2, spd: 88, range: 2, role: 'ranged', skill: null },
  skeleton: { id: 'skeleton', name: '해골 병사', art: 'mon/skeleton', hp: 72, atk: 12, def: 6, mag: 0, res: 4, spd: 70, range: 1, role: 'melee', skill: null },
  ghost: { id: 'ghost', name: '망령', art: 'mon/ghost', hp: 56, atk: 8, def: 2, mag: 14, res: 12, spd: 82, range: 3, role: 'caster', skill: 'bolt' },
  golem: { id: 'golem', name: '골렘', art: 'mon/golem', hp: 170, atk: 14, def: 16, mag: 0, res: 6, spd: 45, range: 1, role: 'tank', skill: null },
  bat: { id: 'bat', name: '박쥐', art: 'mon/bat', hp: 38, atk: 8, def: 1, mag: 0, res: 2, spd: 112, range: 1, role: 'melee', skill: null },
  imp: { id: 'imp', name: '임프', art: 'mon/imp', hp: 46, atk: 6, def: 2, mag: 13, res: 8, spd: 86, range: 3, role: 'caster', skill: 'bolt' },
  mushroom: { id: 'mushroom', name: '독버섯', art: 'mon/mushroom', hp: 66, atk: 7, def: 5, mag: 9, res: 7, spd: 42, range: 1, role: 'melee', skill: 'poison' },
  serpent: { id: 'serpent', name: '수신의 뱀', art: 'mon/serpent', hp: 92, atk: 15, def: 7, mag: 6, res: 6, spd: 76, range: 2, role: 'melee', skill: null },
  treant: { id: 'treant', name: '고목', art: 'mon/treant', hp: 185, atk: 13, def: 14, mag: 0, res: 5, spd: 36, range: 1, role: 'tank', skill: null },
  dragon: { id: 'dragon', name: '비룡', art: 'mon/dragon', hp: 250, atk: 22, def: 18, mag: 12, res: 12, spd: 62, range: 3, role: 'boss', skill: 'breath' },
  wisp: { id: 'wisp', name: '도깨비불', art: 'mon/wisp', hp: 40, atk: 5, def: 1, mag: 16, res: 12, spd: 100, range: 4, role: 'caster', skill: 'bolt' },
  wraith: { id: 'wraith', name: '그림자 망자', art: 'mon/wraith', hp: 86, atk: 10, def: 4, mag: 18, res: 14, spd: 84, range: 3, role: 'caster', skill: 'curse' },
  grunt: { id: 'grunt', name: '용병', art: 'unit/enemy_grunt', hp: 82, atk: 13, def: 8, mag: 0, res: 4, spd: 74, range: 1, role: 'melee', skill: null },
  guard: { id: 'guard', name: '경비병', art: 'unit/enemy_guard', hp: 120, atk: 15, def: 12, mag: 0, res: 6, spd: 62, range: 2, role: 'tank', skill: null },
  blackpriest: { id: 'blackpriest', name: '검은 사제', art: 'mon/wraith', hp: 95, atk: 6, def: 5, mag: 20, res: 16, spd: 78, range: 3, role: 'healer', skill: 'heal' }
};

export const ENEMY_LIST = ['slime', 'goblin', 'wolf', 'spider', 'skeleton', 'ghost', 'golem', 'bat', 'imp', 'mushroom', 'serpent', 'treant', 'dragon', 'wisp', 'wraith', 'grunt', 'guard', 'blackpriest'];
