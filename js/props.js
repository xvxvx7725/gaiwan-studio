// 손에 쥐는 도구와 끌어 쓰는 물건: 굽칼, 부채, 스펀지, 장작, 바람막이, 주전자.
import * as THREE from 'three';
import { clamp, lerp } from './data.js';
import { kiln, tea, camera, scene, wedge } from './scene.js';
import * as X from './mats.js';
const std = (color, roughness = .8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o }), mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; }, V3 = (...a) => new THREE.Vector3(...a), group = (...a) => { const g = new THREE.Group(); g.add(...a); return g; };

// ── 손 도구: 포인터를 따라다닌다. 끝이 원점 ──
const wood = X.surf(X.bench, { rx: .3, ry: .05, bump: .4, color: '#ecd2ae' }), iron = X.surf(X.iron, { bump: .5, metalnessMap: 1, metalness: 1, color: '#c9ccd0' });
const loopTool = group(mesh(new THREE.TorusGeometry(.42, .06, 8, 24), iron, .1, .35, 0), mesh(new THREE.CylinderGeometry(.17, .22, 4.4, 14).translate(0, 2.9, 0), wood)); loopTool.rotation.z = -.75;
const fanS = new THREE.Shape(); fanS.absellipse(0, 0, 1.9, 2.1, 0, Math.PI * 2); const fan = group(mesh(new THREE.ExtrudeGeometry(fanS, { depth: .06, bevelEnabled: false, curveSegments: 30 }), std('#f3efe2', .9, { side: 2 }), 0, 1.4, 0), mesh(new THREE.CylinderGeometry(.13, .15, 3.6, 10), wood, 0, -1.6, .03), mesh(new THREE.TorusGeometry(1.05, .07, 6, 40), std('#1c3d8c', .8), 0, 1.4, .08)); fan.rotation.z = -.5;
const sponge = group(mesh(new THREE.SphereGeometry(1, 24, 16).scale(1.15, .8, .55), X.surf(X.grit, { color: '#e6c064', bump: 6, rx: 2, ry: 2 })));
const kit = { knife: loopTool, fan, sponge }, held = {}; for (const [k, m] of Object.entries(kit)) { const g = new THREE.Group(); g.add(m); g.visible = false; scene.add(g); held[k] = g; }
const dir = V3(); let sway = 0;
export function wield(name, p, moved = 0) { for (const k in held) held[k].visible = k === name; const g = held[name]; if (!g) return; sway += moved * .03; camera.getWorldDirection(dir); g.position.copy(p).addScaledVector(dir, -.7); g.quaternion.copy(camera.quaternion); if (name === 'fan') g.rotateY(Math.sin(sway) * .7); if (name === 'sponge') g.rotateZ(Math.sin(sway) * .25); }
export const busy = () => Object.values(held).some(g => g.visible); export const drop = () => { for (const k in held) held[k].visible = false; };

