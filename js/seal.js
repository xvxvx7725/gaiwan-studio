// 낙관: 잔 바닥에 찍거나(인주) 파서 새기는(각인) 나만의 표시. 글자 네 자까지 쓰거나 직접 그린다.
// { t: 글자, d: 그린 획, w: 0 글자 1 그림, s: 모양, m: 0 바탕이 붉게 1 글자가 붉게, c: 색, z: 크기, e: 1이면 각인, p: 깊이, b: 칼 굵기 }
import * as THREE from 'three';
export const SHAPES = ['네모', '동그라미', '길쭉한 네모', '테두리 없이', '매화꽃', '여덟모'], INKS = { r: ['붉은 인주', '#b3301d'], f: ['철화', '#4a2a1c'], c: ['코발트', '#17307f'], n: ['새기기만', '#8d7c68'] };
const KEY = 'gaiwan-seal-v1', FONT = '"Gowun Batang", "Batang", serif', num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
// 남이 올린 자료도 이 검사를 거친다
export function tidy(q) {
  if (!q || typeof q !== 'object') return null; const o = { t: [...String(q.t || '').replace(/\s/g, '')].slice(0, 4).join(''), d: (Array.isArray(q.d) ? q.d : []).slice(0, 24).filter(a => Array.isArray(a) && a.length > 2).map(a => a.slice(0, 401).map((v, i) => i ? num(v, -100, 100, 0) | 0 : v ? 1 : 0)), w: q.w ? 1 : 0, s: (s => s === 3 && !q.e ? 2 : s)(num(q.s, 0, 5, 0) | 0), m: q.m ? 1 : 0, c: Object.hasOwn(INKS, q.c) ? q.c : 'r', z: num(q.z, .4, 1, .75), ...(q.e && { e: 1, p: num(q.p, .2, 1, .6), b: num(q.b, 0, 1, .5) }) }; return (o.w ? o.d.length : o.t) ? o : null;
}
export const mine = () => { try { return tidy(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }, remember = q => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch {} };
// 네모 512칸 그림. 옛 도장처럼 오른쪽 위에서 아래로 읽는다
const WIDE = q => q.s === 2 ? 250 : 420, PEN = q => { const k = q.s === 3 ? .98 : .78; return [WIDE(q) / 2 * k / 100, 210 * k / 100]; };
function glyph(q) {
  const N = 512, w = WIDE(q), h = 420, X = (N - w) / 2, Y = (N - h) / 2, g = document.createElement('canvas'); g.width = g.height = N; const y = g.getContext('2d'); y.fillStyle = y.strokeStyle = '#000';
  if (q.w) { y.lineCap = y.lineJoin = 'round'; y.lineWidth = q.e ? 8 + q.b * 30 : 26; const [k, f] = PEN(q); for (const a of q.d) { y.beginPath(); for (let i = 1; i < a.length; i += 2) y[i > 1 ? 'lineTo' : 'moveTo'](256 + a[i] * k, 256 - a[i + 1] * f); if (a.length < 4) y.lineTo(256 + a[1] * k + .1, 256 - a[2] * f); a[0] ? y.fill() : y.stroke(); } }
  else { const s = [...q.t], n = s.length, pad = q.s === 4 ? 92 : q.s === 5 ? 62 : q.s === 1 ? 74 : q.s === 3 ? 46 : 40, iw = w - pad * 2, ih = h - pad * 2, col = q.s === 2 || n < 3 ? [s] : [s.slice(0, 2), s.slice(2)], cw = iw / col.length; y.textAlign = 'center'; y.textBaseline = 'middle'; col.forEach((l, i) => l.forEach((ch, j) => { const ch1 = ih / l.length; y.save(); y.translate(X + pad + iw - cw * (i + .5), Y + pad + ch1 * (j + .5)); y.scale(cw / 100, ch1 / 100); y.font = `700 104px ${FONT}`; y.lineWidth = 5; y.fillText(ch, 0, 5); y.strokeText(ch, 0, 5); y.restore(); })); } return g;
}
const edge = (x, q, r) => { const w = WIDE(q); x.beginPath(); if (q.s === 1) x.arc(256, 256, 210 - r, 0, 7); else if (q.s === 4) { for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2, R = (210 - r) * (.84 + .16 * Math.abs(Math.cos(a * 2.5)) ** .7); x[i ? 'lineTo' : 'moveTo'](256 + Math.sin(a) * R, 256 - Math.cos(a) * R); } x.closePath(); } else if (q.s === 5) { for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, R = 226 - r * 1.08; x[i ? 'lineTo' : 'moveTo'](256 + Math.sin(a) * R, 256 - Math.cos(a) * R); } x.closePath(); } else x.roundRect(256 - w / 2 + r, 46 + r, w - r * 2, 420 - r * 2, 26 - r * .4); };
export function paint(c, q) {
  const x = c.getContext('2d'), N = 512; c.width = c.height = N; const ink = INKS[q.c][1], g = glyph(q), y = g.getContext('2d');
  const frame = r => edge(x, q, r); x.fillStyle = ink; frame(0); x.fill(); if (q.m) { x.globalCompositeOperation = 'destination-out'; frame(22); x.fill(); x.globalCompositeOperation = 'source-over'; y.globalCompositeOperation = 'source-in'; y.fillStyle = ink; y.fillRect(0, 0, N, N); x.drawImage(g, 0, 0); } else { x.globalCompositeOperation = 'destination-out'; x.drawImage(g, 0, 0); }
  // 손으로 찍은 듯 군데군데 비고 가장자리가 닳는다
  x.globalCompositeOperation = 'destination-out'; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.globalAlpha = .25 + r() * .6; x.beginPath(); x.arc(r() * N, r() * N, .8 + r() ** 4 * 8, 0, 7); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; return c;
}
// 각인: 파낼 자리를 희게 그린 깊이 그림. 가장자리는 살짝 비스듬한 칼자국이 되게 조금씩 옮겨 겹친다
// m 1 글자를 판다(음각), 0 바탕을 파서 글자가 도드라진다(양각). s 3은 테두리 없이 글자만
const soft = document.createElement('canvas'); function carve(c, q) {
  const N = 512, b = soft, x = b.getContext('2d'), W = WIDE(q); b.width = b.height = c.width = c.height = N; const g = glyph(q); if (q.m || q.s === 3) { x.drawImage(g, 0, 0); if (q.s !== 3) { edge(x, q, 9); x.lineWidth = 15; x.strokeStyle = '#000'; x.stroke(); } } else { edge(x, q, 0); x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'destination-out'; x.drawImage(g, 0, 0); x.globalCompositeOperation = 'source-over'; }
  x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'source-over';
  const y = c.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.fillStyle = '#000'; y.fillRect(0, 0, N, N); y.globalCompositeOperation = 'lighter'; y.globalAlpha = 1 / 16; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 5 * Math.sqrt((i + .5) / 16); y.drawImage(b, Math.cos(a) * r, Math.sin(a) * r); } y.globalAlpha = 1; y.globalCompositeOperation = 'source-over'; return c;
}
// 판판한 면 위에서 시선을 따라 파인 속까지 짚어 들어가, 기울여 보면 벽과 바닥이 따로 보인다
function groove(tex, foot, u) {
  const t = new THREE.MeshStandardMaterial({ transparent: true, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2, side: 2 });
  t.onBeforeCompile = s => {
    Object.assign(s.uniforms, { hm: { value: tex }, gr: { value: foot.map }, clay: { value: foot.color }, dp: u.depth, ink: u.ink, io: u.fill, sz: u.size });
    s.vertexShader = 'varying vec3 vP, vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vE = ( inverse( modelViewMatrix ) * vec4( 0., 0., 0., 1. ) ).xyz;');
    s.fragmentShader = `varying vec3 vP, vE; uniform mat3 normalMatrix; uniform sampler2D hm, gr; uniform vec3 clay, ink; uniform float dp, io, sz; vec3 gN; float hh( vec2 p ) { return textureLod( hm, p, 0. ).r; }\n` + s.fragmentShader.replace('#include <map_fragment>', `
vec2 p0 = vP.xz + .5; vec3 d = normalize( vP - vE ); vec2 st = d.xz / max( abs( d.y ), .22 ) * dp; float h0 = hh( p0 ), z = 0., pz = 0., ph = h0; vec2 q = p0;
for ( int i = 1; i <= 28; i ++ ) { float k = float( i ) / 28.; vec2 r = p0 + st * k; float h = hh( r ); if ( h <= k ) { float a = ph - pz, b = k - h; z = mix( pz, k, a / max( a + b, 1e-4 ) ); q = p0 + st * z; break; } pz = ph = k; ph = h; z = k; q = r; }
float e = 1.6 / 512.; gN = normalize( vec3( ( hh( q + vec2( e, 0. ) ) - hh( q - vec2( e, 0. ) ) ) / ( 2. * e ) * dp, -1., ( hh( q + vec2( 0., e ) ) - hh( q - vec2( 0., e ) ) ) / ( 2. * e ) * dp ) );
float near = textureLod( hm, q, 4.5 ).r, shut = clamp( z - near * .55, 0., 1. ); vec3 grain = texture2D( gr, ( q - .5 ) * sz / 2.2 ).rgb; float floorK = smoothstep( .55, .95, hh( q ) );
vec3 body = clay * mix( vec3( 1. ), grain, .9 ) * .95; body = mix( body, ink * ( .8 + .2 * grain ), io * floorK ); diffuseColor.rgb = body * ( 1. - .5 * shut ) * ( 1. - .16 * z ); diffuseColor.a = smoothstep( .05, .2, h0 );`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normalMatrix * gN );');
  }; return t;
}
export function stamp(foot) {
  const c = document.createElement('canvas'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const c2 = document.createElement('canvas'); c2.width = c2.height = 512; const deep = new THREE.CanvasTexture(c2), u = { depth: { value: .2 }, ink: { value: new THREE.Color() }, fill: { value: 0 }, size: { value: 4 } }, flat = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, side: 2 }), cut = groove(deep, foot, u), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), flat); let sig = ''; m.receiveShadow = true; m.visible = false;
  // part: 잔. 굽 안쪽 바닥에 딱 들어갈 만큼만 키운다
  m.userData.fit = (q, part) => { const r = Math.max(.3, Math.min(part.f.r, part.P[0][0] - .02) - .34), fit = q.s === 1 || q.s === 4 ? 512 / 420 : q.s === 5 ? 512 / 452 : q.s === 3 ? 512 / 470 : 512 / Math.hypot(q.s === 2 ? 250 : 420, 420), z = r * 2 * fit * q.z; m.scale.set(z, 1, z); m.position.y = part.f.h - .02; u.size.value = z; };
  m.userData.set = (q, part) => { m.visible = !!q; if (!q) return; m.userData.fit(q, part); m.material = q.e ? cut : flat; if (q.e) { u.depth.value = .05 + q.p * .27; u.ink.value.set(INKS[q.c][1]); u.fill.value = q.c === 'n' ? 0 : .92; } const now = JSON.stringify({ ...q, z: 0, p: 0 }); if (now === sig) return; sig = now; const go = () => { if (sig !== now) return; if (q.e) { carve(c2, q); deep.needsUpdate = true; } else { paint(c, q); map.needsUpdate = true; } }; go(); if (!q.w && !document.fonts.check(`700 40px "Gowun Batang"`, q.t)) document.fonts.load('700 40px "Gowun Batang"', q.t).then(go).catch(() => {}); };
  // 바닥을 짚은 자리를 그림 칸의 좌표(-100~100)로 바꾼다
  m.userData.spot = (uv, q) => { const [k, f] = PEN(q), x = (uv.x * 512 - 256) / k, y = (uv.y * 512 - 256) / f; return Math.abs(x) > 100 || Math.abs(y) > 100 || (q.s % 2 || q.s === 4) && Math.hypot(uv.x - .5, uv.y - .5) > .45 ? null : [Math.round(x), Math.round(y)]; }; return m;
}
