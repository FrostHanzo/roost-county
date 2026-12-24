// Roost County: smooth-bodied machines and riders. Shapes are lofted through cross-sections.
const sp2 = (v, n) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n);
// section: [x, y, z, half width, half height, squareness]; the path runs through the centres
function loft(secs, seg = 20, sub = 5) {
  const N = secs.length, pts = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < sub + (i === N - 2 ? 1 : 0); k++) { const s = j => secs[clamp(j, 0, N - 1)], t = k / sub; pts.push([0, 1, 2, 3, 4, 5].map(q => { const f = j => s(j)[q] ?? 2; const v = cr(f(i - 1), f(i), f(i + 1), f(i + 2), t); return q > 2 ? Math.max(v, .001) : v; })); }
  const P = [], ix = [], M = pts.length, X = V3(1, 0, 0), t = V3(), u = V3();
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(M - 1, i + 1)]; t.set(0, b[1] - a[1], b[2] - a[2]).normalize(); u.crossVectors(t, X).normalize(); for (let k = 0; k < seg; k++) { const A = k / seg * 6.28319, c = sp2(Math.cos(A), p[5]) * p[3], s = sp2(Math.sin(A), p[5]) * p[4]; P.push(p[0] + c, p[1] + u.y * s, p[2] + u.z * s); } });
  for (let i = 0; i < M - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg; ix.push(a, b, c, b, d, c); }
  for (const [i, f] of [[0, 1], [M - 1, 0]]) { const c = P.length / 3; P.push(...pts[i].slice(0, 3)); for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; f ? ix.push(c, b, a) : ix.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const tube = (pts, r, seg = 24, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), seg, r, rs);
const cyl = (a, b, r, r2 = r, seg = 14) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); return new THREE.CylinderGeometry(r2, r, d.length(), seg).applyQuaternion(q).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
const bx = (w, h, d, x, y, z, rx = 0, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z);
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, s = 20) => new THREE.SphereGeometry(r, s, s * .7 | 0).scale(sx, sy, sz).translate(x, y, z);
const latheX = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg).rotateZ(Math.PI / 2);
// finishes: [gloss roughness, metal, cloth]
const PL = [.24, 0, 0], RB = [.92, 0, 0], AL = [.34, .92, 0], ST = [.2, 1, 0], BK = [.5, .25, 0], CL = [.86, 0, 1], LE = [.55, 0, .35], AN = [.28, .85, 0], LN = [.05, .9, 0], MT = [.7, .3, 0];
const bakedCache = {};
function bakeGeo(parts) {
  const P = [], N = [], C = [], G = [], c = new THREE.Color();
  for (const [g0, color, f] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; if (typeof color !== 'function') c.set(color); for (let i = 0; i < p.count; i++) { if (typeof color === 'function') c.set(color(p.getX(i), p.getY(i), p.getZ(i))); P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); G.push(...f); } }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C], ['aG', G]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
const part = (key, f) => { const m = new THREE.Mesh(bakedCache[key] ||= bakeGeo(f()), gearMat()); m.castShadow = m.receiveShadow = true; return m; };
const both = (f, ...r) => [[f(1), ...r], [f(-1), ...r]];

