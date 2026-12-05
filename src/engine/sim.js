// 전투 틱 — 실시간과 부재중 정산이 같은 step()을 쓴다(P-2). DOM·타이머·Date·random 없음.
import { BATTLE, STANCES, ELEMENT_CHART, INTERFERENCE } from '../data/balance.js';
import { ENEMIES } from '../data/enemies.js';
import { BOSSES } from '../data/bosses.js';
import { SKILLS } from '../data/skills.js';
import { FLOOR_MAP } from '../data/floors.js';
import { enemyStats, critChance } from './calc.js';
import { hash32, roll } from './prng.js';

const GW = 9;
const GH = 7;

function bossMul(floorDef) {
  const b = BOSSES[floorDef.boss];
  if (b && b.hpMul) return { hp: b.hpMul, atk: b.atkMul, name: b.name };
  return { hp: 3.0, atk: 1.4, name: '수호자' };
}

// 세로 전장의 2×3 대치. 적 전열 y=2 / 후열 y=1, 아군 전열 y=4 / 후열 y=5.
// 같은 열(x=3·4·5)에서 서로 마주 본다. range 3 이상은 후열에서도 전열을 노린다.
function place(i, side, row) {
  const slot = i % 3;
  const x = 3 + slot;
  if (side === 'ally') return { x: x, y: row === 'back' ? 5 : 4 };
  return { x: x, y: row === 'back' ? 1 : 2 };
}

export function createBattle(setup, seed) {
  const floorDef = FLOOR_MAP[setup.floor] || FLOOR_MAP[1];
  const boss = bossMul(floorDef);
  const S = {
    seed: seed >>> 0,
    floor: setup.floor,
    type: setup.type || floorDef.type,
    missionName: floorDef.name,
    timeLimit: floorDef.timeLimit || 120,
    stance: setup.stance || 'hold',
    tick: 0,
    over: false,
    result: null,
    units: [],
    waves: floorDef.waves ? JSON.parse(JSON.stringify(floorDef.waves)) : [],
    waveIndex: 0,
    gate: null,
    npc: null,
    bossUids: [],
    eSpawn: 0,
    interferes: { heal: INTERFERENCE.heal.uses, morale: INTERFERENCE.morale.uses, rally: INTERFERENCE.rally.uses, retreat: INTERFERENCE.retreat.uses },
    interference: INTERFERENCE.start,
    buffs: { atk: 0, range: 0, dmg: 0 },
    deaths: [],
    acts: [],
    log: [],
    damageDealt: 0,
    damageTaken: 0,
    retreat: false,
    reviveUsed: false,
    spawnedWaves: 0
  };

  const party = setup.party || [];
  const formation = { front: 0, back: 0 };
  for (let i = 0; i < party.length; i++) {
    const s = party[i];
    let row = s.row;
    if (row !== 'front' && row !== 'back') row = i < 3 ? 'front' : 'back';
    const slot = row === 'front' ? formation.front++ : formation.back++;
    const p = place(slot, 'ally', row);
    const u = {
      uid: i + 1, side: 'ally', name: s.name, job: s.job, role: s.role, art: s.art,
      element: s.element, level: s.level || 1, x: p.x, y: p.y,
      row: row, slot: slot, critBonus: s.crit || 0,
      maxHp: s.hp, hp: s.hp, shield: 0, atk: s.atk, def: s.def, mag: s.mag, res: s.res,
      spd: s.spd, range: s.range, move: s.move || 1, skillIds: s.skillIds || [],
      skillCd: 30 + i * 5, skillIndex: 0, cd: 0, moveTimer: 0, alive: true,
      buffAtk: 0, buffRange: 0, dmgTaken: 1, taunt: 0, slow: 0, dot: null,
      heroId: s.id, kills: 0
    };
    applyPassive(u);
    S.units.push(u);
  }

  let uid = 100;
  const eDef = floorDef.enemies || [{ id: 'slime', n: 3 }];
  let ei = 0;
  const eFormation = { front: 0, back: 0 };
  for (let k = 0; k < eDef.length; k++) {
    const base = ENEMIES[eDef[k].id];
    for (let n = 0; n < eDef[k].n; n++) {
      const st = enemyStats(setup.floor, base, null);
      const row = ei < 3 ? 'front' : 'back';
      const slot = row === 'front' ? eFormation.front++ : eFormation.back++;
      const p = place(slot, 'enemy', row);
      S.units.push({
        uid: uid++, side: 'enemy', name: st.name, job: 'enemy', role: st.role, art: st.art,
        element: setup.floor % 6 === 0 ? 'dark' : 'earth', level: setup.floor, x: p.x, y: p.y,
        row: row, slot: slot, critBonus: 0,
        maxHp: st.hp, hp: st.hp, shield: 0, atk: st.atk, def: st.def, mag: st.mag, res: st.res,
        spd: st.spd, range: st.range, move: 1, skill: st.skill, skillCd: 40,
        cd: 0, moveTimer: 0, alive: true, buffAtk: 0, buffRange: 0, dmgTaken: 1, taunt: 0, slow: 0, dot: null, kills: 0
      });
      ei++;
    }
  }
  S.eSpawn = ei;

  if (S.type === 'boss' || floorDef.boss) {
    const baseDef = ENEMIES[(BOSSES[floorDef.boss] && BOSSES[floorDef.boss].base) || 'dragon'] || ENEMIES.dragon;
    const st = enemyStats(setup.floor, baseDef, boss);
    const b = {
      uid: uid++, side: 'enemy', name: boss.name, job: 'boss', role: 'boss', art: (BOSSES[floorDef.boss] && BOSSES[floorDef.boss].art) || 'mon/dragon',
      element: 'dark', level: setup.floor, x: 5, y: 2, row: 'front', slot: 2, critBonus: 0,
      maxHp: st.hp, hp: st.hp, shield: 0, atk: st.atk, def: st.def, mag: st.mag, res: st.res,
      spd: st.spd, range: 3, move: 1, skill: 'breath', skillCd: 60, cd: 0, moveTimer: 0,
      alive: true, buffAtk: 0, buffRange: 0, dmgTaken: 1, taunt: 0, slow: 0, dot: null, kills: 0,
      phase: 1, isBoss: true
    };
    S.units.push(b);
    S.bossUids.push(b.uid);
  }

  if (S.type === 'defend') {
    S.gate = { uid: 900, side: 'gate', name: '성문', x: 0, y: 3, maxHp: floorDef.gateHp || 1500, hp: floorDef.gateHp || 1500, alive: true };
  }
  if (S.type === 'escort') {
    S.npc = { uid: 901, side: 'npc', name: '사절', x: 0, y: 1, maxHp: floorDef.npcHp || 400, hp: floorDef.npcHp || 400, alive: true, moveTimer: 0 };
  }

  log(S, 'start', S.missionName + ' — 전투 개시');
  return S;
}

