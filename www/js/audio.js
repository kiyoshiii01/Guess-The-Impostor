// All sound is synthesized with WebAudio: no audio files, works offline, nothing copyrighted.
var Sound = (function () {
  var ctx = null, bgmG = null, sfxG = null, S = { bgm: true, bgmVol: 0.5, sfx: true, sfxVol: 0.8, track: 'sneaky' };
  var timer = null, step = 0, nextT = 0, playing = false, paused = false;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); bgmG = ctx.createGain(); sfxG = ctx.createGain();
      bgmG.connect(ctx.destination); sfxG.connect(ctx.destination); apply();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function apply() { if (!ctx) return; bgmG.gain.value = S.bgm ? S.bgmVol * 0.35 : 0; sfxG.gain.value = S.sfx ? S.sfxVol : 0; }
  function configure(o) { var old = S.track, wasOn = S.bgm; Object.assign(S, o); apply(); if (!S.bgm) stopLoop(true); else if (playing && !paused && (!timer || S.track !== old || !wasOn)) startLoop(); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function tone(dest, t, f, dur, type, vol, f2) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dest, t, dur, vol, hp) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur)), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp || 5000; s.buffer = b;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t);
  }

  var FX = {
    tap: function (t) { tone(sfxG, t, 520, 0.06, 'triangle', 0.25, 780); },
    back: function (t) { tone(sfxG, t, 520, 0.07, 'triangle', 0.22, 330); },
    pop: function (t) { tone(sfxG, t, 300, 0.09, 'sine', 0.35, 700); },
    reveal: function (t) { tone(sfxG, t, 200, 0.35, 'sawtooth', 0.12, 900); tone(sfxG, t + 0.3, 880, 0.2, 'triangle', 0.25); },
    hide: function (t) { tone(sfxG, t, 700, 0.15, 'triangle', 0.2, 200); },
    vote: function (t) { tone(sfxG, t, 660, 0.07, 'square', 0.12); tone(sfxG, t + 0.09, 990, 0.12, 'square', 0.12); },
    eliminated: function (t) { [440, 370, 311, 247].forEach(function (f, i) { tone(sfxG, t + i * 0.16, f, 0.22, 'sawtooth', 0.18); }); },
    correct: function (t) { [523, 659, 784].forEach(function (f, i) { tone(sfxG, t + i * 0.08, f, 0.18, 'triangle', 0.28); }); },
    wrong: function (t) { tone(sfxG, t, 150, 0.35, 'sawtooth', 0.3, 90); tone(sfxG, t, 160, 0.35, 'square', 0.15, 95); },
    win: function (t) { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(sfxG, t + i * 0.11, f, 0.25, 'triangle', 0.3); }); noise(sfxG, t + 0.7, 0.5, 0.12, 6000); },
    lose: function (t) { [392, 349, 311, 262, 196].forEach(function (f, i) { tone(sfxG, t + i * 0.2, f, 0.35, 'sawtooth', 0.16); }); },
    tick: function (t) { tone(sfxG, t, 1400, 0.03, 'square', 0.12); },
    end: function (t) { for (var i = 0; i < 3; i++) tone(sfxG, t + i * 0.22, 220, 0.18, 'square', 0.25); }
  };
  function sfx(name) { if (!S.sfx || !ensure()) return; try { FX[name](ctx.currentTime + 0.005); } catch (e) {} }

  // ---- BGM: tiny step sequencer. 32 steps = 2 bars of 16th notes. null = rest. numbers = semitones above root.
  var TRACKS = {
    sneaky: { name: 'Sneaky Sleuth', bpm: 96, root: 45, wave: 'triangle', leadWave: 'square',
      bass: [0,null,null,0,null,null,3,null, 5,null,null,5,null,7,null,3, 0,null,null,0,null,null,3,null, 7,null,5,null,3,null,2,null],
      lead: [null,null,12,null,null,15,null,null, 14,null,12,null,null,null,10,null, null,null,12,null,null,15,null,null, 17,null,15,null,14,null,null,null],
      drums: 'soft' },
    party: { name: 'Party Time', bpm: 124, root: 48, wave: 'sawtooth', leadWave: 'square',
      bass: [0,null,0,null,7,null,7,null, 5,null,5,null,7,null,3,null, 0,null,0,null,7,null,7,null, 9,null,7,null,5,null,4,null],
      lead: [12,null,16,null,19,null,16,null, 14,null,17,null,21,null,17,null, 12,null,16,null,19,null,24,null, 23,null,19,null,16,null,null,null],
      drums: 'four' },
    chill: { name: 'Space Chill', bpm: 78, root: 50, wave: 'sine', leadWave: 'triangle',
      bass: [0,null,null,null,null,null,null,null, 7,null,null,null,null,null,null,null, 5,null,null,null,null,null,null,null, 3,null,null,null,null,null,null,null],
      lead: [12,null,15,null,19,null,15,null, 12,null,14,null,17,null,14,null, 10,null,14,null,17,null,14,null, 12,null,15,null,19,null,22,null],
      drums: 'none' }
  };
  function trackList() { return Object.keys(TRACKS).map(function (k) { return { id: k, name: TRACKS[k].name }; }); }

  function schedule() {
    var T = TRACKS[S.track] || TRACKS.sneaky, spb = 60 / T.bpm / 4;
    while (nextT < ctx.currentTime + 0.15) {
      var i = step % 32, b = T.bass[i], l = T.lead[i];
      if (b != null) tone(bgmG, nextT, hz(T.root + b), spb * 2.2, T.wave, 0.5);
      if (l != null) tone(bgmG, nextT, hz(T.root + 12 + l), spb * 1.6, T.leadWave, 0.16);
      if (T.drums === 'four') { if (i % 4 === 0) tone(bgmG, nextT, 140, 0.12, 'sine', 0.7, 45); if (i % 4 === 2) noise(bgmG, nextT, 0.05, 0.25, 7000); }
      else if (T.drums === 'soft') { if (i % 8 === 0) tone(bgmG, nextT, 110, 0.12, 'sine', 0.5, 50); if (i % 4 === 2) noise(bgmG, nextT, 0.03, 0.12, 8000); }
      nextT += spb; step++;
    }
  }
  function startLoop() { if (!S.bgm || !ensure()) return; stopLoop(true); step = 0; nextT = ctx.currentTime + 0.05; timer = setInterval(schedule, 40); playing = true; paused = false; }
  function stopLoop(keep) { if (timer) clearInterval(timer); timer = null; if (!keep) playing = false; }
  function playBgm() { playing = true; if (S.bgm && !timer) startLoop(); }
  function stopBgm() { stopLoop(); }
  function pause() { paused = true; if (timer) { clearInterval(timer); timer = null; } if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resume() { paused = false; if (ctx) ctx.resume(); if (playing && S.bgm && !timer) startLoop(); }
  function preview() { startLoop(); }

  return { configure: configure, sfx: sfx, playBgm: playBgm, stopBgm: stopBgm, pause: pause, resume: resume,
           tracks: trackList, unlock: ensure, preview: preview, state: function () { return { playing: playing, ctx: !!ctx }; } };
})();
