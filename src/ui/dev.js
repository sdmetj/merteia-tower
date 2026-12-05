export function setupDev(app) {
  const btn = document.getElementById('devbtn');
  const drawer = document.getElementById('devdrawer');
  if (!btn || !drawer) return;
  btn.onclick = function () {
    drawer.classList.toggle('on');
  };
  drawer.onclick = function (e) {
    const b = e.target.closest('[data-dev]');
    if (!b) return;
    const cmd = b.getAttribute('data-dev');
    if (cmd === '30m') app.act({ type: 'DEV_CLOCK', ms: 30 * 60000 });
    if (cmd === '2h') app.act({ type: 'DEV_CLOCK', ms: 2 * 3600000 });
    if (cmd === '10h') app.act({ type: 'DEV_CLOCK', ms: 10 * 3600000 });
    if (cmd === 'f5') app.act({ type: 'DEV_FLOOR', floor: 5 });
    if (cmd === 'f10') app.act({ type: 'DEV_FLOOR', floor: 10 });
    if (cmd === 'f20') app.act({ type: 'DEV_FLOOR', floor: 20 });
    if (cmd === 'money') app.act({ type: 'DEV_CURRENCY' });
    if (cmd === 'lvl') app.act({ type: 'DEV_LEVEL', level: 20 });
    if (cmd === 'reset') {
      if (window.confirm('세이브를 지우고 새로 시작할까요? 기존 세이브는 old에 보존됩니다.')) {
        app.newGame();
      }
    }
    app.refresh();
    app.showUnlockQueue();
  };
}
