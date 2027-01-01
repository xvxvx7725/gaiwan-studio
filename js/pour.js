// 유약 붓기: 통과 잔 속의 유약, 국자, 떨어지는 줄기, 속벽을 적시는 막, 방울.
// 국자로 떠서 붓고, 잔을 기울여 돌리면 기운 수면이 닿은 데까지만 젖고, 남은 것은 쏟아 낸다.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './data.js';
import { scene } from './scene.js';
import * as X from './mats.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };

// ── 유약 표면 ── 줄기나 그릇이 닿은 자리에서 둥근 물결이 퍼진다. 걸쭉해서 금방 잦아든다
const uni = { uT: { value: 0 }, uH: { value: [0, 1, 2].map(() => new THREE.Vector4()) } }, hits = uni.uH.value;
export const hit = (i, x, z, amp) => { const h = hits[i]; if (amp >= h.z) h.set(x, z, amp, 0); };
export const glazeM = new THREE.MeshPhysicalMaterial({ roughness: .2, clearcoat: .7, clearcoatRoughness: .08, side: 2 });
glazeM.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = ( modelMatrix * vec4( position, 1. ) ).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG; uniform float uT; uniform vec4 uH[3];
vec2 swell() { vec2 g = vec2(0.); for (int i = 0; i < 3; i++) { vec2 d = vG.xz - uH[i].xy; float l = length(d) + 1e-3; g += d / l * cos(l * 5.5 - uT * 13.) * exp(-l * .55) * uH[i].z; } return g + .03 * vec2(sin(vG.z * 1.1 + uT * .5 + sin(vG.x * .7)), cos(vG.x * .9 - uT * .4 + sin(vG.z * .8))); }
float vein() { vec2 p = vG.xz * .42; p += .7 * vec2(sin(p.y * 1.7 + 1.), cos(p.x * 1.3)); p += .35 * vec2(sin(p.y * 3.1), cos(p.x * 2.7 + 2.)); return .5 + .5 * sin(p.x * 2.2 + p.y * 1.4); }`)
    .replace('#include <map_fragment>', '#include <map_fragment>\nfloat vn = vein(); diffuseColor.rgb *= ( .7 + .13 * vn + .05 * smoothstep( .78, .9, vn ) ) * ( 1. - .3 * smoothstep( 8.4, 10.5, length( vG.xz ) ) );')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 g = swell(); normal = normalize( normal + ( viewMatrix * vec4( -g.x, 0., -g.y, 0. ) ).xyz ); }').replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normal;\n#endif'); };
// 줄기와 방울, 국자에 묻은 유약
const wetM = new THREE.MeshPhysicalMaterial({ roughness: .16, clearcoat: 1, clearcoatRoughness: .05 });

// ── 속벽의 막 ── 그릇의 안쪽 면을 그대로 본떠 아주 조금 띄우고, 젖은 데까지만 보인다
const fu = { uA: { value: 1 } }, filmM = new THREE.MeshPhysicalMaterial({ roughness: .14, clearcoat: 1, clearcoatRoughness: .07, transparent: true });
filmM.onBeforeCompile = s => { Object.assign(s.uniforms, fu); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wet; varying float vW; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = wet; vQ = uv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vW; varying vec2 vQ; uniform float uA;')
    .replace('#include <map_fragment>', '#include <map_fragment>\nif ( vW < 0. ) discard; diffuseColor.a *= smoothstep( 0., .004, vW ) * uA; diffuseColor.rgb *= mix( .86, .96, smoothstep( 0., .03, vW ) );')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float a = vQ.x * 6.28318, h = .07 * smoothstep( 0., .028, vW ) * ( 1. - .35 * smoothstep( .03, .1, vW ) ) + .012 * smoothstep( .56, .72, vQ.y ) * sin( a * 9. + sin( vQ.y * 20. ) ) * sin( a * 4. + vQ.y * 9. ); vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), r1 = cross( py, normal ), r2 = cross( normal, px ); float det = dot( px, r1 ); normal = normalize( abs( det ) * normal - sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) ); }`).replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normal;\n#endif'); };
