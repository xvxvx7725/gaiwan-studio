// 재질: 나무, 회벽, 벽돌, 물레 금속, 흙, 천. 사진 없이 잡음으로 만들어 색·요철·거칠기를 함께 굽는다.
import * as THREE from 'three';
import { clamp, lerp, smooth, hex } from './data.js';

// 이어 붙여도 티가 안 나는 잡음판. fx, fy = 가로세로 첫 격자 수
export function field(w, h, fx, fy, oct, seed) {
  const out = new Float32Array(w * h); let amp = 1, sum = 0, s = seed * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let o = 0; o < oct && fx <= w && fy <= h; o++) {
    const g = Float32Array.from({ length: fx * fy }, rnd), X0 = new Uint16Array(w), X1 = new Uint16Array(w), TX = new Float32Array(w); for (let x = 0; x < w; x++) { const q = x * fx / w, i = q | 0, t = q - i; X0[x] = i; X1[x] = (i + 1) % fx; TX[x] = t * t * (3 - 2 * t); }
    for (let y = 0, k = 0; y < h; y++) { const q = y * fy / h, j = q | 0, t = q - j, ty = t * t * (3 - 2 * t), a = j * fx, b = (j + 1) % fy * fx; for (let x = 0; x < w; x++, k++) { const i = X0[x], n = X1[x], tx = TX[x], u = g[a + i] + (g[a + n] - g[a + i]) * tx, v = g[b + i] + (g[b + n] - g[b + i]) * tx; out[k] += (u + (v - u) * ty) * amp; } }
    sum += amp; amp *= .5; fx *= 2; fy *= 2;
  }
  for (let k = 0; k < out.length; k++) out[k] /= sum; return out;
}
// fn(k, x, y, o): o = [r, g, b, 높이, 거칠기, 금속]
function bake(w, h, fn) {
  const mk = () => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'); return [c, x, x.createImageData(w, h)]; }, [c, cx, C] = mk(), [a, ax, A] = mk(), o = [0, 0, 0, 0, 0, 0];
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) { o[5] = 0; fn(k, x, y, o); const i = k * 4; C.data[i] = o[0]; C.data[i + 1] = o[1]; C.data[i + 2] = o[2]; A.data[i] = o[3] * 255; A.data[i + 1] = o[4] * 255; A.data[i + 2] = o[5] * 255; C.data[i + 3] = A.data[i + 3] = 255; }
  cx.putImageData(C, 0, 0); ax.putImageData(A, 0, 0); return { c, map: tex(c, 1), aux: tex(a) };
}
export const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const round = p => new THREE.SplineCurve(p.map(a => new THREE.Vector2(...a))).getPoints(p.length * 6).map(v => { v.x = Math.max(0, v.x); return v; });
const mixTo = (o, a, b, t) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); };
export function surf(b, { rx = 1, ry = 1, bump = 1, rot = 0, ...o } = {}) { const f = t => { const q = t.clone(); q.repeat.set(rx, ry); q.rotation = rot; q.needsUpdate = true; return q; }, map = f(b.map), aux = f(b.aux); return new THREE.MeshStandardMaterial({ map, bumpMap: aux, bumpScale: bump * .35, roughnessMap: aux, roughness: 1, ...o, ...(o.metalnessMap && { metalnessMap: aux }) }); }

