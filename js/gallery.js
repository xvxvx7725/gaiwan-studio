// 전시장 데이터. 화면은 모른다.
//   gaiwans/<사람>            { items: [{ id, name, at, score }] }   목록만
//   gaiwans/<사람>/img/<id>   { img }                         사진은 볼 때만 받는다
//   gaiwans/<사람>/body/<id>  { n, s }                      개완 입체(JSON). 길면 <id>.1, <id>.2 … 로 나눈다
//   likes/<사람>            { keys: ["<사람>/<id>", …] }
// 각자 자기 문서만 쓸 수 있고(저장소 규칙), 주인은 모두 정리할 수 있다.
// Claude 밖(공개 주소)에서는 Supabase 함수(gaiwan_*)로 같은 일을 한다. 표는 직접 열 수 없다.
//   내 것인지는 이 브라우저에만 있는 비밀값으로 가린다. KEY_PUB은 공개해도 되는 키다.
// 공용 저장소를 못 쓰는 화면에서는 이 브라우저에만 저장한다.
import * as Guest from './guest.js';
import { isRank } from './fun.js';
const KEY = 'gaiwan-atelier-v1', PER_PERSON = 60, PART = 60000, IMG = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;
export const state = { mode: 'local', write: false, owner: false, uid: null, note: '' };
let db = null, pots = new Map(), likes = new Map(), mem = null, changed = () => {}, queue = Promise.resolve(); const pics = new Map();
const err = m => Object.assign(new Error(m), { say: m });
const say = e => err(e?.say || { quota_exceeded: '전시장이 가득 찼어요', resource_exhausted: '잠시 후 다시 해주세요', invalid_argument: '전시장에 저장할 권한이 없어요', revoked: '전시장 연결이 끊겼어요' }[e?.code] || '저장하지 못했어요. 다시 해주세요');
const inOrder = f => { const p = queue.then(f); queue = p.catch(() => {}); return p.catch(e => { throw say(e); }); };

const load = () => { if (mem) return mem; try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
// 자리가 모자라도 먼저 보관한 작품은 건드리지 않는다. 그때는 새 작품을 이 화면을 닫을 때까지만 둔다
function store(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); mem = null; return true; } catch { mem = a; return false; } }

