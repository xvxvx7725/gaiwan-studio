// 방문 기록(Google 애널리틱스). 묻지 않고 세며, 거절한 브라우저에서는 불러오지 않는다. 먼저 동의를 받아야 하는 유럽에서만 첫 화면에서 묻고, 설정 창에 바꾸는 단추를 둔다. 만든 개완이나 별명은 보내지 않는다.
// 파일 이름에 통계를 뜻하는 말을 쓰지 않는다. 광고 차단기가 이 파일을 막으면 게임까지 멈추기 때문이다.
const KEY = 'gaiwan-guest-v1', TAG = 'GTM-P3RLVR62', GA = 'G-Q11KG9PGB6', off = !!window.claude?.use || location.hostname === 'localhost';
let on = false, loaded = false; const came = location.search; const $ = id => document.getElementById(id), read = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
function gtag() { window.dataLayer.push(arguments); }
function load() {
  on = true; window['ga-disable-' + GA] = false; if (loaded) return; loaded = true; window.dataLayer = window.dataLayer || [];
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  // 주소 뒤에 붙은 것 가운데 어디서 왔는지 알리는 꼬리표만 남긴다
  const u = new URL(location.pathname, location.origin); for (const [k, v] of new URLSearchParams(came)) if (k.startsWith('utm_')) u.searchParams.set(k, v);
  gtag('set', { page_location: u.href, page_title: 'gaiwan-studio' }); gtag('js', new Date()); window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtm.js?id=' + TAG }));
}
function stop() { on = false; window['ga-disable-' + GA] = true; for (const c of document.cookie.split(';')) { const n = c.split('=')[0].trim(); if (/^_ga/.test(n)) for (const d of ['', ';domain=' + location.hostname, ';domain=.' + location.hostname]) document.cookie = `${n}=;max-age=0;path=/${d}`; } }
// 만들기 단계. 이름은 make_start, make_wheel … make_finish, make_exhibit
export const step = (what, easy) => { if (on) gtag('event', 'make_' + what, { game_lang: document.documentElement.dataset.lang, ...(easy !== undefined && { path: easy ? 'easy' : 'full' }) }); };
if (!off) {
  const eu = /^(Europe|Arctic)\/|^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe|Faeroe)|^Asia\/(Nicosia|Famagusta)|^Africa\/Ceuta/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''), show = ask => { $('guest').hidden = !ask; $('guestSet').hidden = ask || !eu; }, pick = v => { try { localStorage.setItem(KEY, v); } catch {} v === 'yes' ? load() : stop(); show(false); };
  $('guestYes').onclick = () => pick('yes'); $('guestNo').onclick = () => pick('no'); $('guestSet').onclick = () => show(true); const v = read(); show(!v && eu); if (v === 'yes' || !v && !eu) load();
}
