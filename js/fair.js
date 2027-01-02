// 기획전과 대회, 그리고 주인장만 보는 관리 도구. 무엇을 할 수 있는지는 저장소가 다시 확인한다.
import * as I18 from './i18n.js';
import * as Gal from './gallery.js';
const PRIZES = ['우리다상', '고운 빛깔상', '기발한 모양상', '인기상'];
const day = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}시${d.getMinutes() ? ` ${d.getMinutes()}분` : ''}`; };
const left = t => { const m = Math.max(0, Math.ceil((t - Date.now()) / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m % 60}분` : `${m}분`; };
const phase = e => { const n = Date.now(); return n < e.starts ? 'soon' : n <= e.ends ? 'open' : e.kind === 'contest' && n <= e.voteEnds ? 'vote' : 'end'; };
const local = t => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export function fair({ $, el, sfx, toast, redraw, goCat }) {
  const fail = e => toast(e.say || '다시 해주세요'), button = (text, f, cls = '') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = f; return b; };
  const busy = async (b, f) => { b.disabled = true; try { await f(); return true; } catch (e) { fail(e); } finally { b.disabled = false; } };
  // ── 알림 창 하나를 돌려쓴다 ──
  const box = el('dialog', 'ask'), shut = button('', () => box.close(), 'round x'); shut.setAttribute('aria-label', '닫기'); shut.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; document.body.append(box); box.addEventListener('click', e => { if (e.target === box) box.close(); });
  function sheet(title, ...kids) { const h = el('h2', '', title); h.id = 'askT'; box.setAttribute('aria-labelledby', 'askT'); box.replaceChildren(shut, h, ...kids); if (!box.open) box.showModal(); box.scrollTop = 0; }
  const field = (name, input) => { const l = el('label', '', name); l.append(input); return l; }, input = (type, value, o = {}) => Object.assign(el(type === 'textarea' ? 'textarea' : 'input'), type === 'textarea' ? {} : { type }, { value }, o);

  // ── 대회 알림판 ── 1분마다 남은 시간을 고친다
  const boards = new Map(); const when = e => ({ soon: `${day(e.starts)}에 시작해요`, open: e.kind === 'contest' ? `접수 마감까지 ${left(e.ends)}` : `${day(e.ends)}까지 열려요`, vote: `투표 마감까지 ${left(e.voteEnds)}`, end: '끝난 ' + (e.kind === 'contest' ? '대회예요' : '전시예요') }[phase(e)]);
  function banner(e) {
    let q = boards.get(e.id); if (!q) { q = { box: el('section', 'fair'), h: el('h3'), p: el('p'), t: el('p', 'left'), r: el('div', 'row') }; q.box.append(q.h, q.p, q.t, q.r); boards.set(e.id, q); }
    q.e = e; q.h.translate = q.p.translate = false; q.h.textContent = e.title; q.p.textContent = e.about; q.p.hidden = !e.about; q.t.textContent = when(e); const mine = e.entries.find(n => n.mine), ph = phase(e), sig = JSON.stringify([ph, mine?.item, Gal.isAdmin()]); if (q.sig !== sig) { q.sig = sig; q.r.replaceChildren(...(e.kind === 'contest' && ph === 'open' && !mine ? [button('내 개완 출품하기', () => submit(q.e), 'main')] : []), ...(e.kind === 'contest' && ph === 'open' && mine ? [button('출품 취소하기', ev => { const b = ev.currentTarget; if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '정말 취소할까요?'; return; } busy(b, () => Gal.withdraw(q.e.id, mine.item)); })] : []), ...(Gal.isAdmin() && e.id ? [button('고치기', () => edit(q.e))] : [])); }
    q.r.hidden = !q.r.children.length; return q.box;
  }
  setInterval(() => { if ($('gallery').hidden) return; for (const q of boards.values()) if (q.box.isConnected) { if (q.ph && q.ph !== phase(q.e)) redraw(); q.ph = phase(q.e); q.t.textContent = when(q.e); } }, 20000);
  function submit(e, first) {
    const a = Gal.list().filter(q => q.web && q.mine && !q.hidden); if (!a.length) { sheet('먼저 개완을 전시해 주세요', el('p', '', '개완을 구운 뒤 ‘전시장에 출품하기’로 먼저 전시하면 대회에도 낼 수 있어요.')); return; }
    const pick = el('select'), note = input('textarea', '', { rows: 3, maxLength: 100, placeholder: '어떤 마음으로 만들었는지 적어 주세요 (안 적어도 돼요)' }), go = el('button', 'main', '출품하기'), form = el('form'); for (const q of a) { const o = el('option', '', I18.name(q.name)); o.translate = false; o.value = q.id; pick.append(o); } if (first) pick.value = first;
    form.append(field('출품할 개완', pick), field('작품 소개', note), el('p', 'soft', '한 대회에 한 점만 낼 수 있어요. 소개글은 모두에게 보여요.'), go); form.onsubmit = async ev => { ev.preventDefault(); if (await busy(go, () => Gal.enter(e.id, pick.value, note.value))) { box.close(); sfx('done'); toast('출품했어요'); goCat(e.id); } }; sheet(e.title, form); box.querySelector('h2').translate = false;
  }
  // 진열장 카드 아래에 소개글과 투표 단추를 붙인다
  function card(c, cat) {
    const e = Gal.events().find(q => q.id === cat), n = e?.entries.find(q => q.item === c.it.id); if (!n) { c.note?.remove(); c.vote?.remove(); return; } c.note ||= el('p', 'note'); c.note.translate = false; c.note.textContent = n.note; if (n.note) c.open.after(c.note); else c.note.remove();
    const ph = phase(e), can = e.kind === 'contest' && (ph === 'open' || ph === 'vote') && !c.it.mine, chosen = e.vote === c.it.id; c.vote ||= button('', () => busy(c.vote, async () => { const { e: ev, on } = c.vote.dataset; await Gal.vote(ev, on ? null : c.it.id); sfx(on ? 'tap' : 'like'); toast(on ? '투표를 취소했어요' : '투표했어요. 한 대회에 한 표예요'); }), 'vote');
    Object.assign(c.vote.dataset, { e: e.id, on: chosen ? 1 : '' }); c.vote.setAttribute('aria-pressed', chosen); c.vote.textContent = (chosen ? '내가 투표한 작품' : can ? '이 작품에 투표' : '') + (n.votes != null ? `${chosen || can ? ', ' : ''}${n.votes}표` : ''); c.vote.disabled = !can; if (c.vote.textContent) c.box.lastElementChild.before(c.vote); else c.vote.remove();
  }

  // ── 작품 정보 판 ──
  const openFairs = v => Gal.events().filter(e => e.kind === 'contest' && phase(e) === 'open' && !e.entries.some(n => n.mine));
  const enter = v => openFairs(v).length ? `<button type="button" id="enterF">‘${openFairs(v)[0].title.replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`)}’에 출품하기</button>` : '';
  const tools = v => v.web && Gal.isAdmin() ? '<div class="boss" id="boss"></div>' : '';
  function bind(v) {
    const b = $('enterF'); if (b) b.onclick = () => submit(openFairs(v)[0], v.id); const q = $('boss'); if (!q) return;
    const set = (what, val, say) => async ev => { const k = ev.currentTarget; if (await busy(k, () => Gal.admin.item(v.id, what, val))) { v[what] = val; sfx('done'); toast(say); bind(v); } }, tog = (text, on, f) => { const k = button(text, f); k.setAttribute('aria-pressed', !!on); return k; }, row = (...a) => { const r = el('div', 'row'); r.append(...a); return r; };
    const contests = Gal.events().filter(e => e.kind === 'contest' && e.entries.some(n => n.item === v.id)), exhibits = Gal.events().filter(e => e.kind === 'show');
    const feat = () => { if (v.sns !== true) return []; const u = input('url', v.feat || '', { placeholder: 'https://www.instagram.com/reel/…' }), k = button(v.feat ? '주소 고치기' : '소개했다고 표시하기', async ev => { if (!u.value.trim()) { toast('인스타그램 게시물이나 릴스 주소를 붙여 넣어 주세요'); return; } await put(ev.currentTarget, u.value.trim()); }), put = async (b, s) => { if (await busy(b, () => Gal.admin.feature(v.id, s))) { const n = Gal.list().find(o => o.id === v.id); v.feat = n?.feat || ''; v.featAt = n?.featAt || 0; sfx('done'); toast(s ? '우리다 선정 배지를 달았어요' : '소개 표시를 지웠어요'); bind(v); } }; return [field('소개한 릴스·카드뉴스 주소', u), row(k, ...(v.feat ? [button('표시 지우기', ev => put(ev.currentTarget, ''))] : []))]; };
    q.replaceChildren(el('h3', '', '주인장 도구'), el('p', 'soft', v.sns === true ? '인스타그램 소개에 동의한 작품이에요.' : v.sns === false ? '인스타그램 소개를 원하지 않는 작품이에요.' : '인스타그램 소개를 아직 물어보지 못한 작품이에요.'), ...feat(), row(tog('주인장의 선택', v.pick, set('pick', !v.pick, v.pick ? '선택에서 뺐어요' : '주인장의 선택에 넣었어요')), tog('숨기기', v.hidden, set('hidden', !v.hidden, v.hidden ? '다시 보여요' : '전시장에서 숨겼어요'))), el('b', '', '상'), row(...PRIZES.map(p => tog(p, v.award === p, async ev => { const on = v.award !== p, k = ev.currentTarget; if (await busy(k, async () => { await Gal.admin.item(v.id, 'award', on ? p : ''); if (on && contests[0]) await Gal.admin.item(v.id, 'awardOf', contests[0].title); })) { v.award = on ? p : ''; v.awardOf = on && contests[0] ? contests[0].title : ''; sfx('done'); toast(on ? `${p}을 줬어요` : '상을 거뒀어요'); bind(v); } }))), ...(exhibits.length ? [el('b', '', '기획전'), row(...exhibits.map(e => { const on = e.entries.some(n => n.item === v.id); return tog(e.title, on, async ev => { if (await busy(ev.currentTarget, () => Gal.admin.show(e.id, v.id, !on))) { sfx('done'); bind(v); } }); }))] : []));
  }

  // ── 관리 ──
  function edit(e) {
    const now = Date.now(), kind = el('select'); for (const [k, n] of [['contest', '대회'], ['show', '기획전']]) { const o = el('option', '', n); o.value = k; kind.append(o); } kind.value = e?.kind || 'contest'; kind.disabled = !!e;
    const title = input('text', e?.title || '', { maxLength: 24, required: true }), about = input('textarea', e?.about || '', { maxLength: 200, rows: 3 }), s = input('datetime-local', local(e?.starts || now), { required: true }), d = input('datetime-local', local(e?.ends || now + 14 * 864e5), { required: true }), t = input('datetime-local', local(e?.voteEnds || now + 17 * 864e5)), vf = field('투표 마감', t), hide = input('checkbox', '', { checked: !!e?.hidden }), hl = el('label', 'tick'), go = el('button', 'main', e ? '저장하기' : '만들기'), form = el('form'); hl.append(hide, el('span', '', '아직 숨겨 두기')); kind.onchange = () => { vf.hidden = kind.value !== 'contest'; }; kind.onchange();
    form.append(field('종류', kind), field('제목', title), field('설명', about), field('시작', s), field('마감', d), vf, hl, go); form.onsubmit = async ev => { ev.preventDefault(); const iso = q => q.value ? new Date(q.value).toISOString() : null; if (await busy(go, () => Gal.admin.event({ id: e?.id || null, kind: kind.value, title: title.value, about: about.value, starts: iso(s), ends: iso(d), vote_ends: kind.value === 'contest' ? iso(t) || iso(d) : iso(d), hidden: hide.checked }))) { box.close(); sfx('done'); toast('저장했어요'); } }; sheet(e ? '고치기' : '새로 열기', form);
  }
  function manage() { return button('+ 대회·기획전 열기', () => edit(null)); }
  async function pair() { try { const c = await Gal.admin.ask(); if (c === 'ok') { toast('이 기기는 이미 관리자예요'); return; } sheet('관리자 기기 등록', el('p', 'code', `${c.slice(0, 4)}-${c.slice(4)}`), el('p', '', '이 번호를 Claude에게 알려 주세요. 등록이 끝나면 새로고침하세요. 번호는 하루 동안 쓸 수 있어요.')); } catch (e) { fail(e); } }
  return { kit: { el, button, busy, sheet, close: () => box.close(), field, input, toast, sfx }, banner, card, enter, tools, bind, manage, pair };
}
