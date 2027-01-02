// 개완 선물하기: 포장을 고르고 편지를 적어 링크로 보낸다. 받은 사람은 포장을 풀어 개완을 본다.
// 작품과 편지는 주소의 # 뒤에만 담겨 서버로 가지 않는다. 전시장에 있는 작품은 번호만 담아 주소를 짧게 한다.
import * as THREE from 'three';
import * as I18 from './i18n.js';
import * as X from './mats.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, smooth } from './data.js';
import { zip, unzip } from './take.js';
const MARK = '#gift=', LONG = 8000, REPLY = 'gaiwan-reply-v1', T0 = -3.2, W = 20, H = 12.6, ID = /^[0-9a-f-]{36}$/;
export const WRAPS = { cloth: ['보자기', ['#bf3a47', '#3a5b94', '#8db5a2', '#dba945']], wood: ['나무 상자', ['#a8323e', '#2f4b7c', '#5f7f6b', '#c9963a']], paper: ['한지', ['#f1eadb', '#e7b9b4', '#a9b98f', '#4a4a52']] };
const HUES = { cloth: ['홍색', '쪽색', '옥색', '치자색'], wood: ['홍색 끈', '쪽색 끈', '쑥색 끈', '치자색 끈'], paper: ['흰 한지', '분홍 한지', '쑥색 한지', '먹색 한지'] };
const CARDS = [['생일', '생일 축하해요. 따뜻한 차 한 잔 같은 하루가 되길 바라요.'], ['새해', '새해 복 많이 받으세요. 올해도 향기로운 날이 가득하길 바라요.'], ['감사', '늘 고마운 마음을 담아 직접 빚었어요. 차 한 잔 하며 쉬어 가세요.']];
const LINKY = /(https?:|www\.|:\/\/)/i, tidy = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff\s]+/g, ' ').trim().slice(0, n), wrapOf = s => { const [k, n] = String(s).split('-'); return WRAPS[k] && WRAPS[k][1][+n] ? [k, +n] : ['cloth', 0]; };

// ── 링크 ── 눈에 보이지 않는 자리의 숫자를 줄이고, 그림은 앞 점과의 차이만 적는다
const trim = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(trim) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, trim(q)])) : v;
const step = (p, d) => { const q = []; for (let i = 0; i < p.length; i++) q.push(i < 2 ? p[i] : d ? p[i] - p[i - 2] : p[i] + q[i - 2]); return q; }, strokes = (m, d) => ({ ...m, str: (Array.isArray(m.str) ? m.str : []).map(s => Array.isArray(s?.p) ? { ...s, p: step(s.p.map(v => Math.round(+v) || 0), d) } : s) });
export async function giftLink(q) { const u = location.origin + location.pathname + MARK + await zip({ ...(q.id ? { i: q.id } : { m: strokes(trim(q.model), true) }), n: q.name, k: q.maker, f: q.from, t: q.to, l: q.letter, w: q.wrap }); return u; }
export async function readGift(hash) {
  const q = hash.startsWith(MARK) ? await unzip(hash.slice(MARK.length)) : null; if (!q || typeof q !== 'object') return null; const safe = (s, n) => { const t = tidy(s, n); return LINKY.test(t) ? '' : t; };
  return { id: ID.test(q.i || '') ? q.i : '', model: q.m && typeof q.m === 'object' ? strokes(q.m, false) : null, name: safe(q.n, 16) || '이름 없는 개완', maker: safe(q.k, 12), from: safe(q.f, 12), to: safe(q.t, 12), letter: safe(q.l, 200), wrap: wrapOf(q.w).join('-') };
}
export const reply = () => { try { return tidy(localStorage.getItem(REPLY), 12); } catch { return ''; } }, setReply = s => { try { s ? localStorage.setItem(REPLY, s) : localStorage.removeItem(REPLY); } catch {} };

