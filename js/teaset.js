// 찻자리의 물건: 찻잎, 찻물, 차하(찻잎 접시), 공도배(유리 주전자), 찻잔, 화로, 매화.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, hex } from './data.js';
import { TEAS } from './teas.js';
import { Drift, table, pool } from './float.js';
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

export { mesh, group, lathe, shade, std, glazeM, rng, radial };
export let vase = null; export const jars = [];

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
export const countOf = (k, g) => Math.max(1, Math.min(MAX, Math.round(COUNT[TEAS[k].shape] * (g + 1.4 * Math.exp(-g / 3))))); // 작은 잔에서도 잎이 알아볼 만큼 보이게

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
  // cx·slope: 기울어진 잔에서 물의 가운데와 기울기, jx·jz: 물결이 퍼져 나오는 자리
  set(y, ring, c, k, deep, wave = 0, t = 0, { cx = 0, slope = 0, jx = 0, jz = 0 } = {}) {
    const p = this.g.attributes.position, q = this.g.attributes.color, rgb = hex(c).map(v => Math.max(v, 4) / 255), dark = 1 + .95 * (1 - (rgb[0] + rgb[1] * 2 + rgb[2]) / 4), put = (i, x, z, f) => { const d = Math.hypot(x - jx, z - jz); p.setXYZ(i, x + cx, slope * (x + cx) + wave * Math.sin(d * 4.2 - t * 17) * Math.exp(-d * .38), z); const e = k * dark * (deep * (.38 + .62 * (1 - f ** 6))); col.setRGB(rgb[0] ** e, rgb[1] ** e, rgb[2] ** e, THREE.SRGBColorSpace); q.setXYZ(i, col.r, col.g, col.b); };
    put(0, 0, 0, 0); for (let r = 1; r <= RINGS; r++) for (let i = 0; i < SEG; i++) { const f = r / RINGS, R = (ring.length ? ring[i] : ring) * f, a = i / SEG * TAU; put(1 + (r - 1) * SEG + i, Math.cos(a) * R, Math.sin(a) * R, f); }
    p.needsUpdate = q.needsUpdate = true; this.g.computeVertexNormals(); this.o.position.y = y;
  }
}

