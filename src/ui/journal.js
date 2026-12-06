// 일지·정치.
import { PERSONA_NAME, PERSONA_TONE } from '../data/heroes.js';
import { JOBS } from '../data/jobs.js';
import { LAWS, REGIMES } from '../data/traits.js';
import { SOCIETY } from '../data/balance.js';
import { esc, fmt, timeAgo, toast, openSheet, closeSheet, artBg, stars } from './dom.js';

export function renderJournal(app, root) {
  const G = app.G;
  const scr = document.createElement('div');
  scr.className = 'screen paged';
  const entries = G.journal || [];
  scr.innerHTML =
    '<div class="row between"><div><h1 style="font-size:15px">일지</h1><div class="tiny muted">전투·재생석·대기실의 사건이 시간과 함께 남습니다.</div></div>' +
      '<span class="pill">' + entries.length + '건</span></div>' +
    '<div style="margin-top:6px">' + (entries.length ? entries.map(function (j) {
      return '<div class="journal-entry"><small>' + esc(j.where || '') + ' · ' + timeAgo(j.at, G.lastSeenAt) + '</small>' + esc(j.text) + '</div>';
    }).join('') : '<div class="empty-note">아직 아무 일도 없습니다. 탑의 문을 열어 보세요.</div>') + '</div>';
  root.appendChild(scr);
}

export function renderPolitics(app, root) {
  const G = app.G;
  const s = G.sanctum;
  const factions = s.factions || [];
  const subs = s.submaster ? G.heroes[s.submaster.id] : null;
  const scr = document.createElement('div');
  scr.className = 'screen paged';
  scr.innerHTML =
    '<div class="row between"><div><h1 style="font-size:15px">정치</h1><div class="tiny muted">사람이 7명을 넘으면 파벌이 생깁니다. 마스터는 제도·배치·처분으로만 조율합니다.</div></div>' +
      '<span class="pill">공포 ' + s.fear + '</span></div>' +
    '<div class="split" style="margin-top:6px">' +
      '<div><h3>대기실</h3>' +
        '<div class="card"><div class="row between"><span>규율</span><b>' + (REGIMES[s.regime] ? REGIMES[s.regime].name : s.regime) + '</b></div>' +
        '<div class="row between" style="margin-top:3px"><span>공포</span><span class="small">' + s.fear + '/100</span></div>' +
        '<div class="fearbar"><b style="width:' + s.fear + '%"></b></div>' +
        '<div class="tiny muted" style="margin-top:4px">공포는 복종을 사지만, 판단력과 각성을 팔아 넘깁니다.</div>' +
        '<div class="kv" style="margin-top:4px"><span>처분</span><b>' + (s.purgeCount || 0) + '회</b></div>' +
        '<div class="kv"><span>인원</span><b>' + G.order.length + '명 / 파벌 기준 ' + SOCIETY.factionAt + '명</b></div>' +
        '</div>' +
        '<h3>소문</h3><div class="help">' + esc(s.rumor || '조용합니다.') + '</div>' +
        '<h3>파벌</h3>' + (factions.length ? factions.map(function (f) {
          const leader = G.heroes[f.leader];
          return '<div class="card" style="margin-bottom:5px"><div class="row between"><b>' + esc(f.name) + '</b><span class="tag">' + (f.members.length) + '명</span></div>' +
            '<div class="tiny muted">리더 ' + esc(leader ? leader.name : '?') + ' · 결속 ' + f.cohesion + ' · 성향 ' + (PERSONA_TONE[f.tone] || '') + '</div>' +
            '<div class="tiny" style="margin-top:2px">' + f.members.slice(0, 6).map(function (id) { return G.heroes[id] ? G.heroes[id].name : ''; }).filter(Boolean).join(', ') + '</div></div>';
        }).join('') : '<div class="empty-note">아직 파벌이 없습니다. ' + (G.order.length < SOCIETY.factionAt ? '인원이 ' + SOCIETY.factionAt + '명을 넘으면 생깁니다.' : '곧 생길 겁니다.') + '</div>') +
      '</div>' +
      '<div><h3>서브마스터</h3>' +
        (subs ? '<div class="card gold"><div class="row between"><b>' + esc(subs.name) + '</b><span class="tag g">' + (LAWS[s.submaster.law] ? LAWS[s.submaster.law].name : '') + '</span></div>' +
          '<div class="tiny muted">' + (LAWS[s.submaster.law] ? LAWS[s.submaster.law].desc : '') + '</div>' +
          '<div class="kv" style="margin-top:4px"><span>충성</span><b>' + s.submaster.loyalty + '</b></div></div>'
          : (s.lv < 5 ? '<div class="help">성역 Lv5부터 서브마스터의 방이 열립니다. (현재 Lv' + s.lv + ')</div>'
            : '<div class="help">아직 서브마스터를 앉히지 않았습니다. 신뢰 50 이상인 영웅이 후보입니다.</div>')) +
        '<div class="row" style="margin-top:5px"><button class="btn sm" data-sub="1">서브마스터의 방</button></div>' +
        '<h3>재판 기록</h3>' + (s.rulings && s.rulings.length ? s.rulings.slice(0, 5).map(function (r) { return '<div class="journal-entry">' + esc(r.text) + '</div>'; }).join('') : '<div class="empty-note">아직 재판 기록이 없습니다.</div>') +
        '<h3>추모</h3>' + (G.memorial.length ? G.memorial.slice(-4).reverse().map(function (m) { return '<div class="journal-entry">' + esc(m.name) + ' — ' + esc(m.where || '') + '</div>'; }).join('') : '<div class="tiny muted">아직 이름이 없습니다.</div>') +
        '<div class="row" style="margin-top:5px"><button class="btn sm" data-mem="1">추모비</button><button class="btn sm danger" data-purge="1">처분</button></div>' +
      '</div>' +
    '</div>';
  root.appendChild(scr);
  scr.querySelector('[data-sub]').onclick = function () { app.openFacility('submaster'); };
  scr.querySelector('[data-mem]').onclick = function () { app.openFacility('memorial'); };
  scr.querySelector('[data-purge]').onclick = function () { app.openFacility('altar'); };
}
