import { fmt, esc } from './dom.js';
import { isOpen } from '../engine/progression.js';
import { REGIMES } from '../data/traits.js';

const ICONS = {
  heroes: '<svg viewBox="0 0 24 24"><path d="M12 3c-3 0-5 2.2-5 5v2c0 2.3 1 4.2 2.6 5.3V18l2.4 2 2.4-2v-2.7C16 14.2 17 12.3 17 10V8c0-2.8-2-5-5-5Z"/><path d="M9 10h6"/><path d="M5 21c.8-2.3 3.4-3.6 7-3.6s6.2 1.3 7 3.6"/></svg>',
  party: '<svg viewBox="0 0 24 24"><path d="M7 20v-4.5M12 20v-7M17 20v-4.5"/><circle cx="7" cy="7" r="2.4"/><circle cx="12" cy="5.5" r="2.4"/><circle cx="17" cy="7" r="2.4"/><path d="M4 13.5c1-1.4 2-2 3-2s2 .6 3 2M14 13.5c1-1.4 2-2 3-2s2 .6 3 2"/></svg>',
  lobby: '<svg viewBox="0 0 24 24"><path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/><path d="M4 20h16"/><path d="M2 7.5 12 2l10 5.5"/></svg>',
  log: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 11h7M9 15h7M9 7h3"/></svg>',
  summon: '<svg viewBox="0 0 24 24"><path d="M12 2.5 13.8 9l6.2 1.5-5 4.6 1.4 6.4L12 18l-4.4 3.5L9 15.1l-5-4.6L10.2 9z"/></svg>'
};

const TABS = [
  { id: 'heroes', ico: 'heroes', label: '영웅', need: 'tab.heroes' },
  { id: 'party', ico: 'party', label: '편성', need: 'tab.heroes' },
  { id: 'lobby', ico: 'lobby', label: '배치', need: null },
  { id: 'log', ico: 'log', label: '일지', need: 'tab.log' }
];

export function tabOpen(G, tab) {
  if (tab.need === 'tower.open') return G.progress.unlocks.indexOf('climb_basic') >= 0;
  if (!tab.need) return true;
  return isOpen(G, tab.need);
}

export function lockText(tab) {
  if (tab.id === 'lobby') return '5층 보스를 넘기면 배치가 열립니다';
  if (tab.id === 'log') return '3층을 넘기면 기록이 열립니다';
  return '아직 잠겨 있습니다';
}

export function renderTopbar(G, app) {
  const n = document.getElementById('topbar');
  if (!n) return;
  const room = G.master.roomName || '이름 없는 성역';
  const regime = REGIMES[G.master.regime] || REGIMES.balanced;
  n.innerHTML =
    '<button class="brand" id="hudHome" aria-label="성역으로">' +
      '<span class="crest">◆</span>' +
      '<span><span class="bname">' + esc(room) + '</span>' +
      '<span class="bsub"><b>' + G.progress.floor + '층</b> · 최고 ' + (G.progress.bestFloor || 0) + '층</span></span>' +
    '</button>' +
    '<button class="regime-chip" id="hudRegime" aria-label="성역 규율">' + esc(regime.short) + '</button>' +
    '<div class="res">' +
      '<span><i style="color:#D9BC82">◈</i><b class="num">' + fmt(G.wallet.gold) + '</b></span>' +
      '<span><i style="color:#7FD6C4">✧</i><b class="num">' + fmt(G.wallet.fragment) + '</b></span>' +
      '<span><i style="color:#A8C2FF">✦</i><b class="num">' + fmt(G.wallet.shard) + '</b></span>' +
    '</div>';
  const home = n.querySelector('#hudHome');
  if (home) home.onclick = function () { app.go('lobby'); };
  const rg = n.querySelector('#hudRegime');
  if (rg) rg.onclick = function (e) { e.stopPropagation(); app.openRegime(); };
}

export function renderTabbar(G, active, onSelect) {
  const n = document.getElementById('tabbar');
  if (!n) return;
  n.innerHTML = '';
  for (let i = 0; i < TABS.length; i++) {
    const t = TABS[i];
    const open = tabOpen(G, t);
    const b = document.createElement('button');
    b.className = (active === t.id ? 'on ' : '') + (open ? '' : 'locked');
    b.innerHTML = ICONS[t.ico] + '<span>' + t.label + '</span>';
    if (open && !tabSeen(G, t.id) && t.id !== 'party') {
      const d = document.createElement('span');
      d.className = 'dot';
      b.appendChild(d);
    }
    b.onclick = function () {
      if (!open) {
        if (window.__toast) window.__toast(lockText(t));
        return;
      }
      onSelect(t.id);
    };
    n.appendChild(b);
  }
}

function tabSeen(G, id) {
  return (G.progress.tabSeen || []).indexOf(id) >= 0;
}
