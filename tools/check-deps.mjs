#!/usr/bin/env node
// 의존성·시간·위임 7검사. 하나라도 실패하면 exit 1 (배포 금지).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.cwd());
const SRC = path.join(ROOT, 'src');
let errors = [];
let warns = [];

const FORBIDDEN = [
  { re: /\bwindow\b/, name: 'window' },
  { re: /\bdocument\b/, name: 'document' },
  { re: /\bnavigator\b/, name: 'navigator' },
  { re: /\bsetTimeout\b/, name: 'setTimeout' },
  { re: /\bsetInterval\b/, name: 'setInterval' },
  { re: /\brequestAnimationFrame\b/, name: 'requestAnimationFrame' },
  { re: /\bDate\b/, name: 'Date' },
  { re: /\bperformance\b/, name: 'performance' },
  { re: /Math\.random/, name: 'Math.random' },
  { re: /\blocalStorage\b/, name: 'localStorage' },
  { re: /\bfetch\b/, name: 'fetch' },
  { re: /\bconsole\b/, name: 'console' }
];

const files = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.js') || e.name.endsWith('.mjs')) files.push(p);
  }
}
walk(SRC);

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const layerOf = (p) => {
  const r = rel(p);
  if (r.startsWith('src/data/')) return 'data';
  if (r.startsWith('src/engine/')) return 'engine';
  if (r.startsWith('src/render/')) return 'render';
  if (r.startsWith('src/ui/')) return 'ui';
  if (r.startsWith('src/storage/')) return 'storage';
  return 'app';
};

// 1. engine 금지 토큰
for (const f of files) {
  if (layerOf(f) !== 'engine') continue;
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.includes('@allow-time')) return;
    const code = line.replace(/\/\/.*$/, '');
    for (const t of FORBIDDEN) {
      if (t.re.test(code)) errors.push(`${rel(f)}:${i + 1} engine 금지 토큰 ${t.name}`);
    }
  });
}

// 2. 역방향 import + 3. 순환
const graph = new Map();
const ALLOW = {
  data: [],
  engine: ['data', 'engine'],
  render: ['data', 'engine', 'render'],
  ui: ['data', 'engine', 'render', 'ui', 'storage'],
  storage: ['data', 'storage'],
  app: ['data', 'engine', 'render', 'ui', 'storage', 'app']
};
const importRe = /import\s+[^'"]*from\s+['"]([^'"]+)['"]/g;

for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  const deps = [];
  let m;
  while ((m = importRe.exec(text))) {
    if (!m[1].startsWith('.')) continue;
    const target = path.resolve(path.dirname(f), m[1]);
    if (!fs.existsSync(target)) { errors.push(`${rel(f)} 존재하지 않는 import ${m[1]}`); continue; }
    deps.push(target);
    const from = layerOf(f);
    const to = layerOf(target);
    if (!ALLOW[from] || ALLOW[from].indexOf(to) < 0) {
      errors.push(`${rel(f)} → ${rel(target)} 역방향 import (${from}→${to})`);
    }
  }
  graph.set(f, deps);
}

// 순환 DFS
const state = new Map();
const stack = [];
function dfs(f) {
  state.set(f, 1);
  stack.push(f);
  const deps = graph.get(f) || [];
  for (const d of deps) {
    if (!graph.has(d)) continue;
    if (state.get(d) === 1) {
      const i = stack.indexOf(d);
      errors.push('순환 참조: ' + stack.slice(i).map(rel).join(' → ') + ' → ' + rel(d));
      continue;
    }
    if (!state.get(d)) dfs(d);
  }
  stack.pop();
  state.set(f, 2);
}
for (const f of files) if (!state.get(f)) dfs(f);

// 4. data에 함수 금지
for (const f of files) {
  if (layerOf(f) !== 'data') continue;
  const text = fs.readFileSync(f, 'utf8');
  if (/\bfunction\b/.test(text)) errors.push(`${rel(f)} data에 function 키워드`);
  if (/=>/.test(text)) errors.push(`${rel(f)} data에 화살표 함수`);
}

// 5. 파일 수
if (files.length > 45) warns.push(`파일 수 ${files.length}개 (권장 45 이하)`);

// 6. 미등록 기능 id
const unlocks = fs.readFileSync(path.join(SRC, 'data/unlocks.js'), 'utf8');
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  const re = /isOpen\(([^,]+),\s*'([^']+)'\)/g;
  let m;
  while ((m = re.exec(text))) {
    if (unlocks.indexOf("'" + m[2] + "'") < 0) errors.push(`${rel(f)} 미등록 기능 id '${m[2]}'`);
  }
}

// 7. 시간·위임 경계
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  if (rel(f).endsWith('engine/worldClock.js') || rel(f).endsWith('engine/delegation.js') || rel(f).endsWith('engine/offline.js')) continue;
  if (/from\s+['"][^'"]*worldClock/.test(text) && !rel(f).endsWith('engine/actions.js') && !rel(f).endsWith('main.js')) {
    errors.push(`${rel(f)} worldClock 직접 import (호출자는 actions만)`);
  }
  if (rel(f).startsWith('src/engine/delegation.js')) {
    if (/G\.[a-zA-Z]+\s*=/.test(text)) errors.push(`${rel(f)} delegation이 G를 수정함(R-14)`);
  }
}

// data → 바깥 import 금지(2에서 이미 잡힘). 결과
if (warns.length) warns.forEach((w) => console.warn('WARN ' + w));
if (errors.length) {
  errors.forEach((e) => console.error('FAIL ' + e));
  console.error(`\n${errors.length}건 실패 — 배포 금지`);
  process.exit(1);
}
console.log(`OK  검사 통과 · 파일 ${files.length}개 · 금지 토큰 0 · 순환 0 · data 함수 0`);
