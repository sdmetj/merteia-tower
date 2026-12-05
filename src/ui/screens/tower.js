import { esc, fmt } from '../dom.js';
import { FLOOR_MAP, FLOOR_TYPE_NAME } from '../../data/floors.js';
import { BOSSES } from '../../data/bosses.js';
import { JOBS } from '../../data/jobs.js';
import { reqCP, isOpen } from '../../engine/progression.js';
import { partyCP } from '../../engine/calc.js';
import { todayElement } from '../../engine/economy.js';
import { ELEMENT_NAME, HERO_BY_ID } from '../../data/heroes.js';
import { STAR_NAME } from '../../data/balance.js';

let pickFloor = 0;

export function renderTower(root, app) {
  const G = app.G;
  if (!pickFloor) pickFloor = G.progress.floor;
  if (pickFloor > G.progress.bestFloor + 1) pickFloor = Math.min(100, G.progress.bestFloor + 1);
  const def = FLOOR_MAP[pickFloor] || FLOOR_MAP[1];
  const pid = G.progress.partyActive || 0;
  const ids = G.progress.parties[pid] || [];
  const cp = partyCP(G, ids, { synergy: 0, food: 0 });
  const need = reqCP(pickFloor);
  const ratio = Math.min(1, cp / Math.max(1, need));
  const boss = def.boss ? BOSSES[def.boss] : null;
  const rows = G.progress.partyRow[pid] || {};
  const front = ids.filter(function (id) { return rows[id] === 'front'; }).slice(0, 3);
  const back = ids.filter(function (id) { return rows[id] !== 'front'; }).slice(0, 3);

  let h = '';
  h += '<div style="margin-bottom:10px"><div class="tiny gold" style="letter-spacing:.18em">THE TOWER</div><h1 style="margin:2px 0 0">탑의 문</h1></div>';

  h += '<div class="card gold">';
  h += '<div class="row between"><div><h3 style="margin:0">' + (boss ? 'BOSS · ' : '') + esc(FLOOR_TYPE_NAME[def.type]) + '</h3><div style="font-size:22px;font-weight:800;margin:1px 0 2px">' + pickFloor + '층 · ' + esc(def.name) + '</div></div>' +
    '<span class="pill' + (boss ? ' danger' : '') + '">' + (boss ? 'BOSS' : esc(FLOOR_TYPE_NAME[def.type])) + '</span></div>';
  h += '<div class="small muted" style="margin:6px 0 10px">' + esc(missionLine(def)) + '</div>';
  h += '<div class="stat-mini"><span>파티 CP <b>' + fmt(cp) + '</b></span><span>요구 <b>' + fmt(need) + '</b></span><span>승률 <b>' + (ratio >= 1 ? '안정' : ratio >= 0.85 ? '박빙' : '위험') + '</b></span></div>';
  h += '<div class="bar" style="margin:6px 0 10px"><i style="width:' + Math.round(ratio * 100) + '%;background:' + (ratio >= 1 ? 'linear-gradient(90deg,#4FAE86,#8FE0C0)' : 'linear-gradient(90deg,#B8955A,#F0D8A0)') + '"></i></div>';

  h += '<div class="row" style="gap:6px;align-items:stretch">';
  h += '<div class="grow"><div class="tiny muted" style="margin-bottom:3px">전열 · 보호</div><div class="row" style="gap:4px">' + slots(G, front, 'front') + '</div></div>';
  h += '</div>';
  h += '<div class="row" style="gap:6px;margin-top:5px;align-items:stretch">';
  h += '<div class="grow"><div class="tiny muted" style="margin-bottom:3px">후열 · 화력</div><div class="row" style="gap:4px">' + slots(G, back, 'back') + '</div></div>';
  h += '</div>';
  if (front.length === 0) h += '<div class="small" style="color:#FF9E95;margin-top:7px">전열이 비었습니다 — 적의 근접 공격이 후열로 바로 들어갑니다. 편성에서 전열을 채우세요.</div>';
  h += '<button class="btn primary wide" id="tClimb" style="margin-top:11px"' + (cp <= 0 ? ' disabled' : '') + '>출정 — ' + pickFloor + '층</button>';
  if (cp <= 0) h += '<div class="card tight" style="margin-top:8px;border-color:rgba(217,188,130,.45)"><div class="small">출전할 전투직이 없습니다. 소환진에서 새 이름을 부르거나, 편성에서 부상자를 확인하세요.</div><button class="btn amber wide" id="tSummon" style="margin-top:7px">소환진으로</button></div>';
  if (boss && isOpen(G, 'battle.hint')) h += '<div class="small" style="margin-top:8px;color:var(--spirit)">힌트 — ' + esc(boss.hint) + '</div>';
  h += '<div class="row" style="margin-top:7px;gap:6px"><button class="btn sm ghost grow" id="tParty">편성 고치기</button>' + (G.progress.unlocks.indexOf('party.slot2') >= 0 ? '<button class="btn sm ghost" id="tSwitch">' + (pid + 1) + '파티</button>' : '') + '</div>';
  h += '</div>';

  h += '<div class="card tight">';
  h += '<div class="row between"><h3 style="margin:0">열린 층</h3><span class="tiny muted">최고 ' + (G.progress.bestFloor || 0) + '층</span></div>';
  h += '<div class="list" style="margin-top:4px">';
  const startF = Math.max(1, Math.min(pickFloor, G.progress.bestFloor + 1) - 2);
  for (let f = startF; f <= Math.min(100, G.progress.bestFloor + 3); f++) {
    const d = FLOOR_MAP[f];
    if (!d) continue;
    const done = G.progress.cleared.indexOf(f) >= 0;
    const open = f <= G.progress.bestFloor + 1;
    const on = f === pickFloor;
    h += '<button class="item" data-floor="' + f + '" style="' + (open ? '' : 'opacity:.4;') + (on ? 'background:rgba(217,188,130,.08);border-radius:9px;padding-left:6px;padding-right:6px' : '') + '">' +
      '<span class="pill' + (d.boss ? ' danger' : '') + '">' + f + '</span>' +
      '<div class="grow"><div class="nm">' + esc(d.name) + '</div><div class="sub">' + esc(FLOOR_TYPE_NAME[d.type]) + ' · ' + fmt(reqCP(f)) + ' CP</div></div>' +
      (done ? '<span class="chip grey">완료</span>' : open ? '<span class="chip">열림</span>' : '<span class="chip grey">잠김</span>') + '</button>';
  }
  h += '</div></div>';

  if (isOpen(G, 'screen.shop')) {
    h += '<div class="card tight"><div class="row between"><div><h3 style="margin:0">상점</h3><div class="small muted">재료를 사고팔 수 있습니다.</div></div><button class="btn sm amber" data-act="shop">열기</button></div></div>';
  }

  if (isOpen(G, 'tower.daydungeon')) {
    const el = todayElement(G.world.simT);
    h += '<div class="card tight"><div class="row between"><div><h3 style="margin:0">요일 던전</h3><div class="small muted">오늘은 ' + (el === 'all' ? '전 속성' : ELEMENT_NAME[el] + ' 속성') + ' · 입장권 ' + Math.max(0, 3 - (G.delegation.today.tickets || 0)) + '</div></div>' +
      '<button class="btn sm amber" data-act="daydungeon">입장</button></div></div>';
  }

  if (G.delegation.activePreset && isOpen(G, 'lobby.delegation')) {
    h += '<div class="card tight"><div class="row between"><div><h3 style="margin:0">요정 위임 · ' + esc(G.delegation.activePreset) + '</h3><div class="small muted">오늘 전투 ' + G.delegation.today.battles + '회 · 사망 ' + G.delegation.today.deaths + '명</div></div>' +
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
      if (act === 'delegation') app.openDelegation();
      else if (act === 'halt') { app.act({ type: 'DELEGATION_HALT' }); app.refresh(); }
      else if (act === 'daydungeon') app.openDayDungeon();
      else if (act === 'shop') app.openShop();
      return;
    }
    const f = e.target.closest('[data-floor]');
    if (f) {
      const n = parseInt(f.getAttribute('data-floor'), 10);
      if (n > G.progress.bestFloor + 1) { app.toast('아직 열리지 않은 층입니다'); return; }
      pickFloor = n;
      app.refresh();
      return;
    }
    const id = e.target.closest('[id]');
    const bid = id ? id.id : '';
    if (bid === 'tClimb') app.startBattle(pickFloor);
    else if (bid === 'tParty') app.go('party');
    else if (bid === 'tSwitch') app.cycleParty();
    else if (bid === 'tSummon') app.go('summon');
    const poke = e.target.closest('[data-pick]');
    if (poke) { const pid2 = poke.getAttribute('data-pick'); if (pid2 && G.heroes[pid2]) app.heroSheet(pid2); }
  };
}

function slots(G, ids, row) {
  let h = '';
  for (let i = 0; i < 3; i++) {
    const id = ids[i];
    const hero = id ? G.heroes[id] : null;
    const def = id ? HERO_BY_ID[id] : null;
    if (hero && def) h += '<button class="slot filled" data-pick="' + esc(id) + '" style="height:52px"><img src="assets/chars/' + esc(def.art) + '.webp" alt=""><span class="nm">' + esc(hero.name) + '</span></button>';
    else h += '<div class="slot" style="height:52px;font-size:10px;color:var(--text3)">' + (row === 'front' ? '전열' : '후열') + '</div>';
  }
  return h;
}

function missionLine(def) {
  if (def.type === 'survive') return def.timeLimit + '초 생존 · 웨이브 ' + (def.waves ? def.waves.length : 0) + '회';
  if (def.type === 'defend') return def.timeLimit + '초 성문 방어 · 성문 HP ' + def.gateHp;
  if (def.type === 'escort') return def.timeLimit + '초 사절 호위 · 사절 HP ' + def.npcHp;
  if (def.type === 'boss') return '보스 토벌 · ' + def.timeLimit + '초';
  return '적 전멸 · ' + def.timeLimit + '초';
}
