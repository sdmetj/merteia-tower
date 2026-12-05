// 세로 전장 렌더 — 2×3 대치. 관전하는 SRPG. 상태는 읽기만 한다.
import { heroChibi, heroPortrait, monImage, ready } from './sprites.js';
import { C, EL } from './palette.js';
import { hash32 } from '../engine/prng.js';

const view = { key: '', bg: null, w: 0, h: 0, dpr: 1, pos: {}, lastHp: {}, hitFlash: {}, seen: {}, wave: 0, waveAt: 0 };

function ensure(S, w, h, dpr) {
  const key = S.seed + ':' + S.floor + ':' + Math.round(w) + 'x' + Math.round(h) + '@' + dpr;
  if (view.key === key && view.bg) return;
  view.key = key;
  view.w = w; view.h = h; view.dpr = dpr;
  const c = view.bg || document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawField(g, S, w, h);
  view.bg = c;
  view.pos = {};
  view.lastHp = {};
}

function drawField(ctx, S, w, h) {
  // 하늘 / 원경
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, '#0a1018');
  sky.addColorStop(0.55, '#111a26');
  sky.addColorStop(1, '#0c121a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 원경 폐허
  ctx.fillStyle = 'rgba(8,12,18,0.95)';
  for (let i = 0; i < 14; i++) {
    const x = (i / 14) * w + ((hash32(i, S.floor, 3, 5, 7) % 30) - 15);
    const hh = h * (0.05 + (hash32(i, 9, 11, 13, 17) % 100) / 900);
    const ww = w * (0.04 + (hash32(i, 19, 23, 29, 31) % 60) / 900);
    ctx.fillRect(x, h * 0.30 - hh, ww, hh + 4);
    if (i % 4 === 0) {
      ctx.fillStyle = 'rgba(217,188,130,0.25)';
      ctx.fillRect(x + ww * 0.4, h * 0.30 - hh * 0.6, 1.5, 1.5);
      ctx.fillStyle = 'rgba(8,12,18,0.95)';
    }
  }
  // 안개
  const fog = ctx.createLinearGradient(0, h * 0.22, 0, h * 0.5);
  fog.addColorStop(0, 'rgba(80,100,130,0)');
  fog.addColorStop(1, 'rgba(80,100,130,0.16)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, h * 0.22, w, h * 0.3);

  // 지면 — 원근이 있는 돌바닥
  const gy = h * 0.30;
  const grd = ctx.createLinearGradient(0, gy, 0, h);
  grd.addColorStop(0, '#1b232e');
  grd.addColorStop(0.45, '#151d27');
  grd.addColorStop(1, '#0b1118');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, gy);
  ctx.lineTo(w * 1.2, gy);
  ctx.lineTo(w * 1.45, h);
  ctx.lineTo(-w * 0.45, h);
  ctx.closePath();
  ctx.fill();

  // 원근 타일
  const rows = 14;
  for (let r = 0; r < rows; r++) {
    const t = r / rows;
    const y0 = gy + Math.pow(t, 1.6) * (h - gy);
    const y1 = gy + Math.pow((r + 1) / rows, 1.6) * (h - gy);
    const spread = 0.22 + t * 0.26;
    ctx.strokeStyle = 'rgba(120,140,170,0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * (0.5 - spread), y0);
    ctx.lineTo(w * (0.5 + spread), y0);
    ctx.stroke();
    const cols = 5;
    for (let c = 0; c < cols; c++) {
      const xx = w * 0.5 + (c - (cols - 1) / 2) * (w * spread * 2 / (cols - 1));
      ctx.beginPath();
      ctx.moveTo(xx, y0);
      ctx.lineTo(xx + (xx - w / 2) * 0.03, y1);
      ctx.stroke();
    }
    if (hash32(r, S.floor, 7, 11, 13) % 100 > 74) {
      ctx.fillStyle = 'rgba(90,108,132,0.10)';
      ctx.fillRect(w * (0.5 - spread * 0.7), y0, spread * w * 1.4, (y1 - y0) * 0.6);
    }
  }
  // 중앙 차선
  ctx.fillStyle = 'rgba(217,188,130,0.045)';
  ctx.beginPath();
  ctx.moveTo(w * 0.46, gy);
  ctx.lineTo(w * 0.54, gy);
  ctx.lineTo(w * 0.62, h);
  ctx.lineTo(w * 0.38, h);
  ctx.closePath();
  ctx.fill();

  // 양쪽 횃불 기둥
  const tops = [[0.07, 0.70], [0.93, 0.70], [0.02, 0.42], [0.98, 0.42]];
  for (let i = 0; i < tops.length; i++) {
    const x = tops[i][0] * w;
    const y = tops[i][1] * h;
    ctx.fillStyle = '#0b0f16';
    ctx.fillRect(x - 3, y - 46, 6, 50);
    const gl = ctx.createRadialGradient(x, y - 46, 1, x, y - 46, 34);
    gl.addColorStop(0, 'rgba(242,180,90,0.36)');
    gl.addColorStop(1, 'rgba(242,180,90,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(x, y - 46, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(250,190,110,0.85)';
    ctx.beginPath(); ctx.arc(x, y - 46, 3, 0, Math.PI * 2); ctx.fill();
  }

  // 바닥 자갈
  for (let i = 0; i < 60; i++) {
    const x = (hash32(i, 3, S.floor, 9, 11) % 1000) / 1000 * w;
    const y = gy + (hash32(i, 13, 17, 19, 23) % 1000) / 1000 * (h - gy);
    const a = 0.03 + (hash32(i, 29, 31, 37, 41) % 40) / 900;
    ctx.fillStyle = 'rgba(200,210,225,' + a.toFixed(3) + ')';
    ctx.fillRect(x, y, 1 + (i % 3), 1);
  }

  // 앞쪽 잔해·풀
  for (let i = 0; i < 16; i++) {
    const x = (hash32(i, 7, S.floor, 13, 17) % 1000) / 1000 * w;
    const y = h * (0.80 + (hash32(i, 19, 23, 29, 31) % 180) / 1000);
    const sz = 3 + (hash32(i, 37, 41, 43, 47) % 9);
    ctx.fillStyle = 'rgba(38,48,60,0.75)';
    ctx.beginPath();
    ctx.moveTo(x - sz, y);
    ctx.lineTo(x - sz * 0.4, y - sz * 0.7);
    ctx.lineTo(x + sz * 0.5, y - sz * 0.5);
    ctx.lineTo(x + sz, y);
    ctx.closePath();
    ctx.fill();
    if (i % 3 === 0) {
      ctx.strokeStyle = 'rgba(90,120,100,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y - sz * 1.6);
      ctx.stroke();
    }
  }
  const vg = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.2, w / 2, h * 0.55, h * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function unitPos(u, w, h) {
  if (u.isBoss) return { x: w * 0.5, y: h * 0.335, scale: 1.9 };
  const s = u.slot || 0;
  const col = [0.22, 0.5, 0.78][Math.min(2, s % 3)];
  const extra = Math.floor(s / 3) * 0.045;
  const sx = 3 + Math.min(2, s % 3);
  const dx = ((u.x || sx) - sx) * 0.035;
  if (u.side === 'ally') {
    const sy = u.row === 'back' ? 5 : 4;
    const y = (u.row === 'back' ? 0.80 : 0.66) - extra + ((u.y || sy) - sy) * 0.035;
    return { x: w * (col + dx), y: h * y, scale: u.row === 'back' ? 0.92 : 1 };
  }
  const sy = u.row === 'back' ? 1 : 2;
  const y = (u.row === 'back' ? 0.36 : 0.49) + extra + ((u.y || sy) - sy) * 0.035;
  return { x: w * (col + dx), y: h * y, scale: u.isBoss ? 1.7 : (u.row === 'back' ? 0.94 : 1) };
}

function bar(ctx, x, y, w, h, ratio, color, bg) {
  ctx.fillStyle = bg || 'rgba(0,0,0,0.62)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, Math.max(0, w * ratio), h);
}

export function renderBattle(ctx, S, now, w, h, dpr) {
  if (!S) return;
  dpr = dpr || Math.min(2, window.devicePixelRatio || 1);
  ensure(S, w, h, dpr);
  if (view.bg) ctx.drawImage(view.bg, 0, 0, w, h);

  const units = S.units.filter(function (u) { return u.alive || u.side === 'ally'; });
  const ordered = units.slice().sort(function (a, b) {
    const pa = unitPos(a, w, h);
    const pb = unitPos(b, w, h);
    return pa.y - pb.y || a.uid - b.uid;
  });

  // 위치 보간
  for (let i = 0; i < ordered.length; i++) {
    const u = ordered[i];
    const target = unitPos(u, w, h);
    if (!view.pos[u.uid]) view.pos[u.uid] = { x: target.x, y: target.y };
    const p = view.pos[u.uid];
    p.x += (target.x - p.x) * 0.18;
    p.y += (target.y - p.y) * 0.18;
  }

  // 대상 피격 플래시 시간 계산
  const acts = S.acts || [];
  const recent = [];
  for (let i = 0; i < acts.length; i++) {
    const age = (S.tick - acts[i].tick) * 100;
    if (age <= 900) recent.push({ a: acts[i], age: age });
  }

  // 발밑 링 + 유닛
  for (let i = 0; i < ordered.length; i++) {
    const u = ordered[i];
    const p0 = view.pos[u.uid];
    if (!p0) continue;
    if (!u.alive) continue;
    const lg = lungeFor(u, recent, S);
    const bob = Math.sin(now / 460 + u.uid * 1.7) * 1.1;
    const p = { x: p0.x + lg.x, y: p0.y + lg.y + bob };
    const isAlly = u.side === 'ally';
    const sc = (u.isBoss ? 1.7 : u.row === 'back' ? 0.9 : 1);
    const size = (isAlly ? 58 : u.isBoss ? 112 : 50) * (u.isBoss ? 1 : sc);
    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3, size * 0.34, size * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
    // 진영 링
    ctx.strokeStyle = isAlly ? 'rgba(110,150,232,0.35)' : 'rgba(228,87,76,0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3, size * 0.30, size * 0.09, 0, 0, Math.PI * 2);
    ctx.stroke();

    const img = isAlly ? heroChibi(u.art) : monImage(u.art);
    const flash = hitFlashFor(u, recent);
    ctx.save();
    if (flash) {
      ctx.filter = 'brightness(1.9) saturate(0.6)';
    }
    const iw = size;
    const ih = isAlly ? size * 1.18 : size;
    if (ready(img)) {
      ctx.drawImage(img, p.x - iw / 2, p.y - ih + 4, iw, ih);
    } else {
      ctx.fillStyle = isAlly ? '#4C6FFF' : '#9B6BE4';
      ctx.fillRect(p.x - iw * 0.25, p.y - ih * 0.8, iw * 0.5, ih * 0.8);
    }
    ctx.restore();

    // HP
    const hpW = u.isBoss ? 86 : (isAlly ? 44 : 38);
    const hpY = p.y - ih - (u.isBoss ? 10 : 2);
    bar(ctx, p.x, hpY, hpW, 3.4, Math.max(0, u.hp / u.maxHp), isAlly ? (u.hp / u.maxHp > 0.35 ? '#59C99A' : '#F2B441') : '#E4574C');
    if (u.shield > 0) {
      ctx.fillStyle = 'rgba(127,214,196,0.8)';
      ctx.fillRect(p.x - hpW / 2, hpY - 3, hpW * Math.min(1, u.shield / u.maxHp), 1.4);
    }
    // 이름 — 아군과 보스만. 잡몹은 HP 바로 읽는다.
    if (isAlly || u.isBoss) {
      ctx.font = (u.isBoss ? '700 11px' : '600 9.5px') + ' "Pretendard", -apple-system, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isAlly ? 'rgba(220,230,245,0.85)' : 'rgba(240,180,170,0.9)';
      const label = u.name + (u.isBoss && u.phase > 1 ? '  P' + u.phase : '');
      ctx.fillText(label, p.x, hpY - 5);
    }
  }

  // 타격 / 투사체 / 숫자
  for (let i = 0; i < recent.length; i++) {
    const it = recent[i];
    const a = it.a;
    if (!a.from || !a.to) continue;
    const from = view.pos[a.from];
    const to = view.pos[a.to];
    if (!from || !to) continue;
    const t = Math.min(1, it.age / 380);
    if (a.kind === 'hit') {
      const src = findUnit(S, a.from);
      const ranged = src && (src.role === 'ranged' || src.role === 'magic' || src.role === 'healer');
      if (t < 1) {
        if (ranged) {
          // 투사체
          const px = from.x + (to.x - from.x) * t;
          const py = from.y + (to.y - from.y) * t - 18;
          ctx.fillStyle = a.crit ? '#FFD98A' : '#E9EEF9';
          ctx.beginPath();
          ctx.arc(px, py, a.crit ? 3.4 : 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(235,240,255,0.30)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y - 18);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else {
          // 근접 — 대상 위 짧은 검기
          ctx.strokeStyle = a.crit ? 'rgba(255,210,130,0.95)' : 'rgba(235,240,255,0.65)';
          ctx.lineWidth = a.crit ? 3 : 2;
          ctx.beginPath();
          ctx.arc(to.x, to.y - 20, 16 + t * 6, -1.2, 0.7);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.beginPath();
          ctx.arc(to.x, to.y - 20, 22 + t * 8, -1.1, 0.6);
          ctx.stroke();
        }
      }
      if (a.v) {
        const alpha = it.age < 650 ? 1 : 1 - (it.age - 650) / 250;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = '800 ' + (a.crit ? 16 : 13) + 'px "Pretendard", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = a.crit ? '#FFD98A' : (a.to && isEnemyUid(S, a.to) ? '#FFE9E2' : '#FF9E95');
        ctx.fillText((a.crit ? 'CRIT ' : '') + '-' + a.v, to.x, to.y - 40 - it.age * 0.03);
        ctx.globalAlpha = 1;
      }
    } else if (a.kind === 'heal') {
      ctx.globalAlpha = Math.max(0, 1 - it.age / 700);
      ctx.fillStyle = '#7FD6C4';
      ctx.font = '700 13px "Pretendard", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+' + a.v, to.x, to.y - 38 - it.age * 0.03);
      ctx.strokeStyle = 'rgba(127,214,196,0.6)';
      ctx.beginPath();
      ctx.arc(to.x, to.y - 12, 12 + it.age * 0.02, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (a.kind === 'skill') {
      // 스킬 컷인
      if (it.age < 1100) drawCutIn(ctx, S, a, it.age, w, h, from);
    }
  }

  // 성문 / 사절
  if (S.gate) {
    const gx = w * 0.08;
    const gy2 = h * 0.62;
    ctx.fillStyle = '#1b2433';
    ctx.fillRect(gx - 14, gy2 - 48, 28, 48);
    ctx.fillStyle = S.gate.alive ? '#6E96E8' : '#E4574C';
    ctx.fillRect(gx - 16, gy2 - 52, 32, 3);
    ctx.fillStyle = 'rgba(110,150,232,0.7)';
    ctx.fillRect(gx - 16, gy2 - 52, 32 * Math.max(0, S.gate.hp / S.gate.maxHp), 3);
    ctx.fillStyle = '#C9D4E6';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('성문', gx, gy2 + 12);
  }
  if (S.npc && S.npc.alive) {
    const nx = w * (0.12 + (S.npc.x / 9) * 0.74);
    const ny = h * 0.66;
    ctx.fillStyle = '#F2E06B';
    ctx.beginPath(); ctx.arc(nx, ny - 14, 8, 0, Math.PI * 2); ctx.fill();
    bar(ctx, nx, ny - 2, 30, 3, Math.max(0, S.npc.hp / S.npc.maxHp), '#F2B441');
    ctx.fillStyle = '#EDE8DC';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('사절', nx, ny + 12);
  }

  // 진형 라벨
  ctx.font = '600 8px "Pretendard", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(217,188,130,0.34)';
  ctx.textAlign = 'left';
  ctx.fillText('적 후열', 6, h * 0.335 + 3);
  ctx.fillText('적 전열', 6, h * 0.49 + 3);
  ctx.fillText('아군 전열', 6, h * 0.66 + 3);
  ctx.fillText('아군 후열', 6, h * 0.80 + 3);

  // 웨이브 배너
  if (S.waveIndex !== view.wave) { view.wave = S.waveIndex; view.waveAt = now; }
  if (S.waveIndex > 0 && now - view.waveAt < 1500) {
    const a = Math.min(1, (1500 - (now - view.waveAt)) / 400);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(5,8,13,0.7)';
    ctx.fillRect(w * 0.25, h * 0.225, w * 0.5, 24);
    ctx.fillStyle = '#D9BC82';
    ctx.font = '800 12px "Pretendard", system-ui, sans-serif';
    ctx.fillText('WAVE ' + S.waveIndex, w * 0.5, h * 0.225 + 16);
    ctx.globalAlpha = 1;
  }

  // 관전 표시
  ctx.textAlign = 'right';
  ctx.font = '600 9px "Pretendard", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(217,188,130,0.55)';
  ctx.fillText('관전 중', w - 10, 16);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(127,214,196,0.55)';
  ctx.fillText('자율 전투', 10, 16);
}

function lungeFor(u, recent, S) {
  for (let i = recent.length - 1; i >= 0; i--) {
    const it = recent[i];
    if (it.a.from !== u.uid || (it.a.kind !== 'hit' && it.a.kind !== 'skill')) continue;
    const to = view.pos[it.a.to];
    const from = view.pos[u.uid];
    if (!to || !from) continue;
    const t = Math.max(0, Math.min(1, it.age / 220));
    const k = Math.sin(Math.PI * t) * 16;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    return { x: dx / d * k, y: dy / d * k * 0.6 };
  }
  return { x: 0, y: 0 };
}

function findUnit(S, uid) {
  for (let i = 0; i < S.units.length; i++) if (S.units[i].uid === uid) return S.units[i];
  return null;
}

function isEnemyUid(S, uid) {
  for (let i = 0; i < S.units.length; i++) if (S.units[i].uid === uid) return S.units[i].side !== 'ally';
  return false;
}

function hitFlashFor(u, recent) {
  for (let i = 0; i < recent.length; i++) {
    if (recent[i].a.to === u.uid && recent[i].a.kind === 'hit' && recent[i].age < 160) return true;
  }
  return false;
}

function drawCutIn(ctx, S, a, age, w, h, from) {
  const t = Math.min(1, age / 180);
  const alpha = age > 850 ? Math.max(0, 1 - (age - 850) / 250) : 1;
  const unit = (function () { for (let i = 0; i < S.units.length; i++) if (S.units[i].uid === a.from) return S.units[i]; return null; })();
  ctx.save();
  ctx.globalAlpha = alpha;
  const bh = 62;
  const y = h * 0.46 - bh / 2 + (1 - t) * 14;
  const grad = ctx.createLinearGradient(0, y, w, y + bh);
  grad.addColorStop(0, 'rgba(7,10,16,0)');
  grad.addColorStop(0.15, 'rgba(7,10,16,0.90)');
  grad.addColorStop(0.85, 'rgba(7,10,16,0.90)');
  grad.addColorStop(1, 'rgba(7,10,16,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y, w, bh);
  ctx.strokeStyle = 'rgba(217,188,130,0.55)';
  ctx.beginPath(); ctx.moveTo(w * 0.12, y + 6); ctx.lineTo(w * 0.88, y + 6); ctx.stroke();
  if (unit) {
    const img = heroPortrait(unit.art);
    const px = w * 0.5 - 92;
    if (ready(img)) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px + 26, y + bh / 2, 23, 0, Math.PI * 2);
      ctx.clip();
      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const s = Math.max(46 / iw, 46 / ih);
      ctx.drawImage(img, px + 26 - iw * s / 2, y + bh / 2 - ih * s / 2, iw * s, ih * s);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(217,188,130,0.8)';
    ctx.beginPath(); ctx.arc(px + 26, y + bh / 2, 23, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#EDE8DC';
    ctx.font = '800 14px "Pretendard", system-ui, sans-serif';
    ctx.fillText(a.skill || 'SKILL', px + 60, y + bh / 2 + 1);
    ctx.fillStyle = 'rgba(217,188,130,0.85)';
    ctx.font = '600 9px "Pretendard", system-ui, sans-serif';
    ctx.fillText(unit.name, px + 60, y + bh / 2 + 15);
  }
  ctx.restore();
}

export function resetBattleView() {
  view.key = '';
  view.bg = null;
  view.pos = {};
  view.lastHp = {};
}
