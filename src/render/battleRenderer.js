// 전장 렌더 — 상태를 읽기만 한다.
import { BATTLE_TILE, BATTLE_W, BATTLE_H, battleTileToPx } from './camera.js';
import { heroChibi, monImage, ready, tinted } from './sprites.js';
import { C, EL } from './palette.js';

const view = { key: null, pos: {}, lastHp: {}, fx: [] };

function ensure(S) {
  const key = S.seed + ':' + S.floor + ':' + S.tick;
  if (view.key !== key && view.key !== S.seed + ':' + S.floor) {
    view.key = S.seed + ':' + S.floor;
    view.pos = {};
    view.lastHp = {};
    view.fx = [];
  }
}

export function renderBattle(ctx, S, now) {
  if (!S) return;
  ensure(S);
  const W = BATTLE_W * BATTLE_TILE;
  const H = BATTLE_H * BATTLE_TILE;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d1420');
  g.addColorStop(0.6, '#111a28');
  g.addColorStop(1, '#0a1018');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 타일 격자
  ctx.strokeStyle = 'rgba(76,111,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= BATTLE_W; x++) {
    ctx.beginPath(); ctx.moveTo(x * BATTLE_TILE + 0.5, 0); ctx.lineTo(x * BATTLE_TILE + 0.5, H); ctx.stroke();
  }
  for (let y = 0; y <= BATTLE_H; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * BATTLE_TILE + 0.5); ctx.lineTo(W, y * BATTLE_TILE + 0.5); ctx.stroke();
  }
  // 중앙선
  ctx.fillStyle = 'rgba(76,111,255,0.05)';
  ctx.fillRect(4 * BATTLE_TILE, 0, BATTLE_TILE, H);

  if (S.gate) drawGate(ctx, S.gate);
  if (S.npc) drawNpc(ctx, S.npc);

  // 난수 없는 정렬: y, uid
  const list = S.units.slice().sort(function (a, b) { return (a.y - b.y) || (a.uid - b.uid); });
  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    if (!u.alive) continue;
    const p = view.pos[u.uid] || { x: u.x, y: u.y };
    const target = { x: u.x, y: u.y };
    const k = 0.22;
    p.x += (target.x - p.x) * k;
    p.y += (target.y - p.y) * k;
    view.pos[u.uid] = p;
    const px = battleTileToPx(p.x, p.y);

    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(px.x, px.y + 2, u.isBoss ? 22 : 12, u.isBoss ? 7 : 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (u.side === 'ally') {
      const img = heroChibi(u.art);
      const w = 30, h = 34;
      if (!tinted(ctx, img, px.x - w / 2, px.y - h + 2, w, h)) {
        ctx.fillStyle = '#4C6FFF'; ctx.fillRect(px.x - 8, px.y - 24, 16, 24);
      }
    } else {
      const img = monImage(u.art);
      const w = u.isBoss ? 64 : 30;
      const h = u.isBoss ? 64 : 30;
      if (!tinted(ctx, img, px.x - w / 2, px.y - h + 4, w, h)) {
        ctx.fillStyle = u.isBoss ? '#E4483C' : '#9B6BE4'; ctx.fillRect(px.x - 8, px.y - 24, 16, 24);
      }
    }

    drawHp(ctx, u, px);

    // 피격 숫자
    const prev = view.lastHp[u.uid];
    if (prev != null && u.hp < prev) {
      view.fx.push({ x: px.x, y: px.y - 34, v: prev - u.hp, t: now, ally: u.side === 'ally' });
    }
    view.lastHp[u.uid] = u.hp;
  }

  // 이펙트
  const keep = [];
  for (let i = 0; i < view.fx.length; i++) {
    const f = view.fx[i];
    const age = (now - f.t) / 700;
    if (age > 1) continue;
    keep.push(f);
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = f.ally ? C.danger : C.text;
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('-' + f.v, f.x, f.y - age * 18);
    ctx.globalAlpha = 1;
  }
  view.fx = keep;

  // 오버레이(시간/태세)
  ctx.fillStyle = 'rgba(10,15,24,0.55)';
  ctx.fillRect(0, 0, W, 18);
  ctx.fillStyle = C.text2;
  ctx.font = '10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText((S.missionName || '') + ' · ' + Math.round(S.tick / 10) + '초 / ' + S.timeLimit + '초', 6, 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.amber;
  ctx.fillText('간섭력 ' + Math.floor(S.interference), W - 6, 12);
}

function drawHp(ctx, u, px) {
  const w = u.isBoss ? 52 : 22;
  const y = u.side === 'ally' ? px.y + 5 : px.y - (u.isBoss ? 66 : 34);
  const ratio = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(px.x - w / 2 - 1, y - 1, w + 2, 4);
  ctx.fillStyle = u.side === 'ally' ? (ratio > 0.35 ? C.success : C.amber) : C.danger;
  ctx.fillRect(px.x - w / 2, y, w * ratio, 2);
  if (u.shield > 0) {
    ctx.fillStyle = C.elf;
    ctx.fillRect(px.x - w / 2, y - 3, w * Math.min(1, u.shield / u.maxHp), 1.5);
  }
}

function drawGate(ctx, gate) {
  const p = battleTileToPx(0, gate.y);
  ctx.fillStyle = '#243149';
  ctx.fillRect(2, p.y - 60, 16, 60);
  ctx.fillStyle = gate.alive ? C.point : C.danger;
  const ratio = Math.max(0, gate.hp / gate.maxHp);
  ctx.fillRect(2, p.y - 64, 16, 3);
  ctx.fillStyle = 'rgba(76,111,255,0.8)';
  ctx.fillRect(2, p.y - 64, 16 * ratio, 3);
  ctx.fillStyle = C.text2;
  ctx.font = '9px sans-serif';
  ctx.fillText('성문', 1, p.y + 10);
}

function drawNpc(ctx, npc) {
  if (!npc.alive) return;
  const p = battleTileToPx(npc.x, npc.y);
  ctx.fillStyle = '#F2E06B';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 12, 7, 0, Math.PI * 2);
  ctx.fill();
  const ratio = Math.max(0, npc.hp / npc.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(p.x - 12, p.y - 2, 24, 4);
  ctx.fillStyle = C.amber;
  ctx.fillRect(p.x - 12, p.y - 1, 24 * ratio, 2);
  ctx.fillStyle = C.text;
  ctx.font = '9px sans-serif';
  ctx.fillText('사절', p.x - 8, p.y + 12);
}

export function resetBattleView() {
  view.key = null;
  view.pos = {};
  view.lastHp = {};
  view.fx = [];
}
