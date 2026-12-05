// 첫 11분의 압축: 소환진 → 소환 → 합성 시연 → 1층.
import { esc } from './dom.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { JOBS } from '../data/jobs.js';

export function startTutorial(app) {
  const G = app.G;
  if (G.progress.tutorial.done) return false;
  const node = document.createElement('div');
  node.id = 'tutorial';
  document.body.appendChild(node);
  let step = G.progress.tutorial.step || 'summon';

  function draw() {
    if (step === 'summon') {
      node.innerHTML = '<div class="circle" id="tCircle"><div style="color:var(--text2);font-size:12px">✦</div></div>' +
        '<div class="tap">소환진을 누르세요</div>' +
        '<div class="fairy"><b>리셀</b>저는 이 성역의 관리 요정, 리셀입니다. 먼저 한 분을 불러볼까요.</div>';
      node.querySelector('#tCircle').onclick = function () {
        const evs = app.act({ type: 'TUTORIAL_SUMMON' });
        step = 'reveal';
        draw();
      };
    } else if (step === 'reveal') {
      const id = 'h_019';
      const def = HERO_BY_ID[id];
      const hero = G.heroes[id] || { name: '세라', starNow: 3 };
      node.innerHTML = '<img src="assets/chars/' + esc(def.art) + '.webp" alt="" style="width:190px;height:190px;object-fit:cover;object-position:50% 20%;border-radius:16px;border:1px solid var(--line)">' +
        '<div style="margin-top:14px;color:var(--amber)">' + '★'.repeat(hero.starNow || 3) + '</div>' +
        '<h1 style="margin:4px 0">' + esc(hero.name || '세라') + '</h1>' +
        '<div class="small muted">' + (JOBS[def.job] ? JOBS[def.job].name : '사제') + ' · ' + esc(def.title || '') + '</div>' +
        '<div class="small" style="margin-top:8px;color:var(--elf)">"…소환이군요. 싸우면 되는 거지? 누구를?"</div>' +
        '<button class="btn primary" id="tNext" style="margin-top:18px;min-width:160px">다음</button>' +
        '<div class="fairy"><b>리셀</b>한 명이면 충분합니다. 이제 이 게임에서 가장 무서운 걸 보여드리죠.</div>';
      node.querySelector('#tNext').onclick = function () { step = 'fusion'; draw(); };
    } else if (step === 'fusion') {
      const def = HERO_BY_ID['h_005'];
      node.innerHTML = '<div style="position:relative;width:170px;height:170px"><img src="assets/chars/' + esc(def.art) + '.webp" alt="" style="width:170px;height:170px;object-fit:cover;border-radius:14px;filter:grayscale(0.3);opacity:0.5">' +
        '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:40px;color:var(--danger)">✕</div></div>' +
        '<h2 style="margin:12px 0 4px">합성</h2>' +
        '<div class="small" style="color:#FF9B90;max-width:280px">재료가 된 영웅은 영구히 사라집니다. 되돌릴 수 없습니다.</div>' +
        '<div class="small muted" style="margin-top:6px;max-width:280px">이 장면은 시연입니다. 지금 소환한 영웅은 사라지지 않습니다.</div>' +
        '<button class="btn primary" id="tNext2" style="margin-top:18px;min-width:160px">알겠습니다</button>' +
        '<div class="fairy"><b>리셀</b>마스터가 정하실 일입니다. 다만… 한 번 사라지면, 저도 되돌릴 수 없습니다.</div>';
      node.querySelector('#tNext2').onclick = function () {
        app.act({ type: 'TUTORIAL_DONE' });
        step = 'done';
        node.remove();
        app.refresh();
        app.showUnlockQueue();
      };
    }
  }
  draw();
  return true;
}
