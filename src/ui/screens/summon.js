import { esc, fmt } from '../dom.js';
import { SUMMON } from '../../data/balance.js';
import { ROSTER } from '../../data/heroes.js';

export function renderSummon(root, app) {
  const G = app.G;
  const f = SUMMON.free;
  const p = SUMMON.premium;
  const pity = G.progress.pity || 0;
  let h = '';
  h += '<div class="card">';
  h += '<h3>뫼비우스 서먼</h3><h1>이름을 부른다</h1>';
  h += '<div class="small muted" style="margin:4px 0 10px">같은 이름은 두 번 나오지 않습니다. 보유 ' + G.order.length + ' / 60명.</div>';
  h += '<div class="chips" style="margin-bottom:10px"><span class="chip">★1 55%</span><span class="chip">★2 33%</span><span class="chip amber">★3 12%</span><span class="chip grey">10회마다 ★3 확정</span></div>';
  h += '<div class="row"><button class="btn primary grow" data-act="free1">소환 · ' + fmt(f.cost) + ' 파편</button><button class="btn grow" data-act="free10">10회 · ' + fmt(f.cost10) + '</button></div>';
  h += '</div>';

  h += '<div class="card">';
  h += '<h3>이름의 문</h3><h1>고급 소환</h1>';
  h += '<div class="small muted" style="margin:4px 0 10px">★3 74.5% · ★4 22% · ★5 3.5% · 60회 천장.</div>';
  h += '<div class="row between tiny muted"><span>천장</span><span class="num">' + pity + ' / 60</span></div>';
  h += '<div class="bar" style="margin:5px 0 10px"><i style="width:' + Math.round(pity / 60 * 100) + '%;background:var(--amber)"></i></div>';
  h += '<div class="row"><button class="btn primary grow" data-act="prem1">소환 · ' + fmt(p.cost) + ' 조각</button><button class="btn grow" data-act="prem10">10회 · ' + fmt(p.cost10) + '</button></div>';
  h += '</div>';

  h += '<div class="card tight"><h3 style="margin:0 0 6px">최근 영웅</h3><div class="hero-grid" style="grid-template-columns:repeat(4,1fr)">';
  const recent = G.order.slice(-8).reverse();
  if (recent.length === 0) h += '<div class="empty">아직 부른 이름이 없습니다</div>';
  for (let i = 0; i < recent.length; i++) {
    const id = recent[i];
    const hero = G.heroes[id];
    const def = ROSTER.filter(function (r) { return r.id === id; })[0];
    if (!hero || !def) continue;
    h += '<button class="hero-card" data-hero="' + esc(id) + '"><img src="assets/chars/' + esc(def.art) + '.webp" alt=""><div class="stars">' + '★'.repeat(hero.starNow) + '</div><div class="meta"><div class="nm">' + esc(hero.name) + '</div></div></button>';
  }
  h += '</div></div>';

  root.innerHTML = h;
  root.onclick = function (e) {
    const t = e.target.closest('[data-act]');
    if (t) {
      const a = t.getAttribute('data-act');
      if (a === 'free1') app.act({ type: 'SUMMON', mode: 'free', count: 1 });
      if (a === 'free10') app.act({ type: 'SUMMON', mode: 'free', count: 10 });
      if (a === 'prem1') app.act({ type: 'SUMMON', mode: 'premium', count: 1 });
      if (a === 'prem10') app.act({ type: 'SUMMON', mode: 'premium', count: 10 });
      return;
    }
    const hcard = e.target.closest('[data-hero]');
    if (hcard) app.heroSheet(hcard.getAttribute('data-hero'));
  };
}
