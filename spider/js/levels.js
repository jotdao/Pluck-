// 단계·레벨·채보. 기획서 '정규 레벨 17개' 표 그대로
'use strict';
const STAGES = [
  { n: 1, light: 'D1_ginkgo', heavy: 'D9_bottlecap', name: '당기기', season: '늦가을', place: '방 앞 처마', bg: 'C1_home', anchor: 'D2_twig', color: '#b8303a',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: false,
    diary: '줄이 아직 기억하고 있었다. 당기면, 울린다. …조금 떨렸지만, 생각보다 괜찮은 소리였어.' },
  { n: 2, light: 'D8w_snowflake', heavy: 'D9_key', name: '힘 조절', season: '초겨울', place: '서리 내린 과수원', bg: 'A1_orchard', anchor: 'D2_bolt', color: '#b8303a',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true,
    diary: '살살과 힘껏. 몇 번이나 삐끗했지만, 그 사이 어딘가에 내 박자가 있는 것 같아.' },
  { n: 3, light: 'D8sp_petal_pink', heavy: 'D9_bottlecap', name: '연달아', season: '봄', place: '옛 상가 처마', bg: 'A3_shops', anchor: 'D2_clothespin', color: '#b8303a',
    leaf: { w: 'D8sp_petal_pink', s: 'D8sp_camellia', stay: 'D8sp_dandelion', any: 'D8sp_petal_white' }, key: 65, minor: false,
    diary: '쉬지 않고 울려도, 줄은 끊어지지 않았다. 나, 생각보다 꽤 튼튼할지도…?' },
  { n: 4, light: 'D8su_leaf', heavy: 'D4_battery', name: '빗방울 털기', season: '여름 장마', place: '비 오는 골목', bg: 'A5_rain_alley', anchor: 'D2_wire', color: '#b8303a',
    leaf: { w: 'D8su_leaf', s: 'D8su_flower', stay: 'D8su_fluff', any: 'D8su_lotus' }, key: 64, minor: true,
    diary: '젖은 줄은 무겁고 찝찝하다. 그래도 탈탈 털어 내면, 다시 가볍게 울어서 다행이야.' },
  { n: 5, light: 'D9_paperclip', heavy: 'D9_key', name: '아기들 지키기', season: '가을', place: '큰 강 다리 밑', bg: 'A4_bridge', anchor: 'D2_rebar', color: '#b8303a',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 67, minor: false,
    diary: '내 줄 옆에서 꼬마들이 웃었다. 쳐다봐서 조금 부끄러웠지만… 오랜만에, 나도 따라 웃었다.' },
  // ---------- EX: 정규(5장)를 깨면 열림 ----------
  { n: 6, s2: true, rot: true, light: 'D9_button', heavy: 'D5_spoon', name: '옆으로 누운 줄', season: '다시, 늦가을', place: '내 방 문틀', bg: 'C3_room', anchor: 'D2_clothespin', color: '#b8303a',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 60, minor: true,
    diary: '줄이 옆으로 누워서 처음엔 좀 어지러웠다. 그래도 떨림은 똑같이 건너가네.' },
  { n: 7, s2: true, rain: true, light: 'D9_eraser', heavy: 'D9_herbarium', name: '제각각', season: '첫눈', place: '눈 덮인 과수원', bg: 'S7_snow', anchor: 'D2_wire', color: '#b8303a',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 63, minor: false,
    diary: '눈이 와도 줄은 운다. 조금씩이지만… 이제는 내가 먼저 울려 봐도 될 것 같아.' },
  { n: 8, s2: true, tri: 4, light: 'D5_answersheet', heavy: 'D2_rebar', name: '십자 줄', season: '늦겨울', place: '바람 부는 다리', bg: 'S8_deck', anchor: 'D2_bolt', color: '#b8303a',
    leaf: { w: 'D5_answersheet', s: 'D2_rebar', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true,
    diary: '가로줄과 세로줄이 겹친 한가운데. 아우, 정신없었지만… 어느 쪽에서 와도 받아칠 수 있었다!' },
  { n: 9, s2: true, tri: 3, light: 'D5_plane', heavy: 'D9_yarn', name: '세 갈래 줄', season: '다시, 봄', place: '옛 상가 골목', bg: 'S9_stairs', anchor: 'D2_ring', color: '#b8303a',
    leaf: { w: 'D5_plane', s: 'D9_yarn', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: false,
    diary: '줄이 세 갈래로 갈라져도, 가운데의 나는 하나다. …꽤 멋있는 말 같은데, 일기장에만 적어 둬야지.' },
];

// kind: band(잎 한 장이 위(dir 1)에서 떨어지거나 아래(-1)에서 솟음, 거미가 박치기로 쳐냄, str = 만나는 높이) | stay(솜털 띠, 가만히) | any(큰 잎 한 장) | drop(물방울, 흔들고 놓기) | rescue(날아오는 물건 쳐내기)
// 세기: 'one' = 세기 조절 배우기 전(한 가지 세기), 'w' 살살, 's' 힘껏
// tip: 그 레벨에서 새로 어려워지는 것을, 처음 나오는 순간 거미스타그램 게시물로 알려 줌
const RD = r => r() < .5 ? 1 : -1, RS = r => r() < .5 ? 's' : 'w';
const LIGHT = ['D9_paperclip', 'D9_button', 'D9_eraser', 'D9_earbud', 'D9_yarn', 'D9_orange'];
const HEAVY = ['D9_key', 'D9_bottlecap', 'D9_herbarium', 'D4_battery', 'D5_spoon'];
const LEVELS = [
  { id: '1-1', st: 1, name: '연습 1일째', what: '떨어지는 잎을 거미 박치기로 뻥.', bpm: 70, sec: 40, sp: [4, 4, 4, 4], pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: n => true, t: '[1강] 아 이거 진짜 기본인데 은근 다들 틀려요. 위에서 뭐 떨어지면 <b>줄 아래로 쭉 당겨 두고</b>, 점선 고리가 <b>노란 동그라미에 딱 겹칠 때 놔주기</b>! 튀어 올라서 콩 쳐주면 시선 바로 뺏겨요♥ 힘 빼고 타이밍만 딱 맞춰 봐요.', me: '…아, 아래로 당겨서, 콩. (진짜 이걸로 되는 거 맞나…)' }] },
  { id: '1-2', st: 1, name: '조금 더 자주', what: '중간부터 잎이 두 배로 자주 와요.', bpm: 70, sec: 45, sp: [4, 2, 2, 4], pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: (n, p) => p && n.b - p.b === 2, t: '[2강] 근데 여기서 텀 생기면 분위기 바로 식거든요? 이제 2박마다 떨어지니까 콩 치고 내려오자마자 <b>바로 다시 당겨 두기</b>! 밀당도 템포 끊기면 끝이에요~', me: '으으… 쉴 틈이 없잖아…! 다, 다리 꼬이면 어쩌지.' }] },
  { id: '1-3', st: 1, name: '박자 타기', what: '조금 빨라져요. 노래에 몸을 맡기기.', bpm: 76, sec: 50, sp: [2, 2, 2, 2], pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: n => true, t: '[3강] 오늘 노래 좀 빨라요~ 잎을 눈으로 쫓아가면 바로 뚝딱이 돼서 절대 안 됨. 시선 힘 풀고 <b>쿵·짝 박자에 몸 맡겨서 콩</b>! 리듬 타는 느낌만 살려도 훨씬 예뻐 보여요♥', me: '…쿵, 짝, 콩. 안 떨려, 나 안 떨려…!' }] },
  { id: '1-4', st: 1, name: '처음 울린 내 줄', what: '1장 마지막. 쉬지 않고 이어져요.', bpm: 80, sec: 55, sp: [2, 2, 2, 2], pick: () => ({ kind: 'band', dir: 1, str: 'one' }) },
  { id: '2-1', st: 2, name: '반대쪽도', what: '잎이 아래에서도 솟아올라요.', bpm: 76, sec: 45, sp: [4, 4, 2, 4], pick: (i, r) => ({ kind: 'band', dir: i < 2 ? -1 : RD(r), str: 'one' }),
    tips: [{ at: n => n.dir < 0, t: '[4강] 의외로 아래에서 솟아오를 때 다들 당황하더라고요? 그럴 땐 <b>줄 위로 당겼다가 놓아서 아래로 콩</b>! 이런 거 안 헷갈리고 툭 넘겨야 여유 있어 보이고 매력 있어요~', me: '…바, 반대로도 콩. 헷갈리면 안 되는데…' }] },
  { id: '2-2', st: 2, name: '살살, 힘껏', what: '가벼운 잎은 살짝, 무거운 물건은 끝까지.', bpm: 76, sec: 50, sp: [4, 4, 4, 4], pick: (i) => ({ kind: 'band', dir: 1, str: i % 4 < 2 ? 'w' : 's' }),
    tips: [{ at: n => n.str === 'w', t: '[5강] 솔직히 힘 조절 못 하면 좀 없어 보이거든요. 팔랑거리는 가벼운 잎은 <b>살짝만 당겨서 톡 콩</b>! 너무 세게 치면 빗나가서 민망해지니까 옆 막대 보면서 세기 맞춰 주기~', me: '…사, 살짝만. 너무 세게 치면 부끄러우니까…' },
      { at: n => n.str === 's', t: '반대로 열쇠나 병뚜껑처럼 뚝 떨어지는 무거운 건 <b>끝까지 확 당겨야 돼요</b>! 살살 쳐선 꿈쩍도 안 함. 강약 조절 잘하는 사람이 진짜 고수인 거 알죠?♥', me: '…이건 끝까지! 으쌰, 힘내라 내 다리…!' }] },
  { id: '2-3', st: 2, name: '번갈아', what: '살살과 힘껏이 번갈아 와요.', bpm: 80, sec: 50, sp: [4, 2, 2, 4], pick: (i, r) => ({ kind: 'band', dir: i < 6 ? 1 : RD(r), str: i % 2 ? 's' : 'w' }),
    tips: [{ at: (n, p) => p && n.dir !== p.dir, t: '[6강] 이제 위아래 다 섞여서 와요~ 어디서 오는지, <b>가벼운지 무거운지 딱 보고 콩</b>! 이거 자연스럽게 넘기면 이제 초보는 탈출한 거예요.', me: '위, 아래, 가까이, 멀리… 아우, 머리가 핑 도는 것 같아…' }] },
  { id: '2-4', st: 2, name: '서리 마당', what: '방향도 세기도 섞여요.', bpm: 84, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '3-1', st: 3, name: '같은 쪽 연타', what: '같은 쪽에서 연달아 와요. 놓자마자 다시 당겨 두기.', bpm: 80, sec: 45, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: Math.floor(i / 3) % 2 ? -1 : 1, str: RS(r) }),
    tips: [{ at: (n, p) => p && n.dir === p.dir && n.b - p.b === 2, t: '[7강] 같은 쪽에서 연달아 올 때 은근 많이 놓치더라고요? 콩 치고 줄 돌아오자마자 <b>바로 다시 당겨 두기</b>! 한 박자만 멍때려도 바로 늦으니까 정신 바짝 차려야 됨~', me: '쉬, 쉴 틈 없이…! 잠깐만, 나 아직 마음의 준비가…!' }] },
  { id: '3-2', st: 3, name: '두 번 딱딱', what: '실에 감긴 건 두 번. 노래에 맞춰 딱, 딱.', bpm: 88, sec: 50, sp: [2, 2, 2, 2], duo: true, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.tw, early: 3.4, t: '[8강] 실에 돌돌 감겨서 오는 거 보이죠? 저건 한 번으론 안 떨어져요! 콩 치면 <b>살짝 떴다가 바로 다음 박에 다시</b> 내려오니까, 얼른 다시 당겨서 <b>딱, 딱! 두 번</b>~ 노래 박수 소리에 맞추면 쉬워요♥', me: '두, 두 번이나…? 딱, 딱. …어, 이거 조금 신나는데?' }] },
  { id: '3-3', st: 3, name: '옛 상가 처마', what: '딱딱이 더 자주. 지금까지 배운 것 전부.', bpm: 92, sec: 60, sp: [2, 2, 2, 2], duo: true, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '4-1', st: 4, coach: true, name: '첫 빗방울', what: '물방울이 떨어지면 흔들어 털기.', bpm: 80, sec: 45, sp: [4, 4, 4, 4], drops: [0.28, 0.52, 0.76], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.kind === 'drop', early: 4.7, t: '[9강] 비 오는 날 줄 관리 어떻게 하냐고 많이들 물어보는데, 물방울 맺히면 줄 무거워져서 아예 안 울려요! 화면 젖어 보이면 바로 털기~ <b>① 줄 꾹 잡고</b> <b>② 잡은 채로 위아래 흔들흔들</b>(둘레 동그라미 채우기) ③ 노래가 차오르다 <b>빵 터질 때 손 떼기</b>! 물 촤악 털리는 거 은근 시원함. 첫 판은 같이 해 봐요♥', me: '으으, 축축해… 흔들흔들, 톡! …누가 보고 있진 않겠지?' }] },
  { id: '4-2', st: 4, name: '비 오는 골목', what: '물방울과 잎이 섞여요.', bpm: 84, sec: 55, sp: [2, 2, 2, 2], drops: [0.18, 0.34, 0.5, 0.66, 0.82], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: r() < .7 ? 'w' : 's' }) },
  { id: '4-3', st: 4, name: '쏟아지는 비', what: '물방울과 살살·힘껏이 쉬지 않고 이어져요.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], drops: [0.3, 0.73], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '5-1', st: 5, name: '첫 관객', what: '하늘에서 떨어지는 물건을 박치기로 쳐내요.', bpm: 84, sec: 50, sp: [2, 2, 2, 2], pick: (i, r) => i % 5 === 4 ? { kind: 'band', dir: RD(r), str: 'w' } : { kind: 'rescue', dir: 1, str: 'w' },
    tips: [{ at: n => n.kind === 'rescue', early: 3.6, t: '[10강] 오늘 줄 위에 꼬마들 놀러 왔더라고요? 머리 위로 옛날 물건 떨어지면 <b>콩 쳐내 주기</b>! 가벼운 건 살짝만 쳐도 충분해요. 이런 데서 다정한 느낌 은근 잘 먹힘♥', me: '꼬, 꼬마들이 보고 있어…! 아, 안 돼, 도망치면 안 돼. …지켜 줄게!' }] },
  { id: '5-2', st: 5, name: '등원 도우미', what: '무거운 물건도, 갑자기 떨어지는 물건도 와요.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], sud: { p: .4, fall: [1.5, 1] }, pick: (i, r) => r() < .6 ? { kind: 'rescue', dir: 1, str: i < 2 ? 's' : RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: n => n.kind === 'rescue' && n.str === 's', early: 3.6, t: '열쇠나 병뚜껑 같은 무거운 건 살짝으론 절대 안 날아가요! 애들 맞기 전에 <b>끝까지 힘껏 콩</b>~ 이럴 땐 또 확 쳐내 줘야 멋있어 보이거든요.', me: '무거운 건, 힘껏…! 흐흥, 이 정도쯤이야 가볍게 쳐낼 수 있다고.' }] },
  { id: '5-3', st: 5, name: '가장 넓은 무대', what: '지금까지 배운 것 전부 나와요.', bpm: 92, sec: 75, sp: [2, 2, 2, 2], boss: true, drops: [0.22, 0.5], sud: { p: .6, fall: [1.5, 1, 1] }, twins: true, pick: (i, r) => r() < .4 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: n => n.sud, early: 2.9, t: '[마지막 강] 오늘은 <b>갑자기 뚝 떨어지는 애들</b>이 엄청 많아요! 지금까지 배운 거 다 꺼낼 타이밍~ 솔직히 여기까지 따라왔으면 당신 줄 이미 꽤 잘 울리는 편이에요♥ 자신감 갖고 가 봐요.', me: '…하, 할 수 있어. 나, 이제 예전처럼 숨기만 하는 거미가 아니니까…!' }] },
  // ---------- EX · 6장: 줄이 옆으로 누움(물건이 왼쪽·오른쪽에서 날아옴) ----------
  { id: '6-1', st: 6, name: '옆으로 누운 줄', what: '줄이 세로로 섰어요. 물건이 옆에서 날아와요.', bpm: 80, sec: 45, sp: [4, 4, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[EX · 1강] 요청 많아서 EX편 가져왔어요♥ 오늘은 줄을 세로로 눕혀 봤는데, 왼쪽에서 날아오면 <b>오른쪽으로 당겼다 놓아서 콩</b>! 방향만 바뀌었지 살살·힘껏은 똑같아요~', me: '…여, 옆으로 당겨서, 콩. 방향만 바뀐 거니까… 안 헷갈릴 거야, 아마도.' }] },
  { id: '6-2', st: 6, name: '양옆에서', what: '왼쪽에서도 오른쪽에서도 날아와요.', bpm: 84, sec: 50, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: i < 2 ? -1 : RD(r), str: RS(r) }),
    tips: [{ at: n => n.dir < 0, early: 3.4, t: '[EX · 2강] 이제 오른쪽에서도 와요! 그땐 <b>왼쪽으로 당겼다가 놓기</b>~ 그냥 <b>오는 쪽 반대로 당긴다</b>, 이것만 기억하면 끝이에요. 생각보다 금방 감 잡힘.', me: '오는 쪽의 반대로… 좋아, 이번엔 진짜 완벽하게 이해했어!' }] },
  { id: '6-3', st: 6, name: '문틀 장터', what: '살살·힘껏이 양옆에서 섞여요.', bpm: 88, sec: 55, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '6-4', st: 6, name: '옆줄 꼬마들', what: '옆줄에도 꼬마들이 놀러 왔어요. 1박 구간 있음.', bpm: 92, sec: 65, sp: [2, 2, 1, 2], boss: true, babies: true, pick: (i, r) => r() < .4 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: (n, p, x) => x && x.b - n.b === 1, t: '여기부턴 EX답게 <b>1박씩 몰아쳐요</b>! 하나 치고 구경할 시간 없으니까, 콩 하자마자 <b>바로 다음 거 당기기</b>~', me: '하, 한 박자마다…?! 숨은 언제 쉬는데…!' }] },
  // ---------- EX · 7장: 빠르고 제각각(줄은 다시 가로) ----------
  { id: '7-1', st: 7, name: '첫눈 속도', what: '100 빠르기. 배운 것 전부.', bpm: 100, sec: 55, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[EX · 3강] 여기서부턴 솔직히 좀 빡세요~ 노래 빨라져도 하는 건 똑같으니까 시선은 무조건 <b>다음 물건 하나에만 고정</b>! 뒤에 흐린 건 그냥 신경 끄세요.', me: '빠, 빡세대…! 어, 어떡해, 하나만 보자, 하나만…!' }] },
  { id: '7-2', st: 7, name: '진눈깨비', what: '물방울이 빠르게 섞여요.', bpm: 104, sec: 60, sp: [2, 2, 2, 2], drops: [0.25, 0.55, 0.8], pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '7-3', st: 7, name: '제각각', what: 'EX 마지막. 전부, 빠르게, 1박까지.', bpm: 108, sec: 75, sp: [2, 1, 2, 1], boss: true, babies: true, drops: [0.2, 0.6], pick: (i, r) => r() < .35 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: (n, p) => p && n.b - p.b === 1, t: '[EX · 마지막 강] 108 빠르기에 1박은 좀 심하긴 한데… 여기까지 온 거면 솔직히 이미 <b>누구 줄 하나는 제대로 울리고</b> 있을걸요?♥ 완강 인정!', me: '…그, 그랬으면 좋겠다. 내 줄도, 누군가에게 닿았으면…' }] },
  // ---------- EX · 8장: 십자 줄(전작 상하좌우 모드). 가로줄+세로줄이 가운데서 겹침, 물건이 위·아래·왼쪽·오른쪽 네 방향에서 옴. ax 0 위 1 아래 2 왼쪽 3 오른쪽 ----------
  { id: '8-1', st: 8, name: '십자', what: '가로줄 위에 세로줄이 겹쳤어요. 위아래 다음엔 왼쪽·오른쪽.', bpm: 76, sec: 45, sp: [4, 4, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: i < 4 ? i % 2 : i < 8 ? 2 + i % 2 : Math.floor(r() * 4), str: RS(r) }),
    tips: [{ at: n => n.ax >= 2, early: 3.4, t: '[EX · 4강] 십자 줄 궁금해하는 분들 많아서 가져왔어요~ <b>왼쪽에서 오면 오른쪽, 오른쪽에서 오면 왼쪽</b>! 위아래랑 원리 똑같으니까 쫄지 말고 당겨 봐요.', me: '오는 쪽의 반대로, 가로든 세로든… 으으, 팔다리가 여덟 개라 다행이야.' }] },
  { id: '8-2', st: 8, name: '네 방향', what: '위·아래·왼쪽·오른쪽이 섞여서 와요.', bpm: 80, sec: 50, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 4), str: RS(r) }) },
  { id: '8-3', st: 8, name: '다리 위 바람', what: '십자 줄 보스. 네 방향, 1박까지.', bpm: 88, sec: 60, sp: [2, 2, 1, 2], boss: true, pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 4), str: RS(r) }) },
  // ---------- EX · 9장: 세 갈래(Y자) 줄. 물건이 위·왼쪽 아래·오른쪽 아래 세 방향에서 옴 ----------
  { id: '9-1', st: 9, name: '세 갈래', what: '줄이 세 갈래로 묶였어요. 위와 왼쪽 아래에서 와요.', bpm: 80, sec: 45, sp: [4, 4, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: i < 2 ? 0 : i < 4 ? 1 : (r() < .5 ? 0 : 1), str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[EX · 5강] 이제 세 갈래 줄이에요! 물건 오는 쪽 <b>반대편 가닥으로 당겼다 놓으면</b> 그대로 콩~ 위에서 오면 아래로, 왼쪽 아래에서 오면 <b>오른쪽 위로 당기기</b>! 헷갈리면 몇 번만 연습해 봐요♥', me: '…오는 쪽의 반대 가닥으로. 세 갈래쯤이야, 이제 나도 꽤 익숙… 아, 아니야, 방심하면 안 돼!' }] },
  { id: '9-2', st: 9, name: '세 방향', what: '오른쪽 아래까지, 세 방향 전부.', bpm: 84, sec: 50, sp: [4, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: 1, ax: i < 2 ? 2 : Math.floor(r() * 3), str: RS(r) }),
    tips: [{ at: n => n.ax === 2, early: 3.4, t: '[EX · 6강] 마지막 오른쪽 아래까지 다 열렸어요~ 그땐 <b>왼쪽 위로 당겼다 놓기</b>! 세 방향 다 되면 솔직히 이제 내가 알려 줄 것도 없네요. 졸업 축하♥', me: '위, 왼쪽, 오른쪽…! 좋아, 다 덤벼! …라고 말해 봤는데, 역시 조금 떨린다.' }] },
  { id: '9-3', st: 9, name: '세 갈래 골목', what: 'EX 진짜 마지막. 세 방향, 1박까지.', bpm: 92, sec: 65, sp: [2, 2, 1, 2], boss: true, pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 3), str: RS(r) }) },
];
LEVELS.forEach((L, i) => { L.idx = i; L.stage = STAGES[L.st - 1]; });

