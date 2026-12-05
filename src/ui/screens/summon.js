import { esc, fmt } from '../dom.js';
import { SUMMON, STAR_NAME } from '../../data/balance.js';
import { HERO_BY_ID } from '../../data/heroes.js';
import { JOBS } from '../../data/jobs.js';
import { heroCP } from '../../engine/calc.js';

export function renderSummon(root, app) {
  const G = app.G;
  const f = SUMMON.free;
  const p = SUMMON.premium;
  const pity = G.progress.pity || 0;
  let h = '';
  h += '<div class="row between" style="margin-bottom:9px"><div><div class="tiny gold" style="letter-spacing:.18em">SUMMON</div><h1 style="margin:2px 0 0">소환진</h1></div><span class="chip">' + G.order.length + ' / 60</span></div>';

  h += '<div class="summon-banner">';
  h += '<div class="glyph">✧</div>';
  h += '<div class="tiny gold" style="letter-spacing:.16em">MÖBIUS SUMMON</div><h1>뫼비우스 서먼</h1>';
  h += '<div class="small muted" style="margin:3px 0 0">같은 이름은 두 번 불려오지 않습니다.</div>';
  h += '<div class="rate"><span class="chip">★1 55%</span><span class="chip">★2 33%</span><span class="chip amber">★3 12%</span></div>';
  h += '<div class="row"><button class="btn primary grow" data-act="free1">1회 · ' + fmt(f.cost) + ' 파편</button><button class="btn grow" data-act="free10">10회 · ' + fmt(f.cost10) + '</button></div>';
  h += '</div>';

  h += '<div class="summon-banner prem">';
  h += '<div class="glyph">✦</div>';
  h += '<div class="tiny gold" style="letter-spacing:.16em">GATE OF NAMES</div><h1>이름의 문</h1>';
  h += '<div class="small muted" style="margin:3px 0 0">★3 74.5% · ★4 22% · ★5 3.5% · 60회 천장.</div>';
  h += '<div class="row between tiny muted" style="margin-top:9px"><span>천장</span><span class="num">' + pity + ' / 60</span></div>';
  h += '<div class="bar" style="margin:5px 0 10px"><i style="width:' + Math.round(pity / 60 * 100) + '%"></i></div>';
  h += '<div class="row"><button class="btn primary grow" data-act="prem1">1회 · ' + fmt(p.cost) + ' 조각</button><button class="btn grow" data-act="prem10">10회 · ' + fmt(p.cost10) + '</button></div>';
  h += '</div>';

  h += '<div class="card tight"><div class="row between"><h3 style="margin:0">최근 영웅</h3><span class="tiny muted">탭해서 상세</span></div>';
  const recent = G.order.slice(-9).reverse();
  if (recent.length === 0) h += '<div class="empty">아직 부른 이름이 없습니다</div>';
  h += '<div class="hero-grid" style="margin-top:8px;grid-template-columns:repeat(3,1fr)">';
  for (let i = 0; i < recent.length; i++) {
    const id = recent[i];
    const hero = G.heroes[id];
    const def = HERO_BY_ID[id];
    if (!hero || !def) continue;
    const rc = hero.starNow >= 5 ? ' r5' : hero.starNow >= 4 ? ' r4' : '';
    h += '<button class="hero-card' + rc + '" data-hero="' + esc(id) + '"><img src="assets/chars/' + esc(def.art) + '.webp" alt=""><div class="stars">' + '★'.repeat(hero.starNow) + '</div><div class="meta"><div class="nm">' + esc(hero.name) + '</div><div class="lv">' + esc(JOBS[hero.job] ? JOBS[hero.job].name : '') + ' · Lv' + hero.level + '</div></div></button>';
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
