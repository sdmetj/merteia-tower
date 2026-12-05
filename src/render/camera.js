// 타일↔픽셀 변환의 유일한 소유자(R-7). 다른 파일은 픽셀 상수를 갖지 않는다.
export const BATTLE_TILE = 40;
export const BATTLE_W = 9;
export const BATTLE_H = 7;
export const LOBBY_TILE = 24;
export const LOBBY_W = 16;
export const LOBBY_H = 10;

export function battleTileToPx(x, y) {
  return { x: x * BATTLE_TILE + BATTLE_TILE / 2, y: y * BATTLE_TILE + BATTLE_TILE - 6 };
}
export function battleCanvasSize() { return { w: BATTLE_W * BATTLE_TILE, h: BATTLE_H * BATTLE_TILE }; }

export function lobbyTileToPx(x, y) {
  return { x: x * LOBBY_TILE, y: y * LOBBY_TILE };
}
export function lobbyCanvasSize() { return { w: LOBBY_W * LOBBY_TILE, h: LOBBY_H * LOBBY_TILE }; }

export function pxToLobbyTile(px, py) {
  return { x: Math.floor(px / LOBBY_TILE), y: Math.floor(py / LOBBY_TILE) };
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
