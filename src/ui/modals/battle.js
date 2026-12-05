// 전투 전체 화면 — 같은 sim.step을 UI가 100ms씩 돌린다.
import { fitCanvas, battleCanvasSize } from '../../render/camera.js';
import { renderBattle, resetBattleView } from '../../render/battleRenderer.js';
import { STANCES, INTERFERENCE } from '../../data/balance.js';
import { FLOOR_TYPE_NAME } from '../../data/floors.js';
import { isOpen } from '../../engine/progression.js';
import { esc } from '../dom.js';

let loop = null;

export function openBattle(app) {
  const G = app.G;
  const S = G.battle;
  const node = document.createElement('div');
  node.id = 'battle';
  const size = battleCanvasSize();
  const stanceList = stanceOptions(G);
  const cmdList = commandOptions(G);
  node.innerHTML =
    '<div class="bhead"><b>' + (S ? S.floor + '층 · ' + esc(S.missionName) : '') + '</b>' +
    '<span class="pill" id="bTime">0.0초</span>' +
    '<span class="grow"></span>' +
    '<button class="btn sm" id="bSpeed">1×</button>' +
    '<button class="btn sm danger" id="bFlee">후퇴</button></div>' +
    '<div class="bcanvas"><canvas id="bCanvas"></canvas></div>' +
    '<div class="bcmd">' +
    '<div class="stance-row" id="bStance">' + stanceList.map(function (s) {
      return '<button data-stance="' + s.id + '">' + esc(s.name) + '<br><span style="color:var(--text2);font-size:9px">' + esc(s.desc) + '</span></button>';
    }).join('') + '</div>' +
    '<div class="cmd-row" id="bCmd">' + cmdList.map(function (c) {
      return '<button data-cmd="' + c.id + '"><b>' + esc(c.name) + '</b><span>' + c.cost + ' · ' + c.uses + '회</span></button>';
    }).join('') + '</div>' +
    '</div>';
  document.body.appendChild(node);

  const canvas = node.querySelector('#bCanvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ctx = fitCanvas(canvas, size.w, size.h, dpr);
  canvas.style.width = 'min(100%, 360px)';
  canvas.style.height = 'auto';
  const cmdBar = node.querySelector('#bCmd');

  resetBattleView();
  let speed = 1;
  let raf = null;
  let over = false;

  function paint(now) {
    if (!document.body.contains(node)) return;
    renderBattle(ctx, G.battle, now);
    raf = requestAnimationFrame(paint);
  }
  raf = requestAnimationFrame(paint);

  function tick() {
    if (over) return;
    if (!G.battle) return;
    if (G.battle.over) { finishBattle(); return; }
    app.act({ type: 'BATTLE_STEP', ms: 100 });
    const t = node.querySelector('#bTime');
    if (t) t.textContent = (G.battle ? (G.battle.tick / 10).toFixed(1) : '0.0') + '초';
    const inter = G.battle ? Math.floor(G.battle.interference) : 0;
    const btns = node.querySelectorAll('[data-cmd]');
    for (let i = 0; i < btns.length; i++) {
      const id = btns[i].getAttribute('data-cmd');
      const def = INTERFERENCE[id];
      const left = G.battle ? G.battle.interferes[id] : 0;
      btns[i].disabled = !(left > 0 && inter >= def.cost);
      const span = btns[i].querySelector('span');
      if (span) span.textContent = def.cost + ' · ' + left + '회';
    }
    if (G.battle && G.battle.over) finishBattle();
  }
  loop = setInterval(tick, 100);

  function finishBattle() {
    if (over) return;
    over = true;
    if (loop) clearInterval(loop);
    loop = null;
    const result = G.battle.result;
    const evs = app.act({ type: 'BATTLE_END' });
    const summary = (evs || []).filter(function (e) { return e.kind === 'battle:end'; })[0];
    const payload = summary ? summary.payload : {};
    const sheet = document.createElement('div');
    sheet.className = 'sheet mid';
    let h = '<div class="result-hero"><div class="big ' + (result.win ? 'win' : 'lose') + '">' + (result.win ? '승리' : (result.retreat ? '후퇴' : '패배')) + '</div>' +
      '<div class="small muted">' + esc(result.reason) + ' · ' + (result.ticks / 10).toFixed(1) + '초</div></div>';
    if (payload.first && payload.reward) {
      h += '<div class="card tight"><div class="small">첫 클리어 — 골드 +' + (payload.reward.gold || 0) + ' · 파편 +' + (payload.reward.frag || 0) + (payload.reward.shard ? ' · 조각 +' + payload.reward.shard : '') + '</div></div>';
    }
    if (payload.levelups && payload.levelups.length) {
      h += '<div class="card tight"><div class="small">레벨 업 — ' + payload.levelups.map(function (l) { return esc(l.name) + ' +' + l.levels; }).join(', ') + '</div></div>';
    }
    if (payload.deaths && payload.deaths.length) {
      h += '<div class="card tight"><div class="small" style="color:#FF9B90">사망 — ' + payload.deaths.map(esc).join(', ') + '. 추모록에 이름을 새겼습니다.</div></div>';
    }
    h += '<div class="card tight"><div class="small muted">' + (result.win ? '다음 층이 열렸습니다.' : '한 층 내려갑니다. 파티를 정비하세요.') + '</div></div>';
    h += '<button class="btn primary wide" id="bClose">성역으로</button>';
    sheet.innerHTML = h;
    const ov = document.getElementById('overlay');
    ov.innerHTML = '';
    ov.appendChild(sheet);
    ov.classList.add('on');
    ov.onclick = function (e) { if (e.target === ov) close(); };
    sheet.querySelector('#bClose').onclick = close;
    function close() {
      ov.classList.remove('on');
      ov.innerHTML = '';
      ov.onclick = null;
      node.remove();
      app.refresh();
      app.showUnlockQueue();
    }
  }

  node.querySelector('#bSpeed').onclick = function () {
    speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
    this.textContent = speed + '×';
    if (loop) clearInterval(loop);
    over = false;
    loop = setInterval(tick, Math.round(100 / speed));
  };

  node.querySelector('#bFlee').onclick = function () {
    app.act({ type: 'BATTLE_INTERVENE', kind: 'retreat' });
    finishBattle();
  };

  node.querySelector('#bStance').onclick = function (e) {
    const b = e.target.closest('[data-stance]');
    if (!b) return;
    app.act({ type: 'BATTLE_STANCE', stance: b.getAttribute('data-stance') });
    const all = this.querySelectorAll('button');
    for (let i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i] === b);
  };

  cmdBar.onclick = function (e) {
    const b = e.target.closest('[data-cmd]');
    if (!b) return;
    app.act({ type: 'BATTLE_INTERVENE', kind: b.getAttribute('data-cmd') });
  };

  const first = node.querySelector('[data-stance]');
  if (first) first.classList.add('on');

  return function cleanup() {
    if (loop) clearInterval(loop);
    loop = null;
    if (raf) cancelAnimationFrame(raf);
    node.remove();
  };
}