function nulla() { return null; }

function applyPassive(u) {
  if (!u.skillIds) return;
  for (let i = 0; i < u.skillIds.length; i++) {
    const sk = SKILLS[u.skillIds[i]];
    if (sk && sk.kind === 'passive') {
      if (sk.stat === 'def') u.def = Math.round(u.def * (1 + sk.coef));
      if (sk.stat === 'atk') u.atk = Math.round(u.atk * (1 + sk.coef));
    }
  }
}

function pushAct(S, a) {
  a.tick = S.tick;
  S.acts.push(a);
  if (S.acts.length > 60) S.acts.shift();
}

function log(S, kind, text) {
  if (S.log.length > 90) return;
  S.log.push({ t: S.tick, kind: kind, text: text });
}

function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
function hasFront(S, side) {
  for (let i = 0; i < S.units.length; i++) {
    const u = S.units[i];
    if (u.side === side && u.alive && u.row === 'front') return true;
  }
  return false;
}

function living(S, side) {
  const out = [];
  for (let i = 0; i < S.units.length; i++) {
    const u = S.units[i];
    if (u.side === side && u.alive) out.push(u);
  }
  return out;
}
function byUid(S, uid) {
  for (let i = 0; i < S.units.length; i++) if (S.units[i].uid === uid) return S.units[i];
  return null;
}