// ── 개완 안: 잎과 찻물 ──
export const cupSet = new THREE.Group(), liquor = new Liquid(); const dryIn = new Leaves(.82), wetIn = new Leaves(.42); cupSet.add(dryIn.m, wetIn.m, liquor.o);
const HALF = { flat: .9, fine: .75, strip: 1.1, curl: .6, needle: .9, leafy: 1.05, nub: .5, flower: 1.05 }, drift = new Drift(MAX); export const calmLeaves = () => { drift.reset(); foam.forEach(f => { f.l = 0; }); };
// 따를 때 이는 거품. 뚜껑으로 밀면 한쪽으로 걷힌다
const foamM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, 1.5), new THREE.MeshPhysicalMaterial({ color: '#fffdf2', roughness: .08, transparent: true, opacity: .42, depthWrite: false, clearcoat: 1 }), 54), foam = Array.from({ length: 54 }, () => ({ x: 0, z: 0, s: 0, l: 0 })); foamM.frustumCulled = false; foamM.renderOrder = 4; cupSet.add(foamM); let foamI = 0, foamT = 0;
function froth(dt, { lvl, slope, B, jet, brush, w, out }) {
  if (jet) { foamT += dt; while (foamT > .05) { foamT -= .05; const f = foam[foamI++ % foam.length], a = Math.random() * TAU; Object.assign(f, { x: jet.x + Math.cos(a) * .9, z: jet.z + Math.sin(a) * .9, s: .06 + Math.random() ** 2 * .17, l: 2.5 + Math.random() * 6 }); } }
  foam.forEach((f, i) => { f.l -= dt * (out ? 4 : 1); if (lvl == null || f.l <= 0) { o3.scale.setScalar(0); o3.updateMatrix(); foamM.setMatrixAt(i, o3.matrix); return; } const R = B.at(lvl) - .12, r = Math.hypot(f.x, f.z) || .01, x = f.x; f.x += (-f.z * w * .8 + x / r * .5) * dt; f.z += (x * w * .8 + f.z / r * .5) * dt; if (brush && Math.abs(f.x - brush.x) < 1.4) f.x += brush.v * dt; const q = Math.hypot(f.x, f.z); if (q > R) { f.x *= R / q; f.z *= R / q; } o3.position.set(f.x, lvl + slope * f.x - .02, f.z); o3.rotation.set(0, 0, 0); o3.scale.setScalar(f.s * Math.min(1, f.l * 2)); o3.updateMatrix(); foamM.setMatrixAt(i, o3.matrix); }); foamM.instanceMatrix.needsUpdate = true;
}
// 담긴 정도 put, 수면 lvl(없으면 null), 풀린 정도 soak 0~1. 나머지는 float.js의 step과 같다
export function cupLeaves(o) {
  const { k, g, soak, scale, dt } = o, T = TEAS[k], n = countOf(k, g), geo = T.open === 'flower' ? 'bloomed' : T.open, round = T.shape === 'ball' || T.shape === 'pearl'; if (o.put <= 0) drift.reset(); else drift.step(dt, { ...o, n, seeds, up: T.up, heavy: round && soak < .5, size: scale, half: round ? lerp(.45, 1.15, soak) : HALF[T.shape] || .85, gap: round ? lerp(.85, 1.25, soak) : T.shape === 'flower' ? 1.5 : lerp(.72, .95, soak) }); froth(dt, { ...o, w: drift.w });
  for (let i = 0; i < n; i++) {
    if (!drift.on[i]) { dryIn.set(i, 0, -9, 0, 0, 0, 0, 0); wetIn.set(i, 0, -9, 0, 0, 0, 0, 0); continue; }
    const [, , q, s, w] = seeds[i], j = i * 3, tu = drift.tum[i], ph = drift.ph[i], op = clamp(soak * 1.5 - s * .5); let rx = Math.sin(w) * .32 + Math.sin(ph + q) * tu * 1.3, rz = Math.cos(w) * .26 + Math.cos(ph * .8 + w) * tu * 1.3; if (T.up) { const st = drift.sub[i] * smooth(.1, .5, soak); rz = lerp(rz, Math.PI / 2 + Math.sin(ph * .5 + w) * .22, st); rx *= 1 - st; }
    const ry = q + drift.yaw[i], x = drift.p[j], y = drift.p[j + 1], z = drift.p[j + 2]; dryIn.set(i, x, y, z, rx, ry, rz, scale * (op < 1 ? 1 - smooth(.25, .75, op) : 0)); wetIn.set(i, x, y, z, rx, ry, rz, scale * lerp(.55, 1, op) * smooth(.15, .6, op));
  }
  dryIn.done(n); wetIn.done(n); if (wetIn.k !== k) { wetIn.k = k; wetIn.dress(geo, T.wet); } if (dryIn.k !== k) { dryIn.k = k; dryIn.dress(T.shape, T.dry); }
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
// 입술은 둥글게 말려 있고, 한쪽이 부리처럼 넓게 빠져나온다
export const P0 = V3(11.6, -.05, 3.2), LIPX = 3.62, LIPY = 6.24; const beak = (x, y, z) => { const a = Math.atan2(z, x), k = smooth(3.9, 6.1, y) * Math.exp(-a * a * 4.2); return [x + k * .8, y + k * .16, z * (1 - k * .2)]; };
const potGeo = (() => { const g = new THREE.LatheGeometry(X.round([[0, .12], [2.1, .1], [2.62, .4], [2.78, 1.4], [2.62, 3.6], [2.62, 5], [2.82, 6.1]]), 96), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...beak(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g; })();
const lipGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 72 }, (_, i) => V3(...beak(Math.cos(i / 72 * TAU) * 2.83, 6.1, Math.sin(i / 72 * TAU) * 2.83))), true), 144, .1, 10, true);
// 손잡이는 부리 반대쪽에 붙는다. 두 끝은 몸통에 녹아 붙은 듯 넓어진다
const handle = (() => { const c = new THREE.CatmullRomCurve3([V3(-2.62, 5.1, 0), V3(-3.3, 5.35, 0), V3(-4.15, 4.9, 0), V3(-4.4, 3.7, 0), V3(-3.95, 2.45, 0), V3(-3.2, 1.85, 0), V3(-2.7, 1.8, 0)]), N = 48, S = 14, g = new THREE.TubeGeometry(c, N, 1, S), p = g.attributes.position; for (let i = 0; i <= N; i++) { const o = c.getPointAt(i / N), e = Math.min(i, N - i) / N, r = (.2 + .07 * Math.exp(-((e / .06) ** 2))) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, e / .035)) ** 2)); for (let j = 0; j <= S; j++) { const q = i * (S + 1) + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * r, o.y + (p.getY(q) - o.y) * r, o.z + (p.getZ(q) - o.z) * r); } } g.computeVertexNormals(); return g.rotateY(-.45); })();
const teaM = new THREE.MeshPhysicalMaterial({ roughness: .06, transparent: true, opacity: .82, depthWrite: false }), body = new THREE.Mesh(new THREE.CylinderGeometry(2.54, 2.5, 1, 56, 1, true), teaM), pTop = new THREE.Mesh(new THREE.CircleGeometry(2.54, 56).rotateX(-Math.PI / 2), teaM.clone()), base = new THREE.Mesh(new THREE.CircleGeometry(2.5, 56).rotateX(-Math.PI / 2), teaM); body.renderOrder = 3; pTop.renderOrder = 4; base.position.y = .32; pTop.material.side = 2; pTop.frustumCulled = body.frustumCulled = false; const bodyTop = [...Array(body.geometry.attributes.position.count).keys()].filter(i => body.geometry.attributes.position.getY(i) > 0);
{ const p = body.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, .32); }
export const pitcher = group(glass(potGeo), glass(lipGeo), glass(handle), body, pTop, base); pitcher.position.copy(P0); const pitShade = shade(9.5); pitShade.position.set(P0.x, -.03, P0.z); tea.add(pitcher, pitShade);
// 기울여도 물은 수평을 지킨다
function level(h) { const s = Math.min(3, Math.tan(Math.min(1.25, -pitcher.rotation.z))), y0 = Math.min(.32 + h, LIPY - .1 - s * 2.54), f = x => clamp(y0 + s * x, .34, 5.95), a = body.geometry.attributes.position, b = pTop.geometry.attributes.position; for (const i of bodyTop) a.setY(i, f(a.getX(i))); for (let i = 0; i < b.count; i++) b.setY(i, f(b.getX(i))); a.needsUpdate = b.needsUpdate = true; pTop.geometry.computeVertexNormals(); }
// 남은 양에 맞춰, 찻물이 부리에 닿을 만큼만 기울인다
export const pitchTilt = fill => -Math.atan((LIPY + .1 - .32 - fill * 4.5) / 2.7);// 찻물을 지나온 햇빛이 상에 떨어진 자리
const glowSpot = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 5.6), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glowSpot.rotation.set(-Math.PI / 2, 0, .68); glowSpot.position.set(P0.x + 3.6, .02, P0.z - 2.9); glowSpot.renderOrder = 2; tea.add(glowSpot);
export function pitcherTea(fill, c, k) { const e = clamp(k, .08, 2.2), rgb = hex(c).map(v => (v / 255) ** (e * 1.05)); for (const m of [teaM, pTop.material]) { m.color.setRGB(...rgb, THREE.SRGBColorSpace); m.emissive.copy(m.color); m.emissiveIntensity = .2; m.opacity = lerp(.45, .86, clamp(e)); } pTop.material.opacity = Math.min(.95, teaM.opacity + .06); const h = fill * 4.5; body.visible = pTop.visible = base.visible = fill > .015; level(h); glowSpot.material.color.copy(teaM.color); glowSpot.material.opacity = clamp(fill) * .5 * (pitcher.position.distanceTo(P0) < .5 ? 1 : 0); }

