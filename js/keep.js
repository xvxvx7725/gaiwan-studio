// 내 작품 지키기: 다른 기기로 옮기는 코드, 내린 개완 되살리기, 이번 주의 개완.
import * as I18 from './i18n.js';
import * as Gal from './gallery.js';
const touch = () => matchMedia('(pointer: coarse)').matches, pretty = s => s.replace(/(.{4})(?=.)/g, '$1-');

// ── 이번 주의 개완 ── 월요일(한국 시각)에 바뀐다. 주인장이 고른 것이 있으면 그중에서 한 주에 한 점씩,
// 없으면 지난주에 올라온 작품 가운데 추천을 가장 많이 받은 것
export function weekly(all, scoreOf) {
  const KST = 9 * 36e5, d = new Date(Date.now() + KST), to = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7) - KST, n = Math.floor(to / 6048e5), ok = all.filter(q => q.web && !q.hidden);
  const picks = ok.filter(q => q.pick).sort((a, b) => a.at - b.at); if (picks.length) return [picks[n % picks.length], '주인장이 고른 작품이에요'];
  const best = a => a.sort((p, q) => q.likes - p.likes || (scoreOf(q) ?? 0) - (scoreOf(p) ?? 0) || p.at - q.at)[0], made = ok.filter(q => !q.house), old = made.filter(q => q.at < to), own = old.length ? old : made, last = old.filter(q => q.at >= to - 6048e5);
  return last.length ? [best(last), '지난주에 올라온 작품 가운데 가장 많은 추천을 받았어요'] : own.length ? [best(own), '가장 많은 추천을 받은 작품이에요'] : null;
}

