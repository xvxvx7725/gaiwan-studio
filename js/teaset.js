// 찻자리의 물건: 찻잎, 찻물, 차하(찻잎 접시), 공도배(유리 주전자), 찻잔, 화로, 매화.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, hex } from './data.js';
import { TEAS } from './teas.js';
import { tea, shot } from './scene.js';
import * as X from './mats.js';
const glazeM = new THREE.MeshPhysicalMaterial({ color: '#f1f2ee', roughness: .2, clearcoat: 1, clearcoatRoughness: .06, side: 2 }); // 얇은 백자는 제 그림자를 받지 않는다(가장자리에 점선이 생긴다)
const TAU = Math.PI * 2, std = (color, roughness = .8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = 1) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = !!cast; q.receiveShadow = m !== glazeM; return q; };
const group = (...a) => { const g = new THREE.Group(); g.add(...a); return g; }, V2 = a => new THREE.Vector2(...a), V3 = (...a) => new THREE.Vector3(...a);
const lathe = (p, m, seg = 56) => mesh(new THREE.LatheGeometry(X.round(p), seg), m);
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const radial = (stops, size = 128) => { const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), x = c.getContext('2d'), h = size / 2, g = x.createRadialGradient(h, h, 0, h, h, h); stops.forEach(([o, v]) => g.addColorStop(o, v)); x.fillStyle = g; x.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const shadeM = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(20,12,7,.6)'], [.5, 'rgba(20,12,7,.3)'], [1, 'rgba(20,12,7,0)']]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const shade = (w, d = w, y = .02) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadeM); q.rotation.x = -Math.PI / 2; q.position.y = y; q.renderOrder = 1; return q; };

