// Roost County: terrain, tracks and scenery. Everything the wheels touch is one height grid.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, z) { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), a), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), a), b) * 2 - 1;
}
const fbm = (x, z, o) => { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += noise(x, z) * a; n += a; a *= .5; x = x * 2.03 + 17; z = z * 2.03 - 9; } return s / n; };

/* ---------- jump shapes: list of [length, end height, curve] ---------- */
const rep = (n, a) => Array.from({ length: n }, () => a).flat();
const J = {
  table: (h = 2.4, flat = 10) => [[h * 3.7, h, 'k'], [flat, h, 'l'], [h * 4.6, 0, 'c']],
  double: (h = 2.2, gap = 7) => [[h * 3.6, h, 'k'], [2.5, .4, 'c'], [gap, .4, 'l'], [2.5, h, 'c'], [h * 4.4, 0, 'c']],
  triple: (h = 2.6) => [[h * 3.2, h, 'k'], [2.5, .5, 'c'], [4, .5, 'l'], [2, 1.3, 'c'], [2, .5, 'c'], [4, .5, 'l'], [2.5, h - .1, 'c'], [h * 4.4, 0, 'c']],
  whoops: (n = 9, h = .7, p = 2.3) => rep(n, [[p, h, 'c'], [p, 0, 'c']]),
  rollers: (n = 4, h = 1.3) => rep(n, [[4.6, h, 'c'], [4.6, 0, 'c']]),
  stepup: (h = 3) => [[h * 3, h, 'k'], [2.5, h * .55, 'c'], [6, h * .55, 'l'], [3, h * 1.25, 'c'], [12, h * 1.25, 'l'], [h * 6, 0, 'c']],
  kicker: (h = 3.2) => [[h * 2.8, h, 'k'], [1.8, 0, 'c']],
};
const qc = t => (1 - Math.sqrt(1 - (.9 * t) ** 2)) / (1 - Math.sqrt(1 - .81)); // a slice of a circle
function prof(segs, u) {
  if (u <= 0) return 0;
  let h = 0;
  for (const [l, e, k] of segs) {
    if (u <= l) { const t = u / l; return h + (e - h) * (k === 'k' ? Math.pow(t, 1.5) : k === 'c' ? t * t * (3 - 2 * t) : k === 'd' ? 1 - Math.pow(1 - t, 1.5) : k === 'q' ? qc(t) : k === 'e' ? 1 - qc(1 - t) : t); }
    u -= l; h = e;
  }
  return 0;
}

