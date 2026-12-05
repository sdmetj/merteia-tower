import { esc, fmt } from '../dom.js';
import { HERO_BY_ID, ELEMENT_NAME } from '../../data/heroes.js';
import { JOBS } from '../../data/jobs.js';
import { heroCP, partyCP } from '../../engine/calc.js';
import { isOpen } from '../../engine/progression.js';
import { STAR_NAME } from '../../data/balance.js';

export function renderParty(root, app) {
  const G = app.G;
  const pi = G.progress.partyActive || 0;
  const party = G.progress.parties[pi] || [];
  const rows = G.progress.partyRow[pi] || {};
  const front = party.filter(function (id) { return rows[id] === 'front'; });
  const back = party.filter(function (id) { return rows[id] !== 'front'; });
  const maxParty = isOpen(G, 'party.slot3') ? 3 : isOpen(G, 'party.slot2') ? 2 : 1;
  const cp = partyCP(G, party, { synergy: 0, food: 0 });

  let h = '';
  h += '<div class="row between" style="margin-bottom:8px"><div><div class="tiny gold" style="letter-spacing:.18em">FORMATION</div><h1 style="margin:2px 0 0">편성</h1></div><span class="pill">CP ' + fmt(cp) + '</span></div>';

  if (maxParty > 1) {
    h += '<div class="tabs" style="margin-bottom:10px">';
    for (let i = 0; i < maxParty; i++) h += '<button data-party="' + i + '" class="' + (i === pi ? 'on' : '') + '">' + (i + 1) + '파티</button>';
    h += '</div>';
  }

  h += '<div class="card gold">';
  h += '<div class="row between"><h3 style="margin:0">전열 · 앞줄</h3><span class="tiny muted">적의 근접 공격을 받는다</span></div>';
  h += '<div class="row" style="gap:6px;margin:7px 0 0">' + rowSlots(G, front, 'front') + '</div>';
  h += '<div class="row between" style="margin-top:12px"><h3 style="margin:0">후열 · 뒷줄</h3><span class="tiny" style="color:var(--spirit)">전열이 살아 있으면 보호</span></div>';
  h += '<div class="row" style="gap:6px;margin:7px 0 0">' + rowSlots(G, back, 'back') + '</div>';
  h += '<div class="small muted" style="margin-top:10px;line-height:1.55">전열에 탱커·근접을, 후열에 궁수·마법사·사제를 두면 후열이 안전하게 딜합니다. 근접을 후열에 두면 전열이 무너지기 전엔 나서지 않습니다.</div>';
  h += '</div>';

  const pool = G.order.filter(function (id) {
    const x = G.heroes[id];
    if (!x || party.indexOf(id) >= 0) return false;
    const job = JOBS[x.job];
    return job && job.combat && x.status !== 'dead';
  });

  h += '<div class="row between" style="margin:12px 2px 7px"><h3 style="margin:0">대기 영웅 ' + pool.length + '</h3><button class="btn sm amber" id="pAuto">자동 편성</button></div>';
  if (pool.length === 0) h += '<div class="card tight"><div class="small muted">전투직이 모두 편성됐거나 없습니다. 소환진에서 이름을 불러오세요.</div></div>';
  h += '<div class="hero-grid">';
  for (let i = 0; i < pool.length; i++) {
    const x = G.heroes[pool[i]];
    const def = HERO_BY_ID[pool[i]];
    const job = JOBS[x.job];
    h += '<button class="hero-card" data-add="' + esc(x.id) + '">' +
      '<img src="assets/chars/' + esc(def.art) + '.webp" alt="" loading="lazy">' +
      '<div class="stars">' + '★'.repeat(x.starNow) + '</div>' +
      '<div class="job">' + (job ? job.name : '') + '</div>' +
      '<div class="meta"><div class="nm">' + esc(x.name) + '</div><div class="lv">Lv' + x.level + ' · ' + Math.round(heroCP(G, x)) + ' CP</div></div></button>';
  }
  h += '</div>';

  root.innerHTML = h;

  root.onclick = function (e) {
    const p = e.target.closest('[data-party]');
    if (p) { app.act({ type: 'PARTY_ACTIVE', index: parseInt(p.getAttribute('data-party'), 10) }); app.refresh(); return; }
    const a = e.target.closest('[data-add]');
    if (a) { openPicker(app, a.getAttribute('data-add')); return; }
    const s = e.target.closest('[data-slot]');
    if (s) {
      const id = s.getAttribute('data-hero');
      const row = s.getAttribute('data-slot');
      if (id) openSlot(app, id, row);
      else openAdd(app, row);
      return;
    }
    if (e.target.closest('#pAuto')) autoFill(app);
  };
}

