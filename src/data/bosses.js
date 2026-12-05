// 보스 정의 — 5층 단위. gimmick은 UI 힌트 카드 문구.
export const BOSSES = {
  b_05: { id: 'b_05', base: 'goblin', name: '고블린 무리', floor: 5, art: 'mon/goblin', gimmick: '3방향 웨이브 · 후열 침투', hint: '후열은 30초마다 침투한다. 수비 태세로 받아라.', hpMul: 0.9, atkMul: 0.75 },
  b_10: { id: 'b_10', base: 'blackpriest', name: '검은 사제', floor: 10, art: 'mon/wraith', gimmick: '성문 뒤에서 힐 · 거점 HP', hint: '사제를 먼저 끊어라. 성문은 버티지만 힐은 못 버틴다.', hpMul: 1.2, atkMul: 1.0 },
  b_15: { id: 'b_15', base: 'guard', name: '추격대장', floor: 15, art: 'unit/enemy_guard', gimmick: '매복 2회 · 사절 호위', hint: '사절이 앞서면 매복이 열린다. 핀으로 모여라.', hpMul: 1.3, atkMul: 1.1 },
  b_20: { id: 'b_20', base: 'dragon', name: '흑철룡 카이라', floor: 20, art: 'mon/dragon', gimmick: '3페이즈 · 브레스 전조 2초', hint: '브레스 전조 2초. 강제 후퇴는 30. 한 번은 살릴 수 있다.', hpMul: 3.4, atkMul: 1.5 },
  b_25: { id: 'b_25', base: 'golem', name: '심연의 문지기', floor: 25, art: 'mon/golem', gimmick: '오브젝트 점령', hint: '문지기는 느리다. 거점을 먼저 잡아라.', hpMul: 3.6, atkMul: 1.5 },
  b_30: { id: 'b_30', base: 'golem', name: '고대 석상', floor: 30, art: 'mon/golem', gimmick: '빛을 피하면 약화', hint: '석상은 빛을 피한다. 마법을 아껴라.', hpMul: 3.8, atkMul: 1.55 },
  b_35: { id: 'b_35', base: 'serpent', name: '수신룡 크타아트', floor: 35, art: 'mon/serpent', gimmick: '수중 이동 · 히든 스테이지', hint: '물길에서 발이 묶인다. 이동을 아껴라.', hpMul: 4.2, atkMul: 1.7 },
  b_40: { id: 'b_40', base: 'guard', name: '교단군 사령관', floor: 40, art: 'unit/enemy_guard', gimmick: '오브젝트 탈취 · 제한 시간 연장', hint: '점령 1개당 20초가 늘어난다.', hpMul: 4.4, atkMul: 1.75 },
  b_45: { id: 'b_45', base: 'ghost', name: '열쇠의 수호자', floor: 45, art: 'mon/ghost', gimmick: '운반자 사망 즉시 실패', hint: '가장 단단한 자가 열쇠를 들어라.', hpMul: 4.6, atkMul: 1.8 },
  b_50: { id: 'b_50', base: 'spider', name: '알의 어머니', floor: 50, art: 'mon/spider', gimmick: '오브젝트 보호 + 알 파괴', hint: '알을 먼저 깨면 유충이 쏟아진다. 순서를 정하라.', hpMul: 5.0, atkMul: 1.9 },
  b_80: { id: 'b_80', base: 'wisp', name: '무한의 파편', floor: 80, art: 'mon/wisp', gimmick: '속성 약점 매 턴 변화', hint: '약점이 바뀐다. 외우지 마세요.', hpMul: 8.0, atkMul: 2.6 },
  b_90: { id: 'b_90', base: 'dragon', name: '파편 군주', floor: 90, art: 'mon/dragon', gimmick: '아군 스킬 봉인 10초', hint: '스킬이 봉인된다. 평타로 버텨라.', hpMul: 9.0, atkMul: 2.8 }
};

export const BOSS_FLOORS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
