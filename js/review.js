// 다 구운 개완을 항목마다 재어 평가한다. 화면은 모른다. 꾸밈은 취향이라 점수에 넣지 않는다.
import { CLAYS, clamp, smooth, glazeName, LACQ } from './data.js';
import { KEYS, KO, SHRINK, stats, inner, lidFit } from './shape.js';
import { result } from './model.js';

// [a, b] 안이면 1, 바깥으로 갈수록 줄어 lo, hi에서 0
const band = (x, a, b, lo, hi) => x < a ? smooth(lo, a, x) : x > b ? smooth(hi, b, x) : 1;
const f1 = v => v.toFixed(1), WAIT = { clay: '흙 다시 밀기', wheel: '물레로 가기', trim: '깎으러 가기', hand: '빚으러 가기', glaze: '유약 고치기', kiln: '다시 굽기' };
// 알맞은 구간 안에서도 한가운데가 1, 끝으로 가면 0.9. 눈금 끝에 닿은 쪽은 깎지 않는다
const fine = (x, [a, b], r) => { const w = (b - a) / 4; return 1 - .1 * Math.max(a > r[0] ? smooth(a + w, a, x) : 0, b < r[1] ? smooth(b - w, b, x) : 0); };
// 눈금자 하나로 재는 항목. r: [눈금 처음, 끝], ok: 알맞은 구간, z: 0점이 되는 두 끝, say: [모자람, 알맞음, 지나침]
const gauge = (n, x, val, r, ok, z, say, to, w = 1) => ({ n, val, s: band(x, ...ok, ...z) * fine(x, ok, r), say: say[x < ok[0] ? 0 : x > ok[1] ? 2 : 1], g: { x: clamp((x - r[0]) / (r[1] - r[0])), a: clamp((ok[0] - r[0]) / (r[1] - r[0])), b: clamp((ok[1] - r[0]) / (r[1] - r[0])) }, to, w });
const plain = (n, val, s, say, to, w = 1) => ({ n, val, s, say, to, w });

const catScore = c => { const W = c.items.reduce((a, q) => a + q.w, 0), m = c.items.reduce((a, q) => a + q.s * q.w, 0) / W, low = Math.min(...c.items.map(q => 1 - (1 - q.s) * Math.min(1, q.w))); return m * .75 + low * .25; };
// 뚜껑을 덮을 수 없으면 다른 데가 좋아도 개완으로 쓰기 어렵다
const totalOf = cs => cs.reduce((a, c) => a + catScore(c) * c.w, 0) / cs.reduce((a, c) => a + c.w, 0) * (1 - .15 * (1 - smooth(0, .3, cs[1].items.find(q => q.n === '뚜껑 크기').s)));

