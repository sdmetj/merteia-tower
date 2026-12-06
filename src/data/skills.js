// 스킬 정의 — 순수 상수. 실행은 engine/clash.js.
// stat: atk|mag / ap: 소모 행동력 / target: enemy|row|allEnemies|ally|lowestAlly|allAllies|self
export const SKILLS = {
  sk_slash: { id: 'sk_slash', name: '참격', kind: 'strike', stat: 'atk', coef: 1.65, ap: 1, range: 1, target: 'enemy', fx: 'slash', desc: '전열을 벱니다.' },
  sk_execute: { id: 'sk_execute', name: '처형', kind: 'execute', stat: 'atk', coef: 2.35, ap: 2, range: 1, target: 'enemy', fx: 'slash', desc: 'HP가 낮은 적일수록 더 크게 벱니다.' },
  sk_taunt: { id: 'sk_taunt', name: '도발', kind: 'taunt', stat: 'def', coef: 0, ap: 1, range: 3, target: 'allEnemies', fx: 'ring', desc: '적의 표적을 자신에게 묶고 방어를 올립니다.' },
  sk_shieldwall: { id: 'sk_shieldwall', name: '방패벽', kind: 'buffDef', stat: 'def', coef: 0, ap: 1, range: 0, target: 'allAllies', fx: 'shield', desc: '아군 전원의 방어를 1라운드 올립니다.' },
  sk_pierce: { id: 'sk_pierce', name: '관통 사격', kind: 'pierce', stat: 'atk', coef: 1.45, ap: 2, range: 4, target: 'row', fx: 'arrow', desc: '같은 열의 전열·후열을 한 번에 꿰뚫습니다.' },
  sk_volley: { id: 'sk_volley', name: '다중 사격', kind: 'aoe', stat: 'atk', coef: 0.78, ap: 2, range: 4, target: 'allEnemies', fx: 'arrow', desc: '모든 적에게 화살을 뿌립니다.' },
  sk_snipe: { id: 'sk_snipe', name: '급소', kind: 'snipe', stat: 'atk', coef: 1.95, ap: 2, range: 9, target: 'enemy', fx: 'arrow', desc: '전열을 무시하고 후열을 노립니다.' },
  sk_poisonArrow: { id: 'sk_poisonArrow', name: '독사', kind: 'poison', stat: 'atk', coef: 1.05, ap: 1, range: 3, target: 'enemy', fx: 'arrow', desc: '독을 남깁니다.' },
  sk_fireball: { id: 'sk_fireball', name: '화염', kind: 'aoe', stat: 'mag', coef: 1.25, ap: 2, range: 3, target: 'allEnemies', fx: 'fire', desc: '밀집한 적을 태웁니다.' },
  sk_frost: { id: 'sk_frost', name: '빙결', kind: 'slow', stat: 'mag', coef: 1.35, ap: 1, range: 3, target: 'enemy', fx: 'frost', desc: '적의 속도를 떨어뜨립니다.' },
  sk_curse: { id: 'sk_curse', name: '쇠약', kind: 'debuff', stat: 'mag', coef: 0.9, ap: 2, range: 3, target: 'allEnemies', fx: 'hex', desc: '적의 공격을 낮춥니다.' },
  sk_plague: { id: 'sk_plague', name: '독안개', kind: 'poison', stat: 'mag', coef: 0.75, ap: 2, range: 3, target: 'allEnemies', fx: 'hex', desc: '모든 적에게 독을 남깁니다.' },
  sk_heal: { id: 'sk_heal', name: '치유', kind: 'heal', stat: 'mag', coef: 1.9, ap: 1, range: 9, target: 'lowestAlly', fx: 'heal', desc: '가장 크게 다친 아군을 낫게 합니다.' },
  sk_bless: { id: 'sk_bless', name: '축복', kind: 'buffAtk', stat: 'mag', coef: 0, ap: 1, range: 0, target: 'allAllies', fx: 'holy', desc: '아군의 공격을 올립니다.' },
  sk_revive: { id: 'sk_revive', name: '부활', kind: 'revive', stat: 'mag', coef: 0.45, ap: 3, range: 9, target: 'downedAlly', fx: 'holy', desc: '전투마다 한 번, 쓰러진 자를 일으킵니다.' },
  sk_sanctuary: { id: 'sk_sanctuary', name: '성역', kind: 'healAll', stat: 'mag', coef: 0.95, ap: 2, range: 0, target: 'allAllies', fx: 'holy', desc: '모든 아군을 회복합니다.' },
  sk_formation: { id: 'sk_formation', name: '진형', kind: 'buffDef', stat: 'def', coef: 0, ap: 1, range: 0, target: 'allAllies', fx: 'shield', desc: '부대를 묶어 방어를 올립니다.' },
  sk_rally: { id: 'sk_rally', name: '집결', kind: 'haste', stat: 'def', coef: 0, ap: 1, range: 0, target: 'allAllies', fx: 'ring', desc: '아군의 속도를 올립니다.' },
  sk_charge: { id: 'sk_charge', name: '돌격', kind: 'charge', stat: 'atk', coef: 1.6, ap: 2, range: 4, target: 'enemy', fx: 'slash', desc: '후열까지 닿는 돌격입니다.' },
  sk_flank: { id: 'sk_flank', name: '측면', kind: 'snipe', stat: 'atk', coef: 1.35, ap: 1, range: 2, target: 'enemy', fx: 'slash', desc: '전열을 돌아 후열을 칩니다.' },
  sk_firebomb: { id: 'sk_firebomb', name: '화염병', kind: 'aoe', stat: 'atk', coef: 0.95, ap: 2, range: 3, target: 'allEnemies', fx: 'fire', desc: '불을 붙입니다.' },
  sk_repair: { id: 'sk_repair', name: '수리', kind: 'heal', stat: 'mag', coef: 1.1, ap: 1, range: 1, target: 'lowestAlly', fx: 'heal', desc: '장비를 고쳐 아군을 돕습니다.' },
  sk_meal: { id: 'sk_meal', name: '비상식량', kind: 'healAll', stat: 'mag', coef: 0.55, ap: 1, range: 0, target: 'allAllies', fx: 'heal', desc: '한 끼로 기운을 냅니다.' },
  sk_bloom: { id: 'sk_bloom', name: '개화·십자백안', kind: 'bloom', stat: 'atk', coef: 2.6, ap: 2, range: 2, target: 'enemy', fx: 'holy', breakDef: 0.4, desc: '감춰진 재능이 피어납니다. 방어를 40% 무시합니다.' },

  sk_whirl: { id: 'sk_whirl', name: '회전베기', kind: 'aoe', stat: 'atk', coef: 0.9, ap: 2, range: 1, target: 'allEnemies', fx: 'slash', desc: '주위를 벱니다.' },
  sk_quake: { id: 'sk_quake', name: '대지강타', kind: 'aoe', stat: 'atk', coef: 0.85, ap: 2, range: 1, target: 'allEnemies', fx: 'quake', desc: '땅을 내리칩니다.' },
  sk_duel: { id: 'sk_duel', name: '결투 선언', kind: 'strike', stat: 'atk', coef: 2.1, ap: 2, range: 1, target: 'enemy', fx: 'slash', desc: '결투를 걸어 적 하나를 정면에서 압박합니다.' },
  sk_backstab: { id: 'sk_backstab', name: '급소 찌르기', kind: 'snipe', stat: 'atk', coef: 1.6, ap: 1, range: 2, target: 'enemy', fx: 'slash', desc: '후열을 노립니다.' },
  sk_multishot: { id: 'sk_multishot', name: '연사', kind: 'aoe', stat: 'atk', coef: 0.7, ap: 2, range: 4, target: 'allEnemies', fx: 'arrow', desc: '여러 발을 쏩니다.' },
  sk_meteor: { id: 'sk_meteor', name: '유성', kind: 'aoe', stat: 'mag', coef: 1.35, ap: 3, range: 3, target: 'allEnemies', fx: 'fire', desc: '큰 불덩이를 떨어뜨립니다.' },
  sk_poison: { id: 'sk_poison', name: '독 칼날', kind: 'poison', stat: 'atk', coef: 1.0, ap: 1, range: 1, target: 'enemy', fx: 'hex', desc: '독을 남깁니다.' },
  sk_chain: { id: 'sk_chain', name: '연쇄 번개', kind: 'aoe', stat: 'mag', coef: 0.95, ap: 2, range: 3, target: 'allEnemies', fx: 'bolt', desc: '번개가 이어집니다.' },
  sk_holy: { id: 'sk_holy', name: '성광', kind: 'healAll', stat: 'mag', coef: 0.7, ap: 2, range: 0, target: 'allAllies', fx: 'holy', desc: '빛으로 아군을 감쌉니다.' },
  sk_guard: { id: 'sk_guard', name: '수비 태세', kind: 'buffDef', stat: 'def', coef: 0, ap: 1, range: 0, target: 'allAllies', fx: 'shield', desc: '방어를 올립니다.' },
  sk_bulwark: { id: 'sk_bulwark', name: '방벽', kind: 'buffDef', stat: 'def', coef: 0, ap: 1, range: 0, target: 'allAllies', fx: 'shield', desc: '방벽을 세웁니다.' },

  e_bolt: { id: 'e_bolt', name: '마탄', kind: 'strike', stat: 'mag', coef: 1.4, ap: 1, range: 4, target: 'enemy', fx: 'bolt', desc: '원거리 마탄' },
  e_breath: { id: 'e_breath', name: '브레스', kind: 'aoe', stat: 'mag', coef: 1.5, ap: 2, range: 4, target: 'allEnemies', fx: 'fire', desc: '전장을 태웁니다' },
  e_heal: { id: 'e_heal', name: '암흑 치유', kind: 'heal', stat: 'mag', coef: 1.6, ap: 1, range: 9, target: 'lowestAlly', fx: 'heal', desc: '부하를 낫게 합니다' },
  e_curse: { id: 'e_curse', name: '저주', kind: 'debuff', stat: 'mag', coef: 1.0, ap: 1, range: 4, target: 'enemy', fx: 'hex', desc: '공격을 낮춥니다' },
  e_poison: { id: 'e_poison', name: '독 포자', kind: 'poison', stat: 'mag', coef: 0.8, ap: 1, range: 2, target: 'enemy', fx: 'hex', desc: '독을 남긴다' }
};

