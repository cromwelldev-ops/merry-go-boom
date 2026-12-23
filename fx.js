/* Merry-Go-Boom: the showcase look. Glass blocks, sculpted pictures, light that spills, trails and a film-style glow. */
window.Fx = (T, R3, S) => {
const NL = 10, U = { uL: { value: Array.from({ length: NL }, () => new T.Vector4(0, -99, 0, 1)) }, uC: { value: Array.from({ length: NL }, () => new T.Vector3()) }, uSheen: { value: -99 }, uRim: { value: new T.Color('#7fd8ff') } };

/* ---------- glass: one shader patch for every coloured block, a smaller one for things that only catch the light ---------- */
const HEAD_V = 'varying vec3 vW,vL;\n', WORLD = '\nvec4 wP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwP=instanceMatrix*wP;\n#endif\nvW=(modelMatrix*wP).xyz;\n';
const HEAD_F = `varying vec3 vW,vL;uniform vec4 uL[${NL}];uniform vec3 uC[${NL}];uniform float uSheen;\n`;
const SPILL = `\nvec3 spill=vec3(0.);for(int i=0;i<${NL};i++){float k=max(0.,1.-distance(uL[i].xyz,vW)/uL[i].w);spill+=uC[i]*k*k;}\ntotalEmissiveRadiance+=spill*(diffuseColor.rgb*.75+.12);\n`;
// coat: lacquer for the crews, darker underneath and bright along the outline
const COAT = `\n{ vec3 wn=inverseTransformDirection(normal,viewMatrix);float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);diffuseColor.rgb*=mix(.42,1.,smoothstep(-.25,.85,wn.y));totalEmissiveRadiance+=(diffuseColor.rgb*1.3+.04)*fr*smoothstep(-.35,.5,wn.y)*uCoat; }`;
function patch(mat, glass, coat) {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = HEAD_V + (glass ? 'attribute vec4 aR;varying vec2 vG;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;' + (glass ? 'vG=aR.xy;' : '') + (glass ? `
      { float sc=max(length(instanceMatrix[1].xyz),1e-4),ex=instanceMatrix[3].y/sc; if(position.y<-.5) transformed.y=-ex*(1.-smoothstep(5.,5.8,ex))-.02; }` : '')).replace('#include <project_vertex>', WORLD + '#include <project_vertex>');
    if (glass) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      objectNormal=normalize(objectNormal+vec3(-aR.x,0.,-aR.y)*smoothstep(.2,.9,normal.y)+vec3(aR.z,0.,aR.w)*.07);`);
    let f = HEAD_F + (glass ? 'varying vec2 vG;uniform vec3 uRim;\n' : '') + s.fragmentShader;
    if (glass) f = f.replace('#include <map_fragment>', `
      vec3 eye=normalize(cameraPosition-vW);float top=smoothstep(.45,.8,vL.y);
      vec2 iq=clamp(vL.xz-eye.xz/max(eye.y,.4)*.2*top,-.46,.46);
      diffuseColor*=texture2D(map,vec2(iq.x+.5,.5-iq.y));diffuseColor.rgb*=mix(1.,.86,top);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 al=diffuseColor.rgb; float low=smoothstep(-.1,1.3,vW.y); vec2 q=vL.xz;
        // light enters at the upper left and pools at the lower right, as it does in cast glass
        float pool=smoothstep(-.15,.62,dot(q,vec2(.8,.6))); totalEmissiveRadiance+=al*(.05+.95*pool*pool)*top; { vec2 e=abs(q); float m=max(e.x,e.y); float edge=smoothstep(.33,.4,m)*(1.-smoothstep(.43,.475,m)); totalEmissiveRadiance+=(al*.7+.05)*edge*smoothstep(.1,-.5,dot(q,vec2(.7,.7)))*top; }
        totalEmissiveRadiance+=al*(.05+.3*low)*(1.-top); diffuseColor.rgb*=mix(.25+.75*low,1.,top);
        vec2 h=abs(q-vec2(-.17,-.24))-vec2(.13,.02); totalEmissiveRadiance+=vec3(.42)*(1.-smoothstep(.0,.075,length(max(h,0.))))*top;
        vec3 ns=normalize(vec3(-vG.x*1.5,1.,-vG.y*1.5));float key=max(dot(ns,normalize(vec3(-.40,.86,-.31))),0.);
        totalEmissiveRadiance+=(al*2.+vec3(.2))*(1.2-.95*min(al.r,min(al.g,al.b)))*pow(key,46.)*top; totalEmissiveRadiance+=(uRim*.07+al*.75)*pow(max(dot(ns,normalize(vec3(.62,.45,.55))),0.),3.2)*top*.9;
        diffuseColor.rgb*=1.-.45*smoothstep(.25,1.1,dot(vG,vec2(-.62,-.55)))*top;
        float b=(vW.x+vW.z)*.7-uSheen; totalEmissiveRadiance+=al*.8*exp(-b*b*.35)+vec3(.16)*exp(-b*b*1.6); }${SPILL}`);
    else f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + (coat ? COAT.replace('uCoat', coat.toFixed(2)) : '') + SPILL);
    s.fragmentShader = f; };
  mat.customProgramCacheKey = () => glass ? 'glass' : 'spill' + (coat || ''); return mat; }

// a cast glass brick: rounded footprint, softly domed top, and a long body that the shader fits to the floor
const brick = (() => { const P = [], I = [], prof = [[-5, .478], [.5, .478], [.68, .47], [.8, .43], [.87, .35], [.895, .22]], corner = .13, n = 12;
  for (const [y, b] of prof) for (let i = 0; i < n; i++) { const c = Math.floor(i / 3), a = c * Math.PI / 2 + (i % 3) * Math.PI / 4, r = Math.min(corner, b * .5), sx = [1, -1, -1, 1][c], sz = [1, 1, -1, -1][c]; P.push(sx * (b - r) + Math.cos(a) * r, y, sz * (b - r) + Math.sin(a) * r); }
  P.push(0, .9, 0); for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const t = (prof.length - 1) * n; for (let i = 0; i < n; i++) I.push(t + i, P.length / 3 - 1, t + (i + 1) % n);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(P.flatMap((_, i) => i % 3 ? [] : [P[i] + .5, .5 - P[i + 2]]), 2)); g.setIndex(I); g.computeVertexNormals(); return g; })();
function bricks(mat, list, rel) { const g = brick.clone(), a = new Float32Array(list.length * 4); list.forEach((i, k) => { a[k * 4] = rel.gx[i]; a[k * 4 + 1] = rel.gz[i]; a[k * 4 + 2] = Math.sin(i * 12.9898) * .9; a[k * 4 + 3] = Math.sin(i * 78.233) * .9; }); g.setAttribute('aR', new T.InstancedBufferAttribute(a, 4)); return new T.InstancedMesh(g, mat, list.length); }

/* ---------- the picture in relief: what does not reach the border is the subject, and it swells towards its middle ---------- */
function relief(cells, N, u) { const n2 = N * N, edge = {}, h = new Float32Array(n2), gx = new Float32Array(n2), gz = new Float32Array(n2);
  for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) edge[cells[k]] = (edge[cells[k]] || 0) + 1;
  // the background: border colours, flooded inwards from the border
  const back = new Uint8Array(n2), st = [], push = (r, c) => { if (r < 0 || c < 0 || r >= N || c >= N) return; const k = r * N + c; if (!back[k] && edge[cells[k]] > N * .3) { back[k] = 1; st.push(k); } };
  for (let i = 0; i < N; i++) { push(0, i); push(N - 1, i); push(i, 0); push(i, N - 1); } while (st.length) { const k = st.pop(), r = Math.floor(k / N), c = k % N; push(r - 1, c); push(r + 1, c); push(r, c - 1); push(r, c + 1); }
  const D = N * .17, R = Math.ceil(D);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = r * N + c, tone = ((cells[k] * 37) % 10) / 10; if (back[k]) { h[k] = u * (.1 + .4 * tone + .16 * Math.sin(c * .5 + r * .35)); continue; }
    let d = D; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const y = r + a, x = c + b; if (y < 0 || x < 0 || y >= N || x >= N || back[y * N + x]) d = Math.min(d, Math.hypot(a, b)); }
    const q = 1 - d / D; h[k] = u * (.7 + 3.5 * Math.sqrt(Math.max(0, 1 - q * q)) + .12 * tone); }
  const H = (r, c, k) => r < 0 || c < 0 || r >= N || c >= N ? h[k] : h[r * N + c];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = r * N + c, lim = v => Math.max(-1.1, Math.min(1.1, v)); let sx = 0, sz = 0; for (const j of [-1, 0, 1]) { sx += H(r + j, c + 1, k) - H(r + j, c - 1, k); sz += H(r + 1, c + j, k) - H(r - 1, c + j, k); } gx[k] = lim(sx / (6 * u) * .95); gz[k] = lim(sz / (6 * u) * .95); }
  const ao = new Float32Array(n2); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = r * N + c; let s = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a || b) s += Math.max(0, H(r + a, c + b, k) - h[k]) / u / (1 + a * a + b * b); ao[k] = Math.min(.62, s * .055); }
  return { h, gx, gz, ao, back }; }

/* ---------- lights that move: the strongest few of the moment ---------- */
function shine(list) { list.sort((a, b) => b.k - a.k); for (let i = 0; i < NL; i++) { const l = list[i]; if (l) { U.uL.value[i].set(l.x, l.y, l.z, l.r); U.uC.value[i].set(l.c.r * l.k, l.c.g * l.k, l.c.b * l.k); } else { U.uL.value[i].set(0, -99, 0, 1); U.uC.value[i].set(0, 0, 0); } } }

/* ---------- light trails on the track ---------- */
const SEG = 22, MAX = 5, tp = new Float32Array(MAX * (SEG + 1) * 6), tc = new Float32Array(MAX * (SEG + 1) * 6), tg = new T.BufferGeometry(), ti = [];
for (let r = 0; r < MAX; r++) for (let i = 0; i < SEG; i++) { const a = (r * (SEG + 1) + i) * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('color', new T.BufferAttribute(tc, 3)); tg.setIndex(ti);
const trail = new T.Mesh(tg, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide })); trail.frustumCulled = false; trail.renderOrder = 2; S.add(trail);
// riders: [{ at(back) -> {x,z,a} or null, c }]
function trails(riders) { tc.fill(0); riders.slice(0, MAX).forEach((v, r) => { let last = null; for (let i = 0; i <= SEG; i++) { const p = v.at(i / SEG) || last; if (!p) break; const live = v.at(i / SEG), w = .62 * (1 - .75 * i / SEG), f = live ? (1 - i / SEG) ** 2 * 1.15 : 0, k = (r * (SEG + 1) + i) * 6, nx = Math.sin(p.a) * w, nz = Math.cos(p.a) * w; last = p;
    tp[k] = p.x + nx; tp[k + 1] = .1; tp[k + 2] = p.z + nz; tp[k + 3] = p.x - nx; tp[k + 4] = .1; tp[k + 5] = p.z - nz; for (const o of [0, 3]) { tc[k + o] = v.c.r * f; tc[k + o + 1] = v.c.g * f; tc[k + o + 2] = v.c.b * f; } } }); tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true; }

/* ---------- film: the scene in high range, only what is truly bright glows ---------- */
const film = (() => { const gl = R3.getContext(); if (!R3.capabilities.isWebGL2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const opt = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, main = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: true, samples: 4 }), LV = 5, down = Array.from({ length: LV }, () => new T.WebGLRenderTarget(4, 4, opt)), up = Array.from({ length: LV - 1 }, () => new T.WebGLRenderTarget(4, 4, opt));
  const q = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), c2 = new T.OrthographicCamera(), s2 = new T.Scene(); q.frustumCulled = false; s2.add(q);
  const pass = (fs, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + fs });
  const box = 'vec3 s4(sampler2D t,vec2 p,vec2 d){return .25*(texture2D(t,p+d*vec2(1,1)).rgb+texture2D(t,p+d*vec2(-1,1)).rgb+texture2D(t,p+d*vec2(1,-1)).rgb+texture2D(t,p+d*vec2(-1,-1)).rgb);}';
  const t = () => ({ value: null }), px = () => ({ value: new T.Vector2() });
  const pick = pass(box + 'uniform sampler2D a;uniform vec2 d;vec3 k(vec2 p){vec3 c=min(texture2D(a,p).rgb,vec3(12.));float m=max(c.r,max(c.g,c.b));c*=smoothstep(.95,1.7,m);return c/(1.+.35*m);}void main(){gl_FragColor=vec4(.25*(k(v+d)+k(v-d)+k(v+vec2(d.x,-d.y))+k(v+vec2(-d.x,d.y))),1.);}', { a: t(), d: px() });
  const half = pass(box + 'uniform sampler2D a;uniform vec2 d;void main(){gl_FragColor=vec4(.5*s4(a,v,d)+.5*s4(a,v,d*2.),1.);}', { a: t(), d: px() });
  const grow = pass(box + 'uniform sampler2D a,b;uniform vec2 d;void main(){gl_FragColor=vec4(texture2D(b,v).rgb+.85*(.5*s4(a,v,d)+.5*s4(a,v,d*.5)),1.);}', { a: t(), b: t(), d: px() });
  const last = pass(`uniform sampler2D a,b;uniform float asp,vig;uniform vec4 sh[3];float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    vec3 roll(vec3 c){vec3 x=max(c-.68,0.);return min(c,.68)+.32*(1.-exp(-x/.32));}
    void main(){vec2 w=v;for(int i=0;i<3;i++){vec2 d=(v-sh[i].xy)*vec2(asp,1.);float l=length(d)+1e-4,k=(l-sh[i].z)/(.018+.12*sh[i].z);w-=d/l/vec2(asp,1.)*exp(-k*k)*sh[i].w;}vec3 c=texture2D(a,w).rgb+texture2D(b,w).rgb*.62;vec2 p=(v-vec2(.5,.56))*vec2(min(asp,1.25),1.);c*=1.-vig*smoothstep(.34,.85,length(p));
    float l=dot(c,vec3(.2126,.7152,.0722));c=roll(max(mix(vec3(l),c,1.2),0.));c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c+(n(gl_FragCoord.xy)-.5)/170.,1.);}`, { a: t(), b: t(), asp: { value: 1 }, vig: { value: .5 }, sh: { value: [0, 1, 2].map(() => new T.Vector4()) } });
  const run = (m, to) => { q.material = m; R3.setRenderTarget(to); R3.render(s2, c2); };
  const waves = [], SV = new T.Vector3();
  return { shock(x, y, z, k = 1) { if (waves.length > 2) waves.shift(); waves.push({ x, y, z, k, t: 0 }); }, flow(dt, cam) { for (let i = waves.length; i--;) if ((waves[i].t += dt / .62) >= 1) waves.splice(i, 1); last.uniforms.sh.value.forEach((v, i) => { const w = waves[i]; if (!w) return v.set(0, 0, 0, 0); SV.set(w.x, w.y, w.z).project(cam); v.set(SV.x * .5 + .5, SV.y * .5 + .5, .02 + .3 * w.k * (1 - (1 - w.t) ** 2), .023 * w.k * (1 - w.t) ** 1.5); }); },
    size(w, h) { main.setSize(w, h); last.uniforms.asp.value = w / h; down.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); up.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); },
    render(cam) { R3.setRenderTarget(main); R3.render(S, cam); const auto = R3.shadowMap.autoUpdate; R3.shadowMap.autoUpdate = false;
      pick.uniforms.a.value = main.texture; pick.uniforms.d.value.set(.5 / main.width, .5 / main.height).multiplyScalar(1.5); run(pick, down[0]);
      for (let i = 1; i < LV; i++) { half.uniforms.a.value = down[i - 1].texture; half.uniforms.d.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); run(half, down[i]); }
      let src = down[LV - 1]; for (let i = LV - 2; i >= 0; i--) { grow.uniforms.a.value = src.texture; grow.uniforms.b.value = down[i].texture; grow.uniforms.d.value.set(1 / src.width, 1 / src.height); run(grow, up[i]); src = up[i]; }
      last.uniforms.a.value = main.texture; last.uniforms.b.value = src.texture; run(last, null); R3.shadowMap.autoUpdate = auto; } }; })();

// clear dome: almost nothing in the middle, bright at the edge, with a soft window reflected in it
const dome = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v,w;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);w=normalize(mat3(modelMatrix)*normal);v=-normalize(m.xyz);gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying vec3 n,v,w;void main(){vec3 W=normalize(w);float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);float h=smoothstep(.90,.96,dot(W,normalize(vec3(-.52,.72,-.46))));float h2=smoothstep(.975,.99,dot(W,normalize(vec3(.5,.62,.42))));vec3 c=mix(vec3(.62,.86,1.),vec3(1.),h);gl_FragColor=vec4(c*(1.+.5*h),clamp(.07+.75*f+.62*h+.4*h2,0.,1.));\n#include <colorspace_fragment>\n}' });
// a splinter of glass
const shard = (() => { const g = new T.BufferGeometry(), v = [[-.5, -.18, -.3], [.55, -.12, -.12], [-.1, -.2, .5], [-.32, .2, -.16], [.3, .16, 0], [-.05, .14, .3]], f = [0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5]; g.setAttribute('position', new T.Float32BufferAttribute(f.flatMap(i => v[i]), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(f.flatMap(() => [.5, .5]), 2)); g.computeVertexNormals(); return g; })();
return { U, patch, bricks, relief, shine, trails, film, shard, dome, on: !!film };
};
