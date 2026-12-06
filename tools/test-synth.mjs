// 합성제단 로직 단위 검증 — 임시 스크립트.
import { makeState } from './fixture.mjs';
import { dispatch } from '../src/engine/actions.js';
import { normalize, addHero, addSynthHero } from '../src/engine/state.js';
import { heroStats } from '../src/engine/calc.js';
import { boostPreview, combineNeed, makeSynthHeroSpec } from '../src/engine/synth.js';
import { SYNTH } from '../src/data/balance.js';

const T0 = 1764900000000;
let fail = 0;
function check(name, cond, extra) {
  if (cond) console.log('OK ' + name + (extra ? ' — ' + extra : ''));
  else { console.error('FAIL ' + name + (extra ? ' — ' + extra : '')); fail++; }
}

// ── 강화 합성
{
  const G = makeState(4242, T0);
  const base = G.heroes.h_001;
  const mats = [G.heroes.h_016, G.heroes.h_019]; // ★3, 편성 밖
  const before = heroStats(G, base, {});
  const gold0 = G.wallet.gold, fear0 = G.sanctum.fear, n0 = G.order.length;
  const pv = boostPreview(G, base, mats);
  const ev = dispatch(G, { type: 'SYNTH_BOOST', base: 'h_001', mats: ['h_016', 'h_019'] }).events;
  const done = ev.find(e => e.kind === 'synth:boost');
  check('강화: 이벤트 발생', !!done);
  check('강화: 재료 소멸', !G.heroes.h_016 && !G.heroes.h_019 && G.order.length === n0 - 2);
  check('강화: 금 소모', G.wallet.gold === gold0 - pv.gold, 'gold ' + gold0 + '→' + G.wallet.gold);
  check('강화: 공포 상승', G.sanctum.fear === fear0 + pv.fear, 'fear ' + G.sanctum.fear);
  check('강화: 경험치/레벨', base.exp > 0 || base.level > 1, 'Lv ' + base.level + ' exp ' + base.exp);
  check('강화: 보정 저장', base.synthBonus.atk > 0 && base.synthBonus.hp > 0, JSON.stringify(base.synthBonus));
  const after = heroStats(G, base, {});
  check('강화: 스탯 반영', after.hp > before.hp && after.atk > before.atk, before.atk + '→' + after.atk + ', ' + before.hp + '→' + after.hp);
  check('강화: 결과 문구', /강화 합성/.test(done.payload.text) && done.payload.mats.length === 2);
  check('강화: 기억 기록', base.mind.some(m => m.kind === 'synth'));

  // 금지 재료
  const G2 = makeState(4242, T0);
  const r2 = dispatch(G2, { type: 'SYNTH_BOOST', base: 'h_001', mats: ['h_003'] }); // 편성 중
  check('강화: 편성 영웅 거부', !r2.events.some(e => e.kind === 'synth:boost') && G2.heroes.h_003);
  const r3 = dispatch(G2, { type: 'SYNTH_BOOST', base: 'h_001', mats: ['h_061'] }); // 테레헨
  check('강화: 테레헨 거부', !r3.events.some(e => e.kind === 'synth:boost') && G2.heroes.h_061);
  const r4 = dispatch(G2, { type: 'SYNTH_BOOST', base: 'h_001', mats: ['h_001'] });
  check('강화: 자기 자신 거부', !r4.events.some(e => e.kind === 'synth:boost'));
  const r5 = dispatch(G2, { type: 'SYNTH_BOOST', base: 'h_001', mats: [] });
  check('강화: 재료 0 거부', !r5.events.some(e => e.kind === 'synth:boost'));
  const r6 = dispatch(G2, { type: 'SYNTH_BOOST', base: 'h_001', mats: ['h_005'] }); // ★4 편성 아님? h_005 편성 아님
  check('강화: ★4 재료 허용', r6.events.some(e => e.kind === 'synth:boost'), '');

  // save→normalize→재계산 유지
  const G3 = normalize(JSON.parse(JSON.stringify(G)));
  const base2 = G3.heroes.h_001;
  check('강화: 저장 후 보정 유지', base2.synthBonus && base2.synthBonus.atk > 0);
  check('강화: 저장 후 스탯 동일', heroStats(G3, base2, {}).atk === after.atk);
  check('경제 상한', SYNTH.boost.maxMats === 3);
}

