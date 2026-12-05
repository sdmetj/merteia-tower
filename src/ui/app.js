// 앱 컨트롤러 — 화면 전환·이벤트 처리·모달. 로직은 engine에 있다.
import { dispatch } from '../engine/actions.js';
import { renderTopbar, renderTabbar, tabOpen } from './hud.js';
import { renderTower } from './screens/tower.js';
import { renderLobbyScreen } from './screens/lobby.js';
import { renderHeroes } from './screens/heroes.js';
import { renderSummon } from './screens/summon.js';
import { renderLog } from './screens/log.js';
import { openBattle } from './modals/battle.js';
import { heroSheet, fusionSheet, pickPartyHero } from './modals/hero.js';
import { openDelegation } from './modals/delegation.js';
import { openReport } from './modals/report.js';
import { showUnlockQueue } from './modals/unlock.js';
import { startTutorial } from './tutorial.js';
import { setupDev } from './dev.js';
import { toast } from './toast.js';
import { esc, fmt } from './dom.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { isOpen } from '../engine/progression.js';
import { STAR_NAME } from '../data/balance.js';
import { heroStats } from '../engine/calc.js';

const SCREENS = { tower: renderTower, lobby: renderLobbyScreen, heroes: renderHeroes, summon: renderSummon, log: renderLog };

