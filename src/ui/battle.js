// 스테이지 맵 화면 · 16:9 부대 교전 화면.
import { drawMap, mapHud, nodeAt } from '../render/map.js';
import { createClash, stepClash, resolveClash, intervene } from '../engine/clash.js';
import { clashSetup } from '../engine/actions.js';
import { QUEST_NAME, INTERFERENCE, TEREHEN } from '../data/balance.js';
import { esc, fmt, openSheet, closeSheet, toast, artBg } from './dom.js';

export function renderMap(app, root) {
  const G = app.G;
  const map = G.map;
  if (!map) { app.go('hub'); return; }
  const scr = document.createElement('div');
  scr.className = 'screen';
  scr.innerHTML = '<canvas id="mapcanvas"></canvas>' +
    '<div class="mapui">' +
      '<div class="mtop"><b>' + map.floor + '층 · ' + esc(map.name) + '</b><span class="obj">' + esc(mapHud(G)) + '</span>' +
        '<span class="timer" id="mtimer">0:00</span><span class="tiny muted" id="mspeed">1×</span>' +
        '<span class="grow"></span><span class="tiny muted" id="mif">간섭 ' + Math.round(G.master.interference) + '</span></div>' +
      '<div class="mbot">' +
        '<button class="btn sm" data-m="route">경로</button>' +
        '<button class="btn sm" data-m="priority">목표</button>' +
        '<button class="btn sm" data-m="speed">2×</button>' +
        '<button class="btn sm danger" data-m="retreat">후퇴</button>' +
        '<span class="grow"></span>' +
        '<span class="tiny muted" id="mhp">부대 ' + partyHp(G) + '</span>' +
      '</div>' +
      '<div class="evt" id="mevt">' + esc(map.lastEvent || '') + '</div>' +
      '<div class="legend">◆ 목표 · ▲ 거점 · ◈ 조사 · ＋ 보급 · ✧ 성소<br>● 부대 · ◆ 순찰(빨강)</div>' +
    '</div>';
  root.appendChild(scr);
  const canvas = scr.querySelector('#mapcanvas');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, lastW = 0, lastH = 0;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = scr.clientWidth; H = scr.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size(); lastW = scr.clientWidth; lastH = scr.clientHeight;
  const t0 = performance.now();
  function frame(t) {
    if (!document.body.contains(canvas)) return;
    if (W === 0 || H === 0 || scr.clientWidth !== lastW || scr.clientHeight !== lastH) { lastW = scr.clientWidth; lastH = scr.clientHeight; size(); }
    drawMap(ctx, W, H, G, t - t0 + 2000);
    if (app.loop) cancelAnimationFrame(app.loop);
    app.loop = requestAnimationFrame(frame);
  }
  if (app.loop) cancelAnimationFrame(app.loop);
  app.loop = requestAnimationFrame(frame);

  let routeMode = false;
  scr.querySelectorAll('[data-m]').forEach(function (b) {
    b.onclick = function () {
      const m = b.getAttribute('data-m');
      if (m === 'route') {
        routeMode = !routeMode;
        b.classList.toggle('on', routeMode);
        toast(routeMode ? '지도에서 목표 노드를 누르라.' : '경로 지정 취소');
      } else if (m === 'priority') {
        app.act({ type: 'INTERVENE', kind: 'priority' });
      } else if (m === 'speed') {
        const sp = G.settings.speed === 2 ? 1 : 2;
        G.settings.speed = sp;
        app.act({ type: 'SPEED', speed: sp });
        b.textContent = sp === 2 ? '1×' : '2×';
      } else if (m === 'retreat') {
        if (confirm('부대를 불러들일까? 사망은 없지만 보상이 줄어든다.')) app.act({ type: 'MAP_RETREAT' });
      }
    };
  });
  canvas.addEventListener('click', function (e) {
    if (!routeMode) return;
    const r = canvas.getBoundingClientRect();
    const n = nodeAt(map, e.clientX - r.left, e.clientY - r.top, W, H);
    if (n) { app.act({ type: 'INTERVENE', kind: 'reroute', node: n.id }); routeMode = false; }
  });
  scr.querySelectorAll('[data-m="speed"]').forEach(function (b) { b.textContent = G.settings.speed === 2 ? '1×' : '2×'; });

  if (app.timer) clearInterval(app.timer);
  app.timer = setInterval(function () {
    if (app.screen !== 'map' || !document.body.contains(canvas)) { clearInterval(app.timer); app.timer = null; return; }
    if (map.done) { clearInterval(app.timer); app.timer = null; return; }
    if (document.getElementById('overlay').classList.contains('on')) return;
    if (map.pending) return;
    app.act({ type: 'MAP_TICK', dt: 0.5 * (G.settings.speed || 1) });
    const tm = document.getElementById('mtimer');
    if (tm) tm.textContent = clock(map.time) + ' / ' + clock(map.timeLimit);
    const ev = document.getElementById('mevt');
    if (ev) ev.textContent = map.lastEvent || '';
    const mh = document.getElementById('mhp');
    if (mh) mh.textContent = '부대 ' + partyHp(G);
    const mn = document.querySelector('.mtop .obj');
    if (mn) mn.textContent = mapHud(G);
    const mi = document.getElementById('mif');
    if (mi) mi.textContent = '간섭 ' + Math.round(G.master.interference);
  }, 500);
}

