import { esc, fmt } from '../dom.js';
import { FACILITIES } from '../../data/facilities.js';
import { REGIMES, REGIME_LIST, TRAITS } from '../../data/traits.js';
import { levelOf, facilityEffect, buildCost, canAffordCost, synergies } from '../../engine/lobby.js';
import { partyCP, heroCP } from '../../engine/calc.js';
import { isOpen } from '../../engine/progression.js';
import { JOBS } from '../../data/jobs.js';
import { STAR_NAME } from '../../data/balance.js';

const GLYPH = {
  gate: '⚔', summon: '✦', plaza: '◇', lodging: '⌂', training: '⚑', mess: '♨', forge: '⚒',
  tactics: '▣', altar: '✧', memorial: '☩', fountain: '≈', armory: '⛨', research: '⌕', alchemy: '⚗', school: '✎'
};

export function openFacility(app, id) {
  const G = app.G;
  const def = FACILITIES[id];
  if (!def) return;
  const lv = levelOf(G, id) || 1;
  let html = '<div class="row" style="gap:11px;align-items:flex-start">' +
    '<div class="portrait" style="display:flex;align-items:center;justify-content:center;font-size:26px;color:var(--gold)">' + (GLYPH[id] || '◆') + '</div>' +
    '<div class="grow"><div class="tiny gold" style="letter-spacing:.1em">' + (def.lvMax > 1 ? 'Lv ' + lv + ' / ' + def.lvMax : '성역 시설') + '</div>' +
    '<h1 style="font-size:19px;margin:1px 0 2px">' + esc(def.name) + '</h1>' +
    '<div class="small muted">' + esc(def.desc) + '</div></div></div>';

  html += '<div class="card tight" style="margin-top:10px">' + bodyFor(G, id, lv) + '</div>';

  if (id === 'gate') {
    html += '<button class="btn primary wide" id="fGo" style="margin-top:8px">탑으로 — ' + G.progress.floor + '층</button>';
    html += '<div class="small muted" style="margin-top:6px;text-align:center">최고 기록 ' + (G.progress.bestFloor || 0) + '층 · 열린 층 ' + Math.min(100, G.progress.bestFloor + 1) + '층</div>';
  } else if (id === 'summon') {
    html += '<button class="btn primary wide" id="fGo" style="margin-top:8px">이름을 부른다</button>';
    html += '<div class="small muted" style="margin-top:6px;text-align:center">보유 ' + G.order.length + ' / 60명 · 뫼비우스 파편 ' + fmt(G.wallet.fragment) + '</div>';
  } else if (id === 'lodging') {
    const restDone = G.delegation.today.rest;
    html += '<button class="btn ' + (restDone ? 'ghost' : 'primary') + ' wide" id="fRest" ' + (restDone ? 'disabled' : '') + ' style="margin-top:8px">' + (restDone ? '오늘은 이미 쉬었다' : '숙소에서 쉰다 — 피로 −35') + '</button>';
  } else if (id === 'mess') {
    const used = G.delegation.today.feast || 0;
    html += '<button class="btn ' + (used >= 2 ? 'ghost' : 'primary') + ' wide" id="fFeast" ' + (used >= 2 ? 'disabled' : '') + ' style="margin-top:8px">함께 먹는다 · 120골드 · 곡물 2 — 사기 +12 (' + used + '/2)</button>';
  } else if (id === 'training') {
    const used = G.delegation.today.train || 0;
    html += '<button class="btn ' + (used >= 3 ? 'ghost' : 'primary') + ' wide" id="fTrain" ' + (used >= 3 ? 'disabled' : '') + ' style="margin-top:8px">파티 훈련 · 150골드 — EXP +80 (' + used + '/3)</button>';
  } else if (id === 'tactics') {
    html += '<button class="btn amber wide" id="fRegime" style="margin-top:8px">성역 규율 정하기 — ' + esc(REGIMES[G.master.regime].name) + '</button>';
  } else if (id === 'altar') {
    html += '<button class="btn primary wide" id="fGoHeroes" style="margin-top:8px">영웅 · 승급 / 합성</button>';
  } else if (id === 'memorial') {
    html += '<button class="btn wide" id="fLog" style="margin-top:8px">추모록 열기</button>';
  } else if (id === 'forge') {
    html += '<div class="tiny muted" style="margin-top:8px">단련할 영웅 — 250골드 · 광석 6 · 잠재력 +1%</div>';
    const list = G.order.map(function (x) { return G.heroes[x]; }).filter(function (h) { return h && h.status !== 'dead' && h.potential < 0.15; }).slice(0, 6);
    html += '<div class="scroll-x" style="margin-top:6px">';
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const d = G.heroes[h.id];
      html += '<button class="build-item" data-hone="' + h.id + '" style="min-width:92px"><b>' + esc(h.name) + '</b><span>+' + Math.round(h.potential * 100) + '% · ' + STAR_NAME[h.starNow] + '</span></button>';
    }
    if (list.length === 0) html += '<div class="small muted">더 단련할 영웅이 없습니다.</div>';
    html += '</div>';
  } else if (id === 'plaza') {
    const syn = synergies(G, 1);
    html += '<div class="small muted">영웅들이 이 광장에서 만나고, 대련하고, 때로 부딪힙니다. 규율은 전술소에서 정합니다.</div>';
    if (syn.length) html += '<div class="chips" style="margin-top:7px">' + syn.map(function (s) { return '<span class="chip' + (s.negative ? ' danger' : '') + '">' + esc(s.label) + ' · ' + esc(s.text) + '</span>'; }).join('') + '</div>';
  } else if (id === 'fountain') {
    html += '<div class="small muted">물소리가 성역의 긴장을 조금 낮춘다. 식당과 붙이면 사기 +1/일.</div>';
  }

  html += '<button class="btn ghost wide close" id="fClose" style="margin-top:8px">닫기</button>';
  const sheet = app.open(html);
  const close = function () { app.close(); };
  sheet.querySelector('#fClose').onclick = close;

  const go = sheet.querySelector('#fGo');
  if (go) go.onclick = function () { app.close(); app.go(id === 'gate' ? 'tower' : 'summon'); };
  const rest = sheet.querySelector('#fRest');
  if (rest) rest.onclick = function () { app.act({ type: 'REST' }); app.close(); app.refresh(); };
  const feast = sheet.querySelector('#fFeast');
  if (feast) feast.onclick = function () { app.act({ type: 'FEAST' }); app.close(); app.refresh(); };
  const train = sheet.querySelector('#fTrain');
  if (train) train.onclick = function () { app.act({ type: 'TRAIN' }); app.close(); app.refresh(); };
  const reg = sheet.querySelector('#fRegime');
  if (reg) reg.onclick = function () { app.close(); openRegime(app); };
  const gh = sheet.querySelector('#fGoHeroes');
  if (gh) gh.onclick = function () { app.close(); app.go('heroes'); };
  const lg = sheet.querySelector('#fLog');
  if (lg) lg.onclick = function () { app.close(); app.go('log'); };
  const hone = sheet.querySelectorAll('[data-hone]');
  for (let i = 0; i < hone.length; i++) {
    hone[i].onclick = function () { app.act({ type: 'FORGE_HONE', id: hone[i].getAttribute('data-hone') }); app.close(); app.refresh(); };
  }
}