// ── 포장 ──
const mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
// 폭이 있는 띠. f(t)는 가운데 선, w(t)는 반폭, 띠는 z 쪽으로 넓다
function strap(f, w, n = 44) { const g = new THREE.PlaneGeometry(1, 1, n, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) + .5, v = p.getY(i) * 2, [x, y, z = 0] = f(t), r = w(t); p.setXYZ(i, x, y - v * v * r * .12, z + v * r); } g.computeVertexNormals(); return g; }
function bow(m, a, b, w) {
  const g = new THREE.Group(); for (const s of [1, -1]) {
    g.add(mesh(strap(t => { const q = t * Math.PI * 2; return [s * a * (1 - Math.cos(q)) / 2, b * (.55 + Math.sin(q) * .62 * Math.sin(q / 2) + .5 * (1 - Math.cos(q)) / 2), s * .2 * w]; }, t => w * (.34 + .66 * Math.sin(t * Math.PI))), m));
    g.add(mesh(strap(t => [s * a * 1.16 * t, b * .5 * (1 - t) ** 2 + .16, w * 1.1 * t], t => w * (.36 + .5 * t), 20), m));
  } const k = mesh(new THREE.SphereGeometry(1, 24, 18), m, 0, b * .5, 0); k.scale.set(w * .62, w * .5, w * .66); g.add(k); return g;
}
function parcel() {
  const root = new THREE.Group(), flaps = []; let kind = '', bowG = null, bands = [], lid = null, floor = null, walls = [], mats = [], k = 0;
  const own = (...a) => { mats.push(...a); return a[0]; };
  function clear() { root.traverse(o => o.geometry?.dispose()); mats.forEach(m => { for (const q of ['map', 'bumpMap', 'roughnessMap']) m[q]?.dispose(); m.dispose(); }); root.clear(); mats = []; flaps.length = 0; bands = []; walls = []; lid = null; }
  function set(w) {
    clear(); const [a, n] = wrapOf(w), c = WRAPS[a][1][n]; kind = a; const tie = own(a === 'cloth' ? X.surf(X.linen, { rx: 3, ry: 1.2, bump: .9, color: c, side: 2 }) : a === 'wood' ? new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, sheen: .6, sheenColor: '#ffffff', sheenRoughness: .5, side: 2 }) : X.surf(X.bark, { rx: .4, ry: 3, bump: 1.4, color: n === 3 ? '#d9b98a' : '#b98a58', side: 2 })); tie.transparent = true;
    if (a === 'wood') {
      const wood = own(X.surf(X.bench, { rx: .8, ry: .32, bump: .7, color: '#f3ddb4' })), inner = own(X.surf(X.bench, { rx: .8, ry: .32, bump: .4, color: '#f8ead0' }));
      for (let i = 0; i < 4; i++) { const p = new THREE.Group(), q = mesh(new RoundedBoxGeometry(i % 2 ? W - 1.3 : W, H, .62, 2, .08), [wood, wood, wood, wood, wood, inner], 0, H / 2, -.31); p.add(q); p.position.set(Math.sin(i * Math.PI / 2) * W / 2, .1, Math.cos(i * Math.PI / 2) * W / 2); p.rotation.order = 'YXZ'; p.rotation.y = i * Math.PI / 2; root.add(p); walls.push(p); }
      root.add(mesh(new RoundedBoxGeometry(W - .1, .5, W - .1, 2, .08), inner, 0, .12, 0)); lid = new THREE.Group(); lid.add(mesh(new RoundedBoxGeometry(W + 1, .9, W + 1, 3, .16), wood, 0, .45, 0), mesh(new RoundedBoxGeometry(W - 1.6, .5, W - 1.6, 2, .1), inner, 0, -.25, 0)); root.add(lid);
    } else {
      const m = own(a === 'cloth' ? X.surf(X.linen, { rx: 3.2, ry: 3.2, bump: 1.1, color: c, side: 2 }) : X.surf(X.plaster, { rx: 1.4, ry: 1.4, bump: .8, color: c, side: 2 }));
      for (let i = 0; i < 4; i++) { const f = mesh(new THREE.PlaneGeometry(1, 1, 22, 40), m); f.rotation.y = i * Math.PI / 2; f.frustumCulled = false; root.add(f); flaps.push(f); }
      const b = mesh(new THREE.PlaneGeometry(W, W).rotateX(-Math.PI / 2), m, 0, .035, 0); b.castShadow = false; root.add(b); floor = b;
    }
    if (a !== 'cloth') { const w = a === 'wood' ? 1.5 : .26, t = a === 'wood' ? .07 : .2, o = W / 2 + (a === 'wood' ? .56 : .16), y1 = H + (a === 'wood' ? .95 : .12); for (const r of [0, Math.PI / 2]) { const g = new THREE.Group(); g.rotation.y = r; g.add(mesh(new THREE.BoxGeometry(o * 2 + t, t, w), tie, 0, y1, 0)); for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(t, a === 'wood' ? 1 : y1, w), tie, s * o, a === 'wood' ? y1 - .5 : y1 / 2, 0), ...(a === 'wood' ? [mesh(new THREE.BoxGeometry(t, H, w), tie, s * (W / 2 + .05), H / 2, 0)] : [])); root.add(g); bands.push(g); } }
    bowG = a === 'cloth' ? bow(tie, 5.6, 3.1, 2) : a === 'wood' ? bow(tie, 4.6, 2.5, .85) : bow(tie, 3.1, 1.7, .22); bowG.rotation.y = .5; root.add(bowG); pose(0);
  }
  // 천과 종이: 끝자락이 먼저 젖혀지고 옆면이 뒤따라 눕는다. 길이는 그대로 두고 꺾인 각도만 바꾼다
  function drape(tip, base) {
    const soft = kind === 'cloth', r = soft ? 1.5 : .5, L = H + W / 2, N = 40, M = 22; flaps.forEach((f, side) => {
      const p = f.geometry.attributes.position; let z = W / 2, zw = W / 2, y = .06 + side * .012; for (let j = 0; j <= N; j++) {
        const s = j / N * L, th = base * Math.PI / 2 * smooth(0, r * .8, s) + tip * Math.PI / 2 * smooth(H - r, H + r, s), wide = Math.max(0, zw), tw = Math.PI / 2 * (smooth(0, r * .8, s) + smooth(H - r, H + r, s)), c = (soft ? 2.2 : .7) * Math.sin(tw), u0 = 1 - c * .9 / Math.max(.01, wide), up = Math.cos(th), out = Math.sin(th), pull = Math.exp(-(((L - s) / 2.1) ** 2));
        for (let i = 0; i <= M; i++) { const u = (i / M) * 2 - 1, a = soft ? .16 : .035, fold = a * (Math.sin(u * 8 + side * 2 + s * .35) + .6 * Math.sin(u * 15 - s * .5 + side)) * smooth(1, H, s) * (1 - u * u * .6), flat = lerp(.05 * a / .16, 1, Math.max(tip, base)) * fold; const q = Math.max(0, (Math.abs(u) - u0) / Math.max(.01, 1 - u0)) * Math.PI / 4, x = q ? Math.sign(u) * (wide - c + c * Math.sin(q)) : u * (wide - c) / Math.max(.01, u0), dip = c * (1 - Math.cos(q)) * base; /* 모서리는 둥글게 감싸 옆 자락과 맞닿는다 */ p.setXYZ(j * (M + 1) + i, x * (1.004 + .03 * (1 - Math.max(tip, base))), Math.max(.05 + side * .012, y + up * (Math.abs(flat) - dip) + (soft ? 1 : .15) * pull * tip * base * 1.1), z + out * (flat - dip)); } zw += Math.cos(tw) * L / N;
        z += Math.cos(th) * L / N; y += Math.sin(th) * L / N;
      } p.needsUpdate = true; f.geometry.computeVertexNormals();
    });
  }
  // t: 0 묶여 있음 ~ 1 다 풀림
  function pose(t) {
    k = t; const un = smooth(0, .2, t), top = H + (kind === 'wood' ? .95 : kind === 'cloth' ? 1 : .2), tie = mats[0]; tie.opacity = 1 - un; bowG.visible = un < 1; bowG.position.set(0, top + un * 2.4, 0); bowG.scale.set(1 + un * .35, 1 - un * .5, 1 + un * .35); for (const b of bands) { b.visible = un < 1; b.position.y = -un * .0; b.scale.setScalar(1 + un * .05); }
    if (kind === 'wood') { const a = smooth(.16, .5, t), b = smooth(.42, .92, t); lid.position.set(0, H + .1 + Math.sin(a * Math.PI) * 9 - a * H, -a * (W * 1.75)); lid.rotation.x = -Math.sin(a * Math.PI) * .5; walls.forEach((w, i) => { const q = smooth(i * .05, .8 + i * .05, b); w.rotation.x = (q - Math.sin(q * Math.PI * 2) * .03) * (Math.PI / 2); }); }
    else { const g = 1 + .05 * smooth(.5, .98, t); floor.scale.set(g, 1, g); drape(1 - smooth(.12, .62, t), 1 - smooth(.4, .98, t)); }
  }
  return { root, set, pose, get k() { return k; }, clear };
}