function partyHp(G) {
  const p = G.parties[G.activeParty];
  let n = 0;
  for (let i = 0; i < p.slots.length; i++) if (G.heroes[p.slots[i].hero]) n++;
  return n + '명';
}

function clock(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return m + ':' + (ss < 10 ? '0' : '') + ss;
}

export function openClash(app, patrolId) {
  const G = app.G;
  const setup = clashSetup(G, patrolId, {});
  if (!setup || !setup.allies.length) {
    toast('출격 가능한 영웅이 없다.', true);
    G.map.pending = null;
    return;
  }
  const B = createClash(setup);
  app.clash = B;
  const root = document.getElementById('stage');
  root.innerHTML = '';
  const scr = document.createElement('div');
  scr.className = 'clash';
  scr.innerHTML =
    '<div class="top"><b>' + G.map.floor + '층 · 교전</b><span id="cround">라운드 1</span><span class="grow"></span>' +
      '<div class="init" id="cinit"></div><span id="cspeed" class="tiny muted">1×</span></div>' +
    '<div class="field">' +
      '<div class="side enemy" id="cenemy"></div>' +
      '<div class="vsline">— 조우 —</div>' +
      '<div class="side ally" id="cally"></div>' +
    '</div>' +
    '<div class="bottom">' +
      '<button class="btn sm" data-ci="supply">보급 25</button>' +
      '<button class="btn sm" data-ci="cheer">사기 20</button>' +
      '<button class="btn sm" data-ci="rally">집결 15</button>' +
      '<button class="btn sm danger" data-ci="retreat">후퇴 30</button>' +
      '<span class="logline" id="clog">' + esc(B.log[0].text) + '</span>' +
      '<button class="btn sm" data-csp="1">2×</button>' +
    '</div>';
  root.appendChild(scr);
  const dock = document.getElementById('dock');
  const hud = document.getElementById('hud');
  if (dock) dock.style.display = 'none';
  if (hud) hud.style.display = 'none';
  const els = {};
  renderSide(scr.querySelector('#cally'), B.allies, els, 'ally');
  renderSide(scr.querySelector('#cenemy'), B.enemies, els, 'enemy');
  renderInit(scr, B);

  scr.querySelectorAll('[data-ci]').forEach(function (b) {
    b.onclick = function () {
      const kind = b.getAttribute('data-ci');
      const cost = { supply: 25, cheer: 20, rally: 15, retreat: 30 }[kind];
      if ((G.master.interference || 0) < cost) { toast('간섭력이 부족하다.', true); return; }
      const r = intervene(B, kind);
      if (!r) return;
      G.master.interference -= cost;
      logLine(scr, r.text);
      if (kind === 'retreat') endClash(app, B, patrolId, scr);
      renderUnits(els, B);
    };
  });
  let speed = 1;
  scr.querySelector('[data-csp]').onclick = function () { speed = speed === 1 ? 2 : 1; scr.querySelector('[data-csp]').textContent = speed === 2 ? '1×' : '2×'; };

  playRounds(app, B, patrolId, scr, els, speed, 0);
}

