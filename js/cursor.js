// 윈도우 커서처럼 흰 바탕에 검은 테만 두른 단순한 커서. 마우스에서만 보인다.
// 고르고 잡고 밀 때는 윈도우와 브라우저가 가진 커서를 그대로 쓰고, 그리는 도구만 같은 모습으로 그린다
const memo = {}, BK = '#000', one = (d, fill = '#fff', w = 1.5) => `<path d="${d}" fill="${fill}" stroke="${BK}" stroke-width="${w}"/>`, ln = (d, w = 1.5, c = BK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
// 선만 있는 것은 흰 줄을 깔고 검은 줄을 얹는다
const both = (d, w = 2) => ln(d, w + 2.6, '#fff') + ln(d, w), CROSS = both('M16 3V12M16 20V29M3 16H12M20 16H29', 1.6);
const ROD = one('M9.500 18.500 23 5C25 3 29 7 27 9L13.500 22.500Z'), hand = 'M11 15.500V5.300C11 2.600 15 2.600 15 5.300V13L15 11.800C15 9.600 18.600 9.600 18.600 11.800V13.400C18.600 11.400 22 11.400 22 13.600V15C22 13.300 25 13.300 25 15.400V21C25 26.500 22 29 17.500 29 13.500 29 11.800 27.200 10 24.200L6.300 18.300C5 16.100 7.700 14.300 9.300 16.100L11 18Z', point = one(hand) + ln('M15 13V18M18.600 13.600V18M22 15V18.500', 1.2);
// 이름: 윈도우 커서 이름 하나, 또는 [닿는 자리 x, y, 그림(물감 색), 그림을 못 쓸 때의 커서]
const all = {
  orbit: 'default', finger: 'pointer', look: 'pointer', palm: 'grab', fist: 'grabbing', pinch: 'grab', log: 'grab', lid: 'ns-resize', gate: 'ew-resize', kettle: 'grab', scoop: 'grab', jug: 'grab', cup: 'grab',
  inward: [13, 3, () => point + both('M1.500 4H6.500M4.500 2 6.500 4 4.500 6M25 4H20M22 2 20 4 22 6', 1.3), 'pointer'],
  outward: [13, 3, () => point + both('M6.500 4H1.500M3.500 2 1.500 4 3.500 6M20 4H25M23 2 25 4 23 6', 1.3), 'pointer'],
  pencil: [3, 29, () => ROD + one('M9.500 18.500 13.500 22.500 3 29Z') + one('M5.700 24.200 7.600 26.200 3 29Z', BK, 1) + ln('M20 8 24 12', 1.3), 'crosshair'],
  brush: [3, 29, c => ROD + one('M9.500 18.500 13.500 22.500C12.500 26.500 8.500 29 3 29 3 23.500 5.500 19.500 9.500 18.500Z', c), 'crosshair'],
  wide: [4, 28, c => one('M14 12.500 22.500 4C24.500 2 30 7.500 28 9.500L19.500 18Z') + one('M9 12 20 23 15.500 27.500 4.500 16.500Z', '#d9d9d9') + one('M4.500 16.500 15.500 27.500 4 28.500Z', c), 'crosshair'],
  needle: [3, 29, () => both('M3.500 28.500 12 20', 1.4) + ROD, 'crosshair'],
  knife: [3, 29, () => one('M14 14 24 4C26 2 30 6 28 8L18 18Z', '#555') + one('M14 14 18 18 8 27.500 3 29 5 23Z'), 'crosshair'],
  eraser: [6, 26, () => one('M4 20.500 19 5.500 28 14.500 15 27.500H10Z') + one('M4 20.500 10.500 14 19.500 23 15 27.500H10Z', '#f4a9a8'), 'crosshair'],
  sponge: [16, 16, () => one('M6 9H26C28 9 29 10 29 12V21C29 23 28 24 26 24H6C4 24 3 23 3 21V12C3 10 4 9 6 9Z', '#ffe08a') + '<circle cx="9" cy="14" r="1.500"/><circle cx="16" cy="18.500" r="1.800"/><circle cx="23" cy="13.500" r="1.500"/><circle cx="22.500" cy="20" r="1.100"/><circle cx="9.500" cy="20" r="1.100"/>', 'grab'],
  fan: [14, 11, () => both('M18 17 27 28', 3) + one('M14 2.500A10 9.500 0 1 1 13.990 2.500Z') + ln('M18 18.500 8 7M18 18.500 14 5M18 18.500 20 6', 1.1), 'grab'],
  stamp: [16, 16, c => CROSS + `<circle cx="25" cy="25" r="4.500" fill="${c}" stroke="#fff" stroke-width="3.600"/><circle cx="25" cy="25" r="4.500" fill="${c}" stroke="#000" stroke-width="1.400"/>`, 'crosshair'],
  bit: [3, 3, c => one('M3 3V21.500L7.500 17.500 10.500 24.500 14 23 11 16H17Z') + `<circle cx="23" cy="23" r="5.500" fill="${c}" stroke="#000" stroke-width="1.500"/>`, 'copy'],
  pail: [4, 27, c => one('M13 4 28 15 18 27 6 14.500Z') + ln('M13 4C12 1.500 16.500 1 18 7.500L18.500 12', 1.5) + one('M6 14.500C3.500 19 2 22.500 2 25 2 29 7 29 7 25 7 22 6.500 18 6 14.500Z', c), 'crosshair'],
  ladle: [5, 27, c => both('M17 14 28 3', 2.4) + one('M5 12H21C21 18 18 21 13 21S5 18 5 12Z') + one('M5 14C2.500 19 2 22 2 24.500 2 28.500 8 28.500 8 24.500 8 21.500 7 18 5 14Z', c), 'crosshair'],
  dropper: [3, 29, c => one('M6.500 20 17 9.500 22.500 15 12 25.500 7 26.500 3 29 5.500 25Z') + one('M6 21.500 9.500 18 17 20.500 12 25.500 7 26.500 3 29 5.500 25Z', c, 1.2) + one('M14.500 8 16.500 6 19 8.500 22.500 4.500C25.500 1.500 30.500 6.500 27.500 9.500L23.500 13 26 15.500 24 17.500Z', '#333'), 'crosshair'],
};
export const cursor = (name, c = '#1c3d8c') => { const q = all[name]; if (!q) return name; if (!q.pop) return q; return memo[name + (q[2].length ? c : '')] ||= `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round">${q[2](c)}</svg>`)}") ${q[0]} ${q[1]}, ${q[3]}`; };
export const NAMES = Object.keys(all);
// 그림판 밖에서 쓰는 커서: 작품 들여다보기, 내 무늬 그리기
for (const [k, n] of [['look', 'look'], ['line', 'brush'], ['fill', 'wide']]) document.documentElement.style.setProperty('--cur-' + k, cursor(n));
