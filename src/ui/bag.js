// 가방 — 아이템·재생석·장비를 꺼내 영웅에게 직접 건넨다.
import { ITEMS } from '../data/items.js';
import { VISION, TEREHEN } from '../data/balance.js';
import { JOBS } from '../data/jobs.js';
import { esc, fmt, openSheet, closeSheet, artBg, toast, stars } from './dom.js';
import { openStoneTarget } from './visions.js';
import { heroStats, statCap } from '../engine/calc.js';

const TABS = [
  { id: 'use', name: '소모품' }, { id: 'stone', name: '재생석' }, { id: 'gear', name: '장비' }, { id: 'treasure', name: '귀중품' }
];

export function renderBag(app, root) {
  const scr = document.createElement('div');
  scr.className = 'screen paged';
  scr.innerHTML = bagHtml(app);
  root.appendChild(scr);
  bindBag(app, scr);
}

export function openBag(app, sel) {
  if (sel) app.bagTab = sel;
  openSheet({
    title: '가방', sub: '아이템을 골라 영웅에게 직접 건넨다',
    body: bagHtml(app),
    onMount: function (ov) { bindBag(app, ov, true); }
  });
}

function bagHtml(app) {
  const G = app.G;
  const tab = app.bagTab || 'use';
  const items = Object.keys(G.items).filter(function (id) { return (G.items[id] || 0) > 0 && ITEMS[id]; });
  const byTab = items.filter(function (id) {
    const k = ITEMS[id].kind;
    if (tab === 'use') return k === 'potion' || k === 'food' || k === 'purify';
    if (tab === 'gear') return k === 'gear';
    if (tab === 'treasure') return k === 'secret' || k === 'gift' || k === 'stone';
    return false;
  });
  let content = '';
  if (tab === 'stone') {
    content = G.stones.length ? '<div class="vgrid">' + G.stones.slice().reverse().map(function (s) {
      const k = VISION.kinds[s.kind] || VISION.kinds.guide;
      return '<button class="vcard' + (app.bagStone === s.id ? ' sel' : '') + '" data-bs="' + s.id + '"><div class="k">' + k.name + ' · ' + s.floor + '층</div>' +
        '<div class="t">' + esc(s.title) + '</div><div class="g">' + (s.tags || []).slice(0, 2).map(function (t) { return '#' + t; }).join(' ') + '</div></button>';
    }).join('') + '</div>' : '<div class="empty-note">재생석이 없다. 광산을 캐거나 층을 클리어하자.</div>';
  } else {
    content = byTab.length ? '<div class="itemgrid">' + byTab.map(function (id) {
      const it = ITEMS[id];
      return '<button class="item' + (it.kind === 'secret' ? ' secret' : '') + (app.bagItem === id ? ' sel' : '') + '" data-bi="' + id + '">' +
        '<div class="row between"><span class="ic">' + it.icon + '</span><span class="q">×' + (G.items[id] || 0) + '</span></div>' +
        '<div class="nm">' + esc(it.name) + '</div><div class="d">' + esc(it.use || it.desc) + '</div></button>';
    }).join('') + '</div>' : '<div class="empty-note">이 칸은 비어 있다.</div>';
  }
  const selItem = app.bagItem && ITEMS[app.bagItem];
  const selStone = G.stones.filter(function (s) { return s.id === app.bagStone; })[0];
  let detail = '<div class="empty-note">아이템을 고르면 영웅에게 건네는 버튼이 나타난다.</div>';
  if (tab === 'stone' && selStone) {
    const k = VISION.kinds[selStone.kind] || VISION.kinds.guide;
    detail = '<div class="card gold"><b>' + esc(selStone.title) + '</b><div class="tiny muted">' + k.name + ' · ' + selStone.floor + '층 · 통찰 +' + (selStone.insightBase || 1) + ' · 공포 +' + (selStone.fearBase || k.fear) + '</div>' +
      '<div class="small" style="margin-top:4px">' + (selStone.tags || []).map(function (t) { return '#' + t; }).join(' ') + '</div>' +
      '<button class="btn primary wide" style="margin-top:6px" data-target-stone="1">영웅에게 보여주기</button></div>';
  } else if (selItem) {
    detail = '<div class="card gold"><b>' + selItem.icon + ' ' + esc(selItem.name) + '</b><div class="small muted" style="margin-top:3px">' + esc(selItem.desc) + '</div>' +
      '<div class="tiny gold" style="margin-top:4px">' + esc(selItem.use || '') + '</div>' +
      '<button class="btn primary wide" style="margin-top:6px" data-target-item="' + selItem.id + '">' + targetVerb(selItem) + '</button></div>';
  }
  return '<div class="row between"><div><h1 style="font-size:15px">가방</h1><div class="tiny muted">재생석·물약·승급석·비밀 아이템·장비를 꺼내 영웅에게 직접 건넨다.</div></div>' +
      '<span class="pill">◈ ' + fmt(G.wallet.gold) + '</span></div>' +
    '<div class="row" style="margin:6px 0;flex-wrap:wrap">' + TABS.map(function (t) {
      let n = 0;
      if (t.id === 'stone') n = G.stones.length;
      else n = items.filter(function (id) { const k = ITEMS[id].kind; return t.id === 'use' ? (k === 'potion' || k === 'food' || k === 'purify') : t.id === 'gear' ? k === 'gear' : (k === 'secret' || k === 'gift' || k === 'stone'); }).length;
      return '<button class="pill' + ((app.bagTab || 'use') === t.id ? ' on' : '') + '" data-bt="' + t.id + '">' + t.name + ' ' + n + '</button>';
    }).join('') + '</div>' +
    '<div class="split"><div>' + content + '</div><div>' + detail + '</div></div>';
}

