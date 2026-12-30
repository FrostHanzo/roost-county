// Roost County: the machines, the riders, how they ride and how they fall.
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GRAV = 14.2, PRO = { on: false }; // pro physics: less help in the air, less grip, harder landings
const MACHINES = {
  b250: { name: '250cc', blurb: 'Light and quick to turn', wb: 1.45, tr: .3, acc: 11.5, vmax: 26.5, turn: 2.75, grip: 17.5, air: 4.6, pop: 1.08, tol: .95, bars: [.38, 1.13, .4], peg: [.22, .42, -.05], sit: [0, 1.0, -.28], stats: [6, 9, 8] },
  b450: { name: '450cc', blurb: 'Most power, harder to hold', wb: 1.48, tr: .3, acc: 13.5, vmax: 29.5, turn: 2.45, grip: 16.2, air: 4.1, pop: 1, tol: .9, bars: [.39, 1.15, .4], peg: [.23, .42, -.05], sit: [0, 1.02, -.28], stats: [10, 6, 7] },
  b500: { name: '500cc', blurb: 'Two-stroke, no manners at all', wb: 1.5, tr: .3, acc: 16, vmax: 32, turn: 2.3, grip: 15.6, air: 3.9, pop: 1, tol: .86, bars: [.39, 1.15, .4], peg: [.23, .42, -.05], sit: [0, 1.02, -.28], stats: [10, 5, 5] },
  quad: { name: 'Quad', blurb: 'Planted, forgiving, heavy', quad: true, wb: 1.28, tr: 1.0, acc: 12, vmax: 27, turn: 2.35, grip: 20, air: 3.5, pop: .9, tol: 1.15, bars: [.38, 1.06, .34], peg: [.36, .38, .02], sit: [0, .9, -.26], stats: [7, 7, 10] },
};
for (const [k, name, sc, acc, vmax, turn, grip, air, pop, hz, stats] of [['b50', '50cc', .62, 8.6, 16, 3.3, 17, 5.2, 1.3, 128, [2, 10, 6]], ['b65', '65cc', .7, 9.5, 18.5, 3.15, 17.2, 5.1, 1.25, 112, [3, 10, 6]], ['b85', '85cc', .82, 10.4, 21.5, 3, 17.4, 5, 1.2, 98, [4, 9, 7]], ['b125', '125cc', .95, 11, 24.5, 2.85, 17.5, 4.8, 1.13, 82, [5, 9, 7]]]) MACHINES[k] = { ...MACHINES.b250, name, sc, acc, vmax, turn, grip, air, pop, hz, stats, wb: 1.45 * sc, tol: 1, cam: .8 + .2 * sc, bars: [.38, 1.13, .4].map(v => v * sc), peg: [.22, .42, -.05].map(v => v * sc), sit: [0, sc + .02, -.28 * sc] };