const film = new THREE.Mesh(new THREE.BufferGeometry(), filmM), pool = new THREE.Mesh(new THREE.BufferGeometry(), glazeM); film.receiveShadow = pool.receiveShadow = true; film.renderOrder = 1; film.visible = pool.visible = false;
let row, rows, seg, src, vs, line, level = -1; const up = V3(0, 1, 0), q = new THREE.Quaternion(), want = V3();
// 잔을 새로 들 때 안쪽 면을 본뜬다
export function seat(pot) {
  const g = pot.main.geometry, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv; seg = 1; while (t.getX(seg) > 0 || seg < 2) { if (t.getY(seg) !== t.getY(0)) break; seg++; } const all = p.count / seg; row = 0; for (let i = 1; i < all; i++) if (t.getY(i * seg) === .5 && t.getY((i - 1) * seg) === .5) row = i; rows = all - row;
  src = new Float32Array(rows * seg * 3); vs = new Float32Array(rows); const P = new Float32Array(src.length), ix = []; for (let i = 0; i < rows; i++) { vs[i] = t.getY((row + i) * seg); for (let j = 0; j < seg; j++) { const a = (row + i) * seg + j, k = (i * seg + j) * 3; src[k] = p.getX(a); src[k + 1] = p.getY(a); src[k + 2] = p.getZ(a); P[k] = src[k] + n.getX(a) * .03; P[k + 1] = src[k + 1] + n.getY(a) * .03; P[k + 2] = src[k + 2] + n.getZ(a) * .03; if (i && j) ix.push(a - row * seg - seg - 1, a - row * seg - 1, a - row * seg - seg, a - row * seg - seg, a - row * seg - 1, a - row * seg); } }
  film.geometry.dispose(); const f = film.geometry = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.BufferAttribute(n.array.slice(row * seg * 3, (row + rows) * seg * 3), 3)); f.setAttribute('uv', new THREE.BufferAttribute(t.array.slice(row * seg * 2, (row + rows) * seg * 2), 2)); f.setAttribute('wet', new THREE.BufferAttribute(new Float32Array(rows * seg).fill(-1), 1)); f.setIndex(ix);
  pool.geometry.dispose(); const w = pool.geometry = new THREE.BufferGeometry(), wi = []; for (let j = 1; j < seg; j++) wi.push(0, j, j + 1); w.setAttribute('position', new THREE.BufferAttribute(new Float32Array((seg + 1) * 3), 3)); w.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((seg + 1) * 3), 3)); w.setIndex(wi); line = new Float32Array(seg); up.set(0, 1, 0); level = -1; pot.g.add(film, pool); film.visible = pool.visible = false; film.frustumCulled = pool.frustumCulled = false; fu.uA.value = 1; filmM.roughness = .14; filmM.clearcoat = 1;
}
export const seatInfo = () => ({ seg, src, rows });
// 잔에서 가장 높은 곳과 가장 넓은 반지름. 꽃잎이나 주무른 잔도 국자가 비켜 가게 한다
export const reach = pot => { const p = pot.main.geometry.attributes.position; let y = 0, r = 0; for (let i = 0; i < p.count; i++) { y = Math.max(y, p.getY(i)); r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); } return { y, r }; };
export const floorY = () => src[1], rimY = () => { let m = 99; for (let j = 0; j < seg; j++) m = Math.min(m, src[((rows - 1) * seg + j) * 3 + 1]); return m; }, rimR = () => Math.hypot(src[(rows - 1) * seg * 3], src[(rows - 1) * seg * 3 + 2]);
// (dx, dz) 쪽으로 기울일 때 유약이 넘치는 입술 끝. w: 거기서 넘치는 반너비, r: 입술이 휜 반지름. 꽃잎 잔이면 꽃잎 끝이라 좁다
export function lip(dx, dz) { const o = (rows - 1) * seg, n = seg - 1, far = j => src[(o + (j + n * 2) % n) * 3] * dx + src[(o + (j + n * 2) % n) * 3 + 2] * dz; let b = 0, e = 1, g = 1; for (let j = 1; j < n; j++) if (far(j) > far(b)) b = j; const m = far(b); while (e < n / 4 && far(b + e) > m - .35) e++; while (g < n / 4 && far(b - g) > m - .35) g++; const k = (o + b) * 3, c = (o + (b + e) % n) * 3, d = (o + (b - g + n) % n) * 3, h = Math.hypot(src[c] - src[d], src[c + 2] - src[d + 2]) / 2; return { x: src[k] * .985, y: src[k + 1], z: src[k + 2] * .985, wall: Array.from({ length: 14 }, (_, i) => V3(src[k - seg * 3 * i], src[k - seg * 3 * i + 1], src[k - seg * 3 * i + 2])), now: Array.from({ length: 14 }, () => V3()), w: Math.min(1.25, h * .75), r: Math.max(.6, h * h / .7) }; }
// y: 가운데 축에서 잰 수면 높이. 수면은 늘 반듯하되 한 박자 늦게 따라온다. 수면이 벽과 만난 높이까지 젖는다
export function fill(pot, y, dt, show = true, all = 0) {
  pot.g.updateWorldMatrix(true, false); pot.g.getWorldQuaternion(q); want.set(0, 1, 0).applyQuaternion(q.invert()); up.lerp(want, 1 - Math.exp(-dt * 11)).normalize(); const p = pool.geometry.attributes.position, n = pool.geometry.attributes.normal, d = up.y * y, W = film.geometry.attributes.wet, lit = show && y > src[1] + .03; pool.visible = lit; film.visible = true; p.setXYZ(0, 0, y, 0); n.setXYZ(0, up.x, up.y, up.z);
  for (let j = 0; j < seg; j++) { let i = 0, s0 = -1, s = 0; for (; i < rows; i++) { const k = (i * seg + j) * 3; s = src[k] * up.x + src[k + 1] * up.y + src[k + 2] * up.z - d; if (s >= 0) break; s0 = s; } let v = 1, a = ((rows - 1) * seg + j) * 3, b = a, f = 0; if (i < rows) { b = (i * seg + j) * 3; a = i ? b - seg * 3 : b; f = i ? -s0 / (s - s0 || 1) : 0; v = i ? lerp(vs[i - 1], vs[i], f) : .5; }
    p.setXYZ(j + 1, lerp(src[a], src[b], f), lerp(src[a + 1], src[b + 1], f), lerp(src[a + 2], src[b + 2], f)); n.setXYZ(j + 1, up.x, up.y, up.z); const c = j / (seg - 1) * TAU; if (lit && i) line[j] = Math.max(line[j], v + .008 + .005 * Math.sin(c * 5 + 1) + .004 * Math.sin(c * 11)); if (all) line[j] = Math.max(line[j], lerp(.5, 1.02, all)); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) W.setX(i * seg + j, line[j] - vs[i]); p.needsUpdate = n.needsUpdate = W.needsUpdate = true;
}
// 마른 흙이 물을 빨아들이면 윤이 가시고 뽀얗게 마른다
export const dryFilm = (k, a) => { filmM.roughness = lerp(.14, .85, k); filmM.clearcoat = 1 - k; fu.uA.value = a; };

