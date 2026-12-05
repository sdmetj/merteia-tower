#!/usr/bin/env python3
"""배포본 QA — 라이브 https://sdmetj.github.io/merteia-tower/ 852×393 실클릭."""
import os, json
from playwright.sync_api import sync_playwright

URL = 'https://sdmetj.github.io/merteia-tower/'
OUT = '/workspace/qa/v4/live'
os.makedirs(OUT, exist_ok=True)
errors, bad = [], []
shots = []

def shot(pg, n):
    p = os.path.join(OUT, n + '.png'); pg.screenshot(path=p); shots.append(p)

def close_ov(pg):
    if pg.query_selector('#overlay.on .backdrop'):
        pg.click('#overlay.on .backdrop', position={'x': 4, 'y': 4}); pg.wait_for_timeout(250)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 852, 'height': 393}, device_scale_factor=2, locale='ko-KR')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('response', lambda r: bad.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)
    pg.goto(URL + '?reset=1&dev=1', wait_until='networkidle')
    pg.wait_for_timeout(1800)
    print('build', pg.get_attribute('#app', 'data-build'))
    shot(pg, '01_starter')

    pg.click('.choice .pick'); pg.wait_for_timeout(500)
    pg.click('[data-x="go"]'); pg.wait_for_timeout(2200)
    shot(pg, '02_hub_lv3')

    pg.click('[data-a="settings"]'); pg.wait_for_timeout(400)
    pg.click('[data-dev="clear"]'); pg.wait_for_timeout(900)
    close_ov(pg); pg.wait_for_timeout(1200)
    shot(pg, '03_hub_lv6')

    # 소환 10연차 (새 이름 확인)
    pg.click('[data-tab="summon"]'); pg.wait_for_timeout(800)
    pg.click('[data-s="10"]'); pg.wait_for_timeout(1800)
    shot(pg, '04_summon10')
    pg.click('.sr-close'); pg.wait_for_timeout(600)

    # 7층 교전
    pg.click('[data-tab="hub"]'); pg.wait_for_timeout(1200)
    pg.click('[data-fac="tower"]'); pg.wait_for_timeout(700)
    pg.click('[data-f="7"]'); pg.wait_for_timeout(1000)
    pg.evaluate("() => { const b=document.querySelector('[data-m=\"speed\"]'); if(b) b.click(); }")
    got = False
    for i in range(150):
        if pg.query_selector('#cfield'): got = True; break
        pg.wait_for_timeout(400)
    print('clash', got)
    if got:
        for i in range(6):
            pg.wait_for_timeout(600); shot(pg, '05_clash7_%02d' % i)

    print('ERRORS', json.dumps(errors, ensure_ascii=False))
    print('BAD', json.dumps(sorted(set(bad)), ensure_ascii=False)[:800])
    b.close()
print('shots', len(shots))
