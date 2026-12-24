/* The tree: everything here is generated in code. No models, no pictures. */
window.makeTree = function (canvas, opts) {
const T = window.THREE, PI = Math.PI, TAU = PI * 2;
let seed = 20261225;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * rnd(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new T.Vector3(x, y, z);

const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', depth: false });
renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.autoClear = false;
const gl = renderer.getContext();
const isGL2 = renderer.capabilities.isWebGL2; if (!isGL2) throw new Error('WebGL 2 needed');
const HF = isGL2 && (renderer.extensions.get('EXT_color_buffer_float') || renderer.extensions.get('EXT_color_buffer_half_float')) ? T.HalfFloatType : T.UnsignedByteType;
const small = Math.min(innerWidth, innerHeight) < 600;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- shape of the tree ---------- */
const Y0 = .75, Y1 = 8.35, STAR_Y = 8.95, TURNS = 6, RMAX = 2.5, BASE = .3, PLR = 3.75;
const envR = y => RMAX * Math.pow(clamp(1 - (y - Y0) / (Y1 - Y0)), .9) + .1;
const litAt = p => { const py = (p.y - Y0) / (Y1 - Y0); let d = Math.atan2(p.x, p.z) / TAU - py * TURNS; d -= Math.floor(d); if (d > .5) d -= 1; return clamp(.05 + .93 * (py + d / TURNS), .05, .985); };
const PARCEL = V(.1, BASE, 2.72);
const sparkAt = (p, out) => {               // from the open parcel, then round and round the tree
  const q = clamp((p - .05) / .93), y = Y0 + q * (Y1 - Y0), a = q * TURNS * TAU, r = envR(y) + .28;
  out.set(Math.sin(a) * r, y, Math.cos(a) * r);
  if (p < .05) { const k = smooth(0, .05, p); out.lerp(V(PARCEL.x, 2.1, PARCEL.z + .2), 1 - k); }
  if (p > .95) out.lerp(V(0, STAR_Y, 0), smooth(.95, 1, p));
  return out;
};

/* ---------- branches ---------- */
const sprays = [], boughs = [];
{
  const N = 215, ga = PI * (3 - Math.sqrt(5)), up = V(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const u = (i + rnd() * .8) / N, h = Math.pow(u, 1.12), y0 = mix(Y0 + .28, Y1 - .05, h), a = i * ga + rr(-.25, .25);
    const L = envR(y0) * rr(.84, 1.1) * (1 + .1 * Math.sin(y0 * 5.2)), rise = mix(-.16, .62, h) + rr(-.07, .07), sag = mix(.34, .08, h);
    const at = s => V(Math.sin(a) * L * s, y0 + L * (rise * s - sag * s * (1 - s) * 1.6 + .1 * s * s * s), Math.cos(a) * L * s);
    boughs.push({ pts: [0, .25, .5, .75, .96].map(at) });
    const n = Math.max(3, Math.round(L / .135));
    for (let j = 1; j <= n; j++) {
      const s = mix(.14, 1, j / n), p = at(s), f = at(Math.min(1.02, s + .02)).sub(at(s - .02)).normalize(), side = V().crossVectors(up, f).normalize();
      const len = mix(.62, .34, s) * mix(1, .72, h) * rr(.85, 1.15);
      for (const k of j === n ? [-1, 0, 1] : [-1, 1]) {
        const d = f.clone().multiplyScalar(k ? rr(.55, .85) : 1).addScaledVector(side, k * rr(.65, .95)).addScaledVector(up, rr(-.12, .2)).normalize();
        sprays.push({ p, d, len: k ? len : len * 1.05, s, h });
      }
      if (rnd() < .3) sprays.push({ p, d: f.clone().addScaledVector(up, rr(.5, .95)).addScaledVector(side, rr(-.4, .4)).normalize(), len: len * .75, s, h });
    }
  }
  for (let i = 0; i < 16; i++) { const a = i * 2.4; sprays.push({ p: V(0, Y1 - .25 + i * .03, 0), d: V(Math.sin(a) * .5, .75, Math.cos(a) * .5).normalize(), len: .34, s: .9, h: 1 }); }
  for (let i = sprays.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [sprays[i], sprays[j]] = [sprays[j], sprays[i]]; }
}
const tipOf = b => b.p.clone().addScaledVector(b.d, b.len);
function spread(list, min, n, fixed = []) { const got = []; for (const p of list) { if (got.length >= n) break; if (got.every(q => q.distanceToSquared(p) > min * min) && fixed.every(q => q.distanceToSquared(p) > min * min * .3)) got.push(p); } return got; }
const outer = sprays.filter(b => b.s > .55).map(tipOf).filter(p => Math.hypot(p.x, p.z) > envR(p.y) * .62);
const bulbs = spread(outer, .3, 470).map(p => ({ p, h: litAt(p), w: rnd() }));
const hang = outer.filter(p => Math.hypot(p.x, p.z) > envR(p.y) * .8 && p.y < 7.6);
const balls = spread(hang.slice().reverse(), .68, 78).map((p, i) => ({ p, r: rr(.105, .165) * mix(1.12, .8, (p.y - Y0) / 7.6), k: i % 5, h: litAt(p) }));

/* light from the bulbs, worked out once and kept on each spray */
const glow = (p, out) => { let r = 0, g = 0, b = 0; const dir = V(); for (const l of bulbs) { const dx = l.p.x - p.x, dy = l.p.y - p.y, dz = l.p.z - p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 1.9) continue; const w = 1 / (.022 + d2) * (1 - d2 / 1.9); r += w; dir.x += dx * w; dir.y += dy * w; dir.z += dz * w; } out.dir = dir.normalize(); out.e = r; return out; };

/* ---------- shared shader pieces ---------- */
const U = { uT: { value: 0 }, uP: { value: 0 }, uIgn: { value: -1 }, uSpark: { value: V() }, uSparkI: { value: 0 }, uBox: { value: 0 }, uPx: { value: 1 }, uFull: { value: 0 }, uSky: { value: .3 }, uCandle: { value: 1 }, uMW: { value: 0 } };
const SAFE = `float pw(float a,float b){return pow(max(a,0.),b);} vec3 pw(vec3 a,vec3 b){return pow(max(a,vec3(0.)),b);}
bool broken(vec3 c){uvec3 b=floatBitsToUint(c)&0x7f800000u; return any(equal(b,uvec3(0x7f800000u)))||any(greaterThan(abs(c),vec3(500.)));} vec3 sane(vec3 c){return broken(c)?vec3(0.):c;}
`, safe = src => SAFE + src.replace(/\bpow\(/g, 'pw(');
const HEAD = `
uniform float uT,uP,uIgn,uSparkI,uBox,uPx,uFull,uSky,uCandle,uMW; uniform vec3 uSpark;
const vec3 WARM=vec3(1.,.50,.17);
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 lamp(vec3 p,vec3 n,vec3 l,float soft){vec3 d=l-p;float q=dot(d,d);return vec3(max(0.,dot(n,d)/sqrt(q)*.8+.2)/(soft+q));}
/* light that reaches the ground, the parcels and the stone */
vec3 floorLight(vec3 p,vec3 n){
  vec3 e=vec3(0.);
  for(int i=0;i<6;i++){float a=float(i)*1.0472+.4;float on=smoothstep(.05+float(i)*.024,.09+float(i)*.024,uP);e+=on*2.6*lamp(p,n,vec3(sin(a)*2.35,1.25,cos(a)*2.35),.55);}
  e+=smoothstep(.2,.7,uP)*.16*(.6+.4*n.y);
  e*=WARM;
  float fl=.9+.1*sin(uT*9.+sin(uT*5.3)*2.);
  e+=uCandle*fl*vec3(1.,.5,.17)*1.25*lamp(p,n,vec3(.93,.86,3.46),.10);
  e+=uCandle*fl*vec3(1.,.5,.17)*.5*lamp(p,n,vec3(-.72,.62,3.46),.10);
  e+=uSparkI*vec3(1.,.66,.34)*1.5*lamp(p,n,uSpark,.12);
  e+=uBox*vec3(1.,.62,.28)*1.2*lamp(p,n,vec3(${PARCEL.x.toFixed(2)},1.5,${PARCEL.z.toFixed(2)}),.1);
  e+=vec3(.05,.075,.13)*(.35+.65*max(0.,dot(n,normalize(vec3(-.5,.7,.5)))))*.55;
  return e;
}`;
const mat = (vs, fs, o = {}) => new T.ShaderMaterial(Object.assign({ vertexShader: safe(HEAD + vs), fragmentShader: safe(HEAD + fs), side: T.DoubleSide }, o, { uniforms: Object.assign({}, U, o.uniforms) }));
const ADD = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
const scene = new T.Scene(), tree = new T.Group(); scene.add(tree);
const add = (parent, geo, m, order = 0, K = T.Mesh) => { const o = new K(geo, m); o.frustumCulled = false; o.renderOrder = order; parent.add(o); return o; };
const inst = (geo, n) => { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.instanceCount = n; return g; };
const ia = (g, name, arr, n) => g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(arr), n));
const pts = (arr, extra = {}) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(arr), 3)); for (const k in extra) g.setAttribute(k, new T.BufferAttribute(new Float32Array(extra[k][0]), extra[k][1])); return g; };

/* ---------- needles ---------- */
let needles, needleMax;
{
  const pos = [], nor = [], k = [], M = small ? 40 : 54;
  const tri = (a, b, c, n, ka, kc, tw) => { pos.push(...a.toArray(), ...b.toArray(), ...c.toArray()); for (let i = 0; i < 3; i++) nor.push(...n.toArray()); k.push(ka, tw, ka, tw, kc, tw); };
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, b = (i + 1) / 3 * TAU, r = .02; tri(V(Math.cos(a) * r, Math.sin(a) * r, 0), V(Math.cos(b) * r, Math.sin(b) * r, 0), V(0, 0, .97), V(Math.cos(a + 1), Math.sin(a + 1), 0), 0, 0, 1); }
  for (let j = 0; j < M; j++) {
    const z = .02 + .96 * j / M, sd = j % 2 ? 1 : -1, el = [.05, .42, .95, 1.4, -.35][j % 5] + rr(-.15, .15), a = sd > 0 ? el : PI - el;
    const rad = V(Math.cos(a), Math.sin(a), 0), L = rr(.26, .35) * (1 - .42 * z * z) * (Math.abs(el) > 1 ? .75 : 1);
    const d = rad.clone().multiplyScalar(.84).add(V(0, 0, rr(.45, .7))).normalize(), w = V().crossVectors(d, V(0, 1, .2)).normalize().multiplyScalar(.0165), o = V(0, 0, z);
    tri(o.clone().add(w), o.clone().sub(w), o.clone().addScaledVector(d, L), rad.clone().multiplyScalar(.7).add(V(0, .6, .15)).normalize(), 0, 1, 0);
  }
  const g0 = new T.BufferGeometry(); g0.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g0.setAttribute('aN', new T.BufferAttribute(new Float32Array(nor), 3)); g0.setAttribute('aK', new T.BufferAttribute(new Float32Array(k), 2));
  const P = [], Q = [], A = [], B = [], D = [], q = new T.Quaternion(), m = new T.Matrix4(), g1 = {}, g2 = {};
  for (const b of sprays) {
    const x = V().crossVectors(V(0, 1, 0), b.d).normalize(), y = V().crossVectors(b.d, x); m.makeBasis(x, y, b.d); q.setFromRotationMatrix(m);
    const mid = b.p.clone().addScaledVector(b.d, b.len * .5), tip = tipOf(b); glow(b.p, g1); glow(tip, g2);
    const r = Math.hypot(mid.x, mid.z) / envR(mid.y);
    P.push(b.p.x, b.p.y, b.p.z, b.len); Q.push(q.x, q.y, q.z, q.w); A.push(g1.e, litAt(mid)); B.push(g2.e, rnd()); D.push(g2.dir.x, g2.dir.y, g2.dir.z, mix(.16, 1, smooth(.2, .95, r)));
  }
  needleMax = sprays.length; const g = inst(g0, needleMax); ia(g, 'iP', P, 4); ia(g, 'iQ', Q, 4); ia(g, 'iA', A, 2); ia(g, 'iB', B, 2); ia(g, 'iD', D, 4);
  needles = add(tree, g, mat(`
attribute vec3 aN; attribute vec2 aK,iA,iB; attribute vec4 iP,iQ,iD; varying vec3 vC;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){
  vec3 p=iP.xyz+rot(iQ,position*iP.w), n=rot(iQ,aN);
  float r=length(p.xz); p+=vec3(sin(uT*.9+p.y*1.7+p.x),.5*sin(uT*1.3+p.x*2.+p.z),cos(uT*.8+p.y*1.4+p.z))*.012*r;
  float on=smoothstep(iA.y-.004,iA.y+.02,uP), e=mix(iA.x,iB.x,position.z);
  vec3 L=normalize(iD.xyz);
  float wrap=.4+.6*max(0.,dot(n,L));
  float wave=1.+.1*sin(p.y*1.6-uT*1.1);
  vec3 light=WARM*e*.062*on*wrap*wave;
  vec3 sd=uSpark-p; float q=dot(sd,sd); light+=vec3(1.,.68,.36)*uSparkI*1.9/(.1+q)*(.4+.6*max(0.,dot(n,sd)/sqrt(q)));
  vec3 cd=vec3(.4,1.2,3.6)-p; float cq=dot(cd,cd); light+=vec3(1.,.5,.18)*(uCandle*.32+uBox*.9)/(.6+cq)*(.4+.6*max(0.,dot(n,cd)/sqrt(cq)));
  light+=WARM*uFull*.35*exp(-(${STAR_Y.toFixed(2)}-p.y)*1.1);
  vec3 nw=normalize(mat3(modelMatrix)*n);
  vec3 moon=vec3(.10,.16,.27)*(.12+max(0.,dot(nw,normalize(vec3(-.55,.6,.35)))))*.62;
  vec3 alb=mix(vec3(.008,.042,.028),vec3(.046,.165,.072),aK.x*(.55+.45*iB.y)); alb=mix(alb,vec3(.09,.05,.028),aK.y);
  vC=alb*(light+moon)*iD.w;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`, `varying vec3 vC; void main(){gl_FragColor=vec4(vC,1.);}`));
}

