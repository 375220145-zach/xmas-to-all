/* All sound is made here, note by note. The tune is Silent Night (Gruber, 1818). */
window.makeSound = function () {
  let ac, out, wet, air, airG, noise, harp, climb, on = true, timer = 0;
  const f = m => 440 * Math.pow(2, (m - 69) / 12);
  function start() {
    if (ac) { ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? .85 : 0;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; out.connect(lim); lim.connect(ac.destination);
    const n = ac.sampleRate * 3.2 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (1 - t * .8); d[i] = lp * Math.pow(1 - t, 2.6); } }
    const cv = ac.createConvolver(); cv.buffer = b; wet = ac.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(out);
    // a breath of air that swells while the light climbs
    const ns = ac.createBufferSource(), nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; ns.buffer = noise = nb; ns.loop = true;
    air = ac.createBiquadFilter(); air.type = 'bandpass'; air.frequency.value = 500; air.Q.value = 1.6; airG = ac.createGain(); airG.gain.value = 0; ns.connect(air); air.connect(airG); airG.connect(out); airG.connect(wet); ns.start(); strings(); ac.resume();
  }
  function bell(m, t, v = .2, len = 2.2, dry = 1) { // a music box tine
    for (const [k, g, d] of [[1, 1, 1], [2, .22, .6], [4.07, .16, .28], [6.9, .05, .12]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f(m) * k; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * g, t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + len * d); o.connect(e); const w = ac.createGain(); w.gain.value = dry; e.connect(w); w.connect(out); e.connect(wet); o.start(t); o.stop(t + len * d + .05);  }
  }
  /* a plucked string (Karplus and Strong's method), made once at four pitches and then stretched to the note */
  function strings() {
    harp = [130.8, 261.6, 523.3, 1046.5].map(hz => {
      const sr = ac.sampleRate, N = Math.round(sr / hz), n = sr * 2.6 | 0, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), k = Math.pow(.001, 1 / (hz * (hz < 400 ? 3.2 : hz < 800 ? 2.4 : 1.7)));
      let lp = 0, dc = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * .55; d[i] = lp; dc += lp / N; } for (let i = 0; i < N; i++) d[i] -= dc;
      const dry = d.slice(0, N), at = Math.round(N * .28); for (let i = 0; i < N; i++) d[i] = dry[i] - .8 * dry[(i + N - at) % N];
      for (let i = N; i < n; i++) d[i] = (d[i - N] * .5 + (i > N ? d[i - N - 1] : 0) * .5) * k; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 60) * Math.min(1, (n - i) / 4000) / m;
      return [b, sr / (N + .5)]; });
  }
  const side = x => { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = Math.max(-1, Math.min(1, x || 0)); return p; };
  function pluck(m, t, v = .2, x = 0, far = .5) {
    const hz = f(m), [b, base] = harp[Math.max(0, Math.min(3, Math.round(Math.log2(hz / 130.8))))], s = ac.createBufferSource(), e = ac.createGain(), l = ac.createBiquadFilter(), p = side(x), w = ac.createGain();
    s.buffer = b; s.playbackRate.value = hz / base; l.type = 'lowpass'; l.frequency.value = Math.min(9000, hz * 5 + 900 + v * 5000); e.gain.value = v; w.gain.value = far; s.connect(l); l.connect(e); e.connect(p); p.connect(out); p.connect(w); w.connect(wet); s.start(t);
  }
  /* a piece of noise, cut to a length and a colour: paper, card, cymbal */
  function hiss(t, len, type, from, to, q, v, { a = .004, x = 0, far = .3, pow = 1 } = {}) {
    const s = ac.createBufferSource(), l = ac.createBiquadFilter(), e = ac.createGain(), p = side(x), w = ac.createGain(); s.buffer = noise; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(from, t); l.frequency.exponentialRampToValueAtTime(to, t + len);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.exponentialRampToValueAtTime(v * .001, t + a + len * pow); w.gain.value = far; s.connect(l); l.connect(e); e.connect(p); p.connect(out); p.connect(w); w.connect(wet); s.start(t, Math.random() * 1.5); s.stop(t + a + len * pow + .05);
  }
  function thud(t, hz, len, v) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(hz * 1.9, t); o.frequency.exponentialRampToValueAtTime(hz, t + len * .25); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(e); e.connect(out); o.start(t); o.stop(t + len + .05); }
  /* the climb: strings underneath move through six chords and lean harder on home the higher the light gets; a harp runs ahead of it */
  const STEPS = [[0, [36, 48, 55, 62, 64, 67], [0, 2, 4, 7]], [.17, [33, 45, 52, 60, 64, 67], [9, 0, 4, 7]], [.35, [41, 48, 57, 60, 64, 69], [5, 9, 0, 4]], [.53, [38, 50, 57, 65, 69, 72], [2, 5, 9, 0]], [.70, [43, 50, 60, 65, 67, 74], [7, 0, 2, 5]], [.86, [43, 55, 59, 65, 71, 74], [7, 11, 2, 5]]];
  const RUN = [0, 2, 1, 3, 2, 4, 3, 5];
  function climber() {
    const g = ac.createGain(), l = ac.createBiquadFilter(), w = ac.createGain(), shake = ac.createOscillator(), depth = ac.createGain(); g.gain.value = 0; l.type = 'lowpass'; l.frequency.value = 380; l.Q.value = .4; w.gain.value = .7; l.connect(g); g.connect(out); g.connect(w); w.connect(wet); shake.frequency.value = 4.7; depth.gain.value = 3.5; shake.connect(depth); shake.start();
    const os = STEPS[0][1].map((m, i) => [-7, 6].map(c => { const o = ac.createOscillator(), e = ac.createGain(), p = side((i - 2.5) * .22 * Math.sign(c)); o.type = i ? 'sawtooth' : 'triangle'; o.frequency.value = f(m); o.detune.value = c; depth.connect(o.detune); e.gain.value = i ? .16 : .34; o.connect(e); e.connect(p); p.connect(l); o.start(); return o; }));
    climb = { g, l, os, shake, step: 0, next: 0, k: 0, last: 0 };
  }
  function pad(ms, t, len, v = .03) { for (const m of ms) for (const c of [-5, 5]) { const o = ac.createOscillator(), e = ac.createGain(), l = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f(m); o.detune.value = c; l.type = 'lowpass'; l.frequency.value = 900; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + len * .35); e.gain.linearRampToValueAtTime(0, t + len); o.connect(l); l.connect(e); e.connect(out); e.connect(wet); o.start(t); o.stop(t + len + .1);  } }
  const PENTA = [0, 2, 4, 7, 9];
  const TUNE = [[67, 1.5], [69, .5], [67, 1], [64, 3], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1], [72, 3], [76, 3], [72, 1], [67, 1], [64, 1], [67, 1.5], [65, .5], [62, 1], [60, 6]];
  const C = [48, 55, 64], G = [43, 55, 62], F = [41, 53, 60], BARS = [C, C, C, C, G, G, C, C, F, F, C, C, F, F, C, C, G, G, C, C, C, G, C, C];
  // the tune is handed to the sound card a second or so ahead, so a slow phone never stutters
  const SONG = []; { const b = .6; let t = 0; for (const [m, d] of TUNE) { SONG.push([t, T => bell(m + 12, T, .15, 2.6, .8)]); t += d * b; } BARS.forEach((c, i) => { const s = i * 3 * b; SONG.push([s, T => pad(c.map(x => x + 12), T, 3 * b * 1.35, .012)]); c.forEach((x, k) => SONG.push([s + k * b, T => bell(x + 12, T, .05, 1.6, .6)])); }); SONG.sort((x, y) => x[0] - y[0]); }
  const LONG = 24 * 3 * .6 + 5;
  function song() {
    if (!ac) return; let t0 = ac.currentTime + .1, i = 0; clearInterval(timer);
    timer = setInterval(() => { if (ac.state !== 'running') return; while (SONG[i][0] + t0 < ac.currentTime + 1.4) { SONG[i][1](Math.max(ac.currentTime, t0 + SONG[i][0])); if (++i >= SONG.length) { i = 0; t0 += LONG; } } }, 300);
  }
  return {
    start,
    get on() { return on; },
    toggle() { on = !on; if (ac) out.gain.setTargetAtTime(on ? .85 : 0, ac.currentTime, .05); return on; },
    // each lamp that catches: a tiny tick of glass, where the light is
    chime(i, n, x) { if (!ac) return; const t = ac.currentTime + Math.random() * .03, o = ac.createOscillator(), e = ac.createGain(), p = side(x); o.frequency.value = f(96 + [0, 4, 7, 12][i % 4]) * (1 + Math.random() * .004); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.014, t + .002); e.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(e); e.connect(p); p.connect(out); p.connect(wet); o.start(t); o.stop(t + .55); },
    // called on every frame while the light climbs (v 1) and once when it is let go (v 0)
    air(v, p, x) {
      if (!ac) return; const t = ac.currentTime; airG.gain.setTargetAtTime(v * (.004 + .035 * p * p), t, .25); air.frequency.setTargetAtTime(500 + 3600 * p * p, t, .3);
      if (!climb) { if (!v || p >= 1) return; climber(); } const c = climb;
      c.g.gain.setTargetAtTime(v ? .10 + .13 * p : .035, t, v ? .3 : .5); c.l.frequency.setTargetAtTime(v ? 420 + 2300 * p * p : 340, t, .3);
      let k = 0; while (k + 1 < STEPS.length && p >= STEPS[k + 1][0]) k++; if (k !== c.step) { c.step = k; c.os.forEach((o, i) => o.forEach(q => q.frequency.setTargetAtTime(f(STEPS[k][1][i]), t, .06))); }
      if (!v || p > .985) return; if (c.next < t - .3) { c.next = t + .02; c.k = 0; }
      while (c.next < t + .12) { const set = STEPS[k][2], low = 57 + 19 * p, notes = []; for (let m = Math.ceil(low); notes.length < 6; m++) if (set.includes(m % 12)) notes.push(m); const j = c.k++ % 8; pluck(notes[RUN[j]], c.next, (j % 4 ? .15 : .24) * (.75 + .5 * p), (x || 0) * .7, .55); if (!j) pluck(STEPS[k][1][1], c.next, .22, 0, .4); c.next += .15 - .045 * p; }
    },
    // tape, two pairs of flaps, and the light that was inside
    open() {
      if (!ac) return; const t0 = ac.currentTime + .02, t = t0 + .72;
      // the ribbon slips and turns to gold dust
      hiss(t0, .42, 'bandpass', 1500, 5200, .9, .26, { a: .16, x: -.3, far: .4 }); hiss(t0 + .16, .5, 'highpass', 6000, 9000, .5, .05, { a: .2, x: .3, far: 1 });
      for (let i = 0; i < 15; i++) { const u = t0 + .10 + i * .052 + Math.random() * .03; bell(84 + [0, 4, 7, 11, 12, 16, 19][(i * 3) % 7], u, .034 + .02 * Math.sin(i / 15 * 3.1), 1.5, .6); }
      for (let i = 0, u = 0; i < 26; i++) { u += .008 + Math.random() * .008; hiss(t + u, .012 + Math.random() * .014, 'bandpass', 2400 + i * 95 + Math.random() * 900, 3800 + i * 90, 1.1, .16 + .012 * i * Math.random(), { a: .001, x: -.5 + i / 26, far: .1 }); }
      hiss(t, .3, 'highpass', 2600, 5200, .5, .05, { a: .05, far: .1 });
      [[.34, 150, -.15, .8], [.46, 128, .12, 1], [.86, 190, .5, .55], [.97, 176, -.5, .55]].forEach(([d, hz, x, v]) => { hiss(t + d - .1, .16, 'bandpass', 420, 1500, .8, .09 * v, { a: .07, x, far: .15 }); hiss(t + d + .06, .09, 'lowpass', 1500, 260, .8, .5 * v, { a: .002, x, far: .2 }); thud(t + d + .06, hz, .13, .28 * v); });
      for (let i = 0; i < 9; i++) hiss(t + .3 + Math.random() * .85, .02, 'bandpass', 900 + Math.random() * 900, 700, 5, .12, { a: .002, x: Math.random() - .5, far: .2 });
      pad([48, 55, 62, 64, 67], t + .45, 4.6, .036); pad([36, 43], t + .5, 4.2, .05); hiss(t + .5, 1.6, 'bandpass', 700, 4200, 1.2, .022, { a: .7, far: 1.2 });
      [48, 55, 60, 62, 64, 67, 72, 74, 76, 79, 84].forEach((m, i) => pluck(m, t + .92 + i * .078 + i * i * .0022, .15 + .012 * i, -.5 + i * .1, .8)); bell(91, t + 2.05, .035, 3.2, .4); bell(96, t + 2.2, .028, 3.4, .4);
    },
    ignite() {
      if (!ac) return; const now = ac.currentTime, t = now + .33;
      if (climb) { const c = climb; climb = null; c.g.gain.cancelScheduledValues(now); c.g.gain.setTargetAtTime(.0001, t - .04, .05); [...c.os.flat(), c.shake].forEach(o => o.stop(t + 1)); }
      hiss(now, .33, 'bandpass', 2600, 7000, .8, .10, { a: .3, far: .5, pow: .4 });
      const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(38, t + 1.1); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.5, t + .02); e.gain.exponentialRampToValueAtTime(.001, t + 2.4); o.connect(e); e.connect(out); o.start(t); o.stop(t + 2.5);
      hiss(t, .5, 'lowpass', 900, 90, .7, .5, { a: .003, far: .5 }); hiss(t, 4.2, 'highpass', 5200, 7600, .4, .05, { a: .02, far: .8 });
      pad([48, 55, 60, 64, 67, 72], t, 6.5, .04); pad([36, 43, 76, 79], t, 5.6, .022); const SC = [0, 2, 4, 7, 9]; for (let i = 0; i < 24; i++) pluck(48 + 12 * Math.floor(i / 5) + SC[i % 5], t + .03 + i * .042, .13 + .004 * i, -.7 + i * .06, .8);
      [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => bell(m, t + i * .055, .085, 3.6)); for (let i = 0; i < 14; i++) bell(84 + PENTA[Math.random() * 5 | 0] + 12 * (Math.random() * 2 | 0), t + .6 + Math.random() * 3, .022, 1.6, .3);
      clearTimeout(timer); timer = setTimeout(song, 5200); },
    ball(i) { if (!ac) return; bell(72 + PENTA[i % 5] + 12 * (i % 2), ac.currentTime, .16, 2.4); },
    wish() { if (!ac) return; const t = ac.currentTime; [79, 81, 84, 86, 88, 91, 96].forEach((m, i) => bell(m, t + .5 + i * .32, .07, 2.6, .5)); },
    // a meteor: a breath that crosses the sky, and two far bells after it
    meteor(x) { if (!ac) return; const t = ac.currentTime + .02; hiss(t, 1.1, 'bandpass', 6800, 2300, 1.4, .034, { a: .22, x: -x * .6, far: 1.2 }); hiss(t + .25, 1.1, 'bandpass', 5200, 1900, 1.6, .026, { a: .2, x: x * .8, far: 1.2 }); bell(96, t + .55, .022, 2.8, .4); bell(91, t + .78, .016, 3, .4); },
    sleep(h) { if (ac) h ? ac.suspend() : ac.resume(); }
  };
};