// ── 가마 앞: 아궁이, 장작더미, 바람막이 ──
const bark = X.surf(X.bark, { rx: 1, ry: 1, bump: 6 }), cutw = X.surf(X.cutEnd, { bump: 1.5 }), logGeo = (() => { const g = new THREE.CylinderGeometry(.88, .96, 6, 22, 5), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), t = Math.atan2(z, x), k = 1 + .07 * Math.sin(t * 3 + 1) + .05 * Math.sin(t * 5 + a.getY(i) * .5); a.setX(i, x * k); a.setZ(i, z * k); } g.computeVertexNormals(); return g.rotateX(Math.PI / 2); })(), mats = [bark, cutw, cutw];
const front = new THREE.Group(); kiln.add(front); export const MOUTH = V3(196, -6.6, 10.4), PILE = V3(188, -10.4, 14.5);
const glowM = new THREE.MeshBasicMaterial({ color: '#120805' }), mouthM = X.fireMat({ solid: 1, seed: 3, sc: [2.2, 1.5], box: [-3.4, -2.6, 6.8, 6.2] }); front.add(wedge(3.4, 1.5, 9, -4, -6.4, 2, 10.5, 1.3)); { const s = new THREE.Shape(); s.moveTo(-3.4, -2.6); s.lineTo(-3.4, .2); s.absarc(0, .2, 3.4, Math.PI, 0, true); s.lineTo(3.4, -2.6); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), mouthM); m.position.set(-4, -6.6, 10.06); front.add(m); }
front.add(mesh(new THREE.BoxGeometry(120, 2, 40), X.surf(X.earth, { rx: 5, ry: 1.6, bump: 4 }), 0, -13.2, 28)); { for (let i = 0; i < 22; i++) { const r = i % 5, x = 19 + (i % 6) * 2.05 + (Math.floor(i / 6) % 2), q = mesh(logGeo, [bark, cutw, cutw], x, -11.2 + Math.floor(i / 6) * 1.75, 14 + r * .15); q.rotation.z = i * 1.7; front.add(q); } }
export const pile = new THREE.Group(); front.add(pile); [[-14, -11.3], [-12, -11.3], [-10, -11.3], [-13, -9.7], [-11, -9.7], [-12, -8.1]].forEach(([x, y], i) => { const q = mesh(logGeo, mats, x, y, 14.5 + (i % 2) * .4); q.rotation.z = i; pile.add(q); });
// 바람구멍. 막이를 오른쪽으로 밀수록 열린다
const hole = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), glowM); hole.position.set(5.4, -7, 10.06); front.add(hole, mesh(new THREE.BoxGeometry(10.6, .4, .8), iron, 7.7, -5.4, 10.3), mesh(new THREE.BoxGeometry(10.6, .4, .8), iron, 7.7, -8.6, 10.3));
export const gate = group(mesh(new THREE.BoxGeometry(5, 2.8, .4), iron), mesh(new THREE.CylinderGeometry(.35, .35, 1.4, 16).rotateX(Math.PI / 2), wood, 0, 0, .8)); gate.position.set(5.4, -7, 10.5); front.add(gate);
export const GATE = 5; const hot = new THREE.Color('#ff9a35'), cold = new THREE.Color('#120805');
// 던진 장작
const flying = []; export const loose = mesh(logGeo, mats); loose.visible = false; scene.add(loose);
export function toss(from, done) { const m = mesh(logGeo, mats); m.position.copy(from); scene.add(m); flying.push({ m, a: from.clone(), t: 0, done }); }
export function front3(dt, fuel, air, time) { gate.position.x = lerp(gate.position.x, 5.4 + air * GATE, 1 - Math.exp(-dt * 14)); mouthM.uniforms.t.value = time; mouthM.uniforms.k.value = fuel; glowM.color.copy(cold).lerp(hot, clamp(fuel * 1.5) * (.8 + .2 * Math.sin(time * 9))); for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t = Math.min(1, f.t + dt * 2.6); f.m.position.lerpVectors(f.a, MOUTH, f.t); f.m.position.y += Math.sin(f.t * Math.PI) * 2.4; f.m.position.z -= f.t * f.t * 3; f.m.rotation.x = f.t * 1.2; f.m.scale.setScalar(1 - f.t * .35); if (f.t >= 1) { scene.remove(f.m); flying.splice(i, 1); f.done?.(); } } }
export const clearLogs = () => { for (const f of flying) scene.remove(f.m); flying.length = 0; loose.visible = false; };

// ── 주전자. 원점은 바닥 가운데, 주둥이는 +x ──
const cast = X.surf(X.iron, { rx: 4, ry: 2, bump: 2.2, metalnessMap: 1, metalness: .8, color: '#8f8f90' }), prof = [new THREE.Vector2(0, 0), ...new THREE.SplineCurve([[2.4, 0], [3.1, .8], [3.3, 2], [2.8, 3.3], [1.5, 3.9], [0, 4]].map(a => new THREE.Vector2(...a))).getPoints(30)];
// 주둥이: 벽 두께가 있고 끝이 살짝 벌어진 관. 안쪽까지 막힘없이 이어진다
const SP = new THREE.CatmullRomCurve3([V3(2.5, 1.2, 0), V3(3.7, 1.75, 0), V3(4.15, 2.9, 0), V3(4.95, 3.9, 0)]), TILT = .95, LIP = .27;
const spout = (() => { const rows = [], M = 26, S = 24, ring = (t, r) => rows.push([SP.getPointAt(t), SP.getTangentAt(t), r]), R = t => lerp(.72, .36, Math.pow(t, .7)) + .07 * Math.max(0, (t - .88) / .12) ** 2; for (let i = 0; i <= M; i++) ring(i / M, R(i / M)); ring(1, .38); ring(.995, LIP + .02); for (let i = 0; i <= 10; i++) ring(.99 - i * .06, LIP - i * .004); ring(.39, .001);
  const p = [], uv = [], ix = []; rows.forEach(([c, t, r], i) => { for (let j = 0; j <= S; j++) { const a = j / S * Math.PI * 2, n = Math.cos(a) * r; p.push(c.x - t.y * n, c.y + t.x * n, Math.sin(a) * r); uv.push(j / S, i / rows.length * 1.5); } }); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = cast.clone(); m.side = 2; return mesh(g, m); })();
export const kettle = group(mesh(new THREE.LatheGeometry(prof, 44), cast), spout, mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-2.2, 3.3, 0), V3(-2, 5.6, 0), V3(0, 6.5, 0), V3(2, 5.6, 0), V3(2.1, 3.4, 0)]), 30, .22, 10), wood), mesh(new THREE.SphereGeometry(.45, 18, 14), wood, 0, 4.3, 0)); tea.add(kettle);
export const K0 = V3(-11.6, 3.7, -10.4), POUR = 12.6, KT = TILT, tipAt = (() => { const e = SP.getPointAt(1), t = SP.getTangentAt(1), x = e.x + t.y * LIP, y = e.y - t.x * LIP; return { x: x * Math.cos(TILT) + y * Math.sin(TILT), y: y * Math.cos(TILT) - x * Math.sin(TILT) }; })(); // 기울였을 때 물이 떨어지는 아랫입술
