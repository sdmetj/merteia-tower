// 시드 기반 난수. Math.random 금지(R-8).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 정수 5개를 섞는 순수 해시(FNV-1a 변형). 문자열 해시 금지.
export function hash32(a, b, c, d, e) {
  let h = 0x811c9dc5;
  const arr = [a, b, c, d, e];
  for (let i = 0; i < 5; i++) {
    let v = (arr[i] | 0) >>> 0;
    for (let k = 0; k < 4; k++) {
      h ^= (v & 0xff);
      h = Math.imul(h, 0x01000193) >>> 0;
      v = v >>> 8;
    }
  }
  return h >>> 0;
}

// [0,1) — 전투·요정 결정의 모든 확률은 이 함수로만.
export function roll(seed, tick, id, salt) {
  return hash32(seed, tick, id, salt, 0x9e37) / 4294967296;
}

export function pick(seed, tick, id, salt, len) {
  return Math.floor(roll(seed, tick, id, salt) * len) % len;
}
