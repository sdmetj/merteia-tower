import { esc, fmt, timeLabel } from '../dom.js';
import { renderLobby } from '../../render/lobbyRenderer.js';
import { fitCanvas, LOBBY_W, LOBBY_H, LOBBY_TILE } from '../../render/camera.js';
import { FACILITIES, BUILD_ORDER, LAYER_NAME } from '../../data/facilities.js';
import { facilitiesOf, layerOf, buildCost, canAffordCost, synergies, levelOf, canPlace } from '../../engine/lobby.js';
import { isOpen } from '../../engine/progression.js';
import { JOBS } from '../../data/jobs.js';

const ui = { layer: 1, edit: false, pick: null, ghost: null, selected: null, token: 0 };

export function renderLobbyScreen(root, app) {
  const G = app.G;
  if (ui.layer === 1 && !G.lobby.F1.tiles.plaza) ui.layer = 1;
  const L = layerOf(G, ui.layer);
  const list = facilitiesOf(G, ui.layer);
  const syn = synergies(G, ui.layer);

  let h = '';
  h += '<div class="row between"><h1 style="margin:0">성역</h1><span class="tiny muted">' + (G.master.roomName || '이름 없는 성역') + '</span></div>';
  if (isOpen(G, 'lobby.roomname') && !G.master.roomName) {
    h += '<button class="btn amber wide" data-act="name" style="margin-top:8px">이 성역의 이름을 지어주세요</button>';
  }
  h += '<div class="tabs" style="margin-top:8px">';
  for (let l = 1; l <= 4; l++) {
    const open = l === 1 || isOpen(G, 'lobby.layer' + l);
    h += '<button data-layer="' + l + '" class="' + (ui.layer === l ? 'on' : '') + (open ? '' : ' locked') + '">' + (open ? l + 'F' : '🔒 ' + l + 'F') + '</button>';
  }
  h += '</div>';

  h += '<div class="card tight" style="padding:6px">';
  h += '<canvas class="lobby" id="lobbyCanvas"></canvas>';
  h += '<div class="row between tiny muted" style="margin-top:5px"><span>' + esc(LAYER_NAME[ui.layer]) + ' · ' + list.length + '/8 시설</span><span>탭해서 선택</span></div>';
  h += '</div>';

  if (ui.pick) {
    const def = FACILITIES[ui.pick];
    h += '<div class="card tight"><div class="row between"><div><div class="nm">' + esc(def.name) + ' 배치</div><div class="small muted">터치해서 놓을 자리를 고르세요 · ' + def.w + '×' + def.h + '</div></div>' +
      '<div class="row" style="gap:5px"><button class="btn sm" data-act="rotate">회전</button><button class="btn sm" data-act="cancel">취소</button></div></div></div>';
  }

  if (ui.selected) {
    const def = FACILITIES[ui.selected];
    const lv = levelOf(G, ui.selected) || (def.lvMax === 1 ? 1 : 0);
    const cost = buildCost(ui.selected, Math.max(1, lv + 1));
    h += '<div class="card tight"><div class="row between"><div><div class="nm">' + esc(def.name) + ' <span class="pill">Lv' + lv + '</span></div><div class="small muted">' + esc(def.desc) + '</div></div>' +
      '<div class="row" style="gap:5px"><button class="btn sm" data-act="move">이동</button>' +
      (def.rot ? '<button class="btn sm" data-act="rot2">회전</button>' : '') +
      (lv > 0 && lv < def.lvMax ? '<button class="btn sm amber" data-act="up">강화 ' + fmt(cost.gold) + '</button>' : '') +
      '</div></div></div>';
  }

  h += '<div class="card tight">';
  h += '<div class="row between"><h3 style="margin:0">건설</h3><button class="btn sm" data-act="edit">' + (ui.edit ? '편집 끄기' : '자유 배치') + '</button></div>';
  if (ui.edit) {
    h += '<div class="chips" style="margin-top:8px">';
    for (let i = 0; i < BUILD_ORDER.length; i++) {
      const id = BUILD_ORDER[i];
      const def = FACILITIES[id];
      if (def.layer !== ui.layer) continue;
      const lv = levelOf(G, id);
      const cost = buildCost(id, Math.max(1, lv + 1));
      const aff = canAffordCost(G, cost);
      h += '<button class="chip' + (aff.ok ? '' : ' grey') + '" data-build="' + id + '" style="min-height:30px;padding:4px 9px">' + esc(def.name) + ' · ' + fmt(cost.gold) + '</button>';
    }
    h += '</div>';
  } else {
    h += '<div class="small muted" style="margin-top:6px">「자유 배치」를 켜면 시설을 놓고 옮길 수 있습니다.</div>';
  }
  h += '</div>';

  h += '<div class="card tight"><h3 style="margin:0 0 6px">인접 시너지</h3>';
  if (syn.length === 0) h += '<div class="small muted">붙여 놓은 시설이 없습니다. 숙소 옆에 식당을 두면 회복이 늘어납니다.</div>';
  for (let i = 0; i < syn.length; i++) {
    h += '<div class="item"><span class="pill' + (syn[i].negative ? ' danger' : '') + '">' + esc(syn[i].label) + '</span><div class="grow"><div class="sub">' + esc(FACILITIES[syn[i].a].name) + ' ↔ ' + esc(FACILITIES[syn[i].b].name) + '</div><div class="small">' + esc(syn[i].text) + '</div></div></div>';
  }
  h += '</div>';

  const workers = workerSummary(G);
  h += '<div class="card tight"><div class="row between"><h3 style="margin:0">근무</h3><span class="tiny muted">비전투직 자동 배치</span></div><div class="small muted" style="margin-top:4px">' + esc(workers) + '</div></div>';

  const feed = G.journal.filter(function (j) { return j.kind === 'lobby' || j.kind === 'fairy'; }).slice(-3).reverse();
  h += '<div class="card tight"><h3 style="margin:0 0 6px">자율 행동</h3>';
  if (feed.length === 0) h += '<div class="small muted">아직 조용합니다. 요정에게 맡기면 세계가 흐릅니다.</div>';
  for (let i = 0; i < feed.length; i++) h += '<div class="jline ' + esc(feed[i].kind) + '"><span class="t">' + timeLabel(feed[i].t) + '</span><span class="p">' + esc(feed[i].place) + '</span><span class="s grow">' + esc(feed[i].s) + '</span></div>';
  h += '</div>';

  root.innerHTML = h;

  ui.token++;
  const token = ui.token;
  const canvas = root.querySelector('#lobbyCanvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ctx = fitCanvas(canvas, LOBBY_W * LOBBY_TILE, LOBBY_H * LOBBY_TILE, dpr);

  function draw(now) {
    if (app.screen !== 'lobby' || token !== ui.token) return;
    const levels = {};
    for (let i = 0; i < list.length; i++) levels[list[i].id] = levelOf(G, list[i].id) || 1;
    renderLobby(ctx, G, ui.layer, {
      edit: ui.edit, selected: ui.selected,
      ghost: ui.ghost, levels: levels
    }, now);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  canvas.onclick = function (e) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) * (LOBBY_W * LOBBY_TILE) / rect.width / LOBBY_TILE);
    const y = Math.floor((e.clientY - rect.top) * (LOBBY_H * LOBBY_TILE) / rect.height / LOBBY_TILE);
    if (ui.pick) {
      if (ui.ghost) {
        if (!ui.ghost.ok) {
          const chk = canPlace(G, ui.layer, ui.pick, x, y, ui.ghost.rot, ui.pick);
          ui.ghost.x = x; ui.ghost.y = y; ui.ghost.ok = chk.ok;
          if (!chk.ok) app.toast(chk.why || '여기에는 놓을 수 없습니다');
          app.refresh();
          return;
        }
        const built = app.act({ type: 'FACILITY_BUILD', id: ui.pick });
        const okBuild = built.some(function (ev) { return ev.kind === 'lobby:changed'; });
        if (!okBuild) { app.refresh(); return; }
        app.act({ type: 'LOBBY_PLACE', layer: ui.layer, id: ui.pick, x: ui.ghost.x, y: ui.ghost.y, rot: ui.ghost.rot });
        ui.pick = null; ui.ghost = null;
        app.refresh();
        return;
      }
      const rot = 0;
      const chk = canPlace(G, ui.layer, ui.pick, x, y, rot, ui.pick || null);
      ui.ghost = { id: ui.pick, x: x, y: y, rot: rot, ok: chk.ok };
      app.refresh();
      return;
    }
    const hit = hitFacility(G, ui.layer, x, y);
    ui.selected = hit ? hit.id : null;
    if (hit) app.facilitySheet(hit.id);
    else app.refresh();
  };

  root.onclick = function (e) {
    const a = e.target.closest('[data-act]');
    const act = a ? a.getAttribute('data-act') : null;
    const l = e.target.closest('[data-layer]');
    const b = e.target.closest('[data-build]');
    if (l) {
      const n = parseInt(l.getAttribute('data-layer'), 10);
      if (n !== 1 && !isOpen(G, 'lobby.layer' + n)) { app.toast('그 층은 아직 열리지 않았습니다'); return; }
      ui.layer = n; ui.selected = null; ui.pick = null; ui.ghost = null;
      app.refresh();
      return;
    }
    if (act === 'edit') { ui.edit = !ui.edit; app.refresh(); return; }
    if (act === 'cancel') { ui.pick = null; ui.ghost = null; app.refresh(); return; }
    if (act === 'rotate') {
      if (ui.ghost) {
        const nr = (ui.ghost.rot + 1) % 4;
        const chk = canPlace(G, ui.layer, ui.ghost.id, ui.ghost.x, ui.ghost.y, nr, ui.ghost.id);
        ui.ghost.rot = nr;
        ui.ghost.ok = chk.ok;
        app.refresh();
      }
      return;
    }
    if (act === 'move') { ui.pick = ui.selected; ui.ghost = { id: ui.selected, x: 0, y: 0, rot: 0, ok: true }; app.refresh(); return; }
    if (act === 'rot2') { app.act({ type: 'LOBBY_ROTATE', layer: ui.layer, id: ui.selected }); app.refresh(); return; }
    if (act === 'up') { app.act({ type: 'FACILITY_BUILD', id: ui.selected }); app.refresh(); return; }
    if (act === 'name') {
      const sheet = app.open('<h2>성역의 이름</h2><div class="small muted">이 이름은 이후 모든 기록과 엔딩 카드에 남습니다.</div>' +
        '<input id="rn" maxlength="12" placeholder="예: 잿빛 성역" style="width:100%;margin:10px 0;padding:12px;border-radius:10px;background:var(--bg2);border:1px solid var(--line);color:var(--text);font-size:16px">' +
        '<div class="row"><button class="btn ghost grow" id="rnCancel">나중에</button><button class="btn primary grow" id="rnOk">정하기</button></div>');
      sheet.querySelector('#rnCancel').onclick = function () { app.close(); };
      sheet.querySelector('#rnOk').onclick = function () {
        const v = sheet.querySelector('#rn').value.trim();
        app.act({ type: 'ROOM_NAME', name: v });
        app.close();
        app.refresh();
        app.showUnlockQueue();
      };
      return;
    }
    if (b) {
      ui.pick = b.getAttribute('data-build');
      ui.ghost = null;
      app.refresh();
    }
  };
}

function hitFacility(G, layer, x, y) {
  const list = facilitiesOf(G, layer);
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    const fp = footprintOf(f.id);
    if (x >= f.x && x < f.x + fp.w && y >= f.y && y < f.y + fp.h) return f;
  }
  return null;
}

function footprintOf(id) {
  const def = FACILITIES[id];
  return { w: def.w, h: def.h };
}

function workerSummary(G) {
  const counts = {};
  const ids = Object.keys(G.heroes);
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    const job = JOBS[h.job];
    if (!job || job.combat) continue;
    counts[job.name] = (counts[job.name] || 0) + 1;
  }
  const keys = Object.keys(counts);
  if (keys.length === 0) return '식당·훈련소에 둘 비전투직이 없습니다.';
  const out = [];
  for (let i = 0; i < keys.length; i++) out.push(keys[i] + ' ' + counts[keys[i]] + '명');
  return out.join(' · ') + ' — 시설 효과가 조금씩 오릅니다.';
}
