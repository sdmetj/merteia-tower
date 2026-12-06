// 성역 허브 — 풀스크린 가로 성역. 건물 탭 → 기능.
import { drawHub } from '../render/hub.js';
import { FACILITIES, FACILITY_BY_ID, START_LAYOUT } from '../data/facilities.js';
import { FLOORS, FLOOR_MAP, REWARD } from '../data/floors.js';
import { QUEST_NAME, SCREENING, TEREHEN, ECONOMY, TERRAIN } from '../data/balance.js';
import { REGIMES } from '../data/traits.js';
import { JOBS } from '../data/jobs.js';
import { ITEMS } from '../data/items.js';
import { LAWS } from '../data/traits.js';
import { heroStats, statCap } from '../engine/calc.js';
import { matCandidates, boostPreview, combineNeed, combineGold, combineMaxStar, combinePool } from '../engine/synth.js';
import { esc, fmt, openSheet, closeSheet, toast, artBg, stars, timeAgo } from './dom.js';

export function renderHub(app, root) {
  const G = app.G;
  const scr = document.createElement('div');
  scr.className = 'screen';
  scr.innerHTML = '<canvas id="hubcanvas"></canvas><div class="hub-layer" id="hublayer"></div>';
  root.appendChild(scr);
  const canvas = scr.querySelector('#hubcanvas');
  const layer = scr.querySelector('#hublayer');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = scr.clientWidth; H = scr.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  let lastW = W, lastH = H;
  const t0 = performance.now();
  function frame(t) {
    if (!document.body.contains(canvas)) return;
    if (scr.clientWidth !== lastW || scr.clientHeight !== lastH) { lastW = scr.clientWidth; lastH = scr.clientHeight; size(); }
    drawHub(ctx, W, H, G, t - t0 + 3000);
    app.loop = requestAnimationFrame(frame);
  }
  if (app.loop) cancelAnimationFrame(app.loop);
  app.loop = requestAnimationFrame(frame);

  // 퀘스트 카드
  const floor = Math.max(1, (G.progress.bestFloor || 0) + 1);
  const def = FLOOR_MAP[floor];
  const top = document.createElement('div');
  top.className = 'hub-top';
  top.innerHTML =
    '<div class="quest-card"><b>' + floor + '층 · ' + esc(def.name) + '</b><br>' +
      '<span class="muted">' + (QUEST_NAME[def.quest] || '') + ' · 적 ' + def.enemyCount + '기 · ' + (def.boss ? '보스' : '일반') + '</span><br>' +
      '<span class="tiny muted">탑의 문을 열어 출격하세요</span></div>' +
    (G.sanctum.rumor ? '<div class="quest-card" style="max-width:210px"><span class="tiny gold">오늘의 소문</span><br><span class="small">' + esc(G.sanctum.rumor) + '</span></div>' : '');
  layer.appendChild(top);

  // 건물 버튼
  const layout = G.sanctum.layout || {};
  FACILITIES.forEach(function (f) {
    if (f.id === 'submaster' && G.sanctum.lv < 5) return;
    if (f.id === 'mine' && G.sanctum.lv < 2) return;
    const p = layout[f.id] || START_LAYOUT[f.id] || f;
    const b = document.createElement('button');
    b.className = 'bld';
    b.style.left = (p.x * 100) + '%';
    b.style.top = (p.y * 100) + '%';
    b.dataset.fac = f.id;
    b.innerHTML = '<span class="lb">' + f.icon + ' ' + esc(f.name) + '</span>';
    b.addEventListener('click', function () {
      if (app.editLayout) return;
      openFacility(app, f.id);
    });
    layer.appendChild(b);
    if (app.editLayout) enableDrag(app, b, f.id);
  });

  // 하단 퀵
  const bottom = document.createElement('div');
  bottom.className = 'hub-bottom';
  bottom.innerHTML =
    (app.editLayout ? '<button class="pill on" data-q="edit">배치 완료</button>' : '') +
    '<button class="pill" data-q="team">' + teamSummary(G) + '</button>' +
    '<button class="pill" data-q="summon">무료 10연 ' + ((G.tickets && G.tickets.ten) || 0) + '</button>';
  layer.appendChild(bottom);
  bottom.querySelectorAll('[data-q]').forEach(function (b) {
    b.onclick = function () {
      const q = b.getAttribute('data-q');
      if (q === 'edit') { app.editLayout = !app.editLayout; app.refresh(); }
      if (q === 'team') app.go('party');
      if (q === 'summon') app.go('summon');
    };
  });

  function enableDrag(app2, el, id) {
    let dragging = false, ox = 0, oy = 0;
    el.addEventListener('pointerdown', function (e) {
      dragging = true;
      const r = el.getBoundingClientRect();
      ox = e.clientX - r.left; oy = e.clientY - r.top;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const stage = document.getElementById('stage').getBoundingClientRect();
      const x = (e.clientX - stage.left - ox + el.offsetWidth / 2) / stage.width;
      const y = (e.clientY - stage.top - oy + el.offsetHeight) / stage.height;
      el.style.left = (Math.max(0.04, Math.min(0.96, x)) * 100) + '%';
      el.style.top = (Math.max(0.14, Math.min(0.92, y)) * 100) + '%';
    });
    el.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      const left = parseFloat(el.style.left) / 100, top2 = parseFloat(el.style.top) / 100;
      app2.act({ type: 'LAYOUT', id: id, x: left, y: top2 });
    });
  }
}

