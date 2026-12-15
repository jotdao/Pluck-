// 단계·레벨·채보. 기획서 '정규 레벨 17개' 표 그대로
'use strict';
const STAGES = [
  { n: 1, name: '당기기', season: '늦가을', place: '방 앞 처마', bg: 'C1_home', anchor: 'D2_twig', color: '#d98a3d',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 62, minor: false, prog: [0, 4, 5, 3],
    diary: '줄이 아직 기억하고 있었다. 당기면, 울린다.' },
  { n: 2, name: '힘 조절', season: '초겨울', place: '서리 내린 과수원', bg: 'A1_orchard', anchor: 'D2_bolt', color: '#7f97ad',
    leaf: { w: 'D8w_snowflake', s: 'D8w_berries', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 57, minor: true, prog: [0, 5, 2, 6],
    diary: '살살과 힘껏. 그 사이 어딘가에 내 박자가 있다.' },
  { n: 3, name: '때로는 가만히', season: '봄', place: '옛 상가 처마', bg: 'A3_shops', anchor: 'D2_clothespin', color: '#6fb3a0',
    leaf: { w: 'D8sp_petal_pink', s: 'D8sp_camellia', stay: 'D8sp_dandelion', any: 'D8sp_petal_white' }, key: 65, minor: false, prog: [0, 3, 4, 0],
    diary: '가만히 있는 것도 박자였다. 처음 알았다.' },
  { n: 4, name: '빗방울 털기', season: '여름 장마', place: '비 오는 골목', bg: 'A5_rain_alley', anchor: 'D2_wire', color: '#6d8296',
    leaf: { w: 'D8su_leaf', s: 'D8su_flower', stay: 'D8su_fluff', any: 'D8su_lotus' }, key: 64, minor: true, prog: [0, 3, 5, 4],
    diary: '젖은 줄은 무겁다. 그래도 털어 내면, 다시 가볍게 운다.' },
  { n: 5, name: '아기들 지키기', season: '가을', place: '큰 강 다리 밑', bg: 'A4_bridge', anchor: 'D2_rebar', color: '#c0603e',
    leaf: { w: 'D1_ginkgo', s: 'D1_maple', stay: 'D8a_fluff', any: 'D1_sycamore' }, key: 67, minor: false, prog: [0, 5, 3, 4],
    diary: '내 줄 옆에서 누가 웃었다. 오랜만에, 나도 따라 웃었다.' },
];

// kind: band(잎 띠, 빈틈 dir/str) | stay(솜털, 가만히) | any(큰 잎 한 장) | drop(물방울, 흔들고 놓기) | drip(낙숫물, 살살) | rescue(날아오는 물건 쳐내기)
const LEVELS = [
  { id: '1-1', st: 1, name: '연습 1일째', what: '위쪽 빈틈만. 세기는 아무렇게나 괜찮아요.', bpm: 70, sec: 40, sp: [4, 4, 4, 4], pick: () => ({ kind: 'band', dir: 1, str: 'any' }) },
  { id: '1-2', st: 1, name: '반대쪽도', what: '이번엔 아래쪽 빈틈만.', bpm: 70, sec: 40, sp: [4, 4, 4, 4], pick: () => ({ kind: 'band', dir: -1, str: 'any' }) },
  { id: '1-3', st: 1, name: '위, 아래, 위', what: '위아래 번갈아. 뒤로 갈수록 2박마다.', bpm: 76, sec: 50, sp: [4, 2, 2, 4], pick: (i) => ({ kind: 'band', dir: i % 2 ? -1 : 1, str: 'any' }) },
  { id: '1-4', st: 1, name: '처음 울린 내 줄', what: '위아래가 섞여서 와요.', bpm: 80, sec: 55, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: r() < .5 ? 1 : -1, str: 'any' }) },
  { id: '2-1', st: 2, name: '살살', what: '작고 밝은 것만. 살살 당겨요.', bpm: 76, sec: 45, sp: [4, 4, 4, 4], lesson: 2, pick: (i, r) => ({ kind: 'band', dir: r() < .5 ? 1 : -1, str: 'w' }) },
  { id: '2-2', st: 2, name: '힘껏', what: '크고 빨간 것만. 끝까지 당겨요.', bpm: 76, sec: 45, sp: [4, 4, 4, 4], pick: (i, r) => ({ kind: 'band', dir: r() < .5 ? 1 : -1, str: 's' }) },
  { id: '2-3', st: 2, name: '살살, 힘껏', what: '위쪽만, 세기만 번갈아요.', bpm: 80, sec: 50, sp: [4, 2, 2, 4], pick: (i) => ({ kind: 'band', dir: 1, str: i % 2 ? 's' : 'w' }) },
  { id: '2-4', st: 2, name: '서리 마당', what: '방향도 세기도 섞여요.', bpm: 84, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => ({ kind: 'band', dir: r() < .5 ? 1 : -1, str: r() < .5 ? 's' : 'w' }) },
  { id: '3-1', st: 3, name: '가만히', what: '하얀 솜털이 오면 아무것도 하지 않기.', bpm: 80, sec: 45, sp: [4, 4, 4, 4], lesson: 3, pick: (i, r) => i % 2 ? { kind: 'stay' } : { kind: 'band', dir: r() < .5 ? 1 : -1, str: r() < .5 ? 's' : 'w' } },
  { id: '3-2', st: 3, name: '아무렇게나', what: '큰 잎 한 장은 아무 쪽으로나 튕겨요.', bpm: 84, sec: 45, sp: [4, 4, 4, 4], pick: (i, r) => i % 2 ? { kind: 'any' } : { kind: 'band', dir: r() < .5 ? 1 : -1, str: r() < .5 ? 's' : 'w' } },
  { id: '3-3', st: 3, name: '옛 상가 처마', what: '지금까지 배운 것 전부.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => { const x = r(); return x < .15 ? { kind: 'stay' } : x < .27 ? { kind: 'any' } : { kind: 'band', dir: r() < .5 ? 1 : -1, str: r() < .5 ? 's' : 'w' }; } },
  { id: '4-1', st: 4, name: '첫 빗방울', what: '물방울이 떨어지면 잡고 흔들흔들, 동그라미가 닫힐 때 놓기.', bpm: 80, sec: 45, sp: [4, 4, 4, 4], lesson: 4, drops: [0.28, 0.52, 0.76], pick: (i, r) => ({ kind: 'band', dir: r() < .5 ? 1 : -1, str: r() < .5 ? 's' : 'w' }) },
  { id: '4-2', st: 4, name: '비 오는 골목', what: '물방울과 낙엽이 섞여요.', bpm: 84, sec: 55, sp: [2, 2, 2, 2], drops: [0.18, 0.34, 0.5, 0.66, 0.82], pick: (i, r) => ({ kind: 'band', dir: r() < .5 ? 1 : -1, str: r() < .7 ? 'w' : 's' }) },
  { id: '4-3', st: 4, name: '낙숫물', what: '톡톡 떨어지는 낙숫물은 박자마다 살살.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], lesson: 4.5, drops: [0.3, 0.62], drip: [[0.4, 0.5], [0.72, 0.86]], pick: (i, r) => ({ kind: 'band', dir: r() < .5 ? 1 : -1, str: r() < .5 ? 's' : 'w' }) },
  { id: '5-1', st: 5, name: '첫 관객', what: '아기 쪽으로 날아오는 물건을 살살 쳐내요.', bpm: 84, sec: 50, sp: [2, 2, 2, 2], lesson: 5, pick: (i, r) => i % 5 === 4 ? { kind: 'band', dir: r() < .5 ? 1 : -1, str: 'w' } : { kind: 'rescue', dir: r() < .5 ? 1 : -1, str: 'w' } },
  { id: '5-2', st: 5, name: '등원 도우미', what: '살살, 힘껏 섞인 물건 + 낙엽.', bpm: 88, sec: 60, sp: [2, 2, 2, 2], pick: (i, r) => { const s = r() < .5 ? 's' : 'w', d = r() < .5 ? 1 : -1; return r() < .55 ? { kind: 'rescue', dir: d, str: s } : { kind: 'band', dir: d, str: s }; } },
  { id: '5-3', st: 5, name: '가장 넓은 무대', what: '지금까지 전부. 마지막엔 1박 구간도.', bpm: 92, sec: 75, sp: [2, 2, 1, 2], boss: true, drops: [0.22, 0.5], pick: (i, r) => { const x = r(), s = r() < .5 ? 's' : 'w', d = r() < .5 ? 1 : -1; return x < .1 ? { kind: 'stay' } : x < .2 ? { kind: 'any' } : x < .55 ? { kind: 'rescue', dir: d, str: s } : { kind: 'band', dir: d, str: s }; } },
];
LEVELS.forEach((L, i) => { L.idx = i; L.stage = STAGES[L.st - 1]; });
LEVELS[0].lesson = 1;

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
      if (n.kind === 'rescue' && i === 0) n.str = 'w';
      notes.push(n); i++;
    }
    let s = L.sp[secOf(b)];
    // 1박 구간은 보스에서만, 같은 방향 연속으로 쉽게
    if (s === 1 && notes.length && notes[notes.length - 1].kind === 'drop') s = 2;
    b += s;
  }
  // 5단계: 구출 물건 처음 2개 앞뒤는 낙엽 비우기(기획서)
  notes.sort((a, z) => a.b - z.b);
  notes.forEach(n => {
    n.state = 0; // 0 대기, 1 성공, 2 실패
    if (n.kind === 'rescue') n.item = ['D9_bottlecap', 'D9_button', 'D9_key', 'D9_eraser', 'D9_paperclip', 'D9_yarn', 'D9_orange', 'D9_earbud', 'D9_herbarium'][Math.floor(r() * 9)];
  });
  return { notes, total };
}
