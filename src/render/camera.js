// 타일↔픽셀 변환의 유일한 소유자(R-7). 다른 파일은 픽셀 상수를 갖지 않는다.
export const BATTLE_TILE = 40;
export const BATTLE_W = 9;
export const BATTLE_H = 7;
export const LOBBY_TILE = 40;
export const LOBBY_W = 10;
export const LOBBY_H = 16;

export function battleTileToPx(x, y) {
  return { x: x * BATTLE_TILE + BATTLE_TILE / 2, y: y * BATTLE_TILE + BATTLE_TILE - 6 };
}
export function battleCanvasSize() { return { w: BATTLE_W * BATTLE_TILE, h: BATTLE_H * BATTLE_TILE }; }

export function lobbyTileToPx(x, y) {
  return { x: x * LOBBY_TILE, y: y * LOBBY_TILE };
}
export function lobbyCanvasSize() { return { w: LOBBY_W * LOBBY_TILE, h: LOBBY_H * LOBBY_TILE }; }

// 세로 성역의 화면 배치 — HUD(위)와 도크(아래) 사이에 10×16 격자를 채운다.
export function lobbyLayout(w, h) {
  const top = Math.max(90, h * 0.185);
  const bottom = h - Math.max(92, (h * 0.11));
  let tw = w / (LOBBY_W + 0.4);
  let th = (bottom - top) / LOBBY_H;
  const maxTw = 66;
  if (tw > maxTw) { tw = maxTw; th = Math.min(tw * 1.02, th); }
  const gw = tw * LOBBY_W;
  const gh = th * LOBBY_H;
  const x0 = (w - gw) / 2;
  const y0 = top + (bottom - top - gh) * 0.42;
  return { w: w, h: h, tw: tw, th: th, x0: x0, y0: y0, gw: gw, gh: gh, top: top, bottom: bottom };
}

export function tileRect(layout, x, y, fw, fh) {
  return {
    x: layout.x0 + x * layout.tw,
    y: layout.y0 + y * layout.th,
    w: fw * layout.tw,
    h: fh * layout.th
  };
}

export function pxToTile(layout, px, py) {
  return {
    x: Math.floor((px - layout.x0) / layout.tw),
    y: Math.floor((py - layout.y0) / layout.th)
  };
}

export function fitCanvas(canvas, logicalW, logicalH, dpr) {
  canvas.width = Math.round(logicalW * dpr);
  canvas.height = Math.round(logicalH * dpr);
  canvas.style.width = logicalW + 'px';
  canvas.style.height = logicalH + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