function teamSummary(G) {
  const p = G.parties[G.activeParty];
  const n = p.slots.filter(function (s) { return !!G.heroes[s.hero]; }).length;
  return '부대 ' + n + '/6';
}

export function openFacility(app, id) {
  const G = app.G;
  if (id === 'tower') return openTower(app);
  if (id === 'summon') { closeSheet(); app.go('summon'); return; }
  if (id === 'archive') { closeSheet(); app.go('visions'); return; }
  if (id === 'lodging') return openLodging(app);
  if (id === 'training') return openTraining(app);
  if (id === 'mess') return openMess(app);
  if (id === 'forge') return openForge(app);
  if (id === 'tactics') return openTactics(app);
  if (id === 'altar') return openAltar(app);
  if (id === 'mine') return openMine(app);
  if (id === 'submaster') return openSubmaster(app);
  if (id === 'memorial') return openMemorial(app);
}

function openTower(app) {
  const G = app.G;
  const best = G.progress.bestFloor || 0;
  const maxOpen = Math.min(20, best + 1);
  let rows = '';
  for (let f = 1; f <= 20; f++) {
    const d = FLOOR_MAP[f];
    const cleared = (G.progress.cleared || []).indexOf(f) >= 0;
    const open = f <= maxOpen;
    rows += '<div class="li">' +
      '<div class="ic">' + (cleared ? '✓' : open ? '◆' : '🔒') + '</div>' +
      '<div class="tx"><b>' + f + '층 · ' + esc(d.name) + '</b>' +
        '<small>' + (QUEST_NAME[d.quest] || '') + ' · 적 ' + d.enemyCount + '기' + (d.boss ? ' · 보스' : '') + ' · 예산 ' + fmt(d.budget) + (cleared ? ' · 클리어' : '') + '</small></div>' +
      (open ? '<button class="btn sm ' + (f === maxOpen && !cleared ? 'primary' : '') + '" data-f="' + f + '">' + (cleared ? '재도전' : '출격') + '</button>' : '<span class="tiny muted">잠김</span>') +
      '</div>';
  }
  openSheet({
    title: '탑의 문', sub: '층마다 지도가 있고, 부대는 스스로 길을 찾아갑니다. 적과 마주치면 2×3 교전이 열립니다.',
    body: '<div class="split"><div><h3>층 선택</h3><div class="list" style="max-height:220px;overflow:auto">' + rows + '</div></div>' +
      '<div><h3>이번 출격</h3><div class="card"><b>' + maxOpen + '층 · ' + esc(FLOOR_MAP[maxOpen].name) + '</b>' +
      '<div class="small muted" style="margin:4px 0">' + esc(FLOOR_MAP[maxOpen].intro || '') + '</div>' +
      '<div class="kv"><span>퀘스트</span><b>' + (QUEST_NAME[FLOOR_MAP[maxOpen].quest] || '') + '</b></div>' +
      '<div class="kv"><span>제한 시간</span><b>' + FLOOR_MAP[maxOpen].timeLimit + '초</b></div>' +
      '<div class="kv"><span>지형</span><b>' + (FLOOR_MAP[maxOpen].terrains || []).map(function (t) { return TERRAIN[t] ? TERRAIN[t].name : t; }).join(' · ') + '</b></div>' +
      '<div class="help" style="margin-top:6px">배울 것: ' + esc(FLOOR_MAP[maxOpen].learn || '—') + '</div>' +
      '</div><h3>지시</h3><div class="help">출격 전에 편성에서 전열·후열과 부대장을 정하세요. 교전이 시작되면 마력으로만 개입할 수 있습니다.</div>' +
      '</div></div>',
    foot: '<button class="btn ghost" data-x="party">편성</button><button class="btn primary grow" data-x="go">' + maxOpen + '층 출격</button>',
    onMount: function (ov) {
      ov.querySelectorAll('[data-f]').forEach(function (b) {
        b.onclick = function () { app.act({ type: 'START_MAP', floor: Number(b.getAttribute('data-f')) }); };
      });
      ov.querySelector('[data-x="party"]').onclick = function () { closeSheet(); app.go('party'); };
      ov.querySelector('[data-x="go"]').onclick = function () { app.act({ type: 'START_MAP', floor: maxOpen }); };
    }
  });
}