function renderSide(container, units, els, side) {
  const back = units.filter(function (u) { return u.row === 'back'; });
  const front = units.filter(function (u) { return u.row === 'front'; });
  const lineBack = document.createElement('div');
  lineBack.className = 'line';
  const lineFront = document.createElement('div');
  lineFront.className = 'line';
  back.forEach(function (u) { lineBack.appendChild(unitEl(u, els, side)); });
  front.forEach(function (u) { lineFront.appendChild(unitEl(u, els, side)); });
  for (let i = back.length; i < 3; i++) lineBack.appendChild(emptySlot());
  for (let i = front.length; i < 3; i++) lineFront.appendChild(emptySlot());
  if (side === 'enemy') { container.appendChild(lineBack); container.appendChild(lineFront); }
  else { container.appendChild(lineFront); container.appendChild(lineBack); }
}

function emptySlot() {
  const d = document.createElement('div');
  d.className = 'unit empty';
  d.innerHTML = '<div class="nm" style="opacity:.3">—</div>';
  return d;
}

function unitEl(u, els, side) {
  const d = document.createElement('div');
  d.className = 'unit ' + side;
  const art = side === 'enemy' ? (u.art ? 'assets/' + u.art + '.webp' : '') : 'assets/chars/' + u.art + '.webp';
  d.innerHTML = '<div class="art" style="background-image:url(\'' + art + '\');background-size:cover;background-position:center 12%"></div>' +
    '<div class="shade"></div><div class="nm">' + esc(u.name) + '</div>' +
    '<div class="ap">' + '●'.repeat(Math.max(0, u.ap || 0)) + '</div>' +
    '<div class="hp"><b style="width:100%"></b></div>';
  els[u.uid] = d;
  return d;
}

function renderUnits(els, B) {
  const all = B.allies.concat(B.enemies);
  for (let i = 0; i < all.length; i++) {
    const u = all[i];
    const d = els[u.uid];
    if (!d) continue;
    d.classList.toggle('down', !u.alive || u.retreated);
    const hp = d.querySelector('.hp b');
    if (hp) hp.style.width = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100)) + '%';
    const ap = d.querySelector('.ap');
    if (ap) ap.textContent = '●'.repeat(Math.max(0, u.ap || 0));
  }
}

function renderInit(scr, B) {
  const all = B.allies.concat(B.enemies).filter(function (u) { return u.alive && !u.retreated; }).sort(function (a, b) { return b.spd - a.spd; }).slice(0, 8);
  const box = scr.querySelector('#cinit');
  box.innerHTML = all.map(function (u) { return '<span class="' + (u.side === 'ally' ? 'a' : 'e') + '"></span>'; }).join('');
}

function logLine(scr, text) {
  const el = scr.querySelector('#clog');
  if (el) el.textContent = text;
}

function playRounds(app, B, patrolId, scr, els, speed, delay) {
  if (!document.body.contains(scr)) return;
  if (B.done) { setTimeout(function () { endClash(app, B, patrolId, scr); }, 650); return; }
  setTimeout(function () {
    if (!document.body.contains(scr)) return;
    const events = stepClash(B);
    scr.querySelector('#cround').textContent = '라운드 ' + B.round;
    let i = 0;
    const step = function () {
      if (!document.body.contains(scr)) return;
      if (i >= events.length) {
        renderUnits(els, B);
        renderInit(scr, B);
        playRounds(app, B, patrolId, scr, els, speed, 520);
        return;
      }
      const e = events[i++];
      renderEvent(scr, els, B, e);
      setTimeout(step, Math.max(50, 240 / speed));
    };
    step();
  }, delay || 650);
}