// ── 찻잎 모양 ── 길이는 x축. 단위 하나가 약 7mm
function blade(L, W, { fold = 0, bend = 0, twist = 0, wave = 0, edge = 0, tip = 1.3 } = {}) {
  const nu = 10, nv = 4, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, v = p.getY(i) * 2, w = W / 2 * Math.pow(Math.sin(Math.PI * clamp(u * .96 + .03)), .8) * (1 + (u - .5) * -.3 * tip), a = v * fold, r = fold ? w / fold : 0;
    const y0 = fold ? r * (1 - Math.cos(a)) : 0, z0 = fold ? r * Math.sin(a) : w * v, y1 = y0 + wave * Math.sin(u * 14 + v * 2) * Math.abs(v), t = twist * (u - .5), b = bend * (u - .5);
    const y2 = y1 * Math.cos(t) - z0 * Math.sin(t), z2 = y1 * Math.sin(t) + z0 * Math.cos(t), R = bend ? L / bend : 0;
    p.setXYZ(i, bend ? (R - y2) * Math.sin(b) : (u - .5) * L, bend ? R - (R - y2) * Math.cos(b) : y2, z2);
    const e = 1 - edge * smooth(.72, 1, Math.abs(v)), mid = 1 - .16 * smooth(.3, 0, Math.abs(v)); c[i * 3] = mid * (1 - (1 - e) * .15); c[i * 3 + 1] = mid * e; c[i * 3 + 2] = mid * e;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const plainColor = g => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const spindle = (L, r, bend = .3) => { const g = new THREE.SphereGeometry(1, 10, 10).rotateZ(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = r * (1 - .35 * x); p.setXYZ(i, x * L / 2, p.getY(i) * k + bend * x * x, p.getZ(i) * k); } g.computeVertexNormals(); return plainColor(g); };
const knot = (r, rough, stripes) => { const g = new THREE.SphereGeometry(r, 16, 12), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, a = Math.atan2(z, x), n = stripes ? .5 + .5 * Math.sin(a * 3 + y * 7) : .5 + .3 * Math.sin(x * 6 + y * 4) + .3 * Math.sin(z * 7 - x * 3 + y * 5), k = r * (1 - rough + rough * n * 1.6); p.setXYZ(i, x * k * 1.12, y * k * .92, z * k); c.fill(.62 + .5 * clamp(n), i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const spiral = () => { const pts = Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = t * TAU * 1.7, r = .34 * (1 - t * .45); return V3((t - .5) * .8, Math.cos(a) * r, Math.sin(a) * r); }); return plainColor(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, .1, 5)); };
const bloom = (open) => { const all = []; for (const [n, r, lift, L] of [[15, .5, .12, 1.05], [13, .36, .5, .85], [9, .2, .95, .6]]) for (let i = 0; i < n; i++) { const a = lerp(lift + .55, lift, open), q = blade(L, .34, { fold: .7, bend: -.5 }); q.translate(L / 2, 0, 0).rotateZ(a).translate(r * .4, 0, 0).rotateY(i / n * TAU + r * 5); all.push(q); } const c = knot(.24, .3); { const a = c.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, .95, .62, .25); } c.scale(1, .7, 1); const g = mergeGeometries([...all, c]); g.computeBoundingSphere(); return g; };
const budLeaf = mergeGeometries([spindle(1.7, .15, .18), blade(1.9, .78, { fold: .5, bend: .9, wave: .03 }).rotateY(.55).translate(.25, .02, -.38)]);
const SHAPES = {
  flat: blade(2.1, .46, { fold: .35, bend: .25 }), fine: blade(1.75, .5, { fold: 2.2, twist: 5, bend: .7 }), strip: blade(2.7, .85, { fold: 2.3, twist: 4.4, bend: .6 }), curl: spiral(), needle: spindle(2.1, .19, .14), leafy: blade(2.4, 1.05, { fold: 1.1, bend: 1.1, twist: 1.2, wave: .08 }), ball: knot(.46, .32), pearl: knot(.52, .16, 1), nub: blade(1.15, .62, { fold: 1.8, twist: 2.4, bend: .8 }), flower: bloom(.15),
  bud: budLeaf, small: blade(1.7, .72, { fold: .7, bend: .6, wave: .05 }), big: blade(3, 1.5, { fold: .35, bend: .7, wave: .1, edge: .45 }), bloomed: bloom(1),
};
// 1g에 몇 개를 그릴지, 겹쳐 쌓이는 두께
const COUNT = { flat: 11, fine: 13, strip: 8, curl: 12, needle: 8, leafy: 6, ball: 8, pearl: 6, nub: 14, flower: 2.6 }, MAX = 110;
const leafMat = (rough) => new THREE.MeshPhysicalMaterial({ roughness: rough, side: 2, vertexColors: true, sheen: .3, sheenRoughness: .5, sheenColor: new THREE.Color('#fff8e0') });
const seeds = (() => { const r = rng(77); return Array.from({ length: MAX }, () => [r() * TAU, Math.sqrt(r()), r() * TAU, r(), r() * TAU, r()]); })();
const o3 = new THREE.Object3D(), col = new THREE.Color(), c1 = new THREE.Color(), c2 = new THREE.Color();
class Leaves {
  constructor(rough) { this.m = new THREE.InstancedMesh(SHAPES.flat, leafMat(rough), MAX); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.count = 0; }
  dress(shape, colors) { this.m.geometry = SHAPES[shape]; c1.set(colors[0]); c2.set(colors[1]); seeds.forEach((s, i) => this.m.setColorAt(i, col.copy(c1).lerp(c2, s[5] ** 1.4).multiplyScalar(.86 + s[3] * .26))); this.m.instanceColor.needsUpdate = true; }
  set(i, x, y, z, rx, ry, rz, k) { o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz, 'YXZ'); o3.scale.setScalar(Math.max(k, .0001)); o3.updateMatrix(); this.m.setMatrixAt(i, o3.matrix); }
  done(n) { this.m.count = n; this.m.instanceMatrix.needsUpdate = true; }
}
export const countOf = (k, g) => Math.max(1, Math.min(MAX, Math.round(COUNT[TEAS[k].shape] * g)));