export function keeper({ el, button, busy, sheet, close, field, input, toast, sfx }) {
  const p = (t, c = '') => el('p', c, t), row = (...a) => { const r = el('div', 'row'); r.append(...a); return r; };
  // ── 옮기기 ── 코드는 이 브라우저의 비밀값을 읽기 쉽게 적은 것이다. 저장소로 보내거나 남기지 않는다
  async function send(text, isLink) {
    if (touch() && navigator.share) try { await navigator.share(isLink ? { title: I18.tr('나만의 개완 공방'), url: text } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast(isLink ? '옮기기 링크를 복사했어요' : '옮기기 코드를 복사했어요'); } catch { prompt(I18.tr('이것을 복사하세요'), text); }
  }
  const made = () => Gal.list().filter(q => q.web && q.mine).length;
  function move(first = '') {
    const code = Gal.code(), box = el('div', 'list'), show = el('p', 'code key', pretty(code)), form = el('form'), i = input('text', first, { autocomplete: 'off', spellcheck: false, maxLength: 60, placeholder: 'XXXX-XXXX-…' }), go = el('button', '', '코드 확인하기'); show.translate = false;
    box.append(el('h3', '', '이 기기의 코드'), p(made() ? `다른 휴대폰이나 컴퓨터에서 이 코드를 넣으면, 여기서 전시한 개완 ${made()}점을 그곳에서도 고치고 내릴 수 있어요.` : '이 기기에서 개완을 전시하면, 다른 기기에서도 이 코드로 고치고 내릴 수 있어요.'), show, row(button('링크 보내기', () => send(location.origin + location.pathname + '#key=' + code, true), 'main'), button('코드 복사', () => send(pretty(code)))), p(Gal.isAdmin() ? '이 코드가 있으면 누구나 관리자 기능과 내 작품을 쓸 수 있어요. 나에게만 보내세요.' : '이 코드가 있으면 누구나 내 작품을 고칠 수 있어요. 나에게만 보내고, 따로 적어 두면 기록이 지워져도 되찾을 수 있어요.', 'fact'));
    form.append(el('h3', '', '다른 기기의 코드 넣기'), field('옮기기 코드', i), go); form.onsubmit = ev => { ev.preventDefault(); check(i.value, go); };
    sheet('다른 기기로 옮기기', ...(first ? [form, box] : [box, form]), p('내 공방에만 보관한 개완과 만들던 개완은 옮겨지지 않아요.', 'soft'));
  }
  async function check(text, b) {
    const key = Gal.readCode(text); if (!key) { toast('코드가 맞지 않아요. 빠진 글자가 없는지 봐 주세요'); return; } if (Gal.isMe(key)) { toast('이 기기에서 이미 쓰고 있는 코드예요'); return; }
    await busy(b, async () => {
      const n = await Gal.peek(key), m = made(), yes = button('이 기기에서 쓰기', () => busy(yes, async () => { await Gal.adopt(key); close(); sfx('done'); toast(`개완 ${n}점을 이 기기로 옮겨 왔어요`); }), 'main');
      if (!n) { sheet('전시한 개완이 없는 코드예요', p('코드는 맞지만 이 코드로 전시장에 올린 개완이 없어요. 개완을 올렸던 기기의 코드인지 확인해 주세요.'), row(button('돌아가기', () => move(text)))); return; }
      sheet(`개완 ${n}점을 찾았어요`, p('이 기기에서도 그 개완들을 고치고 내릴 수 있게 돼요. 내가 만든 코드일 때만 진행하세요.'), ...(m ? [p(`지금 이 기기에서 올린 개완 ${m}점은 더 이상 여기서 고칠 수 없게 돼요. 먼저 이 기기의 코드를 따로 적어 두세요.`, 'fact')] : []), row(button(m ? '이 기기의 코드 보기' : '취소', () => m ? move() : close()), yes));
    });
  }
  // ── 되살리기 ── every: 관리자가 모두의 것을 본다
  async function gone(every) {
    const box = el('div', 'list'); box.append(p('불러오는 중이에요…', 'soft')); sheet(every ? '내려간 개완 되살리기' : '내린 개완 되살리기', p(every ? '만든 사람이 부탁했을 때만 되살려 주세요. 30일이 지나면 완전히 지워져요.' : '전시에서 내린 개완은 30일 동안 여기에 있다가 완전히 지워져요. 추천과 댓글도 함께 돌아와요.', 'soft'), box, ...(every ? [fromFile()] : []));
    let a; try { a = await Gal.gone(every); } catch (e) { box.replaceChildren(p(e.say || '다시 해주세요')); return; }
    if (!a.length) { box.replaceChildren(p('최근 30일 안에 내린 개완이 없어요.')); return; }
    box.replaceChildren(...a.map(q => {
      const li = el('div', 'lost'), t = el('div'), name = el('b'), days = Math.max(0, 30 - Math.floor((Date.now() - q.gone) / 864e5)); I18.own(name, q.name); t.append(name, el('small', '', `${days}일 뒤에 지워져요`));
      const back = button('되살리기', () => busy(back, async () => { await Gal.undo(q.id, true); li.remove(); sfx('done'); toast('다시 전시했어요'); if (!box.children.length) close(); }), 'main'), kill = button('완전히 지우기', () => { if (!kill.dataset.s) { kill.dataset.s = 1; kill.textContent = '정말 지울까요?'; return; } busy(kill, async () => { await Gal.undo(q.id, false); li.remove(); sfx('trash'); if (!box.children.length) close(); }); });
      li.append(t, row(...(q.mine ? [kill] : []), back)); return li;
    }));
  }
  // 컴퓨터의 ‘되살리기’ 도구가 만든 파일에서 가져온다
  function fromFile() {
    const s = el('section', 'boss'), f = input('file', '', { accept: '.json,application/json' }), b = button('파일에서 되살리기', () => busy(b, async () => {
      let q; try { q = JSON.parse(await f.files[0].text()); } catch {} if (!Array.isArray(q?.items) || !q.items.length) { toast('되살리기 도구로 만든 파일을 골라 주세요'); return; }
      let ok = 0, was = 0, bad = 0; for (const it of q.items) { b.textContent = `${ok + was + bad + 1} / ${q.items.length}`; try { (await Gal.admin.restore(it)) === 'already' ? was++ : ok++; } catch { bad++; } } b.textContent = '파일에서 되살리기'; await Gal.refresh(); toast(`${ok}점을 되살렸어요` + (was ? `, 이미 있는 것 ${was}점` : '') + (bad ? `, 실패 ${bad}점` : ''));
    })); s.append(el('h3', '', '컴퓨터 백업에서 되살리기'), p('백업 폴더의 ‘되살리기’를 실행해 만든 파일을 고르세요.', 'soft'), f, b); return s;
  }
  // 전시장 ‘내가 만든 개완’과 ‘숨긴 작품’ 위에 놓는 줄
  let bar = null; function tools(boss) { const k = boss ? 1 : 0; if (bar?.k !== k) { bar = el('section', 'mykeep'); bar.k = k; bar.append(...(boss ? [button('내려간 개완 되살리기', () => gone(true))] : [button('다른 기기로 옮기기', () => move()), button('내린 개완 되살리기', () => gone(false))])); } return bar; }
  return { move, gone, tools };
}
