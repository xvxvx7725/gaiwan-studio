// 찻자리를 둘러싼 것: 퇴수기, 다건, 개치, 차 도구통, 차총, 숯과 부채, 향로, 다과. 누르면 쓰임을 알려 준다.
// 어디에 앉을지(배경)도 여기서 정한다. 차의 고장에 맞춰 고르거나 손님이 직접 고른다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, smooth } from './data.js';
import { tea } from './scene.js';
import { mesh, group, lathe, shade, std, glazeM, rng, radial, stove, vase, jars, STOVE, wafting, cups } from './teaset.js';
import { BACKS, MOOD, back, stir } from './backs.js';
import { TEAS } from './teas.js';
import * as X from './mats.js';
const TAU = Math.PI * 2, TB = -3.2, V3 = (...a) => new THREE.Vector3(...a), o3 = new THREE.Object3D(), col = new THREE.Color();
const wood = X.surf(X.walnut, { rx: .3, ry: .2, bump: .6, color: '#e6c9a6' }), bambooM = X.surf(X.bench, { rx: .3, ry: .06, bump: .5, color: '#e9c98c' });
// 같은 재질의 조각을 한 덩어리로 합쳐 그리는 횟수를 줄인다
const fuse = g => { g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(); g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.castShadow && o.geometry.index) { const k = o.material.uuid + o.receiveShadow; by.set(k, [...(by.get(k) || []), o]); } }); for (const L of by.values()) { if (L.length < 2) continue; const pos = [], nor = [], uv = [], ix = []; for (const o of L) { const q = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)), base = pos.length / 3; for (const v of q.attributes.position.array) pos.push(v); for (const v of q.attributes.normal.array) nor.push(v); for (const v of q.attributes.uv.array) uv.push(v); for (const v of q.index.array) ix.push(v + base); o.removeFromParent(); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); const m = new THREE.Mesh(q, L[0].material); m.castShadow = true; m.receiveShadow = L[0].receiveShadow; g.add(m); } };
const set = (g, x, y, z, r = 0) => { fuse(g); g.position.set(x, y, z); g.rotation.y = r; tea.add(g); return g; };
const inst = (geo, m, n, f) => { const q = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) { o3.position.set(0, 0, 0); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); const c = f(i, o3); o3.updateMatrix(); q.setMatrixAt(i, o3.matrix); if (c) q.setColorAt(i, col.set(c)); } q.castShadow = q.receiveShadow = true; q.frustumCulled = false; return q; };

// ── 퇴수기: 데운 물과 남은 찻물을 버린다. 우릴수록 물이 차오른다 ──
const potM = new THREE.MeshPhysicalMaterial({ color: '#57635c', roughness: .42, clearcoat: .5, clearcoatRoughness: .35, side: 2, bumpMap: X.grit.aux, bumpScale: .3 }), slop = mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8d7440', roughness: .05, clearcoat: 1, transparent: true, opacity: .8 }), 0, 1, 0, 0);
const waste = set(group(lathe([[0, .25], [1.5, .2], [1.6, 0], [1.9, 0], [2, .4], [3.1, 1.3], [3.5, 2.6], [3.3, 3.7], [3.5, 4], [3.3, 4.05], [3.05, 3.7], [3.2, 2.6], [2.8, 1.5], [0, .7]], potM), slop, shade(10)), 5.4, -.05, -10.6);

// ── 다건: 세 겹으로 접은 찻수건 ──
const towel = (() => { const g = new THREE.Group(), L = X.surf(X.linen, { rx: 2, ry: 1.2, bump: 1.6, color: '#fffdf6' }), line = X.surf(X.linen, { rx: 2, ry: .1, bump: 1, color: '#5f7fae' }); for (let i = 0; i < 3; i++) { const b = new RoundedBoxGeometry(6.4 - i * .12, .26, 3.5 - i * .1, 4, .12), a = b.attributes.position; for (let j = 0; j < a.count; j++) a.setY(j, a.getY(j) + .05 * Math.sin(a.getX(j) * 1.3 + i * 2)); b.computeVertexNormals(); g.add(mesh(b, L, i * .05, .15 + i * .24, i * .06)); } const s = mesh(new THREE.BoxGeometry(6.1, .02, .16), line, .1, .775, 1.25, 0); g.add(s, shade(8.4, 5.6)); g.scale.setScalar(.86); return set(g, -12.2, -.05, 12.6, .1); })();

