// 노래: 장마다 직접 쓴 어두운 단조 곡. 마디 길이가 장마다 다름(4박, 왈츠 3박, 5박, 7박, 섞임). 채보(levels.js)는 이 마디들 위에 얹히고, 북·화음이 쳐야 할 엇박을 같이 침
// 시간 단위 q = 8분음표(반 박). 마디 길이는 가락 칸 수로 정해짐
// 규칙: 물 털기 = 후렴의 첫 박. 그 앞 8박은 노래를 끊지 않고 쌓아 올리고, 마지막 한 박은 숨을 멈춤
'use strict';
// 한 마디 = '화음; 8분음표 가락'. 화음은 가단조로 적음(a2 = 앞뒤 반 마디씩). 숫자 = 음계 음(1 = 라), # b 반음, ' 위 옥타브, , 아래 옥타브, - 이어짐, . 쉼
// 딱딱(두 번 치기)이 오는 자리에는 같은 음을 두 번 적어 둠: 4장 셋째 마디 앞, 6장 짝수 마디 끝 두 박, 7장 짝수 마디 뒤, 8장 넷째·여덟째 마디 앞
const TUNES = {
  // 1 방 앞 처마: 한 칸씩 가라앉는 베이스 위의 어긋난 오르골
  1: { lead: 'box', cho: 'lead', arp: [0, 2, 1, 3], A: ['Am; 5 - - 3 2 - 1 -', 'E/G#; 2 - - 7#, 5, - - .', 'F; 1 - 2 - 3 - 5 -', 'Dm E7; 4 - 3 - 2 - 7#, -'],
    B: ['Am; 5 - - 6 5 - 3 -', 'E/G#; 2 - - 4 2 - - .', 'Am/G; 3 - 2 1 - 5, - -', 'F#m7b5 E7; 6#, - 1 - 2 - 7#, -'],
    C: ["F; 1' - - 7 - 6 5 -", 'Am; 5 - - 3 - 1 2 3', 'Dm; 4 - - 6 - 5 4 3', 'E7; 2 - - 4 - 3 2 -'],
    D: ["F; 6 - - 1' - 7 6 -", "Am; 5 - - 1' - 7 5 -", 'Bb; 6 - - 4 - 2b 4 -', 'E7; 5 - - 4 - 2 7#, -'] },
  // 2 서리 과수원: 유령 왈츠(3박). 가운데 목소리가 반음씩 내려감
  2: { lead: 'key', cho: 'box', arp: [0, 1, 2], A: ['Am; 1 - 3 - 5 -', 'E/G#; 5 - 4 - 2 -', 'Am/G; 1 - 3 - 5 -', 'F#m7b5; 6# - 5 - 3 -', 'F; 6 - 5 - 3 -', 'Dm; 4 - 3 - 1 -', 'E7; 2 - - - 7#, -', 'E7; 5, - 7#, - 2 -'],
    B: ['Am; 5 - - 3 1 -', 'Bb; 6 - - 4 2b -', 'E7; 5 - - 4 2 -', 'Am; 3 - - 2 1 -', 'F; 1 - 3 - 6 -', "Dm; 4 - 6 - 1' -", 'E7; 7# - - 6 5 -', 'E7; 4 - 3 - 2 -'],
    C: ["Am; 1' - - - 5 -", 'Gm; 7 - - - 4 -', 'F; 6 - - - 3 -', 'E7; 5 - 4 - 2 -', "Am; 3 - 5 - 1' -", "Bb; 2b' - - - 6 -", "E7; 7# - - - 2' -", "Am E7; 1' - 7# - 5 -"],
    D: ["Am; 5 - 1' - 3' -", "Gm; 2b' - 7 - 4 -", "F; 1' - 6 - 3 -", 'E7; 7# - 5 - 2 -', "Dm; 4 - 6 - 1' -", "Am; 3' - 1' - 5 -", "Bb; 6 - 2b' - 1' -", 'E7; 7# - - - . .'] },
  // 3 옛 상가: 삐딱하게 절뚝이는 카바레. '딱 딱' 두 박은 다 같이, 그 뒤는 노래가 받아침
  3: { lead: 'key', cho: 'org', arp: [0, 2, 1, 2], swing: .62, A: ['Am; 5 - 5b 4 3 - 1 -', 'Am; 1 - 1 - 3 4 5b 5', 'Dm7; 6 - 5 4 1 - 4 -', 'E7; 5 - 7# - 5 4 2 7#,'],
    B: ['F; 3 - 1 6, 1 - 3 4', 'E7; 5 - 5 - 4 3 2 7#,', "Am; 1 - 3 5 1' - 7 5", 'Bb E7; 6 - 4 - 2 - 7#, -'],
    C: ["Am; 1' - 1' - 7# 1' 5 3", "Dm7; 4 - 6 - 1' 7 6 4", 'E7; 7# - 7# - 6 5 4 2', 'Am E7; 1 - 5 - 5b 4 3 2'],
    D: ["F; 3' - 1' - 6 5 3 5", "Bb; 2b' - 6 - 4 6 5 4", "E7; 5 - 7# - 2' 1' 7# 5", "Am E7; 1' - 5 - 4 3 2 7#,"] },
  // 4 비 오는 골목: 셋·셋·둘로 끌려가는 무거운 걸음
  4: { lead: 'key', cho: 'lead', arp: [0, 1, 3, 2, 1, 3, 2, 1], A: ['Am; 1 - - 5 - - 4 -', 'F; 3 - - 1 - - 6, -', 'Dm; 4 - 4 - - 3 1 -', 'E7; 2 - - 7#, - - 5, -'],
    B: ['Am; 5 - - 3 - - 1 -', 'F; 5 - - 3 - - 6 -', 'Bb; 6 - 6 - - 4 2b -', 'E7; 2 - - 4 - - 7# -'],
    C: ["Am; 1' - - 1' - - 7 5", 'F; 6 - - 5 - - 3 5', "Dm; 6 - 6 - - 4 6 1'", "E7; 7# - - 2' - - 7# -"],
    D: ["Am; 3' - - 2' - - 1' -", "F; 1' - - 6 - - 5 3", "Dm; 1' - 1' - - 6 5 4", "E7; 5 - - 7# - - 2' -"] },
  // 5 큰 강 다리 밑: 네 박과 세 박이 번갈아 오는 절름발이 행진. 가끔만 빛이 듦
  5: { lead: 'box', cho: 'lead', arp: [0, 2, 3, 1], A: ['Am; 5 - 3 - 1 - 3 -', 'Em; 2 - - 7, 5, -', 'F; 1 - 3 - 6 - 5 -', 'C; 3 - - 2 1 -', 'Dm; 4 - 6 - 5 - 4 -', 'Am; 3 - - 1 5, -', 'Bb; 2b - 4 - 6 - 4 -', 'E7; 5 - 4 2 7#, -'],
    B: ['F; 6, - 1 - 3 - 1 -', 'G; 2 - - 4 7 -', 'Em; 5 - 7 - 5 - 2 -', "Am; 3 - - 5 1' -", "Dm; 1' - 6 - 4 - 6 -", 'Am; 5 - - 3 1 -', 'F; 1 - 3 - 5 - 6 -', 'E7; 7# - 5 - 2 -'],
    C: ["Am; 1' - - 5 - - 1' 2'", "C; 3' - - 2' 7 -", "G; 2' - - 7 - - 5 4", 'Am; 5 - - 3 1 -', "F; 1' - - 6 - - 1' 3'", "Dm; 4' - - 1' 6 -", "E7; 7# - - 2' - - 1' 7#", 'E7; 5 - - 4 2 -'],
    D: ["Am; 3' - - 1' - - 5 1'", 'C; 7 - - 5 3 -', "G; 2' - - 7 - - 4 7", "Am; 1' - - 5 3 -", "F; 6 - - 1' - - 3' 1'", "Dm; 4' - - 3' 1' -", "E7; 2' - - 7# - - 5 7#", 'E7; 2 - - 4 7# -'] },
  // 6 내 방 문틀: 한 박이 남는 다섯 박(셋+둘). 방 안을 맴도는 걸음
  6: { lead: 'key', cho: 'org', arp: [0, 2, 1, 3, 2], A: ['Am; 1 - 3 5 - 3 2 - 1 -', 'Bb; 2b - 4 6 - 4 6 - 6 -', "Am; 1 - 3 5 - 1' 7 - 5 -", 'E7; 4 - 2 7#, - 2 5 - 5 -'],
    B: ['F; 3 - - 1 6, - 1 - 3 -', 'Dm; 4 - - 1 4 5 6 - 6 -', 'G#dim7; 6 - - 4 2 - 7#, - 2 -', 'E7; 5 - - 4 2 4 7# - 7# -'],
    C: ["Am; 1' - - 7# 1' - 5 - 3 -", "Bb; 6 - - 4 6 1' 2b' - 2b' -", 'G#dim7; 7# - - 6 4 - 2 - 4 -', "E7; 5 - - 4 5 7# 2' - 2' -"],
    D: ["Am; 3' - - 1' 5 - 3' - 1' -", "Bb; 2b' - - 6 4 6 2b' - 2b' -", "F; 1' - - 6 3 - 1' - 5 -", "E7; 7# - - 5 2 5 7# - 7# -"] },
  // 7 첫눈: 숨 가쁘게 쏟아지는 빠른 곡
  7: { lead: 'key', cho: 'lead', arp: [0, 1, 2, 3, 4, 3, 2, 1], A: ['Am; 1 1 . 1 . 1 3 2', 'F; 6, 6, . 1 3 - 3 .', 'G; 7, 7, . 7, . 2 4 2', 'E7; 7#, 7#, . 2 5 - 5 .'],
    B: ['Am; 5 - - 4 - - 3 4', 'F; 5 - - 3 6 - 6 -', 'Dm; 4 - - 6 - - 5 4', 'E7; 2 - - 5 7# - 7# -'],
    C: ["F; 1' - 6 1' - 6 3' -", "G; 2' - 7 4 2' - 2' -", "Am; 1' - 5 1' - 7 5 -", "E7; 7# - 5 4 7# - 7# -"],
    D: ["F; 3' - - 1' - - 6 1'", "G; 2' - - 7 4' - 4' -", "Am; 5' - - 3' - - 1' 5", "E7; 7# 1' 7# 5 2' - 2' -"] },
  // 8 바람 부는 다리: 반 박이 모자란 7/8. 늘 한 발 먼저 넘어감
  8: { lead: 'box', cho: 'org', arp: [0, 1, 2, 3], A: ['Am; 1 - 3 - 5 - 4', 'Am; 3 - 1 - 5, - .', 'Bb; 2b - 4 - 6 - 5', 'Bb; 4 - 4 - 2b - 6,', "Am; 1 - 3 - 5 - 1'", 'F; 6 - 5 - 3 - 1', 'E7; 2 - 4 - 5 - 7#', 'E7; 5 - 5 - 2 - 7#,'],
    B: ['Dm; 4 - 4 - 6 - 4', 'Dm; 1 - 4 - 1 - .', 'Am; 3 - 3 - 5 - 3', 'Am; 3 - 3 - 1 - 5,', 'Bb; 2b - 2b - 4 - 6', 'F#m7b5; 6# - 5 - 3 - 1', 'E7; 7# - 5 - 4 - 2', 'E7; 5 - 5 - 7# - 5'],
    C: ["Am; 1' - 1' - 5 - 3", "G; 2' - 7 - 5 - 4", "F; 1' - 6 - 3 - 5", 'E7; 7# - 7# - 5 - 2', "Am; 3' - 1' - 5 - 1'", "Bb; 2b' - 6 - 4 - 6", 'G#dim7; 7# - 4 - 2 - 4', "E7; 7# - 7# - 2' - 7#"],
    D: ["Am; 5 - 1' - 3' - 1'", "G; 7 - 2' - 4' - 2'", "F; 6 - 1' - 3' - 1'", "E7; 2' - 2' - 7# - 5", "Dm; 4' - 1' - 6 - 4", "Am; 3' - 1' - 5 - 3", "Bb; 2b' - 6 - 4 - 2b", 'E7; 7# - 7# - 5 - .'] },
  // 9 옛 상가 골목: 폴리리듬. 한 마디 = 열두 칸(최소공배수). 낮은 기타는 늘 세 칸마다(한 마디 네 번), 높은 비브라폰은 두 칸마다(3 대 2) 또는 네 칸마다(3 대 4). 두 리듬이 마디 첫 칸에서 만남
  9: { poly: true, lead: 'key', cho: 'lead', arp: [0, 2, 1, 3], A: ['Am F; 5 - - - - - 3 - - 1 - -', 'Dm E7; 4 - - - - - 2 - - 7#, - -', 'Am C; 3 - - 5 - - 5 - - - - -', 'Bb E7; 4 - - 2b - - 2 - - - - -'],
    B: ['F G; 6 - - - 5 - 7 - - - - -', 'Am F; 5 - - 3 - - 1 - - 3 - -', 'Dm Am; 4 - - 6 - - 5 - - - 3 -', 'Bb E7; 4 - - - 2b - 7#, - - 2 - -'],
    C: ["Am G; 1' - - 5 - - 7 - - 2' - -", "F C; 1' - - 6 - - 5 - - 3 - -", "Dm Am; 6 - - 4' - - 3' - - 1' - -", "Bb E7; 2b' - - 6 - - 7# - - 5 - -"],
    D: ["Am G; 3' - - - 1' - 2' - - - 7 -", "F C; 1' - - - 6 - 5 - - 7 - -", "Dm F; 4' - - 3' - - 1' - - 6 - -", "G#dim7 E7; 7# - - 2' - - 7# - - 5 - -"] },
};
// 장마다의 북·베이스·찌르는 화음. 마디 길이별 [절, 후렴]. k 쿵(x) / s 짝(x 북, r 나무) / h 치 / b 베이스(R 뿌리 5 다섯째 O 옥타브) / c 화음 찌르기
const GROOVE = {
  1: { 8: [{ k: 'x.......', s: '....r...', h: '..x...x.', b: 'R.......', c: '........' }, { k: 'x..x..x.', s: '....x...', h: 'x.x.x.x.', b: 'R..R..5.', c: '........' }] },
  2: { 6: [{ k: 'x.....', s: '......', h: '..x.x.', b: 'R.....', c: '..x.x.' }, { k: 'x.....', s: '....x.', h: '..x.x.', b: 'R...5.', c: '..x.x.' }] },
  3: { 8: [{ k: 'x...x...', s: '..r...r.', h: 'x.xxx.xx', b: 'R.5.O.5.', c: '...x....' }, { k: 'x...x...', s: '..x...x.', h: 'x.xxx.xx', b: 'R.5.O.5R', c: '...x...x' }] },
  4: { 8: [{ k: 'x.....x.', s: '....r...', h: 'x.x.x.x.', b: 'R.....R.', c: '........' }, { k: 'x..x..x.', s: '....x...', h: 'xxxxxxxx', b: 'R..R..O.', c: '........' }] },
  5: { 8: [{ k: 'x...x...', s: '....r...', h: 'x.x.x.x.', b: 'R...5...', c: '........' }, { k: 'x..x..x.', s: '....x...', h: 'xxxxxxxx', b: 'R..R..O.', c: '........' }], 6: [{ k: 'x.....', s: '....r.', h: 'x.x.x.', b: 'R...5.', c: '..x.x.' }, { k: 'x..x..', s: '....x.', h: 'xxxxxx', b: 'R..R5.', c: '..x.x.' }] },
  6: { 10: [{ k: 'x.....x...', s: '...r....r.', h: 'x.x.x.x.x.', b: 'R.....5...', c: '........x.' }, { k: 'x..x..x...', s: '....x...x.', h: 'xxxxxxxxxx', b: 'R..R..O.5.', c: '........x.' }] },
  7: { 8: [{ k: 'x..x..x.', s: '....x...', h: 'x.x.x.x.', b: 'R..R..R.', c: '........' }, { k: 'x.x..x..', s: '..x...x.', h: 'xxxxxxxx', b: 'R.RO.RRO', c: '........' }] },
  8: { 7: [{ k: 'x...x..', s: '..r....', h: 'x.x.x.x', b: 'R...5..', c: '......x' }, { k: 'x...x..', s: '..x..x.', h: 'xxxxxxx', b: 'R.R.O.5', c: '......x' }] },
};
const CHQ = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10] };
const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 곡의 뼈대: 레벨의 form('A C* B' 꼴, * = 물 털기로 시작하는 후렴)을 마디로 폄. 노래와 채보가 같은 것을 씀
function layout(L) {
  const T = TUNES[L.st], bars = [], secs = []; let q = 0;
  const bar = (src, sec, i) => { const [c, m] = src.split(';'), mel = m.trim().split(/\s+/), ch = c.trim().split(' '); bars.push({ q0: q, len: mel.length, sec, i, ch, mel }); q += mel.length; };
  L.form.split(' ').forEach((f, si) => { const s = { name: f[0], drop: f.includes('*'), q0: q, C: f[0] === 'C' || f[0] === 'D' }; secs.push(s); T[f[0]].forEach((b, i) => bar(b, si, i)); s.q1 = q; });
  secs.push({ name: 'E', q0: q, C: secs[secs.length - 1].C, end: true }); // 끝맺음 한 마디 → 마지막 화음
  bar({ 6: 'E7; 5 - 4 - 7#, -', 7: 'E7; 5 - 4 - 7#, - -', 10: 'Dm E7; 4 - - 3 1 - 2 - 7#, -', 12: 'Dm E7; 4 - - 1 - - 2 - - 7#, - -' }[bars[0].len] || 'Dm E7; 4 - 1 - 2 - 7#, -', secs.length - 1, 0); secs[secs.length - 1].q1 = q;
  return { bars, secs, fin: q };
}