const JN = ['pelvis', 'chest', 'head', 'sl', 'sr', 'el', 'er', 'hl', 'hr', 'kl', 'kr', 'fl', 'fr'];
const LINKS = [['pelvis', 'chest'], ['chest', 'head'], ['chest', 'sl'], ['chest', 'sr'], ['sl', 'sr'], ['pelvis', 'sl'], ['pelvis', 'sr'], ['sl', 'el'], ['sr', 'er'], ['el', 'hl'], ['er', 'hr'], ['pelvis', 'kl'], ['pelvis', 'kr'], ['kl', 'fl'], ['kr', 'fr'], ['head', 'pelvis']];
const _a = V3(), _b = V3(), _c = V3(), _m = new THREE.Matrix4(), UP = V3(0, 1, 0), _q = new THREE.Quaternion();
function bend(a, b, l, pole, out) { // two equal bones
  _a.subVectors(b, a); const d = _a.length() || .001; _a.divideScalar(d); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)).normalize();
  return out.addVectors(a, b).multiplyScalar(.5).addScaledVector(_b, Math.sqrt(Math.max(0, l * l - d * d / 4)));
}
function poseRider(R, r) { // local pose from riding state, then into the world
  const S = r.spec, j = R.j, a = r.pose, t = r.tr, k = smooth(0, 1, r.trickT) * (1 + .06 * Math.sin(r.airT * 5)), A = (n, b, w) => { b.x = lerp(b.x, n[0], w); b.y = lerp(b.y, n[1], w); b.z = lerp(b.z, n[2], w); };
  const lx = r.lean * (S.quad ? .26 : -.05);
  j.pelvis.set(S.sit[0] + lx, S.sit[1] + a.stand * .24 - a.crouch * .1, S.sit[2] - a.lean * .24 - a.stand * .04);
  j.chest.set(lx * 1.5, .43 - a.stand * .08 - a.crouch * .14, .16 + a.stand * .1 - a.lean * .05).add(j.pelvis).setX(lx * 1.6);
  for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r'; j['h' + n].set(s * S.bars[0], S.bars[1], S.bars[2] - s * r.steerV * .1); j['f' + n].set(s * S.peg[0], S.peg[1] + .06, S.peg[2]); }
  if (!S.cage) { const q = r.m.steer, c = Math.cos(q.rotation.y), n = Math.sin(q.rotation.y), oz = q.position.z * (S.sc || 1); for (const h of [j.hl, j.hr]) { const x = h.x, z = S.bars[2] - oz; h.x = x * c + z * n; h.z = oz + z * c - x * n; } } // hands turn with the bars
  if (!S.quad && r.ground && Math.abs(r.lean) > .5 && r.speed < 17) { const n = r.lean > 0 ? 'l' : 'r', w = smooth(.5, .9, Math.abs(r.lean)); A([(r.lean > 0 ? 1 : -1) * .5, .38, .45], j['f' + n], w); }
  if (k > 0) {
    const Q = STUNTS[t], up = S.sit[1] - 1.02, pose = {}; for (const n in Q.pose) pose[n] = [...Q.pose[n]]; Q.move?.(r.airT, pose); for (const n in pose) { const p = pose[n]; p[1] += up; A(p, j[n], k * (p[3] ?? 1)); }
  }
  j.pelvis.y += r.rb; j.chest.y += r.rb * 1.15; j.pelvis.x += r.whip * .1;
  _c.subVectors(j.chest, j.pelvis).normalize(); j.head.copy(j.chest).addScaledVector(_c, .12); j.head.y += .1; j.head.z += .045;
  // in a whip the bike moves under the rider: hands and feet stay on it, head and shoulders keep facing down the track
  r.m.body.updateWorldMatrix(true, false); const B = r.m.body.matrixWorld; R.up.set(0, 1, .05).transformDirection(B); const F = r.fly || B, a2 = r.fly ? Math.min(1, Math.abs(r.whip) * 1.25) : 0;
  const ax = V3(1, 0, 0).transformDirection(B).lerp(V3(1, 0, 0).transformDirection(F), a2 * .7).normalize();
  for (const n of JN) { const w = a2 * ({ pelvis: .38, chest: .66, head: .82 }[n] || 0); if (w) { _a.copy(j[n]).applyMatrix4(F); j[n].applyMatrix4(B).lerp(_a, w); } else j[n].applyMatrix4(B); }
  for (let q = 0; q < 3; q++) { // arms and legs only reach so far
    j.sl.copy(j.chest).addScaledVector(ax, .2); j.sr.copy(j.chest).addScaledVector(ax, -.2);
    for (const [s, h, m] of [['sl', 'hl', .66], ['sr', 'hr', .66]]) { _a.subVectors(j[h], j[s]); const o = _a.length() - m; if (o > 0) { _a.setLength(o * .8); j.chest.add(_a); j.head.addScaledVector(_a, .9); } }
    for (const f of ['fl', 'fr']) { _a.subVectors(j[f], j.pelvis); const o = _a.length() - .88; if (o > 0) j.pelvis.add(_a.setLength(o * .7)); } _a.subVectors(j.chest, j.pelvis); const L = _a.length(); if (L > .52 || L < .36) { const f = (L - clamp(L, .36, .52)) * .5; _a.setLength(1); j.pelvis.addScaledVector(_a, f); j.chest.addScaledVector(_a, -f); j.head.addScaledVector(_a, -f); }
  }
  j.sl.copy(j.chest).addScaledVector(ax, .2); j.sr.copy(j.chest).addScaledVector(ax, -.2); const pole = (x, y, z) => V3(x, y, z).transformDirection(B);
  bend(j.sl, j.hl, .34, pole(.8, .25, -.5), j.el); bend(j.sr, j.hr, .34, pole(-.8, .25, -.5), j.er); bend(j.pelvis, j.fl, .45, pole(.35, .5, 1), j.kl); bend(j.pelvis, j.fr, .45, pole(-.35, .5, 1), j.kr);
}
function goLimp(R, vel, spin) { R.limp = true; for (const n of JN) { const o = _a.subVectors(R.j[n], R.j.pelvis); const v = V3(vel.x + spin * o.y * vel.x * .12 + (Math.random() - .5) * 2, vel.y + 2.5 - spin * .6 * (o.x * vel.x + o.z * vel.z) * .12, vel.z + spin * o.y * vel.z * .12 + (Math.random() - .5) * 2); R.p[n].copy(R.j[n]).addScaledVector(v, -1 / 120); } R.len = LINKS.map(([a, b]) => R.j[a].distanceTo(R.j[b])); }
function limpStep(R, G, dt) {
  for (const n of JN) { const j = R.j[n], p = R.p[n]; _a.subVectors(j, p).multiplyScalar(R.far ? .9998 : .998); p.copy(j); j.add(_a); j.y -= GRAV * dt * dt; const w = waterAt(G, j.x, j.z); if (w !== null && j.y < w) { j.y += GRAV * 1.25 * Math.min(1, (w - j.y) / .4) * dt * dt; p.lerp(j, .03); } }
  for (let k = 0; k < 4; k++) { LINKS.forEach(([a, b], i) => { const A = R.j[a], B = R.j[b]; _a.subVectors(B, A); const d = _a.length() || .001, f = (d - R.len[i]) / d * .5; A.addScaledVector(_a, f); B.addScaledVector(_a, -f); }); }
  for (const n of JN) { const j = R.j[n], p = R.p[n], h = G.at(j.x, j.z) + .09; if (j.y < h) { const vy = j.y - p.y; j.y = h; p.y = h + vy * .3; p.x = lerp(p.x, j.x, .09); p.z = lerp(p.z, j.z, .09); } }
}