export function review(g) {
  const f = g.fire, r = result(g), P = g.parts, St = Object.fromEntries(KEYS.map(k => [k, stats(P[k])])), B = St.bowl, mm = 10 * SHRINK, K = CLAYS[g.clay.type], zs = K.pure, yx = /^(zisha|zhuni|duanni)$/.test(g.clay.type), G = g.gl, over3 = g.str.some(s => s.L === 3 && !s.e), bare = G.none || g.thick < .05;

  const wall = KEYS.map(k => gauge(`${KO[k]} 벽 두께`, St[k].avg * mm, `${f1(St[k].avg * mm)}mm`, [0, 6], [1.6, 3.2], [.5, 6.5], ['얇아서 가볍지만 깨지기 쉽고 열이 바로 전해져요.', '가볍고 단단한 두께예요.', '두꺼워서 묵직하고 찻물이 빨리 식어요.'], St[k].avg * mm < 1.6 ? 'wheel' : 'trim', k === 'bowl' ? 1.3 : .7));
  const even = KEYS.map(k => gauge(`${KO[k]} 고른 정도`, St[k].even * 100, `${Math.round(St[k].even * 100)}%`, [0, 100], [70, 100], [15, 101], ['아래와 위의 두께 차이가 커서 구울 때 휘기 쉬워요.', '벽이 아래부터 위까지 고르게 이어져요.', ''], 'trim', k === 'bowl' ? 1 : .5));
  const thin = KEYS.reduce((a, k) => St[k].min < St[a].min ? k : a, 'bowl'), tm = St[thin].min * mm;
  const body = { k: 'body', n: '흙과 벽', w: 20, items: [
    gauge('반죽', 12 - g.air, g.air > .5 ? `공기 방울 ${Math.ceil(g.air)}개` : '공기 없음', [0, 12], [11, 12], [0, 13], ['꼬막밀기가 모자라 흙 속에 공기가 남았어요.', '공기가 다 빠져 결이 고와요.', ''], 'clay'), ...wall, ...even,
    gauge('가장 얇은 곳', tm, `${KO[thin]} ${f1(tm)}mm`, [0, 4], [1.2, 4], [.4, 40], ['너무 얇은 곳이 있어 그 자리가 약해요.', '유난히 약한 곳이 없어요.', ''], 'wheel', .8)] };

  const deg = Math.asin(clamp(B.flare, -1, 1)) * 180 / Math.PI, L = lidFit(P), rim = B.rim * 2 * SHRINK, kn = P.lid.f, kd = kn.r * 2 * SHRINK, sr = P.saucer.P.at(-1)[0] / B.rim, seat = P.bowl.f.r / inner(P.saucer)[0][0], foot = P.bowl.f.r * 2 / B.H;
  const use = { k: 'use', n: '모양과 쓰임', w: 28, items: [
    gauge('담기는 양', B.ml, `${Math.round(B.ml)}ml`, [0, 300], [100, 150], [25, 380], ['흔한 개완보다 작아요. 진한 차를 조금씩 마시기 좋아요.', '개완에서 가장 흔한 크기예요.', '흔한 개완보다 커서 가득 채우면 무거워요.'], 'wheel', 1.2),
    gauge('입지름', rim, `${f1(rim)}cm`, [4, 18], [8, 11], [4.5, 17], ['입이 좁아 찻잎을 넣고 꺼내기 불편해요.', '엄지와 가운데손가락으로 잡기 좋은 너비예요.', '입이 넓어 한 손으로 잡기 벅차요.'], 'wheel'),
    gauge('벌어진 입술', deg, deg > 0 ? `바깥으로 ${Math.round(deg)}도` : '벌어지지 않음', [-20, 80], [25, 65], [-70, 95], ['입술이 곧게 서서 손끝이 뜨거워요.', '입술이 벌어져 손끝이 찻물에서 멀어요.', '입술이 너무 누워 따를 때 물이 옆으로 퍼져요.'], 'wheel', 1.2),
    L.over ? gauge('뚜껑 크기', L.q * 100, `잔 입의 ${Math.round(L.q * 100)}%`, [60, 130], [96, 110], [84, 123], ['뚜껑이 작아 입을 다 덮지 못해요.', '오므라든 잔 입을 꼭 덮어 줘요.', '뚜껑이 커서 잔 입에서 겉돌아요.'], 'wheel', 1.5) : gauge('뚜껑 크기', L.q * 100, L.q > 1 ? '잔보다 큼' : `잔 안지름의 ${Math.round(L.q * 100)}%`, [60, 110], [86, 96.5], [74, 101], ['뚜껑이 작아 깊이 내려앉고 틈으로 찻잎이 새요.', '잔 안에 꼭 맞게 얹혀서 찻잎을 잘 막아요.', '뚜껑이 꽉 끼거나 들어가지 않아 비스듬히 열기 힘들어요.'], 'wheel', 1.5),
    gauge('뚜껑 손잡이', kd, `지름 ${f1(kd)}cm, 높이 ${f1(kn.h * mm)}mm`, [.8, 6], [1.8, 3.8], [.8, 7.5], ['손잡이가 가늘어 미끄러지기 쉬워요.', '손가락으로 누르기 좋은 크기예요.', '손잡이가 넓어 손가락이 뚜껑에 닿아요.'], 'trim', .6),
    gauge('받침 너비', sr, `잔 입의 ${f1(sr)}배`, [.6, 2.2], [1.1, 1.6], [.7, 2.3], ['받침이 좁아 넘친 차를 받지 못해요.', '넘친 차를 받고 손으로 들기도 좋아요.', '받침이 넓어 자리를 많이 차지해요.'], 'wheel', .8),
    gauge('받침 홈', seat * 100, seat > 1 ? '굽이 홈보다 큼' : `홈의 ${Math.round(seat * 100)}%`, [20, 130], [50, 95], [15, 125], ['잔 굽이 작아 받침 위에서 미끄러져요.', '받침 가운데가 잔 굽을 잘 잡아 줘요.', '잔 굽이 커서 받침 가운데에 앉지 못해요.'], 'trim', .7),
    gauge('안정감', foot, `굽이 높이의 ${f1(foot)}배`, [.2, 1.8], [.5, 1.2], [.2, 2.4], ['키에 비해 굽이 좁아 넘어지기 쉬워요.', '굽 너비와 키가 잘 어울려 안정적으로 서요.', '굽이 넓어 묵직하고 둔해 보여요.'], 'trim', .8)] };

  { const q = use.items[3]; if (L.no === 'small') Object.assign(q, { s: 0, val: '잔 속에 빠짐', say: '뚜껑이 너무 작아 잔 속으로 빠졌어요. 집어 올릴 수 없어요.' }); }
  const th = Math.round(g.thick * 100), glaze = { k: 'glaze', n: '유약', w: 16, items: bare
    ? [plain('입힌 유약', over3 ? '덧바른 유약만' : '없음', K.bare || over3 ? 1 : .65, yx ? '자사는 유약 없이 구워 흙빛을 그대로 봐요.' : zs ? '유약 대신 겉을 갈아 윤을 냈어요.' : K.bare ? '유약 없이 구워 흙과 돌 알갱이가 그대로 보여요.' : over3 ? '필요한 곳에만 유약을 얹었어요.' : '유약이 없어 차가 조금씩 스며들고 색이 배어요.', 'glaze')]
    : [gauge('유약 두께', th, `${th}%`, [0, 100], [28, 64], [2, 112], ['유약이 얇아 색이 옅고 표면이 거칠어요.', '색과 윤기가 알맞게 올라왔어요.', '유약이 두꺼워 아래로 흐르거나 뭉쳐요.'], 'glaze', 1.2),
      plain('굽바닥 닦기', g.wiped ? '닦음' : '안 닦음', g.wiped ? 1 : .1, g.wiped ? '굽바닥에 유약이 남지 않았어요.' : '유약이 녹아 가마 바닥에 붙었던 자국이 남았어요.', 'glaze'),
      plain('유약과 흙', yx ? '자사에 유약' : zs ? '갈아 낼 겉에 유약' : '잘 맞음', zs ? .75 : 1, yx ? '자사는 유약을 입히면 고유한 흙빛이 가려져요.' : zs ? '유약을 입히면 갈아 낸 흙의 윤이 가려져요.' : '이 흙에 흔히 쓰는 유약이에요.', 'glaze', .5)] };

  const R = f.R, cu = !bare && !G.hx && G.cu > .15, fe = !bare && !G.hx && G.fe >= .4 && G.fe <= 3, how = R > .62 ? '환원' : R < .3 ? '산화' : '중간', pct = `${how}, 환원 정도 ${Math.round(R * 100)}%`;
  const air = K.both && bare ? plain('불의 성질', pct, R > .62 || R < .3 ? 1 : .7, R > .62 ? '환원불에서 흙이 검게 구워졌어요.' : R < .3 ? '산화불에서 흙이 붉게 구워졌어요.' : '두 불이 섞여 붉은빛과 검은빛 사이로 나왔어요.', 'kiln')
    : K.bare && bare ? plain('불의 성질', pct, band(R, 0, .3, -1, 1.25), g.clay.type === 'zisha' ? R < .3 ? '산화불이 자사의 붉은빛을 살렸어요.' : '산소가 모자라 자사의 붉은빛이 검붉게 어두워졌어요.' : R < .3 ? '산화불이 흙의 따뜻한 빛을 살렸어요.' : '산소가 모자라 흙빛이 어둡게 가라앉았어요.', 'kiln')
    : cu ? plain('불의 성질', pct, R > .62 || R < .3 ? 1 : .3, R > .62 ? '환원불에서 구리가 붉은 진사로 피었어요.' : R < .3 ? '산소가 넉넉해 구리가 초록으로 나왔어요.' : '환원이 어중간해 구리가 덜 붉고 탁해졌어요.', 'kiln')
    : fe ? plain('불의 성질', pct, R > .55 || R < .3 ? 1 : .55, R > .55 ? '환원불에서 철이 푸른빛을 냈어요.' : R < .3 ? '산화불이라 철이 맑은 누런빛으로 나왔어요.' : '환원이 모자라 푸른빛도 누런빛도 흐릿해요.', 'kiln')
    : plain('불의 성질', pct, 1, '이 흙과 유약은 어느 불에서도 제 색이 나와요.', 'kiln', .5);
  const dif = Math.round(f.peak - r.best), fire = { k: 'fire', n: '불 때기', w: 20, items: [
    gauge('최고 온도', dif, `${Math.round(f.peak).toLocaleString()}℃, ${dif ? `${Math.abs(dif)}℃ ${dif > 0 ? '높음' : '낮음'}` : '딱 맞음'}`, [-150, 100], [-20, 15], [-140, 95], ['불이 모자라 덜 익었어요. 겉이 뿌옇고 약해요.', '흙이 단단하게 다 익었어요.', '불이 너무 세서 흙이 물러졌어요.'], 'kiln', 1.6),
    gauge('높은 온도 유지', f.soak, `${f1(f.soak)}시간`, [0, 4], [.5, 3], [-.3, 9], ['높은 온도에 머문 시간이 짧아 속까지 덜 익을 수 있어요.', '속까지 고르게 익을 만큼 유지했어요.', '높은 온도가 너무 오래 이어져 그릇이 주저앉기 쉬워요.'], 'kiln', .8),
    plain('초반 불', f.fast < .1 ? '천천히' : f.fast < .6 ? '조금 급함' : '급함', smooth(1.8, .1, f.fast), f.fast < .1 ? '남은 물기를 천천히 내보냈어요.' : '처음에 온도를 급히 올려 물기가 터지듯 빠졌어요.', 'kiln', .8),
    plain('바람을 줄인 때', f.early < .2 ? '알맞음' : '너무 일찍', smooth(4, .2, f.early), f.early < .2 ? '탈 것이 다 탄 뒤라 그을음이 없어요.' : '900℃ 전에 바람을 막아 그을음이 배었어요.', 'kiln', .8), air] };

  const wm = r.warp * B.rim * 2 * mm, sm = r.sag * .16 * B.H * mm, pin = r.pin, run = bare ? 0 : smooth(.64, 1, g.thick);
  const done = { k: 'done', n: '구운 뒤 모습', w: 16, items: [
    gauge('휜 정도', wm, `${f1(wm)}mm`, [0, 8], [0, 2], [-1, 9], ['', '입술이 반듯한 동그라미예요.', '입술이 비뚤어져 뚜껑이 고르게 닿지 않아요.'], r.over > .3 ? 'kiln' : 'trim'),
    gauge('주저앉음', sm, `${f1(sm)}mm`, [0, 6], [0, .4], [-1, 6], ['', '빚은 높이를 그대로 지켰어요.', '센 불에 벽이 내려앉아 처음 모양이 흐트러졌어요.'], 'kiln'),
    plain('작은 구멍', pin < .06 ? '없음' : pin < .3 ? '조금' : '많음', smooth(.8, .06, pin), pin < .06 ? '표면이 매끈해요.' : g.air > 2.5 ? '흙 속에 남은 공기가 빠져나온 구멍이에요.' : '급한 불에 물기가 빠져나온 구멍이에요.', g.air > 2.5 ? 'clay' : 'kiln'),
    plain('유약 흐름', run < .1 ? '없음' : run < .5 ? '조금' : '많음', 1 - run * .8, run < .1 ? '아래쪽에 뭉친 유약이 없어요.' : '두꺼운 유약이 녹으면서 아래로 흘렀어요.', 'glaze', .7)] };

  const cats = [body, use, glaze, fire, done]; const total = totalOf(cats), t100 = Math.round(total * 100), fixes = [];
  const all = cats.flatMap(c => c.items), poor = q => q.s < .88, by = { '작은 구멍': g.air > 2.5 ? '반죽' : '초반 불', 주저앉음: '최고 온도', '휜 정도': r.over > .3 ? '최고 온도' : '잔 고른 정도', '유약 흐름': '유약 두께', '가장 얇은 곳': '잔 벽 두께' }, cause = q => all.find(o => o.n === by[q.n] && poor(o));
  for (const c of cats) { c.s = catScore(c); for (const q of c.items) if (poor(q) && !cause(q)) { const set = all.filter(o => o === q || (poor(o) && cause(o) === q)), was = set.map(o => o.s); set.forEach(o => { o.s = 1; }); const up = Math.round(totalOf(cats) * 100) - t100; set.forEach((o, i) => { o.s = was[i]; }); fixes.push({ n: q.n, say: q.say, to: q.to, part: q.n.startsWith('뚜껑') ? 'lid' : /^받침 (벽|고른|너비)/.test(q.n) ? 'saucer' : 'bowl', go: WAIT[q.to], up }); } }
  fixes.sort((a, b) => b.up - a.up);
  const word = t100 >= 95 ? '흠잡을 데 없는 한 벌이에요' : t100 >= 86 ? '아주 잘 만든 한 벌이에요' : t100 >= 74 ? '두고 쓰기 좋은 한 벌이에요' : t100 >= 58 ? '쓸 수 있지만 아쉬운 데가 있어요' : '다시 만들면 훨씬 좋아질 거예요';
  return { total: t100, word, cats, fixes: fixes.slice(0, 3), facts: facts(g, r, bare, over3), ml: Math.round(B.ml), rim, wall: B.avg * mm, name: bare && over3 ? '덧바른 유약' : glazeName(bare ? { none: 1 } : G, f.R), crack: r.crack };
}