// ── 화면 ── 보내는 쪽(send)과 받는 쪽(open)이 같은 자리를 쓴다
export function gifts(c) {
  const { S, btn, pr, pane, say, sfx, toast, esc } = c, P = parcel(); P.root.visible = false; P.root.position.y = T0 + .1; S.stand.parent.add(P.root); let way = 'send', st = { wrap: 'cloth-0', to: '', from: '', letter: '' }, got = null, run = -1, link = '', busy = false;
  const field = (id, name, v, n, ph) => `<div><label for="${id}">${name}</label><input type="text" id="${id}" maxlength="${n}" value="${esc(v)}" placeholder="${ph}" autocomplete="off"></div>`;
  const calmly = on => { document.body.toggleAttribute('data-unwrap', on); c.pads(); }; // 풀기 전에는 조작판을 낮게 줄여 포장이 크게 보이게 한다
  function stage() { S.dress('bare'); S.stand.position.y = T0 + .15; P.root.visible = true; frame(false); }
  const frame = near => c.cam(near ? { dist: c.narrow() ? 40 : 42, y: .8, pitch: .4, yaw: -.3 } : { dist: c.narrow() ? 62 : 58, y: way === 'send' ? 1.6 : 1.8, pitch: .36, yaw: -.3 }); // 다 풀리면 개완 쪽으로 다가간다
  const seal = () => { c.place('set'); S.stand.position.y = T0 + .15; S.stand.visible = P.k > .1; };
  function send() {
    way = 'send'; calmly(false); link = ''; run = -1; got = null; st.from ||= c.nick(); st.to ||= reply(); P.set(st.wrap); stage(); seal(); ui();
  }
  function ui() {
    if (way === 'open') return card(); const [k, n] = wrapOf(st.wrap);
    if (link) {
      say('선물이 준비됐어요', '링크를 받은 사람이 포장을 풀면 개완과 편지가 나와요.'); pane(`<div class="note"><b translate="no">${esc(st.to || I18.tr('받는 사람'))}</b><p translate="no">${esc(st.letter)}</p><small translate="no">${esc(st.from)}</small></div><p class="soft">${link.length > 1900 ? '작품이 링크 안에 들어 있어서 주소가 길어요. 그대로 붙여 넣으면 돼요. ' : ''}링크를 가진 사람은 누구나 열 수 있어요.</p>${btn('try', '받는 사람이 볼 화면 미리 보기')}${btn('edit', '편지와 포장 고치기')}`, btn('copy', '링크 복사', c.share() ? '' : 'main') + (c.share() ? btn('pass', '선물 보내기', 'main') : btn('quit', '끝내기')));
      c.acts({ copy, pass, try: () => { const q = { ...st, name: c.name(), maker: c.maker(), mine: true }; sfx('page'); receive(q); }, edit: () => { link = ''; sfx('tap'); ui(); }, quit }); return;
    }
    say('개완 선물하기', '포장을 고르고 짧은 편지를 적어 주세요.'); pane(`<div><h3>포장</h3><div class="seg">${Object.entries(WRAPS).map(([q, [t]]) => btn('wrap:' + q, t, '', pr(q === k))).join('')}</div><div class="hues" role="group" aria-label="포장 색">${WRAPS[k][1].map((h, i) => `<button type="button" data-a="hue:${i}" ${pr(i === n)} aria-label="${HUES[k][i]}" style="--c:${h}"></button>`).join('')}</div></div><div class="duo">${field('gTo', '받는 사람', st.to, 12, '이름')}${field('gFrom', '보내는 사람', st.from, 12, '이름')}</div><div><label for="gLet">편지</label><textarea id="gLet" maxlength="200" rows="4" placeholder="전하고 싶은 말을 적어 주세요">${esc(st.letter)}</textarea><div class="chips">${CARDS.map(([t], i) => btn('say:' + i, t)).join('')}</div></div>`, btn('quit', '그만', 'small') + btn('make', '선물 링크 만들기', 'main', busy ? 'disabled' : ''));
    for (const [id, f] of [['gTo', 'to'], ['gFrom', 'from'], ['gLet', 'letter']]) document.getElementById(id).oninput = e => { st[f] = e.target.value; };
    c.acts({ quit, make, wrap: q => dress(q + '-' + wrapOf(st.wrap)[1]), hue: i => dress(wrapOf(st.wrap)[0] + '-' + i), say: i => { const now = st.letter.trim(), mine = CARDS.some(q => [q[1], I18.tr(q[1])].includes(now)); if (now && !mine) { toast('적은 편지를 지우면 예시를 넣어 드려요'); return; } st.letter = I18.tr(CARDS[i][1]); sfx('tap'); ui(); } });
  }
  const dress = w => { st.wrap = w; P.set(w); sfx('page'); ui(); }, quit = () => c.quit();
  async function make() {
    for (const k of ['to', 'from']) st[k] = tidy(st[k], 12); st.letter = tidy(st.letter, 200); if (LINKY.test(st.to + ' ' + st.from + ' ' + st.letter)) { toast('편지에는 주소(링크)를 적을 수 없어요'); return; } if (!st.letter) { toast('편지를 한 줄이라도 적어 주세요'); document.getElementById('gLet')?.focus(); return; }
    busy = true; ui(); try { const u = await giftLink({ id: c.webId(), model: c.model(), name: c.name(), maker: c.maker(), ...st }); if (u.length > LONG) throw { say: '그림이 많은 작품이라 링크에 다 담지 못했어요. 전시장에 출품한 뒤 작품 정보에서 선물하면 짧은 링크로 보낼 수 있어요' }; link = u; sfx('seal'); } catch (e) { toast(e.say || '이 브라우저에서는 선물 링크를 만들지 못했어요. 크롬이나 사파리 최신판에서 해주세요', 5200); } busy = false; if (P.root.visible && way === 'send') ui();
  }
  const sent = () => { if (st.to === reply()) setReply(''); }, words = () => I18.tr(st.from ? `${st.from} 님이 개완을 선물했어요. 링크를 눌러 포장을 풀어 보세요.` : '개완을 선물받았어요. 링크를 눌러 포장을 풀어 보세요.');
  async function copy() { try { await navigator.clipboard.writeText(link); sfx('done'); sent(); toast('선물 링크를 복사했어요. 받는 사람에게 붙여 넣어 보내세요', 3600); } catch { prompt(I18.tr('이 주소를 복사하세요'), link); } }
  async function pass() { try { await navigator.share({ title: I18.tr('개완 선물'), text: words(), url: link }); sent(); toast('고마운 마음까지 잘 전해지길 바라요'); } catch (e) { if (e.name !== 'AbortError') copy(); } }

  // ── 받은 선물 ──
  function receive(q) { way = 'open'; got = q; run = -1; P.set(q.wrap); stage(); seal(); card(); }
  function card() {
    const open = run < 0 && P.k >= 1, try1 = got.mine; calmly(!open); document.body.toggleAttribute('data-running', run >= 0); if (run >= 0) { say('포장을 푸는 중이에요', ''); pane(''); return; }
    if (!open) { say(got.from ? `${got.from} 님이 보낸 선물이에요` : '선물이 도착했어요', '포장을 풀면 개완과 편지가 나와요.'); pane(`<p class="big">${got.to ? `<span translate="no">${esc(I18.tr(`${got.to} 님에게`))}</span>` : '직접 빚은 개완을 담았어요.'}</p>`, (try1 ? btn('back', '돌아가기', 'small') : '') + btn('undo', '포장 풀기', 'main')); c.acts({ undo: untie, back }); return; }
    say('', ''); I18.own(document.getElementById('title'), got.name); document.getElementById('hint').textContent = got.maker ? got.maker + ' 만듦' : '끌면 개완이 돌아가요.'; pane(`<div class="note">${got.to ? `<b translate="no">${esc(I18.tr(`${got.to} 님에게`))}</b>` : ''}<p translate="no">${esc(got.letter)}</p>${got.from ? `<small translate="no">${esc(I18.tr(`${got.from} 드림`))}</small>` : ''}</div>${try1 ? '<p class="soft">받는 사람에게는 이렇게 보여요.</p>' : btn('look', '개완 자세히 보기') + btn('tie', '포장 다시 풀어 보기') + '<p class="soft">받은 링크를 다시 열면 언제든 또 볼 수 있어요.</p>'}`, try1 ? btn('back', '돌아가기', 'main') : btn('answer', '답례 개완 만들기', 'main'));
    c.acts({ back, look: () => c.look(got), tie: () => { frame(false); P.pose(0); S.stand.visible = false; sfx('page'); card(); }, answer: () => { setReply(got.from); c.answer(); } });
  }
  const back = () => { const u = link; way = 'send'; run = -1; calmly(false); frame(false); P.pose(0); seal(); link = u; sfx('tap'); ui(); };
  function untie() { sfx('page'); if (c.calm) { frame(true); P.pose(1); seal(); card(); sfx('done'); return; } run = 0; card(); }
  function tick(dt) { if (run < 0) return; const was = run; run = Math.min(1, run + dt / 3.4); P.pose(run); S.stand.visible = run > .1; if (was < .14 && run >= .14) sfx('lid'); if (was < .45 && run >= .45) sfx('page'); if (was < .72 && run >= .72) frame(true); if (run >= 1) { run = -1; sfx('done'); card(); } }
  return { send, receive, ui, tick, get open() { return way === 'open'; }, get parcel() { return P; }, get link() { return link; }, out() { calmly(false); document.body.removeAttribute('data-running'); P.root.visible = false; P.clear(); run = -1; link = ''; S.stand.position.y = 0; S.stand.visible = true; }, reset() { st = { ...st, to: '', letter: '' }; } };
}