// 악기: 소리를 한 번 계산해 두고 다시 씀(휴대폰에서도 가볍게)
const INST = {
  SR: 24000, cache: new Map(),
  make(key, dur, fn) {
    if (this.cache.has(key)) return this.cache.get(key);
    const L = Math.floor(this.SR * dur), b = AU.ctx.createBuffer(1, L, this.SR), d = b.getChannelData(0); fn(d, L, this.SR);
    for (let i = 0; i < 400; i++) d[L - 1 - i] *= i / 400; // 끝에서 딱 소리 안 나게
    this.cache.set(key, b); return b;
  },
  tone(key, dur, midi, parts, atk) { // parts: [배음, 크기, 줄어드는 시간]
    return this.make(key, dur, (d, L, sr) => { const f = 440 * 2 ** ((midi - 69) / 12);
      for (const [h, a, tau] of parts) { const w = 2 * Math.PI * f * h / sr; if (w > 2.6) continue; for (let i = 0; i < L; i++) d[i] += a * Math.sin(w * i) * Math.exp(-i / sr / tau); }
      const n = Math.max(2, atk * sr); for (let i = 0; i < n; i++) d[i] *= i / n; });
  },
  buf(n, midi, len) {
    const k = n + ':' + (midi || 0);
    if (n === 'box') return this.tone(k, 1.6, midi, [[1, .46, .6], [1.005, .24, .6], [2, .07, .3], [3.02, .13, .17], [5.4, .05, .05]], .002); // 조율이 살짝 어긋난 오르골
    if (n === 'key') return this.tone(k, 1.4, midi, [[1, .6, .55], [1.003, .16, .5], [2, .26, .32], [3, .1, .18], [4, .05, .1]], .005); // 먹먹한 피아노
    if (n === 'mar') return this.tone(k, .9, midi, [[1, .75, .24], [3.93, .2, .06], [9.2, .06, .02]], .002);
    if (n === 'bell') return this.tone(k, 2.4, midi, [[.5, .22, 1.3], [1, .4, .9], [1.19, .26, .7], [1.56, .16, .45], [2, .2, .4], [2.74, .1, .22]], .003); // 멀리서 울리는 종(단3도 배음이라 어두움)
    if (n === 'bass') return this.tone(k, 1.1, midi, [[1, .5, .5], [2, .34, .32], [3, .23, .2], [4, .15, .14], [5, .1, .1], [6, .06, .07]], .004);
    if (n === 'lead' || n === 'org') { const T = Math.round(len * 20) / 20, org = n === 'org'; // lead = 낮게 우는 현, org = 낡은 오르간
      const H = org ? [[1, .5], [2, .3], [3, .16], [4, .13], [8, .03]] : [[1, .5], [2, .3], [3, .2], [4, .11], [5, .07], [6, .04]];
      return this.make(k + ':' + T, T + .2, (d, L, sr) => { const f = 440 * 2 ** ((midi - 69) / 12); let p = 0;
        for (let i = 0; i < L; i++) { const s = i / sr, vib = org ? Math.sin(s * 38) * .0016 : s > .14 ? Math.sin((s - .14) * 35) * .0065 * Math.min(1, (s - .14) * 4) : 0; p += 2 * Math.PI * f * (1 + vib) / sr;
          const e = Math.min(1, s / (org ? .015 : .04)) * (.75 + .25 * Math.exp(-s * 5)) * (s > T ? Math.max(0, 1 - (s - T) / .2) : 1); let v = 0; for (const [h, a] of H) v += a * Math.sin(h * p); d[i] = e * v * .75; } }); }
    if (n === 'kick') return this.make(k, .3, (d, L, sr) => { let p = 0; for (let i = 0; i < L; i++) { const s = i / sr; p += 2 * Math.PI * (48 + 110 * Math.exp(-s * 38)) / sr; d[i] = Math.tanh(1.6 * Math.sin(p)) * Math.exp(-s * 13) + (s < .006 ? (Math.random() - .5) * .35 : 0); } });
    if (n === 'snare') return this.make(k, .24, (d, L, sr) => { let lp = 0; for (let i = 0; i < L; i++) { const s = i / sr, r = Math.random() * 2 - 1; lp += (r - lp) * .25; d[i] = (r - lp) * .5 * Math.exp(-s * 22) + .4 * Math.sin(2 * Math.PI * 190 * s) * Math.exp(-s * 34); } });
    if (n === 'rim') return this.make(k, .09, (d, L, sr) => { for (let i = 0; i < L; i++) { const s = i / sr; d[i] = (.6 * Math.sin(2 * Math.PI * 820 * s) + .4 * Math.sin(2 * Math.PI * 1730 * s)) * Math.exp(-s * 70) + (Math.random() - .5) * .3 * Math.exp(-s * 160); } });
    if (n === 'clap') return this.make(k, .26, (d, L, sr) => { let a = 0, lp = 0; for (let i = 0; i < L; i++) { const s = i / sr, r = Math.random() * 2 - 1; lp += (r - lp) * .55; const h = lp - a; a += (lp - a) * .12; let e = 0; for (const o of [0, .011, .021]) if (s >= o) e = Math.max(e, Math.exp(-(s - o) * (o === .021 ? 26 : 190))); d[i] = h * e * 1.1; } }); // 손뼉: 셋이 살짝 어긋나게 겹침
    if (n === 'hat' || n === 'open' || n === 'crash') return this.make(k, n === 'crash' ? 1.8 : n === 'open' ? .22 : .07, (d, L, sr) => { const q = n === 'crash' ? 2.6 : n === 'open' ? 15 : 60; let a = 0, b = 0; for (let i = 0; i < L; i++) { const r = Math.random() * 2 - 1, h = r - a; a = r; d[i] = (h - b * .4) * .4 * Math.exp(-i / sr * q); b = h; } });
  },
};

