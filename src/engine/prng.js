// 결정론적 난수 — 시드 유도. engine 전용.
export function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(str).length; i++) {
    h ^= String(str).charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function rng(seed, salt) {
  let s = (hash32(String(seed) + ':' + String(salt)) || 1) >>> 0;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function pick(seed, salt, arr) {
  if (!arr || !arr.length) return null;
  return arr[Math.floor(rng(seed, salt)() * arr.length) % arr.length];
}

export function rollInt(seed, salt, min, max) {
  const r = rng(seed, salt)();
  return min + Math.floor(r * (max - min + 1));
}

export function weighted(seed, salt, table) {
  const r = rng(seed, salt)() * 100;
  let acc = 0;
  const keys = Object.keys(table);
  for (let i = 0; i < keys.length; i++) {
    acc += table[keys[i]];
    if (r < acc) return keys[i];
  }
  return keys[keys.length - 1];
}
