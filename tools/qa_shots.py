#!/usr/bin/env python3
"""V4 로컬 QA — 852×393 실제 클릭 + 콘솔 에러 수집. 서버는 스스로 띄운다."""
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright

ROOT = '/workspace/merteia-tower'
PORT = 8771
OUT = '/workspace/qa/v4'
os.makedirs(OUT, exist_ok=True)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                       cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)

errors = []
shots = []

def shot(pg, name):
    path = os.path.join(OUT, name + '.png')
    pg.screenshot(path=path)
    shots.append(path)
    return path

def log(*a):
    print(*a, flush=True)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 852, 'height': 393}, device_scale_factor=2,
                            is_mobile=False, has_touch=True, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.goto('http://127.0.0.1:%d/?reset=1&dev=1' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(1600)
        log('boot title:', pg.title())
        shot(pg, '01_starter')

        # 첫 영웅 선택 → 인트로
        pg.click('.choice .pick')
        pg.wait_for_timeout(500)
        shot(pg, '02_intro')
        # 인트로 닫기 (성역 보기)
        pg.click('[data-x="go"]')
        pg.wait_for_timeout(1600)
        shot(pg, '03_hub_lv1')

        # HUD 마력/아이콘 확인
        hud = pg.inner_text('#hud')
        log('HUD:', hud.replace('\n', ' | '))
        log('viewport:', pg.evaluate('[innerWidth, innerHeight]'))

        # 가방
        pg.click('[data-a="bag"]')
        pg.wait_for_timeout(600)
        shot(pg, '04_bag')
        pg.keyboard.press('Escape')

        log('errors after boot/bag:', json.dumps(errors, ensure_ascii=False))
        b.close()
finally:
    srv.terminate()
log('shots:', shots)