function wheel(R, w, bike, front) {
  if (!bike) return fatWheel(R, w, front);
  return part(['w', R, w, front].join(), () => {
    const p = [], rr0 = bike ? R - w * .92 : R * .56, prof = []; for (let i = 0; i <= 14; i++) { const a = -2.5 + i / 14 * 5; prof.push([(R - w * .52) + Math.cos(a) * w * .5, Math.sin(a) * w * .52]); } p.push([latheX(prof, 56), '#17181a', RB]);
    const n = bike ? 38 : 26; for (let i = 0; i < n; i++) { const a = i / n * 6.28319, o = i % 2, put = (x, r, sx, sy, sz, tilt) => p.push([new THREE.BoxGeometry(sx, sy, sz).rotateZ(tilt).translate(x, r, 0).rotateX(a), '#1d1e20', RB]); if (o) put(0, R - .004, w * .34, .03, .024, 0); else for (const s of [-1, 1]) put(s * w * .24, R - .01, w * .2, .03, .026, -s * .3); for (const s of [-1, 1]) put(s * w * .43, R - w * .2, w * .15, .036, .026, -s * .95); }
    if (bike) {
      p.push([latheX([[rr0 - .012, -w * .27], [rr0 + .012, -w * .3], [rr0 + .02, -w * .26], [rr0 - .002, 0], [rr0 + .02, w * .26], [rr0 + .012, w * .3], [rr0 - .012, w * .27], [rr0 - .02, 0], [rr0 - .012, -w * .27]], 56), '#16181a', [.3, .6, 0]], [cyl([-.06, 0, 0], [.06, 0, 0], .028), '#a33a22', AN], [cyl([-.05, 0, 0], [-.042, 0, 0], .046), '#a33a22', AN], [cyl([.042, 0, 0], [.05, 0, 0], .046), '#a33a22', AN]);
      for (let i = 0; i < 32; i++) { const a = i / 32 * 6.28319, s = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? .5 : -.5); p.push([cyl([s * .045, Math.cos(a) * .042, Math.sin(a) * .042], [0, Math.cos(b) * rr0, Math.sin(b) * rr0], .0022, .0022, 4), '#c8ccd0', ST]); }
      const dr = front ? .13 : .11; p.push([new THREE.RingGeometry(dr * .68, dr, 36).rotateY(Math.PI / 2).translate(.062, 0, 0), '#9a9fa3', ST], [new THREE.RingGeometry(dr * .68, dr, 36).rotateY(-Math.PI / 2).translate(.058, 0, 0), '#9a9fa3', ST]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; p.push([cyl([.06, Math.cos(a) * .04, Math.sin(a) * .04], [.06, Math.cos(a + .35) * dr * .72, Math.sin(a + .35) * dr * .72], .005, .005, 5), '#9a9fa3', ST]); }
      if (!front) { p.push([new THREE.RingGeometry(.075, .105, 40).rotateY(-Math.PI / 2).translate(-.06, 0, 0), '#b8902f', AN]); for (let i = 0; i < 40; i++) p.push([bx(.006, .012, .008, 0, .108, 0).rotateX(i / 40 * 6.283).translate(-.06, 0, 0), '#b8902f', AN]); }
    } else { p.push([latheX([[rr0 + .02, -w * .42], [rr0 - .02, -w * .3], [rr0 - .04, w * .1], [.05, w * .16], [.03, w * .24]], 40), '#b9bec0', AL], [latheX([[.03, w * .24], [.05, w * .16], [rr0 - .04, w * .1], [rr0 - .02, w * .36], [rr0 + .02, w * .42]].reverse(), 40), '#8f9598', AL], [cyl([-w * .3, 0, 0], [w * .3, 0, 0], .045), '#2a2e31', BK]); for (let i = 0; i < 4; i++) p.push([ball(.012, w * .26, Math.cos(i * 1.57) * .06, Math.sin(i * 1.57) * .06, 1, 1, 1, 8), '#d5d8da', ST]); }
    return p;
  });
}
const numTex = {}; const plateMat = (n, bg, fg) => numTex[n + bg] ||= new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, g => { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.fillStyle = fg; g.font = 'italic 800 104px "Saira Extra Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 62, 70, 112); }), roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 });
function numbers(list, n, bg = '#eee8da', fg = '#14181b') { const g = new THREE.Group(); for (const [w, h, x, y, z, rx, ry, rz = 0] of list) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plateMat(n, bg, fg)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); g.add(m); } return g; }

