// 첫 3분: 소환진 탭 → 세라 등장 → 합성 시연 → 1층.
import { esc } from './dom.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { JOBS } from '../data/jobs.js';

export function startTutorial(app) {
  const G = app.G;
  if (G.progress.tutorial.done) return false;
  if (G.progress.tutorial.step === 'summon') return false; // 성역의 소환진 안내가 대신한다
  if (G.progress.tutorial.step === 'fusion_demo') { showTutorialReveal(app); return true; }
  return false;
}

export function showTutorialReveal(app) {
  if (document.getElementById('tutorial')) return;
  const G = app.G;
  const node = document.createElement('div');
  node.id = 'tutorial';
  document.body.appendChild(node);
  const id = 'h_019';
  const def = HERO_BY_ID[id];
  const hero = G.heroes[id] || { name: '세라', starNow: 3 };
  node.innerHTML = '<div style="position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;max-width:340px">' +
    '<div class="tiny gold" style="letter-spacing:.24em;margin-bottom:10px">FIRST NAME</div>' +
    '<img src="assets/chars/' + esc(def.art) + '.webp" alt="" style="width:196px;height:242px;object-fit:cover;object-position:50% 14%;border-radius:18px;border:1px solid rgba(217,188,130,.45);box-shadow:0 18px 50px rgba(0,0,0,.6)">' +
    '<div style="margin-top:14px;color:var(--gold-hi);letter-spacing:2px">' + '★'.repeat(hero.starNow || 3) + '</div>' +
    '<h1 style="margin:4px 0 2px;font-size:26px">' + esc(hero.name || '세라') + '</h1>' +
    '<div class="small muted">' + (JOBS[def.job] ? JOBS[def.job].name : '사제') + ' · ' + esc(def.title || '') + '</div>' +
    '<div class="quote" style="margin-top:9px;max-width:270px">"…소환이군요. 싸우면 되는 거지? 누구를?"</div>' +
    '<button class="btn primary" id="tNext" style="margin-top:20px;min-width:180px">다음</button>' +
    '<div class="fairy" style="position:static;margin-top:18px;width:100%"><b>리셀</b>한 명이면 충분합니다. 이제 이 게임에서 가장 무서운 걸 보여드리죠.</div>' +
    '</div>';
  node.querySelector('#tNext').onclick = function () { drawFusion(app, node); };
}

function drawFusion(app, node) {
  const def = HERO_BY_ID['h_005'];
  node.innerHTML = '<div style="position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;max-width:340px">' +
    '<div style="position:relative;width:170px;height:200px"><img src="assets/chars/' + esc(def.art) + '.webp" alt="" style="width:170px;height:200px;object-fit:cover;object-position:50% 14%;border-radius:14px;filter:grayscale(.45);opacity:.45">' +
    '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:46px;color:var(--danger)">✕</div></div>' +
    '<h2 style="margin:14px 0 4px;font-size:20px">합성</h2>' +
    '<div class="small" style="color:#FF9E95;max-width:280px">재료가 된 영웅은 영구히 사라집니다. 되돌릴 수 없습니다.</div>' +
    '<div class="small muted" style="margin-top:6px;max-width:280px">이 장면은 시연입니다. 지금 소환한 영웅은 사라지지 않습니다.</div>' +
    '<button class="btn primary" id="tNext2" style="margin-top:18px;min-width:180px">알겠습니다</button>' +
    '<div class="fairy" style="position:static;margin-top:16px;width:100%"><b>리셀</b>마스터가 정하실 일입니다. 다만… 한 번 사라지면, 저도 되돌릴 수 없습니다.</div>' +
    '</div>';
  node.querySelector('#tNext2').onclick = function () {
    app.act({ type: 'TUTORIAL_DONE' });
    node.remove();
    app.refresh();
    app.showUnlockQueue();
  };
}