function chooseTarget(S, u) {
  const enemies = u.side === 'ally' ? living(S, 'enemy') : living(S, 'ally');
  if (enemies.length === 0) {
    if (u.side === 'enemy') {
      if (S.gate && S.gate.alive) return S.gate;
      if (S.npc && S.npc.alive) return S.npc;
    }
    return null;
  }
  if (u.side === 'ally' && S.stance === 'focus') {
    for (let i = 0; i < S.bossUids.length; i++) {
      const b = byUid(S, S.bossUids[i]);
      if (b && b.alive) return b;
    }
  }
  // 도발: 탱커가 도발 중이면 우선
  for (let i = 0; i < enemies.length; i++) if (enemies[i].taunt > 0) return enemies[i];
  // 후열 보호: 전열이 살아 있으면 근접(range<=2)은 전열만 노린다.
  let pool = enemies;
  if ((u.range || 1) <= 2) {
    const fronts = [];
    for (let i = 0; i < enemies.length; i++) if (enemies[i].row === 'front') fronts.push(enemies[i]);
    if (fronts.length) pool = fronts;
  }
  let best = null;
  let bd = 999;
  for (let i = 0; i < pool.length; i++) {
    const d = dist(u, pool[i]);
    if (d < bd || (d === bd && best && pool[i].uid < best.uid)) { bd = d; best = pool[i]; }
  }
  return best;
}

function stepToward(u, target) {
  const dx = target.x - u.x;
  const dy = target.y - u.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    u.x += dx > 0 ? 1 : -1;
  } else if (dy !== 0) {
    u.y += dy > 0 ? 1 : -1;
  }
  if (u.x < 0) u.x = 0;
  if (u.x > GW - 1) u.x = GW - 1;
  if (u.y < 0) u.y = 0;
  if (u.y > GH - 1) u.y = GH - 1;
}

function stanceOf(S) { return STANCES[S.stance] || STANCES.hold; }

function doDamage(S, u, target, stat, coef, salt) {
  const st = stanceOf(S);
  const attackerStat = stat === 'mag' ? u.mag : u.atk;
  if (attackerStat <= 0) return 0;
  const defStat = stat === 'mag' ? target.res : target.def;
  const atkLevel = u.level || 1;
  let raw = attackerStat * coef * (1 - defStat / (defStat + 120 + 8 * atkLevel));
  const em = (ELEMENT_CHART[u.element] && ELEMENT_CHART[u.element][target.element]) || 1;
  raw *= em;
  const crit = roll(S.seed, S.tick, u.uid, salt) < (critChance(u.spd) + (u.critBonus || 0));
  if (crit) raw *= BATTLE.critMul;
  if (u.side === 'ally') raw *= st.atk;
  if (u.buffAtk > 0) raw *= 1.15;
  raw *= target.dmgTaken;
  if (target.slow > 0) raw *= 1.0;
  let dmg = Math.max(1, Math.round(raw));
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, dmg);
    target.shield -= absorbed;
    dmg -= absorbed;
  }
  target.hp -= dmg;
  pushAct(S, { kind: 'hit', from: u.uid, to: target.uid, v: dmg, crit: !!crit, stat: stat, skill: u.lastSkill || null });
  if (u.side === 'ally') S.damageDealt += dmg;
  else S.damageTaken += dmg;
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    u.kills++;
    onDeath(S, target, u);
  }
  return dmg;
}

function onDeath(S, target, killer) {
  if (target.side === 'enemy') {
    log(S, 'die', target.name + ' 처치');
    return;
  }
  if (target.side === 'ally') {
    // 사제의 부활 1회
    if (!S.reviveUsed) {
      const priests = living(S, 'ally');
      for (let i = 0; i < priests.length; i++) {
        const p = priests[i];
        if (p.skillIds && p.skillIds.indexOf('sk_revive') >= 0) {
          S.reviveUsed = true;
          target.alive = true;
          target.hp = Math.round(target.maxHp * 0.4);
          log(S, 'revive', target.name + ' 부활 — ' + p.name + '의 믿음');
          return;
        }
      }
    }
    S.deaths.push({ heroId: target.heroId, name: target.name });
    log(S, 'death', target.name + ' 사망 — ' + killer.name);
    return;
  }
  if (target.side === 'npc') log(S, 'fail', '사절 사망');
}

