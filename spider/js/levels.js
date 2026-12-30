// 단계·레벨·채보. 메인 = 1~6장, EX = 7~9장(s2). 장의 마지막 레벨(N-S)이 메인 스테이지, 그 앞은 튜토리얼
// 규칙(사용자 2026-12-29): 메인 스테이지(N-S)에는 tips를 달지 않음(멈춰서 알려 주는 설명·따라 하기 없음). 새로 나오는 것은 그 앞 튜토리얼 레벨에서 먼저 가르칠 것
'use strict';
const STAGES = [
  { n: 1, light: 'D1_ginkgo', heavy: null, name: '당기기', season: '늦가을', place: '방 앞 처마', bg: 'C1_home', anchor: 'D2_twig', color: '#b8303a',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: true },
  { n: 2, light: 'D8w_snowflake', heavy: 'D9_key', name: '힘 조절', season: '초겨울', place: '서리 내린 과수원', bg: 'A1_orchard', anchor: 'D2_bolt', color: '#b8303a',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true },
  { n: 3, light: 'D8sp_petal_pink', heavy: 'D9_bottlecap', name: '연달아', season: '봄', place: '옛 상가 처마', bg: 'A3_shops', anchor: 'D2_clothespin', color: '#b8303a',
    leaf: { w: 'D8sp_petal_pink', s: 'D8sp_camellia', stay: 'D8sp_dandelion', any: 'D8sp_petal_white' }, key: 65, minor: true },
  { n: 4, light: 'D8su_leaf', heavy: 'D4_battery', name: '빗방울 털기', season: '여름 장마', place: '비 오는 골목', bg: 'A5_rain_alley', anchor: 'D2_wire', color: '#b8303a',
    leaf: { w: 'D8su_leaf', s: 'D8su_flower', stay: 'D8su_fluff', any: 'D8su_lotus' }, key: 64, minor: true },
  { n: 5, light: 'D9_paperclip', heavy: 'D9_key', name: '아기들 지키기', season: '가을', place: '큰 강 다리 밑', bg: 'A4_bridge', anchor: 'D2_rebar', color: '#b8303a',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 67, minor: true },
  { n: 6, rot: true, light: 'D9_button', heavy: 'D5_spoon', name: '옆으로 누운 줄', season: '다시, 늦가을', place: '내 방 문틀', bg: 'C3_room', anchor: 'D2_clothespin', color: '#b8303a',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 60, minor: true },
  // ---------- EX: 메인(6장)을 깨면 열림 ----------
  { n: 7, s2: true, rain: true, light: 'D9_eraser', heavy: 'D9_herbarium', name: '제각각', season: '첫눈', place: '눈 덮인 과수원', bg: 'S7_snow', anchor: 'D2_wire', color: '#b8303a',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 63, minor: true },
  { n: 8, s2: true, tri: 4, light: 'D5_answersheet', heavy: 'D2_rebar', name: '십자 줄', season: '늦겨울', place: '바람 부는 다리', bg: 'S8_deck', anchor: 'D2_bolt', color: '#b8303a',
    leaf: { w: 'D5_answersheet', s: 'D2_rebar', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true },
  { n: 9, s2: true, tri: 3, light: 'D5_plane', heavy: 'D9_yarn', name: '세 갈래 줄', season: '다시, 봄', place: '옛 상가 골목', bg: 'S9_stairs', anchor: 'D2_ring', color: '#b8303a',
    leaf: { w: 'D5_plane', s: 'D9_yarn', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: true },
];

// kind: band(잎 한 장이 위(dir 1)에서 떨어지거나 아래(-1)에서 솟음, 거미가 박치기로 쳐냄, str = 만나는 높이) | stay(솜털 띠, 가만히) | any(큰 잎 한 장) | drop(물방울, 흔들고 놓기) | rescue(날아오는 물건 쳐내기) | kid(하늘에서 떨어지는 꼬마 거미: 내 거미 머리 위 빈자리에 들어오는 박에 화면을 눌러 받음. 전작의 '오브 클릭')
// 세기: 'one' = 세기 조절 배우기 전(한 가지 세기), 'w' 살살, 's' 힘껏
// tip: 그 레벨에서 새로 어려워지는 것을, 처음 나오는 순간 거미스타그램 게시물로 알려 줌
const RD = r => r() < .5 ? 1 : -1, RS = r => r() < .5 ? 's' : 'w';
const LIGHT = ['D9_paperclip', 'D9_button', 'D9_eraser', 'D9_earbud', 'D9_yarn', 'D9_orange'];
const HEAVY = ['D9_key', 'D9_bottlecap', 'D9_herbarium', 'D4_battery', 'D5_spoon'];
// 폴리리듬 물건: 리듬 이름(a·b·c)이 곧 오는 쪽과 무게
const PV = (i, r, v = 'bac'[i % 3]) => ({ kind: 'band', dir: 1, vo: v, ax: { a: 0, b: 1, c: 2 }[v], str: v === 'c' ? 's' : 'w' });
const LEVELS = [
  { id: '1-1', st: 1, name: '연습 1일째', what: '떨어지는 잎을 거미 박치기로 뻥.', bpm: 70, form: 'A B C', hit: { A: 'x.......' }, pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: n => true, t: '[1강] 아 이거 진짜 기본인데 은근 다들 틀려요. 위에서 뭐 떨어지면 <b>줄 아래로 쭉 당겨 두고</b>, 잎이 <b>동그라미 속 잎 모양 빈자리에 쏙 들어올 때 놔주기</b>! 거미는 가만히 두고 잎만 봐요. 놓기만 하면 튀어 올라서 시선 바로 뺏겨요♥ 힘 빼고 타이밍만 딱 맞춰 봐요.', me: '…아, 아래로 당겨서, 놓기. (진짜 이걸로 되는 거 맞나…)' }] },
  { id: '1-2', st: 1, name: '조금 더 자주', what: '중간부터 잎이 두 배로 자주 와요.', bpm: 72, form: 'A B C', hit: { A: 'x.......', B: 'x...x...|x.......', C: 'x...x...' }, pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: (n, p) => p && n.b - p.b === 2, t: '[2강] 근데 여기서 텀 생기면 분위기 바로 식거든요? 이제 2박마다 떨어지니까 놓고 내려오자마자 <b>바로 다시 당겨 두기</b>! 밀당도 템포 끊기면 끝이에요~', me: '으으… 쉴 틈이 없잖아…! 다, 다리 꼬이면 어쩌지.' }] },
  { id: '1-3', st: 1, name: '박자 타기', what: '띄엄, 띄엄. 끝에는 첫 엇박도 나와요.', bpm: 76, form: 'A C B D', hit: { A: 'x...x...|x...x...', C: 'x.....x.|..x.....', D: 'x..x....|x.......' }, pick: () => ({ kind: 'band', dir: 1, str: 'one' }),
    tips: [{ at: n => true, t: '[3강] 계속 똑같이 치면 좀 질리잖아요~ 이제 <b>한 박 쉬었다 오고, 바로 또 오고</b> 그래요. 눈으로 쫓아가면 바로 뚝딱이 되니까 <b>노래 듣고 놓기</b>! 밀당은 원래 불규칙해야 설레는 거 알죠?♥', me: '…쿵, 짝, 놓기. 안 떨려, 나 안 떨려…!' },
      { at: (n, p) => p && (n.b - p.b) % 1, early: 3, t: '[보충] 이번엔 <b>엇박</b>! 하나 치고, 다음 건 박자 딱 위가 아니라 <b>그 사이</b>에 와요. 쿵… <b>따!</b> 이렇게. 눈으로 세지 말고 노래가 살짝 먼저 치고 나가는 걸 들어요♥', me: '쿵… 따. 쿵… 따. …나처럼 조금 어긋난 박자네.' }] },
  { id: '1-4', st: 1, name: '처음 울린 내 줄', what: '엇박. 박자 사이에 하나가 숨어 있어요.', bpm: 80, form: 'A B C D', hit: { A: 'x...x...|x.....x.|..x.....|x...x...', C: 'x..x....' }, pick: () => ({ kind: 'band', dir: 1, str: 'one' }) },
  { id: '2-1', st: 2, name: '반대쪽도', what: '세 박자 왈츠. 이번엔 잎이 아래에서만 솟아올라요.', bpm: 84, form: 'A B C', hit: { A: 'x.....' }, pick: () => ({ kind: 'band', dir: -1, str: 'one' }),
    tips: [{ at: n => n.dir < 0, t: '[4강] 의외로 아래에서 솟아오를 때 다들 당황하더라고요? 그럴 땐 <b>줄 위로 당겼다가 놓기</b>! 이런 거 안 헷갈리고 툭 넘겨야 여유 있어 보이고 매력 있어요~', me: '…바, 반대로 당겨서 놓기. 헷갈리면 안 되는데…' }] },
  { id: '2-2', st: 2, name: '살살, 힘껏', what: '가벼운 잎은 살짝, 무거운 물건은 끝까지.', bpm: 84, form: 'A B C', hit: { A: 'x.....' }, pick: (i) => ({ kind: 'band', dir: 1, str: i % 4 < 2 ? 'w' : 's' }),
    tips: [{ at: n => n.str === 'w', t: '[5강] 솔직히 힘 조절 못 하면 좀 없어 보이거든요. 팔랑거리는 가벼운 잎은 <b>살짝만 당겨서 놓기</b>! 너무 세게 치면 빗나가서 민망해지니까 옆 막대 보면서 세기 맞춰 주기~', me: '…사, 살짝만. 너무 세게 치면 부끄러우니까…' },
      { at: n => n.str === 's', t: '반대로 열쇠나 병뚜껑처럼 뚝 떨어지는 무거운 건 <b>끝까지 확 당겨야 돼요</b>! 살살 쳐선 꿈쩍도 안 함. 강약 조절 잘하는 사람이 진짜 고수인 거 알죠?♥', me: '…이건 끝까지! 으쌰, 힘내라 내 다리…!' }] },
  { id: '2-3', st: 2, name: '번갈아', what: '왈츠 위를 두 박씩 엇갈려 걸어요.', bpm: 88, form: 'A B C', hit: { A: 'x.....|x.....|x...x.|..x...', C: 'x...x.|..x...|x.....|x.....' }, pick: (i, r) => ({ kind: 'band', dir: i < 6 ? 1 : RD(r), str: i % 2 ? 's' : 'w' }),
    tips: [{ at: (n, p) => p && n.dir !== p.dir, t: '[6강] 이제 위아래 다 섞여서 와요~ 어디서 오는지, <b>가벼운지 무거운지 딱 보고 놓기</b>! 이거 자연스럽게 넘기면 이제 초보는 탈출한 거예요.', me: '위, 아래, 가까이, 멀리… 아우, 머리가 핑 도는 것 같아…' }] },
  { id: '2-4', st: 2, name: '서리 마당', what: '방향도 세기도 섞이고, 왈츠에 엇박이 껴요.', bpm: 92, form: 'A C B D', hit: { A: 'x...x.|..x...|x.....|x.....', C: 'x..x..|x.....' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '3-1', st: 3, name: '같은 쪽 연타', what: '같은 쪽에서 연달아. 놓자마자 다시 당겨 두기.', bpm: 84, form: 'A B C D', hit: { A: 'x...x...|x...x...', C: 'x...x.x.|..x.....' }, pick: (i, r) => ({ kind: 'band', dir: Math.floor(i / 3) % 2 ? -1 : 1, str: RS(r) }),
    tips: [{ at: (n, p) => p && n.dir === p.dir && n.b - p.b === 2, t: '[7강] 같은 쪽에서 연달아 올 때 은근 많이 놓치더라고요? 놓고 줄 돌아오자마자 <b>바로 다시 당겨 두기</b>! 한 박자만 멍때려도 바로 늦으니까 정신 바짝 차려야 됨~', me: '쉬, 쉴 틈 없이…! 잠깐만, 나 아직 마음의 준비가…!' }] },
  { id: '3-2', st: 3, name: '두 번 딱딱', what: '실에 감긴 건 두 번. 노래에 맞춰 딱, 딱.', bpm: 88, form: 'A C B D', hit: { A: 'x...x...|T.......', C: 'T.......|x...T...' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.tw, early: 3.4, t: '[8강] 실에 돌돌 감겨서 오는 거 보이죠? 저건 한 번으론 안 떨어져요! 한 번 치면 <b>살짝 떴다가 바로 다음 박에 다시</b> 내려오니까, 얼른 다시 당겨서 <b>딱, 딱! 두 번</b>~ 두 번째는 <b>세게든 살살이든</b> 박자만 맞으면 OK♥', me: '두, 두 번이나…? 딱, 딱. …어, 이거 조금 신나는데?' }] },
  { id: '3-3', st: 3, name: '옛 상가 처마', what: '딱딱이 자꾸 엉뚱한 박에서 나와요.', bpm: 92, form: 'A C B D A C B D C', hit: { A: 'x.x...x.|..T.....', C: 'T.....T.|....x...|T.......|T.....x.' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '4-1', st: 4, coach: true, name: '첫 빗방울', what: '물방울이 떨어지면 흔들어 털기.', bpm: 78, form: 'A C* B C*', hit: { A: 'x.......', C: 'x..x....|x.......' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => n.kind === 'drop', early: 4.7, t: '[9강] 비 오는 날 줄 관리 어떻게 하냐고 많이들 물어보는데, 물방울 맺히면 줄 무거워져서 아예 안 울려요! 화면 젖어 보이면 바로 털기~ <b>① 줄 꾹 잡고</b> <b>② 잡은 채로 위아래 흔들흔들</b>(둘레 동그라미 채우기) <b>③ 노래가 빵 터질 때 손 떼기</b>! 물 촤악 털리는 거 은근 시원함. 첫 판은 같이 해 봐요♥', me: '으으, 축축해… 흔들흔들, 톡! …누가 보고 있진 않겠지?' }] },
  { id: '4-2', st: 4, name: '비 오는 골목', what: '셋, 셋, 둘. 엇박 사이로 딱딱도 돌아와요.', bpm: 82, form: 'A C* B C* D*', hit: { A: 'x..x....|x.......|T.......|x.......', C: 'x..x....|x..x....|T....x..|x..x....' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: r() < .7 ? 'w' : 's' }) },
  { id: '4-3', st: 4, name: '쏟아지는 비', what: '물방울도 엇박도 쏟아져요.', bpm: 86, form: 'A C* D* B C* D* B C*', hit: { A: 'x..x....|x...x...|T.....x.|..x.....', C: 'x..x..x.|..x..x..|T....x..|x..x....' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '5-1', st: 5, name: '첫 관객', what: '네 박, 세 박, 네 박, 세 박. 꼬마가 떨어지면 눌러서 받아요.', bpm: 84, form: 'A B C', hit: { A: 'x...k...|x.....', C: 'x...x...|x..k..' }, pick: (i, r) => i % 5 === 4 ? { kind: 'band', dir: RD(r), str: 'w' } : { kind: 'rescue', dir: 1, str: 'w' },
    tips: [{ at: n => n.kind === 'rescue', early: 3.6, t: '[10강] 오늘 노래는 <b>네 박, 세 박이 번갈아</b> 와서 자꾸 한 발 먼저 넘어가요. 나팔 소리 말고 <b>튜바 쿵 소리</b>를 따라가기! 떨어지는 물건은 가벼우니까 살짝만 쳐도 충분해요~', me: '네 박, 세 박… 발이 여덟 개인데도 헷갈려…!' },
      { at: n => n.kind === 'kid', early: 3.4, t: '어머, 하늘에서 <b>꼬마들이 떨어져요</b>! 이건 치면 안 되고 받아 줘야 해요. 꼬마가 내 거미 머리 위 <b>꼬마 모양 빈자리에 쏙 들어오는 순간 화면을 톡 누르기</b>! 당길 필요 없이 누르기만 하면 돼요(자판은 스페이스). 받아 준 꼬마는 줄에 조르르 매달린답니다♥', me: '꼬, 꼬마가 떨어진다…! 아, 안 돼, 도망치면 안 돼. …내가 받아 줄게!' }] },
  { id: '5-2', st: 5, name: '등원 도우미', what: '무거운 물건 사이로 꼬마들이 연달아 떨어져요.', bpm: 88, form: 'A B C', hit: { A: 'x...x...|x..k..', C: 'x...k.k.|x..x..' }, sud: { p: .4, fall: [1.5, 1], from: 14 }, pick: (i, r) => r() < .6 ? { kind: 'rescue', dir: 1, str: i < 2 ? 's' : RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) },
    tips: [{ at: n => n.kind === 'rescue' && n.str === 's', early: 3.6, t: '열쇠나 병뚜껑 같은 무거운 건 살짝으론 절대 안 날아가요! 애들 맞기 전에 <b>끝까지 힘껏 당겨서 놓기</b>~ 이럴 땐 또 확 쳐내 줘야 멋있어 보이거든요.', me: '무거운 건, 힘껏…! 흐흥, 이 정도쯤이야 가볍게 쳐낼 수 있다고.' },
      { at: n => n.sud, early: 2.9, t: '위에 <b>실로 매달려 있는 애</b> 보이죠? 저건 가만히 있다가 <b>갑자기 뚝</b> 떨어져요! 매달린 게 보이면 <b>미리 당겨 두고</b>, 떨어져서 빈자리에 들어올 때 놓기~ 치는 박자는 똑같으니까 놀라지만 않으면 돼요♥', me: '뚝 떨어진대…! 미, 미리 당겨 두면 되니까. 안 놀랄 거야, 아마도.' }] },
  { id: '5-3', st: 5, name: '가장 넓은 무대', what: '지금까지 배운 것 전부. 박자도 계속 바뀌어요.', bpm: 92, form: 'A C* B D* C*', hit: { A: 'x...x...|x..x..|x...T...|x..k..', C: 'x..x..x.|..k.k.|x...T...|x..x..' }, boss: true, pic: true, sud: { p: .6, fall: [1.5, 1, 1] }, pick: (i, r) => r() < .4 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) } },
  // ---------- 6장(메인의 마지막 장): 줄이 옆으로 누움(물건이 왼쪽·오른쪽에서 날아옴) ----------
  { id: '6-1', st: 6, name: '옆으로 누운 줄', what: '다섯 박자. 줄이 세로로 섰어요. 물건이 옆에서 날아와요.', bpm: 100, form: 'A B C D', hit: { A: 'x.....x...', B: 'x.....x...|x.....k...|x.....x...|x..k..T...', C: 'x..k..x...|x..k..T...' }, pick: (i, r) => ({ kind: 'band', dir: 1, str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[11강] 오늘은 줄을 세로로 세워 봤어요♥ 왼쪽에서 날아오면 <b>오른쪽으로 당겼다 놓기</b>! 방향만 바뀌었지 살살·힘껏은 똑같아요~', me: '…여, 옆으로 당겨서, 놓기. 방향만 바뀐 거니까… 안 헷갈릴 거야, 아마도.' }] },
  { id: '6-2', st: 6, name: '양옆에서', what: '다섯 박자, 끝은 딱딱. 왼쪽에서도 오른쪽에서도 날아와요.', bpm: 104, form: 'A B C D', hit: { A: 'x.....x...|x..k..T...', C: 'x..x..k...|x..k..T...' }, pick: (i, r) => ({ kind: 'band', dir: i < 2 ? -1 : RD(r), str: RS(r) }),
    tips: [{ at: n => n.dir < 0, early: 3.4, t: '[12강] 이제 오른쪽에서도 와요! 그땐 <b>왼쪽으로 당겼다가 놓기</b>~ 그냥 <b>오는 쪽 반대로 당긴다</b>, 이것만 기억하면 끝이에요. 생각보다 금방 감 잡힘.', me: '오는 쪽의 반대로… 좋아, 이번엔 진짜 완벽하게 이해했어!' }] },
  { id: '6-3', st: 6, name: '문틀 장터', what: '양옆에서 섞여 오다가, 끝에는 한 박마다 몰아쳐요.', bpm: 108, form: 'A B C D', hit: { A: 'x..x..x...|x..k..T...', C: 'x...k.k...|x..x..T...', D: 'x.x.x.....|x..k..T...' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: (n, p, x) => x && x.b - n.b === 1 && !n.tw && n.kind !== 'kid', t: '[13강] 이제 <b>한 박마다 몰아쳐요</b>! 하나 치고 구경할 시간 없으니까, 놓자마자 <b>바로 다음 거 당기기</b>~ 몰아친 뒤엔 꼭 쉬는 틈이 오니까 숨은 거기서 쉬어요♥', me: '하, 한 박자마다…?! 숨은 언제 쉬는데…!' }] },
  // 6-S = 메인의 마지막: 배운 기믹 전부(딱딱·물 털기·갑자기 뚝·꼬마·한 박 몰아치기). turn: 3 = 처음엔 가로줄, 넷째 절이 시작하는 박에 놀이판이 세로로 돎(game.js turnStep). 앞 레벨에서 미리 알려 주지 말 것(사용자: 스포 금지)
  { id: '6-4', st: 6, name: '옆줄 꼬마들', what: '지금까지 배운 것 전부.', bpm: 110, form: 'A C* B A C B D C', turn: 3, sud: { p: .5, fall: [1.5, 1] }, hit: { A: 'x..x..k...|x..k..T...', B: 'x..x..x...|x..k..T...', C: 'x.x.x.x...|x..k..T...', D: 'x.x.x.k...|x.x...T...' }, boss: true, pick: (i, r) => r() < .4 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) } },
  // ---------- EX · 7장: 떨어지는 속도가 제각각(줄은 다시 가로) ----------
  // 사용자 2026-12-29: "7장은 떨어지는 속도가 제각각인 오브젝트를 넣어서 EX". vary = 물건마다 화면 끝에서 내려오는 시간의 배수 후보(1보다 크면 느릿, 작으면 쌩). 치는 박은 그대로라, 먼저 보인 것이 먼저 오지 않음(빠른 것이 느린 것을 앞지름)
  // 빠르기(사용자 2026-12-29: EX의 위엄이 없다, 쉽다): 6장 100~110, 7장 112~124, 8장 100~112, 9장 104~116. 다시 느리게 하지 말 것
  { id: '7-1', st: 7, name: '첫눈 속도', what: '물건마다 떨어지는 속도가 달라요.', bpm: 112, vary: [1.5, 1, .7], form: 'A B C D C', hit: { A: 'x...k...|x...T...', C: 'x..x..k.|....T...' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }),
    tips: [{ at: n => true, early: 3.4, t: '[EX · 1강] 요청 많아서 EX편 가져왔어요♥ 여기서부턴 물건마다 <b>떨어지는 속도가 제각각</b>이에요. 느릿느릿 오는 애가 있고, 그 애를 <b>쌩 앞질러</b> 오는 애도 있어요! 먼저 보였다고 먼저 치면 안 돼요~ 순서 세지 말고 <b>진하게 빛나는 것 하나</b>만 보기!', me: '아, 앞지른다고…? 진한 것 하나만, 진한 것 하나만…!' }] },
  { id: '7-2', st: 7, name: '진눈깨비', what: '느린 것과 빠른 것 사이로 물방울이 섞여요.', bpm: 118, vary: [1.6, 1, .6], form: 'A C* B C* D*', hit: { A: 'x..x..k.|..x.T...', C: 'x..x..k.|k...T...' }, pick: (i, r) => ({ kind: 'band', dir: RD(r), str: RS(r) }) },
  { id: '7-3', st: 7, name: '제각각', what: '속도도 제각각, 1박에 엇박까지 전부.', bpm: 124, vary: [1.7, 1.2, .8, .55], form: 'A C* B D* A C D', hit: { A: 'x..x..k.|x...T...', C: 'x.x.x.k.|x.x.T...' }, boss: true, pick: (i, r) => r() < .35 ? { kind: 'rescue', dir: 1, str: RS(r) } : { kind: 'band', dir: RD(r), str: RS(r) } },
  // ---------- EX · 8장: 십자 줄(전작 상하좌우 모드). 가로줄+세로줄이 가운데서 겹침, 물건이 위·아래·왼쪽·오른쪽 네 방향에서 옴. ax 0 위 1 아래 2 왼쪽 3 오른쪽 ----------
  { id: '8-1', st: 8, name: '십자', what: '7박자 반. 가로줄 위에 세로줄이 겹쳤어요.', bpm: 100, form: 'A C B', hit: { A: 'x......|x......|x...x..|x......|x......|x...x..|x...k..|T......', C: 'x...k..|x...x..|x...k..|T...x..' }, pick: (i, r) => ({ kind: 'band', dir: 1, ax: i < 4 ? i % 2 : i < 8 ? 2 + i % 2 : Math.floor(r() * 4), str: RS(r) }),
    tips: [{ at: n => n.ax >= 2, early: 3.4, t: '[EX · 2강] 십자 줄 궁금해하는 분들 많아서 가져왔어요~ <b>왼쪽에서 오면 오른쪽, 오른쪽에서 오면 왼쪽</b>! 위아래랑 원리 똑같으니까 쫄지 말고 당겨 봐요.', me: '오는 쪽의 반대로, 가로든 세로든… 으으, 팔다리가 여덟 개라 다행이야.' }] },
  { id: '8-2', st: 8, name: '네 방향', what: '반 박 모자란 걸음으로 네 방향에서 와요.', bpm: 106, form: 'A B C', hit: { A: 'x...x..|x.x.k..|x...x..|T...k..', C: 'x.x.x..|x...k..|x.x.x..|T...k..' }, pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 4), str: RS(r) }) },
  { id: '8-3', st: 8, name: '다리 위 바람', what: '십자 줄 보스. 네 방향, 1박까지.', bpm: 112, form: 'A C B D C', hit: { A: 'x.x.k..|x.x.x..|x...x..|T...k..', C: 'x.x.k..|x.x.x..|x.x.x..|T...x..' }, boss: true, pick: (i, r) => ({ kind: 'band', dir: 1, ax: Math.floor(r() * 4), str: RS(r) }) },
  // ---------- EX · 9장: 세 갈래(Y자) 줄 + 폴리리듬(사용자 요청). 리듬마다 오는 쪽이 정해져 있음 ----------
  // 한 마디 = 열두 칸. b = 세 칸마다 도는 낮은 기타 → 왼쪽 아래에서, a = 두 칸(3 대 2) 또는 네 칸(3 대 4)마다 도는 높은 기타 → 위에서, c = 두 리듬이 만나는 칸 → 오른쪽 아래에서 무거운 것. A = 위에서 두 번 딱딱
  // k(꼬마)도 위에서 오니까 위쪽 리듬 a의 한 칸을 대신함
  { id: '9-1', st: 9, name: '두 걸음', what: '매스 록. 리듬마다 오는 쪽이 달라요.', bpm: 104, fall: 1.25, per: 2, form: 'A B C* D', pick: PV, hit: { A: 'b..b..b.....|b..b..b..b..|b..b..b.....|b..b..b..b..', B: 'a...a.k...a.|a.a.a...k...|a...a.k...a.|a.a.k.a.A...', C: 'c..b..c.a.k.|c.a.a.c..b..|c..b..c.a.k.|c.a.a.c.....', D: 'c..b..c.a.a.|c.a.k.c..b..|c..b..c.a.a.|c.a.a.c..b..' },
    tips: [{ at: n => n.vo === 'b', early: 3.4, t: '[EX · 3강] 이제 세 갈래 줄! 여기선 <b>리듬 두 개가 동시에</b> 흘러요. 먼저 <b>낮은 기타 소리</b>. 이건 늘 왼쪽 아래에서 오니까 <b>오른쪽 위로 당겼다 놓기</b>! 귀는 그 소리만 따라가요♥', me: '낮은 소리는 왼쪽 아래… 반대 가닥으로 당기면 되는 거지?' },
      { at: n => n.vo === 'a' && n.kind !== 'kid', early: 3.4, t: '이번엔 <b>높은 기타 소리</b>! 낮은 쪽보다 조금 더 촘촘하죠? 이건 늘 <b>위에서</b> 와요. <b>아래로 당겼다 놓기</b>. 밑에서 낮은 기타가 딴 박자로 돌아도 흔들리면 안 돼요~', me: '…양쪽 귀가 서로 다른 말을 하는 것 같아.' },
      { at: n => n.vo === 'c', early: 3.4, t: '두 리듬이 <b>딱 만나는 순간</b>엔 오른쪽 아래에서 <b>무거운 게</b> 와요. <b>왼쪽 위로 끝까지</b> 당겼다 놓기! 쿵, 하고 만났다가 다시 갈라져요. 만나고, 엇갈리고. 이게 밀당이죠♥', me: '만났다가, 엇갈렸다가… 다시 만나는구나. …리듬 얘기야, 리듬.' }] },
  { id: '9-2', st: 9, name: '셋과 넷', what: '한 마디에 하나는 세 번, 하나는 네 번 울려요.', bpm: 110, fall: 1.15, per: 4, form: 'A B C* B D', pick: PV, hit: { A: 'c...a...a...|c..b..b..b..|c...a...k...|c..b..b.a...', B: 'c..b..b.k...|c...a.b..b..|c..b..b.a...|c...a...A...', C: 'c...k.b..b..|c..b..b.k...|c...a.b..b..|c..b..b.k...', D: 'c..b..b.k...|c...a.b.k...|c..b..b.a...|c...a.b.A...' },
    tips: [{ at: n => n.vo === 'a' && n.kind !== 'kid', early: 3.4, t: '[EX · 4강] 이번엔 <b>3 대 4</b>! 위에서 오는 높은 기타는 한 마디에 세 번, 왼쪽 아래 낮은 기타는 네 번. 그래서 오는 간격이 <b>길었다 짧았다</b> 해요. 세지 말고 두 소리를 하나의 노래처럼 들어요. 다 되면 졸업♥', me: '셋이랑 넷이 같이 걷는다고? 발이 안 꼬이나… 아, 나 다리 여덟 개였지.' }] },
  { id: '9-3', st: 9, name: '세 갈래 골목', what: '진짜 마지막. 3 대 2와 3 대 4가 쉬지 않고 번갈아 와요.', bpm: 116, fall: 1.05, per: 4, form: 'A C* B D C* D', boss: true, pic: true, pick: PV, hit: { A: 'c..b..b.a...|c...a.b..b..|c..b..b.k...|c...a.b.A...', B: 'c.a.a.c..b..|c..b..c.a.k.|c.a.a.c..b..|c.a.k.a.A...', C: 'c..b..b.a...|c...k.b..b..|c.a.a.c..b..|c..b..c.a.k.', D: 'c..b..c.a.a.|c.a.k.c.a.a.|c..b..b.a...|c...a.b.A...' } },
];
// 튜토리얼 레벨(N-1~N-3)은 그 장의 본 노래(N-S)보다 느리게(사용자 2026-12-30: 연습할 수 있게). 셋이면 75·80·85%, 둘이면 75·85%. 위 표의 bpm은 N-S 것만 쓰임. 물건이 내려오는 시간(fall)도 같은 만큼 늘림
STAGES.forEach(S => { const a = LEVELS.filter(L => L.st === S.n), z = a.pop(); a.forEach((L, i) => { const old = L.bpm; L.bpm = Math.round(z.bpm * (.75 + .1 * i / Math.max(1, a.length - 1))); if (L.fall) L.fall *= old / L.bpm; }); });
LEVELS.forEach((L, i) => { L.idx = i; L.stage = STAGES[L.st - 1]; L.last = (LEVELS[i + 1] || {}).st !== L.st; L.no = L.last ? L.st + '-S' : L.id; if (L.last && L.tips) throw new Error(L.id + ': 메인 스테이지에는 tips를 달지 않음'); }); // no = 화면에 보이는 이름(장의 마지막은 1-S). 기록은 예전 그대로 id로 저장