const WEB = 'https://mgwrxyjeqckairdgjqvu.supabase.co/rest/v1/rpc/gaiwan_', KEY_PUB = 'sb_publishable_BTCJ-62TvgmBAHgrsqB44g_LXT61gWp', ME = 'gaiwan-me-v1', UUID = /^[0-9a-f-]{36}$/, INSTA = /^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]{5,40}\/$/;
let web = null, shows = { admin: false, events: [], rooms: null }, token = '', asked = 0; const WHY = { too_many: '요청이 너무 많았어요. 한 시간 뒤에 다시 해주세요', person_full: `한 사람이 ${PER_PERSON}개까지 전시할 수 있어요`, full: '전시장이 가득 찼어요', too_big: '그림이 너무 많아 올릴 수 없어요', gone: '전시에서 내려간 개완이에요', not_yours: '내가 올린 것만 지울 수 있어요', empty: '댓글을 적어 주세요', nick_link: '별명에는 주소(링크)를 적을 수 없어요', no_link: '댓글에는 주소(링크)를 적을 수 없어요', again: '방금 같은 댓글을 남겼어요', closed: '지금은 접수 기간이 아니에요', no_items: '전시장에 올린 개완이 있어야 열 수 있어요', one_entry: '한 대회에 한 점만 출품할 수 있어요', vote_closed: '지금은 투표 기간이 아니에요', own_vote: '내 작품에는 투표할 수 없어요', vote_net: '이 인터넷 연결에서는 더 투표할 수 없어요', not_admin: '관리자만 할 수 있어요', bad_insta: '인스타그램 게시물이나 릴스 주소를 붙여 넣어 주세요', no_consent: '소개에 동의한 작품만 적을 수 있어요', no_title: '제목을 적어 주세요', bad_time: '날짜 순서를 확인해 주세요', talk_full: '이 개완에는 댓글을 더 달 수 없어요' };
function whoAmI() { if (token) return; try { token = localStorage.getItem(ME) || ''; } catch {} if (/^[0-9a-f]{32}$/.test(token)) return; token = [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem(ME, token); } catch {} }
// 옮기기 코드: 비밀값 32자리를 헷갈리는 글자(I, L, O, U)가 없는 스물여섯 글자로 적고, 잘못 옮겨 적은 것을 가려낼 두 글자를 붙인다
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', sum = t => [...t].reduce((n, c) => (n * 31 + parseInt(c, 16) + 7) % 1021, 5), b32 = (n, len) => { let s = ''; for (let i = 0; i < len; i++) { s = ABC[Number(n % 32n)] + s; n /= 32n; } return s; };
export const code = () => { whoAmI(); return b32(BigInt('0x' + token), 26) + b32(BigInt(sum(token)), 2); }, isMe = t => t === token;
export function readCode(s) { s = String(s).split('#key=').pop().toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if (s.length !== 28 || [...s].some(c => !ABC.includes(c))) return null; const num = q => [...q].reduce((n, c) => n * 32n + BigInt(ABC.indexOf(c)), 0n), t = num(s.slice(0, 26)).toString(16).padStart(32, '0'); return t.length === 32 && num(s.slice(26)) === BigInt(sum(t)) ? t : null; }
// 이 코드로 올린 개완이 몇 점인지 먼저 보고, 괜찮다고 하면 이 기기의 비밀값을 바꾼다. 쓰던 값은 따로 남겨 둔다
export const peek = async t => { const a = await call('list', { token: t }); return (Array.isArray(a) ? a : []).filter(q => q.mine).length; };
export async function adopt(t) { await queue; try { localStorage.setItem(ME + '-old', token); localStorage.setItem(ME, t); } catch { throw err('이 브라우저에는 저장할 수 없어요. 시크릿 창이 아닌지 확인해 주세요'); } token = t; await refresh(); }
// 비밀값은 주소에 남지 않게 본문으로만 보낸다
async function call(f, body, get) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
  try { const r = await fetch(WEB + f + (get ? '?' + new URLSearchParams(body) : ''), { method: get ? 'GET' : 'POST', headers: { apikey: KEY_PUB, ...(!get && { 'content-type': 'application/json' }) }, ...(!get && { body: JSON.stringify(body) }), signal: stop.signal }), s = await r.text(), v = s ? JSON.parse(s) : null; if (!r.ok) throw err(WHY[v?.message] || '저장하지 못했어요. 다시 해주세요'); return v; }
  catch (e) { throw e.say ? e : Object.assign(err('인터넷 연결을 확인하고 다시 해주세요'), { net: 1 }); } finally { clearTimeout(t); }
}
export async function refresh() {
  if (window.claude?.use) return; whoAmI(); const n = ++asked, seen = () => JSON.stringify([web, state, shows]), was = seen();
  try { const [a, e, r] = await Promise.all([call('list', { token }), call('events', { token }).catch(() => null), call('rooms', { token }).catch(() => null)]); if (n !== asked) return; const rooms = Array.isArray(r) ? r.filter(q => UUID.test(q?.id)).map(q => ({ id: q.id, name: String(q.name || '이름 없는 공방').slice(0, 16), lead: String(q.lead || ''), ord: Array.isArray(q.ord) ? q.ord.map(String) : [], items: Array.isArray(q.items) ? q.items.map(String) : [], mine: !!q.mine, hidden: !!q.hidden, rank: isRank(q.rank) ? q.rank : null, epi: String(q.epi || ''), look: q.look && typeof q.look === 'object' ? q.look : {} })) : shows.rooms; shows = { ...shows, rooms }; if (e && Array.isArray(e.events)) shows = { rooms, admin: !!e.admin, events: e.events.map(q => ({ ...q, title: String(q.title || ''), about: String(q.about || ''), entries: Array.isArray(q.entries) ? q.entries : [] })) }; web = (Array.isArray(a) ? a : []).filter(q => UUID.test(q?.id)); sweep(); Object.assign(state, { mode: 'shared', write: true, note: '' }); }
  catch { if (n !== asked) return; Object.assign(state, web ? { note: '새 작품을 불러오지 못했어요' } : { mode: 'local', write: false, note: '공용 전시장에 연결하지 못했어요. 지금 올리면 이 브라우저에만 보관돼요' }); }
  if (seen() !== was) changed(); // 그대로면 다시 그리지 않는다(사진이 깜박인다)
}

