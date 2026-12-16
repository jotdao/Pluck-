// 단계·레벨·채보. 기획서 '정규 레벨 17개' 표 그대로
'use strict';
const STAGES = [
  { n: 1, light: 'D1_ginkgo', heavy: 'D9_bottlecap', name: '당기기', season: '늦가을', place: '방 앞 처마', bg: 'C1_home', anchor: 'D2_twig', color: '#d98a3d',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: false, prog: [0, 4, 5, 3],
    diary: '줄이 아직 기억하고 있었다. 당기면, 울린다.' },
  { n: 2, light: 'D8w_snowflake', heavy: 'D9_key', name: '힘 조절', season: '초겨울', place: '서리 내린 과수원', bg: 'A1_orchard', anchor: 'D2_bolt', color: '#7f97ad',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true, prog: [0, 5, 2, 6],
    diary: '살살과 힘껏. 그 사이 어딘가에 내 박자가 있다.' },
  { n: 3, light: 'D8sp_petal_pink', heavy: 'D9_bottlecap', name: '때로는 가만히', season: '봄', place: '옛 상가 처마', bg: 'A3_shops', anchor: 'D2_clothespin', color: '#6fb3a0',
    leaf: { w: 'D8sp_petal_pink', s: 'D8sp_camellia', stay: 'D8sp_dandelion', any: 'D8sp_petal_white' }, key: 65, minor: false, prog: [0, 3, 4, 0],
    diary: '가만히 있는 것도 박자였다. 처음 알았다.' },
  { n: 4, light: 'D8su_leaf', heavy: 'D4_battery', name: '빗방울 털기', season: '여름 장마', place: '비 오는 골목', bg: 'A5_rain_alley', anchor: 'D2_wire', color: '#6d8296',
    leaf: { w: 'D8su_leaf', s: 'D8su_flower', stay: 'D8su_fluff', any: 'D8su_lotus' }, key: 64, minor: true, prog: [0, 3, 5, 4],
    diary: '젖은 줄은 무겁다. 그래도 털어 내면, 다시 가볍게 운다.' },
  { n: 5, light: 'D9_paperclip', heavy: 'D9_key', name: '아기들 지키기', season: '가을', place: '큰 강 다리 밑', bg: 'A4_bridge', anchor: 'D2_rebar', color: '#c0603e',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 67, minor: false, prog: [0, 5, 3, 4],
    diary: '내 줄 옆에서 누가 웃었다. 오랜만에, 나도 따라 웃었다.' },
];

