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
        '<span class="grow"></span><span class="tiny muted" id="mif">마력 ' + Math.round(G.master.interference) + '</span></div>' +
      '<div class="mbot">' +
        '<button class="btn sm" data-m="route" title="이동할 지점을 직접 지정">경로</button>' +
        '<button class="btn sm" data-m="priority" title="주 목표와 보조 목표를 바꿈">목표</button>' +
        '<button class="btn sm" data-m="speed">2×</button>' +
        '<button class="btn sm danger" data-m="retreat">후퇴</button>' +
        '<span class="grow"></span>' +
        '<span class="tiny muted" id="mhp">부대 ' + partyHp(G) + '</span>' +
      '</div>' +
      '<div class="evt" id="mevt">' + esc(map.lastEvent || '') + '</div>' +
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
        toast(routeMode ? '지도에서 이동할 지점을 눌러 주세요.' : '경로 지정을 취소했습니다.');
      } else if (m === 'priority') {
        app.act({ type: 'INTERVENE', kind: 'priority' });
      } else if (m === 'speed') {
        const sp = G.settings.speed === 2 ? 1 : 2;
        G.settings.speed = sp;
        app.act({ type: 'SPEED', speed: sp });
        b.textContent = sp === 2 ? '1×' : '2×';
      } else if (m === 'retreat') {
        if (confirm('부대를 불러들일까요? 사망은 없지만 보상이 줄어듭니다.')) app.act({ type: 'MAP_RETREAT' });
      }
    };
  });
  // 지도 위 아무 곳이나 눌러도 거점을 집을 수 있게 — UI 레이어가 캔버스를 덮고 있어도 동작한다.
  scr.addEventListener('click', function (e) {
    if (!routeMode) return;
    if (e.target.closest('[data-m]')) return;
    const r = canvas.getBoundingClientRect();
    const n = nodeAt(map, e.clientX - r.left, e.clientY - r.top, W, H);
    if (!n) return;
    routeMode = false;
    const rb = scr.querySelector('[data-m="route"]');
    if (rb) rb.classList.remove('on');
    app.act({ type: 'INTERVENE', kind: 'reroute', node: n.id });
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
    if (mi) mi.textContent = '마력 ' + Math.round(G.master.interference);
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

// ── 교전 ─────────────────────────────────────────────
const FX_LABEL = { slash: '참격', arrow: '사격', fire: '화염', frost: '빙결', bolt: '번개', hex: '저주', quake: '강타', holy: '성광', heal: '치유', ring: '고무', shield: '방패' };

function bgFor(G) {
  const d = (G.map && G.map.floorsDef) || {};
  const theme = d.theme || 'ash';
  if (theme === 'ruin' || theme === 'deep' || theme === 'dragon') return 'assets/battle/bg_hall.png';
  return 'assets/battle/bg_field.png';
}

export function openClash(app, patrolId) {
  const G = app.G;
  const setup = clashSetup(G, patrolId, {});
  if (!setup || !setup.allies.length) {
    toast('출격할 수 있는 영웅이 없습니다.', true);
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
    '<div class="top"><b>' + G.map.floor + '층 · 교전</b><span id="cround">라운드 1</span>' +
      '<div class="init" id="cinit"></div><span class="grow"></span><span id="cspeed" class="tiny muted">1×</span></div>' +
    '<div class="field" id="cfield" style="background-image:linear-gradient(180deg,rgba(8,12,18,0.20),rgba(8,12,18,0.05) 40%,rgba(8,12,18,0.55)),url(' + bgFor(G) + ')">' +
      '<div class="sunrays"></div>' +
      '<div class="banner" id="cbanner"></div>' +
      '<div class="side enemy" id="cenemy"><span class="side-tag">적 부대</span></div>' +
      '<div class="vsline"><i></i><span>조우</span><i></i></div>' +
      '<div class="side ally" id="cally"><span class="side-tag">내 부대</span></div>' +
      '<div class="fx" id="cfx"></div>' +
      '<div class="feed" id="cfeed"></div>' +
    '</div>' +
    '<div class="bottom">' +
      '<button class="btn sm icbtn" data-ci="supply">보급 <b>25</b></button>' +
      '<button class="btn sm icbtn" data-ci="cheer">사기 <b>20</b></button>' +
      '<button class="btn sm icbtn" data-ci="rally">집결 <b>15</b></button>' +
      '<button class="btn sm danger" data-ci="retreat">후퇴 <b>30</b></button>' +
      '<span class="grow"></span>' +
      '<span class="mana-num" id="cmana">마력 ' + Math.round(G.master.interference) + '</span>' +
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
  addFeed(scr, '교전 시작 · ' + B.allies.length + ' 대 ' + B.enemies.length, 'sys');

  scr.querySelectorAll('[data-ci]').forEach(function (b) {
    b.onclick = function () {
      const kind = b.getAttribute('data-ci');
      const cost = { supply: 25, cheer: 20, rally: 15, retreat: 30 }[kind];
      if ((G.master.interference || 0) < cost) { toast('마력이 부족합니다.', true); return; }
      const r = intervene(B, kind);
      if (!r) return;
      G.master.interference -= cost;
      const mn = scr.querySelector('#cmana');
      if (mn) mn.textContent = '마력 ' + Math.round(G.master.interference);
      addFeed(scr, r.text, r.kind === 'heal' ? 'heal' : 'buff');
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
  const rows = side === 'enemy' ? ['back', 'front'] : ['front', 'back'];
  const groups = { back: back, front: front };
  for (let r = 0; r < rows.length; r++) {
    const key = rows[r];
    const list = groups[key];
    if (!list.length) continue;
    const line = document.createElement('div');
    line.className = 'line ' + key + ' ' + side;
    const lab = document.createElement('span');
    lab.className = 'rowlab';
    lab.textContent = key === 'front' ? '전열' : '후열';
    line.appendChild(lab);
    list.forEach(function (u) { line.appendChild(unitEl(u, els, side)); });
    for (let i = list.length; i < 3; i++) line.appendChild(emptySlot());
    container.appendChild(line);
  }
}

function emptySlot() {
  const d = document.createElement('div');
  d.className = 'unit empty';
  d.innerHTML = '<span class="eslot"></span>';
  return d;
}

function unitEl(u, els, side) {
  const d = document.createElement('div');
  d.className = 'unit ' + side + ' ' + u.row;
  const art = side === 'enemy' ? (u.art ? 'assets/' + u.art + '.webp' : '') : 'assets/chars/' + u.art + '.webp';
  d.innerHTML = '<i class="pad"></i>' + (u.boss ? '<span class="boss">BOSS</span>' : '') +
    '<div class="card"><div class="art" style="background-image:url(\'' + art + '\')"></div>' +
    '<div class="shade"></div><div class="nm">' + esc(u.name) + '</div>' +
    '<div class="hp"><b style="width:100%"></b><span class="hpt"></span></div>' +
    '<div class="ap">' + '●'.repeat(Math.max(0, u.ap || 0)) + '</div></div>';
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
    const hpt = d.querySelector('.hpt');
    if (hpt) hpt.textContent = Math.max(0, Math.round((u.hp / u.maxHp) * 100)) + '%';
    const ap = d.querySelector('.ap');
    if (ap) ap.textContent = '●'.repeat(Math.max(0, u.ap || 0));
  }
}

function renderInit(scr, B) {
  const all = B.allies.concat(B.enemies).filter(function (u) { return u.alive && !u.retreated; }).sort(function (a, b) { return b.spd - a.spd; }).slice(0, 8);
  const box = scr.querySelector('#cinit');
  box.innerHTML = all.map(function (u, i) { return '<span class="' + (u.side === 'ally' ? 'a' : 'e') + '" title="' + esc(u.name) + '">' + (i + 1) + '</span>'; }).join('');
}

function addFeed(scr, text, cls) {
  const box = scr.querySelector('#cfeed');
  if (!box || !text) return;
  const row = document.createElement('div');
  row.className = 'fe ' + (cls || '');
  row.textContent = text;
  box.appendChild(row);
  while (box.children.length > 3) box.removeChild(box.firstChild);
}

function banner(scr, text, cls, ms) {
  const el = scr.querySelector('#cbanner');
  if (!el) return;
  el.textContent = text;
  el.className = 'banner on ' + (cls || '');
  clearTimeout(el.__t);
  el.__t = setTimeout(function () { el.className = 'banner'; }, ms || 1100);
}

function playRounds(app, B, patrolId, scr, els, speed, delay) {
  if (!document.body.contains(scr)) return;
  if (B.done) { setTimeout(function () { endClash(app, B, patrolId, scr); }, 800); return; }
  setTimeout(function () {
    if (!document.body.contains(scr)) return;
    const events = stepClash(B);
    scr.querySelector('#cround').textContent = '라운드 ' + B.round;
    renderInit(scr, B);
    let i = 0;
    const step = function () {
      if (!document.body.contains(scr)) return;
      if (i >= events.length) {
        renderUnits(els, B);
        playRounds(app, B, patrolId, scr, els, speed, 560 / speed);
        return;
      }
      const e = events[i++];
      renderEvent(scr, els, B, e);
      setTimeout(step, Math.max(70, 320 / speed));
    };
    step();
  }, delay || 650);
}

function fxProjectile(scr, els, e, fx) {
  const field = scr.querySelector('#cfield');
  const layer = scr.querySelector('#cfx');
  if (!field || !layer) return;
  const fromEl = els[e.actorId], toEl = els[e.targetId];
  if (!fromEl || !toEl) return;
  const fr = field.getBoundingClientRect();
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const x1 = a.left - fr.left + a.width / 2, y1 = a.top - fr.top + a.height / 2;
  const x2 = b.left - fr.left + b.width / 2, y2 = b.top - fr.top + b.height / 2;
  const kind = fx || 'slash';
  if (kind === 'heal' || kind === 'holy' || kind === 'ring' || kind === 'shield') {
    const spark = document.createElement('i');
    spark.className = 'proj fx-' + kind + ' at';
    spark.style.left = x2 + 'px'; spark.style.top = y2 + 'px';
    layer.appendChild(spark);
    setTimeout(function () { spark.remove(); }, 620);
    return;
  }
  const p = document.createElement('i');
  p.className = 'proj fx-' + kind;
  p.style.left = x1 + 'px'; p.style.top = y1 + 'px';
  const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  if (kind === 'arrow') p.style.transform = 'rotate(' + ang + 'deg)';
  layer.appendChild(p);
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      p.classList.add('go');
      p.style.transform = (kind === 'arrow' ? 'rotate(' + ang + 'deg) ' : '') + 'translate(' + (x2 - x1) + 'px,' + (y2 - y1) + 'px)';
    });
  });
  setTimeout(function () {
    const burst = document.createElement('i');
    burst.className = 'burst fx-' + kind;
    burst.style.left = x2 + 'px'; burst.style.top = y2 + 'px';
    layer.appendChild(burst);
    setTimeout(function () { burst.remove(); }, 420);
    p.remove();
  }, 210);
}

function renderEvent(scr, els, B, e) {
  if (e.kind === 'act') {
    const d = els[e.actorId];
    if (d) {
      d.classList.add('act');
      d.classList.add(e.side === 'ally' ? 'lunge-a' : 'lunge-e');
      setTimeout(function () { d.classList.remove('act', 'lunge-a', 'lunge-e'); }, 340);
    }
    banner(scr, (e.side === 'ally' ? '' : '적 · ') + e.actor + ' — ' + (e.skill || '공격'), e.side);
    addFeed(scr, e.actor + ' · ' + (e.skill || '공격'), e.side === 'ally' ? 'ally' : 'enemy');
    if (e.note) addFeed(scr, '“' + e.note + '”', 'note');
  }
  if (e.kind === 'dmg') {
    const d = els[e.targetId];
    const from = els[e.actorId];
    const fx = e.fx || (String(e.skill || '').indexOf('사격') >= 0 ? 'arrow' : 'slash');
    if (from && d && e.actorId !== e.targetId) fxProjectile(scr, els, e, fx);
    if (d) {
      setTimeout(function () {
        d.classList.add('hit');
        if (e.crit) d.classList.add('crit');
        const pop = document.createElement('div');
        pop.className = 'pop' + (e.crit ? ' crit' : '');
        pop.textContent = (e.crit ? '✸ ' : '') + e.dmg;
        d.appendChild(pop);
        setTimeout(function () { d.classList.remove('hit', 'crit'); pop.remove(); }, 520);
        const hp = d.querySelector('.hp b');
        if (hp) hp.style.width = Math.max(0, Math.min(100, (e.hpAfter / e.maxHp) * 100)) + '%';
        const hpt = d.querySelector('.hpt');
        if (hpt) hpt.textContent = Math.max(0, Math.round((e.hpAfter / e.maxHp) * 100)) + '%';
      }, 170);
    }
    addFeed(scr, e.actor + ' → ' + e.target + ' · ' + (e.crit ? '치명타 ' : '') + e.dmg, e.crit ? 'crit' : (e.side === 'ally' ? 'enemy' : 'ally'));
  }
  if (e.kind === 'heal') {
    const d = els[e.targetId];
    if (d) {
      const pop = document.createElement('div');
      pop.className = 'pop heal';
      pop.textContent = '+' + e.heal;
      d.appendChild(pop);
      setTimeout(function () { pop.remove(); }, 520);
      const hp = d.querySelector('.hp b');
      if (hp) hp.style.width = Math.max(0, Math.min(100, (e.hpAfter / e.maxHp) * 100)) + '%';
      const hpt = d.querySelector('.hpt');
      if (hpt) hpt.textContent = Math.max(0, Math.round((e.hpAfter / e.maxHp) * 100)) + '%';
    }
    addFeed(scr, e.actor + ' → ' + e.target + ' 치유 ' + e.heal, 'heal');
  }
  if (e.kind === 'down' || e.kind === 'retreat') {
    const d = els[e.actorId];
    if (d) d.classList.add('down');
    addFeed(scr, e.text, e.kind === 'down' ? 'down' : 'retreat');
    if (e.kind === 'retreat') banner(scr, e.name + ' 후퇴', 'retreat', 900);
  }
  if (e.kind === 'note') addFeed(scr, e.text || '', 'note');
  if (e.kind === 'buff') addFeed(scr, e.text || '', 'buff');
  if (e.kind === 'end') addFeed(scr, (e.result && e.result.text) || '', 'sys');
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
  return notes.slice(-2).join(' · ') || '부대장의 판단이 기록에 남았습니다.';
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
  const lines = res.win ? '적 부대 격파' : '부대 후퇴';
  const body = '<div class="card ' + (res.win ? 'gold' : 'danger') + '"><div style="font-size:15px;font-weight:800;line-height:1.4">' + esc(res.text) + '</div>' +
    '<div class="small muted" style="margin-top:4px">' + esc(lines) + ' · ' + B.round + '라운드</div>' +
    (res.deaths.length ? '<div class="small danger" style="margin-top:5px">사망: ' + res.deaths.map(function (d) { return d.name; }).join(', ') + '</div>' : '') +
    (res.injuries.length ? '<div class="small" style="margin-top:3px">부상: ' + res.injuries.map(function (d) { return d.name; }).join(', ') + '</div>' : '') +
    '<div class="tiny muted" style="margin-top:5px">' + battleNotes(B) + '</div></div>';
  openSheet({
    title: res.win ? '교전 승리' : '교전 패배', sub: res.win ? '지도 공략을 이어갑니다' : '숨을 고르고 물러납니다',
    body: body, locked: true,
    foot: '<button class="btn primary wide" data-x="1">지도로 돌아가기</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x]').onclick = function () {
        closeSheet();
        if (app.G.map) app.go('map');
        app.act({ type: 'CLASH_END', patrol: patrolId, result: res });
      };
    }
  });
}