export async function init(onChange) {
  if (onChange) changed = onChange; if (!window.claude?.use) { state.mode = 'connecting'; state.note = '전시장에 연결하는 중…'; changed(); return refresh(); }
  state.mode = 'connecting'; state.note = '전시장에 연결하는 중…'; changed();
  const slow = setTimeout(() => { state.note = '전시장 연결이 늦어지고 있어요'; changed(); }, 10000);
  try {
    const [user, d] = await Promise.all([window.claude.use('user'), window.claude.use('db')]);
    if (!d) { clearTimeout(slow); Object.assign(state, { mode: 'local', note: '로그인하면 모두의 개완을 볼 수 있어요' }); return changed(); }
    db = d; const [uid, can, owner] = user ? await Promise.all([user.id(), user.can('data.write'), user.isOwner()]) : [null, false, false];
    Object.assign(state, { uid, owner, write: !!uid && can !== false });
    const lost = () => { clearTimeout(slow); Object.assign(state, { write: false, mode: 'shared', note: '전시장 연결이 끊겼어요. 새로고침해 주세요' }); changed(); };
    db.collection('gaiwans').onSnapshot(s => { pots = new Map(s.docs.map(q => [q.id, q.data()])); state.mode = 'shared'; if (!s.metadata.fromCache) { clearTimeout(slow); state.note = ''; } changed(); }, lost);
    db.collection('likes').onSnapshot(s => { likes = new Map(s.docs.map(q => [q.id, q.data()])); changed(); }, lost);
  } catch { clearTimeout(slow); Object.assign(state, { mode: 'local', note: '공용 전시장에 연결하지 못했어요' }); changed(); }
}

const mark = v => v != null && Number.isFinite(+v) ? Math.min(100, Math.max(0, Math.round(+v))) : null;
export function list() {
  const n = new Map(), mine = new Set(); for (const [who, d] of likes) for (const k of new Set(Array.isArray(d?.keys) ? d.keys : [])) { n.set(k, (n.get(k) || 0) + 1); if (who === state.uid) mine.add(k); }
  const out = load().map(q => ({ ...q, key: 'local/' + q.id, local: true, mine: true, score: mark(q.score), liked: !!q.like, likes: q.like ? 1 : 0 }));
  for (const [who, d] of pots) for (const q of Array.isArray(d?.items) ? d.items : []) { if (!q || typeof q.id !== 'string' || !/^[\w-]{1,40}$/.test(q.id)) continue; const key = who + '/' + q.id; out.push({ key, id: q.id, who, name: String(q.name || '이름 없는 개완').slice(0, 16), at: Number(q.at) || 0, mine: who === state.uid, score: mark(q.score), liked: mine.has(key), likes: n.get(key) || 0 }); }
  for (const q of web || []) out.push({ key: 'web/' + q.id, id: q.id, web: true, name: String(q.name || '이름 없는 개완').slice(0, 16), at: Number(q.at) || 0, mine: !!q.mine, award: String(q.award || '').slice(0, 12), house: !!q.house, pick: !!q.pick, awardOf: String(q.awardOf || '').slice(0, 24), sns: q.sns ?? null, feat: INSTA.test(q.feat || '') ? q.feat : '', featAt: Number(q.featAt) || 0, hidden: !!q.hidden, maker: String(q.maker || '').slice(0, 12), rank: isRank(q.rank) ? q.rank : null, epi: String(q.epi || ''), score: mark(q.score), talks: Number(q.talks) || 0, liked: !!q.liked, likes: Number(q.likes) || 0 });
  return out;
}
// 사진과 입체 정보는 올린 뒤 바뀌지 않으므로 한 번 받으면 이 브라우저에 두고 다시 쓴다(전송량을 아낀다)
const BOX = 'gaiwan-pics-v1', slot = (kind, id) => `${location.origin}/__gaiwan/${kind}/${id}`; let box = null; const shelfBox = () => box ||= (async () => { try { return await caches.open(BOX); } catch { return null; } })();
async function once(kind, id, ok) {
  const c = await shelfBox(), at = slot(kind, id); if (c) try { const v = await (await c.match(at))?.text(); if (v && ok(v)) return v; } catch {}
  const v = await call(kind, { id }, true); if (c && v && ok(v)) c.put(at, new Response(v)).catch(() => {}); return v;
}
// 전시에서 내려간 것은 이 브라우저에서도 지운다
async function sweep() { const c = await shelfBox(); if (!c || !web) return; const live = new Set(web.map(q => q.id)); try { for (const q of await c.keys()) if (!live.has(q.url.split('/').pop())) await c.delete(q); } catch {} }
export function photo(it) {
  if (it.local) return Promise.resolve(it.img); if (!pics.has(it.key)) { const p = (it.web ? once('photo', it.id, v => IMG.test(v)) : db.doc(`gaiwans/${it.who}/img/${it.id}`).get().then(s => s.data()?.img)).then(v => { if (!IMG.test(v || '')) throw err('사진 없음'); return v; }); pics.set(it.key, p); p.catch(() => pics.delete(it.key)); } return pics.get(it.key);
}
// 입체 정보. 예전에 사진만 올린 개완이면 null
export async function model(it) {
  if (it.local) return it.model || null; if (it.web) return once('model', it.id, v => v[0] === '{'); const ref = db.doc(`gaiwans/${it.who}/body/${it.id}`), d = (await ref.get()).data(); if (!d) return null;
  const n = Math.min(9, Number(d.n) || 1), rest = await Promise.all(Array.from({ length: n - 1 }, (_, i) => db.doc(`gaiwans/${it.who}/body/${it.id}.${i + 1}`).get())); return [d, ...rest.map(s => s.data())].map(q => String(q?.s || '')).join('');
}
const cut = s => { const a = []; for (let i = 0; i < s.length; i += PART) a.push(s.slice(i, i + PART)); return a; };
// 최신 내용을 읽은 뒤 고쳐 쓴다(다른 기기에서 올린 것을 덮지 않게)
async function edit(path, field, f) { const ref = db.doc(path), s = await ref.get(); if (s.metadata?.fromCache) throw err('연결이 불안정해요. 잠시 후 다시 해주세요'); const cur = s.exists && Array.isArray(s.data()[field]) ? s.data()[field].slice() : []; await ref.set({ [field]: f(cur) }); }