// ── 찻잔 두 개 ──
const cupProf = [[0, .3], [1.15, .3], [1.2, 0], [1.42, 0], [1.5, .45], [2.35, 1.35], [2.72, 2.75], [2.6, 2.78], [2.2, 1.5], [1.2, .72], [0, .62]];
export const cups = [[5.6, 11.6], [12.2, 11.2]].map(([x, z]) => { const L = new Liquid(), g = group(lathe(cupProf, glazeM), L.o), s = shade(8); g.position.set(x, .1, z); s.position.set(x, -.03, z); tea.add(g, s); return { g, L, s, home: V3(x, .1, z), lv: 0, sip: 0, k: 1 }; });
const cupB = table(y => y < .72 ? 1.2 : y < 1.5 ? lerp(1.2, 2.2, (y - .72) / .78) : lerp(2.2, 2.6, (y - 1.5) / 1.28), .64, 2.76); export const cupLvl = lv => lerp(.72, 2.35, lv);
// 마시려고 기울이면 찻물이 입술 쪽으로 흘러 줄어든다
export function cupTea(q, c, t) { const a = q.g.rotation.x; let see = q.lv > .03; if (see && a > .02) { const s = Math.min(3, Math.tan(a)), y = Math.min(cupLvl(q.lv), 2.74 - 2.56 * s), w = pool(cupB, y, s); q.L.o.rotation.y = -Math.PI / 2; see = !!w; if (w) q.L.set(y, w.ring, c, q.k * 1.1, .3 + q.lv * .6, 0, t, { cx: w.cx, slope: s }); } else if (see) { q.L.o.rotation.y = 0; const y = cupLvl(q.lv); q.L.set(y, cupB.at(y) * .99, c, q.k * 1.1, .5 + q.lv * .6, q.pour ? .05 : 0, t); } q.L.o.visible = see; }

