// 저장소 — 상태를 해석하지 않는다(R-10). bak → main 순서로 쓴다.
import { migrate } from './migrate.js';
import { validate } from './schema.js';

const KEY = 'pmu.save.v1';
const BAK = 'pmu.save.bak';
const OLD = 'pmu.save.old';

export function save(G) {
  try {
    const text = JSON.stringify(G);
    if (text.length > 900000) return { ok: false, why: '세이브가 너무 큽니다' };
    const prev = localStorage.getItem(KEY);
    if (prev) localStorage.setItem(BAK, prev);
    localStorage.setItem(KEY, text);
    return { ok: true, bytes: text.length };
  } catch (e) {
    return { ok: false, why: '저장 실패' };
  }
}

export function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const bak = localStorage.getItem(BAK);
    if (!bak) return null;
    const r = parse(bak);
    return r || null;
  }
  const r = parse(raw);
  if (r) return r;
  const bak = localStorage.getItem(BAK);
  if (bak) {
    const b = parse(bak);
    if (b) return b;
  }
  return null;
}

function parse(text) {
  try {
    const obj = JSON.parse(text);
    const m = migrate(obj);
    return validate(m) ? m : null;
  } catch (e) {
    return null;
  }
}

export function preserveOld(G) {
  try { localStorage.setItem(OLD, JSON.stringify(G)); } catch (e) { /* noop */ }
}

export function clear() {
  try {
    const cur = localStorage.getItem(KEY);
    if (cur) localStorage.setItem(OLD, cur);
    localStorage.removeItem(KEY);
    return true;
  } catch (e) { return false; }
}

export function usage() {
  try {
    const t = localStorage.getItem(KEY) || '';
    return { bytes: t.length, limit: 5000000 };
  } catch (e) { return { bytes: 0, limit: 5000000 }; }
}