function openLodging(app) {
  const G = app.G;
  const p = G.parties[G.activeParty];
  const list = p.slots.map(function (s) { return G.heroes[s.hero]; }).filter(Boolean);
  openSheet({
    title: '숙소', sub: '피로를 덜고 부상을 치료합니다. 다만 대기실이 늘 안전하지만은 않습니다.',
    body: '<div class="statgrid">' + list.map(function (h) {
      const st = heroStats(G, h, {});
      return '<div class="s">' + esc(h.name) + '<b>HP ' + st.hp + '</b>피로 ' + h.fatigue + ' · ' + (h.status === 'injured' ? '<span class="danger">부상</span>' : h.status === 'tainted' ? '<span class="danger">오염</span>' : '정상') + '</div>';
    }).join('') + '</div>' +
      '<h3>치료</h3><div class="help">휴식하면 부대 전체 피로가 25 내려가고 사기가 5 오릅니다. 부상은 3일이 지나거나 회복 물약으로 낫습니다.</div>',
    foot: '<button class="btn primary wide" data-x="rest">부대 휴식</button>',
    onMount: function (ov) { ov.querySelector('[data-x="rest"]').onclick = function () { app.act({ type: 'REST' }); closeSheet(); }; }
  });
}

function openTraining(app) {
  const G = app.G;
  const list = G.order.map(function (id) { return G.heroes[id]; }).filter(function (h) { return h && h.status !== 'dead'; });
  const unknown = list.filter(function (h) { return !h.talentKnown; });
  openSheet({
    title: '훈련소', sub: '훈련으로 경험을 쌓고, 적성 감정으로 숨은 재능을 읽습니다.',
    body: '<div class="row between" style="margin-bottom:6px"><span class="small">미감정 ' + unknown.length + '명</span><button class="btn sm primary" data-t="train">부대 훈련 (금 60)</button></div>' +
      '<div class="list">' + list.map(function (h) {
        const t = h.talentKnown ? (h.fakeGrade || h.talent) : '?';
        return '<div class="li"><div class="ic">' + (h.talentKnown ? '✦' : '?') + '</div><div class="tx"><b>' + esc(h.name) + '</b> <span class="tiny muted">Lv ' + h.level + ' · ' + esc(JOBS[h.job.id].name) + '</span><small>재능 ' + t + ' · 주적성 ' + mainFam(h) + '</small></div>' +
          (h.talentKnown ? '<span class="tiny muted">감정 완료</span>' : '<button class="btn sm" data-ap="' + h.id + '">감정 (금 ' + (h.talent === 'S' || h.talent === 'EX' ? 800 : 200) + ')</button>') + '</div>';
      }).join('') + '</div>',
    onMount: function (ov) {
      ov.querySelector('[data-t="train"]').onclick = function () { app.act({ type: 'TRAIN' }); closeSheet(); };
      ov.querySelectorAll('[data-ap]').forEach(function (b) { b.onclick = function () { app.act({ type: 'APPRAISE', hero: b.getAttribute('data-ap') }); }; });
    }
  });
}

function mainFam(h) {
  const apt = h.apt || {};
  let best = 'sword', bv = -1;
  for (const k in apt) if (apt[k] > bv) { bv = apt[k]; best = k; }
  return { sword: '검', bow: '궁', magic: '마법', heal: '치유', command: '지휘', craft: '생산' }[best] || best;
}

function openMess(app) {
  const G = app.G;
  openSheet({
    title: '식당', sub: '한 끼로 기운을 냅니다. 비상식량은 가방에 있습니다.',
    body: '<div class="kv"><span>비상식량</span><b>' + (G.items.it_meal || 0) + '개</b></div>' +
      '<div class="help" style="margin-top:6px">식사하면 피로 −45, 사기 +6. 부대 전체에 먹이려면 가방에서 영웅을 골라 건네세요.</div>',
    foot: '<button class="btn ghost" data-x="bag">가방 열기</button><button class="btn primary grow" data-x="rest">식사하고 쉬기</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x="bag"]').onclick = function () { closeSheet(); app.toast('가방에서 비상식량을 골라 영웅에게 건네세요.'); app.go('bag'); };
      ov.querySelector('[data-x="rest"]').onclick = function () { app.act({ type: 'REST' }); closeSheet(); };
    }
  });
}