function renderEvent(scr, els, B, e) {
  if (e.kind === 'act') {
    const d = els[e.actorId];
    if (d) { d.classList.add('act'); setTimeout(function () { d.classList.remove('act'); }, 260); }
  }
  if (e.kind === 'dmg') {
    const d = els[e.targetId];
    if (d) {
      d.classList.add('hit');
      const pop = document.createElement('div');
      pop.className = 'pop';
      pop.textContent = (e.crit ? '✸' : '') + e.dmg;
      d.appendChild(pop);
      setTimeout(function () { d.classList.remove('hit'); pop.remove(); }, 420);
      const hp = d.querySelector('.hp b');
      if (hp) hp.style.width = Math.max(0, Math.min(100, (e.hpAfter / e.maxHp) * 100)) + '%';
    }
    logLine(scr, e.actor + ' → ' + e.target + ' · ' + e.dmg);
  }
  if (e.kind === 'heal') {
    const d = els[e.targetId];
    if (d) {
      const pop = document.createElement('div');
      pop.className = 'pop heal';
      pop.textContent = '+' + e.heal;
      d.appendChild(pop);
      setTimeout(function () { pop.remove(); }, 420);
      const hp = d.querySelector('.hp b');
      if (hp) hp.style.width = Math.max(0, Math.min(100, (e.hpAfter / e.maxHp) * 100)) + '%';
    }
    logLine(scr, e.actor + ' → ' + e.target + ' · 회복 ' + e.heal);
  }
  if (e.kind === 'down' || e.kind === 'retreat') {
    const d = els[e.actorId];
    if (d) d.classList.add('down');
    logLine(scr, e.text);
  }
  if (e.kind === 'note' || e.kind === 'buff') logLine(scr, e.text || '');
  if (e.kind === 'end') logLine(scr, (e.result && e.result.text) || '');
}

function battleNotes(B) {
  const notes = [];
  for (let i = 0; i < B.log.length; i++) {
    const r = B.log[i];
    if (!r.events) continue;
    for (let j = 0; j < r.events.length; j++) {
      const e = r.events[j];
      if (e.kind === 'act' && e.side === 'ally' && e.note && notes.indexOf(e.actor + ': "' + e.note + '"') < 0) notes.push(e.actor + ': "' + e.note + '"');
    }
  }
  return notes.slice(-2).join(' · ') || '부대장의 판단이 기록에 남았다.';
}

function endClash(app, B, patrolId, scr) {
  if (B.shown) return;
  B.shown = true;
  const G = app.G;
  const res = resolveClash(B, G.sanctum.regime, G.sanctum.law);
  app.clash = null;
  const dock = document.getElementById('dock');
  const hud = document.getElementById('hud');
  if (dock) dock.style.display = '';
  if (hud) hud.style.display = '';
  const lines = res.win ? '적 부대가 무너졌다.' : '부대가 밀렸다.';
  const body = '<div class="card ' + (res.win ? 'gold' : 'danger') + '"><div style="font-size:15px;font-weight:800;line-height:1.4">' + esc(res.text) + '</div>' +
    '<div class="small muted" style="margin-top:4px">' + esc(lines) + ' · ' + B.round + '라운드</div>' +
    (res.deaths.length ? '<div class="small danger" style="margin-top:5px">사망: ' + res.deaths.map(function (d) { return d.name; }).join(', ') + '</div>' : '') +
    (res.injuries.length ? '<div class="small" style="margin-top:3px">부상: ' + res.injuries.map(function (d) { return d.name; }).join(', ') + '</div>' : '') +
    '<div class="tiny muted" style="margin-top:5px">' + battleNotes(B) + '</div></div>';
  openSheet({
    title: res.win ? '교전 승리' : '교전 패배', sub: res.win ? '부대가 다시 걷는다' : '숨을 고르고 물러난다',
    body: body, locked: true,
    foot: '<button class="btn primary wide" data-x="1">지도로</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x]').onclick = function () {
        closeSheet();
        if (app.G.map) app.go('map');
        app.act({ type: 'CLASH_END', patrol: patrolId, result: res });
      };
    }
  });
}
