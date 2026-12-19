import sys, json, http.server, threading, socketserver, functools, os
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
SH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')
errors = []
def shot(pg, n): pg.screenshot(path=f'{SH}/{n}.png')
def tapbtn(pg, text):
    pg.locator('.btn', has_text=text).first.click()
def run(theme='neon', lang='en', shots=True):
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.add_init_script(f"localStorage.setItem('gti.settings', JSON.stringify({{theme:'{theme}', lang:'{lang}'}}))")
        pg.goto(f'http://127.0.0.1:{port}/index.html')
        pg.wait_for_timeout(300)
        if shots: shot(pg, f'00_splash_{theme}')
        pg.wait_for_selector('#splash', state='detached', timeout=5000)
        if shots: shot(pg, f'01_home_{theme}')
        pg.locator('.btn.big').click()
        names = ['Ana', 'Ben', 'Carlo', 'Dina', 'Eli', 'Fe']
        for n in names:
            pg.fill('input[type=text]', n); pg.keyboard.press('Enter'); pg.wait_for_timeout(60)
        # duplicate / empty checks
        pg.fill('input[type=text]', ' ana '); pg.keyboard.press('Enter')
        assert pg.locator('.prow').count() == 6, 'duplicate name was accepted'
        if shots: shot(pg, f'02_players_{theme}')
        pg.locator('.btn', has_text='Next' if lang == 'en' else 'Susunod').click()
        pg.wait_for_timeout(200)
        if shots: shot(pg, f'03_setup_{theme}')
        # pick a second category, timer 1 min
        pg.locator('.cat').nth(1).click()
        pg.locator('.cat').nth(2).click()
        if shots:
            pg.evaluate("document.querySelector('.scroll').scrollTop=900"); shot(pg, f'04_setup2_{theme}')
        pg.locator('.foot .btn').click()
        pg.wait_for_timeout(250)
        # reveal flow
        G = lambda: pg.evaluate('window.__gti.G')
        g = G(); assert len(g['order']) == 6
        for i in range(6):
            if i == 0 and shots: shot(pg, f'05_pass_{theme}')
            pg.locator('.foot .btn').last.click()                      # I'm X
            card = pg.locator('.holdcard')
            box = card.bounding_box()
            pg.mouse.move(box['x'] + 50, box['y'] + 50); pg.mouse.down()
            pg.wait_for_timeout(200)
            assert 'open' in card.get_attribute('class')
            if shots and i < 2: shot(pg, f'06_hold{i}_{theme}')
            pg.mouse.up(); pg.wait_for_timeout(100)
            assert 'open' not in card.get_attribute('class'), 'card must hide on release'
            pg.locator('.btn.good').click(); pg.wait_for_timeout(120)
        pg.wait_for_selector('#tm')
        if shots: shot(pg, f'07_game_{theme}')
        g = G(); assert g['phase'] == 'discuss'
        first = pg.locator('.speaker .nm').inner_text()
        nxt_before = pg.locator('.speaker .muted').inner_text()
        pg.locator('.btn.alt', has_text='▶').first.click() if False else pg.locator('.card .btn.alt').click()
        assert pg.locator('.speaker .nm').inner_text() != first
        # back button asks for confirmation (browser popstate path)
        pg.go_back() if False else pg.evaluate("history.back()")
        pg.wait_for_timeout(200)
        assert pg.locator('.sheet').count() == 1, 'leave confirmation expected'
        if shots: shot(pg, f'08_leave_{theme}')
        pg.locator('.sheet .btn.alt').click()   # stay
        # vote (secret): everyone votes for the first impostor
        pg.locator('.btn.big').click(); pg.wait_for_timeout(150)
        for i in range(6):
            g = G(); imps = [p for p in g['players'] if p['role'] == 'imp']
            voter = g['vote']['voters'][g['vote']['idx']]
            target = [p for p in g['players'] if p['id'] != voter and p['role'] == 'imp'][0] if True else None
            if target is None: target = [p for p in g['players'] if p['id'] != voter][0]
            pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(80)
            if i == 0 and shots: shot(pg, f'09_votepick_{theme}')
            idx = [p['id'] for p in g['players'] if p['id'] != voter].index(target['id']) if False else None
            pg.locator('.vopt', has_text=target['name']).click()
            pg.locator('.btn').last.click(); pg.wait_for_timeout(120)
        pg.wait_for_timeout(1600)
        if shots: shot(pg, f'10_result_{theme}')
        g = G(); assert g['history'][-1]['wasImpostor'] is True
        pg.locator('.foot .btn').click(); pg.wait_for_timeout(300)
        g = G()
        if g['phase'] == 'guess':
            if shots: shot(pg, f'11_guess_{theme}')
            pg.locator('.btn.bad').click(); pg.wait_for_timeout(200)
        # finish: keep voting impostors until the game ends
        guard = 0
        while G()['phase'] != 'over' and guard < 6:
            guard += 1
            pg.locator('.btn.big').click(); pg.wait_for_timeout(150)
            g = G()
            while pg.locator('.vopt').count() == 0 or True:
                g = G()
                if g['phase'] != 'vote': break
                V = g['vote']; voter = V['voters'][V['idx']]
                pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(60)
                tgt = [p for p in g['players'] if p['alive'] and p['id'] != voter and p['role'] == 'imp']
                tgt = tgt[0] if tgt else [p for p in g['players'] if p['alive'] and p['id'] != voter][0]
                pg.locator('.vopt', has_text=tgt['name']).click(); pg.locator('.btn').last.click(); pg.wait_for_timeout(100)
            pg.wait_for_timeout(1500)
            pg.locator('.foot .btn').click(); pg.wait_for_timeout(250)
            if G()['phase'] == 'guess':
                pg.locator('.btn.bad').click(); pg.wait_for_timeout(200)
        pg.wait_for_timeout(500)
        assert G()['phase'] == 'over' and G()['winner'] == 'civ'
        if shots: shot(pg, f'12_end_{theme}')
        pg.evaluate("document.querySelector('.scroll').scrollTop=2000"); 
        if shots: shot(pg, f'13_end2_{theme}')
        # scoreboard + settings + help + packs
        pg.locator('.top .icon-btn').last.click(); pg.wait_for_timeout(200)
        if shots: shot(pg, f'14_scores_{theme}')
        assert int(pg.locator('.score .pts').first.inner_text()) >= 2
        pg.locator('.top .icon-btn').first.click(); pg.wait_for_timeout(150)   # back to end screen
        pg.locator('.top .icon-btn').first.click(); pg.wait_for_timeout(250)   # end -> home
        assert pg.locator('.home').count() == 1
        icons = pg.locator('.homebar .icon-btn')
        for i, name in enumerate(['settings', 'help', 'packs', 'scores', 'whatsnew']):
            icons.nth(i).click(); pg.wait_for_timeout(250)
            if shots: shot(pg, f'15_{name}_{theme}')
            pg.locator('.top .icon-btn').first.click(); pg.wait_for_timeout(150)
        if lang != 'en': b.close(); return
        # settings interactions
        icons.nth(0).click(); pg.wait_for_timeout(150)
        pg.locator('.seg button', has_text='Detective Noir').click(); pg.wait_for_timeout(100)
        assert pg.evaluate("document.body.dataset.theme") == 'noir'
        if shots: shot(pg, f'16_noir_settings')
        pg.evaluate("document.querySelector('.scroll').scrollTop=700")
        if shots: shot(pg, f'17_settings_look')
        # custom pack create + import/export roundtrip
        pg.locator('.top .icon-btn').first.click(); pg.wait_for_timeout(100)
        icons.nth(2).click(); pg.wait_for_timeout(150)
        pg.locator('.foot .btn').click(); pg.wait_for_timeout(150)
        pg.fill('input[placeholder="Pack name"]', 'Barkada'); pg.fill('textarea', 'Tito Boy | Tito Ben\nAte Bing | Ate Bong\nKuya Jun')
        pg.locator('.foot .btn').click(); pg.wait_for_timeout(200)
        assert pg.locator('.prow').count() == 1
        pg.locator('.btn', has_text='Export').click(); pg.wait_for_timeout(150)
        data = pg.locator('.sheet textarea').input_value(); assert 'gti-pack' in data and 'Tito Boy' in data
        pg.locator('.sheet .btn.alt').click()
        pg.locator('.btn', has_text='Import').click(); pg.wait_for_timeout(100)
        pg.fill('.sheet textarea', data); pg.locator('.sheet .btn').last.click(); pg.wait_for_timeout(200)
        assert pg.locator('.prow').count() == 2, 'import should add a renamed copy'
        if shots: shot(pg, f'18_packs')
        pg.fill('.sheet textarea', 'nope') if pg.locator('.sheet').count() else None
        b.close()
for th in sys.argv[1:] or ['neon']:
    run(th, 'en', True)
run('light', 'tl', False)
print('ERRORS:', errors if errors else 'none')