// ── 찻물 ── 바닥과 잎은 색유리처럼 곱해서 비치고, 그 위에 반사만 한 겹 얹는다
const RINGS = 9, SEG = 72;
export class Liquid {
  constructor() {
    const n = 1 + RINGS * SEG, idx = [], mk = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return g; };
    for (let i = 0; i < SEG; i++) { const j = (i + 1) % SEG; idx.push(0, 1 + j, 1 + i); for (let r = 1; r < RINGS; r++) { const a = 1 + (r - 1) * SEG, b = 1 + r * SEG; idx.push(a + i, a + j, b + i, a + j, b + j, b + i); } }
    this.g = mk(); this.g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.g.setIndex(idx);
    this.tint = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.MultiplyBlending, depthWrite: false, toneMapped: false, side: 2 }));
    this.film = new THREE.Mesh(this.g, new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: .03, clearcoat: 1, clearcoatRoughness: .02, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, envMapIntensity: .8 }));
    this.tint.renderOrder = 2; this.film.renderOrder = 3; this.o = group(this.tint, this.film); for (const m of [this.tint, this.film]) m.frustumCulled = false;
  }
  // ring: 가장자리 반지름들(또는 하나), deep: 깊이 0~1, k: 진하기, wave: 물결
  set(y, ring, c, k, deep, wave = 0, t = 0) {
    const p = this.g.attributes.position, q = this.g.attributes.color, rgb = hex(c).map(v => Math.max(v, 4) / 255), dark = 1 + .95 * (1 - (rgb[0] + rgb[1] * 2 + rgb[2]) / 4), put = (i, x, z, f) => { p.setXYZ(i, x, wave * Math.sin(f * 15 - t * 13) * (1 - f * .8), z); const e = k * dark * (deep * (.38 + .62 * (1 - f ** 6))); col.setRGB(rgb[0] ** e, rgb[1] ** e, rgb[2] ** e, THREE.SRGBColorSpace); q.setXYZ(i, col.r, col.g, col.b); };
    put(0, 0, 0, 0); for (let r = 1; r <= RINGS; r++) for (let i = 0; i < SEG; i++) { const f = r / RINGS, R = (ring.length ? ring[i] : ring) * f, a = i / SEG * TAU; put(1 + (r - 1) * SEG + i, Math.cos(a) * R, Math.sin(a) * R, f); }
    p.needsUpdate = q.needsUpdate = true; this.g.computeVertexNormals(); this.o.position.y = y;
  }
}

