// 16:9 부대 교전 — 2×3 진형 · 이니셔티브 · AP/PP · 자율 판단.
// UI는 stepClash로 라운드를 하나씩 재생하고, 그 사이에 간섭을 넣는다.
import { BATTLE, RETREAT_HP } from '../data/balance.js';
import { SKILLS } from '../data/skills.js';
import { failureRule, elementMul, critChance } from './calc.js';
import { rng } from './prng.js';
import { iGa } from './josa.js';

let UID = 0;

function mkUnit(s, side, row, slot) {
  return {
    uid: (side === 'ally' ? 'a' : 'e') + (UID++),
    id: s.id || s.uid || null, side: side, name: s.name, art: s.art, job: s.job || null,
    level: s.level || 1, element: s.element || 'none', role: s.role,
    row: row, slot: slot, range: s.range || 1,
    hp: s.maxHp || s.hp, maxHp: s.maxHp || s.hp,
    atk: s.atk, def: s.def, mag: s.mag || 0, res: s.res || 0, spd: s.spd || 60,
    apMax: s.ap || 2, ppMax: s.pp || 1, ppKind: s.ppKind || null,
    skills: (s.skills || []).slice(), enemySkill: s.skill || null,
    tau: s.tau == null ? 0.28 : s.tau, fit: s.fit == null ? 1 : s.fit,
    persona: s.persona || 'calm', insight: s.insight || 0,
    alive: true, downed: false, retreated: false, ap: s.ap || 2,
    buffs: { atk: 0, def: 0, spd: 0 }, poison: 0, taunt: null,
    ppUsed: {}, downedRevived: false, acted: 0, dealt: 0, healed: 0,
    boss: !!s.boss, enemyId: s.enemyId || null
  };
}

export function createClash(setup) {
  const allies = [];
  const enemies = [];
  // 아군 진형: row·slot을 살려서 3 front / 3 back
  let fi = 0, bi = 0;
  for (let i = 0; i < setup.allies.length; i++) {
    const s = setup.allies[i];
    let row = s.row || 'front';
    if (row === 'front' && fi >= 3) row = 'back';
    if (row === 'back' && bi >= 3) row = 'front';
    const slot = row === 'front' ? fi++ : bi++;
    if (slot < 3) allies.push(mkUnit(s, 'ally', row, slot));
  }
  fi = 0; bi = 0;
  for (let i = 0; i < setup.enemies.length; i++) {
    const s = setup.enemies[i];
    let row = s.row || 'front';
    if (row === 'front' && fi >= 3) row = 'back';
    if (row === 'back' && bi >= 3) row = 'front';
    const slot = row === 'front' ? fi++ : bi++;
    if (slot < 3) enemies.push(mkUnit(s, 'enemy', row, slot));
  }
  const B = {
    seed: setup.seed || 1, floor: setup.floor || 1,
    allies: allies, enemies: enemies,
    round: 0, maxRounds: BATTLE.rounds, log: [], done: false, win: null,
    regime: setup.regime || 'balanced', law: setup.law || null,
    mode: setup.mode || 'map', patrolId: setup.patrolId || null,
    reasonText: '', pending: [], cooldown: 0
  };
  B.log.push({ t: 0, kind: 'start', text: allies.length + '명 대 ' + enemies.length + '명. ' + (setup.brief || '전열이 막고 후열이 쏩니다.') });
  return B;
}

function living(list, row) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    if (!u.alive || u.retreated) continue;
    if (row && u.row !== row) continue;
    out.push(u);
  }
  return out;
}

function frontline(list) {
  const f = living(list, 'front');
  return f.length ? f : living(list, 'back');
}

function targetable(list, u, skill) {
  const front = living(list, 'front');
  const back = living(list, 'back');
  if (!front.length && !back.length) return [];
  if (skill && (skill.kind === 'snipe' || skill.kind === 'bloom')) return back.length ? back : front;
  if (u.range >= 3 || (skill && skill.range >= 3)) {
    // 원거리는 후열 위협을 먼저 본다 (50%)
    if (back.length && (u.role === 'ranged' || u.role === 'caster' || u.range >= 4)) return back.concat(front);
    return front.concat(back);
  }
  return front;
}

function scale(u, key) {
  if (key === 'atk') return 1 + (u.buffs.atk || 0);
  if (key === 'def') return 1 + (u.buffs.def || 0);
  if (key === 'spd') return 1 + (u.buffs.spd || 0);
  return 1;
}