// ---------- 유물 도감: 쳐낸 옛 인류 물건(거미가 붙인 이름 + 옛 이름) ----------
const RELICS = [
  { id: 'D9_bottlecap', nm: '톱니 왕관', old: '병뚜껑', t: '가장자리가 이빨처럼 접혀 있다. 옛사람들은 이걸 머리에 쓰고 왕 노릇을 했겠지. 왕관답게 무거워서, 처음엔 쳐내다 허리 삐끗할 뻔했다.' },
  { id: 'D9_key', nm: '이빨 달린 막대', old: '열쇠', t: '한쪽 끝에만 이가 나 있다. 무언가를 물어서 열었다고 한다. …닫아 둔 내 방문도 열 수 있을까, 잠깐 생각했다.' },
  { id: 'D4_battery', nm: '잠든 통', old: '건전지', t: '흔들어도 속에서 아무 소리가 나지 않는다. 옛사람들은 이 안에 번개를 재워 두었다는 소문이 있다. 깨어나면 무서우니까 조심조심 쳐냈다.' },
  { id: 'D9_paperclip', nm: '길 잃은 실', old: '클립', t: '실 한 가닥이 제 몸을 두 번 감고 멈췄다. 거미가 만든 게 아닌데도 거미줄을 닮아서, 조금 친근하다.' },
  { id: 'D9_button', nm: '구멍 넷 달린 달', old: '단추', t: '작은 달에 구멍이 넷. 실을 꿰어 무언가를 붙잡아 두던 물건. 우리와 하는 일이 같아서 왠지 모르게 반갑다.' },
  { id: 'D5_spoon', nm: '거꾸로 비추는 거울', old: '숟가락', t: '들여다보면 내가 거꾸로 매달려 있다. 원래 그렇게 사니까 이상할 건 없는데… 내 얼굴이랑 눈 마주치니까 괜히 민망해.' },
  { id: 'D9_eraser', nm: '말랑한 돌', old: '지우개', t: '옛사람들은 이걸로 실수를 문질러 없앴다고 한다. 으으… 그때 내 어설픈 고백도 문지르면 없어질까.' },
  { id: 'D5_answersheet', nm: '구멍 난 잎', old: '종이 조각', t: '동그란 구멍이 줄 맞춰 뚫린 잎. 옛사람들은 여기에 무언가를 정성껏 칠했다는데, 나도 잘 칠할 수 있을까.' },
  { id: 'D2_rebar', nm: '굽은 뼈', old: '철근', t: '다리 속에 숨어 있던 붉은 뼈. 옛 다리들은 이걸로 버텼다. 내 줄은 이보다 훨씬 가늘지만… 그래도 안 끊어지니까, 꽤 대단하지 않나?' },
  { id: 'D5_plane', nm: '날개 접힌 잎', old: '종이비행기', t: '누군가 잎사귀를 접어 날개를 달아 주었다. 바람만 있으면 어디든 간다는데, 하필 내 줄에 걸렸다. 미안, 잠깐만 쉬다 가.' },
  { id: 'D9_yarn', nm: '거인의 고치', old: '실뭉치', t: '누가 이렇게 많은 실을 감아 두었을까. 옛사람들도 실을 자았다니 조금 반갑다. …근데 생각보다 너무 무거워서 깜짝 놀랐어.' },
  { id: 'D9_herbarium', nm: '납작한 계절', old: '식물 표본', t: '잎 하나를 종이 사이에 가둬 두었다. 옛사람들도 지나간 계절이 아까웠나 보다. 나도 오늘을 잘 접어 두고 싶다.' },
];
const dex = {
  get() { try { return JSON.parse(localStorage.getItem('sp-dex') || '{}'); } catch (e) { return {}; } },
  add(items) { const d = this.get(), fresh = []; items.forEach(i => { if (!RELICS.some(r => r.id === i)) return; if (!d[i]) fresh.push(i); d[i] = (d[i] || 0) + 1; }); localStorage.setItem('sp-dex', JSON.stringify(d)); return fresh; },
};

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// 갑자기 떨어지는 물건(L.sud): 화면 위에 실로 매달려 있다가(hang박) 실이 끊기며 떨어짐(sud박). 치는 때는 늘 정박.
// p = 위에서 오는 물건 중 몇이나, fall = 떨어지는 데 걸리는 박자 후보. 원래 채보의 뽑기 순서를 건드리지 않게 난수는 따로 씀
function suddenly(notes, L) {
  const r = rng(4099 + L.idx * 31); let first = L.tips && L.tips.some(t => t.at({ sud: 1, b: 0 })), run = 0;
  for (let k = 2; k < notes.length; k++) {
    const n = notes[k], p = notes[k - 1];
    if (n.dir !== 1 || n.kind === 'drop' || p.kind === 'drop' || n.b - p.b < 2 || run >= 2 || (!first && r() > L.sud.p)) { run = 0; continue; }
    n.sud = first ? Math.max(...L.sud.fall) : L.sud.fall[Math.floor(r() * L.sud.fall.length)]; n.hang = [1.25, 1.5, 1.75][Math.floor(r() * 3)]; run++;
    if (first) { first = false; n.hang = 1.75; if (n.b - p.b < 4) { notes.splice(k - 1, 1); k--; } } // 처음 배울 땐 앞을 비워 둠
  }
}

