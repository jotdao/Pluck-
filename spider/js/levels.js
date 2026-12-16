// 단계·레벨·채보. 기획서 '정규 레벨 17개' 표 그대로
'use strict';
const STAGES = [
  { n: 1, light: 'D1_ginkgo', heavy: 'D9_bottlecap', name: '당기기', season: '늦가을', place: '방 앞 처마', bg: 'C1_home', anchor: 'D2_twig', color: '#d98a3d',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: false, prog: [0, 4, 5, 3],
    diary: '줄이 아직 기억하고 있었다. 당기면, 울린다.' },
  { n: 2, light: 'D8w_snowflake', heavy: 'D9_key', name: '힘 조절', season: '초겨울', place: '서리 내린 과수원', bg: 'A1_orchard', anchor: 'D2_bolt', color: '#7f97ad',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true, prog: [0, 5, 2, 6],
    diary: '살살과 힘껏. 그 사이 어딘가에 내 박자가 있다.' },
  { n: 3, light: 'D8sp_petal_pink', heavy: 'D9_bottlecap', name: '연달아', season: '봄', place: '옛 상가 처마', bg: 'A3_shops', anchor: 'D2_clothespin', color: '#6fb3a0',
    leaf: { w: 'D8sp_petal_pink', s: 'D8sp_camellia', stay: 'D8sp_dandelion', any: 'D8sp_petal_white' }, key: 65, minor: false, prog: [0, 3, 4, 0],
    diary: '쉬지 않고 울려도, 줄은 끊어지지 않았다.' },
  { n: 4, light: 'D8su_leaf', heavy: 'D4_battery', name: '빗방울 털기', season: '여름 장마', place: '비 오는 골목', bg: 'A5_rain_alley', anchor: 'D2_wire', color: '#6d8296',
    leaf: { w: 'D8su_leaf', s: 'D8su_flower', stay: 'D8su_fluff', any: 'D8su_lotus' }, key: 64, minor: true, prog: [0, 3, 5, 4],
    diary: '젖은 줄은 무겁다. 그래도 털어 내면, 다시 가볍게 운다.' },
  { n: 5, light: 'D9_paperclip', heavy: 'D9_key', name: '아기들 지키기', season: '가을', place: '큰 강 다리 밑', bg: 'A4_bridge', anchor: 'D2_rebar', color: '#c0603e',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 67, minor: false, prog: [0, 5, 3, 4],
    diary: '내 줄 옆에서 누가 웃었다. 오랜만에, 나도 따라 웃었다.' },
  // ---------- 시즌 2: 정규(5장)를 깨면 열림 ----------
  { n: 6, s2: true, rot: true, light: 'D9_button', heavy: 'D5_spoon', name: '옆으로 누운 줄', season: '다시, 늦가을', place: '내 방 문틀', bg: 'C3_room', anchor: 'D2_clothespin', color: '#8a6fb3',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 60, minor: true, prog: [0, 5, 3, 4],
    diary: '줄이 옆으로 누워도, 떨림은 똑같이 건너간다.' },
  { n: 7, s2: true, rain: true, light: 'D9_eraser', heavy: 'D9_herbarium', name: '제각각', season: '첫눈', place: '눈 덮인 과수원', bg: 'A1_orchard', anchor: 'D2_wire', color: '#b35a6f',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 63, minor: false, prog: [0, 3, 4, 5],
    diary: '눈이 와도 줄은 운다. 이제는 내가 먼저 울린다.' },
  { n: 8, s2: true, tri: 4, light: 'D5_answersheet', heavy: 'D2_rebar', name: '십자 줄', season: '늦겨울', place: '바람 부는 다리', bg: 'A4_bridge', anchor: 'D2_bolt', color: '#5f7fa8',
    leaf: { w: 'D5_answersheet', s: 'D2_rebar', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true, prog: [0, 4, 3, 5],
    diary: '가로줄과 세로줄이 겹친 한가운데. 어느 쪽에서 와도 받아칠 수 있다.' },
  { n: 9, s2: true, tri: 3, light: 'D5_plane', heavy: 'D9_yarn', name: '세 갈래 줄', season: '다시, 봄', place: '옛 상가 골목', bg: 'A3_shops', anchor: 'D2_ring', color: '#4f8f86',
    leaf: { w: 'D5_plane', s: 'D9_yarn', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: false, prog: [0, 3, 5, 4],
    diary: '줄이 세 갈래로 갈라져도, 가운데의 나는 하나다.' },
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
  { id: '3-1', st: 3, name: '같은 쪽 연타', what: '같은 쪽에서 연달아 와요. 놓자마자 다시 당겨 두기.', bpm: 80, sec: 45, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: Math.floor(i / 3) % 2 ? -1 : 1, str: RS(r) }),
    tips: [{ at: (n, p) => p && n.dir === p.dir && n.b - p.b === 2, t: '[7강] 같은 쪽에서 <b>연달아</b> 올 땐 콩 하고 줄이 돌아오자마자 <b>다시 당겨 두기</b>. 한 박자만 쉬어도 늦어요~', me: '…쉴 틈 없이.' }] },
  { id: '3-2', st: 3, name: '무게 번갈아', what: '가벼운 것과 무거운 것이 번갈아 와요.', bpm: 84, sec: 50, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: i % 2 ? 's' : 'w' }),
    tips: [{ at: n => true, t: '[8강] <b>가볍고, 무겁고, 가볍고…</b> 번갈아 올 땐 손에 힘을 <b>넣었다 뺐다</b>. 물건만 보면 세기가 보여요♥', me: '…꽃잎은 살짝, 병뚜껑은 힘껏.' }] },
  { id: '3-3', st: 3, name: '옛 상가 처마', what: '지금까지 배운 것 전부.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '4-1', st: 4, coach: true, name: '첫 빗방울', what: '물방울이 떨어지면 흔들어 털기.', bpm: 80, sec: 45, sp: [4, 4, 4, 4], drops: [0.28, 0.52, 0.76], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.kind === 'drop', early: 3.4, t: '[9강] 비가 오면 줄에 <b>물방울</b>이 맺혀서 가운데로 모여요. 젖은 줄은 무거워서 안 울려요. 화면이 <b>젖어 보이면</b> 털 차례! ① 줄을 <b>꾹 잡고</b> ② 잡은 채로 <b>위아래로 흔들흔들</b> — 거미 둘레 동그라미가 차올라요 ③ 화면에 <b>1 · 2 · 3</b>이 박자에 맞춰 떠요. 줄어드는 고리가 노란 게이지에 겹치는 <b>3</b>에서 손 떼기. 물이 촤악~ 처음 한 번은 같이 해 봐요', me: '…흔들흔들, 톡.' }] },
  { id: '4-2', st: 4, name: '비 오는 골목', what: '물방울과 잎이 섞여요.', bpm: 84, sec: 55, sp: [2, 2, 2, 2], drops: [0.18, 0.34, 0.5, 0.66, 0.82], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: r() < .7 ? 'w' : 's' }) },
  { id: '4-3', st: 4, name: '낙숫물', what: '톡톡 떨어지는 낙숫물은 박자마다 살짝.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], drops: [0.3, 0.62], drip: [[0.4, 0.5], [0.72, 0.86]], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.kind === 'drip', early: 2.2, t: '[10강] 처마 <b>낙숫물</b>은 가벼워서 흔들 필요 없어요. 박자마다 <b>살짝 톡</b>!', me: '…톡, 톡.' }] },
  { id: '5-1', st: 5, name: '첫 관객', what: '하늘에서 떨어지는 물건을 박치기로 쳐내요.', bpm: 84, sec: 50, sp: [2, 2, 2, 2], pick: (i, r) => i % 5 === 4 ? { kind: 'band', dir: RD(r), str: 'w' } : { kind: 'rescue', dir: 1, str: 'w' },
    tips: [{ at: n => n.kind === 'rescue', early: 3.6, t: '[11강] 줄 위에 <b>꼬마들</b>이 놀러 왔어요! 머리 위로 <b>옛날 물건</b>이 떨어지면 콩 쳐내 주기. 가벼운 건 <b>살짝</b>이면 충분해요♥', me: '…지켜 줄게.' }] },
  { id: '5-2', st: 5, name: '등원 도우미', what: '무거운 물건도 떨어져요.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => r() < .6 ? { kind: 'rescue', dir: 1, str: i < 2 ? 's' : RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: n => n.kind === 'rescue' && n.str === 's', early: 3.6, t: '열쇠, 병뚜껑 같은 <b>무거운 물건</b>은 살짝으론 안 날아가요. <b>끝까지 힘껏</b> 콩!', me: '…무거운 건, 힘껏.' }] },
  { id: '5-3', st: 5, name: '가장 넓은 무대', what: '지금까지 전부. 마지막엔 1박 구간도.', bpm: 92, sec: 75, sp: [2, 2, 1, 2], boss: true, drops: [0.22, 0.5], pick: (i, r) => r() < .4 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: (n, p) => p && n.b - p.b === 1, t: '[마지막 강] 여기부터 <b>1박</b>씩 몰아쳐요. 지금까지 배운 거 다 꺼내기. 당신 줄, 이제 충분히 울려요♥', me: '…할 수 있다.' }] },
  // ---------- 시즌 2 · 6장: 줄이 옆으로 누움(물건이 왼쪽·오른쪽에서 날아옴) ----------
  { id: '6-1', st: 6, name: '옆으로 누운 줄', what: '줄이 세로로 섰어요. 물건이 옆에서 날아와요.', bpm: 80, sec: 45, sp: [4, 4, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[시즌 2 · 1강] 오늘은 줄을 <b>옆으로 눕혀</b> 봤어요. 마음이 <b>왼쪽에서 날아오면</b> 줄을 <b>오른쪽으로</b> 당겼다 놓아서 콩! 방향만 바뀌었지, 살살·힘껏은 똑같아요♥', me: '…옆으로 당겨서, 콩.' }] },
  { id: '6-2', st: 6, name: '양옆에서', what: '왼쪽에서도 오른쪽에서도 날아와요.', bpm: 84, sec: 50, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: i < 2 ? -1 : RD(r), str: RS(r) }),
    tips: [{ at: n => n.dir < 0, early: 3.4, t: '[시즌 2 · 2강] 이번엔 <b>오른쪽에서</b>도 와요. 그땐 줄을 <b>왼쪽으로</b> 당겼다가 놓기. 오는 쪽의 <b>반대로 당긴다</b>, 이것만 기억해요~', me: '…오는 쪽의 반대로.' }] },
  { id: '6-3', st: 6, name: '문틀 장터', what: '살살·힘껏이 양옆에서 섞여요.', bpm: 88, sec: 55, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '6-4', st: 6, name: '옆줄 꼬마들', what: '옆줄에도 꼬마들이 놀러 왔어요. 1박 구간 있음.', bpm: 92, sec: 65, sp: [2, 2, 1, 2], boss: true, babies: true, pick: (i, r) => r() < .4 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) } },
  // ---------- 시즌 2 · 7장: 빠르고 제각각(줄은 다시 가로) ----------
  { id: '7-1', st: 7, name: '첫눈 속도', what: '100 빠르기. 배운 것 전부.', bpm: 100, sec: 55, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[시즌 2 · 3강] 여기부턴 <b>고수반</b>이에요. 노래가 빨라져도 하는 건 같아요. <b>눈은 다음 물건 하나만</b>, 뒤에 흐린 건 신경 끄기~', me: '…하나만 본다.' }] },
  { id: '7-2', st: 7, name: '진눈깨비', what: '물방울·낙숫물이 빠르게 섞여요.', bpm: 104, sec: 60, sp: [2, 2, 2, 2], drops: [0.25, 0.55, 0.8], drip: [[0.38, 0.46]], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '7-3', st: 7, name: '제각각', what: '시즌 2 마지막. 전부, 빠르게, 1박까지.', bpm: 108, sec: 75, sp: [2, 1, 2, 1], boss: true, babies: true, drops: [0.2, 0.6], pick: (i, r) => r() < .35 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: (n, p) => p && n.b - p.b === 1, t: '[시즌 2 · 마지막 강] 108 빠르기에 1박. 여기까지 왔으면 당신 줄은 이미 <b>누군가를 울리고</b> 있어요♥', me: '…그랬으면 좋겠다.' }] },
  // ---------- 시즌 2 · 8장: 십자 줄(전작 상하좌우 모드). 가로줄+세로줄이 가운데서 겹침, 물건이 위·아래·왼쪽·오른쪽 네 방향에서 옴. ax 0 위 1 아래 2 왼쪽 3 오른쪽 ----------
  { id: '8-1', st: 8, name: '십자', what: '가로줄 위에 세로줄이 겹쳤어요. 위아래 다음엔 왼쪽·오른쪽.', bpm: 76, sec: 45, sp: [4, 4, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: i < 4 ? i % 2 : i < 8 ? 2 + i % 2 : Math.floor(r() * 4), str: RS(r) }),
    tips: [{ at: n => n.ax >= 2, early: 3.4, t: '[시즌 2 · 4강] 이제 줄이 <b>십자</b>예요. 왼쪽에서 오면 <b>오른쪽으로</b>, 오른쪽에서 오면 <b>왼쪽으로</b> 당겼다 놓기. 위아래랑 똑같아요~', me: '…오는 쪽의 반대로. 가로든 세로든.' }] },
  { id: '8-2', st: 8, name: '네 방향', what: '위·아래·왼쪽·오른쪽이 섞여서 와요.', bpm: 80, sec: 50, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 4), str: RS(r) }) },
  { id: '8-3', st: 8, name: '다리 위 바람', what: '십자 줄 보스. 네 방향, 1박까지.', bpm: 88, sec: 60, sp: [2, 2, 1, 2], boss: true, pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 4), str: RS(r) }) },
  // ---------- 시즌 2 · 9장: 세 갈래(Y자) 줄. 물건이 위·왼쪽 아래·오른쪽 아래 세 방향에서 옴 ----------
  { id: '9-1', st: 9, name: '세 갈래', what: '줄이 세 갈래로 묶였어요. 위와 왼쪽 아래에서 와요.', bpm: 80, sec: 45, sp: [4, 4, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: i < 2 ? 0 : i < 4 ? 1 : (r() < .5 ? 0 : 1), str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[시즌 2 · 5강] 줄 세 가닥이 가운데에서 만나요. 물건이 오는 쪽의 <b>반대편 가닥 쪽으로</b> 당겼다 놓으면 그쪽으로 콩! 위에서 오면 아래로, 왼쪽 아래에서 오면 <b>오른쪽 위로</b> 당기기~', me: '…오는 쪽의 반대 가닥으로.' }] },
  { id: '9-2', st: 9, name: '세 방향', what: '오른쪽 아래까지, 세 방향 전부.', bpm: 84, sec: 50, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: i < 2 ? 2 : Math.floor(r() * 3), str: RS(r) }),
    tips: [{ at: n => n.ax === 2, early: 3.4, t: '[시즌 2 · 6강] 이제 <b>오른쪽 아래</b>에서도 와요. 그땐 <b>왼쪽 위로</b> 당겼다 놓기. 세 방향이 다 열렸어요♥', me: '…위, 왼쪽, 오른쪽.' }] },
  { id: '9-3', st: 9, name: '세 갈래 골목', what: '시즌 2 진짜 마지막. 세 방향, 1박까지.', bpm: 92, sec: 65, sp: [2, 2, 1, 2], boss: true, pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 3), str: RS(r) }) },
];
LEVELS.forEach((L, i) => { L.idx = i; L.stage = STAGES[L.st - 1]; });

