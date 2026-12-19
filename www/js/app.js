(function () {
'use strict';
var E = Engine, doc = document;
function $(s) { return doc.querySelector(s); }
function h(tag, a) {
  var e = doc.createElement(tag); a = a || {};
  Object.keys(a).forEach(function (k) {
    var v = a[k]; if (v == null || v === false) return;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v;
    else if (k === 'style') e.setAttribute('style', v);
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  });
  for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
  return e;
}
function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(e, x); }); else e.appendChild(c.nodeType ? c : doc.createTextNode(String(c))); }

// ---------- storage
var LS = {
  get: function (k, d) { try { var v = localStorage.getItem('gti.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem('gti.' + k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem('gti.' + k); } catch (e) {} }
};
var DEF_SET = { lang: 'en', theme: 'neon', accent: null, avatarPack: 'animals', shape: 'circle', cardStyle: 'glass', textSize: 'm', nomotion: false,
  bgm: true, bgmVol: 0.5, track: 'sneaky', sfx: true, sfxVol: 0.8, vib: true, navPad: 'auto' };
var DEF_CFG = { cats: ['food'], mode: 'elim', modeUser: false, impostors: 1, impAuto: true, hideCount: false, impKnow: false, hint: 'cat',
  undercover: false, timer: 3, autoVote: true, voteStyle: 'secret', lastChance: true,
  difficulty: 'medium', pic: true, turnRounds: 0, revealStyle: 'button', endAt3: false };
var S = Object.assign({}, DEF_SET, LS.get('settings', {}));
var cfg = Object.assign({}, DEF_CFG, LS.get('cfg', {}));
var players = LS.get('players', []);
var groups = LS.get('groups', []);
var recent = LS.get('recent', []);
var recentWords = LS.get('recentWords', []);
var customs = LS.get('customs', []);
var session = LS.get('session', { games: 0, scores: {} });
var G = null;
function persist() { LS.set('settings', S); LS.set('cfg', cfg); LS.set('players', players); LS.set('groups', groups); LS.set('recent', recent); LS.set('customs', customs); LS.set('session', session); }
function saveGame() { if (G) LS.set('savedGame', G); }

function t(k, v) {
  var s = (I18N[S.lang] && I18N[S.lang][k]) || I18N.en[k] || k;
  if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); });
  return s;
}

// ---------- look & feel
var COLORS = ['#ff5d73', '#ff9f43', '#ffd23f', '#6bd66b', '#2ec4b6', '#4cc9f0', '#6c8cff', '#a56bff', '#e56bff', '#ff6bb5', '#8ac926', '#ff7a45', '#1fb6ff', '#c77dff', '#f15bb5', '#00bbf9'];
var PACKS = {
  animals: ['🦊', '🐼', '🐯', '🐸', '🐵', '🦁', '🐙', '🦄', '🐧', '🐨', '🐰', '🐻', '🦉', '🐢', '🦖', '🐷', '🐮', '🐶', '🐱', '🦋'],
  faces: ['😀', '😎', '🤓', '😜', '🥳', '😴', '🤠', '😇', '🤪', '😏', '🥸', '🤩', '😈', '🤗', '🙃', '😺', '🤖', '👻', '🤡', '👽'],
  space: ['🚀', '🛸', '🌙', '⭐', '🪐', '☄️', '🌈', '🔥', '⚡', '🍕', '🎸', '🎮', '🍩', '🌵', '🍉', '🎲', '🎧', '🏀', '🍔', '🧸']
};
function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  function c(x) { return Math.max(0, Math.min(255, Math.round(x * (1 + f)))); }
  return '#' + ((1 << 24) | (c(r) << 16) | (c(g) << 8) | c(b)).toString(16).slice(1);
}
function lum(hex) { var n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
var MAX_PLAYERS = 500;
// Space kept free at the bottom so Android's back/home bar never covers the buttons.
function applyNav() {
  var probe = doc.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:0;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden';
  doc.body.appendChild(probe);
  var px = parseFloat(getComputedStyle(probe).paddingBottom) || 0; probe.remove();
  var rem = { small: 1, medium: 2.6, large: 3.8 }[S.navPad];
  if (rem == null) rem = px > 0 ? px / 16 : 2.6;   // auto: use the system value, or a safe default when the phone does not report it
  doc.body.style.setProperty('--nav', rem + 'rem');
}
function applySettings() {
  var b = doc.body; b.setAttribute('data-theme', S.theme);
  b.className = 'cs-' + S.cardStyle + ' av-' + S.shape + (S.nomotion ? ' nomotion' : '');
  doc.documentElement.style.fontSize = { s: 14, m: 16, l: 18, xl: 20 }[S.textSize] + 'px';
  doc.documentElement.lang = S.lang === 'tl' ? 'fil' : 'en'; applyNav();
  ['--accent', '--accent-d', '--on-accent'].forEach(function (p) { b.style.removeProperty(p); });
  if (S.accent) { b.style.setProperty('--accent', S.accent); b.style.setProperty('--accent-d', shade(S.accent, -0.38)); b.style.setProperty('--on-accent', lum(S.accent) > 0.6 ? '#1a1030' : '#fff'); }
  Sound.configure({ bgm: S.bgm, bgmVol: S.bgmVol, sfx: S.sfx, sfxVol: S.sfxVol, track: S.track });
}
function vib(p) { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
function sfx(n) { Sound.sfx(n); }
function toast(msg) { var el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, 1900); }
function confetti(n) {
  if (S.nomotion) return;
  var c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  var cols = ['#ff3d81', '#35f0d0', '#ffd23f', '#a56bff', '#4cc9f0', '#6bd66b'], ps = [];
  for (var i = 0; i < (n || 140); i++) ps.push({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: Math.random() * 4 - 2, vy: 2 + Math.random() * 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: Math.random() * 0.3 - 0.15, c: cols[i % cols.length] });
  var t0 = performance.now();
  (function f(now) {
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (now - t0 < 3200) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height);
  })(t0);
}
function shake() { var a = $('#app'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); vib([200, 60, 200]); }

// ---------- modal helpers
function modalOpen() { return !$('#modal').classList.contains('hidden'); }
function showModal(el) { var m = $('#modal'); m.innerHTML = ''; m.appendChild(h('div', { class: 'sheet' }, el)); m.classList.remove('hidden'); m.onclick = function (e) { if (e.target === m) closeModal(); }; }
function closeModal() { var m = $('#modal'); m.classList.add('hidden'); m.innerHTML = ''; }
function confirmBox(o) {
  showModal([h('h3', {}, o.title), o.body ? h('p', {}, o.body) : null,
    h('div', { class: 'foot' }, btn(o.no || t('cancel'), 'alt', closeModal), btn(o.yes || t('ok'), o.danger ? 'bad' : '', function () { closeModal(); o.onYes(); }))]);
}
function promptBox(o) {
  var inp = h('input', { type: o.number ? 'number' : 'text', placeholder: o.ph || '', value: o.value || '', maxlength: o.number ? 3 : 24 });
  function ok() { var v = inp.value.trim(); if (!v) return; closeModal(); o.onOk(v); }
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') ok(); });
  showModal([h('h3', {}, o.title), inp, h('div', { class: 'foot' }, btn(t('cancel'), 'alt', closeModal), btn(t('ok'), '', ok))]);
  setTimeout(function () { inp.focus(); }, 80);
}
function btn(label, cls, fn, extra) { return h('button', Object.assign({ class: 'btn ' + (cls || ''), onclick: function (e) { sfx('tap'); fn(e); } }, extra || {}), label); }
function ibtn(icon, fn, label) { return h('button', { class: 'icon-btn', 'aria-label': label || '', onclick: function () { sfx('tap'); fn(); } }, icon); }
function avatar(p, cls) { return h('div', { class: 'avatar ' + (cls || '') + (p.alive === false ? ' dead' : ''), style: 'background:' + p.color }, p.emoji); }
function seg(opts, val, fn) { return h('div', { class: 'seg' }, opts.map(function (o) { return h('button', { class: val === o[0] ? 'on' : '', onclick: function () { sfx('tap'); fn(o[0]); } }, o[1]); })); }
function sw(on, fn) { return h('div', { class: 'switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', onclick: function () { sfx('tap'); fn(!on); } }); }
function toggle(label, sub, on, fn) { return h('div', { class: 'toggle' }, h('div', { class: 'grow' }, label, sub ? h('small', {}, sub) : null), sw(on, fn)); }
function top(title, backFn, right) { return h('div', { class: 'top' }, backFn ? ibtn('←', backFn, t('back')) : null, h('h1', {}, title), right || null); }

