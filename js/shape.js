// 그릇의 모양. 단위는 cm(굽기 전). 옆선 P=[r,y] 점들과 벽 두께 t로 잔·뚜껑·받침을 모두 나타낸다.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './data.js';
import { sample, wave } from './free.js';
export const N = 26, SHRINK = .82, KEYS = ['bowl', 'lid', 'saucer'], KO = { bowl: '잔', lid: '뚜껑', saucer: '받침' };
export const VOL = { bowl: 84, lid: 36, saucer: 66 }, LIM = { bowl: [10, 13], lid: [9.5, 8], saucer: [12.4, 6] };
const CTRL = {
  bowl: { bell: [[2.3, 0], [3.5, .75], [4.15, 2.2], [4.45, 3.9], [4.95, 5.3], [5.85, 6.1]], horse: [[2.5, 0], [4.1, .9], [4.75, 2.6], [5, 4.6], [5.45, 6]], round: [[2.3, 0], [4.2, .8], [5.1, 2.5], [5.15, 4.2], [4.75, 5.4]], wide: [[2.5, 0], [4, .65], [5.1, 1.9], [5.9, 3.3], [6.75, 4.3]] },
  lid: { dome: [[1.6, 0], [3, .4], [4.4, 1.05], [5.2, 1.9]], flat: [[1.6, 0], [3.4, .2], [4.7, .55], [5.2, 1.05]], tall: [[1.5, 0], [2.7, .7], [4.1, 1.75], [5.2, 2.6]] },
  saucer: { plate: [[3, 0], [4.6, .15], [6.1, .55], [7.3, 1.25]], boat: [[3, 0], [4.6, .3], [5.9, 1.05], [6.9, 2.1]], flat: [[3, 0], [5, .1], [6.6, .3], [7.7, .75]] },
};
export const SHAPES = { bowl: [['bell', '종 모양'], ['horse', '말굽 모양'], ['round', '둥근 모양'], ['wide', '넓은 모양']], lid: [['dome', '둥근 지붕'], ['flat', '낮은 지붕'], ['tall', '높은 지붕']], saucer: [['plate', '접시'], ['boat', '배 모양'], ['flat', '납작']] };

export function resample(P, n = N) { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const out = [], T = L[L.length - 1]; let j = 1; for (let i = 0; i < n; i++) { const d = T * i / (n - 1); while (j < P.length - 1 && L[j] < d) j++; const f = clamp((d - L[j - 1]) / (L[j] - L[j - 1] || 1)); out.push([lerp(P[j - 1][0], P[j][0], f), lerp(P[j - 1][1], P[j][1], f)]); } return out; }
export function preset(key, id) { const c = CTRL[key][id].map(p => new THREE.Vector2(...p)); return resample(new THREE.SplineCurve(c).getPoints(90).map(p => [p.x, Math.max(0, p.y)])); }
export const startShape = key => key === 'bowl' ? resample([[2.9, 0], [3.3, .5], [3.35, 1.8], [3.3, 3.1]]) : preset(key, key === 'lid' ? 'dome' : 'plate');
export const newPart = key => ({ a: 1, D: null, P: startShape(key), t: wheelT(startShape(key), key), f: key === 'bowl' ? { r: 2.3, h: .55 } : key === 'lid' ? { r: 1.45, h: .6 } : { r: 2.9, h: .35 } });
export function wheelT(P, key, a = 1) { let A = 0; for (let i = 1; i < P.length; i++) A += Math.PI * (P[i][0] + P[i - 1][0]) * Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const base = Math.PI * P[0][0] ** 2 * .5, t = clamp((VOL[key] * a - base) / A, .06, 1.4); return P.map((p, i) => Math.min(p[0] * .5, t * lerp(1.28, .78, i / (P.length - 1)))); }
export function normals(P) { return P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; }); }