function damageCalc(u, t, skill) {
  const stat = (skill && skill.stat === 'mag') ? Math.max(u.mag, u.atk * 0.4) : u.atk;
  const defStat = (skill && skill.stat === 'mag') ? (t.res || 0) : (t.def || 0);
  const coef = skill ? skill.coef : 1.0;
  const ele = elementMul(u.element, t.element);
  const armor = 1 - defStat / (defStat + 120 + 8 * (u.level || 1));
  const breakDef = skill && skill.breakDef ? (1 - skill.breakDef) : 1;
  let dmg = stat * coef * ele * armor * breakDef * scale(u, 'atk');
  if (skill && skill.kind === 'execute') {
    const ratio = t.hp / t.maxHp;
    dmg *= (1 + Math.max(0, 0.5 - ratio));
  }
  // 방패벽 PP — 같은 열 피해 감소
  const bul = t.side === 'ally' ? t.bulwark : null;
  return Math.max(1, Math.round(dmg));
}

function pickSkill(B, u, foes, friends) {
  const cands = [];
  if (u.side === 'enemy') {
    if (u.enemySkill && SKILLS[u.enemySkill]) cands.push(SKILLS[u.enemySkill]);
    cands.push(null);
  } else {
    for (let i = 0; i < u.skills.length; i++) if (SKILLS[u.skills[i]]) cands.push(SKILLS[u.skills[i]]);
    cands.push(null);
  }
  const scored = [];
  for (let i = 0; i < cands.length; i++) {
    const sk = cands[i];
    const cost = sk ? sk.ap : 1;
    if (cost > u.ap) continue;
    let score = 0;
    const aliveFoes = living(foes, null);
    const hurt = friends.filter(function (f) { return f.alive && !f.retreated && f.hp < f.maxHp * 0.72; });
    if (!sk) {
      const tg = targetable(foes, u, null);
      if (!tg.length) continue;
      score = damageCalc(u, tg[0], null) / Math.max(1, tg[0].maxHp) * 2;
    } else if (sk.kind === 'heal') {
      if (!hurt.length) continue;
      hurt.sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); });
      score = (hurt[0].maxHp - hurt[0].hp) * 0.9 * (u.fit || 1);
    } else if (sk.kind === 'healAll') {
      if (!hurt.length) continue;
      let missing = 0;
      for (let j = 0; j < hurt.length; j++) missing += hurt[j].maxHp - hurt[j].hp;
      score = missing * 0.4;
    } else if (sk.kind === 'revive') {
      const downed = friends.filter(function (f) { return f.downed && !f.alive && !f.ppUsed.revive; });
      if (!downed.length) continue;
      score = 999;
    } else if (sk.kind === 'buffDef' || sk.kind === 'buffAtk' || sk.kind === 'haste') {
      const key = sk.kind === 'buffDef' ? 'def' : sk.kind === 'haste' ? 'spd' : 'atk';
      let buffed = 0;
      for (let j = 0; j < friends.length; j++) if (friends[j].alive && friends[j].buffs[key] > 0) buffed++;
      score = (friends.length - buffed) * 1.6;
    } else if (sk.kind === 'taunt') {
      const backThreat = living(foes, 'back').length;
      score = 3 + backThreat * 1.4;
    } else if (sk.target === 'allEnemies') {
      const front = living(foes, 'front'), back = living(foes, 'back');
      const all = front.concat(back);
      if (!all.length) continue;
      for (let j = 0; j < all.length; j++) score += damageCalc(u, all[j], sk) / Math.max(1, all[j].maxHp);
      score *= 1.6;
    } else if (sk.kind === 'pierce') {
      const col = u.row === 'front' ? 0 : 0;
      const all = living(foes, null);
      if (!all.length) continue;
      for (let j = 0; j < all.length; j++) score += damageCalc(u, all[j], sk) / Math.max(1, all[j].maxHp);
      score *= 1.2;
    } else {
      const tg = targetable(foes, u, sk);
      if (!tg.length) continue;
      score = damageCalc(u, tg[0], sk) / Math.max(1, tg[0].maxHp) * 2;
      if (sk.kind === 'snipe' && tg[0].row === 'back') score *= 1.35;
    }
    if (score <= 0) continue;
    // 재능·학습·성격이 판단의 정밀도와 취향을 바꾼다
    score *= (0.82 + (u.insight || 0) * 0.10);
    if (u.persona === 'fierce' && sk && (sk.kind === 'strike' || sk.kind === 'execute' || sk.kind === 'charge')) score *= 1.10;
    if (u.persona === 'kind' && sk && (sk.kind === 'heal' || sk.kind === 'healAll' || sk.kind === 'revive')) score *= 1.18;
    if (u.persona === 'calm' && sk && (sk.kind === 'buffDef' || sk.kind === 'buffAtk' || sk.kind === 'haste')) score *= 1.12;
    if (u.persona === 'proud' && sk && sk.kind === 'snipe') score *= 1.08;
    scored.push({ sk: sk, score: score, cost: cost });
  }
  if (!scored.length) return null;
  // softmax with tau
  const tau = Math.max(0.12, u.tau || 0.28) + (u.fear || 0) * 0.0006;
  const maxS = Math.max.apply(null, scored.map(function (o) { return o.score; }));
  let total = 0;
  for (let i = 0; i < scored.length; i++) { scored[i].w = Math.exp((scored[i].score - maxS) / Math.max(0.01, tau * maxS || 1)); total += scored[i].w; }
  const r = rng(B.seed, 'pick' + B.round + u.uid + u.acted)();
  let acc = 0;
  for (let i = 0; i < scored.length; i++) {
    acc += scored[i].w / total;
    if (r <= acc) return scored[i];
  }
  return scored[scored.length - 1];
}

