// 영웅 목록·편성·상세.
import { JOBS, JOB_LIST, FAMILY_NAME } from '../data/jobs.js';
import { TALENT, STAR_CAP, ASCEND_COST, TEREHEN } from '../data/balance.js';
import { ITEMS } from '../data/items.js';
import { heroStats, statCap, bpOf, jobFit } from '../engine/calc.js';
import { SKILLS } from '../data/skills.js';
import { TRAITS } from '../data/traits.js';
import { esc, fmt, openSheet, closeSheet, toast, artBg, stars } from './dom.js';

export function renderHeroes(app, root) {
  const G = app.G;
  const screen = document.createElement('div');
  screen.className = 'screen paged';
  const list = G.order.map(function (id) { return G.heroes[id]; }).filter(Boolean);
  list.sort(function (a, b) { return (b.starNow - a.starNow) || (b.level - a.level); });
  screen.innerHTML =
    '<div class="row between" style="margin-bottom:6px"><div><h1 style="font-size:15px">영웅</h1>' +
      '<div class="tiny muted">' + list.length + '명 · 태생은 출발선, 재능은 감정으로 확인합니다. ?는 아직 감정 전.</div></div>' +
      '<button class="btn sm" data-a="go:party">편성</button></div>' +
    '<div class="grid h">' + list.map(hcard).join('') + '</div>' +
    '<div class="help" style="margin-top:8px">재능은 감정 전까지 ?로 남습니다. ★1이라도 S 재능이면 ★5를 끝까지 앞설 수 있습니다.</div>';
  root.appendChild(screen);
  screen.querySelectorAll('[data-hero]').forEach(function (b) {
    b.onclick = function () { openHero(app, b.getAttribute('data-hero')); };
  });
  screen.querySelector('[data-a="go:party"]').onclick = function () { app.go('party'); };
}

function shownTalent(h) { return h.talentKnown ? (h.fakeGrade || h.talent) : '?'; }

const STAT_ICON = {
  bp: '<svg viewBox="0 0 24 24"><path d="M6 3v18M6 4h11l-2.5 3.5L17 11H6"/></svg>',
  hp: '<svg viewBox="0 0 24 24"><path d="M12 20S4 14.5 4 9.2A4.2 4.2 0 0112 6a4.2 4.2 0 018 3.2C20 14.5 12 20 12 20z"/></svg>',
  atk: '<svg viewBox="0 0 24 24"><path d="M4 20l3-3M7 17L18 6l2-2v4L9 19z"/><path d="M6 15l3 3"/></svg>',
  def: '<svg viewBox="0 0 24 24"><path d="M12 3l7 2.5V12c0 4.4-3 7.4-7 9-4-1.6-7-4.6-7-9V5.5z"/></svg>',
  mag: '<svg viewBox="0 0 24 24"><path d="M12 2l2.4 6.4L21 11l-6.6 2.6L12 20l-2.4-6.4L3 11l6.6-2.6z"/></svg>',
  spd: '<svg viewBox="0 0 24 24"><path d="M4 18h9M4 14h13M6 10h12"/><path d="M15 5l4 4-4 4"/></svg>'
};

function hcard(h) {
  return '<button class="hcard" data-hero="' + h.id + '">' +
    '<div class="art" style="' + artBg(h.art) + ';background-size:cover;background-position:center 14%"></div>' +
    '<div class="shade"></div>' +
    '<span class="st">' + stars(h.starNow) + '</span>' +
    '<span class="tal ' + (h.talentKnown ? (shownTalent(h) === 'EX' ? 'ex' : (shownTalent(h) === 'S' || shownTalent(h) === 'A') ? 's' : '') : '') + '">' + shownTalent(h) + '</span>' +
    '<span class="nm">' + esc(h.name) + '</span>' +
    '<span class="lv">Lv ' + h.level + '</span>' +
    '</button>';
}

