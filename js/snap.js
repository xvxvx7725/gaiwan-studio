// 사진 찍기: 배경, 시간, 빛, 소품을 고르고 원하는 각도에서 찍는다.
import * as I18 from './i18n.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BACKS, MOOD, HOURS, back, stir } from './backs.js';
import { dish, pitcher, cups, loadDish, pitcherTea, cupTea } from './teaset.js';
import * as X from './mats.js';
const TAU = Math.PI * 2, KEEP = 'gaiwan-snap-v1';
export function studio(c) {
  const { S, btn, pr, slide, pane, say, sfx, toast, esc } = c, st = { back: 'hanok', hour: 'day', az: -50, soft: 85, prop: { dish: 1 }, with: [] }; try { const q = JSON.parse(localStorage.getItem(KEEP)); if (q && BACKS.some(b => b[0] === q.back) && HOURS[q.hour]) Object.assign(st, { back: q.back, hour: q.hour, az: Math.max(-85, Math.min(85, +q.az || 0)), soft: Math.max(0, Math.min(200, +q.soft || 0)), prop: q.prop || {} }); } catch {}
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ ...st, with: [] })); } catch {} };
  const root = new THREE.Group(); root.visible = false; S.stand.parent.add(root); let props = null, plate = null, t = 0, live = 0; const mates = new THREE.Group(); root.add(mates);
  // 소품은 찻자리의 것을 베껴 놓는다. 찻물 모양은 함께 쓰므로 들어올 때마다 다시 채운다
  function fill() { pitcher.rotation.set(0, pitcher.rotation.y, 0); pitcherTea(.62, '#c06a25', .9); for (const u of cups) { const was = [u.lv, u.k, u.pour]; Object.assign(u, { lv: .75, k: .9, pour: 0 }); u.g.rotation.set(0, 0, 0); cupTea(u, '#c06a25', 0); [u.lv, u.k, u.pour] = was; } }
  function build() {
    loadDish('dahongpao', 7, 0); fill(); const P = {}, put = (o, x, z, r = 0) => { o.position.set(x, -.05, z); o.rotation.set(0, r, 0); return o; };
    P.dish = put(dish.clone(), -11, 6.6, .7); const s = new THREE.Group(), g = new THREE.CylinderGeometry(1.05, .8, 9.5, 24, 24, true, 0, Math.PI), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = (a.getY(i) + 4.75) / 9.5; a.setXYZ(i, a.getX(i) * (1 - .3 * k * k), a.getY(i), a.getZ(i) + .5 * k * k); } g.rotateX(Math.PI / 2).rotateZ(Math.PI / 2); g.computeVertexNormals(); const q = new THREE.Mesh(g, X.surf(X.bench, { rx: .3, ry: .1, bump: .5, color: '#d9b47a', side: 2 })); q.castShadow = q.receiveShadow = true; q.position.y = 0; s.add(q); P.scoop = put(s, -13, -2.6, .35);
    P.pitcher = put(pitcher.clone(), 13.4, -6.4, .3); const two = new THREE.Group(); cups.forEach((u, i) => { const k = u.g.clone(); k.position.set(i * 6, 0, i * -2.2); two.add(k); }); P.cups = put(two, 9.8, 6.6); for (const o of Object.values(P)) root.add(o); return P;
  }
  function light() {
    const m = MOOD[st.back], h = HOURS[st.hour], sun = new THREE.Color(m[0]).multiply(new THREE.Color(h[1])), inside = st.back === 'dark'; S.lit({ color: sun, power: m[1] * (inside ? 1 : h[2]), env: m[2] * (inside ? 1 : h[3]), az: st.az, table: m[3], tint: inside ? [1, 1, 1] : h[4], lamp: st.hour === 'night' && !inside ? 260 : 0 }); S.scenery(back(st.back), st.soft / 10000);
  }
  function show() { if (props) fill(); else props = build(); for (const k in props) props[k].visible = !!st.prop[k]; const white = st.back === 'plain'; if (!plate) { plate = new THREE.Mesh(new RoundedBoxGeometry(48, 3.1, 30, 3, .4), new THREE.MeshStandardMaterial({ color: '#f4f3f0', roughness: .8 })); plate.position.set(-1, -1.6, .5); plate.castShadow = plate.receiveShadow = true; root.add(plate); } plate.visible = white; S.dress(white ? 'bare' : 'tea'); S.white(white); light(); }
  const PR = [['dish', '찻잎 접시'], ['scoop', '차칙'], ['pitcher', '공도배'], ['cups', '찻잔']];
  const ui = () => { say('어디서 찍을까요?', '끌면 각도가 바뀌고, 두 손가락이나 휠로 가까이 볼 수 있어요.'); const own = c.shelf(); pane(`<div><h3>배경</h3><div class="tiles t3 strip" data-strip="b">${BACKS.map(([k, n]) => `<button type="button" data-a="bk:${k}" ${pr(st.back === k)}>${n}</button>`).join('')}</div></div><div><h3>시간</h3><div class="seg">${Object.entries(HOURS).map(([k, h]) => btn('hr:' + k, h[0], '', pr(st.hour === k) + (st.back === 'dark' ? ' disabled' : ''))).join('')}</div></div>${slide('az', '빛이 오는 쪽', -85, 85, 5, st.az, where(st.az))}${slide('soft', '배경 흐리게', 0, 200, 5, st.soft, blur(st.soft))}${slide('high', '카메라 높이', 2, 80, 1, Math.round(S.view.pitch * 57.3), Math.round(S.view.pitch * 57.3) + '°')}${slide('near', '가까이', 14, 60, 1, 74 - Math.round(S.view.dist), '')}<div><h3>소품</h3><div class="row">${PR.map(([k, n]) => btn('pp:' + k, n, '', pr(st.prop[k]))).join('')}</div></div><div><h3>함께 찍을 개완</h3>${own.length ? `<div class="row">${own.slice(0, 12).map((q, i) => btn('mt:' + i, esc(I18.name(q.name)), '', pr(st.with.includes(q.key)) + ' translate="no"')).join('')}</div><p class="soft">내 개완을 두 점까지 옆에 놓을 수 있어요.</p>` : '<p class="soft">전시하거나 내 공방에 보관한 개완이 있으면 옆에 함께 놓을 수 있어요.</p>'}</div>`, btn('quit', '그만', 'small') + btn('shot', '이 모습으로 찍기', 'main'));
    c.acts({ bk: k => { st.back = k; sfx('page'); show(); keep(); ui(); }, hr: k => { st.hour = k; sfx('tap'); light(); keep(); ui(); }, pp: k => { st.prop[k] = st.prop[k] ? 0 : 1; sfx('lid'); show(); keep(); ui(); }, mt: i => mate(own[i]), quit: () => c.quit(), shot: () => c.shot() }, { az: v => { st.az = v; light(); keep(); return where(v); }, soft: v => { st.soft = v; light(); keep(); return blur(v); }, high: v => { S.look({ pitch: v / 57.3 }); return v + '°'; }, near: v => { S.look({ dist: 74 - v }); return ''; } }); };
  const where = v => v < -60 ? '왼쪽 옆' : v < -20 ? '왼쪽 앞' : v <= 20 ? '정면' : v <= 60 ? '오른쪽 앞' : '오른쪽 옆', blur = v => v < 20 ? '또렷하게' : v < 70 ? '조금' : v < 130 ? '알맞게' : '많이';
  let busy = false; async function mate(it) { if (busy) return; sfx('tap'); const i = st.with.indexOf(it.key); if (i >= 0) st.with.splice(i, 1); else { if (st.with.length > 1) { toast('옆에는 두 점까지 놓을 수 있어요'); return; } busy = true; try { const g = await c.cast(it); if (!g) throw 0; if (root.visible) { g.userData.key = it.key; mates.add(g); st.with.push(it.key); } else c.drop(g); } catch { toast('이 개완은 가져오지 못했어요'); } busy = false; }
    for (const g of [...mates.children]) if (!st.with.includes(g.userData.key)) { mates.remove(g); c.drop(g); } st.with.forEach((k, n) => { const g = mates.children.find(q => q.userData.key === k), d = n ? 1 : -1; g.position.set(d * 16.6, 0, -6.5); g.rotation.y = d * .5; }); tidy(); if (root.visible) ui(); }
  // 옆에 개완이 있으면 소품이 비켜 준다
  const tidy = () => { const n = st.with.length; props?.scoop.position.set(n ? -20 : -13, -.05, n ? 6 : -2.6); props?.pitcher.position.set(n > 1 ? 18.6 : 13.4, -.05, n > 1 ? 5.2 : -6.4); props?.cups.position.set(n > 1 ? 5.2 : 9.8, -.05, n > 1 ? 9.4 : 6.6); };
  return {
    in() { root.visible = true; show(); tidy(); ui(); }, ui, light, get on() { return root.visible; },
    tick(dt, calm) { t += dt; live += dt; if (live > .05 && !calm && stir(back(st.back), t)) { live = 0; S.stale(); } },
    out() { root.visible = false; for (const g of [...mates.children]) { mates.remove(g); c.drop(g); } st.with = []; S.white(false); S.lit(null); S.scenery(null, .0042); }
  };
}