// 물레에서 흙을 민다. i: 잡은 점, dr·dy: 움직인 거리. 너무 얇아지면 거절한다
export function push(part, key, i, dr, dy, wide = 1) {
  const P = part.P, n = P.length, w = (key === 'bowl' ? 4.2 : 3.4) * wide, Q = P.map((p, j) => { const g = Math.exp(-(((j - i) / w) ** 2)), up = j > i ? lerp(g, 1, .32 * Math.min(1, wide)) : g, s = clamp(j / 3); return [p[0] + dr * up * (.25 + .75 * s), p[1] + dy * (j >= i ? 1 : (j / Math.max(i, 1)) ** 1.4) * s]; });
  Q[0][1] = 0; const [R, H] = LIM[key]; for (let j = 1; j < n; j++) { Q[j][1] = clamp(Math.max(Q[j][1], Q[j - 1][1] + .012), 0, H); Q[j][0] = clamp(Q[j][0], .8, R); }
  Q[0][0] = clamp(Q[0][0], 1.1, 7); for (let j = 1; j < n - 1; j++) { const a = .16; Q[j] = [lerp(Q[j][0], (Q[j - 1][0] + Q[j + 1][0]) / 2, a), lerp(Q[j][1], (Q[j - 1][1] + Q[j + 1][1]) / 2, a)]; }
  if (Q[n - 1][1] < (key === 'bowl' ? 1.2 : .25)) return 'low'; const S = resample(Q), t = wheelT(S, key, part.a), was = part.t[n >> 1]; if (t[n >> 1] < .13 && t[n >> 1] < was) return 'thin'; part.P = S; part.t = t; return 'ok';
}
// 벽 끌어올리기. u: 0~3, 정수 부분은 몇 번째인지, 소수 부분은 손이 올라간 높이. 손 바로 위로 흙이 도톰하게 밀려 올라간다
const TALL = [3.1, 3.95, 4.8, 5.6], tube = h => resample([[2.9, 0], [3.3, .5], [3.38, h * .55], [3.34, h]]);
export function lift(part, u) { const n = Math.min(2, Math.floor(u)), q = clamp(u - n), a = tube(TALL[n]), b = tube(TALL[n + 1]), on = Math.sin(Math.PI * q), bump = (s, c, w) => Math.exp(-(((s - c) / w) ** 2)); part.P = a.map((p, j) => { const s = j / (N - 1); return [lerp(p[0], b[j][0], q) + on * (j ? .16 * bump(s, q + .13, .1) - .2 * bump(s, q - .02, .085) : 0), lerp(p[1], b[j][1], q)]; }); part.t = wheelT(part.P, 'bowl', part.a).map((t, j) => t * (1 + on * (.34 * bump(j / (N - 1), q + .13, .1) - .22 * bump(j / (N - 1), q - .04, .1)))); }
// 틀에 대고 두드리기. 두꺼운 데의 흙이 얇은 데로 옮겨 가 벽이 고르게 된다
export function tamp(part, k = .3) { let a = 0, w = 0; part.P.forEach((p, i) => { a += part.t[i] * p[0]; w += p[0]; }); a /= w; part.t = part.t.map((t, i) => Math.min(part.P[i][0] * .5, lerp(t, a, k))); }
// 굽칼로 벽을 얇게. 안쪽은 그대로, 바깥만 깎인다
const seat = part => { const y = part.P[0][1]; if (y) part.P.forEach(p => { p[1] = Math.max(0, p[1] - y); }); };
export function shave(part, i, amt, w = 1.6) { const nn = normals(part.P); let hit = false; part.P = part.P.map((p, j) => { const d = Math.min(amt * Math.exp(-(((j - i) / w) ** 2)), Math.max(0, part.t[j] - .08)); if (d < .0005) return p; hit = true; part.t[j] -= d; return [p[0] - nn[j][0] * d, p[1] - nn[j][1] * d]; }); seat(part); return hit; }
export function shaveAll(part, target = .27) { const nn = normals(part.P); part.P = part.P.map((p, j) => { const d = Math.max(0, part.t[j] - target); part.t[j] -= d; return [p[0] - nn[j][0] * d, p[1] - nn[j][1] * d]; }); seat(part); }

