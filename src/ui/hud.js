// 상단 HUD · 하단 도크. 아이콘은 전부 인라인 심볼 — 이모지 대신 게임 심볼.
import { esc, fmt } from './dom.js';

const ICONS = {
  hub: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
  heroes: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2"/><circle cx="17.5" cy="9" r="2.4"/><path d="M17 14.6c2.6 0 4.5 1.6 4.5 4.4"/></svg>',
  party: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/></svg>',
  summon: '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 6.2L21 10l-5.4 3.4L17 21l-5-3.6L7 21l1.4-7.6L3 10l6.8-1.8z"/></svg>',
  visions: '<svg viewBox="0 0 24 24"><path d="M12 3l4 6-4 12-4-12z"/><path d="M8 9h8"/></svg>',
  journal: '<svg viewBox="0 0 24 24"><path d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2z"/><path d="M8 8h7M8 12h7M8 16h4"/></svg>',
  layout: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>',
  politics: '<svg viewBox="0 0 24 24"><path d="M12 3l8 4v2H4V7z"/><path d="M6 10v7M10 10v7M14 10v7M18 10v7"/><path d="M4 19h16"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/><path d="M9 13h6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.6"/><path d="M12 4v2M12 18v2"/></svg>',
  shard: '<svg viewBox="0 0 24 24"><path d="M12 2l6 7-6 13-6-13z"/><path d="M6 9h12"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.4 3 1.2-6.2L3.2 9.5l6.2-.8z"/></svg>',
  mana: '<svg viewBox="0 0 24 24"><path d="M12 2l7 9-7 11-7-11z"/><path d="M12 7v8"/></svg>',
  sword: '<svg viewBox="0 0 24 24"><path d="M4 20l3-3M7 17l11-11 2-2v4L9 19z"/><path d="M6 15l3 3"/></svg>'
};

export function renderHud(G, app) {
  const s = G.sanctum;
  const el = document.getElementById('hud');
  const inter = Math.round(G.master.interference || 0);
  el.innerHTML =
    '<button class="brand" data-a="hub" aria-label="성역"><div class="crest">' + ICONS.star + '</div><div class="bname">' + esc(s.name) +
      '<small>Lv' + s.lv + '</small></div></button>' +
    '<div class="res">' +
      '<span class="chip" title="금"><i>' + ICONS.coin + '</i><b class="num">' + fmt(G.wallet.gold) + '</b></span>' +
      '<span class="chip" title="뫼비우스 파편"><i>' + ICONS.shard + '</i><b class="num">' + fmt(G.wallet.frag) + '</b></span>' +
      '<span class="chip opt" title="승급석"><i>' + ICONS.star + '</i><b class="num">' + (G.items.it_promote || 0) + '</b></span>' +
      '<span class="chip mana" title="마력 — 전투 개입에 쓴다"><i>' + ICONS.mana + '</i><div class="ifbar"><b style="width:' + inter + '%"></b></div><b class="num">' + inter + '</b></span>' +
      '<button class="iconbtn" data-a="bag" aria-label="가방">' + ICONS.bag + '</button>' +
      '<button class="iconbtn" data-a="settings" aria-label="설정">' + ICONS.gear + '</button>' +
    '</div>';
  el.querySelectorAll('[data-a]').forEach(function (b) { b.addEventListener('click', function () { app.action(b.getAttribute('data-a')); }); });
}

export function renderDock(G, app) {
  const el = document.getElementById('dock');
  const tabs = [
    { id: 'hub', name: '성역' }, { id: 'heroes', name: '영웅' }, { id: 'party', name: '편성' }, { id: 'layout', name: '배치' },
    { id: 'summon', name: '소환' }, { id: 'visions', name: '재생석' }, { id: 'journal', name: '일지' }, { id: 'politics', name: '정치' }
  ];
  el.innerHTML = tabs.map(function (t) {
    const on = (app.screen === t.id || (t.id === 'layout' && app.editLayout)) ? ' class="on"' : '';
    const badge = t.id === 'visions' && G.stones.length ? '<span class="badge">' + G.stones.length + '</span>' : '';
    return '<button data-tab="' + t.id + '"' + on + '>' + ICONS[t.id] + '<span>' + t.name + '</span>' + badge + '</button>';
  }).join('');
  el.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      const id = b.getAttribute('data-tab');
      if (id === 'layout') app.action('layout');
      else app.go(id);
    });
  });
}