// 널빤지. 나이테가 결을 따라 휘고, 틈에 때가 끼고, 군데군데 흙먼지가 앉는다
function planks(w, h, n, light, dark, dust, seed) {
  const A = field(w, h, 2, 4, 5, seed), F = field(w, h, 6, h / 4, 2, seed + 1), B = field(w, h, 4, 3, 5, seed + 2), L = hex(light), D = hex(dark), P = hex('#d9d2c4'), ph = h / n, tone = Array.from({ length: n }, (_, i) => (Math.sin(i * 12.9 + seed) * 43758.5 % 1 + 1) % 1);
  return bake(w, h, (k, x, y, o) => { const p = Math.min(n - 1, y / ph | 0), e = Math.min(y % ph, ph - y % ph), v = (y / ph + tone[p] * 9) * 3.2 + A[(k + p * 137 * w) % A.length] * 7, r = Math.abs(v % 1 * 2 - 1) ** 1.6, f = F[k] - .5, t = clamp(.12 + r * .38 + f * .7 + (tone[p] - .5) * .35), gap = smooth(3.2, .8, e), d = dust * smooth(.5, .72, B[k]) * (.6 + f); mixTo(o, L, D, t); o[0] = lerp(o[0], P[0], d); o[1] = lerp(o[1], P[1], d); o[2] = lerp(o[2], P[2], d); const g = 1 - gap * .78; o[0] *= g; o[1] *= g; o[2] *= g; o[3] = clamp(.62 - r * .12 + f * .35 - gap * .5); o[4] = clamp(.56 + f * .3 + d * .5 + B[k] * .16); });
}
export const bench = planks(2048, 1024, 4, '#b3926d', '#6d4c33', .5, 3), walnut = planks(1024, 512, 1, '#6f4a33', '#38210f', 0, 8);
const N5 = field(512, 512, 5, 5, 6, 21), N40 = field(512, 512, 64, 64, 3, 22);
export const plaster = bake(512, 512, (k, x, y, o) => { mixTo(o, [196, 189, 176], [226, 221, 210], smooth(.3, .7, N5[k])); o[3] = N5[k] * .6 + N40[k] * .4; o[4] = .93; });
export const grit = bake(512, 512, (k, x, y, o) => { const v = 226 + (N40[k] - .5) * 40 + (N5[k] - .5) * 46; o[0] = v; o[1] = v * .995; o[2] = v * .985; o[3] = N40[k] * .7 + N5[k] * .3; o[4] = clamp(.78 + N40[k] * .25); });
export const earth = bake(512, 512, (k, x, y, o) => { mixTo(o, [74, 58, 46], [148, 128, 108], clamp(N5[k] * 1.1 - .1 + (N40[k] - .5) * .6)); o[3] = N5[k] * .5 + N40[k] * .5; o[4] = .97; });
export const iron = bake(512, 512, (k, x, y, o) => { const r = smooth(.58, .75, N5[k]) * .5; mixTo(o, [58, 60, 62], [104, 72, 50], r); o[3] = N40[k]; o[4] = .5 + r * .5 + N40[k] * .14; o[5] = .75 - r * .7; });
export const linen = bake(256, 256, (k, x, y, o) => { const a = Math.sin(x * Math.PI / 2) * .5 + .5, b = Math.sin(y * Math.PI / 2) * .5 + .5, q = N5[(y * 2) * 512 + x * 2], v = .84 + .16 * Math.max(a, b) + (q - .5) * .14; o[0] = 206 * v; o[1] = 198 * v; o[2] = 182 * v; o[3] = Math.max(a, b); o[4] = .97; });

// 물레 판: 선반으로 깎은 동심원 홈에 흙물이 둥글게 말라붙었다
export const head = (() => { const n = 1024, S = field(n, n, 3, 24, 5, 31), G = field(n, n, 2, 256, 2, 32); return bake(n, n, (k, x, y, o) => { const X = x / n * 2 - 1, Y = y / n * 2 - 1, r = Math.min(.999, Math.hypot(X, Y)), a = (Math.atan2(Y, X) / 6.28318 + 1) % 1, j = (a * n | 0) + (r * n | 0) * n, slip = smooth(.5, .62, S[j] + (r < .5 ? .1 : 0)) * .85, q = r * 9 % 1, ring = smooth(.045, .015, Math.min(q, 1 - q)), v = 178 + (G[j] - .5) * 26 - ring * 48; o[0] = lerp(v, 205, slip); o[1] = lerp(v * 1.005, 194, slip); o[2] = lerp(v * 1.01, 176, slip); o[3] = clamp(.55 - ring * .3 + slip * .18 + (G[j] - .5) * .12); o[4] = clamp(.34 + slip * .5 + G[j] * .12); o[5] = .85 * (1 - slip); }); })();

