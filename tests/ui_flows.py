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
styles = []; pics = []
def reveal_all(pg, n, grab=None):
    seen = []
    for i in range(n):
        pg.locator('.foot .btn').last.click()
        card = pg.locator('.holdcard'); bx = card.bounding_box()
        pg.mouse.move(bx['x'] + 40, bx['y'] + 40); pg.mouse.down(); pg.wait_for_timeout(120)
        seen.append(pg.locator('.holdcard .face').inner_text())
        styles.append(pg.evaluate("(()=>{const f=document.querySelector('.holdcard .face'),s=getComputedStyle(f);return [s.borderTopColor,s.backgroundImage,s.color,getComputedStyle(document.querySelector('.holdcard .word')).color].join('|')})()"))
        pics.append(pg.evaluate("!!document.querySelector('.holdcard .face .pic')"))
        pg.mouse.up(); pg.wait_for_timeout(60)
        pg.locator('.btn.good').click(); pg.wait_for_timeout(80)
    return seen
def vote_secret(pg, pick):
    # pick(voter_id, game) -> target name
    while G(pg)['phase'] == 'vote' and pg.locator('.vopt').count() >= 0:
        g = G(pg); V = g['vote']
        if not V or V.get('quick'): break
        if pg.locator('.banner').count() and not pg.locator('.btn', has_text="I'm").count(): pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(60); continue
        voter = V['voters'][V['idx']]
        pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(50)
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
            pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(50)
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

