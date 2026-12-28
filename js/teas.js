// 차 열일곱 가지와 맛 계산. 화면은 모른다.
//   T: 물 온도(℃), g: 100ml당 찻잎(g), s: 첫 우림(초)
//   c: 알맞게 우린 찻물 색, dry/wet: 마른 잎과 젖은 잎의 색 두 가지, shape/open: 마른 모양과 풀린 모양
//   b: 쓴맛이 나기 쉬운 정도, note: 첫 잔·가운데·끝 잔의 향
import { clamp } from './data.js';
export const CATS = { green: '녹차', white: '백차', yellow: '황차', oolong: '우롱차', red: '홍차', dark: '보이차', flower: '꽃차' };
export const TEAS = {
  longjing: { cat: 'green', n: '서호용정', h: '西湖龍井', from: '중국 항저우', T: 80, g: 5, s: 12, b: 1.1, c: '#dbdc8c', dry: ['#9a9a55', '#717c42'], wet: ['#94a04f', '#74863d'], shape: 'flat', open: 'bud', say: '손으로 눌러 덖어 잎이 납작해요.', note: ['고소한 밤 향', '풋풋한 풀 향', '은은한 단맛'] },
  biluochun: { cat: 'green', n: '벽라춘', h: '碧螺春', from: '중국 쑤저우', T: 80, g: 4.5, s: 10, b: 1.1, c: '#d8dd94', dry: ['#8f9c6c', '#dcdcc4'], wet: ['#9db356', '#86a045'], shape: 'curl', open: 'bud', say: '소라처럼 말린 어린잎에 흰 솜털이 보송해요.', note: ['맑은 과일 향', '여린 꽃 향', '산뜻한 풀 향'] },
  sejak: { cat: 'green', n: '하동 세작', h: '細雀', from: '한국 하동', T: 75, g: 5, s: 15, b: 1.1, c: '#e3dc8e', dry: ['#55653a', '#76834e'], wet: ['#7f9a3e', '#96aa50'], shape: 'fine', open: 'bud', say: '입하 전에 딴 어린잎이에요. 좋은 차는 맑은 노란빛이 돈다고 해요.', note: ['구수한 덖음 향', '부드러운 감칠맛', '맑은 뒷맛'] },
  yinzhen: { cat: 'white', n: '백호은침', h: '白毫銀針', from: '중국 푸젠', T: 80, g: 5, s: 20, b: .7, c: '#efe3b0', dry: ['#dcdccb', '#b9bda2'], wet: ['#c3c795', '#a9b080'], shape: 'needle', open: 'needle', say: '흰 털로 덮인 싹만 모았어요. 찻물이 아주 옅어요.', note: ['갓 벤 건초 향', '맑은 단맛', '여린 풀 향'] },
  mudan: { cat: 'white', n: '백모단', h: '白牡丹', from: '중국 푸젠', T: 85, g: 5.5, s: 15, b: .7, c: '#e9cd87', dry: ['#7c8160', '#c9cbb4'], wet: ['#8e9558', '#a5a56c'], shape: 'leafy', open: 'bud', say: '흰 싹 하나와 잎이 함께 있어 꽃잎처럼 보여요.', note: ['들꽃 향', '꿀 같은 단맛', '마른풀 향'] },
  junshan: { cat: 'yellow', n: '군산은침', h: '君山銀針', from: '중국 후난', T: 85, g: 5, s: 20, b: .8, c: '#ecc766', dry: ['#d1bf7f', '#b39c57'], wet: ['#cdbb66', '#b8a650'], shape: 'needle', open: 'needle', up: 1, say: '싹이 똑바로 서서 떠올랐다 가라앉기를 되풀이해요.', note: ['맑은 곡물 향', '부드러운 단맛', '순한 뒷맛'] },
  tieguanyin: { cat: 'oolong', n: '철관음', h: '鐵觀音', from: '중국 안시', T: 95, g: 5, s: 12, b: .9, c: '#e4c054', dry: ['#3f4f33', '#5f6d3f'], wet: ['#5f7a3a', '#7c8d46'], shape: 'ball', open: 'big', say: '단단히 뭉친 알갱이가 우릴수록 넓은 잎으로 펴져요.', note: ['활짝 핀 난꽃 향', '상큼한 과일 향', '시원한 뒷맛'] },
  dongding: { cat: 'oolong', n: '동정우롱', h: '凍頂烏龍', from: '대만 난터우', T: 95, g: 5, s: 15, b: .8, c: '#dfa546', dry: ['#4a4a30', '#6a5b36'], wet: ['#6b7238', '#87793f'], shape: 'ball', open: 'big', say: '공처럼 말아 불에 볶은 우롱이에요.', note: ['구운 곡물 향', '잘 익은 과일 향', '긴 단맛'] },
  dahongpao: { cat: 'oolong', n: '대홍포', h: '大紅袍', from: '중국 우이산', T: 100, g: 5, s: 10, b: .9, c: '#d07a24', dry: ['#3a2c22', '#59422d'], wet: ['#5a4a2a', '#6f4c2c'], shape: 'strip', open: 'big', say: '바위산에서 자란 우롱이에요. 서너 번째 잔이 가장 좋다는 사람도 있어요.', note: ['볶은 향과 난꽃 향', '젖은 바위 같은 깊은 맛', '길게 남는 단맛'] },
  dancong: { cat: 'oolong', n: '봉황단총', h: '鳳凰單叢', from: '중국 차오저우', T: 100, g: 5, s: 8, b: 1.3, c: '#e3a03a', dry: ['#4a3826', '#6d5233'], wet: ['#76703a', '#8b6a38'], shape: 'strip', open: 'big', say: '향이 아주 센 대신 오래 두면 금세 떫어져요.', note: ['꿀과 난꽃 향', '잘 익은 복숭아 향', '쌉싸름한 꽃 향'] },
  keemun: { cat: 'red', n: '기문홍차', h: '祁門紅茶', from: '중국 안후이', T: 90, g: 5, s: 10, b: 1, c: '#c2571b', dry: ['#241b18', '#4a3524'], wet: ['#7a4024', '#8d4d2b'], shape: 'fine', open: 'small', say: '가늘고 검은 잎 사이로 금빛 싹이 조금 보여요.', note: ['꿀과 꽃 향', '마른 과일 향', '순한 단맛'] },
  dianhong: { cat: 'red', n: '전홍', h: '滇紅', from: '중국 윈난', T: 90, g: 5, s: 10, b: 1, c: '#b8481a', dry: ['#c08a3a', '#4a2c1c'], wet: ['#8d4a26', '#a35d30'], shape: 'strip', open: 'small', say: '금빛 싹이 듬뿍 섞인 윈난 홍차예요.', note: ['진한 꿀 향', '군고구마 같은 단맛', '맥아 향'] },
  lapsang: { cat: 'red', n: '정산소종', h: '正山小種', from: '중국 우이산', T: 95, g: 5, s: 8, b: 1, c: '#a63d16', dry: ['#1f1816', '#3a2a22'], wet: ['#6d3820', '#7c4427'], shape: 'fine', open: 'small', say: '소나무 연기를 쐬어 말린 홍차예요.', note: ['솔 연기 향', '마른 과일 향', '달큰한 나무 향'] },
  sheng: { cat: 'dark', n: '보이생차', h: '普洱生茶', from: '중국 윈난', T: 95, g: 6, s: 10, b: 1.3, c: '#dba845', dry: ['#4f4c34', '#a59f7e'], wet: ['#7b7d3c', '#918747'], shape: 'leafy', open: 'big', rinse: 1, say: '큰 잎을 햇볕에 말려 묵혀요. 어릴수록 쌉쌀해요.', note: ['쌉쌀한 풀 향', '살구 같은 단맛', '오래 도는 단침'] },
  shou: { cat: 'dark', n: '보이숙차', h: '普洱熟茶', from: '중국 윈난', T: 100, g: 6, s: 15, b: .4, c: '#571a0b', dry: ['#2c1a13', '#52321f'], wet: ['#2f1a12', '#43261a'], shape: 'nub', open: 'small', rinse: 1, say: '쌓아 익혀 색이 짙고 맛이 둥글어요. 쓴맛이 잘 나지 않아요.', note: ['젖은 흙과 나무 향', '대추 같은 단맛', '부드러운 단맛'] },
  jasmine: { cat: 'flower', n: '재스민 용주', h: '茉莉龍珠', from: '중국 푸젠', T: 80, g: 4, s: 20, b: 1, c: '#e2d17c', dry: ['#7f8a5c', '#d9d8c0'], wet: ['#9aa856', '#b4b872'], shape: 'pearl', open: 'bud', say: '어린잎을 구슬로 말고 재스민 향을 입혔어요.', note: ['짙은 재스민 향', '싱그러운 꽃 향', '달고 맑은 뒷맛'] },
  chrys: { cat: 'flower', n: '국화차', h: '菊花茶', from: '말린 국화꽃', T: 95, g: 2, s: 30, b: .4, c: '#efc945', dry: ['#e6cd72', '#f0e2ae'], wet: ['#f5d64e', '#fae48b'], shape: 'flower', open: 'flower', say: '찻잎이 들어가지 않은 꽃차예요. 물을 만나면 꽃이 다시 피어요.', note: ['맑은 국화 향', '꿀 같은 꽃 향', '시원한 끝맛'] },
};
// 우릴 때마다 맛이 옅어져서 조금씩 오래 우리게 된다
export const strengthOf = (t, g100, T, sec, n = 0) => g100 * .86 ** n / t.g * Math.pow(Math.max(sec, 1) / t.s, .6) * Math.exp((T - t.T) / 22);
// 알맞은 진하기(0.8~1.45)가 되는 시간의 범위
export const goodTime = (t, g100, T, n) => [.8, 1.45].map(v => t.s * Math.pow(v / strengthOf(t, g100, T, t.s, n), 1 / .6));
export function taste(k, g100, T, sec, n = 0) {
  const t = TEAS[k], strength = strengthOf(t, g100, T, sec, n), bitter = clamp((Math.max(0, strength - 1.25) * .8 + Math.max(0, T - t.T - 4) / 28) * t.b), thin = clamp((.8 - strength) * 1.7);
  return { strength, bitter, thin, aroma: clamp(1 - Math.abs(T - t.T) / 32 - thin * .4 - bitter * .3), sweet: clamp(1 - bitter - thin * .6), body: clamp(strength / 1.8), note: t.note[n < 2 ? 0 : n < 5 ? 1 : 2], word: bitter > .45 ? '쌉쌀해요' : strength < .8 ? '옅어요' : strength > 1.45 ? '진해요' : '알맞아요' };
}
