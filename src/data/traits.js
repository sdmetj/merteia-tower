// 특성(Trait) — 전투 경험과 자율 대련으로 각성한다. 순수 상수만.
// effect 키: hp·atk·def·mag·res·spd (비율), crit (가산)
export const TRAITS = {
  t_survival: {
    id: 't_survival', name: '생존 본능', icon: '✚',
    desc: '죽음의 문턱에서 살아남았다. 최대 HP +8%, 방어 +6%.',
    effect: { hp: 0.08, def: 0.06 }, from: 'battle'
  },
  t_vanguard: {
    id: 't_vanguard', name: '선봉의 감각', icon: '⚔',
    desc: '전열에서 가장 오래 버텼다. 공격 +7%, 최대 HP +4%.',
    effect: { atk: 0.07, hp: 0.04 }, from: 'battle'
  },
  t_marksman: {
    id: 't_marksman', name: '냉철한 사수', icon: '➶',
    desc: '후열에서 숨을 고르고 쏜다. 공격 +6%, 치명 +4%.',
    effect: { atk: 0.06, crit: 0.04 }, from: 'battle'
  },
  t_guardian: {
    id: 't_guardian', name: '엄호의 손', icon: '⛨',
    desc: '동료의 앞을 막아섰다. 방어 +10%, 마법 저항 +6%.',
    effect: { def: 0.10, res: 0.06 }, from: 'battle'
  },
  t_duelist: {
    id: 't_duelist', name: '대련의 기질', icon: '✦',
    desc: '성역의 대련장에서 자랐다. 공격 +5%, 속도 +4%.',
    effect: { atk: 0.05, spd: 0.04 }, from: 'spar'
  },
  t_iron_will: {
    id: 't_iron_will', name: '강철 의지', icon: '◆',
    desc: '동료가 쓰러지는 걸 견뎠다. 방어 +6%, 마법 저항 +6%.',
    effect: { def: 0.06, res: 0.06 }, from: 'battle'
  },
  t_blooded: {
    id: 't_blooded', name: '피 묻은 검', icon: '☩',
    desc: '적을 베고 살아 돌아왔다. 공격 +9%.',
    effect: { atk: 0.09 }, from: 'battle'
  },
  t_calm: {
    id: 't_calm', name: '고요한 숨', icon: '◇',
    desc: '갈등 속에서도 중심을 잡는다. 마법 +7%, 마법 저항 +5%.',
    effect: { mag: 0.07, res: 0.05 }, from: 'spar'
  }
};

export const TRAIT_LIST = ['t_survival', 't_vanguard', 't_marksman', 't_guardian', 't_duelist', 't_iron_will', 't_blooded', 't_calm'];

// 전투 경험 → 특성 각성 문턱(누적). 3개까지.
export const TRAIT_STEPS = [140, 420, 900];
export const TRAIT_MAX = 3;

export const REGIMES = {
  strict: {
    id: 'strict', name: '엄격 통제', short: '통제',
    desc: '사적 결투를 금한다. 갈등이 줄고 훈련 효율이 오르지만, 사기가 눌린다.',
    conflict: 0.45, spar: 0.75, train: 1.25, morale: -1, injury: 0.5
  },
  balanced: {
    id: 'balanced', name: '균형', short: '균형',
    desc: '막지도 부추기지도 않는다. 성역이 스스로 굴러간다.',
    conflict: 1.0, spar: 1.0, train: 1.0, morale: 0, injury: 1.0
  },
  loose: {
    id: 'loose', name: '약육강식', short: '방임',
    desc: '강한 자가 이긴다. 대련과 결투가 늘고 특성이 빨리 깨어나지만, 부상과 죽음도 늘어난다.',
    conflict: 1.9, spar: 1.7, train: 0.85, morale: 1, injury: 2.2
  }
};

export const REGIME_LIST = ['strict', 'balanced', 'loose'];
