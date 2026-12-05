#!/usr/bin/env python3
"""배포본 최종 스크린샷 — 대표 화면 6장."""
import os, json
from playwright.sync_api import sync_playwright

URL = 'https://sdmetj.github.io/merteia-tower/'
OUT = '/workspace/qa/v4/final'
os.makedirs(OUT, exist_ok=True)
errors, bad = [], []


def shot(pg, n):
    pg.screenshot(path=os.path.join(OUT, n + '.png'))


def close_ov(pg):
    if pg.query_selector('#overlay.on .backdrop'):
        pg.click('#overlay.on .backdrop', position={'x': 4, 'y': 4}); pg.wait_for_timeout(250)


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 852, 'height': 393}, device_scale_factor=2, locale='ko-KR')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('response', lambda r: bad.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)
    pg.goto(URL + '?reset=1&dev=1', wait_until='networkidle'); pg.wait_for_timeout(1800)
    pg.click('.choice .pick'); pg.wait_for_timeout(400)
    pg.click('[data-x="go"]'); pg.wait_for_timeout(2200)
    shot(pg, '1_성역_Lv3_목책')

    pg.click('[data-a="settings"]'); pg.wait_for_timeout(400)
    pg.click('[data-dev="clear"]'); pg.wait_for_timeout(800)
    close_ov(pg); pg.wait_for_timeout(1400)
    shot(pg, '2_성역_Lv6_석조광장')

    # 가방 — 도트 아이콘
    pg.click('[data-a="bag"]'); pg.wait_for_timeout(600)
    pg.click('[data-bt="use"]'); pg.wait_for_timeout(400)
    shot(pg, '3_가방_도트아이콘')
    close_ov(pg)

    # 영웅
    pg.click('[data-tab="heroes"]'); pg.wait_for_timeout(700)
    shot(pg, '4_영웅_판타지이름')
    close_ov(pg)

    # 층 목록 6~10
    pg.click('[data-tab="hub"]'); pg.wait_for_timeout(1000)
    pg.click('[data-fac="tower"]'); pg.wait_for_timeout(600)
    pg.evaluate("() => { const el=document.querySelector('.sheet .body .list'); if(el) el.scrollTop=150; }")
    pg.wait_for_timeout(400)
    shot(pg, '5_탑의문_1_10층')
    close_ov(pg)

    # 7층 교전
    pg.click('[data-fac="tower"]'); pg.wait_for_timeout(500)
    pg.click('[data-f="7"]'); pg.wait_for_timeout(900)
    pg.evaluate("() => { const b=document.querySelector('[data-m=\"speed\"]'); if(b) b.click(); }")
    got = False
    for i in range(150):
        if pg.query_selector('#cfield'): got = True; break
        pg.wait_for_timeout(400)
    if got:
        for i in range(4):
            pg.wait_for_timeout(700); shot(pg, '6_교전_%02d' % i)
    print('clash', got)
    print('errors', json.dumps(errors, ensure_ascii=False))
    print('bad', sorted(set(bad))[:5])
    b.close()