// ---------- 유물 백과: 쳐낸 옛 인류 물건(거미가 붙인 이름 + 옛 이름). 글은 주인공 말투가 아니라 위키 문서 말투(-다, 담담한 농담). ((각주)), ~~취소선~~, [출처 필요] ----------
const RELICS = [
  { id: 'D9_bottlecap', nm: '톱니 왕관', old: '병뚜껑', t: '인류가 머리에 쓰던 것으로 추정되는 금속 왕관. 둘레를 따라 톱니가 나 있다. 발굴되는 수가 지나치게 많아서 인류는 전원이 왕이었다는 학설이 유력하다.((그럼 일은 누가 했냐는 반론이 있다.))', etc: ['안쪽에 거미 한 마리가 들어가면 꽉 찬다. 인류의 머리 크기에 대해서는 아직 합의된 바가 없다.', '생김새와 달리 무겁다. 살살 치면 꿈쩍도 하지 않는다. ~~왕의 무게~~'] },
  { id: 'D9_key', nm: '이빨 달린 막대', old: '열쇠', t: '한쪽 끝에만 이빨이 난 금속 막대. 인류는 문에게 이것을 물려서 열었다고 한다. 이빨 모양이 전부 달라서 남의 막대로는 문이 열리지 않는다.', etc: ['발굴지에서는 문보다 막대가 훨씬 많이 나온다. 대부분 잃어버린 것으로 보인다(...)', '거미줄로 만든 문에는 쓸모가 없다. 그냥 밀면 된다.'] },
  { id: 'D4_battery', nm: '잠든 통', old: '건전지', t: '인류가 번개를 재워 두던 통. 흔들어도 아무 소리가 나지 않는다. 양 끝의 모양이 다른데, 볼록한 쪽이 머리라는 것이 정설이다.((납작한 쪽이 머리라는 소수설도 있다.))', etc: ['비를 맞으면 깨어난다는 소문이 있다.[출처 필요]', '깨우는 방법은 전해지지 않는다. ~~알아도 하지 말자.~~'] },
  { id: 'D9_paperclip', nm: '길 잃은 실', old: '클립', t: '제 몸을 두 번 감고 그대로 굳은 금속 실. 한때 고대 거미의 작품으로 알려졌으나, 금속 실을 뽑는 거미는 없다는 지적에 얄짤없이 철회되었다.', etc: ['종이 여러 장을 물고 있는 상태로 발견되기도 한다. 먹이였는지는 불명.', '가볍다. 살살 쳐도 잘만 날아간다.'] },
  { id: 'D9_button', nm: '구멍 넷 달린 달', old: '단추', t: '가운데에 구멍 네 개가 뚫린 작은 달. 구멍에 실을 꿰어 옷을 붙잡아 두는 데 썼다. 인류가 실을 제대로 쓴 몇 안 되는 사례로 꼽힌다.', etc: ['구멍이 두 개인 달도 있다. 반달이라고 부르자는 의견이 있었으나 묻혔다.', '떨어지면 십중팔구 가구 밑으로 굴러 들어간다. 이유는 아직 밝혀지지 않았다.'] },
  { id: 'D5_spoon', nm: '거꾸로 비추는 거울', old: '숟가락', t: '오목한 면을 들여다보면 얼굴이 거꾸로 비치는 거울. 손잡이가 달려 있다. 줄에 거꾸로 매달려서 보면 똑바로 보이기 때문에, 처음부터 거미용이었다는 주장이 꾸준히 나온다.', etc: ['이 거울로 국을 떠먹었다는 기록이 있다. 왜 하필 거울로 그랬는지는 의문.', '뒷면으로 보면 얼굴이 넓적해진다. ~~안 보는 게 낫다.~~'] },
  { id: 'D9_eraser', nm: '말랑한 돌', old: '지우개', t: '문지르면 글씨가 사라지는 돌. 대신 돌도 같이 사라진다. 끝까지 닳은 것은 발견된 적이 없는데, 그 전에 다들 잃어버렸기 때문이라고 한다.', etc: ['실수는 지울 수 있지만 고백은 지울 수 없다. 시도한 거미가 있다고 한다.((본인은 부인하고 있다.))', '모서리가 살아 있는 것은 희귀품이다.'] },
  { id: 'D5_answersheet', nm: '구멍 난 잎', old: '종이 조각', t: '동그란 구멍이 줄 맞춰 뚫린 얇은 잎. 벌레 먹은 것이 아니다. 암호라는 설, 악보라는 설, 그냥 심심해서 뚫었다는 설이 대립하고 있다.', etc: ['악보라는 설에 따라 연주해 본 결과, 소음이었다.', '가벼워서 바람이 불면 알아서 떠난다.'] },
  { id: 'D2_rebar', nm: '굽은 뼈', old: '철근', t: '옛 다리 속에서 나오는 붉은 뼈. 다리가 전혀 움직이지 않는 것으로 보아 죽은 지 오래된 것으로 보인다.((살아 있는 다리는 아직 보고된 바 없다.))', etc: ['같은 무게로 따지면 거미줄이 더 질기다. ~~인류 1패~~', '무겁다. 줄 쪽으로 떨어진다면 힘껏 치자.'] },
  { id: 'D5_plane', nm: '날개 접힌 잎', old: '종이비행기', t: '얇은 잎을 접어 날개를 만든 물건. 바람을 타고 날아간다. 앉을 자리가 없어서 누가 타고 다녔는지는 밝혀지지 않았다.', etc: ['착륙하는 방법이 따로 없다. 보통은 그냥 떨어진다(...)', '다리 여덟 개로 접으면 빨리 접을 것 같지만, 실제로는 다리가 꼬인다.'] },
  { id: 'D9_yarn', nm: '거인의 고치', old: '실뭉치', t: '실을 둥글게 감아 놓은 거대한 고치. 속에는 아무것도 없다. 끝까지 풀어 본 연구자가 확인했다.((다시 감는 데 사흘이 걸렸다고 한다.))', etc: ['고양이라는 짐승이 이것을 사냥했다는 기록이 있다.', '푹신해 보인다고 살살 쳤다가는 본전도 못 찾는다. 무겁다.'] },
  { id: 'D9_herbarium', nm: '납작한 계절', old: '식물 표본', t: '잎을 종이 사이에 눌러 지나간 계절을 보관한 것. 인류가 무언가를 이렇게까지 조심히 다룬 사례는 드물다.', etc: ['몇 해가 지나도 색이 조금은 남아 있다.', '만지면 부서지므로 만지지 말 것. ~~이미 늦었다.~~'] },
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
    if (n.b < (L.sud.from || 0) || (L.turn && n.b > turnBeat(L) - 1.5) || n.dir !== 1 || n.kind === 'drop' || p.kind === 'drop' || n.b - p.b < 2 || run >= 2 || (!first && r() > L.sud.p)) { run = 0; continue; }
    n.sud = first ? Math.max(...L.sud.fall) : L.sud.fall[Math.floor(r() * L.sud.fall.length)]; n.hang = [1.25, 1.5, 1.75][Math.floor(r() * 3)]; run++;
    if (first) { first = false; n.hang = 1.75; if (n.b - p.b < 4) { notes.splice(k - 1, 1); k--; } } // 처음 배울 땐 앞을 비워 둠
  }
}