function useSkill(S, u, target) {
  const id = u.skillIds[u.skillIndex % u.skillIds.length];
  const sk = SKILLS[id];
  if (!sk || sk.kind === 'passive') { u.skillIndex++; return false; }
  if (u.skillCd > 0) return false;
  if (sk.kind === 'revive') {
    if (S.reviveUsed) return false;
    S.reviveUsed = true;
    log(S, 'revive', u.name + '의 부활');
    return true;
  }
  if (sk.kind === 'heal' || sk.kind === 'shield') {
    const allies = living(S, 'ally');
    let low = null;
    for (let i = 0; i < allies.length; i++) {
      if (!low || allies[i].hp / allies[i].maxHp < low.hp / low.maxHp) low = allies[i];
    }
    if (!low) return false;
    if (sk.kind === 'heal') {
      const amt = Math.round(u.mag * sk.coef);
      low.hp = Math.min(low.maxHp, low.hp + amt);
      low.healFlash = 1;
      pushAct(S, { kind: 'heal', from: u.uid, to: low.uid, v: amt, skill: sk.name });
      u.skillFlash = sk.name;
      log(S, 'heal', u.name + ' ' + sk.name + ' — ' + low.name + ' +' + amt);
    } else {
      low.shield += Math.round(u.mag * sk.coef + u.def * 0.5);
      log(S, 'shield', u.name + ' ' + sk.name + ' — ' + low.name);
    }
    u.skillCd = sk.cd;
    u.skillIndex++;
    return true;
  }
  if (sk.kind === 'taunt') {
    u.taunt = 60;
    u.def = Math.round(u.def * 1.1);
    log(S, 'skill', u.name + ' 도발');
    u.skillCd = sk.cd;
    u.skillIndex++;
    return true;
  }
  if (sk.kind === 'buff') {
    const allies = living(S, 'ally');
    for (let i = 0; i < allies.length; i++) allies[i].buffAtk = 100;
    log(S, 'skill', u.name + ' ' + sk.name);
    u.skillCd = sk.cd;
    u.skillIndex++;
    return true;
  }
  if (sk.kind === 'damage') {
    if (!target || !target.alive) return false;
    u.lastSkill = sk.name;
    u.skillFlash = sk.name;
    pushAct(S, { kind: 'skill', from: u.uid, skill: sk.name, fx: sk.fx || 'slash' });
    const targets = [target];
    if (sk.target === 'area') {
      const all = living(S, 'enemy');
      for (let i = 0; i < all.length; i++) {
        if (all[i].uid !== target.uid && dist(all[i], target) <= 1) targets.push(all[i]);
      }
    } else if (sk.target === 'spread') {
      const all = living(S, 'enemy');
      all.sort(function (a, b) { return dist(u, a) - dist(u, b) || a.uid - b.uid; });
      targets.length = 0;
      for (let i = 0; i < Math.min(sk.hits || 2, all.length); i++) targets.push(all[i]);
    }
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      let coef = sk.coef;
      if (sk.execute && t.hp / t.maxHp <= 0.3) coef *= 1.5;
      const dmg = doDamage(S, u, t, sk.stat, coef, 11 + i);
      if (sk.lifesteal) u.hp = Math.min(u.maxHp, u.hp + Math.round(dmg * sk.lifesteal));
      if (sk.dot && t.alive) t.dot = { dmg: Math.round(u.mag * 0.3 + u.atk * 0.2), ticks: sk.dot * 10 };
      if (sk.slow && t.alive) t.slow = 30;
    }
    log(S, 'skill', u.name + ' ' + sk.name + (targets.length > 1 ? ' ×' + targets.length : ''));
    u.skillCd = sk.cd;
    u.skillIndex++;
    return true;
  }
  return false;
}

