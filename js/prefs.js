// 설정: 소리 크기, 공방의 빛, 그림 품질, 글자 크기, 저절로 돌기, 손동작 안내. 이 브라우저에만 기억한다.
// 처음 값은 모두 원래 공방 그대로다
const KEY = 'gaiwan-prefs-v1', FIRST = { sfx: 70, music: 70, light: 'day', quality: 'auto', text: 'normal', spin: 'on', hint: 'on' };
const PICK = {
  light: ['공방의 빛', [['day', '오후 햇살'], ['clear', '맑은 낮'], ['dusk', '노을'], ['night', '등불 켠 밤']]],
  quality: ['그림 품질', [['auto', '자동'], ['light', '가볍게'], ['fine', '선명하게']], '화면이 느리면 ‘가볍게’로 바꿔 보세요.'],
  text: ['글자 크기', [['normal', '보통'], ['big', '크게']]],
  spin: ['그릇이 저절로 돌기', [['on', '켜기'], ['off', '끄기']]],
  hint: ['손동작 안내', [['on', '켜기'], ['off', '끄기']], '만드는 방법을 손 모양으로 보여 줘요.'],
};
export const now = { ...FIRST };
try { const q = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k of ['sfx', 'music']) if (Number.isFinite(q[k])) now[k] = Math.max(0, Math.min(100, Math.round(q[k]))); for (const k in PICK) if (PICK[k][1].some(a => a[0] === q[k])) now[k] = q[k]; } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(now)); } catch {} };
export function prefs({ A, S, sfx, toast, songs }) {
  const box = document.getElementById('prefs'), body = document.getElementById('prefList');
  const use = { sfx: v => A.volume('sfx', v), music: v => A.volume('music', v), light: v => S.daylight(v), quality: v => S.quality(v), text: v => { document.body.dataset.text = v; } };
  const apply = k => use[k]?.(now[k]), all = () => Object.keys(FIRST).forEach(apply);
  const range = (k, n) => `<label>${n}<output id="pf-${k}">${now[k]}</output><input type="range" min="0" max="100" step="5" value="${now[k]}" data-k="${k}"></label>`;
  const pick = k => { const [n, list, say] = PICK[k]; return `<div role="group" aria-label="${n}"><h3>${n}</h3><div class="seg${list.length > 3 ? ' four' : ''}">${list.map(([v, t]) => `<button type="button" data-k="${k}" data-to="${v}" aria-pressed="${now[k] === v}">${t}</button>`).join('')}</div>${say ? `<p class="soft">${say}</p>` : ''}</div>`; };
  // 위쪽 소리 단추로 껐다 켠 것도 여기에 맞춘다
  const paint = () => { for (const k of ['sfx', 'music']) now[k] = A.state[k] ? A.vol[k] : 0; body.innerHTML = `${range('sfx', '효과음 크기')}${range('music', '음악 크기')}<button type="button" data-do="songs">배경음악 고르기</button>${Object.keys(PICK).map(pick).join('')}<button type="button" data-do="reset">처음 설정으로 되돌리기</button>`; };
  body.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; now[k] = +e.target.value; document.getElementById('pf-' + k).textContent = now[k]; A.wake(); apply(k); });
  body.addEventListener('change', e => { if (!e.target.dataset.k) return; store(); if (e.target.dataset.k === 'sfx') sfx('lid'); });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; A.wake();
    if (b.dataset.do === 'songs') { sfx('tap'); box.close(); songs(); return; }
    if (b.dataset.do === 'reset') { Object.assign(now, FIRST); A.state.sfx = A.state.music = true; store(); all(); paint(); sfx('tap'); toast('처음 설정으로 되돌렸어요'); body.querySelector('[data-do=reset]').focus(); return; }
    const { k, to } = b.dataset; now[k] = to; store(); apply(k); sfx('tap'); for (const q of body.querySelectorAll(`button[data-k=${k}]`)) q.setAttribute('aria-pressed', q === b);
  });
  all(); return { open() { paint(); box.showModal(); box.scrollTop = 0; } };
}