function noteFor(u, t, skill, kind) {
  if (kind === 'heal') return '아직 살릴 수 있어.';
  if (skill && skill.kind === 'taunt') return '내가 앞에 서야 한다.';
  if (skill && skill.kind === 'snipe') return '저 놈이 먼저 쏘면 우리 후열이 죽는다.';
  if (skill && skill.kind === 'aoe') return '한 번에 태운다.';
  if (u.hp < u.maxHp * 0.3) return '죽기 전에 하나라도.';
  if (t && t.row === 'back' && u.range >= 3) return '후열부터 끊는다.';
  if (u.job === 'guardian') return '한 발 더 버틴다.';
  return '';
}

function applyDamage(B, u, t, dmg, skill, events, tStart) {
  let final = dmg;
  // 엄호 PP
  if (t.side === 'ally') {
    const guardian = B.allies.filter(function (a) { return a.alive && a.ppKind === 'pp_cover' && a.uid !== t.uid && !a.ppUsed.cover; })[0];
    if (guardian && rng(B.seed, 'cover' + B.round + guardian.uid + t.uid)() < 0.45) {
      const moved = Math.round(final * 0.3);
      final -= moved;
      guardian.hp -= moved;
      events.push({ t: tStart, kind: 'note', text: iGa(guardian.name) + ' ' + t.name + '의 앞을 막아 30%를 대신 맞았습니다.' });
      if (guardian.hp <= 0) downUnit(B, guardian, events, tStart);
      guardian.ppUsed.cover = 1;
    }
    // 방패벽
    const knight = B.allies.filter(function (a) { return a.alive && a.ppKind === 'pp_bulwark' && a.row === t.row && a.uid !== t.uid; })[0];
    if (knight) final = Math.round(final * 0.9);
  }
  const crit = rng(B.seed, 'crit' + B.round + u.uid + t.uid + (skill ? skill.id : 'b'))() < critChance(u.spd);
  if (crit) final = Math.round(final * 1.5);
  t.hp -= final;
  u.dealt += final;
  events.push({ t: tStart, kind: 'dmg', actorId: u.uid, targetId: t.uid, actor: u.name, target: t.name, dmg: final, crit: crit, skill: skill ? skill.name : '공격', fx: skill ? skill.fx : 'slash', hpAfter: Math.max(0, t.hp), maxHp: t.maxHp, row: t.row, side: t.side });
  if (t.hp <= 0) downUnit(B, t, events, tStart);
  else if (t.side === 'ally' && t.hp / t.maxHp <= RETREAT_HP) tryRetreat(B, t, events, tStart);
  // 반격 PP
  if (t.side === 'ally' && t.alive && !t.retreated && t.ppKind === 'pp_counter' && !t.ppUsed.counter && u.alive) {
    t.ppUsed.counter = 1;
    const cd = Math.max(1, Math.round(damageCalc(t, u, null) * 0.4));
    u.hp -= cd;
    events.push({ t: tStart + 0.05, kind: 'dmg', actorId: t.uid, targetId: u.uid, actor: t.name, target: u.name, dmg: cd, crit: false, skill: '반격', fx: 'arrow', hpAfter: Math.max(0, u.hp), maxHp: u.maxHp, side: u.side });
    if (u.hp <= 0) downUnit(B, u, events, tStart + 0.05);
  }
}