/* ---------- lights ---------- */
{
  const g = pts(bulbs.flatMap(b => b.p.toArray()), { aH: [bulbs.map(b => b.h), 1], aW: [bulbs.map(b => b.w), 1] });
  add(tree, g, mat(`attribute float aH,aW; varying vec3 vC;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.); mv.z+=.09;
  float d=uP-aH, on=smoothstep(0.,.012,d), pop=exp(-max(d,0.)*42.)*on*2.4;
  float tw=.84+.16*sin(uT*(1.+aW*1.7)+aW*40.); tw*=1.+.1*sin(position.y*1.6-uT*1.1);
  float flash=uIgn>0.?1.6*exp(-uIgn*1.5):0.;
  vC=mix(vec3(1.,.43,.11),vec3(1.,.58,.25),aW*aW)*on*(tw+pop+flash);
  gl_Position=projectionMatrix*mv; gl_PointSize=max(3.,uPx*.34*(.78+.5*fract(aW*7.3)*fract(aW*7.3)+.35*pop)/-mv.z);}`,
    `varying vec3 vC; void main(){float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float c=smoothstep(.23,.07,d); gl_FragColor=vec4(vC*(c*(4.2+5.*smoothstep(.12,0.,d))+.3*exp(-d*d*6.)*(1.-d)),1.);}`, ADD), 5, T.Points);
}

const invU = { value: new T.Matrix4() }, invR = { value: new T.Matrix3() }, treeR = { value: new T.Matrix3() };
/* ---------- models from Blender (models.js) ---------- */
function model(name) {
  const m = window.MODELS[name], bin = atob(m.d), full = name === 'set'; let o = 0; const n = m.v;
  const u8 = c => { const a = new Uint8Array(c); for (let i = 0; i < c; i++) a[i] = bin.charCodeAt(o + i); o += c; return a; };
  const u16 = (c, k) => { const b = u8(c * 2), a = new Uint16Array(c); let p = 0; for (let i = 0; i < c; i++) { if (k && i % k === 0) p = 0; p = p + (b[i] | b[c + i] << 8) & 65535; a[i] = p; } return a; };
  const P = u16(n * 3, n), N = new Int8Array(u8(n * 3).buffer), C = u8(n * 4), g = new T.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = m.lo[k] + P[k * n + i] * m.s; nor[i * 4 + k] = N[k * n + i]; } for (let k = 0; k < 4; k++) col[i * 4 + k] = C[k * n + i]; }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('aC', new T.BufferAttribute(col, 4, true));
  if (full) for (const [k, s] of [['aU', 0], ['aL', 1]]) { const a = u16(n * 2, n), q = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { q[i * 2] = a[i]; q[i * 2 + 1] = a[n + i]; } g.setAttribute(k, new T.BufferAttribute(q, 2, true)); }
  g.setIndex(new T.BufferAttribute(u16(m.t * 3), 1)); return g;
}
/* what glass, paint and metal reflect: this very scene, photographed once dark and once lit */
const blank = new T.CubeTexture([0, 0, 0, 0, 0, 0].map(() => { const c = document.createElement('canvas'); c.width = c.height = 2; return c; })); blank.needsUpdate = true;
const E = { uEnvC: { value: blank }, uEnvL: { value: blank } };
const REFL = `uniform samplerCube uEnvC,uEnvL;
vec3 refl(vec3 r,vec3 w,float lod){float a=atan(w.x,w.z),c=cos(a),s=sin(a); vec3 d=vec3(c*r.x-s*r.z,r.y,s*r.x+c*r.z); float on=smoothstep(.12,.95,uP); vec3 e=textureLod(uEnvC,d,lod).rgb*(1.-on); if(on>0.)e+=textureLod(uEnvL,d,lod).rgb*on; return min(e,vec3(9.));}`;
const loader = new T.TextureLoader(), waits = [], black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
const LM = { uLC: { value: black }, uLT: { value: black }, uLM: { value: 0 } };
{ const got = k => new Promise((ok, no) => loader.load(k, t => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; ok(t); }, undefined, no));
  waits.push(Promise.all([got('light-candle.webp'), got('light-tree.webp')]).then(([a, b]) => { LM.uLC.value = a; LM.uLT.value = b; LM.uLM.value = 1; }, () => { })); }
const BAKED = `uniform sampler2D uLC,uLT; uniform float uLM;
vec3 baked(vec2 l){vec3 c=texture2D(uLC,l).rgb,t=texture2D(uLT,l).rgb; float fl=.93+.07*sin(uT*9.+sin(uT*5.3)*2.); return c*c*${window.MODELS.cmax || 1}*uCandle*fl*4.2+t*t*${window.MODELS.tmax || 1}*smoothstep(.05,.42,uP)*(1.+.5*uFull)*4.2;}
vec3 moving(vec3 p,vec3 n){return uSparkI*vec3(1.,.66,.34)*1.5*lamp(p,n,uSpark,.12)+uBox*vec3(1.,.62,.28)*1.1*lamp(p,n,vec3(${PARCEL.x.toFixed(2)},.82,${PARCEL.z.toFixed(2)}),.05)*step(.0,1.);}`;
/* one material for everything standing on the stone; the id in the colour's alpha picks how a surface behaves */
const STUFF = (lm, gone) => mat(`attribute vec4 aC; ${lm ? 'attribute vec2 aU,aL;' : ''} uniform mat4 uInv; varying vec3 vP,vN,vW,vM,vQ; varying vec4 vC; varying vec2 vU,vL;
void main(){vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vM=mat3(modelMatrix)*normal; vP=(uInv*w).xyz; vN=mat3(uInv)*vM; vQ=position; vC=aC; ${lm ? 'vU=aU*8.-4.; vL=aL;' : 'vU=position.xz; vL=vec2(0.);'} gl_Position=projectionMatrix*viewMatrix*w;}`,
  REFL + BAKED + (gone ? 'uniform float uGone;' : '') + `varying vec3 vP,vN,vW,vM,vQ; varying vec4 vC; varying vec2 vU,vL;
float star(vec2 p,float r){float a=atan(p.x,p.y),s=6.28318/5.; a=mod(a+s*.5,s)-s*.5; vec2 q=length(p)*vec2(cos(a),abs(sin(a))); q-=r*vec2(1.,0.); q+=vec2(.8090,-.5878)*0.; return dot(q,normalize(vec2(.62,.78)));}
void main(){ ${gone ? 'float wear=vn(vQ.xz*16.+vQ.y*11.)*.55+vn(vQ.xy*43.+vQ.z*37.)*.25+.25*clamp(1.-abs(vQ.x)*1.6,0.,1.)-uGone*1.12; if(wear<0.)discard;' : ''} float id=floor(vC.a*17.+.5); vec3 n=normalize(vN),nw=normalize(vM),v=normalize(cameraPosition-vW); if(dot(nw,v)<0.){n=-n;nw=-nw;} float nv=max(0.,dot(nw,v));
  vec3 alb=pow(vC.rgb,vec3(2.2)); vec2 u=vU; float lod=4.,f0=.04,gl=.5; vec3 tint=vec3(1.),glow=vec3(0.);
  if(id==0.||id==7.||id==8.||id==12.){ float f=vn(u*vec2(95.,300.)); alb*=.93+.14*f; lod=3.2; gl=.7;
    if(id==7.){vec2 g=u/.15; g.x+=.5*step(1.,mod(g.y,2.)); vec2 c=floor(g),q=fract(g)-.5; float a=h21(c)*6.; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; float d=star(q,.24); alb=mix(alb,vec3(.86,.78,.62),smoothstep(.03,-.03,d)*.9);}
    if(id==8.){float s=abs(fract((u.x+u.y)/.13)-.5); vec3 k=dot(alb,vec3(.33))>.25?vec3(.42,.03,.04):vec3(.78,.70,.56); alb=mix(alb,k,smoothstep(.14,.12,s)*.88); }
    if(id==12.){vec2 g=u/.105; g.x+=.5*step(1.,mod(g.y,2.)); float d=length(fract(g)-.5); float k=smoothstep(.17,.14,d); alb=mix(alb,vec3(.80,.52,.18),k); f0=mix(f0,.5,k); tint=mix(tint,vec3(1.,.68,.3),k);} }
  else if(id==1.){ float w=vn(vec2(u.x*900.,u.y*60.)); alb*=.82+.22*w; f0=.22; tint=mix(vec3(1.),alb/max(.05,max(alb.r,max(alb.g,alb.b))),.75); lod=3.; gl=1.; }
  else if(id==2.){ vec2 s=abs(vN.y)>.6?vP.xz:vec2(atan(vP.x,vP.z)*3.8,vP.y); float a=fbm(s*1.9),b=fbm(s*8.+4.),c=vn(s*70.),d=h21(floor(s*150.)); alb*=(.55+.7*a+.35*b)*(.8+.24*c+.14*d); alb=mix(alb,alb*vec3(.8,.95,.7),smoothstep(.55,.8,a)); float pit=smoothstep(.66,.95,vn(s*31.)*(.6+.6*b)); alb*=1.-.22*pit; n=normalize(n+vec3(b-.5,0.,vn(s*14.)-.5)*.22); lod=4.2; gl=.6+b; f0=.045; }
  else if(id==3.){ float g=fbm(u*4.5),f=vn(u*190.),sp=smoothstep(.84,.95,vn(u*vec2(150.,170.)+7.)),lt=smoothstep(.86,.96,vn(u*vec2(120.,140.)+31.)); alb=mix(alb,vec3(dot(alb,vec3(.3,.6,.1))),.22)*(.80+.10*f+.26*g+.025*sin(u.x*250.)); alb*=1.-.26*sp+.16*lt; lod=5.; gl=.25; }
  else if(id==13.){ lod=4.; gl=.35; alb*=.8+.4*vn(u*60.); }
  else if(id==4.){ f0=.055; lod=1.2; gl=2.; }
  else if(id==5.){ lod=4.; }
  else if(id==6.){ f0=.08; lod=.6; gl=2.; if(vC.r>.9)glow=vec3(1.,.72,.36)*(.02+uFull*3.2); }
  else if(id==9.){ alb*=vec3(1.,.78,.5); vec3 a=vP-vec3(.93,.80,3.40),b=vP-vec3(1.16,.61,3.20),c=vP-vec3(-.72,.56,3.42); glow=vec3(1.,.42,.12)*uCandle*(.07+1.1*exp(-length(a)*6.5)+.8*exp(-length(b)*8.)+.8*exp(-length(c)*8.)); f0=.05; lod=3.; }
  else if(id==10.){ f0=.75; tint=alb/max(.05,max(alb.r,max(alb.g,alb.b))); alb*=.35; lod=1.8; gl=1.5; }
  else if(id==11.){ alb*=.75+.5*vn(u*vec2(14.,120.)); lod=4.; }
  ${gone ? 'alb*=vec3(.60,.72,.72);' : ''} vec3 still=uLM>.5&&${lm ? 'true' : 'false'}?baked(vL):vec3(0.); vec3 e=${lm ? '(uLM>.5?still+moving(vP,n):floorLight(vP,n))' : 'floorLight(vP,n)'};
  float occ=clamp(dot(e,vec3(.5))*1.6+.12,0.,1.); vec3 r=reflect(-v,nw);
  vec3 F=tint*(f0+(1.-f0)*pow(1.-nv,5.)*clamp(gl*.5,0.,1.)); vec3 c=alb*e+F*refl(r,vW,lod)*occ*gl+glow;
  vec3 lc=vec3(.93,.86,3.40)-vP; float q=dot(lc,lc); vec3 rl=mat3(uInvR)*r; float sh=lod<2.?160.:lod<3.5?40.:14.; c+=tint*(f0+.02)*gl*uCandle*vec3(1.,.55,.22)*pow(max(0.,dot(rl,lc)/sqrt(q)),sh)*sh*.05/(.2+q)*min(1.,occ*1.5);
  ${gone ? 'c+=vec3(1.,.55,.18)*step(.001,uGone)*(9.*smoothstep(.05,0.,wear)+.8*smoothstep(.22,0.,wear));' : ''}
  gl_FragColor=vec4(c,1.);}`.replace('float star(', 'uniform mat3 uInvR; float star('), { uniforms: Object.assign({ uInv: invU, uInvR: invR }, gone ? { uGone } : {}, E, LM) });
