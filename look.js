// Roost County: textures and materials, all generated in code.
const GL_BUMP = 'vec3 bumpN(vec3 P,vec3 N,float h){vec3 sx=dFdx(P),sy=dFdy(P);vec3 a=cross(sy,N),b=cross(N,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*N-g);}\nfloat h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
const LIN = { value: 0 }; // 1 while drawing for the finishing pass
const kept = {}, keepTex = (k, f) => kept[k] ||= Object.assign(f(), { userData: { keep: true } });
function canvasTex(w, h, f, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function tileNoise(n, f, oct, seed) { // repeats cleanly at the edges
  const o = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let k = 0; k < oct; k++, f *= 2, amp *= .55) { tot += amp; const r = rng(seed + k), g = Float32Array.from({ length: f * f }, r); for (let y = 0; y < n; y++) { const Y = y / n * f, j = Y | 0, v = Y - j, b = v * v * (3 - 2 * v), j1 = (j + 1) % f; for (let x = 0; x < n; x++) { const X = x / n * f, i = X | 0, u = X - i, a = u * u * (3 - 2 * u), i1 = (i + 1) % f; o[y * n + x] += amp * lerp(lerp(g[j * f + i], g[j * f + i1], a), lerp(g[j1 * f + i], g[j1 * f + i1], a), b); } } }
  for (let i = 0; i < o.length; i++) o[i] /= tot; return o;
}
function wrapTex(d, n, srgb) { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
function ground() {
  if (kept.dirt) return kept; const n = 512, h = tileNoise(n, 6, 6, 11), fine = tileNoise(n, 64, 3, 5), r = rng(9), st = new Float32Array(n * n);
  for (let k = 0; k < 1500; k++) { const cx = r() * n, cy = r() * n, R = 1.5 + r() * r() * 9, e = .7 + r() * .6, lift = .05 + R * .02; for (let y = -R | 0; y <= R; y++) for (let x = -R | 0; x <= R; x++) { const q = (x * x * e + y * y / e) / (R * R); if (q < 1) { const id = ((cy + y + n) % n | 0) * n + ((cx + x + n) % n | 0); st[id] = Math.max(st[id], Math.sqrt(1 - q) * lift); } } }
  const H = h.map((v, i) => v * .75 + fine[i] * .22 + st[i]), c = new Uint8Array(n * n * 4), nm = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x], s = 5.5, l = 1 / Math.hypot(dx * s, dy * s, 1), v = clamp(96 + (H[i] - .3) * 215 + (fine[i] - .5) * 60, 40, 255); c.set([v, v * .985, v * .96, 255], i * 4); nm.set([128 - dx * s * l * 127, 128 - dy * s * l * 127, 128 + l * 127, 255], i * 4); }
  kept.dirt = Object.assign(wrapTex(c, n, true), { userData: { keep: true } }); kept.dirtN = Object.assign(wrapTex(nm, n), { userData: { keep: true } });
  // turf seen from above
  kept.turf = keepTex('turf', () => { const t = canvasTex(512, 512, g => { g.fillStyle = '#76745a'; g.fillRect(0, 0, 512, 512); const q = rng(3); for (let i = 0; i < 9000; i++) { const x = q() * 512, y = q() * 512, a = q() * 6.28, l = 5 + q() * 13, v = 90 + q() * 130; g.strokeStyle = `rgba(${v},${v * .98 | 0},${v * .7 | 0},.75)`; g.lineWidth = .7 + q(); for (const ox of [0, x > 490 ? -512 : 512]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  return kept;
}
function groundMat(night) {
  const T = ground(), m = new THREE.MeshStandardMaterial({ vertexColors: true, map: T.dirt, normalMap: T.dirtN, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .96, envMapIntensity: night ? .5 : .7 });
  m.onBeforeCompile = s => {
    s.uniforms.turf = { value: T.turf };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT;varying vec4 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT;uniform sampler2D turf;float rutH=0.;\n' + GL_BUMP)
      .replace('#include <map_fragment>', `vec3 d1=texture2D(map,vMapUv).rgb,d2=texture2D(map,vMapUv*.137+.31).rgb,d3=texture2D(map,vMapUv*3.1).rgb;float vd=length(vViewPosition);
        vec3 soil=(d1*.55+d3*.45*smoothstep(26.,4.,vd)+d2*.45*smoothstep(4.,26.,vd))*(.78+d2.r*.85)*2.05;vec3 tf=texture2D(turf,vMapUv*1.7).rgb*texture2D(turf,vMapUv*.21).rgb*6.4;
        diffuseColor.rgb*=mix(soil,tf,smoothstep(.25,.75,vT.w+(d1.r-.25)*.8));
        float dk=1.-smoothstep(-.7,-.35,vT.w);if(dk>0.){vec2 q=vT.xy/vec2(2.44,1.22);vec2 e=abs(fract(q)-.5);float seam=max(smoothstep(.488,.497,e.x),smoothstep(.476,.492,e.y)),pn=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.);float grain=sin(vT.y*38.+n3(vec3(vT.xy*vec2(1.3,7.),2.))*9.)*.5+.5;float scuff=smoothstep(.5,.75,n3(vec3(vT.xy*vec2(.35,1.1),9.)));vec3 wd=vec3(.42,.27,.145)*(.75+pn*.4+grain*.13);wd=mix(wd,vec3(.13,.1,.08),scuff*.55);diffuseColor.rgb=mix(diffuseColor.rgb,wd*(1.-seam*.75),dk);}
        if(vT.z>.02){float L=vT.x,S=vT.y,a=L+.55*sin(S*.083)+.2*sin(S*.31),b=L-.8*sin(S*.047+2.);float g1=smoothstep(.62,1.,sin(a*4.1)*.5+.5)*smoothstep(.1,.32,d2.r),g2=smoothstep(.8,1.,sin(b*6.7+1.)*.5+.5),f=smoothstep(34.,6.,vd);float tr=(sin(S*26.+L*9.)*.5+.5)*max(g1,g2);
          rutH=(-.055*g1-.035*g2+tr*.012+(d1.r-.3)*.05)*vT.z*f;diffuseColor.rgb*=1.-vT.z*(.3*max(g1,g2)*(.4+.6*f)-tr*.1*f);}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vT.z>.02&&rutH!=0.)normal=bumpN(-vViewPosition,normal,rutH);');
  };
  return m;
}
// one material for machines and riders: colour, gloss, metal and cloth are stored per vertex
const gearMat = () => gearMat.m ||= (() => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.15 }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aG;varying vec3 vG;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying vec3 vO;float mud=0.;\n' + GL_BUMP)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat mn=n3(vO*vec3(11.,9.,11.))*.6+n3(vO*37.)*.4;mud=smoothstep(.56,.72,mn+.16*(1.-smoothstep(.1,.9,vO.y))-.1*step(.5,vG.z));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.1,.06)*(.7+mn*.6),mud*.5);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vG.x,.95,mud);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vG.y*(1.-mud);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vG.z>.01){vec3 q=vO*vec3(13.,8.,13.);normal=bumpN(-vViewPosition,normal,(n3(q+n3(q*1.7)*1.6)*.022+n3(vO*42.)*.0035)*vG.z);}');
  }; return m;
})();
// cut-out cards: see-through pixels keep a leaf colour so edges don't go black in the distance
function cutout(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g); const d = g.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4); let a = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; n++; } a = a.map(v => v / n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4, k = d[i + 3] > 60; for (let q = 0; q < 3; q++) o[j + q] = k ? d[i + q] : a[q]; o[j + 3] = d[i + 3]; } const t = new THREE.DataTexture(o, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
// foliage is lit by the shape of the whole plant, the same on both sides of a card
function foliage(map, cut, more) { const m = new THREE.MeshLambertMaterial({ map, alphaTest: cut, side: THREE.DoubleSide, envMapIntensity: 1 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <alphatest_fragment>', 'diffuseColor.a*=1.+max(0.,length(vViewPosition)-12.)*.018;\n#include <alphatest_fragment>'); more?.(s); }; m.customProgramCacheKey = () => 'fol' + !!more; return m; }
function leafTex(kind) {
  return keepTex('leaf' + kind, () => cutout(256, 256, g => {
    const r = rng(kind.length * 7 + 2); for (let i = 0; i < (kind === 'pine' ? 420 : 330); i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 112, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .85, v = .45 + .55 * (i / 400) + r() * .2; g.save(); g.translate(x, y); g.rotate(a + r() * 1.4 - .7); g.fillStyle = `rgb(${178 * v | 0},${194 * v | 0},${128 * v | 0})`; g.beginPath(); kind === 'pine' ? g.rect(-13, -1.3, 26, 2.6) : g.ellipse(0, 0, 9 + r() * 5, 3.6 + r() * 2, 0, 0, 7); g.fill(); g.restore(); }
  }));
}
const bladeTex = () => keepTex('blade', () => cutout(128, 128, g => { const r = rng(4); for (let i = 0; i < 46; i++) { const x = 14 + r() * 100, h = 45 + r() * 78, b = (r() - .5) * 46, v = .5 + r() * .6; g.fillStyle = `rgb(${205 * v | 0},${190 * v | 0},${118 * v | 0})`; g.beginPath(); g.moveTo(x - 2, 128); g.quadraticCurveTo(x, 128 - h * .6, x + b, 128 - h); g.quadraticCurveTo(x + 3, 128 - h * .55, x + 2.4, 128); g.fill(); } }));
const peopleTex = () => keepTex('people', () => canvasTex(1024, 256, g => { // sixteen onlookers, some with arms up
  const r = rng(21), skin = ['#c99572', '#8a5a3c', '#e0b492', '#5f3d2a', '#b57c56'], top = ['#a33225', '#e4ded0', '#27435a', '#30373b', '#6f7f4a', '#c79a35', '#566a78', '#7b3d4d', '#1f6d70', '#90877a'];
  for (let i = 0; i < 16; i++) { const x = i * 64 + 32, sk = skin[r() * 5 | 0], tp = top[r() * 10 | 0], up = r() < .4, w = 12 + r() * 4; g.save(); g.lineCap = 'round';
    g.strokeStyle = ['#2b3440', '#4a4a4e', '#6d5c48'][r() * 3 | 0]; g.lineWidth = 10; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 6, 150); g.lineTo(x + s * 7, 246); g.stroke(); }
    g.strokeStyle = sk; g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w, 84); if (up) { g.lineTo(x + s * (w + 8), 58); g.lineTo(x + s * (w + 5), 22); } else { g.lineTo(x + s * (w + 6), 116); g.lineTo(x + s * (w - 2), 140); } g.stroke(); }
    const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, tp); gr.addColorStop(.35, tp); gr.addColorStop(1, '#00000088'); g.fillStyle = tp; g.beginPath(); g.roundRect(x - w - 3, 72, w * 2 + 6, 84, 11); g.fill(); g.fillStyle = gr; g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; g.strokeStyle = tp; g.lineWidth = 10; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w, 82); up ? g.lineTo(x + s * (w + 7), 60) : g.lineTo(x + s * (w + 5), 104); g.stroke(); }
    g.fillStyle = sk; g.fillRect(x - 4, 60, 8, 14); g.beginPath(); g.ellipse(x, 50, 10, 13, 0, 0, 7); g.fill(); g.fillStyle = r() < .5 ? top[r() * 10 | 0] : ['#2a1d16', '#6b4a2c', '#1a1a1c', '#a98452'][r() * 4 | 0]; g.beginPath(); g.ellipse(x, 44, 11.5, 11, 0, Math.PI, 0); g.fill(); if (r() < .4) g.fillRect(x - 13, 42, 26, 3); g.restore(); }
}));
const smokeTex = () => keepTex('smoke', () => canvasTex(128, 128, g => { const r = rng(12); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 10 + r() * 20, q = g.createRadialGradient(x, y, 0, x, y, R), v = 170 + r() * 85 | 0; q.addColorStop(0, `rgba(${v},${v},${v},.24)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }, false));
const glowTex = () => keepTex('glow', () => canvasTex(128, 128, g => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,250,235,1)'); a.addColorStop(.15, 'rgba(255,246,222,.55)'); a.addColorStop(.45, 'rgba(255,240,210,.12)'); a.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }));
function banner(text, bg, fg, w = 512, h = 96) { return canvasTex(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `italic 800 ${h * .66}px "Saira Extra Condensed", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * .54, w * .92); g.globalAlpha = .13; const r = rng(text.length); g.fillStyle = '#5a3a24'; for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(r() * w, h - r() * r() * h, 1 + r() * 5, 0, 7); g.fill(); } }); }
const SKY_FRAG = `varying vec3 p;uniform vec3 d;uniform float dusk;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(q);q=q*2.07+vec2(13.1,7.7);a*=.5;}return s;}
void main(){vec3 v=normalize(p);float y=max(v.y,0.),s=max(dot(v,d),0.);vec3 c=mix(vec3(.74,.76,.76),vec3(.32,.5,.74),smoothstep(0.,.32,y));c=mix(c,vec3(.12,.27,.54),smoothstep(.25,1.,y));c=mix(c,vec3(1.,.83,.6),pow(s,5.)*.5*(1.-y));
if(y>.015){vec2 q=v.xz/(y+.12)*1.15;float k=fb(q+fb(q*.6)*.7),m=smoothstep(.47,.74,k)*smoothstep(.015,.16,y),lit=clamp((k-fb(q+d.xz*.22+fb(q*.6)*.7))*3.4+.62,0.,1.);c=mix(c,mix(vec3(.56,.6,.66),vec3(1.08,1.02,.94),lit),m*.88);}
c=mix(c,c*vec3(1.05,.66,.56)+vec3(.34,.13,.03)*pow(1.-y,3.),dusk);c+=vec3(1.,.86,.62)*(pow(s,60.)*.35+pow(s,2200.)*14.);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