// ── 줄기 ── 입술에서는 넓고 얇게 넘치다가 떨어지며 하나로 모이고, 빨라질수록 가늘어진다
const A = 30, B = 16, GR = 62; export const flow = (() => { const g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, c = a + B + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((A + 1) * (B + 1) * 3), 3)); g.setIndex(ix); const m = new THREE.Mesh(g, wetM); wetM.side = 2; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
const T = V3(), N = V3(), P0 = V3();
// from: 입술, inn: 입술에서 안쪽 수면까지의 벡터, 또는 입술에서 안벽을 따라 들어간 점들(여기서부터 입술을 타고 넘는다), out: 밀려 나가는 빠르기, along: 입술의 방향, w: 입술에서의 반너비, r: 굵기, head·tail: 줄기의 앞뒤 끝(0~1). 닿은 자리를 돌려준다
export function stream(from, out, along, w, r, yEnd, head, tail, t, rim = 1.7, inn = null) {
  flow.visible = head > tail + .01 && from.y > yEnd + .05; const fall = Math.sqrt(2 * Math.max(.01, from.y - yEnd) / GR), at = V3(from.x + out.x * fall, yEnd, from.z + out.z * fall); if (!flow.visible) return at; const p = flow.geometry.attributes.position, LEAD = inn && tail <= 0 ? 8 : 0, wall = Array.isArray(inn);
  for (let i = 0; i <= A; i++) { const lead = i < LEAD ? 1 - i / LEAD : 0, e = Math.max(0, i - LEAD) / (A - LEAD), s = lerp(tail, head, e), u = s * fall, drop = .5 * GR * u * u; P0.set(from.x + out.x * u, from.y + r * .3 - drop, from.z + out.z * u); T.set(out.x, -GR * u - .8, out.z).normalize(); if (wall) { if (lead) { const f = lead * (inn.length - 1), a = Math.min(inn.length - 2, Math.floor(f)); P0.lerpVectors(inn[a], inn[a + 1], f - a); P0.y += r * .3 * (1 - lead); } if (i <= LEAD) { const a = Math.min(inn.length - 2, Math.floor(lead * (inn.length - 1))); T.lerp(N.subVectors(inn[a], inn[a + 1]).normalize(), i === LEAD ? .5 : 1).normalize(); } } else if (inn) { if (lead) { P0.addScaledVector(inn, lead); P0.y += r * .16 * Math.sin(Math.PI * (1 - lead)) - lead * lead * r * .5; } if (i <= LEAD) T.lerp(N.copy(inn).multiplyScalar(-1).normalize(), i === LEAD ? .5 : 1).normalize(); } N.crossVectors(T, along).normalize(); const h = drop, k = smooth(0, 2.6, h), thin = (1 + h * .55) ** -.24, wob = 1 + k * .07 * Math.sin(h * 2.6 - t * 15) + k * .04 * Math.sin(h * 5.1 - t * 23), end = (head < 1 ? Math.sqrt(clamp((1 - e) * 7)) : 1 + .55 * smooth(.94, 1, e)) * (tail > 0 ? Math.sqrt(clamp(e * 5)) : 1), a = lerp(w, r, k) * thin * wob * end * (wall ? 1 - .75 * lead * lead : 1 + lead * .35), b = lerp(r * .34, r, k) * thin * wob * end * (wall ? 1 - .9 * lead : 1);
    for (let j = 0; j <= B; j++) { const c = j / B * TAU, x = Math.cos(c) * a, y = Math.sin(c) * b; p.setXYZ(i * (B + 1) + j, P0.x + along.x * x + N.x * y, P0.y + along.y * x + N.y * y + x * x / (2 * rim) * (1 - k) * (wall ? 1 : 1 - lead), P0.z + along.z * x + N.z * y); } }
  p.needsUpdate = true; flow.geometry.computeVertexNormals(); return at;
}