export const canShare = () => state.mode === 'shared' && state.write;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// 저장은 됐는데 답만 끊길 때가 있다. 목록에 방금 올린 것이 있으면 성공으로 본다. 다시 눌러 같은 작품이 두 번 올라가지 않게 한다
async function send(q) { const had = new Set(web.map(k => k.id)); try { return await call('add', q); } catch (e) { if (!e.net) throw e; await refresh(); const k = web?.find(k => k.mine && !had.has(k.id) && k.name === q.name.trim()); if (!k) throw e; return k.id; } }
export function add(name, img, model = null, score = null, maker = '', sns = false) {
  if (!canShare()) { const a = load(); if (a.length >= 90) return Promise.reject(err('이 브라우저에는 개완을 90개까지 보관할 수 있어요')); a.push({ id: newId(), name, img, ...(model && { model }), ...(maker && { maker }), score, like: false, at: Date.now() }); const ok = store(a); changed(); return Promise.resolve(ok ? 'local' : 'memory'); }
  if (web) return inOrder(async () => { const id = await send({ token, name, img, model, score }); Guest.step('exhibit'); let how = 'shared'; if (maker) try { await call('credit', { token, id, nick: maker }); } catch { how = 'nameless'; } if (sns) try { await call('consent', { token, id, ok: true }); } catch {} await refresh(); return how; });
  return inOrder(async () => { const id = newId(), pic = db.doc(`gaiwans/${state.uid}/img/${id}`); if ((pots.get(state.uid)?.items?.length || 0) >= PER_PERSON) throw err(`한 사람이 ${PER_PERSON}개까지 전시할 수 있어요`); const parts = model ? cut(model) : [], bod = parts.slice(0, 9).map((_, i) => db.doc(`gaiwans/${state.uid}/body/${id}${i ? '.' + i : ''}`)); try { await pic.set({ img }); if (parts.length < 10) for (let i = 0; i < parts.length; i++) await bod[i].set({ n: parts.length, s: parts[i] }); await edit('gaiwans/' + state.uid, 'items', a => [...a, { id, name, at: Date.now(), score }]); } catch (e) { for (const q of [pic, ...bod]) q.delete().catch(() => {}); throw e; } return 'shared'; });
}
// 전시하지 않고 내 공방에만 둔다. 자리가 없으면 다른 것을 지우지 않고 알려 준다
export function hold(name, img, model, score, maker = '') { const a = load(); if (a.length >= 90) throw err('이 브라우저에는 개완을 90개까지 보관할 수 있어요'); a.push({ id: newId(), name, img, model, ...(maker && { maker }), score, like: false, at: Date.now(), keep: 1 }); try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { throw err('이 브라우저의 저장 공간이 모자라요. 보관한 개완을 몇 점 치우고 다시 해주세요'); } mem = null; changed(); }
export async function share(it) { await add(it.name, it.img, it.model, it.score ?? null, it.maker); store(load().filter(q => q.id !== it.id)); changed(); }
export const canRemove = it => !it.gift && it.local || (canShare() && (it.mine || state.owner));
export function remove(it) {
  if (it.local) { store(load().filter(q => q.id !== it.id)); changed(); return Promise.resolve(); }
  if (it.web) return inOrder(async () => { await call('remove', { token, id: it.id }); await refresh(); });
  return inOrder(async () => { await edit('gaiwans/' + it.who, 'items', a => a.filter(q => q.id !== it.id)); const b = db.doc(`gaiwans/${it.who}/body/${it.id}`), n = Math.min(9, Number((await b.get()).data()?.n) || 1); await db.doc(`gaiwans/${it.who}/img/${it.id}`).delete(); for (let i = 1; i < n; i++) await db.doc(`gaiwans/${it.who}/body/${it.id}.${i}`).delete(); await b.delete(); });
}
// 내린 개완은 30일 동안 되살릴 수 있다
export const gone = async every => { whoAmI(); const a = await call('gone', { token, every: !!every }); return (Array.isArray(a) ? a : []).map(q => ({ id: String(q.id), name: String(q.name || '이름 없는 개완').slice(0, 16), gone: Number(q.gone) || 0, mine: !!q.mine })); }, undo = (id, back) => then('undo', { id, back });
export const canLike = it => !it.gift && it.local || canShare();
export function like(it, on) {
  if (it.local) { const a = load(), q = a.find(q => q.id === it.id); if (q) q.like = on; store(a); changed(); return Promise.resolve(); }
  if (it.web) return inOrder(async () => { const n = await call('like', { token, id: it.id, on }), q = web.find(q => q.id === it.id); if (q) Object.assign(q, { liked: on, likes: n }); changed(); });
  return inOrder(() => edit('likes/' + state.uid, 'keys', a => { a = a.filter(k => k !== it.key); return on ? [...a, it.key].slice(-1500) : a; }));
}
// 시작과 완성 횟수만 센다. 누가 했는지는 보내지 않는다. 전시 횟수는 저장소가 센다
export const tally = (what, easy) => { if (what !== 'finish_easy') Guest.step(what.replace('_easy', ''), easy || what.endsWith('_easy')); if (!window.claude?.use && location.hostname !== 'localhost') call('tally', { what }).catch(() => {}); };
// 올린 사람만 제 작품의 별명을 고칠 수 있다
export const credit = (it, nick) => inOrder(async () => { await call('credit', { token, id: it.id, nick }); await refresh(); });
// 인스타그램에 소개해도 되는지. 전시와는 따로 받고, 올린 사람만 바꿀 수 있다
export const consent = (it, ok) => inOrder(async () => { await call('consent', { token, id: it.id, ok }); await refresh(); });
// 찜은 이 브라우저에만 남는다
const FAV = 'gaiwan-fav-v1'; let favs = null; const favSet = () => { if (!favs) try { favs = new Set(JSON.parse(localStorage.getItem(FAV)) || []); } catch { favs = new Set(); } return favs; };
export const isFav = it => favSet().has(it.key);
export function fav(it) { const s = favSet(), on = !s.has(it.key); on ? s.add(it.key) : s.delete(it.key); try { localStorage.setItem(FAV, JSON.stringify([...s].slice(-600))); } catch {} changed(); return on; }
// 기획전과 대회
export const events = () => shows.events, isAdmin = () => shows.admin, rooms = () => shows.rooms, roomOf = it => it?.web && shows.rooms?.find(q => !q.hidden && !q.mine && q.items.includes(it.id)) || null;
const then = (f, body) => inOrder(async () => { const r = await call(f, { token, ...body }); await refresh(); return r; });
export const enter = (event, id, note) => then('enter', { event, id, note }), withdraw = (event, id) => then('withdraw', { event, id }), vote = (event, id) => then('vote', { event, id });
export const roomSet = (name, lead, ord) => then('room_set', { name, lead, ord }), roomClose = () => then('room_close', {});
// 칭호와 꾸밈을 다른 사람에게 보인다. rank가 null이면 모두 감춘다
export const card = (rank, epi = '', look = {}) => then('card_set', { rank, epi, look });
export const admin = { room: (id, hidden) => then('admin_room', { id, hidden }), restore: q => call('admin_restore', { token, q }), ask: () => { whoAmI(); return call('admin_ask', { token }); }, item: (id, what, val) => then('admin_item', { id, what, val: String(val) }), feature: (id, url) => then('admin_feature', { id, url }), event: q => then('admin_event', q), show: (event, id, on) => then('admin_show', { event, id, on }) };
// 댓글은 공개 주소의 전시장에만 있다. 쓴 사람과 그 개완을 올린 사람이 지울 수 있다
export const talks = async it => { const a = await call('talks', { token, id: it.id }); return (Array.isArray(a) ? a : []).map(q => ({ id: String(q.id), nick: String(q.nick || '손님'), body: String(q.body || ''), at: Number(q.at) || 0, maker: !!q.maker, can: !!q.can })); };
const post = (it, nick, body) => inOrder(() => call('say', { token, id: it.id, nick, body })), unsay = id => inOrder(() => call('unsay', { token, id }));
export { post as say, unsay };
