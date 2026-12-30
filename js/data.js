// 조사한 내용을 게임 규칙으로 옮긴 표. 화면은 모른다.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const css = c => `rgb(${c.map(v => Math.round(clamp(v, 0, 255))).join()})`;
export const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export function ramp(stops, x) { if (x <= stops[0][0]) return hex(stops[0][1]); for (let i = 1; i < stops.length; i++) if (x <= stops[i][0]) return mix(hex(stops[i - 1][1]), hex(stops[i][1]), (x - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return hex(stops[stops.length - 1][1]); }

// ── 흙 ── ox/red: 산화·환원으로 구운 바탕색, temp: 알맞은 온도
export const CLAYS = {
  porcelain: { name: '백자토', sub: '고령토와 도석', note: '하얗고 얇게 구워져요. 1,300℃ 가까이 올려야 합니다.', raw: '#e6e0d3', wet: '#b9b1a2', ox: '#f4efe4', red: '#eef2f1', grain: 0 },
  stone: { name: '석기토', sub: '철분이 섞인 회색 흙', note: '청자와 흑유가 깊게 나와요. 1,250℃ 안팎이 좋아요.', raw: '#b3a48f', wet: '#81745f', ox: '#c39a72', red: '#94897a', grain: .5, temp: 1255 },
  zisha: { name: '자사토', sub: '의흥의 붉은 흙', note: '유약 없이 구워 흙빛을 그대로 봅니다. 1,100~1,200℃.', raw: '#9a6047', wet: '#6d3f2f', ox: '#8d4a34', red: '#4f3a35', grain: .8, temp: 1165 },
};
// 고령토가 많을수록 높은 온도를 견딘다
export const bestTemp = c => c.type === 'porcelain' ? Math.round((1235 + c.kaolin * 1.9) / 5) * 5 : CLAYS[c.type].temp;

// ── 유약 ── 철·구리·코발트는 %, 장석은 빙렬이 생기는 정도(0~1)
export const GLAZES = [
  { id: 'clear', name: '투명유', fe: 0, cu: 0, co: 0, na: .15, say: '그림이 가장 또렷하게 보여요.' },
  { id: 'pale', name: '영청유', fe: .5, cu: 0, co: 0, na: .2, say: '철이 아주 조금. 새긴 자리에 푸른빛이 고여요.' },
  { id: 'celadon', name: '청자유', fe: 1.6, cu: 0, co: 0, na: .3, say: '철 0.75~2.5%를 환원으로 구우면 청자가 돼요.' },
  { id: 'ge', name: '빙렬유', fe: .8, cu: 0, co: 0, na: .9, say: '장석이 많아 식으면서 잔금이 갑니다.' },
  { id: 'amber', name: '호박유', fe: 5, cu: 0, co: 0, na: .2, say: '철 5% 안팎이면 꿀 같은 갈색이에요.' },
  { id: 'tenmoku', name: '천목유', fe: 10, cu: 0, co: 0, na: .1, say: '철 10%. 검게 녹고 입술 쪽은 갈색으로 얇아져요.' },
  { id: 'red', name: '진사유', fe: 0, cu: .5, co: 0, na: .2, say: '구리는 환원이면 붉게, 산화면 초록으로 나와요.' },
  { id: 'cobalt', name: '제람유', fe: 0, cu: 0, co: 1.2, na: .1, say: '코발트는 센 불에도 푸른색을 지켜요.' },
];
const FE_RED = [[0, '#f7fbfb'], [.5, '#d3e7e6'], [1, '#b7d3c8'], [1.6, '#9cc0aa'], [2.5, '#8a9c69'], [3.5, '#8f7a3c'], [5, '#8c5420'], [7, '#4d2a16'], [9, '#1d1412'], [11, '#150f10'], [12, '#3a1c12'], [13, '#5a2a17']];
const FE_OX = [[0, '#fffdf6'], [.5, '#f6eed6'], [1, '#eedfae'], [1.6, '#e3cb87'], [2.5, '#cda656'], [3.5, '#b27f37'], [5, '#95551f'], [7, '#55301a'], [9, '#2a1a14'], [11, '#1e1413'], [12, '#4a2415'], [13, '#6a3019']];
// 유약이 덮었을 때 곱해지는 색. R: 환원 정도 0~1
export function glazeTint(g, R) {
  if (g.hx) return hex(g.hx);
  let c = mix(ramp(FE_OX, g.fe), ramp(FE_RED, g.fe), R);
  if (g.cu > .02) { const cu = R < .3 ? mix(hex('#58a884'), hex('#8d8a7c'), R / .3) : R < .62 ? mix(hex('#8d8a7c'), hex('#a4433c'), (R - .3) / .32) : mix(hex('#a4433c'), hex('#9b1b22'), (R - .62) / .38); c = mix(c, c.map((v, i) => v * cu[i] / 255), clamp(g.cu / .35)); }
  if (g.co > .02) c = mix(c, c.map((v, i) => v * hex('#1b3c93')[i] / 255), clamp(Math.sqrt(g.co / 1.2)));
  return c;
}
export function glazeName(g, R) {
  if (g.none) return '무유'; if (g.hx) return '색유'; if (g.co > .4) return '제람'; if (g.cu > .15) return R > .55 ? '진사' : R > .3 ? '얼룩진 구리유' : '녹유';
  const f = g.fe, crack = g.na > .55 ? '빙렬 ' : ''; return crack + (f < .3 ? '투명유' : f < .75 ? (R > .4 ? '영청' : '상아빛 유약') : f <= 3 ? (R > .4 ? '청자' : '황유') : f < 7 ? '호박유' : f < 12 ? '천목' : '철결정유');
}

// ── 물감 ── raw: 굽기 전 색, r/o: 환원·산화로 구운 색
export const PIGS = {
  c1: { n: '짙은 코발트', raw: '#3b3e48', r: '#17307f', o: '#152a6b' }, c2: { n: '코발트', raw: '#6a6d76', r: '#3558b4', o: '#3353a4' }, c3: { n: '옅은 코발트', raw: '#9b9da2', r: '#7d9cd6', o: '#7b98cc' }, c4: { n: '물 탄 코발트', raw: '#c0c0c0', r: '#b9cdec', o: '#bccbe6' },
  f1: { n: '철화', raw: '#7b3e2c', r: '#4a2a1c', o: '#7a431f' }, f2: { n: '옅은 철화', raw: '#b0836c', r: '#96683f', o: '#c08a52' }, u1: { n: '구리', raw: '#6f8c78', r: '#b0272d', o: '#3d9a72' },
};
export const OVER = { o1: ['주홍', '#d23a24'], o2: ['분홍', '#e88fa6'], o3: ['노랑', '#f2c23b'], o4: ['풀빛', '#3f9a62'], o5: ['하늘', '#5fb2d6'], o6: ['보라', '#7d5aa8'], o7: ['흰색', '#fdfbf5'], o8: ['먹선', '#2b2226'], g: ['금', '#d8a63a'], s: ['은', '#c4cad0'] };
export const rawGlaze = g => g.hx ? css(mix(hex(g.hx), [225, 220, 212], .55)) : g.fe > 3 ? '#b07a5c' : g.cu > .1 ? '#b9cdbf' : g.co > .3 ? '#b8b4c4' : g.fe > .3 ? '#ddd0c2' : '#f4f1ec';
export const pigColor = (k, fired, R) => { if (k[0] === '#') return fired ? k : css(mix(hex(k), [150, 146, 142], .35)); const p = PIGS[k]; return p ? fired ? css(mix(hex(p.o), hex(p.r), k === 'u1' ? smooth(.3, .65, R) : R)) : p.raw : OVER[k]?.[1] || '#000'; };

// ── 가마 ── 한 걸음(dh 시간)씩. fuel: 장작 0~1, air: 바람구멍 0(닫힘)~1(열림)
export const newKiln = () => ({ T: 20, h: 0, peak: 20, red: 0, ox: 0, early: 0, fast: 0, soak: 0, log: [[0, 20]], done: false });
export const KQ = 1560 / 1440;
export const isRed = (k, fuel, air) => air < .42 && fuel > .3;
export function stepKiln(k, fuel, air, dh) {
  const eq = 20 + 1440 * KQ * Math.pow(clamp(fuel), .62) * (.84 + .16 * air), rate = (eq - k.T) * (k.T < eq ? .3 : .12), dT = rate * dh;
  if (k.T < 600 && rate > 190) k.fast += dh * (rate - 190) / 190; k.T += dT; k.h += dh; k.peak = Math.max(k.peak, k.T);
  if (isRed(k, fuel, air)) { if (k.T < 900) k.early += dh * smooth(350, 700, k.T); else k.red += dh * smooth(980, 1080, k.T); } else if (k.T > 1050) { k.ox += dh; k.red = Math.max(0, k.red - dh * .35); }
  if (k.T > k.peak - 25 && k.T > 1080) k.soak += dh; if (!k.log.length || k.h - k.log[k.log.length - 1][0] > .4) k.log.push([+k.h.toFixed(2), Math.round(k.T)]);
}
export const redness = k => clamp(k.red / 3);
export const glow = T => ramp([[0, '#0c0807'], [480, '#150a08'], [620, '#4a0d07'], [800, '#a5200a'], [950, '#e0480f'], [1100, '#ff8a28'], [1200, '#ffb651'], [1300, '#ffe09a'], [1400, '#fff4d8']], T);

export const BOOK = [
  { h: '개완은 세 식구예요', p: ['개완(盖碗)은 뚜껑, 잔, 받침이 한 벌인 찻그릇입니다. 뚜껑은 하늘, 받침은 땅, 잔은 사람을 뜻한다고 해서 삼재완(三才碗)이라고도 불러요.', '오늘날의 형태는 명나라 때 나왔다고 하고, 흔한 크기는 100~150ml입니다.'], l: [['뚜껑', '잔 안으로 들어가는 크기. 비스듬히 열어 찻잎을 막고 차만 따릅니다.'], ['잔', '입술이 바깥으로 벌어진 모양(撇口)이 많아요. 뜨거운 찻물과 손가락 사이를 떼어 줍니다.'], ['받침', '가운데 오목한 월심(月心)이 잔을 잡아 주고, 넘친 차를 받고, 뜨거움을 막아요.']] },
  { h: '무엇으로 만드나', p: ['경덕진 백자는 도석과 고령토를 섞는 이원배합으로 유명합니다. 연구 자료에는 도석 50~90%, 고령토 10~50%로 나와요.', '도석만 쓰면 1,200℃ 정도에 익지만 더 올리면 주저앉습니다. 고령토를 섞으면 1,300℃ 가까운 불을 견뎌요. 게임의 고령토 막대가 이 규칙입니다.', '의흥의 자사는 철이 많은 흙이에요. 보통 유약 없이 1,100~1,200℃ 산화불로 굽습니다.'] },
  { h: '만드는 순서', p: ['경덕진에서는 그릇 하나가 일흔두 번 손을 거친다고 말합니다. 게임에서는 중요한 일만 추렸어요.'], l: [['꼬막밀기', '흙 속 공기를 빼고 결을 고르게 합니다.'], ['물레 차기', '중심을 잡고, 구멍을 내고, 벽을 끌어올립니다.'], ['틀에 누르기', '반쯤 마른 그릇을 틀에 눌러 꽃잎 같은 모양을 냅니다.'], ['깎기', '가죽처럼 굳었을 때 벽을 얇게 깎고 굽을 만듭니다.'], ['그림', '마른 몸에 코발트로 그립니다. 굽기 전에는 푸르지 않고 거무스름해요.'], ['유약', '담그거나 부어 입히고, 굽바닥은 닦아 냅니다. 그대로 두면 가마 바닥에 붙어요.'], ['본불', '1,300℃ 안팎. 한 번에 굽기도 하고 약 1,000℃로 초벌한 뒤 굽기도 해요.']] },
  { h: '유약 색은 어떻게 나올까', p: ['같은 유약도 가마 안의 산소에 따라 색이 달라집니다.'], l: [['철 0.75~2.5%', '환원불에서 청자. 산화불에서는 누런빛.'], ['철 5% 안팎', '투명한 호박색.'], ['철 10% 안팎', '검은 천목. 13%쯤이면 결정이 생겨요.'], ['구리', '환원이면 붉은색, 산화면 초록색. 구리는 아주 조금(탄산구리 0.25%)이어도 충분합니다.'], ['코발트', '센 불에도 색을 잃지 않아 유약 밑그림에 씁니다.'], ['빙렬', '식을 때 유약이 몸보다 더 줄어들어 생기는 금. 가요(哥窯)는 여기에 색을 들였어요.']] },
  { h: '마음대로 하는 부분', p: ['내 색, 내 무늬, 붙이는 장식, 바로 굽기는 자유롭게 꾸미도록 게임에서 더한 것이에요. 조사한 자료의 규칙은 아닙니다.'] },
  { h: '불 때는 법', p: ['처음에는 천천히 올려 남은 물기를 보냅니다. 약 900℃까지는 바람을 충분히 넣어 태울 것을 다 태워요.', '그다음 바람구멍을 줄이면 산소가 모자라 환원불이 됩니다. 자료마다 다르지만 대체로 1,000~1,100℃쯤 시작해 1,300℃ 가까이까지 이어 가요.', '경덕진 흙은 말리고 굽는 동안 모두 18~20%쯤 줄어듭니다. 그래서 처음에 크게 만들어요.'] },
  { h: '개완으로 차 우리기', p: ['찻잎을 넣고, 물을 붓고, 뚜껑으로 잎을 막아 따릅니다. 유리 주전자(공도배)에 먼저 모으면 잔마다 진하기가 같아져요.', '10초쯤에서 시작해 우릴 때마다 조금씩 늘립니다. 아래는 100ml에 넣는 찻잎과 물 온도예요. 가게와 산지마다 조금씩 다르게 권하니 입맛에 맞추면 됩니다.', '물을 높은 데서 부으면 물줄기에 잎이 뒤집히며 향이 올라와요. 작은 잔은 가장자리를 따라 빙 둘러 붓기도 합니다. 거품은 뚜껑으로 걷고, 따를 때는 낮게 기울여 뚜껑 틈으로 찻물만 내보내요.', '물이 돌면 가라앉은 잎은 바깥이 아니라 바닥 가운데로 모입니다. 바닥 가까운 물이 느려져 안쪽으로 흐르기 때문이에요.'], l: [['녹차', '75~85℃, 4~5g. 뜨거우면 금세 떫어져요.'], ['백차·황차', '80~85℃, 5g쯤'], ['우롱차', '95℃ 이상, 5g쯤'], ['홍차', '90~95℃, 5g쯤'], ['보이차', '95~100℃, 6g. 첫 물은 헹궈 버리기도 해요.'], ['꽃차', '재스민은 80℃, 국화는 뜨거운 물. 국화는 찻잎이 없는 꽃차예요.']] },
  { h: '여러 가지 차', p: ['같은 차나무 잎도 어떻게 만드느냐에 따라 여섯 갈래로 나뉩니다. 게임에는 꽃차를 더해 열일곱 가지를 담았어요.'], l: [['녹차', '덖거나 쪄서 푸른빛을 지킨 차. 서호용정은 납작하고 벽라춘은 돌돌 말렸어요.'], ['백차', '거의 손대지 않고 말린 차. 백호은침은 흰 털로 덮인 싹만 씁니다.'], ['황차', '덮어 띄워 풋내를 줄인 차. 군산은침은 싹이 떠올랐다 가라앉는 모습으로 유명해요.'], ['우롱차', '반쯤 산화시킨 차. 철관음의 꽃 향부터 대홍포의 볶은 향까지 폭이 넓어요.'], ['홍차', '끝까지 산화시켜 붉은 차. 정산소종은 소나무 연기를 쐽니다.'], ['보이차', '윈난의 큰 잎으로 만들어 묵히는 차. 생차는 밝고 쌉쌀하고, 숙차는 짙고 둥글어요.']] },
];
export const SOURCES = [
  ['물 붓는 방법: 고충과 가장자리 돌려 붓기(중국어)', 'https://zhuanlan.zhihu.com/p/123324282'], ['찻잎의 역설(영어)', 'https://en.wikipedia.org/wiki/Tea_leaf_paradox'],
  ['Gaiwan, Wikipedia', 'https://en.wikipedia.org/wiki/Gaiwan'], ['盖碗, 百度百科 (삼재)', 'https://baike.baidu.com/item/%E7%9B%96%E7%A2%97/2399708'], ['成都茶馆 盖碗 연구 (입술·월심)', 'https://www.sciengine.com/doi/pdf/372DB0E6011E49E8B8FE0435F9C4CC7E'], ['경덕진 이원배합 기원, 고궁박물원', 'https://www.dpm.org.cn/Uploads/File/2020/05/28/u5ecf790701eb6.pdf'], ['경덕진 72공정, 雅昌', 'https://m-news.artron.net/19700101/n796991.html'], ['Porcelain, Wikipedia', 'https://en.wikipedia.org/wiki/Porcelain'], ['Celadon, Wikipedia', 'https://en.wikipedia.org/wiki/Celadon'], ['Tenmoku, Digitalfire', 'https://digitalfire.com/glossary/tenmoku'], ['Reduction firing, Digitalfire', 'https://digitalfire.com/glossary/reduction+firing'], ['Crackle glaze, Digitalfire', 'https://digitalfire.com/glossary/crackle+glaze'], ['Ge ware, Wikipedia', 'https://en.wikipedia.org/wiki/Ge_ware'], ['Reliable red glazes, Ceramic Arts Network', 'https://ceramicartsnetwork.org/daily/article/Techno-File-Four-Ways-to-Reliable-Red-Ceramic-Glazes'], ['Yixing ware, Wikipedia', 'https://en.wikipedia.org/wiki/Yixing_ware'], ['Brewing guide, Yunnan Sourcing', 'https://yunnansourcing.us/pages/brewing-guide-for-green-black-oolong-and-pu-erh-teas'], ['Gongfu tea, Wikipedia', 'https://en.wikipedia.org/wiki/Gongfu_tea'], ['Longjing tea, Wikipedia', 'https://en.wikipedia.org/wiki/Longjing_tea'], ['Da Hong Pao, Wikipedia', 'https://en.wikipedia.org/wiki/Da_Hong_Pao'], ['Tieguanyin, Wikipedia', 'https://en.wikipedia.org/wiki/Tieguanyin'], ['Baihao Yinzhen, Wikipedia', 'https://en.wikipedia.org/wiki/Baihao_Yinzhen'], ['Yellow tea, Wikipedia', 'https://en.wikipedia.org/wiki/Yellow_tea'], ['하동 야생차, 농촌진흥청', 'https://www.rda.go.kr/webzine/2020/09/sub3-3.html'],
];
