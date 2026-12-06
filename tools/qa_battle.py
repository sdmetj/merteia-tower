#!/usr/bin/env python3
"""교전·결과 시트 스크린샷 — 문구 확인."""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT='/workspace/merteia-tower'; PORT=8792
OUT='/workspace/qa/v41'; os.makedirs(OUT, exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1.2)
errs=[]
try:
    with sync_playwright() as p:
        b=p.chromium.launch(); ctx=b.new_context(viewport={'width':852,'height':393},device_scale_factor=2,locale='ko-KR')
        pg=ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.goto('http://127.0.0.1:%d/?reset=1'%PORT, wait_until='networkidle'); pg.wait_for_timeout(1200)
        pg.click('.choice .pick'); pg.wait_for_timeout(400)
        pg.click('[data-x="go"]'); pg.wait_for_timeout(1200)
        pg.evaluate("() => { const G=window.__game; G.sanctum.lv=3; window.__app.refresh(); }"); pg.wait_for_timeout(500)
        pg.click('[data-fac="tower"]'); pg.wait_for_timeout(600)
        pg.click('[data-f="1"]'); pg.wait_for_timeout(900)
        got=False
        for i in range(70):
            if pg.query_selector('#cfield'): got=True; break
            pg.wait_for_timeout(250)
        print('clash', got)
        if got:
            for i in range(3):
                pg.wait_for_timeout(1400)
                pg.screenshot(path=OUT+'/30_clash_%d.png'%i)
            # 결과 시트까지 대기
            for i in range(90):
                if pg.query_selector('#overlay.on .sheet'):
                    break
                pg.wait_for_timeout(400)
                pg.screenshot(path=OUT+'/31_clash_tail.png')
        print('sheet', pg.inner_text('#overlay.on .body')[:200].replace('\n',' ') if pg.query_selector('#overlay.on .body') else 'none')
        pg.screenshot(path=OUT+'/32_result_sheet.png')
        if pg.query_selector('#overlay.on [data-x="b"]'):
            pg.click('#overlay.on [data-x="b"]'); pg.wait_for_timeout(900)
            pg.screenshot(path=OUT+'/33_back_hub.png')
        print('ERRORS', errs)
        b.close()
finally:
    srv.terminate()
