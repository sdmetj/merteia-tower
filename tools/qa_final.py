#!/usr/bin/env python3
"""V4 최종 QA — 성역 단계별 외형, 스탯/상점 아이콘, 10층 보스 교전."""
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright

ROOT = '/workspace/merteia-tower'; PORT = 8777
OUT = '/workspace/qa/v4'; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                       cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
errors, shots = [], []

def shot(pg, n):
    p = os.path.join(OUT, n + '.png'); pg.screenshot(path=p); shots.append(p)

def close_ov(pg):
    if pg.query_selector('#overlay.on .backdrop'):
        pg.click('#overlay.on .backdrop', position={'x': 4, 'y': 4}); pg.wait_for_timeout(250)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 852, 'height': 393}, device_scale_factor=2, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.goto('http://127.0.0.1:%d/?reset=1&dev=1' % PORT, wait_until='networkidle'); pg.wait_for_timeout(1300)
        pg.click('.choice .pick'); pg.wait_for_timeout(400)
        pg.click('[data-x="go"]'); pg.wait_for_timeout(1400)
        shot(pg, '40_hub_lv3')

        # 중기 외형 (Lv4~5)
        pg.evaluate("() => { window.__game.sanctum.lv = 4; window.__app.refresh(); }")
        pg.wait_for_timeout(1600); shot(pg, '41_hub_lv4_mid')
        pg.evaluate("() => { window.__game.sanctum.lv = 6; window.__app.refresh(); }")
        pg.wait_for_timeout(1600); shot(pg, '42_hub_lv6')

        # 영웅 상세 — 스탯 아이콘
        pg.click('[data-tab="heroes"]'); pg.wait_for_timeout(700)
        pg.click('.hcard'); pg.wait_for_timeout(600); shot(pg, '43_hero_stats')
        close_ov(pg)

        # 대장간 상점 — 아이템 아이콘
        pg.click('[data-tab="hub"]'); pg.wait_for_timeout(1000)
        pg.click('[data-fac="forge"]'); pg.wait_for_timeout(700); shot(pg, '44_shop_icons')
        close_ov(pg)

        # 10층 보스 교전
        pg.evaluate("""() => { const G=window.__game; G.progress.bestFloor=9; G.progress.cleared=[1,2,3,4,5,6,7,8,9]; G.sanctum.lv=6; window.__app.refresh(); }""")
        pg.wait_for_timeout(900)
        pg.click('[data-fac="tower"]'); pg.wait_for_timeout(600)
        pg.click('[data-f="10"]'); pg.wait_for_timeout(900)
        pg.evaluate("() => { const b=document.querySelector('[data-m=\"speed\"]'); if(b) b.click(); }")
        got = False
        for i in range(140):
            if pg.query_selector('#cfield'): got = True; break
            pg.wait_for_timeout(400)
        print('floor10 clash', got)
        if got:
            for i in range(8):
                pg.wait_for_timeout(600); shot(pg, '45_boss_%02d' % i)
        print('ERRORS', json.dumps(errors, ensure_ascii=False))
        b.close()
finally:
    srv.terminate()
print('shots', len(shots))