const uGone = { value: 0 }, stuffSet = STUFF(true), stuffLoose = STUFF(false), stuffSash = STUFF(false, true);
add(tree, model('set'), stuffSet); add(tree, model('litter'), stuffLoose);
add(tree, model('under'), mat(`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `void main(){gl_FragColor=vec4(.0012,.0012,.0014,1.);}`));

/* ---------- ornaments ---------- */
const orn = [];
const near4 = c => bulbs.map(b => [b.p.distanceToSquared(c), b]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]);
/* a bulb seen in polished glass: how close the mirrored ray passes to it */
const GLINT = `vec4 bulbIn(vec4 b,vec3 p,vec3 n,vec3 r){float on=smoothstep(b.w,b.w+.012,uP); vec3 d=b.xyz-p; float q=dot(d,d),t=max(0.,dot(d,r)),m=length(d-r*t); return vec4(on*(exp(-m*m*1500.)*9.+.35*exp(-m*m*90.))*step(.001,t), on*max(0.,dot(n,d)/sqrt(q))/(.05+q),0.,0.);}`;
{
  const out = {}, kinds = ['ball', 'flake', 'melon', 'drop', 'protea', 'ball', 'band', 'cone', 'flake', 'ball', 'melon', 'drop', 'band'], cols = { r: [.56, .012, .022, 0], g: [.95, .56, .2, 1], p: [.92, .70, .47, 1], b: [.30, .008, .03, 0], e: [.015, .16, .10, 0] }, pick = ['r', 'g', 'b', 'r', 'r', 'p', 'r', 'p', 'e', 'g'];
  // bows and more flowers, tied on where a branch ends and nothing hangs yet
  { const ends = sprays.filter(b => b.s > .8).map(tipOf).filter(p => p.y > 1.3 && p.y < 8).sort((a, b) => Math.sin(a.x * 91 + a.z * 57) - Math.sin(b.x * 91 + b.z * 57)); let n = 0; const glass = balls.length;
    for (const p of ends) { if (n >= 24) break; const q = p.clone(); q.y -= .05; if (balls.some(b => b.p.distanceTo(q) < (b.kind ? .95 : .46))) continue; balls.push({ p: q, r: mix(.17, .115, (p.y - Y0) / 7.6), k: 0, h: litAt(q), kind: n % 5 < 3 ? 'velvet' : 'protea' }); n++; }
    for (let i = glass; i < balls.length; i++) balls[i].col = [.42, .008, .022, 0]; }
  balls.forEach((b, i) => { if (b.kind) return; b.kind = kinds[i % 13]; b.col = cols[pick[(i * 7 + 3) % 10]]; if (b.kind === 'drop') b.r *= .92; if (b.kind === 'cone') b.r *= 1.05; if (b.kind === 'flake') { b.r *= 1.2; b.col = [.5, .01, .03, 0]; } if (b.kind === 'protea') b.r *= 1.25; });
  balls.forEach(b => { const c = b.p.clone(), o = V(c.x, 0, c.z).normalize(); b.tied = b.kind === 'protea' || b.kind === 'velvet'; b.yaw = b.tied || b.kind === 'flake' ? (-Math.atan2(c.x, c.z) + (b.h * 97 % 1 - .5) * .5) / 6.28 : null; if (b.tied) c.addScaledVector(o, .07); else c.y -= b.r * 1.3; b.c = c; glow(c, out); b.e = Math.min(out.e, 26); b.near = near4(c); });
  for (const kind of ['ball', 'melon', 'drop', 'band', 'cone', 'protea', 'flake', 'velvet']) {
    const L = balls.filter(b => b.kind === kind), g = inst(model(kind), L.length);
    ia(g, 'iP', L.flatMap(b => [b.c.x, b.c.y, b.c.z, b.r]), 4); ia(g, 'iC', L.flatMap(b => b.col), 4); ia(g, 'iL', L.flatMap(b => { const k = rnd(); return [b.e, b.h, b.yaw === null ? k : b.yaw]; }), 3); for (let k = 0; k < 4; k++) ia(g, 'b' + k, L.flatMap(b => [b.near[k].p.x, b.near[k].p.y, b.near[k].p.z, b.near[k].h]), 4); ia(g, 'iR', L.map(() => -99), 1); g.attributes.iR.setUsage(T.DynamicDrawUsage); L.forEach((b, i) => { b.ring = [g.attributes.iR, i]; });
    orn.push(add(tree, g, mat(`attribute vec4 iP,iC,aC,b0,b1,b2,b3; attribute vec3 iL; attribute float iR; varying vec3 vN,vP,vL,vQ; varying vec4 vC,vT,v0,v1,v2,v3; varying float vRing;
void main(){float dt=uT-iR, a=dt<6.&&dt>0.?.5*exp(-dt*.9)*sin(dt*7.):0.; a+=.02*sin(uT*1.1+iL.z*30.);
  float ya=iL.z*6.28; vec3 q=position,n=normal; q.xz=mat2(cos(ya),sin(ya),-sin(ya),cos(ya))*q.xz; n.xz=mat2(cos(ya),sin(ya),-sin(ya),cos(ya))*n.xz; vQ=position;
  q*=iP.w; float top=iP.w*${kind === 'protea' || kind === 'velvet' ? '.3' : '1.3'}; q.y-=top; float s=sin(a),c=cos(a); q.xy=mat2(c,s,-s,c)*q.xy; q.y+=top; n.xy=mat2(c,s,-s,c)*n.xy;
  vec4 w=modelMatrix*vec4(q+iP.xyz,1.); vP=w.xyz; vN=mat3(modelMatrix)*n; vC=iC; vT=aC; vL=iL; mat3 R=mat3(modelMatrix); v0=vec4(R*b0.xyz,b0.w); v1=vec4(R*b1.xyz,b1.w); v2=vec4(R*b2.xyz,b2.w); v3=vec4(R*b3.xyz,b3.w); vRing=dt>0.?exp(-dt*1.6):0.; gl_Position=projectionMatrix*viewMatrix*w;}`,
      REFL + GLINT + `varying vec3 vN,vP,vL,vQ; varying vec4 vC,vT,v0,v1,v2,v3; varying float vRing; uniform mat3 uTree;
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP); if(dot(n,v)<0.)n=-n; vec3 r=reflect(-v,n); float on=smoothstep(vL.y,vL.y+.02,uP), nv=max(0.,dot(n,v)), id=floor(vT.a*17.+.5);
  vec3 own=pow(vT.rgb,vec3(2.2)), base=vC.rgb; float me=vC.a, lod=.4, gl=1.; if(id==10.){base=vec3(.9,.58,.24);me=1.;lod=1.6;} if(id==11.){base=own;me=0.;lod=5.;gl=.12;} bool soft=id==13.||id==1.; if(id==13.){base=own*mix(vec3(1.),own,.55)*vec3(1.,.80,1.02);me=0.;lod=5.;gl=.10;} if(id==1.){base=own;me=0.;lod=3.;gl=.8;}
  float sp=0.; if(id==5.){base=vec3(.92,.62,.28);me=.4;lod=4.; vec2 c=floor(vec2(atan(vQ.x,vQ.z)*26.,vQ.y*40.)); float k=h21(c); sp=pow(max(0.,sin(k*40.+dot(v,vec3(9.,14.,7.))*3.+uT*.4)),18.)*2.5;}
  vec3 f0=mix(vec3(.05)+base*.35,base,me), F=(f0+(1.-f0)*pow(1.-nv,5.))*gl;
  vec3 c=F*refl(r,vP,lod)*(1.+vRing*1.5);
  vec3 body=id==11.?base*2.2:soft?base*1.9:base*(1.-me*.65); if(soft)gl=0.; vec4 g=bulbIn(v0,vP,n,r)+bulbIn(v1,vP,n,r)+bulbIn(v2,vP,n,r)+bulbIn(v3,vP,n,r);
  c+=body*WARM*(g.y*.075+vL.x*(soft?.017*(.55+.45*n.y):.0055)*on*(.35+.65*(soft?1.:1.-nv)))+mix(vec3(.5),base,me*.8)*WARM*g.x*(id==5.||id==11.||soft?.05:1.); c+=body*vec3(.05,.07,.12)*(.35+.65*max(0.,n.y))*.7; c+=base*sp*(on+.05)*WARM*1.6; c+=base*vRing*.25;
  vec3 cd=(uTree*vec3(.93,.92,3.42))-vP; float cq=dot(cd,cd); vec3 ce=(uTree*vec3(-.72,.68,3.44))-vP; float t1=max(0.,dot(cd,r)),t2=max(0.,dot(ce,r)); vec3 m1=cd-r*t1,m2=ce-r*t2; m1.y*=.5; m2.y*=.5;
  c+=mix(vec3(.5),base,me*.7)*uCandle*(id==5.||id==11.||soft?.03:1.)*vec3(1.,.62,.26)*(5.*exp(-dot(m1,m1)*260.)+4.*exp(-dot(m2,m2)*260.)+.10*exp(-dot(m1,m1)*9.)); c+=body*uCandle*vec3(1.,.5,.17)*.35*max(0.,dot(n,cd)/sqrt(cq))/(.4+cq);
  vec3 sd=(uTree*uSpark)-vP; float q=dot(sd,sd); c+=body*vec3(1.,.66,.36)*uSparkI*1.1/(.25+q)*max(0.,dot(n,sd)/sqrt(q))+F*uSparkI*pow(max(0.,dot(r,sd)/sqrt(q)),120.)*6./(.2+q);
  gl_FragColor=vec4(c*(.6+.4*smoothstep(-1.,.4,n.y)),1.);}`, { uniforms: Object.assign({ uTree: treeR }, E) })));
  }
}

/* ---------- strings of gold beads, hung from tip to tip ---------- */
{
  const tips = sprays.filter(b => b.s > .8).map(tipOf), reach = (a, y) => { let best = 0; for (const p of tips) { if (Math.abs(p.y - y) > .3) continue; let d = Math.atan2(p.x, p.z) - a; d -= TAU * Math.round(d / TAU); const r = Math.hypot(p.x, p.z); if (Math.abs(d) * r < .3 && r > best) best = r; } return best || envR(y) * .95; };
  const P = [], L = [], B = [], out = {}, gap = small ? .1 : .082; let N = 0;
  const hooks = []; const turns = 6.5; let a = .4, y = 1.35; while (y < 7.7) { const r = envR(y), da = clamp(.95 / r, .3, 1.25); hooks.push([a, y]); a += da; y += da / TAU * (6.5 / turns); }
  const raw = hooks.map(([a, y]) => reach(a, y)), R = raw.map((r, i) => clamp((r * 2 + (raw[i - 1] || r) + (raw[i + 1] || r)) / 4, envR(hooks[i][1]) * .84, envR(hooks[i][1]) * .95));
  for (let i = 0; i + 1 < hooks.length; i++) { const [a0, y0] = hooks[i], [a1, y1] = hooks[i + 1], r0 = R[i], r1 = R[i + 1], len = (a1 - a0) * (r0 + r1) / 2 * 1.06, n = Math.round(len / gap);
    for (let k = 0; k < n; k++) { const t = k / n, an = mix(a0, a1, t), yy = mix(y0, y1, t) - .13 * Math.min(1, len) * 4 * t * (1 - t), rr0 = mix(r0, r1, t) * (1 - .07 * 4 * t * (1 - t)), p = V(Math.sin(an) * rr0, yy, Math.cos(an) * rr0); glow(p, out); P.push(p.x, p.y, p.z, k % 6 ? .0235 : .038); L.push(Math.min(30, out.e), litAt(p)); { let q = 1e9, w; for (const b of bulbs) { const d = b.p.distanceToSquared(p); if (d < q) { q = d; w = b; } } B.push(w.p.x, w.p.y, w.p.z, w.h); } N++; } }
  const g = inst(new T.SphereGeometry(1, 8, 6), N); ia(g, 'iP', P, 4); ia(g, 'iL', L, 2); ia(g, 'b0', B, 4);
  orn.push(add(tree, g, mat(`attribute vec4 iP,b0; attribute vec2 iL; varying vec3 vN,vP,vL; varying vec4 v0; void main(){v0=vec4(mat3(modelMatrix)*b0.xyz,b0.w); vec4 w=modelMatrix*vec4(position*iP.w+iP.xyz,1.); vP=w.xyz; vN=mat3(modelMatrix)*position; vL=vec3(iL,step(.03,iP.w)); gl_Position=projectionMatrix*viewMatrix*w;}`,
    REFL + GLINT + `varying vec3 vN,vP,vL; varying vec4 v0; void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP),r=reflect(-v,n); float nv=max(0.,dot(n,v)); float on=smoothstep(vL.y,vL.y+.02,uP); vec3 g=mix(vec3(1.,.68,.33),vec3(.95,.86,.74),vL.z); vec4 b=bulbIn(v0,vP,n,r); vec3 c=g*refl(r,vP,1.5)*1.1+g*WARM*(b.y*.05+b.x*.8+vL.x*on*(.003+.022*pow(max(0.,dot(n,normalize(v+vec3(-.35,.75,0.)))),14.)))+g*vec3(.02,.026,.04)*(.5+.5*n.y); c*=.35+.65*nv; gl_FragColor=vec4(c,1.);}`, { uniforms: Object.assign({}, E) })));
}

/* ---------- trunk and the wood of the branches ---------- */
add(tree, new T.CylinderGeometry(.05, .2, Y1 - BASE, 12).translate(0, (Y1 + BASE) / 2, 0), mat(`varying vec3 vP,vN; void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `varying vec3 vP,vN; void main(){float a=atan(vP.x,vP.z),b=vn(vec2(a*6.,vP.y*2.4)),k=smoothstep(.35,.6,abs(fract(a*2.2+vn(vec2(vP.y*3.,a*2.)))-.5)*2.); gl_FragColor=vec4(vec3(.055,.032,.02)*(.35+b)*(.5+.6*k)*floorLight(vP,normalize(vN))*.6,1.);}`));
{
  const p = [], n = [], l = [], out = {}; for (const b of boughs) { const m = b.pts.length; for (let i = 0; i + 1 < m; i++) { const A = b.pts[i], B = b.pts[i + 1], ra = mix(.03, .008, i / m), rb = mix(.03, .008, (i + 1) / m), f = B.clone().sub(A).normalize(), s = V().crossVectors(V(0, 1, 0), f).normalize(), u = V().crossVectors(f, s); glow(A, out); const ea = out.e; glow(B, out); const eb = out.e, h = litAt(A);
    for (let k = 0; k < 4; k++) { const d = q => s.clone().multiplyScalar(Math.cos(q * PI / 2)).addScaledVector(u, Math.sin(q * PI / 2)), d0 = d(k), d1 = d(k + 1), v = [[A, d0, ra, ea], [A, d1, ra, ea], [B, d1, rb, eb], [A, d0, ra, ea], [B, d1, rb, eb], [B, d0, rb, eb]]; for (const [o, e, r, g] of v) { p.push(o.x + e.x * r, o.y + e.y * r, o.z + e.z * r); n.push(e.x, e.y, e.z); l.push(g, h); } } } }
  add(tree, pts(p, { normal: [n, 3], iL: [l, 2] }), mat(`attribute vec2 iL; varying vec3 vC; void main(){vec3 p=position; float on=smoothstep(iL.y,iL.y+.02,uP); vec3 sd=uSpark-p; float q=dot(sd,sd); vC=vec3(.052,.034,.021)*(WARM*iL.x*.05*on+vec3(1.,.68,.36)*uSparkI*1.4/(.1+q)+vec3(.012,.018,.03)); vC*=.55+.45*normal.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, `varying vec3 vC; void main(){gl_FragColor=vec4(vC,1.);}`));
}

/* ---------- star ---------- */
{
  const g = model('star'); g.scale(1.12, 1.12, 1.12); g.translate(0, STAR_Y, 0);
  add(tree, g, mat(`varying vec3 vN,vP,vO; void main(){vO=position-vec3(0.,${STAR_Y},0.);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    REFL + `varying vec3 vN,vP,vO; void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP); if(dot(n,v)<0.)n=-n; vec3 r=reflect(-v,n),g=vec3(1.,.64,.25);
  float f=.5+.5*dot(n,normalize(vec3(-.5,.7,.6))); vec3 c=g*(refl(r,vP,1.2)*1.1+vec3(.07,.085,.13)*f);
  float k1=pow(max(0.,dot(n,normalize(vec3(-.62,.62,.48)))),3.),k2=pow(max(0.,dot(n,normalize(vec3(.75,.05,.65)))),4.),k3=max(0.,dot(n,normalize(vec3(.1,-.85,.5)))); float d=length(vO.xy),heart=exp(-d*d*42.);
  c+=uFull*(vec3(1.,.66,.29)*k1*1.0+vec3(1.,.58,.22)*k2*.7+vec3(1.,.38,.10)*(.16+.45*k3)+vec3(1.,.72,.38)*heart*.9+vec3(1.,.86,.6)*pow(max(0.,dot(r,normalize(vec3(-.3,.5,.8)))),30.)*2.); gl_FragColor=vec4(c,1.);}`, { uniforms: Object.assign({}, E) }));
  add(tree, pts([0, STAR_Y, 0]), mat(`void main(){vec4 mv=modelViewMatrix*vec4(position,1.);mv.z+=.6;gl_Position=projectionMatrix*mv;gl_PointSize=min(1000.,uPx*(5.2+(uIgn>0.?5.*exp(-uIgn*.9):0.))/-mv.z);}`,
    `void main(){vec2 p=(gl_PointCoord-.5)*2.; float d=length(p); if(d>1.||uFull<.002)discard; float fade=(1.-d)*(1.-d); vec2 a=abs(p), q=abs(mat2(.7071,.7071,-.7071,.7071)*p);
  float ray=exp(-a.x*70.)*exp(-a.y*3.4)+exp(-a.y*70.)*exp(-a.x*4.6)+.35*(exp(-q.x*90.)*exp(-q.y*8.)+exp(-q.y*90.)*exp(-q.x*8.));
  float s=.9+.1*sin(uT*2.1); gl_FragColor=vec4(vec3(1.,.74,.42)*uFull*s*fade*(ray*1.0*smoothstep(.03,.24,d)+.075*exp(-d*4.)+.03*exp(-d*2.)),1.);}`, Object.assign({ depthTest: false }, ADD)), 7, T.Points);
}

/* ---------- the parcel with your name on it ---------- */
const label = document.createElement('canvas'); label.width = 1024; label.height = 640; const labelTex = new T.CanvasTexture(label); labelTex.colorSpace = T.NoColorSpace; labelTex.anisotropy = 8; labelTex.generateMipmaps = true; labelTex.minFilter = T.LinearMipmapLinearFilter;
function drawLabel(to, from, day) {
  const x = label.getContext('2d'); x.setTransform(1.6, 0, 0, 1.6, 0, 0); x.fillStyle = '#efe6d3'; x.fillRect(0, 0, 640, 400); x.strokeStyle = '#2a211a'; x.lineWidth = 3; x.strokeRect(14, 14, 612, 372); x.lineWidth = 1.2; x.strokeRect(22, 22, 596, 356); x.fillStyle = '#2a211a'; x.fillRect(22, 268, 596, 1.6); x.save(); x.strokeStyle = 'rgba(42,33,26,.5)'; x.lineWidth = 1.6; for (let i = 0; i < 5; i++) { x.beginPath(); for (let q = 0; q <= 120; q += 4) x.lineTo(396 + q, 64 + i * 13 + 4.5 * Math.sin(q * .11 + .6)); x.stroke(); } x.restore();
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const line = (t, max, width, y) => { let q = max + 4; do { q -= 4; x.font = q + 'px "Petit Formal Script","Noto Serif SC","Songti SC",serif'; } while (x.measureText(t).width > width && q > 24); x.fillText(t, 44, y); };
  line(to, 104, 440, from ? 150 : 180); if (from) line(from, 66, 500, 238);
  x.font = '500 34px "Alegreya Sans","Noto Serif SC",sans-serif'; x.fillText(day, 44, 340);
  let X = 396, k = 0; const t = to + '25122026'; while (X < 590) { const w = 2 + (t.charCodeAt(k % t.length) * (k + 3)) % 4 * 1.8; if (k % 2 === 0) x.fillRect(X, 292, w, 72); X += w + 1.5; k++; }
  // a red stamp, a little crooked
  x.save(); x.translate(545, 92); x.rotate(.16); x.strokeStyle = x.fillStyle = 'rgba(160,24,30,.78)'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 42, 0, 7); x.stroke(); x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 27, a = i / 10 * TAU; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.fill(); x.restore();
  labelTex.needsUpdate = true;
}
const flaps = [], uDust = { value: 0 };
{
  const par = new T.Group(); par.position.copy(PARCEL); par.rotation.y = -.1; tree.add(par);
  const W = 1.12, H = .74, D = .84, long = model('flapL'), short = model('flapS');
  const hinge = (x, y, z, ry, geo, s) => { const o = new T.Group(), h = new T.Group(); o.position.set(x, y, z); o.rotation.y = ry; par.add(o); o.add(h); add(h, geo, stuffLoose); flaps.push([h, s]); };
  hinge(0, H + .010, D / 2 - .004, 0, long, 0); hinge(0, H + .010, -D / 2 + .004, PI, long, 0); hinge(W / 2 - .004, H - .003, 0, PI / 2, short, 1); hinge(-W / 2 + .004, H - .003, 0, -PI / 2, short, 1);
  add(par, model('sash'), stuffSash);
  { const n = small ? 380 : 620, P = [], A = []; for (let i = 0; i < n; i++) { const x = rr(-.57, .57), bow = i % 3; P.push(bow ? rr(-.34, .34) : x, bow ? H + rr(.02, .24) : Math.abs(x) > .5 ? rr(0, H) : H + .03, bow ? rr(-.24, .24) : rr(-.06, .06)); A.push(rnd(), rnd(), rnd(), rnd()); }
    add(par, pts(P, { aA: [A, 4] }), mat(`attribute vec4 aA; uniform float uDust; varying float vA; void main(){float t=uDust-aA.x*.55; vec3 p=position; float k=1.-exp(-max(t,0.)*1.5); vec3 d=normalize(vec3(aA.y-.5,.35+aA.z*.9,aA.w-.42)); p+=d*k*(.35+1.5*aA.z*aA.w)+vec3(sin(t*2.1+aA.y*20.)*.10,t*.12,cos(t*1.7+aA.z*20.)*.10)*k; vA=smoothstep(0.,.06,t)*exp(-max(t,0.)*(1.1+aA.y))*(.55+.45*sin(uT*(5.+aA.w*8.)+aA.x*50.)); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.5,uPx*.034*(.4+aA.w)/-mv.z);}`,
      `varying float vA; void main(){if(vA<.01)discard; float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(vec3(1.,.66,.28)*vA*(1.-d)*(1.-d)*7.,1.);}`, Object.assign({ uniforms: { uDust } }, ADD)), 6, T.Points); }
  const lb = add(par, new T.PlaneGeometry(.86, .5375, 8, 1), mat(`varying vec3 vP,vN,vQ; varying vec2 vUv; uniform mat4 uInv; void main(){vUv=uv;vec3 q=position; q.z+=.010*pow(max(0.,uv.x-.72)/.28,2.)*uv.y; vQ=q+vec3(-.02,${(H * .5).toFixed(3)},0.); vec4 w=uInv*modelMatrix*vec4(q,1.);vP=w.xyz;vN=mat3(uInv)*mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    BAKED + `uniform sampler2D uTex; uniform vec3 uA,uB; varying vec3 vP,vN,vQ; varying vec2 vUv; void main(){vec3 a=texture2D(uTex,vUv).rgb; a=pow(a,vec3(2.2)); a*=.92+.1*vn(vUv*vec2(300.,190.)); vec3 q=vec3(vQ.xy,1.); vec3 n=normalize(vN); vec3 e=uLM>.5?baked(vec2(dot(uA,q),dot(uB,q)))+moving(vP,n):floorLight(vP,n); gl_FragColor=vec4(a*.82*e,1.);}`, { uniforms: Object.assign({ uTex: { value: labelTex }, uInv: invU, uA: { value: V(...window.MODELS.label.slice(0, 3)) }, uB: { value: V(...window.MODELS.label.slice(3)) } }, LM) })); lb.position.set(-.02, H * .5, D / 2 + .004);
  add(par, pts([0, H * .8, 0]), mat(`void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(900.,uPx*2.6/-mv.z);}`, `void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=length(p);if(d>1.||uBox<.002)discard;gl_FragColor=vec4(vec3(1.,.6,.26)*uBox*(1.-d)*(1.-d)*(.9*exp(-d*5.)+.08)*1.2,1.);}`, ADD), 6, T.Points);
}

/* ---------- candles: three on the stone, the rest out on the water ---------- */
{
  const FL = `varying float vOn,vS; void main(){if(vOn<.003)discard; vec2 p=(gl_PointCoord-.5)*2.; p.y=-p.y; float d=length(p); if(d>1.)discard; float fl=.9+.1*sin(uT*8.+vS)*sin(uT*5.1+vS*2.); vec2 q=p*vec2(9.5,4.3); q.y+=.35; q.x+=.35*sin(uT*4.+vS)*max(0.,q.y)*.35; q.x/=max(.1,1.-.66*smoothstep(-.4,1.15,q.y)); float L=length(q), f=smoothstep(1.,.3,L), blue=smoothstep(1.,.6,length((p+vec2(0.,.26))*vec2(13.,11.)));
  vec3 c=mix(vec3(1.,.36,.07),vec3(1.,.74,.36),f)*f*(2.6+4.*smoothstep(-.9,.2,q.y))+vec3(.1,.22,.9)*blue*.07+vec3(1.,.48,.17)*(.26*exp(-d*6.)+.035)*(1.-d)*(1.-d); gl_FragColor=vec4(c*vOn*fl,1.);}`;
  const near = [[.93, .3 + .46, 3.40, 1.2], [1.16, .3 + .27, 3.20, 1.0], [-.72, .3 + .22, 3.42, 1.0]];
  add(tree, pts(near.flatMap(c => c.slice(0, 3)), { aS: [near.map(c => c[3]), 1] }), mat(`attribute float aS; varying float vOn,vS; void main(){vec3 b=position; b.y+=.125*aS; vec4 mv=modelViewMatrix*vec4(b,1.); mv.z+=.1; vOn=uCandle; vS=position.x*7.; gl_Position=projectionMatrix*mv; gl_PointSize=max(5.,uPx*1.2*aS/-mv.z);}`, FL, ADD), 5, T.Points);
  for (const [x, y, z, k] of near) add(tree, new T.SphereGeometry(1, 10, 10).scale(.062 * k, .135 * k, .02).translate(x, y + .10 * k, z - .02), new T.MeshBasicMaterial({ colorWrite: false }), 3);
  const fl = []; let guard = 0; while (fl.length < (small ? 84 : 120) && guard++ < 9000) {
    const z = 15 - 75 * Math.pow(rnd(), 1.25), half = z > 0 ? 9 : 9 + -z * .42, p = V(rr(-half, half), 0, z), r = Math.hypot(p.x, p.z);
    if (r < 4.9 || (Math.abs(p.x) < 2.6 && z > 4)) continue; if (fl.every(q => q.distanceTo(p) > 1 + Math.max(0, -z) * .06)) fl.push(p); }
  const g = inst(model('tea'), fl.length); ia(g, 'iP', fl.flatMap(p => [p.x, .02, p.z, Math.hypot(p.x, p.z)]), 4);
  const on = `float lit(float r){return uIgn>0.?smoothstep(0.,.5,uIgn*8.5-r+2.):0.;} vec3 bob(vec3 p){return p+vec3(sin(uT*.23+p.z)*.12,.02*sin(uT*1.3+p.x*3.),cos(uT*.19+p.x)*.12);}`;
  add(scene, g, mat(on + `attribute vec4 iP; varying float vY,vOn; varying vec3 vN; void main(){vec3 p=position*1.35+bob(iP.xyz); vY=position.y; vOn=lit(iP.w); vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vY,vOn; varying vec3 vN; void main(){vec3 c=vec3(.8,.66,.46)*(vec3(.010,.015,.026)*(.6+.4*vN.y)+vOn*vec3(1.,.44,.13)*(.18+1.1*pow(clamp(vY/.08,0.,1.),2.)+.8*step(.5,vN.y))); gl_FragColor=vec4(c,1.);}`));
  add(scene, pts(fl.flatMap(p => [p.x, .02, p.z]), { aR: [fl.map(p => Math.hypot(p.x, p.z)), 1] }), mat(on + `attribute float aR; varying float vOn,vS; void main(){vec3 b=bob(position); b.y+=.2; vec4 mv=viewMatrix*vec4(b,1.); mv.z+=.12; vOn=lit(aR); vS=position.x*7.+position.z; gl_Position=projectionMatrix*mv; gl_PointSize=max(5.,uPx*1.6/-mv.z);}`, FL, ADD), 5, T.Points);
}

/* ---------- the light you carry up, and its tail ---------- */
{
  const n = small ? 300 : 460, s = [], a = []; for (let i = 0; i < n; i++) { const k = i / n; a.push(k, rnd(), rnd(), rnd()); s.push(0, 0, 0); }
  add(tree, pts(s, { aA: [a, 4] }), mat(`attribute vec4 aA; varying float vA; varying float vH; uniform float uTail;
vec3 path(float p){float q=clamp((p-.05)/.93,0.,1.);float y=mix(${Y0},${Y1},q);float a=q*${(TURNS * TAU).toFixed(4)};float r=${RMAX}*pow(clamp(1.-q,0.,1.),.9)+.38;vec3 o=vec3(sin(a)*r,y,cos(a)*r);
  if(p<.05)o=mix(vec3(${PARCEL.x},2.1,${(PARCEL.z + .2).toFixed(2)}),o,smoothstep(0.,.05,p)); if(p>.95)o=mix(o,vec3(0.,${STAR_Y},0.),smoothstep(.95,1.,p)); return o;}
void main(){float k=aA.x; vec3 p; float e; if(k<.004){p=uSpark;e=1.;vH=1.;}else{float back=k*k*.13*uTail; float pp=max(0.,uP-back); p=path(pp); vec3 j=vec3(aA.y,aA.z,aA.w)-.5; float w=.05+k*.62; p+=j*w*(.5+uTail)+vec3(0.,-.5*k*k,0.)+.05*sin(uT*3.*(aA.yzw+.4)+aA.w*30.); if(uTail<.05)p=uSpark+j*.55*(.4+k)+.12*sin(uT*2.*(aA.yzw+.3)+aA.y*40.); e=pow(1.-k,1.6)*(.35+.65*step(.4,fract(aA.w*7.+uT*1.7)));vH=0.;}
  vA=e*uSparkI; vec4 mv=modelViewMatrix*vec4(p,1.); mv.z+=.1; gl_Position=projectionMatrix*mv; gl_PointSize=max(1.5,uPx*mix(.055*(.6+aA.y),1.5,vH)/-mv.z);}`,
    `varying float vA,vH; void main(){if(vA<.003)discard; float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; vec3 c=vH>.5?vec3(1.,.8,.52)*(smoothstep(.13,.04,d)*14.+1.1*exp(-d*8.)*(1.-d)):vec3(1.,.68,.32)*(1.-d)*2.4; gl_FragColor=vec4(c*vA,1.);}`, Object.assign({ uniforms: { uTail: { value: 0 } } }, ADD)), 6, T.Points);
}
const tail = tree.children[tree.children.length - 1].material.uniforms.uTail;

/* ---------- gold that rises once the tree is lit ---------- */
{
  const n = small ? 260 : 420, a = [], z = []; for (let i = 0; i < n; i++) { a.push(rnd(), rnd(), rnd(), rnd()); z.push(0, 0, 0); }
  add(scene, pts(z, { aA: [a, 4] }), mat(`attribute vec4 aA; varying float vA; void main(){float life=fract(aA.x+uT*(.018+.02*aA.y)); float a=aA.z*6.28318+uT*.05*(aA.w-.5)+life*1.5; float r=.6+3.9*pow(aA.w,.7)*(1.-.45*life); vec3 p=vec3(sin(a)*r,.25+life*9.5,cos(a)*r); p.xz+=.4*sin(uT*.4*(aA.yx+.5)+aA.zw*20.);
  float b=uIgn>0.?smoothstep(.2,2.5,uIgn):0.; float burst=uIgn>0.&&aA.y<.45?exp(-uIgn*.75):0.; if(burst>.02){float t=uIgn; vec3 d=normalize(aA.xzw-.5); p=vec3(0.,${STAR_Y},0.)+d*(6.5*(1.-exp(-t*1.4))*(.4+aA.w))+vec3(0.,-.55*t*t,0.); b=burst*2.2;}
  vA=b*smoothstep(0.,.1,life)*smoothstep(1.,.35,life)*(.45+.55*sin(uT*(1.+aA.y*2.)+aA.z*50.)); if(burst>.02)vA=b; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.5,uPx*(burst>.02?.07:.052)*(.4+aA.y)/-mv.z);}`,
    `varying float vA; void main(){if(vA<.01)discard; float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(vec3(1.,.60,.24)*vA*(1.-d)*(1.-d)*3.4,1.);}`, ADD), 6, T.Points);
  const beam = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
  add(scene, beam, mat(`varying vec2 vUv; void main(){vUv=uv; vec4 b=viewMatrix*vec4(0.,${STAR_Y},0.,1.); vec4 t=viewMatrix*vec4(0.,${STAR_Y + 46},0.,1.); vec4 p=mix(b,t,uv.y); p.x+=(uv.x-.5)*2.6*(1.+uv.y*2.); gl_Position=projectionMatrix*p;}`,
    `varying vec2 vUv; void main(){float b=uIgn>0.?smoothstep(0.,.25,uIgn)*(exp(-uIgn*.55)):0.; if(b<.004)discard; float x=abs(vUv.x-.5)*2.; float g=exp(-x*x*60.)*.55+exp(-x*8.)*.3; float up=smoothstep(uIgn*1.4,uIgn*1.4-.4,vUv.y); gl_FragColor=vec4(vec3(1.,.76,.46)*b*g*up*(1.-vUv.y)*(1.-smoothstep(.7,1.,x))*.9,1.);}`, Object.assign({}, ADD)), 4);
}

/* ---------- sky ---------- */
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; const flat = new T.Scene(); flat.add(quad); const ortho = new T.Camera();
const FSV = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: FSV, fragmentShader: safe(`varying vec2 vUv;` + fs), uniforms: u, depthTest: false, depthWrite: false });
const blit = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(flat, ortho); };
const dirOf = (az, el) => V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
/* The real southern stars, seen from 26.2 S and turned as they stand at sidereal time LST; the whole sky is then lowered in one piece so that the Southern Cross hangs beside the star of the tree. */
const CX = .076, CY = innerWidth < innerHeight ? .212 : .24, LST = 11.8, starAt = (() => { const D = PI / 180, la = -26.2 * D;
  const raw = (ra, de) => { const h = (LST - ra) * 15 * D, d = de * D, e = Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(h); return V(-Math.cos(d) * Math.sin(h), e, -(Math.sin(d) * Math.cos(la) - Math.cos(d) * Math.cos(h) * Math.sin(la))); };
  const c = raw(12.5, -60), Y = V(0, 1, 0), a0 = Math.atan2(c.x, -c.z), e0 = Math.asin(c.y); return (ra, de) => raw(ra, de).applyAxisAngle(Y, a0).applyAxisAngle(V(1, 0, 0), CY - e0).applyAxisAngle(Y, -CX).normalize(); })();
const NB = starAt(12.857, 27.13), CRUX = starAt(12.5, -60), ALONG = V().crossVectors(CRUX.clone().addScaledVector(NB, -CRUX.dot(NB)).normalize(), NB).normalize(); if (ALONG.y < 0) ALONG.negate(); // pole of the Milky Way, and the way it climbs
const ACROSS = V().crossVectors(NB, ALONG).normalize(); if (ACROSS.dot(CRUX) < 0) ACROSS.negate();
const skyRT = new T.WebGLRenderTarget(small ? 2560 : 4096, small ? 1024 : 1536, { type: HF, depthBuffer: false });
blit(new T.ShaderMaterial({ depthTest: false, vertexShader: FSV, uniforms: Object.assign({ nb: { value: NB } }, U), fragmentShader: HEAD + `varying vec2 vUv; uniform vec3 nb;
float fb3(vec3 d,float s){return fbm(d.xy*s+d.z*s*.7+7.)*.55+fbm(d.yz*s*1.1-d.x*s*.6+19.)*.45;}
float ridge(float a,float s,float o){float h=0.,k=.5; for(int i=0;i<5;i++){h+=k*(1.-abs(2.*vn(vec2(a*s,o))-1.));s*=2.03;k*=.48;o+=7.;}return h;}
void main(){float az=(vUv.x-.5)*1.9, el=(vUv.y*.85-.05); vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
  float e=max(el,0.); float az2=az-.0;
  vec3 top=vec3(.0035,.0065,.018), mid=vec3(.010,.017,.045), low=vec3(.026,.030,.062), hz=vec3(.26,.105,.05);
  vec3 c=mix(mid,top,smoothstep(.12,.9,e)); c=mix(low,c,smoothstep(0.,.16,e)); float g=.55+.45*cos(az+.5); c=mix(c,hz,exp(-e*24.)*.8*g);
  float r0=.030+.105*ridge(az,2.3,47.)*(.60+.40*sin(az*2.1+.4)), r1=.012+.085*ridge(az,3.6,3.)*(.55+.45*sin(az*3.+1.9)), r2=.002+.040*ridge(az,7.,31.), rs=r2;
  float tr=0.; for(int i=0;i<3;i++){float n=230.+float(i)*117., x=az*n+float(i)*3.7, k=floor(x), f=abs(fract(x)-.5)*2.; float hh=h21(vec2(k,float(i)*7.+1.)); tr=max(tr,hh*hh*(.0085-.0016*float(i))*smoothstep(1.,.0,f*(1.1+hh)));} r2+=(tr+.0016*vn(vec2(az*900.,3.)))*smoothstep(.25,.6,vn(vec2(az*9.,71.)));
  float aa=.0011; vec3 haze=mix(vec3(.030,.030,.062),vec3(.105,.058,.074),g*.8);
  vec3 c0=mix(haze*1.15,vec3(.024,.027,.058),smoothstep(-.4,1.,(el-r1)/max(r0-r1,.012))), c1=mix(haze*.80,vec3(.013,.016,.036),smoothstep(-.3,1.,(el-rs)/max(r1-rs,.012))), c2=mix(vec3(.013,.013,.026),vec3(.0032,.0042,.0095),smoothstep(.0,.8,el/max(rs,.004)));
  float hi=max(r0,max(r1,r2)); float vis=smoothstep(hi-aa,hi+aa,el);
  c=mix(c,c0,smoothstep(r0+aa,r0-aa,el)); c=mix(c,c1,smoothstep(r1+aa,r1-aa,el)); c=mix(c,c2,smoothstep(r2+aa*.6,r2-aa*.6,el));
  gl_FragColor=vec4(c,vis);}` }), skyRT);
/* the Milky Way, painted once: star clouds, the dark lanes in front of them, the Coalsack beside the Cross and the pink glow of Carina */
const GA = .68, GE = .56, mwRT = new T.WebGLRenderTarget(small ? 2304 : 3584, small ? 960 : 1480, { type: HF, depthBuffer: false });
blit(new T.ShaderMaterial({ depthTest: false, vertexShader: FSV, uniforms: { nb: { value: NB }, al: { value: ALONG }, ac: { value: ACROSS }, sack: { value: starAt(12.62, -62.6) }, car: { value: starAt(10.75, -59.8) }, car2: { value: starAt(11.6, -61.6) } }, fragmentShader: safe(HEAD + `varying vec2 vUv; uniform vec3 nb,al,ac,sack,car,car2;
float rdg(vec2 p){float a=.5,s=0.; for(int i=0;i<5;i++){s+=a*(1.-abs(2.*vn(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+5.7;a*=.5;} return s;}
float hz(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);}
void main(){float az=(vUv.x*2.-1.)*${GA}, el=vUv.y*${GE}; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
  float b=dot(d,nb), l=atan(dot(d,al),dot(d,ac)); vec2 g=vec2(l,b);
  vec2 w=vec2(fbm(g*vec2(6.,9.)+3.),fbm(g*vec2(6.,9.)+17.))-.5; vec2 h=g+w*vec2(.07,.045);
  float cloud=fbm(h*vec2(7.,13.)+41.), fine=fbm(h*vec2(26.,40.)+9.), grain=fbm(g*260.+fine*2.), thr=rdg((h+.006*vec2(fine,cloud))*vec2(60.,92.)+5.);
  float wide=exp(-b*b/.030), band=exp(-(b+.012*sin(l*7.))*(b+.012*sin(l*7.))/.0062);
  float light=wide*.17*(.5+cloud)+band*(.16+1.75*cloud*cloud)*(.35+1.15*fine)*(.45+1.1*grain);
  float mid=b-.010+.030*(fbm(vec2(l*5.,3.))-.5)*2.; float rift=exp(-mid*mid/.0016);
  float web=smoothstep(.50,.80,rdg(h*vec2(9.,17.)+70.)), web2=smoothstep(.52,.82,rdg(h*vec2(23.,37.)+11.));
  float dust=clamp(rift*(.35+1.1*smoothstep(.38,.66,fbm(h*vec2(11.,20.)+88.)))+band*(.62*web+.50*web2+.42*smoothstep(.50,.80,thr)),0.,1.);
  vec3 q=d-sack; float sk=length(vec2(dot(q,al)*.8,dot(q,nb)*1.15))+.022*(fine-.5)+.018*(cloud-.5); dust=max(dust,.93*smoothstep(.058,.026,sk));
  vec3 tone=mix(vec3(.24,.38,.95),vec3(1.,.73,.47),clamp(band*(.05+1.45*cloud)+.22*sin(l*5.+1.),0.,1.)); tone=mix(tone,vec3(.66,.52,.95),.16*smoothstep(.45,.7,fbm(h*vec2(5.,8.)+200.))); tone=mix(tone,vec3(.72,.34,.26),clamp(dust*1.3-.25,0.,1.)*.55);
  vec3 c=tone*light*(1.-.90*dust);
  float n1=length(d-car)+.030*(fine-.5)+.022*(cloud-.5), n2=length(d-car2)+.024*(fine-.5), veil=.12+1.5*smoothstep(.36,.80,thr)*fine; vec3 pink=vec3(1.,.27,.36);
  c+=(pink*(.80*exp(-n1*n1/.00042)+.26*exp(-n1*n1/.0026)+.42*exp(-n2*n2/.00026))*veil+vec3(1.,.72,.62)*.8*exp(-n1*n1/.00005)*(.3+fine))*(1.-.45*smoothstep(.55,.8,web2));
  c+=pink*band*.13*smoothstep(.60,.80,fbm(h*vec2(17.,21.)+130.)); c+=vec3(.22,.55,1.)*band*.16*smoothstep(.60,.82,fbm(h*vec2(13.,24.)+330.))*(1.-dust);
  vec2 px=floor(gl_FragCoord.xy); float st=hz(px), dens=.004+.085*band*(1.-dust*.8)*(.3+cloud); if(st<dens)c+=mix(vec3(.6,.75,1.),vec3(1.,.8,.6),hz(px+7.))*(.16+1.5*pow(hz(px+3.),7.))*(.4+.8*band);
  c=max(mix(vec3(dot(c,vec3(.3,.5,.2))),c,1.42),0.);
  float edge=smoothstep(${GA},${GA}*.70,abs(az))*smoothstep(${GE},${GE}*.84,el)*smoothstep(.01,.13,el);
  gl_FragColor=vec4(max(c,0.)*edge,1.);}`) }), mwRT);
add(scene, new T.SphereGeometry(400, 48, 32), mat(`varying vec3 vD; void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition*vec3(1.,0.,1.),1.);gl_Position=p.xyww;}`,
  `varying vec3 vD; uniform sampler2D uSkyT,uGal; uniform vec3 uAl; void main(){vec3 d=normalize(vD); vec2 uv=vec2(atan(d.x,-d.z)/1.9+.5,(asin(clamp(d.y,-1.,1.))+.05)/.85); vec4 k4=textureLod(uSkyT,uv,0.); vec3 c=k4.rgb*uSky; float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)); vec2 g=vec2(az/${GA}*.5+.5,el/${GE});
  if(uMW>0.&&g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){ float up=dot(d,uAl)+.05*sin(az*23.+el*31.); float k=smoothstep(up-.16,up+.16,uMW*1.75-1.)*.94+.06; float land=k4.a; c+=textureLod(uGal,g,0.).rgb*k*land*.68; }
  gl_FragColor=vec4(c,1.);}`, { uniforms: { uSkyT: { value: skyRT.texture }, uGal: { value: mwRT.texture }, uAl: { value: ALONG } }, depthWrite: false }), -10);
/* the Cross, joined by a thread of light for a moment once the sky has come out */
{ const A = starAt(12.443, -63.10), B = starAt(12.795, -59.69), G = starAt(12.519, -57.11), D = starAt(12.252, -58.75), g = pts([A, G, B, D].flatMap(v => v.toArray()), { aK: [[0, 1, 0, 1], 1] });
  add(scene, g, mat(`attribute float aK; varying float vK; void main(){vK=aK; vec4 q=projectionMatrix*viewMatrix*vec4(position*380.+cameraPosition*vec3(1.,0.,1.),1.); gl_Position=q.xyww;}`, `varying float vK; void main(){float on=smoothstep(.0,1.8,uIgn-7.5), a=smoothstep(on*1.1,on*1.1-.1,vK)*step(.001,on)*(.10+.26*exp(-max(0.,uIgn-10.)*.35)); a*=smoothstep(0.,.12,vK)*smoothstep(1.,.88,vK); if(a<.004)discard; gl_FragColor=vec4(vec3(1.,.80,.52)*a,1.);}`, ADD), -8, T.LineSegments); }
/* one meteor, used again and again */
const met = { t: -99, next: 1e9, u: { uM0: { value: V(0, 1, 0) }, uM1: { value: V(.2, 1, 0) }, uMt: { value: -99 } } };
{ const g = pts([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0]); g.setIndex([0, 1, 2, 2, 1, 3]);
  add(scene, g, mat(`uniform vec3 uM0,uM1; uniform float uMt; varying vec2 vS; varying float vA; void main(){float t=(uT-uMt)/1.15; float hd=1.-pow(1.-clamp(t,0.,1.),1.6), tl=max(0.,hd-.42*smoothstep(0.,.3,t)); float k=mix(tl,hd,position.x); vec3 o=cameraPosition*vec3(1.,0.,1.);
  vec4 a=projectionMatrix*viewMatrix*vec4(normalize(mix(uM0,uM1,k))*380.+o,1.), h=projectionMatrix*viewMatrix*vec4(uM0*380.+o,1.), e=projectionMatrix*viewMatrix*vec4(uM1*380.+o,1.); float as=projectionMatrix[1][1]/projectionMatrix[0][0]; vec2 dr=(e.xy/e.w-h.xy/h.w)*vec2(as,1.); dr/=max(length(dr),1e-5); vec2 nn=vec2(-dr.y,dr.x)/vec2(as,1.);
  a.xy+=(nn*position.y*.013+dr/vec2(as,1.)*(position.x>.5?.012:0.))*a.w; vS=vec2(position.x,position.y); vA=t>0.&&t<1.35?smoothstep(0.,.08,t)*smoothstep(1.35,.75,t):0.; gl_Position=a.xyww;}`,
    `varying vec2 vS; varying float vA; void main(){if(vA<.004)discard; float w=mix(.05,.42,vS.x*vS.x); float c=exp(-vS.y*vS.y/(w*w*.12)); float hd=smoothstep(.90,.985,vS.x)*smoothstep(1.,.985,vS.x); vec3 k=mix(vec3(.42,.62,1.),vec3(1.,.92,.78),vS.x); gl_FragColor=vec4(k*vA*c*(pow(vS.x,2.6)*5.+hd*10.)*smoothstep(1.,.97,vS.x),1.);}`, Object.assign({ uniforms: met.u }, ADD)), -7); }
const wishMax = 24; let wishAttr, wishN = 0; const wishTo = [];
{
  const p = [], a = [], n = small ? 1500 : 2300; const put = (v, m, warm, big = 0) => { p.push(v.x, v.y, v.z); a.push(m, warm, rnd(), big); };
  let guard = 0; while (p.length < n * 3 && guard++ < 40000) { const v = V(rr(-1, 1), rr(0, 1), rr(-1, 1)); if (v.lengthSq() > 1 || v.lengthSq() < .01) continue; v.normalize(); if (v.y < .07) continue; const b = v.dot(NB); if (rnd() > .3 + .7 * Math.exp(-b * b / .03)) continue; put(v, .1 + .9 * Math.pow(rnd(), 7), rnd()); }
  { const m = small ? 3400 : 5600, G = () => (rnd() + rnd() + rnd() - 1.5) / 1.5; for (let i = 0; i < m; i++) { const l = rr(-.62, .56), v = ACROSS.clone().multiplyScalar(Math.cos(l)).addScaledVector(ALONG, Math.sin(l)).addScaledVector(NB, G() * .17).normalize(); if (v.y > .05) put(v, .05 + .5 * Math.pow(rnd(), 5), rnd()); } }
  // right ascension (h), declination (deg), magnitude, warmth: the Cross, Centaurus, Carina, Vela, Musca
  for (const [ra, de, mag, w] of [[12.443, -63.10, .77, .1], [12.795, -59.69, 1.25, .05], [12.519, -57.11, 1.63, 1], [12.252, -58.75, 2.8, .1], [12.356, -60.40, 3.6, .8], [14.660, -60.83, -.2, .7], [14.064, -60.37, .6, .1], [13.665, -53.47, 2.29, .1], [12.692, -48.96, 2.17, .2], [12.139, -50.72, 2.58, .1], [11.596, -63.02, 3.1, .2], [12.620, -69.14, 2.69, .1], [12.771, -68.11, 3.05, .1], [10.716, -64.39, 2.74, .1], [9.785, -65.07, 2.96, .4], [9.220, -69.72, 1.67, .2], [9.285, -59.28, 2.21, .5], [8.375, -59.51, 1.86, .9], [9.369, -55.01, 2.47, .1], [8.745, -54.71, 1.93, .2], [10.779, -49.42, 2.69, .7], [10.229, -70.04, 3.3, .1]]) {
    const v = starAt(ra, de); if (v.y > .03) put(v, clamp(2.9 - .72 * mag, .5, 3), w, mag < 2.3 || mag === 2.8 || mag === 3.6 ? 1 : 0);
  }
  add(scene, pts(p, { aS: [a, 4] }), mat(`attribute vec4 aS; varying vec4 vC; uniform sampler2D uSkyT; void main(){vec3 d=position; float open=textureLod(uSkyT,vec2(atan(d.x,-d.z)/1.9+.5,(asin(clamp(d.y,-1.,1.))+.05)/.85),0.).a; vec4 q=projectionMatrix*viewMatrix*vec4(d*380.+cameraPosition*vec3(1.,0.,1.),1.); gl_Position=q.xyww;
  float order=1.-d.y*.75+aS.z*.35; float on=uIgn>0.?smoothstep(order*1.6,order*1.6+1.,uIgn):0.; float tw=.78+.22*sin(uT*(1.5+aS.z*3.)+aS.z*90.); float ext=smoothstep(.05,.2,d.y);
  float m=aS.x*mix(aS.w>.5?.4:.24,1.,on)*tw*ext*open; vC=vec4(mix(vec3(.72,.84,1.),vec3(1.,.72,.45),aS.y*aS.y)*m,aS.w); gl_PointSize=aS.w>.5?uPx*(.013+.0062*aS.x):max(1.5,uPx*.0019*(.8+aS.x*1.9));}`,
    `varying vec4 vC; void main(){vec2 p=(gl_PointCoord-.5)*2.; float d=length(p); if(d>1.)discard; vec2 a=abs(p); float f=vC.a>.5?smoothstep(.2,.05,d)*3.+.3*exp(-d*7.)*(1.-d)+.5*(exp(-a.x*45.)*exp(-a.y*5.)+exp(-a.y*45.)*exp(-a.x*5.))*(1.-d):(1.-d)*(1.-d)*3.2; gl_FragColor=vec4(vC.rgb*f,1.);}`, Object.assign({ uniforms: { uSkyT: { value: skyRT.texture } } }, ADD)), -9, T.Points);
  const g = pts(new Array(wishMax * 3).fill(0), { aW: [new Array(wishMax).fill(-999), 1] }); wishAttr = g.attributes;
  add(scene, g, mat(`attribute float aW; varying float vA; void main(){float t=uT-aW, k=smoothstep(0.,6.5,t); vec3 a=vec3(0.,${STAR_Y},0.), far=position*380.+cameraPosition*vec3(1.,0.,1.); vec3 mid=a+vec3(sin(t*1.3)*.5*k,t*.55,cos(t*1.1)*.5*k);
  vec4 q0=projectionMatrix*viewMatrix*vec4(mid,1.), q1=projectionMatrix*viewMatrix*vec4(far,1.); vec2 s=mix(q0.xy/q0.w,q1.xy/q1.w,k*k); gl_Position=vec4(s,.999,1.); vA=aW<-900.?0.:smoothstep(0.,.6,t)*mix(1.6,.85+.15*sin(t*2.),k); gl_PointSize=uPx*mix(.05,.03,k);}`,
    `varying float vA; void main(){if(vA<.01)discard; vec2 p=(gl_PointCoord-.5)*2.; float d=length(p); if(d>1.)discard; vec2 a=abs(p); float f=smoothstep(.13,.03,d)*7.+.7*exp(-d*7.)*(1.-d)+.9*(exp(-a.x*50.)*exp(-a.y*4.)+exp(-a.y*50.)*exp(-a.x*4.))*(1.-d); gl_FragColor=vec4(vec3(1.,.82,.55)*f*vA,1.);}`, Object.assign({ depthTest: false }, ADD)), 8, T.Points);
}

/* ---------- a village on the far shore, dust in the candlelight, mist on the water ---------- */
{
  const p = [], a = []; for (let i = 0; i < 46; i++) { const c = [-.62, -.30, .24, .55][i % 4], an = c + (rnd() + rnd() - 1) * .13, r = rr(205, 235); p.push(Math.sin(an) * r, .9 + Math.pow(rnd(), 2) * 5, -Math.cos(an) * r); a.push(rnd()); }
  add(scene, pts(p, { aW: [a, 1] }), mat(`attribute float aW; varying float vA; void main(){vA=(.35+.65*aW)*(.85+.15*sin(uT*(.7+aW)+aW*40.)); vec4 mv=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(2.,uPx*1.3*(.6+aW*.7)/-mv.z);}`, `varying float vA; void main(){float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(vec3(1.,.62,.27)*vA*(smoothstep(.45,.1,d)*2.2+.25*(1.-d)),1.);}`, ADD), 2, T.Points);
  const q = [], b = []; for (let i = 0; i < 46; i++) { q.push(rr(-2.6, 2.6), rr(.5, 3.6), i % 6 ? rr(.4, 2.6) : rr(3.2, 5.2)); b.push(rnd(), rnd(), rnd(), rnd()); }
  add(scene, pts(q, { aA: [b, 4] }), mat(`attribute vec4 aA; varying float vA; void main(){vec3 p=position+vec3(sin(uT*(.10+.1*aA.x)+aA.y*30.)*.35,sin(uT*(.13+.1*aA.y)+aA.z*30.)*.25,cos(uT*(.09+.1*aA.z)+aA.x*30.)*.3); vA=uCandle*(1.-uP)*(.25+.75*pow(.5+.5*sin(uT*(.5+aA.w)+aA.w*40.),2.)); vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.5,uPx*.030*(.5+aA.w)/-mv.z);}`, `varying float vA; void main(){if(vA<.01)discard; float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(vec3(1.,.62,.26)*vA*(1.-d)*3.2,1.);}`, ADD), 6, T.Points);
  for (const [R, h, k] of [[120, 13, .5], [46, 4.2, .30]]) { const g = new T.CylinderGeometry(R, R, h, 64, 1, true).translate(0, h / 2, 0);
    add(scene, g, mat(`varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `varying vec3 vP; void main(){float y=clamp(vP.y/${h.toFixed(1)},0.,1.),a=atan(vP.x,-vP.z); float m=fbm(vec2(a*9.+uT*.012,y*1.6+${R}.))*.8+.35*fbm(vec2(a*31.-uT*.02,y*3.)); float k=pow(1.-y,2.2)*smoothstep(.28,.8,m)*${k.toFixed(2)}*smoothstep(0.,.05,y+.03); vec3 c=mix(vec3(.020,.024,.050),vec3(.085,.062,.095),clamp(uSky-.4,0.,1.))+vec3(1.,.55,.22)*.03*uFull*exp(-a*a*3.); gl_FragColor=vec4(c,k);}`, { transparent: true, depthWrite: false }), 1); }
}