function openForge(app) {
  const G = app.G;
  const items = ['it_potion', 'it_meal', 'it_promote', 'it_oathstone', 'it_purify', 'it_hilts'];
  openSheet({
    title: '대장간 · 상점', sub: '게임 재화만 씁니다. 현질은 없습니다.',
    body: '<div class="itemgrid">' + items.map(function (id) {
      const it = ITEMS[id];
      return '<div class="item"><div class="ic"><img src="' + it.icon + '" alt=""></div><div class="nm">' + esc(it.name) + '</div><div class="q">' + fmt(it.price) + '금</div><div class="d">' + esc(it.desc) + '</div>' +
        '<button class="btn sm" data-buy="' + id + '">구매</button></div>';
    }).join('') + '</div>',
    onMount: function (ov) {
      ov.querySelectorAll('[data-buy]').forEach(function (b) { b.onclick = function () { app.act({ type: 'BUY', item: b.getAttribute('data-buy') }); }; });
    }
  });
}

function openTactics(app) {
  const G = app.G;
  openSheet({
    title: '전술소', sub: '규율에 따라 실패 확률과 보상이 달라집니다.',
    body: '<div class="split3">' + ['strict', 'balanced', 'loose'].map(function (id) {
      const r = REGIMES[id];
      return '<button class="card ' + (G.sanctum.regime === id ? 'gold' : '') + '" data-r="' + id + '" style="text-align:left"><b>' + r.name + '</b><div class="tiny muted" style="margin-top:4px">' + esc(r.desc) + '</div>' +
        '<div class="tiny" style="margin-top:4px">사망 ' + Math.round(({ strict: 0.25, balanced: 0.08, loose: 0.20 })[id] * 100) + '% · 후퇴 ' + ({ strict: '낮음', balanced: '높음', loose: '없음' })[id] + '</div></button>';
    }).join('') + '</div>' +
      '<h3>부대 지시</h3><div class="help">출격 전에 편성에서 전열·후열을 정합니다. 전투 중에 지시를 바꾸려면 마력 15가 듭니다.</div>' +
      '<h3>상영 기조</h3><div class="row" style="flex-wrap:wrap">' + Object.keys(SCREENING).map(function (k) {
        return '<button class="pill' + (G.sanctum.screening === k ? ' on' : '') + '" data-s="' + k + '">' + SCREENING[k].name + '</button>';
      }).join('') + '</div>',
    onMount: function (ov) {
      ov.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { app.act({ type: 'SET_REGIME', regime: b.getAttribute('data-r') }); closeSheet(); }; });
      ov.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { app.act({ type: 'SET_POLICY', policy: b.getAttribute('data-s') }); closeSheet(); }; });
    }
  });
}