// ---------- navigation
var nav = [{ name: 'home' }], exitArmed = false;
function cur() { return nav[nav.length - 1]; }
function go(name, p) { nav.push({ name: name, p: p }); render(); }
function replaceScreen(name, p) { nav[nav.length - 1] = { name: name, p: p }; render(); }
function reset(name, p) { nav = [{ name: name, p: p }]; render(); }
var GAME_SCREENS = { reveal: 1, game: 1, vote: 1, result: 1, guess: 1 };
function goBack() {
  if (modalOpen()) { closeModal(); return; }
  var n = cur().name;
  if (n === 'vote') { askCancelVote(); return; }
  if (GAME_SCREENS[n]) { confirmBox({ title: t('leaveGame'), body: t('leaveBody'), yes: t('leave'), no: t('stay'), danger: true, onYes: leaveGame }); return; }
  if (n === 'end') { reset('home'); return; }
  if (n === 'home') {
    if (exitArmed) { var A = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App; if (A && A.exitApp) A.exitApp(); return; }
    exitArmed = true; toast(t('exitHint')); setTimeout(function () { exitArmed = false; }, 2000); return;
  }
  if (nav.length > 1) { sfx('back'); nav.pop(); render(); } else reset('home');
}
function leaveGame() { pauseTimer(); saveGame(); keepAwake(false); reset('home'); }

// ---------- wake lock
var wake = null, wantAwake = false;
function keepAwake(on) {
  wantAwake = on;
  if (on) { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (l) { wake = l; l.addEventListener('release', function () { wake = null; }); }).catch(function () {}); } catch (e) {} }
  else if (wake) { try { wake.release(); } catch (e) {} wake = null; }
}

// ---------- word pools
function catName(c) { return c.builtin ? c.name[S.lang] || c.name.en : c.name; }
function allCats() { return WORD_PACKS.concat(customs.map(function (c) { return { id: c.id, icon: c.icon || '🧩', name: c.name, words: c.words, builtin: false }; })); }
function buildPool(ids) {
  var pool = [];
  allCats().forEach(function (c) {
    if (ids.indexOf(c.id) < 0) return;
    c.words.forEach(function (w) {
      if (c.builtin) {
        var sm = c.meta && c.meta[w.sim.toLowerCase()], tl = S.lang === 'tl' && w.tl;
        pool.push({ id: w.id, text: tl ? w.tl : w.en, similar: tl ? (w.simTl || w.sim) : w.sim, cat: catName(c), pic: w.pic || '', simPic: w.simPic || (sm ? sm.pic : ''), lv: w.lv || 2 });
      } else pool.push({ id: c.id + ':' + w.w.toLowerCase(), text: w.w, similar: w.s || '', cat: catName(c), pic: '', simPic: '', lv: 2 });
    });
  });
  return pool;
}

// ---------- game flow
var revStage = 'pass', voteStage = 'pass', voteSel = null, revealed = false, tickId = null, resTimers = [];
function startGame(again) {
  var src = again ? G.players : players;
  var ps = src.map(function (p, i) { return { id: again ? p.id : 'p' + i, name: p.name, emoji: p.emoji, color: p.color }; });
  cfg.cats = cfg.cats.filter(function (id) { return allCats().some(function (c) { return c.id === id; }); });
  var pool = E.levelFilter(buildPool(cfg.cats), cfg.difficulty);
  if (src.length < 3) return false;
  if (!pool.length) { toast(t('catNeed')); return false; }
  var r = E.pickWord(pool, recentWords); recentWords = r.recent;
  var w = r.word;
  var gcfg = JSON.parse(JSON.stringify(cfg)), cl = E.clues(cfg, w);
  gcfg.undercover = cl.undercover; gcfg.hint = cl.hint;
  G = E.newGame(gcfg, ps, { id: w.id, text: w.text, similar: w.similar, cat: w.cat, pic: w.pic, simPic: w.simPic });
  G.clues = cl; G.timer = null; G.vote = null; G.lastResult = null;
  revStage = 'pass'; persist(); saveGame(); keepAwake(true);
  reset('reveal'); return true;
}
function startDiscussion() {
  G.phase = 'discuss'; E.startRoundTurns(G); startTimer(); saveGame(); replaceScreen('game');
}
function startTimer() {
  var m = G.cfg.timer; if (!m) { G.timer = null; return; }
  G.timer = { total: m * 60, endAt: Date.now() + m * 60000, remaining: m * 60, running: true };
}
function pauseTimer() { var T = G && G.timer; if (T && T.running) { T.remaining = Math.max(0, Math.ceil((T.endAt - Date.now()) / 1000)); T.running = false; } }
function resumeTimer() { var T = G.timer; if (T && !T.running && T.remaining > 0) { T.endAt = Date.now() + T.remaining * 1000; T.running = true; saveGame(); } }
function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function stopTick() { if (tickId) clearInterval(tickId); tickId = null; }
function tick() {
  var T = G && G.timer; if (!T || G.phase !== 'discuss' || cur().name !== 'game') return;
  var rem = T.running ? Math.max(0, Math.ceil((T.endAt - Date.now()) / 1000)) : T.remaining;
  var el = $('#tm'); if (el) { el.firstChild.textContent = fmt(rem); el.style.setProperty('--p', rem / T.total); el.classList.toggle('low', rem <= 10 && rem > 0); }
  if (T.running) {
    if (rem <= 10 && rem > 0 && rem !== T.last) { T.last = rem; sfx('tick'); }
    if (rem <= 0) { T.running = false; T.remaining = 0; sfx('end'); vib([300, 100, 300]); saveGame(); if (G.cfg.autoVote) openVote(); else { toast(t('timeUp')); render(); } }
  }
}
function openVote() {
  closeModal(); pauseTimer(); G.phase = 'vote'; voteStage = 'pass'; voteSel = null;
  var cands = E.aliveOrder(G);
  G.vote = G.cfg.voteStyle === 'secret' ? { ballots: {}, voters: cands.slice(), idx: 0, cands: cands, revote: false } : { quick: true, cands: cands };
  saveGame(); sfx('vote'); reset2('vote');
}
function cancelVote() { closeModal(); G.vote = null; G.phase = 'discuss'; voteStage = 'pass'; voteSel = null; resumeTimer(); saveGame(); reset2('game'); }
function askCancelVote() {
  var V = G.vote;
  if (V && !V.quick && (V.idx > 0 || V.revote)) confirmBox({ title: t('cancelVoteQ'), body: t('cancelVoteBody'), danger: true, yes: t('cancelVote'), no: t('stay'), onYes: cancelVote });
  else cancelVote();
}
function reset2(name) { nav = nav.filter(function (n) { return !GAME_SCREENS[n.name]; }); if (!nav.length) nav = [{ name: 'home' }]; go(name); }
function finishSecret() {
  var V = G.vote, tl = E.tally(V.ballots, V.cands);
  if (tl.tie) {
    if (!V.revote) { G.vote = { ballots: {}, voters: E.aliveOrder(G), idx: 0, cands: tl.top, revote: true }; voteStage = 'tie'; saveGame(); render(); return; }
    E.noElimination(G, { ballots: V.ballots, counts: tl.counts, revote: true });
    G.lastResult = { kind: 'tie', counts: tl.counts }; G.phase = 'result'; saveGame(); reset2('result'); return;
  }
  applyElimination(tl.top[0], { ballots: V.ballots, counts: tl.counts, revote: V.revote, style: 'secret' }, tl.counts);
}
function applyElimination(id, info, counts) {
  var o = E.eliminate(G, id, info);
  G.lastResult = { kind: 'elim', id: id, wasImp: o.wasImpostor, needsGuess: o.needsGuess, ended: o.ended, counts: counts || null };
  G.phase = o.ended ? 'result' : (o.needsGuess ? 'result' : 'result'); saveGame(); reset2('result');
}
function afterResult() {
  var R = G.lastResult;
  if (R.needsGuess) { G.phase = 'guess'; saveGame(); replaceScreen('guess'); return; }
  if (R.ended || G.phase === 'over') { G.phase = 'over'; saveGame(); replaceScreen('end'); return; }
  continueRound();
}
function continueRound() { E.nextRound(G); startTimer(); saveGame(); replaceScreen('game'); }
function afterGuess(correct) {
  var o = E.resolveGuess(G, correct); G.lastResult.needsGuess = false;
  if (o.ended) { G.phase = 'over'; saveGame(); replaceScreen('end'); } else { toast(t('wrong')); continueRound(); }
}
function recordScores() {
  if (G.scored) return; G.scored = true;
  var sc = E.scores(G); G.pts = sc;
  G.players.forEach(function (p) { var k = p.name.toLowerCase(); var e = session.scores[k] || { name: p.name, pts: 0 }; e.pts += sc[p.id] || 0; e.name = p.name; session.scores[k] = e; });
  session.games++; persist(); saveGame();
}

