// Roost County: sculpted machine bodies. The fine detail lives in pictures wrapped round light shapes.
const shapes = {}; function shape(name, grp) {
  return shapes[name + grp] ||= (() => { const S = SCAN[name][grp], raw = (k, T) => { const b = atob(S[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(raw('p', Int16Array), v => v / 8000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(raw('n', Int8Array), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(raw('u', Uint16Array), 2, true)); g.setIndex(new THREE.BufferAttribute(raw('i', Uint16Array), 1)); return g; })();
}
// race numbers: [middle along the machine, height, size, how far out], then the same for the front plate or roof
const NUMS = { bikeB: [-.235, .812, .135, .1], bikeS: [0, .035, .135, 9], quadB: [-.09, .775, .115, .1], buggyB: [-.10, .735, .165, .4], truckB: [.05, 1.69, .40, .8] };
function panelMat(name, grp, color, trim, num) {
  const N = NUMS[name + grp], onPaint = name === 'truck' || name === 'buggy', m = new THREE.MeshStandardMaterial({ map: pic(name, { srgb: true, wrap: 0 }), normalMap: pic(name + 'n', { wrap: 0 }), roughness: 1, metalness: 1, envMapIntensity: 1.1 }), U = { c1: { value: new THREE.Color(color) }, c2: { value: new THREE.Color(trim) }, tK: { value: pic(name + 'm', { wrap: 0 }) }, tM: { value: soil('loam') }, tNo: { value: onPaint ? backTex(num, '#f3efe4', '#14181b') : backTex(num, '#14181b', '#eee9dc') }, nB: { value: new THREE.Vector4(...N) } }, tall = { bike: .95, quad: .95, buggy: 1, truck: 2.3 }[name];
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;varying vec3 vBN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vBN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;varying vec3 vBN;uniform vec3 c1,c2;uniform vec4 nB;uniform sampler2D tK,tM,tNo;float kr,kao,kd,kme;')
      .replace('#include <map_fragment>', `vec4 kt=texture2D(map,vMapUv);vec3 km=texture2D(tK,vMapUv).rgb;vec4 kn=texture2D(normalMap,vNormalMapUv);kao=kn.b;kme=step(.495,km.b);kr=mix(km.b*2.08,km.b*2.-1.,kme);diffuseColor.rgb=kt.rgb+c1*km.r+c2*km.g;
        ${grp === 'S' ? 'vec2 nu=(vB.xy-nB.xy)/nB.z+.5;float no=step(.35,vBN.z);' : 'float sx=sign(vB.x);vec2 nu=vec2(-(vB.z-nB.x)*sx,vB.y-nB.y)/nB.z+.5;float no=step(nB.w,abs(vB.x))*step(.5,vBN.x*sx);'}if(no>.5&&nu.x>0.&&nu.y>0.&&nu.x<1.&&nu.y<1.){vec4 q=texture2D(tNo,nu);diffuseColor.rgb=mix(diffuseColor.rgb,q.rgb,q.a);}
        vec2 mq=vec2(vB.z+vB.x*.5,vB.y+vB.x*.3);vec3 dt=texture2D(tM,mq*${name === 'truck' ? '.75' : '1.7'}).rgb*4.,dl=texture2D(tM,mq*${name === 'truck' ? '.21' : '.52'}+.3).rgb*4.;float low=1.-smoothstep(${(tall * .3).toFixed(2)},${tall.toFixed(2)},vB.y${grp === 'S' ? '+.95' : ''}),up=smoothstep(.5,1.,vBN.y);
        kd=clamp((dl.g-.8)*.22+low*(.16+.55*smoothstep(.75,1.5,dt.g*.6+dl.g*.4+low*.25))+up*.08+(1.-kao)*.35,0.,.85);vec3 sd=vec3(.25,.155,.088)*mix(vec3(1.),dt,.75);diffuseColor.rgb=mix(diffuseColor.rgb,sd,kd*mix(1.,.35,step(kr,.09)));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(kr+(dt.r-1.)*.03,.92,kd),.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kme*(1.-kd);')
      .replace('#include <normal_fragment_maps>', 'vec2 kx=kn.xy*2.-1.;normal=normalize(tbn*vec3(kx,sqrt(max(.05,1.-dot(kx,kx)))));')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=kao*kao;reflectedLight.indirectSpecular*=mix(1.,kao*kao,.9);reflectedLight.directDiffuse*=mix(1.,kao,.5);reflectedLight.directSpecular*=kao;'); };
  m.customProgramCacheKey = () => 'panel' + name + grp; return m;
}
function sculpt(name, grp, color, trim, num) { const m = new THREE.Mesh(shape(name, grp), panelMat(name, grp, color, trim, num)); m.castShadow = m.receiveShadow = true; return m; }
// wide tires: a rounded carcass, tall lugs in a chevron, ribbed walls, and a bolted rim
function fatWheel(R, w, front) {
  return part(['fat', R, w, front].join(), () => {
    const big = R > .6, p = [], lug = R * (big ? .085 : .075), rc = R - lug, rim = R * (big ? .47 : .52), T = '#1b1c1e', prof = [[rim, -w * .40], [rim + (rc - rim) * .22, -w * .485], [rim + (rc - rim) * .55, -w * .515], [rc - w * .085, -w * .475], [rc - w * .02, -w * .36], [rc, -w * .15], [rc, w * .15], [rc - w * .02, w * .36], [rc - w * .085, w * .475], [rim + (rc - rim) * .55, w * .515], [rim + (rc - rim) * .22, w * .485], [rim, w * .40]];
    p.push([latheX(new THREE.SplineCurve(prof.map(q => new THREE.Vector2(...q))).getPoints(34).map(q => [q.x, q.y]), 72), T, RB]);
    const n = big ? 22 : front ? 18 : 20, step = 6.28319 / n, L = R * step; for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const a = (i + (s > 0 ? .5 : 0)) * step, turn = s * (front ? .28 : .52), put = (x, r, sx, sy, sz, yaw, roll) => { const g = new THREE.BoxGeometry(sx, sy, sz, 1, 1, 1), q = g.attributes.position; for (let k = 0; k < q.count; k++) if (q.getY(k) > 0) q.setXYZ(k, q.getX(k) * .86, q.getY(k), q.getZ(k) * .72); p.push([g.rotateY(yaw).rotateZ(roll).translate(x, r, 0).rotateX(a), '#202124', RB]); };
      put(s * w * .175, rc + lug * .42, w * .33, lug * 1.25, L * .40, turn, 0); put(s * w * .40, rc + lug * .05, w * .23, lug * 1.35, L * .44, turn * .6, -s * .42); put(s * w * .492, rc - w * .12 - lug * .6, lug * .55, w * .16, L * .40, 0, s * .1);
    }
    for (let i = 0; i < 36; i++) for (const s of [-1, 1]) p.push([new THREE.BoxGeometry(.004, (rc - rim) * .16, .008).translate(s * w * .512, rim + (rc - rim) * .42, 0).rotateX(i / 36 * 6.28319), T, RB]);
    // rim barrel, clamp ring with bolts, dished centre with windows, hub
    const al = '#a9aeb1', dk = '#23272a', o = w * .40; p.push([latheX([[rim + .004, -o], [rim - R * .05, -o * .9], [rim - R * .075, 0], [rim - R * .05, o * .9], [rim + .004, o]], 48), dk, [.45, .5, 0]]);
    for (const s of [-1, 1]) { p.push([new THREE.TorusGeometry(rim - R * .008, R * .028, 10, 56).rotateY(Math.PI / 2).translate(s * (o + .002), 0, 0), al, AL]); for (let i = 0; i < 16; i++) p.push([new THREE.CylinderGeometry(R * .014, R * .014, R * .022, 6).rotateZ(Math.PI / 2).translate(s * (o + R * .024), rim - R * .008, 0).rotateX(i / 16 * 6.28319), '#d5d8da', ST]); }
    for (const s of [-1, 1]) { const r1 = rim - R * .045, e = o * .52, nw = big ? 8 : 6, sh = big ? .15 : .19; p.push([latheX(s > 0 ? [[r1, e - R * .05], [r1, e], [r1 * .93, e + R * .012], [r1 * .55, e - R * .012], [r1 * .42, e + R * .03], [.001, e + R * .034]] : [[.001, -e - R * .034], [r1 * .42, -e - R * .03], [r1 * .55, -e + R * .012], [r1 * .93, -e - R * .012], [r1, -e], [r1, -e + R * .05]], 56), al, AL]);
      for (let i = 0; i < nw; i++) p.push([new THREE.CylinderGeometry(rim * sh, rim * sh, R * .03, 28).rotateZ(Math.PI / 2).translate(s * (e - R * .010), rim * .70, 0).rotateX(i / nw * 6.28319), '#0a0b0c', RB], [new THREE.TorusGeometry(rim * sh, R * .007, 6, 28).rotateY(Math.PI / 2).translate(s * (e + R * .004), rim * .70, 0).rotateX(i / nw * 6.28319), al, AL]); for (let i = 0; i < 5; i++) p.push([new THREE.CylinderGeometry(R * .024, R * .024, R * .05, 6).rotateZ(Math.PI / 2).translate(s * (o * .52 + R * .035), rim * .27, 0).rotateX(i / 5 * 6.28319 + .3), '#d5d8da', ST]); p.push([cyl([s * o * .4, 0, 0], [s * (o * .52 + R * .085), 0, 0], R * .085, R * .07, 24), dk, AN]); }
    return p;
  });
}