function targetVerb(it) {
  if (it.kind === 'gear') return '영웅에게 장착';
  if (it.kind === 'stone') return '영웅에게 승급 의식';
  if (it.id === 'it_hilts') return '영웅에게 선물';
  return '영웅에게 건네기';
}

function bindBag(app, root) {
  root.querySelectorAll('[data-bt]').forEach(function (b) { b.onclick = function () { app.bagTab = b.getAttribute('data-bt'); rerender(app); }; });
  root.querySelectorAll('[data-bi]').forEach(function (b) {
    b.onclick = function () { app.bagItem = b.getAttribute('data-bi'); app.bagStone = null; rerender(app); };
  });
  root.querySelectorAll('[data-bs]').forEach(function (b) {
    b.onclick = function () {
      const id = b.getAttribute('data-bs');
      app.bagStone = id;
      openStoneTarget(app, id);
    };
  });
  const t1 = root.querySelector('[data-target-item]');
  if (t1) t1.onclick = function () { openItemTarget(app, t1.getAttribute('data-target-item')); };
  const t2 = root.querySelector('[data-target-stone]');
  if (t2) t2.onclick = function () { openStoneTarget(app, app.bagStone); };
}

function rerender(app) {
  const ov = document.getElementById('overlay');
  if (ov && ov.classList.contains('on')) {
    const body = ov.querySelector('.sheet .body');
    if (body) {
      body.innerHTML = bagHtml(app);
      bindBag(app, body);
      return;
    }
  }
  app.refresh();
}

function openItemTarget(app, itemId) {
  const G = app.G;
  const it = ITEMS[itemId];
  if (!it) return;
  const list = G.order.map(function (id) { return G.heroes[id]; }).filter(function (h) { return h && h.status !== 'dead'; });
  const body = '<div class="help">' + (it.id === 'it_hilts' ? '평범해 보이는 검집. 누구에게 줄지 고르라. 대부분에게는 아무 일도 일어나지 않는다.' : it.kind === 'stone' ? '승급 의식은 레벨 상한에 도달한 영웅에게만 열린다.' : '대상 영웅을 고르라.') + '</div>' +
    '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr));margin-top:6px">' +
    list.map(function (h) {
      const st = heroStats(G, h, {});
      const note = it.kind === 'stone' ? (h.level >= statCap(h.starNow) ? '승급 가능' : 'Lv ' + h.level + '/' + statCap(h.starNow)) : it.kind === 'gear' ? '공 ' + st.atk + ' · 마 ' + st.mag : '신뢰 ' + h.trust;
      const special = it.id === 'it_hilts' && h.id === TEREHEN.id && !h.secretAwakened ? ' · 무언가 반응한다' : '';
      return '<button class="item" data-ih="' + h.id + '"><div class="row between"><span class="nm">' + esc(h.name) + (h.secretAwakened ? ' ✝' : '') + '</span><span class="tiny gold">' + esc(st.jobName) + '</span></div>' +
        '<div class="d">' + esc(note) + special + '</div></button>';
    }).join('') + '</div>';
  openSheet({
    title: it.icon + ' ' + it.name, sub: '대상 영웅 선택',
    body: body,
    onMount: function (ov) {
      ov.querySelectorAll('[data-ih]').forEach(function (b) {
        b.onclick = function () {
          const heroId = b.getAttribute('data-ih');
          if (it.kind === 'gear') app.act({ type: 'EQUIP', hero: heroId, item: itemId });
          else if (it.kind === 'stone') app.act({ type: 'PROMOTE', hero: heroId });
          else app.act({ type: 'GIFT', hero: heroId, item: itemId });
          closeSheet();
          app.bagItem = null;
          app.bagStone = null;
          app.refresh();
        };
      });
    }
  });
}