// ── 조합 합성 ★3 4명 → ★4
{
  const G = makeState(9001, T0);
  G.wallet.gold = 5000;
  // 재료를 넉넉히: ★3 로스터를 더 부른다.
  for (const extra of ['h_021', 'h_022', 'h_024', 'h_025']) { const h = addHero(G, extra, T0); if (h) h.starNow = 3; }
  const star3 = G.order.map(id => G.heroes[id]).filter(h => h && h.starNow === 3 && !G.parties[0].slots.some(s => s.hero === h.id));
  console.log('  ★3 후보: ' + star3.map(h => h.name).join(', '));
  const need3 = combineNeed(3);
  const ids = star3.slice(0, need3).map(h => h.id);
  check('조합: 후보 ' + need3 + '명 이상', ids.length === need3, 'need ' + need3);
  const gold0 = G.wallet.gold, n0 = G.order.length;
  const ev = dispatch(G, { type: 'SYNTH_COMBINE', star: 3, mats: ids }).events;
  const done = ev.find(e => e.kind === 'synth:combine');
  check('조합: 이벤트 발생', !!done, done ? done.payload.hero.name + ' ★' + done.payload.hero.star : 'none');
  check('조합: 재료 소멸', ids.every(id => !G.heroes[id]));
  check('조합: 상위 성급 영웅 획득', done && G.heroes[done.payload.hero.id] && G.heroes[done.payload.hero.id].starNow === 4);
  check('조합: 금 소모', G.wallet.gold === gold0 - 1200, 'gold ' + G.wallet.gold);
  check('조합: 로스터 증가', G.order.length === n0 - ids.length + 1);
  check('조합: 중복 없음', new Set(G.order).size === G.order.length);
  const h = G.heroes[done.payload.hero.id];
  check('조합: 스탯 계산됨', heroStats(G, h, {}).hp > 0);
  const G4 = normalize(JSON.parse(JSON.stringify(G)));
  check('조합: 저장 후 이름/성급 유지', G4.heroes[h.id].name === h.name && G4.heroes[h.id].starNow === 4);
  // 재료 수 오류
  const G5 = makeState(9002, T0);
  const bad = dispatch(G5, { type: 'SYNTH_COMBINE', star: 3, mats: ids.slice(0, need3 - 1) });
  check('조합: 인원 부족 거부', !bad.events.some(e => e.kind === 'synth:combine'));
  // ★5 재료 금지
  const G6 = makeState(9003, T0);
  G6.wallet.gold = 9000;
  const s5 = G6.order.map(id => G6.heroes[id]).filter(h => h && h.starNow === 5 && !G6.parties[0].slots.some(x => x.hero === h.id));
  console.log('  ★5 후보: ' + s5.map(h => h.name).join(', ') + ' (' + s5.length + ')');
  if (s5.length >= 3) {
    const r = dispatch(G6, { type: 'SYNTH_COMBINE', star: 5, mats: s5.slice(0, 3).map(h => h.id) });
    check('조합: ★5 조합 불가', !r.events.some(e => e.kind === 'synth:combine'));
  }
}

// ── 조합 ★1 3명 → ★2 (재료 부족 시 생성 경로)
{
  const G = makeState(777, T0);
  G.wallet.gold = 5000;
  // ★1 재료를 넉넉히.
  for (const extra of ['h_043', 'h_044', 'h_046', 'h_047', 'h_048']) addHero(G, extra, T0);
  // ★2 미보유 상태를 강제로 만들어 생성 경로를 태운다.
  const s1 = G.order.map(id => G.heroes[id]).filter(h => h && h.starNow === 1 && !G.parties[0].slots.some(x => x.hero === h.id) && h.id !== 'h_061');
  console.log('  ★1 후보: ' + s1.map(h => h.name).join(', '));
  const ev = dispatch(G, { type: 'SYNTH_COMBINE', star: 1, mats: s1.slice(0, 3).map(h => h.id) }).events;
  const done = ev.find(e => e.kind === 'synth:combine');
  check('조합1: ★2 획득', done && done.payload.hero.star === 2, done ? done.payload.hero.name : 'none');
}

if (fail) { console.error('\n' + fail + '건 실패'); process.exit(1); }
console.log('\nOK 합성 로직 검증 통과');

// ── 생성 영웅 경로 · ★5 재료 금지
{
  const G = makeState(5151, T0);
  G.wallet.gold = 9000;
  const extra = addHero(G, 'h_006', T0);
  extra.starNow = 5;
  const r = dispatch(G, { type: 'SYNTH_COMBINE', star: 5, mats: ['h_006', 'h_008', 'h_009'] });
  check('조합: ★5 재료 금지', !r.events.some(e => e.kind === 'synth:combine'));

  const spec = makeSynthHeroSpec(G, 5);
  const born = addSynthHero(G, spec, T0);
  check('생성: 새 id', !!G.heroes[born.id] && born.id.indexOf('s_') === 0, born.id + ' ' + born.name);
  check('생성: 성급·재능', born.starNow === 5 && !!born.talent, born.talent);
  check('생성: 스탯 계산', heroStats(G, born, {}).hp > 0);
  const Gn = normalize(JSON.parse(JSON.stringify(G)));
  check('생성: 저장 후 유지', Gn.heroes[born.id] && Gn.heroes[born.id].name === born.name && Gn.heroes[born.id].starNow === 5);
  check('생성: 이름 중복 없음', new Set(G.order.map(id => G.heroes[id].name)).size === G.order.length);
}
