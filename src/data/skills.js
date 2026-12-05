// 스킬 정의 — 순수 상수. 계수·쿨다운(100ms 틱)만 갖고, 실행은 engine/sim.js.
export const SKILLS = {
  sk_slash: { id: 'sk_slash', name: '참격', kind: 'damage', stat: 'atk', coef: 1.7, cd: 45, range: 1, target: 'enemy', fx: 'slash' },
  sk_whirl: { id: 'sk_whirl', name: '회전베기', kind: 'damage', stat: 'atk', coef: 1.15, cd: 60, range: 1, target: 'area', fx: 'slash' },
  sk_charge: { id: 'sk_charge', name: '돌진', kind: 'damage', stat: 'atk', coef: 1.4, cd: 70, range: 4, target: 'enemy', dash: true, fx: 'slash' },
  sk_execute: { id: 'sk_execute', name: '처형', kind: 'damage', stat: 'atk', coef: 2.0, cd: 65, range: 1, target: 'enemy', execute: true, fx: 'slash' },
  sk_quake: { id: 'sk_quake', name: '대지강타', kind: 'damage', stat: 'atk', coef: 1.0, cd: 80, range: 1, target: 'area', fx: 'quake' },
  sk_duel: { id: 'sk_duel', name: '값을 매기는 자', kind: 'damage', stat: 'atk', coef: 2.1, cd: 75, range: 1, target: 'enemy', fx: 'slash' },

  sk_taunt: { id: 'sk_taunt', name: '도발', kind: 'taunt', stat: 'def', coef: 0, cd: 85, range: 3, target: 'area', fx: 'ring' },
  sk_guard: { id: 'sk_guard', name: '수호', kind: 'shield', stat: 'def', coef: 0.45, cd: 75, range: 4, target: 'lowestAlly', fx: 'ring' },
  sk_holy: { id: 'sk_holy', name: '백금의 성역', kind: 'shield', stat: 'def', coef: 0.35, cd: 90, range: 9, target: 'allAllies', fx: 'ring' },
  sk_bulwark: { id: 'sk_bulwark', name: '철벽', kind: 'passive', stat: 'def', coef: 0.18, cd: 0, range: 0, target: 'self', fx: 'none' },

  sk_pierce: { id: 'sk_pierce', name: '관통사격', kind: 'damage', stat: 'atk', coef: 1.75, cd: 50, range: 5, target: 'enemy', fx: 'arrow' },
  sk_multishot: { id: 'sk_multishot', name: '다중사격', kind: 'damage', stat: 'atk', coef: 0.85, cd: 65, range: 5, target: 'spread', hits: 3, fx: 'arrow' },
  sk_volley: { id: 'sk_volley', name: '일제사격', kind: 'damage', stat: 'atk', coef: 0.75, cd: 80, range: 5, target: 'area', fx: 'arrow' },

  sk_backstab: { id: 'sk_backstab', name: '급소', kind: 'damage', stat: 'atk', coef: 1.95, cd: 55, range: 1, target: 'enemy', fx: 'slash' },
  sk_poison: { id: 'sk_poison', name: '독침', kind: 'damage', stat: 'atk', coef: 0.9, cd: 60, range: 2, target: 'enemy', dot: 6, fx: 'bolt' },
  sk_drain: { id: 'sk_drain', name: '흡혈', kind: 'damage', stat: 'atk', coef: 1.3, cd: 70, range: 1, target: 'enemy', lifesteal: 0.5, fx: 'slash' },

  sk_fireball: { id: 'sk_fireball', name: '화염구', kind: 'damage', stat: 'mag', coef: 1.7, cd: 55, range: 4, target: 'enemy', fx: 'fire' },
  sk_frost: { id: 'sk_frost', name: '서리진', kind: 'damage', stat: 'mag', coef: 1.2, cd: 60, range: 4, target: 'area', slow: 0.3, fx: 'ice' },
  sk_chain: { id: 'sk_chain', name: '연쇄번개', kind: 'damage', stat: 'mag', coef: 1.15, cd: 70, range: 4, target: 'spread', hits: 3, fx: 'bolt' },
  sk_meteor: { id: 'sk_meteor', name: '유성', kind: 'damage', stat: 'mag', coef: 1.3, cd: 95, range: 4, target: 'area', fx: 'fire' },

  sk_heal: { id: 'sk_heal', name: '치유', kind: 'heal', stat: 'mag', coef: 2.0, cd: 45, range: 4, target: 'lowestAlly', fx: 'heal' },
  sk_bless: { id: 'sk_bless', name: '축복', kind: 'buff', stat: 'atk', coef: 0.2, cd: 90, range: 9, target: 'allAllies', fx: 'ring' },
  sk_smite: { id: 'sk_smite', name: '성광', kind: 'damage', stat: 'mag', coef: 1.5, cd: 60, range: 4, target: 'enemy', fx: 'light' },
  sk_revive: { id: 'sk_revive', name: '부활', kind: 'revive', stat: 'mag', coef: 0.5, cd: 0, range: 9, target: 'deadAlly', fx: 'heal' },
  sk_mend: { id: 'sk_mend', name: '재생', kind: 'heal', stat: 'mag', coef: 0.9, cd: 70, range: 9, target: 'allAllies', fx: 'heal' }
};

export const SKILL_LIST = ['sk_slash', 'sk_whirl', 'sk_charge', 'sk_execute', 'sk_quake', 'sk_duel', 'sk_taunt', 'sk_guard', 'sk_holy', 'sk_bulwark', 'sk_pierce', 'sk_multishot', 'sk_volley', 'sk_backstab', 'sk_poison', 'sk_drain', 'sk_fireball', 'sk_frost', 'sk_chain', 'sk_meteor', 'sk_heal', 'sk_bless', 'sk_smite', 'sk_revive', 'sk_mend'];