function downUnit(B, u, events, t) {
  u.hp = 0;
  u.alive = false;
  u.downed = true;
  events.push({ t: t, kind: 'down', actorId: u.uid, name: u.name, side: u.side, text: iGa(u.name) + ' 쓰러졌습니다.' });
  // 성직자 소생 PP
  const cleric = u.side === 'ally' ? B.allies.filter(function (a) { return a.alive && !a.retreated && a.ppKind === 'pp_revive' && !a.ppUsed.revive; })[0] : null;
  if (cleric) {
    cleric.ppUsed.revive = 1;
    setTimeoutNoop();
    u.alive = true; u.downed = false; u.hp = Math.round(u.maxHp * 0.25);
    events.push({ t: t + 0.1, kind: 'note', text: cleric.name + '의 소생 — ' + iGa(u.name) + ' 다시 일어섰습니다.' });
  }
}

function setTimeoutNoop() { /* engine 순수성 유지용 */ }

function tryRetreat(B, u, events, t) {
  if (u.side !== 'ally') return;
  if (B.law === 'strict') return;
  if (B.regime === 'strict' && B.law !== 'warm') return;
  let p = 0.35 + (u.fear || 0) / 300;
  if (B.regime === 'balanced') p += 0.25;
  if (B.law === 'warm') p += 0.15;
  if (rng(B.seed, 'retreat' + B.round + u.uid)() < p) {
    u.retreated = true;
    u.alive = true;
    events.push({ t: t + 0.1, kind: 'retreat', actorId: u.uid, name: u.name, text: iGa(u.name) + ' 견디지 못하고 전열에서 물러났습니다. 사망은 없습니다.' });
  }
}

function executeSkill(B, u, picked, events, t) {
  const foes = u.side === 'ally' ? B.enemies : B.allies;
  const friends = u.side === 'ally' ? B.allies : B.enemies;
  const sk = picked.sk;
  u.ap -= picked.cost;
  u.acted++;
  let targets = [];
  if (!sk) {
    targets = targetable(foes, u, null).slice(0, 1);
  } else if (sk.target === 'allEnemies') {
    targets = living(foes, null);
  } else if (sk.target === 'row') {
    const front = living(foes, 'front'); const back = living(foes, 'back');
    targets = front.concat(back);
  } else if (sk.target === 'self') {
    targets = [u];
  } else if (sk.target === 'allAllies') {
    targets = living(friends, null);
  } else if (sk.target === 'lowestAlly') {
    const list = living(friends, null).slice().sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); });
    targets = list.slice(0, 1);
  } else if (sk.target === 'downedAlly') {
    targets = friends.filter(function (f) { return f.downed && !f.alive; }).slice(0, 1);
  } else {
    let pool = targetable(foes, u, sk);
    // 도발된 적은 도발자를 노린다
    if (u.side === 'enemy') {
      const taunters = foeTaunters(B.allies);
      if (taunters.length) {
        const tg = taunters[0];
        if (tg.alive && !tg.retreated) pool = [tg];
      }
    }
    if (sk.kind === 'taunt') {
      for (let i = 0; i < foes.length; i++) if (foes[i].alive) foes[i].taunt = u.uid;
      targets = [];
    } else {
      targets = pool.slice(0, 1);
    }
  }
  const note = noteFor(u, targets[0], sk, sk ? sk.kind : '');
  if (!targets.length && !(sk && sk.kind === 'taunt')) {
    return;
  }
  let label = sk ? sk.name : '공격';
  events.push({ t: t, kind: 'act', actorId: u.uid, actor: u.name, skill: label, fx: sk ? sk.fx : 'slash', side: u.side, note: note, row: u.row });
  if (sk && (sk.kind === 'heal' || sk.kind === 'healAll')) {
    for (let i = 0; i < targets.length; i++) {
      const tg = targets[i];
      const amount = Math.round(Math.max(u.mag, u.atk * 0.5) * sk.coef * 1.5 * (u.fit || 1));
      tg.hp = Math.min(tg.maxHp, tg.hp + amount);
      u.healed += amount;
      events.push({ t: t, kind: 'heal', actorId: u.uid, targetId: tg.uid, actor: u.name, target: tg.name, heal: amount, skill: label, fx: 'heal', hpAfter: tg.hp, maxHp: tg.maxHp, side: tg.side });
    }
    return;
  }
  if (sk && sk.kind === 'revive') {
    if (targets.length) {
      const tg = targets[0];
      tg.alive = true; tg.downed = false; tg.hp = Math.round(tg.maxHp * sk.coef);
      events.push({ t: t, kind: 'heal', actorId: u.uid, targetId: tg.uid, actor: u.name, target: tg.name, heal: tg.hp, skill: label, hpAfter: tg.hp, maxHp: tg.maxHp, side: tg.side, text: iGa(tg.name) + ' 다시 일어섰습니다.' });
    }
    return;
  }
  if (sk && (sk.kind === 'buffDef' || sk.kind === 'buffAtk' || sk.kind === 'haste')) {
    const key = sk.kind === 'buffDef' ? 'def' : sk.kind === 'haste' ? 'spd' : 'atk';
    for (let i = 0; i < targets.length; i++) targets[i].buffs[key] = Math.min(0.5, (targets[i].buffs[key] || 0) + (key === 'def' ? 0.25 : 0.18));
    events.push({ t: t, kind: 'buff', text: label + ' — ' + (key === 'def' ? '방어' : key === 'spd' ? '속도' : '공격') + ' 상승' });
    return;
  }
  if (sk && sk.kind === 'taunt') {
    events.push({ t: t, kind: 'buff', text: '적의 시선이 ' + u.name + '에게 묶였습니다.' });
    return;
  }
  for (let i = 0; i < targets.length; i++) {
    const tg = targets[i];
    if (!tg.alive || tg.retreated) continue;
    let dmg = damageCalc(u, tg, sk);
    if (sk && sk.kind === 'poison') tg.poison = Math.max(tg.poison, 2);
    if (sk && sk.kind === 'debuff') tg.buffs.atk = Math.max(-0.4, (tg.buffs.atk || 0) - 0.2);
    if (sk && sk.kind === 'slow') tg.buffs.spd = Math.max(-0.4, (tg.buffs.spd || 0) - 0.25);
    applyDamage(B, u, tg, dmg, sk, events, t + i * 0.04);
  }
}

