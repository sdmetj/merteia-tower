import { fmt, esc } from './dom.js';
import { isOpen } from '../engine/progression.js';

const TABS = [
  { id: 'tower', ico: '🗼', label: '탑', need: 'tower.open' },
  { id: 'lobby', ico: '🏛', label: '성역', need: 'lobby.build' },
  { id: 'heroes', ico: '⚔', label: '영웅', need: 'tab.heroes' },
  { id: 'summon', ico: '✦', label: '소환', need: 'tab.summon' },
  { id: 'log', ico: '📜', label: '기록', need: 'tab.log' }
];

export function tabOpen(G, tab) {
  if (tab.need === 'tower.open') return G.progress.unlocks.indexOf('climb_basic') >= 0;
  return isOpen(G, tab.need);
}

export function renderTopbar(G) {
  const n = document.getElementById('topbar');
  if (!n) return;
  const room = G.master.roomName || '이름 없는 성역';
  n.innerHTML =
    '<div class="brand">' + esc(room) + '<small>백층의 탑 · ' + G.progress.floor + '층' + (G.progress.bestFloor ? ' · 최고 ' + G.progress.bestFloor + '층' : '') + '</small></div>' +
    '<div class="res">' +
    '<span><i>◈</i><b class="num">' + fmt(G.wallet.gold) + '</b></span>' +
    '<span><i style="color:#7FE0C4">✧</i><b class="num">' + fmt(G.wallet.fragment) + '</b></span>' +
    '<span><i style="color:#F2B441">✦</i><b class="num">' + fmt(G.wallet.shard) + '</b></span>' +
    '</div>';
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
    b.innerHTML = '<span class="ico">' + t.ico + '</span><span>' + t.label + '</span>';
    if (open && !tabSeen(G, t.id) && t.id !== 'tower') {
      const d = document.createElement('span');
      d.className = 'dot';
      b.appendChild(d);
    }
    b.onclick = function () {
      if (!open) {
        const why = lockText(t);
        if (window.__toast) window.__toast(why);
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

function lockText(t) {
  if (t.id === 'lobby') return '5층 보스를 넘기면 열립니다';
  if (t.id === 'log') return '3층을 넘기면 열립니다';
  if (t.id === 'heroes') return '소환진을 누르면 열립니다';
  return '아직 잠겨 있습니다';
}