function openAltar(app) {
  const G = app.G;
  const st = altarState(app);
  const alive = G.order.map(function (id) { return G.heroes[id]; }).filter(function (h) { return h && h.status !== 'dead'; });
  const tabs = [{ id: 'synth', name: '영웅 합성' }, { id: 'promote', name: '승급 의식' }, { id: 'purge', name: '징벌 처분' }];

  let body = '';
  let foot = '';

  if (st.tab === 'synth') {
    const modes = [{ id: 'boost', name: '강화 합성' }, { id: 'combine', name: '조합 합성' }];
    body = '<div class="seg">' + modes.map(function (m) {
      return '<button class="sg' + (st.mode === m.id ? ' on' : '') + '" data-mode="' + m.id + '">' + m.name + '</button>';
    }).join('') + '</div>';
    if (st.mode === 'boost') {
      const base = st.base ? G.heroes[st.base] : null;
      const mats = st.mats.map(function (id) { return G.heroes[id]; }).filter(Boolean);
      const cands = matCandidates(G, st.base, null);
      const pv = base && mats.length ? boostPreview(G, base, mats) : null;
      body += '<div class="split">' +
        '<div><h3 style="margin-top:2px">베이스 <span class="tiny muted">1명</span></h3>' +
          '<div class="hlist">' + (alive.length ? alive.map(function (h) {
            const note = inPartyOf(G, h.id) ? '편성 중' : '';
            return altarHeroRow(h, 'data-base="' + h.id + '"', st.base === h.id, note, '');
          }).join('') : '<div class="empty-note">영웅이 없습니다.</div>') + '</div></div>' +
        '<div><h3 style="margin-top:2px">재료 <span class="tiny muted">' + mats.length + '/' + 3 + '</span></h3>' +
          '<div class="hlist">' + (!base ? '<div class="empty-note">베이스를 먼저 고르세요.</div>' : cands.length ? cands.map(function (h) {
            const on = st.mats.indexOf(h.id) >= 0;
            return altarHeroRow(h, 'data-mat="' + h.id + '"', on, '', on ? '✓' : '＋');
          }).join('') : '<div class="empty-note">재료로 쓸 수 있는 영웅이 없습니다.</div>') + '</div></div>' +
        '</div>' +
        '<div class="help" style="margin-top:5px">재료는 제단이 삼킵니다. ★5 이상·편성 중·서브마스터는 재료가 될 수 없습니다.</div>';
      foot = '<span class="tiny ' + (pv ? '' : 'muted') + ' grow">' + (pv
        ? '금 ' + fmt(pv.gold) + ' · 공포 +' + pv.fear + ' · 경험 +' + fmt(pv.exp) + ' · 공 +' + Math.round(pv.atk * 100) + '% · 방 +' + Math.round(pv.def * 100) + '% · HP +' + Math.round(pv.hp * 100) + '% · 계승 ' + Math.round(pv.chance * 100) + '%'
        : '베이스와 재료를 고르면 결과가 표시됩니다.') + '</span>' +
        '<button class="btn primary" data-exec="boost"' + (pv && G.wallet.gold >= pv.gold ? '' : ' disabled') + '>강화 합성</button>';
    } else {
      const maxStar = combineMaxStar();
      let segs = '';
      for (let s = 1; s <= maxStar; s++) {
        const need = combineNeed(s);
        const have = matCandidates(G, null, s).length;
        segs += '<button class="sg' + (st.star === s ? ' on' : '') + '" data-cstar="' + s + '">★' + s + ' · ' + need + '명 <span class="tiny muted">· 보유 ' + have + '</span></button>';
      }
      body += '<div class="seg" style="flex-wrap:wrap">' + segs + '</div>';
      if (!st.star) {
        body += '<div class="empty-note">합칠 성급을 고르세요. 같은 성급 ' + 3 + '~' + 4 + '명을 바치면 한 단계 위 영웅이 태어납니다.</div>';
        foot = '<span class="tiny muted grow">재료는 같은 성급이어야 합니다.</span>';
      } else {
        const need = combineNeed(st.star);
        const gold = combineGold(st.star);
        const cands = matCandidates(G, null, st.star);
        const picked = st.mats.filter(function (id) { const h = G.heroes[id]; return h && h.starNow === st.star; });
        const poolN = combinePool(G, st.star + 1).length;
        body += '<div class="split"><div>' +
          '<h3 style="margin-top:2px">★' + st.star + ' 재료 <span class="tiny muted">' + picked.length + '/' + need + '</span></h3>' +
          '<div class="hlist">' + (cands.length ? cands.map(function (h) {
            return altarHeroRow(h, 'data-cmat="' + h.id + '"', st.mats.indexOf(h.id) >= 0, '', st.mats.indexOf(h.id) >= 0 ? '✓' : '＋');
          }).join('') : '<div class="empty-note">★' + st.star + ' 재료가 없습니다.</div>') + '</div></div>' +
          '<div><h3 style="margin-top:2px">결과</h3>' +
          '<div class="card gold"><b>★' + st.star + ' → ★' + (st.star + 1) + '</b>' +
            '<div class="small muted" style="margin-top:3px">미보유 ★' + (st.star + 1) + ' 영웅 ' + poolN + '명 중에서 나오거나, 없으면 제단이 새로 빚습니다.</div>' +
            '<div class="kv" style="margin-top:4px"><span>비용</span><b>금 ' + fmt(gold) + '</b></div>' +
            '<div class="kv"><span>공포</span><b>+' + (need * 1) + '</b></div>' +
            '<div class="kv"><span>재료</span><b>' + picked.length + ' / ' + need + '명</b></div></div>' +
          '<div class="help" style="margin-top:5px">재료는 모두 사라집니다. 태어난 영웅은 ★' + (st.star + 1) + '으로 로스터에 합류합니다.</div></div></div>';
        foot = '<span class="tiny ' + (picked.length === need ? '' : 'muted') + ' grow">' + (picked.length === need ? '준비되었습니다. 되돌릴 수 없습니다.' : '재료 ' + need + '명을 모두 고르세요.') + '</span>' +
          '<button class="btn primary" data-exec="combine"' + (picked.length === need && G.wallet.gold >= gold ? '' : ' disabled') + '>조합 합성</button>';
      }
    }
  } else if (st.tab === 'promote') {
    const rows = alive.filter(function (h) { return h.starNow < 7; });
    body = '<div class="list" style="max-height:190px;overflow:auto">' + (rows.length ? rows.map(function (h) {
      const cap = statCap(h.starNow);
      const cost = { 1: [1, 260], 2: [2, 700], 3: [3, 1600], 4: [5, 3800], 5: [8, 9000], 6: [12, 22000] }[h.starNow];
      const ready = h.level >= cap && h.status !== 'tainted' && cost;
      return '<div class="li"><div class="ic">✦</div><div class="tx"><b>' + esc(h.name) + '</b> <span class="tiny gold">' + stars(h.starNow) + '</span>' +
        '<small>Lv ' + h.level + '/' + cap + ' · ' + h.starNow + '성 → ' + (h.starNow + 1) + '성' + (cost ? ' · 승급석 ' + cost[0] + ' · 금 ' + fmt(cost[1]) : '') + (h.starNow >= 3 ? ' · 실패 시 오염 +40' : '') + (h.status === 'tainted' ? ' · <span class="danger">오염</span>' : '') + '</small></div>' +
        (ready ? '<button class="btn sm" data-pr="' + h.id + '">승급</button>' : '<span class="tiny muted">' + (h.status === 'tainted' ? '정화 필요' : '상한 미달') + '</span>') + '</div>';
    }).join('') : '<div class="empty-note">승급할 수 있는 영웅이 없습니다.</div>') + '</div>' +
      '<div class="help" style="margin-top:6px">레벨 상한에 닿은 영웅에게 승급석과 금을 바치면 성급과 상한이 함께 오릅니다. 4성부터는 의식이 흔들릴 수 있어, 실패하면 오염이 쌓입니다.</div>';
    foot = '<span class="tiny muted grow">승급석 ' + (G.items.it_promote || 0) + '개 · 금 ' + fmt(G.wallet.gold) + '</span>' +
      '<button class="btn ghost" data-goto="synth">영웅 합성</button>';
  } else {
    const targets = alive.filter(function (h) { return h.starNow < 6; });
    body = '<div class="split"><div><h3 style="margin-top:2px">처분 대상</h3><div class="list" style="max-height:190px;overflow:auto">' +
      (targets.length ? targets.map(function (h) {
        return '<div class="li"><div class="ic">☩</div><div class="tx"><b>' + esc(h.name) + '</b> <span class="tiny gold">' + stars(h.starNow) + '</span><small>신뢰 ' + h.trust + ' · ' + esc(JOBS[h.job.id].name) + ' · Lv ' + h.level + '</small></div><button class="btn sm danger" data-pg="' + h.id + '">처분</button></div>';
      }).join('') : '<div class="empty-note">바칠 수 있는 영웅이 없습니다.</div>') + '</div></div>' +
      '<div><h3 style="margin-top:2px">징벌적 처분</h3><div class="help">말을 듣지 않는 영웅을 제단에 바칩니다. 영구 소멸, 공포 +12, 전원 신뢰 −4. ★6은 바칠 수 없습니다. 세 번째 처분부터는 누군가 마스터를 다르게 보기 시작합니다.</div>' +
      '<div class="kv" style="margin-top:6px"><span>현재 공포</span><b>' + G.sanctum.fear + '/100</b></div>' +
      '<div class="kv"><span>처분 횟수</span><b>' + (G.sanctum.purgeCount || 0) + '회</b></div></div></div>';
    foot = '<span class="tiny muted grow">처분은 합성과 다릅니다. 재료가 아니라 본보기입니다.</span>' +
      '<button class="btn ghost" data-goto="synth">영웅 합성</button>';
  }

  openSheet({
    title: '합성제단', sub: '영웅을 합치고, 승급하고, 바칩니다. 재료가 된 영웅은 돌아오지 않습니다.',
    body: '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="tb' + (st.tab === t.id ? ' on' : '') + '" data-tab="' + t.id + '">' + t.name + '</button>';
    }).join('') + '</div>' + body,
    foot: foot,
    onMount: function (ov) {
      function rerender() { openAltar(app); }
      ov.querySelectorAll('[data-tab]').forEach(function (b) {
        b.onclick = function () { st.tab = b.getAttribute('data-tab'); rerender(); };
      });
      ov.querySelectorAll('[data-goto]').forEach(function (b) {
        b.onclick = function () { st.tab = b.getAttribute('data-goto'); rerender(); };
      });
      ov.querySelectorAll('[data-mode]').forEach(function (b) {
        b.onclick = function () { st.mode = b.getAttribute('data-mode'); rerender(); };
      });
      ov.querySelectorAll('[data-base]').forEach(function (b) {
        b.onclick = function () {
          const id = b.getAttribute('data-base');
          st.base = st.base === id ? null : id;
          st.mats = st.mats.filter(function (m) { return m !== st.base; });
          rerender();
        };
      });
      ov.querySelectorAll('[data-mat]').forEach(function (b) {
        b.onclick = function () {
          const id = b.getAttribute('data-mat');
          const i = st.mats.indexOf(id);
          if (i >= 0) st.mats.splice(i, 1);
          else if (st.mats.length < 3) st.mats.push(id);
          rerender();
        };
      });
      ov.querySelectorAll('[data-cstar]').forEach(function (b) {
        b.onclick = function () { st.star = Number(b.getAttribute('data-cstar')); st.mats = []; rerender(); };
      });
      ov.querySelectorAll('[data-cmat]').forEach(function (b) {
        b.onclick = function () {
          const id = b.getAttribute('data-cmat');
          const need = combineNeed(st.star);
          const i = st.mats.indexOf(id);
          if (i >= 0) st.mats.splice(i, 1);
          else if (st.mats.length < need) st.mats.push(id);
          rerender();
        };
      });
      const ex = ov.querySelector('[data-exec]');
      if (ex) ex.onclick = function () {
        const kind = ex.getAttribute('data-exec');
        const res = kind === 'boost'
          ? app.act({ type: 'SYNTH_BOOST', base: st.base, mats: st.mats.slice() })
          : app.act({ type: 'SYNTH_COMBINE', star: st.star, mats: st.mats.slice() });
        const done = (res || []).some(function (e) { return e.kind === 'synth:boost' || e.kind === 'synth:combine'; });
        if (!done) rerender();
      };
      ov.querySelectorAll('[data-pr]').forEach(function (b) { b.onclick = function () { app.act({ type: 'PROMOTE', hero: b.getAttribute('data-pr') }); rerender(); }; });
      ov.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { confirmPurge(app, b.getAttribute('data-pg')); }; });
    }
  });
}

