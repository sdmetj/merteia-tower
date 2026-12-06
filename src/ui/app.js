// 앱 컨트롤러 — 화면 전환·이벤트 처리. 로직은 engine.
import { dispatch } from '../engine/actions.js';
import { renderHud, renderDock } from './hud.js';
import { renderHub, openFacility } from './hub.js';
import { renderHeroes, renderParty, openHero } from './roster.js';
import { renderSummon, showSummonResult } from './summon.js';
import { renderVisions } from './visions.js';
import { renderJournal, renderPolitics } from './journal.js';
import { renderBag, openBag } from './bag.js';
import { renderMap, openClash } from './battle.js';
import { openSheet, closeSheet, toast, esc, fmt, artBg, stars } from './dom.js';
import { FLOOR_MAP } from '../data/floors.js';
import { TALENT, TEREHEN } from '../data/balance.js';
import { JOBS } from '../data/jobs.js';
import { ITEMS } from '../data/items.js';

export function createApp(G, opts) {
  const app = {
    G: G, screen: 'hub', loop: null, timer: null, clash: null,
    go: go, refresh: refresh, action: action, act: act, save: opts.save,
    openFacility: function (id) { openFacility(app, id); },
    openHero: function (id) { openHero(app, id); },
    openBag: function (sel) { openBag(app, sel); },
    close: closeSheet, toast: toast,
    showCine: showCine
  };

  function act(actionObj) {
    const res = dispatch(app.G, actionObj);
    handleEvents(res.events || []);
    if (app.save) app.save(app.G);
    return res.events || [];
  }

  function handleEvents(events) {
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      const p = e.payload || {};
      if (e.kind === 'toast') toast(p.text || '', p.bad);
      else if (e.kind === 'summon:done') showSummonResult(app, p);
      else if (e.kind === 'summon:fail') toast('뫼비우스 파편이 부족합니다.', true);
      else if (e.kind === 'terchen:awaken') showAwaken(app, p);
      else if (e.kind === 'appraise:done') showAppraise(app, p);
      else if (e.kind === 'promote:ok' || e.kind === 'promote:fail') { toast(p.text, e.kind === 'promote:fail'); }
      else if (e.kind === 'synth:boost') { showSynthBoost(app, p); }
      else if (e.kind === 'synth:combine') { showSynthCombine(app, p); }
      else if (e.kind === 'hero:death') toast(p.name + ' 돌아오지 못했습니다.', true);
      else if (e.kind === 'trait') toast(p.text || (p.name + ' — 「' + p.traitName + '」 각성'));
      else if (e.kind === 'map:start') { go('map'); }
      else if (e.kind === 'map:encounter') { openClash(app, p.patrol); }
      else if (e.kind === 'map:end') { settleAndShow(app, p.result); }
      else if (e.kind === 'map:settled') { showMapResult(app, p); }
      else if (e.kind === 'world:report') { showOffline(app, p); }
      else if (e.kind === 'social:event') { /* 일지에 이미 기록 */ }
      else if (e.kind === 'purge:done') { closeSheet(); toast(p.text); refresh(); }
      else if (e.kind === 'stone:done') { app.bagStone = null; app.bagItem = null; }
      else if (e.kind === 'job:done' || e.kind === 'gift:done') { /* 화면 갱신 */ }
    }
    if (!app.clash) refresh();
  }

  function go(name) {
    stopLoops();
    app.screen = name;
    if (name === 'hub' || name === 'heroes' || name === 'party' || name === 'summon' || name === 'visions' || name === 'journal' || name === 'politics' || name === 'bag' || name === 'map') {
      closeSheet();
    }
    render();
  }

  function stopLoops() {
    if (app.loop) { cancelAnimationFrame(app.loop); app.loop = null; }
    if (app.timer) { clearInterval(app.timer); app.timer = null; }
  }

  function render() {
    renderHud(app.G, app);
    renderDock(app.G, app);
    const root = document.getElementById('stage');
    root.innerHTML = '';
    if (app.screen === 'heroes') renderHeroes(app, root);
    else if (app.screen === 'party') renderParty(app, root);
    else if (app.screen === 'summon') renderSummon(app, root);
    else if (app.screen === 'visions') renderVisions(app, root);
    else if (app.screen === 'journal') renderJournal(app, root);
    else if (app.screen === 'politics') renderPolitics(app, root);
    else if (app.screen === 'bag') renderBag(app, root);
    else if (app.screen === 'map') renderMap(app, root);
    else renderHub(app, root);
  }

  function refresh() {
    renderHud(app.G, app);
    renderDock(app.G, app);
    if (app.screen === 'map') { /* 맵은 자체 루프가 그린다 */ return; }
    const root = document.getElementById('stage');
    if (!root) return;
    const keep = app.screen;
    root.innerHTML = '';
    if (keep === 'heroes') renderHeroes(app, root);
    else if (keep === 'party') renderParty(app, root);
    else if (keep === 'summon') renderSummon(app, root);
    else if (keep === 'visions') renderVisions(app, root);
    else if (keep === 'journal') renderJournal(app, root);
    else if (keep === 'politics') renderPolitics(app, root);
    else if (keep === 'bag') renderBag(app, root);
    else if (keep !== 'map') renderHub(app, root);
  }

  function action(cmd) {
    if (!cmd) return;
    if (cmd === 'bag') { go('bag'); return; }
    if (cmd === 'hub') { app.editLayout = false; go('hub'); return; }
    if (cmd === 'layout') { if (app.screen !== 'hub') go('hub'); app.editLayout = !app.editLayout; refresh(); return; }
    if (cmd === 'settings') { openSettings(app); return; }
    if (cmd.indexOf('facility:') === 0) { openFacility(app, cmd.split(':')[1]); return; }
    if (cmd.indexOf('hero:') === 0) { openHero(app, cmd.split(':')[1]); return; }
    if (cmd.indexOf('floor:') === 0) { act({ type: 'START_MAP', floor: Number(cmd.split(':')[1]) }); return; }
    if (cmd.indexOf('tab:') === 0) { go(cmd.split(':')[1]); return; }
  }

  render();
  return app;
}

