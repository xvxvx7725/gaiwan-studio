// 자랑할 그림과 영상을 만들고 보여 준다: 스토리 9:16, 피드 4:5, 배경 없는 그림, 짧은 영상.
// 스토리의 글자는 화면 단추에 가리지 않게 위 250, 아래 340 안쪽에만 둔다.
import * as I18 from './i18n.js';
import { inApp, outside } from './take.js';
const NAME = I18.serif, TEXT = (I18.lang === 'ja' ? '"Noto Sans JP", ' : I18.lang === 'zh' ? '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", ' : '') + '"Pretendard Variable", "Malgun Gothic", sans-serif', SIGN = I18.tr('우리다  @deepulida'), GAME = I18.tr('나만의 개완 공방'), LINK = 'https://xvxvx7725.github.io/gaiwan-studio/';
export const SIZE = { story: [1080, 1920], feed: [1080, 1350], clear: [1200, 1200], turn: [1080, 1920], make: [1080, 1920] };
const KINDS = [['story', '스토리'], ['feed', '피드'], ['clear', '배경 없이'], ['turn', '회전 영상'], ['make', '과정 영상']], SECS = { turn: 8, make: 12 }, STUCK = '이 앱 안에서는 저장이 안 될 수 있어요. 그럴 때는 이미지를 길게 누르거나 화면을 캡처해 주세요.', MENU = '안 열리면 화면 위쪽 메뉴(···)에서 외부 브라우저로 열어 주세요.';
const TITLE = { story: '스토리에 공유하기', feed: '피드에 공유하기', clear: '배경 없는 이미지', turn: '회전 영상', make: '과정 영상' };
const SAY = { story: '위쪽 빈 곳에 링크 스티커를 붙일 수 있어요.', feed: '피드에 올리기 좋은 4:5 크기예요.', clear: '배경이 투명해서 다른 사진 위에 얹을 수 있어요.', turn: '한 바퀴 도는 8초 영상이에요. 소리는 없어요.', make: '물레부터 가마까지 12초에 담았어요. 소리는 없어요.' };
const wait = ms => new Promise(f => setTimeout(f, ms)), canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const isFilm = k => k === 'turn' || k === 'make', blobOf = (c, type, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('그림을 만들지 못함')), type, q));

const fonts = s => Promise.race([Promise.all([document.fonts.load(`700 90px ${NAME}`, s + GAME), document.fonts.load(`500 42px ${TEXT}`, s + SIGN)]).catch(() => {}), wait(3000)]);
// 사진 위에 얹는 글자. 세로로 긴 것은 위에 공방 이름, 아래에 작품과 만든 사람을 적고, 공방 이름과 개완 사이(430~690)는 인스타그램 스티커를 붙이도록 비워 둔다
function words(x, W, H, name, who) {
  if (H > 1500) {
    x.textAlign = 'center'; let g = x.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, 'rgba(24,14,8,.72)'); g.addColorStop(.5, 'rgba(24,14,8,.5)'); g.addColorStop(1, 'rgba(24,14,8,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 760);
    x.fillStyle = '#fff'; x.font = `700 58px ${NAME}`; x.fillText(GAME, W / 2, 330); x.font = `500 36px ${TEXT}`; x.fillText(SIGN, W / 2, 392); if (!name && !who) return;
    g = x.createLinearGradient(0, 1240, 0, H); g.addColorStop(0, 'rgba(24,14,8,0)'); g.addColorStop(.4, 'rgba(24,14,8,.6)'); g.addColorStop(1, 'rgba(24,14,8,.8)'); x.fillStyle = g; x.fillRect(0, 1240, W, H - 1240); x.fillStyle = '#fff'; let y = 1550; if (who) { x.font = `500 46px ${TEXT}`; x.fillText(who, W / 2, y); y -= 84; } if (name) { let s = 90; do x.font = `700 ${s}px ${NAME}`; while (x.measureText(name).width > W * .85 && (s -= 4) > 40); x.fillText(name, W / 2, y); } return;
  }
  const low = H - 74, top = low - (name ? 432 : who ? 300 : 230), g = x.createLinearGradient(0, top, 0, H); g.addColorStop(0, 'rgba(24,14,8,0)'); g.addColorStop(name || who ? .45 : .7, `rgba(24,14,8,${name || who ? .6 : .35})`); g.addColorStop(1, `rgba(24,14,8,${name || who ? .8 : .55})`); x.fillStyle = g; x.fillRect(0, top, W, H - top);
  x.textAlign = 'center'; x.fillStyle = '#fff'; let y = low; x.globalAlpha = .82; x.font = `500 32px ${TEXT}`; x.fillText(`${GAME}   ${SIGN}`, W / 2, y); x.globalAlpha = 1; y -= 96; if (who) { x.font = `500 42px ${TEXT}`; x.fillText(who, W / 2, y); y -= 76; } if (name) { let s = 90; do x.font = `700 ${s}px ${NAME}`; while (x.measureText(name).width > W * .85 && (s -= 4) > 40); x.fillText(name, W / 2, y); }
}
const TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4d0028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], videoType = () => typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '';
// draw(u): 0~1 사이 한 순간을 그린 캔버스. 화면에 보이는 속도 그대로 담는다
async function record(c, draw, over, secs, tell, alive) {
  const x = c.getContext('2d'), put = u => { x.drawImage(draw(u), 0, 0, c.width, c.height); x.drawImage(over, 0, 0); }, type = videoType(); put(0);
  const s = c.captureStream(30), rec = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 9e6 }), bits = []; rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; const end = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = () => no(new Error('녹화 실패')); }); rec.start(500);
  let t = 0, was = performance.now(); await new Promise(ok => { const go = now => { if (!alive()) return ok(); t += Math.min(.1, Math.max(0, now - was) / 1000); was = now; put(Math.min(1, t / secs)); tell(Math.min(1, t / secs)); t < secs ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go); });
  if (alive()) await wait(120); rec.stop(); await end; s.getTracks().forEach(q => q.stop()); return new Blob(bits, { type: type.split(';')[0] });
}

