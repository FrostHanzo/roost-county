// Roost County: the camera's finishing pass. Soft contact shadows, glow, speed blur and a dusty film grade.
function makePost(rend) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad);
  const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false, toneMapped: false });
  const v2 = () => new THREE.Vector2(), half = { type: THREE.HalfFloatType, depthBuffer: false }, one = { depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), aoA = new THREE.WebGLRenderTarget(2, 2, one), aoB = new THREE.WebGLRenderTarget(2, 2, one), mips = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(2, 2, half));
  const ao = mat(`uniform sampler2D d;uniform vec2 px;uniform vec4 pj;uniform vec2 nf;
    float vz(vec2 u){float z=texture2D(d,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
    vec3 vp(vec2 u){float z=vz(u);return vec3((u*2.-1.+pj.zw)*pj.xy*z,-z);}
    void main(){vec3 P=vp(v);float z=-P.z;if(z>95.){gl_FragColor=vec4(1.);return;}
      vec3 a=vp(v+vec2(px.x,0.))-P,a2=P-vp(v-vec2(px.x,0.)),b=vp(v+vec2(0.,px.y))-P,b2=P-vp(v-vec2(0.,px.y));vec3 N=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
      vec2 g=mod(floor(gl_FragCoord.xy),4.);float ph=(g.x+g.y*4.)*.3927,o=0.;float R=min(.75/z/pj.y*.5,.12);
      for(int i=0;i<12;i++){float t=(float(i)+.5)/12.,an=ph+float(i)*2.4;vec2 u=v+vec2(cos(an)*pj.y/pj.x,sin(an))*R*t;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec3 q=vp(u)-P;float l=dot(q,q);o+=max(0.,dot(q,N)-.012*z*.12-.01)/(l+.03)*step(l,1.6);}
      gl_FragColor=vec4(vec3(mix(clamp(1.-o*.15,0.,1.),1.,max(smoothstep(55.,95.,z),1.-smoothstep(3.4,5.4,z)))),1.);}`, { d: main.depthTexture, px: v2(), pj: new THREE.Vector4(), nf: v2() });
  const blur = mat('uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=texture2D(t,v+(vec2(float(x),float(y))-1.5)*px).r;gl_FragColor=vec4(vec3(s/16.),1.);}', { t: aoA.texture, px: v2() });
  const down = mat('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.);{vec3 s=texture2D(t,v+o*px).rgb;if(s.r>=0.&&s.g>=0.&&s.b>=0.)c+=min(s,vec3(14.));}}c*=.25;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);}gl_FragColor=vec4(c,1.);}', { t: null, px: v2(), th: 0 });
  const up = mat('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.,1.);}', { t: null, px: v2() }); up.blending = THREE.AdditiveBlending; up.transparent = true;
  const fin = mat(`uniform sampler2D t,b,a;uniform float ex,sp,tm,warm;uniform vec2 px;
    vec3 film(vec3 c){c*=ex*1.16/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+tm)*43758.5);}
    void main(){vec2 q=v-vec2(.5,.47);float e=smoothstep(.24,.7,length(q))*sp;vec3 c=texture2D(t,v).rgb;if(!(c.r>=0.&&c.g>=0.&&c.b>=0.))c=vec3(0.);
      if(e>.01){float j=h(v*917.)*.5;for(int i=1;i<7;i++)c+=texture2D(t,v-q*e*.017*(float(i)+j)/6.).rgb;c/=7.;}
      else{vec3 n=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb;c=max(vec3(0.),c+clamp((c-n*.25)*.35,-.12,.12));}
      float o=texture2D(a,v).r,l=dot(c,vec3(.3,.6,.1));c*=mix(mix(vec3(.62,.5,.44),vec3(1.),o)*mix(.55,1.,o),vec3(1.),smoothstep(1.,2.4,l));
      c+=texture2D(b,v).rgb*.11;c=film(c);float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,.93);c=mix(c,c*c*(3.-2.*c),.07);
      c*=mix(vec3(.96,.99,1.05),vec3(1.05,1.,.93),smoothstep(.1,.75,y)*warm+(1.-warm)*.5);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41667))-.055,step(.0031308,c));gl_FragColor=vec4(c+(h(v*731.)-.5)*.014,1.);}`, { t: main.texture, b: mips[0].texture, a: aoB.texture, ex: 1, sp: 0, tm: 0, warm: 1, px: v2() });
  const pass = (m, to) => { quad.material = m; rend.setRenderTarget(to); rend.render(sc, oc); }, sz = v2(), P = { ao: true };
  P.render = (scene, cam, o) => {
    rend.getDrawingBufferSize(sz); const R = o.rect, pr = rend.getPixelRatio(); if (R) sz.set(Math.floor(sz.x * R[2]), Math.floor(sz.y * R[3])); if (main.width !== sz.x || main.height !== sz.y) { main.setSize(sz.x, sz.y); const w = Math.max(2, sz.x >> 1), h = Math.max(2, sz.y >> 1); aoA.setSize(w, h); aoB.setSize(w, h); mips.forEach((m, i) => m.setSize(Math.max(2, sz.x >> i + 1), Math.max(2, sz.y >> i + 1))); }
    const ac = rend.autoClear; rend.setRenderTarget(main); rend.clear(); rend.render(scene, cam); rend.autoClear = false; rend.shadowMap.autoUpdate = false;
    const e = cam.projectionMatrix.elements; if (P.ao) { ao.uniforms.pj.value.set(1 / e[0], 1 / e[5], e[8], e[9]); ao.uniforms.nf.value.set(cam.near, cam.far); ao.uniforms.px.value.set(1 / sz.x, 1 / sz.y); pass(ao, aoA); blur.uniforms.px.value.set(1 / aoA.width, 1 / aoA.height); pass(blur, aoB); } else { rend.setRenderTarget(aoB); rend.setClearColor('#fff', 1); rend.clear(); }
    let src = main; mips.forEach((m, i) => { down.uniforms.t.value = src.texture; down.uniforms.th.value = i ? 0 : 1.05; down.uniforms.px.value.set(.5 / src.width, .5 / src.height).multiplyScalar(i ? 1.6 : 1); pass(down, m); src = m; }); for (let i = mips.length - 1; i > 0; i--) { up.uniforms.t.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); pass(up, mips[i - 1]); }
    fin.uniforms.ex.value = rend.toneMappingExposure; fin.uniforms.sp.value = o.speed; fin.uniforms.tm.value = o.time % 10; fin.uniforms.warm.value = o.warm; fin.uniforms.px.value.set(1 / sz.x, 1 / sz.y); if (R) { const W = innerWidth, Q = innerHeight; rend.setViewport(R[0] * W, R[1] * Q, R[2] * W, R[3] * Q); } void pr; pass(fin, null); if (R) rend.setViewport(0, 0, innerWidth, innerHeight); rend.autoClear = ac; rend.shadowMap.autoUpdate = true;
  }; return P;
}
