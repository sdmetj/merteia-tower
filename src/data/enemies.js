// 적 정의 — art는 assets/{art}.webp. hpW는 부대 예산 안에서의 HP 비중.
export const ENEMIES = {
  slime: { id: 'slime', name: '슬라임', art: 'mon/slime', hpW: 1.0, atk: 0.8, def: 0.5, mag: 0, res: 0.4, spd: 58, range: 1, row: 'front', role: 'melee', skill: null },
  goblin: { id: 'goblin', name: '고블린', art: 'mon/goblin', hpW: 1.0, atk: 1.0, def: 0.8, mag: 0, res: 0.5, spd: 74, range: 1, row: 'front', role: 'melee', skill: null },
  wolf: { id: 'wolf', name: '갈기늑대', art: 'mon/wolf', hpW: 1.0, atk: 1.15, def: 0.7, mag: 0, res: 0.5, spd: 92, range: 1, row: 'front', role: 'melee', skill: null },
  spider: { id: 'spider', name: '거미', art: 'mon/spider', hpW: 0.9, atk: 0.95, def: 0.6, mag: 0, res: 0.6, spd: 84, range: 2, row: 'back', role: 'ranged', skill: null },
  skeleton: { id: 'skeleton', name: '해골 병사', art: 'mon/skeleton', hpW: 1.2, atk: 1.05, def: 1.2, mag: 0, res: 0.8, spd: 68, range: 1, row: 'front', role: 'melee', skill: null },
  ghost: { id: 'ghost', name: '망령', art: 'mon/ghost', hpW: 0.95, atk: 0.6, def: 0.6, mag: 1.2, res: 1.3, spd: 80, range: 3, row: 'back', role: 'caster', skill: 'e_bolt' },
  golem: { id: 'golem', name: '골렘', art: 'mon/golem', hpW: 2.2, atk: 1.1, def: 2.2, mag: 0, res: 1.0, spd: 42, range: 1, row: 'front', role: 'tank', skill: null },
  bat: { id: 'bat', name: '박쥐', art: 'mon/bat', hpW: 0.65, atk: 0.85, def: 0.4, mag: 0, res: 0.4, spd: 108, range: 1, row: 'front', role: 'melee', skill: null },
  imp: { id: 'imp', name: '임프', art: 'mon/imp', hpW: 0.85, atk: 0.6, def: 0.6, mag: 1.1, res: 1.0, spd: 86, range: 3, row: 'back', role: 'caster', skill: 'e_bolt' },
  mushroom: { id: 'mushroom', name: '독버섯', art: 'mon/mushroom', hpW: 1.1, atk: 0.7, def: 1.0, mag: 0.8, res: 1.0, spd: 40, range: 1, row: 'front', role: 'melee', skill: 'e_poison' },
  serpent: { id: 'serpent', name: '수신의 뱀', art: 'mon/serpent', hpW: 1.5, atk: 1.25, def: 1.1, mag: 0.8, res: 0.8, spd: 74, range: 2, row: 'front', role: 'melee', skill: null },
  treant: { id: 'treant', name: '고목', art: 'mon/treant', hpW: 2.0, atk: 0.9, def: 1.8, mag: 0, res: 0.7, spd: 34, range: 1, row: 'front', role: 'tank', skill: null },
  dragon: { id: 'dragon', name: '비룡', art: 'mon/dragon', hpW: 2.6, atk: 1.5, def: 1.6, mag: 1.4, res: 1.4, spd: 64, range: 3, row: 'back', role: 'boss', skill: 'e_breath' },
  wisp: { id: 'wisp', name: '도깨비불', art: 'mon/wisp', hpW: 0.7, atk: 0.5, def: 0.4, mag: 1.35, res: 1.2, spd: 100, range: 4, row: 'back', role: 'caster', skill: 'e_bolt' },
  wraith: { id: 'wraith', name: '그림자 망자', art: 'mon/wraith', hpW: 1.15, atk: 0.7, def: 0.8, mag: 1.5, res: 1.3, spd: 82, range: 3, row: 'back', role: 'caster', skill: 'e_curse' },
  grunt: { id: 'grunt', name: '용병', art: 'unit/enemy_grunt', hpW: 1.25, atk: 1.15, def: 1.1, mag: 0, res: 0.7, spd: 72, range: 1, row: 'front', role: 'melee', skill: null },
  guard: { id: 'guard', name: '경비병', art: 'unit/enemy_guard', hpW: 1.7, atk: 1.05, def: 1.7, mag: 0, res: 0.9, spd: 60, range: 2, row: 'front', role: 'tank', skill: null },
  blackpriest: { id: 'blackpriest', name: '검은 사제', art: 'mon/wraith', hpW: 1.2, atk: 0.5, def: 0.7, mag: 1.7, res: 1.5, spd: 76, range: 3, row: 'back', role: 'healer', skill: 'e_heal' }
};

export const ENEMY_LIST = ['slime', 'goblin', 'wolf', 'spider', 'skeleton', 'ghost', 'golem', 'bat', 'imp', 'mushroom', 'serpent', 'treant', 'dragon', 'wisp', 'wraith', 'grunt', 'guard', 'blackpriest'];

// 층 테마별 편성 풀
export const THEME_POOL = {
  ash: ['slime', 'goblin', 'goblin', 'wolf', 'mushroom'],
  mine: ['wolf', 'spider', 'skeleton', 'golem', 'bat', 'grunt'],
  ruin: ['skeleton', 'ghost', 'wraith', 'grunt', 'bat', 'guard'],
  dragon: ['golem', 'guard', 'serpent', 'dragon', 'imp', 'wisp'],
  deep: ['treant', 'serpent', 'wraith', 'golem', 'blackpriest', 'guard']
};