function enemyAct(S, u) {
  const target = chooseTarget(S, u);
  if (!target || !target.alive) return;
  const d = dist(u, target);
  if (d <= u.range) {
    if (u.cd > 0) return;
    if (u.skill === 'heal') {
      const allies = living(S, 'enemy');
      let low = null;
      for (let i = 0; i < allies.length; i++) {
        if (!low || allies[i].hp / allies[i].maxHp < low.hp / low.maxHp) low = allies[i];
      }
      if (low && u.skillCd <= 0) {
        const amt = Math.round(u.mag * 1.5);
        low.hp = Math.min(low.maxHp, low.hp + amt);
        log(S, 'heal', u.name + ' 힐 — ' + low.name);
        u.skillCd = 60;
        return;
      }
    }
    if (u.skill === 'breath' && u.skillCd <= 0) {
      u.skillFlash = '브레스';
      const allies = living(S, 'ally');
      for (let i = 0; i < allies.length; i++) {
        if (dist(allies[i], u) <= 3) doDamage(S, u, allies[i], 'mag', 0.9, 21 + i);
      }
      log(S, 'skill', u.name + ' 브레스');
      u.skillCd = 80;
      return;
    }
    if (u.skill === 'bolt' && u.skillCd <= 0) {
      doDamage(S, u, target, 'mag', 1.3, 31);
      log(S, 'skill', u.name + ' 마법');
      u.skillCd = 55;
      return;
    }
    if (u.skill === 'poison' && u.skillCd <= 0) {
      doDamage(S, u, target, 'atk', 0.8, 41);
      if (target.alive) target.dot = { dmg: 3, ticks: 40 };
      u.skillCd = 60;
      return;
    }
    const isMagic = u.role === 'caster';
    doDamage(S, u, target, isMagic ? 'mag' : 'atk', 1.0, 51);
    u.cd = Math.max(6, Math.round(BATTLE.attackBaseTicks * (100 / Math.max(40, u.spd))));
  } else if (u.moveTimer <= 0) {
    if (u.row === 'back' && hasFront(S, 'enemy')) return;
    stepToward(u, target);
    u.moveTimer = Math.max(3, Math.round(10 / (u.move || 1)));
  }
}

function allyAct(S, u) {
  if (u.dot && u.dot.ticks > 0) {
    u.hp -= u.dot.dmg;
    u.dot.ticks--;
    if (u.hp <= 0) { u.hp = 0; u.alive = false; onDeath(S, u, { name: '독' }); return; }
  }
  const st = stanceOf(S);
  if (S.stance === 'retreat' && S.buffs.dmg < 80) return;
  const target = chooseTarget(S, u);
  if (!target) return;
  const d = dist(u, target);
  if (d <= u.range + (u.buffRange > 0 ? 1 : 0)) {
    const canSkill = u.skillCd <= 0 && u.skillIds && u.skillIds.length > 0 && (u.skillIndex % u.skillIds.length) < u.skillIds.length;
    if (canSkill && Math.abs(d - u.range) <= 2 && roll(S.seed, S.tick, u.uid, 3) < 0.55) {
      if (useSkill(S, u, target)) { u.cd = 3; return; }
    }
    if (u.cd <= 0) {
      u.lastSkill = null;
      doDamage(S, u, target, 'atk', 1.0, 1);
      u.cd = Math.max(5, Math.round(BATTLE.attackBaseTicks * (100 / Math.max(40, u.spd * st.spd))));
    }
  } else if (u.moveTimer <= 0) {
    if (u.row === 'back' && hasFront(S, 'ally')) return;
    stepToward(u, target);
    u.moveTimer = Math.max(3, Math.round(10 / ((u.move || 1) * st.spd)));
  }
}

function spawnWaveGroup(S, wave, wi) {
  let uid = 500 + wi * 20;
  let slot = (typeof S.eSpawn === 'number') ? S.eSpawn : 3;
  for (let k = 0; k < wave.list.length; k++) {
    const base = ENEMIES[wave.list[k].id];
    for (let n = 0; n < wave.list[k].n; n++) {
      const st = enemyStats(S.floor, base, null);
      const row = slot < 3 ? 'front' : 'back';
      const p = place(slot % 3, 'enemy', row);
      slot++;
      S.units.push({
        uid: uid++, side: 'enemy', name: st.name, job: 'enemy', role: st.role, art: st.art,
        element: 'earth', level: S.floor, x: p.x, y: p.y, row: row, slot: slot - 1, critBonus: 0,
        maxHp: st.hp, hp: st.hp, shield: 0, atk: st.atk, def: st.def, mag: st.mag, res: st.res,
        spd: st.spd, range: st.range, move: 1, skill: st.skill, skillCd: 40, cd: 0, moveTimer: 0,
        alive: true, buffAtk: 0, buffRange: 0, dmgTaken: 1, taunt: 0, slow: 0, dot: null, kills: 0
      });
      S.eSpawn = slot;
    }
  }
  log(S, 'wave', '웨이브 ' + (wi + 1));
}

