// 요정 위임 프리셋 3종 + 값 범위(검증 상수). 요정은 결정만 한다.
export const PRESETS = {
  rest_only: {
    id: 'rest_only', name: '휴식만', phase: 1, unlock: 'delegation_basic',
    sortie: { partyIndex: 0, minPartySize: 1, requireRoles: [], fatigueMax: 60, hpPctMin: 50, potionPolicy: 'none' },
    target: { mode: 'rest', safeMargin: 3, daydungeon: false, scout: { enabled: false, stopBefore: 'boss' }, bossFloor: 'hold' },
    retreat: { hpPct: 25, onAllyDeath: 'retreat', onBossFail: 'hold' },
    lobby: { afterBattle: ['mess', 'lodging'], restFatigue: 70, trainFatigue: 40, mealBuffFirst: true },
    budget: { maxBattlesPerDay: 0, maxPotionPerDay: 0, maxInterferencePerDay: 0 }
  },
  farm_safe: {
    id: 'farm_safe', name: '안전층 반복 파밍', phase: 1, unlock: 'delegation_basic',
    sortie: { partyIndex: 0, minPartySize: 3, requireRoles: ['tank'], fatigueMax: 60, hpPctMin: 70, potionPolicy: 'critical' },
    target: { mode: 'safeFarm', safeMargin: 3, daydungeon: false, scout: { enabled: false, stopBefore: 'boss' }, bossFloor: 'hold' },
    retreat: { hpPct: 30, onAllyDeath: 'retreat', onBossFail: 'hold' },
    lobby: { afterBattle: ['mess', 'lodging'], restFatigue: 70, trainFatigue: 40, mealBuffFirst: true },
    budget: { maxBattlesPerDay: 24, maxPotionPerDay: 4, maxInterferencePerDay: 0 }
  },
  mixed_week: {
    id: 'mixed_week', name: '주간 혼합', phase: 1, unlock: 'delegation_daydungeon',
    sortie: { partyIndex: 0, minPartySize: 3, requireRoles: ['tank'], fatigueMax: 55, hpPctMin: 75, potionPolicy: 'critical' },
    target: { mode: 'mixed', safeMargin: 3, daydungeon: true, scout: { enabled: false, stopBefore: 'boss' }, bossFloor: 'hold' },
    retreat: { hpPct: 35, onAllyDeath: 'retreat', onBossFail: 'hold' },
    lobby: { afterBattle: ['mess', 'lodging'], restFatigue: 65, trainFatigue: 40, mealBuffFirst: true },
    budget: { maxBattlesPerDay: 18, maxPotionPerDay: 4, maxInterferencePerDay: 0 }
  }
};

export const PRESET_LIST = ['rest_only', 'farm_safe', 'mixed_week'];

export const RANGES = {
  fatigueMax: [20, 80], hpPctMin: [30, 90], safeMargin: [1, 10],
  retreatHpPct: [10, 60], maxBattlesPerDay: [6, 36], maxPotionPerDay: [0, 10], maxInterferencePerDay: [0, 60]
};