function foeTaunters(list) {
  const out = [];
  for (let i = 0; i < list.length; i++) if (list[i].alive && list[i].taunt) out.push(list[i]);
  return out;
}

export function stepClash(B) {
  if (B.done) return [];
  const events = [];
  B.round++;
  if (B.round > B.maxRounds) {
    finish(B, false, '전투가 길어졌습니다. 부대가 후퇴합니다.');
    return [{ t: B.round, kind: 'end', result: { win: false, text: B.reasonText } }];
  }
  // 라운드 시작: AP 회복, 독
  const all = B.allies.concat(B.enemies);
  for (let i = 0; i < all.length; i++) {
    const u = all[i];
    if (!u.alive || u.retreated) continue;
    u.ap = u.apMax;
    u.ppUsed = { revive: u.ppUsed.revive, counter: false, cover: false };
    if (u.poison > 0) {
      u.hp -= Math.round(u.maxHp * 0.04);
      u.poison--;
      events.push({ t: B.round, kind: 'dmg', actorId: u.uid, targetId: u.uid, actor: '독', target: u.name, dmg: Math.max(1, Math.round(u.maxHp * 0.04)), crit: false, skill: '독', fx: 'hex', hpAfter: Math.max(0, u.hp), maxHp: u.maxHp, side: u.side });
      if (u.hp <= 0) downUnit(B, u, events, B.round);
    }
  }
  const order = all.filter(function (u) { return u.alive && !u.retreated; }).sort(function (a, b) {
    const sa = a.spd * scale(a, 'spd'), sb = b.spd * scale(b, 'spd');
    if (sb !== sa) return sb - sa;
    return a.uid < b.uid ? -1 : 1;
  });
  let t = B.round;
  for (let i = 0; i < order.length; i++) {
    const u = order[i];
    if (!u.alive || u.retreated) continue;
    let guard = 0;
    while (u.ap > 0 && guard < 5) {
      guard++;
      const foes = u.side === 'ally' ? B.enemies : B.allies;
      const friends = u.side === 'ally' ? B.allies : B.enemies;
      if (!living(foes, null).length || !living(friends, null).length) break;
      const picked = pickSkill(B, u, foes, friends);
      if (!picked) { u.ap = 0; break; }
      t += 0.5;
      executeSkill(B, u, picked, events, t);
    }
  }
  // 라운드 종료 PP — 사제 응급 치유
  for (let i = 0; i < B.allies.length; i++) {
    const a = B.allies[i];
    if (a.alive && !a.retreated && a.ppKind === 'pp_mend') {
      const hurt = living(B.allies, null).slice().sort(function (x, y) { return (x.hp / x.maxHp) - (y.hp / y.maxHp); })[0];
      if (hurt && hurt.hp < hurt.maxHp) {
        const amt = Math.round(hurt.maxHp * 0.06);
        hurt.hp = Math.min(hurt.maxHp, hurt.hp + amt);
        events.push({ t: t + 0.3, kind: 'heal', actorId: a.uid, targetId: hurt.uid, actor: a.name, target: hurt.name, heal: amt, skill: '응급 치유', hpAfter: hurt.hp, maxHp: hurt.maxHp, side: hurt.side });
      }
    }
  }
  B.log.push({ round: B.round, events: events });
  // 승패
  const allyLeft = living(B.allies, null).length;
  const enemyLeft = living(B.enemies, null).length;
  if (!enemyLeft) { finish(B, true, '적 부대를 무너뜨렸습니다.'); events.push({ t: t + 1, kind: 'end', result: { win: true, text: B.reasonText } }); }
  else if (!allyLeft) { finish(B, false, '부대가 전멸했습니다.'); events.push({ t: t + 1, kind: 'end', result: { win: false, text: B.reasonText } }); }
  return events;
}

