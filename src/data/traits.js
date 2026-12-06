// 특성 — 전투 경험·대련·기억으로 각성한다. effect는 비율.
export const TRAITS = {
  t_survival: { id: 't_survival', name: '생존 본능', icon: '✚', desc: '죽음의 문턱에서 살아남았습니다. HP +8%, 방어 +6%.', effect: { hp: 0.08, def: 0.06 } },
  t_vanguard: { id: 't_vanguard', name: '선봉의 감각', icon: '⚔', desc: '전열에서 가장 오래 버텼습니다. 공격 +7%, HP +4%.', effect: { atk: 0.07, hp: 0.04 } },
  t_marksman: { id: 't_marksman', name: '냉철한 사수', icon: '➶', desc: '후열에서 숨을 고르고 쏩니다. 공격 +6%, 치명 +4%.', effect: { atk: 0.06, crit: 0.04 } },
  t_guardian: { id: 't_guardian', name: '엄호의 손', icon: '⛨', desc: '동료의 앞을 막아섰습니다. 방어 +10%, 저항 +6%.', effect: { def: 0.10, res: 0.06 } },
  t_duelist: { id: 't_duelist', name: '대련의 기질', icon: '✦', desc: '성역의 대련장에서 자랐습니다. 공격 +5%, 속도 +4%.', effect: { atk: 0.05, spd: 0.04 } },
  t_iron_will: { id: 't_iron_will', name: '강철 의지', icon: '◆', desc: '동료가 쓰러지는 걸 견뎠습니다. 방어 +6%, 저항 +6%.', effect: { def: 0.06, res: 0.06 } },
  t_blooded: { id: 't_blooded', name: '피 묻은 검', icon: '☩', desc: '적을 베고 살아 돌아왔습니다. 공격 +9%.', effect: { atk: 0.09 } },
  t_calm: { id: 't_calm', name: '고요한 숨', icon: '◇', desc: '갈등 속에서도 중심을 잡습니다. 마법 +7%, 저항 +5%.', effect: { mag: 0.07, res: 0.05 } },
  t_witness: { id: 't_witness', name: '목격자', icon: '◉', desc: '재생석을 오래 봤습니다. 속도 +6%, 치명 +3%.', effect: { spd: 0.06, crit: 0.03 } },
  t_purged: { id: 't_purged', name: '남겨진 자', icon: '✝', desc: '동료가 처분되는 것을 봤습니다. 공포가 몸에 남았습니다. 공격 +5%, 저항 −3%.', effect: { atk: 0.05, res: -0.03 } },
  t_bloom: { id: 't_bloom', name: '개화', icon: '❖', desc: '숨은 재능이 피어났습니다. 공격 +12%, HP +8%.', effect: { atk: 0.12, hp: 0.08 } }
};

export const TRAIT_LIST = ['t_survival', 't_vanguard', 't_marksman', 't_guardian', 't_duelist', 't_iron_will', 't_blooded', 't_calm', 't_witness', 't_purged'];
export const TRAIT_STEPS = [60, 200, 480];
export const TRAIT_MAX = 3;

// 규율 — 실패 3단과 보상에 직접 반영된다.
export const REGIMES = {
  strict: { id: 'strict', name: '엄격 통제', short: '엄격', desc: '후퇴를 막고 보상을 올립니다. 대신 죽음이 늘고 사기가 눌립니다.' },
  balanced: { id: 'balanced', name: '균형', short: '균형', desc: '막지도 부추기지도 않습니다. 후퇴가 허용됩니다.' },
  loose: { id: 'loose', name: '약육강식', short: '방임', desc: '대련·결투·특성 각성이 늘고, 죽음도 늘어납니다.' }
};
export const REGIME_LIST = ['strict', 'balanced', 'loose'];

// 서브마스터 자치 법
export const LAWS = {
  strict: { id: 'strict', name: '엄격형', desc: '통금·훈련 의무·위반 처벌. 훈련 +15%, 사적 결투 −50%, 공포 증가.', death: 0.04, train: 1.15, fear: 6 },
  warm: { id: 'warm', name: '온정형', desc: '식사 우선·부상자 보호. 회복 +20%, 결속 상승.', death: -0.02, train: 0.95, fear: -3 },
  free: { id: 'free', name: '자유형', desc: '마력 최소·대련 자유. 특성 각성 +15%, 결투 잦음.', death: 0.02, train: 1.0, fear: 1 },
  pragma: { id: 'pragma', name: '실리형', desc: '성과 중심·층 배정 경쟁. 보상 +10%, 소외 파벌 불만.', death: 0.0, train: 1.08, fear: 3 }
};
export const LAW_LIST = ['strict', 'warm', 'free', 'pragma'];