function altarState(app) {
  if (!app.altarState) app.altarState = { tab: 'synth', mode: 'boost', base: null, mats: [], star: null };
  const st = app.altarState;
  st.mats = (st.mats || []).filter(function (id) { return !!app.G.heroes[id]; });
  if (st.base && !app.G.heroes[st.base]) st.base = null;
  return st;
}

function inPartyOf(G, id) {
  for (let i = 0; i < G.parties.length; i++) {
    const p = G.parties[i];
    for (let j = 0; j < p.slots.length; j++) if (p.slots[j].hero === id) return true;
  }
  return false;
}

function altarHeroRow(h, attr, selected, note, marker) {
  const job = JOBS[h.job.id] ? JOBS[h.job.id].name : '';
  return '<button class="hrow' + (selected ? ' on' : '') + '" ' + attr + '>' +
    '<span class="face" style="' + artBg(h.art) + '"></span>' +
    '<span class="grow"><b>' + esc(h.name) + '</b> <span class="stars">' + stars(h.starNow) + '</span>' +
    '<small>Lv ' + h.level + ' · ' + esc(job) + (note ? ' · ' + note : '') + '</small></span>' +
    '<span class="mk">' + (marker || '') + '</span></button>';
}

function confirmPurge(app, heroId) {
  const G = app.G;
  const h = G.heroes[heroId];
  if (!h) return;
  openSheet({
    title: '처분 확인 — ' + h.name, sub: '영구 소멸입니다. 되돌릴 수 없습니다.',
    body: '<div class="card danger"><b>' + esc(h.name) + '</b> <span class="stars">' + stars(h.starNow) + '</span>' +
      '<div class="small" style="margin-top:4px">Lv ' + h.level + ' · 신뢰 ' + h.trust + ' · 공포 ' + h.fear + '</div>' +
      '<div class="help" style="margin-top:6px">합성제단에 바치면 이 영웅은 사라집니다. 대기실 전원이 지켜봅니다. 공포 +' + 12 + ', 신뢰 −4, 투지 −5.</div></div>' +
      '<div class="help" style="margin-top:6px">세 번째 처분부터는 누군가 마스터를 다르게 보기 시작합니다.</div>',
    foot: '<button class="btn ghost" data-x="no">취소</button><button class="btn danger grow" data-x="yes">처분한다</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x="no"]').onclick = function () { closeSheet(); };
      ov.querySelector('[data-x="yes"]').onclick = function () { app.act({ type: 'PURGE', hero: heroId }); };
    }
  });
}

