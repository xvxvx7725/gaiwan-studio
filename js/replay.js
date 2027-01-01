// 만드는 과정 다시 보기. 따로 찍어 두지 않고, 다 된 개완의 자료를 순서대로 되짚어 보여 준다.
// at(u): 0~1 사이 한 순간으로 화면을 맞춘다. 앞으로만 간다
import { startShape, wheelT, lift } from './shape.js';
import { clamp, lerp, smooth, glow } from './data.js';
export function remake(c) {
  const full = c.G, { KEYS, F, S } = c, g = JSON.parse(JSON.stringify(full)), goal = Object.fromEntries(KEYS.map(k => [k, full.parts[k]])), start = Object.fromEntries(KEYS.map(k => [k, startShape(k)]));
  const early = full.str.filter(s => s.L < 2), pour = full.str.filter(s => s.L === 3), late = full.str.filter(s => s.L === 2); Object.assign(g, { fire: null, stain: '', thick: 0, wet: .8, add: [], str: [] }); for (const k of KEYS) { g.parts[k].D = null; g.form[k] = { ...full.form[k], d: 0 }; } c.G = g;
  // 단계마다 걸리는 몫. 없는 단계는 건너뛴다
  const hasForm = KEYS.some(k => goal[k].D || full.form[k].d > 0 || full.add.length), W = [['throw', 3], ['set', 1], ['hand', hasForm ? 1.4 : 0], ['draw', early.length ? 2.4 : 0], ['glaze', full.gl.none || full.thick < .04 ? 0 : 1], ['pour', pour.length ? .8 : 0], ['fire', 2], ['gold', late.length ? .9 : 0], ['show', 2]].filter(q => q[1]), sum = W.reduce((a, q) => a + q[1], 0);
  const tall = { a: goal.bowl.a }; let i = -1, n = 0, lit = 0; const e = q => smooth(0, 1, q), shape = (k, q) => { const p = g.parts[k], to = goal[k]; p.P = start[k].map((v, j) => [lerp(v[0], to.P[j][0], q), lerp(v[1], to.P[j][1], q)]); p.t = q < 1 ? wheelT(p.P, k, to.a).map((v, j) => lerp(v, to.t[j], q)) : [...to.t]; };
  const strokes = (list, q) => { const m = Math.min(list.length, Math.ceil(list.length * q)), hit = new Set(); while (n < m) { const s = list[n++]; g.str.push(s); hit.add(KEYS[s.k]); } for (const k of hit) c.skin(k); };
  const fire = v => { lit = v; const col = glow(20 + v * 1010).map(x => x / 255); for (const k of KEYS) for (const m of c.mats(k)) { m.emissive.setRGB(...col, 'srgb'); m.emissiveIntensity = v * .85; } };
  const IN = {
    throw: () => { c.only('bowl'); shape('bowl', 0); c.rebuild('bowl'); c.skin('bowl'); c.place('one'); }, set: () => { shape('bowl', 1); for (const k of ['lid', 'saucer']) shape(k, 1); for (const k of KEYS) { c.rebuild(k); c.skin(k); } c.place('set'); }, hand: () => {}, draw: () => { n = 0; g.wet = 0; KEYS.forEach(k => c.skin(k)); }, glaze: () => {}, pour: () => { n = 0; }, fire: () => { n = 0; }, gold: () => { n = 0; }, show: () => {} };
  const RUN = {
    throw: q => { const u = clamp(q * 1.12), b = g.parts.bowl; if (u < .5) lift(b, Math.min(2.999, u * 6)); else { shape('bowl', e(u * 2 - 1)); if (u < 1) { lift(tall, 3); const k = e(u * 2 - 1); b.P = tall.P.map((v, j) => [lerp(v[0], goal.bowl.P[j][0], k), lerp(v[1], goal.bowl.P[j][1], k)]); b.t = wheelT(b.P, 'bowl', goal.bowl.a).map((v, j) => lerp(v, goal.bowl.t[j], k)); } } c.rebuild('bowl', { seg: 72 }); }, set: q => { c.place('set', 2 * (1 - e(q))); }, hand: q => { const k0 = e(clamp(q * 1.5)); for (const k of KEYS) { const D = goal[k].D; g.form[k].d = full.form[k].d * k0; g.parts[k].D = D && { r: D.r.map(v => v * k0), y: D.y.map(v => v * k0) }; } g.add = full.add.slice(0, Math.ceil(full.add.length * clamp(q * 2 - .8))); for (const k of KEYS) c.rebuild(k, { seg: 72 }); c.place('set'); },
    draw: q => strokes(early, clamp(q * 1.08)), glaze: q => { const s = Math.ceil(q * 4) / 4 * full.thick; if (s !== g.thick) { g.thick = s; KEYS.forEach(k => c.skin(k)); } }, pour: q => strokes(pour, clamp(q * 1.1)),
    fire: q => { if (q > .5 && !g.fire) { g.fire = full.fire; g.stain = full.stain; for (const k of KEYS) { c.rebuild(k); c.skin(k); } c.place('set'); } fire(q < .5 ? e(q * 2) : 1 - e(q * 2 - 1)); }, gold: q => strokes(late, clamp(q * 1.1)), show: () => {} };
  const OUT = { hand: () => { for (const k of KEYS) { g.form[k] = { ...full.form[k] }; g.parts[k].D = goal[k].D; } g.add = full.add; for (const k of KEYS) { c.rebuild(k); c.skin(k); } c.place('set'); }, draw: () => strokes(early, 1), glaze: () => RUN.glaze(1), pour: () => strokes(pour, 1), fire: () => { RUN.fire(1); fire(0); }, gold: () => strokes(late, 1) };
  return {
    at(u) { const x = clamp(u) * sum; let j = 0, a = 0; while (j < W.length - 1 && x >= a + W[j][1]) a += W[j++][1]; while (i < j) { if (i >= 0) { RUN[W[i][0]](1); OUT[W[i][0]]?.(); } IN[W[++i][0]](); } RUN[W[j][0]](clamp((x - a) / W[j][1])); const spun = Math.min(x, 3); S.stand.rotation.y = spun * 5.5 + (x - spun) * .75; S.wheel.rotation.y = S.stand.rotation.y; },
    end() { if (lit) fire(0); c.G = full; for (const k of KEYS) { c.rebuild(k); c.skin(k); } c.place('set'); }
  };
}