export function showSynthBoost(app, p) {
  app.altarState = null;
  const bonus = p.bonus || { atk: 0, def: 0, hp: 0 };
  const bonusTxt = '공 +' + Math.round((bonus.atk || 0) * 100) + '% · 방 +' + Math.round((bonus.def || 0) * 100) + '% · HP +' + Math.round((bonus.hp || 0) * 100) + '%';
  const body =
    '<div class="card gold"><div class="row between"><div><b style="font-size:15px">' + esc(p.name) + '</b> <span class="stars">' + stars(p.star) + '</span></div>' +
      '<span class="tag g">강화 합성</span></div>' +
      '<div class="kv" style="margin-top:5px"><span>레벨</span><b>Lv ' + p.levelBefore + ' → ' + p.levelAfter + '</b></div>' +
      '<div class="kv"><span>경험</span><b>+' + fmt(p.exp) + '</b></div>' +
      '<div class="kv"><span>제단 보정</span><b>' + bonusTxt + '</b></div>' +
      (p.trait ? '<div class="kv"><span>계승한 특성</span><b>「' + esc(p.trait.name) + '」</b></div>' : '') +
      (p.skill ? '<div class="kv"><span>계승한 스킬</span><b>「' + esc(p.skill.name) + '」</b></div>' : '') +
      '<div class="help" style="margin-top:5px">재료 ' + esc((p.mats || []).join(', ')) + '은(는) 제단이 삼켰습니다. 공포 +' + p.fear + ', 금 −' + fmt(p.gold) + '.</div>' +
      (p.ups ? '' : '<div class="tiny muted" style="margin-top:3px">경험은 쌓였지만 이번에는 레벨이 오르지 않았습니다.</div>') +
      (!p.trait && !p.skill ? '<div class="tiny muted" style="margin-top:3px">재료의 재능은 넘어오지 않았습니다.</div>' : '') +
    '</div>';
  openSheet({
    title: '강화 합성 완료', sub: '재료는 돌아오지 않습니다', body: body,
    foot: '<button class="btn ghost" data-x="altar">합성제단으로</button><button class="btn primary grow" data-x="hero">영웅 보기</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x="altar"]').onclick = function () { closeSheet(); openFacility(app, 'altar'); };
      ov.querySelector('[data-x="hero"]').onclick = function () { closeSheet(); openHero(app, p.baseId); };
    }
  });
}

