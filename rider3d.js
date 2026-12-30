// Roost County: the rider. One connected body in simulated cloth, moved by the same joints as before.
const RIG = (() => {
  const S = SCAN.rider, raw = (k, T) => { const b = atob(S[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }, g = new THREE.BufferGeometry(), p = Float32Array.from(raw('p', Int16Array), v => v / 8000);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(raw('n', Int8Array), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(raw('u', Uint16Array), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(raw('bi', Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(raw('bw', Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(raw('i', Uint16Array), 1));
  const bind = S.bind.map(m => new THREE.Matrix4().fromArray(m)); delete S.p; delete S.i;
  { const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, n = p.length / 3, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > w) { w = sw[i * 4 + k]; b = si[i * 4 + k]; } const part = b === 2 ? 0 : b === 0 || b === 9 || b === 10 ? 1 : b >= 11 ? 2 : b === 7 || b === 8 ? 3 : -1; if (part >= 0) a[i * 4 + part] = 1; } g.setAttribute('aP', new THREE.BufferAttribute(a, 4)); } /* helmet, pants, boots, gloves; whatever is left is the jersey */ return { g, bind, inv: bind.map(m => m.clone().invert()) };
})();
const backNo = {}; const backTex = (n, c, line) => backNo[n + c + line] ||= Object.assign(canvasTex(256, 256, g => { g.font = 'italic 800 235px "Saira Extra Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = line; g.strokeText(n, 122, 140, 215); g.fillStyle = c; g.fillText(n, 122, 140, 215); }), { userData: { keep: true } });
const PATTERNS = ['Factory', 'Hoops', 'Halves', 'Checks', 'Camo', 'Fade'];
function kitMat(color, trim, num, L) {
  const col = v => ({ value: new THREE.Color(v) }), K = L || {}, two = k => K[k] || [color, trim]; color = two('jersey')[0]; const dark = new THREE.Color(color).getHSL({}).l, m = new THREE.MeshStandardMaterial({ map: pic('kit', { srgb: true, wrap: 0 }), normalMap: pic('kitn', { wrap: 0 }), roughness: 1, envMapIntensity: 1 }), U = { c1: col(color), c2: col(two('jersey')[1]), h1: col(two('helm')[0]), h2: col(two('helm')[1]), p1: col(two('pants')[0]), p2: col(two('pants')[1]), bo: col(K.boots?.[0] || '#ffffff'), gl: col(K.gloves?.[0] || '#000000'), gK: { value: K.gloves ? 1 : 0 }, pt: { value: K.pat | 0 }, tK: { value: pic('kitm', { wrap: 0 }) }, tM: { value: soil('loam') }, tNo: { value: backTex(num, dark > .62 ? '#14181b' : '#f3efe4', dark > .62 ? '#f3efe4' : '#14181b') }, cI: { value: RIG.inv[1] } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP;varying vec4 vP4;varying vec3 vB;varying vec4 vC;uniform mat4 cI;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP4=aP;vB=position;vC=vec4((cI*vec4(position,1.)).xyz,(mat3(cI)*normal).z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;varying vec4 vC;varying vec4 vP4;uniform vec3 c1,c2,h1,h2,p1,p2,bo,gl;uniform float gK;uniform int pt;uniform sampler2D tK,tM,tNo;float kr,kao,kd;')
      .replace('#include <map_fragment>', `vec4 kt=texture2D(map,vMapUv);vec3 km=texture2D(tK,vMapUv).rgb;vec4 kn=texture2D(normalMap,vNormalMapUv);kao=kn.b;kr=km.b;vec4 pz=step(.5,vP4);vec3 A=c1,B2=c2,bs=kt.rgb;if(pz.x>.5){A=h1;B2=h2;}else if(pz.y>.5||pz.z>.5){A=p1;B2=p2;}
         else if(pz.z<.5&&pz.w<.5&&pt>0){float m=0.;vec3 q=vB;if(pt==1)m=step(.5,fract(q.y*9.));else if(pt==2)m=step(0.,q.x);else if(pt==3)m=mod(floor(q.y*12.)+floor((q.x+q.z)*12.),2.);else if(pt==4)m=step(.12,sin(q.x*23.+sin(q.y*19.)*2.)*sin(q.y*21.+sin(q.z*17.+q.x*9.)*2.2));else m=smoothstep(1.52,1.14,q.y);A=mix(c1,c2,m);B2=mix(c2,c1,m);}
         float lt=dot(bs,vec3(.33));if(pz.z>.5)bs=mix(bs,bo*max(lt,.0)*1.15,step(.28,lt)*step(km.r+km.g,.2));if(pz.w>.5&&gK>.5)bs=mix(bs,gl*.85+bs*.2,step(km.r+km.g,.2));diffuseColor.rgb=bs+A*km.r+B2*km.g;
        vec2 nu=vec2(-vC.x/.23+.5,(vC.y+.215)/.23+.5);if(vC.w<-.25&&nu.x>0.&&nu.y>0.&&nu.x<1.&&nu.y<1.){vec4 q=texture2D(tNo,nu);diffuseColor.rgb=mix(diffuseColor.rgb,q.rgb,q.a);}
        vec3 dt=texture2D(tM,vec2(vB.x+vB.z*.6,vB.y+vB.z*.35)*2.1).rgb*4.,dl=texture2D(tM,vec2(vB.z-vB.x*.5,vB.y*1.3)*.55+.3).rgb*4.;float low=1.-smoothstep(.40,.95,vB.y);kd=clamp((dl.g-.72)*mix(.10,.30,low)+low*(.12+.40*smoothstep(.7,1.5,dt.g*.55+dl.g*.45))+(1.-kao)*.14,0.,.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.155,.088)*mix(vec3(1.),dt,.35),kd*step(.09,kr)+kd*.12*step(kr,.09));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(kr,.9,kd*.9),.05,1.);')
      .replace('#include <normal_fragment_maps>', 'vec2 kx=(kn.xy*2.-1.)*1.25;normal=normalize(tbn*vec3(kx,sqrt(max(.05,1.-dot(kx,kx)))));')
      .replace('#include <aomap_fragment>', 'float sh=smoothstep(.6,.85,kr);reflectedLight.indirectDiffuse*=mix(1.,kao*kao,.9);reflectedLight.indirectSpecular*=kao*mix(1.,.25,sh);reflectedLight.directDiffuse*=mix(1.,kao,.55);reflectedLight.indirectDiffuse*=1.+sh*.7*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);'); };
  m.customProgramCacheKey = () => 'kit'; return m;
}
function buildRider(color, trim, num = 27, look) {
  const g = new THREE.Group(), bones = RIG.bind.map(m => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; b.matrixWorld.copy(m); return b; }), mesh = new THREE.SkinnedMesh(RIG.g, kitMat(color, trim, num, look)); mesh.bind(new THREE.Skeleton(bones, RIG.inv), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  return { g, mesh, bones, up: V3(0, 1, 0), head: { visible: true }, j: Object.fromEntries(JN.map(n => [n, V3()])), p: Object.fromEntries(JN.map(n => [n, V3()])) };
}
// where every bone sits for a set of joints; the same rule laid out the body when it was made
const drawRider = (() => {
  const x = V3(), y = V3(), z = V3(), X = V3(), sp = V3(), nk = V3(), S = V3(), E = V3(), u = V3(), f = V3(), h = V3(), A = V3(), hip = V3();
  const put = (b, Y, Xd, p, s = 1) => { y.copy(Y).normalize(); x.copy(Xd).addScaledVector(y, -Xd.dot(y)); if (x.lengthSq() < 1e-8) x.set(y.y, -y.x, .001); x.normalize(); z.crossVectors(x, y); b.matrixWorld.makeBasis(x, y.multiplyScalar(s), z).setPosition(p); };
  return R => {
    const j = R.j, B = R.bones; sp.subVectors(j.chest, j.pelvis).normalize(); X.subVectors(j.sl, j.sr); X.addScaledVector(sp, -X.dot(sp)).normalize(); nk.subVectors(j.head, j.chest).normalize(); const up = R.limp ? sp : R.up;
    put(B[0], sp, X, j.pelvis); put(B[1], u.copy(sp).addScaledVector(nk, .3), X, j.chest); R.limp ? u.copy(nk) : u.set(0, .5, 0).addScaledVector(nk, .5); put(B[2], u, X, j.head, 1); if (!R.head.visible) B[2].matrixWorld.scale(z.set(.001, .001, .001));
    for (const [k, s] of [['l', 0], ['r', 1]]) {
      S.copy(j['s' + k]); E.copy(j['e' + k]); u.subVectors(E, S); f.subVectors(j['h' + k], E); h.crossVectors(f, u).normalize().addScaledVector(X, .02); const lu = u.length(), lf = f.length(); put(B[3 + s], u, h, S, lu); put(B[5 + s], f, h, E, lf); put(B[7 + s], f, X, j['h' + k]);
      hip.copy(j.pelvis).addScaledVector(X, s ? -.092 : .092).addScaledVector(sp, -.015); E.copy(j['k' + k]); A.copy(j['f' + k]).addScaledVector(up, .03); u.subVectors(E, hip); f.subVectors(A, E); const lt = u.length(), ls = f.length(); put(B[9 + s], u, X, hip, lt); put(B[11 + s], f, X, E, ls); u.copy(f).multiplyScalar(-.5 / ls).addScaledVector(up, .6); put(B[13 + s], u, X, A);
    }
  };
})();
