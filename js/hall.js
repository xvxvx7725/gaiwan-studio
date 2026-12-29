// 전시장 화면. 점수와 추천이 보이는 진열장, 그리고 구경할 때 달리는 댓글.
import * as Gal from './gallery.js';
const NICK = 'gaiwan-nick-v1', el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const THUMB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9zM7 11l4-8c1.600 0 2.600 1.200 2.300 2.800L12.700 9H18a2 2 0 0 1 2 2.300l-1.100 7A2 2 0 0 1 16.900 20H7"/></svg>';
const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-9l-4 4v-4H4z"/></svg>';
export function ago(at) { const m = Math.floor((Date.now() - at) / 60000), d = new Date(at); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : m < 10080 ? Math.floor(m / 1440) + '일 전' : `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; }

// 상은 주인이 저장소에서만 준다. 여기 없는 이름의 상은 맨 뒤에 놓인다
const AWARDS = ['우리다상', '고운 빛깔상', '기발한 모양상'], rank = q => (AWARDS.indexOf(q.award) + AWARDS.length + 1) % (AWARDS.length + 1), badge = it => it.award || (it.house ? '우리다 작품' : ''), by = it => it.maker ? it.maker + ' 만듦' : it.web ? '이름 없는 도공' : '';
export function hall({ $, sfx, toast, visit, scoreOf }) {
  // ── 진열장 ── 카드는 한 번 만들고 글자만 고친다. 다시 만들면 사진이 깜박인다
  let sort = 'new'; const wonT = el('h3', '', '수상작'), allT = el('h3', '', '모든 작품'), cards = new Map(), found = new Map(), scoreFor = it => it.score ?? found.get(it.key) ?? null;
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const c = e.target.card, { it } = c; Gal.photo(it).then(u => { const i = new Image(); i.alt = ''; i.src = u; c.ph.replaceChildren(i); }).catch(() => {}); need(c); }));
  // 점수 없이 올라온 예전 개완은 입체를 받아 그 자리에서 매긴다
  const asked = new Set(), need = c => { const { it } = c; if (scoreFor(it) != null || asked.has(it.key)) return; asked.add(it.key); Gal.model(it).then(s => { found.set(it.key, scoreOf(s)); fill(c); if (sort === 'score') shelf(); }).catch(() => {}); };
  function make(it) {
    const box = el('article'), open = el('button', 'open'), ph = el('div', 'ph'), name = el('b'), tag = el('em', 'tag'), who = el('small'), mark = el('span', 'mark'), foot = el('div', 'acts'), like = el('button', 'like'), talk = el('button', 'talk'), c = { box, open, ph, name, tag, who, mark, like, talk, it }; for (const b of [open, like, talk]) b.type = 'button'; box.card = c; open.append(ph, tag, name, who); foot.append(mark, like, talk); box.append(open, foot);
    open.onclick = () => visit(c.it, open); talk.onclick = () => visit(c.it, talk, true); like.onclick = async () => { like.disabled = true; const on = !c.it.liked; try { await Gal.like(c.it, on); sfx('like'); } catch (e) { toast(e.say || '다시 해주세요'); } fill(c); }; io.observe(box); return c;
  }
  function fill(c) { const { it } = c, s = scoreFor(it); c.name.textContent = it.name; c.who.textContent = by(it); c.tag.textContent = badge(it); c.tag.hidden = !badge(it); c.box.className = it.award ? 'won' : ''; c.mark.textContent = s == null ? '' : s + '점'; c.like.innerHTML = THUMB + `<span>${it.likes}</span>`; c.like.setAttribute('aria-label', `${it.name} 추천, 지금 ${it.likes}명`); c.like.setAttribute('aria-pressed', it.liked); c.like.disabled = !Gal.canLike(it); c.talk.hidden = !it.web; c.talk.innerHTML = BUBBLE + `<span>${it.talks || 0}</span>`; c.talk.setAttribute('aria-label', `${it.name} 댓글 ${it.talks || 0}개 보기`); }
  function shelf() {
    if ($('gallery').hidden) return; const by = { like: q => q.likes, score: q => scoreFor(q) ?? -1, new: () => 0 }[sort], a = Gal.list().sort((p, q) => by(q) - by(p) || q.at - p.at), box = $('shelf'); $('count').textContent = Gal.state.note || (a.length ? `${a.length}점 전시 중` : ''); document.querySelectorAll('[data-sort]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sort === sort));
    const keys = new Set(a.map(q => q.key)); for (const [k, c] of cards) if (!keys.has(k)) { io.unobserve(c.box); cards.delete(k); }
    if (!a.length) { box.replaceChildren(el('p', '', Gal.state.mode === 'connecting' ? '전시장을 여는 중이에요…' : '아직 비어 있어요. 첫 개완을 올려 보세요.')); return; }
    const card = it => { let c = cards.get(it.key); if (!c) cards.set(it.key, c = make(it)); c.it = it; fill(c); if (sort === 'score') need(c); return c.box; }, won = a.filter(q => q.award).sort((p, q) => rank(p) - rank(q)), els = won.length ? [wonT, ...won.map(card), allT, ...a.filter(q => !q.award).map(card)] : a.map(card); if (els.length !== box.children.length || els.some((e, i) => box.children[i] !== e)) box.replaceChildren(...els);
  }

  // ── 댓글 ──
  let t = { key: '' }; const nick = () => { try { return localStorage.getItem(NICK) || ''; } catch { return alias; } }, keepNick = s => { alias = s; try { localStorage.setItem(NICK, s); } catch {} }; let alias = '';
  // ── 만든 사람 별명 ── 적지 않아도 된다. 댓글 별명과 같은 것을 쓴다
  const field = (id, note) => `<label for="${id}">만든 사람 별명</label><input type="text" id="${id}" maxlength="12" placeholder="안 적어도 돼요" autocomplete="off"><p class="soft">${note}</p>`, SAFE = '모두에게 보여요. 실명이나 연락처는 적지 마세요.', about = v => [badge(v), by(v)].filter(Boolean).join(', ');
  async function load(v) { const me = t; try { const a = await Gal.talks(v); if (t !== me) return; t.list = a; t.err = ''; v.talks = a.length; } catch (e) { if (t !== me) return; t.err = '댓글을 불러오지 못했어요.'; } paint(v); if (t.go) { t.go = 0; show(); } }
  const show = () => $('talk')?.scrollIntoView({ block: 'start' });
  function paint(v) {
    const ul = $('talks'); if (!ul || t.key !== v.key) return; $('talkN').textContent = t.list ? t.list.length || '' : '';
    if (!t.list || !t.list.length) { const p = el('li', 'none', t.err || (t.list ? '아직 댓글이 없어요. 첫 댓글을 남겨 보세요.' : '댓글을 불러오는 중이에요…')); if (t.err) { const b = el('button', '', '다시 불러오기'); b.type = 'button'; b.onclick = () => { t.err = ''; paint(v); load(v); }; p.append(b); } ul.replaceChildren(p); return; }
    ul.replaceChildren(...t.list.map(q => {
      const li = el('li'), top = el('div'), who = el('b', '', q.nick); top.append(who); if (q.maker) top.append(el('em', '', '만든 사람')); top.append(el('time', '', ago(q.at))); li.append(top, el('p', '', q.body));
      if (q.can) { const b = el('button', 'del', '지우기'); b.type = 'button'; b.setAttribute('aria-label', `${q.nick}의 댓글 지우기`); b.onclick = async () => { if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '정말 지울까요?'; return; } b.disabled = true; try { await Gal.unsay(q.id); sfx('trash'); await load(v); } catch (e) { b.disabled = false; toast(e.say || '다시 해주세요'); } }; top.append(b); } return li;
    }));
  }
  const html = v => v.web ? (v.mine ? `<form id="credit">${field('mk2', SAFE)}<button type="submit">별명 저장</button></form>` : '') + `<section id="talk"><h3>댓글 <small id="talkN"></small></h3><form><textarea id="talkText" rows="2" maxlength="150" aria-label="댓글" placeholder="이 개완을 보고 든 생각을 남겨 주세요"></textarea><div><input type="text" id="talkNick" maxlength="12" aria-label="별명" placeholder="별명" autocomplete="off"><button type="submit">남기기</button></div><p class="soft">누구나 볼 수 있어요. 연락처 같은 개인정보는 적지 마세요.</p></form><ul id="talks"></ul></section>` : v.local ? '<p class="soft">모두의 전시장에 올리면 추천과 댓글을 받을 수 있어요.</p>' : '';
  function bind(v) {
    const mk = $('mk'), cr = $('credit'); if (mk) { mk.value = nick(); mk.oninput = () => keepNick(mk.value.trim()); }
    if (cr) { const i = $('mk2'), k = cr.querySelector('button'); i.value = v.maker || ''; cr.onsubmit = async e => { e.preventDefault(); k.disabled = true; const s = i.value.trim(); try { await Gal.credit(v, s); v.maker = s; $('hint').textContent = about(v); sfx('done'); toast(s ? '별명을 저장했어요' : '별명을 지웠어요'); } catch (er) { toast(er.say || '다시 해주세요'); } k.disabled = false; }; }
    if (!v?.web || !$('talk')) return; if (t.key !== v.key) { t = { key: v.key, list: null, err: '', text: '' }; load(v); } paint(v); const form = $('talk').querySelector('form'), tx = $('talkText'), nk = $('talkNick'), b = form.querySelector('button'); tx.value = t.text; nk.value = t.nick ?? nick();
    tx.oninput = () => { t.text = tx.value; }; nk.oninput = () => { t.nick = nk.value; }; tx.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
    form.onsubmit = async e => { e.preventDefault(); if (t.busy) return; if (!tx.value.trim()) { tx.focus(); toast('댓글을 적어 주세요'); return; } const me = t; me.busy = true; b.disabled = true; try { keepNick(nk.value.trim()); await Gal.say(v, nk.value, tx.value); me.text = ''; if ($('talkText') && t === me) $('talkText').value = ''; sfx('done'); if (t === me) await load(v); } catch (er) { toast(er.say || '다시 해주세요'); } me.busy = false; const now = $('talk')?.querySelector('form button'); if (now) now.disabled = false; };
    b.disabled = !!t.busy;
  }
  return { shelf, about, nick, field: () => field('mk', SAFE), html, bind, sortBy: k => { sort = k; shelf(); }, toTalk: () => { t.go = !t.list; show(); }, leave: () => { t = { key: '' }; } };
}