/* ---------- a loop of straights and arcs, sampled every metre ---------- */
function makeTrack(def) {
  const P = def.points, n = P.length, raw = [];
  for (let i = 0; i < n; i++) {
    const A = P[(i + n - 1) % n], C = P[i], B = P[(i + 1) % n], r0 = C[2] || def.radius;
    const la = Math.hypot(A[0] - C[0], A[1] - C[1]), lb = Math.hypot(B[0] - C[0], B[1] - C[1]);
    const d1 = [(A[0] - C[0]) / la, (A[1] - C[1]) / la], d2 = [(B[0] - C[0]) / lb, (B[1] - C[1]) / lb];
    const phi = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1));
    let t = r0 / Math.tan(phi / 2); t = Math.min(t, la * .5, lb * .5); const r = t * Math.tan(phi / 2);
    const bx = d1[0] + d2[0], bz = d1[1] + d2[1], bl = Math.hypot(bx, bz) || 1, cd = r / Math.sin(phi / 2);
    const cx = C[0] + bx / bl * cd, cz = C[1] + bz / bl * cd;
    const a1 = Math.atan2(C[1] + d1[1] * t - cz, C[0] + d1[0] * t - cx), a2 = Math.atan2(C[1] + d2[1] * t - cz, C[0] + d2[0] * t - cx), da = wrapA(a2 - a1);
    const m = Math.max(3, Math.ceil(Math.abs(da) * r / .5));
    for (let k = 0; k <= m; k++) raw.push([cx + Math.cos(a1 + da * k / m) * r, cz + Math.sin(a1 + da * k / m) * r]);
  }
  const cum = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; cum.push(cum[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  const len = cum[raw.length], N = Math.round(len); let k = 0, x = [], z = [];
  // begin where the first corner has ended, plus the start offset
  const off = cum[raw.findIndex((p, i) => { const q = raw[(i + 1) % raw.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 5; })] + def.start;
  for (let i = 0; i < N; i++) {
    const s = (off + i * len / N) % len; k = 0; let lo = 0, hi = raw.length; while (hi - lo > 1) { const m = lo + hi >> 1; cum[m] <= s ? lo = m : hi = m; } k = lo;
    const t = (s - cum[k]) / (cum[k + 1] - cum[k] || 1), a = raw[k], b = raw[(k + 1) % raw.length]; x.push(lerp(a[0], b[0], t)); z.push(lerp(a[1], b[1], t));
  }
  const yaw = x.map((_, i) => Math.atan2(x[(i + 1) % N] - x[(i + N - 1) % N], z[(i + 1) % N] - z[(i + N - 1) % N]));
  const c0 = yaw.map((_, i) => wrapA(yaw[(i + 2) % N] - yaw[(i + N - 2) % N]) / 4);
  const curv = c0.map((_, i) => { let s = 0; for (let j = -5; j <= 5; j++) s += c0[(i + j + N) % N]; return s / 11; });
  const T = { x, z, yaw, curv, N, w: def.width, open: def.open, feats: [] };
  T.near = (px, pz) => { let b = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  for (const [px, pz, segs] of def.features) { const l = segs.reduce((a, s) => a + s[0], 0); T.feats.push({ s: T.near(px, pz), len: l, segs }); }
  T.fin = def.fin || 0; // a climb ends part way round; everything else is a lap
  if (def.dirt) { const p = new Float32Array(N).fill(1); for (const [px, pz, l] of def.dirt) { const a = T.near(px, pz); for (let i = 0; i < l; i++) p[(a + i) % N] = 0; } T.pave = p.map((_, i) => { let s = 0; for (let j = -3; j <= 3; j++) s += p[(i + j + N) % N]; return s / 7; }); } // paved, apart from the dirt
  T.feat = s => { let h = 0; for (const f of T.feats) { let u = s - f.s; if (u < -N / 2) u += N; if (u > 0 && u < f.len) h += prof(f.segs, u); } return h; };
  return T;
}

/* ---------- open-country jump lines ---------- */
const segLen = s => s.reduce((a, q) => a + q[0], 0);
// jumps one after another, with room to land and set up again between them
function jumpLine(x, z, yaw, list, space = 36, w = 11) { let u = 0; return list.map(s => { const m = [x + Math.sin(yaw) * u, z + Math.cos(yaw) * u, yaw, s, w]; u += segLen(s) + space; return m; }); }
J.over = (h, g) => [[h * 3.6, h, 'k'], [2.5, .1, 'c'], [g, .1, 'l'], [2.5, h, 'c'], [h * 4.6, 0, 'c']]; // a gap with something parked in it
// the parked things: [kind, x, z, how many, spacing], for jumps that run along x or along z
const parked = (type, m, g) => { const h = m[3][0][1], t = Math.abs(Math.sin(m[2])) < .5, s = t ? Math.cos(m[2]) : Math.sin(m[2]), n = Math.floor((g - 1) / 3.2), c = (h * 3.6 + 2.5 + g / 2) * s - (n - 1) * 1.6; return [type + (t ? 'x' : ''), m[0] + (t ? 0 : c), m[1] + (t ? c : 0), n, 3.2]; };

/* ---------- venues ---------- */
const ARENA = { W: 236, D: 124, cell: .62, arena: true, floor: [112, 52] };
const WAY5 = [[-340, -340], [-60, -260], [180, -390], [390, -220], [250, -30], [390, 210], [200, 390], [-40, 250], [-230, 390], [-400, 210], [-240, 20], [-400, -150]], WAY6 = [[360, 320], [120, 390], [-80, 250], [-320, 380], [-400, 120], [-210, 10], [-390, -220], [-170, -390], [60, -250], [300, -390], [400, -110], [200, 60]];
const legs = P => P.flatMap(([x, z], i) => { const [a, b] = P[(i + 1) % P.length], l = Math.hypot(a - x, b - z), at = t => [lerp(x, a, t), lerp(z, b, t)]; return l < 170 ? [] : l < 270 ? [[...at(.36), i % 2 ? J.double(4, 9) : J.table(4.6, 16)]] : [[...at(.26), J.table(5, 18)], [...at(.58), i % 2 ? J.rollers(4, 1.8) : J.double(4.2, 11)]]; });
const WAY3 = [[-360, -300], [-120, -380], [60, -220], [300, -340], [400, -100], [220, 40], [380, 280], [140, 400], [-20, 220], [-260, 380], [-400, 140], [-220, -60]], WAY4 = [[-380, -160], [-260, -380], [20, -300], [180, -400], [390, -260], [280, -40], [400, 160], [240, 380], [0, 280], [-140, 400], [-380, 300], [-260, 60]];
const WAY1 = [[-300, -250], [-60, -330], [180, -300], [330, -120], [240, 60], [340, 260], [120, 330], [-20, 180], [-220, 310], [-360, 120], [-210, -40]], WAY2 = [[-320, -100], [-180, -330], [80, -260], [300, -340], [380, -60], [200, 60], [330, 300], [200, 425], [-200, 425], [-330, 220]];
// stunt arenas: wood ramps, things to clear, curved walls
const HP = Math.PI / 2, gap = (l, h, g) => [[l, h, 'k'], [1, 0, 'c'], [g, 0, 'l'], [1, h, 'c'], [l, 0, 'd']], table = (l, h, f) => [[l, h, 'k'], [f, h, 'l'], [l, 0, 'd']];
const STUNT = { ...ARENA, W: 480, D: 340, floor: [230, 160], cell: .68, night: true, bowl: 5.5, real: true, wide: true, base: () => 0, pal: { a: '#6f5541', b: '#7d6048', t: '#6b4c35', hi: '#93704f' } };
// pieces are placed by their centre; `turn` runs them front to back instead of side to side
function build(name, color, f) {
  const V = { mounds: [], pits: [], pools: [], yard: { sign: [name, color], obs: [], stacks: [], rings: [], fire: [], tires: [], balls: [], barrels: [] } }, Y = V.yard, len = s => s.reduce((a, q) => a + q[0], 0), at = (x, z, u, l, t) => t ? [x + l, z + u] : [x + u, z + l];
  const lay = (x, z, segs, w, t, edge) => { const p = at(x, z, -len(segs) / 2, 0, t); V.mounds.push([p[0], p[1], t ? 0 : HP, segs, w, 1, edge]); }, lips = (x, z, u, w, t) => { for (const a of [-u, u]) for (const b of [-w, w]) Y.fire.push(at(x, z, a, b, t)); };
  const B = { ring: (x, y, z, R, t) => Y.rings.push([x, y, z, R, t ? 1 : 0]), tab: (x, z, l, h, fl, w, t) => { lay(x, z, table(l, h, fl), w, t, 4); if (h > 3.7) B.ring(x, h + 5, z, 4.4, t); },
    gap: (x, z, l, h, g, w, type, t) => { lay(x, z, gap(l, h, g), w, t); const n = Math.floor((g - 1) / 3.2), p = at(x, z, -(n - 1) * 1.6, 0, t); Y.obs.push([type + (t ? 'x' : ''), p[0], p[1], n, 3.2]); B.ring(x, h + 5.4, z, 4.6, t); lips(x, z, g / 2 + 1, w + 3.6, t); },
    step: (x, z, t) => lay(x, z, [[11, 2.8, 'k'], [12, 2.8, 'l'], [9, 5.4, 'k'], [14, 5.4, 'l'], [16, 0, 'd']], 6, t, 4), ridge: (x, z, half, t) => { const g = [[8, 5, 'q'], [2.4, 5, 'l'], [8, 0, 'e']]; lay(x, z, g, half, !t, 5); },
    pit: (x, z, R, d, water = 0) => { V.pits.push([x, z, R, d]); if (water) V.pools.push({ x, z, R: R - 1, y: water - d }); }, wet: (x, z, hw, hl, d, l, h, inner = 0) => { V.pools.push({ x, z, hw, hl, d, y: -.3 }); const u = hw + 1.5; V.mounds.push([x - u - l, z, HP, [[l, h, 'k'], [1, 0, 'c']], 6, 1], [x + u + l, z, -HP, [[l, h, 'k'], [1, 0, 'c']], 6, 1]); B.ring(x, h + 5.4 + inner / 12, z, 4.8); lips(x, z, u + .5, 9.6); },
    roof: (x, z, n) => { const g = n * 2.5 + .4; lay(x, z, [[9, 2.6, 'k'], [.6, 0, 'c'], [g, 0, 'l'], [.6, 2.6, 'c'], [9, 0, 'd']], 4, 0); Y.obs.push(['box', x - (n - 1) * 1.25, z, n, 2.5]); }, island: (x, z) => { for (const u of [-3.75, -1.25, 1.25, 3.75]) for (const y of [-2.8, -.2]) Y.stacks.push([x + u, z, y, 0]); }, stack: (x, z) => Y.stacks.push([x, z, 0, 1], [x, z, 2.6, 1]),
    pops: (...p) => p.forEach(([x, z, t], i) => lay(x, z, i % 3 ? table(7, 2.3, 4) : [[6.5, 2.4, 'k'], [1.6, 0, 'c'], [5, 0, 'l'], [1.6, 2.4, 'c'], [7, 0, 'd']], 4, t, 3)), waves: (x, z) => lay(x, z, rep(5, [[3.2, 1.1, 'c'], [3.2, 0, 'c']]), 4, 0, 2),
    balls: (...p) => Y.balls.push(...p), barrels: (x, z, n) => { for (let i = 0; i < n; i++) Y.barrels.push([x + (i % 4) * 1.25, z + (i / 4 | 0) * 1.25]); }, tires: (...p) => Y.tires.push(...p) };
  // the inner ramps are spread out for longer run-ups; `outer` pieces stand exactly where they are written
  const kx = 1.24, kz = 1.17, S = {}, pt = ([x, z, ...o]) => [x * kx, z * kz, ...o]; for (const k in B) S[k] = k === 'ring' ? (x, y, z, ...o) => B.ring(x * kx, y, z * kz, ...o) : ['pops', 'balls', 'tires'].includes(k) ? (...q) => B[k](...q.map(pt)) : (x, z, ...o) => B[k](x * kx, z * kz, ...o);
  f(S, B); return V;
}
// curved walls: how far (x, z) is inside the outer fence, with round corners
const inside = (V, x, z) => { const [fx, fz] = V.floor, c = 30, a = Math.abs(x) - fx + c, b = Math.abs(z) - fz + c; return c - Math.hypot(Math.max(a, 0), Math.max(b, 0)) - Math.min(Math.max(a, b), 0); };
function waterAt(G, x, z) { if (!G.water) return null; for (const p of G.water) if (p.R ? (x - p.x) ** 2 + (z - p.z) ** 2 < p.R * p.R : Math.abs(x - p.x) < p.hw && Math.abs(z - p.z) < p.hl) return p.y; return null; }
const VENUES = {
  sx: { ...ARENA, name: 'Foundry Dome', night: true, laps: 3, track: {
    width: 5.6, radius: 11, start: 34,
    points: [[-92, 33], [92, 33], [92, 11], [-58, 11], [-58, -11], [92, -11], [92, -33], [-92, -33]],
    features: [[-28, 33, J.triple(2.6)], [22, 33, J.table(2.2, 8)], [74, 11, J.whoops(10)], [16, 11, J.double(2.1, 6)], [-14, 11, J.rollers(2, 1.1)],
      [-38, -11, J.double(2.2, 7)], [4, -11, J.triple(2.7)], [52, -11, J.table(2, 7)], [70, -33, J.stepup(2.2)], [14, -33, J.whoops(8, .65)], [-34, -33, J.table(2.6, 10)], [-92, -16, J.rollers(3, 1.1)]] },
    base: () => 0 },
  mx: { W: 520, D: 420, cell: 1, name: 'Juniper Wash', laps: 2, track: {
    width: 6.6, radius: 20, start: 60,
    points: [[-190, 130], [110, 130, 34], [200, 70, 30], [200, -50], [118, -50, 18], [118, 48, 18], [28, 48, 18], [28, -84, 18], [150, -100, 18], [205, -160, 24], [-120, -160, 24], [-120, -66, 18], [-46, -66, 16], [-46, 56, 18], [-190, 56, 24]],
    features: [[-90, 130, J.table(3, 14)], [-30, 130, J.double(2.6, 9)], [30, 130, J.whoops(7, .7, 2.8)], [200, 44, J.stepup(3)], [118, -26, J.double(2.4, 8)], [96, 48, J.rollers(4, 1.3)], [28, 22, J.table(3.4, 16)], [28, -34, J.triple(2.8)],
      [56, -88, J.rollers(5, 1.2)], [160, -160, J.table(3.6, 18)], [96, -160, J.whoops(10, .75, 2.8)], [18, -160, J.triple(3)], [-48, -160, J.table(3, 12)], [-46, -40, J.double(2.6, 9)], [-46, 6, J.stepup(2.4)], [-84, 56, J.table(3, 14)], [-140, 56, J.rollers(3, 1.3)]] },
    base: (x, z) => fbm(x / 95 + 3, z / 95, 3) * 15 + 5 },
  free: { W: 1000, D: 1000, cell: 2, name: 'Palomino Basin', lake: [-125, 105, 40, 4], spawn: [0, 0, 0],
    base: (x, z) => { const r = Math.hypot(x, z), out = smooth(60, 240, r);
      const hills = fbm(x / 130 + 9, z / 130 + 4, 3) * 34 * out, mesa = smooth(.12, .3, noise(x / 190 - 5, z / 190 + 2)) * 17 * out;
      const dune = z > 60 ? Math.abs(Math.sin(x / 23 + noise(x / 60, z / 60) * 2)) * 6 * smooth(120, 260, z) : 0;
      return hills + mesa + dune + 4; },
    mounds: [[0, 40, 0, J.table(5, 18), 10], [60, 10, 1.57, J.table(6, 22), 10], [-60, 0, -1.57, J.stepup(5), 10], [0, -50, 3.14, J.double(5, 14), 10], [45, -55, 2.4, J.table(7.5, 26), 11], [-50, 60, -.8, J.table(8, 30), 11],
      [220, 40, 1.2, J.table(9, 34), 13], [-240, 90, -1.3, J.table(9, 34), 13], [120, -230, 2.6, J.stepup(7), 12], [-160, -220, -2.5, J.double(7, 22), 12], [60, 300, .2, J.table(10, 38), 14], [-330, -60, -1.6, J.table(10, 36), 14], [330, -180, 2.1, J.table(10, 36), 14], [260, 290, .7, J.stepup(8), 13]] },
  sx2: { ...ARENA, name: 'Harbor Pavilion', night: true, laps: 3, tint: ['#4b2a24', '#7d2f24', '#a13a28'], pal: { a: '#7a6047', b: '#86694c', t: '#7d5f42', hi: '#a5835d' }, track: { width: 5.6, radius: 11, start: 28,
    points: [[-92, 33], [92, 33], [92, -33], [62, -33], [62, 6], [30, 6], [30, -33], [-2, -33], [-2, 6], [-34, 6], [-34, -33], [-92, -33]],
    features: [[-40, 33, J.triple(2.6)], [8, 33, J.table(2.2, 8)], [40, 33, J.whoops(8)], [92, 20, J.table(2.2, 8)], [62, -20, J.rollers(1, 1.4)], [30, -5, J.rollers(1, 1.4)], [-2, -20, J.rollers(1, 1.4)], [-34, -5, J.rollers(1, 1.4)], [-46, -33, J.table(2.2, 8)], [-92, -20, J.double(2.2, 6)]] }, base: () => 0 },
  mx2: { W: 520, D: 420, cell: 1, name: 'Timberline', laps: 2, sky: 'snow', trees: 620, pine: .8, lush: .35, far: '#667048', pal: { a: '#7d6a4a', b: '#55703a', dry: '#7d8748', t: '#5b3d28', hi: '#82603f', rock: '#7d776c' }, track: { width: 6.6, radius: 20, start: 60,
    points: [[-200, -150], [130, -150, 34], [205, -80, 30], [205, 150, 30], [110, 150, 22], [110, 0, 20], [40, 0, 20], [40, 150, 20], [-60, 150, 20], [-60, -30, 20], [-130, -30, 18], [-130, 120, 20], [-200, 120, 20]],
    features: [[-100, -150, J.table(3.2, 14)], [-46, -150, J.triple(2.8)], [10, -150, J.whoops(8, .7, 2.8)], [64, -150, J.double(2.2, 7)], [205, -36, J.stepup(3)], [205, 40, J.table(3.4, 14)], [205, 90, J.rollers(3)], [110, 118, J.double(2.4, 8)], [110, 72, J.table(2.8, 10)], [40, 28, J.whoops(8, .7, 2.8)], [40, 84, J.table(2.6, 8)], [14, 150, J.double(2.2, 6)], [-60, 122, J.triple(2.8)], [-60, 72, J.stepup(2.4)], [-130, 0, J.table(3, 12)], [-130, 50, J.rollers(4)], [-200, 88, J.table(3.4, 16)], [-200, 30, J.double(2.6, 9)], [-200, -26, J.triple(3)], [-200, -84, J.rollers(3)]] },
    base: (x, z) => fbm(x / 110 - 8, z / 110 + 5, 3) * 19 + 7 },
  mx3: { W: 520, D: 420, cell: 1, name: 'Red Kettle', laps: 2, sky: 'warm', cliff: 1, trees: 70, pine: .1, lush: -.35, far: '#a06a48', pal: { a: '#b8754a', b: '#a98a58', dry: '#b99a68', t: '#93492b', hi: '#c07a4d', rock: '#a9573a' }, track: { width: 6.6, radius: 24, start: 40,
    points: [[-120, 110, 30], [40, 150, 40], [190, 110, 40], [190, 10, 24], [70, 30, 22], [60, -50, 20], [195, -90, 24], [150, -165, 24], [-30, -120, 30], [-150, -160, 30], [-205, -90, 24], [-190, 0, 40]],
    features: [[-28, 133, J.table(3.4, 14)], [94, 136, J.double(2.6, 9)], [190, 78, J.table(2.4, 7)], [150, 17, J.rollers(4)], [95, -60, J.stepup(2.6)], [110, -155, J.table(4, 20)], [38, -137, J.whoops(8, .7, 2.8)], [-58, -129, J.double(2.6, 8)], [-203, -72, J.table(2.6, 9)], [-176, 22, J.rollers(4)]] },
    base: (x, z) => { const n = fbm(x / 90 + 21, z / 90 - 2, 3), b = noise(x / 62 + 9, z / 62); return n * 16 + smooth(.22, .34, b) * 13 + smooth(.42, .52, b) * 11 + 5; } },
  mx4: { W: 520, D: 420, cell: 1, name: 'Whitecap Pass', laps: 2, trees: 420, pine: 1, lush: -3, snow: true, far: '#d5dde4', dust: [.9, .93, .97], pal: { a: '#e9eef3', b: '#d5dee6', dry: '#e9eef3', t: '#8d7a69', hi: '#cfc8c0', rock: '#7b7d82' }, track: { width: 6.8, radius: 22, start: 40,
    points: [[-200, 150], [-40, 150, 26], [0, 90, 26], [60, 150, 30], [200, 150, 30], [200, 20, 26], [110, 0, 26], [110, -70, 20], [200, -90, 22], [200, -160, 22], [20, -160, 30], [-10, -70, 26], [-70, -70, 20], [-85, -160, 22], [-200, -160, 26], [-200, -20, 24], [-120, 10, 24], [-120, 80, 20], [-200, 90, 20]],
    features: [[-106, 150, J.table(3, 14)], [92, 150, J.triple(3)], [200, 112, J.stepup(3)], [176, -160, J.table(3.6, 16)], [118, -160, J.double(2.6, 9)], [-104, -160, J.table(3, 12)], [-200, -126, J.whoops(9, .7, 2.8)]] },
    base: (x, z) => fbm(x / 120 + 31, z / 120, 3) * 24 + 9 },
  way: { W: 1000, D: 1000, cell: 2, name: 'Basin Run', laps: 1, big: true, gates: 14, track: { open: true, width: 9, radius: 45, start: 30, points: WAY1, features: legs(WAY1) }, base: null },
  pit: { W: 1000, D: 1000, cell: 2, name: 'Copperline Quarry', big: true, cliff: 1, spawn: [-300, -315, 1.2], trees: 110, pine: .3, lush: -.22, far: '#9c927c', lake: [0, 0, 36, 4], pal: { a: '#a59683', b: '#8f8d68', dry: '#aca083', t: '#75675a', hi: '#a3937f', rock: '#94826f' },
    base: (x, z) => { const q = Math.hypot(x * .94, z * 1.06) + fbm(x / 70 + 3, z / 70, 3) * 26, st = clamp((q - 78) / 47, 0, 4), i = Math.floor(st), out = smooth(285, 400, q); return (i + smooth(.62, 1, st - i)) * 10.5 - 4 + out * (fbm(x / 95 - 6, z / 95 + 2, 3) * 22 + smooth(.25, .4, noise(x / 80 + 4, z / 80)) * 12); },
    roads: [{ width: 7, radius: 70, start: 5, points: [[-360, -250], [-60, -380], [280, -330], [390, -60], [320, 270], [40, 380], [-290, 300], [-400, 20]], features: [] }, { width: 6.5, radius: 60, start: 5, points: [[-245, -60], [-90, -215], [140, -195], [235, -20], [150, 160], [-60, 200], [-215, 110]], features: [] }, { width: 6, radius: 42, start: 5, points: [[-112, -40], [0, -118], [112, -40], [84, 88], [-44, 114]], features: [] }],
    rigs: [[0, 'hauler', 5], [0, 'giant', 1], [1, 'hauler', 4], [2, 'hauler', 2]],
    mounds: [[-262, -285, 1.3, J.table(7, 26), 11], [-120, -300, 1.6, J.double(6, 18), 11], [160, -272, 1.7, J.table(9, 34), 13], [318, -210, .4, J.stepup(6), 11], [300, 60, .1, J.table(8, 30), 12], [215, 285, -1.4, J.table(10, 38), 14], [-90, 300, -1.5, J.double(7, 22), 12], [-318, 190, 3, J.table(9, 34), 13], [-330, -60, 2.9, J.table(7, 26), 11], [440, 180, .2, J.table(9, 34), 13], [-440, -120, .1, J.table(9, 34), 13], [180, 440, 1.5, J.stepup(8), 13]] },
  free2: { W: 1000, D: 1000, cell: 2, name: 'Cinder Flats', lake: [0, 235, 30, 5], spawn: [0, 0, Math.PI], big: true, trees: 40, pine: 0, lush: -.5, dusk: 1, far: '#6d5a50', dust: [.5, .43, .4], pal: { a: '#6b5b52', b: '#8a765c', dry: '#8f7a5c', t: '#54433a', hi: '#7a6253', rock: '#433a38' },
    base: (x, z) => { const r = Math.hypot(x, z), q = Math.hypot(x, z - 235), out = smooth(50, 150, r), cone = 62 * smooth(165, 48, q) - 34 * smooth(46, 12, q); return fbm(x / 140 - 4, z / 140 + 8, 3) * 20 * out + Math.pow(Math.abs(Math.sin(x / 31 + z / 90 + noise(x / 70, z / 70) * 2.2)), 1.6) * 8 * out * smooth(150, 185, q) + cone + 5; },
    mounds: [[0, -45, 3.14, J.table(6, 22), 11], [55, 0, 1.57, J.double(6, 18), 11], [-55, 0, -1.57, J.table(7, 26), 11], [40, 55, .7, J.stepup(5), 10], [240, -80, 1.8, J.table(10, 38), 14], [-250, -140, -2.2, J.table(10, 38), 14], [0, -260, 3, J.double(8, 26), 13], [-300, 200, -.6, J.table(9, 34), 13], [300, 200, .5, J.stepup(8), 13]] },
  way2: { W: 1000, D: 1000, cell: 2, name: 'Crater Loop', laps: 1, sky: 'warm', big: true, gates: 14, track: { open: true, width: 9, radius: 45, start: 30, points: WAY2, features: legs(WAY2) }, base: null },
  yard: { ...STUNT, name: 'Ironyard Arena', spawn: [-77, 0, HP], tint: ['#2b2f3a', '#3d3f66', '#4a4d7a'], ...build('IRONYARD', '#2a2c52', (B, O) => { B.tab(0, 0, 15, 5.4, 18, 8); B.gap(0, 46, 14, 4.8, 26, 6, 'bus'); B.step(0, -46); B.gap(0, 84, 11, 3.8, 16, 5, 'box'); B.tab(0, -84, 11, 3.6, 8, 6);
    B.pit(-108, 52, 27, 5.5); B.wet(108, -52, 24, 17, 2.4, 13, 4); B.ridge(108, 56, 26); B.ridge(-108, -56, 26, 1); B.tab(-64, 44, 10, 3.2, 8, 5, 1); B.tab(66, 0, 11, 3.6, 8, 6, 1); B.roof(-112, 0, 5); B.balls([-36, 20], [36, -20], [-30, -22], [112, 14]); B.barrels(52, 26, 6); B.barrels(-140, -10, 6); B.tires([-48, 22], [48, -22], [80, 26]); B.pops([-36, 66], [36, 66], [-40, -66], [40, -66], [70, 88], [-70, -92], [36, 22, 1], [-84, 14, 1]); B.waves(-66, -28); B.waves(60, 100);
    O.gap(0, 132, 16, 6, 26, 6, 'bus'); O.tab(-92, 132, 11, 4, 10, 5); O.tab(92, 132, 11, 4, 10, 5); O.step(-40, -132); O.gap(70, -132, 13, 4.6, 19, 5, 'box'); O.tab(186, 0, 13, 4.6, 14, 6, 1); O.gap(186, 74, 11, 3.8, 13, 5, 'box', 1); O.gap(-184, 0, 13, 4.6, 19, 6, 'bus', 1); O.tab(-184, -78, 11, 3.8, 9, 5, 1); O.pops([150, 100], [-150, -118], [152, -112]); O.balls([-160, 96], [160, -96]); O.barrels(-196, 60, 8); }) },
  dock: { ...STUNT, name: 'Container Quay', spawn: [-129, 0, HP], tint: ['#1c3236', '#22626a', '#2d6d70'], pal: { a: '#5f5a55', b: '#6c6660', t: '#5b5049', hi: '#84786d' }, ...build('CONTAINER QUAY', '#143b40', (B, O) => { B.wet(0, 0, 32, 24, 2.8, 15, 5.2, 24); B.island(0, 0); B.roof(0, 54, 9); B.gap(0, -54, 14, 4.8, 26, 6, 'box'); B.gap(0, 86, 11, 3.6, 16, 5, 'box'); B.step(0, -86);
    B.ridge(-112, 56, 26); B.ridge(-112, 78, 26); B.pit(112, 56, 27, 5.5, 1.6); B.tab(112, 0, 12, 4, 10, 6, 1); B.gap(-112, -56, 11, 3.6, 16, 5, 'bus'); B.gap(112, -60, 11, 3.6, 13, 5, 'box', 1); B.stack(62, 34); B.stack(-62, -34); B.stack(62, -34); B.balls([-70, 30], [70, 20], [80, -30]); B.barrels(-80, 28, 8); B.barrels(66, 74, 6); B.tires([-146, 0], [146, 24], [-60, -70]); B.pops([-60, 70], [60, 92], [-56, -92], [60, -92], [70, -20]); B.waves(-60, 20); B.waves(76, 40);
    O.gap(-10, 132, 15, 5.4, 26, 6, 'box'); O.tab(-104, 130, 11, 4, 10, 5); O.tab(88, 132, 12, 4.4, 12, 5); O.gap(20, -132, 15, 5.4, 23, 6, 'box'); O.tab(-74, -132, 11, 4, 10, 5); O.ridge(-186, 0, 34, 1); O.tab(188, 40, 13, 4.6, 14, 6, 1); O.gap(188, -44, 12, 4.2, 16, 5, 'box', 1); O.pops([110, -132], [-150, -110], [-186, 74, 1], [-186, -72, 1]); O.balls([150, 116], [-160, 110]); O.stack(196, 100); O.tires([200, 0], [-150, -140]); }) },
  lumber: { ...STUNT, name: 'Sawdust Bowl', spawn: [-87, 0, HP], tint: ['#3a2c1c', '#7a4f20', '#8a6a2e'], pal: { a: '#a17a4a', b: '#b08a56', t: '#8b6338', hi: '#c49a62' }, hill: [0, 0, 36, 7, 10], ...build('SAWDUST BOWL', '#4a2f14', (B, O) => { B.ring(0, 17.5, 0, 5.4); B.gap(0, 56, 14, 4.8, 24, 6, 'log'); B.gap(0, -56, 14, 4.8, 24, 6, 'log'); B.tab(0, 88, 11, 3.6, 10, 6); B.step(0, -88);
    B.gap(66, 0, 11, 3.8, 14, 5, 'log', 1); B.gap(-66, 40, 11, 3.8, 14, 5, 'log', 1); B.pit(118, 58, 27, 5.5); B.pit(118, -58, 27, 5.5, 2); B.wet(-118, -56, 23, 18, 2.4, 13, 4); B.ridge(-118, 52, 26, 1); B.ridge(110, 0, 20, 1); B.balls([-40, 30], [42, -30], [-90, 10], [90, 24]); B.barrels(-44, -36, 8); B.barrels(94, -20, 6); B.tires([46, 34], [-46, 74], [-84, -20]); B.pops([-60, 80], [60, 80], [-60, -86], [62, -86], [40, -76], [-92, 20, 1], [88, 40, 1]); B.waves(-70, -66); B.waves(60, -38);
    O.gap(0, 132, 16, 5.8, 24, 6, 'log'); O.tab(-90, 132, 11, 4, 10, 5); O.step(96, 132); O.gap(-30, -132, 15, 5.2, 22, 6, 'log'); O.tab(62, -132, 12, 4.4, 12, 5); O.gap(188, 0, 13, 4.6, 19, 6, 'log', 1); O.tab(-188, 20, 13, 4.6, 14, 6, 1); O.gap(-188, 84, 11, 3.8, 13, 5, 'log', 1); O.pops([188, 76, 1], [188, -78, 1], [-120, -126], [130, -126]); O.balls([160, 120], [-165, -110]); O.barrels(198, 40, 8); }) },
  thunder: { ...STUNT, name: 'Thunder Hall', spawn: [-160, 0, HP], tint: ['#331a33', '#6a2b57', '#74355f'], pal: { a: '#584640', b: '#66524a', t: '#4f3b34', hi: '#7f665a' }, ...build('THUNDER HALL', '#3b1535', (B, O) => { B.gap(0, 0, 18, 7, 23, 8, 'bus'); B.ridge(0, 38, 58); B.ridge(0, 62, 58); B.ridge(0, 86, 58); for (const x of [-58, -14, 30, 74]) B.tab(x - 8, -44, 9, 3.8, 1.5, 6); B.wet(0, -82, 30, 14, 2.6, 14, 4.6);
    B.pit(118, 54, 28, 6); B.pit(-118, 54, 28, 6, 2); B.tab(114, 0, 12, 4.2, 10, 6, 1); B.gap(-114, -62, 11, 3.8, 16, 5, 'bus'); B.gap(118, -66, 11, 3.8, 13, 5, 'box', 1); B.balls([-50, 18], [46, 20], [60, -20], [-40, -20]); B.barrels(-84, 14, 8); B.barrels(84, -20, 8); B.tires([-76, -18], [78, 18]); B.pops([-80, 26], [90, -92], [-80, -92], [60, 18], [-60, -20], [-104, 12, 1], [88, 26, 1]); B.waves(-50, -62); B.waves(50, -62);
    O.gap(0, 134, 18, 7, 26, 7, 'bus'); O.tab(-98, 132, 12, 4.4, 12, 5); O.tab(98, 132, 12, 4.4, 12, 5); O.gap(0, -134, 15, 5.4, 23, 6, 'box'); O.step(-92, -132); O.tab(84, -132, 11, 4, 10, 5); O.tab(190, 0, 14, 5, 16, 6, 1); O.gap(190, 84, 11, 3.8, 13, 5, 'box', 1); O.gap(-190, 0, 14, 5, 19, 6, 'bus', 1); O.pops([190, -76, 1], [-190, 78, 1], [-190, -76, 1], [150, -122]); O.balls([158, 118], [-158, 118]); O.tires([-204, 40], [204, 44]); }) },
  park: { ...STUNT, name: 'Foundry Dome', spawn: [-170, 0, HP], pal: { a: '#7a5a42', b: '#886650', t: '#74523c', hi: '#a07a5a' }, ...build('FOUNDRY DOME', '#143a42', (_, B) => { // three long lines down the middle, bowls at the corners, big air round the outside
    B.tab(-104, 0, 13, 4.6, 14, 8); B.gap(-32, 0, 17, 6.4, 26, 8, 'bus'); B.tab(46, 0, 14, 5.2, 18, 8); B.step(118, 0); B.pops([-104, 34], [-66, 34], [-28, 34]); B.gap(36, 34, 12, 4.2, 16, 6, 'box'); B.tab(96, 34, 11, 3.8, 9, 6); B.gap(-88, -34, 13, 4.4, 19, 6, 'box'); B.pops([-24, -34], [12, -34]); B.tab(62, -34, 13, 4.6, 14, 6); B.waves(118, -34);
    B.pit(-150, 86, 30, 6); B.pit(150, -86, 30, 6, 2.2); B.wet(-60, 80, 26, 14, 2.6, 14, 4.8); B.ridge(44, 74, 46); B.ridge(44, 98, 46); B.roof(-60, -80, 11); B.gap(40, -82, 15, 5.4, 23, 6, 'bus'); B.ridge(-150, -84, 28, 1); B.tab(150, 84, 12, 4.2, 10, 6, 1);
    B.gap(0, 134, 18, 7, 26, 7, 'bus'); B.tab(-94, 134, 12, 4.4, 12, 5); B.tab(98, 134, 12, 4.4, 12, 5); B.gap(0, -134, 16, 5.8, 26, 6, 'box'); B.step(-96, -134); B.tab(94, -134, 12, 4.4, 12, 5); B.tab(192, 0, 14, 5, 16, 6, 1); B.gap(192, 84, 11, 3.8, 13, 5, 'box', 1); B.gap(-194, 46, 12, 4.2, 16, 6, 'bus', 1); B.tab(-194, -50, 12, 4.2, 10, 6, 1); B.pops([192, -74, 1], [-60, -108], [-10, -108], [110, 108]);
    B.balls([-140, 18], [140, 20], [0, 56], [-10, -58], [158, 122]); B.barrels(-120, 56, 8); B.barrels(120, -58, 8); B.barrels(-206, 0, 6); B.tires([-68, 17], [80, -17], [130, 60], [-116, -60]); }) },
};

/* ---------- more open country ---------- */
const PI = Math.PI;
Object.assign(VENUES, {
  mx5: { W: 520, D: 420, cell: 1, name: 'Saltgrass Shore', laps: 2, trees: 90, pine: .15, lush: -.12, far: '#a89a72', dust: [.82, .74, .58], lake: [20, -12, 30, 4], pal: { a: '#cdb88a', b: '#a6a368', dry: '#c4b47e', t: '#b79a68', hi: '#dcc99a', rock: '#9c8f78' }, track: { width: 6.8, radius: 22, start: 40,
    points: [[-200, -150], [-40, -150, 30], [40, -100, 30], [130, -155, 30], [205, -120, 30], [205, 0, 26], [130, 40, 26], [200, 90, 24], [190, 160, 30], [60, 160, 30], [30, 95, 24], [-50, 150, 26], [-205, 150, 30], [-205, 60, 24], [-110, 50, 24], [-110, -50, 24], [-205, -60, 24]],
    features: [[-112, -150, J.table(3, 14)], [72, -120, J.double(2.4, 8)], [205, -88, J.whoops(9, .7, 2.9)], [150, 160, J.table(3.4, 16)], [-76, 150, J.triple(2.8)], [-130, 150, J.table(2.8, 10)], [-205, 118, J.rollers(3, 1.2)], [-178, 57, J.double(2.2, 6)], [-110, 22, J.whoops(7, .65, 2.9)], [-138, -53, J.table(2.4, 8)]] },
    base: (x, z) => fbm(x / 100 + 14, z / 100 - 7, 3) * 13 + Math.abs(Math.sin(x / 34 + noise(x / 70, z / 70) * 2)) * 3 + 5 },
  mx6: { W: 520, D: 420, cell: 1, name: 'Harvest Hill', laps: 2, trees: 210, pine: .12, lush: .5, far: '#7f8a4c', pal: { a: '#8b7440', b: '#6f8a3c', dry: '#b39d4e', t: '#5d3f28', hi: '#8a6844', rock: '#8a8270' }, track: { width: 7, radius: 24, start: 14,
    points: [[-205, 150, 30], [-60, 165, 60], [90, 120, 50], [205, 155, 30], [205, 40, 30], [120, 10, 26], [120, -60, 26], [205, -90, 26], [200, -165, 26], [60, -150, 40], [0, -60, 40], [-10, 50, 30], [-90, 20, 26], [-70, -80, 30], [-90, -165, 30], [-205, -155, 30], [-205, -20, 34], [-150, 60, 30]],
    features: [[-118, 159, J.table(3.2, 16)], [0, 147, J.double(2.6, 9)], [205, 122, J.table(3, 14)], [172, -162, J.triple(3)], [122, -157, J.table(3, 12)], [42, -123, J.rollers(3)], [-2, -36, J.table(3.6, 18)], [-84, -8, J.whoops(8, .7, 2.7)], [-118, -162, J.double(2.4, 8)], [-205, -118, J.table(4, 20)]] },
    base: (x, z) => fbm(x / 135 - 17, z / 135 + 11, 2) * 30 + 11 },
  mx7: { W: 520, D: 420, cell: 1, name: 'Ember Gulch', laps: 2, dusk: 1, cliff: 1, trees: 60, pine: .1, lush: -.4, far: '#7a4a3a', dust: [.62, .42, .32], pal: { a: '#9a5b3e', b: '#8b7350', dry: '#a58a5e', t: '#7a3d2a', hi: '#a8654a', rock: '#8a4530' }, track: { width: 6.6, radius: 26, start: 30,
    points: [[200, -150], [20, -165, 40], [-60, -110, 30], [-150, -160, 30], [-205, -110, 30], [-205, 30, 24], [-130, 30, 22], [-130, -50, 22], [-50, -40, 24], [-50, 60, 24], [-130, 95, 24], [-205, 110, 24], [-190, 165, 26], [-20, 165, 34], [40, 100, 30], [110, 165, 30], [205, 150, 26], [205, 60, 24], [110, 40, 24], [30, 10, 24], [60, -80, 26], [130, -60, 24], [205, -40, 26]],
    features: [[112, -157, J.table(3.2, 14)], [-205, -78, J.triple(3)], [-205, -28, J.rollers(3)], [-50, -12, J.double(2.4, 8)], [-150, 165, J.table(3.4, 16)], [-78, 165, J.rollers(3, 1.1)], [205, 118, J.table(2.4, 7)], [42, -26, J.rollers(3)], [204, -64, J.table(2.6, 8)]] },
    base: (x, z) => { const n = fbm(x / 95 - 31, z / 95 + 14, 3), b = noise(x / 70 - 4, z / 70 + 8); return n * 17 + smooth(.18, .36, b) * 9 + smooth(.4, .55, b) * 9 + 5; } },
  free3: { W: 1000, D: 1000, cell: 2, name: 'Sidewinder Dunes', big: true, sky: 'warm', trees: 26, pine: 0, lush: -.6, far: '#b98a55', dust: [.86, .72, .5], lake: [-190, 150, 34, 4], spawn: [0, 0, 0], pal: { a: '#d6ad6c', b: '#c39a5c', dry: '#d2b070', t: '#b98a50', hi: '#e6c488', rock: '#a8764c' },
    base: (x, z) => { const r = Math.hypot(x, z), out = smooth(70, 170, r), k = x / 40 + z / 150 + noise(x / 120, z / 120) * 2.6; return (Math.pow(1 - Math.abs(Math.sin(k)), .85) * 15 + fbm(x / 150 + 6, z / 150 - 12, 3) * 20) * out + 5; }, // long dunes with an edge along the top
    mounds: [...jumpLine(0, 34, 0, [J.table(6, 22), J.table(8, 30), J.stepup(7)], 44, 12), ...jumpLine(-30, -20, PI + .5, [J.double(6, 18), J.table(9, 34)], 50, 12), ...jumpLine(40, 0, HP, [J.table(7, 26), J.double(7, 22), J.table(10, 38)], 50, 12), ...jumpLine(-45, 10, -HP, [J.stepup(6), J.table(9, 34)], 50, 12), ...jumpLine(150, -190, 2.4, [J.table(9, 34), J.table(10, 38)], 60, 13), ...jumpLine(-260, -220, -.4, [J.table(8, 30), J.double(7, 22)], 60, 13), ...jumpLine(210, 210, .8, [J.table(10, 38), J.stepup(8)], 60, 13), [-330, 60, 2.8, J.table(10, 38), 14], [-120, 330, -1.2, J.table(10, 36), 14], [60, -370, 1.6, J.double(8, 26), 13], [390, -60, .1, J.table(10, 36), 14]] },
  free4: { W: 1000, D: 1000, cell: 2, name: 'Frostjaw Basin', big: true, snow: true, trees: 260, pine: 1, lush: -3, far: '#d5dde4', dust: [.9, .93, .97], lake: [255, 60, 38, 4], spawn: [0, 0, 0], pal: { a: '#e9eef3', b: '#d5dee6', dry: '#e9eef3', t: '#a8a29c', hi: '#cfd3d6', rock: '#7b7d82' },
    base: (x, z) => { const c = Math.abs(x - Math.sin(z / 115) * 85), far = smooth(60, 200, c); return 21 * smooth(24, 66, c) + far * (fbm(x / 125 + 40, z / 125 - 6, 3) * 27 + smooth(.2, .36, noise(x / 95 + 2, z / 95 - 7)) * 12) + 4; }, // a snowed-in canyon with sides you can ride, winding right across the map
    mounds: [[0, 34, .55, J.table(5, 18), 9], [80, 150, .2, J.double(5, 14), 9], [72, 250, -.45, J.table(6, 22), 9], [0, -36, PI + .55, J.table(5, 18), 9], [-80, -150, PI + .2, J.table(6, 22), 9], [-66, -262, PI - .5, J.double(5, 15), 9], ...jumpLine(190, -330, .1, [J.table(9, 34), J.double(7, 22), J.table(9, 32)], 50, 13), ...jumpLine(-220, 330, PI, [J.table(9, 34), J.stepup(7), J.table(10, 38)], 50, 13), ...jumpLine(330, 330, -2.3, [J.table(9, 34)], 50, 13), ...jumpLine(-370, -60, 2.9, [J.table(10, 38), J.table(8, 30)], 50, 13), [180, 330, 1.3, J.table(9, 34), 13], [-180, -360, -1.4, J.table(9, 34), 13], [390, -120, .3, J.table(10, 36), 14], [-400, 250, -2.6, J.stepup(8), 13]] },
});
{ // a farm turned freestyle park: long lines of dirt jumps with things parked in the gaps
  const T = (h, f) => J.table(h, f), big = [], props = [], line = (x, z, yaw, w, sp, ...l) => { const m = jumpLine(x, z, yaw, l.map(o => Array.isArray(o) ? o : J.over(o.h, o.g)), sp, w); l.forEach((o, i) => { if (o.t) props.push(parked(o.t, m[i], o.g)); }); big.push(...m); }, O = (t, h, g) => ({ t, h, g });
  line(-215, 0, HP, 9, 30, T(4, 14), O('bus', 5, 20), T(6, 22), O('box', 5.4, 23)); line(215, 46, -HP, 9, 30, T(4.4, 14), O('log', 5, 20), T(5, 18), O('bus', 5.4, 23)); line(-215, -46, HP, 9, 28, J.rollers(3, 1.5), T(4.6, 16), O('log', 4.6, 17), T(5.4, 20), J.rollers(3, 1.5)); line(215, 92, -HP, 9, 30, O('box', 4.6, 17), T(6.4, 24), O('bus', 5.8, 26)); line(-215, -92, HP, 9, 30, O('bus', 4.6, 17), J.stepup(5), T(6.8, 26));
  line(-262, -150, 0, 9, 32, T(4.6, 16), O('box', 5, 20), T(6, 22)); line(262, 150, PI, 9, 32, T(4.6, 16), O('log', 5, 20), T(6, 22)); line(-190, 160, HP, 11, 46, T(8, 30), O('bus', 7, 29)); line(190, -160, -HP, 11, 46, T(8, 30), O('box', 7, 29)); big.push([-60, 262, 1.2, T(10, 38), 13], [70, -268, -1.9, T(10, 38), 13], [330, 60, .1, T(9, 34), 13], [-330, -20, PI, T(9, 34), 13]);
  const bowls = [[-150, 215, 30], [150, 215, 30], [-150, -215, 30], [150, -215, 30], [0, -215, 26]];
  VENUES.free5 = { W: 800, D: 800, cell: 1.25, name: 'Buckthorn Farm', big: true, trees: 230, pine: .15, lush: .42, far: '#74834a', spawn: [-262, 0, HP], clear: 285, pal: { a: '#86703f', b: '#668238', dry: '#a8964c', t: '#6b472e', hi: '#8f6b48', rock: '#857d6c' }, mounds: big, props,
    toys: { balls: [[-60, 24], [80, 24], [-20, -70], [120, 70], [0, 200]], barrels: [[-120, 24, 8], [150, -24, 8], [40, -120, 8], [-40, 125, 8]], tires: [[-232, 24], [232, 22], [-232, -70], [232, 70], [-30, -190], [40, 190]] },
    base: (x, z) => { const r = Math.max(Math.abs(x) * .92, Math.abs(z)), out = smooth(265, 370, r); let h = 5 + fbm(x / 45 + 8, z / 45, 2) * .8 + out * (fbm(x / 90 - 22, z / 90 + 3, 3) * 26 + 9); for (const [a, b, R] of bowls) h -= 5.5 * smooth(R, R * .35, Math.hypot(x - a, z - b)); return h; } };
}
/* ---------- short track, supermoto, hill climb, two more stadiums ---------- */
// a hill straight ahead of the gate: how high it is at z, from the foot to the top
const climbUp = (z, a, b, h) => h * lerp(clamp((z - a) / (b - a), 0, 1), smooth(a, b, z), .6), HILL = { W: 460, D: 620, cell: 1.1, laps: 1, climb: true };
Object.assign(VENUES, {
  sx3: { ...ARENA, name: 'Granite Garden', night: true, laps: 3, tint: ['#22303a', '#2f4a5c', '#3a5d73'], pal: { a: '#6a5a4c', b: '#776556', t: '#6d5847', hi: '#968069' }, track: { width: 5.6, radius: 11, start: 28,
    points: [[-92, 33], [18, 33], [18, 2], [55, 2], [55, 33], [92, 33], [92, -33], [-28, -33], [-28, 0], [-60, 0], [-60, -33], [-92, -33]],
    features: [[-38, 33, J.table(2.2, 8)], [-8, 33, J.rollers(1, 1.3)], [92, 16, J.double(2.1, 6)], [74, -33, J.whoops(9, .68)], [26, -33, J.triple(2.5)], [-92, -17, J.table(2.2, 8)]] }, base: () => 0 },
  sx4: { ...ARENA, name: 'Lakefront Coliseum', night: true, laps: 3, tint: ['#2b3a26', '#4c6a34', '#7a8a3c'], pal: { a: '#74583c', b: '#816446', t: '#785a3c', hi: '#a37f58' }, track: { width: 5.6, radius: 11, start: 28,
    points: [[-92, 33], [92, 33], [92, 2], [46, 2], [46, -33], [-14, -33], [-14, 2], [-52, 2], [-52, -33], [-92, -33]],
    features: [[-38, 33, J.triple(2.6)], [6, 33, J.whoops(9)], [53, 33, J.table(2, 6)], [77, 2, J.rollers(2, 1.1)], [32, -33, J.double(2.2, 7)], [-28, 2, J.rollers(1, 1.3)], [-92, -17, J.table(2.4, 9)]] }, base: () => 0 },
  st: { W: 380, D: 280, cell: .9, name: 'Clover Half-Mile', laps: 4, trees: 150, pine: .1, lush: .4, far: '#7c8a50', pal: { a: '#8a7244', b: '#6f8a40', dry: '#a99a52', t: '#6b4a30', hi: '#9a7452', rock: '#8a8270' }, track: { width: 8.5, radius: 45, start: 10, points: [[-100, -46, 46], [100, -46, 46], [100, 46, 46], [-100, 46, 46]], features: [[14, -46, J.table(1.8, 9)], [26, 46, J.rollers(3, 1)]] }, base: (x, z) => fbm(x / 120 + 50, z / 120, 2) * 5 + 4 },
  st2: { W: 420, D: 320, cell: 1, name: 'Millrace TT', laps: 4, sky: 'warm', trees: 120, pine: .2, lush: -.05, far: '#94864f', pal: { a: '#9a7a50', b: '#8f8c50', dry: '#b09a5a', t: '#7a5236', hi: '#a87e58', rock: '#8f7f66' }, track: { width: 8, radius: 30, start: 14, points: [[-130, -80, 34], [130, -80, 34], [130, 10, 30], [40, 10, 22], [40, 80, 30], [-130, 80, 34]], features: [[-34, -80, J.table(2.4, 12)], [30, -80, J.rollers(4, 1)], [-10, 80, J.double(2.2, 7)], [-130, 30, J.table(2, 8)]] }, base: (x, z) => fbm(x / 130 - 9, z / 130 + 4, 2) * 9 + 6 },
  sm: { W: 460, D: 360, cell: 1, name: 'Depot Mile', laps: 3, trees: 60, pine: 0, lush: -.35, far: '#8f8872', pal: { a: '#8d8474', b: '#858558', dry: '#a59b72', t: '#7a6048', hi: '#a08262', rock: '#8a8478' }, track: { width: 7, radius: 24, start: 30, points: [[-170, -110, 28], [60, -110, 26], [60, -40, 17], [128, -40, 17], [128, -110, 22], [182, -110, 22], [182, 110, 32], [20, 110, 24], [20, 40, 18], [-60, 40, 18], [-60, 110, 24], [-170, 110, 32]], dirt: [[36, 110, 250]], features: [[-2, 40, J.table(2, 7)], [-88, 110, J.rollers(3, 1.1)]] },
    props: [['box', -30, -64, 5, 3.2], ['box', -30, -20, 4, 3.2], ['boxx', 92, 30, 6, 3.2], ['boxx', 108, 30, 6, 3.2], ['bus', -128, -20, 5, 3.6], ['box', -128, 30, 5, 3.2], ['bus', 88, -86, 3, 3.6]], toys: { tires: [[-150, -60], [150, 60], [0, -40]], barrels: [[70, 60, 8], [-100, -60, 8]] }, base: (x, z) => fbm(x / 150 + 3, z / 150 + 70, 2) * 4 + 4 },
  sm2: { W: 480, D: 360, cell: 1, name: 'Causeway', laps: 3, trees: 190, pine: .5, lush: .35, far: '#6f7f58', lake: [24, 12, 26, 4], pal: { a: '#83734f', b: '#5f7f42', dry: '#97964f', t: '#69482f', hi: '#947050', rock: '#807c70' }, track: { width: 7, radius: 28, start: 24, points: [[-180, -110, 30], [-40, -124, 46], [60, -78, 34], [168, -112, 30], [184, 0, 30], [112, 40, 26], [170, 112, 28], [30, 124, 32], [-34, 62, 28], [-104, 112, 28], [-184, 92, 32]], dirt: [[90, 118, 190]], features: [[8, 102, J.table(1.8, 6)], [-58, 80, J.rollers(3, 1)]] }, base: (x, z) => fbm(x / 130 + 60, z / 130 - 20, 2) * 9 + 7 },
  sx5: { ...ARENA, name: 'Copper Union Arena', night: true, laps: 3, tint: ['#3a2418', '#6d3d22', '#9a5a2c'], pal: { a: '#6e4c38', b: '#7c5a42', t: '#73492f', hi: '#a5714c' }, track: { width: 5.6, radius: 11, start: 28,
    points: [[-92, 33], [34, 33], [34, -4], [92, -4], [92, -33], [-8, -33], [-8, -4], [-46, -4], [-46, -33], [-92, -33]],
    features: [[-44, 33, J.table(2.3, 8)], [-14, 33, J.double(2, 5)], [50, -4, J.table(1.9, 6)], [76, -33, J.triple(2.5)], [32, -33, J.whoops(7, .66)], [-92, -14, J.table(2.3, 9)]] }, base: () => 0 },
  sx6: { ...ARENA, name: 'Foghorn Dome', night: true, laps: 3, tint: ['#1d2c3c', '#274f6d', '#4a86a0'], pal: { a: '#5c5148', b: '#6a5e52', t: '#5f5045', hi: '#8c7a68' }, track: { width: 5.6, radius: 11, start: 28,
    points: [[-92, 33], [92, 33], [92, -33], [52, -33], [52, 6], [12, 6], [12, -33], [-28, -33], [-28, 6], [-62, 6], [-62, -33], [-92, -33]],
    features: [[-42, 33, J.table(2.2, 8)], [-6, 33, J.triple(2.7)], [44, 33, J.whoops(8, .68)], [92, 14, J.table(2.4, 9)], [52, -18, J.rollers(1, 1.2)], [12, 0, J.table(1.9, 6)], [-28, -22, J.rollers(1, 1.2)], [-92, -14, J.double(2.1, 6)]] }, base: () => 0 },
  mx8: { W: 520, D: 420, cell: 1, name: 'Hemlock Hollow', laps: 2, sky: 'snow', trees: 640, pine: .9, lush: .45, far: '#56663f', pal: { a: '#6d5b40', b: '#4b6a34', dry: '#6f7f44', t: '#4f3524', hi: '#755639', rock: '#77726a' }, track: { width: 6.8, radius: 24, start: 30,
    points: [[-200, 160, 30], [-20, 160, 40], [70, 105, 36], [200, 150, 34], [208, 10, 34], [110, -20, 28], [60, 30, 24], [-30, 20, 30], [-60, -60, 30], [60, -95, 34], [200, -80, 26], [200, -160, 26], [-40, -165, 40], [-130, -110, 30], [-205, -150, 26], [-205, -30, 34], [-120, 30, 28], [-205, 85, 26]],
    features: [[-130, 160, J.table(3.2, 15)], [-76, 160, J.rollers(3, 1.2)], [118, 120, J.double(2.5, 8)], [206, 100, J.table(3.6, 18)], [-2, -81, J.table(3, 13)], [116, -91, J.triple(2.8)], [140, -161, J.table(3.8, 18)], [84, -162, J.whoops(8, .7, 2.8)], [-205, -104, J.double(2.4, 7)]] },
    base: (x, z) => fbm(x / 120 + 33, z / 120 - 21, 2) * 32 + 12 },
  mx9: { W: 520, D: 420, cell: 1, name: 'Painted Mesa', laps: 2, sky: 'warm', cliff: 1, trees: 70, pine: 0, lush: -.35, far: '#a0694a', dust: [.72, .5, .36], pal: { a: '#b0704a', b: '#a08358', dry: '#b99a64', t: '#8c4c30', hi: '#bb7850', rock: '#9a5638' }, track: { width: 7, radius: 26, start: 40,
    points: [[-205, -155, 30], [60, -160, 40], [130, -95, 30], [205, -140, 28], [208, 30, 34], [140, 60, 26], [205, 110, 26], [190, 165, 26], [20, 150, 34], [-20, 70, 28], [60, 10, 26], [0, -60, 28], [-90, -40, 30], [-90, 90, 30], [-160, 160, 30], [-208, 70, 30]],
    features: [[-120, -157, J.table(4, 20)], [-50, -158, J.double(2.7, 9)], [208, -94, J.table(3.4, 16)], [208, -40, J.rollers(4, 1.3)], [140, 161, J.triple(3)], [84, 156, J.table(3, 12)], [-90, -2, J.table(3, 13)], [-90, 44, J.whoops(7, .68, 2.8)], [-207, 12, J.table(4.2, 20)], [-206, -60, J.double(2.6, 9)]] },
    base: (x, z) => Math.round(fbm(x / 110 - 41, z / 110 + 6, 2) * 3) * 4 + fbm(x / 60 + 3, z / 60, 2) * 9 + 9 },
  mx10: { W: 520, D: 420, cell: 1, name: 'Blackwater Bend', laps: 2, trees: 380, pine: .25, lush: .6, far: '#5d6d40', lake: [-20, 5, 34, 4], dust: [.4, .32, .25], pal: { a: '#5f5138', b: '#58743a', dry: '#77803f', t: '#3f2c20', hi: '#5f4530', rock: '#6d6a60' }, track: { width: 7, radius: 24, start: 30,
    points: [[-120, 165, 40], [90, 150, 60], [205, 90, 50], [205, -30, 30], [120, -20, 28], [90, -95, 28], [200, -110, 26], [180, -168, 24], [40, -160, 40], [-70, -95, 46], [-140, -165, 30], [-208, -110, 30], [-205, 10, 34], [-120, 60, 30], [-205, 130, 30]],
    features: [[-40, 160, J.table(3, 14)], [22, 156, J.double(2.5, 8)], [205, 46, J.rollers(3, 1.2)], [125, -163, J.table(3.4, 16)], [0, -138, J.triple(2.8)], [-208, -74, J.table(3.8, 18)]] },
    base: (x, z) => fbm(x / 110 + 71, z / 110 + 27, 2) * 16 + 7 },
  st3: { W: 440, D: 300, cell: 1, name: 'Fairgrounds Mile', laps: 3, sky: 'warm', trees: 130, pine: .05, lush: .25, far: '#8a8a52', pal: { a: '#8f7748', b: '#7c8d46', dry: '#b0a058', t: '#7c573a', hi: '#aa8460', rock: '#8a8270' }, track: { width: 9, radius: 50, start: 10, points: [[-150, -58, 56], [150, -58, 56], [150, 62, 52], [30, 62, 40], [0, 34, 40], [-30, 62, 40], [-150, 62, 56]], features: [[40, -58, J.table(2, 11)], [110, 62, J.rollers(3, 1)]] }, base: (x, z) => fbm(x / 120 - 30, z / 120 + 9, 2) * 5 + 4 },
  sm3: { W: 480, D: 380, cell: 1, name: 'Hangar Row', laps: 3, trees: 70, pine: 0, lush: -.2, far: '#8a8a70', pal: { a: '#8b8370', b: '#7f8856', dry: '#a39c72', t: '#70563f', hi: '#987a5c', rock: '#8a8478' }, track: { width: 7.4, radius: 26, start: 30, points: [[-185, 120, 30], [20, 120, 34], [70, 60, 28], [150, 120, 30], [188, 30, 34], [110, -10, 22], [188, -60, 24], [180, -128, 28], [-10, -120, 30], [-10, -40, 22], [-80, -40, 22], [-80, -120, 26], [-185, -120, 32]], dirt: [[150, -126, 200]], features: [[96, -124, J.table(2, 7)], [50, -122, J.rollers(3, 1.1)]] },
    props: [['boxx', -60, 70, 8, 3.6], ['boxx', -110, 70, 8, 3.6], ['box', 60, -60, 6, 3.2], ['bus', 40, 10, 5, 3.6], ['box', -140, 0, 6, 3.2], ['boxx', 120, -70, 5, 3.2]], toys: { tires: [[-30, 20], [130, 60]], barrels: [[-50, 20, 8], [50, -90, 8]] }, base: (x, z) => fbm(x / 160 + 12, z / 160 - 40, 2) * 3 + 4 },
  hill4: { ...HILL, name: 'Widow Ridge', sky: 'warm', trees: 120, pine: .4, lush: 0, far: '#857a50', pal: { a: '#94703f', b: '#838245', dry: '#ab9450', t: '#7a4f2e', hi: '#a8784c', rock: '#7d7264' }, track: { width: 10, radius: 30, start: 60, fin: 358, points: [[0, -265, 30], [40, -90, 80], [-40, 60, 80], [0, 240, 30], [165, 240, 30], [165, -265, 30]], features: [[30, -96, J.table(1.5, 6)], [0, -14, J.rollers(3, .9)], [-32, 72, J.table(1.6, 6)]] }, base: (x, z) => 6 + climbUp(z, -140, -30, 76) + climbUp(z, 5, 155, 108) + fbm(x / 50 + 71, z / 50, 3) * 9 },
  hill: { ...HILL, name: 'Goat Ladder', trees: 170, pine: .2, lush: .15, far: '#7f7f52', pal: { a: '#8d7348', b: '#76863f', dry: '#a99550', t: '#6d4a2f', hi: '#97704a', rock: '#857a68' }, track: { width: 10, radius: 30, start: 60, fin: 345, points: [[0, -265, 30], [0, 235, 30], [150, 235, 30], [150, -265, 30]], features: [[0, -70, J.table(1.4, 6)], [0, 10, J.rollers(2, .9)], [0, 80, J.table(1.4, 6)]] }, base: (x, z) => 6 + climbUp(z, -140, 150, 168) + fbm(x / 60 + 5, z / 60, 3) * 9 },
  hill2: { ...HILL, name: 'Slagheap', dusk: 1, cliff: 1, trees: 40, pine: 0, lush: -.6, far: '#5f5048', dust: [.42, .36, .33], pal: { a: '#8a7568', b: '#94805f', dry: '#9a8566', t: '#75604f', hi: '#a08672', rock: '#6a5d56' }, track: { width: 10, radius: 30, start: 60, fin: 352, points: [[0, -265, 30], [-34, -70, 90], [34, 80, 90], [0, 240, 30], [160, 240, 30], [160, -265, 30]], features: [[-26, -80, J.rollers(2, .9)], [0, 6, J.table(1.6, 5)], [28, 70, J.rollers(3, .9)]] }, base: (x, z) => 6 + climbUp(z, -140, 150, 182) + fbm(x / 45 - 5, z / 45, 3) * 10 },
  hill3: { ...HILL, name: 'Icebox Face', snow: true, trees: 200, pine: 1, lush: -3, far: '#d5dde4', dust: [.9, .93, .97], pal: { a: '#e9eef3', b: '#d5dee6', dry: '#e9eef3', t: '#8f8378', hi: '#cfcac4', rock: '#7b7d82' }, track: { width: 10, radius: 30, start: 60, fin: 345, points: [[0, -265, 30], [0, 235, 30], [150, 235, 30], [150, -265, 30]], features: [[0, -84, J.rollers(2, .9)], [0, 74, J.table(1.5, 6)]] }, base: (x, z) => 6 + climbUp(z, -140, -50, 50) + climbUp(z, -25, 65, 64) + climbUp(z, 90, 155, 42) + fbm(x / 60 + 31, z / 60, 3) * 8 }, // three steep faces with a breather between them
});
for (const [id, name, terrain, P] of [['way3', 'Dune Dash', 'free3', WAY3], ['way4', 'Frostjaw Traverse', 'free4', WAY4], ['way5', 'Buckthorn Scramble', 'free5', WAY5], ['way6', 'Coyote Run', 'free', WAY6]]) VENUES[id] = { W: 1000, D: 1000, cell: 2, name, laps: 1, big: true, gates: 14, track: { open: true, width: 9, radius: 45, start: 30, points: P, features: legs(P) }, base: null };

VENUES.free.big = true; for (const [a, b] of [['way', 'free'], ['way2', 'free2'], ['way3', 'free3'], ['way4', 'free4'], ['way5', 'free5'], ['way6', 'free']]) for (const k in VENUES[b]) if (!['name', 'mounds', 'spawn', 'lake'].includes(k)) VENUES[a][k] ??= VENUES[b][k];

/* ---------- height grid ---------- */
function buildGrid(id) {
  const V = VENUES[id], { W, D, cell } = V, nx = Math.round(W / cell) + 1, nz = Math.round(D / cell) + 1, H = new Float32Array(nx * nz), M = new Float32Array(nx * nz), L = new Float32Array(nx * nz).fill(99);
  let SS = null; const T = V.track ? makeTrack(V.track) : null, x0 = -W / 2, z0 = -D / 2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * cell, z = z0 + j * cell; let h = V.base(x, z);
    if (!V.arena) { const e = Math.min(x - x0, W / 2 - x, z - z0, D / 2 - z); h = Math.max(h, -3) * smooth(0, 50, e) + fbm(x / 7, z / 7, 2) * .22; }
    H[j * nx + i] = h;
  }
  if (T) {
    const w = T.w, R = w + 12, near = new Float32Array(nx * nz).fill(1e9), S = SS = new Float32Array(nx * nz);
    let b = T.x.map((x, i) => V.arena ? 0 : V.base(x, T.z[i]));
    for (let k = 0; k < 3; k++) b = b.map((_, i) => { let s = 0; for (let j = -12; j <= 12; j++) s += b[(i + j + T.N) % T.N]; return s / 25; });
    T.base = b;
    for (let q = 0; q < T.N; q++) {
      const px = T.x[q], pz = T.z[q], i0 = Math.max(0, Math.floor((px - R - x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((px + R - x0) / cell)), j0 = Math.max(0, Math.floor((pz - R - z0) / cell)), j1 = Math.min(nz - 1, Math.ceil((pz + R - z0) / cell)), sy = Math.sin(T.yaw[q]), cy = Math.cos(T.yaw[q]);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = x0 + i * cell - px, dz = z0 + j * cell - pz, d = dx * dx + dz * dz, id = j * nx + i;
        if (d < near[id]) { near[id] = d; S[id] = q + clamp(dx * sy + dz * cy, -1, 1); L[id] = Math.sign(dx * cy - dz * sy || 1) * Math.sqrt(d); }
      }
    }
    for (let id = 0; id < H.length; id++) if (near[id] < R * R) {
      const s = (S[id] + T.N) % T.N, q = Math.floor(s), f = s - q, l = L[id], al = Math.abs(l), q2 = (q + 1) % T.N;
      const k = lerp(T.curv[q], T.curv[q2], f), pv = T.pave ? T.pave[q] : 0, on = smooth(w + 9, w + .5, al);
      let y = lerp(b[q], b[q2], f) + T.feat(s) * smooth(w + 2.6, w - .4, al);
      const bend = smooth(.018, .05, Math.abs(k)), o = -Math.sign(k) * l; // outside of the corner
      if (o > 0) y += (1 - pv) * bend * 2.3 * Math.pow(smooth(.5, w + 1, o), 1.5) * smooth(w + 6.5, w + 1.5, o);
      y += Math.sin(l * 3.1 + noise(s / 14, 3) * 3) * .035 * on * (1 - pv);
      H[id] = lerp(H[id], y, on); M[id] = smooth(w + 1.6, w - .6, al) + pv * smooth(w + .5, w, al); // over 1 means pavement
    }
  }
  const K = V.yard ? new Float32Array(nx * nz) : null;
  const roads = (V.roads || []).map(def => { // haul roads: long smooth grades cut through the benches
    const R = makeTrack(def), w = R.w, Q = w + 13, near = new Float32Array(nx * nz).fill(1e9), S = new Float32Array(nx * nz); let b = R.x.map((x, i) => H[clamp(Math.round((R.z[i] - z0) / cell), 0, nz - 1) * nx + clamp(Math.round((x - x0) / cell), 0, nx - 1)]);
    for (let k = 0; k < 4; k++) { const n = R.N, W2 = 26; let s = 0; const o = new Array(n); for (let j = -W2; j <= W2; j++) s += b[(j + n) % n]; for (let i = 0; i < n; i++) { o[i] = s / (W2 * 2 + 1); s += b[(i + W2 + 1) % n] - b[(i - W2 + n) % n]; } b = o; }
    for (let q = 0; q < R.N; q++) for (let j = Math.max(0, Math.floor((R.z[q] - Q - z0) / cell)); j <= Math.min(nz - 1, (R.z[q] + Q - z0) / cell); j++) for (let i = Math.max(0, Math.floor((R.x[q] - Q - x0) / cell)); i <= Math.min(nx - 1, (R.x[q] + Q - x0) / cell); i++) { const dx = x0 + i * cell - R.x[q], dz = z0 + j * cell - R.z[q], d = dx * dx + dz * dz, id = j * nx + i; if (d < near[id]) { near[id] = d; S[id] = b[q]; } }
    for (let id = 0; id < H.length; id++) if (near[id] < Q * Q) { const d = Math.sqrt(near[id]); H[id] = lerp(H[id], S[id], smooth(w + 12, w + 1, d)); M[id] = Math.max(M[id], smooth(w + 1.5, w - 1, d)); }
    return R;
  });
  for (const [mx, mz, yaw, segs, w, deck, edge = 2.6] of V.mounds || []) {
    const len = segs.reduce((a, s) => a + s[0], 0), sy = Math.sin(yaw), cy = Math.cos(yaw), R = len + w + 12;
    const gi = (x, z) => H[clamp(Math.round((z - z0) / cell), 0, nz - 1) * nx + clamp(Math.round((x - x0) / cell), 0, nx - 1)], ha = gi(mx, mz), hb = gi(mx + sy * len, mz + cy * len);
    for (let j = Math.max(0, Math.floor((mz - R - z0) / cell)); j < Math.min(nz, (mz + R - z0) / cell); j++) for (let i = Math.max(0, Math.floor((mx - R - x0) / cell)); i < Math.min(nx, (mx + R - x0) / cell); i++) {
      const dx = x0 + i * cell - mx, dz = z0 + j * cell - mz, u = dx * sy + dz * cy, l = Math.abs(dx * cy - dz * sy), id = j * nx + i;
      const p = prof(segs, u) * (deck ? smooth(w + edge, w, l) : smooth(w + 4, w * .8, l)), flat = V.arena ? 0 : smooth(w + 12, w, l) * smooth(-14, -2, u) * smooth(len + 14, len + 2, u);
      H[id] = lerp(H[id], lerp(ha, hb, clamp(u / len, 0, 1)), flat) + p; if (deck) { if (p > .03) K[id] = 1; } else M[id] = Math.max(M[id], smooth(w + 1, w - 1, l) * smooth(-10, 0, u) * smooth(len + 10, len, u));
    }
  }
  if (V.hill) { const [hx, hz, R, fl, h] = V.hill; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { // a mound you can hit from any side
    const dx = Math.abs(x0 + i * cell - hx), dz = Math.abs(z0 + j * cell - hz), d = Math.pow(dx ** 4 + dz ** 4, .25), t = clamp((R - d) / (R - fl), 0, 1); if (t > 0) { H[j * nx + i] += h * Math.pow(t, 1.5); M[j * nx + i] = Math.max(M[j * nx + i], smooth(0, .1, t)); } } }
  const water = [];
  if (V.bowl) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { // walls round the outside, sunk bowls and pools
    const x = x0 + i * cell, z = z0 + j * cell, id = j * nx + i, t = clamp(17.3 - inside(V, x, z), 0, 8.3); if (t > 0) { H[id] = 9 - Math.sqrt(81 - t * t); K[id] = 1; }
    for (const [px, pz, R, d] of V.pits) { const q = R - Math.hypot(x - px, z - pz); if (q > -2.5) { K[id] = 1; if (q > 0) { H[id] = -d * (q >= 7.5 ? 1 : 1 - qc(1 - q / 7.5)); } } }
    for (const p of V.pools) if (p.hw) { const q = Math.min(p.hw - Math.abs(x - p.x), p.hl - Math.abs(z - p.z)); if (q > -.5) K[id] = 1; if (q > 0) H[id] = -p.d * smooth(0, 4.5, q); }
  }
  if (V.pools) water.push(...V.pools);
  if (V.lake) { const [lx, lz, R, d] = V.lake, b = H[Math.round((lz - z0) / cell) * nx + Math.round((lx - x0) / cell)]; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = Math.hypot(x0 + i * cell - lx, z0 + j * cell - lz); if (q < R + 22) { const id = j * nx + i; H[id] = lerp(H[id], b, smooth(R + 22, R + 3, q)) - d * smooth(R, R - 12, q); M[id] = Math.max(M[id], .01); } } water.push({ x: lx, z: lz, R: R - 1, y: b - .5 }); }
  const at = (x, z) => {
    const fx = clamp((x - x0) / cell, 0, nx - 1.001), fz = clamp((z - z0) / cell, 0, nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i;
    const a = H[k], b = H[k + 1], c = H[k + nx], d = H[k + nx + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  return { id, V, W, D, cell, nx, nz, x0, z0, H, M, L, K, S: SS, T, water: water.length ? water : null, roads: roads.length ? roads : null, at };
}
// a long run-in, a lip, and ten very large pins
VENUES.bowl = { W: 260, D: 460, cell: 1, name: 'Gutterball Gulch', trees: 90, pine: .2, lush: -2, big: false, far: '#7f8a52', spawn: [0, -178, 0], pal: { a: '#8a7244', b: '#6f8a40', dry: '#a99a52', t: '#6b4a30', hi: '#9a7452', rock: '#8a8270' }, mounds: [[0, -8, 0, J.table(2.6, 8), 9]], clear: 60, clearX: 24, base: (x, z) => { const s = Math.abs(x); return 4 + smooth(-40, -170, z) * 27 + smooth(11, 34, s) * 9 + smooth(130, 190, z) * 16 + (fbm(x / 60 + 20, z / 60, 2) * 3 + .5) * smooth(14, 40, s); } };
