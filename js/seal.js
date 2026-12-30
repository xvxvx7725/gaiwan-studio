// 낙관: 잔 바닥에 찍는 나만의 도장. 글자 네 자까지 쓰거나 직접 그린다.
// { t: 글자, d: 그린 획, w: 0 글자 1 그림, s: 모양, m: 0 바탕이 붉게 1 글자가 붉게, c: 색, z: 크기 }
import * as THREE from 'three';
export const SHAPES = ['네모', '동그라미', '길쭉한 네모'], INKS = { r: ['붉은 인주', '#b3301d'], f: ['철화', '#4a2a1c'], c: ['코발트', '#17307f'], n: ['새기기만', '#8d7c68'] };
const KEY = 'gaiwan-seal-v1', FONT = '"Gowun Batang", "Batang", serif', num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
// 남이 올린 자료도 이 검사를 거친다
export function tidy(q) {
  if (!q || typeof q !== 'object') return null; const o = { t: [...String(q.t || '').replace(/\s/g, '')].slice(0, 4).join(''), d: (Array.isArray(q.d) ? q.d : []).slice(0, 24).filter(a => Array.isArray(a) && a.length > 2).map(a => a.slice(0, 401).map((v, i) => i ? num(v, -100, 100, 0) | 0 : v ? 1 : 0)), w: q.w ? 1 : 0, s: num(q.s, 0, 2, 0) | 0, m: q.m ? 1 : 0, c: Object.hasOwn(INKS, q.c) ? q.c : 'r', z: num(q.z, .4, 1, .75) }; return (o.w ? o.d.length : o.t) ? o : null;
}
export const mine = () => { try { return tidy(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }, remember = q => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch {} };
// 네모 512칸 그림. 옛 도장처럼 오른쪽 위에서 아래로 읽는다
export function paint(c, q) {
  const x = c.getContext('2d'), N = 512; c.width = c.height = N; const ink = INKS[q.c][1], w = q.s === 2 ? 250 : 420, h = 420, X = (N - w) / 2, Y = (N - h) / 2, g = document.createElement('canvas'); g.width = g.height = N; const y = g.getContext('2d'); y.fillStyle = y.strokeStyle = '#000';
  if (q.w) { y.lineCap = y.lineJoin = 'round'; y.lineWidth = 26; const k = w / 2 * .78 / 100, f = h / 2 * .78 / 100; for (const a of q.d) { y.beginPath(); for (let i = 1; i < a.length; i += 2) y[i > 1 ? 'lineTo' : 'moveTo'](256 + a[i] * k, 256 - a[i + 1] * f); if (a.length < 4) y.lineTo(256 + a[1] * k + .1, 256 - a[2] * f); a[0] ? y.fill() : y.stroke(); } }
  else { const s = [...q.t], n = s.length, pad = q.s === 1 ? 74 : 40, iw = w - pad * 2, ih = h - pad * 2, col = q.s === 2 || n < 3 ? [s] : [s.slice(0, 2), s.slice(2)], cw = iw / col.length; y.textAlign = 'center'; y.textBaseline = 'middle'; col.forEach((l, i) => l.forEach((ch, j) => { const ch1 = ih / l.length; y.save(); y.translate(X + pad + iw - cw * (i + .5), Y + pad + ch1 * (j + .5)); y.scale(cw / 100, ch1 / 100); y.font = `700 104px ${FONT}`; y.lineWidth = 5; y.fillText(ch, 0, 5); y.strokeText(ch, 0, 5); y.restore(); })); }
  const frame = r => { x.beginPath(); if (q.s === 1) x.arc(256, 256, 210 - r, 0, 7); else x.roundRect(X + r, Y + r, w - r * 2, h - r * 2, 26 - r * .4); }; x.fillStyle = ink; frame(0); x.fill(); if (q.m) { x.globalCompositeOperation = 'destination-out'; frame(22); x.fill(); x.globalCompositeOperation = 'source-over'; y.globalCompositeOperation = 'source-in'; y.fillStyle = ink; y.fillRect(0, 0, N, N); x.drawImage(g, 0, 0); } else { x.globalCompositeOperation = 'destination-out'; x.drawImage(g, 0, 0); }
  // 손으로 찍은 듯 군데군데 비고 가장자리가 닳는다
  x.globalCompositeOperation = 'destination-out'; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.globalAlpha = .25 + r() * .6; x.beginPath(); x.arc(r() * N, r() * N, .8 + r() ** 4 * 8, 0, 7); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; return c;
}
export function stamp() {
  const c = document.createElement('canvas'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, side: 2 })); let sig = ''; m.receiveShadow = true; m.visible = false;
  // part: 잔. 굽 안쪽 바닥에 딱 들어갈 만큼만 키운다
  m.userData.set = (q, part) => { m.visible = !!q; if (!q) return; const r = Math.max(.3, Math.min(part.f.r, part.P[0][0] - .02) - .34), fit = q.s === 1 ? 512 / 420 : 512 / Math.hypot(q.s === 2 ? 250 : 420, 420); m.scale.set(r * 2 * fit * q.z, 1, r * 2 * fit * q.z); m.position.y = part.f.h - .02; const now = JSON.stringify(q); if (now === sig) return; sig = now; const go = () => { if (sig === now) { paint(c, q); map.needsUpdate = true; } }; go(); if (!q.w && !document.fonts.check(`700 40px "Gowun Batang"`, q.t)) document.fonts.load('700 40px "Gowun Batang"', q.t).then(go).catch(() => {}); }; return m;
}
