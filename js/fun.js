// 오늘의 과제, 도전 뽑기, 도공 칭호, 업적. 이 브라우저에만 남는다. 하지 않아도 아무 손해가 없다.
import { MOTIFS } from './paint.js';
const KEY = 'gaiwan-fun-v1', pic = G => new Set(G.str.filter(s => s.m === 'f').map(s => s.i)).size;
// [글, 확인]. r은 품평 결과
const TASKS = [
  ['물을 120ml보다 적게 담는 작은 개완', (G, r) => r.ml <= 120], ['물을 160ml 넘게 담는 넉넉한 개완', (G, r) => r.ml >= 160], ['손잡이나 장식을 붙인 개완', G => G.add.length > 0], ['무늬 세 가지로 꾸민 개완', G => pic(G) >= 3], ['바닥에 낙관을 찍은 개완', G => !!G.seal], ['자사토로 빚은 개완', G => G.clay.type === 'zisha'], ['석기토로 빚은 개완', G => G.clay.type === 'stone'], ['환원불로 구운 개완', G => G.fire.R >= .62], ['산화불로 구운 개완', G => G.fire.R <= .3], ['품평 90점이 넘는 개완', (G, r) => r.total >= 90], ['좌우 대칭으로 그린 개완', G => G.str.some(s => s.y != null)], ['띠를 두른 개완', G => G.str.some(s => s.m === 'r')], ['다른 유약을 덧바른 개완', G => G.str.some(s => s.L === 3)], ['칼로 무늬를 새긴 개완', G => G.str.some(s => s.L === 1)], ['내 색으로 유약을 만든 개완', G => !G.gl.none && !!G.gl.hx], ['유약 없이 구운 개완', G => !!G.gl.none], ['그림 없이 유약 빛깔만 살린 개완', G => !G.str.length && !G.gl.none]
];
const CLASH = [[0, 1], [7, 8], [5, 6], [14, 15], [3, 16], [10, 16], [11, 16], [12, 16], [13, 16], [15, 16], [12, 15]];
// 칭호: [이름, 빚은 개완, 그 가운데 품평 90점을 넘긴 개완]. 한 번 오른 칭호는 내려가지 않는다
const TITLES = [['견습 도공', 0, 0], ['도공', 3, 0], ['솜씨 좋은 도공', 8, 1], ['사기장', 15, 4], ['명장', 30, 10], ['거장', 50, 25]], OLD = [0, 3, 8, 15, 30], oldRank = n => OLD.filter(q => n >= q).length - 1, FINE = 90;
// 업적: [열쇠, 갈래, 이름, 할 일, 지금까지, [단계마다 채울 수], 숨김]. 단계가 셋이면 동·은·금 메달
const ACH = [
  ['first', 0, '첫 가마', () => '첫 개완 굽기', s => s.made, [1]],
  ['many', 0, '쌓이는 그릇', n => `개완 ${n}점 굽기`, s => s.made, [10, 30, 60]],
  ['nice', 0, '빼어난 솜씨', () => '품평 90점 넘기기', s => s.best >= FINE, [1]],
  ['fine', 0, '한결같은 손', n => `90점 넘는 개완 ${n}점 굽기`, s => s.fine, [3, 10, 25]],
  ['full', 0, '흠잡을 데 없는 한 벌', () => '품평 100점 받기', s => s.best >= 100, [1]],
  ['clays', 1, '흙을 아는 사람', () => '서로 다른 흙 세 가지로 굽기', s => s.clays.length, [3]],
  ['clay90', 1, '흙마다 빼어나게', () => '서로 다른 흙 세 가지로 90점 넘기기', s => s.clay90.length, [3]],
  ['glazes', 1, '빛깔 모으기', n => `서로 다른 유약 빛깔 ${n}가지 굽기`, s => s.glazes.length, [3, 6, 9]],
  ['over3', 1, '겹친 빛깔', () => '다른 유약을 덧발라 굽기', s => s.over3, [1]],
  ['fires', 1, '불을 다루는 사람', () => '산화불과 환원불로 모두 굽기', s => s.fires.length, [2]],
  ['fire90', 1, '두 불의 주인', () => '산화불과 환원불로 모두 90점 넘기기', s => s.fire90.length, [2]],
  ['crack', 1, '얼음꽃', () => '유약에 잔금이 피어난 개완 굽기', s => s.crack, [1], 1],
  ['sag', 1, '불이 빚은 모양', () => '센 불에 주저앉은 개완 만나기', s => s.sag, [1], 1],
  ['motifs', 2, '무늬 수집가', n => `서로 다른 무늬 ${n}가지 그리기`, s => s.motifs.length, [10, 25, 50]],
  ['kinds', 2, '꽃에서 풍경까지', () => '무늬 갈래 여섯 가지 모두 그리기', s => new Set(s.motifs.map(i => MOTIFS[i]?.[3]).filter(k => k && k !== 'm')).size, [6]],
  ['season', 2, '제철 무늬', () => '계절 무늬를 그린 개완 굽기', s => s.season, [1]],
  ['cut', 2, '칼끝의 무늬', () => '칼로 무늬를 새긴 개완 굽기', s => s.cut, [1]],
  ['gold', 2, '금빛 한 획', () => '유약 위에 금이나 은으로 그리기', s => s.gold, [1]],
  ['adds', 2, '붙이는 재미', n => `서로 다른 장식 ${n}가지 붙이기`, s => s.adds.length, [3]],
  ['seal', 2, '내 이름을 남기다', () => '바닥에 낙관을 찍은 개완 굽기', s => s.seal, [1]],
  ['carve', 2, '굽에 새긴 이름', () => '바닥에 이름을 칼로 새긴 개완 굽기', s => s.carve, [1]],
  ['teas', 3, '차를 아는 사람', n => `서로 다른 차 ${n}가지 우리기`, s => s.teas, [3, 10, 30]],
  ['steep', 3, '다섯 번째 잔', () => '같은 찻잎을 다섯 번 우리기', s => s.steep, [5]],
  ['taste', 3, '꼭 맞는 한 잔', () => '물 온도와 시간을 잘 맞춰 우리기', s => s.taste, [1]],
  ['show', 4, '전시장의 이웃', n => `전시장에 개완 ${n}점 올리기`, s => s.show, [1, 5, 10]],
  ['likes', 4, '사랑받는 그릇', n => `추천 ${n}개 받기`, s => s.likes, [1, 10, 50]],
  ['award', 4, '상을 받다', () => '전시장에서 상 받기', s => s.award, [1]],
  ['week', 4, '이번 주의 주인공', () => '이번 주의 개완에 뽑히기', s => s.week, [1]],
  ['days', 5, '꾸준한 손', n => `오늘의 과제 ${n}번 해내기`, s => s.days.length, [3, 10, 30]],
  ['dare', 5, '도전하는 도공', n => `뽑은 도전 ${n}번 해내기`, s => s.dares, [1, 5, 10]]
], GROUPS = ['솜씨', '흙과 유약과 불', '무늬와 새김', '찻자리', '전시장', '꾸준함'], MEDAL = ['동메달', '은메달', '금메달'];
// 꾸미기 보상. [열쇠, 이름, 여는 업적(뒤의 숫자는 단계) 또는 @칭호 순서, 업적 줄에 적는 이름]. 흙과 무늬와 유약은 잠그지 않는다
export const LOOKS = {
  tag: ['명판', [['', '황동'], ['bronze', '동', 'many', '동 명판'], ['silver', '은', 'fine', '은 명판'], ['gold', '금', '@4', '금 명판'], ['lacquer', '옻칠', 'motifs', '옻칠 명판']]],
  wall: ['배경', [['', '볕 드는 벽'], ['hanji', '한지 창호'], ['brick', '벽돌 벽'], ['indigo', '쪽빛 벽'], ['ink', '먹빛 벽'], ['bamboo', '대숲'], ['scroll', '수묵 산수'], ['night', '달밤']]],
  wood: ['선반 재질', [['', '호두나무'], ['oak', '참나무', 'glazes', '참나무 선반'], ['ebony', '먹감나무', 'fire90', '먹감나무 선반'], ['red', '붉은 칠', 'days', '붉은 칠 선반'], ['white', '백자', 'first', '백자 선반'], ['celadon', '청자', 'over3', '청자 선반'], ['stone', '돌', 'taste', '돌 선반'], ['iron', '무쇠', 'adds', '무쇠 선반'], ['brass', '황동', 'many1', '황동 선반'], ['nacre', '자개', 'full', '자개 선반']]],
  lamp: ['불빛', [['', '등불'], ['moon', '달빛', 'show', '달빛 조명'], ['candle', '촛불', 'steep', '촛불 조명']]],
  seat: ['좌대', [['', '둥근 나무'], ['petal', '꽃잎 나무', 'kinds', '꽃잎 나무 좌대'], ['stone', '돌', 'clay90', '돌 좌대'], ['jade', '옥', 'likes1', '옥 좌대']]]
}, FRAMES = { 4: ['seal', '매화꽃 낙관 틀'], 5: ['carve', '여덟모 낙관 틀'] };
// 칭호 앞에 다는 별호
const EPI = { nice: n => `솜씨가 빼어난 ${n}`, clays: n => `흙을 아는 ${n}`, glazes1: n => `빛깔을 모으는 ${n}`, fires: n => `불을 읽는 ${n}`, crack: n => `얼음꽃을 피운 ${n}`, motifs1: n => `꽃을 그리는 ${n}`, season: n => `제철을 담는 ${n}`, cut: n => `칼끝이 고운 ${n}`, gold: n => `금빛을 입히는 ${n}`, teas: n => `차를 즐기는 ${n}`, show1: n => `이웃과 나누는 ${n}`, days1: n => `꾸준한 ${n}` };
const GIFT = Object.fromEntries([...Object.values(LOOKS).flatMap(q => q[1].filter(o => o[2]).map(o => [o[2], o[3]])), ...Object.values(FRAMES), ...Object.keys(EPI).map(k => [k, '새 별호'])]);
// 다른 사람에게 보이는 칭호. 저장소가 올린 작품 수와 90점 넘는 작품 수로 확인한다(gaiwan-cards.sql의 proven과 같은 숫자)
const PROOF = [[0, 0], [1, 0], [2, 0], [3, 1], [5, 3], [8, 5]]; export const level = () => load().rank, isLook = (k, v) => !!LOOKS[k]?.[1].some(o => o[0] === v), isRank = n => Number.isInteger(n) && !!TITLES[n], styled = (n, k) => Object.hasOwn(EPI, k) ? EPI[k](TITLES[n][0]) : TITLES[n][0];
export const shownAs = web => { const g = web.filter(q => q.score >= FINE).length, n = Math.min(load().rank, PROOF.findLastIndex(q => web.length >= q[0] && g >= q[1])); return { rank: n, next: n < load().rank ? [TITLES[n + 1][0], ...PROOF[n + 1]] : null }; };
const has = id => !id || (id[0] === '@' ? load().rank >= +id.slice(1) : load().got.includes(id)), achOf = id => ACH.find(a => a[5].some((_, i) => a[0] + (i || '') === id));
export const canLook = (k, v) => { const o = LOOKS[k]?.[1].find(q => q[0] === v); return !!o && has(o[2]); }, canFrame = s => has(FRAMES[s]?.[0]);
// 잠긴 것을 눌렀을 때 알려 줄 말
export const lockedBy = id => id[0] === '@' ? `칭호 ‘${TITLES[+id.slice(1)][0]}’에 오르면 쓸 수 있어요` : (a => a[5].length > 1 ? `업적 ‘${a[2]}’ ${MEDAL[a[0] === id ? 0 : +id.slice(a[0].length)]}을 받으면 쓸 수 있어요` : `업적 ‘${a[2]}’ 달성 후에 쓸 수 있어요`)(achOf(id));
export const epithets = () => Object.keys(EPI).filter(has), bare = k => EPI[k]('').trim(), called = k => { const n = TITLES[load().rank][0]; return EPI[k] && has(k) ? EPI[k](n) : n; };
// 새로 이룬 것 가운데 아직 축하하지 않은 것. 가장 큰 것이 앞에 온다
let fresh = []; export const news = () => { const a = fresh.sort((p, q) => q.w - p.w); fresh = []; return a; };
const zero = () => ({ made: 0, best: 0, fine: 0, good: [], rank: -1, old: 0, clays: [], clay90: [], fires: [], fire90: [], glazes: [], motifs: [], adds: [], over3: 0, crack: 0, sag: 0, cut: 0, gold: 0, carve: 0, teas: 0, steep: 0, taste: 0, show: 0, likes: 0, award: 0, week: 0, seal: 0, season: 0, days: [], dares: 0, dare: null, seen: [], got: [] }); let mem = null;
function load() { if (mem) return mem; mem = zero(); try { const q = JSON.parse(localStorage.getItem(KEY)); if (q && typeof q === 'object') for (const k in mem) if (Array.isArray(mem[k]) ? Array.isArray(q[k]) : k === 'dare' ? Array.isArray(q.dare) && q.dare.every(i => TASKS[i]) : Number.isFinite(q[k])) mem[k] = q[k]; } catch {}
  // 예전에는 빚은 수로만 칭호를 주었다. 그때 얻은 칭호는 지킨다. old: 1이면 선반의 작품까지 세어 본 뒤다
  if (mem.rank < 0) { mem.rank = oldRank(mem.made); if (!mem.made) mem.old = 1; } try { mem.teas = Math.max(mem.teas, new Set(JSON.parse(localStorage.getItem('gaiwan-teas-v1')) || []).size); } catch {} return mem; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const pick = () => { let h = 7; for (const c of day()) h = (h * 31 + c.charCodeAt(0)) % 99991; return h % TASKS.length; };
export const today = () => ({ text: TASKS[pick()][0], done: load().days.includes(day()) }), dare = () => load().dare && load().dare.map(i => TASKS[i][0]).join(', '), titleOf = n => TITLES[oldRank(n)][0], made = () => load().made;
// 지금 칭호와 다음 칭호까지 남은 길
export function rank() { const s = load(), t = TITLES[s.rank + 1]; return { n: TITLES[s.rank][0], next: t && { n: t[0], goals: [['빚은 개완', s.made, t[1]], ['90점 넘는 개완', s.fine, t[2]]].filter(q => q[2]) } }; }
const lvOf = (s, k, goal) => goal.filter((_, i) => s.got.includes(k + (i || ''))).length;
// 갈래마다 묶은 업적. lv: 이룬 단계, at / of: 다음 단계까지. 숨은 업적은 이루기 전에 이름을 가린다
export function medals() { const s = load(), all = ACH.map(([k, c, n, say, now, goal, hid]) => { const lv = lvOf(s, k, goal), of = goal[Math.min(lv, goal.length - 1)], dark = hid && !lv; return { k, c, hid: dark, g: dark || lv === goal.length ? '' : GIFT[k + (lv || '')] || '', n: dark ? '???' : n, s: dark ? '우연히 만나게 되는 업적' : say(of), lv, max: goal.length, done: lv === goal.length, at: Math.min(of, +now(s) || 0), of }; }); return { on: all.filter(q => q.lv).length, all: all.length, groups: GROUPS.map((n, c) => ({ n, list: all.filter(q => q.c === c) })) }; }
// 새로 이룬 업적과 칭호를 적고 알릴 글을 돌려준다
function award(s) {
  const out = [], was = s.rank; s.rank = Math.max(s.rank, TITLES.filter(q => s.made >= q[1] && s.fine >= q[2]).length - 1); if (s.rank > was) { fresh.push({ n: TITLES[s.rank][0], t: '새 칭호', c: 0, lv: 3, g: GIFT['@' + s.rank] || '', w: 9 }); } if (s.rank > was) out.push(`이제 ‘${TITLES[s.rank][0]}’이에요`);
  for (const [k, c, n, , now, goal] of ACH) { const g0 = []; let top = -1; goal.forEach((g, i) => { const id = k + (i || ''); if (!s.got.includes(id) && +now(s) >= g) { s.got.push(id); top = i; if (GIFT[id]) g0.push(GIFT[id]); } }); if (top >= 0) { const lv = goal.length > 1 ? top + 1 : 3; fresh.push({ n, t: goal.length > 1 ? MEDAL[top] : '새 업적', c, lv, g: g0.at(-1) || '', w: lv }); } if (top >= 0) out.push(goal.length > 1 ? `업적 ‘${n}’ ${MEDAL[top]}` : `업적 ‘${n}’`); } save(); return out;
}
// 가장 가까이 다가선 업적 하나. 남이 정해 주는 것은 권하지 않는다
export function near() { const a = medals().groups.flatMap(q => q.list).filter(q => !q.done && !q.hid && q.k !== 'award' && q.k !== 'week' && q.k !== 'likes'); return a.sort((p, q) => q.at / q.of - p.at / p.of)[0]; }
const put = (a, v) => { if (v != null && !a.includes(v)) a.push(v); };
function deco(s, G) { if (G.seal) s[G.seal.e ? 'carve' : 'seal'] = 1; for (const a of G.add) put(s.adds, a.t); for (const q of G.str) if (!q.e) { if (q.m === 'f') put(s.motifs, q.i); if (q.L === 1) s.cut = 1; if (q.L === 3) s.over3 = 1; if (q.L === 2 && (q.c === 'g' || q.c === 's')) s.gold = 1; } if (G.str.some(q => !q.e && q.m === 'f' && MOTIFS[q.i]?.[2])) s.season = 1; }
// 구운 뒤에 더한 금은 그림과 낙관. 완성 화면으로 돌아올 때마다 본다
export const adorned = G => { const s = load(); deco(s, G); return award(s); };
// 내 선반을 볼 때. 기록을 시작하기 전에 만든 작품도 세어 준다. all: 전시장까지 다 불러왔는지
export function look(mine, all) {
  const s = load(), web = mine.filter(q => q.web), up = (k, v) => { s[k] = Math.max(s[k], v); }; up('made', mine.length); up('fine', mine.filter(q => q.score >= FINE).length); up('best', Math.max(0, ...mine.map(q => q.score || 0))); up('show', web.length); up('likes', web.reduce((a, q) => a + q.likes, 0)); if (web.some(q => q.award)) s.award = 1;
  if (!s.old) { s.rank = Math.max(s.rank, oldRank(s.made)); if (all) s.old = 1; } return award(s);
}
export const starred = () => { const s = load(); if (s.week) return []; s.week = 1; return award(s); };
// 차 한 번 우릴 때. n: 몇 번째 물, ok: 온도와 시간이 맞았는지
export const brewed = (teas, n, ok) => { const s = load(); s.teas = Math.max(s.teas, teas); s.steep = Math.max(s.steep, n); if (ok) s.taste = 1; return award(s); };
export function draw() { const s = load(), was = String(s.dare); for (let i = 0; i < 40; i++) { const a = Math.random() * TASKS.length | 0, b = Math.random() * TASKS.length | 0, q = [Math.min(a, b), Math.max(a, b)]; if (a === b || String(q) === was || CLASH.some(c => String(c) === String(q))) continue; s.dare = q; break; } save(); return dare(); }
export const drop = () => { load().dare = null; save(); };
// 가마를 열 때마다 한 번. 새로 이룬 것의 이름들을 돌려준다
export function fired(G, r) {
  const s = load(), out = [], good = r.total >= FINE; let h = 5381; for (const c of JSON.stringify([G.parts, G.str, G.add])) h = (h * 33 + c.charCodeAt(0)) % 4294967291; if (!s.seen.includes(h)) { s.seen = [...s.seen, h].slice(-60); s.made++; } if (good && !s.good.includes(h)) { s.good = [...s.good, h].slice(-60); s.fine++; } s.best = Math.max(s.best, r.total); put(s.clays, G.clay.type); if (good) put(s.clay90, G.clay.type); const f = G.fire.R >= .62 ? 'r' : G.fire.R <= .3 ? 'o' : ''; if (f) { put(s.fires, f); if (good) put(s.fire90, f); }
  if (!G.gl.none) put(s.glazes, r.name); if (r.crack > .3) s.crack = 1; if (r.cats.at(-1).items.find(q => q.n === '주저앉음').s < .5) s.sag = 1; deco(s, G);
 
  if (!s.days.includes(day()) && TASKS[pick()][1](G, r)) { s.days = [...s.days, day()].slice(-400); out.push('오늘의 과제를 해냈어요'); } if (s.dare && s.dare.every(i => TASKS[i][1](G, r))) { s.dare = null; s.dares++; out.push('뽑은 도전을 해냈어요'); }
  return [...out, ...award(s)];
}