export function renderParty(app, root) {
  const G = app.G;
  const p = G.parties[G.activeParty];
  const screen = document.createElement('div');
  screen.className = 'screen';
  screen.innerHTML = '<div class="paged" style="display:flex;flex-direction:column;gap:6px">' +
    '<div class="row between"><div><h1 style="font-size:15px">편성</h1><div class="tiny muted">슬롯을 누른 다음 영웅을 고르면 됩니다. (전열 3 · 후열 3)</div></div>' +
      '<div class="row"><span class="pill">부대장 ' + esc(leaderName(G)) + '</span><span class="pill">' + p.slots.length + '/6</span><button class="btn sm primary" data-go="tower">출격</button></div></div>' +
    '<div class="party-wrap">' +
      '<div class="party-board"><div class="party-rows">' +
        '<div class="prow"><span class="rlabel">전열</span>' + slotHtml(app, 'front', 0) + slotHtml(app, 'front', 1) + slotHtml(app, 'front', 2) + '</div>' +
        '<div class="prow"><span class="rlabel">후열</span>' + slotHtml(app, 'back', 0) + slotHtml(app, 'back', 1) + slotHtml(app, 'back', 2) + '</div>' +
      '</div></div>' +
      '<div class="pick-list">' + G.order.map(function (id) { return G.heroes[id]; }).filter(Boolean).map(function (h) {
        const st = heroStats(G, h, {});
        return '<button class="hcard" style="height:78px" data-pick="' + h.id + '">' +
          '<div class="art" style="' + artBg(h.art) + ';background-size:cover;background-position:center 12%"></div><div class="shade"></div>' +
          '<span class="st">' + stars(h.starNow) + '</span><span class="nm">' + esc(h.name) + '</span><span class="lv">' + st.jobName + '</span></button>';
      }).join('') + '</div>' +
    '</div></div>';
  root.appendChild(screen);
  screen.querySelectorAll('[data-slot]').forEach(function (b) {
    b.onclick = function () {
      const raw = b.getAttribute('data-slot');
      const rowOf = b.getAttribute('data-row');
      if (raw === 'new') {
        app.partySel = 'new';
        app.partyRowPick = rowOf;
        toast(rowOf === 'front' ? '전열에 넣을 영웅을 골라 주세요.' : '후열에 넣을 영웅을 골라 주세요.');
        return;
      }
      const k = Number(raw);
      app.partySel = app.partySel === k ? null : k;
      app.refresh();
    };
  });
  screen.querySelectorAll('[data-remove]').forEach(function (b) {
    b.onclick = function (e) {
      e.stopPropagation();
      const k = Number(b.getAttribute('data-remove'));
      const slots = p.slots.slice();
      slots.splice(k, 1);
      app.act({ type: 'SET_PARTY', slots: slots });
    };
  });
  screen.querySelectorAll('[data-lead]').forEach(function (b) {
    b.onclick = function (e) { e.stopPropagation(); app.act({ type: 'SET_LEADER', hero: b.getAttribute('data-lead') }); };
  });
  screen.querySelectorAll('[data-pick]').forEach(function (b) {
    b.onclick = function () {
      const id = b.getAttribute('data-pick');
      let slots = p.slots.slice();
      const exists = slots.findIndex(function (s) { return s.hero === id; });
      if (exists >= 0) { toast('이미 부대에 있습니다.'); return; }
      if (app.partySel === 'new') {
        if (slots.length >= 6) { toast('부대가 가득 찼습니다.'); return; }
        slots.push({ hero: id, row: app.partyRowPick || 'front' });
      } else if (app.partySel != null) {
        slots[app.partySel] = { hero: id, row: slots[app.partySel].row || app.partyRowPick || 'front' };
      } else if (slots.length < 6) {
        const h = G.heroes[id];
        const job = JOBS[h.job.id];
        slots.push({ hero: id, row: job.row });
      } else { toast('부대가 가득 찼습니다. 슬롯을 먼저 골라 주세요.'); return; }
      app.partySel = null;
      app.act({ type: 'SET_PARTY', slots: slots });
    };
  });
  const go = screen.querySelector('[data-go="tower"]');
  if (go) go.onclick = function () { openTowerFrom(app); };
}

function leaderName(G) {
  const p = G.parties[G.activeParty];
  return p.leader && G.heroes[p.leader] ? G.heroes[p.leader].name : '없음';
}

