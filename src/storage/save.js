// 저장 — 읽고/쓰고/지우기만.
import { SAVE_KEY } from '../data/balance.js';

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const G = JSON.parse(raw);
    if (!G || !G.heroes) return null;
    return G;
  } catch (e) { return null; }
}

export function save(G) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(G));
    return true;
  } catch (e) { return false; }
}

export function clear() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* noop */ }
}
