// 단계는 1버전만 올린다. 삭제 금지, 기본값만 넣는다.
import { SCHEMA_VERSION } from './schema.js';

export function migrate(raw) {
  let s = raw;
  if (!s || typeof s !== 'object') return raw;
  if (typeof s.schema !== 'number') s.schema = 1;
  while (s.schema < SCHEMA_VERSION) {
    const step = steps[s.schema];
    if (!step) { s.schema = SCHEMA_VERSION; break; }
    s = step(s);
  }
  return s;
}

const steps = {
  1: function (s) {
    s.schema = 2;
    return s;
  }
};