// ---------- hold-to-reveal card
function holdCard(face, cls, onOpen, onClose, hintText) {
  var c = h('div', { class: 'holdcard ' + (cls || '') }, h('div', { class: 'inner' },
    h('div', { class: 'side cover' }, h('b', {}, '🙈'), t('holdReveal'), h('span', { class: 'muted' }, hintText || t('holdHint'))),
    h('div', { class: 'side face' }, face)));
  var open = false;
  function o() { if (open) return; open = true; c.classList.add('open'); sfx('reveal'); vib(25); if (onOpen) onOpen(); }
  function x() { if (!open) return; open = false; c.classList.remove('open'); sfx('hide'); if (onClose) onClose(); }
  c.addEventListener('pointerdown', function (e) { try { c.setPointerCapture(e.pointerId); } catch (er) {} o(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { c.addEventListener(ev, x); });
  c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  return c;
}
// Both kinds of card use the same colors and layout, so nobody can tell the impostor from a glance.
function cardFor(p) {
  var w = G.word, imp = p.role === 'imp', cl = G.clues || E.clues(G.cfg, w);
  if (imp && !cl.undercover) {
    var partners = G.cfg.impKnow ? G.players.filter(function (q) { return q.role === 'imp' && q.id !== p.id; }).map(function (q) { return q.name; }) : [];
    return { face: [h('div', { class: 'pic' }, '🕵️'), h('div', { class: 'word' }, t('youAreImp')),
      (cl.hint === 'cat' || cl.hint === 'both') ? h('div', {}, h('div', { class: 'muted' }, t('catHint')), h('b', {}, w.cat)) : null,
      (cl.hint === 'sim' || cl.hint === 'both') ? h('div', {}, h('div', { class: 'muted' }, t('similarHint')), h('b', {}, w.similar)) : null,
      partners.length ? h('div', { class: 'muted' }, t('partners', { names: partners.join(', ') })) : null] };
  }
  var pic = imp ? w.simPic : w.pic;
  return { face: [cl.pic && pic ? h('div', { class: 'pic' }, pic) : null, h('div', { class: 'muted' }, t('yourWord')), h('div', { class: 'word' }, imp ? w.similar : w.text),
    cl.showCat ? h('div', { class: 'muted' }, t('category') + ': ' + w.cat) : null] };
}

// ---------- SCREENS
var SCREENS = {};
SCREENS.home = function () {
  var saved = LS.get('savedGame', null), canResume = saved && saved.phase !== 'over' && saved.players;
  var stack = h('div', { class: 'stack' });
  if (canResume) stack.appendChild(btn([t('resume'), h('div', { class: 'muted', style: 'color:inherit;opacity:.75;font-weight:700' }, t('resumeSub', { r: saved.round, n: saved.players.length }))], 'good', function () { resumeGame(saved); }));
  stack.appendChild(btn(t('play'), canResume ? 'alt' : 'big', function () { if (canResume) confirmBox({ title: t('play'), body: t('leaveBody'), onYes: function () { go('players'); } }); else go('players'); }));
  return h('div', { class: 'screen home' },
    h('img', { src: 'icon.jpg', class: 'hero', alt: '' }), h('h1', { html: 'GUESS THE <span>IMPOSTOR</span>' }), h('div', { class: 'muted' }, t('tagline')), stack,
    h('div', { class: 'homebar' }, ibtn('⚙️', function () { go('settings'); }, t('settings')), ibtn('❓', function () { go('help'); }, t('help')), ibtn('📚', function () { go('packs'); }, t('words')),
      ibtn('🏆', function () { go('scores'); }, t('scoreboard')), ibtn('✨', function () { go('whatsnew'); }, t('whatsnew'))),
    h('div', { class: 'vtag' }, 'v' + APP_VERSION));
};
function resumeGame(saved) {
  G = saved; pauseTimer(); revStage = 'pass'; voteStage = 'pass'; keepAwake(true);
  var m = { reveal: 'reveal', discuss: 'game', vote: 'vote', result: 'result', guess: 'guess', over: 'end' };
  nav = [{ name: 'home' }, { name: m[G.phase] || 'game' }]; render();
}

// players
SCREENS.players = function () {
  var inp = h('input', { type: 'text', placeholder: t('namePh'), maxlength: 2000, enterkeyhint: 'done' });
  function addName(n, quiet) {
    n = E.cleanName(n); if (!n) { if (!quiet) toast(t('emptyName')); return false; }
    if (E.hasName(players, n)) { if (!quiet) toast(t('dupName')); return false; }
    if (players.length >= MAX_PLAYERS) { if (!quiet) toast(t('maxPlayers')); return false; }
    var used = players.map(function (p) { return p.emoji; }), pack = PACKS[S.avatarPack] || PACKS.animals;
    var emoji = pack.filter(function (e) { return used.indexOf(e) < 0; })[0] || pack[players.length % pack.length];
    players.push({ name: n, emoji: emoji, color: COLORS[players.length % COLORS.length] });
    recent = [n].concat(recent.filter(function (r) { return r.toLowerCase() !== n.toLowerCase(); })).slice(0, 30);
    persist(); sfx('pop'); return true;
  }
  function submit() {
    var parts = inp.value.split(/[,;\n]+/).map(E.cleanName).filter(Boolean), ok = 0, bad = 0;
    if (!parts.length) { toast(t('emptyName')); return; }
    parts.forEach(function (n) { if (addName(n, true)) ok++; else bad++; });
    if (bad) toast(t('dupName'));
    if (ok) { inp.value = ''; render(); setTimeout(function () { var i = $('input[type=text]'); if (i) i.focus(); }, 30); }
  }
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  var list = h('div', { class: 'card' }, h('h2', {}, t('playersCount', { n: players.length })),
    players.length ? players.map(function (p, i) {
      return h('div', { class: 'prow' }, h('div', { onclick: function () { pickAvatar(i); } }, avatar(p)),
        h('div', { class: 'grow', style: 'font-weight:800', onclick: function () { promptBox({ title: t('renamePlayer'), value: p.name, onOk: function (v) { v = E.cleanName(v); if (v && !players.some(function (q, j) { return j !== i && q.name.toLowerCase() === v.toLowerCase(); })) { p.name = v; persist(); render(); } else toast(t('dupName')); } }); } }, p.name),
        h('button', { class: 'x', onclick: function () { players.splice(i, 1); persist(); sfx('back'); render(); } }, '✕'));
    }) : h('div', { class: 'muted' }, t('minPlayers')));
  var rec = recent.filter(function (r) { return !E.hasName(players, r); }).slice(0, 12);
  var body = h('div', { class: 'scroll' },
    h('div', { class: 'card' }, h('div', { class: 'row' }, inp, btn(t('add'), 'sm', submit)), h('div', { class: 'muted', style: 'margin-top:.4rem' }, t('addMany'))), list,
    rec.length ? h('div', { class: 'card' }, h('h2', {}, t('recent')), h('div', { class: 'wrap' }, rec.map(function (r) { return h('button', { class: 'chip', onclick: function () { if (addName(r)) render(); } }, '+ ' + r); }))) : null,
    h('div', { class: 'card' }, h('h2', {}, t('groups')), h('div', { class: 'row' },
      btn(t('loadGroup'), 'alt sm', groupsModal), btn(t('saveGroup'), 'alt sm', function () {
        if (!players.length) { toast(t('emptyName')); return; }
        promptBox({ title: t('groupName'), ph: t('groupPh'), onOk: function (v) { groups = groups.filter(function (g) { return g.name.toLowerCase() !== v.toLowerCase(); }); groups.push({ name: v, players: JSON.parse(JSON.stringify(players)) }); persist(); toast(t('groupSaved')); } });
      }))));
  return h('div', { class: 'screen' }, top(t('players'), goBack, players.length ? h('button', { class: 'chip', onclick: function () { players = []; persist(); render(); } }, t('clearAll')) : null), body,
    h('div', { class: 'foot' }, btn(players.length < 3 ? t('minPlayers') : t('next'), '', function () { if (players.length < 3) { toast(t('minPlayers')); return; } go('setup'); }, { disabled: players.length < 3 ? true : null })));
};
function pickAvatar(i) {
  var p = players[i], grid = h('div', { class: 'wrap' });
  Object.keys(PACKS).forEach(function (k) { PACKS[k].forEach(function (e) { grid.appendChild(h('button', { class: 'chip', style: 'font-size:1.5rem', onclick: function () { p.emoji = e; persist(); closeModal(); render(); } }, e)); }); });
  var cols = h('div', { class: 'wrap', style: 'margin:.8rem 0' }, COLORS.map(function (c) { return h('div', { class: 'swatch' + (p.color === c ? ' on' : ''), style: 'background:' + c, onclick: function () { p.color = c; persist(); closeModal(); render(); } }); }));
  showModal([h('h3', {}, t('pickAvatar')), cols, grid, h('div', { class: 'foot' }, btn(t('close'), 'alt', closeModal))]);
}
function groupsModal() {
  var rows = groups.length ? groups.map(function (g, i) {
    return h('div', { class: 'prow' }, h('div', { class: 'grow' }, h('b', {}, g.name), h('div', { class: 'muted' }, g.players.map(function (p) { return p.name; }).join(', '))),
      btn(t('loadGroup'), 'sm', function () { players = JSON.parse(JSON.stringify(g.players)); persist(); closeModal(); render(); }),
      h('button', { class: 'x', onclick: function () { groups.splice(i, 1); persist(); groupsModal(); } }, '🗑'));
  }) : h('p', {}, t('noGroups'));
  showModal([h('h3', {}, t('groups')), rows, h('div', { class: 'foot' }, btn(t('close'), 'alt', closeModal))]);
}

// setup
SCREENS.setup = function () {
  var n = players.length;
  if (cfg.impAuto) cfg.impostors = E.recommended(n);
  cfg.impostors = E.clampImpostors(cfg.impostors, n);
  if (!cfg.modeUser) cfg.mode = n >= 5 ? 'elim' : 'sudden';
  var cats = allCats(), sel = cfg.cats;
  function upd(k, v) { cfg[k] = v; persist(); render(); }
  var grid = h('div', { class: 'grid' }, cats.map(function (c) {
    var on = sel.indexOf(c.id) >= 0;
    return h('div', { class: 'cat' + (on ? ' on' : ''), onclick: function () { sfx('tap'); cfg.cats = on ? sel.filter(function (x) { return x !== c.id; }) : sel.concat([c.id]); persist(); render(); } },
      h('b', {}, c.icon), catName(c), h('div', { class: 'muted' }, t('wordsCount', { n: c.words.length })));
  }));
  var tOpts = [[0, t('off')], [1, '1'], [2, '2'], [3, '3'], [5, '5']];
  var customT = [0, 1, 2, 3, 5].indexOf(cfg.timer) < 0;
  var body = h('div', { class: 'scroll' },
    h('div', { class: 'card' }, h('div', { class: 'row sp' }, h('h2', {}, t('categories')), h('div', { class: 'row' },
      h('button', { class: 'chip', onclick: function () { cfg.cats = cats.map(function (c) { return c.id; }); persist(); render(); } }, t('selectAll')),
      h('button', { class: 'chip', onclick: function () { cfg.cats = []; persist(); render(); } }, t('selectNone')))), grid),
    h('div', { class: 'card' }, h('h2', {}, t('difficulty')), seg([['easy', t('diffEasy')], ['medium', t('diffMed')], ['hard', t('diffHard')]], cfg.difficulty, function (v) { upd('difficulty', v); }),
      h('p', { class: 'muted' }, t({ easy: 'diffEasyD', medium: 'diffMedD', hard: 'diffHardD' }[cfg.difficulty]))),
    h('div', { class: 'card' }, h('h2', {}, t('mode')),
      seg([['sudden', t('sudden')], ['elim', t('elim')]], cfg.mode, function (v) { cfg.modeUser = true; upd('mode', v); }),
      h('p', { class: 'muted' }, cfg.mode === 'sudden' ? t('suddenD') : t('elimD')),
      n >= 5 && cfg.mode === 'sudden' ? h('span', { class: 'badge' }, t('recommendedFor5') + ': ' + t('elim')) : null,
      cfg.mode === 'elim' ? toggle(t('endAt3'), t('endAt3D'), cfg.endAt3, function (v) { upd('endAt3', v); }) : null),
    h('div', { class: 'card' }, h('div', { class: 'row sp' }, h('h2', {}, t('impostors')), h('button', { class: 'badge', style: 'border:0', onclick: function () { cfg.impAuto = true; persist(); render(); } }, t('recommendedN', { n: E.recommended(n) }))),
      h('div', { class: 'stepper', style: 'justify-content:center' }, ibtn('−', function () { cfg.impAuto = false; upd('impostors', E.clampImpostors(cfg.impostors - 1, n)); }), h('b', {}, cfg.impostors), ibtn('+', function () { cfg.impAuto = false; upd('impostors', E.clampImpostors(cfg.impostors + 1, n)); })),
      toggle(t('hideCount'), null, cfg.hideCount, function (v) { upd('hideCount', v); }),
      toggle(t('impKnow'), null, cfg.impKnow, function (v) { upd('impKnow', v); })),
    h('div', { class: 'card' }, h('h2', {}, t('hint')),
      cfg.undercover || cfg.difficulty !== 'medium' ? h('div', { class: 'muted' }, cfg.undercover ? t('undercoverD') : t('diffLocked')) : seg([['off', t('hintOff')], ['cat', t('hintCat')], ['sim', t('hintSim')]], cfg.hint, function (v) { upd('hint', v); }),
      toggle(t('undercover'), t('undercoverD'), cfg.undercover, function (v) { upd('undercover', v); })),
    h('div', { class: 'card' }, h('h2', {}, t('timer')),
      h('div', { class: 'wrap' }, tOpts.map(function (o) { return h('button', { class: 'chip' + (cfg.timer === o[0] ? ' on' : ''), onclick: function () { upd('timer', o[0]); } }, o[0] === 0 ? o[1] : t('min', { n: o[1] })); }),
        h('button', { class: 'chip' + (customT ? ' on' : ''), onclick: function () { promptBox({ title: t('customMin'), number: true, value: customT ? cfg.timer : '', onOk: function (v) { var m = Math.max(1, Math.min(30, parseInt(v, 10) || 0)); if (m) upd('timer', m); } }); } }, customT ? t('min', { n: cfg.timer }) : t('custom'))),
      cfg.timer ? toggle(t('autoVote'), null, cfg.autoVote, function (v) { upd('autoVote', v); }) : null),
    h('div', { class: 'card' }, h('h2', {}, t('laps')), h('div', { class: 'wrap' }, [0, 1, 2, 3, 4, 5].map(function (n) { return h('button', { class: 'chip' + (cfg.turnRounds === n ? ' on' : ''), onclick: function () { upd('turnRounds', n); } }, n === 0 ? t('off') : String(n)); })),
      h('p', { class: 'muted' }, t('lapsD'))),
    h('div', { class: 'card' }, h('h2', {}, t('cardOpts')), toggle(t('showPic'), t('showPicD'), cfg.pic, function (v) { upd('pic', v); }),
      h('div', { class: 'muted', style: 'margin:.6rem 0 .3rem' }, t('revealStyle')), seg([['button', t('revealBtn')], ['auto', t('revealAuto')]], cfg.revealStyle, function (v) { upd('revealStyle', v); }),
      h('p', { class: 'muted' }, cfg.revealStyle === 'auto' ? t('revealAutoD') : t('holdHint'))),
    h('div', { class: 'card' }, h('h2', {}, t('voteStyle')), seg([['secret', t('secret')], ['quick', t('quick')]], cfg.voteStyle, function (v) { upd('voteStyle', v); }),
      h('p', { class: 'muted' }, cfg.voteStyle === 'secret' ? t('secretD') : t('quickD')),
      toggle(t('lastChance'), t('lastChanceD'), cfg.lastChance, function (v) { upd('lastChance', v); })));
  return h('div', { class: 'screen' }, top(t('setup'), goBack), body,
    h('div', { class: 'foot' }, btn(cfg.cats.length ? t('start') : t('catNeed'), '', function () { if (!cfg.cats.length) { toast(t('catNeed')); return; } startGame(false); }, { disabled: cfg.cats.length ? null : true })));
};

// reveal / pass the phone
SCREENS.reveal = function () {
  var id = G.order[G.revealIdx], p = E.byId(G, id), last = G.revealIdx === G.order.length - 1;
  if (revStage === 'pass') {
    return h('div', { class: 'screen' }, h('div', { class: 'center' }, h('div', { class: 'muted' }, (G.revealIdx + 1) + ' / ' + G.order.length), avatar(p, 'lg pop'), h('div', {}, t('passTo')), h('div', { class: 'big-name' }, p.name)),
      h('div', { class: 'foot' }, btn(t('imReady', { name: p.name }), '', function () { revStage = 'hold'; revealed = false; render(); })));
  }
  var auto = G.cfg.revealStyle === 'auto', moved = false;
  function advance() {
    if (moved) return; moved = true; G.revealIdx++; revStage = 'pass';
    if (G.revealIdx >= G.order.length) { toast(t('allSet')); startDiscussion(); } else { saveGame(); render(); }
  }
  var c = cardFor(p), done = auto ? null : h('button', { class: 'btn good', disabled: true, onclick: function () { sfx('tap'); advance(); } }, last ? t('lastReveal') : t('hideAndPass'));
  var card = holdCard(c.face, c.cls, function () { if (done) done.disabled = false; }, auto ? function () { setTimeout(advance, 260); } : null, auto ? t('holdHintAuto') : null);
  return h('div', { class: 'screen' }, h('div', { class: 'center' }, h('div', { class: 'row' }, avatar(p), h('b', { style: 'font-size:1.3rem' }, p.name)), card),
    h('div', { class: 'foot' }, done || h('div', { class: 'muted', style: 'text-align:center;width:100%' }, last ? t('lastReveal') : t('hideAndPass'))));
};

// game
var idea = '';
SCREENS.game = function () {
  var cur_ = E.currentSpeaker(G), nxt = E.nextSpeaker(G), T = G.timer, aliveN = E.alive(G).length, impN = E.aliveBy(G, 'imp').length;
  var N = G.cfg.turnRounds || 0, lap = Math.min((G.cycles || 0) + 1, N);
  var voteBtn = (N > 0 && !E.lapsDone(G))
    ? btn('🗳️ ' + t('voteAfter', { i: lap, n: N }), 'alt big', function () { confirmBox({ title: t('voteEarly'), body: t('voteEarlyBody'), onYes: openVote }); })
    : btn('🗳️ ' + t('vote'), 'big', openVote);
  var timer = null;
  if (T) {
    var rem = T.running ? Math.max(0, Math.ceil((T.endAt - Date.now()) / 1000)) : T.remaining;
    timer = h('div', {}, h('div', { class: 'timer' + (rem <= 10 && rem > 0 ? ' low' : ''), id: 'tm', style: '--p:' + (rem / T.total) }, h('span', {}, fmt(rem))),
      h('div', { class: 'row', style: 'justify-content:center;margin:.4rem 0' }, T.running ? btn('⏸ ' + t('pause'), 'alt sm', function () { pauseTimer(); saveGame(); render(); }) : (T.remaining > 0 ? btn('▶ ' + t('resumeT'), 'alt sm', function () { resumeTimer(); render(); }) : h('b', {}, t('timeUp')))));
  }
  var body = h('div', { class: 'scroll' },
    h('div', { class: 'row sp' }, h('div', { class: 'row' }, h('span', { class: 'chip on' }, t('round', { n: G.round })), N > 0 ? h('span', { class: 'chip' }, t('lapChip', { i: lap, n: N })) : null),
      h('span', { class: 'muted' }, t('alive', { n: aliveN }) + (G.cfg.hideCount ? '' : ' · ' + t('impLeft', { n: impN })))),
    timer, h('div', { style: 'margin:.7rem 0;display:flex' }, voteBtn),
    h('div', { class: 'card pop' }, h('div', { class: 'muted' }, G.turn === 0 && !(G.cycles > 0) ? t('firstUp') : t('nowSpeaking')),
      h('div', { class: 'speaker' }, avatar(cur_, 'lg'), h('div', { class: 'grow' }, h('div', { class: 'nm' }, cur_.name), h('div', { class: 'muted' }, t('nextUp', { name: nxt.name })))),
      h('div', { style: 'margin-top:.8rem;display:flex' }, btn(t('nextTurn') + ' ▶', 'alt', function () {
        E.advanceTurn(G); idea = ''; saveGame();
        if (N > 0 && G.turn === 0 && E.lapsDone(G)) { toast(t('lapsDone')); openVote(); } else render();
      }))),
    idea ? h('div', { class: 'card pop' }, h('div', { class: 'muted' }, '💡 ' + t('clueIdea')), h('b', {}, idea)) : null,
    h('div', { class: 'pstrip' }, G.order.map(function (id) { var p = E.byId(G, id); return h('div', { class: 'pc' + (p.id === cur_.id ? ' cur' : '') }, avatar(p), h('span', {}, p.name)); })),
    h('div', { class: 'row', style: 'margin-top:.6rem;flex-wrap:wrap' }, btn('👀 ' + t('checkWord'), 'alt sm', checkWord),
      btn('💡 ' + t('clueIdea'), 'alt sm', function () { var L = CLUE_IDEAS[S.lang] || CLUE_IDEAS.en; idea = L[Math.floor(Math.random() * L.length)]; render(); })));
  return h('div', { class: 'screen' }, top(t('app'), goBack), body);
};
// shows the card of the player whose turn it is (no name picking)
function checkWord() {
  var p = E.currentSpeaker(G), c = cardFor(p);
  showModal([h('h3', {}, t('cardOf', { name: p.name })), h('p', {}, t('onlyThem', { name: p.name })),
    h('div', { class: 'center', style: 'padding:0' }, h('div', { class: 'row' }, avatar(p), h('b', {}, p.name)), holdCard(c.face, c.cls)), h('div', { class: 'foot' }, btn(t('close'), 'alt', closeModal))]);
}

// voting
SCREENS.vote = function () {
  var V = G.vote;
  if (V.quick) {
    return h('div', { class: 'screen' }, top(t('voting'), goBack), h('div', { class: 'scroll' }, h('p', { class: 'muted' }, t('quickAsk')),
      h('div', { class: 'vlist' }, V.cands.map(function (id) { var p = E.byId(G, id); return h('div', { class: 'vopt', onclick: function () { sfx('tap'); confirmBox({ title: t('confirmAccuse', { name: p.name }), onYes: function () { applyElimination(id, { style: 'quick' }, null); } }); } }, avatar(p, 'lg'), p.name); }))),
      h('div', { class: 'foot' }, btn(t('cancelVote'), 'alt', cancelVote)));
  }
  if (voteStage === 'tie') {
    var names = V.cands.map(function (id) { return E.byId(G, id).name; }).join(', ');
    return h('div', { class: 'screen' }, h('div', { class: 'center' }, h('div', { style: 'font-size:4rem' }, '⚖️'), h('div', { class: 'banner' }, t('revote', { names: names }))),
      h('div', { class: 'foot' }, btn(t('cancelVote'), 'alt', askCancelVote), btn(t('next'), '', function () { voteStage = 'pass'; render(); })));
  }
  var voter = E.byId(G, V.voters[V.idx]);
  if (voteStage === 'pass') {
    return h('div', { class: 'screen' }, h('div', { class: 'center' }, h('div', { class: 'muted' }, t('voteOf', { i: V.idx + 1, n: V.voters.length })), avatar(voter, 'lg pop'), h('div', {}, t('passTo')), h('div', { class: 'big-name' }, voter.name)),
      h('div', { class: 'foot' }, btn(t('cancelVote'), 'alt', askCancelVote), btn(t('imReady', { name: voter.name }), '', function () { voteStage = 'pick'; voteSel = null; render(); })));
  }
  var opts = V.cands.filter(function (id) { return id !== voter.id; });
  var lock = h('button', { class: 'btn', disabled: !voteSel, onclick: function () { sfx('vote'); V.ballots[voter.id] = voteSel; V.idx++; voteSel = null; voteStage = 'pass'; saveGame(); if (V.idx >= V.voters.length) finishSecret(); else render(); } }, t('lockVote'));
  return h('div', { class: 'screen' }, h('div', { class: 'top' }, h('h1', {}, t('voteFor', { name: voter.name }))),
    h('div', { class: 'scroll' }, h('div', { class: 'vlist' }, opts.map(function (id) { var p = E.byId(G, id); return h('div', { class: 'vopt' + (voteSel === id ? ' on' : ''), onclick: function () { sfx('tap'); voteSel = id; render(); } }, avatar(p, 'lg'), p.name); }))),
    h('div', { class: 'foot' }, btn('✕', 'alt', askCancelVote, { 'aria-label': t('cancelVote'), style: 'flex:none;width:4.2rem' }), lock));
};

// vote result
SCREENS.result = function () {
  var R = G.lastResult; resTimers.forEach(clearTimeout); resTimers = [];
  if (R.kind === 'tie') {
    return h('div', { class: 'screen' }, h('div', { class: 'center' }, h('div', { style: 'font-size:4rem' }, '⚖️'), h('div', { class: 'banner pop' }, t('tieAgain')), tallyCard(R.counts)),
      h('div', { class: 'foot' }, btn(t('continueRound', { n: G.round + 1 }), '', continueRound)));
  }
  var p = E.byId(G, R.id);
  resTimers.push(setTimeout(function () { if (R.wasImp) { sfx('correct'); confetti(70); vib(60); } else { sfx('wrong'); shake(); } }, 1100));
  var verdict = h('div', { class: 'banner ' + (R.wasImp ? 'civ' : 'imp'), style: 'opacity:0;animation:pop .45s 1.1s both' }, R.wasImp ? t('wasImp', { name: p.name }) : t('wasCiv', { name: p.name }));
  var label = R.ended ? t('seeResult') : (R.needsGuess ? t('lastChanceTitle', { name: p.name }) : t('continueRound', { n: G.round + 1 }));
  return h('div', { class: 'screen' }, h('div', { class: 'center' }, h('div', { class: 'banner' }, t('wasEliminated', { name: p.name })), avatar({ emoji: p.emoji, color: p.color, alive: false }, 'lg'), verdict, R.counts ? tallyCard(R.counts) : null),
    h('div', { class: 'foot' }, btn(label, R.needsGuess ? 'bad' : '', afterResult)));
};
function tallyCard(counts) {
  if (!counts) return null; var ids = Object.keys(counts), mx = Math.max.apply(null, ids.map(function (k) { return counts[k]; }).concat([1]));
  var voted = ids.filter(function (k) { return counts[k] > 0; }).sort(function (a, b) { return counts[b] - counts[a]; });
  var none = ids.filter(function (k) { return !counts[k]; }).map(function (k) { return E.byId(G, k).name; });
  return h('div', { class: 'card', style: 'width:100%;text-align:left' }, h('h2', {}, t('tally')), voted.map(function (id) {
    var p = E.byId(G, id); return h('div', { class: 'bar-row' }, avatar(p), h('div', { style: 'width:5rem;overflow:hidden;text-overflow:ellipsis' }, p.name), h('div', { class: 'bar', style: 'width:' + (counts[id] / mx * 45) + '%' }), h('b', {}, counts[id]));
  }), none.length ? h('div', { class: 'muted', style: 'margin-top:.4rem' }, t('noVotesFor', { names: none.join(', ') })) : null);
}

// last chance guess
SCREENS.guess = function () {
  var p = E.byId(G, G.pendingGuess);
  var card = holdCard([h('div', { class: 'muted' }, t('theWord')), h('div', { class: 'word' }, G.word.text)], '');
  return h('div', { class: 'screen' }, h('div', { class: 'center' }, avatar(p, 'lg'), h('div', { class: 'banner' }, t('lastChanceTitle', { name: p.name })), h('div', { class: 'muted' }, t('lastChanceBody')), h('div', { class: 'muted' }, t('hostReveal')), card),
    h('div', { class: 'foot' }, btn('✗ ' + t('wrong'), 'bad', function () { afterGuess(false); }), btn('✓ ' + t('correct'), 'good', function () { afterGuess(true); })));
};

// end screen
SCREENS.end = function () {
  recordScores();
  var civ = G.winner === 'civ', imps = G.players.filter(function (p) { return p.role === 'imp'; });
  resTimers.forEach(clearTimeout); resTimers = [setTimeout(function () { sfx(civ ? 'win' : 'lose'); confetti(160); vib([80, 40, 80]); }, 250)];
  var hist = G.history.map(function (r) {
    var line;
    if (r.result === 'tie') line = t('tieRound');
    else { var el = E.byId(G, r.eliminated); line = el.name + ' ' + (r.wasImpostor ? '🕵️' : '😇'); }
    var votes = r.ballots ? Object.keys(r.ballots).map(function (v) { return t('votedOutBy', { a: E.byId(G, v).name, b: E.byId(G, r.ballots[v]).name }); }).join(' · ') : t('noVotes');
    return h('div', { class: 'hist' }, h('b', {}, t('roundN', { n: r.round }) + ': ' + line), h('div', { class: 'muted' }, votes));
  });
  var pts = G.players.slice().sort(function (a, b) { return (G.pts[b.id] || 0) - (G.pts[a.id] || 0); });
  var body = h('div', { class: 'scroll' },
    h('div', { class: 'banner ' + G.winner + ' pop' }, civ ? t('civWin') : t('impWin')), h('p', { class: 'muted', style: 'text-align:center' }, t('rsn_' + G.reason)),
    h('div', { class: 'card' }, h('div', { class: 'row sp' }, h('div', {}, h('div', { class: 'muted' }, t('theWord')), h('b', { style: 'font-size:1.6rem' }, (G.word.pic ? G.word.pic + ' ' : '') + G.word.text)), h('div', { style: 'text-align:right' }, h('div', { class: 'muted' }, t('similarWord')), h('b', {}, G.word.similar || '—')))),
    h('div', { class: 'card' }, h('h2', {}, t('theImpostors')), h('div', { class: 'wrap' }, imps.map(function (p) { return h('div', { class: 'row chip' }, avatar(p), p.name + (p.alive ? '' : ' ✗')); }))),
    h('div', { class: 'card' }, h('h2', {}, t('pointsEarned')), pts.map(function (p) { return h('div', { class: 'score' }, avatar(p), h('div', { class: 'grow' }, p.name, p.role === 'imp' ? ' 🕵️' : ''), h('span', { class: 'plus' }, '+' + (G.pts[p.id] || 0))); })),
    h('div', { class: 'card' }, h('h2', {}, t('whoVoted')), hist.length ? hist : '—'));
  return h('div', { class: 'screen' }, top(t('gameOver'), function () { reset('home'); }, ibtn('🏆', function () { go('scores'); }, t('scoreboard'))), body,
    h('div', { class: 'foot', style: 'flex-wrap:wrap' }, btn(t('playAgain'), '', function () { startGame(true); }),
      btn(t('changePlayers'), 'alt', function () { LS.del('savedGame'); nav = [{ name: 'home' }, { name: 'players' }]; keepAwake(false); render(); }),
      btn(t('endSession'), 'alt', function () { confirmBox({ title: t('endSession'), body: t('endConfirm'), danger: true, onYes: function () { session = { games: 0, scores: {} }; persist(); LS.del('savedGame'); G = null; keepAwake(false); reset('home'); } }); })));
};

// scoreboard
SCREENS.scores = function () {
  var rows = Object.keys(session.scores).map(function (k) { return session.scores[k]; }).sort(function (a, b) { return b.pts - a.pts; });
  return h('div', { class: 'screen' }, top(t('scoreboard'), goBack), h('div', { class: 'scroll' },
    rows.length ? h('div', { class: 'card' }, h('div', { class: 'muted' }, t('games', { n: session.games })), rows.map(function (r, i) {
      var pl = players.filter(function (p) { return p.name.toLowerCase() === r.name.toLowerCase(); })[0] || { emoji: ['🥇', '🥈', '🥉'][i] || '🎮', color: COLORS[i % COLORS.length] };
      return h('div', { class: 'score' }, avatar(pl), h('div', { class: 'grow' }, (i < 3 ? ['🥇', '🥈', '🥉'][i] + ' ' : '') + r.name), h('span', { class: 'pts' }, r.pts));
    })) : h('div', { class: 'card muted' }, t('noScores'))),
    h('div', { class: 'foot' }, rows.length ? btn(t('resetScores'), 'alt', function () { confirmBox({ title: t('resetScores'), danger: true, onYes: function () { session = { games: 0, scores: {} }; persist(); render(); } }); }) : null));
};

// settings
function slider(val, fn, after) { var s = h('input', { type: 'range', min: 0, max: 100, value: Math.round(val * 100) }); s.addEventListener('input', function () { fn(s.value / 100); }); s.addEventListener('change', function () { persist(); if (after) after(); }); return s; }
SCREENS.settings = function () {
  function up(k, v) { S[k] = v; applySettings(); persist(); render(); }
  var accents = ['#ff3d81', '#ff7a45', '#ffd23f', '#3df29a', '#35f0d0', '#4cc9f0', '#6c8cff', '#a56bff', '#e56bff'];
  var colorInp = h('input', { type: 'color', value: S.accent || '#ff3d81', style: 'width:2.6rem;height:2.6rem;border:0;background:none;padding:0' }); colorInp.addEventListener('change', function () { up('accent', colorInp.value); });
  var tracks = Sound.tracks();
  var body = h('div', { class: 'scroll' },
    h('div', { class: 'card' }, h('h2', {}, t('sound')),
      toggle(t('bgm'), null, S.bgm, function (v) { up('bgm', v); if (v) Sound.playBgm(); }), h('div', { class: 'muted' }, t('bgmVol')), slider(S.bgmVol, function (v) { S.bgmVol = v; applySettings(); }),
      h('div', { class: 'muted', style: 'margin-top:.6rem' }, t('track')), seg(tracks.map(function (x) { return [x.id, x.name]; }), S.track, function (v) { S.track = v; applySettings(); persist(); Sound.playBgm(); render(); }),
      toggle(t('sfx'), null, S.sfx, function (v) { up('sfx', v); sfx('correct'); }), h('div', { class: 'muted' }, t('sfxVol')), slider(S.sfxVol, function (v) { S.sfxVol = v; applySettings(); }, function () { sfx('pop'); }),
      toggle(t('vibration'), null, S.vib, function (v) { S.vib = v; persist(); render(); if (v) vib(40); })),
    h('div', { class: 'card' }, h('h2', {}, t('look')), h('div', { class: 'muted' }, t('theme')),
      seg([['neon', t('th_neon')], ['noir', t('th_noir')], ['cartoon', t('th_cartoon')], ['light', t('th_light')]], S.theme, function (v) { up('theme', v); }),
      h('div', { class: 'muted', style: 'margin:.8rem 0 .3rem' }, t('accent')), h('div', { class: 'wrap', style: 'align-items:center' }, accents.map(function (c) { return h('div', { class: 'swatch' + (S.accent === c ? ' on' : ''), style: 'background:' + c, onclick: function () { up('accent', c); } }); }), colorInp, S.accent ? h('button', { class: 'chip', onclick: function () { up('accent', null); } }, t('accentReset')) : null),
      h('div', { class: 'muted', style: 'margin:.8rem 0 .3rem' }, t('avatarPack')), seg([['animals', t('pk_animals')], ['faces', t('pk_faces')], ['space', t('pk_space')]], S.avatarPack, function (v) { S.avatarPack = v; persist(); render(); }),
      h('div', { class: 'muted', style: 'margin:.8rem 0 .3rem' }, t('shape')), seg([['circle', t('sh_circle')], ['squircle', t('sh_squircle')], ['square', t('sh_square')]], S.shape, function (v) { up('shape', v); }),
      h('div', { class: 'muted', style: 'margin:.8rem 0 .3rem' }, t('cardStyle')), seg([['glass', t('cs_glass')], ['solid', t('cs_solid')], ['outline', t('cs_outline')]], S.cardStyle, function (v) { up('cardStyle', v); }),
      h('div', { class: 'muted', style: 'margin:.8rem 0 .3rem' }, t('textSize')), seg([['s', t('sz_s')], ['m', t('sz_m')], ['l', t('sz_l')], ['xl', t('sz_xl')]], S.textSize, function (v) { up('textSize', v); }),
      h('div', { class: 'muted', style: 'margin:.8rem 0 .3rem' }, t('navPad')), seg([['auto', t('navAuto')], ['small', t('navS')], ['medium', t('navM')], ['large', t('navL')]], S.navPad, function (v) { up('navPad', v); }), h('div', { class: 'muted' }, t('navPadD')),
      toggle(t('reduceMotion'), null, S.nomotion, function (v) { up('nomotion', v); })),
    h('div', { class: 'card' }, h('h2', {}, t('language')), seg([['en', 'English'], ['tl', 'Filipino']], S.lang, function (v) { up('lang', v); })),
    h('div', { class: 'card' }, h('h2', {}, t('data')), h('div', { class: 'wrap' },
      btn(t('words'), 'alt sm', function () { go('packs'); }), btn(t('clearRecent'), 'alt sm', function () { recentWords = []; LS.set('recentWords', []); toast(t('done2')); }),
      btn(t('eraseAll'), 'bad sm', function () { confirmBox({ title: t('eraseAll'), body: t('eraseBody'), danger: true, onYes: function () { Object.keys(localStorage).filter(function (k) { return k.indexOf('gti.') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); S = Object.assign({}, DEF_SET); cfg = Object.assign({}, DEF_CFG); players = []; groups = []; recent = []; recentWords = []; customs = []; session = { games: 0, scores: {} }; G = null; applySettings(); toast(t('erased')); reset('home'); } }); }))),
    h('div', { class: 'card' }, h('h2', {}, t('about')), h('div', { class: 'row sp', style: 'flex-wrap:wrap' }, h('span', {}, t('version', { v: APP_VERSION })), h('div', { class: 'row', style: 'flex-wrap:wrap' }, btn(t('help'), 'alt sm', function () { go('help'); }), btn(t('whatsnew'), 'alt sm', function () { go('whatsnew'); })))));
  return h('div', { class: 'screen' }, top(t('settings'), goBack), body);
};

// help + whats new
SCREENS.help = function () { return h('div', { class: 'screen' }, top(t('helpTitle'), goBack), h('div', { class: 'scroll help' }, h('div', { class: 'card' }, (HELP[S.lang] || HELP.en).map(function (x) { return [h('h3', {}, x[0]), h('p', {}, x[1])]; })))); };
SCREENS.whatsnew = function () {
  return h('div', { class: 'screen' }, top(t('whatsnew'), goBack), h('div', { class: 'scroll' }, CHANGELOG.map(function (c) { return h('div', { class: 'card' }, h('h2', {}, 'v' + c.v), h('ul', { style: 'margin:0;padding-left:1.1rem;line-height:1.5' }, c.items.map(function (i) { return h('li', {}, i); }))); })));
};

// word packs
SCREENS.packs = function () {
  var rows = customs.length ? customs.map(function (c) {
    return h('div', { class: 'prow' }, h('span', { style: 'font-size:1.6rem' }, c.icon || '🧩'), h('div', { class: 'grow' }, h('b', {}, c.name), h('div', { class: 'muted' }, t('wordsCount', { n: c.words.length }))),
      btn(t('editPack'), 'alt sm', function () { go('packEdit', { id: c.id }); }));
  }) : h('div', { class: 'muted' }, t('noPacks'));
  return h('div', { class: 'screen' }, top(t('myPacks'), goBack), h('div', { class: 'scroll' }, h('div', { class: 'card' }, rows, h('p', { class: 'muted' }, t('noSim'))),
    h('div', { class: 'card' }, h('div', { class: 'wrap' }, btn(t('exportPacks'), 'alt sm', exportPacks), btn(t('importPacks'), 'alt sm', importPacks)))),
    h('div', { class: 'foot' }, btn('+ ' + t('newPack'), '', function () { go('packEdit', {}); })));
};
SCREENS.packEdit = function () {
  var id = cur().p && cur().p.id, c = customs.filter(function (x) { return x.id === id; })[0];
  var name = h('input', { type: 'text', maxlength: 30, value: c ? c.name : '', placeholder: t('packName') });
  var icon = h('input', { type: 'text', maxlength: 4, value: c ? c.icon : '🧩', style: 'width:5rem;text-align:center' });
  var ta = h('textarea', { placeholder: t('packHelp') }); ta.value = c ? c.words.map(function (w) { return w.s ? w.w + ' | ' + w.s : w.w; }).join('\n') : '';
  function save() {
    var ws = ta.value.split('\n').map(function (l) { var p = l.split('|'); return { w: p[0].trim().slice(0, 40), s: (p[1] || '').trim().slice(0, 40) }; }).filter(function (w) { return w.w; }).slice(0, 500);
    if (!name.value.trim() || ws.length < 2) { toast(t('packNeed')); return; }
    if (c) { c.name = name.value.trim(); c.icon = icon.value.trim() || '🧩'; c.words = ws; } else customs.push({ id: 'u' + Date.now().toString(36), name: name.value.trim(), icon: icon.value.trim() || '🧩', words: ws });
    persist(); toast(t('saved')); nav.pop(); render();
  }
  return h('div', { class: 'screen' }, top(c ? t('editPack') : t('newPack'), goBack), h('div', { class: 'scroll' }, h('div', { class: 'card' },
    h('div', { class: 'row' }, icon, name), h('p', { class: 'muted' }, t('packWords')), ta, h('p', { class: 'muted' }, t('packHelp')))),
    h('div', { class: 'foot' }, c ? btn(t('delete'), 'bad', function () { confirmBox({ title: t('delete'), danger: true, onYes: function () { customs = customs.filter(function (x) { return x.id !== id; }); cfg.cats = cfg.cats.filter(function (x) { return x !== id; }); persist(); nav.pop(); render(); } }); }) : null, btn(t('save'), '', save)));
};
function exportPacks() {
  var data = JSON.stringify({ format: 'gti-pack', version: 1, categories: customs.map(function (c) { return { name: c.name, icon: c.icon, words: c.words }; }) });
  var ta = h('textarea', { readonly: true }); ta.value = data;
  showModal([h('h3', {}, t('exportPacks')), h('p', {}, t('exportBody')), ta, h('div', { class: 'foot' }, btn(t('close'), 'alt', closeModal), btn(t('copy'), '', function () {
    try { navigator.clipboard.writeText(data).then(function () { toast(t('copied')); }, fallback); } catch (e) { fallback(); }
    function fallback() { ta.select(); try { document.execCommand('copy'); toast(t('copied')); } catch (e) {} }
  }))]);
}
function importText(txt) {
  try {
    var o = JSON.parse(txt); if (!o || o.format !== 'gti-pack' || !Array.isArray(o.categories)) throw 0; var n = 0;
    o.categories.forEach(function (c) {
      if (!c || typeof c.name !== 'string' || !Array.isArray(c.words)) return;
      var ws = c.words.map(function (w) { return typeof w === 'string' ? { w: w, s: '' } : { w: String((w && w.w) || ''), s: String((w && w.s) || '') }; }).filter(function (w) { return w.w.trim(); }).slice(0, 500).map(function (w) { return { w: w.w.trim().slice(0, 40), s: w.s.trim().slice(0, 40) }; });
      if (ws.length < 2) return;
      var nm = c.name.slice(0, 30), base = nm, k = 2; while (customs.some(function (x) { return x.name.toLowerCase() === nm.toLowerCase(); })) nm = base + ' ' + k++;
      customs.push({ id: 'u' + Date.now().toString(36) + n, name: nm, icon: String(c.icon || '🧩').slice(0, 4), words: ws }); n++;
    });
    if (!n) throw 0; persist(); closeModal(); toast(t('importOk', { n: n })); render();
  } catch (e) { toast(t('importBad')); }
}
function importPacks() {
  var ta = h('textarea', { placeholder: t('paste') });
  var file = h('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', style: 'display:none' });
  file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { importText(String(r.result)); }; r.readAsText(f); });
  showModal([h('h3', {}, t('importPacks')), ta, file, h('div', { class: 'foot', style: 'flex-wrap:wrap' }, btn(t('close'), 'alt', closeModal), btn(t('chooseFile'), 'alt', function () { file.click(); }), btn(t('importPacks'), '', function () { importText(ta.value); }))]);
}

