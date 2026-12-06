#!/usr/bin/env python3
"""V4.1 QA — 합성제단 Lv1 개방, 지형 지도·마커, 부대 원위치 버그, 문구."""
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright

ROOT = '/workspace/merteia-tower'; PORT = 8788
OUT = '/workspace/qa/v41'; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                       cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
errors, bad, shots = [], [], []
def shot(pg, n):
    p = os.path.join(OUT, n + '.png'); pg.screenshot(path=p); shots.append(p); return p
def close_ov(pg):
    if pg.query_selector('#overlay.on .backdrop'):
        pg.click('#overlay.on .backdrop', position={'x': 4, 'y': 4}); pg.wait_for_timeout(250)

def ensure_map(pg, tries=3):
    """교전·결과 시트를 정리하고 지도 화면으로 돌아온다."""
    for _ in range(tries):
        if pg.query_selector('#cfield'):
            pg.evaluate("() => { const b=document.querySelector('[data-ci=\"retreat\"]'); if(b) b.click(); }")
            pg.wait_for_timeout(1400)
        if pg.query_selector('#overlay.on'):
            b = pg.query_selector('#overlay.on [data-x="1"]') or pg.query_selector('#overlay.on [data-x="b"]')
            if b: b.click()
            else: close_ov(pg)
            pg.wait_for_timeout(700)
        if pg.query_selector('#mapcanvas'):
            return True
        pg.wait_for_timeout(400)
    return pg.query_selector('#mapcanvas') is not None

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 852, 'height': 393}, device_scale_factor=2, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.on('response', lambda r: bad.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)

        pg.goto('http://127.0.0.1:%d/?reset=1' % PORT, wait_until='networkidle'); pg.wait_for_timeout(1300)
        pg.click('.choice .pick'); pg.wait_for_timeout(500)
        intro = pg.inner_text('#overlay .body')
        print('INTRO:', intro.replace('\n', ' | ')[:300])
        shot(pg, '01_intro')
        pg.click('[data-x="go"]'); pg.wait_for_timeout(1500)

        # 1) Lv1에서 합성제단이 보이고 열리는가
        pg.evaluate("() => { const G=window.__game; G.sanctum.lv = 1; window.__app.refresh(); }")
        pg.wait_for_timeout(900)
        has_altar = pg.query_selector('[data-fac="altar"]') is not None
        print('ALTAR_VISIBLE_LV1', has_altar)
        shot(pg, '02_hub_lv1_altar')
        if has_altar:
            pg.click('[data-fac="altar"]'); pg.wait_for_timeout(600)
            t = pg.inner_text('#overlay .sheet .t') if pg.query_selector('#overlay .sheet .t') else ''
            print('ALTAR_SHEET', t, 'body', pg.inner_text('#overlay .sheet .body')[:120].replace('\n',' '))
            shot(pg, '03_altar_sheet')
            pg.evaluate("() => { const b=document.querySelector('[data-pr]'); if (b) b.click(); }")
            close_ov(pg)
        pg.evaluate("() => { window.__game.sanctum.lv = 3; window.__app.refresh(); }")
        pg.wait_for_timeout(700)

        # 2) 1층 출격 — 실제 클릭
        pg.click('[data-fac="tower"]'); pg.wait_for_timeout(700)
        shot(pg, '03b_tower_sheet')
        pg.click('[data-f="1"]'); pg.wait_for_timeout(1200)
        pg.evaluate("() => { const b=document.querySelector('[data-m=\"speed\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(500)
        ensure_map(pg)
        shot(pg, '04_map_start')

        samples = pg.evaluate("""() => {
          const m = window.__game.map;
          return { sq: m.squad, nodes: m.nodes.map(n => ({id:n.id, x:n.x, y:n.y, type:n.type})), trail: m.squad.trail };
        }""")
        print('MAP_START_NODE', samples['sq']['node'], 'trail', samples['trail'], 'types', sorted({n['type'] for n in samples['nodes']}))

        # 경로 지정 — 이동 중 클릭해도 뒤로 튀지 않는지
        ensure_map(pg)
        if pg.query_selector('#mapcanvas'):
            pg.evaluate("() => { const b=document.querySelector('[data-m=\"route\"]'); if(b) b.click(); }")
            pg.wait_for_timeout(200)
            before = pg.evaluate("() => { const m=window.__game.map; return {node:m.squad.node, from:m.squad.from, to:m.squad.to, moving:m.squad.moving, pos:[m.nodes.filter(n=>n.id===m.squad.node)[0].x, m.nodes.filter(n=>n.id===m.squad.node)[0].y]}; }")
            pos = pg.evaluate("""() => {
              const c = document.querySelector('#mapcanvas').getBoundingClientRect();
              const W = c.width, H = c.height;
              const px = W*0.06, py = H*0.13, pw = W*0.88, ph = H*0.74;
              const m = window.__game.map;
              const t = m.nodes.filter(n => n.type === 'goal')[0] || m.nodes[m.nodes.length-1];
              return { x: c.left + px + t.x*pw, y: c.top + py + t.y*ph, id: t.id };
            }""")
            pg.mouse.click(pos['x'], pos['y']); pg.wait_for_timeout(400)
            after = pg.evaluate("() => { const m=window.__game.map; return {node:m.squad.node, from:m.squad.from, to:m.squad.to, moving:m.squad.moving, goal:m.squad.goal, path:m.squad.path.length, pos:[m.nodes.filter(n=>n.id===m.squad.node)[0].x, m.nodes.filter(n=>n.id===m.squad.node)[0].y]}; }")
            print('REROUTE', 'clicked', pos['id'], 'before', before, 'after', after)
            shot(pg, '06_map_route')
            pg.wait_for_timeout(1500)
            shot(pg, '07_map_after_route')
        # 이동 중 불변식 표본 수집: 이동 중이면 from == node 여야 한다 (원위치 튐 방지)
        bad_from = 0; moving_samples = 0; moves = []
        for i in range(60):
            if pg.query_selector('#cfield') or pg.query_selector('#overlay.on'):
                ensure_map(pg); continue
            s = pg.evaluate("""() => { const m=window.__game.map; return {node:m.squad.node, from:m.squad.from, to:m.squad.to, moving:m.squad.moving, prog:m.squad.prog}; }""")
            if s['moving']:
                moving_samples += 1
                if s['from'] != s['node']:
                    bad_from += 1
                if not moves or moves[-1]['to'] != s['to']:
                    moves.append(s)
            pg.wait_for_timeout(150)
            if i == 12: shot(pg, '05_map_mid')
        print('MOVING_SAMPLES', moving_samples, 'FROM_MISMATCH', bad_from, 'MOVES', [m['node'] + '->' + str(m['to']) for m in moves][:8])

        legend = pg.query_selector('.mapui .legend') is not None
        toasts = pg.evaluate("() => Array.from(document.querySelectorAll('#toast .t')).map(t=>t.textContent)")
        print('LEGEND_PRESENT', legend, 'TOASTS', toasts)

        ensure_map(pg)
        pg.wait_for_timeout(5000)
        shot(pg, '08_map_later')
        evt = pg.evaluate("() => { const e=document.querySelector('#mevt'); return e ? e.textContent : ''; }")
        print('MAP_EVENT_TEXT', evt)

        # 3) 성역 Lv6 모습
        pg.evaluate("() => { const G=window.__game; G.sanctum.lv=6; G.progress.bestFloor=6; G.progress.cleared=[1,2,3,4,5,6]; window.__app.go('hub'); }")
        pg.wait_for_timeout(1700); shot(pg, '09_hub_lv6')

        # 4) 재생석/기록 화면 문구 확인
        pg.evaluate("() => { window.__app.go('visions'); }"); pg.wait_for_timeout(700); shot(pg, '10_visions')

        print('ERRORS', errors)
        print('BAD', bad)
        print('SHOTS', shots)
        b.close()
finally:
    srv.terminate()
