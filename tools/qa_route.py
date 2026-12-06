#!/usr/bin/env python3
"""경로 지정(전술소 경로) 실클릭 검증 — 이동 중/정지 중 모두 뒤로 튀지 않는지."""
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright
ROOT='/workspace/merteia-tower'; PORT=8789
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1.2)
errs=[]
def node_xy(pg, node_id):
    return pg.evaluate("""(id) => {
      const c=document.querySelector('#mapcanvas').getBoundingClientRect();
      const W=c.width,H=c.height,px=W*0.06,py=H*0.13,pw=W*0.88,ph=H*0.74;
      const n=window.__game.map.nodes.filter(x=>x.id===id)[0];
      return {x:c.left+px+n.x*pw, y:c.top+py+n.y*ph};
    }""", node_id)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(); ctx=b.new_context(viewport={'width':852,'height':393},device_scale_factor=2,locale='ko-KR')
        pg=ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.goto('http://127.0.0.1:%d/?reset=1'%PORT, wait_until='networkidle'); pg.wait_for_timeout(1200)
        pg.click('.choice .pick'); pg.wait_for_timeout(400)
        pg.click('[data-x="go"]'); pg.wait_for_timeout(1200)
        pg.evaluate("() => { const G=window.__game; G.sanctum.lv=3; window.__app.refresh(); }"); pg.wait_for_timeout(600)
        pg.click('[data-fac="tower"]'); pg.wait_for_timeout(600)
        pg.click('[data-f="1"]'); pg.wait_for_timeout(900)
        pg.evaluate("() => { window.__game.master.interference = 100; }")

        # A) 이동 중 클릭
        for _ in range(20):
            st=pg.evaluate("() => window.__game.map.squad.moving")
            if st: break
            pg.wait_for_timeout(120)
        pre=pg.evaluate("() => { const m=window.__game.map; return {node:m.squad.node, to:m.squad.to, moving:m.squad.moving}; }")
        target='n5_1'
        pg.evaluate("() => document.querySelector('[data-m=\"route\"]').click()"); pg.wait_for_timeout(150)
        xy=node_xy(pg,target); pg.mouse.click(xy['x'],xy['y']); pg.wait_for_timeout(250)
        post=pg.evaluate("() => { const m=window.__game.map; return {node:m.squad.node, to:m.squad.to, moving:m.squad.moving, goal:m.squad.goal, pathLen:m.squad.path.length, magic:window.__game.master.interference}; }")
        toasts=pg.evaluate("() => Array.from(document.querySelectorAll('#toast .t')).map(t=>t.textContent)")
        print('A_moving', pre, '->', post, 'toasts', toasts)
        pg.screenshot(path='/workspace/qa/v41/11_route_click.png')

        # B) 정지 중 클릭: 다른 노드로
        pg.wait_for_timeout(2500)
        if pg.query_selector('#cfield'):
            pg.evaluate("() => document.querySelector('[data-ci=\"retreat\"]').click()"); pg.wait_for_timeout(1300)
            if pg.query_selector('#overlay.on [data-x=\"1\"]'): pg.click('#overlay.on [data-x=\"1\"]'); pg.wait_for_timeout(800)
        if pg.query_selector('#mapcanvas'):
            pre2=pg.evaluate("() => { const m=window.__game.map; return {node:m.squad.node, moving:m.squad.moving, goal:m.squad.goal}; }")
            pg.evaluate("() => document.querySelector('[data-m=\"route\"]').click()"); pg.wait_for_timeout(150)
            xy=node_xy(pg,'n1_1'); pg.mouse.click(xy['x'],xy['y']); pg.wait_for_timeout(300)
            post2=pg.evaluate("() => { const m=window.__game.map; return {node:m.squad.node, moving:m.squad.moving, goal:m.squad.goal, pathLen:m.squad.path.length}; }")
            print('B_idle', pre2, '->', post2)
            pg.screenshot(path='/workspace/qa/v41/12_route_idle.png')
        print('ERRORS', errs)
        b.close()
finally:
    srv.terminate()
