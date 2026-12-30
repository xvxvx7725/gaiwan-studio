// 오늘의 과제, 도전 뽑기, 도공 칭호, 업적. 이 브라우저에만 남는다. 하지 않아도 아무 손해가 없다.
import { MOTIFS } from './paint.js';
const KEY = 'gaiwan-fun-v1', pic = G => new Set(G.str.filter(s => s.m === 'f').map(s => s.i)).size;
// [글, 확인]. r은 품평 결과
const TASKS = [
  ['물을 120ml보다 적게 담는 작은 개완', (G, r) => r.ml <= 120], ['물을 160ml 넘게 담는 넉넉한 개완', (G, r) => r.ml >= 160], ['손잡이나 장식을 붙인 개완', G => G.add.length > 0], ['무늬 세 가지로 꾸민 개완', G => pic(G) >= 3], ['바닥에 낙관을 찍은 개완', G => !!G.seal], ['자사토로 빚은 개완', G => G.clay.type === 'zisha'], ['석기토로 빚은 개완', G => G.clay.type === 'stone'], ['환원불로 구운 개완', G => G.fire.R >= .62], ['산화불로 구운 개완', G => G.fire.R <= .3], ['품평 90점이 넘는 개완', (G, r) => r.total >= 90], ['좌우 대칭으로 그린 개완', G => G.str.some(s => s.y != null)], ['띠를 두른 개완', G => G.str.some(s => s.m === 'r')], ['다른 유약을 덧바른 개완', G => G.str.some(s => s.L === 3)], ['칼로 무늬를 새긴 개완', G => G.str.some(s => s.L === 1)], ['내 색으로 유약을 만든 개완', G => !G.gl.none && !!G.gl.hx], ['유약 없이 구운 개완', G => !!G.gl.none], ['그림 없이 유약 빛깔만 살린 개완', G => !G.str.length && !G.gl.none]
];
const CLASH = [[0, 1], [7, 8], [5, 6], [14, 15], [3, 16], [10, 16], [11, 16], [12, 16], [13, 16], [15, 16], [12, 15]], TITLES = [[0, '견습 도공'], [3, '도공'], [8, '솜씨 좋은 도공'], [15, '사기장'], [30, '명장']];
const ACH = [['first', '첫 가마', '첫 개완을 구웠어요', s => s.made >= 1], ['nice', '빼어난 솜씨', '품평 90점을 넘겼어요', s => s.best >= 90], ['full', '흠잡을 데 없는 한 벌', '품평 100점을 받았어요', s => s.best >= 100], ['clays', '흙을 아는 사람', '세 가지 흙으로 모두 구웠어요', s => s.clays.length >= 3], ['fires', '불을 다루는 사람', '산화불과 환원불로 모두 구웠어요', s => s.fires.length >= 2], ['seal', '내 이름을 새기다', '낙관을 찍은 개완을 구웠어요', s => s.seal], ['days', '꾸준한 손', '오늘의 과제를 사흘 해냈어요', s => s.days.length >= 3], ['dare', '도전하는 도공', '뽑은 도전을 해냈어요', s => s.dares >= 1], ['season', '제철 무늬', '계절 무늬를 그린 개완을 구웠어요', s => s.season]];
const zero = () => ({ made: 0, best: 0, clays: [], fires: [], seal: 0, season: 0, days: [], dares: 0, dare: null, seen: [], got: [] }); let mem = null;
function load() { if (mem) return mem; mem = zero(); try { const q = JSON.parse(localStorage.getItem(KEY)); if (q && typeof q === 'object') for (const k in mem) if (Array.isArray(mem[k]) ? Array.isArray(q[k]) : k === 'dare' ? Array.isArray(q.dare) && q.dare.every(i => TASKS[i]) : Number.isFinite(q[k])) mem[k] = q[k]; } catch {} return mem; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const pick = () => { let h = 7; for (const c of day()) h = (h * 31 + c.charCodeAt(0)) % 99991; return h % TASKS.length; };
export const today = () => ({ text: TASKS[pick()][0], done: load().days.includes(day()) }), dare = () => load().dare && load().dare.map(i => TASKS[i][0]).join(', '), titleOf = n => TITLES.filter(q => n >= q[0]).at(-1)[1], next = n => TITLES.find(q => n < q[0]), made = () => load().made, medals = () => ACH.map(([k, n, s]) => ({ n, s, on: load().got.includes(k) }));
export function draw() { const s = load(), was = String(s.dare); for (let i = 0; i < 40; i++) { const a = Math.random() * TASKS.length | 0, b = Math.random() * TASKS.length | 0, q = [Math.min(a, b), Math.max(a, b)]; if (a === b || String(q) === was || CLASH.some(c => String(c) === String(q))) continue; s.dare = q; break; } save(); return dare(); }
export const drop = () => { load().dare = null; save(); };
// 가마를 열 때마다 한 번. 새로 이룬 것의 이름들을 돌려준다
export function fired(G, r) {
  const s = load(), out = [], lv = titleOf(s.made); let h = 5381; for (const c of JSON.stringify([G.parts, G.str, G.add])) h = (h * 33 + c.charCodeAt(0)) % 4294967291; if (!s.seen.includes(h)) { s.seen = [...s.seen, h].slice(-60); s.made++; } s.best = Math.max(s.best, r.total); if (!s.clays.includes(G.clay.type)) s.clays.push(G.clay.type); const f = G.fire.R >= .62 ? 'r' : G.fire.R <= .3 ? 'o' : ''; if (f && !s.fires.includes(f)) s.fires.push(f); if (G.seal) s.seal = 1; if (G.str.some(q => q.m === 'f' && MOTIFS[q.i]?.[2])) s.season = 1;
  if (!s.days.includes(day()) && TASKS[pick()][1](G, r)) { s.days = [...s.days, day()].slice(-400); out.push('오늘의 과제를 해냈어요'); } if (s.dare && s.dare.every(i => TASKS[i][1](G, r))) { s.dare = null; s.dares++; out.push('뽑은 도전을 해냈어요'); }
  if (titleOf(s.made) !== lv) out.push(`이제 ‘${titleOf(s.made)}’이에요`); for (const [k, n, , ok] of ACH) if (!s.got.includes(k) && ok(s)) { s.got.push(k); out.push(`업적 ‘${n}’`); } save(); return out;
}
