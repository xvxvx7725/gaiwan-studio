// 영어, 일본어, 중국어. 게임은 한국어로 그대로 돌고, 화면에 나오는 글자만 그리기 전에 바꾼다.
// 사용자가 적은 이름, 댓글, 소개글은 바꾸지 않는다(translate="no" 이거나 번역표의 {!} 자리).
const KEY = 'gaiwan-lang-v1', ALL = ['ko', 'en', 'ja', 'zh'], HAN = /[가-힣]/, root = document.documentElement;
export let lang = ALL.includes(root.dataset.lang) ? root.dataset.lang : 'ko';
let dict = null, rules = [];
const wide = lang === 'ja' || lang === 'zh'; // 띄어쓰기 없이 잇는 말
export const miss = new Set();
if (lang !== 'ko') try { dict = (await (lang === 'en' ? import('./en.js') : lang === 'ja' ? import('./ja.js') : import('./zh.js'))).default; } catch { lang = 'ko'; }

if (dict) {
  // {} 는 다시 번역할 자리(쉼표로 이은 것까지 받으려면 {*}), {!} 는 사람이 적은 이름 자리. 고정된 글자가 많은 틀부터 맞춰 본다
  for (const [k, to] of Object.entries(dict)) if (k.includes('{')) rules.push({ re: new RegExp('^' + k.split(/(\{[!*#]?\})/).map(s => s === '{#}' ? '([\\d,.]+)' : s === '{}' ? '((?:(?!, )[\\s\\S])*?)' : s === '{!}' || s === '{*}' ? '([\\s\\S]*?)' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '$'), own: [...k.matchAll(/\{([!*#]?)\}/g)].map(m => m[1] === '!'), to, n: k.replace(/\{[!*#]?\}/g, '').length });
  rules.sort((a, b) => b.n - a.n);
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function fill({ to, own }, got) {
  let i = 0, last = ''; const out = to.replace(/\{(\d?)([!^_]?)\}|~s/g, (m, n, f) => { if (m === '~s') return last === '1' ? '' : 's'; const k = n ? n - 1 : i++; last = got[k]; const t = own[k] ? name(got[k]) : go(got[k]); return f === '^' ? cap(t) : f === '_' ? t.toLowerCase() : t; });
  return wide ? out.replace(/([。、，！？：])\s+/g, '$1') : out;
}
const exact = s => Object.hasOwn(dict, s) ? dict[s] : null;
function go(raw) {
  if (!HAN.test(raw)) return raw;
  const [, a, s, z] = raw.match(/^(\s*)([\s\S]*?)(\s*)$/), t = s.replace(/\s+/g, ' '), hit = exact(t); if (hit != null) return a + hit + z;
  for (const r of rules) { const m = t.match(r.re); if (m) return a + fill(r, m.slice(1)) + z; }
  // 문장 여럿이거나 쉼표로 이은 것은 나눠서 바꾼다
  for (const [cut, by] of [[/(?<=[.?!]) /, wide ? '' : ' '], [' / ', ' / '], [', ', wide ? '、' : ', ']]) { const p = t.split(cut); if (p.length > 1) return a + p.map(go).join(lang === 'zh' && by === '、' && !p[0] ? '，' : by) + z; }
  miss.add(t); return raw;
}
const memo = new Map(), done = new Set(); // done: 이름이 남아 한글이 보이는 번역문. 다시 번역하지 않는다
export function tr(s) {
  if (!dict || typeof s !== 'string' || !HAN.test(s) || done.has(s)) return s; let v = memo.get(s); if (v == null) { if (memo.size > 3000) memo.clear(); memo.set(s, v = go(s)); if (v !== s && HAN.test(v)) done.add(v); } return v;
}
// 사람이 지은 이름은 그대로 두고, 게임이 붙여 준 이름만 바꾼다
const GIVEN = ['이름 없는 개완', '이름 없는 공방', '이름 없는 도공', '나의 공방', '내 공방', '손님'], BASE = new Set(['백자토', '덕화 백자토', '석기토', '분청토', '건요 흙', '자사토', '주니', '단니', '건수 자토', '시가라키 흙', '투명유', '무유', '색유', '제람', '진사', '얼룩진 구리유', '녹유', '빙렬', '영청', '상아빛 유약', '청자', '황유', '천목', '철결정유', '짙은 코발트', '모란']);
export function name(s) {
  if (!dict || typeof s !== 'string' || !HAN.test(s)) return s; if (GIVEN.includes(s)) return exact(s) ?? s;
  let m = s.match(/^(.+) 개완$/), t = m && BASE.has(m[1].replace(/^빙렬 /, '')) && tr(m[1]); if (t) return lang === 'ja' ? `${t}の蓋碗` : lang === 'zh' ? `${t}盖碗` : `${t.replace(/ glaze$/, '')} gaiwan`;
  m = s.match(/^(.+)의 공방$/); return m ? fill({ to: dict['{!}의 공방'], own: [true] }, [m[1]]) : s;
}
// 새로 구운 개완에 붙이는 이름. 저장소가 열여섯 자까지만 받는다
export const auto = s => { const t = name(s); return t.length <= 16 ? t : t.replace(/ gaiwan$/, '').slice(0, 16); };
export const own = (e, s) => { e.translate = false; e.textContent = name(s); };
// 캔버스에 쓰는 글꼴. 한국어 글꼴에 없는 한자가 섞이지 않게 한다
export const serif = lang === 'ja' ? '"Zen Old Mincho", "Yu Mincho", "Hiragino Mincho ProN", serif' : lang === 'zh' ? '"Noto Serif SC", "Songti SC", SimSun, serif' : '"Gowun Batang", "Batang", serif';

// ── 화면 ──
if (dict) {
  const ATTR = ['aria-label', 'placeholder', 'title', 'alt'], SKIP = 'script,style,textarea,[translate=no]';
  const text = n => { const v = n.data; if (HAN.test(v) && !n.parentElement?.closest(SKIP)) { const t = tr(v); if (t !== v) n.data = t; } };
  // 제목과 이름표는 번역하지 않는 요소에서도 바꾼다. 이름 자리는 틀이 지켜 준다
  const attrs = e => { for (const a of ATTR) { const v = e.getAttribute(a); if (v && HAN.test(v)) { const t = tr(v); if (t !== v) e.setAttribute(a, t); } } };
  const walk = n => { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; attrs(n); for (const e of n.querySelectorAll('[aria-label],[placeholder],[title],[alt]')) attrs(e); const w = document.createTreeWalker(n, 4); while (w.nextNode()) text(w.currentNode); };
  document.title = tr(document.title); walk(document.body);
  new MutationObserver(list => { for (const m of list) if (m.type === 'attributes') attrs(m.target); else if (m.type === 'characterData') text(m.target); else m.addedNodes.forEach(walk); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
// 한국어는 낱말에서 줄을 넘기되, 붙여 읽는 말은 떼어 놓지 않는다: '빈 곳', '할 수 있어요', '보여 주세요'
if (!dict) {
  const END = '(?:은|는|이|가|을|를|도|만|에|로|의|씩|마다|까지|부터|에서|으로|예요|이에요|이나|과|와)?(?=[\\s.,!?)’]|$)';
  const NEAR = [/(?<=(?:^|[\s(‘])(?:그|이|저|한|두|세|네|첫|빈|새|온|더|덜|안|못|잘|꼭|꾹|톡|막|갓|몇|각|옛|맨|약)) (?=[가-힣])/g,
    new RegExp('(?<=[가-힣\\d]) (?=(?:수|것|거|곳|때|줄|뿐|만큼|적|듯|채|데|쪽|번|번째|가지|개|점|장|초|분|획|군데|동안|뒤|전)' + END + ')', 'g'),
    /(?<=[가-힣](?:아|어|여|워|와|려|켜|춰|러|려|해|고|지|려고)|[가-힣]{2}[가져써내대]) (?=(?:주|보|두|있|없|않|싶|드려|드리|버리|버려|못|놓|말)[가-힣]{0,4}(?=[\s.,!?)]|$))/g, new RegExp('(?<=[은는운른린큰긴인]) (?=(?:불|흙|물|금|실|잔|차|굽|색|벽|손|힘|빛|붓|칼|맛|향)' + END + ')', 'g'), /(?<=수(?:도|는|가)?) (?=(?:있|없)[가-힣]{0,4})/g];
  const text = n => { const v = n.data; if (!v.includes(' ') || !HAN.test(v) || n.parentElement?.closest('script,style,textarea,[translate=no]')) return; let t = v; for (const r of NEAR) t = t.replace(r, '\u00a0'); if (t !== v) n.data = t; };
  const walk = n => { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; const w = document.createTreeWalker(n, 4); while (w.nextNode()) text(w.currentNode); };
  walk(document.body); new MutationObserver(list => { for (const m of list) m.type === 'characterData' ? text(m.target) : m.addedNodes.forEach(walk); }).observe(document.body, { subtree: true, childList: true, characterData: true });
}
if (lang === 'ko') root.lang = 'ko';
root.classList.remove('wait');
for (const b of document.querySelectorAll('#lang button')) {
  const to = b.lang.slice(0, 2); b.setAttribute('aria-pressed', to === lang);
  b.onclick = () => { if (to === lang) return; try { localStorage.setItem(KEY, to); } catch {} const u = new URL(location.href); u.searchParams.delete('lang'); try { if (localStorage.getItem(KEY) !== to) throw 0; } catch { u.searchParams.set('lang', to); } if (u.href === location.href) location.reload(); else location.replace(u.href); };
}
