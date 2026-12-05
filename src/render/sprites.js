// 이미지 로더 + 톤 후처리. 아틀라스 대신 개별 webp(베타 임시).
import { ART_BASE, ART_EXT, FALLBACK } from '../data/placeholder.js';

const cache = {};
const missing = {};
let generation = 0;

export function artGeneration() { return generation; }

export function artPath(kind, key) {
  const base = ART_BASE[kind] || ART_BASE.chars;
  return base + key + ART_EXT;
}

export function getImage(kind, key) {
  const k = kind + ':' + key;
  if (cache[k]) return cache[k];
  if (typeof Image === 'undefined') return null;
  if ((missing[k] || 0) >= 3) return null;
  const img = new Image();
  img.decoding = 'async';
  try { img.crossOrigin = 'anonymous'; } catch (e) { /* noop */ }
  img.onload = function () { generation++; };
  img.src = artPath(kind, key);
  img.onerror = function () {
    missing[k] = (missing[k] || 0) + 1;
    delete cache[k];
    generation++;
  };
  cache[k] = img;
  return img;
}

export function ready(img) {
  return img && img.complete && img.naturalWidth > 0;
}

export function heroPortrait(art) { return getImage('chars', art || FALLBACK.hero); }
export function heroChibi(art) { return getImage('chibi', art || FALLBACK.hero); }
export function monImage(art) {
  if (!art) return getImage('mon', FALLBACK.mon);
  if (art.indexOf('unit/') === 0) return getImage('unit', art.slice(5));
  if (art.indexOf('mon/') === 0) return getImage('mon', art.slice(4));
  return getImage('mon', FALLBACK.mon);
}
export function buildImage(art) {
  if (!art) return getImage('build', FALLBACK.build);
  return getImage('build', art.replace('build/', ''));
}
export function mapImage(key) { return getImage('map', key); }

// 어두운 오버레이 + 채도 −10% (캔버스에서 1회 적용)
export function tinted(ctx, img, x, y, w, h) {
  if (!ready(img)) return false;
  ctx.save();
  ctx.filter = 'saturate(0.9) brightness(0.98)';
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
  return true;
}