function rowSlots(G, ids, row) {
  let h = '';
  for (let i = 0; i < 3; i++) {
    const id = ids[i];
    const x = id ? G.heroes[id] : null;
    const def = id ? HERO_BY_ID[id] : null;
    if (x && def) {
      h += '<button class="slot filled" data-slot="' + row + '" data-hero="' + esc(id) + '" style="height:76px">' +
        '<img src="assets/chars/' + esc(def.art) + '.webp" alt="">' +
        '<span class="nm">' + esc(x.name) + '</span></button>';
    } else {
      h += '<button class="slot" data-slot="' + row + '" style="height:76px">＋</button>';
    }
  }
  return h;
}

function openSlot(app, id, row) {
  const G = app.G;
  const x = G.heroes[id];
  const def = HERO_BY_ID[id];
  if (!x || !def) return;
  const other = row === 'front' ? 'back' : 'front';
  let h = '<div class="row" style="gap:10px"><img class="portrait lg" src="assets/chars/' + esc(def.art) + '.webp" alt="">' +
    '<div class="grow"><div class="tiny gold">' + STAR_NAME[x.starNow] + ' · ' + esc(JOBS[x.job].name) + '</div><h1 style="margin:1px 0 2px">' + esc(x.name) + '</h1>' +
    '<div class="small muted">Lv' + x.level + ' · CP ' + fmt(heroCP(G, x)) + ' · ' + esc(ELEMENT_NAME[x.element]) + '</div>' +
    '<div class="tiny" style="color:var(--text3);margin-top:3px">' + (row === 'front' ? '전열 — 적의 표적이 된다' : '후열 — 전열이 지키는 동안 안전') + '</div></div></div>';
  h += '<div class="row" style="gap:6px;margin-top:12px">' +
    (row === 'front' ? '<button class="btn grow" id="sBack">후열로</button>' : '<button class="btn grow" id="sFront">전열로</button>') +
    '<button class="btn danger grow" id="sOut">빼기</button></div>';
  h += '<button class="btn ghost wide" id="sInfo" style="margin-top:6px">영웅 상세</button>';
  h += '<button class="btn ghost wide close" id="sClose" style="margin-top:6px">닫기</button>';
  const sheet = app.open(h);
  sheet.querySelector('#sClose').onclick = function () { app.close(); };
  const sb = sheet.querySelector('#sBack');
  if (sb) sb.onclick = function () { app.act({ type: 'PARTY_ROW', id: id, row: 'back' }); app.close(); app.refresh(); };
  const sf = sheet.querySelector('#sFront');
  if (sf) sf.onclick = function () { app.act({ type: 'PARTY_ROW', id: id, row: 'front' }); app.close(); app.refresh(); };
  sheet.querySelector('#sOut').onclick = function () { app.act({ type: 'PARTY_REMOVE', id: id }); app.close(); app.refresh(); };
  sheet.querySelector('#sInfo').onclick = function () { app.close(); app.heroSheet(id); };
}

