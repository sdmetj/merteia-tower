// DOM 헬퍼 — 이 파일만 문자열을 조립한다.
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

export function fmt(n) {
  const v = Math.round(n || 0);
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function stars(n, max) {
  const m = max || 5;
  let s = '';
  for (let i = 0; i < n; i++) s += '★';
  for (let i = n; i < m; i++) s += '☆';
  return s;
}

export function $(sel, root) { return (root || document).querySelector(sel); }
export function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

export function html(parent, str) {
  parent.innerHTML = str;
  return parent;
}

export function el(tag, cls, inner) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (inner != null) n.innerHTML = inner;
  return n;
}

export function on(root, sel, type, fn) {
  root.addEventListener(type, function (e) {
    const t = e.target.closest(sel);
    if (t && root.contains(t)) fn(t, e);
  });
}

export function timeLabel(ms) {
  const d = new Date(ms);
  const hh = d.getHours();
  const mm = d.getMinutes();
  return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
}

export function dayLabel(ms) {
  const d = new Date(ms);
  return (d.getMonth() + 1) + '/' + d.getDate();
}