// ── 개치: 뚜껑을 상에 바로 대지 않게 받치는 대나무 깔개 ──
const rest = (() => { const g = group(mesh(new THREE.CylinderGeometry(1, 1, .1, 48), bambooM, 0, .03, 0), shade(2.6)); for (const r of [.3, .5, .7, .88]) { const t = mesh(new THREE.TorusGeometry(r, .022, 6, 56).rotateX(Math.PI / 2), wood, 0, .085, 0, 0); g.add(t); } return set(g, -11, -.05, 4); })();

// ── 차 도구통: 차칙, 차시, 차협, 차침 ──
const tools = (() => { const pot = lathe([[0, 0], [1.25, 0], [1.3, .2], [1.18, 1.6], [1.28, 3.2], [1.2, 4.2], [1.05, 4.2], [1.05, .4], [0, .4]], bambooM, 36), g = group(pot, shade(5.6)); for (const y of [1.5, 3.1]) g.add(mesh(new THREE.TorusGeometry(1.24, .06, 8, 40).rotateX(Math.PI / 2), wood, 0, y, 0));
  const stick = (m, x, z, a, b) => { const q = group(...m); q.position.set(x, 1.4, z); q.rotation.set(a, 0, b); g.add(q); }, rod = (r0, r1, h) => mesh(new THREE.CylinderGeometry(r0, r1, h, 10).translate(0, h / 2, 0), wood);
  const sc = new THREE.CylinderGeometry(.5, .42, 2, 16, 1, true, 0, Math.PI), sm = bambooM.clone(); sm.side = 2; stick([rod(.11, .13, 4.2), mesh(sc, sm, 0, 4.9, 0)], -.4, .1, .08, .16); stick([rod(.1, .12, 4.6), mesh(new THREE.SphereGeometry(.34, 14, 10).scale(1, 1.5, .35), wood, 0, 4.9, 0)], .35, .25, .12, -.2); stick([rod(.035, .09, 5.6)], .1, -.45, -.14, -.04); stick([mesh(new THREE.BoxGeometry(.2, 5.4, .07).translate(0, 2.7, 0), wood, 0, 0, -.1), mesh(new THREE.BoxGeometry(.2, 5.4, .07).translate(0, 2.7, 0), wood, 0, 0, .12)], -.2, -.35, -.05, .05);
  return set(g, 17.2, -.05, -9.6); })();

// ── 차총: 동전을 문 세 발 두꺼비. 찻물을 먹을수록 윤이 난다 ──
const petM = X.surf(X.CLAY.zisha, { rx: 1.4, ry: 1, bump: 1.2, color: '#a2573c' }); const pet = (() => { const S = (r, x, y, z, a = 1, b = 1, c = 1) => mesh(new THREE.SphereGeometry(r, 24, 18).scale(a, b, c), petM, x, y, z), g = group(S(1.25, 0, .95, -.15, 1.05, .78, 1.2), S(.8, 0, 1.45, .85, 1.15, .72, .95), S(.5, -.85, .38, .75, .8, .75, 1.3), S(.5, .85, .38, .75, .8, .75, 1.3), S(.55, 0, .4, -1.45, .8, .6, 1.3), S(.24, -.48, 2, .85), S(.24, .48, 2, .85));
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(.11, 12, 10), std('#1a100c', .15), s * .52, 2.06, 1.04)); const r = rng(11); for (let i = 0; i < 22; i++) { const a = r() * TAU, e = .25 + r() * 1.1; g.add(S(.07 + r() * .07, Math.cos(a) * Math.cos(e) * 1.28, .95 + Math.sin(e) * .97, -.15 + Math.sin(a) * Math.cos(e) * 1.45)); }
  const coin = mesh(new THREE.TorusGeometry(.3, .13, 8, 28).scale(1, 1, .5), std('#c79a45', .35, { metalness: .7 }), 0, 1.12, 1.66); coin.rotation.x = -.5; g.add(coin, shade(5)); return set(g, -6.1, -.05, -8.6, .5); })();