// ── 물줄기 ──
// 처음엔 굵고 떨어질수록 가늘어지며, 앞으로 휘어 떨어진다
const SN = 26, SS = 12, GR = 60, sg = new THREE.CylinderGeometry(1, 1, 1, SS, SN, true); export const stream = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ roughness: .03, transparent: true, opacity: .75, clearcoat: 1, depthWrite: false })); stream.visible = false; stream.frustumCulled = false; stream.renderOrder = 7; tea.add(stream);
export const drift3 = (h, v) => v * Math.sqrt(2 * Math.max(0, h) / GR); // 떨어지는 동안 앞으로 나아간 거리
export const flow = (x, y, z, h, w, c, clear, v = 2, t = 0) => { stream.visible = h > .05; if (!stream.visible) return; const p = sg.attributes.position, T = Math.sqrt(2 * h / GR), at = new THREE.Vector3(), d = new THREE.Vector3(); for (let i = 0; i <= SN; i++) { const s = i / SN * T; at.set(x + v * s, y - GR * s * s / 2, z); d.set(v, -GR * s, 0).normalize(); const fall = y - at.y, r = w * .21 * Math.pow(1 + fall * .55, -.34) * (1 + .1 * Math.sin(fall * 5.5 - t * 34) * Math.min(1, fall * .4)); for (let j = 0; j <= SS; j++) { const a = j / SS * TAU, n = Math.cos(a) * r; p.setXYZ(i * (SS + 1) + j, at.x - d.y * n, at.y + d.x * n, at.z + Math.sin(a) * r); } } p.needsUpdate = true; sg.computeVertexNormals(); stream.material.color.set(c); stream.material.opacity = clear ? .46 : .82; };
// ── 화로와 숯불, 뒤쪽의 매화와 차통 ──
// 풍로: 손으로 빚어 문지른 붉은 흙 몸통에 아궁이가 실제로 뚫려 있고, 입 언저리는 그을렸다
const clayM = X.surf(X.grit, { color: '#a04c33', bump: 2, rx: 5, ry: 2.4, side: 2 }), clayC = clayM.clone(); clayC.vertexColors = true;
const SB = new THREE.SplineCurve([[2.3, .34], [2.56, .44], [2.86, .85], [3, 1.3], [2.9, 1.78], [2.6, 2.1], [2.68, 2.34], [3.02, 2.74], [3.24, 3.12], [3.22, 3.34], [3.02, 3.4], [2.84, 3.28], [2.6, 2.8], [2.36, 2.3]].map(a => new THREE.Vector2(...a))).getPoints(72), DOOR = .2, sr = y => { for (let i = 1; i < SB.length; i++) if (SB[i].y >= y) return SB[i].x; return 3; };
const hearth = (() => { const N = 120, p = [], uv = [], c = [], ix = [], arch = (a, y) => { const u = Math.abs(a) * 2.9; return u < .74 && y > .66 && y < 1.08 + Math.sqrt(.5476 - u * u) * .68; }; SB.forEach((v, i) => { for (let j = 0; j <= N; j++) { const a = j / N * TAU - Math.PI, t = a + DOOR, wob = 1 + .006 * Math.sin(t * 3 + v.y * 2) + .003 * Math.sin(v.y * 34); p.push(v.x * wob * Math.sin(t), v.y, v.x * wob * Math.cos(t)); uv.push(j / N, v.y / 4); const in_ = i > 56 ? (i - 56) / 16 : 0, lip = Math.max(0, 1 - Math.abs(v.y - 3.4) / .55) * (.62 + .3 * Math.sin(t * 2 + 1) * Math.sin(t * 5)), dr = Math.max(0, 1 - Math.hypot(a * 2.9, (v.y - 1.75) * 1.5) / 1.3) * 1.1, cut = [1.62, 1.72, .78].some(y => Math.abs(v.y - y) < .028) ? .5 : 0, fire = .12 + .12 * Math.sin(t * 2 - v.y) * Math.sin(t * 3 + v.y * 2), k = Math.min(.86, Math.max(lip, dr, in_, cut, fire)); c.push(1 - k * .82, 1 - k * .86, 1 - k * .88); } });
  for (let i = 0; i < SB.length - 1; i++) for (let j = 0; j < N; j++) { const a = (j + .5) / N * TAU - Math.PI; if (i < 50 && arch(a, (SB[i].y + SB[i + 1].y) / 2)) continue; const q = i * (N + 1) + j, r = q + N + 1; ix.push(q, q + 1, r, q + 1, r + 1, r); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return mesh(g, clayC); })();
// 아궁이 테두리와 안쪽: 재가 쌓이고 불빛이 비친다
const on = (u, y, d = 0) => { const a = DOOR + u / 2.9, r = sr(y) + d; return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)); }, jamb = [[-.76, .64], [-.77, .86], ...Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (1 - i / 12); return [Math.cos(t) * .77, 1.08 + Math.sin(t) * .53]; }), [.77, .86], [.76, .64]].map(a => on(a[0], a[1], .03));
const glowM = new THREE.MeshBasicMaterial({ side: 2, map: radial([[0, '#ffb050'], [.35, '#e2561c'], [.75, '#56190c'], [1, '#1a0a07']], 128) }), deep = mesh(new THREE.CylinderGeometry(2.05, 2.05, 1.5, 20, 1, true, DOOR - .5, 1), glowM, 0, 1.15, 0, 0);
// 숯: 겉은 재로 희끗하고 틈은 붉다
const crack = (() => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), r = rng(61); x.fillStyle = '#2a0a04'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 46; i++) { x.globalAlpha = .25 + r() * .5; x.fillStyle = r() < .4 ? '#ffb45a' : '#ff5a1c'; x.beginPath(); x.ellipse(r() * 64, r() * 64, 2 + r() * 8, 1.5 + r() * 4, r() * 3, 0, TAU); x.fill(); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; })(), hotM = new THREE.MeshStandardMaterial({ color: '#3a1a12', roughness: .95, emissive: '#ffffff', emissiveMap: crack, emissiveIntensity: 1.3 }), ashM = std('#ffffff', 1);
const nuts = (m, n, f) => { const q = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 10, 8).scale(1.6, 1, 1), m, n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const k = f(i, o); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (k) q.setColorAt(i, c.set(k)); } return q; }, R6 = rng(67), spin = o => o.rotation.set(R6() * .9 - .45, R6() * 6, R6() * .9 - .45);
const bed = nuts(hotM, 44, (i, o) => { const a = i * 2.4, r = 2.2 * Math.sqrt(i / 44); o.position.set(Math.cos(a) * r, 2.78 - r * .07 + R6() * .12, Math.sin(a) * r); spin(o); }), dusty = nuts(ashM, 24, (i, o) => { const a = R6() * TAU, r = 2.15 * Math.sqrt(R6()); o.position.set(Math.cos(a) * r, 3.02 - r * .07 + R6() * .1, Math.sin(a) * r); o.scale.setScalar(.75 + R6() * .25); spin(o); return ['#2b2523', '#4a4440', '#6a625c', '#1d1917'][i % 4]; }), fallen = nuts(hotM, 5, (i, o) => { o.position.copy(on((i - 2) * .24, .84, -.5 - R6() * .2)); o.scale.setScalar(.5); spin(o); }), ash = mesh(new THREE.SphereGeometry(.8, 18, 10, 0, TAU, 0, Math.PI / 2).scale(1, .24, .7), std('#6f6760', 1), 0, .62, 0, 0); ash.position.copy(on(0, .68, -.5)); ash.rotation.y = DOOR;
const ringOf = (r, w, y) => mesh(new THREE.TorusGeometry(r, w, 8, 72).rotateX(Math.PI / 2), clayM, 0, y, 0);
export const stove = group(hearth, mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(jamb), 60, .115, 10), clayM), mesh(new RoundedBoxGeometry(1.9, .16, .5, 3, .07), clayM, ...on(0, .6, .1).toArray()), deep, ash, bed, dusty, fallen, mesh(new THREE.CylinderGeometry(2.4, 2.3, .1, 40), clayM, 0, .38, 0), ringOf(2.62, .075, 2.12), ringOf(3.235, .06, 3.14), shade(12)); export const STOVE = V3(-11.6, -.05, -10.4); stove.children[2].rotation.y = DOOR; stove.position.copy(STOVE);
for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + DOOR + Math.PI / 3, x = Math.sin(a), z = Math.cos(a), foot = mesh(new THREE.SphereGeometry(.5, 16, 12).scale(1.1, .62, 1.1), clayM, x * 2.1, .28, z * 2.1), horn = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[3.2, 3.2], [3.02, 3.4], [2.7, 3.36], [2.4, 3.29], [2.05, 3.29]].map(([r, y]) => V3(x * r, y, z * r))), 14, .25, 12), clayM); horn.add(mesh(new THREE.SphereGeometry(.25, 14, 10), clayM, x * 2.05, 3.29, z * 2.05)); stove.add(foot, horn); } // 발 셋, 주전자를 받치는 뿔 셋
for (const d of [-1, 1]) { const a = DOOR + d * Math.PI / 2, e = mesh(new THREE.TorusGeometry(.42, .13, 10, 24, Math.PI), clayM, Math.sin(a) * 3.08, 2.74, Math.cos(a) * 3.08); e.rotation.set(0, a - Math.PI / 2, -Math.PI / 2 - .25); stove.add(e); }
// 허리에 눌러 찍은 연꽃잎 띠
{ const n = 40, q = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 10, 8).scale(1, 1.25, .42), clayM, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = sr(1.92) + .015; o.position.set(Math.sin(a) * r, 1.92, Math.cos(a) * r); o.rotation.set(-.62, a, 0, 'YXZ'); o.updateMatrix(); q.setMatrixAt(i, o.matrix); } q.castShadow = q.receiveShadow = true; stove.add(q); }
const ember = new THREE.PointLight('#ff8a3a', 14, 12, 1.6); ember.position.set(0, 3.4, 1.6); stove.add(ember); tea.add(stove);
let gust = 0, last = 0; export const blow = () => { gust = 1; }, wafting = () => gust; // 부채질하면 불이 환해졌다가 가라앉는다
export const embers = t => { gust = Math.max(0, gust - Math.min(.1, Math.max(0, t - last)) * .5); last = t; const k = .8 + .12 * Math.sin(t * 3.1) + .08 * Math.sin(t * 7.7) + gust * .9; hotM.emissiveIntensity = 1.5 * k; glowM.color.setScalar(Math.min(1.5, .95 * k)); ember.intensity = 14 * k; };
{ const TB = -3.2, celadon = new THREE.MeshPhysicalMaterial({ color: '#a9c6b4', roughness: .2, clearcoat: 1, side: 2 }), pot = lathe([[0, 0], [2.6, 0], [2.7, .5], [4.6, 3.2], [4.9, 5.6], [3.4, 8.4], [1.7, 10], [1.5, 12], [2.1, 13.4], [1.8, 13.4], [1.2, 12], [1.3, 10], [0, 9]], celadon), bark = X.surf(X.bark, { rx: 1, ry: 3, bump: 3, color: '#8a7466' }), tips = [], g = vase = group(pot, shade(20));
  const branch = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))); g.add(mesh(new THREE.TubeGeometry(c, 30, r, 7), bark)); for (let i = 3; i <= 10; i++) tips.push(c.getPoint(i / 10)); };
  branch([[0, 8.9, 0], [-.6, 14, 0], [-2.8, 17.4, .6], [-6.4, 19, .4], [-10.4, 21.6, 1]], .24); branch([[-2.6, 17.2, .5], [-2, 20, .2], [-3.4, 23.4, -.4], [-2.6, 26, 0]], .15); branch([[0, 10, 0], [.8, 15, .4], [3, 19, 0], [3.6, 23, .8]], .18); branch([[-6.2, 19, .4], [-8, 17.4, 1.4], [-10.6, 17, 1]], .11);
  const petal = blade(.62, .6, { fold: .5, bend: -.7, tip: -1.2 }), flower = mergeGeometries([0, 1, 2, 3, 4].map(i => petal.clone().translate(.36, 0, 0).rotateZ(.25).rotateY(i / 5 * TAU))), r = rng(5), n = 44, fl = new THREE.InstancedMesh(flower, std('#ffffff', .7, { side: 2, vertexColors: true }), n), eye = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), std('#d8a63a', .7), n); fl.castShadow = true;
  for (let i = 0; i < n; i++) { const p = tips[Math.floor(r() * tips.length)]; o3.position.set(p.x + (r() - .5) * .9, p.y + (r() - .5) * .9, p.z + .15 + r() * .4); o3.rotation.set(1.1 + (r() - .5) * 1.6, r() * TAU, (r() - .5) * 1.2); o3.scale.setScalar(i % 4 ? .85 + r() * .45 : .45); o3.updateMatrix(); fl.setMatrixAt(i, o3.matrix); eye.setMatrixAt(i, o3.matrix); fl.setColorAt(i, col.set(['#fbe3e4', '#f4bcc4', '#fff5f2'][i % 3])); } g.add(fl, eye); g.position.set(7.5, TB, -29); g.scale.setScalar(.62); tea.add(g);
  const jar = (x, z, k, m, lid) => { const q = group(lathe([[0, 0], [3, 0], [3.3, .5], [3.5, 5.6], [2.9, 6.8], [2.3, 7.2], [0, 7.2]], m), lathe([[0, 8.7], [.5, 8.7], [.6, 8.3], [.4, 8], [2.5, 7.8], [2.6, 7.1], [0, 7.1]], lid), shade(15)); q.position.set(x, TB, z); q.scale.setScalar(k); tea.add(q); jars.push(q); }; jar(20, -23, .95, glazeM, glazeM); jar(28, -27, 1.15, X.surf(X.grit, { color: '#7a4634', bump: .8, rx: 2 }), X.surf(X.walnut, { rx: .4, ry: .3, bump: .6 })); }

// ── 고르는 카드에 넣을 찻잎 사진 ──
const thumbs = {}; let mini; export function thumb(k) {
  if (thumbs[k]) return thumbs[k]; if (!mini) { const L = new Leaves(.82), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1.45, .1, 60), sun = new THREE.DirectionalLight('#fff4e4', 2.6); sun.position.set(-6, 9, 5); c.position.set(0, 12.6, 9.6); c.lookAt(0, .2, .1); s.background = new THREE.Color('#d9d2c6'); s.add(mkDish(L), sun, shade(11, 7, -.05)); mini = { L, s, c }; }
  mini.L.dress(TEAS[k].shape, TEAS[k].dry); fillDish(mini.L, k, countOf(k, TEAS[k].shape === 'flower' ? 4 : 7)); return thumbs[k] = shot(mini.s, mini.c, 232, 160);
}
