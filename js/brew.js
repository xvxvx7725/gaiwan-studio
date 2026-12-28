// 여덟째 걸음, 차 우리기. 찻잎 넣기 → 물 붓기 → 우리기 → 공도배에 따르기 → 잔에 나눠 마시기.
import { clamp, lerp, smooth, hex, css } from './data.js';
import * as F from './shape.js';
import * as K from './teaset.js';
import { table, pool } from './float.js';
import { TEAS, CATS, taste, strengthOf, goodTime } from './teas.js';
const SEEN = 'gaiwan-teas-v1', N = Object.keys(TEAS).length; let seen = new Set(); try { seen = new Set((JSON.parse(localStorage.getItem(SEEN)) || []).filter(k => TEAS[k])); } catch {}
export const T = { tea: 'longjing', cat: 'green', T: 80, g: 5, ph: 'set', put: 0, lv: 0, sec: 0, soak: 0, pour: 0, n: 0, fill: 0, k: 0, from: 0, lidOn: false, log: [] };
const nth = n => ['첫 번째', '두 번째', '세 번째', '네 번째', '다섯 번째', '여섯 번째', '일곱 번째', '여덟 번째', '아홉 번째', '열 번째'][n] || n + 1 + '번째';
const tint = (c, k) => css(hex(c).map(v => 255 * (v / 255) ** clamp(k, 0, 2.4)));