// ── 올리브 씨 숯과 깃털 부채 ──
const coal = (() => { const r = rng(23), g = group(lathe([[0, .1], [1.9, .1], [2.5, .9], [2.6, 1.1], [2.4, 1.05], [1.8, .35], [0, .3]], X.surf(X.grit, { color: '#8a5440', bump: 1.4 }), 40), inst(new THREE.SphereGeometry(.36, 10, 8).scale(1.7, 1, 1), std('#1d1a19', .8), 30, (i, o) => { const a = r() * TAU, d = Math.sqrt(r()) * 1.7, u = i / 30; o.position.set(Math.cos(a) * d * (1 - u * .5), .6 + u * 1.1, Math.sin(a) * d * (1 - u * .5)); o.rotation.set(r() * 3, r() * 6, r() - .5); return ['#26211f', '#38322f', '#171413'][i % 3]; }), shade(7.4)); return set(g, -17.6, -.1, -10.8); })();
const fan = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.5, 1, .62, 3.4, .1, 5); s.bezierCurveTo(-.55, 3.6, -.5, 1, 0, 0); const f = new THREE.ShapeGeometry(s, 8), a = f.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, .12 * Math.cos(a.getX(i) * 3) + a.getY(i) ** 2 * .012); f.computeVertexNormals(); const g = group(inst(f, std('#ffffff', .9, { side: 2 }), 11, (i, o) => { const t = (i - 5) / 5; o.rotation.set(0, 0, -t * .95); o.position.set(t * .35, .2, .1 + (i % 2) * .05 + i * .012); o.scale.setScalar(1 - t * t * .16); return i % 2 ? '#e9e2d4' : '#cfc4b2'; }), inst(new THREE.CylinderGeometry(.03, .05, 4.6, 6).translate(0, 2.3, 0), std('#8d7c66', .8), 11, (i, o) => { const t = (i - 5) / 5; o.rotation.set(0, 0, -t * .95); o.position.set(t * .35, .2, .24 + i * .012); }), mesh(new THREE.CylinderGeometry(.2, .26, 3.6, 12).translate(0, -1.5, .15), bambooM), mesh(new THREE.CylinderGeometry(.42, .34, .9, 14).translate(0, .2, .15), std('#8f2f24', .8))); const q = group(g, shade(7.5, 9)); g.rotation.x = -Math.PI / 2 + .04; g.position.y = .2; q.scale.setScalar(.85); return set(q, -14.4, -.05, -3.2, 1.15); })();