function bodyFor(G, id, lv) {
  const eff = facilityEffect(G, id);
  let h = '';
  if (id === 'lodging') {
    const ids = Object.keys(G.heroes);
    let tired = 0, sum = 0, n = 0;
    for (let i = 0; i < ids.length; i++) {
      const x = G.heroes[ids[i]];
      if (x.status === 'dead') continue;
      if (x.fatigue >= 70) tired++;
      sum += x.fatigue; n++;
    }
    h += '<div class="row between small"><span>수용</span><b>' + (eff.capacity || 20) + '명</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>지친 영웅</span><b style="color:' + (tired ? 'var(--amber)' : 'var(--text)') + '">' + tired + ' / ' + n + '명</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>평균 피로</span><b>' + Math.round(sum / Math.max(1, n)) + '</b></div>';
  } else if (id === 'mess') {
    h += '<div class="row between small"><span>식사 버프</span><b>+' + Math.round((eff.buff || 0.06) * 100) + '% 공격</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>곡물</span><b>' + (G.wallet.food.grain || 0) + '</b></div>';
  } else if (id === 'training') {
    h += '<div class="row between small"><span>시간당 훈련 EXP</span><b>+' + Math.round(eff.expPerHour || 0) + '</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>자율 대련</span><b style="color:var(--spirit)">활발</b></div>';
  } else if (id === 'forge') {
    h += '<div class="row between small"><span>제작 보정</span><b>+' + Math.round((eff.craft || 0.1) * 100) + '%</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>광석</span><b>' + (G.wallet.mat.ore || 0) + '</b></div>';
  } else if (id === 'tactics') {
    h += '<div class="row between small"><span>파티 슬롯</span><b>' + (eff.party || 1) + '</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>보스 힌트</span><b>' + (eff.hints || lv) + '개</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>현재 규율</span><b class="gold">' + esc(REGIMES[G.master.regime].name) + '</b></div>';
  } else if (id === 'gate') {
    h += '<div class="row between small"><span>현재 층</span><b>' + G.progress.floor + '층</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>열린 층</span><b>' + Math.min(100, G.progress.bestFloor + 1) + '층</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>다음 보스</span><b>' + nextBoss(G) + '</b></div>';
  } else if (id === 'summon') {
    h += '<div class="row between small"><span>뫼비우스 파편</span><b>' + fmt(G.wallet.fragment) + '</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>별의 조각</span><b>' + fmt(G.wallet.shard) + '</b></div>';
    h += '<div class="row between small" style="margin-top:3px"><span>보유 영웅</span><b>' + G.order.length + ' / 60</b></div>';
  } else if (id === 'altar') {
    h += '<div class="small muted">승급은 만렙에서, 합성은 영웅을 영구히 지웁니다. 제단 옆에 숙소를 두면 불만이 늘어납니다.</div>';
  } else if (id === 'memorial') {
    const dead = Object.keys(G.dead);
    if (dead.length === 0) h += '<div class="small muted">아직 이름이 없습니다.</div>';
    for (let i = 0; i < Math.min(4, dead.length); i++) {
      const d = G.dead[dead[i]];
      h += '<div class="row between small" style="margin-top:3px"><span>' + esc(d.name) + '</span><span class="muted">' + esc(d.cause || '탑') + '</span></div>';
    }
  } else if (id === 'plaza') {
    const syn = synergies(G, 1);
    h += '<div class="row between small"><span>인접 시너지</span><b>' + syn.length + '</b></div>';
  } else if (id === 'fountain') {
    h += '<div class="row between small"><span>사기 보정</span><b>+1 / 일</b></div>';
  }
  return h;
}

