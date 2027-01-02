// 작품 감상 화면. 작품을 크게 보여 주고, 화면을 누르면 모든 단추를 감춘다.
//   look 감상, bare 작품만, info 점수와 댓글(원래 도구판)
import * as I18 from './i18n.js';
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { tea: '<path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h1.500a2.300 2.300 0 0 1 0 4.600H16M8.500 7c-1-1.200 1-1.800 0-3M12 7c-1-1.200 1-1.800 0-3"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', turn: '<path d="M20 12a8 8 0 1 1-2.600-5.900M20 3v4.500h-4.500"/>', fav: '<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>', link: '<path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v7.500h14V12"/>', info: '<path d="M4 6h16M4 12h16M4 18h10"/>', bare: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' };
export const HEART = svg(I.fav);
const VIEWS = [['all', '전체'], ['lid', '뚜껑 열기'], ['in', '속'], ['foot', '바닥']];
export const linkTo = it => location.origin + location.pathname + '?w=' + it.id;

export function viewer(o) {
  const { canvas, Gal, THUMB, sfx, toast, set, turn, tool, open, order, about, home, gallery, redraw } = o;
  let v = null, mode = '', at = 'all', on = false, linked = false, told = false; const box = document.createElement('section'); box.id = 'view'; box.hidden = true; box.setAttribute('aria-label', '작품 감상');
  const b = (a, icon, text, cls = '') => `<button type="button" data-v="${a}" class="${cls}">${icon ? svg(icon) : ''}<span>${text}</span></button>`;
  box.innerHTML = `<button type="button" data-v="prev" class="round" aria-label="이전 작품">${svg(I.prev)}</button><button type="button" data-v="next" class="round" aria-label="다음 작품">${svg(I.next)}</button><div class="cap"><div class="who"><div><h2></h2><p></p></div>${b('bare', I.bare, '작품만')}</div><div class="seg">${VIEWS.map(([k, n]) => `<button type="button" data-v="at:${k}">${n}</button>`).join('')}</div><div class="do">${b('turn', I.turn, '회전')}<button type="button" data-v="like"></button>${b('fav', I.fav, '찜')}${b('link', I.link, '공유')}${b('info', I.info, '정보')}</div><div class="brew" hidden>${b('tea', I.tea, '이 개완으로 차 우리기', 'main')}</div><div class="go">${b('make', '', '나도 개완 만들기', 'main')}${b('more', '', '다른 작품 구경하기')}<a href="https://www.instagram.com/deepulida/" target="_blank" rel="noopener">우리다 인스타그램</a></div></div>`;
  document.body.append(box); const $ = q => box.querySelector(q), btn = k => $(`[data-v="${k}"]`);
  const i = () => order().findIndex(q => q.key === v?.key);
  function paint() {
    if (!v) return; I18.own($('h2'), v.name); $('p').textContent = about(v); $('p').hidden = !about(v); $('.go').hidden = !linked; $('.brew').hidden = !v.mine; const n = order().length, k = i(); for (const q of ['prev', 'next']) btn(q).hidden = n < 2 || k < 0;
    for (const [q] of VIEWS) btn('at:' + q).setAttribute('aria-pressed', q === at); btn('turn').setAttribute('aria-pressed', on); btn('fav').setAttribute('aria-pressed', Gal.isFav(v)); btn('link').hidden = !v.web; btn('fav').hidden = btn('like').hidden = !!v.gift;
    const l = btn('like'); l.innerHTML = `${THUMB}<span>${v.likes}</span>`; l.setAttribute('aria-label', `추천, 지금 ${v.likes}명`); l.setAttribute('aria-pressed', v.liked); l.disabled = !Gal.canLike(v);
  }
  function go(m) { mode = m; if (m) document.body.dataset.view = m; else delete document.body.dataset.view; box.hidden = m !== 'look'; tool(m === 'info'); redraw(); }
  function show(k) { at = k; set(k); if (k === 'foot' || k === 'in' || k === 'lid') sfx('lid'); paint(); }
  const spin = q => { on = q; turn(q); paint(); };
  function step(d) { const a = order(), k = i(); if (a.length < 2 || k < 0) return; const nx = a[(k + d + a.length) % a.length], bs = [btn('prev'), btn('next')]; bs.forEach(q => { q.disabled = true; }); sfx('page'); open(nx).finally(() => bs.forEach(q => { q.disabled = false; })); }
  async function share() {
    const url = linkTo(v), title = I18.tr(`${v.name} | 나만의 개완 공방`); if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('작품 링크를 복사했어요'); } catch { prompt(I18.tr('이 주소를 복사하세요'), url); }
  }
  const act = { prev: () => step(-1), next: () => step(1), bare: () => { go('bare'); if (!told) { told = true; toast('화면을 누르면 단추가 다시 나와요'); } }, at: k => show(k), turn: () => { spin(!on); sfx('tap'); }, info: () => { sfx('tap'); info(); }, link: share, tea: () => { at = 'all'; set('all'); o.tea(); }, make: () => home(true), more: () => gallery(),
    fav: () => { const q = Gal.fav(v); sfx(q ? 'like' : 'tap'); toast(q ? '찜했어요. 전시장의 ‘찜한 개완’에서 볼 수 있어요' : '찜을 풀었어요'); paint(); },
    like: async () => { const me = v, k = btn('like'), q = !me.liked; k.disabled = true; try { await Gal.like(me, q); me.liked = q; me.likes += q ? 1 : -1; sfx('like'); } catch (e) { toast(e.say || '다시 해주세요'); } paint(); } };
  box.addEventListener('click', e => { const q = e.target.closest('[data-v]'); if (!q || !v) return; const [a, k] = q.dataset.v.split(':'); act[a](k); });
  function info() { at = 'all'; set('all'); go('info'); }
  // 끌지 않고 짧게 누른 것만 센다. 두 손가락 확대는 세지 않는다
  let tap = null; canvas.addEventListener('pointerdown', e => { tap = tap || !e.isPrimary || !v ? { no: 1 } : { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => { const q = tap; if (!e.isPrimary) return; tap = null; if (!q || q.no || !v || performance.now() - q.t > 400 || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 8) return; if (mode === 'look') act.bare(); else if (mode === 'bare') go('look'); }); canvas.addEventListener('pointercancel', () => { tap = null; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'bare') go('look'); });
  return {
    get mode() { return mode; }, get turning() { return on && !!mode && mode !== 'info'; }, paint, info,
    enter(it, first) { v = it; at = 'all'; if (first) linked = true; go(mode === 'bare' ? 'bare' : 'look'); spin(mode === 'bare' || !o.calm); },
    look() { go('look'); at = 'all'; set('all'); spin(!o.calm); },
    leave(all) { v = null; if (all) linked = false; if (mode) go(''); }
  };
}