// 두 번 쳐야 하는 물건(tw 1·2): 실에 감겨 와서 첫 박에 실이 풀리며 살짝 떴다가, 다음 박에 다시 내려와 날아감. 가로줄에서는 위에서 온 것만(dir 1). 옆줄·십자·세 갈래는 어느 쪽이든: 풀린 실이 줄에 이어져 있어 되당겨짐
const turnBeat = L => L.turn ? layout(L).secs[L.turn].q0 / 2 : null; // 놀이판이 도는 박(없으면 null)
const twin = n => { const m = { ...n, b: n.b + 1, tw: 2, sud: 0 }; n.tw = 1; n.mate = m; m.from = null; return [n, m]; };

// 채보 만들기: 레벨의 hit(절마다 마디 모양)를 노래 마디 위에 그대로 얹음. x = 하나, T = 두 번 딱딱(두 박), k = 꼬마 받기(눌러서), . = 쉼. 칸 하나 = 반 박
function buildChart(L) {
  const r = rng(L.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), M = layout(L), sw = TUNES[L.st].swing || .5, notes = [], tb = turnBeat(L) ?? -1; let i = 0;
  const put = (q, T, v) => { const n = L.pick(i++, r, v); n.q = q; n.b = SONG.beatOf(q, sw); if (T) { if (!L.stage.rot || n.b < tb) n.dir = 1; const [a, z] = twin(n); z.q = q + 2; notes.push(a, z); } else notes.push(n); };
  const drops = M.secs.filter(s => s.drop).map(s => s.q0), busy = q => drops.some(d => q > d - 10 && q < d + 6); // 물 털기 앞뒤는 비움(앞 5박, 뒤 3박)
  for (const b of M.bars) {
    if (drops.includes(b.q0)) notes.push({ kind: 'drop', q: b.q0, b: b.q0 / 2 });
    const s = M.secs[b.sec], h = L.hit, pat = (s.end ? h.A : h[s.name] || (s.C ? h.C : 0) || h.A).split('|'), p = s.end ? pat[0] : pat[b.i % pat.length];
    if (!s.end && p.length !== b.len) throw new Error(`${L.id} ${s.name}${b.i} ${p.length}/${b.len}`);
    for (let k = 0; k < Math.min(p.length, b.len); k++) if (p[k] !== '.' && b.q0 + k >= 8 && !busy(b.q0 + k) && M.fin - b.q0 - k >= (L.st < 3 ? 4 : 3)) if (p[k] === 'k') notes.push({ kind: 'kid', q: b.q0 + k, b: SONG.beatOf(b.q0 + k, sw), vo: L.per ? 'a' : undefined }); else put(b.q0 + k, p[k] === 'T' || p[k] === 'A', p[k] === 'x' || p[k] === 'T' ? undefined : p[k].toLowerCase());
  }
  put(M.fin, 0, 'c'); // 마지막 화음도 내가 울림
  if (tb > 0) for (let k = notes.length - 1; k >= 0; k--) if (notes[k].b > tb - 1.1 && notes[k].b < tb + 5) notes.splice(k, 1); // 놀이판이 도는 앞 한 박과 뒤 한 마디는 비움(날아오던 물건이 도는 중에 걸리지 않게)
  if (L.sud) suddenly(notes, L);
  if (L.vary) { const rv = rng(977 + L.idx * 17); let last = 0; for (const n of notes) if ((n.kind === 'band' || n.kind === 'rescue') && !n.tw && !n.sud) { let v; do v = L.vary[Math.floor(rv() * L.vary.length)]; while (v === last && L.vary.length > 1 && rv() < .7); n.fs = last = v; } } // 같은 속도가 줄줄이 이어지지 않게
  notes.forEach(n => {
    n.state = 0; // 0 대기, 1 성공, 2 실패
    // 단계마다 가벼운 것 1개·무거운 것 1개 디자인만(사용자: 여러 디자인이면 무게가 헷갈림)
    if (n.kind === 'band' || n.kind === 'rescue') n.item = n.str === 's' ? L.stage.heavy : L.stage.light;
  });
  return { notes, total: M.fin / 2 + 1 };
}
// 레벨 정보 칸에 쓸 것: 걸리는 시간, 엇박이 있는지, 딱딱·물방울이 있는지
LEVELS.forEach(L => { const M = layout(L), all = Object.values(L.hit).join('|'), bar = M.bars.map(b => b.len); L.sec = Math.round((M.fin / 2 + 2) * 60 / L.bpm / 5) * 5; L.twins = /[TA]/.test(all); L.drops = L.form.includes('*'); L.kids = buildChart(L).notes.filter(n => n.kind === 'kid').length;
  L.off = buildChart(L).notes.some(n => n.q & 1); L.fast = /x\.x\.x/.test(all); L.meter = new Set(bar.slice(0, -1)).size > 1 ? '변박' : { 6: '3박자', 10: '5박자', 7: '7박자', 12: '폴리리듬' }[bar[0]] || ''; });