function buildMachine(kind, color, trim, num = 27) {
  const S = MACHINES[kind], g = new THREE.Group(), body = new THREE.Group(), steer = new THREE.Group(), wheels = [], dk = '#1a1d1f', al = '#b3b8ba', key = kind + color + trim; g.add(body); body.add(steer);
  const coil = (a, b, r, n) => { const A = V3(...a), B = V3(...b), t = B.clone().sub(A).normalize(), u = V3(1, 0, 0), v = V3().crossVectors(t, u), q = []; for (let i = 0; i <= n * 10; i++) { const k = i / (n * 10), w = i / 10 * 6.283; q.push(A.clone().lerp(B, k).addScaledVector(u, Math.cos(w) * r).addScaledVector(v, Math.sin(w) * r).toArray()); } return tube(q, .007, n * 14, 6); };
  if (S.cage) cageBody(kind, color, trim, num, { g, body, steer, wheels }, coil);
  else if (!S.quad) {
    body.add(sculpt('bike', 'B', color, trim, num)); body.add(part('Bx' + key, () => { const ch = []; for (let i = 0; i < 26; i++) { const t = i / 25; for (const [y0, y1] of [[.51, .452], [.40, .236]]) ch.push([bx(.011, .013, .017, -.085 + .012 * t, lerp(y0, y1, t), lerp(-.06, -.71, t)), i % 2 ? '#6a6258' : '#3d3832', ST]); }
      return [...ch, [tube([[.028, .775, .27], [.075, .72, .375], [.135, .60, .375], [.165, .50, .25], [.172, .53, .05], [.160, .655, -.14], [.150, .752, -.31]], .0235, 64, 14), '#8d7458', ST], [tube([[.075, .72, .375], [.12, .63, .385], [.14, .585, .372]], .0275, 14, 14), '#a9aeb1', ST],
        [cyl([0, .77, -.12], [0, .42, -.255], .019), '#d8dbdc', ST], [cyl([0, .80, -.105], [0, .67, -.155], .034), dk, AN], [coil([0, .74, -.128], [0, .475, -.234], .043, 7), trim, PL], [cyl([.045, .80, -.10], [.045, .68, -.13], .02), '#b98b2f', AN], [tube([[-.15, .5, .06], [-.19, .47, .14], [-.2, .47, .22]], .008), '#9ba1a4', AL], [cyl([-.215, .47, .22], [-.175, .47, .22], .011), '#9ba1a4', AL], [tube([[.14, .47, -.02], [.165, .52, -.06], [.17, .60, -.10]], .009, 18), '#9ba1a4', AL], [tube([[-.05, .93, .36], [-.085, .80, .30], [-.10, .62, .16], [-.10, .53, .02]], .0045, 24, 6), '#0d0e0f', RB]]; }));
    steer.position.set(0, .95, .42);
    steer.add(sculpt('bike', 'S', color, trim, num)); steer.add(part('Sx' + key, () => [...both(s => cyl([s * .1, .125, -.052], [s * .1, -.30, .145], .0285, .0285, 22), '#b98b2f', AN), ...both(s => cyl([s * .1, -.29, .14], [s * .1, -.56, .29], .0235, .0235, 22), '#dfe2e4', ST), ...both(s => cyl([s * .1, .118, -.05], [s * .1, .135, -.057], .022, .022, 18), '#a33a22', AN), [cyl([-.125, -.60, .31], [.125, -.60, .31], .011), '#c9cdcf', ST],
      [tube([[-.4, .17, -.09], [-.26, .175, -.05], [-.14, .14, -.03], [0, .135, -.022], [.14, .14, -.03], [.26, .175, -.05], [.4, .17, -.09]], .0135, 60, 14), '#2c3033', AN], ...both(s => cyl([s * .398, .17, -.0895], [s * .275, .175, -.055], .0195, .0195, 20), '#1c1e20', RB), ...Array.from({ length: 11 }, (_, i) => both(s => cyl([s * (.285 + i * .0105), .1747 - i * .0004, -.0578 - i * .0029], [s * (.2885 + i * .0105), .1746 - i * .0004, -.0588 - i * .0029], .0212, .0212, 16), '#141618', RB)).flat(), ...both(s => cyl([s * .274, .175, -.054], [s * .268, .175, -.052], .029, .029, 20), '#1c1e20', RB), ...both(s => cyl([s * .406, .17, -.092], [s * .396, .17, -.089], .0225, .0225, 18), trim, PL),
      [loft([[-.115, .160, -.024, .001, .02, 3], [-.112, .160, -.024, .030, .030, 3.4], [0, .160, -.022, .033, .032, 3.4], [.112, .160, -.024, .030, .030, 3.4], [.115, .160, -.024, .001, .02, 3]].map(q => q), 18, 3), dk, LE], ...both(s => tube([[s * .245, .172, -.028], [s * .275, .168, .008], [s * .34, .158, .006], [s * .392, .150, -.012]], .0055, 22, 8), '#c2c7ca', AL), ...both(s => ball(.0085, s * .394, .150, -.012, 1, 1, 1, 10), '#c2c7ca', AL), ...both(s => bx(.034, .022, .024, s * .245, .178, -.040), '#17191b', BK), [cyl([.205, .195, -.044], [.235, .195, -.046], .017, .017, 16), '#26292c', BK], [cyl([.258, .176, -.05], [.272, .176, -.054], .025, .025, 18), '#17191b', BK],
      [tube([[.225, .185, -.03], [.16, .06, .10], [.125, -.18, .175], [.112, -.40, .30], [.09, -.49, .36]], .0045, 36, 8), '#0d0e0f', RB], [tube([[-.245, .18, -.03], [-.15, .13, .055], [-.05, .02, .06], [-.04, -.05, -.04]], .004, 26, 6), '#0d0e0f', RB], [tube([[.25, .18, -.045], [.15, .13, .06], [.04, .03, .055], [.03, -.04, -.05]], .004, 26, 6), '#0d0e0f', RB]]));
    const fw = wheel(.35, .1, true, true), rw = wheel(.34, .13, true, false); fw.position.set(0, .35, .73); rw.position.set(0, .34, -.72); g.add(fw, rw); wheels.push([fw, .35, 1, 0], [rw, .34, 0, 0]);
  } else {
    body.add(sculpt('quad', 'B', color, trim, num)); body.add(part('Bx' + key, () => { return [
      ...both(s => tube([[s * .15, .33, .66], [s * .16, .32, .3], [s * .16, .33, -.3], [s * .13, .4, -.56], [s * .12, .7, -.6]], .018, 40), al, AL), ...both(s => tube([[s * .12, .36, .72], [s * .13, .62, .6], [s * .11, .76, .3], [s * .1, .76, -.2], [s * .12, .72, -.6]], .018, 40), al, AL),
      [tube([[.04, .66, .22], [.14, .6, .3], [.19, .55, .1], [.17, .66, -.25], [.17, .72, -.45]], .025, 40), '#a08a6c', ST], [loft([[.17, .71, -.42, .03, .03], [.17, .73, -.48, .055, .062, 3], [.17, .77, -.84, .055, .062, 3], [.17, .775, -.9, .03, .03]]), '#c3c8ca', ST],
      ...both(s => cyl([s * .47, .34, .27], [s * .47, .34, -.25], .014), al, AL), ...both(s => cyl([s * .28, .38, .02], [s * .42, .38, .02], .016), '#a5abad', AL),
      [tube([[-.24, .3, .74], [-.25, .46, .92], [-.14, .62, .94], [.14, .62, .94], [.25, .46, .92], [.24, .3, .74]], .017, 50), al, AL], [tube([[-.24, .46, .93], [0, .46, .97], [.24, .46, .93]], .014, 20), al, AL], 
      ...[1, -1].flatMap(s => [[tube([[s * .14, .36, .5], [s * .42, .28, .64], [s * .15, .34, .72]], .014, 20), color, PL], [cyl([s * .13, .52, .56], [s * .43, .4, .64], .012), color, PL], [cyl([s * .15, .74, .54], [s * .4, .34, .63], .014), '#d4d8da', ST], [coil([s * .17, .71, .54], [s * .35, .42, .62], .034, 6), trim, PL], [ball(.05, s * .43, .29, .64), al, AL]]),
      [tube([[-.14, .4, -.1], [-.08, .33, -.45], [0, .3, -.62], [.08, .33, -.45], [.14, .4, -.1]], .032, 40), al, AL], [cyl([-.48, .29, -.62], [.48, .29, -.62], .024), '#9ba1a4', ST], [coil([0, .7, -.24], [0, .38, -.4], .045, 6), trim, PL], [tube([[-.18, .74, -.7], [-.2, .74, -.98], [.2, .74, -.98], [.18, .74, -.7]], .015, 30), al, AL]]; }));
    steer.position.set(0, .86, .36);
    steer.add(part('S' + key, () => [[cyl([0, -.3, .12], [0, .14, 0], .018), '#33383b', AN], [tube([[-.4, .2, -.06], [-.24, .2, -.02], [-.1, .13, .01], [.1, .13, .01], [.24, .2, -.02], [.4, .2, -.06]], .013, 40), '#33383b', AN], ...both(s => cyl([s * .4, .2, -.06], [s * .275, .2, -.03], .02), '#26282a', RB), [cyl([-.1, .16, .01], [.1, .16, .01], .034), trim, LE], ...both(s => tube([[s * .25, .2, .01], [s * .3, .2, .05], [s * .4, .18, .03]], .006, 14, 6), '#a7adb0', AL), [bx(.09, .02, .06, 0, .19, .03, .3), '#222', BK]]));
    for (const s of [-1, 1]) { const f = wheel(.28, .2, false, true), b = wheel(.29, .28, false, false); f.position.set(s * .55, .28, .64); b.position.set(s * .52, .29, -.62); g.add(f, b); wheels.push([f, .28, 1, s], [b, .29, 0, s]); }
  }
  if (S.sc) { const hull = new THREE.Group(); hull.scale.setScalar(S.sc); hull.add(...body.children); body.add(hull); for (const w of wheels) { w[0].scale.setScalar(S.sc); w[0].position.multiplyScalar(S.sc); w[1] *= S.sc; } }
  g.rotation.order = 'YXZ'; return { g, body, steer, wheels };
}

const dkc = '#1a1d1f';