// kind: band(잎 한 장이 위(dir 1)에서 떨어지거나 아래(-1)에서 솟음, 거미가 박치기로 쳐냄, str = 만나는 높이) | stay(솜털 띠, 가만히) | any(큰 잎 한 장) | drop(물방울, 흔들고 놓기) | drip(낙숫물, 살살) | rescue(날아오는 물건 쳐내기)
// 세기: 'one' = 세기 조절 배우기 전(한 가지 세기), 'w' 살살, 's' 힘껏
// tip: 그 레벨에서 새로 어려워지는 것을, 처음 나오는 순간 거미스타그램 게시물로 알려 줌
const RD = r => r() < .5 ? 1 : -1, RS = r => r() < .5 ? 's' : 'w';
const LIGHT = ['D9_paperclip', 'D9_button', 'D9_eraser', 'D9_earbud', 'D9_yarn', 'D9_orange'];
const HEAVY = ['D9_key', 'D9_bottlecap', 'D9_herbarium', 'D4_battery', 'D5_spoon'];
const LEVELS = [
  { id: '1-1', st: 1, name: '연습 1일째', what: '떨어지는 잎을 거미 박치기로 뻥.', bpm: 70, sec: 40, sp: [4, 4, 4, 4], pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: n => true, t: '[1강] 고백은 박치기예요♥ 마음에 걸리는 게 <b>위에서 떨어지면</b>, 줄을 <b>아래로 쭉</b> 당겨 두고 줄어드는 <b>점선 고리가 노란 동그라미에 딱 겹칠 때</b> 놓기. 튀어 올라 <b>콩</b> 들이받으면 상대가 날 돌아봐요~', me: '…아래로 당겨서, 콩.' }] },
  { id: '1-2', st: 1, name: '조금 더 자주', what: '중간부터 잎이 두 배로 자주 와요.', bpm: 70, sec: 45, sp: [4, 2, 2, 4], pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: (n, p) => p && n.b - p.b === 2, t: '[2강] 밀당은 템포! 이제 <b>2박마다</b> 떨어져요. 콩 하고 내려오자마자 <b>바로 다시 당겨 두기</b>~', me: '…쉴 틈이 없다.' }] },
  { id: '1-3', st: 1, name: '박자 타기', what: '조금 빨라져요. 노래에 몸을 맡기기.', bpm: 76, sec: 50, sp: [2, 2, 2, 2], pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: n => true, t: '[3강] 오늘 노래는 <b>조금 빨라요</b>. 잎을 눈으로 쫓지 말고 <b>쿵·짝 소리</b>에 맞춰 콩!', me: '…쿵, 짝, 콩.' }] },
  { id: '1-4', st: 1, name: '처음 울린 내 줄', what: '1장 마지막. 쉬지 않고 이어져요.', bpm: 80, sec: 55, sp: [2, 2, 2, 2], pick: () => ({ kind: 'band', dir: 1, str: 'one' }) },
  { id: '2-1', st: 2, name: '반대쪽도', what: '잎이 아래에서도 솟아올라요.', bpm: 76, sec: 45, sp: [4, 4, 2, 4], pick: (i, r) => ({ kind: 'band', dir: i < 2 ? -1 : RD(r), str: 'one' }),
    tips: [{ at: n => n.dir < 0, t: '[4강] 마음은 <b>아래서 솟아오를</b> 때도 있죠. 그땐 줄을 <b>위로</b> 당겼다가 놓아서 <b>아래로</b> 콩~', me: '…반대로도, 콩.' }] },
  { id: '2-2', st: 2, name: '살살, 힘껏', what: '가벼운 잎은 살짝, 무거운 물건은 끝까지.', bpm: 76, sec: 50, sp: [4, 4, 4, 4], pick: (i) => ({ kind: 'band', dir: 1, str: i % 4 < 2 ? 'w' : 's' }),
    tips: [{ at: n => n.str === 'w', t: '[5강] 팔랑팔랑 <b>가벼운 잎</b>은 <b>살짝만</b> 당겨서 톡 콩. 세게 치면 너무 튀어 올라 빗나가요. 옆 막대에 세기가 보여요~', me: '…살짝.' },
      { at: n => n.str === 's', t: '열쇠, 병뚜껑처럼 뚝 떨어지는 <b>무거운 물건</b>은 <b>끝까지 힘껏</b>! 살짝으론 꿈쩍도 안 해요♥', me: '…끝까지.' }] },
  { id: '2-3', st: 2, name: '번갈아', what: '살살과 힘껏이 번갈아 와요.', bpm: 80, sec: 50, sp: [4, 2, 2, 4], pick: (i, r) => ({ kind: 'band', dir: i < 6 ? 1 : RD(r), str: i % 2 ? 's' : 'w' }),
    tips: [{ at: (n, p) => p && n.dir !== p.dir, t: '[6강] 이제 <b>위에서도 아래서도</b> 와요. 어디서 오는지 보고, 가벼운지 무거운지 보고, 콩!', me: '…위, 아래, 가까이, 멀리.' }] },
  { id: '2-4', st: 2, name: '서리 마당', what: '방향도 세기도 섞여요.', bpm: 84, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '3-1', st: 3, name: '가만히', what: '하얀 솜털은 박치기하지 말고 그냥 보내기.', bpm: 80, sec: 45, sp: [4, 4, 4, 4], pick: (i, r) => i % 2 ? { kind: 'stay' } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: n => n.kind === 'stay', t: '[7강] <b>하얀 솜털</b>은 건드리면 흩어져요. 그냥 스쳐 가게 두는 것도 매력이에요. <b>아무것도 안 하면</b> 완벽~', me: '…가만히는 자신 있다. 2년 했으니까.' }] },
  { id: '3-2', st: 3, name: '아무렇게나', what: '커다란 잎은 살짝이든 끝까지든 둘 다 맞아요.', bpm: 84, sec: 45, sp: [4, 4, 4, 4], pick: (i, r) => i % 2 ? { kind: 'any' } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: n => n.kind === 'any', t: '[8강] 이 <b>커다란 잎</b>은 넓적해서 <b>살짝 당겨도, 끝까지 당겨도</b> 둘 다 맞아요. 세기는 신경 쓰지 말고 아래로 당겼다 놓기만 하면 OK~', me: '…아무렇게나가 제일 어렵다.' }] },
  { id: '3-3', st: 3, name: '옛 상가 처마', what: '지금까지 배운 것 전부.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => { const x = r(); return x < .15 ? { kind: 'stay' } : x < .27 ? { kind: 'any' } : { kind: 'band', dir: RD(r), str: RS(r) }; } },
  { id: '4-1', st: 4, coach: true, name: '첫 빗방울', what: '물방울이 떨어지면 흔들어 털기.', bpm: 80, sec: 45, sp: [4, 4, 4, 4], drops: [0.28, 0.52, 0.76], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.kind === 'drop', early: 3.4, t: '[9강] 비가 오면 줄에 <b>물방울</b>이 맺혀서 가운데로 모여요. 젖은 줄은 무거워서 안 울려요. 화면이 <b>젖어 보이면</b> 털 차례! ① 줄을 <b>꾹 잡고</b> ② 잡은 채로 <b>위아래로 흔들흔들</b> — 거미 둘레 동그라미가 차올라요 ③ 화면에 <b>1 · 2 · 3</b>이 박자에 맞춰 떠요. 줄어드는 고리가 노란 게이지에 겹치는 <b>3</b>에서 손 떼기. 물이 촤악~ 처음 한 번은 같이 해 봐요', me: '…흔들흔들, 톡.' }] },
  { id: '4-2', st: 4, name: '비 오는 골목', what: '물방울과 잎이 섞여요.', bpm: 84, sec: 55, sp: [2, 2, 2, 2], drops: [0.18, 0.34, 0.5, 0.66, 0.82], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: r() < .7 ? 'w' : 's' }) },
  { id: '4-3', st: 4, name: '낙숫물', what: '톡톡 떨어지는 낙숫물은 박자마다 살짝.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], drops: [0.3, 0.62], drip: [[0.4, 0.5], [0.72, 0.86]], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.kind === 'drip', early: 2.2, t: '[10강] 처마 <b>낙숫물</b>은 가벼워서 흔들 필요 없어요. 박자마다 <b>살짝 톡</b>!', me: '…톡, 톡.' }] },
  { id: '5-1', st: 5, name: '첫 관객', what: '하늘에서 떨어지는 물건을 박치기로 쳐내요.', bpm: 84, sec: 50, sp: [2, 2, 2, 2], pick: (i, r) => i % 5 === 4 ? { kind: 'band', dir: RD(r), str: 'w' } : { kind: 'rescue', dir: 1, str: 'w' },
    tips: [{ at: n => n.kind === 'rescue', early: 3.6, t: '[11강] 줄 위에 <b>꼬마들</b>이 놀러 왔어요! 머리 위로 <b>옛날 물건</b>이 떨어지면 콩 쳐내 주기. 가벼운 건 <b>살짝</b>이면 충분해요♥', me: '…지켜 줄게.' }] },
  { id: '5-2', st: 5, name: '등원 도우미', what: '무거운 물건도 떨어져요.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => r() < .6 ? { kind: 'rescue', dir: 1, str: i < 2 ? 's' : RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: n => n.kind === 'rescue' && n.str === 's', early: 3.6, t: '열쇠, 병뚜껑 같은 <b>무거운 물건</b>은 살짝으론 안 날아가요. <b>끝까지 힘껏</b> 콩!', me: '…무거운 건, 힘껏.' }] },
  { id: '5-3', st: 5, name: '가장 넓은 무대', what: '지금까지 전부. 마지막엔 1박 구간도.', bpm: 92, sec: 75, sp: [2, 2, 1, 2], boss: true, drops: [0.22, 0.5], pick: (i, r) => { const x = r(); return x < .1 ? { kind: 'stay' } : x < .2 ? { kind: 'any' } : x < .5 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) }; },
    tips: [{ at: (n, p) => p && n.b - p.b === 1, t: '[마지막 강] 여기부터 <b>1박</b>씩 몰아쳐요. 지금까지 배운 거 다 꺼내기. 당신 줄, 이제 충분히 울려요♥', me: '…할 수 있다.' }] },
];
LEVELS.forEach((L, i) => { L.idx = i; L.stage = STAGES[L.st - 1]; });

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// 채보 만들기: 쉬운 앞부분 → 하이라이트 → 끝. 박자는 정수(1박 구간만 촘촘)
function buildChart(L) {
  const r = rng(L.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const total = Math.floor(L.sec * L.bpm / 60);
  const notes = [], start = 8, end = total - 4;
  const secOf = b => { const f = (b - start) / (end - start); return f < .3 ? 0 : f < .62 ? 1 : f < .88 ? 2 : 3; };
  // 물방울 자리 먼저 (앞 3박 떨어지고, 앞뒤 비움)
  const dropB = (L.drops || []).map(f => Math.round((start + f * (end - start)) / 2) * 2);
  const dripR = (L.drip || []).map(([a, b]) => [Math.round(start + a * (end - start)), Math.round(start + b * (end - start))]);
  const busy = b => dropB.some(d => b > d - 5 && b < d + 3);
  let b = start, i = 0, di = 0;
  while (b <= end) {
    const inDrip = dripR.find(([a, z]) => b >= a && b <= z);
    if (di < dropB.length && b >= dropB[di] - 1) { notes.push({ b: dropB[di], kind: 'drop' }); b = dropB[di] + 4; di++; continue; }
    if (inDrip) { notes.push({ b, kind: 'drip', dir: 0, str: 'w' }); b += 1; continue; }
    if (!busy(b)) {
      const n = L.pick(i, r); n.b = b;
      notes.push(n); i++;
    }
    let s = L.sp[secOf(b)];
    // 1박 구간은 보스에서만, 같은 방향 연속으로 쉽게
    if (s === 1 && notes.length && notes[notes.length - 1].kind === 'drop') s = 2;
    b += s;
  }
  notes.sort((a, z) => a.b - z.b);
  notes.forEach(n => {
    n.state = 0; // 0 대기, 1 성공, 2 실패
    // 단계마다 가벼운 것 1개·무거운 것 1개 디자인만(사용자: 여러 디자인이면 무게가 헷갈림)
    if (n.kind === 'band' || n.kind === 'rescue') n.item = n.str === 's' ? L.stage.heavy : L.stage.light;
  });
  return { notes, total };
}