// ── 개완 안: 잎과 찻물 ──
export const cupSet = new THREE.Group(), liquor = new Liquid(); const dryIn = new Leaves(.82), wetIn = new Leaves(.42); cupSet.add(dryIn.m, wetIn.m, liquor.o);
// put: 담긴 정도, y: 수면(물이 없으면 바닥), soak: 풀린 정도 0~1, sink: 가라앉은 정도 0~1, R(y): 그 높이의 안쪽 반지름
export function cupLeaves({ k, g, put, floor, y, soak, sink, R, t, stir, scale }) {
  const T = TEAS[k], n = countOf(k, g), wetGeo = T.open === 'flower' ? 'flower' : T.open, water = y - floor > .25, lay = (T.shape === 'ball' || T.shape === 'pearl' ? .5 : .22) * scale; let hide = 0;
  for (let i = 0; i < n; i++) {
    const [a, r, q, s, w, h] = seeds[i], f = clamp((put * 1.35 - i / n) / .35), spin = t * (.05 + stir * .8) * (s > .5 ? 1 : .7); if (f <= 0) { dryIn.set(i, 0, floor, 0, 0, 0, 0, 0); wetIn.set(i, 0, floor, 0, 0, 0, 0, 0); hide++; continue; }
    const pile = floor + .16 + (i / n) * lay * Math.min(5, n / 14), low = Math.min(pile + soak * s * 1.1 * scale, Math.max(pile, y - .15)), dn = smooth(s * .55, s * .55 + .45, sink); let Y = water ? lerp(y - .06, low, dn) : low; const Lh = 1.05 * scale; let rx = Math.sin(w) * .5 * (water ? .5 + dn * .5 : 1), rz = Math.cos(w) * .5 * (water ? .5 + dn * .5 : 1);
    if (T.up && water && y - floor > Lh * 1.6) { const bob = .5 + .5 * Math.sin(t * .5 + w); const top = s > .4 + .5 * sink; Y = top ? y - Lh * (.95 + .5 * bob * soak) : lerp(floor + Lh, y - Lh * 1.3, (1 - sink) * bob * .8); rz = Math.PI / 2 + Math.sin(t * .7 + w) * .12; rx = 0; }
    const rr = Math.max(.1, R(clamp(Y, floor, Math.max(y, floor + .3))) - (T.up ? .5 : .95) * scale) * r * (water ? 1 : .8), A = a + spin; if (f < 1) Y += (1 - f * f) * 5;
    const x = Math.cos(A) * rr, z = Math.sin(A) * rr, o = clamp(soak * 1.5 - s * .5);
    dryIn.set(i, x, Y, z, rx, q + spin * .6, rz, scale * (o < 1 ? 1 - smooth(.25, .75, o) : 0)); wetIn.set(i, x, Y, z, rx, q + spin * .6, rz, scale * lerp(.55, 1, o) * smooth(.15, .6, o));
  }
  dryIn.done(n); wetIn.done(n); if (wetIn.k !== k) { wetIn.k = k; wetIn.dress(wetGeo === 'flower' ? 'bloomed' : wetGeo, T.wet); } if (dryIn.k !== k) { dryIn.k = k; dryIn.dress(T.shape, T.dry); }
}

// ── 차하 ── 한쪽이 좁아 잎을 흘려 넣는 백자 접시

const boat = (u, v) => { const w = 2.05 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6) * .86)) * (1 - .34 * smooth(-.2, 1, u)); return [u * 3.9, .1 + 1.15 * v * v * (1 - .2 * u) + .55 * Math.pow(Math.max(0, -u), 3), v * w]; };
const boatGeo = (() => { const g = new THREE.PlaneGeometry(2, 2, 44, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...boat(p.getX(i), p.getY(i))); g.computeVertexNormals(); return g; })();
const boatRim = (() => { const pts = []; for (let i = 0; i <= 30; i++) pts.push(V3(...boat(-1 + i / 15, 1))); for (let i = 1; i < 8; i++) pts.push(V3(...boat(1, 1 - i / 4))); for (let i = 0; i <= 30; i++) pts.push(V3(...boat(1 - i / 15, -1))); for (let i = 1; i < 8; i++) pts.push(V3(...boat(-1, -1 + i / 4))); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, .11, 8, true); })();
const LONG = new Set(['flat', 'fine', 'strip', 'needle', 'leafy']), mkDish = L => group(mesh(boatGeo, glazeM), mesh(boatRim, glazeM), L.m);
const fillDish = (L, k, n, put = 0) => { for (let i = 0; i < n; i++) { const [a, r, q, s, w] = seeds[i], u = Math.cos(a) * r * .6 - .1, v = Math.sin(a) * r * .5, b = boat(u, v), up = (i / n) * Math.min(1.3, n / 40) * (1 - r * r * .8), lng = LONG.has(TEAS[k].shape), turn = lng ? Math.sin(q) * .75 + (i % 2) * Math.PI : q; L.set(i, b[0], b[1] + .26 + up, b[2], Math.sin(w) * .22, turn, Math.cos(w) * .16, i / n < put ? 0 : lng ? .66 : .74); } L.done(n); };
const dishL = new Leaves(.82); export const dish = mkDish(dishL), D0 = V3(-3.4, -.05, 11.4); dish.position.copy(D0); dish.rotation.y = .32; tea.add(dish); const dishShade = shade(10, 6.4); dishShade.position.set(D0.x, -.03, D0.z); tea.add(dishShade);
export const loadDish = (k, g, put) => { if (dishL.k !== k) { dishL.k = k; dishL.dress(TEAS[k].shape, TEAS[k].dry); } fillDish(dishL, k, countOf(k, g), put); };

