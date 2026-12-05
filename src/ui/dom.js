// DOM 도우미 — ui 계층.
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

export function artBg(art) {
  return "background-image:url('assets/chars/" + esc(art) + ".webp')";
}

export function chibiBg(art) {
  return "background-image:url('assets/chibi/" + esc(art) + ".webp');background-size:contain;background-repeat:no-repeat;background-position:center bottom";
}

export function stars(n) {
  return '★★★★★★★'.slice(0, Math.max(0, Math.min(7, n)));
}

export function fmt(n) {
  const v = Math.round(n || 0);
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function timeAgo(at, now) {
  if (!at) return '';
  const d = Math.max(0, now - at);
  if (d < 60000) return '방금';
  if (d < 3600000) return Math.floor(d / 60000) + '분 전';
  if (d < 86400000) return Math.floor(d / 3600000) + '시간 전';
  return Math.floor(d / 86400000) + '일 전';
}

export function openSheet(opt) {
  const ov = document.getElementById('overlay');
  ov.innerHTML =
    '<div class="backdrop" data-close="1"></div>' +
    '<div class="sheet ' + (opt.cls || '') + '">' +
      '<div class="head"><div class="grow"><div class="t">' + esc(opt.title || '') + '</div>' +
      (opt.sub ? '<div class="sub">' + esc(opt.sub) + '</div>' : '') + '</div></div>' +
      (opt.locked ? '' : '<button class="x" aria-label="닫기" data-close="1">×</button>') +
      '<div class="body">' + (opt.body || '') + '</div>' +
      (opt.foot ? '<div class="foot">' + opt.foot + '</div>' : '') +
    '</div>';
  ov.classList.add('on');
  if (!opt.locked) {
    ov.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        closeSheet();
        if (opt.onClose) opt.onClose();
      });
    });
  }
  if (opt.onMount) opt.onMount(ov);
  return ov;
}

export function closeSheet() {
  const ov = document.getElementById('overlay');
  if (!ov) return;
  ov.classList.remove('on');
  ov.innerHTML = '';
}

export function toast(text, bad) {
  const box = document.getElementById('toast');
  if (!box) return;
  const t = document.createElement('div');
  t.className = 't' + (bad ? ' bad' : '');
  t.textContent = text;
  box.appendChild(t);
  setTimeout(function () { t.remove(); }, 2600);
}

export function sheetHero(h) {
  return '<div class="row" style="gap:9px;align-items:flex-start">' +
    '<div style="width:74px;height:96px;border-radius:9px;overflow:hidden;position:relative;flex:0 0 74px;border:1px solid rgba(217,188,130,.3)">' +
      '<div class="art" style="position:absolute;inset:0;' + artBg(h.art) + ';background-size:cover;background-position:center 15%"></div>' +
    '</div><div class="grow">' +
      '<div class="row between"><div><b style="font-size:14px">' + esc(h.name) + '</b> <span class="stars">' + stars(h.starNow) + '</span></div>' +
      '<span class="tag ' + (h.talentKnown ? ((h.fakeGrade || h.talent) === 'EX' ? 'r' : (h.fakeGrade || h.talent) === 'S' || (h.fakeGrade || h.talent) === 'A' ? 'g' : '') : '') + '">재능 ' + (h.talentKnown ? h.talent : '?') + '</span></div>' +
      '<div class="small muted">Lv ' + h.level + ' · ' + esc(h.jobName || '') + ' · ' + esc(h.title || '이름 없는 자') + '</div>' +
      '<div class="small">HP ' + h.hp + ' · 공 ' + h.atk + ' · 방 ' + h.def + ' · 마 ' + h.mag + ' · 속 ' + h.spd + '</div>' +
      '<div class="tiny muted">적합도 ' + Math.round((h.fit || 1) * 100) + '% · 전투력 ' + h.bp + '</div>' +
    '</div></div>';
}