// 벽돌: 불에 그을리고 모서리가 닳은 내화벽돌. 가로 4장 × 세로 12단
export const brick = (() => { const w = 1024, h = 1024, W = field(w, h, 10, 10, 5, 41), G = field(w, h, 96, 96, 3, 42), C = [[178, 128, 92], [160, 104, 74], [192, 152, 114], [138, 92, 70], [170, 140, 112]].map(c => c); return bake(w, h, (k, x, y, o) => { const row = Math.floor(y / h * 12), off = row % 2 * 128, xx = (x + off) % w, bx = xx % 256, by = y % (h / 12), i = (Math.floor(xx / 256) * 3 + row * 7 + (row * row % 5)) % 5, wob = (W[k] - .5) * 16, e = Math.min(bx, 256 - bx, by, h / 12 - by) + wob, m = smooth(3.5, 8, e), t = W[k], g = G[k], c = C[i], q = .72 + t * .5 + (g - .5) * .35; o[0] = lerp(150 + g * 40, c[0] * q, m); o[1] = lerp(138 + g * 36, c[1] * q, m); o[2] = lerp(122 + g * 32, c[2] * q, m); o[3] = clamp(m * .72 + (g - .5) * .3 + t * .12); o[4] = .95; }); })();
// 장작: 껍질과 나이테
export const bark = (() => { const A = field(512, 512, 14, 3, 5, 51), B = field(512, 512, 40, 6, 3, 52); return bake(512, 512, (k, x, y, o) => { const c = clamp(Math.abs(A[k] - .5) * 5), t = c * .7 + B[k] * .4; mixTo(o, [48, 34, 26], [142, 112, 84], clamp(t)); o[3] = clamp(t); o[4] = .96; }); })();
export const cutEnd = bake(256, 256, (k, x, y, o) => { const X = x / 128 - 1, Y = y / 128 - 1, n = N5[(y * 2) * 512 + x * 2], r = Math.hypot(X, Y) + (n - .5) * .16, a = Math.atan2(Y, X), v = .5 + .5 * Math.sin(r * 58), crack = smooth(.06, .01, Math.abs(Math.sin(a * 1.5 + n * 2))) * smooth(.9, .2, r); mixTo(o, [214, 178, 128], [168, 122, 78], v * .6 + n * .3); const e = (1 - crack * .6) * (r > .92 ? .4 : 1); o[0] *= e; o[1] *= e; o[2] *= e; o[3] = v * .4 + .3 - crack * .3; o[4] = .92; });

// 그릇 겉에 얹는 얼룩과 결(paint.js가 쓴다)
export const mottle = (() => { const w = 768, h = 384, A = field(w, h, 6, 4, 5, 61), B = field(w, h, 128, 96, 2, 62), mk = f => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), d = x.createImageData(w, h); for (let k = 0; k < w * h; k++) { const v = f(k); d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = v; d.data[k * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c; }; return { tone: mk(k => 255 - smooth(.35, .75, A[k]) * 40 - B[k] * 14), grain: mk(k => 255 - B[k] * 120), soft: mk(k => 255 - A[k] * 90) }; })();

// 불꽃: 위로 흐르는 잡음을 불빛 색으로
export const fireMat = (o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending, side: 2, uniforms: { t: { value: 0 }, k: { value: 0 }, red: { value: 0 }, hole: { value: o.hole || 0 }, solid: { value: o.solid ? 1 : 0 }, box: { value: new THREE.Vector4(...(o.box || [0, 0, 1, 1])) }, sc: { value: new THREE.Vector2(...(o.sc || [5, 2.4])) }, seed: { value: o.seed || 0 } },
  vertexShader: 'varying vec2 q; uniform vec4 box; void main(){ q=(uv-box.xy)/box.zw; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 q; uniform float t,k,red,hole,solid,seed; uniform vec2 sc;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
void main(){ vec2 p=vec2(q.x*sc.x+seed,q.y*sc.y); float w=fb(p*1.1+vec2(0.,-t*1.1)); vec2 r=p+vec2((w-.5)*1.3,-t*(1.5+k)); float f=fb(vec2(r.x*1.5,r.y*.75)); float tall=mix(.18,1.05+red*.35,k); float body=f*1.7-q.y/tall*.95-.34; float side=smoothstep(0.,.14,q.x)*smoothstep(1.,.86,q.x); if(hole>0.) side*=smoothstep(hole*.55,hole,abs(q.x-.5)); float a=smoothstep(.02,.62,body)*side*smoothstep(0.,.12,k);
  vec3 c=mix(vec3(.5,.035,.002),vec3(1.05,.24,.015),smoothstep(.06,.5,a)); c=mix(c,vec3(1.35,.68,.13),smoothstep(.55,1.,a)); c=mix(c,c*vec3(1.,.72,.45),red*.6);
  if(solid>.5){ float e=fb(vec2(q.x*9.,q.y*14.)+seed); float bed=smoothstep(.34,.12,q.y+(e-.5)*.22); vec3 em=mix(vec3(.05,.012,.004),vec3(.95,.13,.006),smoothstep(.42,.66,e+.1*sin(t*2.+e*20.)))*bed; vec3 back=vec3(.012,.008,.006)+vec3(.5,.13,.03)*k*(1.1-q.y); gl_FragColor=vec4(back+em*smoothstep(0.,.15,k)*(.3+.5*k)+c*a*.8,1.); } else gl_FragColor=vec4(c*a,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
export { N5, N40 };
