import { esc, timeLabel, dayLabel } from '../dom.js';

export function openReport(app, report) {
  if (!report) return;
  const deathSet = {};
  for (let i = 0; i < (report.deaths || []).length; i++) deathSet[report.deaths[i]] = true;
  let html = '<h2>리셀의 보고</h2>';
  html += '<div class="card tight"><div class="row between"><span class="small">' + dayLabel(report.from) + ' ' + timeLabel(report.from) + ' → ' + (dayLabel(report.from) !== dayLabel(report.to) ? dayLabel(report.to) + ' ' : '') + timeLabel(report.to) + '</span><span class="pill amber">' + report.hours + '시간</span></div>';
  html += '<div class="row small" style="gap:10px;margin-top:6px"><span>교전 <b>' + report.battles + '</b></span><span>승 ' + report.wins + ' / 패 ' + report.losses + '</span><span style="color:' + (report.deaths.length ? '#FF9B90' : 'var(--text2)') + '">사망 ' + report.deaths.length + '</span></div>';
  if (report.deaths.length) html += '<div class="small" style="color:#FF9B90;margin-top:6px">' + report.deaths.map(esc).join(', ') + ' — 추모록에 기록했습니다.</div>';
  html += '</div>';
  html += '<div class="card tight"><div class="small muted" style="margin-bottom:6px">상세 ' + report.lines.length + '줄</div>';
  let lastH = null;
  for (let i = 0; i < report.lines.length; i++) {
    const l = report.lines[i];
    const hh = timeLabel(l.t).slice(0, 2);
    if (hh !== lastH) { html += '<div class="tiny muted" style="margin:7px 0 2px">' + hh + '시대</div>'; lastH = hh; }
    html += '<div class="jline ' + esc(l.kind) + '"><span class="t">' + timeLabel(l.t) + '</span><span class="p">' + esc(l.place) + '</span><span class="s grow">' + esc(l.s) + '</span></div>';
  }
  html += '</div>';
  html += '<button class="btn primary wide" id="rClose"' + (report.deaths.length ? ' disabled' : '') + '>' + (report.deaths.length ? '읽는 중…' : '확인') + '</button>';
  const sheet = app.open(html);
  const btn = sheet.querySelector('#rClose');
  if (report.deaths.length) {
    let left = 3;
    const timer = setInterval(function () {
      left--;
      if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = '확인'; }
      else btn.textContent = '읽는 중… ' + left;
    }, 1000);
  }
  btn.onclick = function () { app.close(); app.showUnlockQueue(); };
}
