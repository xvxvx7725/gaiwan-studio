// 전시장 화면. 점수와 추천이 보이는 진열장, 그리고 구경할 때 달리는 댓글.
import * as I18 from './i18n.js';
import * as Gal from './gallery.js';
import { HEART } from './view.js';
import { fair } from './fair.js';
import * as Fun from './fun.js';
import { cheer } from './cheer.js';
import { keeper, weekly } from './keep.js';
const NICK = 'gaiwan-nick-v1', el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const THUMB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9zM7 11l4-8c1.600 0 2.600 1.200 2.300 2.800L12.700 9H18a2 2 0 0 1 2 2.300l-1.100 7A2 2 0 0 1 16.900 20H7"/></svg>';
const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-9l-4 4v-4H4z"/></svg>';
export function ago(at) { const m = Math.floor((Date.now() - at) / 60000), d = new Date(at); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : m < 10080 ? Math.floor(m / 1440) + '일 전' : `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; }

// 상은 주인이 저장소에서만 준다. 여기 없는 이름의 상은 맨 뒤에 놓인다
const AWARDS = ['우리다상', '고운 빛깔상', '기발한 모양상'], rank = q => (AWARDS.indexOf(q.award) + AWARDS.length + 1) % (AWARDS.length + 1), badge = it => it.award || (it.house ? '우리다 작품' : ''), by = it => it.maker ? it.maker + ' 만듦' : it.web ? '이름 없는 도공' : '', grade = it => it.maker && it.rank != null ? Fun.styled(it.rank, it.epi) : '';
export function hall({ $, sfx, toast, visit, scoreOf, room, rack }) {
  // ── 진열장 ── 카드는 한 번 만들고 글자만 고친다. 다시 만들면 사진이 깜박인다
  let sort = 'new'; const wonT = el('h3', '', '수상작'), allT = el('h3', '', '모든 작품'), cards = new Map(), found = new Map(), scoreFor = it => it.score ?? found.get(it.key) ?? null;
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); need(e.target.card); }));
  // 점수 없이 올라온 예전 개완은 입체를 받아 그 자리에서 매긴다
  const asked = new Set(), need = c => { const { it } = c; if (scoreFor(it) != null || asked.has(it.key)) return; asked.add(it.key); Gal.model(it).then(s => { found.set(it.key, scoreOf(s)); fill(c); if (sort === 'score') shelf(); }).catch(() => {}); };
  function make(it) {
    const box = el('article'), open = el('button', 'open'), ph = el('div', 'ph'), name = el('b'), tag = el('em', 'tag'), who = el('small'), rk = el('small', 'grade'), mark = el('span', 'mark'), foot = el('div', 'acts'), heart = el('button', 'heart'), like = el('button', 'like'), talk = el('button', 'talk'), c = { box, open, ph, name, tag, who, rk, mark, like, talk, heart, it }; heart.innerHTML = HEART; heart.onclick = () => { sfx(Gal.fav(c.it) ? 'like' : 'tap'); fill(c); }; for (const b of [open, like, talk, heart]) b.type = 'button'; box.card = c; open.append(ph, tag, name, who, rk); foot.append(mark, like, talk); box.append(open, heart, foot);
    open.onclick = () => visit(c.it, open); talk.onclick = () => visit(c.it, talk, true); like.onclick = async () => { like.disabled = true; const on = !c.it.liked; try { await Gal.like(c.it, on); sfx('like'); } catch (e) { toast(e.say || '다시 해주세요'); } fill(c); }; io.observe(box); rack.watch(ph, () => c.it); return c;
  }
  function fill(c) { const { it } = c, s = scoreFor(it); I18.own(c.name, it.name); c.who.textContent = by(it); c.rk.textContent = grade(it); c.rk.hidden = !grade(it); c.tag.textContent = it.hidden ? '숨긴 작품' : badge(it); c.tag.hidden = !badge(it) && !it.hidden; c.box.className = (it.award ? 'won' : '') + (it.hidden ? ' off' : ''); c.heart.setAttribute('aria-pressed', Gal.isFav(it)); c.heart.setAttribute('aria-label', `${it.name} 찜하기`); fairs.card(c, cat); c.mark.textContent = s == null ? '' : s + '점'; c.like.innerHTML = THUMB + `<span>${it.likes}</span>`; c.like.setAttribute('aria-label', `${it.name} 추천, 지금 ${it.likes}명`); c.like.setAttribute('aria-pressed', it.liked); c.like.disabled = !Gal.canLike(it); c.talk.hidden = !it.web; c.talk.innerHTML = BUBBLE + `<span>${it.talks || 0}</span>`; c.talk.setAttribute('aria-label', `${it.name} 댓글 ${it.talks || 0}개 보기`); }
  // ── 찾기 ── 갈래는 하나만, 낱말은 작품 이름과 만든 사람에서 찾는다
  let cat = 'all', word = '', shown = []; const finder = el('div'), find = el('input'), chips = el('div', 'chips'), heads = new Map(); finder.id = 'finder'; find.type = 'search'; find.id = 'find'; find.placeholder = '작품 이름이나 만든 사람 찾기'; find.maxLength = 16; find.autocomplete = 'off'; find.setAttribute('aria-label', '작품 이름이나 만든 사람 찾기'); find.oninput = () => { word = find.value; shelf(); }; chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', '작품 갈래'); finder.append(find, chips); $('shelf').before(finder);
  const CATS = { all: ['모든 작품', q => !q.hidden && !q.keep], pick: ['주인장의 선택', q => q.pick && !q.hidden, '아직 고른 작품이 없어요.'], fame: ['명예의 전당', q => !!q.award && !q.hidden, '아직 상을 받은 작품이 없어요.'], maker: ['도공별', q => !!q.maker && !q.hidden && !q.keep, '별명을 적은 작품이 아직 없어요.'], mine: ['내가 만든 개완', q => q.mine, '아직 올린 개완이 없어요. 개완을 구워서 전시해 보세요.'], fav: ['찜한 개완', q => Gal.isFav(q) && !q.hidden, '아직 찜한 개완이 없어요. 제목 옆 하트를 눌러 담아 보세요.'], hide: ['숨긴 작품', q => q.hidden, '숨긴 작품이 없어요.'] };
  const low = s => s.normalize('NFC').toLowerCase().replace(/\s/g, ''), goCat = k => { cat = k; sfx('page'); shelf(); $('gallery').scrollTop = 0; };
  const fairs = fair({ $, el, sfx, toast, ago, redraw: () => shelf(), goCat }), keeps = keeper(fairs.kit);
  function drawChips(all) {
    const evs = Gal.events(), boss = Gal.isAdmin(); if (!CATS[cat] && !evs.some(q => q.id === cat)) cat = 'all'; const has = k => all.some(CATS[k][1]), ks = ['all', ...evs.map(q => q.id), ...(has('pick') || cat === 'pick' ? ['pick'] : []), ...(has('fame') || cat === 'fame' ? ['fame'] : []), 'maker', 'mine', 'fav', ...(boss ? ['hide'] : [])], sig = JSON.stringify([ks, cat, boss, evs.map(q => q.title)]); if (chips.dataset.sig === sig) return; chips.dataset.sig = sig;
    chips.replaceChildren(...ks.map(k => { const b = el('button', evs.some(q => q.id === k) ? 'ev' : '', CATS[k]?.[0] || evs.find(q => q.id === k).title); b.type = 'button'; b.translate = !!CATS[k]; b.setAttribute('aria-pressed', k === cat); b.onclick = () => goCat(k); return b; }), ...(boss ? [fairs.manage()] : []));
  }
  function choose() {
    const by = { like: q => q.likes, score: q => scoreFor(q) ?? -1, new: () => 0 }[sort], all = Gal.list(), ev = Gal.events().find(q => q.id === cat), w = low(word), f = ev ? q => q.web && !q.hidden && ev.entries.some(n => n.item === q.id) : (CATS[cat] || CATS.all)[1], a = all.filter(q => f(q) && (!w || low(q.name).includes(w) || low(q.maker || '').includes(w))).sort((p, q) => by(q) - by(p) || q.at - p.at); return { all, ev, a };
  }
  // ── 이번 주의 개완 ── 진열장 맨 위에 한 점을 크게 건다
  let star = null; function hero(all) {
    const w = weekly(all, scoreFor); if (!w) return null; const [it, why] = w; if (it.mine) { const won = Fun.starred(); if (won.length) cheer(toast, won[0]); } if (!star) { star = { box: el('section', 'star'), ph: el('button', 'ph'), txt: el('div'), h: el('h3'), by: el('p', 'by'), why: el('p', 'soft'), go: el('button', 'main', '감상하기') }; star.ph.type = star.go.type = 'button'; star.ph.onclick = () => visit(star.it, star.ph); star.go.onclick = () => visit(star.it, star.go); star.txt.append(el('small', '', '이번 주의 개완'), star.h, star.by, star.why, star.go); star.box.append(star.ph, star.txt); star.it = it; rack.watch(star.ph, () => star.it, true); }
    star.it = it; I18.own(star.h, it.name); star.ph.setAttribute('aria-label', `${it.name} 감상하기`); star.by.textContent = [by(it), grade(it)].filter(Boolean).map(I18.tr).join(', '); star.by.hidden = !by(it); star.why.textContent = why; return star.box;
  }
  function shelf() {
    const { all, ev, a } = choose(), box = $('shelf'); drawChips(all); shown = a; if ($('gallery').hidden) return; $('count').textContent = Gal.state.note || (!a.length ? '' : word.trim() ? `${a.length}점 찾았어요` : `${a.length}점 전시 중`); document.querySelectorAll('[data-sort]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sort === sort));
    const keys = new Set(a.map(q => q.key)); for (const [k, c] of cards) if (!keys.has(k) && !all.some(q => q.key === k)) { io.unobserve(c.box); rack.forget(c.ph); cards.delete(k); }
    const banner = word ? null : ev ? fairs.banner(ev) : cat === 'all' ? hero(all) : cat === 'mine' && Gal.canShare() ? keeps.tools() : cat === 'hide' ? keeps.tools(true) : null; if (!a.length) { box.replaceChildren(...(banner ? [banner] : []), el('p', '', Gal.state.mode === 'connecting' ? '전시장을 여는 중이에요…' : word ? '찾는 작품이 없어요. 다른 말로 찾아보세요.' : ev ? (ev.kind === 'contest' ? '아직 출품한 작품이 없어요. 첫 번째로 출품해 보세요.' : '작품을 고르는 중이에요.') : CATS[cat]?.[2] || '아직 비어 있어요. 첫 개완을 올려 보세요.')); return; }
    const card = it => { let c = cards.get(it.key); if (!c) cards.set(it.key, c = make(it)); c.it = it; fill(c); if (sort === 'score') need(c); return c.box; }, head = s => { let h = heads.get(s); if (!h) heads.set(s, h = el('h3')); return h; }; let els; const won = cat === 'all' && !word ? a.filter(q => q.award).sort((p, q) => rank(p) - rank(q)) : [];
    if (cat === 'maker') { const g = new Map(); for (const q of a) g.set(q.maker, [...(g.get(q.maker) || []), q]); const list = [...g].sort((p, q) => q[1].length - p[1].length || p[0].localeCompare(q[0], 'ko')); shown = list.flatMap(q => q[1]); els = list.flatMap(([n, qs]) => { const h = head(n); h.textContent = `${n} ${qs.length}점`; const rm = Gal.roomOf(qs.find(q => Gal.roomOf(q))); if (rm) { const b = el('button', 'to', '공방 구경하기'); b.type = 'button'; b.onclick = () => room(rm); h.append(b); } return [h, ...qs.map(card)]; }); }
    else if (won.length) { const rest = a.filter(q => !q.award); shown = [...won, ...rest]; els = [wonT, ...won.map(card), allT, ...rest.map(card)]; } else els = a.map(card); if (banner) els.unshift(banner); if (els.length !== box.children.length || els.some((e, i) => box.children[i] !== e)) box.replaceChildren(...els);
  }

  // ── 댓글 ──
  let t = { key: '' }; const nick = () => { try { return localStorage.getItem(NICK) || ''; } catch { return alias; } }, keepNick = s => { alias = s; try { localStorage.setItem(NICK, s); } catch {} }; let alias = '';
  // ── 만든 사람 별명 ── 적지 않아도 된다. 댓글 별명과 같은 것을 쓴다
  let okSns = false; const field = (id, note) => `<label for="${id}">만든 사람 별명</label><input type="text" id="${id}" maxlength="12" placeholder="안 적어도 돼요" autocomplete="off"><p class="soft">${note}</p>`, SAFE = '모두에게 보여요. 실명이나 연락처는 적지 마세요.', about = v => [badge(v) && v.awardOf ? `${v.awardOf} ${I18.tr(badge(v))}` : badge(v), by(v), grade(v)].filter(Boolean).map(I18.tr).join(', ');
  const snsBox = (id, on) => `<label class="tick" for="${id}"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>우리다 인스타그램에 소개해도 좋아요<small>체크하지 않아도 전시할 수 있고, 나중에 바꿀 수 있어요.</small></span></label>`;
  // 모두에게 보이기 전에 별명과 소개 동의를 한 번 확인한다
  function put(name, go) {
    const d = el('dialog', 'ask'); d.setAttribute('aria-label', '전시장에 출품하기'); d.innerHTML = `<h2>전시장에 출품하기</h2><form><p></p>${field('mk3', SAFE)}${snsBox('sns3', okSns)}<div class="row"><button type="button">취소</button><button type="submit" class="main">출품하기</button></div></form>`; d.querySelector('p').textContent = `‘${name}’, 누구나 보고 추천할 수 있게 전시해요.`; document.body.append(d);
    const i = d.querySelector('#mk3'), s = d.querySelector('#sns3'); i.value = nick(); i.oninput = () => { keepNick(i.value.trim()); if ($('mk')) $('mk').value = i.value; }; s.onchange = () => { okSns = s.checked; }; d.onclose = () => d.remove(); d.onclick = e => { if (e.target === d) d.close(); }; d.querySelector('button').onclick = () => d.close(); d.querySelector('form').onsubmit = e => { e.preventDefault(); d.close(); go(); }; sfx('page'); d.showModal(); d.querySelector('.main').focus();
  }
  async function load(v) { const me = t; try { const a = await Gal.talks(v); if (t !== me) return; t.list = a; t.err = ''; v.talks = a.length; } catch (e) { if (t !== me) return; t.err = '댓글을 불러오지 못했어요.'; } paint(v); if (t.go) { t.go = 0; show(); } }
  const show = () => $('talk')?.scrollIntoView({ block: 'start' });
  function paint(v) {
    const ul = $('talks'); if (!ul || t.key !== v.key) return; $('talkN').textContent = t.list ? t.list.length || '' : '';
    if (!t.list || !t.list.length) { const p = el('li', 'none', t.err || (t.list ? '아직 댓글이 없어요. 첫 댓글을 남겨 보세요.' : '댓글을 불러오는 중이에요…')); if (t.err) { const b = el('button', '', '다시 불러오기'); b.type = 'button'; b.onclick = () => { t.err = ''; paint(v); load(v); }; p.append(b); } ul.replaceChildren(p); return; }
    ul.replaceChildren(...t.list.map(q => {
      const li = el('li'), top = el('div'), who = el('b'); I18.own(who, q.nick); top.append(who); if (q.maker) top.append(el('em', '', '만든 사람')); top.append(el('time', '', ago(q.at))); const said = el('p', '', q.body); said.translate = false; li.append(top, said);
      if (q.can) { const b = el('button', 'del', '지우기'); b.type = 'button'; b.setAttribute('aria-label', `${q.nick}의 댓글 지우기`); b.onclick = async () => { if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '정말 지울까요?'; return; } b.disabled = true; try { await Gal.unsay(q.id); sfx('trash'); await load(v); } catch (e) { b.disabled = false; toast(e.say || '다시 해주세요'); } }; top.append(b); } return li;
    }));
  }
  const html = v => v.web ? (v.mine ? `<form id="credit">${field('mk2', SAFE)}<button type="submit">별명 저장</button></form>${snsBox('sns2', v.sns)}${fairs.enter(v)}` : '') + (Gal.roomOf(v) ? '<button type="button" id="toRoom">이 도공의 공방 구경하기</button>' : '') + fairs.tools(v) + `<section id="talk"><h3>댓글 <small id="talkN"></small></h3><form><textarea id="talkText" rows="2" maxlength="150" aria-label="댓글" placeholder="이 개완을 보고 든 생각을 남겨 주세요"></textarea><div><input type="text" id="talkNick" maxlength="12" aria-label="별명" placeholder="별명" autocomplete="off"><button type="submit">남기기</button></div><p class="soft">누구나 볼 수 있어요. 연락처 같은 개인정보는 적지 마세요.</p></form><ul id="talks"></ul></section>` : v.keep ? '<p class="soft">내 공방에만 보관한 개완이에요. 전시장에 올리면 추천과 댓글을 받을 수 있어요.</p>' : v.local ? '<p class="soft">모두의 전시장에 올리면 추천과 댓글을 받을 수 있어요.</p>' : '';
  function bind(v) {
    const s1 = $('sns1'), s2 = $('sns2'); if (s1) s1.onchange = () => { okSns = s1.checked; }; if (s2) s2.onchange = async () => { s2.disabled = true; const on = s2.checked; try { await Gal.consent(v, on); v.sns = on; sfx('done'); toast(on ? '고마워요! 인스타그램에 소개할 수 있어요' : '인스타그램에는 소개하지 않을게요'); } catch (er) { s2.checked = !on; toast(er.say || '다시 해주세요'); } s2.disabled = false; }; if (v) fairs.bind(v); const rb = $('toRoom'); if (rb) rb.onclick = () => room(Gal.roomOf(v)); const mk = $('mk'), cr = $('credit'); if (mk) { mk.value = nick(); mk.oninput = () => keepNick(mk.value.trim()); }
    if (cr) { const i = $('mk2'), k = cr.querySelector('button'); i.value = v.maker || ''; cr.onsubmit = async e => { e.preventDefault(); k.disabled = true; const s = i.value.trim(); try { await Gal.credit(v, s); v.maker = s; $('hint').textContent = about(v); sfx('done'); toast(s ? '별명을 저장했어요' : '별명을 지웠어요'); } catch (er) { toast(er.say || '다시 해주세요'); } k.disabled = false; }; }
    if (!v?.web || !$('talk')) return; if (t.key !== v.key) { t = { key: v.key, list: null, err: '', text: '' }; load(v); } paint(v); const form = $('talk').querySelector('form'), tx = $('talkText'), nk = $('talkNick'), b = form.querySelector('button'); tx.value = t.text; nk.value = t.nick ?? nick();
    tx.oninput = () => { t.text = tx.value; }; nk.oninput = () => { t.nick = nk.value; }; tx.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
    form.onsubmit = async e => { e.preventDefault(); if (t.busy) return; if (!tx.value.trim()) { tx.focus(); toast('댓글을 적어 주세요'); return; } const me = t; me.busy = true; b.disabled = true; try { keepNick(nk.value.trim()); await Gal.say(v, nk.value, tx.value); me.text = ''; if ($('talkText') && t === me) $('talkText').value = ''; sfx('done'); if (t === me) await load(v); } catch (er) { toast(er.say || '다시 해주세요'); } me.busy = false; const now = $('talk')?.querySelector('form button'); if (now) now.disabled = false; };
    b.disabled = !!t.busy;
  }
  return { shelf, about, nick, order: () => shown, admin: () => fairs.pair(), move: s => keeps.move(s), gone: () => keeps.gone(false), sns: () => okSns, asked: () => { okSns = false; }, put, html, bind, sortBy: k => { const far = sort !== k; sort = k; shelf(); if (far) $('gallery').scrollTop = 0; }, toTalk: () => { t.go = !t.list; show(); }, leave: () => { t = { key: '' }; } };
}
