import { esc, fmt } from '../dom.js';
import { SHOP } from '../../data/balance.js';

export function openShop(app) {
  const G = app.G;
  let html = '<h2>상점</h2><div class="small muted">성역의 교역상. 게임 재화만 씁니다. 10개 단위로 사고팔 수 있습니다.</div>';
  html += '<div class="card tight" style="margin-top:9px"><div class="row between small"><span>골드</span><b id="shopGold">' + fmt(G.wallet.gold) + '</b></div></div>';
  for (let i = 0; i < SHOP.items.length; i++) {
    const it = SHOP.items[i];
    const have = it.food ? (G.wallet.food[it.mat] || 0) : (G.wallet.mat[it.mat] || 0);
    html += '<div class="item"><div class="grow"><div class="nm">' + esc(it.name) + '</div><div class="sub">보유 ' + have + ' · 10개 ' + (it.buy * SHOP.buyQty) + 'G</div></div>' +
      '<button class="btn sm amber" data-buy="' + it.id + '">사기</button>' +
      '<button class="btn sm ghost" data-sell="' + it.id + '">팔기</button></div>';
  }
  html += '<button class="btn ghost wide close" id="shopClose" style="margin-top:10px">닫기</button>';
  const sheet = app.open(html);
  sheet.querySelector('#shopClose').onclick = function () { app.close(); };
  const buy = sheet.querySelectorAll('[data-buy]');
  for (let i = 0; i < buy.length; i++) buy[i].onclick = function () {
    app.act({ type: 'SHOP_TRADE', item: buy[i].getAttribute('data-buy'), dir: 'buy' });
    app.close(); openShop(app);
  };
  const sell = sheet.querySelectorAll('[data-sell]');
  for (let i = 0; i < sell.length; i++) sell[i].onclick = function () {
    app.act({ type: 'SHOP_TRADE', item: sell[i].getAttribute('data-sell'), dir: 'sell' });
    app.close(); openShop(app);
  };
}