// 두 번 쳐야 하는 물건(tw 1·2): 실에 감겨 와서 첫 박에 실이 풀리며 살짝 떴다가, 다음 박에 다시 내려와 날아감. 되돌아오려면 위에서 온 것이어야 함(dir 1)
const twin = n => { const m = { ...n, b: n.b + 1, tw: 2, sud: 0 }; n.tw = 1; n.mate = m; m.from = null; return [n, m]; };
// 딱딱 레벨(L.duo): 두 마디짜리 말 '쿵 . 쿵 . 딱 딱 . .', 후렴은 '딱 딱 . . 딱 딱 . .'. 뒤의 두 박은 노래가 대답하는 자리라 비워 둠(song.js)
function duoNotes(L, total, r) {
  const out = [], N = Math.ceil(total / 16), hi = Math.round((8 + .62 * (total - 12)) / 16); let i = 0;
  for (let w = 8; w <= total - 8; w += 8) {
    const k = Math.floor(w / 16), C = k >= hi || (hi >= 4 && k === 2), first = w === 8;
    for (const o of first ? [0, 4] : C ? [0, 4] : [0, 2, 4]) {
      const n = L.pick(i++, r); n.b = w + o;
      if (o === 4 || (C && !first)) { n.dir = 1; out.push(...twin(n)); } else out.push(n);
    }
  }
  return out;
}