function slotHtml(app, row, idx) {
  const G = app.G;
  const p = G.parties[G.activeParty];
  const order = p.slots.map(function (s, i) { return { s: s, i: i }; }).filter(function (o) { return o.s.row === row; });
  const o = order[idx];
  if (!o) {
    return '<button class="pslot" data-slot="new" data-row="' + row + '"><span class="empty">+ ' + (row === 'front' ? '전열' : '후열') + '</span></button>';
  }
  const h = G.heroes[o.s.hero];
  if (!h) return '<div class="pslot"></div>';
  const st = heroStats(G, h, {});
  return '<button class="pslot filled' + (app.partySel === o.i ? ' sel' : '') + '" data-slot="' + o.i + '" data-row="' + row + '">' +
    '<div class="art" style="' + artBg(h.art) + ';background-size:cover;background-position:center 12%"></div><div class="shade"></div>' +
    '<span class="nm">' + esc(h.name) + ' <span class="tiny gold">' + st.jobName + '</span></span>' +
    '<span class="x2" data-remove="' + o.i + '">×</span>' +
    (app.G.parties[app.G.activeParty].leader === h.id ? '<span class="tag g" style="position:absolute;left:3px;top:3px;font-size:8px">부대장</span>' : '') +
    '</button>';
}

export function openHero(app, id) {
  const G = app.G;
  const h = G.heroes[id];
  if (!h) return;
  const st = heroStats(G, h, {});
  const t = TALENT[h.talent] || TALENT.B;
  const cap = statCap(h.starNow);
  const aptHtml = Object.keys(h.apt).map(function (k) {
    return '<span class="tag ' + (h.apt[k] >= 3 ? 'g' : '') + '">' + FAMILY_NAME[k] + ' ' + h.apt[k] + (h.latentKnown && h.latentApt === k ? '+α' : '') + '</span>';
  }).join('');
  const jobHtml = JOB_LIST.map(function (jid) {
    const j = JOBS[jid];
    const fit = jobFit(h, jid);
    return '<button class="jobbtn' + (h.job.id === jid ? ' on' : '') + '" data-job="' + jid + '">' + j.name + ' <small>' + Math.round(fit * 100) + '%</small></button>';
  }).join('');
  const mem = (h.mind || []).slice().reverse().slice(0, 6).map(function (m) {
    return '<div class="journal-entry">' + esc(m.text || m.kind) + '</div>';
  }).join('');
  const body =
    '<div class="row" style="gap:10px;align-items:flex-start">' +
      '<div style="width:110px;height:148px;border-radius:10px;overflow:hidden;position:relative;flex:0 0 110px;border:1px solid rgba(217,188,130,.35)">' +
        '<div style="position:absolute;inset:0;' + artBg(h.art) + ';background-size:cover;background-position:center 12%"></div></div>' +
      '<div class="grow">' +
        '<div class="row between"><div><b style="font-size:17px">' + esc(h.name) + '</b> <span class="stars" style="font-size:11px">' + stars(h.starNow) + '</span></div>' +
          '<span class="tag ' + (h.talentKnown ? (shownTalent(h) === 'EX' ? 'r' : (shownTalent(h) === 'S' || shownTalent(h) === 'A') ? 'g' : '') : '') + '">재능 ' + (h.talentKnown ? shownTalent(h) + ' · ' + (TALENT[shownTalent(h)] || t).name : '?') + '</span></div>' +
        '<div class="small muted">' + esc(st.jobName) + ' · ' + esc(h.title || '이름 없는 자') + ' · ' + (h.status === 'injured' ? '<span class="danger">부상</span>' : h.status === 'tainted' ? '<span class="danger">오염</span>' : '정상') + '</div>' +
        '<div class="statgrid" style="margin-top:5px">' +
          '<div class="s"><i>' + STAT_ICON.bp + '</i>전투력<b>' + st.bp + '</b></div><div class="s"><i>' + STAT_ICON.hp + '</i>HP<b>' + st.hp + '</b></div><div class="s"><i>' + STAT_ICON.atk + '</i>공격<b>' + st.atk + '</b></div>' +
          '<div class="s"><i>' + STAT_ICON.def + '</i>방어<b>' + st.def + '</b></div><div class="s"><i>' + STAT_ICON.mag + '</i>마법<b>' + st.mag + '</b></div><div class="s"><i>' + STAT_ICON.spd + '</i>속도<b>' + st.spd + '</b></div>' +
        '</div>' +
        '<div class="tiny muted" style="margin-top:4px">Lv ' + h.level + '/' + cap + ' · 적합도 ' + Math.round(st.fit * 100) + '% · 신뢰 ' + h.trust + ' · 공포 ' + h.fear + ' · 투지 ' + h.resolve + ' · 오염 ' + (h.contamination || 0) + '</div>' +
        '<div style="margin-top:4px">' + aptHtml + '</div>' +
        '<div class="help" style="margin-top:3px">특성: ' + (st.traits.length ? st.traits.map(function (x) { return TRAITS[x] ? TRAITS[x].name : x.replace('t_', ''); }).join(', ') : '없음') + ' · 전투 ' + (h.battles || 0) + '회</div>' +
        ((st.synthBonus && (st.synthBonus.atk || st.synthBonus.def || st.synthBonus.hp))
          ? '<div class="tiny gold">합성 보정: 공 +' + Math.round(st.synthBonus.atk * 100) + '% · 방 +' + Math.round(st.synthBonus.def * 100) + '% · HP +' + Math.round(st.synthBonus.hp * 100) + '%</div>' : '') +
        '<div class="row" style="margin-top:6px;flex-wrap:wrap"><button class="btn sm" data-gift="1">가방에서 건네기</button>' +
        '<button class="btn sm" data-promote="1">승급 의식</button>' +
        (h.talentKnown ? '' : '<button class="btn sm" data-ap="1">적성 감정</button>') + '</div>' +
      '</div></div>' +
    '<h3>스킬</h3><div class="help">' + (st.skills.length ? st.skills.map(function (sid) { const sk = SKILLS[sid]; return sk ? '<span class="tag g">' + esc(sk.name) + '</span> ' + esc(sk.desc) : ''; }).join('<br>') : '없음') + '</div>' +
    '<div class="tiny muted" style="margin-top:2px">장비: ' + (h.gear && h.gear.weapon && ITEMS[h.gear.weapon] ? esc(ITEMS[h.gear.weapon].name) : '없음') + '</div>' +
    '<h3>보직 · 전직</h3><div class="jobrow">' + jobHtml + '</div>' +
    '<div class="help" style="margin-top:3px">전직은 무료지만 3전투 동안 숙련도가 20% 떨어집니다. 적성에 맞지 않는 보직은 성능 60%. 전투 중에는 바꿀 수 없습니다.</div>' +
    '<h3>기억</h3>' + (mem || '<div class="empty-note">아직 남은 기억이 없습니다.</div>') +
    '<h3>재생석을 보여주기</h3><div class="help">가방에서 재생석을 골라 이 영웅에게 직접 보여줄 수 있습니다. 같은 기록도 누구에게 보여주느냐에 따라 약이 되기도, 독이 되기도 합니다.</div>';
  openSheet({
    title: h.name, sub: stars(h.starNow) + ' · Lv ' + h.level + ' · ' + (h.status === 'dead' ? '사망' : st.jobName),
    body: body,
    onMount: function (ov) {
      ov.querySelectorAll('[data-job]').forEach(function (b) { b.onclick = function () { app.act({ type: 'JOB', hero: h.id, job: b.getAttribute('data-job') }); openHero(app, h.id); }; });
      ov.querySelector('[data-gift]').onclick = function () { closeSheet(); app.openBag(); };
      ov.querySelector('[data-promote]').onclick = function () { app.act({ type: 'PROMOTE', hero: h.id }); openHero(app, h.id); };
      const ap = ov.querySelector('[data-ap]');
      if (ap) ap.onclick = function () { app.act({ type: 'APPRAISE', hero: h.id }); };
    }
  });
}

function openTowerFrom(app) {
  app.go('hub');
  setTimeout(function () { app.openFacility('tower'); }, 30);
}
