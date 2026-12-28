// 손에 쥔 도구 모양의 커서. 마우스에서만 보인다(손가락으로 만질 때는 커서가 없다).
const memo = {}, make = (id, x, y, body, back = 'grab') => memo[id] ||= `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#fff" stroke-width="6.500">${body.replace(/fill="[^"]*"/g, 'fill="#fff"').replace(/stroke(-width)?="[^"]*"/g, '')}</g><g stroke="#17233f" stroke-width="1.900">${body}</g></svg>`)}") ${x} ${y}, ${back}`;
const WOOD = '#d9a566', IRON = '#c3cad3', stick = '<path fill="#d9a566" d="M17 23 35 5c2-2 6 1.500 4 4L21 27z"/>';
const all = {
  // 물감이 묻은 붓. 끝이 닿는 자리다
  brush: c => make('brush' + c, 4, 40, `${stick}<path fill="${IRON}" d="M14 26l4-4 4 4-4 4z"/><path fill="${c}" d="M4 40c1-7 4-11 10-14l4 4c-3 6-7 9-14 10z"/>`, 'crosshair'),
  wide: c => make('wide' + c, 6, 38, `${stick}<path fill="${IRON}" d="M12 24l5-5 8 8-5 5z"/><path fill="${c}" d="M12 24l8 8-7 8-9-9z"/>`, 'crosshair'),
  needle: () => make('needle', 4, 40, `${stick}<path stroke-width="2.600" d="M4 40l13-13"/>`, 'crosshair'),
  pencil: () => make('pencil', 4, 40, '<path fill="#e9b94a" d="M10 27 31 6l7 7-21 21z"/><path fill="#f6e3c0" d="M10 27l7 7-13 6z"/><path fill="#17233f" d="M6 35l3 3-5 2z"/>', 'crosshair'),
  eraser: () => make('eraser', 9, 35, '<path fill="#f4b9b4" d="M5 30l9-9 12 12-5 5h-8z"/><path fill="#1c3d8c" d="M14 21 28 7l12 12-14 14z"/>', 'crosshair'),
  stamp: c => make('stamp' + c, 22, 40, `<path fill="${WOOD}" d="M17 5h10l-1 12 3 7H15l3-7z"/><path fill="${c}" d="M9 24h26v8H9z"/><path d="M12 37h20"/>`, 'crosshair'),
  pail: c => make('pail' + c, 8, 38, `<path fill="${WOOD}" d="M18 8l20 9-7 18-20-10z"/><path fill="${c}" d="M18 8 9 19c-3 6-3 12-1 19 3-5 3-9 3-13z"/><path d="M20 9c5-7 16-4 17 7"/>`, 'crosshair'),
  ladle: c => make('ladle' + c, 8, 38, `<path stroke-width="3.200" d="M23 21 39 4"/><path fill="${IRON}" d="M7 18c4 10 15 13 20 5-6 1-13-1-20-5z"/><path fill="${c}" d="M7 18c-2 7-2 13 1 20 3-6 3-10 3-15z"/>`, 'crosshair'),
  knife: () => make('knife', 9, 35, '<path fill="#d9a566" d="M18 22 36 4l4 4-18 18z"/><circle cx="12" cy="31" r="7.500" stroke-width="3"/>'),
  fan: () => make('fan', 17, 15, '<path fill="#f7f3e6" d="M17 3c9 0 15 6 15 13s-6 13-15 13S3 23 3 16 8 3 17 3z"/><path stroke="#1c3d8c" d="M17 28V5M17 28 8 9M17 28l10-18"/><path fill="#d9a566" d="M23 27l4-3 13 15-4 3z"/>'),
  sponge: () => make('sponge', 20, 24, '<path fill="#efc95f" d="M6 17c6-8 25-9 31-1 4 7 1 17-6 18-8 1-15 1-22-1-6-2-7-11-3-16z"/><circle cx="15" cy="21" r="1.500"/><circle cx="24" cy="18" r="1.500"/><circle cx="29" cy="26" r="1.500"/><circle cx="19" cy="28" r="1.500"/>'),
  finger: () => make('finger', 14, 5, '<path fill="#f7dcc4" d="M11 26V7c0-5 6-5 6 0v13l12 3c4 1 6 4 5 8l-2 7H16L6 27c-2-4 2-6 5-1z"/>'),
  palm: () => make('palm', 21, 20, '<path fill="#f7dcc4" d="M10 25V12c0-4 5-4 5 0V8c0-4 5-4 5 0V7c0-4 5-4 5 0v3c0-4 5-4 5 0v15l3-4c2-3 6-1 4 2l-7 12c-2 4-4 5-8 5h-4c-6 0-8-5-8-13z"/><path d="M15 12v9M20 8v13M25 10v11"/>'),
  pinch: () => make('pinch', 11, 11, '<path fill="#f7dcc4" d="M10 9c5-2 8 1 10 5l6 1c8 1 12 6 12 13l-6 11-12-8c-6-2-9-5-10-10l-3-6c-1-3 1-5 3-6z"/><path d="M10 21c3-3 6-4 10-3M20 14l-4 3"/>'),
  bit: c => make('bit' + c, 10, 10, `<path fill="${c}" d="M10 2l2.500 5 5.500.8-4 4 1 5.500-5-2.600-5 2.600 1-5.500-4-4L7.500 7z"/><path fill="#f7dcc4" d="M19 20c4-2 8 0 11 2 6 2 10 7 10 12l-4 7-13-7c-5-2-8-8-4-14z"/>`),
  log: () => make('log', 22, 24, '<path fill="#8a5a3a" d="M9 15 33 9c5 1 7 12 2 15L11 31z"/><ellipse fill="#e2bd8a" cx="10" cy="23" rx="6" ry="8"/><path d="M10 19c3 2 3 6 0 8M20 17l10-3"/>'),
  gate: () => 'ew-resize',
  kettle: () => make('kettle', 22, 24, '<path fill="#4b5058" d="M10 22c0-5 22-5 22 0l1 12c0 4-24 4-24 0z"/><path fill="#4b5058" d="M32 26c4 0 4-7 9-8l1 3c-4 2-4 11-10 12z"/><path stroke-width="3" d="M11 21C9 5 33 5 31 21"/>'),
  scoop: () => make('scoop', 20, 24, '<path fill="#fbfaf6" d="M3 20c10 4 26 4 38-2-1 12-9 17-19 17S4 30 3 20z"/><path fill="#8da04c" d="M12 20c3-6 7-7 10-3 4-5 8-3 9 2-6 2-13 3-19 1z"/>'),
  jug: () => make('jug', 20, 24, '<path fill="#e9f3f3" d="M9 9h21l6-2-5 8v18c0 5-20 5-20 0V15z"/><path fill="#dba845" d="M11 21h20v12c0 5-20 5-20 0z"/><path d="M10 14c-8 0-8 14 1 14"/>'),
  cup: () => make('cup', 22, 24, '<path fill="#fbfaf6" d="M6 14h32c0 11-6 18-10 19v4H16v-4C12 32 6 25 6 14z"/><path fill="#dba845" d="M9 18h26c-3 4-23 4-26 0z"/>'),
};
export const cursor = (name, c = '#1c3d8c') => all[name] ? all[name](c) : name;
