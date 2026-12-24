// Roost County: ramp trucks. They never stop driving; ride up the tail, stand on the deck, or launch off the nose.
// Along a truck, u runs from the tail lip to the nose. Heights are above the road.
const RIGS = {
  hauler: { segs: [[7.5, 2.5, 'l'], [7, 2.5, 'l'], [5.5, 4.9, 'k']], back: 10, hw: 2, wheels: [[-4.6, .62], [-3.2, .62], [6.6, .62]], v: 11 },
  giant: { segs: [[13, 4.6, 'l'], [11, 4.6, 'l'], [9, 8.8, 'k']], back: 16.5, hw: 3.5, wheels: [[-7, 1.35], [-3.9, 1.35], [9.6, 1.35]], v: 7.5 },
};
for (const k in RIGS) { const R = RIGS[k]; R.len = R.segs.reduce((a, s) => a + s[0], 0); R.h = u => prof(R.segs, clamp(u + R.back, 0, R.len)); }
function buildRig(kind, i) {
  const R = RIGS[kind], g = new THREE.Group(), K = kind === 'giant' ? 1.68 : 1, [c, d] = [['#c65a28', '#efe6d2'], ['#2f7f79', '#e8c33f'], ['#d8b43a', '#22303a'], ['#5a6f8c', '#efe6d2']][i % 4], hw = R.hw;
  g.add(part('rig' + kind + i % 4, () => {
    const p = [], P = u => R.h(u), top = [], a = -R.back, n = 44; // the running surface, a plated steel ribbon with thickness
    for (let q = 0; q < n; q++) { const u0 = a + R.len * q / n, u1 = a + R.len * (q + 1) / n, y0 = P(u0), y1 = P(u1), L = Math.hypot(u1 - u0, y1 - y0); p.push([new THREE.BoxGeometry(hw * 2, .1, L + .02).rotateX(-Math.atan2(y1 - y0, u1 - u0)).translate(0, (y0 + y1) / 2 - .05, (u0 + u1) / 2), q % 2 ? '#7d868a' : '#6c7579', [.45, .8, 0]], [new THREE.BoxGeometry(hw * 1.9, .035, .09).translate(0, (y0 + y1) / 2 + .012, (u0 + u1) / 2), '#959da0', AL]); for (const s of [-1, 1]) p.push([new THREE.BoxGeometry(.12, .3, L + .02).rotateX(-Math.atan2(y1 - y0, u1 - u0)).translate(s * hw, (y0 + y1) / 2 - .05, (u0 + u1) / 2), (q >> 1) % 2 ? '#e8c33f' : '#1d2224', PL]); }
    const e = a + R.len, deck = R.segs[0][1], r0 = a + R.segs[0][0], k0 = r0 + R.segs[1][0]; void top;
    for (const s of [-1, 1]) { p.push([bx(.26 * K, .42 * K, e - r0 - .6 * K, s * .55 * K, .95 * K, (e + r0) / 2), '#2a2f32', MT]); for (let u = r0 + .3; u < e - .3; u += 1.5 * K) p.push([cyl([s * hw * .9, .95 * K, u], [s * hw * .9, P(u) - .1, u], .05 * K), '#3a4246', AL], [cyl([s * hw * .9, .95 * K, u], [s * hw * .9, P(Math.min(e, u + 1.5 * K)) - .1, Math.min(e, u + 1.5 * K)], .035 * K), '#3a4246', AL]); p.push([cyl([s * hw * .9, .95 * K, r0], [s * hw * .9, .95 * K, e - .4], .06 * K), '#3a4246', AL]); }
    for (let u = a + 2; u < r0; u += 1.6 * K) for (const s of [-1, 1]) p.push([cyl([s * hw * .8, .1, u], [s * hw * .8, P(u) - .05, u], .04 * K), '#3a4246', AL]);
    // cab tucked under the kicker, tanks, lights
    const cz = k0 + 3.6 * K, w = 1.02 * K; p.push([loft([[0, 1.66 * K, cz - 1.12 * K, w * .9, .82 * K, 7], [0, 1.66 * K, cz - 1.06 * K, w * 1.03, .96 * K, 7], [0, 1.66 * K, cz - .9 * K, w * 1.05, .98 * K, 7], [0, 1.66 * K, cz, w * 1.05, .98 * K, 7], [0, 1.66 * K, cz + 1.1 * K, w * 1.05, .98 * K, 7], [0, 1.64 * K, cz + 1.3 * K, w * 1.02, .94 * K, 7], [0, 1.62 * K, cz + 1.38 * K, w * .92, .84 * K, 7]], 64, 8), (x, y, z) => { const v = y / K; if (v > 1.85 && v < 2.5 && (z > cz + 1.0 * K || (Math.abs(x) > .85 * w && z > cz - .4 * K && z < cz + .85 * K))) return '#0e1417'; return v > 1.42 && v < 1.62 ? d : v <= 1.0 ? '#1d2224' : c; }, PL], [bx(w * 1.7, .3 * K, .14 * K, 0, .72 * K, cz + 1.5 * K), '#aeb5b7', AL], [bx(w * 1.74, 1.5 * K, .05 * K, 0, 1.62 * K, cz + 1.385 * K), c, PL], [bx(w * 1.62, .62 * K, .05 * K, 0, 2.02 * K, cz + 1.41 * K), '#0c1114', LN], [bx(.05 * K, .62 * K, .06 * K, 0, 2.02 * K, cz + 1.415 * K), c, PL], [bx(w * 1.74, .13 * K, .06 * K, 0, 1.58 * K, cz + 1.41 * K), d, PL], ...Array.from({ length: 4 }, (_, q) => [bx(w * 1.0, .05 * K, .06 * K, 0, (1.12 + q * .1) * K, cz + 1.415 * K), '#20262a', BK]));
    for (const s of [-1, 1]) p.push([ball(.14 * K, s * w * .72, 1.22 * K, cz + 1.36 * K, 1, .8, .5), '#fff4d8', LN], [cyl([s * 1.1 * K, .95 * K, r0 + 3.4 * K], [s * 1.1 * K, .95 * K, r0 + 5.2 * K], .34 * K), '#b9c0c2', ST], [cyl([s * w * 1.12, 1.2 * K, cz - 1.15 * K], [s * w * 1.12, 2.35 * K, cz - 1.15 * K], .08 * K), '#c3c8ca', ST], [bx(.3 * K, .14 * K, .05, s * hw * .8, .75 * K, r0 - .1), '#a32014', LN]);
    return p; }));
  const wheels = []; for (const [z, r] of R.wheels) for (const s of [-1, 1]) { const w = wheel(r, r * .8, false, false); w.position.set(s * (hw - r * .45), r, z); g.add(w); wheels.push([w, r]); }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.16 * K, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.4, .2) })), e = R.len - R.back; for (const s of [-1, 1]) { const l = lamp.clone(); l.position.set(s * (hw + .02), R.h(e) + .1, e - .1); g.add(l); }
  g.rotation.order = 'YXZ'; return { g, wheels, R, kind };
}
function rigSet(G, grp) {
  G.rigs = []; let i = 0; for (const [road, kind, n] of G.V.rigs) for (let q = 0; q < n; q++) { const t = buildRig(kind, i++); t.T = G.roads[road]; t.s = t.T.N * q / n + road * 40; t.v = t.R.v; t.spin = 0; grp.add(t.g); G.rigs.push(t); rigStep(G, t, 0); }
}
function rigStep(G, t, dt) {
  const T = t.T, N = T.N; t.s = (t.s + t.v * dt) % N; const at = s => { s = (s + N) % N; const i = s | 0, f = s - i, j = (i + 1) % N; return [lerp(T.x[i], T.x[j], f), lerp(T.z[i], T.z[j], f)]; }, a = at(t.s - 5), b = at(t.s + 5), c = at(t.s), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const L = t.kind === 'giant' ? 9 : 6, sy = Math.sin(yaw), cy = Math.cos(yaw), hf = G.at(c[0] + sy * L, c[1] + cy * L), hb = G.at(c[0] - sy * L, c[1] - cy * L); t.yr = dt ? wrapA(yaw - t.yaw) / dt : 0; t.vx = dt ? (c[0] - t.x) / dt : sy * t.v; t.vz = dt ? (c[1] - t.z) / dt : cy * t.v; void d;
  const sl = (hf - hb) / (2 * L), y = Math.max((hf + hb) / 2, G.at(c[0], c[1]) - .15); t.slope = t.slope === undefined ? sl : lerp(t.slope, sl, Math.min(1, dt * 5)); t.vy = dt ? (y - t.y) * Math.min(1, dt * 8) / dt : 0; t.y = t.y === undefined ? y : t.y + t.vy * dt; t.x = c[0]; t.z = c[1]; t.yaw = yaw; t.sy = sy; t.cy = cy; t.spin += t.v * dt;
}
const rigU = (t, x, z) => (x - t.x) * t.sy + (z - t.z) * t.cy, rigL = (t, x, z) => (x - t.x) * t.cy - (z - t.z) * t.sy, rigH = (t, u) => t.y + t.slope * u + t.R.h(u), rigIn = (t, u, l, m = 0) => Math.abs(l) < t.R.hw + m && u > -t.R.back - m && u < t.R.len - t.R.back + m;
function rigUnder(G, x, z, y) { for (const t of G.rigs) { if (Math.abs(x - t.x) > 20 || Math.abs(z - t.z) > 20) continue; const u = rigU(t, x, z), l = rigL(t, x, z); if (rigIn(t, u, l) && y > rigH(t, u) - .9) return t; } return null; }
function rigTop(G, x, z, y) { let h = G.at(x, z); const t = rigUnder(G, x, z, y); return t ? Math.max(h, rigH(t, rigU(t, x, z))) : h; }