// c: main.js가 빌려주는 것들(그릇, 화면, 손)
export function brew(c) {
  const { S, P, V, $, sfx, btn, pr, slide } = c, t0 = () => TEAS[T.tea], pots = c.pots, hand = c.hand;
  const me = {
    key: () => { if (T.ph === 'steep') me.serve(); else if (T.ph === 'done') me.auto = K.cups.find(q => q.lv < .9) || null; else if (T.put < 1) me.auto = 'leaf'; else c.held = 'pour'; },
    in() {
      c.refresh(); c.place('set'); S.mode('tea'); hand.add(pots.lid.g); pots.bowl.g.add(K.cupSet); me.view(0); c.spin(0); me.m = me.w = me.auto = null; me.sx = 0; P.kettle.position.copy(P.K0); P.kettle.rotation.z = 0; K.dish.position.copy(K.D0); K.pitcher.position.copy(K.P0);
      me.B = F.stats(c.G.parts.bowl); me.R = F.rest(c.G.parts); me.H = me.R.bowl + me.B.H; me.ls = clamp(me.B.rim / 5.2, .4, 1.35); me.tb = table(h => F.waterR(c.G.parts.bowl, h), me.B.floor, me.B.H); me.lx = 0; me.reset(); me.pickTea(T.tea, true);
      c.tool({ turn: false, hot: () => me.what(), cursor: () => { const w = me.what(); return w === 'kettle' ? 'kettle' : w === 'dish' ? 'scoop' : w === 'pitcher' ? 'jug' : w?.g ? 'cup' : 'grab'; }, on: () => { me.m = me.what(); if (!me.m) return 0; if (me.auto !== 'leaf' || me.m === 'dish') me.auto = null; me.mv = me.sx = 0; me.w = c.face(V(0, 6)); return 1; },
        move: (e, dx, dy) => { me.mv += Math.hypot(dx, dy); me.w = c.face(V(0, 6)); if (me.m === 'serve') { me.sx = Math.max(0, me.sx + dx * .045); if (me.sx > 5.5) { me.m = null; me.serve(); } } },
        up: () => { const m = me.m, tap = me.mv < 10, cup = m === 'pitcher' && me.aimCup(); me.m = null; me.sx = 0; if (m === 'lid' && (tap || Math.abs(me.w.x) < 7)) { T.lidOn = true; sfx('lid'); c.hint('잔을 잡고 오른쪽 유리 주전자로 끌어 따르세요.'); c.teach('serve', V(0, 6, 4), V(9, 8, 3)); } else if (m === 'dish' && T.put < 1 && (tap || me.overCup())) me.auto = 'leaf'; else if (m === 'pitcher') me.auto = tap ? K.cups.find(q => q.lv < .9) || null : cup; else if (m === 'serve' && tap && T.ph === 'steep') c.hint('잔을 잡고 오른쪽 유리 주전자로 끌어 따르세요.'); else if (m?.lv > .3) { m.sip = .001; sfx('lid'); } } });
    },
    reset() { Object.assign(T, { ph: 'set', put: 0, lv: 0, sec: 0, soak: 0, pour: 0, n: 0, fill: 0, k: 0, lidOn: false, log: [] }); for (const q of K.cups) { Object.assign(q, { lv: 0, sip: 0 }); q.g.position.copy(q.home); q.g.rotation.x = 0; } if (me.high) me.view(0); K.calmLeaves(); K.loadDish(T.tea, T.g, 0); },
    pickTea(k, quiet) { T.tea = k; T.cat = TEAS[k].cat; T.T = TEAS[k].T; T.g = clamp(Math.round(me.B.ml * TEAS[k].g / 50) / 2, 1, 25); me.reset(); if (!quiet) sfx('page'); me.ui(); c.teach('leaf', V(...K.D0.toArray()).setY(1), V(-1, 9, 2)); },
    // 화면에서 손끝이 그 자리 가까이에 있나. 높낮이나 잔 크기와 상관없이 보이는 대로 판단한다
    near(x, y, z, r) { const cam = S.camera, p = V(x, y, z), q = V(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(r).add(p).project(cam); p.project(cam); const a = cam.aspect; return Math.hypot((p.x - S.ptr.x) * a, p.y - S.ptr.y) < Math.hypot((q.x - p.x) * a, q.y - p.y); },
    // 잎을 넣으면 잔 속이 보이게 시점을 올리고, 따를 때 다시 내린다
    view(up) { me.high = up; if (up === 2) return c.cam({ dist: clamp(me.B.rim * S.stand.scale.x * 6 + 16, 26, 52), y: me.H * S.stand.scale.x * .75, x: 0, pitch: clamp(Math.atan((me.B.H - me.B.floor) / (me.B.rimIn * .72)), .75, 1.24) }); const deep = up ? clamp(Math.atan((me.B.H - me.B.floor) / (me.B.rimIn * .95)), .76, 1.16) : 0, q = clamp((deep - .76) / .4); c.cam(up ? { dist: lerp(63, 56, q), y: lerp(2.8, 1.6, q), x: 1.7, pitch: deep } : { dist: 62, y: 3.6, x: 2.4, pitch: .47 }); },
    overCup() { const sc = S.stand.scale.x, y = me.H * sc, r = clamp(me.B.rim * sc + 1.5, 4.5, 8); return me.near(0, y, 0, r) || me.near(0, y / 2, 0, r - 1) || me.near(0, y + 5.5, 0, 6); },
    aimCup: () => me.mv < 10 ? null : K.cups.find(q => !q.sip && q.lv < 1 && me.near(q.home.x, 3, q.home.z, 3.9)) || null,
    what() {
      const at = { kettle: [P.kettle, 0, 2.5, 3.6], dish: [K.dish, 0, .8, 3.4], pitcher: [K.pitcher, 0, 3, 3] }, hit = o => { if (S.ray.intersectObject(o, true).length) return 1; const a = Object.values(at).find(q => q[0] === o), p = o.position; return a ? me.near(p.x + a[1], p.y + a[2], p.z, a[3]) : me.near(p.x, p.y + 2, p.z, 3); };
      if (T.ph === 'set' || T.ph === 'fill') return hit(P.kettle) ? 'kettle' : T.put < 1 && hit(K.dish) ? 'dish' : null;
      if (T.ph === 'done') return K.cups.find(q => q.lv > .3 && !q.sip && hit(q.g)) || (T.fill > .1 && hit(K.pitcher) ? 'pitcher' : null);
      if (T.ph !== 'steep') return null; const h = c.hitPot(['bowl', 'lid', 'saucer']); return !h ? null : h.k === 'lid' && !T.lidOn ? 'lid' : 'serve';
    },
    strong: () => strengthOf(t0(), T.g / (me.B.ml * clamp(T.lv, .3, 1)) * 100, T.T, T.sec, T.n) * smooth(-.5, t0().s * .6, T.sec),
    serve() { if (T.ph !== 'steep') return; T.lidOn = true; T.k = me.strong(); T.ph = 'pour'; me.view(0); T.pour = 0; T.from = T.lv; sfx('lid'); c.say('따르는 중', ''); me.ui(); },
    finish() {
      const ml = me.B.ml * Math.min(1, T.from), r = me.r = taste(T.tea, T.g / ml * 100, T.T, T.sec, T.n); T.ph = 'done'; T.lv = 0; T.log.push({ k: T.k, w: r.word, s: Math.floor(T.sec) }); if (T.log.length > 12) T.log.shift(); for (const q of K.cups) q.k = T.k; if (!seen.has(T.tea)) { seen.add(T.tea); try { localStorage.setItem(SEEN, JSON.stringify([...seen])); } catch {} } sfx('bell');
      c.say(r.bitter > .45 ? '진하고 쌉쌀해요' : r.thin > .4 ? '물처럼 옅어요' : r.aroma > .72 ? '향이 활짝 폈어요' : '편안한 한 잔이에요', '유리 주전자를 앞의 잔으로 끌어 따르고, 잔을 눌러 마셔요.'); me.ui(); c.teach('cup', V(K.P0.x, 5, K.P0.z), V(5.6, 7, 11));
    },
    log: () => T.log.length ? `<div class="log">${T.log.map((q, i) => `<span><i style="background:${tint(t0().c, q.k)}"></i>${T.n - T.log.length + i + (T.ph === 'done' ? 2 : 1)}번째<br>${q.s}초</span>`).join('')}</div>` : '',
    head: () => { const q = t0(); return `<div class="teahead"><img src="${K.thumb(T.tea)}" alt=""><div><h3>${q.n} <small lang="zh">${q.h}</small></h3><p class="soft">${q.from}</p></div></div>`; },
    choose() {
      const q = t0(), ml = me.B.ml, need = ml * q.g / 100;
      return `<div class="chips">${Object.entries(CATS).map(([k, n]) => btn('cat:' + k, n, '', pr(k === T.cat))).join('')}</div><div class="teas">${Object.entries(TEAS).filter(([, a]) => a.cat === T.cat).map(([k, a]) => btn('tea:' + k, `<img src="${K.thumb(k)}" alt=""><b>${a.n}</b><small>${seen.has(k) ? '우려 봤어요' : a.from}</small>`, '', pr(k === T.tea))).join('')}</div>${T.cat === q.cat ? `<div><h3>${q.n} <small lang="zh">${q.h}</small></h3><p>${q.say}</p><p class="soft">${q.note.join(', ')}</p></div>${me.temp()}${slide('tg', '찻잎', 1, 25, .5, T.g, T.g + 'g')}<p class="fact">100ml에 ${q.g}g, ${q.T}℃쯤이 알맞아요. 이 잔은 ${Math.round(ml)}ml라 ${need.toFixed(1)}g이에요.${q.rinse ? ' 보이차는 첫 물을 짧게 헹궈 버리기도 해요.' : ''}</p>` : ''}<p class="soft">${N}가지 중 ${seen.size}가지를 우려 봤어요.</p>`;
    },
    temp: () => slide('tT', '물 온도', 60, 100, 1, T.T, T.T + '℃'),
    ui() {
      const q = t0(), ph = T.ph, [a, z] = goodTime(q, T.g / (me.B.ml * clamp(T.lv, .3, 1)) * 100, T.T, T.n); me.max = z * 1.35;
      if (ph === 'set') { if (T.put < 1) c.say('어떤 차를 우릴까요?', '앞의 찻잎 접시를 잔 위로 끌어 넣어요.'); else c.say(T.n ? `${nth(T.n)} 물을 부어요` : '물을 부어요', '주전자를 잔 위로 끌면 물이 나와요. 손을 떼면 멈춰요.'); }
      const body = ph === 'set' && !T.n && T.put < 1 ? me.choose()
        : ph === 'set' || ph === 'fill' ? `${me.head()}${me.temp()}<div><p>물 높이</p><div class="bar level"><u style="left:78%;width:16%"></u><i id="lv" style="background:${tint(q.c, .8)};width:${T.lv * 80}%"></i></div><p class="soft">표시된 데까지 부으면 넘치지 않아요.</p></div>${me.log()}`
        : ph === 'steep' ? `${me.head()}<div class="brewing"><div id="sw"><b id="sec">0</b><span>초</span></div><div><p>${nth(T.n) + ' 우림'}</p><b id="now">옅어요</b></div></div><div><div class="bar time"><u style="left:${100 * a / me.max}%;width:${100 * (z - a) / me.max}%"></u><i id="tm"></i></div><p class="soft">${Math.ceil(a)}~${Math.floor(z)}초 사이에 따르면 알맞아요.</p></div><p class="fact">${q.say}</p>${me.log()}`
        : ph === 'pour' ? `${me.head()}<p>뚜껑으로 찻잎을 막고 유리 주전자에 따르고 있어요.</p><p class="fact">${q.note.join(', ')}</p>${me.log()}` : me.result();
      c.pane(body, btn('go:open', '개완', 'small') + (ph === 'done' ? btn('fresh', '다른 차', 'small') + btn('again', '또 우리기', 'main') : T.n || T.put >= 1 ? ph === 'pour' ? '' : btn('fresh', '다른 차', 'small') : ''));
      const act = { cat: k => { T.cat = k; sfx('tap'); me.ui(); }, tea: k => me.pickTea(k), again: () => { T.n++; Object.assign(T, { ph: 'set', lv: 0, sec: 0, fill: 0, lidOn: false }); for (const q of K.cups) q.lv = q.sip = 0; sfx('lid'); me.ui(); }, fresh: () => { me.reset(); sfx('page'); me.ui(); } };
      c.acts(act, { tT: v => { T.T = v; return v + '℃'; }, tg: v => { T.g = v; K.loadDish(T.tea, v, T.put); return v + 'g'; } });
    },
    result() {
      const q = t0(), r = me.r, G = c.G, hot = clamp((T.T - 78) / 26) * clamp(1.15 - me.B.flare * 1.1) + smooth(.98, 1.1, T.from) * .4, bar = (n, v) => `<span>${n}</span><div class="bar"><i style="width:${Math.round(clamp(v) * 100)}%"></i></div>`;
      return `${me.head()}<div class="brewing done"><div id="sw" style="background:${tint(q.c, T.k)}"></div><div><p>${nth(T.n)} 잔</p><b>${r.thin > .4 ? '향이 희미해요' : r.note}</b></div></div><div class="meter">${bar('향', r.aroma)}${bar('단맛', r.sweet)}${bar('진하기', r.body)}${bar('쓴맛', r.bitter)}${bar('손 뜨거움', hot)}</div><ul class="rep"><li class="${r.bitter > .45 || r.thin > .4 ? 'warn' : ''}">${r.bitter > .45 ? (T.T > q.T + 5 ? '물이 뜨거워 쓴맛이 먼저 나왔어요.' : '오래 우리거나 잎이 많았어요.') : r.thin > .4 ? (T.n > 5 ? '여러 번 우려 맛이 거의 다 나왔어요.' : '잎을 늘리거나 조금 더 기다려 보세요.') : r.strength < .8 ? '조금 옅어요. 몇 초 더 기다리면 맛이 차올라요.' : r.strength > 1.45 ? '진하게 나왔어요. 조금 일찍 따르면 순해져요.' : T.T < q.T - 12 ? '물이 미지근해 향이 덜 피었어요.' : '물 온도와 시간이 잘 맞았어요.'}</li><li class="${hot > .5 ? 'warn' : ''}">${T.from > 1.02 ? '물이 넘쳐 받침이 받아 냈어요. 손끝도 뜨거워요.' : hot > .5 ? '입술이 곧게 서 있어 손끝이 뜨거웠어요. 벌어진 입술이면 나아요.' : '벌어진 입술 덕분에 손끝이 편했어요.'}</li><li>${G.clay.type === 'zisha' && G.gl.none ? '유약 없는 자사는 향을 조금 머금어 맛이 둥글어졌어요.' : '매끈한 유약이 향을 빼앗지 않아 차 맛이 또렷해요.'}</li></ul>${me.log()}`;
    },
    tick(dt, t) {
      const q = t0(), ph = T.ph, sc = S.stand.scale.x, { R, B } = me, ease = k => 1 - Math.exp(-dt * k), want = (c.held === 'pour' || (me.m === 'kettle' && me.overCup())) && (ph === 'set' || ph === 'fill'), over = want && T.put >= 1; if (want && !over) me.auto = 'leaf'; K.embers(t); S.view.pitch = Math.max(.26, S.view.pitch);
      // 찻잎 넣기. 접시가 잔 위에 오면 기울어 쏟아진다. 접시를 잊고 물부터 부으면 잎이 먼저 들어간다
      const tip = ph === 'set' && T.put < 1 && (me.auto === 'leaf' || (me.m === 'dish' && me.overCup())), rimY = (R.bowl + B.H) * sc, fx = Math.min(1.3, B.rimIn * sc * .45), drop = V(-3.3 - fx, rimY + 3.6, .6); if (me.stay > 0 && T.put >= 1 && ((me.stay -= dt) <= 0 || want) && me.high === 2) { me.stay = 0; me.view(1); } if (T.put >= 1 && ph === 'set' && !me.high) me.view(1); if (tip && T.put < 1) { if (me.m === 'dish') { me.m = null; } me.auto = 'leaf'; if (!want && me.high !== 2) { me.stay = 1.3; me.view(2); } } if (tip && K.dish.position.distanceTo(drop) < 2.2) { const was = T.put; T.put = Math.min(1, T.put + dt * .95); K.loadDish(T.tea, T.g, T.put); if (Math.random() < dt * 14) sfx('page', 90); if (T.put >= 1 && was < 1) { me.auto = null; if (me.m === 'dish') { me.m = null; } sfx('tap'); if (!want) { me.ui(); c.teach('pour', V(-11, 7, -10), V(-4, 13, 0)); } } }
      { const d = K.dish, to = tip ? drop : me.m === 'dish' ? V(me.w.x, Math.max(1, me.w.y - 1), 4) : K.D0; d.position.lerp(to, ease(9)); d.rotation.z = lerp(d.rotation.z, tip ? -.75 : 0, ease(8)); d.rotation.y = lerp(d.rotation.y, tip || me.m === 'dish' ? 0 : .32, ease(8)); }
      // 물 붓기
      if (over) { if (ph === 'set') { T.ph = 'fill'; c.say('물을 붓는 중', '표시된 높이에서 손을 떼면 우리기가 시작돼요.'); me.ui(); } if (P.kettle.rotation.z < -P.KT * .75) { T.lv = Math.min(1.14, T.lv + dt * .42); sfx('pour', 120); } if ($('lv')) $('lv').style.width = T.lv * 80 + '%'; }
      else if (ph === 'fill' && me.m !== 'kettle') { if (T.lv > .25) { T.put = 1; K.loadDish(T.tea, T.g, 1); T.ph = 'steep'; T.sec = 0; T.lidOn = false; c.teach('cover', V(-10, 1, 4), V(0, 7, 3)); if (T.lv > 1.02) c.toast('물이 넘쳤어요'); c.say('우리는 중이에요', '뚜껑으로 물 위를 살살 밀면 거품이 걷혀요. 덮은 뒤 잔을 오른쪽 유리 주전자로 끌어 따르세요.'); sfx('lid'); me.ui(); } else { T.ph = 'set'; me.ui(); } }
      else if (ph === 'steep') { T.sec += dt * 1.5; const r = taste(T.tea, T.g / (B.ml * Math.min(1, T.lv)) * 100, T.T, T.sec, T.n), s = $('sec'); if (s && s.textContent !== String(Math.floor(T.sec))) { s.textContent = Math.floor(T.sec); $('now').textContent = r.word; $('sw').style.background = tint(q.c, me.strong()); $('sw').className = me.strong() > 1 && hex(q.c)[1] < 110 ? 'dark' : ''; $('tm').style.width = clamp(T.sec / me.max) * 100 + '%'; } }
      if (T.ph === 'steep' || T.ph === 'fill') T.soak += dt;
      const soak = 1 - Math.exp(-T.soak / (q.open === 'big' ? 13 : 7));

      // 뚜껑, 주전자
      const open = T.ph === 'done' || T.ph === 'set' || T.ph === 'fill' || (T.ph === 'steep' && !T.lidOn), L = pots.lid.g, Pa = c.G.parts, e = ease(7); L.position.x = lerp(L.position.x, open ? -Math.max(11, Pa.saucer.P[F.N - 1][0] + Pa.lid.P[F.N - 1][0] * .7) : T.ph === 'pour' ? -.75 : 0, e); L.position.y = lerp(L.position.y, open ? R.lidH + .1 : R.lid + (T.ph === 'pour' ? .25 : 0), e); L.position.z = lerp(L.position.z, open ? 4 : 0, e); let brush = null; if (me.m === 'lid') { const x = me.w.x / sc, on = Math.abs(x) < B.rim * 1.15; L.position.set(x, Math.max(on ? R.lid + .2 : R.lidH + 1, me.w.y / sc), on ? .4 : 1.5); if (on) brush = { x, v: clamp((x - me.lx) / Math.max(dt, .004), -14, 14) }; me.lx = x; }
      me.jx = Math.cos(t * 2.1) * B.rim * .34 * sc; me.jz = Math.sin(t * 2.1) * B.rim * .34 * sc; { const k = P.kettle, high = Math.max(P.POUR, rimY + 5), to = over ? V(me.jx - K.drift3(high - R.bowl * sc - 3, 5) - P.tipAt.x, high - P.tipAt.y, me.jz) : me.m === 'kettle' ? V(want ? Math.min(me.w.x, -11) : me.w.x, Math.max(1, me.w.y - 3)) : P.K0; k.position.lerp(to, ease(10)); k.rotation.z = lerp(k.rotation.z, over ? -P.KT : 0, ease(9)); }

      // 개완을 기울여 공도배에 따르기. 물이 입술에 닿을 만큼 기울이고, 줄어드는 만큼 더 기울인다
      const full = lerp(B.floor + .05, B.H - .12, Math.min(1, T.ph === 'pour' ? T.from : T.lv)); let k = 0, an = 0; if (T.ph === 'pour') { T.pour += dt / 4.6; const p = T.pour, a0 = Math.atan((B.H - full) / B.rimIn), d = smooth(.2, .74, p); k = smooth(0, .18, p) * smooth(1, .86, p); an = -(p < .2 ? a0 * smooth(0, .2, p) : p < .74 ? lerp(a0, 1.24, Math.pow((p - .2) / .54, .75)) : 1.24 * smooth(1, .84, p)); T.lv = T.from * (1 - d); T.fill = Math.max(T.fill, d * Math.min(1, T.from)); if (p > .2 && p < .72) sfx('pour', 130); if (p >= 1) { me.finish(); an = k = 0; } }
      const rx = B.rim, lx = rx * Math.cos(an) - me.H * Math.sin(an), ly = rx * Math.sin(an) + me.H * Math.cos(an); hand.rotation.z = an; hand.position.lerp(T.ph === 'steep' ? V(me.sx / sc, Math.min(1.4, me.sx * .4) / sc) : V(k * ((K.P0.x - .9) / sc - lx), k * (9.6 / sc - ly), k * K.P0.z / sc), ease(14));
      // 공도배에서 잔으로, 그리고 마시기
      let cup = null; if (T.ph === 'done' && T.fill > .02) { if (me.auto?.g) cup = me.auto; else if (me.m === 'pitcher') cup = me.aimCup(); }
      const pt = cup ? K.pitchTilt(T.fill) : 0, px = K.LIPX * Math.cos(pt) - K.LIPY * Math.sin(pt), py = K.LIPX * Math.sin(pt) + K.LIPY * Math.cos(pt), at = cup && V(cup.home.x - 1 - px, 6 - py, cup.home.z);
      { const p = K.pitcher, to = cup ? at : me.m === 'pitcher' ? V(me.w.x, Math.max(2, me.w.y - 3), 7) : K.P0; p.position.lerp(to, ease(9)); p.rotation.z = lerp(p.rotation.z, pt, ease(8)); }
      const cupFlow = cup && K.pitcher.rotation.z < pt * .88 && K.pitcher.position.distanceTo(at) < .9; if (cupFlow) { cup.lv = Math.min(1, cup.lv + dt * .6); T.fill = Math.max(.06, T.fill - dt * .255); sfx('pour', 130); if (cup.lv >= 1) { me.auto = null; c.hint('잔을 눌러 마셔 보세요.'); } } for (const q2 of K.cups) q2.pour = cupFlow && q2 === cup;
      // 두 손으로 들어 입에 대고 천천히 기울인다
      for (const q2 of K.cups) { if (q2.sip) { q2.sip = Math.min(1, q2.sip + dt / 2.8); const s = q2.sip, up = smooth(0, .3, s) * smooth(1, .8, s); q2.g.position.lerpVectors(q2.home, V(q2.home.x * .6 + 1, 8, 15), up); q2.g.rotation.x = up * lerp(.12, 1.2, smooth(.32, .76, s)); if (s > .78) q2.lv = 0; if (s > .4 && !q2.sp) { q2.sp = 1; sfx('sip'); } if (s >= 1) { q2.sip = q2.lv = q2.sp = 0; q2.g.position.copy(q2.home); q2.g.rotation.x = 0; sfx('lid'); const r = me.r; if (r) c.toast(r.thin > .4 ? '물처럼 옅은 한 모금이에요' : r.bitter > .45 ? `${r.note}, 뒤에 쌉쌀함이 남아요` : `${r.note}이 입안에 퍼져요`); } } K.cupTea(q2, q.c, t); }
      // 찻물과 잎
      const kettleFlow = over && P.kettle.rotation.z < -P.KT * .8, jet = kettleFlow ? { x: me.jx / sc, z: me.jz / sc } : null, strong = T.ph === 'pour' ? T.k : me.strong(), slope = Math.tan(-an), y = slope > .005 ? Math.min(full, B.H - B.rimIn * slope) : full, dry = T.lv < .02 || (T.ph === 'pour' && T.pour > .76); let see = !dry;
      if (see && slope > .005) { const w = pool(me.tb, y, slope); see = !!w; if (w) K.liquor.set(y, w.ring, q.c, strong, .25 + T.lv, 0, t, { cx: w.cx, slope }); } else if (see) K.liquor.set(y, pots.bowl.contour(y, 72).map(r => r * .985), q.c, strong, T.lv * 1.25, jet ? .085 : 0, t, { jx: jet?.x, jz: jet?.z }); K.liquor.o.visible = see;
      const pouringOut = T.ph === 'pour' && T.pour > .2 && T.pour < .74; K.cupLeaves({ k: T.tea, g: T.g, put: T.ph === 'set' || T.ph === 'fill' ? T.put : 1, B: me.tb, lvl: dry ? null : y, slope, gx: -Math.sin(an), gy: -Math.cos(an), jet, out: pouringOut ? 1 : 0, roof: T.lidOn && T.ph !== 'done' ? R.lidRim : 99, brush, soak, age: T.soak, dt, scale: me.ls, t, from: [-fx / sc, -B.rimIn * .3], spread: clamp(B.rimIn / 2.2, .2, 1) });
      K.pitcherTea(T.fill, q.c, T.k);

      if (kettleFlow) { const top = P.kettle.position; K.flow(top.x + P.tipAt.x, top.y + P.tipAt.y, top.z, top.y + P.tipAt.y - (R.bowl + y) * sc, 1.15, '#e2efec', 1, 5, t); } else if (pouringOut) K.flow(K.P0.x - .9, 9.5, K.P0.z, 9.5 - .3 - T.fill * 4.5, lerp(1.15, .4, smooth(.55, .74, T.pour)), tint(q.c, T.k), 0, 2.4, t); else if (cupFlow) K.flow(cup.home.x - 1, 5.95, cup.home.z, 6 - K.cupLvl(cup.lv), .8, tint(q.c, T.k), 0, 2.4, t); else K.stream.visible = false;      const inCup = T.lv > .1; S.steam(t, inCup ? clamp((T.T - 55) / 45) * (T.lidOn ? .35 : 1) : T.fill * .5, inCup ? hand.position.x * sc : K.pitcher.position.x, inCup ? me.H * sc : 6, inCup ? hand.position.z * sc : K.pitcher.position.z);
    },
    out() { hand.position.set(0, 0, 0); hand.rotation.set(0, 0, 0); me.auto = me.m = null; S.mode('shop'); pots.bowl.g.remove(K.cupSet); },
  };
  return me;
}