// ── 공도배 ── 유리는 반사와 테두리만 남긴다
const glassFilm = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: .04, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 0, envMapIntensity: .55 });
const glassEdge = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, vertexShader: 'varying vec3 n,e; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,e; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.6); gl_FragColor=vec4(mix(vec3(.88,.95,.96),vec3(.34,.42,.44),f),.05+f*.62); }' });
const glass = (g, x = 0, y = 0, z = 0) => { const a = new THREE.Mesh(g, glassEdge), b = new THREE.Mesh(g, glassFilm); a.renderOrder = 5; b.renderOrder = 6; const q = group(a, b); q.position.set(x, y, z); return q; };
export const P0 = V3(11.6, -.05, 3.2), PH = 5.6; const potGeo = (() => { const g = new THREE.LatheGeometry(X.round([[0, .12], [2.1, .1], [2.62, .4], [2.78, 1.4], [2.62, 3.6], [2.66, 5], [2.95, 6.1]]), 64), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = smooth(4.4, 6.1, y) * Math.exp(-a * a * 7); p.setXYZ(i, x + k * .95, y + k * .22, z * (1 - k * .35)); } g.computeVertexNormals(); return g; })();
const handle = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-2.55, 5, 0), V3(-3.7, 5.3, 0), V3(-4.35, 4.1, 0), V3(-4.05, 2.4, 0), V3(-2.7, 1.5, 0)]), 36, .22, 12).rotateY(-2.2);
const teaM = new THREE.MeshPhysicalMaterial({ roughness: .06, transparent: true, opacity: .82, depthWrite: false }), body = new THREE.Mesh(new THREE.CylinderGeometry(2.56, 2.5, 1, 56, 1, true).translate(0, .5, 0), teaM), pTop = new THREE.Mesh(new THREE.CircleGeometry(2.56, 56).rotateX(-Math.PI / 2), teaM.clone()), base = new THREE.Mesh(new THREE.CircleGeometry(2.5, 56).rotateX(-Math.PI / 2), teaM); body.renderOrder = 3; pTop.renderOrder = 4; base.position.y = .32;
export const pitcher = group(glass(potGeo), glass(handle), body, pTop, base); pitcher.position.copy(P0); const pitShade = shade(9.5); pitShade.position.set(P0.x, -.03, P0.z); tea.add(pitcher, pitShade);
// 찻물을 지나온 햇빛이 상에 떨어진 자리
const glowSpot = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 5.6), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glowSpot.rotation.set(-Math.PI / 2, 0, .68); glowSpot.position.set(P0.x + 3.6, .02, P0.z - 2.9); glowSpot.renderOrder = 2; tea.add(glowSpot);
export function pitcherTea(fill, c, k) { const e = clamp(k, .08, 2.2), rgb = hex(c).map(v => (v / 255) ** (e * 1.05)); for (const m of [teaM, pTop.material]) { m.color.setRGB(...rgb, THREE.SRGBColorSpace); m.emissive.copy(m.color); m.emissiveIntensity = .2; m.opacity = lerp(.45, .86, clamp(e)); } pTop.material.opacity = Math.min(.95, teaM.opacity + .06); const h = fill * 4.5; body.visible = pTop.visible = base.visible = fill > .015; body.scale.y = Math.max(.01, h); body.position.y = .32; pTop.position.y = .32 + h; glowSpot.material.color.copy(teaM.color); glowSpot.material.opacity = clamp(fill) * .5 * (pitcher.position.distanceTo(P0) < .5 ? 1 : 0); }