// ── 뒷상: 향로와 다과 ──
const bronze = new THREE.MeshPhysicalMaterial({ color: '#6f6548', roughness: .42, metalness: .55, side: 2 }); const censer = (() => { const g = group(lathe([[0, 1], [1.4, .95], [2, 1.6], [2.1, 2.5], [1.7, 3], [2, 3.3], [1.8, 3.32], [1.5, 3], [1.8, 2.4], [0, 2.3]], bronze, 44), mesh(new THREE.CircleGeometry(1.7, 30).rotateX(-Math.PI / 2), std('#cfc8ba', 1), 0, 2.72, 0, 0), mesh(new THREE.CylinderGeometry(.045, .045, 3, 6), std('#7c5a34', .9), 0, 4.1, 0), mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff7a3a' }), 0, 5.6, 0, 0), shade(8)); for (let i = 0; i < 3; i++) g.add(mesh(new THREE.CylinderGeometry(.34, .2, 1.3, 12), bronze, Math.cos(i * TAU / 3 + .5) * 1.25, .62, Math.sin(i * TAU / 3 + .5) * 1.25)); for (const s of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(.42, .12, 8, 20), bronze, s * 2.1, 2.9, 0)); return set(g, -4.4, TB, -24.5); })();
const snack = (() => { const dish = lathe([[0, 1.5], [1, 1.4], [.8, .5], [1.5, 0], [1.7, 0], [1.2, .8], [1.3, 1.3], [3.3, 1.7], [3.5, 2], [3.3, 2], [0, 1.75]], glazeM), cake = new THREE.CylinderGeometry(.74, .78, .6, 28), a = cake.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + .07 * Math.cos(t * 8); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } cake.computeVertexNormals(); const C = ['#e2b848', '#4a4038', '#9aa964', '#c98f86'], P = [[-1.1, -.95], [.9, -1.1], [-1.05, .95], [1, .9], [0, -.05]], g = group(dish, inst(cake, std('#ffffff', .85), 5, (i, o) => { o.position.set(P[i][0], i > 3 ? 2.72 : 2.1, P[i][1]); o.rotation.y = i; return C[i % 4]; }), inst(new THREE.SphereGeometry(.13, 8, 6).scale(1.5, .5, .8), std('#ffffff', .9), 30, (i, o) => { const k = i / 6 | 0, t = (i % 6) / 5 * TAU, c = i % 6 === 5; o.position.set(P[k][0] + (c ? 0 : Math.cos(t) * .33), (k > 3 ? 2.72 : 2.1) + .31, P[k][1] + (c ? 0 : Math.sin(t) * .33)); o.rotation.y = -t; return col.set(C[k % 4]).lerp(new THREE.Color('#fff8e8'), .28); }), shade(10)); return set(g, 12.4, TB, -24); })();
export const kit = { snack, censer, pet, towel }; // 사진 찍는 찻자리에서 베껴 쓴다
// 상에 떨어진 꽃잎과 물방울
const petals = (() => { const r = rng(31), g = new THREE.SphereGeometry(.3, 10, 6).scale(1, .12, .75), q = inst(g, std('#ffffff', .8), 9, (i, o) => { o.position.set(1 + r() * 7.4, TB + .08, -24.5 + r() * 5); o.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .5); return ['#fbe3e4', '#f4bcc4', '#fff5f2'][i % 3]; }); tea.add(q); return q; })();
const drops = (() => { const r = rng(47), q = inst(new THREE.SphereGeometry(1, 12, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#d9c9a8', roughness: .04, clearcoat: 1, transparent: true, opacity: .5 }), 26, (i, o) => { const a = r() * TAU, d = 7.6 + r() * 2.6, k = .08 + r() ** 2 * .24; o.position.set(i % 3 ? Math.cos(a) * d : 8.4 + r() * 2, -.05, i % 3 ? Math.sin(a) * d * .9 : 6 + r() * 1.6); o.scale.set(k * 1.2, k * .5, k); }); q.castShadow = false; tea.add(q); return q; })();
// 잔 밑의 얇은 나무 받침
const mats = [[5.6, 11.6], [12.2, 11.2]].map(([x, z]) => { const c = mesh(new THREE.CylinderGeometry(2.5, 2.42, .1, 48), wood, x, 0, z); tea.add(c); return c; });

// ── 김과 향 연기 ──
const puffT = radial([[0, 'rgba(255,255,255,.6)'], [.5, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']], 64), puffs = n => Array.from({ length: n }, (_, i) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.7 })); q.renderOrder = 5; tea.add(q); return q; }), boil = puffs(7), smoke = puffs(26);
// calm: 움직임을 줄인 설정이면 연기를 흔들지 않는다
export function tick(t, { T, kettle, home, n, seen, lid, c }) {
  const near = smooth(3, .4, kettle.position.distanceTo(home)), hot = smooth(76, 98, T) * near; boil.forEach((s, i) => { const k = (t * .34 + i / 7) % 1; s.position.set(home.x + 5.1 + k * 1.5 + Math.sin(t + i) * .2, home.y + 4.2 + k * 4.4, home.z); s.scale.setScalar(.7 + k * 2.6); s.visible = hot > 0; s.material.opacity = hot * .75 * Math.sin(Math.PI * k ** .7); });
  smoke.forEach((s, i) => { const k = (t * .07 + i / 26) % 1, w = k * k * 1.5; s.position.set(-4.4 + Math.sin(k * 9 - t * .8) * w, TB + 5.7 + k * 10, -24.5 + Math.cos(k * 7 - t * .6) * w * .5); s.scale.setScalar(.34 + k * 1.3); s.material.opacity = .34 * smooth(0, .05, k) * (1 - k) ** 1.3; });
  const h = lerp(.9, 2.7, clamp(n / 7)); slop.position.y = h; slop.scale.setScalar(h < 1.5 ? 2.55 : 3); slop.material.color.set(c); slop.visible = n > 0; drops.visible = n > 0;
  const w = wafting(); fan.rotation.y = 1.15 + Math.sin(t * 15) * .34 * w; fan.position.y = -.05 + w * .5; { const k = clamp((lid.r + .9 - Math.hypot(lid.x + 12, lid.z + 2)) / 1.6); fan.position.x = -14.4 - 2.6 * k; fan.position.z = -3.2 - .7 * k; }
  petM.roughness = lerp(1, .42, clamp(seen / 30)); petM.envMapIntensity = 1; petM.color.set('#a2573c').lerp(col.set('#7c3c28'), clamp(seen / 30)); rest.position.set(lid.x, -.05, lid.z); rest.scale.set(lid.r, 1, lid.r);
}

// ── 상차림 ── 차를 우리는 데 꼭 필요한 것 말고는 손님이 넣고 뺀다. 저장하는 것은 뺀 물건의 이름
const SETK = 'gaiwan-table-v1', PARTS = { flower: [vase, petals], snack: [snack], incense: [censer, ...smoke], jars, waste: [waste], tools: [tools], pet: [pet], fire: [coal, fan], towel: [towel], cup2: [cups[1].g, cups[1].s, mats[1]] };
export const ITEMS = [['flower', '꽃'], ['snack', '다과'], ['incense', '향로'], ['jars', '차호'], ['waste', '퇴수기'], ['tools', '차 도구통'], ['pet', '차총'], ['fire', '숯과 부채'], ['towel', '다건'], ['cup2', '둘째 찻잔']];
let off = new Set(); try { off = new Set((JSON.parse(localStorage.getItem(SETK)) || []).filter(k => PARTS[k])); } catch {}
const lay = () => { for (const k in PARTS) for (const o of PARTS[k]) o.visible = !off.has(k); }, store = () => { lay(); try { localStorage.setItem(SETK, JSON.stringify([...off])); } catch {} }; lay();
export const has1 = k => !off.has(k), flip = k => { if (!PARTS[k]) return; off.has(k) ? off.delete(k) : off.add(k); store(); };
// 차림: 단출하게는 꽃 한 가지와 잔 하나만 남긴다
const SIMPLE = Object.keys(PARTS).filter(k => k !== 'flower'); export const preset = k => { off = new Set(k === 'simple' ? SIMPLE : []); store(); }, which = () => !off.size ? 'full' : off.size === SIMPLE.length && !off.has('flower') ? 'simple' : '';
export const keyOf = o => Object.keys(PARTS).find(k => PARTS[k].includes(o));

// ── 눌러 보기 ──
const INFO = [
  [waste, '퇴수기', '그릇을 데운 물과 남은 찻물을 버리는 그릇이에요.'], [towel, '다건', '흘린 물을 닦고 뜨거운 그릇을 잡는 찻수건이에요.'], [rest, '개치', '뚜껑이 상에 바로 닿지 않게 받쳐 깨끗하게 해 줘요.'], [tools, '차 도구통', '찻잎을 뜨는 차칙과 찻숟가락, 집게, 바늘을 꽂아 둬요.'],
  [pet, '차총', '유약 없는 자사 인형이에요. 찻물을 부어 줄수록 윤이 나요. 여러 번 우리면 색이 짙어져요.'], [stove, '풍로', '차오저우에서는 붉은 흙 풍로에 숯을 피워 물을 끓여요.'], [coal, '올리브 씨 숯', '차오저우에서 물을 끓일 때 쓰던, 올리브 씨로 만든 숯이에요.'], [fan, '깃털 부채', '풍로에 바람을 보내 불을 살려요.'],
  [censer, '향로', '송나라에서는 향, 차, 그림, 꽃을 네 가지 한가한 일로 꼽았어요.'], [snack, '다과', '무늬 틀에 찍어 만드는 다식이에요. 차에 곁들여요.'], [vase, '찻자리의 꽃', '다실의 꽃은 계절에 맞춰 한두 가지만 소박하게 꽂아요.'], ...jars.map(j => [j, '차호', '찻잎을 빛과 습기, 냄새에서 지키는 항아리예요.'])];
export function pick(ray) { const h = ray.intersectObjects(INFO.map(i => i[0]).filter(o => o.visible), true).find(q => q.object.material !== undefined && !q.object.isSprite && !q.object.material.polygonOffset); if (!h) return null; let o = h.object; while (o && !INFO.some(i => i[0] === o)) o = o.parent; return INFO.find(i => i[0] === o) || null; }

// ── 앉을 자리 ──
const KEEP = 'gaiwan-place-v1', has = k => k === 'auto' || BACKS.some(b => b[0] === k); let place = 'auto'; try { const k = localStorage.getItem(KEEP); if (has(k)) place = k; } catch {}
export const PLACES = [['auto', '차에 맞춰'], ...BACKS.filter(b => b[0] !== 'plain')], chosen = () => place, choose = k => { if (!has(k)) return; place = k; try { localStorage.setItem(KEEP, k); } catch {} };
// 한국 차는 한옥, 산에서 나는 차는 차밭, 강남의 차는 정원, 흑차는 늦은 찻집
export const suits = k => { const q = TEAS[k]; return q.cat === 'dark' ? 'dark' : /한국/.test(q.from) ? 'hanok' : /일본/.test(q.from) ? 'bamboo' : /대만|인도|윈난|안후이|우이산|안시|차오저우/.test(q.from) ? 'field' : 'garden'; };
const wide = new Set(), view = p => { const s = back(p, -17, .4); if (!wide.has(p)) { wide.add(p); const g = s.children[0]; for (const m of [...g.children]) for (const d of [-1, 1]) { const q = m.clone(); q.position.x += d * 520 * m.scale.x; q.scale.x *= -1; g.add(q); } } return s; }; let now = null, live = 0; export function sit(S, k) { const p = place === 'auto' ? suits(k) : place; if (p === now) return; now = p; const m = MOOD[p], dim = p === 'dark'; if (p === 'shop') { S.lit(null); S.scenery(null, .0042); return; } S.lit({ color: m[0], power: m[1] * (dim ? 1.25 : 1), env: m[2] * (dim ? 1.7 : 1), az: -50, table: m[3], tint: [1, 1, 1], lamp: dim ? 240 : 0 }); S.scenery(view(p), .0052); }
export const leave = S => { now = null; S.lit(null); S.scenery(null, .0042); };
export const wind = (S, dt, t, calm) => { live += dt; if (now && live > .05 && !calm && stir(view(now), t)) { live = 0; S.stale(); } };
