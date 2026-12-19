// Pure game logic (no DOM). Works in the browser (window.Engine) and in Node (tests).
var Engine = (function () {
  function recommended(n) { return n <= 5 ? 1 : n <= 8 ? 2 : n <= 11 ? 3 : Math.max(4, Math.round(n / 4)); }
  function maxImpostors(n) { return Math.max(1, Math.floor((n - 1) / 2)); }
  function clampImpostors(k, n) { return Math.max(1, Math.min(k, maxImpostors(n))); }
  function cleanName(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function hasName(list, name) {
    var k = name.toLowerCase();
    return list.some(function (p) { return (p.name || p).toLowerCase() === k; });
  }
  function shuffle(a, rng) {
    a = a.slice(); rng = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // players: [{id,name,emoji,color}], cfg: {mode,impostors,hint,undercover,...}, word: {text,similar,cat}
  function newGame(cfg, players, word, rng) {
    rng = rng || Math.random;
    var n = players.length;
    var k = clampImpostors(cfg.impostors, n);
    var impIds = shuffle(players.map(function (p) { return p.id; }), rng).slice(0, k);
    var ps = players.map(function (p) {
      return { id: p.id, name: p.name, emoji: p.emoji, color: p.color,
               role: impIds.indexOf(p.id) >= 0 ? 'imp' : 'civ', alive: true };
    });
    return {
      v: 1, cfg: JSON.parse(JSON.stringify(cfg)), players: ps,
      order: shuffle(ps.map(function (p) { return p.id; }), rng), // randomized ONCE per game
      turn: 0, cycles: 0, round: 1, word: word, phase: 'reveal', revealIdx: 0,
      history: [], pendingGuess: null, winner: null, reason: null, scored: false
    };
  }

  function byId(g, id) { return g.players.filter(function (p) { return p.id === id; })[0]; }
  function alive(g) { return g.players.filter(function (p) { return p.alive; }); }
  function aliveBy(g, role) { return alive(g).filter(function (p) { return p.role === role; }); }
  function aliveOrder(g) { return g.order.filter(function (id) { return byId(g, id).alive; }); }

  // ---- turn order (same order every round, skipping eliminated players)
  function startRoundTurns(g) { g.turn = 0; g.cycles = 0; }
  function currentSpeaker(g) {
    var o = aliveOrder(g); return o.length ? byId(g, o[g.turn % o.length]) : null;
  }
  function nextSpeaker(g) {
    var o = aliveOrder(g); return o.length ? byId(g, o[(g.turn + 1) % o.length]) : null;
  }
  function advanceTurn(g) {
    var o = aliveOrder(g);
    if (o.length) { g.turn = (g.turn + 1) % o.length; if (g.turn === 0) g.cycles = (g.cycles || 0) + 1; } // a full lap is done
    return currentSpeaker(g);
  }
  function lapsDone(g) { var n = g.cfg.turnRounds || 0; return n > 0 && (g.cycles || 0) >= n; }

  // ---- voting
  // ballots: {voterId: targetId}. candidates: optional list of allowed target ids.
  function tally(ballots, candidates) {
    var counts = {};
    (candidates || []).forEach(function (id) { counts[id] = 0; });
    Object.keys(ballots).forEach(function (v) {
      var t = ballots[v]; if (t == null) return;
      counts[t] = (counts[t] || 0) + 1;
    });
    var max = 0; Object.keys(counts).forEach(function (id) { if (counts[id] > max) max = counts[id]; });
    var top = Object.keys(counts).filter(function (id) { return counts[id] === max && max > 0; });
    return { counts: counts, max: max, top: top, tie: top.length > 1 };
  }

  // Eliminate someone. Returns an outcome object. May set g.pendingGuess (last-chance guess).
  function eliminate(g, id, info) {
    var p = byId(g, id); p.alive = false;
    var wasImp = p.role === 'imp';
    var rec = Object.assign({ round: g.round, result: 'eliminated', eliminated: id, wasImpostor: wasImp }, info || {});
    g.history.push(rec);
    if (wasImp && g.cfg.lastChance) {
      g.pendingGuess = id;
      return { wasImpostor: true, needsGuess: true, ended: false };
    }
    var end = checkEnd(g, wasImp ? 'imp' : 'civ');
    return { wasImpostor: wasImp, needsGuess: false, ended: !!end, winner: g.winner, reason: g.reason };
  }

  function noElimination(g, info) {
    g.history.push(Object.assign({ round: g.round, result: 'tie' }, info || {}));
  }

  function resolveGuess(g, correct) {
    var id = g.pendingGuess; g.pendingGuess = null;
    var last = g.history[g.history.length - 1]; if (last) last.guess = correct ? 'correct' : 'wrong';
    if (correct) { finish(g, 'imp', 'guess'); return { ended: true, winner: 'imp', reason: 'guess' }; }
    var end = checkEnd(g, 'imp');
    return { ended: !!end, winner: g.winner, reason: g.reason };
  }

  function finish(g, winner, reason) { g.winner = winner; g.reason = reason; g.phase = 'over'; return winner; }

  // kind = role of the player eliminated last ('imp' | 'civ')
  function checkEnd(g, kind) {
    var imp = aliveBy(g, 'imp').length, civ = aliveBy(g, 'civ').length, n = imp + civ;
    if (g.cfg.mode === 'sudden') {
      if (kind === 'civ') return finish(g, 'imp', 'wrong_vote');
      if (imp === 0) return finish(g, 'civ', 'all_caught');
      return null;
    }
    if (imp === 0) return finish(g, 'civ', 'all_caught');
    if (imp >= civ) return finish(g, 'imp', 'outnumbered');
    if (g.cfg.endAt3 && n <= 3) return finish(g, 'imp', 'three_left'); // optional: off by default, the game may go on with 3 players
    return null;
  }

  function nextRound(g) { g.round++; g.phase = 'discuss'; startRoundTurns(g); }

  // ---- scoring: civilians win = +2 each (+1 for each correct secret vote), impostors win = +3 each (+1 more via word guess)
  function scores(g) {
    var out = {}; if (!g.winner) return out;
    g.players.forEach(function (p) { out[p.id] = 0; });
    if (g.winner === 'civ') {
      g.players.forEach(function (p) { if (p.role === 'civ') out[p.id] += 2; });
      g.history.forEach(function (h) {
        if (h.ballots && h.wasImpostor) Object.keys(h.ballots).forEach(function (v) {
          var vp = byId(g, v);
          if (vp && vp.role === 'civ' && h.ballots[v] === h.eliminated) out[v] += 1;
        });
      });
    } else {
      g.players.forEach(function (p) { if (p.role === 'imp') out[p.id] += 3 + (g.reason === 'guess' ? 1 : 0); });
    }
    return out;
  }

  // ---- words
  // pool: [{id, text, similar, cat}], recent: [ids]. Returns {word, recent}
  function pickWord(pool, recent, rng, keep) {
    rng = rng || Math.random; keep = keep || 80;
    var fresh = pool.filter(function (w) { return recent.indexOf(w.id) < 0; });
    if (!fresh.length) { // pool exhausted: forget the recent words of this pool only
      var ids = pool.map(function (w) { return w.id; });
      recent = recent.filter(function (id) { return ids.indexOf(id) < 0; });
      fresh = pool;
    }
    var w = fresh[Math.floor(rng() * fresh.length)];
    var r = recent.concat([w.id]); if (r.length > keep) r = r.slice(r.length - keep);
    return { word: w, recent: r };
  }

  // ---- difficulty. pool: [{lv:1|2|3,...}]. easy=lv1, medium=lv1-2, hard=lv2-3; widens if too few words.
  function levelFilter(pool, diff) {
    var rules = { easy: function (w) { return w.lv === 1; }, medium: function (w) { return w.lv <= 2; }, hard: function (w) { return w.lv >= 2; } };
    var f = rules[diff] || rules.medium, a = pool.filter(f);
    if (a.length >= 8) return a;
    a = pool.filter(rules.medium); if (a.length >= 8) return a;
    return pool;
  }
  // What each kind of player gets to see. w: {pic, simPic, similar}
  function clues(cfg, w) {
    var d = cfg.difficulty || 'medium', under = !!(cfg.undercover && w.similar);
    var hint = d === 'hard' ? 'off' : d === 'easy' ? (w.similar ? 'both' : 'cat') : (cfg.hint === 'sim' && !w.similar ? 'cat' : (cfg.hint || 'off'));
    var pic = d !== 'hard' && cfg.pic !== false && !!w.pic;
    if (under) { hint = 'off'; if (!w.simPic) pic = false; }   // undercover: the impostor must not notice anything different
    return { hint: hint, showCat: d !== 'hard', pic: pic, undercover: under, difficulty: d };
  }

  return { levelFilter: levelFilter, clues: clues, lapsDone: lapsDone, recommended: recommended, maxImpostors: maxImpostors, clampImpostors: clampImpostors, cleanName: cleanName,
    hasName: hasName, shuffle: shuffle, newGame: newGame, byId: byId, alive: alive, aliveBy: aliveBy, aliveOrder: aliveOrder,
    currentSpeaker: currentSpeaker, nextSpeaker: nextSpeaker, advanceTurn: advanceTurn, startRoundTurns: startRoundTurns,
    tally: tally, eliminate: eliminate, noElimination: noElimination, resolveGuess: resolveGuess, checkEnd: checkEnd,
    nextRound: nextRound, scores: scores, pickWord: pickWord };
})();
if (typeof module !== 'undefined') module.exports = Engine;