export function inner(part) { const { P, t, f } = part, nn = normals(P), fl = f.h + Math.max(t[0], .13); let m = 0; return P.map((p, i) => [Math.max(.05, p[0] - nn[i][0] * t[i]), (m = Math.max(m, fl, f.h + p[1] - nn[i][1] * t[i]))]); }
export const stats = part => { const I = inner(part), O = part.P, n = O.length; let v = 0; const top = lerp(I[0][1], I[n - 1][1], .9); for (let i = 1; i < n; i++) { const a = I[i - 1], b = I[i]; if (a[1] >= top) break; v += Math.PI * (a[0] ** 2 + a[0] * b[0] + b[0] ** 2) / 3 * (Math.min(b[1], top) - a[1]); }
  const T = part.t, avg = T.reduce((a, b) => a + b) / n, dev = Math.sqrt(T.reduce((a, b) => a + (b - avg) ** 2, 0) / n); return { ml: v * SHRINK ** 3, rim: O[n - 1][0], rimIn: I[n - 1][0], H: O[n - 1][1] + part.f.h, avg, even: clamp(1 - dev / avg * 1.6), min: Math.min(...T), flare: (O[n - 1][0] - O[n - 5][0]) / Math.hypot(O[n - 1][0] - O[n - 5][0], O[n - 1][1] - O[n - 5][1]), floor: I[0][1], top }; };
// ── 뚜껑과 잔 ── 손으로 주물러 늘어난 만큼(둘레 평균)도 크기에 넣는다
const puff = (part, q) => { if (!part.D) return 0; let s = 0; for (let k = 0; k < 12; k++) s += sample(part.D.r, k / 12, q); return s / 12 * smooth(0, .22, q); };
function mouth(parts) { const { bowl: b, lid: l } = parts, I = inner(b).map((p, i) => [p[0] + puff(b, i / (N - 1)), p[1]]), H = b.P[N - 1][1] + b.f.h, inR = I[N - 1][0], outR = b.P[N - 1][0] + puff(b, 1), lh = l.P[N - 1][1] + l.f.h;
  return { I, H, inR, outR, lh, R: l.P[N - 1][0] + puff(l, 1), over: H - drop(I, H, inR * .955) > clamp(H * .3, 1, 2.2) }; } // over: 입이 오므라들거나 곧아서 안에 얹을 턱이 없는 잔
// 반지름 R인 뚜껑이 걸리는 높이
function drop(I, H, R) { if (R >= I[N - 1][0]) return H; for (let i = N - 1; i > 0; i--) if (I[i - 1][0] <= R || i === 1) { const a = I[i - 1], b = I[i], q = clamp((R - a[0]) / (b[0] - a[0] || 1)); return lerp(a[1], b[1], q); } }
const sunk = (m, R = m.R) => R < m.inR && drop(m.I, m.H, R) + m.lh < m.H + .25;
// q: 크기 비율, ok: 알맞음, no: 이대로는 개완이 되지 않는 까닭('big' | 'small')
export function lidFit(parts) {
  const m = mouth(parts), q = m.R / m.inR, o = m.R / m.outR, a = (say, ok, no = '') => ({ q: m.over ? o : q, over: m.over, say, ok, no });
  if (m.over) return o > 1.22 ? a('잔 입보다 너무 커서 덜컹거려요', 0, 'big') : q >= 1 ? a('잔 입 위를 꼭 덮어요', 1) : sunk(m) || q <= .7 ? a('작아서 잔 속으로 빠져요', 0, 'small') : a('조금 작아 깊이 내려앉아요', 0);
  return q > 1 ? a('잔보다 커서 안으로 들어가지 않아요', 0, 'big') : sunk(m) || q <= .7 ? a('작아서 잔 속으로 빠져요', 0, 'small') : q > .965 ? a('꽉 끼어서 여닫기 힘들어요', 0) : q > .86 ? a('잔 안에 꼭 맞게 얹혀요', 1) : a('조금 작아 깊이 내려앉아요', 0);
}
export function fitLid(parts) { const trim = .22; // 나중에 깎아 줄어들 몫까지 넉넉히 본다
  const m = mouth(parts), p = parts.lid, R = m.over ? m.outR * 1.03 : m.inR * ([.93, .945, .96].find(k => !sunk(m, m.inR * k - trim)) || .96), k = Math.max(.35, R - puff(p, 1)) / p.P[N - 1][0];
  p.P = p.P.map(q => [q[0] * k, q[1] * lerp(1, k, .5)]); p.f.r = Math.min(p.f.r, p.P[0][0]); const w = mouth(parts); if (sunk(w, w.R - trim)) p.f.h = clamp(w.H + .4 - drop(w.I, w.H, w.R - trim) - p.P[N - 1][1], p.f.h, 3); // 그래도 잠기면 손잡이를 높인다
}

