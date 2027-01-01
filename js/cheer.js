// 금속 메달 그림과, 새로 이룬 것을 알리는 작은 카드
import * as Fun from './fun.js';
import { sfx } from './sound.js';
// 갈래마다 새기는 그림: 솜씨, 불, 무늬, 찻자리, 전시장, 꾸준함
const ICON = ['<path d="M5 9h14c0 5-2.500 8-7 8S5 14 5 9zM8 17.500h8M7 9c1-2.500 2.800-3.500 5-3.500S16 6.500 17 9M10.800 5.500V4h2.400v1.500"/>', '<path d="M12 3.500c.5 3.500 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3.200 2-4 .2 1.500.8 2.200 1.600 2.500C10.200 9 10.500 6 12 3.500z"/>', '<path d="M12 9.500c-1.800-2-1.600-5 0-6 1.600 1 1.800 4 0 6zM14.400 11.200c.6-2.600 3.300-3.800 5.100-3.300-.2 1.900-2.300 4-5.100 3.300zM13.500 14c2.700.3 4.300 2.700 4 4.600-1.900.2-4.500-1.600-4-4.600zM10.500 14c.5 3-2.100 4.800-4 4.600-.3-1.900 1.300-4.300 4-4.600zM9.600 11.200c-2.800.7-4.900-1.400-5.100-3.300 1.800-.5 4.500.7 5.100 3.300z"/><circle cx="12" cy="12" r="1.700"/>', '<path d="M6 19C4 11 9 5 19 5c.5 9-4.500 14.500-11 12.500M6 19c2-5 5-8 9-10"/>', '<path d="M5 19h14M6.500 19v-9h11v9M4.500 10L12 4.500 19.500 10zM10 13v6M14 13v6"/>', '<circle cx="12" cy="12" r="3.600"/><path d="M12 4v2.200M12 17.800V20M4 12h2.200M17.800 12H20M6.300 6.300l1.600 1.600M16.100 16.100l1.600 1.600M17.700 6.300l-1.600 1.600M7.900 16.100l-1.600 1.600"/>'];
export const medal = (lv, c, hid) => `<span class="medal m${lv}" aria-hidden="true">${hid ? '<b translate="no">?</b>' : `<svg viewBox="0 0 24 24">${ICON[c]}</svg>`}</span>`;
let box, t1, t2; export const hide = () => { clearTimeout(t1); clearTimeout(t2); box?.classList.remove('show'); };
// 작품이나 찻잔을 가리지 않게 잠깐 기다렸다가 아래쪽에 한 번만 띄운다. 알릴 메달이 없으면 짧은 글만 보인다
export function cheer(toast, text, wait = 900) {
  const a = Fun.news(); if (!a.length) { if (text) toast(text); return; }
  if (!box) { box = document.createElement('button'); box.type = 'button'; box.id = 'cheer'; box.onclick = hide; document.body.append(box); const live = document.createElement('div'); live.id = 'cheerSay'; live.setAttribute('role', 'status'); document.body.append(live); }
  hide(); const q = a[0]; t1 = setTimeout(() => { box.innerHTML = `${medal(q.lv, q.c)}<span><small>${q.t}</small><b>${q.n}</b>${q.g ? `<em>선물: ${q.g}</em>` : ''}${a.length > 1 ? `<em>그 밖에 ${a.length - 1}가지를 더 이뤘어요</em>` : ''}</span>`; document.getElementById('cheerSay').textContent = q.n; document.getElementById('toast').classList.remove('show'); box.classList.add('show'); sfx('bell'); t2 = setTimeout(hide, 6000); }, wait);
}