// ---------- render
function render() {
  stopTick(); resTimers.forEach(clearTimeout); resTimers = [];
  var n = cur(), fn = SCREENS[n.name] || SCREENS.home, app = $('#app');
  var scrollTop = 0; var old = app.querySelector('.scroll'); if (old && app.dataset.s === n.name) scrollTop = old.scrollTop;
  app.innerHTML = ''; app.classList.remove('shake'); app.appendChild(fn(n.p)); app.dataset.s = n.name;
  var sc = app.querySelector('.scroll'); if (sc && scrollTop) sc.scrollTop = scrollTop;
  if (n.name === 'game') startTickLoop();
}
function startTickLoop() { stopTick(); tickId = setInterval(tick, 250); }

// ---------- boot
function boot() {
  applySettings();
  $('#splashMascot').innerHTML = '<img src="icon.jpg" alt="">';
  render();
  setTimeout(function () { $('#splash').classList.add('out'); setTimeout(function () { var s = $('#splash'); if (s) s.remove(); }, 450); }, 1150);
  var started = false;
  doc.addEventListener('pointerdown', function () { Sound.unlock(); if (!started) { started = true; Sound.playBgm(); } }, { passive: true });
  window.addEventListener('resize', applyNav);
  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden) { Sound.pause(); } else { Sound.resume(); if (wantAwake) keepAwake(true); tick(); }
  });
  var A = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
  if (A && A.addListener) {
    A.addListener('backButton', function () { goBack(); });
    A.addListener('appStateChange', function (s) { if (s.isActive) { Sound.resume(); tick(); } else Sound.pause(); });
  } else {
    history.pushState({ g: 1 }, ''); window.addEventListener('popstate', function () { goBack(); history.pushState({ g: 1 }, ''); });
  }
  window.__gti = { get G() { return G; }, get S() { return S; }, nav: function () { return nav; }, E: E, startGame: startGame };
}
if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
