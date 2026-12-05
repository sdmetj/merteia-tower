import { esc, fmt } from '../dom.js';
import { lobbyLayout } from '../../render/camera.js';
import { renderLobby, hitFacility, pickHeroAt, resetLobbyView } from '../../render/lobbyRenderer.js';
import { FACILITIES, BUILD_ORDER } from '../../data/facilities.js';
import { facilitiesOf, canPlace, buildCost, canAffordCost, levelOf, synergies } from '../../engine/lobby.js';
import { isOpen } from '../../engine/progression.js';
import { REGIMES } from '../../data/traits.js';

const ui = { selected: null, pick: null, ghost: null, drag: null, down: null, moved: false, lastW: 0, lastH: 0 };

export function mountLobby(root, app) {
  root.className = 'screen';
  root.innerHTML = '<div id="stage"><canvas id="stageCanvas"></canvas><div class="stage-vignette"></div><div id="stageChrome"></div></div>';
  const canvas = root.querySelector('#stageCanvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ui.selected = null; ui.pick = null; ui.ghost = null; ui.drag = null;
  ui.lastW = 0; ui.lastH = 0;
  resetLobbyView();

  function resize() {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    if (w === ui.lastW && h === ui.lastH && canvas.width === Math.round(w * dpr)) return;
    ui.lastW = w; ui.lastH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let raf = 0;
  function frame(now) {
    if (!document.body.contains(canvas)) { return; }
    if (app.screen === 'lobby') {
      resize();
      const w = root.clientWidth || window.innerWidth;
      const h = root.clientHeight || window.innerHeight;
      const t0 = performance.now();
      const layout = renderLobby(ctx, app.G, 1, {
        edit: !!app.editing,
        selected: ui.selected,
        ghost: ui.ghost,
        pick: ui.pick,
        tutorial: app.G.progress.tutorial.step === 'summon' && !app.G.progress.tutorial.done
      }, now, w, h, dpr);
      const dt = performance.now() - t0;
      const pf = app._perf || (app._perf = { n: 0, sum: 0, max: 0 });
      pf.n++; pf.sum += dt; if (dt > pf.max) pf.max = dt;
      window.__perf = { drawMs: Math.round(pf.sum / pf.n * 100) / 100, maxMs: Math.round(pf.max * 100) / 100, frames: pf.n };
      app._lobbyLayout = layout;
      app._lobbyW = w;
      app._lobbyH = h;
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function point(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', function (e) {
    const p = point(e);
    const layout = lobbyLayout(root.clientWidth, root.clientHeight);
    ui.down = { x: p.x, y: p.y, t: Date.now() };
    ui.moved = false;
    if (app.editing) {
      const f = hitFacility(app.G, p.x, p.y, layout);
      if (f && !ui.pick) {
        ui.drag = { id: f.id, startX: p.x, startY: p.y };
        ui.selected = f.id;
        updateLobbyChrome(root, app);
      }
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!ui.down) return;
    const p = point(e);
    if (Math.abs(p.x - ui.down.x) + Math.abs(p.y - ui.down.y) > 7) ui.moved = true;
    if (app.editing && ui.drag && ui.moved) {
      const layout = lobbyLayout(root.clientWidth, root.clientHeight);
      const fp = footprintOf(ui.drag.id);
      const t = tileFromPoint(layout, p.x, p.y, fp);
      const chk = canPlace(app.G, 1, ui.drag.id, t.x, t.y, rotOf(app.G, ui.drag.id), ui.drag.id);
      ui.ghost = { id: ui.drag.id, x: t.x, y: t.y, rot: rotOf(app.G, ui.drag.id), ok: chk.ok };
    }
  });

  canvas.addEventListener('pointerup', function (e) {
    const p = point(e);
    const was = ui.down;
    ui.down = null;
    const layout = lobbyLayout(root.clientWidth, root.clientHeight);
    if (ui.drag) {
      const d = ui.drag;
      ui.drag = null;
      if (ui.moved && ui.ghost && ui.ghost.ok) {
        const r = app.act({ type: 'LOBBY_MOVE', layer: 1, id: d.id, x: ui.ghost.x, y: ui.ghost.y });
        ui.ghost = null;
        updateLobbyChrome(root, app);
        return;
      }
      if (ui.moved) {
        ui.ghost = null;
        app.refresh();
        return;
      }
      // 탭 — 배치 모드에서는 선택, 평소에는 기능 열기
      const f = hitFacility(app.G, p.x, p.y, layout);
      if (f) {
        if (app.editing) { ui.selected = f.id; ui.ghost = null; updateLobbyChrome(root, app); return; }
        openFacility(app, f.id);
        return;
      }
    }
    if (!was) return;
    tap(app, p, layout);
  });

  canvas.addEventListener('pointercancel', function () { ui.down = null; ui.drag = null; ui.ghost = null; });

  updateLobbyChrome(root, app);

  app._lobbyCleanup = function () {
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
  };

  function tap(app, p, layout) {
    const hitHero = pickHeroAt(p.x, p.y, layout);
    if (hitHero) { app.heroSheet(hitHero.id); return; }
    const f = hitFacility(app.G, p.x, p.y, layout);
    if (!f) {
      if (app.editing && ui.pick) {
        if (ui.ghost) {
          // 두 번째 탭 — 실제로 짓는다.
          const built = app.act({ type: 'FACILITY_BUILD', id: ui.pick });
          const ok = built.some(function (ev) { return ev.kind === 'lobby:changed'; });
          if (!ok) { ui.pick = null; ui.ghost = null; app.refresh(); return; }
          app.act({ type: 'LOBBY_PLACE', layer: 1, id: ui.pick, x: ui.ghost.x, y: ui.ghost.y, rot: ui.ghost.rot });
          ui.pick = null; ui.ghost = null;
          app.refresh();
          return;
        }
        const fp = footprintOf(ui.pick);
        const t = tileFromPoint(layout, p.x, p.y, fp);
        const rot = 0;
        const chk = canPlace(app.G, 1, ui.pick, t.x, t.y, rot, ui.pick);
        if (!chk.ok) { app.toast(chk.why || '여기에는 놓을 수 없습니다'); return; }
        ui.ghost = { id: ui.pick, x: t.x, y: t.y, rot: rot, ok: true };
        updateLobbyChrome(root, app);
        return;
      }
      if (app.editing) ui.selected = null;
      updateLobbyChrome(root, app);
      return;
    }
    if (app.editing) {
      ui.selected = f.id;
      updateLobbyChrome(root, app);
      return;
    }
    if (f.id === 'summon' && app.G.progress.tutorial.step === 'summon' && !app.G.progress.tutorial.done) {
      app.tutorialSummon();
      return;
    }
    openFacility(app, f.id);
  }
}

function openFacility(app, id) {
  if (id === 'gate') { app.go('tower'); return; }
  if (id === 'summon') { app.go('summon'); return; }
  app.openFacility(id);
}

function footprintOf(id) {
  const def = FACILITIES[id];
  return { w: def.w, h: def.h };
}

function rotOf(G, id) {
  const L = G.lobby.F1;
  if (L.tiles[id]) return L.tiles[id].rot || 0;
  for (let i = 0; i < L.decor.length; i++) if (L.decor[i].id === id) return L.decor[i].rot || 0;
  return 0;
}

function tileFromPoint(layout, px, py, fp) {
  return {
    x: Math.round((px - layout.x0) / layout.tw - fp.w / 2),
    y: Math.round((py - layout.y0) / layout.th - fp.h / 2)
  };
}

export function updateLobbyChrome(root, app) {
  const host = root.querySelector('#stageChrome');
  if (!host) return;
  const G = app.G;
  let h = '';
  if (app.editing) {
    h += '<div class="build-top"><div class="t">배치 모드</div><div class="grow tiny muted">건물을 끌어 옮기고, 빈 땅을 눌러 지으세요</div><button class="btn sm primary" id="bdDone">배치 완료</button></div>';
    if (ui.pick) {
      const pd = FACILITIES[ui.pick];
      const pcost = buildCost(ui.pick, 1);
      h += '<div class="build-drawer compact"><div class="row between"><div><b style="font-size:13px">' + esc(pd.name) + ' 놓기</b><div class="tiny muted" style="margin-top:2px">빈 땅을 눌러 자리를 잡으세요 · ' + fmt(pcost.gold) + 'G</div></div><button class="btn sm ghost" id="bdCancel">취소</button></div></div>';
      host.innerHTML = h;
      bindBuild(root, app);
      return;
    }
    h += '<div class="build-drawer">';
    h += '<div class="bd-head"><h3 style="margin:0">건설</h3><span class="tiny muted">' + countFacilities(G) + '/10 · 골드 ' + fmt(G.wallet.gold) + '</span></div>';
    h += '<div class="build-grid">';
    for (let i = 0; i < BUILD_ORDER.length; i++) {
      const id = BUILD_ORDER[i];
      const def = FACILITIES[id];
      if (!def || def.layer !== 1) continue;
      const lv = levelOf(G, id);
      const cost = buildCost(id, Math.max(1, lv + 1));
      const aff = canAffordCost(G, cost);
      const built = lv > 0;
      h += '<button class="build-item' + (ui.pick === id ? ' on' : '') + (aff.ok ? '' : ' off') + '" data-build="' + id + '">' +
        '<b>' + esc(def.name) + (built ? ' <span style="color:var(--gold);font-size:9px">L' + lv + '</span>' : '') + '</b>' +
        '<span>' + (built ? '강화 ' + fmt(cost.gold) : fmt(cost.gold) + 'G') + '</span></button>';
    }
    h += '</div>';
    if (ui.pick) {
      const def = FACILITIES[ui.pick];
      h += '<div class="card tight" style="margin-top:8px"><div class="row between"><div><b style="font-size:12px">' + esc(def.name) + '</b> <span class="tiny muted">' + def.w + '×' + def.h + '</span><div class="tiny muted">빈 땅을 눌러 자리를 잡으세요</div></div><button class="btn sm ghost" id="bdCancel">취소</button></div></div>';
    }
    if (ui.selected) {
      const def = FACILITIES[ui.selected];
      h += '<div class="card tight" style="margin-top:8px"><div class="row between"><div><b style="font-size:12px">' + esc(def.name) + '</b> <span class="tiny muted">Lv' + (levelOf(G, ui.selected) || 1) + '</span></div>' +
        '<div class="sel-actions">' + (def.rot ? '<button class="btn sm" id="bdRot">회전</button>' : '') + '<button class="btn sm ghost" id="bdSelOff">선택 해제</button></div></div></div>';
    }
    const syn = synergies(G, 1);
    h += '<div style="margin-top:8px"><h3 style="margin:0 0 4px">인접 시너지</h3>';
    if (syn.length === 0) h += '<div class="tiny muted">붙여 놓은 시설이 없습니다. 숙소 옆에 식당을 두면 회복이 늘어납니다.</div>';
    for (let i = 0; i < syn.length; i++) {
      h += '<div class="syn-line"><b>' + esc(syn[i].label) + '</b> · ' + esc(FACILITIES[syn[i].a].name) + ' ↔ ' + esc(FACILITIES[syn[i].b].name) + ' — ' + esc(syn[i].text) + '</div>';
    }
    h += '</div></div>';
  } else {
    const t = G.progress.tutorial;
    if (t.step === 'summon' && !t.done) {
      h += '<div class="build-top hint" style="border-color:rgba(217,188,130,.5)"><div class="t">✦ 소환진</div><div class="grow small muted">빛나는 마법진을 누르세요</div></div>';
    } else {
      if (!app._tipShown) {
        app._tipShown = true;
        h += '<div class="stage-tip">건물을 누르면 기능이 열립니다 · 규율 ' + (REGIMES[G.master.regime] || REGIMES.balanced).short + '</div>';
      }
      if (isOpen(G, 'lobby.roomname') && !G.master.roomName) {
        h += '<button class="build-top hint" id="bdName" style="bottom:calc(var(--safe-bottom) + 92px); top:auto; border-color:rgba(217,188,130,.55)"><div class="t">이 성역의 이름을 지어주세요</div></button>';
      }
    }
  }
  host.innerHTML = h;
  bindBuild(root, app);
}

function bindBuild(root, app) {
  const host = root.querySelector('#stageChrome');
  const G = app.G;
  const done = host.querySelector('#bdDone');
  if (done) done.onclick = function () { app.toggleEdit(false); };
  const nameBtn = host.querySelector('#bdName');
  if (nameBtn) nameBtn.onclick = function () {
    const sheet = app.open('<h2>성역의 이름</h2><div class="small muted">이 이름은 이후 모든 기록과 엔딩 카드에 남습니다.</div>' +
      '<input id="rn" maxlength="12" placeholder="예: 잿빛 성역" style="width:100%;margin:10px 0;padding:12px;border-radius:10px;background:var(--ink3);border:1px solid var(--gold-line);color:var(--text);font-size:16px">' +
      '<div class="row"><button class="btn ghost grow" id="rnCancel">나중에</button><button class="btn primary grow" id="rnOk">정하기</button></div>');
    sheet.querySelector('#rnCancel').onclick = function () { app.close(); };
    sheet.querySelector('#rnOk').onclick = function () {
      const v = sheet.querySelector('#rn').value.trim();
      app.act({ type: 'ROOM_NAME', name: v });
      app.close();
      app.refresh();
      app.showUnlockQueue();
    };
  };
  const cancel = host.querySelector('#bdCancel');
  if (cancel) cancel.onclick = function () { ui.pick = null; ui.ghost = null; updateLobbyChrome(root, app); };
  const selOff = host.querySelector('#bdSelOff');
  if (selOff) selOff.onclick = function () { ui.selected = null; updateLobbyChrome(root, app); };
  const rot = host.querySelector('#bdRot');
  if (rot) rot.onclick = function () {
    const f = facilitiesOf(G, 1).filter(function (x) { return x.id === ui.selected; })[0];
    if (!f) return;
    const nr = ((f.rot || 0) + 1) % 4;
    const chk = canPlace(G, 1, f.id, f.x, f.y, nr, f.id);
    if (!chk.ok) { app.toast(chk.why || '회전할 수 없습니다'); return; }
    app.act({ type: 'LOBBY_ROTATE', layer: 1, id: f.id });
    updateLobbyChrome(root, app);
  };
  const builds = host.querySelectorAll('[data-build]');
  for (let i = 0; i < builds.length; i++) {
    builds[i].onclick = function () {
      const id = builds[i].getAttribute('data-build');
      const lv = levelOf(G, id);
      if (lv > 0) {
        const cost = buildCost(id, lv + 1);
        const aff = canAffordCost(G, cost);
        if (!aff.ok) { app.toast(aff.why); return; }
        app.act({ type: 'FACILITY_BUILD', id: id });
        ui.selected = id;
        updateLobbyChrome(root, app);
        return;
      }
      const cost = buildCost(id, 1);
      const aff = canAffordCost(G, cost);
      if (!aff.ok) { app.toast(aff.why); return; }
      ui.pick = id;
      ui.selected = null;
      ui.ghost = null;
      updateLobbyChrome(root, app);
    };
  }
}

function countFacilities(G) {
  return facilitiesOf(G, 1).filter(function (f) { return f.id !== 'plaza' && f.id !== 'gate' && f.id !== 'summon'; }).length;
}
