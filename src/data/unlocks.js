// 해금 사다리 38항목 (v1.0). 기능 노출은 코드가 아니라 이 데이터가 정한다.
export const UNLOCKS = [
  { id: 'summon_circle', n: 1, trigger: { type: 'start' }, opens: ['screen.summon_circle', 'tab.summon', 'tab.heroes'], card: { title: '소환진', line: '누르세요. 이름이 불려옵니다.' }, tryIt: 'summon.open' },
  { id: 'fairy', n: 2, trigger: { type: 'start', delay: 3 }, opens: [], card: { title: '관리 요정 리셀', line: '저는 이 성역의 관리 요정, 리셀입니다.' }, tryIt: null },
  { id: 'climb_basic', n: 3, trigger: { type: 'tutorialDone' }, opens: ['tab.tower', 'tower.climb1'], card: { title: '1층으로', line: '1층으로 가시면 됩니다. 한 번만 보여드릴게요.' }, tryIt: 'tower.open' },
  { id: 'stance_basic', n: 4, trigger: { type: 'floorClear', value: 1 }, opens: ['battle.stance2'], card: { title: '전술 태세', line: '전투 중에 두 개만 쓰시면 됩니다. 돌격과 수비.' }, tryIt: 'battle.stance' },
  { id: 'expedition', n: 5, trigger: { type: 'floorClear', value: 2 }, opens: ['tower.expedition'], card: { title: '출격', line: '닫으셔도 됩니다. 다녀오게 하죠.' }, tryIt: 'delegation.open' },
  { id: 'battle_log', n: 6, trigger: { type: 'floorClear', value: 3 }, opens: ['battle.log', 'tab.log'], card: { title: '전투 기록', line: '누가 뭘 했는지 적어둡니다.' }, tryIt: 'log.open' },
  { id: 'shop_basic', n: 7, trigger: { type: 'floorClear', value: 4 }, opens: ['screen.shop'], card: { title: '상점', line: '현질은 없습니다. 게임 재화만 씁니다.' }, tryIt: 'shop.open' },
  { id: 'memorial', n: 8, trigger: { type: 'firstDeath' }, opens: ['log.memorial'], card: { title: '추모록', line: '…이름을 적어두겠습니다.' }, tryIt: 'log.memorial' },
  { id: 'autonomy', n: 9, trigger: { type: 'bossClear', value: 5 }, opens: ['lobby.autonomy'], card: { title: '자율 행동', line: '애들이 뭐 하고 있는지 보세요.' }, tryIt: 'lobby.open' },
  { id: 'room_name', n: 10, trigger: { type: 'bossClear', value: 5, after: 'autonomy' }, opens: ['lobby.roomname'], card: { title: '성역의 이름', line: '이제 이름을 주세요.' }, tryIt: 'lobby.roomname' },
  { id: 'lobby_free', n: 11, trigger: { type: 'bossClear', value: 5, after: 'room_name' }, opens: ['tab.lobby', 'lobby.build'], card: { title: '자유 배치', line: '빈 터에 하나 올려볼까요.' }, tryIt: 'lobby.build' },
  { id: 'facility_core', n: 12, trigger: { type: 'bossClear', value: 5, after: 'lobby_free' }, opens: ['facility.lodging', 'facility.mess', 'facility.forge'], card: { title: '식당·대장간·숙소', line: '밥·장비·잠자리. 셋이면 시작입니다.' }, tryIt: 'lobby.build' },
  { id: 'delegation_basic', n: 13, trigger: { type: 'bossClear', value: 5, after: 'lobby_built_once' }, opens: ['lobby.delegation'], card: { title: '요정에게 맡기기', line: '제가 대신 돌려둘까요. 보스는 안 갑니다.' }, tryIt: 'delegation.open' },
  { id: 'daydungeon', n: 14, trigger: { type: 'floorClear', value: 6 }, opens: ['tower.daydungeon'], card: { title: '요일 던전', line: '화요일이면 불, 수요일이면 물. 오늘은 무슨 날이죠?' }, tryIt: 'daydungeon.open' },
  { id: 'ascend', n: 15, trigger: { type: 'floorClear', value: 7 }, opens: ['modal.ascend'], card: { title: '승급', line: '만렙이 되면 더 오를 수 있습니다.' }, tryIt: 'hero.ascend' },
  { id: 'party2', n: 16, trigger: { type: 'floorClear', value: 8 }, opens: ['party.slot2'], card: { title: '2파티', line: '한 파티로는 한계가 오죠.' }, tryIt: 'hero.party2' },
  { id: 'hostility', n: 17, trigger: { type: 'floorClear', value: 9 }, opens: ['hero.hostility'], card: { title: '적대', line: '영웅들도 서로 싫어합니다.' }, tryIt: null },
  { id: 'fusion', n: 18, trigger: { type: 'bossClear', value: 10 }, opens: ['modal.fusion'], card: { title: '합성', line: '이건… 영웅이 사라집니다. 제가 말릴 수는 없습니다.' }, tryIt: 'hero.fusion' },
  { id: 'delegation_daydungeon', n: 19, trigger: { type: 'bossClear', value: 10 }, opens: ['delegation.mixed'], card: { title: '요일 기억', line: '오늘 무슨 날인지 제가 기억하겠습니다.' }, tryIt: 'delegation.open' },
  { id: 'tactics', n: 20, trigger: { type: 'floorClear', value: 11 }, opens: ['facility.tactics', 'battle.hint'], card: { title: '전술소', line: '상대를 알아야 이깁니다.' }, tryIt: null },
  { id: 'interference_1', n: 21, trigger: { type: 'floorClear', value: 12 }, opens: ['battle.interference2'], card: { title: '간섭력', line: '당신의 손이 닿습니다.' }, tryIt: 'battle.interference' },
  { id: 'bonus_hint', n: 22, trigger: { type: 'bonusGoal', value: 13 }, opens: ['floor.bonus'], card: { title: '보너스 목표', line: '곁일도 하면 도움이 됩니다.' }, tryIt: null },
  { id: 'floor2', n: 23, trigger: { type: 'bossClear', value: 15 }, opens: ['lobby.layer2'], card: { title: '성역 2층', line: '위층도 씁시다.' }, tryIt: 'lobby.layer' },
  { id: 'party3', n: 24, trigger: { type: 'floorClear', value: 16 }, opens: ['party.slot3'], card: { title: '3파티', line: '셋이면 뭐든 됩니다.' }, tryIt: null },
  { id: 'delegation_scout', n: 25, trigger: { type: 'floorClear', value: 17 }, opens: ['delegation.scout'], card: { title: '정찰', line: '새 길은 보스 앞까지만 가 보겠습니다.' }, tryIt: 'delegation.open' },
  { id: 'interference_full', n: 26, trigger: { type: 'floorClear', value: 18 }, opens: ['battle.interference4'], card: { title: '구제', line: '이제 살릴 수 있습니다.' }, tryIt: null },
  { id: 'raid3', n: 27, trigger: { type: 'floorClear', value: 20 }, opens: ['battle.raid3'], card: { title: '3파티 레이드', line: '한 파티로는 안 됩니다. 셋을 보내세요.' }, tryIt: 'tower.raid' },
  { id: 'delegation_party', n: 28, trigger: { type: 'bossClear', value: 20 }, opens: ['delegation.party'], card: { title: '다파티 위임', line: '이제 셋을 동시에 굴려도 됩니다. 보스는 여전히 안 갑니다.' }, tryIt: null },
  { id: 'inscription', n: 29, trigger: { type: 'floorClear', value: 25 }, opens: ['hero.inscription'], card: { title: '도호', line: '칼날에 새겨진 힘이 있습니다.' }, tryIt: null },
  { id: 'school', n: 30, trigger: { type: 'floorClear', value: 30 }, opens: ['facility.school'], card: { title: '모집소', line: '다른 성역에 쓸 만한 아이가 있습니다.' }, tryIt: null },
  { id: 'exceed', n: 31, trigger: { type: 'bossClear', value: 35 }, opens: ['battle.exceed'], card: { title: '익시드', line: '…그걸 쓰면 당신 몸이 상합니다.' }, tryIt: null },
  { id: 'floor3', n: 32, trigger: { type: 'bossClear', value: 35 }, opens: ['lobby.layer3'], card: { title: '성역 3층', line: '공격대는 위층에 살게 하죠.' }, tryIt: null },
  { id: 'festival', n: 33, trigger: { type: 'floorClear', value: 45 }, opens: ['event.festival'], card: { title: '성좌 축제', line: '축제가 열렸습니다. 5성은 못 나갑니다.' }, tryIt: null },
  { id: 'floor4', n: 34, trigger: { type: 'floorClear', value: 55 }, opens: ['lobby.layer4'], card: { title: '성역 4층', line: '1파티는 여기 살면 됩니다.' }, tryIt: null },
  { id: 'fragment_warn', n: 35, trigger: { type: 'floorClear', value: 70 }, opens: [], card: { title: '파편 예고', line: '위에는… 그게 있습니다.' }, tryIt: null },
  { id: 'fragment', n: 36, trigger: { type: 'floorClear', value: 80 }, opens: [], card: { title: '파편', line: '약점이 바뀝니다. 외우지 마세요.' }, tryIt: null },
  { id: 'seven_star', n: 37, trigger: { type: 'bossClear', value: 90 }, opens: [], card: { title: '거역의 서', line: '…당신, 이 게임 바깥에서 왔지.' }, tryIt: null },
  { id: 'ending_branch', n: 38, trigger: { type: 'floorClear', value: 100 }, opens: [], card: { title: '엔딩', line: '내려갈까요, 더 오를까요.' }, tryIt: null }
];

export const UNLOCK_BY_ID = {};
for (let i = 0; i < UNLOCKS.length; i++) UNLOCK_BY_ID[UNLOCKS[i].id] = UNLOCKS[i];

// 0층부터 열려 있는 것
export const START_UNLOCKS = ['summon_circle', 'fairy'];