function nextBoss(G) {
  const f = G.progress.floor;
  for (let i = f; i <= 100; i++) if (i % 5 === 0) return i + '층';
  return '—';
}

export function openRegime(app) {
  const G = app.G;
  const cur = G.master.regime;
  let html = '<h2>성역 규율</h2><div class="small muted">영웅들은 규율에 따라 살아갑니다. 대련·갈등·결투의 빈도와 결과가 달라집니다.</div>';
  for (let i = 0; i < REGIME_LIST.length; i++) {
    const r = REGIMES[REGIME_LIST[i]];
    const on = cur === r.id;
    html += '<button class="card tight" data-reg="' + r.id + '" style="width:100%;text-align:left;display:block;margin-top:8px;' + (on ? 'border-color:var(--gold)' : '') + '">' +
      '<div class="row between"><b style="font-size:13px;color:' + (on ? 'var(--gold-hi)' : 'var(--text)') + '">' + esc(r.name) + '</b>' + (on ? '<span class="pill amber">현재</span>' : '') + '</div>' +
      '<div class="small muted" style="margin-top:3px">' + esc(r.desc) + '</div>' +
      '<div class="tiny" style="margin-top:5px;color:var(--text3)">대련 ×' + r.spar + ' · 갈등 ×' + r.conflict + ' · 부상 ×' + r.injury + ' · 훈련 ×' + r.train + '</div></button>';
  }
  html += '<button class="btn ghost wide close" id="rClose" style="margin-top:10px">닫기</button>';
  const sheet = app.open(html);
  sheet.querySelector('#rClose').onclick = function () { app.close(); };
  const btns = sheet.querySelectorAll('[data-reg]');
  for (let i = 0; i < btns.length; i++) {
    btns[i].onclick = function () {
      app.act({ type: 'REGIME_SET', regime: btns[i].getAttribute('data-reg') });
      app.close();
      app.refresh();
    };
  }
}