/* ---------- riding ---------- */
function makeRacer(kind, color, trim, name, scene, num, look) {
  const bk = look?.bike || [color, trim], m = buildMachine(kind, bk[0], bk[1], num), R = buildRider(color, trim, num, look); scene.add(m.g, R.g);
  R.g.visible = !MACHINES[kind].hide; return { spec: MACHINES[kind], kind, color, name, m, R, in: { gas: 0, brake: 0, steer: 0, lean: 0, pre: false, clutch: false, trick: null }, pose: { stand: 0, crouch: 0, lean: 0 } };
}
function place(r, x, z, yaw, G, sp = 0) {
  Object.assign(r, { x, z, y: G.at(x, z), yaw, vx: Math.sin(yaw) * sp, vz: Math.cos(yaw) * sp, vy: 0, pitch: 0, pr: 0, roll: 0, yr: 0, lean: 0, whip: 0, wv: 0, wy: 0, wyv: 0, wpk: 0, aw: 0, tg: 9, rb: 0, rbv: 0, whipT: 0, steerV: 0, comp: 0, ground: true, airT: 0, offT: 0, turn: 0, pre: 0, preHeld: false, popT: 0, rev: 0, boost: 0, crash: 0, wob: 0, tr: null, trickT: 0, holds: {}, autoF: 0, flipTo: 0, want: null, wantT: 0, spun: 0, spinL: 0, held: null, combo: 0, speed: sp, spin: 0, piv: 0, slope: 0, rpm: 0, land: 0, slide: 0, wheelie: 0, imp: 0, sp: 0, sv: 0, pvF: sp, slip: 0, bank: 0, lastSlope: 0, turnTo: 0, wall: 0, onT: null, lastT: null, fromT: null, tMem: 0, rs: 0, ws: sp, aL: 0, al: 0, fy: 0, nf: 1, nb: 1, tslip: 0, lift: 0, spinB: 0, bott: 0, steep: 0, edge: 0, hop: 0, lip: null, nohands: null, gs: null, wet: 0, sunk: 0, skim: 0, startX: x, startZ: z, topY: 0 });
  r.R.limp = false; const S = r.spec; r.pitch = Math.atan2(G.at(x + Math.sin(yaw) * S.wb / 2, z + Math.cos(yaw) * S.wb / 2) - G.at(x - Math.sin(yaw) * S.wb / 2, z - Math.cos(yaw) * S.wb / 2), S.wb);
}
function landingSlope(r, G) { let x = r.x, z = r.z, y = r.y, vy = r.vy; for (let t = 0; t < 45; t++) { vy -= GRAV * .08; x += r.vx * .08; z += r.vz * .08; y += vy * .08; if (y <= (G.rigs ? rigTop(G, x, z, y) : G.at(x, z))) { r.tg = t * .08; break; } } const hd = r.spinL ? Math.atan2(r.vx, r.vz) : r.yaw, s = Math.sin(hd) * 1.2, c = Math.cos(hd) * 1.2; return Math.atan2(G.at(x + s, z + c) - G.at(x - s, z - c), 2.4); }
function crash(r, G, ev, why) {
  if (r.crash) return; r.crash = 2.3; r.tumble = clamp(r.speed / 6, 1, 4) * (Math.random() < .5 ? -1 : 1); r.combo = 0; r.holds = {}; r.turn = 0; r.why = why;
  if (!r.spec.cage) goLimp(r.R, { x: r.vx * .9, y: Math.max(r.vy * .3, 1.5), z: r.vz * .9 }, 1); r.vx *= .55; r.vz *= .55; r.vy = 3; ev('crash', r);
}
// water: fast and shallow it holds you up, slow and deep it swallows the engine
function swim(r, wl, dt, ev) {
  const S = r.spec, d = wl - r.y, sp = Math.hypot(r.vx, r.vz), wade = S.hide ? 2.9 : S.cage ? 1 : S.quad ? .9 : .75 * (S.sc || 1);
  if (!r.wet) { r.wet = 1; r.sunk = 0; ev('splash', r, Math.min(1.6, -r.vy / 8 + sp / 26)); if (r.airT > .4 && !r.ai && Math.abs(wrapA(r.pitch)) > S.tol + .1) return crash(r, null, ev, 'Belly flop'); if (r.vy < 0) r.vy *= sp > 11 ? .22 : .5; r.vx *= .94; r.vz *= .94; }
  const plane = clamp((sp - 8.5) / 9, 0, 1); r.vy += (plane * Math.min(1, d / .22) * 40 + GRAV * .7 * Math.min(1, d / 1.5)) * dt; r.vy *= Math.exp(-dt * (2 + 5 * Math.min(1, d)));
  const k = (.3 + Math.min(d, 1.5) * 1.7) * (1 - plane * .62) * (S.hide ? .5 : 1), q = Math.exp(-k * dt); r.vx *= q; r.vz *= q; if (plane > 0 && !r.ground) { r.skim = (r.skim || 0) + dt; const g = r.in.gas * 7 * plane * dt; r.vx += Math.sin(r.yaw) * g; r.vz += Math.cos(r.yaw) * g; const st = r.steerV * .9 * dt, c = Math.cos(st), n = Math.sin(st), x = r.vx; r.yaw += st; r.vx = x * c + r.vz * n; r.vz = r.vz * c - x * n; }
  if (Math.random() < (sp * .02 + .05)) ev('spray', r, sp); if (d > wade && sp < 9) { r.sunk = (r.sunk || 0) + dt; r.rpm *= 1 - dt * 3; if (r.sunk > 1.3) crash(r, null, ev, 'Drowned the engine'); } else r.sunk = Math.max(0, (r.sunk || 0) - dt);
}
// on a moving truck the rider works in the truck's own frame, so its speed carries into the jump
function ride(r, G, dt, ev) {
  if (!G.rigs) return rideOn(r, G, dt, ev); let t = null, near = false; if (!r.crash) for (const d of [0, r.spec.wb / 2 + .35]) { const x = r.x + Math.sin(r.yaw) * d, z = r.z + Math.cos(r.yaw) * d, q = rigUnder(G, x, z, r.y); if (q && r.y < rigH(q, rigU(q, x, z)) + .22) { t = q; near = true; break; } } /* the front wheel reaching the ramp counts */ r.onT = near ? t : null; r.tMem = near ? .3 : Math.max(0, (r.tMem || 0) - dt); if (near) r.lastT = t;
  if (!near) return rideOn(r, G, dt, ev); const w = -t.yr * rigL(t, r.x, r.z), vx = t.vx + t.sy * w + t.cy * t.yr * rigU(t, r.x, r.z), vz = t.vz + t.cy * w - t.sy * t.yr * rigU(t, r.x, r.z), f = vx * Math.sin(r.yaw) + vz * Math.cos(r.yaw); r.vx -= vx; r.vz -= vz; r.vy -= t.vy; r.pvF -= f; r.ws -= f; r.yaw += t.yr * dt; rideOn(r, G, dt, ev); r.vx += vx; r.vz += vz; r.vy += t.vy; r.pvF += f; r.ws += f; r.x += vx * dt; r.z += vz * dt; r.y += t.vy * dt; r.speed = Math.hypot(r.vx, r.vz);
}
function rideOn(r, G, dt, ev) {
  const S = r.spec, I = r.in, sy = Math.sin(r.yaw), cy = Math.cos(r.yaw), h2 = S.wb / 2;
  if (r.crash) {
    r.crash -= dt; if (!S.cage) limpStep(r.R, G, dt); r.vy -= GRAV * dt; r.x += r.vx * dt; r.z += r.vz * dt; r.y += r.vy * dt; const wq = waterAt(G, r.x, r.z); if (wq !== null && r.y < wq) { r.vy += GRAV * .85 * dt; r.vy *= .985; r.vx *= .985; r.vz *= .985; r.tumble *= .98; } const h = G.at(r.x, r.z); if (r.y < h) { r.y = h; r.vy = Math.abs(r.vy) * .3; r.vx *= .985; r.vz *= .985; r.tumble *= .985; }
    r.pitch += r.tumble * 2 * dt; r.roll += S.cage ? r.tumble * 2.4 * dt : (1.45 * Math.sign(r.tumble) - r.roll) * 4 * dt; if (S.cage) r.pitch -= r.tumble * 1.7 * dt; r.speed = Math.hypot(r.vx, r.vz); if (r.crash <= 0) { r.crash = 0; ev('respawn', r); } return;
  }
  const real = G.V.real, at = G.rigs ? (x, z) => rigTop(G, x, z, r.y) : !G.boxes ? G.at : (x, z) => { let h = G.at(x, z); for (const b of G.boxes) if (Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hl && r.y > b.h - .7) h = Math.max(h, b.h); return h; };
  // each end has its own contact patch, spring and damper; the chassis pitches and heaves on the pair of them
  const cp = Math.max(.35, Math.cos(r.pitch)), hx = h2 * cp, up = Math.sin(r.pitch) * h2, tr = S.tw || .5, F = d => at(r.x + sy * d, r.z + cy * d);
  const hf = F(hx), hb = F(-hx), hl = at(r.x + cy * tr, r.z - sy * tr), hr = at(r.x - cy * tr, r.z + sy * tr), slope = (hf - hb) / (hx * 2), bank = (hl - hr) / (tr * 2), gy = Math.max((hf + hb) / 2, at(r.x, r.z) - .06), sF = (F(hx + .3) - F(hx - .3)) / .6, sB = (F(-hx + .3) - F(-hx - .3)) / .6;
  let vF = r.vx * sy + r.vz * cy, vL = r.vx * cy - r.vz * sy; const vyG = vF * slope + vL * bank, free = r.hop > 0, sa = Math.atan(slope), J = S.hide ? 1.5 : S.cage ? .95 : S.quad ? .5 : .44 * (S.sc || 1) ** 2, hc = S.hide ? 1.25 : S.cage ? .6 : S.quad ? .7 : .8 * (S.sc || 1);
  const xf = hf - r.y - up + .18, xb = hb - r.y + up + .18, wh = (x, v) => x <= 0 || free ? 0 : Math.max(0, 38 * x + 310 * x * x * x + (v > 0 ? 8 : 7.4) * v), pv = r.pr * hx, Nf = wh(xf, vF * sF + vL * bank - r.vy - pv), Nb = wh(xb, vF * sB + vL * bank - r.vy + pv), touch = !free && (xf > 0 || xb > 0); r.slope = slope; r.bank = bank; r.nf = Nf; r.nb = Nb;
  r.hop = Math.max(0, (r.hop || 0) - dt); let ay = -GRAV;
  if (touch) {
    ay += Nf + Nb;
    if (r.airT > .28) { // touchdown
      let imp = vyG - r.vy; if (real) { const n = 1 + slope * slope; imp /= Math.sqrt(n + bank * bank); vF = (vF + r.vy * slope) / n; r.rs = slope; } const e = wrapA(r.pitch - sa), ae = Math.abs(e); r.imp = imp;
      if (!r.ai && (ae > S.tol * (PRO.on ? .74 : 1) || (r.trickT > .55 && !STUNTS[r.tr].land))) return crash(r, G, ev, r.trickT > .55 && !STUNTS[r.tr].land ? 'Still mid-trick' : e > 0 ? 'Looped out' : 'Nose first');
      if (imp > ((S.hard || 21) + (r.ai ? 9 : PRO.on ? -3.5 : 0) + (real ? 2.5 : 0))) return crash(r, G, ev, 'Came down flat');
      if (!r.ai && r.spun) { const off = Math.abs(wrapA(r.yaw - Math.atan2(r.vx, r.vz))); if (off > .9 && Math.hypot(r.vx, r.vz) > 4) return crash(r, G, ev, 'Landed it sideways'); } if (r.trickT > .5 && r.tr) r.held = r.tr; const side = Math.abs(r.whip) > .4; if (!r.ai && Math.abs(r.whip) > .85) return crash(r, G, ev, 'Landed it sideways'); if (ae > .5 || side) { r.wob = .7; vF *= .82; } if (imp > 8.5) vF *= 1 - clamp((imp - 8.5) / 26, 0, .4);
      const clean = ae < .28 && imp < 7.5 && !side; if (clean && r.airT > .6) r.boost = .35; r.nohands = ae < .36 && imp < 11.5 && !side && r.held && r.held === I.trick && STUNTS[r.held].land ? r.held : null; /* land it clean and keep holding: the hands stay off */ r.land = Math.min(1, imp / 12);
      ev('land', r, { clean, imp, dist: Math.hypot(r.x - r.startX, r.z - r.startZ), air: r.airT }); r.turn = 0;
    }
    if (real) { r.steep = Math.max(slope, (r.steep || 0) - dt * 5); if (r.steep > 1.15 && slope < r.steep - .45 && vF > 1.5) { r.vy = Math.min(17, vF * r.steep); r.hop = .22; r.edge = r.steep; r.steep = 0; } }
    if (real && !(r.hop > 0)) { const o = r.rs || 0, n = o + (slope - o) * Math.min(1, dt * 30); vF *= Math.sqrt((1 + o * o) / (1 + n * n)); r.rs = n; } // speed follows the curve of the wall
    r.airT = 0; r.offT = 0; r.turnTo = 0; r.skim = r.skim || 0; if (!r.ground) { r.ground = true; }
  } else { r.offT += dt; if (r.offT > .05 && r.ground) { r.ground = false; r.airT = r.offT; r.startX = r.x; r.startZ = r.z; r.turn = 0; r.topY = 0; r.lsT = 0; r.wpk = 0; r.whipT = 0; r.autoF = 0; r.spun = r.spinL = 0; r.held = null; r.tg = 9; if (!S.cage) r.wv += r.steerV * 2.4 + r.yr * .5; /* carving off the lip starts the whip */ r.aw = r.ai && r.vy > 5 && Math.random() < .38 ? (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .5) : 0; ev('air', r); } if (!r.ground) r.airT += dt; }
  // preload: squat on the way up the face, let go at the lip
  if (I.pre) { if (r.ground) { if (!r.preHeld) r.pre = 0; r.preHeld = true; r.pre = Math.min(1, r.pre + dt * 3); } else if (r.airT > .16) { r.preHeld = false; r.pre = 0; } }
  else if (r.preHeld) { r.preHeld = false; if (r.ground || r.airT < .16) { const face = clamp(Math.max(slope, r.lastSlope || 0) / .38, 0, 1), p = r.pre * S.pop * (1.5 + 2.6 * face); r.vy = Math.max(r.vy, vyG) + p; r.popT = .3; ev('pop', r, face * r.pre); } r.pre = 0; }
  r.lastSlope = touch ? lerp(r.lastSlope || 0, slope, dt * 12) : (r.lastSlope || 0); r.popT = Math.max(0, r.popT - dt); r.boost = Math.max(0, r.boost - dt);
  r.vy += ay * dt; if (touch && r.vy > (real ? 17 : 15.6)) r.vy = real ? 17 : 15.6; r.y += r.vy * dt; r.bott = Math.max(0, r.bott - dt * 4);
  if (!free) for (const [h, q, sl] of [[hf, 1, sF], [hb, -1, sB]]) { const u = Math.sin(r.pitch) * h2, d = h - r.y - q * u - .33; if (d > 0) { const w = 1 / (1 + hx * hx / J), dv = vF * sl + vL * bank - r.vy - q * r.pr * hx; r.y += d * .55; r.pitch += q * d * .45 / h2; if (dv > 0) { r.vy += dv * w; r.pr += q * dv * w * hx / J; if (dv > 3.5) r.bott = Math.min(1, dv / 9); } } }
  { const u = Math.sin(r.pitch) * h2, f = hf - r.y - u, b = hb - r.y + u; r.comp = clamp(f < -.18 ? b : b < -.18 ? f : (f + b) / 2, -.18, .33); }
  const sp = Math.abs(vF);
  r.steerV += (I.steer - r.steerV) * Math.min(1, dt * (S.cage ? 6 : 7.5));
  { const af = clamp((vF - r.pvF) / dt, -18, 16); r.pvF = vF; r.aL += (af - r.aL) * Math.min(1, dt * 22); r.sp = 0; }
  if (touch) {
    const vm = S.vmax * (r.top || 1) * (r.soft ? .72 : 1);
    if (I.clutch && I.gas) { r.rev = Math.min(1, r.rev + dt * 2.2); } else if (r.rev > 0) { if (I.gas) { r.boost = Math.max(r.boost, r.rev * .7); } r.rev = 0; }
    const mu = (r.ai ? 1.75 : (S.cage ? 1.3 : 1.16) * (PRO.on ? .88 : 1)) * (r.wet ? .7 : 1), cap = mu * (S.cage ? Nb + Nf * .45 : Nb) + (r.ai ? 2 : 0), fy = Math.min(Math.abs(r.fy) * .28, cap * .6), room0 = Math.sqrt(Math.max(.04, cap * cap - fy * fy));
    let drv = I.gas * S.acc * (1 - (vF / vm) * Math.abs(vF / vm)) * (r.rev ? .35 : 1) * (sp < 2 ? .85 : 1); if (r.boost > 0) drv += 9 * I.gas; const e0 = wrapA(r.pitch - sa); const crawl = G.V.climb && slope > 0 ? GRAV * .92 * slope / Math.hypot(1, slope) + 2.4 : 0; if (crawl && I.gas > .5 && vF < 7) drv = Math.max(drv, crawl); // you can bog on a climb, but not get stuck for good
    const room = crawl && vF < 7 ? Math.max(room0, crawl) : room0; if (drv > room) { r.ws += (drv - room) * 2.6 * dt; } drv = Math.min(drv, room); { const d = r.ws - vF; if (d > .3) drv += Math.min(d * .9, Math.max(0, room - drv)); r.ws += (vF - r.ws) * Math.min(1, dt * (1.5 + cap * (I.gas ? .55 : 1.4))); if (I.brake && Nb < 3) r.ws += (0 - r.ws) * Math.min(1, dt * 14); }
    r.tslip = clamp((r.ws - vF) / Math.max(5, sp), -1, 1.5); let a = drv;
    if (I.brake) a -= vF > .4 ? (!r.ai && I.lean < -.4 && Nb < .5 && e0 < -.12 ? .55 : 1) * Math.min(15, (Nf * 1.15 + Nb * .8) * (r.ai ? 1.3 : 1.05) + (r.ai ? 3 : 0)) * I.brake : vF > -4 ? 5 : 0; if (!I.gas) a -= clamp(vF, -1, 1) * 1.8;
    a -= G.V.climb ? GRAV * .92 * slope / Math.hypot(1, slope) : real ? GRAV * slope / (1 + slope * slope) : GRAV * clamp(slope, -.9, .9) * .42; if (vF > vm) a -= (vF - vm) * 1.6; vF += a * dt;
    const slide = clamp((I.brake ? .45 : 0) + (r.rev ? .4 : 0) + clamp(r.tslip * .85, 0, .55) + I.gas * Math.max(0, Math.abs(r.steerV) - .45) * .3 * clamp(1.3 - sp / 26, 0, 1) + (r.ai && r.slide > 3 ? .14 : 0), 0, .75), into = clamp(bank * Math.sign(-r.steerV) * 9, -4, 9);
    const load = clamp((Nf + Nb) / GRAV, r.ai ? .6 : .12, 1.55), g = (S.grip * (1 + .16 * (r.pv || 0)) + into) * load * (1 - slide * .55) * (r.wob > 0 ? .7 : 1), dl = clamp(-vL * (r.ai ? 8.5 : 13) * dt, -g * dt, g * dt); r.fy = dl / dt; vL += dl - GRAV * (real ? bank / (1 + bank * bank) : bank * .35) * dt; r.slide = Math.abs(vL); r.slip = Math.atan2(vL, Math.max(4, vF));
    const ty = r.steerV * S.turn * Math.min(1, sp / 4) / (1 + (sp / 17) ** 2) * (1 + slide * .75) * (vF < -.3 ? -1 : 1) * clamp(.12 + Nf / (GRAV * .42), r.ai ? .6 : .12, 1) * (1 + (I.brake && Nf > GRAV * .55 ? .12 : 0)); 
    let tw = ty; if (vF > 2.5) { const wm = g / vF, over = r.ai ? 1.35 : 1.02, st = Math.sign(r.steerV), be = Math.min(.95, slide * 1.35) * Math.abs(r.steerV), tgt = -st * (be + .1); tw = clamp(ty, -wm * over, wm * over); if (!r.ai) { const er = r.slip - tgt; tw += (st && er * st > 0 ? Math.min(be * 4, Math.abs(er) * 4.5) * st : 0); const ex = Math.abs(r.slip) - be - .16; if (ex > 0) tw += Math.sign(r.slip) * Math.min(3.2, ex * 7) * smooth(2.5, 7, sp); } }
    r.yr += (tw - r.yr) * Math.min(1, dt * 11); r.yaw += r.yr * dt;
    const e = wrapA(r.pitch - sa), wt = r.ai ? 0 : I.lean * (S.cage ? 0 : S.quad ? 13 : I.lean > 0 ? 17 : 11), hang = Nf < .4 && Nb > 0;
    let tq = ((Nf - Nb) * hx + r.aL * hc * (r.ai ? .25 : S.cage ? .4 : S.quad ? .55 : .74)) / J + wt; if (r.ai) tq -= e * 60; else { tq -= e * 5; if (hang) tq += Math.sin(clamp(e, -.2, 1.2)) * 6.4 / J; if (e > .5) tq -= (e - .5) * (I.lean > .4 ? 45 : 60) + r.pr * 4; if (e < -.35) tq -= (e + .35) * 55; }
    r.pr = clamp(r.pr + tq * dt, -7, 7) * Math.exp(-dt * (r.ai ? 9 : hang ? 4.2 : 3.2)); r.pitch = wrapA(r.pitch + r.pr * dt); r.lift = hang && e > .16 && sp > 3 ? r.lift + dt : 0; { const q = Math.exp(-dt * 13); r.whip *= q; r.wy *= q; r.wv = r.wyv = 0; }
    r.lean += (r.steerV * clamp(sp / 9, .1, 1) - r.lean) * Math.min(1, dt * 8); r.vx = 0;
    const ny = r.yaw, s2 = Math.sin(ny), c2 = Math.cos(ny); r.vx = sy * vF + cy * vL; r.vz = cy * vF - sy * vL; void s2; void c2;
    const wv = Math.sin(performance.now() / 45) * r.wob * .25; const rt = Math.atan(bank) * (S.quad ? 1 : real ? .55 + .45 * smooth(.4, 1.1, Math.abs(bank)) : .55) - (S.quad ? 0 : clamp(.30 + sp * .022, .3, .74)) * r.lean + (S.quad ? clamp(r.al * (S.hide ? .011 : S.cage ? .007 : .0075), -.17, .17) : 0) + wv; r.al += (r.fy - r.al) * Math.min(1, dt * 8); r.roll += (rt - r.roll) * Math.min(1, dt * 13);
    if (r.nohands && I.trick === r.nohands && sp > 2 && !(I.brake > .3)) { r.tr = r.nohands; r.trickT = Math.min(1, r.trickT + dt * 6); } else { r.nohands = null; r.trickT = Math.max(0, r.trickT - dt * 5); }
  } else {
    if (r.turnTo) { const k = clamp(r.turnTo, -6 * dt, 6 * dt); r.yaw += k; r.turnTo -= k; r.pitch += wrapA((r.ls || 0) - r.pitch) * Math.min(1, dt * 6); }
    const st = r.steerV * (r.ai || S.cage ? .32 : S.quad ? .2 : .1) * dt; r.yaw += st; const cs = Math.cos(st), sn = Math.sin(st), vx = r.vx; r.vx = vx * cs + r.vz * sn; r.vz = r.vz * cs - vx * sn;
    if ((r.lsT = (r.lsT || 0) - dt) <= 0) { r.ls = landingSlope(r, G); r.lsT = .1; }
    // flips carry momentum: throw it, tuck, then open up and spot the landing
    // a flip or a spin is a commitment: the rider throws it hard enough to come round in the air there is
    if (I.move) { r.want = I.move; r.wantT = .4; } if (r.want && (r.wantT -= dt) < 0) r.want = null;
    if (r.want && r.tg < 8 && !r.autoF && !r.spinL) { const f = r.want === 'back' ? 1 : r.want === 'front' ? -1 : 0; if (r.tg > .5) { if (f) { r.autoF = f; r.flipTo = r.turn + f * Math.PI * 2 + wrapA((r.ls || 0) - r.pitch); } else r.spinL = (r.want === 'spinl' ? 1 : -1) * Math.PI * 2; } r.want = null; }
    if (!r.ai && !r.autoF && Math.abs(I.lean) > .6 && r.turn * I.lean > .55 && r.tg > .5 && r.tg < 8) { r.autoF = Math.sign(I.lean); r.flipTo = Math.PI * 2 * r.autoF * (Math.floor(Math.abs(r.turn) / 6.284) + 1) + wrapA((r.ls || 0) - r.pitch + r.turn); } // holding the stick over does it too
    const flipping = r.autoF ? r.flipTo - r.turn : 0; if (r.autoF && flipping * r.autoF < .3) r.autoF = 0;
    if (r.spinL) { const q = Math.min(Math.abs(r.spinL), dt * clamp(Math.abs(r.spinL) / Math.max(.12, r.tg - .22), S.hide ? 4.5 : 5.6, S.hide ? 8 : 11)) * Math.sign(r.spinL); r.yaw += q; r.spun += q; r.spinL -= q; if (Math.abs(r.spinL) < 1e-4) r.spinL = 0; }
    let tq = I.lean * S.air * 3.6 - r.pr * 1.1; if (Math.abs(I.lean) < .2) { const e = wrapA(r.ls - r.pitch); tq = (clamp(e * (r.ai ? 5 : PRO.on ? .6 : 2.2), -3, 3) + I.gas * .45 - I.brake * 1.7 - r.pr) * (r.ai ? 8 : 5); } if (r.autoF) tq = (r.autoF * clamp(flipping * r.autoF / Math.max(.1, r.tg - .2) * 1.12, S.hide ? 3.6 : 4.6, S.hide ? 8 : 11) - r.pr) * 13; r.ws += I.brake ? -r.ws * Math.min(1, dt * 12) : I.gas ? (S.vmax * 1.25 - r.ws) * Math.min(1, dt * 3.4) : -r.ws * dt * .25; r.aL *= 1 - Math.min(1, dt * 10); r.al *= 1 - Math.min(1, dt * 5); r.fy = 0; r.lift = 0;
    r.pr = clamp(r.pr + tq * dt, r.autoF ? -11 : -Math.max(7, S.air * 1.12), r.autoF ? 11 : Math.max(7, S.air * 1.12)); r.pitch += r.pr * dt; r.turn += r.pr * dt; r.tg -= dt;
    if (!S.cage) { // whip: the bike lays over first, the back end swings out after it, spinning wheels and gas pull it straight
      const want = (r.ai ? r.aw : r.spinL ? 0 : r.steerV) * (S.quad ? .5 : 1.12) * smooth(.12, .6, r.tg), hold = Math.abs(want) > Math.abs(r.whip) * .8 && Math.abs(want) > .1, k = hold ? 17 : 30 + I.gas * 16;
      r.wv += (k * (want - r.whip) - 1.25 * Math.sqrt(k) * r.wv) * dt; r.whip = clamp(r.whip + r.wv * dt, -1.25, 1.25); r.wyv += (k * .95 * (r.whip - r.wy) - 1.35 * Math.sqrt(k) * r.wyv) * dt; r.wy = clamp(r.wy + r.wyv * dt, -1.25, 1.25);
      const m = Math.abs(r.whip); r.wpk = Math.max(r.wpk, m); if (m > .45) r.whipT += dt;
    }
    r.lean += (r.steerV * .5 - r.lean) * Math.min(1, dt * 5); r.roll += ((S.cage ? -r.steerV * .22 : 0) - r.roll) * Math.min(1, dt * 5);
    if (I.trick && !S.cage && r.airT > .12 && (r.tr === I.trick || r.trickT < .3)) { r.tr = I.trick; r.trickT = Math.min(1, r.trickT + dt * STUNTS[r.tr].sp * 1.45); if (r.trickT > .85) r.holds[r.tr] = (r.holds[r.tr] || 0) + dt; } else r.trickT = Math.max(0, r.trickT - dt * 7);
    r.topY = Math.max(r.topY, r.y - gy);
  }
  const wl = waterAt(G, r.x, r.z); if (wl !== null && r.y < wl) swim(r, wl, dt, ev); else r.wet = 0;
  r.x += r.vx * dt; r.z += r.vz * dt; r.wob = Math.max(0, r.wob - dt); r.speed = Math.hypot(r.vx, r.vz); r.vF = vF; r.land = Math.max(0, r.land - dt * 3);
  const sq = I.gas ? .35 + .65 * (r.ground ? clamp(sp / S.vmax, 0, 1) : .8) : .12 + sp / S.vmax * .3; r.rpm += ((r.rev ? .95 : sq) - r.rpm) * Math.min(1, dt * 7); r.spin += vF * dt; r.spinB += r.ws * dt;
  { const av = clamp((r.vy - (r.pvy ?? r.vy)) / dt + (r.ground ? 0 : 9), -40, 90); r.pvy = r.vy; r.rbv += (-150 * r.rb - 15 * r.rbv - av * .28) * dt; r.rb = clamp(r.rb + r.rbv * dt, -.2, .13); }
  const P = r.pose, w = Math.min(1, dt * 9), tuck = r.ground ? 0 : clamp((Math.abs(r.pr) - 1.8) / 2.2, 0, 1); P.stand += (S.cage ? -P.stand : ((!r.ground || Math.abs(slope) > .12 ? 1 : Math.abs(r.lean) > .4 ? 0 : sp > 14 ? .6 : .1) - P.stand)) * w; P.crouch += ((r.preHeld ? 1.6 : Math.max(r.land * 1.4, tuck * 1.25)) - P.crouch) * w * 1.4; P.lean += (I.lean - P.lean) * w;
}
function drawRacer(r, dt, G) {
  const S = r.spec; if (r.m.rotors) for (const [o, ax, q] of r.m.rotors) o.rotation[ax] += dt * q * (r.crash ? .2 : .35 + .65 * r.rpm);
  const { g, body, steer, wheels } = r.m; r.piv += ((r.ground && !r.crash ? 0 : .75) - r.piv) * Math.min(1, dt * 12);
  const c = r.crash ? 0 : r.comp, whp = !S.cage && (Math.abs(r.whip) > .002 || Math.abs(r.wy) > .002); g.rotation.set(-r.pitch, r.yaw, r.roll); _a.set(0, r.piv, 0).applyEuler(g.rotation); g.position.set(r.x - _a.x, r.y + c + r.piv - _a.y, r.z - _a.z); if (r.crash) g.position.y += .15;
  r.fly = null; if (whp) { g.updateMatrixWorld(true); r.fly = (r.flyM ||= new THREE.Matrix4()).copy(g.matrixWorld); const p = _b.set(0, .95, .42).multiplyScalar(S.sc || 1), hold = _c.copy(p).applyMatrix4(r.fly), lay = S.quad ? .9 : 1.24; g.rotation.set(-r.pitch + .2 * Math.abs(r.wy), r.yaw + r.wy * .98, r.roll - r.whip * lay); _a.copy(p).applyEuler(g.rotation); g.position.copy(hold).sub(_a); }
  body.position.y = -c * .8; body.rotation.x = -r.sp * (r.crash ? 0 : 1); body.rotation.z = S.cage ? r.steerV * clamp(r.speed / 60, 0, .13) : 0;
  const st = clamp(r.steerV * (r.ground ? .42 : .25) / (1 + r.speed / 18) + (r.ground ? r.slip * .9 : -r.wy * .85), -.75, .75); if (S.cage) steer.rotation.z = -st * 3; else steer.rotation.y = st;
  for (const [w, rad, f, s] of wheels) { w.rotation.set((f ? r.spin : r.spinB) / rad, f ? st : 0, 0, 'YXZ'); // each wheel finds its own ground
    let up = 0; if (r.ground && !r.crash && G && !r.onT) { const a = Math.sin(r.yaw), b = Math.cos(r.yaw), X = w.position.x, Z = w.position.z; up = clamp(G.at(r.x + a * Z + b * X, r.z + b * Z - a * X) - (r.y + c + Math.sin(r.pitch) * Z + (S.quad ? Math.tan(r.roll) * X : 0)) + rad * (1 - Math.cos(r.pitch)), -.15, S.hide ? .36 : .19); if (!S.quad) up *= .85; } w.position.y += (rad + up - w.position.y) * Math.min(1, dt * 26); }
  if (!r.crash || S.cage) poseRider(r.R, r); if (!S.hide) drawRider(r.R);
}
/* ---------- rivals ---------- */
function drive(r, G, lead) {
  const T = G.T, I = r.in, v = r.speed, N = T.N, s = r.s | 0, a = (s + 5 + v * .5 | 0) % N, off = r.lane + Math.sin(r.s / 60 + r.seed * 9) * .8;
  const x = T.x[a] + Math.cos(T.yaw[a]) * off, z = T.z[a] - Math.sin(T.yaw[a]) * off, e = wrapA(Math.atan2(x - r.x, z - r.z) - r.yaw); I.steer = clamp(e * 2.8, -1, 1);
  let want = 99; for (let d = 0; d < v * 1.5 + 8; d += 2) { const k = Math.abs(T.curv[(s + d) % N]); if (k > .01) want = Math.min(want, Math.sqrt((r.skill * .84 * r.spec.grip * (1 + .12 * (r.pv || 0))) / k + 2 * 10 * d)); }
  r.top = r.skill * (1 + clamp(lead / 160, -.07, .07)); I.gas = v < want ? 1 : 0; I.brake = v > want + 1.5 ? 1 : 0; I.lean = 0;
  const up = r.slope > .16; if (up && !r.preHeld && r.ground) { r.go = (r.seed * 97 + s) % 1 < .7; } I.pre = !!(r.go && r.ground && up && r.pre < .95); if (!up) r.go = false;
}
