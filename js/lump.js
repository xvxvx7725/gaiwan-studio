// 꼬막밀기 하는 흙덩이. 네모난 토막이 손에 눌리며 점점 둥글고 매끈해진다.
// 실제로는 옆면에 소라 같은 주름이 돌지만, 보기 편하도록 주름과 공기 구멍은 그리지 않는다.
// 밀 때는 밀린 만큼 다른 데가 나올 뿐 흙의 양은 그대로라, 모양의 부피를 똑같이 맞춘다.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './data.js';

const SEG = 112, ROW = 72, VOL = 238, FLOOR = -2.93, geo = new THREE.SphereGeometry(1, SEG, ROW);
const pos = geo.attributes.position, M = pos.count, dir = pos.array.slice();
const block = (x, y, z) => (Math.abs(x) / 3.7) ** 5 + (Math.abs(y) / 2.8) ** 5 + (Math.abs(z) / 3.2) ** 5 < 1;
// 바닥에 놓여 살짝 눌린 둥근 덩이
const round = (x, y, z) => Math.hypot(x, z) ** 2.15 / 4.1 ** 2.15 + Math.abs(y / (y > 0 ? 3.7 : 3)) ** (y > 0 ? 2.1 : 2.7) < 1;
// 가운데에서 바깥으로 쏘아 겉을 찾고, 부피를 맞춘 뒤 바닥에 앉힌다
const shape = inside => { const r = new Float32Array(M), p = new Float32Array(M * 3); let V = 0, low = 9; for (let i = 0; i < M; i++) { const x = dir[i * 3], y = dir[i * 3 + 1], z = dir[i * 3 + 2]; let a = 0, b = 9; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (inside(x * m, y * m, z * m)) a = m; else b = m; } r[i] = a; if (i % (SEG + 1) < SEG) V += a ** 3 / 3 * Math.sin((i / (SEG + 1) | 0) * Math.PI / ROW) * (Math.PI / ROW) * (2 * Math.PI / SEG); } const s = Math.cbrt(VOL / V); for (let i = 0; i < M * 3; i++) p[i] = dir[i] * r[i / 3 | 0] * s; for (let i = 0; i < M; i++) low = Math.min(low, p[i * 3 + 1]); for (let i = 0; i < M; i++) p[i * 3 + 1] += FLOOR - low; return p; };
const A = shape(block), B = shape(round);
// 위에서 펼쳐 꼭대기에 결이 몰리지 않게 한다
{ const uv = geo.attributes.uv; for (let i = 0; i < M; i++) { const a = Math.acos(clamp(dir[i * 3 + 1], -1, 1)), t = Math.atan2(dir[i * 3 + 2], dir[i * 3]); uv.setXY(i, .5 + a * .159 * Math.cos(t), .5 + a * .318 * Math.sin(t)); } }

// 공 모양의 이음매에서 빛이 갈라지지 않게 법선을 맞춘다
const seam = () => { const n = geo.attributes.normal; for (let r = 0; r <= ROW; r++) { const a = r * (SEG + 1), b = a + SEG, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } };
export const mesh = new THREE.Mesh(geo); mesh.castShadow = mesh.receiveShadow = true;
let k = -1, moved = false;
// air: 남은 공기 0~12, dents: 손으로 누른 자리
export function pose(dt, air, dents, jump) {
  const was = k, to = air / 12; k = k < 0 || jump || Math.abs(to - k) < .002 ? to : lerp(k, to, 1 - Math.exp(-dt * 5)); const m = mesh.material; m.userData.bump ??= m.bumpScale; m.bumpScale = m.userData.bump * lerp(.3, 1.25, k);
  if (!jump && was === k && !dents.length && !moved) return; moved = dents.length > 0;
  const t = smooth(0, .9, 1 - k), rough = .13 * k;
  for (let i = 0; i < M; i++) { const j = i * 3, dx = dir[j], dy = dir[j + 1], dz = dir[j + 2]; let x = lerp(A[j], B[j], t), y = lerp(A[j + 1], B[j + 1], t), z = lerp(A[j + 2], B[j + 2], t); const n = rough * (Math.sin(x * 1.3 + 1) * Math.cos(z * 1.1 + y * .7) + .5 * Math.sin(y * 2.1 + x * 1.7) * Math.cos(z * 2.3));
    let push = -n; for (const d of dents) { const X = x - d.p.x, Y = y - d.p.y, Z = z - d.p.z, l = X * X + Y * Y + Z * Z; if (l < 30) push += d.d * 1.05 * (Math.exp(-l / 3.6) - .2 * Math.exp(-(((Math.sqrt(l) - 3.4) / 1.3) ** 2))); } push = clamp(push, -.4, 1.2);
    pos.setXYZ(i, x - dx * push, Math.max(FLOOR, y - dy * push), z - dz * push); }
  pos.needsUpdate = true; geo.computeVertexNormals(); seam(); geo.computeBoundingSphere();
}