export function showSynthCombine(app, p) {
  app.altarState = null;
  const h = p.hero;
  const jobName = (JOBS[h.job] || {}).name || h.job;
  const body =
    '<div class="row" style="gap:10px;align-items:flex-start">' +
      '<div style="width:86px;height:118px;border-radius:9px;overflow:hidden;flex:0 0 86px;border:1px solid rgba(217,188,130,0.4)">' +
        '<div style="width:100%;height:100%;' + artBg(h.art) + ';background-size:cover;background-position:center 12%"></div></div>' +
      '<div class="grow">' +
        '<div class="row between"><div><b style="font-size:16px">' + esc(h.name) + '</b> <span class="stars">' + stars(h.star) + '</span></div>' +
          '<span class="tag g">새로 태어남</span></div>' +
        '<div class="small muted" style="margin-top:3px">' + esc(jobName) + ' · ' + esc(h.title || '') + '</div>' +
        '<div class="kv" style="margin-top:5px"><span>성급</span><b>★' + p.fromStar + ' → ★' + p.star + '</b></div>' +
        '<div class="kv"><span>재능</span><b>' + h.talent + '</b></div>' +
        '<div class="kv"><span>비용</span><b>금 ' + fmt(p.gold) + '</b></div>' +
        '<div class="kv"><span>합류</span><b>' + (p.slotted ? '부대에 자동 편성' : '로스터에 합류') + '</b></div>' +
      '</div></div>' +
    '<div class="help" style="margin-top:6px">재료 ' + esc((p.mats || []).join(', ')) + '은(는) 하나로 엮였습니다. ' + (p.fromPool ? '잊힌 이름 하나가 제단에서 다시 불렸습니다.' : '제단이 새 이름을 빚었습니다.') + '</div>';
  openSheet({
    title: '조합 합성 완료', sub: '★' + p.star + ' 영웅이 로스터에 합류했습니다', body: body,
    foot: '<button class="btn ghost" data-x="altar">합성제단으로</button><button class="btn primary grow" data-x="hero">영웅 보기</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x="altar"]').onclick = function () { closeSheet(); openFacility(app, 'altar'); };
      ov.querySelector('[data-x="hero"]').onclick = function () { closeSheet(); openHero(app, h.id); };
    }
  });
}

export function showAwaken(app, p) {
  showCine('빛바랜 흑철 검집', '검집 안쪽에서 작은 십자가 빛났습니다.\n' + p.name + '의 눈동자에 같은 모양이 떠올랐습니다.\n\n숨겨진 재능이 개화했습니다 — 「' + p.title + '」\n성장의 그릇이 이변(EX)으로 열렸습니다.', '✝', function () {
    app.G.lastSeenAt = app.G.lastSeenAt;
    app.refresh();
    openHero(app, p.heroId);
  });
}

export function showAppraise(app, p) {
  openSheet({
    title: '적성 감정 — ' + p.name,
    sub: '재능은 감정 전까지 ?입니다. 숫자가 먼저 말하고, 감정이 이름을 붙여 줍니다.',
    body: '<div class="card gold"><div class="row between"><span>재능</span><b style="font-size:20px;color:#FFD76E">' + p.grade + '</b></div>' +
      '<div class="small muted" style="margin-top:4px">' + (p.fake ? '평범 이하. 더 살펴볼 것은 없습니다.' : (TALENT[p.grade] ? TALENT[p.grade].name + ' — 레벨당 성장 ×' + TALENT[p.grade].coef : '')) + '</div>' +
      '<div class="small" style="margin-top:6px">' + esc(p.text) + '</div>' +
      (p.latent ? '<div class="small gold" style="margin-top:4px">잠재 적성: ' + p.latent + ' — 훈련으로 열립니다.</div>' : '') +
      '</div>',
    foot: '<button class="btn primary wide" data-x="1">닫기</button>',
    onMount: function (ov) { ov.querySelector('[data-x]').onclick = function () { closeSheet(); app.refresh(); }; }
  });
}