// ---------- 유물 도감: 쳐낸 옛 인류 물건(거미가 붙인 이름 + 옛 이름) ----------
const RELICS = [
  { id: 'D9_bottlecap', nm: '톱니 왕관', old: '병뚜껑', t: '가장자리가 이빨처럼 접혀 있다. 옛사람들은 이걸 머리에 쓰고 왕 노릇을 했겠지. 왕관답게, 무겁다.' },
  { id: 'D9_key', nm: '이빨 달린 막대', old: '열쇠', t: '한쪽 끝에만 이가 나 있다. 무언가를 물어서 열었다고 한다. 무엇을 열었는지는 아무도 모른다.' },
  { id: 'D4_battery', nm: '잠든 통', old: '건전지', t: '흔들어도 속에서 아무 소리가 나지 않는다. 옛사람들은 이 안에 번개를 재워 두었다는 소문이 있다.' },
  { id: 'D9_paperclip', nm: '길 잃은 실', old: '클립', t: '실 한 가닥이 제 몸을 두 번 감고 멈췄다. 거미가 만든 게 아닌데도, 거미줄을 닮았다.' },
  { id: 'D9_button', nm: '구멍 넷 달린 달', old: '단추', t: '작은 달에 구멍이 넷. 실을 꿰어 무언가를 붙잡아 두던 물건. 우리와 하는 일이 같다.' },
  { id: 'D5_spoon', nm: '거꾸로 비추는 거울', old: '숟가락', t: '들여다보면 내가 거꾸로 매달려 있다. 원래 그렇게 사니까, 이상할 건 없다.' },
  { id: 'D9_eraser', nm: '말랑한 돌', old: '지우개', t: '옛사람들은 이걸로 실수를 문질러 없앴다고 한다. 내 고백도 문지르면 없어질까.' },
  { id: 'D5_answersheet', nm: '구멍 난 잎', old: '종이 조각', t: '동그란 구멍이 줄 맞춰 뚫린 잎. 옛사람들은 여기에 무언가를 정성껏 칠했다는데, 다 칠하면 무슨 일이 생겼을까.' },
  { id: 'D2_rebar', nm: '굽은 뼈', old: '철근', t: '다리 속에 숨어 있던 붉은 뼈. 옛 다리들은 이걸로 버텼다. 내 줄은 이보다 가늘지만, 끊어지지 않는다.' },
  { id: 'D5_plane', nm: '날개 접힌 잎', old: '종이비행기', t: '누군가 잎사귀를 접어 날개를 달아 주었다. 바람만 있으면 어디든 간다는데, 하필 내 줄에 걸렸다.' },
  { id: 'D9_yarn', nm: '거인의 고치', old: '실뭉치', t: '누가 이렇게 많은 실을 감아 두었을까. 옛사람들도 실을 자았다니, 조금 반갑다. 생각보다 무겁다.' },
  { id: 'D9_herbarium', nm: '납작한 계절', old: '식물 표본', t: '잎 하나를 종이 사이에 가둬 두었다. 옛사람들도 지나간 계절이 아까웠나 보다.' },
];
const dex = {
  get() { try { return JSON.parse(localStorage.getItem('sp-dex') || '{}'); } catch (e) { return {}; } },
  add(items) { const d = this.get(), fresh = []; items.forEach(i => { if (!RELICS.some(r => r.id === i)) return; if (!d[i]) fresh.push(i); d[i] = (d[i] || 0) + 1; }); localStorage.setItem('sp-dex', JSON.stringify(d)); return fresh; },
};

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
