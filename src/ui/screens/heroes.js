import { esc, fmt } from '../dom.js';
import { HERO_BY_ID, ELEMENT_NAME } from '../../data/heroes.js';
import { JOBS } from '../../data/jobs.js';
import { heroCP, partyCP } from '../../engine/calc.js';
import { STAR_NAME } from '../../data/balance.js';
import { TRAITS } from '../../data/traits.js';

export function renderHeroes(root, app) {
  const G = app.G;
  const pid = G.progress.partyActive || 0;
  const party = G.progress.parties[pid] || [];
  let h = '';
  h += '<div class="row between" style="margin-bottom:9px"><div><div class="tiny gold" style="letter-spacing:.18em">ROSTER</div><h1 style="margin:2px 0 0">영웅</h1></div>' +
    '<div class="chips"><span class="chip">' + G.order.length + ' / 60</span><span class="chip amber">' + (pid + 1) + '파티 CP ' + fmt(partyCP(G, party, { synergy: 0, food: 0 })) + '</span></div></div>';

  h += '<div class="card tight"><div class="row between"><div><h3 style="margin:0">' + (pid + 1) + '파티</h3><div class="tiny muted">' + party.length + '/6 · 전열 3 · 후열 3</div></div><button class="btn sm amber" id="hParty">편성</button></div>';
  h += '<div class="row" style="gap:4px;margin-top:7px">';
  for (let i = 0; i < 6; i++) {
    const id = party[i];
    const hero = id ? G.heroes[id] : null;
    const def = id ? HERO_BY_ID[id] : null;
    if (hero && def) h += '<button class="slot filled" data-hero="' + esc(id) + '" style="height:46px"><img src="assets/chars/' + esc(def.art) + '.webp" alt=""></button>';
    else h += '<div class="slot" style="height:46px"></div>';
  }
  h += '</div></div>';

  h += '<div class="row between" style="margin:12px 2px 7px"><h3 style="margin:0">보유 영웅</h3><span class="tiny muted">★ 높은 순</span></div>';
  h += '<div class="hero-grid">';
  const ids = G.order.filter(function (id) { return !!G.heroes[id]; }).sort(function (a, b) {
    const ha = G.heroes[a], hb = G.heroes[b];
    return (hb.starNow - ha.starNow) || (hb.level - ha.level);
  });
  for (let i = 0; i < ids.length; i++) {
    const hero = G.heroes[ids[i]];
    const def = HERO_BY_ID[hero.id];
    if (!def) continue;
    const job = JOBS[hero.job];
    const inParty = party.indexOf(hero.id) >= 0;
    const tc = Object.keys(hero.traits || {}).length;
    const rc = hero.starNow >= 5 ? ' r5' : hero.starNow >= 4 ? ' r4' : '';
    h += '<button class="hero-card' + rc + (inParty ? ' sel' : '') + '" data-hero="' + esc(hero.id) + '">' +
      '<img src="assets/chars/' + esc(def.art) + '.webp" alt="" loading="lazy">' +
      '<div class="stars">' + '★'.repeat(hero.starNow) + '</div>' +
      '<div class="job">' + (job ? job.name : '') + '</div>' +
      (tc > 0 ? '<div class="trait-dot">✦' + tc + '</div>' : '') +
      '<div class="meta"><div class="nm">' + esc(hero.name) + '</div><div class="lv">Lv' + hero.level + ' · ' + Math.round(heroCP(G, hero)) + ' CP</div></div></button>';
  }
  h += '</div>';

  h += '<div class="card tight" style="margin-top:12px"><div class="row between"><h3 style="margin:0">추모록</h3><span class="tiny muted">' + Object.keys(G.dead).length + '명</span></div>';
  const dead = Object.keys(G.dead);
  if (dead.length === 0) h += '<div class="small muted" style="margin-top:4px">아직 이름을 새기지 않았습니다.</div>';
  for (let i = 0; i < dead.length; i++) {
    const d = G.dead[dead[i]];
    h += '<div class="item"><span class="pill danger">' + (d.floor || '—') + '</span><div class="grow"><div class="nm">' + esc(d.name) + '</div><div class="sub">' + STAR_NAME[d.starNow] + ' · ' + esc(d.cause) + '</div></div></div>';
  }
  h += '</div>';

  root.innerHTML = h;
  root.onclick = function (e) {
    const b = e.target.closest('#hParty');
    if (b) { app.go('party'); return; }
    const c = e.target.closest('[data-hero]');
    if (c) app.heroSheet(c.getAttribute('data-hero'));
  };
}