// 노래 악기 이름 → 진짜 녹음(SND). 못 받은 악기만 위의 계산한 소리로 냄
const REAL = { key: 'piano', box: 'vib', lead: 'violin', org: 'organ', bass: 'bass', bell: 'bell', pad: 'strings' };
const SONG = {
  on: false, t0: 0, bpm: 80, next: 0, timer: 0, key: 62, warm: [],
  start(cfg, t0) { // cfg: { bpm, L(레벨), hits·pair·drops(칸 번호 q) }
    Object.assign(this, cfg); this.t0 = t0; this.hold = false; this.stopAt = null; this.next = -8; this.on = true; this.compose();
    clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 25); this.pump();
  },
  stop() { this.on = false; clearInterval(this.timer); },
  spb() { return 60 / this.bpm; },
  vs() { return Math.min(this.spb(), 120 / (G.bpm || this.bpm)); }, // 소리 하나하나의 길이를 정하는 한 박(슬로우 모션에서도 끝없이 늘어지지 않게)
  at(q) { return this.t0 + SONG.beatOf(q, this.sw) * this.spb(); },
  // 칸 번호 ↔ 박자. 절뚝이는 곡(swing)은 반 박이 조금 뒤로 밀림. 채보도 이걸 써서 노래와 딱 맞음
  beatOf(q, sw = .5) { return Math.floor(q / 2) + (q & 1 ? sw : 0); },
  stepOf(b) { return Math.floor(b + .001) * 2 + (b - Math.floor(b + .001) > .3 ? 1 : 0); },
  beatNowAt(t) { return (t - this.t0) / this.spb(); },
  back() { // 멈췄다 이어짐: 예약만 되고 못 울린 소리부터 다시 예약하고, 한창 울리던 긴 소리(화음·우는 현·차오르는 심벌)는 남은 길이만큼 다시 이어 냄
    this.hold = false; if (!this.on || !AU.ctx) return; const t = AU.now(), b = this.beatNowAt(t), s = this.vs(), end = this.stopAt == null ? 1e9 : this.stepOf(this.stopAt);
    let q = Math.min(this.next, end); while (q > -8 && q - 1 < end && this.at(q - 1) >= t - .02) q--; this.next = q;
    for (let p = Math.max(0, q - 16); p < q; p++) for (const e of this.events(p)) {
      const swell = e.n === 'riser' && e.k === 10, left = this.beatOf(p, this.sw) + e.o + (swell ? 4 : e.len || 0) - b; if (left < .3) continue;
      if (swell) { if (SND.on.drum) SND.swell(t, left * s, .5, AU.music); } else if (e.n === 'pad' || e.n === 'lead' || e.n === 'org') this.play({ ...e, len: left }, t, s);
    }
    this.pump();
  },
  letGo() { // 붙잡아 둔 박을 풂. 이미 지났으면 지금 바로 울림
    const b = this.stopAt, t = AU.now(); this.stopAt = null; if (b == null) return;
    const q = this.stepOf(b); if (this.next === q && this.at(q) < t) { this.beat(q, t); this.next++; }
    this.pump();
  },
  pump() {
    if (!this.on || !AU.ctx || this.hold) return;
    for (let i = 0; i < 2 && this.warm.length; i++) { const e = this.warm.pop(); this.bufOf(e); } // 세는 동안 악기 소리를 조금씩 미리 계산
    const ahead = AU.now() + 0.18, stop = this.stopAt == null ? 1e9 : this.stepOf(this.stopAt); // stopAt: 이 박부터는 신호가 있을 때까지 안 울림(물 털기 첫 연습)
    while (this.at(this.next) < ahead && this.next < stop) {
      const t = this.at(this.next);
      if (t >= AU.now() - 0.02) this.beat(this.next, t);
      if (this.next++ > this.fin + 12) { this.stop(); break; }
    }
  },

  // ---------- 곡 펴기 ----------
  compose() {
    const T = this.T = TUNES[this.L.st]; this.vox = null; if (T.poly) this.vox = new Map(buildChart(this.L).notes.map(n => [n.q, n.vo])); this.stage = this.L.st; Object.assign(this, layout(this.L)); this.sw = T.swing || .5;
    this.key = this.L.stage.key; this.tonic = this.key > 63 ? this.key : this.key + 12; this.hits = this.hits || new Set; this.pair = this.pair || new Set; this.drops = this.drops || [];
    this.map = []; for (const b of this.bars) { b.pc = b.ch.map(c => this.parse(c)); for (let i = 0; i < b.len; i++) this.map.push(b); }
    const seen = new Set; this.warm = []; for (let q = 0; q <= this.fin; q++) for (const e of this.events(q)) { const k = e.n + e.m + ':' + (e.len || 0) + (e.br || ''); if (e.n !== 'pad' && !seen.has(k)) { seen.add(k); this.warm.unshift(e); } }
  },
  parse(s) { const m = s.match(/^([A-G])([#b]?)(maj7|m7b5|m7|m|dim7|7)?(?:\/([A-G])(#?))?$/), pc = (n, a) => (PCN[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) - 9 + 12) % 12, r = pc(m[1], m[2]);
    return { root: r, bass: m[4] ? pc(m[4], m[5]) : r, pcs: CHQ[m[3] || ''].map(x => (r + x) % 12) }; },
  barAt(q) { return this.map[Math.max(0, Math.min(this.fin - 1, q))]; },
  chordAt(q) { if (q >= this.fin) return this.parse(this.L.pic ? 'A' : 'Am'); const b = this.barAt(q), i = Math.max(0, q) - b.q0; return b.pc[b.pc.length > 1 && i >= b.len / 2 ? 1 : 0]; },
  deg(tok) { return this.tonic + [0, 2, 3, 5, 7, 8, 10][+tok[0] - 1] + (tok.includes('#') ? 1 : 0) - (tok.includes('b') ? 1 : 0) + (tok.includes("'") ? 12 : 0) - (tok.includes(',') ? 12 : 0); },
  near(pc, lo) { return lo + ((this.key + pc - lo) % 12 + 12) % 12; }, // lo부터 한 옥타브 안에서 그 음
  voice(ch, lo) { return ch.pcs.map(p => this.near(p, lo)).sort((a, z) => a - z); },

  // ---------- 편곡: 칸 q에 울릴 소리들 {n 악기, m 음, o 칸 안의 자리(박), v 크기, len 길이(박), pan} ----------
  events(q) {
    const E = [], T = this.T, add = (n, m, o, v, x) => E.push({ n, m, o, v, ...x }), ch = this.chordAt(q), V = this.voice(ch, 54), B = this.near(ch.bass, 36);
    if (q >= this.fin) { // 마지막 화음: 넓게 한 번 긁고, 남은 울림 속에 종 하나
      if (q > this.fin) return E;
      const U = this.voice(ch, 60); add('bass', B, 0, .5); add('kick', 0, 0, .55); add('crash', 0, 0, .1); add('pad', V, 0, .06, { len: 4, cut: 900 }); add('bell', this.near(0, 57), 0, .3); if (this.hits.has(q)) add('rim', 0, 0, .3);
      [V[0], V[1], V[2], U[1] + 12, U[2] + 12].forEach((m, i) => add('harp', m, i * .06, .24, { br: .45, pan: (i - 2) * .2 }));
      [2, 1, 0].forEach((x, i) => add('box', U[x] + 12, .6 + i * .6, .13 - i * .02, { pan: i % 2 ? .3 : -.3 })); return E;
    }
    const bar = this.barAt(q), i = q - bar.q0, sec = this.secs[bar.sec], C = sec.C, first = bar.sec === 0, D = this.drops;
    const nd = D.find(d => d > q), k = nd === undefined ? 99 : nd - q, build = k <= 16, x = build ? (16 - k) / 16 : 0, onDrop = D.includes(q), hit = this.hits.has(q);
    const lv = C ? 3 : first ? (bar.i < bar.len / -8 + T.A.length / 2 ? 0 : 1) : 2, top = q === sec.q0, last = q >= sec.q1 - 2 && !sec.end; // 편곡 두께
    if (k <= 2) { // 숨 멎는 한 박: 울림만 남고, 후렴 첫 음으로 올라가는 짧은 두 음이 손을 놓을 자리로 이끎
      const w = this.deg(this.barAt(nd).mel[0]); if (k === 2) E.push({ n: 'riser', m: 0, o: 0, v: 0, end: 1 }); else { add('harp', w - 3, 0, .2, { br: .6 }); add('harp', w - 1, .25, .26, { br: .6 }); } return E;
    }
    const tk = bar.mel[i], sound = tk !== '-' && tk !== '.'; let len = 1; while (i + len < bar.len && bar.mel[i + len] === '-') len++; if (k < len + 3) len = Math.max(1, k - 2);
    // 딱딱: 두 박은 북과 반주를 다 멈추고 모두가 같이 짧게 두 번. 이어지는 박은 노래가 받아침
    const tw = this.pair.has(q) ? 1 : this.pair.has(q - 2) ? 2 : 0;
    if (tw && !build) {
      let j = i; while (j && (bar.mel[j] === '-' || bar.mel[j] === '.')) j--; const m = this.deg(bar.mel[j]), v = tw === 2 ? 1.12 : 1;
      add('clap', 0, 0, .5 * v); add('snare', 0, 0, .3 * v); add('kick', 0, 0, .55); add('bass', B + (tw === 2 ? 12 : 0), 0, .46);
      V.forEach((n, z) => add('harp', n + 12, z * .012, .16 * v, { br: .6, pan: (z - 1.5) * .25 })); add(T.lead, m, 0, .28 * v, { pan: -.1 }); if (C) add(T.cho, m, 0, .16 * v, { len: .3, pan: .08 });
      if (top && C) add('crash', 0, 0, .18); return E;
    }
    if (this.pair.has(q - 1)) return E; // 두 '딱' 사이는 비움
    if (T.poly) { // 폴리리듬: 두 리듬이 주인공. 가락·북은 그 위에 얇게만
      const per = this.perOf(bar), a = i % per === 0, b = i % 3 === 0, meet = a && b, half = i === 0 || i === 6;
      if (b) { add('harp', this.polyTone(q, 'b'), 0, hit ? .1 : C ? .24 : .27, { br: .4, pan: -.45 }); add('rim', 0, 0, .13, { pan: -.3 }); }
      if (a) { add('box', this.polyTone(q, 'a'), 0, hit && !b ? .08 : C ? .2 : .23, { pan: .45 }); add('hat', 0, 0, .13, { pan: .3 }); }
      if (half) { add('bass', B, 0, i ? .34 : .46); add('pad', V, 0, C ? .046 : lv ? .036 : .026, { len: 3, cut: C ? 1300 : 760 }); }
      if (meet) { add('kick', 0, 0, i ? .4 : .58); if (i === 0 && lv) add('key', B + 12, 0, .12); }
      if (C && i === 6) add('snare', 0, 0, .24); if (top && C) add('crash', 0, 0, .15); if (top) add('bell', this.near(0, 57), 0, .15, { pan: -.2 });
      if (sound && lv) { const m = this.deg(tk) - 12; if (C) { add('lead', m, 0, .15, { len: len / 2, pan: .05 }); add('key', m, 0, .1, { pan: -.1 }); } else add('key', m, 0, .2, { pan: .05 }); }
      return E;
    }
    // 가락: 플레이어가 치는 박은 조금 비켜 줌(튕기는 소리가 그 음을 채움)
    if (sound) {
      const m = this.deg(tk), v = (hit ? .6 : 1) * (i % 2 ? .9 : 1);
      if (C) { add(T.cho, m, 0, .19 * v, { len: len / 2, pan: .08 }); add(T.lead === 'box' ? 'key' : 'box', m, 0, .15 * v, { pan: -.14 });
        if (!build && len > 1) { const h = this.voice(ch, m - 10).filter(z => z < m - 2).pop(); if (h) add('lead', h, 0, .075, { len: len / 2, pan: -.3 }); } } // 아래에서 따라 우는 목소리
      else add(T.lead, m, 0, (lv ? .32 : .26) * v, { pan: .1 });
    }
    // 줄 뜯기 반주: 화음을 타고 맴돎
    const H = [...V, V[0] + 12, V[1] + 12];
    if (!(build && k <= 8) && (lv > 0 || !(i & 1))) add('harp', H[T.arp[i % T.arp.length] % H.length], 0, (C ? .13 : .115) * (i & 1 ? .8 : 1), { br: .32, pan: i & 1 ? .35 : -.35 });
    // 깔리는 화음과 종
    if (i === 0 || (bar.ch.length > 1 && i === Math.ceil(bar.len / 2))) add('pad', V, 0, build ? .036 + .03 * x : [.03, .036, .038, .046][lv], { len: bar.len / 2 / bar.ch.length, cut: build ? 700 + 2300 * x : C ? 1350 : 720 });
    if (top && !build) add('bell', this.near(0, 57), 0, C ? .22 : .17, { pan: -.2 });
    const g = GROOVE[this.stage][bar.len] || GROOVE[1][8], P = g[C ? 1 : 0], R5 = this.near((ch.root + 7) % 12, 40);
    if (build) {
      if (!(q & 1) || k <= 8) { add('kick', 0, 0, .4 + .16 * x); add('bass', B, 0, .32 + .1 * x); }
      if (k > 8 && i % 4 === 2) add('snare', 0, 0, .2); const n = k > 8 ? 0 : k > 4 ? 1 : 2; for (let z = 0; z < n; z++) add('snare', 0, z / n / 2, .1 + .16 * x, { pan: z ? .15 : -.15 });
      add('hat', 0, 0, .09 + .08 * x); const lad = [0, 1, 2, 3].flatMap(o => this.voice(ch, 60).map(z => z + 12 * o)); for (const o of k > 8 ? [0] : [0, .25]) add('harp', lad[Math.min(lad.length - 1, (16 - k >> 1) + (o || q & 1 ? 1 : 0))], o, .07 + .12 * x, { br: .5, pan: o ? .3 : -.3 });
      E.push({ n: 'riser', m: 0, o: 0, v: x, k });
    } else {
      const bs = P.b[i]; if (bs !== '.' && (lv || i === 0)) add('bass', bs === 'R' ? B : bs === 'O' ? B + 12 : R5, 0, i ? .34 : .44);
      if (P.k[i] === 'x' && (lv || i === 0)) add('kick', 0, 0, C ? .6 : lv ? .46 : .36);
      if (lv && P.s[i] !== '.') add(P.s[i] === 'x' || (lv === 2 && P.s[i] === 'r') ? 'snare' : 'rim', 0, 0, C ? .4 : lv === 2 ? .24 : .2);
      if (P.h[i] === 'x') add(C && i === bar.len - 1 ? 'open' : 'hat', 0, 0, (lv ? C ? .15 : .1 : .06) * (i & 1 ? 1 : .75)); if (C && this.sw === .5) add('hat', 0, .25, .04);
      if (P.c[i] === 'x' && lv) V.forEach((n, z) => add('key', n, z * .008, .075, { pan: (z - 1) * .2 }));
      if (this.pair.has(q + 1)) add('snare', 0, 0, .22); // 딱딱 바로 앞 '따'로 예고
      else if (last && !sec.end) for (const o of [0, .25]) add('snare', 0, o, .13 + .05 * (o * 4) + (q & 1 ? .05 : 0));
    }
    // 쳐야 할 자리: 딱 소리 + 다 같이 화음을 찌름. 엇박일수록 또렷하게(귀로 듣고 칠 수 있게)
    if (hit && !onDrop) { const off = q & 1; add('rim', 0, 0, off ? .42 : .3); if (off && !build) { add('kick', 0, 0, .4); V.forEach((n, z) => add('key', n + 12, z * .008, .1, { pan: (z - 1) * .25 })); } }
    // 후렴 첫 박: 쉼 끝에 화음 전체가 한꺼번에
    if (C && top && !sec.end) { const big = onDrop ? 1 : .6; add('crash', 0, 0, .24 * big); if (onDrop) add('sub', B, 0, 1); [B + 12, ...V, V[0] + 12].forEach((m, z) => add('harp', m, z * .012, .26 * big, { br: .55, pan: (z - 2) * .2 })); }
    return E;
  },

  // ---------- 예약 ----------
  bufOf(e) { if (e.n === 'pad' || e.n === 'sub' || e.n === 'riser' || SND.on[REAL[e.n] || 'drum']) return null; return e.n === 'harp' ? !SND.on.guitar && AU.pluckBuf(e.m, e.br) : INST.buf(e.n, e.m, (e.len || 0) * this.vs()); },
  beat(q, t) {
    if (q < 0) { if (!(q & 1)) AU.pluck(this.tonic + (q === -8 ? 12 : 7), t, .12, AU.music, .6); return; } // 카운트인
    for (const e of this.events(q)) this.play(e, t + e.o * this.vs(), this.vs());
  },
  play(e, t, spb) {
    const m = AU.music;
    if (e.n === 'riser' && SND.on.drum) { if (e.k === 10) SND.swell(t, spb * 4, .5, m); return; } // 마지막 네 박 동안 심벌이 차올라 숨 멎는 박 앞에서 꼭대기
    if (e.n === 'riser') return e.end ? AU.sweep(t, spb * .3, 3800, 5600, .12, .001) : AU.sweep(t, spb / 2, 420 * 9 ** e.v, 420 * 9 ** (e.v + .0625), .015 + .1 * e.v, .015 + .1 * (e.v + .0625));
    if (e.n === 'sub') return AU.sub(t, 440 * 2 ** ((e.m - 69) / 12));
    const R = REAL[e.n], cl = x => Math.max(-1, Math.min(1, x));
    if (e.n === 'pad' && SND.on.strings) return e.m.forEach((n, i) => SND.play(R, n, t, e.v, m, cl((i - 1) * .4), (e.cut || 900) * 3, e.len * spb));
    if (R && R !== 'strings' && SND.on[R]) return SND.play(R, e.m, t, e.v * (e.n === 'key' ? 1.35 : 1), m, e.pan || 0, 0, e.n === 'lead' || e.n === 'org' ? Math.max(.12, (e.len || .4) * spb) : e.n === 'key' ? Math.max(.7, (e.len || 0) * spb) : 0);
    if (e.n === 'pad') return AU.pad(e.m, t, e.len * spb, e.v, e.cut || 900, 0);
    if (e.n === 'harp') return AU.pluck(e.m, t, e.v, m, e.br, e.pan);
    if (R) AU.shot(this.bufOf(e), t, e.v, m, e.pan || 0); else SND.drum(e.n, t, e.v, m, e.pan || 0);
  },

  // ---------- 플레이어 소리도 노래의 한 부분 ----------
  // 튕긴 소리 = 그 자리의 가락. 세게 = 높게, 살살 = 한 옥타브 낮게
  // 폴리리듬(9장): 두 리듬이 치는 음. b = 낮은 기타(세 칸마다), a = 높은 비브라폰(두 칸 또는 네 칸마다)
  perOf(bar) { const L = this.L, s = this.secs[bar.sec]; if (s.end) return 2; const p = (L.hit[s.name] || L.hit.A).split('|'), m = p[bar.i % p.length]; return /[aAk]/.test(m) ? ([...m].some((c, i) => 'aAk'.includes(c) && i % 4) ? 2 : 4) : L.per || 2; }, // 채보에 적힌 a의 자리에서 읽음
  polyTone(q, v) { const ch = this.chordAt(q), i = q - this.barAt(q).q0; if (v === 'b') { const V = this.voice(ch, 45); return V[[0, 2, 1, 2][i / 3 & 3] % V.length]; }
    const U = this.voice(ch, 66), k = i / this.perOf(this.barAt(q)), H = [...U, U[0] + 12]; return H[[2, 1, 0, 1, 2, 3][k % 6 | 0] % H.length]; },
  playerNote(beat, strong) {
    const pq = this.vox && this.vox.get(Math.max(0, this.stepOf(beat))); if (pq && beat < this.fin / 2 - .1) { const q = this.stepOf(beat); return pq === 'b' ? this.polyTone(q, 'b') : pq === 'a' ? this.polyTone(q, 'a') : this.near(this.chordAt(q).root, 57); } // 치는 사람이 그 리듬의 음을 냄
    const q = Math.max(0, this.stepOf(beat)), b = this.barAt(q), ch = this.chordAt(q); let i = Math.min(b.len - 1, q - b.q0); while (i > 0 && (b.mel[i] === '-' || b.mel[i] === '.')) i--;
    let m = q >= this.fin ? this.tonic : this.deg(b.mel[i]); const pc = ((m - this.key) % 12 + 12) % 12;
    if (!ch.pcs.includes(pc)) m = this.voice(ch, m - 5)[1]; // 지나가는 음이면 화음 안의 가까운 음으로
    return strong ? (m < 70 ? m + 12 : m) : (m >= 70 ? m - 12 : m);
  },
  // 지금 화음의 i번째 음(lo부터 위로)
  tone(beat, i, lo) { const v = this.voice(this.chordAt(Math.max(0, this.stepOf(beat))), lo); return v[i % v.length] + 12 * Math.floor(i / v.length); },
};

// 메뉴 노래(타이틀·일기장·도감·설정): 방에서 편하게 치는 기타와 피아노. 다장조라 타이틀 줄을 훑는 소리와도 어울림. 으스스한 음(반음·종·어긋난 오르골)은 쓰지 않음
const LULL = {
  0: ['Cmaj7; . . . . . . . .', 'Am7; . . . . . . . .', 'Fmaj7; . . . . . . . .', 'G; . . . . . . . .'], // 기타만
  A: ['Cmaj7; 5 - - 7 5 - 4 -', 'Am7; 3 - - - - - 3 4', "Fmaj7; 5 - - 1' 7 - 5 -", 'G; 4 - - - - - 7, -', 'Cmaj7; 5 - - 7 5 - 4 -', "Am7; 3 - - 5 1' - 7 -", 'Dm7; 6 - - 5 4 - 3 -', 'G; 4 - - - - - . .'],
  B: ["Fmaj7; 1' - - 3' 1' - 7 -", 'Em7; 7 - - - 5 - 4 -', "Dm7; 6 - - 1' 6 - 5 -", 'Am7; 5 - - - 3 - - -', "Fmaj7; 1' - - 3' 1' - 7 -", "Em7; 7 - - 2' 7 - 5 -", 'Dm7; 6 - 5 - 4 - 6 -', 'G; 7 - - - 4 - - -'],
  Z: ['Cmaj7; 5 - - 7 5 - 4 -', 'Am7; 3 - - - - - 3 4', "Fmaj7; 5 - - 1' 7 - 5 -", 'G; 4 - - - - - 7, -', 'Cmaj7; 5 - - 7 5 - 4 -', "Am7; 3 - - 5 1' - 7 -", 'Dm7 G; 6 - 5 - 4 - 2 -', 'C; 3 - - - - - . .'],
};
const MENU = {
  KEY: 57, BPM: 80, on: false, q: 0, timer: 0, bus: null, lv: 0,
  bars: ['0', 'A', 'B', 'Z'].flatMap(s => LULL[s].map((b, i) => { const [c, m] = b.split(';'); return { s, i, ch: c.trim().split(' ').map(x => SONG.parse(x)), mel: m.trim().split(/\s+/) }; })),
  // 메뉴 노래만의 길: 먹먹한 가운데를 덜고 손끝 소리를 살린 뒤, 넓은 방 울림(좌우가 다름)을 조금. 게임 노래의 어두운 울림은 안 거침
  hall() {
    if (this._h) return this._h; const c = AU.ctx, sr = c.sampleRate, L = Math.floor(sr * 2.4), ir = c.createBuffer(2, L, sr);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < L; i++) { const s = i / sr; lp += (Math.random() * 2 - 1 - lp) * (.15 + .75 * Math.exp(-s * 1.8)); d[i] = s < .022 ? 0 : lp * Math.exp(-s * 2.9) * Math.min(1, (s - .022) * 40); } }
    const eq = (type, f, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = g; n.Q.value = .7; return n; };
    const v = c.createConvolver(), g = c.createGain(), hp = eq('highpass', 260, 0), a = eq('peaking', 420, -4), b = eq('highshelf', 2200, 8), out = c.createGain(); v.buffer = ir; g.gain.value = .16; out.gain.value = .5;
    a.connect(b); b.connect(out); b.connect(hp); hp.connect(g); g.connect(v); v.connect(out); out.connect(AU.master); return this._h = a;
  },
  // 화면이 바뀔 때마다 불림. 메뉴끼리는 이어지고, 게임·도입부로 가면 스르르 사라짐
  screen(id) { this.lv = { title: 1.6, diary: 1, dex: 1, settings: 1 }[id] || 0; this.wake(); },
  wake() { // 브라우저는 한 번 누르기 전엔 소리를 못 냄 → 첫 손길에 시작
    const c = AU.ctx, lv = document.hidden ? 0 : this.lv; if (!c) return;
    if (!lv) return this.stop();
    if (!SND.set0) { SND.set0 = 1; SND.ready.then(() => this.wake()); } if (!SND.on.piano && !SND.late) { setTimeout(() => { SND.late = 1; this.wake(); }, 6000); return; } // 피아노를 다 받으면 시작(6초 넘게 걸리면 그냥 시작)
    if (!this.on) {
      if (c.state !== 'running') return;
      this.on = true; this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(this.hall()); this.goal = 0;
      this.q = Math.ceil(this.q / 32) * 32 % (this.bars.length * 8); this.next = c.currentTime + .15; // 끊긴 다음 네 마디 묶음부터
      this.timer = setInterval(() => this.pump(), 60);
    }
    if (this.goal !== lv) { this.goal = lv; const g = this.bus.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(lv, t, .5); }
  },
  stop() {
    if (!this.on) return; this.on = false; clearInterval(this.timer);
    const b = this.bus, t = AU.now(); b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, .22); setTimeout(() => b.disconnect(), 1800);
  },
  pump() {
    const now = AU.now(), h = 30 / this.BPM; if (this.next < now - .3) this.next = now + .1; // 탭이 잠들었다 깨면 몰아 치지 않게
    while (this.next < now + .4) { this.step(this.q, this.next, h); this.q = (this.q + 1) % (this.bars.length * 8); this.next += h; }
  },
  step(q, t, h) { // h = 반 박(초)
    const b = this.bars[q >> 3], i = q & 7, ch = b.ch[b.ch.length > 1 && i > 3 ? 1 : 0], near = (pc, lo) => lo + ((this.KEY + pc - lo) % 12 + 12) % 12;
    const V = ch.pcs.map(p => near(p, 52)).sort((x, y) => x - y), head = i === 0 || (b.ch.length > 1 && i === 4), late = Math.random() * .012 + (i & 1 ? h * .1 : 0); // 사람 손처럼 조금 늦게, 살짝 흔들흔들
    const pno = (m, v, pan, len) => SND.on.piano ? SND.play('piano', m, t + late, v * (.88 + Math.random() * .24), this.bus, pan, 0, len) : AU.shot(INST.buf('key', m), t + late, v, this.bus, pan), B = near(ch.bass, 36), n8 = b.ch.length > 1 ? 4 : 8;
    if (head) { pno(B, .2, -.12, n8 * h); if (b.s !== '0') pno(B + 12, .08, -.08, n8 * h); } else if (i === 5 && b.s !== '0' && n8 === 8) pno(B + 7, .1, -.1, 3 * h); // 왼손
    const H = [...V, V[0] + 12, V[1] + 12], k = [0, 2, 3, 1, 4, 2, 3, 2][i]; // 기타
    AU.pluck(H[k % H.length], t + late, (i & 1 ? .25 : .34) * (.9 + Math.random() * .2), this.bus, 1, i & 1 ? .42 : .3);
    const tk = b.mel[i]; if (tk === '-' || tk === '.') return;
    const m = SONG.deg.call({ tonic: this.KEY + 12 }, tk); let n = 1; while (b.mel[i + n] === '-') n++; pno(m, i & 1 ? .24 : .28, .1, n * h + .12);
    if (b.s !== 'A' && n > 1) { const l = V.map(x => x + 12).filter(x => x < m - 2).pop(); if (l) pno(l, .11, 0, n * h); } // 뒤로 갈수록 아래 음을 하나 받쳐 줌
  },
};
for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, () => { if (MENU.lv && !MENU.on) { AU.ensure(); AU.ctx.resume().then(() => MENU.wake()).catch(() => {}); } }, true);
document.addEventListener('visibilitychange', () => MENU.wake());