// 점수와 상관없는 이야기
function facts(g, r, bare, over3) {
  const f = g.fire, G = g.gl, out = [], S = g.str.filter(s => !s.e), on = L => S.filter(s => s.L === L), where = [...new Set([...S.map(s => s.k), ...g.add.map(a => a.k)])].sort().map(i => KO[KEYS[i]]);
  if (!bare) { if (G.hx) out.push('내가 고른 색이 유약에 그대로 녹았어요.'); else if (G.co > .4) out.push('코발트 유약이 센 불에도 짙푸른 색을 지켰어요.'); else if (G.fe > 3 && G.cu <= .15) out.push(G.fe < 7 ? '철이 넉넉해 꿀 같은 갈색으로 녹았어요.' : G.fe < 12 ? '철이 가득한 유약이 검게 녹고 얇은 입술만 갈색으로 남았어요.' : '유약이 다 품지 못한 철이 결정으로 돋았어요.'); }
  if (f.end > .2) out.push('마지막에 바람을 다시 열어 맑은 불로 마무리했어요.');
  if (r.crack > .3) out.push(f.quick ? '장석이 많은 유약을 빨리 식혀 잔금이 퍼졌어요.' : '식으면서 유약이 그릇보다 더 줄어 잔금이 갔어요.');
  const a = on(0).length, b = on(1).length, pearl = on(2).filter(s => LACQ.includes(s.c)), c = on(2).length - pearl.length, cols = new Set([...on(0), ...on(2)].filter(s => !pearl.includes(s)).map(s => s.c)).size;
  if (a || b || c) out.push([a && `그림 ${a}번`, b && `새김 ${b}번`, c && `유약 위 색 ${c}번`].filter(Boolean).join(', ') + `으로 꾸몄어요.${cols > 1 ? ` 색은 ${cols}가지를 썼어요.` : ''}`);
  if (pearl.some(s => s.c === 'n')) out.push('오려 붙인 자개가 보는 방향마다 다른 빛깔을 내요.'); else if (pearl.length) out.push('구운 그릇에 옻칠을 입혔어요.');
  if (on(0).some(s => s.c[0] === 'c') && !bare && G.fe <= 3 && G.co < .4 && G.cu < .15) out.push('거무스름하던 코발트가 파랗게 살아났어요.'); if (b && !bare) out.push('새긴 골에 유약이 고여 무늬가 떠올라요.');
  if (over3 && !bare) out.push('덧바른 유약이 바탕과 만나 나만의 경계가 생겼어요.'); if (KEYS.some(k => g.parts[k].D)) out.push('손으로 주무른 자국이 그대로 남았어요.'); if (g.add.length) out.push(`장식 ${g.add.reduce((n, q) => n + q.n, 0)}개가 단단히 붙었어요.`);
  if (where.length > 1) out.push(where.length === 3 ? '세 점 모두 꾸며서 한 벌로 이어져요.' : `${where.join('과 ')}을 함께 꾸몄어요.`); if (!out.length) out.push(bare ? '꾸미지 않고 흙빛만 살린 그릇이에요.' : '꾸미지 않고 흙과 유약만 살린 그릇이에요.'); return out;
}
