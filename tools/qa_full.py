#!/usr/bin/env python3
"""V4 전 화면 QA — 852×393 실제 클릭, 콘솔 에러 수집, 스크린샷."""
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

ROOT = '/workspace/merteia-tower'
PORT = 8772
OUT = '/workspace/qa/v4'
os.makedirs(OUT, exist_ok=True)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                       cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
errors, shots, steps = [], [], []

def log(*a): print(*a, flush=True)

def shot(pg, name):
    path = os.path.join(OUT, name + '.png')
    pg.screenshot(path=path)
    shots.append(path)
    return path

def click(pg, sel, wait=450, name=None, timeout=8000):
    pg.wait_for_selector(sel, state='visible', timeout=timeout)
    pg.click(sel)
    pg.wait_for_timeout(wait)
    if name: shot(pg, name)

def close_overlay(pg):
    if pg.query_selector('#overlay.on .backdrop'):
        try:
            pg.click('#overlay.on .backdrop', position={'x': 4, 'y': 4}, timeout=1500)
        except Exception:
            pg.keyboard.press('Escape')
        pg.wait_for_timeout(250)

def try_click(pg, sel, wait=450, name=None, timeout=2500):
    try:
        pg.wait_for_selector(sel, state='visible', timeout=timeout)
        pg.click(sel)
        pg.wait_for_timeout(wait)
        if name: shot(pg, name)
        return True
    except Exception as e:
        steps.append('SKIP ' + sel + ' — ' + type(e).__name__)
        return False

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 852, 'height': 393}, device_scale_factor=2, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.goto('http://127.0.0.1:%d/?reset=1&dev=1' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(1400)

        click(pg, '.choice .pick', 500, '01_starter_pick')
        click(pg, '[data-x="go"]', 1500, '02_hub_lv3_shabby')

        # 설정 → 개발 도구 (성역 Lv6, 만렙, 승급석, 검집)
        click(pg, '[data-a="settings"]', 400, '03_settings')
        for dev in ['clear', 'maxlv', 'promote', 'item']:
            close_overlay(pg)
            if not pg.query_selector('#overlay.on'):
                pg.click('[data-a="settings"]'); pg.wait_for_timeout(300)
            try_click(pg, '[data-dev="%s"]' % dev, 450, None)
        close_overlay(pg)
        pg.wait_for_timeout(700)
        shot(pg, '04_hub_lv6_grand')

        # 소환 10연차
        click(pg, '[data-tab="summon"]', 700, '05_summon')
        click(pg, '[data-s="10"]', 1600, '06_summon_10')
        log('summon summary:', pg.inner_text('#summonResult .sum') if pg.query_selector('#summonResult .sum') else '?')
        click(pg, '.sr-close', 700, None)

        # 영웅 목록 → 상세
        click(pg, '[data-tab="heroes"]', 700, '07_heroes')
        click(pg, '.hcard', 600, '08_hero_detail')
        close_overlay(pg)

        # 탑의 문 → 층 목록
        click(pg, '[data-tab="hub"]', 1200, None)
        click(pg, '[data-fac="tower"]', 700, '09_floors')
        click(pg, '[data-f="1"]', 1600, '10_map_floor1')

        # 교전 대기
        pg.wait_for_timeout(1500)
        pg.evaluate("() => { const b=document.querySelector('[data-m=\"speed\"]'); if(b) b.click(); }")
        got = False
        for i in range(120):
            if pg.query_selector('#cfield'):
                got = True; break
            pg.wait_for_timeout(500)
        log('clash reached:', got)
        if got:
            pg.wait_for_timeout(500)
            shot(pg, '11_clash_start')
            for i in range(10):
                pg.wait_for_timeout(700)
                shot(pg, '12_clash_%02d' % i)
            # 결과 시트까지
            for i in range(40):
                if pg.query_selector('#overlay.on .sheet'):
                    break
                pg.wait_for_timeout(500)
            shot(pg, '13_clash_result')
            try_click(pg, '[data-x="1"]', 900, None)
            # 정산 시트
            for i in range(20):
                if pg.query_selector('#overlay.on .sheet'):
                    break
                pg.wait_for_timeout(400)
            shot(pg, '14_map_result')
            try_click(pg, '[data-x="b"]', 1200, None)
        else:
            shot(pg, '11_map_stuck')

        # 정치
        click(pg, '[data-tab="politics"]', 700, '15_politics')
        # 합성제단 (Lv6) / 승급 의식
        click(pg, '[data-tab="hub"]', 900, None)
        click(pg, '[data-fac="altar"]', 700, '16_altar')
        try_click(pg, '[data-pr]', 700, '17_promote')
        close_overlay(pg)
        # 서브마스터
        try_click(pg, '[data-fac="submaster"]', 700, '18_submaster')
        try_click(pg, '[data-app]', 700, None)
        close_overlay(pg)
        # 훈련소 감정
        try_click(pg, '[data-fac="training"]', 700, '19_training')
        try_click(pg, '[data-ap]', 700, '20_appraise')
        close_overlay(pg)

        # 가방 — 검집 → 테레헨
        click(pg, '[data-a="bag"]', 600, '21_bag')
        try_click(pg, '[data-bt="treasure"]', 500, None)
        try_click(pg, '[data-bi="it_hilts"]', 500, '22_bag_hilts')
        try_click(pg, '[data-target-item]', 600, None)
        # 대상 목록에서 테레헨 찾기
        idx = pg.evaluate("""() => {
          const bs=[...document.querySelectorAll('[data-ih]')];
          const hit=bs.find(b=>b.textContent.includes('테레헨'));
          return hit? bs.indexOf(hit): -1; }""")
        log('terehen index', idx)
        if idx >= 0:
            pg.locator('[data-ih]').nth(idx).click()
            pg.wait_for_timeout(1000)
            shot(pg, '23_terchen_awaken')
            try_click(pg, '.cine [data-x="1"]', 900, '24_hero_after_awaken')

        log('ERRORS:', json.dumps(errors, ensure_ascii=False))
        log('SKIPS:', json.dumps(steps, ensure_ascii=False))
        b.close()
finally:
    srv.terminate()
log('shots:', len(shots))
