// Roost County: original songs, played live by synthesised guitars, bass and drums.
// Rhythm strings are 16ths: x = palm mute, O = open chord, - = hold, . = rest. Riffs are semitones from the key.
const SONGS = [
  { name: 'Gravel Teeth', bpm: 172, key: 40, order: 'iaabbaabbcb', parts: {
    i: { bars: 4, ch: [0, 0, 3, -2], g: 'O---x.x.O-x.x.x.', d: 'fill', l: 0 }, a: { bars: 4, ch: [0, 0, -4, -2], g: 'x.xxx.x.O--.x.xx', d: 'punk', l: 0 }, b: { bars: 4, ch: [0, 7, -4, 3], g: 'O-O-O-O-O-O-OOO-', d: 'open', l: [12, 0, 15, 14, 0, 10, 7, 0, 12, 0, 14, 15, 0, 19, 17, 0] }, c: { bars: 4, ch: [5, 3, 0, -2], g: 'O-------x.x.x.x.', d: 'half', l: [19, 0, 0, 17, 0, 0, 15, 0, 14, 0, 0, 12, 0, 10, 0, 0] } } },
  { name: 'Loose Chain', bpm: 106, key: 38, order: 'aabbaabbcc', parts: {
    a: { bars: 4, ch: [0, 0, 1, 0], g: 'O..xx.O..x.xO-x.', riff: [0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 5, 6, 0, 0, 0], d: 'groove', l: 0 }, b: { bars: 4, ch: [0, -2, 3, 5], g: 'O---O-xxO---x.x.', d: 'open', l: [0, 0, 12, 0, 15, 0, 17, 0, 18, 0, 17, 0, 15, 0, 12, 0] }, c: { bars: 4, ch: [0, 0, 6, 5], g: 'x.xxO---x.xxO-O-', d: 'half', l: 0 } } },
  { name: 'Dust Choir', bpm: 146, key: 42, order: 'iabbabbcbb', parts: {
    i: { bars: 4, ch: [0, -4, 3, -2], g: '................', d: 'toms', l: [12, 0, 19, 0, 15, 0, 14, 0, 12, 0, 19, 0, 17, 0, 15, 0] }, a: { bars: 4, ch: [0, 0, -4, -2], g: 'x.x.x.x.x.x.x.xx', d: 'groove', l: [12, 0, 19, 0, 15, 0, 14, 0, 12, 0, 19, 0, 17, 0, 15, 0] }, b: { bars: 4, ch: [0, -4, 3, -2], g: 'O--O--O-O--O--O-', d: 'open', l: [24, 0, 0, 22, 0, 0, 19, 0, 0, 0, 22, 0, 19, 0, 17, 0] }, c: { bars: 4, ch: [-7, -4, -2, -2], g: 'O---------------', d: 'half', l: [19, 0, 0, 0, 22, 0, 0, 0, 24, 0, 0, 0, 22, 0, 0, 0] } } },
  { name: 'Knucklebone Hill', bpm: 188, key: 45, order: 'iaabbccbb', parts: {
    i: { bars: 4, ch: [0, 5, 0, 7], g: 'O-xxO-xxO-xxOOO-', d: 'toms', l: 0 }, a: { bars: 4, ch: [0, 5, 0, 7], g: 'O-xxO-xxO-xxO-xx', d: 'punk', l: 0 }, b: { bars: 4, ch: [-3, 5, 0, 7], g: 'O-O-O-O-O-O-O-O-', d: 'open', l: [16, 0, 19, 0, 21, 0, 19, 16, 0, 0, 14, 0, 16, 0, 12, 0] }, c: { bars: 4, ch: [2, 2, 5, 7], g: 'O---....O---....', d: 'half', l: 0 } } },
];
const DRUMS = { punk: ['x...x..xx...x...', '....x.......x...', 'x.x.x.x.x.x.x.x.'], open: ['x..x..x.x..x..x.', '....x.......x..x', 'O.O.O.O.O.O.O.O.'], half: ['x.....x...x.....', '........x.......', 'O...O...O...O...'], groove: ['x..x..x..xx.....', '....x..x....x...', 'x.xxx.x.x.xxx.O.'], toms: ['x.......x.....x.', '................', 'x...x...x...x...', 'x..x..x.x..xx.xx'], fill: ['x...x...x...x...', '....x.......xxxx', 'O...O...O...O...'] };
function makeBand(ac, out) {
  const g = (v, to) => { const n = ac.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }, flt = (type, f, q, to, gain = 0) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; n.connect(to); return n; }, shape = (k, to) => { const n = ac.createWaveShaper(); n.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = (i / 512 - 1) * k; return Math.tanh(x + .18) - Math.tanh(.18); }); n.oversample = '2x'; n.connect(to); return n; };
  const bus = g(1, out), amps = [-.75, .75].map(p => { const pan = ac.createStereoPanner(); pan.pan.value = p; pan.connect(bus); const lvl = g(.2, pan); return shape(9, flt('peaking', 820, .8, flt('peaking', 2500, 1, flt('lowpass', 4300, .8, flt('highpass', 95, .7, lvl)), 5), -4)); });
  const bass = shape(2.2, flt('lowpass', 1100, .6, g(.34, bus))), dl = ac.createDelay(1), fb = g(.32); dl.delayTime.value = .27; const lead = shape(5, flt('lowpass', 3300, .8, g(.1, bus))), wet = g(.35, bus); lead.connect(dl); dl.connect(fb); fb.connect(dl); { const lw = g(.09, wet); dl.connect(lw); }
  const kit = g(.85, bus), nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const hz = m => 440 * 2 ** ((m - 69) / 12), env = (n, t, a, d, v) => { n.gain.setValueAtTime(0.0001, t); n.gain.linearRampToValueAtTime(v, t + a); n.gain.setTargetAtTime(0.0001, t + a + d * .7, d * .22); };
  const osc = (type, f, t, l, to, det = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(t + l); return o; };
  const noise = (t, l, v, type, f, q = .7) => { const s = ac.createBufferSource(), e = ac.createGain(); s.buffer = nb; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0008, t + l); s.connect(flt(type, f, q, e)); e.connect(kit); s.start(t, Math.random() * .4); s.stop(t + l); };
  const B = {
    chord(m, t, l, mute) { amps.forEach((a, i) => { const e = ac.createGain(); const lp = flt('lowpass', mute ? 620 : 5200, .7, e); env(e, t, .003, mute ? .07 : l, mute ? .5 : .32); e.connect(a); for (const n of mute ? [0, 7] : [0, 7, 12]) osc('sawtooth', hz(m + n), t + i * .004, (mute ? .16 : l + .14), lp, (i ? 6 : -6) + Math.random() * 4); }); },
    bass(m, t, l) { const e = ac.createGain(); env(e, t, .004, l, .75); e.connect(bass); osc('sawtooth', hz(m - 12), t, l + .12, e); osc('triangle', hz(m - 12), t, l + .12, e); },
    lead(m, t, l) { const e = ac.createGain(); env(e, t, .006, l, .5); e.connect(lead); const o = osc('sawtooth', hz(m), t, l + .15, e); o.frequency.setValueAtTime(hz(m) * .985, t); o.frequency.linearRampToValueAtTime(hz(m), t + .04); osc('square', hz(m), t, l + .15, e, 5); },
    kick(t, v = 1) { const e = ac.createGain(); e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.001, t + .22); e.connect(kit); const o = osc('sine', 150, t, .24, e); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(46, t + .07); noise(t, .018, .4 * v, 'highpass', 2500); },
    snare(t, v = 1) { const e = ac.createGain(); e.gain.setValueAtTime(.5 * v, t); e.gain.exponentialRampToValueAtTime(.001, t + .11); e.connect(kit); const o = osc('triangle', 210, t, .13, e); o.frequency.exponentialRampToValueAtTime(165, t + .08); noise(t, .17, .6 * v, 'highpass', 1500); noise(t, .09, .35 * v, 'bandpass', 900, 1); },
    hat(t, open) { noise(t, open ? .22 : .045, open ? .17 : .16, 'highpass', open ? 6500 : 8200); }, crash(t) { noise(t, 1.3, .32, 'highpass', 4200); noise(t, .8, .12, 'bandpass', 6200, 2); },
    tom(t, f) { const e = ac.createGain(); e.gain.setValueAtTime(.75, t); e.gain.exponentialRampToValueAtTime(.001, t + .26); e.connect(kit); const o = osc('sine', f, t, .28, e); o.frequency.exponentialRampToValueAtTime(f * .6, t + .2); noise(t, .03, .16, 'bandpass', 1400); },
  };
  B.bus = bus; let song, sec, bar, st, next = 0;
  B.play = (i, t) => { song = SONGS[i]; sec = bar = st = 0; next = t; };
  B.run = until => { // schedule every 16th up to `until`; true when the song has ended
    while (song && next < until) {
      const P = song.parts[song.order[sec]], q = 15 / song.bpm, t = Math.max(next, ac.currentTime), root = song.key + P.ch[bar % P.ch.length], c = P.g[st], last = bar === P.bars - 1, D = DRUMS[P.d], v = .95 + Math.random() * .1;
      if (c === 'x' || c === 'O') { let n = 1; while (st + n < 16 && P.g[st + n] === '-') n++; const m = root + (P.riff ? P.riff[st] : 0); B.chord(m, t, n * q * .92, c === 'x'); B.bass(m, t, n * q * .9); }
      if (P.g[0] === '.' && st % 4 === 0) B.bass(root, t, q * 3); if (P.l && P.l[st]) B.lead(song.key + P.l[st] + (P.d === 'open' && song.key < 41 ? 12 : 12), t, q * 2.2);
      const roll = last && st >= 12 && sec % 2; if (st === 0 && bar === 0) B.crash(t); if (D[0][st] === 'x') B.kick(t, v); if (D[1][st] === 'x' || roll) B.snare(t, roll && st % 2 ? .6 : v); if (D[2][st] !== '.') B.hat(t, D[2][st] === 'O'); if (D[3] && D[3][st] === 'x') B.tom(t, 150 - (st % 8) * 9);
      next += q; if (++st === 16) { st = 0; if (++bar === P.bars) { bar = 0; if (++sec === song.order.length) { song = null; } } }
    } return !song;
  }; return B;
}