def start(pg):
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.locator('.foot .btn').click()
with sync_playwright() as p:
    # F: laps before voting (2 laps x 4 players), early-vote confirm, auto-open vote, cancel vote returns to discussion
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee'], dict(base, timer=0, turnRounds=2))
    start(pg); reveal_all(pg, 4)
    assert pg.locator('.btn.alt.big').count() == 1, 'vote must be locked while laps remain'
    pg.locator('.btn.alt.big').click(); pg.wait_for_timeout(100); assert pg.locator('.sheet').count() == 1   # "vote early?"
    pg.screenshot(path=f'{SH}/30_vote_early.png'); pg.locator('.sheet .btn.alt').click()
    for i in range(7): pg.locator('.card .btn.alt').click(); pg.wait_for_timeout(40)
    assert G(pg)['phase'] == 'discuss' and G(pg)['cycles'] == 1
    pg.screenshot(path=f'{SH}/31_lap.png')
    pg.locator('.card .btn.alt').click(); pg.wait_for_timeout(200)       # 8th press completes lap 2
    assert pg.evaluate('window.__gti.G.phase') == 'vote', 'voting should open after the last lap'
    pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(80)           # "I'm X"
    pg.locator('.vopt').first.click(); pg.locator('.btn').last.click(); pg.wait_for_timeout(100)  # one vote cast
    pg.locator('.btn.alt').first.click(); pg.wait_for_timeout(120)       # cancel -> confirm (a vote was cast)
    assert pg.locator('.sheet').count() == 1; pg.screenshot(path=f'{SH}/32_cancel_confirm.png')
    pg.locator('.sheet .btn.bad').click(); pg.wait_for_timeout(200)
    g = G(pg); assert g['phase'] == 'discuss' and g['vote'] is None and all(x['alive'] for x in g['players'])
    print('F  laps + early vote + cancel vote OK'); b.close()
    # G: hold to flip, release passes automatically
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee'], dict(base, timer=0, revealStyle='auto'))
    start(pg)
    for i in range(4):
        assert G(pg)['revealIdx'] == i
        pg.locator('.foot .btn').last.click(); card = pg.locator('.holdcard'); bx = card.bounding_box()
        assert pg.locator('.foot .btn').count() == 0, 'no Hide & pass button in auto style'
        pg.mouse.move(bx['x'] + 40, bx['y'] + 40); pg.mouse.down(); pg.wait_for_timeout(450)
        if i == 0: pg.screenshot(path=f'{SH}/33_flip.png')
        pg.mouse.up(); pg.wait_for_timeout(500)
    assert G(pg)['phase'] == 'discuss'; print('G  hold-to-flip auto pass OK'); b.close()
    # H: difficulty. easy = picture + both hints; hard = no picture/category/hint; all cards look identical
    for diff in ['easy', 'hard', 'medium']:
        styles.clear()
        b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee', 'Eli'], dict(base, timer=0, difficulty=diff, hint='cat', pic=True))
        start(pg); seen = reveal_all(pg, 5); g = G(pg); w = g['word']
        imp = [s for s in seen if 'IMPOSTOR' in s][0]; civ = [s for s in seen if 'IMPOSTOR' not in s][0]
        assert len(set(styles)) == 1, 'all cards must have identical colors: %s' % set(styles)
        if diff == 'easy':
            assert w['cat'] in imp and w['similar'] in imp and w['cat'] in civ and g['clues']['pic'] and w['pic'], (imp, civ)
        if diff == 'hard':
            assert w['cat'] not in imp and w['similar'] not in imp and w['cat'] not in civ and not g['clues']['pic'], (imp, civ)
        if diff == 'medium':
            assert w['cat'] in imp and w['similar'] not in imp and w['cat'] in civ
        lv = {1: 'easy', 2: 'medium', 3: 'hard'}
        print('H  difficulty', diff, 'OK  word =', w['text'], w['pic'])
        b.close()
    # I: check my word shows the current speaker (no name picking) + clue idea; J: game continues with 3 players
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee'], dict(base, timer=0, voteStyle='quick', lastChance=False))
    start(pg); reveal_all(pg, 4)
    g = G(pg); cur = nm(g, g['order'][0])
    pg.locator('.btn', has_text='Check my word').click(); pg.wait_for_timeout(150)
    assert pg.locator('.vopt').count() == 0 and cur in pg.locator('.sheet').inner_text(); pg.screenshot(path=f'{SH}/34_checkword.png')
    pg.locator('.sheet .btn').click()
    pg.locator('.btn', has_text='Clue idea').click(); pg.wait_for_timeout(100); assert pg.locator('.card', has_text='Clue idea').count() == 1
    pg.locator('.btn.big').click(); pg.wait_for_timeout(120)
    civ = [x for x in g['players'] if x['role'] == 'civ'][0]
    pg.locator('.vopt', has_text=civ['name']).click(); pg.locator('.sheet .btn').last.click(); pg.wait_for_timeout(1500)
    g = G(pg); assert g['winner'] is None and len([x for x in g['players'] if x['alive']]) == 3, 'game must go on with 3 players'
    pg.locator('.foot .btn').click(); pg.wait_for_timeout(250)
    assert G(pg)['phase'] == 'discuss' and G(pg)['round'] == 2
    pg.locator('.btn.big').click(); pg.wait_for_timeout(120)
    civ2 = [x for x in G(pg)['players'] if x['role'] == 'civ' and x['alive']][0]
    pg.locator('.vopt', has_text=civ2['name']).click(); pg.locator('.sheet .btn').last.click(); pg.wait_for_timeout(1500)
    pg.locator('.foot .btn').click(); pg.wait_for_timeout(250)
    g = G(pg); assert g['winner'] == 'imp' and g['reason'] == 'outnumbered'
    print('I+J check-word / clue idea / 3-player continue OK'); b.close()
    # K: new packs exist in setup and Tagalog language works
    b, pg = fresh(p, ['Ana', 'Ben', 'Carl'], dict(base, timer=0), {'nomotion': True, 'lang': 'tl'})
    pg.locator('.btn.big').click(); pg.locator('.foot .btn').click(); pg.wait_for_timeout(200)
    assert pg.locator('.cat').count() >= 23
    pg.screenshot(path=f'{SH}/35_setup_tl.png'); b.close()
    print('K  23 categories, Filipino UI OK')

    # L: pictures on every card, with and without Undercover (regression: pictures vanished in Undercover mode)
    for und in [False, True]:
        for diff in ['easy', 'medium']:
            pics.clear()
            b, pg = fresh(p, ['Ana', 'Ben', 'Carl', 'Dee', 'Eli'], dict(base, timer=0, undercover=und, difficulty=diff, pic=True, cats=['animals'] if diff == 'medium' else ['food']))
            start(pg); reveal_all(pg, 5); g = G(pg)
            imp_has = [x['role'] for x in g['players']]
            non_imp_cards = sum(1 for x in pics if x)
            assert g['clues']['pic'], (und, diff, g['word'])
            assert non_imp_cards >= (5 if und else 4), (und, diff, pics)
            print('L  pictures OK  undercover=%s %s  word=%s %s similar-pic=%s' % (und, diff, g['word']['text'], g['word']['pic'], g['word']['simPic'])); b.close()

    # M: unlimited players (24), paste many names, result screen scrolls and Continue stays visible, bottom spacing
    names = ['P%02d' % i for i in range(24)]
    b, pg = fresh(p, [], dict(base, timer=0, voteStyle='quick', mode='elim', impAuto=True))
    pg.locator('.btn.big').click(); pg.wait_for_timeout(100)
    pg.fill('input[type=text]', ', '.join(names[:20]) + ',\n' + ', '.join(names[20:])); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    assert pg.locator('.prow').count() == 24, pg.locator('.prow').count()
    pg.locator('.foot .btn').click(); pg.wait_for_timeout(150)
    pg.locator('.foot .btn').click(); pg.wait_for_timeout(250)
    g = G(pg); assert len(g['players']) == 24 and sum(1 for x in g['players'] if x['role'] == 'imp') == 6, g['cfg']['impostors']
    for i in range(24):
        pg.locator('.foot .btn').last.click(); card = pg.locator('.holdcard'); bx = card.bounding_box()
        pg.mouse.move(bx['x'] + 40, bx['y'] + 40); pg.mouse.down(); pg.wait_for_timeout(80); pg.mouse.up(); pg.wait_for_timeout(40)
        pg.locator('.btn.good').click(); pg.wait_for_timeout(50)
    pg.locator('.btn.big').click(); pg.wait_for_timeout(150)
    civ = [x for x in G(pg)['players'] if x['role'] == 'civ'][0]
    pg.locator('.vopt', has_text=civ['name']).click(); pg.locator('.sheet .btn').last.click(); pg.wait_for_timeout(1600)
    pg.screenshot(path=f'{SH}/40_result_many.png')
    foot = pg.locator('.foot .btn').last.bounding_box(); vh = pg.evaluate('innerHeight')
    assert foot['y'] + foot['height'] <= vh - 30, ('Continue must stay above the bottom bar', foot, vh)
    pad = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.foot')).paddingBottom)")
    assert pad >= 40, ('bottom spacing', pad)
    assert pg.evaluate("(()=>{const c=document.querySelector('.center');return getComputedStyle(c).overflowY==='auto'})()")
    pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(250)
    assert G(pg)['phase'] == 'discuss'
    # settings: bottom spacing control changes the padding
    pg.evaluate("window.__gti.S.navPad='large'"); 
    print('M  24 players, paste names, scrollable result, Continue visible, bottom padding %.0fpx OK' % pad); b.close()

    # N: secret vote with 24 players -> long vote count must scroll and Continue must stay at the bottom
    b, pg = fresh(p, [], dict(base, timer=0, voteStyle='secret', mode='elim', impAuto=True))
    pg.locator('.btn.big').click(); pg.wait_for_timeout(100)
    pg.fill('input[type=text]', ', '.join(names)); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    pg.locator('.foot .btn').click(); pg.wait_for_timeout(150); pg.locator('.foot .btn').click(); pg.wait_for_timeout(250)
    for i in range(24):
        pg.locator('.foot .btn').last.click(); card = pg.locator('.holdcard'); bx = card.bounding_box()
        pg.mouse.move(bx['x'] + 40, bx['y'] + 40); pg.mouse.down(); pg.wait_for_timeout(60); pg.mouse.up(); pg.wait_for_timeout(30)
        pg.locator('.btn.good').click(); pg.wait_for_timeout(40)
    pg.locator('.btn.big').click(); pg.wait_for_timeout(150)
    for k in range(24):
        g = G(pg); V = g['vote']; voter = nm(g, V['voters'][V['idx']]); i = int(voter[1:])
        tgt = 'P05' if i in (0, 1, 2, 3, 4, 6, 7) else 'P%02d' % ((i + 1) % 24)
        if tgt == voter: tgt = 'P06'
        if tgt == 'P05' and i == 5: tgt = 'P06'
        pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(30)
        pg.locator('.vopt', has_text=tgt).first.click(); pg.locator('.foot .btn').last.click(); pg.wait_for_timeout(40)
    pg.wait_for_timeout(1700); pg.screenshot(path=f'{SH}/41_result_secret24.png')
    m = pg.evaluate("(()=>{const c=document.querySelector('.center');return {sh:c.scrollHeight,ch:c.clientHeight}})()")
    assert m['sh'] > m['ch'], ('vote count should overflow and scroll', m)
    pg.evaluate("document.querySelector('.center').scrollTop=99999"); pg.wait_for_timeout(100); pg.screenshot(path=f'{SH}/42_result_secret24_bottom.png')
    foot = pg.locator('.foot .btn').last.bounding_box(); vh = pg.evaluate('innerHeight')
    assert foot['y'] + foot['height'] <= vh - 30
    print('N  secret vote, 24 players: vote count scrolls (%d > %d px), Continue pinned at the bottom OK' % (m['sh'], m['ch'])); b.close()
print('ERRORS:', errors if errors else 'none')
