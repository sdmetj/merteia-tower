// 앱 컨트롤러 — 화면 전환·이벤트 처리·모달. 로직은 engine에 있다.
import { dispatch } from '../engine/actions.js';
import { renderTopbar, renderTabbar, tabOpen } from './hud.js';
import { renderTower } from './screens/tower.js';
import { mountLobby, updateLobbyChrome } from './screens/lobby.js';
import { renderHeroes } from './screens/heroes.js';
import { renderParty } from './screens/party.js';
import { renderSummon } from './screens/summon.js';
import { renderLog } from './screens/log.js';
import { openBattle } from './modals/battle.js';
import { heroSheet, fusionSheet, pickPartyHero } from './modals/hero.js';
import { openDelegation } from './modals/delegation.js';
import { openReport } from './modals/report.js';
import { showUnlockQueue } from './modals/unlock.js';
import { openFacility, openRegime } from './modals/facility.js';
import { showSummonResult } from './modals/summonResult.js';
import { startTutorial, showTutorialReveal } from './tutorial.js';
import { setupDev } from './dev.js';
import { toast } from './toast.js';
import { isOpen } from '../engine/progression.js';
import { esc } from './dom.js';

export function createApp(G, opts) {
  const app = {
    G: G,
    screen: 'lobby',
    editing: false,
    logTab: 'journal',
    save: opts.save,
    act: act,
    dispatch: dispatch,
    refresh: refresh,
    go: go,
    toggleEdit: toggleEdit,
    open: open,
    close: close,
    toast: toast,
    startBattle: startBattle,
    openDelegation: function () { openDelegation(app); },
    openReport: function (r) { openReport(app, r); },
    openDayDungeon: openDayDungeon,
    openFacility: function (id) { openFacility(app, id); },
    openRegime: function () { openRegime(app); },
    heroSheet: function (id) { heroSheet(app, id); },
    fusionSheet: function (id) { fusionSheet(app, id); },
    pickPartyHero: function () { pickPartyHero(app); },
    showUnlockQueue: function () { if (!document.getElementById('battle')) showUnlockQueue(app); },
    showSummonResult: function (hs) { showSummonResult(app, hs); },
    cycleParty: cycleParty,
    tutorialSummon: tutorialSummon,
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
      if (e.kind === 'toast') toast(e.payload.text);
      if (e.kind === 'summon:done') showSummonResult(app, e.payload.heroes);
      if (e.kind === 'world:report') openReport(app, e.payload);
      if (e.kind === 'trait') {
        toast(e.payload.name + ' — 특성 「' + e.payload.traitName + '」 각성');
        needRefresh = true;
      }
      if (e.kind === 'unlock:new') needRefresh = true;
      if (e.kind === 'party:changed' || e.kind === 'lobby:changed') needRefresh = true;
      if (e.kind === 'hero:ascend' || e.kind === 'hero:fused') needRefresh = true;
    }
    if (app.save) app.save(app.G);
    if (needRefresh) refresh();
  }

  function refresh() {
    renderTopbar(app.G, app);
    const root = document.getElementById('screen');
    if (!root) return;
    const active = app.screen === 'lobby' ? (app.editing ? 'lobby' : null) : app.screen;
    renderTabbar(app.G, active, function (t) {
      if (t === 'lobby') {
        if (!app.editing) { app.go('lobby'); app.toggleEdit(true); }
        else app.toggleEdit(false);
      } else {
        app.go(t);
      }
    });

    if (app.screen === 'lobby') {
      if (!root.querySelector('#stageCanvas')) {
        if (app._lobbyCleanup) { app._lobbyCleanup(); app._lobbyCleanup = null; }
        mountLobby(root, app);
      } else {
        updateLobbyChrome(root, app);
      }
    } else {
      if (app._lobbyCleanup) { app._lobbyCleanup(); app._lobbyCleanup = null; }
      root.className = 'screen panel';
      root.innerHTML = '';
      if (app.screen === 'tower') renderTower(root, app);
      else if (app.screen === 'heroes') renderHeroes(root, app);
      else if (app.screen === 'party') renderParty(root, app);
      else if (app.screen === 'summon') renderSummon(root, app);
      else if (app.screen === 'log') renderLog(root, app);
    }
    if (!app.G.progress.tutorial.done && app.G.progress.tutorial.step === 'summon' && app.screen === 'lobby') {
      startTutorial(app);
    }
  }

  function go(tab) {
    if (tab !== 'lobby') {
      const need = tab === 'tower' ? 'tower.open' : tab === 'heroes' || tab === 'party' ? 'tab.heroes' : tab === 'summon' ? 'tab.summon' : 'tab.log';
      if (need === 'tower.open') {
        if (app.G.progress.unlocks.indexOf('climb_basic') < 0) { toast('튜토리얼을 마치면 열립니다'); return; }
      } else if (!tabOpen(app.G, { id: tab, need: need })) {
        toast('아직 잠겨 있습니다');
        return;
      }
      app.editing = false;
    }
    app.screen = tab;
    if (!app.G.progress.tabSeen) app.G.progress.tabSeen = [];
    if (app.G.progress.tabSeen.indexOf(tab) < 0) app.G.progress.tabSeen.push(tab);
    refresh();
  }

  function toggleEdit(v) {
    if (v && !isOpen(app.G, 'lobby.build')) {
      toast('5층 보스를 넘기면 배치가 열립니다');
      return;
    }
    app.editing = !!v;
    if (app.editing) app.screen = 'lobby';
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

  function tutorialSummon() {
    if (app.G.progress.tutorial.step !== 'summon') return;
    app.act({ type: 'TUTORIAL_SUMMON' });
    showTutorialReveal(app);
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
