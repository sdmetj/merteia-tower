// 세로 전투 — 마스터는 관전하고, 개입은 배속·태세·긴급 간섭뿐.
import { renderBattle, resetBattleView } from '../../render/battleRenderer.js';
import { STANCES, INTERFERENCE } from '../../data/balance.js';
import { FLOOR_TYPE_NAME } from '../../data/floors.js';
import { isOpen } from '../../engine/progression.js';
import { esc } from '../dom.js';

let loop = null;

export function openBattle(app) {
  const G = app.G;
  const S = G.battle;
  if (!S) return;
  const node = document.createElement('div');
  node.id = 'battle';
  const stanceList = stanceOptions(G);
  const cmdList = commandOptions(G);
  const allies = S.units.filter(function (u) { return u.side === 'ally'; });
  node.innerHTML =
    '<div class="bhead">' +
      '<div class="grow"><b>' + S.floor + '층 · ' + esc(S.missionName) + '</b><div class="tiny muted" id="bObj">' + esc(objective(S)) + ' · 관전 중</div></div>' +
      '<span class="pill" id="bTime">0.0초</span>' +
      '<button class="btn sm" id="bSpeed">1×</button>' +
      '<button class="btn sm danger" id="bFlee">후퇴</button>' +
    '</div>' +
    '<div class="bcanvas"><canvas id="bCanvas"></canvas></div>' +
    '<div class="bcmd">' +
      '<div class="scroll-x" id="bCards" style="margin-bottom:6px">' + allyCards(allies) + '</div>' +
      '<div class="stance-row" id="bStance">' + stanceList.map(function (s) {
        return '<button data-stance="' + s.id + '">' + esc(s.name) + '</button>';
      }).join('') + '</div>' +
      (cmdList.length ? '<div class="cmd-row" id="bCmd">' + cmdList.map(function (c) {
        return '<button data-cmd="' + c.id + '"><b>' + esc(c.name) + '</b><span>' + c.cost + ' · ' + c.uses + '회</span></button>';
      }).join('') + '</div>' : '') +
    '</div>';
  document.body.appendChild(node);

  const canvas = node.querySelector('#bCanvas');
  const wrap = node.querySelector('.bcanvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ctx = canvas.getContext('2d');
  let cw = 0, ch = 0;

  function resize() {
    const w = wrap.clientWidth || 393;
    const h = wrap.clientHeight || 480;
    if (w === cw && h === ch && canvas.width) return;
    cw = w; ch = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  const onResize = function () { cw = 0; resize(); };
  window.addEventListener('resize', onResize);

  resetBattleView();
  let speed = 1;
  let raf = 0;
  let over = false;

  function paint(now) {
    if (!document.body.contains(node)) return;
    resize();
    const t0 = performance.now();
    renderBattle(ctx, G.battle, now, cw, ch, dpr);
    const dt = performance.now() - t0;
    const pf = app._bperf || (app._bperf = { n: 0, sum: 0, max: 0 });
    pf.n++; pf.sum += dt; if (dt > pf.max) pf.max = dt;
    window.__bperf = { drawMs: Math.round(pf.sum / pf.n * 100) / 100, maxMs: Math.round(pf.max * 100) / 100, frames: pf.n };
    raf = requestAnimationFrame(paint);
  }
  raf = requestAnimationFrame(paint);

  const cardsHost = node.querySelector('#bCards');
  function updateCards() {
    if (!G.battle) return;
    const list = G.battle.units.filter(function (u) { return u.side === 'ally'; });
    let h = '';
    for (let i = 0; i < list.length; i++) {
      const u = list[i];
      const ratio = Math.max(0, u.hp / u.maxHp);
      h += '<div class="ally-card' + (u.alive ? '' : ' dead') + '">' +
        '<div class="ac-top"><b>' + esc(u.name) + '</b><span>' + (u.row === 'front' ? '전' : '후') + '</span></div>' +
        '<div class="ac-bar"><i style="width:' + Math.round(ratio * 100) + '%;background:' + (ratio > 0.35 ? '#59C99A' : '#F2B441') + '"></i></div>' +
        '<div class="ac-hp">' + Math.max(0, Math.round(u.hp)) + ' / ' + u.maxHp + '</div></div>';
    }
    cardsHost.innerHTML = h;
  }

  function tick() {
    if (over) return;
    if (!G.battle) { finishBattle(); return; }
    if (G.battle.over) { finishBattle(); return; }
    app.act({ type: 'BATTLE_STEP', ms: 100 * speed });
    const t = node.querySelector('#bTime');
    if (t && G.battle) t.textContent = (G.battle.tick / 10).toFixed(1) + '초';
    const ob = node.querySelector('#bObj');
    if (ob && G.battle) ob.textContent = objective(G.battle);
    updateCards();
    const S2 = G.battle;
    if (!S2) { finishBattle(); return; }
    const inter = Math.floor(S2.interference);
    const btns = node.querySelectorAll('[data-cmd]');
    for (let i = 0; i < btns.length; i++) {
      const id = btns[i].getAttribute('data-cmd');
      if (id === 'none') continue;
      const def = INTERFERENCE[id];
      if (!def) continue;
      const left = S2.interferes[id] || 0;
      btns[i].disabled = !(left > 0 && inter >= def.cost && !S2.over);
      const span = btns[i].querySelector('span');
      if (span) span.textContent = def.cost + ' · ' + left + '회';
    }
    if (S2.over) finishBattle();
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
    let h = '<div class="result-hero"><div class="big ' + (result.win ? 'win' : 'lose') + '">' + (result.win ? '승리' : (result.retreat ? '후퇴' : '패배')) + '</div>' +
      '<div class="small muted">' + esc(result.reason) + ' · ' + (result.ticks / 10).toFixed(1) + '초</div></div>';
    if (payload.reward && payload.reward.gold) {
      h += '<div class="card tight"><div class="small">' + (payload.first ? '첫 클리어 — ' : '보상 — ') + '골드 +' + (payload.reward.gold || 0) + ' · 파편 +' + (payload.reward.frag || 0) + (payload.reward.shard ? ' · 조각 +' + payload.reward.shard : '') + '</div></div>';
    }
    if (payload.levelups && payload.levelups.length) {
      h += '<div class="card tight"><div class="small">레벨 업 — ' + payload.levelups.map(function (l) { return esc(l.name) + ' +' + l.levels; }).join(', ') + '</div></div>';
    }
    if (payload.traits && payload.traits.length) {
      h += '<div class="card tight" style="border-color:rgba(127,214,196,.4)"><div class="small" style="color:var(--spirit)">특성 각성 — ' + payload.traits.map(function (t) { return esc(t.name) + ' 「' + esc(t.traitName) + '」'; }).join(', ') + '</div></div>';
    }
    if (payload.deaths && payload.deaths.length) {
      h += '<div class="card tight"><div class="small" style="color:#FF9E95">사망 — ' + payload.deaths.map(esc).join(', ') + '. 추모록에 이름을 새겼습니다.</div></div>';
    }
    h += '<div class="card tight"><div class="small muted">' + (result.win ? '다음 층이 열렸습니다.' : (result.retreat ? '후퇴했습니다. 층은 그대로입니다. 편성을 정비하세요.' : '한 층 내려갑니다. 편성을 정비하세요.')) + '</div></div>';
    h += '<button class="btn primary wide" id="bClose">성역으로</button>';
    const ov = document.getElementById('overlay');
    ov.innerHTML = '<div class="sheet mid"><div class="grab"></div>' + h + '</div>';
    ov.classList.add('on');
    function close() {
      ov.classList.remove('on');
      ov.innerHTML = '';
      ov.onclick = null;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      node.remove();
      app.refresh();
      app.showUnlockQueue();
    }
    ov.onclick = function (e) { if (e.target === ov) close(); };
    ov.querySelector('#bClose').onclick = close;
  }

  node.querySelector('#bSpeed').onclick = function () {
    speed = speed === 1 ? 2 : 1;
    this.textContent = speed + '×';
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

  const cmdRow = node.querySelector('#bCmd');
  if (cmdRow) cmdRow.onclick = function (e) {
    const b = e.target.closest('[data-cmd]');
    if (!b) return;
    const id = b.getAttribute('data-cmd');
    if (id === 'none') return;
    app.act({ type: 'BATTLE_INTERVENE', kind: id });
  };

  const first = node.querySelector('[data-stance]');
  if (first) first.classList.add('on');
  updateCards();

  return function cleanup() {
    if (loop) clearInterval(loop);
    loop = null;
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    node.remove();
  };
}

function allyCards(allies) {
  let h = '';
  for (let i = 0; i < allies.length; i++) {
    const u = allies[i];
    h += '<div class="ally-card"><div class="ac-top"><b>' + esc(u.name) + '</b><span>' + (u.row === 'front' ? '전' : '후') + '</span></div>' +
      '<div class="ac-bar"><i style="width:100%"></i></div><div class="ac-hp">' + u.maxHp + ' / ' + u.maxHp + '</div></div>';
  }
  return h;
}

function objective(S) {
  if (S.type === 'boss') {
    let boss = null;
    for (let i = 0; i < S.units.length; i++) if (S.units[i].isBoss && S.units[i].alive) boss = S.units[i];
    return boss ? '보스 처치 · ' + boss.name + ' ' + Math.round(boss.hp / boss.maxHp * 100) + '%' : '보스 처치';
  }
  if (S.type === 'survive') return '생존 · ' + Math.max(0, S.timeLimit - Math.floor(S.tick / 10)) + '초';
  if (S.type === 'defend') return S.gate ? '성문 방어 · ' + Math.round(Math.max(0, S.gate.hp / S.gate.maxHp) * 100) + '%' : '성문 방어';
  if (S.type === 'escort') return S.npc ? '사절 호위 · ' + Math.round(Math.max(0, S.npc.hp / S.npc.maxHp) * 100) + '%' : '사절 호위';
  let n = 0;
  for (let i = 0; i < S.units.length; i++) if (S.units[i].side === 'enemy' && S.units[i].alive) n++;
  return '적 전멸 · 남은 ' + n;
}

function stanceOptions(G) {
  const out = [{ id: 'charge', name: STANCES.charge.name }, { id: 'hold', name: STANCES.hold.name }];
  if (isOpen(G, 'battle.interference2')) {
    out.push({ id: 'focus', name: STANCES.focus.name });
    out.push({ id: 'objective', name: STANCES.objective.name });
  }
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
  }
  return list;
}