function openAdd(app, row) {
  const G = app.G;
  const pi = G.progress.partyActive || 0;
  const party = G.progress.parties[pi] || [];
  const rows = G.progress.partyRow[pi] || {};
  let h = '<h2>' + (row === 'front' ? '전열' : '후열') + '에 넣기</h2><div class="small muted" style="margin-bottom:8px">' + (row === 'front' ? '탱커·근접이 적합합니다.' : '궁수·마법사·사제가 적합합니다.') + '</div><div class="list">';
  const pool = G.order.filter(function (id) {
    const x = G.heroes[id];
    if (!x || party.indexOf(id) >= 0) return false;
    const job = JOBS[x.job];
    return job && job.combat && x.status !== 'dead';
  });
  if (pool.length === 0) h += '<div class="empty">대기 중인 전투직이 없습니다.</div>';
  for (let i = 0; i < pool.length; i++) {
    const x = G.heroes[pool[i]];
    const def = HERO_BY_ID[pool[i]];
    h += '<button class="item" data-pick="' + esc(x.id) + '"><img class="thumb" src="assets/chars/' + esc(def.art) + '.webp" alt="">' +
      '<div class="grow"><div class="nm">' + esc(x.name) + '</div><div class="sub">' + '★'.repeat(x.starNow) + ' · ' + esc(JOBS[x.job].name) + ' · CP ' + fmt(heroCP(G, x)) + '</div></div></button>';
  }
  h += '</div><button class="btn ghost wide close" id="aClose">닫기</button>';
  const sheet = app.open(h);
  sheet.querySelector('#aClose').onclick = function () { app.close(); };
  const btns = sheet.querySelectorAll('[data-pick]');
  for (let i = 0; i < btns.length; i++) {
    btns[i].onclick = function () {
      app.act({ type: 'PARTY_ASSIGN', id: btns[i].getAttribute('data-pick'), row: row });
      app.close();
      app.refresh();
    };
  }
}

function openPicker(app, id) {
  const G = app.G;
  const x = G.heroes[id];
  if (!x) return;
  let h = '<h2>' + esc(x.name) + ' — 어디에 세울까</h2><div class="small muted" style="margin-bottom:10px">전열은 적을 막고, 후열은 보호받습니다.</div>';
  h += '<div class="row"><button class="btn primary grow" id="pFront">전열</button><button class="btn grow" id="pBack">후열</button></div>';
  h += '<button class="btn ghost wide" id="pInfo" style="margin-top:7px">상세 보기</button>';
  h += '<button class="btn ghost wide close" id="pClose" style="margin-top:7px">닫기</button>';
  const sheet = app.open(h);
  sheet.querySelector('#pClose').onclick = function () { app.close(); };
  sheet.querySelector('#pInfo').onclick = function () { app.close(); app.heroSheet(id); };
  sheet.querySelector('#pFront').onclick = function () { app.act({ type: 'PARTY_ASSIGN', id: id, row: 'front' }); app.close(); app.refresh(); };
  sheet.querySelector('#pBack').onclick = function () { app.act({ type: 'PARTY_ASSIGN', id: id, row: 'back' }); app.close(); app.refresh(); };
}

function autoFill(app) {
  const G = app.G;
  const pi = G.progress.partyActive || 0;
  const party = G.progress.parties[pi] || [];
  const rows = G.progress.partyRow[pi] || {};
  let nf = party.filter(function (id) { return rows[id] === 'front'; }).length;
  let nb = party.filter(function (id) { return rows[id] !== 'front'; }).length;
  const pool = G.order.filter(function (id) {
    const x = G.heroes[id];
    if (!x || party.indexOf(id) >= 0) return false;
    const job = JOBS[x.job];
    return job && job.combat && x.status !== 'dead';
  });
  pool.sort(function (a, b) {
    const ja = JOBS[G.heroes[a].job].role;
    const jb = JOBS[G.heroes[b].job].role;
    const wa = ja === 'tank' ? 0 : ja === 'melee' ? 1 : ja === 'ranged' ? 2 : 3;
    const wb = jb === 'tank' ? 0 : jb === 'melee' ? 1 : jb === 'ranged' ? 2 : 3;
    return wa - wb;
  });
  for (let i = 0; i < pool.length; i++) {
    const x = G.heroes[pool[i]];
    const role = JOBS[x.job].role;
    let row = (role === 'tank' || role === 'melee') ? 'front' : 'back';
    if (row === 'front' && nf >= 3) row = 'back';
    if (row === 'back' && nb >= 3) row = 'front';
    if (row === 'front' && nf >= 3) continue;
    if (row === 'back' && nb >= 3) continue;
    app.act({ type: 'PARTY_ASSIGN', id: x.id, row: row });
    if (row === 'front') nf++; else nb++;
    if (nf >= 3 && nb >= 3) break;
  }
  app.refresh();
  app.toast('자동 편성 완료');
}