// ── 찻잔 두 개 ──
const cupProf = [[0, .3], [1.15, .3], [1.2, 0], [1.42, 0], [1.5, .45], [2.35, 1.35], [2.72, 2.75], [2.6, 2.78], [2.2, 1.5], [1.2, .72], [0, .62]];
export const cups = [[5.6, 11.6], [12.2, 11.2]].map(([x, z]) => { const L = new Liquid(), g = group(lathe(cupProf, glazeM), L.o), s = shade(8); g.position.set(x, -.05, z); s.position.set(x, -.03, z); tea.add(g, s); return { g, L, home: V3(x, -.05, z), lv: 0, sip: 0, k: 1 }; });
export function cupTea(q, c, t) { q.L.o.visible = q.lv > .03; if (q.lv > .03) { const y = lerp(.72, 2.35, q.lv); q.L.set(y, lerp(1.3, 2.5, Math.pow(q.lv, .55)), c, q.k * 1.1, .5 + q.lv * .6, 0, t); } }

// ── 물줄기 ──
export const stream = new THREE.Mesh(new THREE.CylinderGeometry(.17, .1, 1, 12).translate(0, -.5, 0), new THREE.MeshPhysicalMaterial({ roughness: .04, transparent: true, opacity: .75 })); stream.visible = false; tea.add(stream);
export const flow = (x, y, z, h, w, c, clear) => { stream.visible = h > .05; stream.position.set(x, y, z); stream.scale.set(w, h, w); stream.material.color.set(c); stream.material.opacity = clear ? .42 : .8; };