// ── 방울 ──
const ball = new THREE.SphereGeometry(.13, 14, 10), drops = Array.from({ length: 14 }, () => { const m = mesh(ball, wetM); m.visible = false; scene.add(m); return { m, v: 0, y: 0 }; }); let di = 0;
export function drip(p, yEnd, size = 1) { const d = drops[di++ % drops.length]; d.m.visible = true; d.m.position.copy(p); d.v = 0; d.y = yEnd; d.s = size; }
export function tick(dt) { uni.uT.value += dt; for (const h of hits) h.z *= Math.exp(-dt * 3.2); for (const d of drops) if (d.m.visible) { d.v += GR * .7 * dt; d.m.position.y -= d.v * dt; d.m.scale.set(d.s, d.s * (1 + Math.min(.9, d.v * .05)), d.s); if (d.m.position.y < d.y) { d.m.visible = false; hit(1, d.m.position.x, d.m.position.z, .16 * d.s); } } }

// ── 국자 ── 대나무 마디를 잘라 만든 국자. 원점은 유약이 넘치는 앞쪽 입술이고, 자루는 기울이는 축을 따라 옆으로 뻗는다
const bam = X.surf(X.bench, { rx: .6, ry: .4, bump: .5, color: '#d8c07c' }), LR = 1.72, LH = 1.95, lathe = (L, m) => mesh(new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), 44), m, 0, -LH, -LR);
// 자루는 컵에 단단히 박혀 있다. 통 벽을 넘어갈 만큼만 눕힌다
const LEAN = .62, AY = -LH + 1.12;
export const ladle = new THREE.Group(), LIQ = new THREE.Mesh(new THREE.CircleGeometry(1, 44).rotateX(-Math.PI / 2), wetM); {
  const cup = lathe([[0, 0], [1.6, 0], [1.7, .1], [LR, .5], [LR, LH - .05], [LR - .06, LH], [LR - .14, LH - .04], [LR - .16, .22], [0, .2]], bam), coat = lathe([[0, -.02], [1.61, -.02], [1.72, .09], [LR + .025, .5], [LR + .025, 1.3], [LR - .01, 1.36]], wetM), a = coat.geometry.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 1) { const c = Math.atan2(a.getZ(i), a.getX(i)); a.setY(i, a.getY(i) + .16 * Math.sin(c * 3 + 1) + .09 * Math.sin(c * 7)); } coat.geometry.computeVertexNormals();
  // 자루 밑동은 컵 바깥벽의 둥근 면에 맞춰 도려낸다. 컵 속으로 삐져나오지 않는다
  const arm = new THREE.Group(), sl = Math.sin(LEAN), cl = Math.cos(LEAN), rod = new THREE.LatheGeometry([[.27, 0], [.25, .5], [.19, .95], [.17, 1.5], [.2, 10.6]].map(p => new THREE.Vector2(...p)), 28), b = rod.attributes.position; for (let i = 0; i < b.count; i++) if (b.getY(i) < .01) { const x = b.getX(i), z = b.getZ(i), w = Math.sqrt((LR - .03) ** 2 - z * z); b.setY(i, (w - LR - x * cl) / sl); } rod.computeVertexNormals();
  arm.add(mesh(rod, bam), ...[3, 5.9, 8.6].map(y => mesh(new THREE.TorusGeometry(.18, .045, 8, 20).rotateX(Math.PI / 2), bam, 0, y, 0)), mesh(new THREE.SphereGeometry(.2, 16, 10), bam, 0, 10.6, 0)); arm.position.set(LR, AY, -LR); arm.rotation.z = -LEAN; LIQ.receiveShadow = true; ladle.add(cup, coat, arm, LIQ); ladle.visible = false; ladle.rotation.order = 'YXZ'; scene.add(ladle); }
// 국자 속의 수면은 기울여도 반듯하다. 입술에서 시작해 뒤쪽 벽이나 바닥까지 닿는다
export function tipLadle(a, lv = 1) { ladle.rotation.x = a; const R = LR - .15, far = Math.min(R / Math.cos(a), a > .05 ? .5 * (LH - .25) / Math.sin(a) : 9), L = far * lerp(.35, 1, lv); LIQ.visible = lv > .03; LIQ.rotation.x = -a; LIQ.scale.set(R * Math.sqrt(clamp(L / (R / Math.cos(a)))) * .99, 1, L); LIQ.position.set(0, -.06 - Math.sin(a) * L, -.12 - Math.cos(a) * L); }
export function paint(c) { for (const m of [glazeM, wetM, filmM]) m.color.set(c); wetM.color.multiplyScalar(.86); filmM.color.multiplyScalar(.92); }
export const hide = () => { ladle.visible = film.visible = pool.visible = flow.visible = false; for (const d of drops) d.m.visible = false; };
