import { esc, fmt, timeLabel, dayLabel } from '../dom.js';
import { FLOOR_TYPE_NAME } from '../../data/floors.js';
import { STAR_NAME } from '../../data/balance.js';

const FILTER = {
  journal: null,
  society: ['spar', 'conflict', 'duel', 'awaken', 'society', 'fairy'],
  memorial: null,
  fusion: null
};

export function renderLog(root, app) {
  const G = app.G;
  const tab = app.logTab || 'journal';
  let h = '<div class="tabs">' +
    '<button data-tab="journal" class="' + (tab === 'journal' ? 'on' : '') + '">일지</button>' +
    '<button data-tab="society" class="' + (tab === 'society' ? 'on' : '') + '">성역</button>' +
    '<button data-tab="memorial" class="' + (tab === 'memorial' ? 'on' : '') + '">추모</button>' +
    '<button data-tab="fusion" class="' + (tab === 'fusion' ? 'on' : '') + '">합성</button></div>';

  if (tab === 'journal' || tab === 'society') {
    let lines = G.journal.slice().reverse();
    if (tab === 'society') {
      const allow = FILTER.society;
      lines = lines.filter(function (j) { return allow.indexOf(j.kind) >= 0; });
    }
    h += '<div class="card tight">';
    if (lines.length === 0) h += '<div class="empty">아직 기록이 없습니다.<br>요정에게 맡기고 앱을 닫아보세요.</div>';
    let lastDay = null;
    for (let i = 0; i < lines.length; i++) {
      const j = lines[i];
      const dl = dayLabel(j.t);
      if (dl !== lastDay) { h += '<div class="tiny muted" style="margin:9px 0 3px;letter-spacing:.08em">' + dl + '</div>'; lastDay = dl; }
      h += '<div class="jline ' + esc(j.kind) + '"><span class="t">' + timeLabel(j.t) + '</span><span class="p">' + esc(j.place) + '</span><span class="s grow">' + esc(j.s) + '</span></div>';
    }
    h += '</div>';
  } else if (tab === 'memorial') {
    const ids = Object.keys(G.dead);
    h += '<div class="card">';
    if (ids.length === 0) h += '<div class="empty">아직 이름이 없습니다.<br>언젠가 여기에 새겨질 겁니다.</div>';
    for (let i = 0; i < ids.length; i++) {
      const d = G.dead[ids[i]];
      h += '<div class="item"><div class="grow"><div class="nm">' + esc(d.name) + ' <span class="tiny muted">' + STAR_NAME[d.starNow] + '</span></div>' +
        '<div class="sub">' + (d.floor ? d.floor + '층 · ' : '') + esc(d.cause) + ' · ' + dayLabel(d.at) + '</div>' +
        '<div class="small quote">' + esc(d.lastLine) + '</div></div></div>';
    }
    h += '</div>';
  } else {
    h += '<div class="card">';
    if (G.fusionLog.length === 0) h += '<div class="empty">합성한 기록이 없습니다.<br>그게 좋은 일입니다.</div>';
    for (let i = G.fusionLog.length - 1; i >= 0; i--) {
      const f = G.fusionLog[i];
      h += '<div class="item"><span class="pill danger">합성</span><div class="grow"><div class="nm">' + esc(f.name) + ' → ' + esc(f.target) + '</div><div class="sub">' + dayLabel(f.at) + ' · ' + STAR_NAME[f.star] + '</div></div></div>';
    }
    h += '</div>';
  }

  root.innerHTML = h;
  root.onclick = function (e) {
    const t = e.target.closest('[data-tab]');
    if (t) { app.logTab = t.getAttribute('data-tab'); app.refresh(); }
  };
}