function stanceOptions(G) {
  const out = [{ id: 'charge', name: STANCES.charge.name, desc: STANCES.charge.desc }, { id: 'hold', name: STANCES.hold.name, desc: STANCES.hold.desc }];
  if (isOpen(G, 'battle.interference2')) {
    out.push({ id: 'focus', name: STANCES.focus.name, desc: STANCES.focus.desc });
    out.push({ id: 'objective', name: STANCES.objective.name, desc: STANCES.objective.desc });
  }
  if (isOpen(G, 'battle.interference4')) out.push({ id: 'retreat', name: STANCES.retreat.name, desc: STANCES.retreat.desc });
  return out;
}

function commandOptions(G) {
  const list = [];
  if (isOpen(G, 'battle.interference2')) {
    list.push({ id: 'heal', name: INTERFERENCE.heal.name, cost: INTERFERENCE.heal.cost, uses: INTERFERENCE.heal.uses });
    list.push({ id: 'morale', name: INTERFERENCE.morale.name, cost: INTERFERENCE.morale.cost, uses: INTERFERENCE.morale.uses });
  }
  if (isOpen(G, 'battle.interference4')) {
    list.push({ id: 'rally', name: INTERFERENCE.rally.name, cost: INTERFERENCE.rally.cost, uses: INTERFERENCE.rally.uses });
    list.push({ id: 'retreat', name: INTERFERENCE.retreat.name, cost: INTERFERENCE.retreat.cost, uses: INTERFERENCE.retreat.uses });
  }
  return list;
}
