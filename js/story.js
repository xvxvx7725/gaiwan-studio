// 인스타그램 스토리용 세로 사진(1080×1920)을 만들고 보여 준다.
// 글자는 스토리 화면의 단추에 가리지 않게 위 250, 아래 340 안쪽에만 둔다.
const W = 1080, H = 1920, NAME = '"Gowun Batang", "Batang", serif', TEXT = '"Pretendard Variable", "Malgun Gothic", sans-serif';
const wait = ms => new Promise(f => setTimeout(f, ms));

export async function draw(photo, name, maker) {
  const who = maker ? maker + ' 만듦' : '', sign = '우리다  @deepulida';
  const pic = new Image(); pic.src = photo;
  await Promise.all([pic.decode(), Promise.race([Promise.all([document.fonts.load(`700 90px ${NAME}`, name), document.fonts.load(`500 42px ${TEXT}`, who + sign)]).catch(() => {}), wait(3000)])]);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(pic, 0, 0, W, H);
  const g = x.createLinearGradient(0, 1130, 0, H); g.addColorStop(0, 'rgba(24,14,8,0)'); g.addColorStop(.3, 'rgba(24,14,8,.62)'); g.addColorStop(1, 'rgba(24,14,8,.8)'); x.fillStyle = g; x.fillRect(0, 1130, W, H - 1130);
  x.textAlign = 'center'; x.fillStyle = '#fff'; let s = 90; do x.font = `700 ${s}px ${NAME}`; while (x.measureText(name).width > 920 && (s -= 4) > 40);
  x.fillText(name, W / 2, 1390); x.font = `500 42px ${TEXT}`; if (who) x.fillText(who, W / 2, 1466);
  x.globalAlpha = .82; x.font = `500 32px ${TEXT}`; x.fillText(sign, W / 2, 1562);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('그림을 만들지 못함')), 'image/jpeg', .92));
}

export function storyCard({ $, sfx }) {
  let url = '', file = null, turn = 0; const box = $('story'), img = $('storyImg'), go = $('storySave'), note = $('storyNote'); if (!box) return () => {}; // 옛 index.html이 브라우저에 남아 있을 때
  const phone = () => matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [file] });
  const down = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); note.textContent = '저장이 안 되면 그림을 길게 눌러 저장하세요.'; };
  box.addEventListener('close', () => { turn++; img.removeAttribute('src'); if (url) URL.revokeObjectURL(url); url = ''; });
  go.onclick = async () => { if (!url) return; sfx('snap'); if (!phone()) return down(); try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') down(); } };
  // up: 전시장에 막 올렸을 때의 안내. 이때만 우리다 계정으로 가는 단추를 보인다
  return async function open(photo, name, maker, up = '') {
    const me = ++turn; $('storyT').textContent = up ? '전시장에 올렸어요' : '스토리용 이미지'; $('storyUp').textContent = up; $('storyUp').hidden = !up; $('storyGo').hidden = !up; go.disabled = true; go.textContent = '이미지 만드는 중…'; go.className = 'main'; note.textContent = ''; if (!box.open) box.showModal(); box.scrollTop = 0;
    try { const b = await draw(photo, name, maker); if (me !== turn) return; file = new File([b], 'gaiwan-story.jpg', { type: 'image/jpeg' }); url = URL.createObjectURL(b); img.src = url; img.alt = `${name} 스토리용 이미지`; go.disabled = false; go.textContent = phone() ? '저장하거나 공유하기' : '이미지 저장'; note.textContent = '그림을 길게 눌러 저장해도 돼요.'; if (!matchMedia('(pointer: coarse)').matches) note.textContent = '세로 1080×1920 크기예요.'; }
    catch { if (me !== turn) return; go.textContent = '이미지를 만들지 못했어요'; }
  };
}