export function showCine(title, text, glyph, onDone) {
  const d = document.createElement('div');
  d.className = 'cine';
  d.innerHTML = '<div class="box"><div class="glow">' + (glyph || '✦') + '</div><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' +
    '<div style="margin-top:14px"><button class="btn primary" data-x="1">계속</button></div></div>';
  document.body.appendChild(d);
  d.querySelector('[data-x]').onclick = function () { d.remove(); if (onDone) onDone(); };
}

function settleAndShow(app, result) {
  if (!app.G.map || app.G.map.settled) return;
  app.act({ type: 'SETTLE_MAP', result: result });
}

function showMapResult(app, p) {
  const map = app.G.map;
  const win = p.win;
  const title = win ? '층을 열었습니다' : '후퇴';
  const body = '<div class="card ' + (win ? 'gold' : '') + '">' +
    '<h2 style="margin-bottom:4px">' + (map ? map.floor + '층 「' + esc(map.name) + '」' : '') + '</h2>' +
    '<div class="small">' + (win ? '부대가 돌아왔습니다. ' : '부대가 물러났습니다. ') + '</div>' +
    '<h3>전리품</h3><div class="kv"><span>금</span><b>+' + fmt(p.gold) + '</b></div>' +
    (p.frag ? '<div class="kv"><span>뫼비우스 파편</span><b>+' + p.frag + '</b></div>' : '') +
    (p.extra ? '<div class="small gold" style="margin-top:5px">' + esc(p.extra) + '</div>' : '') +
    '</div>' +
    (map ? '<div class="help" style="margin-top:6px">' + (map.deathLog && map.deathLog.length ? '떠난 자: ' + map.deathLog.map(function (d) { return d.name; }).join(', ') : '') + '</div>' : '');
  openSheet({
    title: title, sub: win ? '다음 층이 열렸습니다' : '사망 없이 돌아왔습니다',
    body: body, locked: true,
    foot: '<button class="btn ghost" data-x="a">일지</button><button class="btn primary grow" data-x="b">성역으로</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x="a"]').onclick = function () { closeSheet(); app.go('journal'); };
      ov.querySelector('[data-x="b"]').onclick = function () { closeSheet(); app.go('hub'); };
    }
  });
}

export function showOffline(app, rep) {
  if (!rep || (!rep.hours && !rep.events)) return;
  const lines = (rep.lines || []).slice(0, 8).map(function (l) { return '<div class="journal-entry">' + esc(l.text) + '</div>'; }).join('');
  openSheet({
    title: '부재중 정산', sub: rep.hours + '시간 · 사건 ' + rep.events + '건',
    body: (lines || '<div class="empty-note">조용했습니다. 성역은 아무 일 없이 하루를 보냈습니다.</div>'),
    foot: '<button class="btn primary wide" data-x="1">확인</button>',
    onMount: function (ov) { ov.querySelector('[data-x]').onclick = function () { closeSheet(); }; }
  });
}

