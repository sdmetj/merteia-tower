#!/usr/bin/env python3
"""V4.2 QA — 합성제단 영웅 합성(강화·조합) 실클릭 검증, 852×393."""
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright

ROOT = '/workspace/merteia-tower'; PORT = 8791
OUT = os.environ.get('QA_OUT', '/workspace/qa/v42'); os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('QA_BASE', '')
srv = None
if not BASE:
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                           cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    BASE = 'http://127.0.0.1:%d' % PORT
errors, bad, shots, fails = [], [], [], []


def check(name, cond, extra=''):
    print(('OK ' if cond else 'FAIL ') + name + ((' — ' + str(extra)) if extra else ''))
    if not cond:
        fails.append(name)


def shot(pg, n):
    p = os.path.join(OUT, n + '.png'); pg.screenshot(path=p); shots.append(p); return p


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
        pg.on('response', lambda r: bad.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)

        pg.goto(BASE + '/?reset=1', wait_until='networkidle'); pg.wait_for_timeout(1600)
        check('data-build v4.2.0', pg.get_attribute('#app', 'data-build') == 'v4.2.0', pg.get_attribute('#app', 'data-build'))
        pg.click('.choice .pick'); pg.wait_for_timeout(500)
        pg.click('[data-x="go"]'); pg.wait_for_timeout(1200)
        shot(pg, '01_hub')

        # 재료 확보 — 무료 10연차 2회
        pg.evaluate("() => { window.__game.wallet.frag = 3000; window.__game.wallet.gold = 20000; }")
        for i in range(2):
            pg.evaluate("() => window.__app.act({ type: 'SUMMON', ten: true })")
            pg.wait_for_timeout(900)
            if pg.query_selector('#summonResult.on .sr-close'):
                pg.click('#summonResult.on .sr-close'); pg.wait_for_timeout(400)
        close_ov(pg)
        roster = pg.evaluate("() => ({ n: window.__game.order.length, names: window.__game.order.map(id => window.__game.heroes[id].name) })")
        check('소환으로 로스터 확보', roster['n'] >= 12, str(roster['n']))

        # 1) 합성제단 열기 — 탭 3종
        pg.click('[data-fac="altar"]'); pg.wait_for_timeout(600)
        tabs = pg.eval_on_selector_all('#overlay.on [data-tab]', 'els => els.map(e => e.textContent)')
        check('합성제단 탭 3종', tabs == ['영웅 합성', '승급 의식', '징벌 처분'], tabs)
        check('기본 탭 = 영웅 합성', pg.eval_on_selector('#overlay.on [data-tab]', 'e => e.classList.contains("on")'))
        check('강화/조합 모드 존재', len(pg.query_selector_all('#overlay.on [data-mode]')) == 2)
        shot(pg, '02_altar_synth')

        # 2) 강화 합성 — 베이스 + 재료 2
        base_id = pg.evaluate("() => window.__game.order[0]")
        pg.click('#overlay.on [data-base="%s"]' % base_id); pg.wait_for_timeout(350)
        mats = pg.eval_on_selector_all('#overlay.on [data-mat]', 'els => els.slice(0,2).map(e => e.getAttribute("data-mat"))')
        check('재료 후보 노출', len(mats) >= 2, solid := len(mats))
        for mid in mats:
            pg.click('#overlay.on [data-mat="%s"]' % mid); pg.wait_for_timeout(200)
        foot = pg.inner_text('#overlay.on .foot')
        print('BOOST_FOOT:', foot.replace('\n', ' | '))
        check('강화 비용 미리보기', '경험 +' in foot and '공포 +' in foot, foot[:80])
        shot(pg, '03_boost_pick')
        before = pg.evaluate("""(args) => { const G = window.__game; const h = G.heroes[args.base];
            return { n: G.order.length, gold: G.wallet.gold, fear: G.sanctum.fear, lv: h.level, exp: h.exp,
                     bonus: h.synthBonus || null, hasMats: args.mats.every(id => !!G.heroes[id]) }; }""", {'base': base_id, 'mats': mats})
        pg.click('#overlay.on [data-exec="boost"]'); pg.wait_for_timeout(800)
        title = pg.inner_text('#overlay.on .sheet .t') if pg.query_selector('#overlay.on .sheet .t') else ''
        check('강화 결과 모달', title == '강화 합성 완료', title)
        shot(pg, '04_boost_result')
        after = pg.evaluate("""(args) => { const G = window.__game; const h = G.heroes[args.base];
            return { n: G.order.length, gold: G.wallet.gold, fear: G.sanctum.fear, lv: h.level, exp: h.exp,
                     bonus: h.synthBonus || null, hasMats: args.mats.every(id => !!G.heroes[id]) }; }""", {'base': base_id, 'mats': mats})
        check('강화: 재료 2명 소멸', (not after['hasMats']) and after['n'] == before['n'] - 2, (before['n'], after['n']))
        check('강화: 금 소모', after['gold'] < before['gold'], (before['gold'], after['gold']))
        check('강화: 공포 상승', after['fear'] > before['fear'], (before['fear'], after['fear']))
        check('강화: 경험/레벨 반영', (after['lv'], after['exp']) != (before['lv'], before['exp']), (before['lv'], after['lv']))
        check('강화: 영구 보정 생성', after['bonus'] and after['bonus']['atk'] > 0, after['bonus'])

        # 3) 결과 모달 → 합성제단 복귀 → 조합 합성
        pg.click('#overlay.on [data-x="altar"]'); pg.wait_for_timeout(500)
        check('합성제단 복귀', pg.inner_text('#overlay.on .sheet .t') == '합성제단')
        pg.click('#overlay.on [data-mode="combine"]'); pg.wait_for_timeout(350)
        shot(pg, '05_combine_mode')
        pg.click('#overlay.on [data-cstar="1"]'); pg.wait_for_timeout(350)
        cmats = pg.eval_on_selector_all('#overlay.on [data-cmat]', 'els => els.map(e => e.getAttribute("data-cmat"))')
        check('조합 재료 후보 3명 이상', len(cmats) >= 3, len(cmats))
        for mid in cmats[:3]:
            pg.click('#overlay.on [data-cmat="%s"]' % mid); pg.wait_for_timeout(180)
        shot(pg, '06_combine_pick')
        cnt_before = pg.evaluate("() => window.__game.order.length")
        pg.click('#overlay.on [data-exec="combine"]'); pg.wait_for_timeout(800)
        title = pg.inner_text('#overlay.on .sheet .t') if pg.query_selector('#overlay.on .sheet .t') else ''
        check('조합 결과 모달', title == '조합 합성 완료', title)
        shot(pg, '07_combine_result')
        got = pg.evaluate("""(args) => {
            const G = window.__game;
            const stayed = args.mats.every(id => !!G.heroes[id]);
            const h = G.heroes[args.base];
            return { n: G.order.length, stayed, star: h ? h.starNow : null, name: h ? h.name : null,
                     names: G.order.map(id => G.heroes[id].name) }; }""", {'mats': cmats[:3], 'base': pg.evaluate("() => window.__game.order[window.__game.order.length-1]")})
        check('조합: 재료 3명 소멸', (not got['stayed']) and got['n'] == cnt_before - 2, (cnt_before, got['n']))
        check('조합: ★2 영웅 획득', got['star'] == 2, (got['name'], got['star']))

        # 4) 승급 의식 · 징벌 처분 탭 렌더
        pg.click('#overlay.on [data-x="altar"]'); pg.wait_for_timeout(500)
        pg.click('#overlay.on [data-tab="promote"]'); pg.wait_for_timeout(350)
        shot(pg, '08_promote_tab')
        check('승급 탭 렌더', '승급' in pg.inner_text('#overlay.on .sheet .body'))
        pg.click('#overlay.on [data-tab="purge"]'); pg.wait_for_timeout(350)
        shot(pg, '09_purge_tab')
        check('징벌 탭 렌더', '징벌' in pg.inner_text('#overlay.on .sheet .body'))
        close_ov(pg)

        # 5) 세로 393×852 스모크
        pg.set_viewport_size({'width': 393, 'height': 852}); pg.wait_for_timeout(600)
        pg.click('[data-fac="altar"]'); pg.wait_for_timeout(500)
        shot(pg, '10_portrait_altar')
        ov = pg.evaluate("() => { const s = document.querySelector('#overlay.on .sheet'); if (!s) return null; const r = s.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight }; }")
        check('세로: 시트 화면 안', ov and ov['w'] <= ov['vw'] and ov['h'] <= ov['vh'], ov)
        close_ov(pg)

        b.close()
finally:
    if srv: srv.terminate()

print('\nCONSOLE_ERRORS', len(errors))
for e in errors[:10]:
    print('  ', e)
print('HTTP_4xx_5xx', len(bad))
for x in bad[:10]:
    print('  ', x)
print('SHOTS', json.dumps(shots, ensure_ascii=False))
check('콘솔 에러 0', len(errors) == 0, len(errors))
check('4xx/5xx 0', len(bad) == 0, len(bad))
if fails:
    print('\nFAILED:', fails)
    sys.exit(1)
print('\nOK V4.2 합성제단 QA 전항목 통과')
