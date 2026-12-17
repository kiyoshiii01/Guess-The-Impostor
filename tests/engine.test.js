const assert = require('assert');
const E = require('../www/js/engine.js');
const PACKS = require('../www/js/words.js');
let pass = 0; const t = (n, f) => { try { f(); pass++; console.log('  ok  ' + n); } catch (e) { console.error('FAIL  ' + n + '\n', e.message); process.exitCode = 1; } };
const mk = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, emoji: '🙂', color: '#fff' }));
const W = { text: 'Apple', similar: 'Pear', cat: 'Food' };
const cfg = (o) => Object.assign({ mode: 'elim', impostors: 1, lastChance: false, hint: 'cat', undercover: false }, o);
const game = (n, o, k) => { const g = E.newGame(cfg(Object.assign({ impostors: k || 1 }, o)), mk(n), W); return g; };
const imps = g => g.players.filter(p => p.role === 'imp');
const civs = g => g.players.filter(p => p.role === 'civ');

t('recommended impostors', () => {
  [[3,1],[5,1],[6,2],[8,2],[9,3],[11,3],[12,4],[15,4]].forEach(([n,k]) => assert.equal(E.recommended(n), k, n));
});
t('max impostors = floor((n-1)/2)', () => {
  [[3,1],[4,1],[5,2],[6,2],[7,3],[15,7]].forEach(([n,k]) => assert.equal(E.maxImpostors(n), k, n));
  assert.equal(imps(game(5, {}, 9)).length, 2);
});
t('names: trim, case-insensitive duplicates', () => {
  assert.equal(E.cleanName('  Anna   Marie '), 'Anna Marie');
  assert.ok(E.hasName([{ name: 'Anna' }], 'aNNa'));
});
t('roles: correct impostor count, order is a permutation fixed per game', () => {
  const g = game(8, {}, 2); assert.equal(imps(g).length, 2);
  assert.deepEqual(g.order.slice().sort(), g.players.map(p => p.id).sort());
  const first = g.order.slice(); E.nextRound(g); E.nextRound(g); assert.deepEqual(g.order, first);
});
t('turn order skips eliminated players and restarts each round', () => {
  const g = game(5, { mode: 'elim' }, 1);
  g.order = ['p0','p1','p2','p3','p4'];
  assert.equal(E.currentSpeaker(g).id, 'p0'); assert.equal(E.nextSpeaker(g).id, 'p1');
  g.players[1].alive = false;
  assert.equal(E.nextSpeaker(g).id, 'p2');
  E.advanceTurn(g); assert.equal(E.currentSpeaker(g).id, 'p2');
  E.advanceTurn(g); E.advanceTurn(g); E.advanceTurn(g); assert.equal(E.currentSpeaker(g).id, 'p0');
  E.nextRound(g); assert.equal(E.currentSpeaker(g).id, 'p0'); assert.equal(g.round, 2);
});
t('tally: winner, tie, empty', () => {
  assert.deepEqual(E.tally({ a: 'x', b: 'x', c: 'y' }, ['x','y']).top, ['x']);
  assert.equal(E.tally({ a: 'x', b: 'y' }, ['x','y']).tie, true);
  assert.equal(E.tally({}, ['x']).top.length, 0);
});
t('SUDDEN: wrong vote -> impostors win immediately', () => {
  const g = game(6, { mode: 'sudden' }, 2); const r = E.eliminate(g, civs(g)[0].id);
  assert.ok(r.ended); assert.equal(g.winner, 'imp'); assert.equal(g.reason, 'wrong_vote');
});
t('SUDDEN: correct vote continues until all caught', () => {
  const g = game(6, { mode: 'sudden' }, 2); const [a, b] = imps(g);
  let r = E.eliminate(g, a.id); assert.ok(!r.ended); assert.equal(g.winner, null);
  r = E.eliminate(g, b.id); assert.ok(r.ended); assert.equal(g.winner, 'civ'); assert.equal(g.reason, 'all_caught');
});
t('ELIM: wrong vote continues; impostor wins when 3 players remain', () => {
  const g = game(5, {}, 1); let r = E.eliminate(g, civs(g)[0].id);
  assert.ok(!r.ended); assert.equal(E.alive(g).length, 4);
  r = E.eliminate(g, civs(g).filter(p => p.alive)[0].id);
  assert.ok(r.ended); assert.equal(g.winner, 'imp'); assert.equal(g.reason, 'three_left');
});
t('ELIM: impostors >= civilians -> impostors win', () => {
  const g = game(5, {}, 2); const r = E.eliminate(g, civs(g)[0].id); // 2 imp vs 2 civ
  assert.ok(r.ended); assert.equal(g.reason, 'outnumbered');
});
t('ELIM: catching the last impostor -> civilians win (even with 3 left)', () => {
  const g = game(4, {}, 1); const r = E.eliminate(g, imps(g)[0].id);
  assert.ok(r.ended); assert.equal(g.winner, 'civ');
});
t('small games: 3 players, wrong vote ends game (elim)', () => {
  const g = game(3, {}, 1); E.eliminate(g, civs(g)[0].id); assert.equal(g.winner, 'imp');
});
t('small games: 4 players, one wrong vote ends game (elim, 3 left)', () => {
  const g = game(4, {}, 1); E.eliminate(g, civs(g)[0].id); assert.equal(g.winner, 'imp'); assert.equal(g.reason, 'three_left');
});
t('big game: 9 players 3 impostors, long elimination run', () => {
  const g = game(9, {}, 3); E.eliminate(g, civs(g)[0].id); assert.equal(g.winner, null);
  E.eliminate(g, imps(g)[0].id); assert.equal(g.winner, null);
  E.eliminate(g, civs(g).filter(p => p.alive)[0].id); assert.equal(g.winner, null); // 6 alive, 2 imp
  E.eliminate(g, imps(g).filter(p => p.alive)[0].id); assert.equal(g.winner, null); // 5 alive, 1 imp
  E.eliminate(g, imps(g).filter(p => p.alive)[0].id); assert.equal(g.winner, 'civ');
});
t('last chance guess: correct -> impostors win', () => {
  const g = game(7, { lastChance: true }, 2); const r = E.eliminate(g, imps(g)[0].id);
  assert.ok(r.needsGuess); assert.equal(g.winner, null);
  const q = E.resolveGuess(g, true); assert.equal(q.winner, 'imp'); assert.equal(g.reason, 'guess');
});
t('last chance guess: wrong -> normal rules continue', () => {
  const g = game(7, { lastChance: true }, 2); E.eliminate(g, imps(g)[0].id);
  let q = E.resolveGuess(g, false); assert.ok(!q.ended);
  E.eliminate(g, imps(g).filter(p => p.alive)[0].id); q = E.resolveGuess(g, false);
  assert.ok(q.ended); assert.equal(g.winner, 'civ');
});
t('last chance does not trigger for innocents', () => {
  const g = game(7, { lastChance: true }, 2); assert.ok(!E.eliminate(g, civs(g)[0].id).needsGuess);
});
t('scoring', () => {
  const g = game(6, { mode: 'sudden' }, 2); const [a, b] = imps(g);
  E.history; g.history.push({ round: 1, result: 'eliminated', eliminated: a.id, wasImpostor: true, ballots: { [civs(g)[0].id]: a.id, [civs(g)[1].id]: civs(g)[2].id } });
  g.history.push({ round: 2, result: 'eliminated', eliminated: b.id, wasImpostor: true });
  E.finish; g.winner = 'civ'; const s = E.scores(g);
  assert.equal(s[civs(g)[0].id], 3); assert.equal(s[civs(g)[1].id], 2); assert.equal(s[a.id], 0);
  g.winner = 'imp'; g.reason = 'guess'; const s2 = E.scores(g); assert.equal(s2[a.id], 4); assert.equal(s2[civs(g)[0].id], 0);
});
t('pickWord never repeats recent words and recycles when exhausted', () => {
  const pool = [1,2,3].map(i => ({ id: 'w' + i }));
  let recent = []; const seen = [];
  for (let i = 0; i < 3; i++) { const r = E.pickWord(pool, recent); recent = r.recent; seen.push(r.word.id); }
  assert.equal(new Set(seen).size, 3);
  const r4 = E.pickWord(pool, recent); assert.ok(r4.word); assert.equal(r4.recent.length, 1);
});
t('word packs: >=15 categories, >=40 words, every word has a distinct similar word', () => {
  assert.ok(PACKS.length >= 15);
  PACKS.forEach(c => {
    assert.ok(c.words.length >= 40, c.id);
    c.words.forEach(w => { assert.ok(w.en && w.sim, c.id + ':' + w.en); assert.notEqual(w.en.toLowerCase(), w.sim.toLowerCase(), c.id + ':' + w.en); });
    assert.equal(new Set(c.words.map(w => w.en.toLowerCase())).size, c.words.length, 'dup in ' + c.id);
  });
});
console.log(pass + ' checks passed'); 