/* ---------- water ---------- */
const drops = Array.from({ length: 5 }, () => new T.Vector3(0, 0, -99)); let dropI = 0;
const water = add(scene, new T.CircleGeometry(396, 96).rotateX(-PI / 2), mat(`varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  `varying vec3 vP; uniform sampler2D uRef; uniform vec2 uRes; uniform vec3 uDrop[5];
void main(){vec2 uv=gl_FragCoord.xy/uRes; vec3 v=cameraPosition-vP; float D=length(v); v/=D; float near=1./(1.+D*.035);
  vec2 q=vP.xz; vec2 n=vec2(vn(q*1.3+uT*.22)-vn(q*1.3+vec2(9.,uT*.2)),vn(q*vec2(.7,2.3)-uT*.25)-vn(q*vec2(.8,2.1)+vec2(uT*.21,31.)))*.55+vec2(vn(q*5.+uT*.6)-.5,vn(q*5.+vec2(17.,-uT*.5))-.5)*.35;
  n*=mix(.25,1.,smoothstep(3.7,9.,length(q)));
  float rg=0.; for(int i=0;i<5;i++){float t=uT-uDrop[i].z; if(t>0.&&t<7.){vec2 d=q-uDrop[i].xy; float r=length(d),w=r-t*1.5; float a=exp(-w*w*3.5)*exp(-t*.65)*sin(w*11.)*1.7; n+=d/max(r,.05)*a; rg+=abs(a);}}
  if(uIgn>0.&&uIgn<9.){float r=length(q),w=r-3.5-uIgn*8.5; float a=exp(-w*w*.35)*exp(-uIgn*.35); n+=q/max(r,.1)*a*sin(w*4.)*2.2; rg+=a*1.1;}
  vec2 o=n*vec2(.010,.030)*near*2.; vec3 c=sane(texture2D(uRef,uv+o).rgb)*.4+sane(texture2D(uRef,uv+o*1.9+vec2(0.,.004)).rgb)*.3+sane(texture2D(uRef,uv+o*.5-vec2(0.,.004)).rgb)*.3;
  float cs=max(0.,v.y+n.x*.05), F=.03+.97*pow(1.-cs,5.); vec3 deep=vec3(.0035,.007,.014)*(.4+uSky);
  c=mix(deep,c*vec3(.86,.9,.95),clamp(.38+.12*uMW+.56*F,0.,1.));
  c+=vec3(1.,.6,.28)*rg*.035*(uFull+.12)*near;
  float rim=smoothstep(.5,0.,length(q)-${(PLR + .07).toFixed(2)}); c*=1.-.35*rim;
  gl_FragColor=vec4(c,1.);}`, { uniforms: { uRef: { value: null }, uRes: { value: new T.Vector2() }, uDrop: { value: drops } } }), 1);

/* ---------- frame buffers and finish ---------- */
const cam = new T.PerspectiveCamera(34, 1, .1, 900), mir = new T.PerspectiveCamera(); mir.matrixAutoUpdate = false; mir.matrixWorldAutoUpdate = false;
const S1 = new T.Matrix4().makeScale(1, -1, 1); let main, ref, soft, chain = [], W = 0, H = 0, scale = 0, refShare = small ? .5 : .7, share = 1;
const mk = (w, h, o) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), Object.assign({ type: HF, depthBuffer: false }, o));
const maxScale = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.6);
function size(force) {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (!force && w === W && h === H) return; W = w; H = h; if (!scale) scale = opts.scale || maxScale;
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
  [main, ref, ...chain].forEach(r => r && r.dispose()); const pw = w * scale, ph = h * scale;
  main = mk(pw, ph, { depthBuffer: true, samples: isGL2 ? 4 : 0, depthTexture: new T.DepthTexture(pw | 0, ph | 0, T.UnsignedIntType) }); soft && soft.dispose(); soft = mk(pw / 2, ph / 2); ref = mk(pw * .55, ph * .55, { depthBuffer: true, samples: isGL2 ? 2 : 0 }); chain = []; for (let i = 1; i <= 6; i++) chain.push(mk(pw / 2 ** i, ph / 2 ** i));
  water.material.uniforms.uRef.value = ref.texture;
}
const down = pass(`uniform sampler2D t; uniform vec2 px; vec3 s(vec2 q){return sane(texture2D(t,q).rgb);} void main(){vec3 c=s(vUv)*.25; vec2 o=px; c+=(s(vUv+o)+s(vUv-o)+s(vUv+vec2(o.x,-o.y))+s(vUv+vec2(-o.x,o.y)))*.1875; gl_FragColor=vec4(min(c,vec3(30.)),1.);}`, { t: { value: null }, px: { value: new T.Vector2() } });
const upP = pass(`uniform sampler2D t; uniform vec2 px; uniform float k; void main(){vec3 c=texture2D(t,vUv).rgb*4.; c+=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*2.; c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/16.*k,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, k: { value: .8 } });
upP.blending = T.AdditiveBlending; upP.transparent = true;
const COC = `uniform sampler2D dz; uniform vec3 foc; float coc(vec2 q){float z=texture2D(dz,q).r; z=.1*900./(900.-z*(900.-.1)); return clamp((1./foc.x-1./z)*foc.y,-1.,1.);}`;
/* a wide lens for the close shot: what is off the focal plane opens into discs (x focus, y strength, z largest disc) */
const lens = pass(COC + `uniform sampler2D t; uniform vec2 px; void main(){float me=abs(coc(vUv)); vec3 s=vec3(0.); float w=0.,far=0.; float a=.4;
  for(int i=0;i<${small ? 36 : 56};i++){float r=sqrt((float(i)+.5)/${small ? '36.' : '56.'}); a+=2.399963; vec2 q=vUv+vec2(cos(a),sin(a))*r*foc.z*px; float k=coc(q),m=k>0.?min(abs(k),max(me,.0)*1.25):abs(k); float in_=smoothstep(r-.12,r+.04,m); vec3 c=min(texture2D(t,q).rgb,vec3(14.)); in_*=1.+.5*smoothstep(.7,1.,r)*min(1.,dot(c,vec3(.4))); s+=c*in_; w+=in_; far+=in_*step(k,0.)*abs(k);}
  vec3 c0=texture2D(t,vUv).rgb; gl_FragColor=w>.5?vec4(s/w,far/w):vec4(c0,0.);}`, { t: { value: null }, dz: { value: null }, foc: { value: V(6, 0, 12) }, px: { value: new T.Vector2() } });
const fin = pass(COC + `uniform sampler2D sf; uniform sampler2D t,b; uniform float uT,ex,fl,as; uniform vec2 sp; uniform vec2 res; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(t,vUv).rgb, g=texture2D(b,vUv).rgb; if(broken(c)){vec2 e=1.5/vec2(textureSize(t,0)); c=.5*(sane(texture2D(t,vUv+vec2(0.,e.y*1.5)).rgb)+sane(texture2D(t,vUv-vec2(0.,e.y*1.5)).rgb));} if(foc.y>0.){vec2 h=2.6/vec2(textureSize(t,0)); vec4 q=.25*(texture2D(sf,vUv+h)+texture2D(sf,vUv-h)+texture2D(sf,vUv+vec2(h.x,-h.y))+texture2D(sf,vUv+vec2(-h.x,h.y))); c=mix(c,q.rgb,clamp(smoothstep(.06,.30,abs(coc(vUv)))+smoothstep(.1,.4,q.a),0.,1.));} c=c+g*.05; c*=ex; vec2 sd=(vUv-sp)*vec2(as,1.); c+=vec3(1.,.66,.34)*fl*(exp(-length(sd)*4.5)*1.6+.05); vec2 p=vUv-.5; c*=1.-dot(p,p)*.72; c=aces(c*1.25); c=pow(c,vec3(1./2.2)); c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022; gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, sf: { value: null }, dz: { value: null }, foc: lens.uniforms.foc, uT: U.uT, ex: { value: 1 }, fl: { value: 0 }, as: { value: 1 }, sp: { value: new T.Vector2(.5, .7) }, res: { value: new T.Vector2() } });

/* ---------- time, camera, state ---------- */
const st = { phase: 'cover', p: 0, holding: false, open: 0, lit: -1, rot: 0, rv: 0, dx: 0, t: 0 };
const eye = V(), tgt = V(), eyeW = V(), tgtW = V(), tmp = V(), inv = new T.Matrix4(); let first = true, shiftX = 0;
const fit = (w, h) => { const k = Math.tan(cam.fov * PI / 360); return Math.max(h / 2 / k, w / 2 / (k * cam.aspect)); };
const HOLD = 7.2;
function update(dt) {
  st.t += dt; U.uT.value = st.t; size(); cam.aspect = W / H;
  const wide = cam.aspect > 1.05;
  if (st.phase !== 'cover') { uDust.value += dt; uGone.value = smooth(.05, 1.0, uDust.value); if (uDust.value > .72) st.open = Math.min(1, st.open + dt / 2.2); }
  if (st.phase === 'hold' && st.holding && st.open >= .75) { st.p = Math.min(1, st.p + dt / HOLD); opts.onProgress && opts.onProgress(st.p); if (st.p >= 1) { st.phase = 'lit'; st.lit = 0; st.holding = false; opts.onLit && opts.onLit(); } }
  if (st.lit >= 0) st.lit += dt;
  tail.value += ((st.holding ? 1 : 0) - tail.value) * Math.min(1, dt * 3);
  const L = st.lit; U.uP.value = L >= 0 ? 1.1 : st.p; U.uIgn.value = L > .35 ? L - .35 : -1;
  const ig = Math.max(0, L - .35), full = L > .35 ? 1 : 0; U.uFull.value = full * (1 + 1.6 * Math.exp(-ig * 1.6)) * smooth(0, .3, ig);
  U.uSky.value = mix(.55, 1.25, smooth(.2, 4.5, ig)); const o = st.open; U.uMW.value = .10 + .90 * smooth(1.6, 9.5, ig);
  if (L > 14 && met.next > 1e8) met.next = st.t + 9; if (st.t > met.next) meteor();
  U.uBox.value = smooth(.1, .5, o) * (1 - .8 * smooth(0, .12, st.p)) * (L > 0 ? .5 : 1);
  sparkAt(st.p, tmp); if (o < 1) tmp.lerp(V(PARCEL.x, .75, PARCEL.z), 1 - smooth(.3, 1, o)); if (!st.p) tmp.y += .05 * Math.sin(st.t * 1.8); st.sx = tmp.x / 3;
  U.uSpark.value.copy(tmp); U.uSparkI.value = smooth(.25, .6, o) * (1 + (st.holding ? .25 : 0)) * (L > 0 ? 1 - smooth(.3, .7, L) : 1);
  flaps.forEach(([h, s]) => { h.rotation.x = s ? smooth(.16, .62, o) * 2.15 : (smooth(.02, .5, o) + .06 * Math.sin(smooth(.4, 1, o) * PI)) * 2.3; });
  const ex = fin.uniforms.fl; ex.value = L > .35 && !calm ? .7 * Math.exp(-ig * 3.2) : 0;
  // turning
  st.rot += st.rv * dt; st.rv *= Math.exp(-dt * 1.8); if (L > 4 && !st.drag && !calm) st.rot += dt * .045 * smooth(4, 8, L); tree.rotation.y = st.rot;
  // camera
  if (st.phase === 'cover' || o < .45) { const d = fit(1.95, wide ? 2.7 : 3.4); tgtW.set(wide ? .0 : .08, wide ? 1.0 : 1.12, 2.9); eyeW.set(.42, 1.75, 2.9 + d); }
  else if (st.phase === 'hold') { const d = fit(4.9, 7.2), y = mix(1.9, 7.3, st.p); tgtW.set(0, y, 0); eyeW.set(Math.sin(st.p * 2.6) * 1.6, mix(1.5, 4.6, st.p), d + 1.5); }
  else { const d = fit(wide ? 8 : 8.1, wide ? 13.6 : 14); tgtW.set(0, wide ? 4.7 : 4.75, 0); eyeW.set(0, 2.5, d); }
  if (!calm) { eyeW.x += Math.sin(st.t * .21) * .12; eyeW.y += Math.sin(st.t * .17) * .05; }
  const sp = st.phase === 'lit' ? 1.15 : 1.9, k = first ? 1 : 1 - Math.exp(-dt * sp); first = false; eye.lerp(eyeW, k); tgt.lerp(tgtW, k); cam.position.copy(eye); cam.lookAt(tgt); cam.updateProjectionMatrix();
  shiftX += ((wide && opts.side ? .34 : 0) - shiftX) * k; cam.projectionMatrix.elements[8] = -shiftX; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  tmp.set(0, STAR_Y, 0).project(cam); fin.uniforms.sp.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5); fin.uniforms.as.value = cam.aspect;
  tmp.copy(PARCEL).setY(.7).applyMatrix4(tree.matrixWorld); lens.uniforms.foc.value.set(cam.position.distanceTo(tmp) - .42, blurOff || L >= 0 ? 0 : 11 * (1 - smooth(.35, .95, o)), 12);
  tree.updateMatrixWorld(); invU.value.copy(tree.matrixWorld).invert(); invR.value.setFromMatrix4(invU.value); treeR.value.setFromMatrix4(tree.matrixWorld);
}
function meteor() {
  const wide = cam.aspect > 1.05, e = wide ? rr(.36, .41) : rr(.272, .288), a = wide ? rr(-.36, -.10) : rr(-.02, .02), b = wide ? a - rr(.28, .38) : rr(-.19, -.16); met.u.uM0.value.copy(dirOf(a, e)); met.u.uM1.value.copy(dirOf(b, e - rr(.10, .17))); met.u.uMt.value = st.t; met.next = st.t + rr(24, 40); opts.onMeteor && opts.onMeteor(clamp((a + b) * 2, -1, 1));
}
function draw() {
  const k = Math.tan(cam.fov * PI / 360);
  mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mir.matrixWorld.multiplyMatrices(S1, cam.matrixWorld); mir.matrixWorldInverse.copy(mir.matrixWorld).invert();
  const g = needles.geometry; g.instanceCount = Math.floor(needleMax * refShare); water.visible = false; U.uPx.value = ref.height / 2 / k; renderer.setRenderTarget(ref); renderer.clear(); renderer.render(scene, mir);
  g.instanceCount = Math.floor(needleMax * share); water.visible = true; water.material.uniforms.uRes.value.set(main.width, main.height); U.uPx.value = main.height / 2 / k; renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, cam);
  const foc = lens.uniforms.foc.value; if (blurOff) foc.y = 0; if (foc.y > 0) { fin.uniforms.dz.value = lens.uniforms.dz.value = main.depthTexture; down.uniforms.t.value = main.texture; down.uniforms.px.value.set(1 / main.width, 1 / main.height); blit(down, chain[0]); down.uniforms.t.value = chain[0].texture; down.uniforms.px.value.set(1 / chain[0].width, 1 / chain[0].height); blit(down, chain[1]); lens.uniforms.t.value = chain[1].texture; foc.z = main.height * .0135; lens.uniforms.px.value.set(1 / main.width, 1 / main.height); blit(lens, soft); fin.uniforms.sf.value = soft.texture; }
  let src = main; for (const c of chain) { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); blit(down, c); src = c; }
  for (let i = chain.length - 1; i > 0; i--) { upP.uniforms.t.value = chain[i].texture; upP.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); blit(upP, chain[i - 1]); }
  fin.uniforms.t.value = main.texture; fin.uniforms.b.value = chain[0].texture; blit(fin, null);
}
/* keeps slower phones smooth by drawing fewer pixels, then fewer needles */
let blurOff = false, last = 0, acc = 0, cnt = 0, warm = 0, dead = false;
function loop(now) {
  if (dead) return; requestAnimationFrame(loop); if (document.hidden) { last = now; return; }
  const ms = now - last; last = now; const dt = Math.min(.05, ms / 1000 || .016); update(dt); draw();
  if (++warm > 30 && ms < 400) { acc += ms; if (++cnt >= 45) { const a = acc / cnt; acc = cnt = 0; if (a > 25) { if (!blurOff && st.phase === 'cover') blurOff = true; else if (scale > 1) { scale = Math.max(.95, scale * .82); size(true); } else if (share > .6) { share *= .82; refShare = Math.min(refShare, .3); } else if (scale > .65) { scale *= .85; size(true); } warm = 0; } } }
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; opts.onLost && opts.onLost(); });
size(true); update(0);
function photo() {
  const keep = {}; for (const k of ['uP', 'uIgn', 'uFull', 'uSky', 'uSparkI', 'uBox', 'uPx', 'uMW']) keep[k] = U[k].value; const n = small ? 128 : 256, shoot = lit => {
    Object.entries(lit ? { uP: 1.1, uIgn: 8, uFull: 1, uSky: 1.25, uSparkI: 0, uBox: .1, uMW: 1 } : { uP: 0, uIgn: -1, uFull: 0, uSky: .55, uSparkI: 0, uBox: 0, uMW: .1 }).forEach(([k, v]) => { U[k].value = v; }); U.uPx.value = n / 2;
    const rt = new T.WebGLCubeRenderTarget(n, { type: HF, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.2, 900, rt); cc.position.set(0, 2.6, 3.9); cc.updateMatrixWorld(true); cc.update(renderer, scene); return rt.texture; };
  water.visible = false; orn.forEach(o => { o.visible = false; }); const ry = tree.rotation.y; tree.rotation.y = 0; tree.updateMatrixWorld(true); const c = shoot(false), l = shoot(true); tree.rotation.y = ry; water.visible = true; orn.forEach(o => { o.visible = true; }); E.uEnvC.value = c; E.uEnvL.value = l; for (const k in keep) U[k].value = keep[k]; renderer.setRenderTarget(null);
}
/* some phones cannot hand the depth back: look at the parcel once, and leave the lens out if its distance makes no sense */
function lensWorks() {
  const one = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }), q = pass(`uniform sampler2D dz; uniform vec2 at; void main(){float z=texture2D(dz,at).r; z=.1*900./(900.-z*(900.-.1)); gl_FragColor=vec4(z/40.,0.,0.,1.);}`, { dz: { value: main.depthTexture }, at: { value: new T.Vector2() } }), b = new Uint8Array(4);
  draw(); tmp.set(PARCEL.x - .4, .42, PARCEL.z + .45); const d = tmp.distanceTo(cam.position); tmp.project(cam); q.uniforms.at.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5); blit(q, one); renderer.readRenderTargetPixels(one, 0, 0, 1, 1, b); renderer.setRenderTarget(null); one.dispose(); return Math.abs(b[0] / 255 * 40 - d) < 1.2;
}
const ready = Promise.all(waits).then(() => { try { photo(); if (st.phase === 'cover') blurOff = !lensWorks(); } catch (e) { console.error(e); blurOff = true; } });
if (!opts.still) ready.then(() => requestAnimationFrame(t => { last = t; loop(t); }));

const ray = new T.Raycaster(), nd = new T.Vector2();
return {
  ready, st, drawLabel, update, draw, needleCount: needleMax,
  info: () => ({ scale, share, lens: !blurOff, tris: renderer.info.render.triangles, bulbs: bulbs.length, balls: balls.length, sprays: sprays.length }),
  open() { if (st.phase === 'cover') st.phase = 'hold'; },
  light(instant) { st.phase = 'lit'; st.open = 1; uDust.value = 9; uGone.value = 1; st.p = 1; st.lit = instant ? 9 : 0; if (instant) first = true; },
  hold(v) { st.holding = v && st.phase === 'hold'; },
  drag(dx, v) { st.rot += dx * .008; st.rv = v * .008; },
  meteor, wish() { met.next = st.t + 4.6; const i = wishN++ % wishMax, side = i % 2 ? 1 : -1, d = dirOf(side * rr(.05, .15) - (side > 0 ? .02 : 0), rr(.29, .37)); wishAttr.position.setXYZ(i, d.x, d.y, d.z); wishAttr.position.needsUpdate = true; wishAttr.aW.setX(i, st.t); wishAttr.aW.needsUpdate = true; },
  tap(x, y) { // returns which ball was touched, or 'water'
    nd.set(x / W * 2 - 1, 1 - y / H * 2); let best = -1, bd = 34;
    balls.forEach((b, i) => { tmp.copy(b.c).applyMatrix4(tree.matrixWorld); const dz = tmp.distanceTo(cam.position), front = tmp.z > -.2; tmp.project(cam); const q = Math.hypot((tmp.x + 1) / 2 * W - x, (1 - tmp.y) / 2 * H - y); if (front && q < bd) { bd = q; best = i; } });
    if (best >= 0) { { const [at, k] = balls[best].ring; at.setX(k, st.t); at.needsUpdate = true; } return best; }
    tmp.set(nd.x, nd.y, .5).applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld); const d = tmp.sub(cam.position).normalize(); if (d.y < -.005) { const s = -cam.position.y / d.y; drops[dropI++ % 5].set(cam.position.x + d.x * s, cam.position.z + d.z * s, st.t); return 'water'; } return null;
  }
};
};
