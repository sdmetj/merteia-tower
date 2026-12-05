import { esc } from '../dom.js';
import { HERO_BY_ID, ELEMENT_NAME } from '../../data/heroes.js';
import { JOBS } from '../../data/jobs.js';
import { heroCP } from '../../engine/calc.js';
import { STAR_NAME } from '../../data/balance.js';

export function renderHeroes(root, app) {
  const G = app.G;
  const pid = G.progress.partyActive || 0;
  const party = G.progress.parties[pid];
  let h = '';
  h += '<div class="card tight">';
  h += '<div class="row between"><h3 style="margin:0">' + (pid + 1) + '파티</h3><span class="tiny muted">' + party.length + '/5 · 탭해서 영입/해제</span></div>';
  h += '<div class="row" id="partyRow" style="gap:5px;margin-top:8px">';
  for (let i = 0; i < 5; i++) {
    const id = party[i];
    const hero = id ? G.heroes[id] : null;
    const def = id ? HERO_BY_ID[id] : null;
    if (hero && def) h += '<button class="slot filled" data-pick="' + esc(id) + '"><img src="assets/chars/' + esc(def.art) + '.webp" alt=""></button>';
    else h += '<button class="slot" data-pick="+">+</button>';
  }
  h += '</div></div>';

  h += '<div class="row between" style="margin:4px 2px 8px"><h3 style="margin:0">로스터 ' + G.order.length + '명</h3><span class="tiny muted">비전투직은 성역에서 일합니다</span></div>';
  h += '<div class="hero-grid">';
  const ids = G.order.slice().sort(function (a, b) {
    const ha = G.heroes[a], hb = G.heroes[b];
    return (hb.starNow - ha.starNow) || (hb.level - ha.level);
  });
  for (let i = 0; i < ids.length; i++) {
    const hero = G.heroes[ids[i]];
    const def = HERO_BY_ID[hero.id];
    if (!def) continue;
    const job = JOBS[hero.job];
    const inParty = party.indexOf(hero.id) >= 0;
    h += '<button class="hero-card' + (inParty ? ' sel' : '') + '" data-hero="' + esc(hero.id) + '">' +
      '<img src="assets/chars/' + esc(def.art) + '.webp" alt="" loading="lazy">' +
      '<div class="stars">' + '★'.repeat(hero.starNow) + '</div>' +
      '<div class="job">' + (job ? job.name : '') + '</div>' +
      '<div class="meta"><div class="nm">' + esc(hero.name) + '</div><div class="lv">Lv' + hero.level + ' · ' + ELEMENT_NAME[hero.element] + ' · ' + Math.round(heroCP(G, hero)) + ' CP</div></div></button>';
  }
  h += '</div>';

  h += '<div class="card tight" style="margin-top:12px"><h3 style="margin:0 0 6px">추모록</h3>';
  const dead = Object.keys(G.dead);
  if (dead.length === 0) h += '<div class="small muted">아직 이름을 새기지 않았습니다.</div>';
  for (let i = 0; i < dead.length; i++) {
    const d = G.dead[dead[i]];
    h += '<div class="item"><span class="pill danger">' + d.floor + '층</span><div class="grow"><div class="nm">' + esc(d.name) + '</div><div class="sub">' + STAR_NAME[d.starNow] + ' · ' + esc(d.cause) + ' · ' + esc(d.lastLine) + '</div></div></div>';
  }
  h += '</div>';

  root.innerHTML = h;
  root.onclick = function (e) {
    const p = e.target.closest('[data-pick]');
    if (p) {
      const id = p.getAttribute('data-pick');
      if (id === '+') app.pickPartyHero();
      else if (G.heroes[id]) app.heroSheet(id);
      return;
    }
    const c = e.target.closest('[data-hero]');
    if (c) app.heroSheet(c.getAttribute('data-hero'));
  };
}