// ── 화로와 숯불, 뒤쪽의 매화와 차통 ──
const clayM = X.surf(X.grit, { color: '#a4583c', bump: 1.4, rx: 2 }), emberM = new THREE.MeshBasicMaterial({ color: '#ff7a2a' }), stove = group(lathe([[0, 0], [2.6, 0], [2.9, .5], [2.7, 1.2], [3.15, 2.6], [3.1, 3.3], [2.75, 3.3], [2.5, 1.9], [0, 1.6]], clayM), shade(12)); export const STOVE = V3(-11.6, -.05, -10.4);
stove.position.copy(STOVE); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 1.5 * Math.sqrt(i / 9) : 0; const q = mesh(new THREE.DodecahedronGeometry(.62, 0), i % 3 ? emberM : std('#241c18', .9), Math.cos(a) * r, 2.1 + (i % 2) * .2, Math.sin(a) * r, 0); q.rotation.set(i, i * 2, 0); stove.add(q); } for (let i = 0; i < 3; i++) stove.add(mesh(new RoundedBoxGeometry(.7, .7, .7, 2, .15), clayM, Math.cos(i * TAU / 3 + .5) * 2.7, 3.4, Math.sin(i * TAU / 3 + .5) * 2.7)); const mouth = mesh(new THREE.CircleGeometry(.75, 20), emberM, .55, 1.05, 2.83, 0); mouth.rotation.set(-.1, .2, 0); stove.add(mouth); const ember = new THREE.PointLight('#ff8a3a', 14, 12, 1.6); ember.position.set(0, 3.4, 1.6); stove.add(ember); tea.add(stove);
export const embers = t => { const k = .8 + .12 * Math.sin(t * 3.1) + .08 * Math.sin(t * 7.7); emberM.color.setRGB(1 * k, .34 * k, .1 * k); ember.intensity = 14 * k; };
{ const TB = -3.2, celadon = new THREE.MeshPhysicalMaterial({ color: '#a9c6b4', roughness: .2, clearcoat: 1, side: 2 }), vase = lathe([[0, 0], [2.6, 0], [2.7, .5], [4.6, 3.2], [4.9, 5.6], [3.4, 8.4], [1.7, 10], [1.5, 12], [2.1, 13.4], [1.8, 13.4], [1.2, 12], [1.3, 10], [0, 9]], celadon), bark = X.surf(X.bark, { rx: 1, ry: 3, bump: 3, color: '#8a7466' }), tips = [], g = group(vase, shade(20));
  const branch = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))); g.add(mesh(new THREE.TubeGeometry(c, 30, r, 7), bark)); for (let i = 3; i <= 10; i++) tips.push(c.getPoint(i / 10)); };
  branch([[0, 10, 0], [-.6, 14, 0], [-2.8, 17.4, .6], [-6.4, 19, .4], [-10.4, 21.6, 1]], .24); branch([[-2.6, 17.2, .5], [-2, 20, .2], [-3.4, 23.4, -.4], [-2.6, 26, 0]], .15); branch([[0, 10, 0], [.8, 15, .4], [3, 19, 0], [3.6, 23, .8]], .18); branch([[-6.2, 19, .4], [-8, 17.4, 1.4], [-10.6, 17, 1]], .11);
  const petal = blade(.62, .6, { fold: .5, bend: -.7, tip: -1.2 }), flower = mergeGeometries([0, 1, 2, 3, 4].map(i => petal.clone().translate(.36, 0, 0).rotateZ(.25).rotateY(i / 5 * TAU))), r = rng(5), n = 44, fl = new THREE.InstancedMesh(flower, std('#ffffff', .7, { side: 2, vertexColors: true }), n), eye = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), std('#d8a63a', .7), n); fl.castShadow = true;
  for (let i = 0; i < n; i++) { const p = tips[Math.floor(r() * tips.length)]; o3.position.set(p.x + (r() - .5) * .9, p.y + (r() - .5) * .9, p.z + .15 + r() * .4); o3.rotation.set(1.1 + (r() - .5) * 1.6, r() * TAU, (r() - .5) * 1.2); o3.scale.setScalar(i % 4 ? .85 + r() * .45 : .45); o3.updateMatrix(); fl.setMatrixAt(i, o3.matrix); eye.setMatrixAt(i, o3.matrix); fl.setColorAt(i, col.set(['#fbe3e4', '#f4bcc4', '#fff5f2'][i % 3])); } g.add(fl, eye); g.position.set(7.5, TB, -29); g.scale.setScalar(.62); tea.add(g);
  const jar = (x, z, k, m, lid) => { const q = group(lathe([[0, 0], [3, 0], [3.3, .5], [3.5, 5.6], [2.9, 6.8], [2.3, 7.2], [0, 7.2]], m), lathe([[0, 8.7], [.5, 8.7], [.6, 8.3], [.4, 8], [2.5, 7.8], [2.6, 7.1], [0, 7.1]], lid), shade(15)); q.position.set(x, TB, z); q.scale.setScalar(k); tea.add(q); }; jar(20, -23, .95, glazeM, glazeM); jar(28, -27, 1.15, X.surf(X.grit, { color: '#7a4634', bump: .8, rx: 2 }), X.surf(X.walnut, { rx: .4, ry: .3, bump: .6 })); }

// ── 고르는 카드에 넣을 찻잎 사진 ──
const thumbs = {}; let mini; export function thumb(k) {
  if (thumbs[k]) return thumbs[k]; if (!mini) { const L = new Leaves(.82), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1.45, .1, 60), sun = new THREE.DirectionalLight('#fff4e4', 2.6); sun.position.set(-6, 9, 5); c.position.set(0, 12.6, 9.6); c.lookAt(0, .2, .1); s.background = new THREE.Color('#d9d2c6'); s.add(mkDish(L), sun, shade(11, 7, -.05)); mini = { L, s, c }; }
  mini.L.dress(TEAS[k].shape, TEAS[k].dry); fillDish(mini.L, k, countOf(k, TEAS[k].shape === 'flower' ? 4 : 7)); return thumbs[k] = shot(mini.s, mini.c, 232, 160);
}
