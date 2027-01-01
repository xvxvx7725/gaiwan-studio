// 물레를 벗어난 모양: 손으로 주무른 자국, 골, 덧붙인 장식, 직접 그린 옆선.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp } from './data.js';
// 주무른 자국은 둘레 A칸, 높이 V칸의 표. r: 안팎, y: 위아래(cm)
export const A = 36, V = 8, TAU = Math.PI * 2;
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function sample(f, u, q) { const x = (((u % 1) + 1) % 1) * A, i = Math.floor(x), t = x - i, y = clamp(q) * (V - 1), j = Math.min(V - 2, Math.floor(y)), row = k => { const o = clamp(k, 0, V - 1) * A; return cr(f[o + (i + A - 1) % A], f[o + i % A], f[o + (i + 1) % A], f[o + (i + 2) % A], t); }; return cr(row(j - 1), row(j), row(j + 1), row(j + 2), y - j); }
const each = (u, q, su, sq, n, f) => { for (let j = 0; j < V; j++) for (let i = 0; i < A; i++) { let g = 0; for (let s = 0; s < n; s++) { let d = Math.abs(i / A - (((u + s / n) % 1) + 1) % 1); d = Math.min(d, 1 - d); g += Math.exp(-((d / su) ** 2) - (((j / (V - 1)) - q) / sq) ** 2); } if (g > .004) f(j * A + i, Math.min(1, g), i, j); } };
// w: 손 크기(cm), r·len: 그 자리의 반지름과 벽 길이
const span = (w, r, len) => [Math.max(.8 / A, w / (TAU * Math.max(.6, r))), Math.max(.75 / V, w / len)];
export function knead(part, { u, q, r, len }, dr, dy, w, n = 1) { const D = part.D ||= { r: Array(A * V).fill(0), y: Array(A * V).fill(0) }; each(u, q, ...span(w, r, len), n, (k, g) => { D.r[k] = clamp(D.r[k] + dr * g, -5, 5); D.y[k] = clamp(D.y[k] + dy * g, -4, 5); }); }
export function soften(part, { u, q, r, len }, amt, w, n = 1) { const D = part.D; if (!D) return; for (const f of [D.r, D.y]) { const s = f.slice(); each(u, q, ...span(w, r, len), n, (k, g, i, j) => { const o = j * A, m = (s[o + (i + 1) % A] + s[o + (i + A - 1) % A] + s[Math.min(V - 1, j + 1) * A + i] + s[Math.max(0, j - 1) * A + i]) / 4; f[k] = lerp(s[k], m * .97, Math.min(1, amt * g)); }); } }
export const tidy = part => { if (part.D) for (const f of [part.D.r, part.D.y]) f.forEach((v, i) => { f[i] = Math.round(v * 100) / 100; }); };

// 골: n 갯수, d 깊이, sh 0 물결~1 꽃잎, tw 비틀기(라디안)
export const plain = () => ({ n: 0, d: 0, sh: 0, tw: 0 });
export const FORMS = [['둥글게', 0, 0, 0, 0], ['연꽃 8잎', 8, .045, 1, 0], ['국화 20골', 20, .022, 1, 0], ['육각', 6, .03, 0, 0], ['매화 5잎', 5, .06, 1, 0], ['네모', 4, .07, 0, 0], ['타원', 2, .1, 0, 0], ['회오리', 10, .05, 1, 1.4]];
export const wave = (f, th, s) => { const t = f.n * (th + f.tw * s); return lerp(Math.cos(t), Math.abs(Math.cos(t / 2)) * 2 - 1, f.sh); };

