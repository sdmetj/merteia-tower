import { esc } from '../dom.js';
import { HERO_BY_ID } from '../../data/heroes.js';
import { STAR_NAME } from '../../data/balance.js';

export function showSummonResult(app, heroes) {
  const list = heroes || [];
  const node = document.createElement('div');
  node.id = 'summonShow';
  const big = list.length <= 3;
  let h = '<div class="halo"></div>';
  h += '<div class="summon-title"><div class="k">MÖBIUS SUMMON</div><h1 style="font-size:24px;margin:4px 0 2px">이름이 불려왔다</h1><div class="small muted">' + list.length + '명이 응답했습니다</div></div>';
  h += '<div class="summon-cards">';
  for (let i = 0; i < list.length; i++) {
    const g = list[i];
    if (g.refund) {
      h += '<div class="summon-card" style="animation-delay:' + (i * 70) + 'ms;display:flex;align-items:center;justify-content:center;min-height:126px;padding:10px;text-align:center">' +
        '<div><div style="font-size:18px;color:var(--gold)">◇</div><div class="small" style="margin-top:4px">' + esc(g.name) + '</div><div class="tiny muted">골드 +300</div></div></div>';
      continue;
    }
    const def = HERO_BY_ID[g.id];
    if (!def) continue;
    const cls = g.star >= 5 ? ' r5' : g.star >= 4 ? ' r4' : '';
    h += '<div class="summon-card' + cls + '" style="animation-delay:' + (i * 70) + 'ms;' + (big ? 'width:150px' : '') + '">' +
      '<img src="assets/chars/' + esc(def.art) + '.webp" alt="">' +
      '<div class="cn"><b>' + esc(g.name) + '</b><span>' + '★'.repeat(g.star) + ' · ' + esc(STAR_NAME[g.star] || '') + '</span></div></div>';
  }
  h += '</div>';
  h += '<button class="btn primary" id="sumOk" style="margin-top:20px;min-width:180px;position:relative;z-index:2">확인</button>';
  h += '<div class="tiny muted" style="margin-top:9px;position:relative;z-index:2">같은 이름은 두 번 불려오지 않습니다</div>';
  node.innerHTML = h;
  document.body.appendChild(node);
  const close = function () {
    node.remove();
    app.refresh();
  };
  node.querySelector('#sumOk').onclick = close;
  node.onclick = function (e) { if (e.target === node) close(); };
}
