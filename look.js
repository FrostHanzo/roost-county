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
// photographs, uploaded once and kept
const pic = (k, o = {}) => keepTex('pic' + k, () => { const t = new THREE.Texture(PHOTO[k]); if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; if (o.wrap !== 0) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; });
const soil = k => pic(k, { srgb: true });
// Soil photos have an average of a quarter grey, so times four they carry detail while the venue palette sets the colour.
// Each one is read twice, turned and stretched, and mixed in patches so the repeat never lines up.
const GL_SOIL = `uniform sampler2D tL,tLN,tD,tDN,tG,tGN,tR,tRN;
vec2 rq(vec2 u){return vec2(u.x*.809-u.y*.588,u.x*.588+u.y*.809)*.617+vec2(.37,.11);}
struct Sl{vec3 c;vec3 n;};
Sl soilAt(sampler2D a,sampler2D b,vec2 u,vec2 dx,vec2 dy,float m){Sl o;vec2 w=rq(u),wx=rq(dx)-rq(vec2(0.)),wy=rq(dy)-rq(vec2(0.));vec3 n1=textureGrad(b,u,dx,dy).rgb,n2=textureGrad(b,w,wx,wy).rgb;float k=smoothstep(.3,.7,m+(n2.b-n1.b)*.5);o.c=mix(textureGrad(a,u,dx,dy).rgb,textureGrad(a,w,wx,wy).rgb,k)*4.;vec2 p=n2.xy*2.-1.;p=vec2(p.x*.809+p.y*.588,p.y*.809-p.x*.588);o.n=vec3(mix(n1.xy*2.-1.,p,k),mix(n1.b,n2.b,k));return o;}
Sl cliffAt(vec3 P,vec3 N,float s,float m){vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;vec2 ux=P.zy*s,uz=P.xy*s,uy=P.xz*s;Sl o;o.c=vec3(0.);o.n=vec3(0.);
if(w.x>.02){vec3 n=texture2D(tRN,ux).rgb;o.c+=texture2D(tR,ux).rgb*4.*w.x;o.n+=vec3(0.,n.y*2.-1.,n.x*2.-1.)*w.x;}if(w.z>.02){vec3 n=texture2D(tRN,uz).rgb;o.c+=texture2D(tR,uz).rgb*4.*w.z;o.n+=vec3(n.x*2.-1.,n.y*2.-1.,0.)*w.z;}if(w.y>.02){vec3 n=texture2D(tRN,uy).rgb;o.c+=texture2D(tR,uy).rgb*4.*w.y;o.n+=vec3(n.x*2.-1.,0.,1.-n.y*2.)*w.y;}return o;}
`;
const soilSet = V => { const d = V.snow ? 'snow' : 'dirt', r = V.cliff ? 'cliff' : 'rock', o = {}; for (const [k, n] of [['L', 'loam'], ['D', d], ['G', V.snow ? 'snow' : 'grass'], ['R', r]]) { o['t' + k] = { value: soil(n) }; o['t' + k + 'N'] = { value: pic(n + '_n') }; } return o; };
function groundMat(V) {
  const night = V.night, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, envMapIntensity: night ? .5 : .6 }), U = soilSet(V);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tP: { value: soil('ply') } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT;varying vec4 vT;varying vec3 vP;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;vP=position;vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT;varying vec3 vP;varying vec3 vWN;uniform sampler2D tP;float rutH=0.,soft=0.,wet=0.;vec3 gN;\n' + GL_BUMP + GL_SOIL)
      .replace('#include <map_fragment>', `float vd=length(vViewPosition);vec3 WN=normalize(vWN);vec2 u=vP.xz/2.9,dx=dFdx(u),dy=dFdy(u);float m1=n3(vec3(vP.xz*.19,1.)),m2=n3(vec3(vP.xz*.043,5.)),m3=n3(vec3(vP.xz*.9,8.));
        float gr=vT.w,trk=min(vT.z,1.),pv=smoothstep(.25,.6,vT.z-1.),steep=smoothstep(.5,.8,length(WN.xz)/max(WN.y,.05)+(m3-.5)*.3+(m1-.5)*.2)*(1.-smoothstep(.0,.3,trk));
        Sl A=soilAt(tD,tDN,u,dx,dy,m1);float am=1.;
        if(gr>.02){Sl B=soilAt(tG,tGN,u*1.15,dx*1.15,dy*1.15,1.-m1);float k=smoothstep(.32,.68,gr+(B.n.z-A.n.z)*.35+(m3-.5)*.3);A.c=mix(A.c,B.c*mix(vec3(.86,.74,.6),vec3(.5,.52,.34),smoothstep(.35,.65,m2*.7+m3*.3)),k);A.n=mix(A.n,B.n,k);}
        if(trk>.02){Sl B=soilAt(tL,tLN,u*1.32,dx*1.32,dy*1.32,m1);float k=smoothstep(.25,.75,trk+(B.n.z-A.n.z)*.5);A.c=mix(A.c,B.c,k);A.n=mix(A.n,B.n*vec3(1.35,1.35,1.),k);}
        vec3 bn=vec3(A.n.x,0.,-A.n.y);
        if(steep>.01){Sl B=cliffAt(vP,WN,.115,m1);A.c=mix(A.c,B.c,steep);bn=mix(bn,B.n*1.5,steep);}
        // broad patches of paler, drier and darker, damper ground
        float mac=mix(.45+.62*m2+.38*m1,.78+.3*m2+.2*m1,trk);wet=smoothstep(.62,.3,m2*.6+m1*.4)*trk;A.c*=mac*(1.-.22*wet);
        diffuseColor.rgb*=A.c;gN=bn;soft=smoothstep(150.,25.,vd);
        float dk=1.-smoothstep(-.7,-.35,vT.w);if(dk>0.){vec2 q=vT.xy/vec2(2.44,1.22);vec2 e=abs(fract(q)-.5);float seam=max(smoothstep(.489,.497,e.x),smoothstep(.478,.492,e.y)),pn=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.);float scuff=smoothstep(.42,.8,n3(vec3(vT.xy*vec2(.35,1.1),9.))*.7+n3(vec3(vT.xy*3.,3.))*.3);vec3 wd=texture2D(tP,vT.yx*.42+floor(q)*.37).rgb*4.*vec3(.62,.43,.26)*(.8+pn*.35);wd=mix(wd,vec3(.15,.1,.07)*A.c,scuff*.6);diffuseColor.rgb=mix(diffuseColor.rgb,wd*(1.-seam*.75),dk);gN*=1.-dk*(1.-scuff*.6);}
        if(trk>.02){float L=vT.x,S=vT.y,a=L+.55*sin(S*.083)+.2*sin(S*.31),b=L-.8*sin(S*.047+2.),c=L+.4*sin(S*.12+4.);float g1=smoothstep(.55,1.,sin(a*4.1)*.5+.5)*smoothstep(.22,.5,m2+.1),g2=smoothstep(.78,1.,sin(b*5.3+1.)*.5+.5)*smoothstep(.4,.7,m1),g3=smoothstep(.9,1.,sin(c*7.1)*.5+.5)*.4*smoothstep(.6,.3,m1),f=smoothstep(45.,8.,vd),G=max(max(g1,g2),g3);float tr=(sin(S*26.+L*9.)*.5+.5)*G;
          rutH=(-.075*g1-.045*g2-.025*g3+tr*.012)*trk*f;diffuseColor.rgb*=1.-trk*(.26*G*(.35+.65*f)-tr*.05*f);wet=max(wet,G*trk*.6);}
        if(pv>0.){float L=vT.x,S=vT.y,gr1=n3(vec3(vP.xz*9.,2.)),gr2=n3(vec3(vP.xz*31.,4.)),f=smoothstep(60.,10.,vd);vec3 tar=vec3(.125,.13,.14)*(.72+.34*m1+.28*m2)*(1.+(gr1-.5)*.35*f+(gr2-.5)*.7*f);
          float rub=smoothstep(.45,1.,sin(L*1.05+1.57+.5*sin(S*.05))*.5+.5);tar*=1.-.3*rub;float ck=smoothstep(.035,.0,abs(n3(vec3(vP.xz*.55,11.))-.5))*f*step(.52,m2);tar*=1.-.55*ck;
          float dst=smoothstep(.5,.85,m3*.5+abs(L)*.09);tar=mix(tar,vec3(.24,.18,.12),dst*.45);float ln=smoothstep(.09,.05,abs(abs(L)-6.15))*(.55+.45*smoothstep(.3,.5,gr1));tar=mix(tar,vec3(.62,.6,.54),ln*.85);
          diffuseColor.rgb=mix(diffuseColor.rgb,tar,pv);gN*=1.-pv*.85;gN+=vec3(gr2-.5,0.,gr1-.5)*.35*pv*f;rutH*=1.-pv;wet=mix(wet,.35+.3*rub,pv);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.74,wet*.7);')
      .replace('#include <normal_fragment_maps>', 'vec3 wn=normalize(WN+gN*(.35+.75*soft));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);\nif(vT.z>.02&&rutH!=0.)normal=bumpN(-vViewPosition,normal,rutH);');
  };
  return m;
}
// one material for machines and riders: colour, gloss, metal and cloth are stored per vertex
const gearMat = () => gearMat.m ||= (() => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.05 }); m.onBeforeCompile = s => { s.uniforms.tM = { value: soil('loam') }; s.uniforms.tMN = { value: pic('loam_n') };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aG;varying vec3 vG;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying vec3 vO;uniform sampler2D tM,tMN;float mud=0.,film=0.;\n' + GL_BUMP)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 mq=vec2(vO.z+vO.x*.45,vO.y+vO.x*.3)*1.9;vec3 mt=texture2D(tM,mq).rgb*4.;float man=step(1.5,vG.z),mh=texture2D(tMN,mq).b,low=mix(1.-smoothstep(.12,.85,vO.y),.12,man),big=n3(vO*vec3(3.1,2.6,3.1)+4.);
        film=clamp(low*.55+big*.34-.1,0.,.75)*(vG.y>.95?.5:1.);mud=smoothstep(.5,.82,mh*.42+low*.5+big*.34-.1);
        vec3 sd=vec3(.26,.165,.095)*mix(vec3(1.),mt,.75);diffuseColor.rgb=mix(diffuseColor.rgb,sd*1.15,film*.34);diffuseColor.rgb=mix(diffuseColor.rgb,sd*.62,mud*.82);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(vG.x,.72,film*.65),.95,mud);roughnessFactor=clamp(roughnessFactor,.15,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vG.y*(1.-mud)*(1.-film*.5);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat clo=max(0.,vG.z-2.*man);if(clo>.01){vec3 q=vO*vec3(13.,8.,13.);normal=bumpN(-vViewPosition,normal,(n3(q+n3(q*1.7)*1.6)*.022+n3(vO*42.)*.0035)*clo);}');
  }; return m;
})();
// cut-out cards: see-through pixels keep a leaf colour so edges don't go black in the distance
function cutout(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g); const d = g.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4); let a = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; n++; } a = a.map(v => v / n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4, k = d[i + 3] > 60; for (let q = 0; q < 3; q++) o[j + q] = k ? d[i + q] : a[q]; o[j + 3] = d[i + 3]; } const t = new THREE.DataTexture(o, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
// foliage is lit by the shape of the whole plant, the same on both sides of a card
function foliage(map, cut, more, vc) { const m = new THREE.MeshLambertMaterial({ map, alphaTest: cut, side: THREE.DoubleSide, vertexColors: !!vc }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <alphatest_fragment>', 'diffuseColor.a*=1.+max(0.,length(vViewPosition)-12.)*.011;\n#include <alphatest_fragment>').replace('#include <opaque_fragment>', '#if NUM_DIR_LIGHTS>0\noutgoingLight*=.86;float thru=pow(max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.)*.2+.045;outgoingLight+=diffuseColor.rgb*vec3(.3,.34,.36);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*thru*vec3(1.,1.05,.6);\n#endif\n#include <opaque_fragment>'); more?.(s); }; m.customProgramCacheKey = () => 'fol' + (more ? more.key || more : ''); return m; }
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
// a photographed sky, turned so its sun sits where the game's sun is
const SKY_FRAG = `varying vec3 p;uniform vec3 d;uniform sampler2D sk;uniform vec3 hz;uniform float gain;
void main(){vec3 v=normalize(p);float el=asin(clamp(v.y,-1.,1.))*57.29578,az=atan(v.x,v.z)-atan(d.x,d.z);vec2 u=vec2(fract(az*.1591549+.5),1.-(90.-max(el,-3.6))/94.21875);
vec2 g=vec2(fract(az*.1591549+1.)-.5,0.);vec3 c=pow(textureGrad(sk,u,dFdx(vec2(g.x,u.y))*step(abs(dFdx(g.x)),.5),dFdy(vec2(g.x,u.y))*step(abs(dFdy(g.x)),.5)).rgb,vec3(2.2));c=min(c/(1.-min(c,vec3(.97))),vec3(16.));
c=mix(c,hz,smoothstep(3.5,-1.,el)*.85);float s=max(dot(v,d),0.);c+=vec3(1.,.9,.74)*(pow(s,900.)*1.2+pow(s,6000.)*16.);gl_FragColor=vec4(c*gain,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