export const JOB_SKILLS = {
  swordsman: ['sk_slash', 'sk_execute'],
  guardian: ['sk_taunt', 'sk_shieldwall'],
  archer: ['sk_pierce', 'sk_volley'],
  hunter: ['sk_snipe', 'sk_poisonArrow'],
  sorcerer: ['sk_fireball', 'sk_frost'],
  hexer: ['sk_curse', 'sk_plague'],
  priest: ['sk_heal', 'sk_bless'],
  cleric: ['sk_revive', 'sk_sanctuary'],
  knight: ['sk_formation', 'sk_rally'],
  rider: ['sk_charge', 'sk_flank'],
  smith: ['sk_firebomb', 'sk_repair'],
  cook: ['sk_meal']
};

// PP 반응 — 조건은 스킬에 내장. 유저가 짜지 않는다.
export const JOB_PP = {
  guardian: { id: 'pp_cover', name: '엄호', desc: '아군이 맞으면 30% 피해를 대신 받습니다.' },
  archer: { id: 'pp_counter', name: '반격', desc: '공격당하면 40% 위력으로 되쏩니다.' },
  priest: { id: 'pp_mend', name: '응급 치유', desc: '라운드마다 가장 다친 아군을 조금 낫게 합니다.' },
  knight: { id: 'pp_bulwark', name: '방패벽', desc: '같은 열 아군이 받는 피해를 10% 줄입니다.' },
  cleric: { id: 'pp_revive', name: '소생', desc: '전투마다 한 번, 쓰러진 아군을 25% HP로 일으킵니다.' },
  hunter: { id: 'pp_pursuit', name: '추격', desc: '적이 후열로 숨으면 한 번 더 노립니다.' }
};
