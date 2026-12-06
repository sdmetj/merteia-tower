// 소환 — 재화는 희소하다. 10연차는 한 줄 캐러셀, 닫기 고정.
import { SUMMON, TALENT } from '../data/balance.js';
import { JOBS } from '../data/jobs.js';
import { esc, fmt, artBg, toast } from './dom.js';

export function renderSummon(app, root) {
  const G = app.G;
  const scr = document.createElement('div');
  scr.className = 'screen paged';
  const free = (G.tickets && G.tickets.ten) || 0;
  scr.innerHTML =
    '<div class="split">' +
      '<div><h1 style="font-size:16px">소환진</h1>' +
      '<div class="tiny muted">뫼비우스 파편은 귀합니다. 층을 오르고 광산을 캐야 다음 소환이 열립니다.</div>' +
      '<div class="card" style="margin-top:8px"><div class="row between"><span>뫼비우스 파편</span><b class="gold" style="font-size:16px">' + fmt(G.wallet.frag) + '</b></div>' +
      '<div class="kv"><span>1회</span><b>' + SUMMON.single + ' 파편</b></div>' +
      '<div class="kv"><span>10연차</span><b>' + SUMMON.ten + ' 파편 · ★3+ 1명 보장</b></div>' +
      (free ? '<div class="kv"><span>무료 10연차</span><b class="ok">' + free + '회</b></div>' : '') +
      '</div>' +
      '<div class="row" style="margin-top:8px"><button class="btn primary grow" data-s="1">1회 소환</button><button class="btn primary grow" data-s="10">10연차' + (free ? ' (무료)' : '') + '</button></div>' +
      '<div class="help" style="margin-top:6px">★5 0.2% · ★4 2% · ★3 10%. 중복 없음. 재능은 감정 전까지 ?입니다.</div>' +
      '</div>' +
      '<div><h3>문 너머</h3>' +
      '<div class="card gold"><b>이름의 문</b><div class="small muted">불린 자는 이 세계의 규칙을 모른 채 옵니다. 성급은 출발선이고, 재능은 감정이 이름을 붙여 줍니다.</div>' +
      '<div class="grid" style="grid-template-columns:repeat(5,1fr);margin-top:8px">' +
      [1, 2, 3, 4, 5].map(function (s) { return '<div class="s" style="text-align:center;font-size:10px;padding:4px">★' + s + '<b style="display:block;color:#D9BC82">' + SUMMON.rate[s] + '%</b></div>'; }).join('') +
      '</div></div>' +
      '<div class="help" style="margin-top:6px">' + (free ? '무료 10연차 1회가 지급되었습니다. 누르면 결과가 한 줄로 펼쳐집니다.' : '파편이 모이면 다시 문을 두드려 보세요. 층 보상과 광산이 파편을 모으는 유일한 길입니다.') + '</div>' +
      (G.stats.summons ? '<div class="tiny muted" style="margin-top:4px">누적 소환 ' + G.stats.summons + '회</div>' : '') +
      '</div></div>';
  root.appendChild(scr);
  scr.querySelectorAll('[data-s]').forEach(function (b) {
    b.onclick = function () {
      const ten = b.getAttribute('data-s') === '10';
      app.act({ type: 'SUMMON', ten: ten });
    };
  });
}

export function showSummonResult(app, p) {
  const box = document.getElementById('summonResult');
  const heroes = p.heroes || [];
  const counts = {};
  for (let i = 0; i < heroes.length; i++) counts[heroes[i].star] = (counts[heroes[i].star] || 0) + 1;
  const summary = [5, 4, 3, 2, 1].filter(function (s) { return counts[s]; }).map(function (s) { return '★' + s + ' ' + counts[s]; }).join(' · ') || '아무도 오지 않았습니다';
  box.innerHTML =
    '<div class="sr-head"><div><b style="font-size:13px">소환 결과</b> <span class="tiny muted">' + (p.free ? '무료 10연차' : (p.cost || 0) + ' 파편') + '</span></div>' +
      '<span class="sum">' + summary + '</span></div>' +
    '<button class="sr-close" aria-label="닫기">×</button>' +
    '<div class="sr-body">' + heroes.map(function (h, i) {
      const job = JOBS[h.job] ? JOBS[h.job].name : '';
      return '<div class="rcard ' + (h.star >= 5 ? 'f5' : h.star === 4 ? 'f4' : '') + '" style="animation-delay:' + (i * 0.05) + 's">' +
        '<div class="art" style="' + artBg(h.art) + ';background-size:cover;background-position:center 14%"></div><div class="shade"></div>' +
        '<span class="st">★' + h.star + '</span><span class="tal">재능 ?</span>' +
        '<span class="nm">' + esc(h.name) + '</span><span class="job">' + esc(job) + '</span></div>';
    }).join('') + '</div>';
  box.classList.add('on');
  const close = function () { box.classList.remove('on'); box.innerHTML = ''; app.refresh(); };
  box.querySelector('.sr-close').onclick = close;
  box.querySelector('.sr-body').onclick = function (e) { if (e.target === box.querySelector('.sr-body')) close(); };
  if (heroes.length === 1 && heroes[0].star >= 4) toast('★' + heroes[0].star + ' ' + heroes[0].name + '이(가) 등장했습니다.', false);
}
