import { esc, fmt } from '../dom.js';
import { HERO_BY_ID, PERSONA_NAME, ORIGIN_NAME, HORN_NAME, ELEMENT_NAME } from '../../data/heroes.js';
import { JOBS } from '../../data/jobs.js';
import { SKILLS } from '../../data/skills.js';
import { STAR_NAME, STAR_CAP, ASCEND_COST, FUSION } from '../../data/balance.js';
import { heroStats, heroCP, expToNext } from '../../engine/calc.js';
import { canAscend, fusionPreview } from '../../engine/roster.js';
import { isOpen } from '../../engine/progression.js';
import { TRAITS, TRAIT_STEPS, TRAIT_MAX } from '../../data/traits.js';

export function heroSheet(app, id) {
  const G = app.G;
  const h = G.heroes[id];
  if (!h) return;
  const def = HERO_BY_ID[id];
  const job = JOBS[h.job];
  const s = heroStats(G, h, { synergy: 0, food: 0 });
  const cap = STAR_CAP[h.starNow];
  const asc = canAscend(G, h);
  const inParty = G.progress.parties[G.progress.partyActive || 0].indexOf(id) >= 0;
  let html = '<div class="row" style="gap:10px;align-items:flex-start">';
  html += '<img class="portrait lg" src="assets/chars/' + esc(def.art) + '.webp" alt="">';
  html += '<div class="grow"><div class="tiny" style="color:var(--amber)">' + '★'.repeat(h.starNow) + (h.starNow < 5 ? '☆'.repeat(5 - h.starNow) : '') + '</div>';
  html += '<h1 style="margin:0">' + esc(h.name) + '</h1>';
  html += '<div class="small muted">' + (def.title ? '「' + esc(def.title) + '」 · ' : '') + esc(job.name) + ' · ' + ELEMENT_NAME[h.element] + ' · ' + esc(ORIGIN_NAME[h.origin]) + '</div>';
  html += '<div class="tiny muted">' + esc(HORN_NAME[h.horn]) + (h.hornCut ? ' (오른뿔 잘림)' : '') + ' · ' + h.persona.map(function (p) { return PERSONA_NAME[p]; }).join('·') + '</div>';
  if (def.look) html += '<div class="tiny" style="color:var(--elf)">' + esc(def.look) + ' · 베타 이미지는 임시' + '</div>';
  html += '</div></div>';

  html += '<div class="card tight" style="margin-top:10px"><div class="row between"><span class="small">Lv ' + h.level + ' / ' + cap + '</span><span class="small muted">CP ' + fmt(heroCP(G, h)) + '</span></div>';
  html += '<div class="bar" style="margin:5px 0 8px"><i style="width:' + Math.round(h.exp / Math.max(1, expToNext(h.level)) * 100) + '%"></i></div>';
  html += '<div class="row tiny muted" style="gap:10px"><span>HP ' + s.hp + '</span><span>ATK ' + s.atk + '</span><span>DEF ' + s.def + '</span><span>MAG ' + s.mag + '</span><span>RES ' + s.res + '</span><span>SPD ' + s.spd + '</span></div></div>';

  html += '<div class="card tight"><h3 style="margin:0 0 5px">스킬</h3>';
  if (!h.skillIds || h.skillIds.length === 0) html += '<div class="small muted">전투 스킬 없음 — 성역에서 일합니다.</div>';
  for (let i = 0; i < (h.skillIds || []).length; i++) {
    const sk = SKILLS[h.skillIds[i]];
    if (!sk) continue;
    html += '<div class="item"><span class="pill">' + esc(sk.name) + '</span><span class="small muted grow">' + skillDesc(sk) + '</span></div>';
  }
  html += '</div>';

  html += '<div class="card tight"><div class="small muted">피로 ' + Math.round(h.fatigue) + ' · 사기 ' + Math.round(h.morale) + ' · 신뢰 ' + Math.round(h.trust) + ' · 잠재력 +' + Math.round(h.potential * 100) + '%</div></div>';

  const tids = Object.keys(h.traits || {});
  const nextStep = TRAIT_STEPS[Math.min(TRAIT_STEPS.length - 1, tids.length)];
  html += '<div class="card tight"><div class="row between"><h3 style="margin:0">특성</h3><span class="tiny muted">전투 경험 ' + (h.combatExp || 0) + (tids.length < TRAIT_MAX ? ' / ' + nextStep : '') + '</span></div>';
  if (tids.length === 0) html += '<div class="small muted" style="margin-top:4px">전투와 자율 대련으로 깨어납니다.</div>';
  for (let i = 0; i < tids.length; i++) {
    const t = TRAITS[tids[i]];
    if (!t) continue;
    html += '<div class="item"><span class="pill" style="color:var(--spirit)">' + t.icon + ' ' + esc(t.name) + '</span><div class="grow"><div class="sub">' + esc(t.desc) + '</div></div></div>';
  }
  if (tids.length < TRAIT_MAX) {
    const prev = tids.length === 0 ? 0 : TRAIT_STEPS[tids.length - 1];
    const pct = Math.max(0, Math.min(100, Math.round(((h.combatExp || 0) - prev) / Math.max(1, nextStep - prev) * 100)));
    html += '<div class="bar" style="margin-top:7px"><i style="width:' + pct + '%;background:linear-gradient(90deg,#4FAE86,#7FD6C4)"></i></div>';
  }
  html += '</div>';

  html += '<div class="row" style="gap:6px;margin-top:8px">';
  html += '<button class="btn ' + (inParty ? 'danger' : 'primary') + ' grow" id="hParty">' + (inParty ? '파티에서 빼기' : '파티에 넣기') + '</button>';
  html += '<button class="btn grow" id="hGift">선물 (200골드)</button>';
  html += '</div>';

  if (isOpen(G, 'modal.ascend')) {
    html += '<div class="card tight" style="margin-top:8px"><div class="row between"><div><div class="small">승급 ' + STAR_NAME[h.starNow] + ' → ' + STAR_NAME[h.starNow + 1] + '</div><div class="tiny muted">' + (asc.ok ? '가능 — ' + asc.cost.stone + ' 속성석 · ' + fmt(asc.cost.gold) + '골드' : asc.why) + '</div></div>' +
      '<button class="btn sm ' + (asc.ok ? 'amber' : '') + '" id="hAscend" ' + (asc.ok ? '' : 'disabled') + '>승급</button></div></div>';
  }
  if (isOpen(G, 'modal.fusion')) {
    html += '<button class="btn wide" id="hFuse" style="margin-top:8px">합성…</button>';
  }
  html += '<button class="btn ghost wide close" id="hClose">닫기</button>';

  const sheet = app.open(html);
  sheet.querySelector('#hClose').onclick = function () { app.close(); };
  const pb = sheet.querySelector('#hParty');
  if (pb) pb.onclick = function () {
    if (inParty) app.act({ type: 'PARTY_REMOVE', id: id });
    else app.act({ type: 'PARTY_ASSIGN', id: id });
    app.refresh(); app.close();
  };
  sheet.querySelector('#hGift').onclick = function () { app.act({ type: 'HERO_GIFT', id: id, amount: 200 }); };
  const ab = sheet.querySelector('#hAscend');
  if (ab) ab.onclick = function () { const e = app.act({ type: 'HERO_ASCEND', id: id }); app.close(); };
  const fb = sheet.querySelector('#hFuse');
  if (fb) fb.onclick = function () { fusionSheet(app, id); };
}

