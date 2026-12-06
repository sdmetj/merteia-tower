// 아이템 — 전부 게임 재화로만 얻는다. kind: secret·stone·potion·food·gift·purify·material
// icon: assets/item/*.webp 도트 아이콘 (160px)
export const ITEMS = {
  it_hilts: {
    id: 'it_hilts', name: '빛바랜 흑철 검집', kind: 'secret', icon: 'assets/item/hilts.webp',
    desc: '어디서나 굴러다니는 낡은 검집. 안에 칼은 없습니다.',
    use: '영웅에게 건넵니다.',
    price: 250, sell: 30
  },
  it_oathstone: {
    id: 'it_oathstone', name: '무명의 서약석', kind: 'gift', icon: 'assets/item/oath.webp',
    desc: '이름 없는 자의 서약이 담긴 돌. 건네면 신뢰가 오릅니다.',
    use: '신뢰 +8, 투지 +6.', price: 180, sell: 25
  },
  it_promote: {
    id: 'it_promote', name: '승급석', kind: 'stone', icon: 'assets/item/promote.webp',
    desc: '승급 의식에 쓰는 돌. 레벨 상한에 닿은 영웅에게 바치면 성급이 오릅니다.',
    use: '승급 의식에 씁니다. (레벨 상한 필요)', price: 900, sell: 120
  },
  it_potion: {
    id: 'it_potion', name: '회복 물약', kind: 'potion', icon: 'assets/item/potion.webp',
    desc: '상처를 덮는 약. 부상 기간을 줄여 줍니다.',
    use: '부상을 낫추고 HP를 회복합니다.', price: 60, sell: 12
  },
  it_meal: {
    id: 'it_meal', name: '비상식량', kind: 'food', icon: 'assets/item/meal.webp',
    desc: '성역 부엌에서 구운 말린 빵. 피로를 크게 덜어 줍니다.',
    use: '피로 −45, 사기 +6.', price: 45, sell: 8
  },
  it_purify: {
    id: 'it_purify', name: '정화의 물', kind: 'purify', icon: 'assets/item/purify.webp',
    desc: '오염을 씻어 내는 성수. 진짜 기록을 본 자에게만 듣습니다.',
    use: '오염 −50, 오염 상태를 풉니다.', price: 400, sell: 40
  },
  it_regen: {
    id: 'it_regen', name: '재생석 조각', kind: 'material', icon: 'assets/item/regen.webp',
    desc: '빛을 머금은 녹색 결정. 기록의 방에서 씁니다.',
    use: '재생석 보관함을 늘립니다.', price: 320, sell: 60
  },
  it_sword: { id: 'it_sword', name: '낡은 철검', kind: 'gear', slot: 'weapon', icon: 'assets/item/sword.webp', effect: { atk: 0.08 }, desc: '전열의 손에 쥐어 줍니다. 공격 +8%.', price: 240, sell: 30 },
  it_bow: { id: 'it_bow', name: '사냥꾼의 활', kind: 'gear', slot: 'weapon', icon: 'assets/item/bow.webp', effect: { atk: 0.06, spd: 0.04 }, desc: '후열의 시야를 넓혀 줍니다. 공격 +6%, 속도 +4%.', price: 240, sell: 30 },
  it_staff: { id: 'it_staff', name: '제자의 지팡이', kind: 'gear', slot: 'weapon', icon: 'assets/item/staff.webp', effect: { mag: 0.10 }, desc: '마법 +10%.', price: 240, sell: 30 },
  it_wood: { id: 'it_wood', name: '목재', kind: 'material', icon: 'assets/item/wood.webp', desc: '시설 재료.', price: 5, sell: 2 },
  it_ore: { id: 'it_ore', name: '광석', kind: 'material', icon: 'assets/item/ore.webp', desc: '단련·건설 재료.', price: 20, sell: 8 }
};

export const ITEM_LIST = ['it_hilts', 'it_oathstone', 'it_promote', 'it_potion', 'it_meal', 'it_purify', 'it_sword', 'it_bow', 'it_staff'];
export const SHOP_ITEMS = ['it_hilts', 'it_oathstone', 'it_promote', 'it_potion', 'it_meal', 'it_purify', 'it_sword', 'it_bow', 'it_staff'];
