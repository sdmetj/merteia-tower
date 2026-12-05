import { esc, fmt } from '../dom.js';
import { PRESETS, PRESET_LIST } from '../../data/delegation.js';
import { listPresets, isBossFloor } from '../../engine/delegation.js';
import { isOpen } from '../../engine/progression.js';
import { partyCP, heroStats } from '../../engine/calc.js';
import { JOBS } from '../../data/jobs.js';
import { FLOOR_MAP } from '../../data/floors.js';
import { createBattle, step } from '../../engine/sim.js';
import { runBattle } from '../../engine/sim.js';

export function openDelegation(app) {
  const G = app.G;
  const list = listPresets(G);
  const active = G.delegation.activePreset;
  let html = '<h2>요정에게 맡기기</h2>';
  html += '<div class="small muted" style="margin-bottom:8px">리셀은 적어두신 규칙만 집행합니다. 보스층에는 절대 들어가지 않습니다.</div>';
  html += '<div class="list">';
  for (let i = 0; i < list.length; i++) {
    const p = PRESETS[list[i].id];
    const on = active === p.id;
    html += '<button class="item" data-preset="' + p.id + '" style="width:100%;text-align:left;' + (list[i].unlocked ? '' : 'opacity:.4;') + '">' +
      '<span class="pill' + (on ? ' amber' : '') + '">' + (on ? '진행' : '선택') + '</span>' +
      '<div class="grow"><div class="nm">' + esc(p.name) + '</div><div class="sub">' + esc(presetLine(p)) + '</div></div></button>';
  }
  html += '</div>';

  const base = PRESETS[active] || PRESETS.farm_safe;
  html += '<div class="card tight" style="margin-top:10px">';
  html += slider('피로 상한', 'fatigueMax', base.sortie.fatigueMax, 20, 80);
  html += slider('출격 HP 기준', 'hpPctMin', base.sortie.hpPctMin, 30, 90);
  html += slider('하루 전투', 'maxBattlesPerDay', base.budget.maxBattlesPerDay, 0, 36);
  html += slider('안전 여유(층)', 'safeMargin', base.target.safeMargin, 1, 10);
  html += '</div>';
  html += '<div class="card tight" id="estimate"><div class="small muted">예상 — 계산 중…</div></div>';
  html += '<button class="btn primary wide" id="dStart">맡기기 (' + (active || 'farm_safe') + ')</button>';
  if (active) html += '<button class="btn danger wide" id="dHalt" style="margin-top:6px">즉시 정지</button>';
  html += '<button class="btn ghost wide close" id="dClose">닫기</button>';

  const sheet = app.open(html);
  let chosen = active || 'farm_safe';
  const vals = { fatigueMax: base.sortie.fatigueMax, hpPctMin: base.sortie.hpPctMin, maxBattlesPerDay: base.budget.maxBattlesPerDay, safeMargin: base.target.safeMargin };

  for (const k in vals) {
    const inp = sheet.querySelector('[data-k="' + k + '"]');
    if (inp) inp.oninput = function () { vals[k] = parseInt(inp.value, 10); const lab = inp.parentNode.querySelector('.num'); if (lab) lab.textContent = inp.value; };
  }
  sheet.querySelectorAll('[data-preset]').forEach(function (b) {
    b.onclick = function () {
      chosen = b.getAttribute('data-preset');
      sheet.querySelectorAll('[data-preset] .pill').forEach(function (p, i) { p.className = 'pill'; });
      const pill = b.querySelector('.pill'); pill.className = 'pill amber'; pill.textContent = '선택';
    };
  });
  sheet.querySelector('#dClose').onclick = function () { app.close(); };
  const halt = sheet.querySelector('#dHalt');
  if (halt) halt.onclick = function () { app.act({ type: 'DELEGATION_HALT' }); app.close(); app.refresh(); };
  sheet.querySelector('#dStart').onclick = function () {
    app.act({ type: 'DELEGATION_SET', presetId: chosen, tweaks: vals });
    app.close(); app.refresh();
  };

  const est = estimate(G);
  const box = sheet.querySelector('#estimate');
  if (box) box.innerHTML = '<div class="small">' + esc(est) + '</div>';
}

function slider(label, key, value, min, max) {
  return '<div style="margin:8px 0"><div class="row between"><span class="small">' + label + '</span><span class="small num" data-v="' + key + '">' + value + '</span></div>' +
    '<input type="range" min="' + min + '" max="' + max + '" value="' + value + '" data-k="' + key + '" style="width:100%;accent-color:#4C6FFF">' +
    '<div class="tiny muted">' + min + ' ~ ' + max + '</div></div>';
}

function presetLine(p) {
  if (p.target.mode === 'rest') return '출격 없음 · 식사·숙소·훈련만';
  return 'bestFloor −' + p.target.safeMargin + ' 이상 반복 · 사망 시 철수 · 하루 ' + p.budget.maxBattlesPerDay + '회';
}

function estimate(G) {
  const ids = G.progress.parties[0] || [];
  const stats = [];
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    if (!h) continue;
    if (!JOBS[h.job] || !JOBS[h.job].combat) continue;
    stats.push(heroStats(G, h, { synergy: 0, food: 0 }));
  }
  if (stats.length === 0) return '출전할 파티가 없습니다.';
  const floor = Math.max(1, Math.min(G.progress.bestFloor - 3, G.progress.floor));
  const def = FLOOR_MAP[floor];
  if (!def) return '예상할 층이 없습니다.';
  let wins = 0, deaths = 0;
  for (let i = 0; i < 3; i++) {
    const S = runBattle({ floor: floor, type: def.type, party: stats, stance: 'hold' }, (G.seed + i) >>> 0);
    if (S.result.win) wins++;
    deaths += S.result.deaths.length;
  }
  const est = Math.min(24, Math.max(4, Math.round(10 / 1.6)));
  return '10시간이면 약 ' + (est - 2) + '~' + (est + 2) + '회, ' + floor + '층 기준 승률 ' + Math.round(wins / 3 * 100) + '%, 사망 ' + deaths + '명(3회 표본).';
}
