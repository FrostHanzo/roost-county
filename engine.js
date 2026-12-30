// Roost County: engines. Nothing here is a recording. Each cylinder's exhaust stroke is pushed down a model of its pipe,
// and the result is baked into short loops at several engine speeds, on and off the gas, which the game blends as you ride.
const ENGINES = {
  // n: turns of the crank per firing cycle (1 = two-stroke, 2 = four-stroke), fire: when each cylinder fires (share of a cycle), pipe: length in metres
  two50: { n: 1, fire: [0], idle: 2300, max: 11500, pipe: .62, back: .74, ring: .9, ringF: 1.0, edge: 1.15, dull: 5200, wet: .5, mech: .7, whine: .16, gears: 1 },
  two125: { n: 1, fire: [0], idle: 1900, max: 11800, pipe: .86, back: .78, ring: 1.0, ringF: .72, edge: 1.2, dull: 5000, wet: .45, mech: .55, whine: .12, gears: 6 },
  four250: { n: 2, fire: [0], idle: 1900, max: 12800, pipe: 1.0, back: .62, ring: .5, ringF: .55, edge: 1.0, dull: 3900, wet: .32, mech: .5, whine: .08, gears: 5 },
  four450: { n: 2, fire: [0], idle: 1700, max: 10800, pipe: 1.22, back: .66, ring: .55, ringF: .42, edge: 1.1, dull: 3300, wet: .34, mech: .42, whine: .07, gears: 5 },
  quad: { n: 2, fire: [0], idle: 1600, max: 9800, pipe: 1.42, back: .6, ring: .5, ringF: .36, edge: .9, dull: 2700, wet: .3, mech: .45, whine: .1, gears: 5, heft: .45 },
  buggy: { n: 2, fire: [0, .25, .5, .75], idle: 1100, max: 8600, pipe: 1.1, back: .58, ring: .4, ringF: .5, edge: .8, dull: 3000, wet: .24, mech: .3, whine: .16, gears: 4, heft: .5 },
  truck: { n: 2, fire: [0, .125, .25, .375, .5, .625, .75, .875], amp: [1, .82, 1.1, .74, .95, 1.12, .8, 1.04], idle: 800, max: 7000, pipe: 1.9, back: .64, ring: .35, ringF: .28, edge: 1.0, dull: 2300, wet: .3, mech: .2, whine: .3, gears: 3, heft: .8 },
  two500: { n: 1, fire: [0], idle: 1600, max: 8800, pipe: 1.15, back: .8, ring: 1.05, ringF: .5, edge: 1.25, dull: 4300, wet: .45, mech: .5, whine: .1, gears: 5 },
  radial: { n: 2, fire: [0, .143, .286, .429, .571, .714, .857], amp: [1, .85, 1.1, .8, 1, .9, 1.06], idle: 520, max: 2500, pipe: .9, back: .55, ring: .4, ringF: .4, edge: 1.1, dull: 2200, wet: .2, mech: .4, whine: .1, gears: 1, heft: .7 },
  cart: { n: 2, fire: [0], idle: 1500, max: 6400, pipe: .8, back: .6, ring: .5, ringF: .6, edge: .7, dull: 2600, wet: .3, mech: .6, whine: .14, gears: 1 },
  tractor: { n: 2, fire: [0, .25, .5, .75], amp: [1, .85, 1.08, .8], idle: 620, max: 3900, pipe: 1.6, back: .62, ring: .5, ringF: .34, edge: 1.2, dull: 1900, wet: .2, mech: .75, whine: .2, gears: 3, heft: .8 },
};
const ENGINE_OF = k => ({ b50: 'two50', b65: 'two50', b85: 'two50', b125: 'two125', b250: 'four250', b450: 'four450', quad: 'quad', buggy: 'buggy', truck: 'truck', cart: 'cart', tractor: 'tractor', b500: 'two500', trophy: 'truck', plane: 'radial', heli: 'radial' })[k] || 'four250';
function bakeEngine(E, rpm, load, SR) {
  let seed = (rpm | 0) * 7 + (load * 100 | 0) + 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, TAU = Math.PI * 2;
  const cyc = E.n * 60 / rpm, count = Math.max(6, Math.round(.95 / cyc)), N = Math.round(cyc * count * SR), T = N / SR, src = new Float32Array(N), breath = new Float32Array(N), tick = new Float32Array(N), C = E.fire.length, k = rpm / E.max;
  // one bang after another, each a little different from the last
  const add = (buf, t, f, len) => { const i0 = Math.floor(t * SR); for (let i = 0; i < len; i++) { const v = f(i / SR); buf[((i0 + i) % N + N) % N] += v; } };
  for (let c = 0; c < count; c++) for (let q = 0; q < C; q++) {
    const t = (c + E.fire[q] + (rnd() - .5) * (.012 + .02 * (1 - k)) / C) * cyc; let a = (E.amp ? E.amp[q] : 1) * (1 + (rnd() - .5) * (.16 + .3 * (1 - load)));
    if (load < .3) { if (E.n === 1 && rnd() < .45) a *= .25; else if (rnd() < .12) a *= .45; } a *= .24 + .76 * load;
    const open = cyc * (E.n === 1 ? .34 : .3), sharp = .00035 + .0009 * (1 - load) + .0004 / Math.max(.5, k), blow = Math.min(open * .45, .0042), mid = open * .42, w = open * .26;
    add(src, t, x => a * ((1 - Math.exp(-x / sharp)) * Math.exp(-x / blow) * 1.25 * E.edge + .34 * Math.exp(-(((x - mid) / w) ** 2))), Math.min(N, Math.ceil(open * 2.2 * SR)));
    const intake = t + cyc * .52; add(breath, intake, x => a * Math.sin(Math.PI * Math.min(1, x / (open * .9))) ** 2, Math.ceil(open * .9 * SR));
    for (const [ph, g] of E.n === 1 ? [[.02, 1], [.5, .5]] : [[.0, .8], [.24, 1], [.49, .7], [.74, .9]]) add(tick, t + ph * cyc, x => g * (.7 + rnd() * .6) * Math.exp(-x / .0011) * (rnd() - .5), 130);
  }
  const mean = src.reduce((s, v) => s + v, 0) / N; for (let i = 0; i < N; i++) src[i] -= mean;
  // the pipe: pressure runs to the open end, most of it flips over and comes back
  const speed = 470 + 120 * load, D = Math.max(8, Math.round(2 * E.pipe / speed * SR)), line = new Float32Array(D), body = new Float32Array(Math.max(4, Math.round(.42 * D))); let li = 0, bi = 0, lp = 0, out0 = 0, hp = 0, d1 = 0, d2 = 0, d3 = 0, nz = 0, in1 = 0, in2 = 0, tl = 0, r1 = 0, r2 = 0, low = 0, env = 0;
  const fR = Math.min(SR * .4, E.ringF * (640 + 380 * k)), bw = 90 + 140 * (1 - E.ring), rr = Math.exp(-Math.PI * bw / SR), rc = 2 * rr * Math.cos(TAU * fR / SR), a1 = 1 - Math.exp(-TAU * (1400 + 2600 * load) / SR), aD = 1 - Math.exp(-TAU * (E.dull * (.55 + .75 * load)) / SR), hD = Math.exp(-TAU * 38 / SR), fi = 260 + 500 * k + 260 * load, ri = Math.exp(-Math.PI * 170 / SR), ci = 2 * ri * Math.cos(TAU * fi / SR), aL = 1 - Math.exp(-TAU * 140 / SR);
  const wav = new Float32Array(N), turns = E.gears === 1 ? 19 : 23, wh = Math.round(turns * count * E.n) / T;
  const f1 = 1050 / Math.sqrt(E.pipe), f2 = f1 * 1.83, q1 = Math.exp(-Math.PI * 330 / SR), q2 = Math.exp(-Math.PI * 520 / SR), c1 = 2 * q1 * Math.cos(TAU * f1 / SR), c2 = 2 * q2 * Math.cos(TAU * f2 / SR); let p1 = 0, p2 = 0, p3 = 0, p4 = 0;
  let s2 = 5 + (rpm | 0); const hiss = new Float32Array(N); for (let i = 0; i < N; i++) { s2 = (s2 * 48271) % 2147483647; hiss[i] = s2 / 1073741823 - 1; }
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < N; i++) { // the first laps let the pipe settle so the end meets the start
    const back = line[li], flow = src[i]; nz += .5 * (hiss[i] - nz); const u = flow + Math.abs(flow) * nz * (.30 + .22 * load) + back; lp += a1 * (u - lp); line[li] = -E.back * lp; if (++li >= D) li = 0;
    const b = body[bi]; body[bi] = u * .5 + b * .38; if (++bi >= body.length) bi = 0; const tail = u + b * .45, rad = (tail - out0 * .985) * 4.2; out0 = tail;
    const r = rad * .22 + rc * r1 - rr * rr * r2; r2 = r1; r1 = r; low += aL * (tail - low); const m1 = rad * .3 + c1 * p1 - q1 * q1 * p2; p2 = p1; p1 = m1; const m2 = rad * .3 + c2 * p3 - q2 * q2 * p4; p4 = p3; p3 = m2; let y = rad + r * E.ring * (.05 + .1 * load) + m1 * .16 * E.edge + m2 * .1 * E.edge * (.4 + .6 * load) + low * (E.heft || .3); // the can rings at its own two notes
    const inn = breath[i] * (hiss[(i * 3 + 7) % N] * .5 + .55), v = inn * .02 + ci * in1 - ri * ri * in2; in2 = in1; in1 = v; y += v * (.10 + .55 * load) * E.wet;
    tl += .55 * (tick[i] - tl); y += (tick[i] - tl) * E.mech * (.14 + .18 * k); y += Math.sin(TAU * wh * i / SR) * E.whine * (.03 + .1 * k) * (.7 + .3 * load);
    hp = hD * (hp + y - d3); d3 = y; let z = Math.tanh(hp * (.7 + 1.1 * load)); d1 += aD * (z - d1); d2 += aD * (d1 - d2); if (pass === 2) wav[i] = d2 * .72 + d1 * .28;
  }
  let e = 0; for (const v of wav) e += v * v; e = Math.sqrt(e / N) || 1; const g = .2 / e; for (let i = 0; i < N; i++) wav[i] = Math.max(-1, Math.min(1, wav[i] * g)); return wav;
}
const STEPS = [0, .16, .32, .5, .68, .84, 1];
const EngineBank = (() => { // loops are made once per kind of engine, a few milliseconds at a time
  const made = {}, B = {}; let wk = null, waits = {}, n = 0; try { const u = URL.createObjectURL(new Blob([bakeEngine.toString() + ';onmessage=e=>{const[i,E,r,l]=e.data,w=bakeEngine(E,r,l,32000);postMessage([i,w],[w.buffer])}'], { type: 'text/javascript' })); wk = new Worker(u); wk.onmessage = e => { const f = waits[e.data[0]]; delete waits[e.data[0]]; f?.[0](e.data[1]); }; wk.onerror = () => { wk = null; const w = waits; waits = {}; for (const k in w) w[k][1](); }; } catch { wk = null; }
  const bake = (E, rpm, l, done) => { const here = () => setTimeout(() => done(bakeEngine(E, rpm, l, 32000)), 4); if (!wk) return here(); waits[++n] = [done, here]; try { wk.postMessage([n, E, rpm, l]); } catch { delete waits[n]; here(); } }; // off to the side, so making them never stalls the game
  B.get = name => { if (made[name]) return made[name]; const E = ENGINES[name], bank = made[name] = { E, on: [], off: [], ready: false }, jobs = STEPS.flatMap((s, i) => [[i, 1], [i, 0]]); const work = () => { const [i, l] = jobs.shift(), rpm = E.idle + (E.max - E.idle) * STEPS[i]; bake(E, rpm, l ? 1 : .12, w => { bank[l ? 'on' : 'off'][i] = { w, rpm }; if (jobs.length) work(); else bank.ready = true; }); }; setTimeout(work, 0); return bank; };
  return B;
})();
// one voice: every loop of one engine running together, only the nearest two heard
function makeEngine(ac, out) {
  const g = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null, shelf = ac.createBiquadFilter(); shelf.type = 'lowpass'; shelf.frequency.value = 9000; g.gain.value = 0; g.connect(shelf); pan ? shelf.connect(pan).connect(out) : shelf.connect(out);
  const V = { name: '', bank: null, src: [], gear: 1, cut: 0, rpm: 0, load: 0, bounce: 0, pops: 0, shifted: '' };
  const drop = () => { for (const s of V.src) { try { s.s.stop(); } catch { } s.s.disconnect(); s.g.disconnect(); } V.src = []; };
  V.use = name => { if (V.name === name) return; V.name = name; drop(); V.bank = EngineBank.get(name); V.rpm = 0; V.gear = 1; };
  const begin = () => { for (const kind of ['on', 'off']) V.bank[kind].forEach((L, i) => { if (!L.b) { L.b = ac.createBuffer(1, L.w.length, 32000); L.b.copyToChannel(L.w, 0); } const s = ac.createBufferSource(), q = ac.createGain(); s.buffer = L.b; s.loop = true; q.gain.value = 0; s.connect(q).connect(g); s.start(0, Math.random() * L.b.duration); V.src.push({ s, g: q, rpm: L.rpm, kind, i }); }); };
  // wheel: how fast the driven wheel turns as a share of top speed; the gearbox turns that into engine speed
  V.drive = (dt, wheel, gas, o = {}) => {
    if (!V.bank) return 0; const E = V.bank.E, G = E.gears, top = i => ((i / G) ** .82), w = Math.max(0, wheel); V.shifted = ''; V.cut = Math.max(0, V.cut - dt); let at = w / top(V.gear);
    if (!V.cut && at > (gas > .5 ? .97 : .8) && V.gear < G && !o.air) { V.gear++; V.cut = .085; V.shifted = 'up'; } else if (!V.cut && V.gear > 1 && w / top(V.gear - 1) < (gas > .5 ? .74 : .55)) { V.gear--; V.cut = .06; V.shifted = 'down'; } at = w / top(V.gear);
    const slip = V.gear === 1 || G === 1 ? gas * (G === 1 ? .52 : .42) * Math.max(0, 1 - w / (top(1) * .75)) : 0; let want = Math.max(at, slip); if (o.free) want = Math.max(want, gas * .93); if (o.clutch && gas) want = Math.max(want, .9);
    let load = V.cut && V.shifted !== 'down' ? .05 : gas; if (want > .985) { V.bounce += dt; want = 1; if (V.bounce % .075 < .034) load = 0; } else V.bounce = 0;
    V.rpm += (want - V.rpm) * Math.min(1, dt * (want > V.rpm ? 16 : V.cut ? 20 : 7)); V.load += (load - V.load) * Math.min(1, dt * 28); return V.rpm;
  };
  V.sound = (vol, o = {}) => {
    if (!V.bank?.ready) return; if (!V.src.length) begin(); const t = ac.currentTime, E = V.bank.E, k = Math.min(1.04, V.rpm + (V.rpm < .06 ? .012 * Math.sin(t * 9) + .008 * Math.sin(t * 23) : 0)), rpm = E.idle + (E.max - E.idle) * k, dop = o.doppler || 1; let a = 0; while (a < STEPS.length - 2 && k > STEPS[a + 1]) a++; const f = Math.max(0, Math.min(1, (k - STEPS[a]) / (STEPS[a + 1] - STEPS[a])));
    const L = Math.min(1, V.load), on = Math.sin(L * Math.PI / 2), off = Math.cos(L * Math.PI / 2) * .62; for (const s of V.src) { const m = s.i === a ? Math.cos(f * Math.PI / 2) : s.i === a + 1 ? Math.sin(f * Math.PI / 2) : 0; s.g.gain.setTargetAtTime(m * (s.kind === 'on' ? on : off), t, .018); if (m) s.s.playbackRate.setTargetAtTime(rpm / s.rpm * dop, t, .012); }
    g.gain.setTargetAtTime(vol * (.62 + .38 * k), t, .03); shelf.frequency.setTargetAtTime(o.far ? Math.max(700, 9000 / (1 + o.far / 18)) : 9500, t, .05); if (pan) pan.pan.setTargetAtTime(o.pan || 0, t, .05);
  };
  V.quiet = () => g.gain.setTargetAtTime(0, ac.currentTime, .05); return V;
}
