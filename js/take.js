// 인스타그램 같은 앱 안의 브라우저는 그림 저장을 막는다. 만든 개완을 주소에 담아 크롬이나 사파리로 옮긴다.
// 주소의 # 뒤에만 담으므로 서버로 보내지지 않는다.
const UA = navigator.userAgent, ANDROID = /Android/i.test(UA), KEY = '#take=';
export const inApp = /Instagram|Barcelona|FBAN|FBAV|KAKAOTALK|NAVER\(inapp|\bLine\//i.test(UA);
const flow = async (bytes, way) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(way)).arrayBuffer());
// 자료를 눌러 담아 주소에 쓸 수 있는 글자로 바꾼다
export async function zip(q) { const a = await flow(new TextEncoder().encode(JSON.stringify(q)), new CompressionStream('deflate-raw')); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export async function pack(model, maker = '') {
  let lang = ''; try { lang = localStorage.getItem('gaiwan-lang-v1') || ''; } catch {} // 고른 언어도 함께 옮긴다
  return location.origin + location.pathname + (/^[a-z]{2}$/.test(lang) ? '?lang=' + lang : '') + KEY + await zip({ model, maker });
}
// 옮겨 온 개완. 없으면 null. 내용은 받는 쪽에서 model.js의 clean으로 다시 검사한다
export async function unpack(hash) {
  const q = hash.startsWith(KEY) ? await unzip(hash.slice(KEY.length)) : null; return q && { model: q.model, maker: String(q.maker || '').slice(0, 12) };
}
// 너무 크게 부푸는 것은 풀지 않는다
export async function unzip(z) {
  if (z.length > 400000) return null; const s = atob(z.replace(/-/g, '+').replace(/_/g, '/')), r = new Blob([Uint8Array.from(s, c => c.charCodeAt())]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), bits = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > 3e6) { r.cancel(); return null; } bits.push(value); } return JSON.parse(await new Blob(bits).text());
}
// 바깥 브라우저로 여는 주소. 방법이 없는 앱이면 ''
export function outside(url) {
  if (ANDROID) return url.replace(/^https?:/, 'intent:') + `#Intent;scheme=${url.split(':')[0]};action=android.intent.action.VIEW;end`; const q = encodeURIComponent(url);
  return /Instagram/i.test(UA) ? 'instagram://extbrowser/?url=' + q : /Barcelona/i.test(UA) ? 'barcelona://extbrowser/?url=' + q : /KAKAOTALK/i.test(UA) ? 'kakaotalk://web/openExternal?url=' + q : '';
}
