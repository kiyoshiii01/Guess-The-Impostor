import os, json, http.server, threading, socketserver
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www')
SH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
errors = []
def fresh(p, players, cfg, settings=None):
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pl = [{'name': n, 'emoji': e, 'color': c} for n, e, c in zip(players, '🦊🐼🐯🐸🐵🦁', ['#ff5d73', '#ff9f43', '#ffd23f', '#6bd66b', '#2ec4b6', '#4cc9f0'])]
    init = "if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');" \
           f"localStorage.setItem('gti.players',{json.dumps(json.dumps(pl))});localStorage.setItem('gti.cfg',{json.dumps(json.dumps(cfg))});localStorage.setItem('gti.settings',{json.dumps(json.dumps(settings or {'nomotion': True}))});}}"
    pg.add_init_script(init)
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_selector('#splash', state='detached', timeout=5000)
    return b, pg
G = lambda pg: pg.evaluate('window.__gti.G')
def reveal_all(pg, n, grab=None):
    seen = []
    for i in range(n):
        pg.locator('.btn').first.click()
        card = pg.locator('.holdcard'); bx = card.bounding_box()
        pg.mouse.move(bx['x'] + 40, bx['y'] + 40); pg.mouse.down(); pg.wait_for_timeout(120)
        seen.append(pg.locator('.holdcard .face').inner_text()); pg.mouse.up(); pg.wait_for_timeout(60)
        pg.locator('.btn.good').click(); pg.wait_for_timeout(80)
    return seen
def vote_secret(pg, pick):
    # pick(voter_id, game) -> target name
    while G(pg)['phase'] == 'vote' and pg.locator('.vopt').count() >= 0:
        g = G(pg); V = g['vote']
        if not V or V.get('quick'): break
        if pg.locator('.banner').count() and not pg.locator('.btn', has_text="I'm").count(): pg.locator('.btn').first.click(); pg.wait_for_timeout(60); continue
        voter = V['voters'][V['idx']]
        pg.locator('.btn').first.click(); pg.wait_for_timeout(50)
        pg.locator('.vopt', has_text=pick(voter, g)).click(); pg.locator('.btn').last.click(); pg.wait_for_timeout(90)
nm = lambda g, pid: [p for p in g['players'] if p['id'] == pid][0]['name']
base = {'cats': ['food'], 'mode': 'elim', 'modeUser': True, 'impostors': 1, 'impAuto': False, 'hideCount': False, 'impKnow': False, 'hint': 'cat', 'undercover': False, 'timer': 1, 'autoVote': True, 'voteStyle': 'secret', 'lastChance': True}
with sync_playwright() as p:
    # A: timer expiry opens voting automatically, survives background (timestamps), resume after reload
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee'], base)
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.locator('.foot .btn').click()
    reveal_all(pg, 4); pg.wait_for_selector('#tm')
    pg.evaluate("window.__gti.G.timer.endAt = Date.now() + 90000"); pg.wait_for_timeout(300)
    pg.evaluate("window.__gti.G.timer.endAt = Date.now() - 5000")  # simulates time passing in background
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(900)
    assert G(pg)['phase'] == 'vote', 'timer end should open voting'
    print('A1 timer expiry -> voting OK')
    b.close()
    # B: resume mid-game after reload
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee'], dict(base, timer=0))
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.locator('.foot .btn').click()
    reveal_all(pg, 2)   # leave in the middle of the reveal
    w1 = G(pg)['word']['text']; idx = G(pg)['revealIdx']; pg.reload(); pg.wait_for_selector('#splash', state='detached')
    pg.locator('.btn.good').click(); pg.wait_for_timeout(200)
    assert G(pg)['word']['text'] == w1 and G(pg)['revealIdx'] == idx == 2, 'resume must restore reveal progress'
    print('B  resume OK (word %s, next reveal %d)' % (w1, idx))
    b.close()
    # C: quick vote + last chance guess (correct) => impostors win by guess; scoreboard updated
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee', 'Eli'], dict(base, timer=0, voteStyle='quick', mode='sudden'))
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.locator('.foot .btn').click()
    reveal_all(pg, 5); pg.locator('.btn.big').click(); pg.wait_for_timeout(150)
    g = G(pg); imp = [x for x in g['players'] if x['role'] == 'imp'][0]
    pg.locator('.vopt', has_text=imp['name']).click(); pg.locator('.sheet .btn').last.click(); pg.wait_for_timeout(1400)
    pg.locator('.foot .btn').click(); pg.wait_for_timeout(250)
    assert G(pg)['phase'] == 'guess'; pg.screenshot(path=f'{SH}/20_guess.png')
    pg.locator('.btn.good').click(); pg.wait_for_timeout(400)
    g = G(pg); assert g['winner'] == 'imp' and g['reason'] == 'guess'
    pg.screenshot(path=f'{SH}/21_end_imp.png'); print('C  quick vote + last-chance guess OK')
    b.close()
    # D: secret-vote tie -> revote -> tie again -> nobody eliminated, game continues to round 2 with same order
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee'], dict(base, timer=0, mode='elim'))
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.locator('.foot .btn').click()
    reveal_all(pg, 4); order0 = G(pg)['order'][:]
    pg.locator('.btn.big').click(); pg.wait_for_timeout(150)
    ring = {'Ana': 'Ben', 'Ben': 'Ana', 'Carl': 'Dee', 'Dee': 'Carl'}
    def pick(voter, g): return ring[nm(g, voter)]
    for round_ in range(2):
        for i in range(4):
            g = G(pg); V = g['vote']; voter = V['voters'][V['idx']]
            pg.locator('.btn').first.click(); pg.wait_for_timeout(50)
            tgt = pick(voter, g)
            if tgt not in [nm(g, c) for c in V['cands']]: tgt = [nm(g, c) for c in V['cands'] if c != voter][0]
            pg.locator('.vopt', has_text=tgt).click(); pg.locator('.btn').last.click(); pg.wait_for_timeout(100)
        if round_ == 0:
            pg.wait_for_timeout(150); assert pg.locator('.banner').count() == 1; pg.screenshot(path=f'{SH}/22_revote.png')
            pg.locator('.btn').last.click(); pg.wait_for_timeout(100)
    pg.wait_for_timeout(300); g = G(pg)
    assert g['history'][-1]['result'] == 'tie' and all(x['alive'] for x in g['players']) and g['winner'] is None
    pg.locator('.foot .btn').click(); pg.wait_for_timeout(250)
    g = G(pg); assert g['round'] == 2 and g['order'] == order0 and g['phase'] == 'discuss'
    print('D  tie -> revote -> no elimination, same order in round 2 OK')
    b.close()
    # E: undercover (impostor not told) and similar-word hint
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee', 'Eli'], dict(base, timer=0, undercover=True))
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.locator('.foot .btn').click()
    seen = reveal_all(pg, 5); g = G(pg)
    assert not any('IMPOSTOR' in s for s in seen), 'undercover impostor must not see IMPOSTOR'
    assert sum(1 for s in seen if g['word']['similar'] in s) == 1
    print('E1 undercover OK'); b.close()
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee', 'Eli'], dict(base, timer=0, hint='sim'))
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.locator('.foot .btn').click()
    seen = reveal_all(pg, 5); g = G(pg)
    imp_text = [s for s in seen if 'IMPOSTOR' in s][0]; assert g['word']['similar'] in imp_text
    print('E2 similar-word hint OK'); b.close()
print('ERRORS:', errors if errors else 'none')
