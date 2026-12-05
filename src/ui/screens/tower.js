import { esc, fmt, stars } from '../dom.js';
import { FLOOR_MAP, FLOOR_TYPE_NAME } from '../../data/floors.js';
import { BOSSES } from '../../data/bosses.js';
import { JOBS } from '../../data/jobs.js';
import { STAR_NAME } from '../../data/balance.js';
import { reqCP, isOpen } from '../../engine/progression.js';
import { partyCP } from '../../engine/calc.js';
import { todayElement } from '../../engine/economy.js';
import { ELEMENT_NAME } from '../../data/heroes.js';
import { HERO_BY_ID } from '../../data/heroes.js';

export function renderTower(root, app) {
  const G = app.G;
  const floor = G.progress.floor;
  const def = FLOOR_MAP[floor] || FLOOR_MAP[1];
  const pid = G.progress.partyActive || 0;
  const ids = G.progress.parties[pid];
  const cp = partyCP(G, ids, { synergy: 0, food: 0 });
  const need = reqCP(floor);
  const ratio = Math.min(1, cp / Math.max(1, need));
  const boss = def.boss ? BOSSES[def.boss] : null;
  const cleared = G.progress.cleared.indexOf(floor) >= 0;

  let h = '';
  h += '<div class="card">';
  h += '<div class="row between"><div><h3>' + (boss ? '보스 ' : '') + FLOOR_TYPE_NAME[def.type] + ' · ' + floor + '층</h3><h1>' + esc(def.name) + '</h1></div>' +
    '<div class="pill' + (boss ? ' danger' : '') + '">' + (boss ? 'BOSS' : esc(FLOOR_TYPE_NAME[def.type])) + '</div></div>';
  h += '<div class="small muted" style="margin:4px 0 10px">' + esc(missionLine(def)) + '</div>';
  h += '<div class="row between tiny muted"><span>파티 CP <b class="num" style="color:var(--text)">' + fmt(cp) + '</b></span><span>요구 ' + fmt(need) + '</span></div>';
  h += '<div class="bar" style="margin:5px 0 10px"><i style="width:' + Math.round(ratio * 100) + '%;background:' + (ratio >= 1 ? 'var(--success)' : 'var(--amber)') + '"></i></div>';

  h += '<div class="row" id="partyRow" style="gap:5px">';
  for (let i = 0; i < 5; i++) {
    const id = ids[i];
    const hero = id ? G.heroes[id] : null;
    const info = id ? HERO_BY_ID[id] : null;
    if (hero && info) {
      h += '<button class="slot filled" data-pick="' + esc(id) + '"><img src="assets/chars/' + esc(info.art) + '.webp" alt=""></button>';
    } else {
      h += '<button class="slot" data-pick="+">+</button>';
    }
  }
  h += '</div>';
  h += '<div class="row" style="margin-top:8px;gap:6px">';
  h += '<button class="btn primary grow" data-act="climb"' + (ids.length === 0 ? ' disabled' : '') + '>' + (cleared ? '다시 도전' : '출격') + ' · ' + esc(def.name) + '</button>';
  if (G.progress.unlocks.indexOf('party.slot2') >= 0) {
    h += '<button class="btn sm" data-act="partySwitch">' + (pid + 1) + '파티</button>';
  }
  h += '</div>';
  if (boss && G.progress.unlocks.indexOf('battle.hint') >= 0) {
    h += '<div class="small" style="margin-top:8px;color:var(--elf)">힌트 — ' + esc(boss.hint) + '</div>';
  }
  h += '</div>';

  h += '<div class="card tight">';
  h += '<div class="row between"><h3 style="margin:0">다음 5층</h3><span class="tiny muted">도전 가능 ' + (G.progress.bestFloor + 1) + '층</span></div>';
  h += '<div class="list">';
  for (let f = floor; f < floor + 5 && f <= 100; f++) {
    const d = FLOOR_MAP[f];
    if (!d) continue;
    const done = G.progress.cleared.indexOf(f) >= 0;
    h += '<div class="item"><span class="pill' + (d.boss ? ' amber' : '') + '">' + f + '</span><div class="grow"><div class="nm">' + esc(d.name) + '</div><div class="sub">' + esc(FLOOR_TYPE_NAME[d.type]) + ' · ' + fmt(reqCP(f)) + ' CP</div></div>' +
      (done ? '<span class="chip grey">완료</span>' : f <= G.progress.bestFloor + 1 ? '<span class="chip">열림</span>' : '<span class="chip grey">잠김</span>') + '</div>';
  }
  h += '</div></div>';

  if (isOpen(G, 'tower.daydungeon')) {
    const el = todayElement(G.world.simT);
    h += '<div class="card tight"><div class="row between"><div><h3 style="margin:0">요일 던전</h3><div class="small muted">오늘은 ' + (el === 'all' ? '전 속성' : ELEMENT_NAME[el] + ' 속성') + ' · 입장권 ' + Math.max(0, 3 - (G.delegation.today.tickets || 0)) + '</div></div>' +
      '<button class="btn sm amber" data-act="daydungeon">입장</button></div></div>';
  }

  const preset = G.delegation.activePreset;
  if (preset && isOpen(G, 'lobby.delegation')) {
    h += '<div class="card tight"><div class="row between"><div><h3 style="margin:0">요정 위임 · ' + esc(preset) + '</h3><div class="small muted">오늘 전투 ' + G.delegation.today.battles + '회 · 사망 ' + G.delegation.today.deaths + '명</div></div>' +
      '<button class="btn sm danger" data-act="halt">정지</button></div></div>';
  } else if (isOpen(G, 'lobby.delegation')) {
    h += '<div class="card tight"><div class="row between"><div><h3 style="margin:0">요정에게 맡기기</h3><div class="small muted">닫아도 세계는 계속 흐릅니다. 보스는 제가 안 갑니다.</div></div>' +
      '<button class="btn sm" data-act="delegation">설정</button></div></div>';
  }

  root.innerHTML = h;

  root.onclick = function (e) {
    const t = e.target.closest('[data-act]');
    if (t) {
      const act = t.getAttribute('data-act');
      if (act === 'climb') { app.startBattle(def.floor); }
      else if (act === 'partySwitch') { app.cycleParty(); }
      else if (act === 'delegation') { app.openDelegation(); }
      else if (act === 'halt') { app.act({ type: 'DELEGATION_HALT' }); }
      else if (act === 'daydungeon') { app.openDayDungeon(); }
      return;
    }
    const p = e.target.closest('[data-pick]');
    if (p) {
      const id = p.getAttribute('data-pick');
      if (id === '+') app.pickPartyHero();
      else if (G.heroes[id]) app.heroSheet(id);
    }
  };
}

function missionLine(def) {
  if (def.type === 'survive') return def.timeLimit + '초 생존 · 웨이브 ' + (def.waves ? def.waves.length : 0) + '회';
  if (def.type === 'defend') return def.timeLimit + '초 성문 방어 · 성문 HP ' + def.gateHp;
  if (def.type === 'escort') return def.timeLimit + '초 사절 호위 · 사절 HP ' + def.npcHp;
  if (def.type === 'boss') return '보스 토벌 · ' + def.timeLimit + '초';
  return '적 전멸 · ' + def.timeLimit + '초';
}
