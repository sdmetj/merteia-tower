// 받침에 따라 조사를 고른다 — "리아노르가", "벨로아를". UI 문장이 기계처럼 읽히지 않게.
function lastCode(name) {
  const s = String(name == null ? '' : name).replace(/[\s"'」』)]+$/, '');
  if (!s) return 0;
  const c = s.charCodeAt(s.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return -1; // 한글 아님 → 받침 없음 취급
  return (c - 0xac00) % 28;
}

function hasBatchim(name) {
  const j = lastCode(name);
  if (j === -1) return false;
  return j > 0;
}

// 조사만 돌려준다 (따옴표·괄호 뒤에 붙일 때)
export function josaSuffix(name, kind) {
  const b = hasBatchim(name);
  if (kind === 'i') return b ? '이' : '가';
  if (kind === 'eul') return b ? '을' : '를';
  if (kind === 'eun') return b ? '은' : '는';
  return b ? '과' : '와';
}

// 이/가
export function iGa(name) { return name + (hasBatchim(name) ? '이' : '가'); }
// 은/는
export function eunNeun(name) { return name + (hasBatchim(name) ? '은' : '는'); }
// 을/를
export function eulReul(name) { return name + (hasBatchim(name) ? '을' : '를'); }
// 과/와
export function gwaWa(name) { return name + (hasBatchim(name) ? '과' : '와'); }
// 으로/로 (ㄹ 받침은 '로')
export function euro(name) {
  const j = lastCode(name);
  if (j === -1) return name + '로';
  if (j === 0) return name + '로';
  if (j === 8) return name + '로'; // ㄹ
  return name + '으로';
}
