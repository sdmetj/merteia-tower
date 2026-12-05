let timer = null;
export function toast(text) {
  const n = document.getElementById('toast');
  if (!n) return;
  n.textContent = text;
  n.classList.add('on');
  if (timer) clearTimeout(timer);
  timer = setTimeout(function () { n.classList.remove('on'); }, 1900);
}
