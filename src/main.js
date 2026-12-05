// 배선만. 로직은 engine/ui에 있다.
import { createState, normalize } from './engine/state.js';
import { dispatch } from './engine/actions.js';
import { load, save } from './storage/save.js';
import { createApp } from './ui/app.js';
import { toast } from './ui/toast.js';
import { clockParts } from './engine/worldClock.js';

const DAY = 86400000;
let saveTimer = null;
let stopping = false;

function nowMs() { return Date.now(); }

function seedOf(t) { return (Math.floor(t / 1000) ^ 0x5f3759df) >>> 0; }

function boot() {
  const now = nowMs();
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('reset') === '1') {
      localStorage.removeItem('pmu.save.v1');
      localStorage.removeItem('pmu.save.bak');
      window.__bootReset = { left: localStorage.getItem('pmu.save.v1'), bak: localStorage.getItem('pmu.save.bak') };
      history.replaceState(null, '', location.pathname);
    }
  } catch (e) { /* noop */ }
  let G = load();
  if (!G) {
    G = createState(seedOf(now), now);
    G.settings.tzOffset = -new Date().getTimezoneOffset();
  }
  G = normalize(G);
  if (typeof G.settings.tzOffset !== 'number') G.settings.tzOffset = -new Date().getTimezoneOffset();
  window.__toast = toast;

  const debounced = function (state) {
    if (stopping) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { save(state); }, 800);
  };

  const app = createApp(G, {
    save: function (state) { debounced(state); },
    onNewGame: function () {
      stopping = true;
      if (saveTimer) clearTimeout(saveTimer);
      try {
        localStorage.removeItem('pmu.save.v1');
        localStorage.removeItem('pmu.save.bak');
      } catch (e) { /* noop */ }
      location.reload();
    }
  });
  window.__app = app;
  if (G.progress.tutorial.done) setTimeout(function () { app.showUnlockQueue(); }, 400);

  // 오프라인 정산 — 닫혀 있던 시간만큼 세계를 흘린다.
  const gap = now - (G.world.lastTickAt || now);
  if (gap > 60000 && G.progress.tutorial.done) {
    const to = Math.min(now, (G.world.lastTickAt || now) + 30 * DAY);
    const res = dispatch(G, { type: 'WORLD_ADVANCE', to: to, maxUnits: 60000 });
    const rep = (res.events || []).filter(function (e) { return e.kind === 'world:report'; })[0];
    if (rep && (rep.payload.battles > 0 || rep.payload.lines.length > 0 || rep.payload.deaths.length > 0)) {
      setTimeout(function () { app.openReport(rep.payload); }, 80);
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (stopping) return;
      G.world.lastTickAt = G.world.simT;
      save(G);
    } else {
      const t = nowMs();
      const gap2 = t - (G.world.lastTickAt || t);
      if (gap2 > 30000 && G.progress.tutorial.done) {
        const to = Math.min(t, (G.world.lastTickAt || t) + 30 * DAY);
        const res = dispatch(G, { type: 'WORLD_ADVANCE', to: to, maxUnits: 60000 });
        const rep = (res.events || []).filter(function (e) { return e.kind === 'world:report'; })[0];
        if (rep) app.openReport(rep.payload);
        app.refresh();
      }
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(function () {});
    });
  }
}

boot();