export function storyCard({ $, sfx }) {
  let out = '', deaf = false, url = '', file = null, turn = 0, kind = 'story', now = null, added = false, save = false; const box = $('story'), img = $('storyImg'), go = $('storySave'), note = $('storyNote'); if (!box) return () => {}; // 옛 index.html이 브라우저에 남아 있을 때
  const seg = document.createElement('div'), opts = document.createElement('div'), film = document.createElement('video'), live = canvas(9, 16); seg.className = 'chips'; seg.id = 'storyKind'; opts.className = 'row ticks'; Object.assign(film, { id: 'storyFilm', muted: true, loop: true, playsInline: true, autoplay: true, hidden: true }); live.id = 'storyLive'; live.hidden = true; live.setAttribute('aria-label', '영상을 만드는 모습');
  opts.innerHTML = '<label class="tick" for="stN"><input type="checkbox" id="stN" checked><span>작품 이름</span></label><label class="tick" for="stM"><input type="checkbox" id="stM" checked><span>만든 사람</span></label>'; img.before(seg); img.after(film, live, opts); const useN = opts.querySelector('#stN'), useM = opts.querySelector('#stM'); useN.onchange = useM.onchange = () => make();
  const coarse = () => matchMedia('(pointer: coarse)').matches, phone = () => coarse() && !deaf && !!navigator.canShare?.({ files: [file] });
  const down = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); note.textContent = inApp ? STUCK : coarse() ? '저장한 파일은 갤러리나 다운로드 폴더에서 확인하세요.' : '내려받은 파일을 확인해 보세요.'; };
  const free = () => { img.removeAttribute('src'); film.removeAttribute('src'); film.load(); if (url) URL.revokeObjectURL(url); url = ''; file = null; };
  box.addEventListener('close', () => { turn++; free(); now = null; out = ''; if (location.hash.startsWith('#take=')) history.replaceState(null, '', location.pathname + location.search); }); const send = go.onclick = async () => { if (!url) return; sfx('snap'); if (!phone()) return out ? leave() : down(); try { await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; if (!out) return down(); deaf = true; label(); } };
  // 앱 안 브라우저: 만든 개완을 담은 주소로 바깥 브라우저를 연다. 메뉴로 직접 열어도 되도록 지금 주소에도 담아 둔다
  const here = () => save ? out + '~save:' + kind : kind === 'story' ? out : out + '~' + kind; // 고른 탭도 함께 옮긴다
  const leave = () => { const u = outside(here()); if (u) location.href = u; else note.textContent = MENU; };
  const move = document.createElement('button'); move.type = 'button'; move.textContent = '크롬·사파리에서 열어 저장하기'; move.hidden = true; go.after(move); move.onclick = () => { sfx('tap'); leave(); };
  // 휴대폰에서는 공유와 저장을 나눠 둔다. 아이폰은 공유 창의 '이미지 저장'으로만 사진 앱에 넣을 수 있다
  const keep = document.createElement('button'), IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, how = () => isFilm(kind) ? '단추를 누른 뒤 ‘비디오 저장’을 고르면 사진 앱에 들어가요.' : '단추를 누른 뒤 ‘이미지 저장’을 고르면 사진 앱에 들어가요.'; keep.type = 'button'; keep.id = 'storyKeep'; keep.textContent = '기기에 저장하기'; keep.hidden = true; go.after(keep);
  keep.onclick = () => { if (!url) return; if (IOS) { note.textContent = how(); return send(); } sfx('snap'); down(); };
  function label() { const p = phone(), film = isFilm(kind); keep.hidden = !p || !!out; if (save && !keep.hidden) { go.before(keep); keep.className = 'main'; go.className = ''; } else { go.after(keep); keep.className = ''; } go.textContent = p ? (kind === 'story' && !save ? '인스타그램 스토리에 공유하기' : '공유하기') : out ? (save ? '크롬·사파리에서 열어 저장하기' : '크롬·사파리에서 열어 공유하기') : film ? '영상 저장' : '이미지 저장'; move.hidden = !(out && p); note.textContent = inApp && now?.shelf && !p ? STUCK : out && !p ? '이 앱 안에서는 저장할 수 없어서, 만든 개완을 그대로 다른 브라우저에서 열어요. ' + MENU : file?.type === 'video/webm' ? '이 브라우저는 webm 영상만 만들 수 있어요. 인스타그램에는 휴대폰이나 최신 크롬에서 만들어 올려 주세요.' : save && IOS && p ? how() : save ? SAY[kind] : kind === 'story' ? (p ? '공유 창에서 인스타그램을 고른 뒤 스토리를 누르세요. ' : '저장한 뒤 인스타그램 스토리에 올리세요. ') + SAY.story : SAY[kind]; }
  seg.onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k || k === kind) return; kind = k; sfx('tap'); make(); };
  const link = document.createElement('button'); link.type = 'button'; link.id = 'storyLink'; link.textContent = '스티커에 넣을 게임 링크 복사'; go.after(link); link.onclick = async () => { sfx('tap'); try { await navigator.clipboard.writeText(LINK); link.textContent = '링크를 복사했어요'; } catch { prompt(I18.tr('이 주소를 복사하세요'), LINK); } };
  const show = q => { for (const e of [img, film, live]) e.hidden = e !== q; };
  async function make() {
    if (!now) return; const me = ++turn, q = now, k = kind, [W, H] = SIZE[k], ok = () => me === turn, name = useN.checked ? I18.name(q.name) : '', who = useM.checked && q.maker ? I18.tr(q.maker + ' 만듦') : ''; box.dataset.kind = k; $('storyT').textContent = added ? '전시장에 올렸어요' : q.shelf ? '선반 사진 저장하기' : save ? '사진·영상 저장하기' : TITLE[k]; opts.firstElementChild.lastElementChild.textContent = q.shelf ? '공방 이름' : '작품 이름'; free(); show(img); go.disabled = true; go.textContent = '만드는 중…'; go.className = 'main'; note.textContent = ''; move.hidden = keep.hidden = true; opts.hidden = k === 'clear'; link.hidden = H < 1500 || save; link.textContent = '스티커에 넣을 게임 링크 복사'; opts.lastElementChild.hidden = !q.maker; for (const b of seg.children) b.setAttribute('aria-pressed', b.dataset.k === k);
    let reel = null; try {
      await fonts(name + who); if (!ok()) return; let b;
      if (k === 'clear') b = await blobOf(q.pics.clear ||= q.shoot('clear'), 'image/png');
      else if (isFilm(k)) { const over = canvas(W, H); words(over.getContext('2d'), W, H, name, who); live.width = W; live.height = H; show(live); await wait(60); if (!ok()) return; reel = q.film(k); b = await record(live, reel.draw, over, SECS[k], u => { go.textContent = `영상 담는 중… ${Math.round(u * 100)}%`; }, ok); }
      else { const pic = new Image(); pic.src = q.pics[k] ||= q.shoot(k); await pic.decode(); const c = canvas(W, H), x = c.getContext('2d'); x.drawImage(pic, 0, 0, W, H); words(x, W, H, name, who); b = await blobOf(c, 'image/jpeg', .92); }
      if (!ok()) return; const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'video/mp4': 'mp4' }[b.type] || 'webm'; file = new File([b], `gaiwan-${q.shelf ? 'shelf-' : ''}${k}.${ext}`, { type: b.type }); url = URL.createObjectURL(b);
      if (isFilm(k)) { film.src = url; show(film); film.play().catch(() => {}); } else { img.src = url; const label = KINDS.find(n => n[0] === k)[1]; img.alt = I18.lang === 'ko' ? `${q.name} ${label} 그림` : `${I18.name(q.name)}, ${I18.tr(label)}`; }
      if (inApp && q.carry) try { const u = out || await q.carry(); if (!ok()) return; out = u; history.replaceState(null, '', location.pathname + location.search + here().slice(u.indexOf('#'))); } catch {} go.disabled = false; label();
    } catch { if (ok()) { show(img); go.textContent = '만들지 못했어요. 다른 모양을 골라 보세요'; } } finally { reel?.end(); }
  }
  // q.shelf: 개완 한 점이 아니라 내 공방 선반 사진. q.kinds: 보여 줄 탭
  // q: { name, maker, pics: 미리 찍은 사진, shoot(kind): 사진 찍기, film(kind): 영상 } up: 전시장에 막 올렸을 때의 안내, first: 먼저 열 탭. 'save'면 저장하러 연 창
  return function open(q, up = '', first = 'story') {
    now = { pics: {}, ...q }; added = !!up; save = first.startsWith('save'); if (save) first = first.slice(5) || 'feed'; $('storyUp').textContent = up; $('storyUp').hidden = !up; $('storyGo').hidden = !up;
    seg.replaceChildren(...KINDS.filter(([k]) => isFilm(k) ? q.film && videoType() && (q.films || ['turn', 'make']).includes(k) : (!q.kinds || q.kinds.includes(k)) && (q.shoot || now.pics[k])).map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = n; return b; })); kind = [...seg.children].some(b => b.dataset.k === first) ? first : 'story'; if (!box.open) box.showModal(); box.scrollTop = 0; make();
  };
}