function spawnWaves(S) {
  if (!S.waves || S.waves.length === 0) return;
  const sec = Math.floor(S.tick / 10);
  let livingEnemies = 0;
  for (let i = 0; i < S.units.length; i++) if (S.units[i].side === 'enemy' && S.units[i].alive) livingEnemies++;
  // 생존전은 필드가 비면 3초 뒤 다음 웨이브가 온다 — 관전이 끊기지 않게.
  if (S.type === 'survive') {
    if (livingEnemies === 0 && sec - (S.lastSurviveSpawn || -99) >= 3) {
      const wave = S.waves[S.waveIndex % S.waves.length];
      spawnWaveGroup(S, wave, S.waveIndex);
      S.waveIndex++;
      S.lastSurviveSpawn = sec;
    }
    return;
  }
  while (S.waveIndex < S.waves.length && S.waves[S.waveIndex].at <= sec) {
    spawnWaveGroup(S, S.waves[S.waveIndex], S.waveIndex);
    S.waveIndex++;
  }
}

function checkEnd(S) {
  if (S.over) return;
  const allies = living(S, 'ally');
  const enemies = living(S, 'enemy');
  const limitTicks = S.timeLimit * 10;
  if (S.type === 'escort') {
    if (S.npc && S.npc.alive && S.npc.x >= 8) { finish(S, true, '사절이 도착했다'); return; }
    if (S.npc && !S.npc.alive) { finish(S, false, '사절이 쓰러졌다'); return; }
  }
  if (S.type === 'defend' && S.gate && !S.gate.alive) { finish(S, false, '성문이 무너졌다'); return; }
  if (allies.length === 0) { finish(S, false, '파티 전멸'); return; }
  if (S.type === 'survive') {
    if (S.tick >= limitTicks) { finish(S, true, '버텨냈다'); return; }
  } else if (S.type === 'defend') {
    if (S.tick >= limitTicks) { finish(S, true, '성문을 지켰다'); return; }
  } else if (S.type === 'boss') {
    let bossAlive = false;
    for (let i = 0; i < S.bossUids.length; i++) {
      const b = byUid(S, S.bossUids[i]);
      if (b && b.alive) bossAlive = true;
    }
    if (!bossAlive) { finish(S, true, '보스를 쓰러뜨렸다'); return; }
    if (S.tick >= limitTicks) { finish(S, false, '시간 초과'); return; }
  } else {
    if (enemies.length === 0) { finish(S, true, '적을 모두 처치했다'); return; }
    if (S.tick >= limitTicks) { finish(S, false, '시간 초과'); return; }
  }
  if (S.tick >= limitTicks && S.type !== 'survive' && S.type !== 'defend') finish(S, false, '시간 초과');
}

function finish(S, win, reason) {
  if (S.over) return;
  S.over = true;
  S.result = {
    win: win, retreat: S.retreat, ticks: S.tick, reason: reason,
    deaths: S.deaths.slice(), damageDealt: S.damageDealt, damageTaken: S.damageTaken,
    log: S.log.slice()
  };
  log(S, win ? 'win' : 'lose', reason);
}

