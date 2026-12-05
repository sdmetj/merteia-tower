#!/usr/bin/env python3
"""V4 추가 QA — 6~10층 목록, 6v6 교전, 승급/처분 확인, 감정 위장, 아이콘 크기."""
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright

ROOT = '/workspace/merteia-tower'; PORT = 8774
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

def open_settings_dev(pg, dev):
    close_ov(pg)
    pg.click('[data-a="settings"]'); pg.wait_for_timeout(300)
    pg.click('[data-dev="%s"]' % dev); pg.wait_for_timeout(500)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 852, 'height': 393}, device_scale_factor=2, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.goto('http://127.0.0.1:%d/?reset=1&dev=1' % PORT, wait_until='networkidle'); pg.wait_for_timeout(1300)
        pg.click('.choice .pick'); pg.wait_for_timeout(400)
        pg.click('[data-x="go"]'); pg.wait_for_timeout(1200)
        open_settings_dev(pg, 'clear'); open_settings_dev(pg, 'maxlv'); open_settings_dev(pg, 'promote')
        close_ov(pg); pg.wait_for_timeout(500)

        # 층 목록 6~10층 스크롤
        pg.click('[data-fac="tower"]'); pg.wait_for_timeout(600)
        pg.evaluate("""() => { const el=document.querySelector('.sheet .body .list'); if(el) el.scrollTop = 260; }""")
        pg.wait_for_timeout(400); shot(pg, '25_floors_6_10')
        close_ov(pg)

        # 승급 의식 (1성 → 2성)
        pg.click('[data-fac="altar"]'); pg.wait_for_timeout(600)
        rows = pg.query_selector_all('[data-pr]')
        print('promote rows', len(rows))
        if len(rows) > 1:
            rows[1].click(); pg.wait_for_timeout(700); shot(pg, '26_promote_1star')
        else:
            shot(pg, '26_promote_1star')
        # 처분 확인창 (실행하지 않음)
        pg.wait_for_selector('[data-pg]', timeout=3000)
        pg.query_selector_all('[data-pg]')[0].click(); pg.wait_for_timeout(600)
        shot(pg, '27_purge_confirm')
        pg.click('[data-x="no"]'); pg.wait_for_timeout(400)
        close_ov(pg)

        # 훈련소 — 테레헨 감정 (위장 C)
        pg.click('[data-fac="training"]'); pg.wait_for_timeout(600)
        idx = pg.evaluate("""() => { const bs=[...document.querySelectorAll('[data-ap]')];
            const hit=bs.findIndex(b=>{const li=b.closest('.li'); return li && li.textContent.includes('테레헨');});
            return hit; }""")
        print('appraise idx', idx)
        if idx >= 0:
            pg.locator('[data-ap]').nth(idx).click(); pg.wait_for_timeout(800); shot(pg, '28_appraise_terehen')
            close_ov(pg)
        close_ov(pg)

        # 가방 — 검집 상세 아이콘 크기
        pg.evaluate("() => window.__app.openBag()"); pg.wait_for_timeout(500)
        pg.click('[data-bt="treasure"]'); pg.wait_for_timeout(300)
        if pg.query_selector('[data-bi="it_hilts"]'):
            pg.click('[data-bi="it_hilts"]'); pg.wait_for_timeout(500); shot(pg, '29_bag_hilts_detail')
        close_ov(pg)

        # 7층 6v6 교전
        pg.click('[data-fac="tower"]'); pg.wait_for_timeout(500)
        pg.click('[data-f="7"]'); pg.wait_for_timeout(1000)
        pg.evaluate("() => { const b=document.querySelector('[data-m=\"speed\"]'); if(b) b.click(); }")
        got = False
        for i in range(150):
            if pg.query_selector('#cfield'): got = True; break
            pg.wait_for_timeout(400)
        print('floor7 clash', got)
        if got:
            for i in range(6):
                pg.wait_for_timeout(650); shot(pg, '30_clash7_%02d' % i)
        log = pg.inner_text('.feed') if pg.query_selector('.feed') else ''
        print('feed:', log.replace('\n', ' | ')[:300])
        print('ERRORS', json.dumps(errors, ensure_ascii=False))
        b.close()
finally:
    srv.terminate()
print('shots', len(shots))
