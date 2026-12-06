// 기록의 방 — 재생석 12칸 · 상영 기조 · 영웅에게 직접 보여주기.
import { VISION, SCREENING } from '../data/balance.js';
import { JOBS } from '../data/jobs.js';
import { esc, fmt, openSheet, closeSheet, artBg, toast } from './dom.js';
import { heroStats, jobFit } from '../engine/calc.js';

const KIND_CLASS = { relic: 'r', truth: 'r', fake: 'b', revelation: 'g', external: '', guide: 'g' };

export function renderVisions(app, root) {
  const G = app.G;
  const sel = G.stones.filter(function (s) { return s.id === app.visionSel; })[0] || G.stones[0] || null;
  app.visionSel = sel ? sel.id : null;
  const scr = document.createElement('div');
  scr.className = 'screen paged';
  scr.innerHTML =
    '<div class="row between"><div><h1 style="font-size:15px">기록의 방 · 재생석</h1>' +
      '<div class="tiny muted">본 것이 싸움을 바꿉니다. 같은 기록도 누구에게 보여주느냐에 따라 약이 되기도, 독이 되기도 합니다.</div></div>' +
      '<span class="pill">보관 ' + G.stones.length + '/' + VISION.cap + '</span></div>' +
    '<div class="row" style="margin:6px 0;flex-wrap:wrap"><span class="tiny muted">상영 기조</span>' + Object.keys(SCREENING).map(function (k) {
      return '<button class="pill' + (G.sanctum.screening === k ? ' on' : '') + '" data-pol="' + k + '">' + SCREENING[k].name + '</button>';
    }).join('') + '</div>' +
    '<div class="split">' +
      '<div><div class="vgrid">' + (G.stones.length ? G.stones.slice().reverse().map(function (s) {
        const k = VISION.kinds[s.kind] || VISION.kinds.guide;
        return '<button class="vcard' + (sel && sel.id === s.id ? ' sel' : '') + '" data-v="' + s.id + '">' +
          '<div class="k"><img class="vic" src="assets/item/regen.webp" alt="">' + k.name + ' · ' + s.floor + '층' + (s.auto ? ' · 자동' : '') + '</div>' +
          '<div class="t">' + esc(s.title) + '</div>' +
          '<div class="g">' + (s.tags || []).slice(0, 3).map(function (t) { return '#' + t; }).join(' ') + (s.deaths && s.deaths.length ? ' · 사망 ' + s.deaths.length : '') + '</div>' +
          '</button>';
      }).join('') : '<div class="empty-note">재생석이 없습니다. 광산을 캐거나 층을 클리어해 보세요.</div>') + '</div>' +
      '<div class="help" style="margin-top:6px">자동 상영: 사망이 나온 유품석과 첫 클리어 공략석이 기조에 따라 재생됩니다. 팝업 없이 일지에 한 줄만 남습니다.</div></div>' +
      '<div>' + (sel ? detail(app, sel) : '<div class="empty-note">재생석을 골라 주세요.</div>') + '</div>' +
    '</div>';
  root.appendChild(scr);
  scr.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { app.visionSel = b.getAttribute('data-v'); app.refresh(); }; });
  scr.querySelectorAll('[data-pol]').forEach(function (b) { b.onclick = function () { app.act({ type: 'SET_POLICY', policy: b.getAttribute('data-pol') }); }; });
  const use = scr.querySelector('[data-use]');
  if (use) use.onclick = function () { openStoneTarget(app, app.visionSel); };
  const del = scr.querySelector('[data-del]');
  if (del) del.onclick = function () {
    const s = sel;
    if (!s) return;
    if (!confirm('이 재생석을 폐기할까요? 되돌릴 수 없습니다.')) return;
    G.stones = G.stones.filter(function (x) { return x.id !== s.id; });
    G.journal.unshift({ at: G.lastSeenAt, where: '기록의 방', text: '「' + s.title + '」 폐기. 한 줄만 남았습니다.' });
    app.visionSel = null;
    app.refresh();
    toast('폐기했습니다. 되돌릴 수 없습니다.');
  };
}

function detail(app, s) {
  const G = app.G;
  const k = VISION.kinds[s.kind] || VISION.kinds.guide;
  const used = s.watched && s.watched.length ? s.watched.map(function (id) { return G.heroes[id] ? G.heroes[id].name : id; }).join(', ') : '—';
  return '<div class="card gold"><div class="row between"><b style="font-size:12px">' + esc(s.title) + '</b><span class="tag ' + (KIND_CLASS[s.kind] || '') + '">' + k.name + '</span></div>' +
    '<div class="small muted" style="margin-top:3px">' + s.floor + '층 · ' + (s.dur || 60) + '초 기록 · ' + (s.auto ? '자동 기록' : '수동 획득') + '</div>' +
    '<div style="margin-top:4px">' + (s.tags || []).map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join('') + '</div>' +
    '<div class="kv" style="margin-top:5px"><span>통찰</span><b>+' + (s.insightBase || 1) + ' × 적성 적합</b></div>' +
    '<div class="kv"><span>공포</span><b>+' + (s.fearBase || k.fear) + '</b></div>' +
    (k.resolve ? '<div class="kv"><span>투지</span><b>+' + k.resolve + '</b></div>' : '') +
    (k.contamination ? '<div class="kv"><span>오염</span><b class="danger">+' + k.contamination + '</b></div>' : '') +
    '<div class="kv"><span>이미 본 자</span><b>' + esc(used) + '</b></div>' +
    (s.deaths && s.deaths.length ? '<div class="small danger" style="margin-top:4px">사망: ' + s.deaths.map(function (d) { return d.name; }).join(', ') + '</div>' : '') +
    '<div class="row" style="margin-top:6px"><button class="btn primary grow" data-use="1">영웅에게 보여주기</button><button class="btn danger sm" data-del="1">폐기</button></div></div>';
}

export function openStoneTarget(app, stoneId) {
  const G = app.G;
  const stone = G.stones.filter(function (s) { return s.id === stoneId; })[0];
  if (!stone) return;
  const list = G.order.map(function (id) { return G.heroes[id]; }).filter(function (h) { return h && h.status !== 'dead'; });
  const body = '<div class="help">재생석을 보여줄 영웅을 골라 주세요. 보는 순간 사라집니다.</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));margin-top:6px">' +
    list.map(function (h) {
      const st = heroStats(G, h, {});
      const job = JOBS[h.job.id];
      const fit = (stone.tags || []).indexOf('궁') >= 0 && job.family === 'bow' ? 1 : (stone.tags || []).indexOf('검') >= 0 && job.family === 'sword' ? 1 : (stone.tags || []).indexOf('마법') >= 0 && job.family === 'magic' ? 1 : 0.85;
      return '<button class="item" data-th="' + h.id + '"><div class="row between"><span class="nm">' + esc(h.name) + '</span><span class="tiny gold">' + esc(st.jobName) + '</span></div>' +
        '<div class="d">통찰 +' + (fit >= 1 ? 2 : 1) + ' · 공포 +' + (stone.fearBase || 8) + ' · 적성 ' + (fit >= 1 ? '일치' : '보통') + '</div></button>';
    }).join('') + '</div>';
  openSheet({
    title: '「' + stone.title + '」', sub: '대상 영웅 선택',
    body: body,
    onMount: function (ov) {
      ov.querySelectorAll('[data-th]').forEach(function (b) {
        b.onclick = function () {
          const heroId = b.getAttribute('data-th');
          app.act({ type: 'USE_STONE', stone: stoneId, hero: heroId });
          closeSheet();
          app.visionSel = null;
        };
      });
    }
  });
}