export function createApp(G, opts) {
  const app = {
    G: G,
    screen: 'tower',
    logTab: 'journal',
    save: opts.save,
    act: act,
    dispatch: dispatch,
    refresh: refresh,
    go: go,
    open: open,
    close: close,
    toast: toast,
    startBattle: startBattle,
    openDelegation: function () { openDelegation(app); },
    openReport: function (r) { openReport(app, r); },
    openDayDungeon: openDayDungeon,
    heroSheet: function (id) { heroSheet(app, id); },
    fusionSheet: function (id) { fusionSheet(app, id); },
    pickPartyHero: function () { pickPartyHero(app); },
    facilitySheet: facilitySheet,
    showUnlockQueue: function () { if (!document.getElementById('battle')) showUnlockQueue(app); },
    cycleParty: cycleParty,
    newGame: newGame
  };

  function act(action) {
    const res = dispatch(app.G, action);
    handleEvents(res.events || []);
    return res.events || [];
  }

  function handleEvents(events) {
    let needRefresh = false;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.kind === 'toast') { toast(e.payload.text); }
      if (e.kind === 'summon:done') showSummonResult(e.payload.heroes);
      if (e.kind === 'world:report') openReport(app, e.payload);
      if (e.kind === 'unlock:new') needRefresh = true;
      if (e.kind === 'party:changed' || e.kind === 'lobby:changed') needRefresh = true;
      if (e.kind === 'hero:ascend' || e.kind === 'hero:fused') needRefresh = true;
    }
    if (app.save) app.save(app.G);
    if (needRefresh) refresh();
  }

  function refresh() {
    renderTopbar(app.G);
    const tab = app.screen;
    renderTabbar(app.G, tab, function (t) { go(t); });
    const root = document.getElementById('screen');
    if (!root) return;
    root.innerHTML = '';
    const fn = SCREENS[tab] || renderTower;
    fn(root, app);
    if (app.G.progress.tutorial.step === 'summon' && !app.G.progress.tutorial.done && !document.getElementById('tutorial')) startTutorial(app);
  }

  function go(tab) {
    if (!tabOpen(app.G, { id: tab, need: tab === 'tower' ? 'tower.open' : tab === 'lobby' ? 'lobby.build' : tab === 'heroes' ? 'tab.heroes' : tab === 'summon' ? 'tab.summon' : 'tab.log' })) {
      toast('아직 잠겨 있습니다');
      return;
    }
    app.screen = tab;
    if (!app.G.progress.tabSeen) app.G.progress.tabSeen = [];
    if (app.G.progress.tabSeen.indexOf(tab) < 0) app.G.progress.tabSeen.push(tab);
    refresh();
  }

  function open(html) {
    const ov = document.getElementById('overlay');
    ov.innerHTML = '<div class="sheet"><div class="grab"></div>' + html + '</div>';
    ov.classList.add('on');
    const sheet = ov.firstChild;
    ov.onclick = function (e) { if (e.target === ov) close(); };
    return sheet;
  }

  function close() {
    const ov = document.getElementById('overlay');
    ov.classList.remove('on');
    ov.innerHTML = '';
    ov.onclick = null;
  }

  function startBattle(floor) {
    app.act({ type: 'BATTLE_START', floor: floor });
    if (app.G.battle) {
      close();
      openBattle(app);
    }
  }

  function cycleParty() {
    const max = isOpen(app.G, 'party.slot3') ? 3 : isOpen(app.G, 'party.slot2') ? 2 : 1;
    if (max <= 1) { toast('아직 1파티뿐입니다'); return; }
    app.G.progress.partyActive = ((app.G.progress.partyActive || 0) + 1) % max;
    refresh();
  }

  function openDayDungeon() {
    const G = app.G;
    const el = require_today(G);
    let html = '<h2>요일 던전</h2>';
    html += '<div class="small muted">오늘은 ' + esc(el.name) + ' 속성의 날입니다. 속성석은 승급 재료이고 거래할 수 없습니다.</div>';
    html += '<div class="card tight" style="margin-top:8px"><div class="small">입장권 ' + el.tickets + '장 · 짧은 전투 1회</div></div>';
    html += '<button class="btn primary wide" id="ddGo"' + (el.tickets <= 0 ? ' disabled' : '') + '>입장</button>';
    html += '<button class="btn ghost wide close" id="ddClose">닫기</button>';
    const sheet = app.open(html);
    sheet.querySelector('#ddClose').onclick = close;
    const goBtn = sheet.querySelector('#ddGo');
    if (goBtn) goBtn.onclick = function () {
      close();
      G.delegation.today.tickets = (G.delegation.today.tickets || 0) + 1;
      app.act({ type: 'BATTLE_START', floor: Math.max(1, Math.min(G.progress.bestFloor, 20)) });
      if (G.battle) { G.battle.daydungeon = el.element; openBattle(app); }
    };
  }

  function showSummonResult(heroes) {
    let html = '<h2>소환 결과</h2><div class="hero-grid" style="grid-template-columns:repeat(3,1fr);margin-top:8px">';
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const def = HERO_BY_ID[h.id];
      if (!def) { html += '<div class="hero-card"><div class="meta"><div class="nm">' + esc(h.name) + '</div></div></div>'; continue; }
      html += '<div class="hero-card"><img src="assets/chars/' + esc(def.art) + '.webp" alt=""><div class="stars">' + '★'.repeat(h.star) + '</div><div class="meta"><div class="nm">' + esc(h.name) + '</div><div class="lv">' + STAR_NAME[h.star] + '</div></div></div>';
    }
    html += '</div><button class="btn primary wide" id="sOk" style="margin-top:10px">확인</button>';
    const sheet = app.open(html);
    sheet.querySelector('#sOk').onclick = close;
  }

  function facilitySheet(id) {
    const G = app.G;
    const h = G.heroes[id];
    if (h) { heroSheet(app, id); return; }
  }

  function newGame() {
    if (opts.onNewGame) opts.onNewGame();
  }

  setupDev(app);
  refresh();
  return app;
}

function require_today(G) {
  const names = { fire: '화', water: '수', wind: '풍', earth: '지', light: '광', dark: '암', all: '전' };
  const els = ['all', 'fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const d = Math.floor(G.world.simT / 86400000);
  const dow = (d + 4) % 7;
  return { element: els[dow], name: names[els[dow]], tickets: Math.max(0, 3 - (G.delegation.today.tickets || 0)) };
}