// 채보 만들기: 쉬운 앞부분 → 하이라이트 → 끝. 박자는 정수(1박 구간만 촘촘)
function buildChart(L) {
  const r = rng(L.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const total = Math.floor(L.sec * L.bpm / 60);
  const notes = [], start = 8, end = total - 4;
  const secOf = b => { const f = (b - start) / (end - start); return f < .3 ? 0 : f < .62 ? 1 : f < .88 ? 2 : 3; };
  // 물방울 자리 먼저 (앞 3박 떨어지고, 앞뒤 비움)
  const dropB = (L.drops || []).map(f => Math.round((start + f * (end - start)) / 16) * 16).filter((d, i, a) => d >= 16 && d <= end && a.indexOf(d) === i); // 물 털기는 늘 4마디 묶음의 첫 박 = 노래가 기를 모으다 터지는 자리(song.js)
  const busy = b => dropB.some(d => b > d - 5 && b < d + 3);
  let b = start, i = 0, di = 0;
  if (L.duo) { notes.push(...duoNotes(L, total, r)); b = end + 1; }
  while (b <= end) {
    if (di < dropB.length && b >= dropB[di] - 1) { notes.push({ b: dropB[di], kind: 'drop' }); b = dropB[di] + 4; di++; continue; }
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
  if (L.sud) suddenly(notes, L);
  if (L.twins) for (let k = 4; k < notes.length - 2; k++) { // 섞어 넣기: 묶음의 둘째 마디 첫 박만 두 번으로 바꾸고 바로 뒤 하나를 비움
    const n = notes[k], x = notes[k + 1]; if (n.b % 8 !== 4 || n.sud || n.kind === 'drop' || x.kind === 'drop' || notes[k + 2].b - n.b < 3) continue;
    n.dir = 1; notes.splice(k, 2, ...twin(n)); k++;
  }
  notes.forEach(n => {
    n.state = 0; // 0 대기, 1 성공, 2 실패
    // 단계마다 가벼운 것 1개·무거운 것 1개 디자인만(사용자: 여러 디자인이면 무게가 헷갈림)
    if (n.kind === 'band' || n.kind === 'rescue') n.item = n.str === 's' ? L.stage.heavy : L.stage.light;
  });
  return { notes, total };
}