function finish(B, win, text) {
  B.done = true;
  B.win = win;
  B.reasonText = text;
}

export function runClashToEnd(B) {
  let guard = 0;
  while (!B.done && guard < 20) { stepClash(B); guard++; }
  return B;
}

// 전투 결과 — 부상/후퇴/사망 3단 판정
export function resolveClash(B, regime, law) {
  const rule = failureRule(regime, law);
  const out = { win: B.win, reason: B.reasonText, allies: [], deaths: [], injuries: [], retreated: [], enemiesDown: 0 };
  for (let i = 0; i < B.enemies.length; i++) if (!B.enemies[i].alive || B.enemies[i].retreated) out.enemiesDown++;
  for (let i = 0; i < B.allies.length; i++) {
    const a = B.allies[i];
    const rec = { id: a.id, name: a.name, hp: Math.max(0, a.hp), maxHp: a.maxHp, downed: a.downed, retreated: a.retreated, dealt: a.dealt, healed: a.healed, death: false, injury: false };
    if (a.downed && !a.alive) {
      const r = rng(B.seed, 'death' + B.round + a.uid)();
      if (!B.retreatOrder && r < rule.death) { rec.death = true; out.deaths.push(rec); }
      else { rec.injury = true; out.injuries.push(rec); }
    } else if (a.retreated) {
      rec.injury = true;
      out.retreated.push(rec);
      out.injuries.push(rec);
    }
    out.allies.push(rec);
  }
  out.text = out.deaths.length ? iGa(out.deaths[0].name) + ' 돌아오지 못했습니다.' : out.injuries.length ? '부상자는 있지만 모두 살아 돌아왔습니다.' : '전원 무사합니다.';
  return out;
}

// 간섭
export function intervene(B, kind) {
  if (B.done) return null;
  if (kind === 'supply') {
    const hurt = living(B.allies, null).slice().sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); })[0];
    if (!hurt) return null;
    const amt = Math.round(hurt.maxHp * 0.25);
    hurt.hp = Math.min(hurt.maxHp, hurt.hp + amt);
    return { text: hurt.name + '에게 보급 — HP +' + amt, kind: 'heal', target: hurt.uid, amount: amt, hpAfter: hurt.hp };
  }
  if (kind === 'cheer') {
    for (let i = 0; i < B.allies.length; i++) if (B.allies[i].alive) B.allies[i].buffs.atk = Math.min(0.5, B.allies[i].buffs.atk + 0.15);
    return { text: '사기 진작 — 아군 공격 +15%', kind: 'buff' };
  }
  if (kind === 'rally') {
    for (let i = 0; i < B.allies.length; i++) {
      const a = B.allies[i];
      if (a.retreated) { a.retreated = false; a.hp = Math.max(1, Math.round(a.maxHp * 0.15)); }
    }
    return { text: '집결 — 물러난 자들이 다시 섰습니다', kind: 'buff' };
  }
  if (kind === 'retreat') {
    B.done = true; B.win = false; B.retreatOrder = true; B.reasonText = '마스터가 부대를 불러들였습니다.';
    return { text: '강제 후퇴 — 사망 없이 이탈합니다', kind: 'retreat' };
  }
  return null;
}
