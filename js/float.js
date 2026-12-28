// 잔 속 찻잎의 움직임. 화면은 모른다. 단위는 cm와 초, 좌표는 잔 안(바닥 가운데가 원점, y가 위).
//   마른 잎은 공기를 머금어 뜨고, 물을 먹으면 가라앉는다.
//   물줄기가 떨어진 자리는 아래로 밀리고 벽을 따라 올라와 잎이 뒤집힌다.
//   물이 돌면 바닥 물은 가운데로 모이므로(찻잎의 역설) 가라앉은 잎이 가운데에 쌓인다.
//   잔을 기울이면 물을 따라 입술 쪽으로 몰렸다가 뚜껑에 막힌다.
import { clamp, lerp, smooth } from './data.js';
// 높이마다의 안쪽 반지름 표
export function table(R, floor, H, n = 48) { const a = Array.from({ length: n + 1 }, (_, i) => R(lerp(floor, H, i / n))), at = y => { const q = clamp((y - floor) / (H - floor)) * n, i = Math.min(n - 1, q | 0); return lerp(a[i], a[i + 1], q - i); }; return { at, floor, H, max: Math.max(...a) }; }
// 기울어진 잔에 담긴 물의 겉면: y = y0 + slope·x 인 면이 그릇과 만나는 둘레. 물이 없으면 null
export function pool(B, y0, slope, seg = 72) {
  const inside = (x, z) => { const y = y0 + slope * x; return y > B.floor && y < B.H + .03 && Math.hypot(x, z) < B.at(y); }; let a = null, b = null; for (let i = 60; i >= -60; i--) { const x = i / 60 * B.max; if (inside(x, 0)) { b ??= x; a = x; } else if (b != null) break; }
  if (b == null || b - a < .35) return null; const cx = (a + b) / 2, ring = Array.from({ length: seg }, (_, i) => { const c = Math.cos(i / seg * Math.PI * 2), s = Math.sin(i / seg * Math.PI * 2); let lo = 0, hi = B.max * 2; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; inside(cx + c * m, s * m) ? lo = m : hi = m; } return lo; }); return { cx, ring };
}
export class Drift {
  constructor(max) { this.p = new Float32Array(max * 3); this.u = new Float32Array(max * 3); this.on = new Uint8Array(max); this.ph = new Float32Array(max); this.yaw = new Float32Array(max); this.tum = new Float32Array(max); this.sub = new Float32Array(max); this.w = 0; this.quiet = 0; }
  reset() { this.on.fill(0); this.u.fill(0); this.tum.fill(0); this.yaw.fill(0); this.w = this.quiet = 0; }
  // o: { n, put, seeds, B(표), lvl(수면, 없으면 null), slope, gx, gy(잔에서 본 중력 방향), jet{x,z}, out(따르는 세기), spread(흩어지는 폭), roof(뚜껑), brush{x,v}, soak, age, up, heavy, size, t, from[x,z] }
  step(dt, o) {
    const { p, u } = this, { n, B, seeds, lvl, slope, jet } = o; let fresh = 0; for (let i = 0; i < n; i++) if (!this.on[i] && o.put * n > i + .01) { const s = seeds[i]; this.on[i] = 1; fresh = 1; p[i * 3] = o.from[0] + (s[3] - .5) * 1.6 * o.spread; p[i * 3 + 1] = B.H + 2.6 + s[1] * 1.4; p[i * 3 + 2] = o.from[1] + (s[5] - .5) * 1.8 * o.spread; u[i * 3] = (1 + s[3] * 2.5) * o.spread; u[i * 3 + 1] = -5; u[i * 3 + 2] = (s[1] - .5) * 2; }
    this.quiet = fresh || lvl != null || slope > .02 ? 0 : this.quiet + dt; if (this.quiet > 1.6) return; const m = clamp(Math.ceil(dt / .02), 1, 3), h = dt / m; for (let k = 0; k < m; k++) this.sub1(h, o); this.part(o);
  }
  sub1(h, o) {
    const { p, u } = this, { n, B, seeds, lvl, slope, gx, gy, jet, size } = o, wet0 = lvl != null, th = .2 * size, rim = B.at(B.H); this.w += jet ? (2.3 - this.w) * h * 1.6 : -this.w * h * .32;
    for (let i = 0; i < n; i++) {
      if (!this.on[i]) continue; const j = i * 3, s = seeds[i]; let x = p[j], y = p[j + 1], z = p[j + 2], ux = u[j], uy = u[j + 1], uz = u[j + 2]; const r = Math.hypot(x, z) || .001, R = B.at(y), ys = wet0 ? lvl + slope * x : -99, sub = clamp((ys - y) / .22), deep = Math.max(.4, ys - B.floor), e = clamp((y - B.floor) / deep), q = Math.min(1, r / R);
      if (sub > 0) {
        const w = this.w * (1 - .55 * q ** 4), sec = Math.abs(this.w) * .3, wob = Math.sin(o.t * 1.3 + s[2]) * .12; let vx = -z * w + x / r * sec * Math.min(.1, e - .5) * r + wob, vz = x * w + z / r * sec * Math.min(.1, e - .5) * r + Math.cos(o.t * 1.1 + s[4]) * .12, vy = sec * (.55 - q) * 1.2;
        if (jet) { const dx = x - jet.x, dz = z - jet.z, d2 = dx * dx + dz * dz, d = Math.sqrt(d2) || .01, f = Math.exp(-d2 / 1.6), g = Math.exp(-d / 3.5); vy += -10 * f + 4.2 * g * (1 - f) * smooth(.05, .5, q) * (1 - e * .7) + Math.sin(o.t * 9 + s[2] * 3) * 1.6; vx += dx / d * 5 * g * (1 - e) + Math.sin(o.t * 7 + s[4]) * 1.8; vz += dz / d * 5 * g * (1 - e) + Math.cos(o.t * 8 + s[2]) * 1.8; }
        if (o.out) { const dx = rim - x, dy = B.H - y, l = Math.hypot(dx, dy, z) || 1, v = 7 * o.out; vx += dx / l * v; vy += dy / l * v; vz -= z / l * v * .5; }
        if (e > .7) { const c = (s[1] * 1.05 - q) * .9; vx += x / r * c; vz += z / r * c; } const wet = smooth(s[3] * .55, s[3] * .55 + .45, o.soak); let b = o.heavy ? -4 : lerp(5, -2.6, wet); if (o.up && wet > .2) b = -.9 + Math.sin(o.t * .62 + s[4]) * 3.4 * Math.exp(-o.age / 45); // 군산은침은 떠올랐다 가라앉기를 되풀이한다
        const k = 1 - Math.exp(-5 * h); ux += sub * ((vx - ux) * k - gx * b * h); uy += sub * ((vy - uy) * k - gy * b * h); uz += sub * (vz - uz) * k;
        if (o.brush && ys - y < .8 && Math.abs(x - o.brush.x) < 1.5) { ux += (o.brush.v - ux) * .5; }
      }
      const air = 1 - sub; ux += gx * 55 * h * air; uy += gy * 55 * h * air; x += ux * h; y += uy * h; z += uz * h;
      let hit = 0; if (y < B.floor + th) { y = B.floor + th; if (uy < 0) uy *= -.08; hit = 1; }
      const r2 = Math.hypot(x, z) || .001, R2 = Math.max(B.at(y) * .55, B.at(y) - o.half * size); if (y < B.H + .2 && r2 > R2) { const sl = clamp((B.at(y + .1) - B.at(y - .1)) / .2, -1, 4), l = Math.hypot(1, sl), nx = -x / r2 / l, nz = -z / r2 / l, ny = sl / l, d = (r2 - R2) / l; x += nx * d; y += ny * d; z += nz * d; const v = ux * nx + uy * ny + uz * nz; if (v < 0) { ux -= v * nx; uy -= v * ny; uz -= v * nz; } hit = 1; }
      if (y > o.roof) { y = o.roof; if (uy > 0) uy = 0; hit = 1; } if (hit) { const f = Math.exp(-h * (air > .5 ? 9 : 2.2)); ux *= f; uy *= f; uz *= f; }
      const sp = Math.min(9, Math.hypot(ux, uy, uz)); this.sub[i] = sub; this.ph[i] += (sp * 1.1 + .1) * h; this.yaw[i] += (sub ? this.w * (1 - .55 * q) : 0) * h + sp * (s[5] - .5) * h * .7; this.tum[i] += (Math.min(1, sp / 4) - this.tum[i]) * Math.min(1, h * 5);
      p[j] = x; p[j + 1] = y; p[j + 2] = z; u[j] = ux; u[j + 1] = uy; u[j + 2] = uz;
    }
  }
  // 서로 겹치지 않게 살짝 밀어낸다. 납작한 잎이라 위아래로는 촘촘히 쌓인다
  part({ n, size, gap }) { const { p } = this, D = gap * size, D2 = D * D; for (let i = 1; i < n; i++) { if (!this.on[i]) continue; const a = i * 3; for (let k = 0; k < i; k++) { if (!this.on[k]) continue; const b = k * 3, dx = p[a] - p[b], dz = p[a + 2] - p[b + 2], dy = (p[a + 1] - p[b + 1]) * 3, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= D2 || d2 < 1e-6) continue; const d = Math.sqrt(d2), f = (D - d) / d * .14; if (f < .012) continue; p[a] += dx * f; p[b] -= dx * f; p[a + 2] += dz * f; p[b + 2] -= dz * f; p[a + 1] += dy / 3 * f; p[b + 1] -= dy / 3 * f; } } }
}