// 조립했을 때 각 부분의 높이(굽기 전 cm)
export function rest(parts) { const m = mouth(parts), by = stats(parts.saucer).floor + .02, y = drop(m.I, m.H, m.R); return { bowl: by, lid: by + y + m.lh, lidRim: y, lidH: m.lh, saucer: 0 }; }
// 뚜껑을 s만큼 뒤로(-x) 밀었을 때 손가락으로 눌러 앉는 자리. 테두리가 잔 벽을 타고 올라 앞이 조금 숙고, 앞쪽에만 초승달 틈이 생긴다
//   rise(s, b): 기울기 b로 기운 뚜껑이 잔에 닿는 높이, at(s): 가장 깊이 앉는 { y, b }, open(w): 틈이 w만큼 벌어지는 s
export function lidSeat(parts) {
  const m = mouth(parts), { R, inR, H, I } = m, dome = Math.max(.3, m.lh - parts.lid.f.h - .3), A = Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * Math.PI), Math.sin(i / 24 * Math.PI)]), wide = y => { if (y >= H) return inR; for (let i = 1; i < N; i++) if (I[i][1] >= y) return lerp(I[i - 1][0], I[i][0], clamp((y - I[i - 1][1]) / (I[i][1] - I[i - 1][1] || 1))); return inR; };
  const rise = (s, b) => { const c = 1 / Math.hypot(1, b); let a = -9; for (const [p, q] of A) { const x = p * R * c; a = Math.max(a, drop(I, H, Math.hypot(x - s, q * R)) + b * x); const u = p * inR + s, r = Math.hypot(u, q * inR); if (r < R * .98) a = Math.max(a, H - dome * (1 - (r / R) ** 2) + b * u); } return a; };
  const at = s => { let l = -.1, h = .42; for (let i = 0; i < 16; i++) { const a = l + (h - l) / 3, b = h - (h - l) / 3; rise(s, a) <= rise(s, b) ? h = b : l = a; } const b = (l + h) / 2; return { y: rise(s, b), b }; };
  const gap = s => { const q = at(s), c = 1 / Math.hypot(1, q.b); return wide(q.y - q.b * R * c) - (R * c - s); };
  return { rise, at, gap, lh: m.lh, R, open: w => { let s = 0; const far = Math.max(.25, m.outR - R - .04, m.over ? R - inR + w : 0); while (s < far && gap(s) < w) s += .02; return Math.min(s, far); } };
}
const SEG = 120;
// fx: { warp, sag, open(0~1 물레에서 구멍 낸 정도), lump }
export function build(part, key, { form = null, D = part.D, fx = {}, well = 0, seg = 0 } = {}) {
  const { P, t, f } = part, n = P.length, In = inner(part), nn = normals(P), open = fx.open ?? 1, sag = fx.sag || 0, warp = fx.warp || 0, lob = form?.n && form.d ? form : null, H = P[n - 1][1] + f.h, tip = P[n - 1], rt = t[n - 1] / 2, rn = nn[n - 1], cx = tip[0] - rn[0] * rt, cy = tip[1] + f.h - rn[1] * rt;
  seg ||= lob?.n > 12 ? 192 : SEG; const fr = Math.min(f.r, P[0][0] - .02), fh = f.h, O = []; if (open < 1) O.push([P[0][0], 0]); else { O.push([fr, .07], [fr + .015, fh * .55], [Math.min(P[0][0], fr + .06), fh]); } P.forEach(p => O.push([p[0], p[1] + fh]));
  const a0 = Math.atan2(rn[1], rn[0]); for (let k = 1; k <= 4; k++) { const a = a0 + Math.PI * k / 4; O.push([cx + Math.cos(a) * rt, cy + Math.sin(a) * rt]); }
  const topY = H + .1, I = []; const mid = 7; for (let k = 0; k < mid; k++) { const r = In[0][0] * k / mid; I.push([Math.max(r, .001), In[0][1]]); } In.forEach(p => I.push([...p])); I[I.length - 1] = [...O[O.length - 1]]; if (fx.floor) for (let k = 0; k < mid; k++) I[k][1] += fx.floor * (.42 * Math.exp(-((I[k][0] / .9) ** 2)) + .1 * Math.cos(k * 2.4));
  if (well && open === 1) for (const p of I) p[1] += .11 * Math.exp(-(((p[0] - well) / .16) ** 2)) - .05 * smooth(well, well - .3, p[0]); if (open < 1) for (const p of I) p[1] = lerp(topY + .25 * Math.cos(clamp(p[0] / tip[0]) * 1.57), p[1], open);
  const nf = O.length - n - 4, qo = O.map((_, i) => clamp((i - nf) / (n - 1))), qi = I.map((_, i) => clamp((i - mid) / (n - 1))), strip = (L, Q, v0, v1) => { const acc = [0]; for (let i = 1; i < L.length; i++) acc.push(acc[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = acc[acc.length - 1] || 1; return { L, Q, v: acc.map(a => lerp(v0, v1, a / T)), len: T }; }, so = strip(O, qo, 0, .5), si = strip(I, qi, .5, 1);
  // 바닥과 벽이 만나는 곳에서 면이 접혀 겹치면 점선처럼 얼룩진다. 무늬 자리(v)는 두고 반지름만 편다
  let e = mid; while (e < I.length - 2 && In[e - mid][1] <= In[0][1] + 1e-4) e++; for (let i = e - 1; i >= 0; i--) I[i][0] = Math.min(I[i][0], I[i + 1][0]);
  const pos = [], uv = [], idx = [], thick = []; const def = (r, y, th, q) => { const s = clamp(y / H), dq = D ? smooth(0, .22, q) : 0, b = lob ? 1 + lob.d * smooth(.12, .85, s) * wave(lob, th, s) * (key === 'saucer' ? smooth(well || 0, tip[0], r) : 1) : 1, R = Math.max(Math.min(r, .3), r * b * (1 + warp * s * s * Math.cos(2 * th + .7)) + sag * .55 * Math.sin(Math.PI * clamp(s * 1.15)) * (r / tip[0]) + (dq ? dq * sample(D.r, th / Math.PI / 2, q) : 0)), Y = y * (1 - sag * .16 * s) + warp * .5 * s * s * r * Math.cos(2 * th + 1.9) + (dq ? Math.max(.05 - y, dq * sample(D.y, th / Math.PI / 2, q)) : 0); return [R * Math.cos(th), Y, -R * Math.sin(th)]; };
  let base = 0; for (const [q, flip] of [[so, 0], [si, 1]]) { const m = q.L.length; for (let i = 0; i < m; i++) for (let j = 0; j <= seg; j++) { pos.push(...def(q.L[i][0], q.L[i][1], j / seg * Math.PI * 2, q.Q[i])); uv.push(j / seg, q.v[i]); } for (let i = 0; i < m - 1; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); } base += m * (seg + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const na = g.attributes.normal, fuse = (a, b) => { const x = na.getX(a) + na.getX(b), y = na.getY(a) + na.getY(b), z = na.getZ(a) + na.getZ(b), l = Math.hypot(x, y, z) || 1; na.setXYZ(a, x / l, y / l, z / l); na.setXYZ(b, x / l, y / l, z / l); }, rows = O.length + I.length; for (let i = 0; i < rows; i++) fuse(i * (seg + 1), i * (seg + 1) + seg); for (let j = 0; j <= seg; j++) { fuse((O.length - 1) * (seg + 1) + j, (rows - 1) * (seg + 1) + j); na.setXYZ(O.length * (seg + 1) + j, 0, 1, 0); }
  // 유약이 닿지 않는 굽바닥
  const F = open < 1 ? [[.001, 0], [P[0][0], 0]] : [[.001, fh], [Math.max(.2, fr - .3), fh], [Math.max(.22, fr - .25), 0], [fr - .04, 0], [fr, .07]], fp = [], fi = [], fu = [], fc = [], FL = fx.hot && open === 1 ? [[.95, .95, .95], [.9, .9, .9], [1, 1, 1], [1, .84, .7], [.97, .7, .5]] : []; F.forEach(([r, y], k) => { for (let j = 0; j <= seg; j++) { const th = j / seg * Math.PI * 2, R = r * (1 + 0); fp.push(R * Math.cos(th), y, -R * Math.sin(th)); fu.push(R * Math.cos(th) / 5, (R * Math.sin(th) + y) / 5); fc.push(...(FL[k] || [1, 1, 1])); } }); for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, c = a + seg + 1; fi.push(a, a + 1, c, a + 1, c + 1, c); } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); g2.setAttribute('uv1', new THREE.Float32BufferAttribute(fu, 2)); g2.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); g2.setIndex(fi); const foot = g2.toNonIndexed(); foot.computeVertexNormals(); g2.dispose();
  const table = q => ({ r: v => { const L = q.L, V = q.v; for (let i = 1; i < V.length; i++) if (v <= V[i]) return lerp(L[i - 1][0], L[i][0], (v - V[i - 1]) / (V[i] - V[i - 1] || 1)); return L[L.length - 1][0]; }, len: q.len });
  const find = v => { const q = v < .5 ? so : si, V = q.v; let i = 1; while (i < V.length - 1 && V[i] < v) i++; const t = clamp((v - V[i - 1]) / (V[i] - V[i - 1] || 1)), m = (a, b) => lerp(a, b, t); return { r: m(q.L[i - 1][0], q.L[i][0]), y: m(q.L[i - 1][1], q.L[i][1]), q: m(q.Q[i - 1], q.Q[i]), len: q.len }; };
  const spot = (u, v) => { const f = find(v); return new THREE.Vector3(...def(f.r, f.y, u * Math.PI * 2, f.q)); };
  // 장식이 붙을 자리. v가 음수면 굽 한가운데(뚜껑 손잡이 속)
  const at = (u, v) => { if (v < 0) return { p: new THREE.Vector3(0, fh, 0), n: new THREE.Vector3(0, -1, 0), z: new THREE.Vector3(0, 0, 1) }; const lo = v < .5 ? .004 : .504, hi = v < .5 ? .496 : .996; v = clamp(v, lo, hi); const du = spot(u + .004, v).sub(spot(u - .004, v)), z = spot(u, Math.min(hi, v + .006)).sub(spot(u, Math.max(lo, v - .006))), nn = v < .5 ? du.clone().cross(z) : z.clone().cross(du); return { p: spot(u, v), n: nn.normalize(), z: z.normalize() }; };
  // 높이 y에서 안벽의 반지름 m개. 찻물이 눌린 자리까지 맞춰 찬다
  const contour = (y, m) => { let i = 1; while (i < In.length - 1 && In[i][1] < y) i++; const t = clamp((y - In[i - 1][1]) / (In[i][1] - In[i - 1][1] || 1)), r = lerp(In[i - 1][0], In[i][0], t), q = (i - 1 + t) / (n - 1); return Array.from({ length: m }, (_, k) => { const [a, , b] = def(r, y, k / m * Math.PI * 2, q); return Math.hypot(a, b); }); };
  return { main: g, foot, out: table(so), inn: table(si), H, find, at, contour };
}
// 찻물 높이 → 반지름
export const waterR = (part, y) => { const I = inner(part); for (let i = 1; i < I.length; i++) if (I[i][1] >= y) return lerp(I[i - 1][0], I[i][0], clamp((y - I[i - 1][1]) / (I[i][1] - I[i - 1][1] || 1))); return I[I.length - 1][0]; };
