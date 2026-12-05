// 배선만. 로직은 engine/ui에 있다.
import { createGame, normalize } from './engine/state.js';
import { dispatch } from './engine/actions.js';
import { load, save, clear } from './storage/save.js';
import { createApp } from './ui/app.js';
import { toast, openSheet, closeSheet, artBg, esc } from './ui/dom.js';

let saveTimer = null;
let stopping = false;

function nowMs() { return Date.now(); }
function seedOf(t) { return (Math.floor(t / 1000) ^ 0x5f3759df) >>> 0; }

function boot() {
  const now = nowMs();
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('reset') === '1') {
      clear();
      const u = new URL(location.href);
      u.searchParams.delete('reset');
      history.replaceState(null, '', u.pathname + u.search);
    }
  } catch (e) { /* noop */ }
  let G = load();
  if (!G) {
    G = createGame(seedOf(now), now);
    G.settings.tzOffset = -new Date().getTimezoneOffset();
  }
  G = normalize(G);
  G.lastSeenAt = G.lastSeenAt || now;
  window.__toast = toast;

  const debounced = function (state) {
    if (stopping) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { save(state); }, 700);
  };
  const app = createApp(G, {
    save: function (state) { debounced(state); },
    onNewGame: function () {
      stopping = true;
      clear();
      location.reload();
    }
  });
  window.__app = app;
  window.__game = G;

  // 첫 화면 — 시작 영웅 선택
  if (!G.master.starterChosen) showStarter(app);

  // 오프라인 정산
  const gap = now - (G.lastSeenAt || now);
  if (gap > 5 * 60000 && (G.master.starterChosen || G.progress.tutorial.done)) {
    const to = Math.min(now, G.lastSeenAt + 30 * 86400000);
    setTimeout(function () { app.act({ type: 'ADVANCE', to: to }); }, 600);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (stopping) return;
      save(G);
    } else {
      const t = nowMs();
      const gap2 = t - (G.lastSeenAt || t);
      if (gap2 > 60000) {
        const to = Math.min(t, G.lastSeenAt + 30 * 86400000);
        app.act({ type: 'ADVANCE', to: to });
      } else {
        app.refresh();
      }
    }
  });

  setInterval(function () { if (!document.hidden) save(G); }, 20000);

  const rot = document.getElementById('rotate');
  if (rot) {
    const x = rot.querySelector('.x');
    if (x) x.onclick = function () { rot.style.display = 'none'; };
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(function () { /* noop */ });
    });
  }
}

function showStarter(app) {
  const G = app.G;
  const body = '<div class="help" style="text-align:center">이름의 문이 열렸다. 첫 영웅 하나를 고르라. 나머지는 성역에 이미 서 있다.</div>' +
    '<div class="choice">' +
      pick('h_001', '엘렌', '한 자루의 검', '전열 근접 딜러. ★5 검사 — 초반의 무게를 혼자 버틴다.') +
      pick('h_002', '라나', '값을 매기는 자', '전열 근접 딜러. ★5 검사 — 적색 단발, 왼뿔과 잘린 오른뿔.') +
    '</div>' +
    '<div class="help" style="margin-top:10px;text-align:center">★1 테레헨과 ★1 돌쇠·영자가 함께 왔다. 테레헨은 평범해 보인다.</div>';
  openSheet({
    title: '첫 영웅', sub: '선택은 한 번뿐이다', body: body, cls: 'starter', locked: true,
    onMount: function (ov) {
      ov.querySelectorAll('[data-pick]').forEach(function (b) {
        b.onclick = function () {
          app.act({ type: 'STARTER', id: b.getAttribute('data-pick') });
          closeSheet();
          showIntro(app);
        };
      });
    }
  });
}

function pick(id, name, title, desc) {
  return '<button class="pick" data-pick="' + id + '"><div class="art" style="' + artBg(id === 'h_001' ? 'ellen' : 'lana') + ';background-size:cover;background-position:center 12%"></div>' +
    '<div class="inf"><div class="nm">' + esc(name) + ' <span class="tiny gold">★5</span></div><div class="ds">' + esc(title) + '</div><div class="ds">' + esc(desc) + '</div></div></button>';
}

function showIntro(app) {
  const G = app.G;
  const body = '<div class="help" style="line-height:1.7">' +
    '<div>1. <b>탑의 문</b>을 눌러 1층에 출격한다. 층은 맵이고, 부대는 스스로 걷는다.</div>' +
    '<div>2. 적과 조우하면 <b>2×3 교전</b>으로 붙는다. 영웅이 스스로 판단하고, 마스터는 간섭력으로만 개입한다.</div>' +
    '<div>3. <b>가방(👜)</b>에서 아이템을 꺼내 영웅에게 직접 건넨다. 재생석을 보여주면 그 층의 기억을 익힌다.</div>' +
    '<div>4. 테레헨에게 <b>빛바랜 흑철 검집</b>을 건네 보라. 다른 영웅에게는 평범한 잡템이다.</div></div>' +
    '<div class="card gold" style="margin-top:8px"><b>오늘의 목표</b><div class="small muted">1층을 클리어하고 성역 Lv를 올린다. 소환 재화는 희소하다 — 한 번이 사건이다.</div></div>';
  openSheet({
    title: '성역에 도착했다', sub: '가로 16:9 · 마스터의 손은 세 곳에만 닿는다',
    body: body,
    foot: '<button class="btn ghost" data-x="bag">가방 열기</button><button class="btn primary grow" data-x="go">성역 보기</button>',
    onMount: function (ov) {
      ov.querySelector('[data-x="bag"]').onclick = function () { closeSheet(); app.go('bag'); };
      ov.querySelector('[data-x="go"]').onclick = function () { closeSheet(); app.go('hub'); };
    }
  });
}

boot();
