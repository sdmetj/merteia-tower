#!/usr/bin/env python3
"""지도 화면 스크린샷 — 1층(섬멸) / 3층(거점) / 11층(실내)."""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT='/workspace/merteia-tower'; PORT=8790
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
        def start(floor):
            pg.evaluate("() => { try { window.__app.go('hub'); } catch (e) {} }")
            pg.wait_for_timeout(500)
            pg.evaluate("(f) => { const G=window.__game; G.progress.bestFloor=f; G.progress.cleared=[1,2,3,4,5,6,7,8,9,10].filter(x=>x<f); G.sanctum.lv=6; window.__app.refresh(); }", floor)
            pg.wait_for_timeout(500)
            pg.click('[data-fac="tower"]'); pg.wait_for_timeout(600)
            pg.click('[data-f="%d"]'%floor); pg.wait_for_timeout(1100)
            pg.evaluate("() => { const m=window.__game.map; if(m){ m.insight=2; m.patrols.forEach(p=>p.spotted=true); } }")
            pg.wait_for_timeout(700)
        start(1); pg.screenshot(path=OUT+'/20_map_floor1.png')
        # 경로 지정 상태 연출
        pg.evaluate("() => { const G=window.__game; G.master.interference=100; }")
        pg.evaluate("() => document.querySelector('[data-m=\"route\"]').click()"); pg.wait_for_timeout(150)
        xy=pg.evaluate("""() => { const c=document.querySelector('#mapcanvas').getBoundingClientRect(); const W=c.width,H=c.height,px=W*0.06,py=H*0.13,pw=W*0.88,ph=H*0.74;
          const n=window.__game.map.nodes.filter(x=>x.type==='goal')[0]; return {x:c.left+px+n.x*pw,y:c.top+py+n.y*ph}; }""")
        pg.mouse.click(xy['x'],xy['y']); pg.wait_for_timeout(600)
        pg.screenshot(path=OUT+'/21_map_route_path.png')
        start(3); pg.screenshot(path=OUT+'/22_map_floor3_capture.png')
        pg.evaluate("() => { window.__app.go('hub'); }"); pg.wait_for_timeout(900)
        start(11); pg.screenshot(path=OUT+'/23_map_floor11_hall.png')
        print('ERRORS', errs)
        b.close()
finally:
    srv.terminate()