export function fusionSheet(app, targetId) {
  const G = app.G;
  const t = G.heroes[targetId];
  if (!t) return;
  const mats = G.order.filter(function (id) {
    const m = G.heroes[id];
    return id !== targetId && m && m.starNow <= t.starNow && m.starNow < 6;
  });
  let picked = [];
  function render() {
    const p = fusionPreview(G, targetId, picked);
    let html = '<h2>합성 — ' + esc(t.name) + '</h2>';
    html += '<div class="small" style="color:var(--danger);margin:4px 0 8px">재료 영웅은 영구히 사라집니다. 되돌릴 수 없습니다.</div>';
    html += '<div class="list" style="max-height:34vh;overflow:auto">';
    for (let i = 0; i < mats.length; i++) {
      const m = G.heroes[mats[i]];
      const def = HERO_BY_ID[mats[i]];
      if (!m) continue;
      const on = picked.indexOf(mats[i]) >= 0;
      html += '<label class="item" style="cursor:pointer"><input type="checkbox" data-m="' + mats[i] + '" ' + (on ? 'checked' : '') + ' style="width:20px;height:20px">' +
        '<img class="thumb" src="assets/chars/' + esc(def.art) + '.webp" alt="">' +
        '<div class="grow"><div class="nm">' + esc(m.name) + ' <span class="tiny" style="color:var(--amber)">' + STAR_NAME[m.starNow] + '</span></div><div class="sub">Lv' + m.level + ' · ' + esc(JOBS[m.job].name) + '</div></div></label>';
    }
    html += '</div>';
    html += '<div class="card tight" style="margin-top:8px">';
    if (p.ok) {
      html += '<div class="small">EXP +' + p.exp + ' · 잠재력 +' + Math.round(p.potential * 100) + '% · 골드 ' + fmt(p.gold) + '</div>';
      html += '<div class="tiny" style="color:var(--danger);margin-top:4px">재료 ' + p.materials.length + '명(' + p.materials.map(esc).join(', ') + ')이 사라집니다. 파티 사기 −' + FUSION.partyMoraleCost + '.</div>';
    } else html += '<div class="small muted">' + esc(p.why || '재료를 고르세요') + '</div>';
    html += '</div>';
    html += '<div class="small muted">확인하려면 아래에 <b>합성</b>이라고 입력하세요.</div>';
    html += '<input id="fType" placeholder="합성" style="width:100%;margin:6px 0;padding:11px;border-radius:10px;background:var(--bg2);border:1px solid var(--line);color:var(--text);font-size:15px">';
    html += '<div class="row"><button class="btn ghost grow" id="fCancel">취소</button><button class="btn danger grow" id="fGo" disabled>합성</button></div>';
    const sheet = app.open(html);
    sheet.querySelector('#fCancel').onclick = function () { app.close(); };
    const input = sheet.querySelector('#fType');
    const go = sheet.querySelector('#fGo');
    input.oninput = function () { go.disabled = !(p.ok && input.value.trim() === '합성'); };
    const cbs = sheet.querySelectorAll('[data-m]');
    for (let i = 0; i < cbs.length; i++) {
      cbs[i].onchange = function () {
        const id = cbs[i].getAttribute('data-m');
        const k = picked.indexOf(id);
        if (k >= 0) picked.splice(k, 1); else if (picked.length < 4) picked.push(id);
        render();
      };
    }
    go.onclick = function () {
      const r = app.act({ type: 'HERO_FUSE', target: targetId, mats: picked });
      app.close();
      app.refresh();
    };
  }
  render();
}