// 직접 그은 선을 옆선으로. 잔은 아래에서 위로, 납작한 것은 가운데에서 바깥으로 읽는다
export function sketch(pts, key, [R, H], n, resample) {
  const sd = Math.sign(pts.reduce((a, p) => a + p[0], 0)) || 1; let q = pts.map(([r, y]) => [Math.max(0, r * sd), y]); if (q.length < 4) return null; const a = q[0], b = q[q.length - 1], w = Math.max(...q.map(p => p[0])) - Math.min(...q.map(p => p[0])), h = Math.max(...q.map(p => p[1])) - Math.min(...q.map(p => p[1])); if (key === 'bowl' ? h < 1.2 : w < 1.2) return null;
  if (key === 'bowl' ? a[1] > b[1] : a[0] > b[0]) q.reverse(); q = resample(q, 60); for (let k = 0; k < 4; k++) q = q.map((p, i) => i && i < 59 ? [(q[i - 1][0] + p[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + p[1] * 2 + q[i + 1][1]) / 4] : p); const y0 = q[0][1]; let m = 0; q = q.map((p, i) => [clamp(p[0], i ? .7 : 1.1, R), m = i ? clamp(Math.max(m + .006, p[1] - y0), 0, H) : 0]); return resample(q, n);
}

// ── 덧붙이는 장식. 붙는 면이 y=0, 바깥이 +y, 그릇 입술 쪽이 +z ──
const V3 = (...a) => new THREE.Vector3(...a), ball = (x, y, z, a, b, c, s = 18) => new THREE.SphereGeometry(1, s, s * .7 | 0).scale(a, b, c).translate(x, y, z), tube = (p, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 28, r, 12), flat = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 16 }).rotateX(Math.PI / 2).translate(0, d + .04, 0);
const star = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .25 : .56; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; }, heart = () => { const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.75, .05, -.5, .6, -.2, .5); s.quadraticCurveTo(-.05, .45, 0, .25); s.quadraticCurveTo(.05, .45, .2, .5); s.bezierCurveTo(.5, .6, .75, .05, 0, -.5); return s; };
export const ADDS = [
  ['구슬', () => [ball(0, .32, 0, .5, .5, .5, 26)]], ['고리', () => [new THREE.TorusGeometry(.5, .13, 12, 28, Math.PI), ball(.5, 0, 0, .17, .1, .17), ball(-.5, 0, 0, .17, .1, .17)]],
  ['손잡이', () => [tube([V3(0, -.05, 1), V3(0, .75, 1.05), V3(0, 1.15, .4), V3(0, .85, -.45), V3(0, -.05, -.95)], .17), ball(0, 0, 1, .26, .12, .26), ball(0, 0, -.95, .26, .12, .26)]],
  ['꽃', () => [...[0, 1, 2, 3, 4].map(i => ball(Math.cos(i * TAU / 5) * .38, .1, Math.sin(i * TAU / 5) * .38, .3, .13, .3)), ball(0, .2, 0, .17, .14, .17)]], ['잎', () => [ball(0, .06, 0, .27, .11, .72), tube([V3(0, .15, -.6), V3(0, .19, 0), V3(0, .14, .6)], .035)]],
  ['별', () => [flat(star(), .16)]], ['하트', () => [flat(heart(), .18)]], ['뿔', () => [new THREE.ConeGeometry(.36, 1.2, 28).translate(0, .55, 0)]],
  ['새', () => [ball(0, .38, 0, .32, .34, .52, 22), ball(0, .78, .36, .22, .22, .23), new THREE.ConeGeometry(.07, .22, 10).rotateX(Math.PI / 2).translate(0, .76, .67), ball(0, .5, -.62, .15, .06, .34), ball(.27, .42, -.05, .09, .2, .34), ball(-.27, .42, -.05, .09, .2, .34)]],
];
const geos = []; export const addGeo = i => geos[i] ||= mergeGeometries(ADDS[i][1]().map(g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); g.index && g.attributes.normal && q.setAttribute('normal', g.toNonIndexed().attributes.normal); return q; }));
// at: { p, n, z } 자리·바깥 방향·입술 방향
const mx = new THREE.Matrix4(), tq = new THREE.Quaternion(), UP = V3(0, 1, 0); export function seatOn(mesh, at, a) { const X = V3().crossVectors(at.n, at.z).normalize(), Z = V3().crossVectors(X, at.n); mesh.position.copy(at.p); mesh.quaternion.setFromRotationMatrix(mx.makeBasis(X, at.n, Z)).multiply(tq.setFromAxisAngle(UP, a.a * Math.PI / 180)); const z = a.z / 10; mesh.scale.set(z, z * a.l, z); }
// 굽은 벽에 붙일 때 장식 밑면도 벽을 따라 휜다. 가로·세로로 벽을 더듬어 얼마나 물러나는지 재 둔다
const fall = (pick, o, n, dir, R) => { const q = [[0, 0]]; for (const s of [-1, 1]) for (let k = 1, was = 0; k <= 9; k++) { const p = pick(s * k); if (!p) break; p.sub(o); const x = p.dot(dir), d = -p.dot(n), side = Math.sign(x); if (Math.abs(x) < was + R * .02 || Math.abs(d) > R * 1.1) break; was = Math.abs(x); q.push([x, d]); if (was > R) break; if (!side) break; } return q.sort((a, b) => a[0] - b[0]); };
const falls = (q, x) => { if (q.length < 2) return [0, 0]; let i = 1; while (i < q.length - 1 && q[i][0] < x) i++; const [a, b] = [q[i - 1], q[i]], s = (b[1] - a[1]) / (b[0] - a[0]); return [a[1] + (x - a[0]) * s, s]; };
export function bent(pot, at, a, u, had) { const g = addGeo(a.t); if (a.v < 0) return g; const z = a.z / 10, R = z * 1.1, X = V3().crossVectors(at.n, at.z).normalize(), Z = V3().crossVectors(X, at.n), du = Math.min(.03, R / 8 / Math.max(.3, Math.hypot(at.p.x, at.p.z)) / TAU), lo = a.v < .5 ? .004 : .504, hi = a.v < .5 ? .496 : .996, v0 = Math.min(hi, Math.max(lo, a.v)), e = v0 + .01 > hi ? -.01 : .01, dv = Math.min(.06, R / 8 * .01 / Math.max(.01, pot.at(u, v0 + e).p.distanceTo(at.p)));
  const qx = fall(k => pot.at(u + k * du, v0).p, at.p, at.n, X, R), qz = fall(k => { const v = v0 + k * dv; return v < lo || v > hi ? null : pot.at(u, v).p; }, at.p, at.n, Z, R), key = [a.t, a.z, a.l, a.a, ...[...qx, ...qz].flat().map(v => v.toFixed(1))].join(); if (had.has(key)) return had.get(key);
  const out = g.clone(), P = out.attributes.position, N = out.attributes.normal, c = Math.cos(a.a * Math.PI / 180), s = Math.sin(a.a * Math.PI / 180), lim = R * 1.1; for (let i = 0; i < P.count; i++) { const x = P.getX(i), w = P.getZ(i), [d1, s1] = falls(qx, (x * c + w * s) * z), [d2, s2] = falls(qz, (w * c - x * s) * z), d = Math.max(-lim, Math.min(lim, d1 + d2)); P.setY(i, P.getY(i) - d / z / a.l - .012); const n = V3(N.getX(i), N.getY(i), N.getZ(i)), h = n.y / a.l; n.x += h * (s1 * c - s2 * s); n.z += h * (s1 * s + s2 * c); n.normalize(); N.setXYZ(i, n.x, n.y, n.z); } out.boundingSphere = out.boundingBox = null; had.set(key, out); return out; }