export function openSettings(app) {
  const G = app.G;
  const dev = (typeof location !== 'undefined') && /[?&]dev=1/.test(location.search);
  openSheet({
    title: '설정', sub: 'v4.1.0 · ' + G.dataVersion,
    body: '<div class="kv"><span>성역</span><b>' + esc(G.sanctum.name) + ' Lv' + G.sanctum.lv + '</b></div>' +
      '<div class="kv"><span>규율</span><b>' + G.sanctum.regime + '</b></div>' +
      '<div class="kv"><span>상영 기조</span><b>' + G.sanctum.screening + '</b></div>' +
      '<div class="kv"><span>영웅</span><b>' + G.order.length + '명 · 사망 ' + G.stats.deaths + '</b></div>' +
      '<h3>안내</h3><div class="help">가로 화면 기준입니다. 세로로 열어도 조작할 수 있지만 가로가 편합니다.<br>재생석은 가방에서 영웅에게 직접 보여줍니다. 소환 재화는 귀해서 한 번 한 번이 큰 사건입니다.</div>' +
      (dev ? '<h3>개발 도구</h3><div class="row" style="flex-wrap:wrap">' +
        '<button class="btn sm" data-dev="h10">+10시간</button><button class="btn sm" data-dev="gold">금 +5000</button>' +
        '<button class="btn sm" data-dev="frag">파편 +900</button><button class="btn sm" data-dev="lvl">부대 Lv+3</button>' +
        '<button class="btn sm" data-dev="stone">재생석 +3</button><button class="btn sm" data-dev="promote">승급석 +3</button>' +
        '<button class="btn sm" data-dev="item">검집 +1</button><button class="btn sm" data-dev="clear">1~6층 해금</button>' +
        '<button class="btn sm" data-dev="maxlv">부대 만렙</button><button class="btn sm" data-dev="fear">공포 70</button>' +
        '<button class="btn sm" data-dev="social">정치 이벤트</button>' +
        '<button class="btn sm danger" data-dev="reset">세이브 초기화</button></div>' : ''),
    foot: '<button class="btn ghost" data-x="reset">처음부터</button><button class="btn primary grow" data-x="1">닫기</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x="1"]').onclick = function () { closeSheet(); };
      ov.querySelector('[data-x="reset"]').onclick = function () {
        if (confirm('정말 처음부터 시작할까요? 저장이 지워집니다.')) { try { localStorage.removeItem('merteia.v3.save'); } catch (e) { } location.href = location.pathname + '?reset=1'; }
      };
      ov.querySelectorAll('[data-dev]').forEach(function (b) {
        b.onclick = function () { devDo(app, b.getAttribute('data-dev')); };
      });
    }
  });
}

function devDo(app, cmd) {
  const G = app.G;
  if (cmd === 'h10') { app.act({ type: 'ADVANCE', to: G.lastSeenAt + 10 * 3600000 }); }
  if (cmd === 'gold') G.wallet.gold += 5000;
  if (cmd === 'frag') G.wallet.frag += 900;
  if (cmd === 'lvl') { for (const id of G.order) { const h = G.heroes[id]; h.level = Math.min(60, h.level + 3); } }
  if (cmd === 'stone') { for (let i = 0; i < 3; i++) { G.stones.push(G.stones.length ? Object.assign({}, G.stones[0], { id: 'dev' + Date.now() + i }) : { id: 'dev' + i, kind: 'guide', floor: 1, title: '개발용 기록', tags: [], insightBase: 1, fearBase: 2, deaths: [], audience: [], watched: [], createdAt: G.lastSeenAt }); } }
  if (cmd === 'promote') G.items.it_promote = (G.items.it_promote || 0) + 3;
  if (cmd === 'item') G.items.it_hilts = (G.items.it_hilts || 0) + 1;
  if (cmd === 'clear') { for (let f = 1; f <= 6; f++) if (G.progress.cleared.indexOf(f) < 0) G.progress.cleared.push(f); G.progress.bestFloor = Math.max(G.progress.bestFloor, 6); G.sanctum.lv = 6; }
  if (cmd === 'maxlv') { for (const id of G.order) { const h = G.heroes[id]; h.level = Math.min(100, h.starNow <= 1 ? 20 : h.starNow === 2 ? 30 : h.starNow === 3 ? 40 : h.starNow === 4 ? 50 : 60); } }
  if (cmd === 'fear') { G.sanctum.fear = 70; }
  if (cmd === 'social') { app.act({ type: 'SOCIAL', nudge: 60000 }); }
  if (cmd === 'reset') { try { localStorage.removeItem('merteia.v3.save'); } catch (e) { } location.href = location.pathname + '?reset=1'; }
  closeSheet();
  app.refresh();
  toast('개발 도구 적용: ' + cmd);
}