export function pickPartyHero(app) {
  const G = app.G;
  const party = G.progress.parties[G.progress.partyActive || 0];
  const ids = G.order.filter(function (id) {
    const h = G.heroes[id];
    const job = JOBS[h.job];
    return h.status === 'alive' && job && job.combat;
  });
  let html = '<h2>파티 편성</h2><div class="small muted" style="margin-bottom:8px">비전투직은 출전할 수 없습니다. 5명까지.</div><div class="list">';
  if (ids.length === 0) html += '<div class="empty">전투직이 없습니다. 소환해 주세요.</div>';
  for (let i = 0; i < ids.length; i++) {
    const h = G.heroes[ids[i]];
    const def = HERO_BY_ID[ids[i]];
    const on = party.indexOf(ids[i]) >= 0;
    html += '<button class="item" data-add="' + ids[i] + '" style="width:100%;text-align:left;background:' + (on ? 'rgba(76,111,255,0.10)' : 'transparent') + '">' +
      '<img class="thumb" src="assets/chars/' + esc(def.art) + '.webp" alt="">' +
      '<div class="grow"><div class="nm">' + esc(h.name) + ' ' + (on ? '<span class="chip">편성됨</span>' : '') + '</div><div class="sub">' + '★'.repeat(h.starNow) + ' Lv' + h.level + ' · ' + esc(JOBS[h.job].name) + ' · CP ' + fmt(heroCP(G, h)) + '</div></div></button>';
  }
  html += '</div><button class="btn ghost wide close" id="pClose">닫기</button>';
  const sheet = app.open(html);
  sheet.querySelector('#pClose').onclick = function () { app.close(); };
  sheet.onclick = function (e) {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const id = b.getAttribute('data-add');
    const idx = party.indexOf(id);
    if (idx >= 0) app.act({ type: 'PARTY_REMOVE', id: id });
    else app.act({ type: 'PARTY_ASSIGN', id: id });
    app.close();
    app.refresh();
  };
}

function skillDesc(sk) {
  if (sk.kind === 'heal') return '아군 회복 · 마법 ×' + sk.coef;
  if (sk.kind === 'shield') return '보호막 · ' + Math.round(sk.coef * 100) + '%';
  if (sk.kind === 'taunt') return '도발 · 적의 표적을 끈다';
  if (sk.kind === 'buff') return '파티 공격 +20%, 10초';
  if (sk.kind === 'revive') return '전투당 1회 부활';
  if (sk.kind === 'passive') return '패시브 · 방어 +' + Math.round(sk.coef * 100) + '%';
  return (sk.target === 'area' ? '광역 ' : sk.target === 'spread' ? '연쇄 ' : '') + '피해 ×' + sk.coef;
}
