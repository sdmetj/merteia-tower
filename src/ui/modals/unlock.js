import { esc } from '../dom.js';
import { UNLOCK_BY_ID } from '../../data/unlocks.js';

const TRY = {
  'summon.open': { tab: 'summon', label: '소환해보기' },
  'tower.open': { tab: 'tower', label: '탑 열기' },
  'lobby.open': { tab: 'lobby', label: '성역 보기' },
  'lobby.build': { tab: 'lobby', label: '배치해보기' },
  'delegation.open': { call: 'delegation', label: '맡겨보기' },
  'log.open': { tab: 'log', label: '기록 보기' },
  'log.memorial': { tab: 'log', label: '추모록' },
  'hero.ascend': { tab: 'heroes', label: '영웅 보기' },
  'hero.fusion': { tab: 'heroes', label: '영웅 보기' },
  'daydungeon.open': { tab: 'tower', label: '탑 열기' },
  'shop.open': { call: 'shop', label: '상점 열기' }
};

export function showUnlockQueue(app) {
  const G = app.G;
  const queue = G.progress.unlocks.filter(function (id) {
    return G.progress.unlockSeen.indexOf(id) < 0;
  });
  if (queue.length === 0) return;
  let idx = 0;
  let pending = null;

  function next() {
    if (idx >= queue.length) { app.refresh(); return; }
    const id = queue[idx];
    const u = UNLOCK_BY_ID[id];
    if (!u) {
      app.act({ type: 'UNLOCK_SEEN', id: id });
      idx++;
      next();
      return;
    }
    let html = '<div class="tiny" style="color:var(--point);letter-spacing:.1em">해금</div>';
    html += '<h2 style="margin:4px 0 2px">' + esc(u.card.title) + '</h2>';
    html += '<div class="small" style="color:var(--elf)">' + esc(u.card.line) + '</div>';
    const tryIt = TRY[u.tryIt];
    html += '<div class="row" style="margin-top:14px">';
    if (tryIt) html += '<button class="btn primary grow" id="uTry">' + esc(tryIt.label) + '</button>';
    html += '<button class="btn ghost grow" id="uOk">확인</button></div>';
    const sheet = app.open(html);
    function done(go) {
      app.act({ type: 'UNLOCK_SEEN', id: id });
      idx++;
      app.close();
      if (go && tryIt) pending = tryIt;
      if (idx < queue.length) setTimeout(next, 160);
      else {
        app.refresh();
        if (pending) {
          const p = pending;
          pending = null;
          if (p.tab) app.go(p.tab);
          if (p.call === 'delegation') app.openDelegation();
          if (p.call === 'shop') app.openShop();
        }
      }
    }
    sheet.querySelector('#uOk').onclick = function () { done(false); };
    const t = sheet.querySelector('#uTry');
    if (t) t.onclick = function () { done(true); };
  }
  next();
}
