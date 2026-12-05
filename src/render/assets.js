// 이미지 로더 — render 계층. 실패해도 게임은 계속된다.
const cache = {};

export function img(src) {
  if (cache[src]) return cache[src];
  const entry = { el: null, ok: false };
  cache[src] = entry;
  try {
    const im = new Image();
    im.onload = function () { entry.ok = true; };
    im.onerror = function () { entry.ok = false; };
    im.src = src;
    entry.el = im;
  } catch (e) { entry.ok = false; }
  return entry;
}

export function charArt(art) { return img('assets/chars/' + art + '.webp'); }
export function chibi(art) { return img('assets/chibi/' + art + '.webp'); }
export function buildArt(sprite) { return img('assets/build/' + sprite + '.webp'); }
export function monArt(art) { return img('assets/' + art + '.webp'); }

export function drawFit(ctx, entry, x, y, w, h, anchorBottom) {
  if (!entry || !entry.ok || !entry.el) return false;
  const im = entry.el;
  const sw = im.naturalWidth || im.width || 1;
  const sh = im.naturalHeight || im.height || 1;
  const s = Math.min(w / sw, h / sh);
  const dw = sw * s, dh = sh * s;
  const dx = x + (w - dw) / 2;
  const dy = anchorBottom ? y + h - dh : y + (h - dh) / 2;
  ctx.drawImage(im, dx, dy, dw, dh);
  return true;
}

export function drawCover(ctx, entry, x, y, w, h) {
  if (!entry || !entry.ok || !entry.el) return false;
  const im = entry.el;
  const sw = im.naturalWidth || 1;
  const sh = im.naturalHeight || 1;
  const s = Math.max(w / sw, h / sh);
  const dw = sw * s, dh = sh * s;
  ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  return true;
}