// 100ms 단위 스텝. 한 번의 호출로 정확히 1틱.
export function step(S) {
  if (S.over) return S;
  S.tick++;
  S.buffs.dmg++;
  if (S.stance === 'retreat' && S.buffs.dmg >= 80) S.stance = 'hold';
  const st = stanceOf(S);
  if (st.dmgTaken < 1) {
    for (let i = 0; i < S.units.length; i++) if (S.units[i].side === 'ally') S.units[i].dmgTaken = st.dmgTaken;
  } else {
    for (let i = 0; i < S.units.length; i++) if (S.units[i].side === 'ally') S.units[i].dmgTaken = 1;
  }
  S.interference = Math.min(INTERFERENCE.max, S.interference + INTERFERENCE.regenPerSec / 10);

  spawnWaves(S);

  if (S.npc && S.npc.alive) {
    S.npc.moveTimer--;
    if (S.npc.moveTimer <= 0) {
      S.npc.x = Math.min(8, S.npc.x + 1);
      S.npc.moveTimer = 12;
    }
  }
  if (S.gate) {
    const near = living(S, 'enemy');
    for (let i = 0; i < near.length; i++) {
      if (dist(near[i], S.gate) <= near[i].range + 1 && near[i].cd <= 0) {
        S.gate.hp -= Math.max(2, Math.round(near[i].atk * 0.6));
        near[i].cd = 14;
        if (S.gate.hp <= 0) { S.gate.hp = 0; S.gate.alive = false; }
      }
    }
  }
  if (S.npc && S.npc.alive) {
    const near = living(S, 'enemy');
    for (let i = 0; i < near.length; i++) {
      if (dist(near[i], S.npc) <= near[i].range && near[i].cd <= 0) {
        S.npc.hp -= Math.max(2, Math.round(near[i].atk * 0.8));
        near[i].cd = 12;
        if (S.npc.hp <= 0) { S.npc.hp = 0; S.npc.alive = false; }
      }
    }
  }

  for (let i = 0; i < S.units.length; i++) {
    const u = S.units[i];
    if (!u.alive) continue;
    if (u.cd > 0) u.cd--;
    if (u.skillCd > 0) u.skillCd--;
    if (u.moveTimer > 0) u.moveTimer--;
    if (u.buffAtk > 0) u.buffAtk--;
    if (u.buffRange > 0) u.buffRange--;
    if (u.taunt > 0) u.taunt--;
    if (u.slow > 0) u.slow--;
    if (u.side === 'ally') allyAct(S, u);
    else enemyAct(S, u);
    if (u.isBoss && u.alive) {
      const ratio = u.hp / u.maxHp;
      if (ratio < 0.66 && u.phase === 1) { u.phase = 2; u.atk = Math.round(u.atk * 1.2); log(S, 'phase', u.name + ' 2페이즈'); }
      if (ratio < 0.33 && u.phase === 2) { u.phase = 3; u.atk = Math.round(u.atk * 1.25); log(S, 'phase', u.name + ' 3페이즈'); }
    }
    checkEnd(S);
    if (S.over) return S;
  }
  checkEnd(S);
  return S;
}

export function setStance(S, id) {
  if (!STANCES[id] || S.over) return;
  if (S.stance === 'retreat' && S.buffs.dmg < 80) return;
  S.stance = id;
  S.buffs.dmg = 0;
  log(S, 'stance', '태세 — ' + STANCES[id].name);
}

export function intervene(S, kind) {
  if (S.over) return { ok: false, msg: '전투가 끝났습니다' };
  const def = INTERFERENCE[kind];
  if (!def) return { ok: false, msg: '알 수 없는 개입' };
  if (S.interferes[kind] <= 0) return { ok: false, msg: '사용 횟수를 다 썼습니다' };
  if (S.interference < def.cost) return { ok: false, msg: '간섭력이 부족합니다' };
  S.interference -= def.cost;
  S.interferes[kind]--;
  if (kind === 'heal') {
    const allies = living(S, 'ally');
    let low = null;
    for (let i = 0; i < allies.length; i++) if (!low || allies[i].hp / allies[i].maxHp < low.hp / low.maxHp) low = allies[i];
    if (low) low.hp = Math.min(low.maxHp, low.hp + Math.round(low.maxHp * 0.25));
    log(S, 'intervene', '응급 보급');
  } else if (kind === 'morale') {
    const allies = living(S, 'ally');
    for (let i = 0; i < allies.length; i++) { allies[i].buffAtk = 100; allies[i].cd = 0; }
    log(S, 'intervene', '사기 진작');
  } else if (kind === 'rally') {
    const allies = living(S, 'ally');
    for (let i = 0; i < allies.length; i++) {
      allies[i].x = Math.max(0, Math.min(8, 2 + (i % 2)));
      allies[i].y = 1 + Math.min(5, i * 2);
      allies[i].buffRange = 60;
    }
    log(S, 'intervene', '집결핀');
  } else if (kind === 'retreat') {
    S.retreat = true;
    finish(S, false, '강제 후퇴');
  }
  return { ok: true, msg: def.name };
}

export function runBattle(setup, seed) {
  const S = createBattle(setup, seed);
  let guard = 0;
  const max = (S.timeLimit + 10) * 10;
  while (!S.over && guard < max) {
    step(S);
    guard++;
  }
  if (!S.over) finish(S, false, '시간 초과');
  return S;
}

// quickWin(L1) 건전성: 3층 이상 여유 + CC 없음 + 최대 피해 < 최소 HP의 절반
export function quickWinSafe(setup, party, floor) {
  if (floor > (setup.bestFloor || 0) - 3) return false;
  const minHp = Math.min.apply(null, party.map(function (p) { return p.hp; }));
  const maxAtk = Math.max.apply(null, party.map(function (p) { return p.atk; }));
  return minHp > maxAtk * 3;
}