function openMine(app) {
  const G = app.G;
  const cool = Math.max(0, ECONOMY.mineCooldownMin * 60000 - (G.lastSeenAt - (G.lastMineAt || 0)));
  const ok = cool <= 0;
  openSheet({
    title: '광산', sub: '재생석은 광산과 층 보상에서 나옵니다.',
    body: '<div class="kv"><span>보관 중인 재생석</span><b>' + G.stones.length + '/12</b></div>' +
      '<div class="kv"><span>다음 채굴</span><b>' + (ok ? '가능' : Math.ceil(cool / 60000) + '분 후') + '</b></div>' +
      '<div class="help" style="margin-top:6px">채굴하면 재생석 1개와 금 40~100을 얻습니다. 재생석은 가방에서 영웅에게 직접 보여주세요.</div>',
    foot: '<button class="btn primary wide" data-x="m" ' + (ok ? '' : 'disabled') + '>채굴</button>',
    onMount: function (ov) { ov.querySelector('[data-x="m"]').onclick = function () { app.act({ type: 'MINE' }); closeSheet(); }; }
  });
}

function openSubmaster(app) {
  const G = app.G;
  const s = G.sanctum.submaster;
  if (G.sanctum.lv < 5) {
    openSheet({ title: '서브마스터의 방', sub: '성역 Lv5부터 열립니다', body: '<div class="empty-note">아직 방이 없습니다. 층을 클리어해 성역을 키우세요. (현재 Lv' + G.sanctum.lv + ')</div>', foot: '<button class="btn primary wide" data-x="1">닫기</button>', onMount: function (ov) { ov.querySelector('[data-x]').onclick = closeSheet; } });
    return;
  }
  const cands = G.order.map(function (id) { return G.heroes[id]; }).filter(function (h) { return h && h.trust >= 50 && h.id !== (s && s.id); });
  const body = (s ? '<div class="card gold"><b>' + esc((G.heroes[s.id] || {}).name || '?') + '</b> — ' + (LAWS[s.law] ? LAWS[s.law].name : '') +
    '<div class="small muted" style="margin-top:3px">' + (LAWS[s.law] ? LAWS[s.law].desc : '') + '</div>' +
    '<div class="kv" style="margin-top:4px"><span>충성</span><b>' + s.loyalty + '</b></div></div>' +
    '<h3>재판 기록</h3>' + (G.sanctum.rulings.length ? G.sanctum.rulings.map(function (r) { return '<div class="journal-entry">' + esc(r.text) + '</div>'; }).join('') : '<div class="empty-note">아직 재판 기록이 없습니다.</div>') +
    '<div class="row" style="margin-top:6px"><button class="btn danger sm" data-dismiss="1">해임</button></div>'
    : '<div class="help">신뢰 50 이상인 영웅을 앉힙니다. 성격에 따라 자치 법이 정해지고, 그 법이 다음 전투의 규칙을 바꿉니다.</div>') +
    '<h3>후보</h3><div class="list">' + cands.slice(0, 6).map(function (h) {
      const law = (h.persona[0] === 'fierce' || h.persona[0] === 'proud' || h.persona[0] === 'mad') ? 'strict' : h.persona[0] === 'cunning' ? 'pragma' : (h.persona[0] === 'kind' || h.persona[0] === 'oath') ? 'warm' : 'free';
      return '<div class="li"><div class="ic">♛</div><div class="tx"><b>' + esc(h.name) + '</b><small>신뢰 ' + h.trust + ' · ' + esc(JOBS[h.job.id].name) + ' · 예상 법 ' + (LAWS[law] ? LAWS[law].name : '') + '</small></div><button class="btn sm" data-app="' + h.id + '">임명</button></div>';
    }).join('') + '</div>';
  openSheet({
    title: '서브마스터의 방', sub: '마스터가 없는 시간은 그가 운영합니다.',
    body: body,
    onMount: function (ov) {
      ov.querySelectorAll('[data-app]').forEach(function (b) { b.onclick = function () { app.act({ type: 'APPOINT', hero: b.getAttribute('data-app') }); closeSheet(); }; });
      const d = ov.querySelector('[data-dismiss]');
      if (d) d.onclick = function () { app.act({ type: 'DISMISS' }); closeSheet(); };
    }
  });
}

function openMemorial(app) {
  const G = app.G;
  openSheet({
    title: '추모비', sub: '떠난 자들의 이름은 지워지지 않습니다.',
    body: G.memorial.length ? '<div class="list">' + G.memorial.slice().reverse().map(function (m) {
      return '<div class="li"><div class="ic">✝</div><div class="tx"><b>' + esc(m.name) + '</b><small>' + m.star + '성 · ' + esc(m.where || '') + ' · ' + esc(m.cause === 'duel' ? '대기실의 결투' : m.cause === 'purge' ? '처분' : m.cause === 'synth' ? '합성 재료' : '전장') + '</small></div></div>';
    }).join('') + '</div>' : '<div class="empty-note">아직 이름이 없습니다. 좋은 일입니다.</div>',
    foot: '<button class="btn primary wide" data-x="1">닫기</button>',
    onMount: function (ov) { ov.querySelector('[data-x]').onclick = closeSheet; }
  });
}
