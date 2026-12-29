// 노래: 장마다 장르가 다른 단조 곡. 1 피아노 독주 / 2 현악 왈츠 / 3 스윙 빅밴드 / 4 탱고 / 5 발칸 브라스 / 6 쿨 재즈 / 7 하드 록 / 8 바로크 오르간 / 9 매스 록
// 악기는 모두 진짜 녹음(audio.js SND). 줄을 튕기는 소리도 그 장르의 뜯는 악기로 바뀜(BAND의 pk)
// 채보(levels.js)는 이 마디들 위에 얹히고, 북·화음이 쳐야 할 엇박을 같이 침
// 시간 단위 q = 8분음표(반 박). 마디 길이는 가락 칸 수로 정해짐
// 규칙: 물 털기 = 후렴의 첫 박. 그 앞 8박은 노래를 끊지 않고 쌓아 올리고, 마지막 한 박은 숨을 멈춤
'use strict';
// 한 마디 = '화음; 8분음표 가락'. 화음은 가단조로 적음(a2 = 앞뒤 반 마디씩). 숫자 = 음계 음(1 = 라), # b 반음, ' 위 옥타브, , 아래 옥타브, - 이어짐, . 쉼, a~b = 한 칸을 둘로 나눔(3장은 스윙으로)
// end·last = 끝맺음 마디와 마지막 화음(없으면 기본)
const TUNES = {
  // 1 방 앞 처마 = 피아노 독주: 한 칸씩 가라앉는 왼손 위의 야상곡
  1: { A: ['Am; 5 - - 3 2 - 1 -', 'E/G#; 2 - - 7#, 5, - - .', 'F; 1 - 2 - 3 - 5 -', 'Dm E7; 4 - 3 - 2 - 7#, -'],
    B: ['Am; 5 - - 6 5 - 3 -', 'E/G#; 2 - - 4 2 - - .', 'Am/G; 3 - 2 1 - 5, - -', 'F#m7b5 E7; 6#, - 1 - 2 - 7#, -'],
    C: ["F; 1' - - 7 - 6 5 -", 'Am; 5 - - 3 - 1 2 3', 'Dm; 4 - - 6 - 5 4 3', 'E7; 2 - - 4 - 3 2 -'],
    D: ["F; 6 - - 1' - 7 6 -", "Am; 5 - - 1' - 7 5 -", 'Bb; 6 - - 4 - 2b 4 -', 'E7; 5 - - 4 - 2 7#, -'] },
  // 2 서리 과수원: 현악 왈츠(3박): 하프와 뜯는 현, 우는 바이올린. 가운데 목소리가 반음씩 내려감
  2: { A: ['Am; 1 - 3 - 5 -', 'E/G#; 5 - 4 - 2 -', 'Am/G; 1 - 3 - 5 -', 'F#m7b5; 6# - 5 - 3 -', 'F; 6 - 5 - 3 -', 'Dm; 4 - 3 - 1 -', 'E7; 2 - - - 7#, -', 'E7; 5, - 7#, - 2 -'],
    B: ['Am; 5 - - 3 1 -', 'Bb; 6 - - 4 2b -', 'E7; 5 - - 4 2 -', 'Am; 3 - - 2 1 -', 'F; 1 - 3 - 6 -', "Dm; 4 - 6 - 1' -", 'E7; 7# - - 6 5 -', 'E7; 4 - 3 - 2 -'],
    C: ["Am; 1' - - - 5 -", 'Gm; 7 - - - 4 -', 'F; 6 - - - 3 -', 'E7; 5 - 4 - 2 -', "Am; 3 - 5 - 1' -", "Bb; 2b' - - - 6 -", "E7; 7# - - - 2' -", "Am E7; 1' - 7# - 5 -"],
    D: ["Am; 5 - 1' - 3' -", "Gm; 2b' - 7 - 4 -", "F; 1' - 6 - 3 -", 'E7; 7# - 5 - 2 -', "Dm; 4 - 6 - 1' -", "Am; 3' - 1' - 5 -", "Bb; 6 - 2b' - 1' -", 'E7; 7# - - - . .'] },
  // 3 옛 상가 = 스윙 빅밴드: 한 칸이 4분음표인 두 배 빠르기 스윙(a~b의 b가 셋잇단 자리). 걷는 베이스, 관악기 주고받기
  3: { sk: .333, end: 'Bm7b5 E7b9; 4 2 1 - 7#, - 2 -', last: 'Am69', A: ["Am6; 1 3~5 - .~5 6 5~3 - .", "Am6; 1 3~5 - .~5 5b 4~3 1 .", "Dm6; 4 6~1' - .~1' 2' 1'~6 - .", "Bm7b5 E7b9; 2 4~6 - 5~4 3 2~7#, - ."],
    B: ["Dm7 G7; 6 - 5~4 - 2 - 4~5 -", "Cmaj7 Fmaj7; 5 - 3~2 - 1 - 3~5 -", "Bm7b5 E7b9; 4 - 2~1 - 7#, - 2~4 -", "Am6 E7b9; 3 - 1~7#, 1 2 - 7#, -"],
    C: ["Am6; 1' - 1' - .~1' 5 5b~4 3", "Dm7; 1' - 6 .~6 1' - 1' -", "E7b9; 7# - 7# - .~2' 7# 6~5 4", "Am6 E7b9; 1' - 1' 5 5b~4 3 1 .~7#,"],
    D: ["Fmaj7; 3'~2' 1'~6 5~3 5~6 1' - .~6 5", "Bb7; 2b'~1' 6~4 2b~4 6~1' 2b' - .~6 4", "E7b9; 7#~2' 4'~2' 7#~6 5~4 5 - .~7# 2'", "Am6 E7b9; 3'~1' 5~3 1~3 5 7#~5 4~2 7#, -"] },
  // 4 비 오는 골목 = 탱고: 셋·셋·둘. 아코디언이 찌르고 바이올린이 우는 곡. 후렴은 다섯 음씩 내려가는 화음
  4: { A: ["Am; 5 - - 4~3 4 - 3 1", "Am/G; 3 - - 2~1 2 - 1 5,", "Dm/F; 4 - 4 - 4~5 6 5 4", "E7; 2 - - 3~2 7#, - 5, -"],
    B: ["Am; 5 - - 3 - - 1 -", "F; 6 - - 5 - - 3 -", "Bb; 6 - 6 - - 4 2b -", "E7; 5 - - 4 - - 2 -"],
    C: ["Am Dm; 3' - - 1' 2' 1' 6 -", "G7 C; 2' - - 7 1' 7 5 -", "F Bm7b5; 1' - 1' - 7~6 5 6 -", "E7; 7# - - 2'~1' 7# 6 5 -"],
    D: ["Am Dm; 5' - - 3' 4' 3' 1' -", "G7 C; 4' - - 2' 3' 2' 7 -", "F Bm7b5; 3' - 3' - 2'~1' 7 6 -", "E7b9; 2' - - 4'~3' 2' 1' 7# -"] },
  // 5 큰 강 다리 밑 = 발칸 브라스: 네 박과 세 박이 번갈아. 튜바가 쿵, 트롬본이 짝, 반음 많은 집시 음계(4#·7#)
  5: { A: ["Am; 1 3~4# 5 - 6~5 4# 5 -", "Am; 5 4#~3 4# 3~2 1 -", "E7; 2 7#,~2 4 - 3~2 3 2 -", "Am; 3 2~1 2 1~7#, 1 -", "Dm; 4 6~5 4 - 4~5 6 1' -", "Am; 5 4#~3 5 3~2 1 -", "Bb; 2b 4~6 5 4 2b~4 5 6 -", "E7; 5 4~2 4 2~7#, 5, -"],
    B: ["F; 3 - - 5~6 5 - 3 -", "G7; 4 - - 3~4 2 -", "C; 5 - - 3~5 1' - 5 -", "Am; 3 - - 2~3 1 -", "Dm; 4 - - 5~6 1' - 6 -", "Am; 5 - - 4#~3 1 -", "Bb; 2b - 4 - 6 - 4 -", "E7; 5 - 4~2 7#, 5, -"],
    C: ["Am; 1' 1'~2' 3' 2'~1' 7# 1' 5 -", "Am; 1' 7#~1' 5 4#~5 3 -", "G; 2' 2'~1' 7 1'~2' 4' 2' 7 -", "C; 5 5~6 5 3~5 1' -", "F; 1' 1'~7 6 7~1' 3' 1' 6 -", "Dm; 4' 3'~1' 6 1'~6 4 -", "E7; 7# 7#~1' 2' 1'~7# 6 7# 5 -", "E7; 2' 7#~6 5 4~2 5 -"],
    D: ["Am; 3' 3'~2' 1' 2'~3' 5' 3' 1' -", "C; 3' 2'~1' 7 5~7 1' -", "G; 4' 4'~3' 2' 3'~4' 2' 7 5 -", "Am; 1' 2'~3' 2' 1'~7 5 -", "F; 3' 3'~2' 1' 2'~3' 4' 3' 1' -", "Dm; 4' 3'~1' 6 1' 4' -", "E7; 2' 2'~1' 7# 1'~2' 4' 2' 7# -", "E7; 5 7#~2' 7# 5~4 2 -"] },
  // 6 내 방 문틀 = 쿨 재즈: 다섯 박(셋+둘) 스윙. 색소폰과 약음기 낀 트럼펫, 솔로 북
  6: { swing: .64, end: 'Bm7b5 E7b9; 4 - 2 1 2 - 7#, - 2 -', last: 'Am9', A: ["Am9; 1 - 3 4 5 - 7 - 5 -", "D9; 6# - 5 4 3 - 1 - 1 -", "Am9; 1 - 3 4 5 - 7 - 1' -", "Bm7b5 E7b9; 6 - 5 4 2 - 7#, - 7#, -"],
    B: ["Dm9; 5 - - 6 1' - 6 - 4 -", "G13; 5 - - 4 2 - 7, - 7, -", "Cmaj9; 5 - - 7 2' - 7 - 5 -", "Bm7b5 E7b9; 4 - 2 1 2 - 7#, - 7#, -"],
    C: ["Fmaj7; 1' - - 3' 1' 6 5 - 3 -", "E7b9; 2' - - 1' 7# 5 4 - 4 -", "Am9 D9; 1' - 7 5 3 - 4 5 6# -", "Bm7b5 E7b9; 6 - 4 2 1 2 7#, - 7#, -"],
    D: ["Dm9; 1' 2' 3' 1' 6 - 5 - 4 -", "G13; 2' 1' 7 5 4 - 2 - 2 -", "Cmaj9; 7 1' 2' 7 5 - 3 - 2 -", "E7b9; 4 6 7# 2' 1' - 7# - 7# -"] },
  // 7 첫눈 = 하드 록: 일그러진 전자기타 리프
  7: { A: ['Am; 1 1 . 1 . 1 3 2', 'F; 6, 6, . 1 3 - 3 .', 'G; 7, 7, . 7, . 2 4 2', 'E7; 7#, 7#, . 2 5 - 5 .'],
    B: ['Am; 5 - - 3 - - 3 4', 'F; 6 - - 5 6 - 6 -', 'Dm; 4 - - 6 - - 5 4', 'E7; 2 - - 5 7# - 7# -'],
    C: ["F; 1' - 6 1' - 6 3' -", "G; 2' - 7 4 2' - 2' -", "Am; 1' - 5 1' - 7 5 -", "E7; 7# - 5 4 7# - 7# -"],
    D: ["F; 3' - - 1' - - 6 1'", "G; 2' - - 7 4' - 4' -", "Am; 5' - - 3' - - 1' 5", "E7; 7# 1' 7# 5 2' - 2' -"] },
  // 8 바람 부는 다리 = 바로크 오르간 토카타: 반 박이 모자란 7/8, 하프시코드가 쉬지 않고 구름
  8: { A: ['Am; 1 - 3 - 5 - 4', 'Am; 3 - 1 - 5, - .', 'Bb; 2b - 4 - 6 - 5', 'Bb; 4 - 4 - 2b - 6,', "Am; 1 - 3 - 5 - 1'", 'F; 6 - 5 - 3 - 1', 'E7; 2 - 4 - 5 - 7#', 'E7; 5 - 5 - 2 - 7#,'],
    B: ['Dm; 4 - 4 - 6 - 4', 'Dm; 1 - 4 - 1 - .', 'Am; 3 - 3 - 5 - 3', 'Am; 3 - 3 - 1 - 5,', 'Bb; 2b - 2b - 4 - 6', 'F#m7b5; 6# - 5 - 3 - 1', 'E7; 7# - 5 - 4 - 2', 'E7; 5 - 5 - 7# - 5'],
    C: ["Am; 1' - 1' - 5 - 3", "G; 2' - 7 - 5 - 4", "F; 1' - 6 - 3 - 5", 'E7; 7# - 7# - 5 - 2', "Am; 3' - 1' - 5 - 1'", "Bb; 2b' - 6 - 4 - 6", 'G#dim7; 7# - 4 - 2 - 4', "E7; 7# - 7# - 2' - 7#"],
    D: ["Am; 1'~7# 1'~2' 3' 2'~1' 5 1' 3'", "G; 2'~1' 7~1' 2' 1'~7 5 7 2'", "F; 1'~7 6~7 1' 7~6 3 6 1'", "E7; 7# 2' 4' 2'~1' 7# 5 -", "Dm; 4'~3' 4' 1' 6~5 4 6 1'", "Am; 3'~2' 3' 1' 5~4 3 5 1'", "Bb; 2b'~1' 6 4 6~5 4 2b 4", "E7; 7#~6 7# 2' 7# 5 - ."] },
  // 9 옛 상가 골목 = 매스 록: 폴리리듬. 한 마디 = 열두 칸(최소공배수). 낮은 기타는 늘 세 칸마다(한 마디 네 번), 높은 기타는 두 칸마다(3 대 2) 또는 네 칸마다(3 대 4). 두 리듬이 마디 첫 칸에서 만남
  9: { poly: true, end: 'Dm9 E7; 4 - 6 4 - 3 2 - 7#, 2 - 4', last: 'Am9', A: ["Fmaj7 Em7; 5 - 3 5 - 1' 7 - 5 2 - 4", 'Dm9 Am7; 6 - 4 6 - 3 5 - 3 1 - .', "Fmaj7 G6; 5 - 3 5 - 1' 2' - 7 5 - 4", 'Dm9 E7sus4; 6 - 4 3 - 1 2 - 4 5 - .'],
    B: ["Fmaj7 G6; 1' - 5 - 3 - 7 - 5 - 4 -", 'Am7 Cadd9; 5 - 3 - 1 - 3 - 5 - 7 -', "Dm9 Am7; 6 - 4 - 1' - 7 - 5 - 3 -", 'Fmaj7 Em7; 5 - 3 - 1 - 2 - 4 5 7 -'],
    C: ["Fmaj7 G6; 3' - - 1' - 5 2' - - 7 - 5", "Am7 Em7; 1' - - 5 - 3 7 - - 5 4~5 7", "Dm9 Am7; 4' - - 3' - 1' 3' - - 1' - 7", "Fmaj7 G6; 1' - - 6 - 5 7 - 2' 4' - 2'"],
    D: ["Fmaj7 G6; 5' - 3' 1' - 3' 4' - 2' 7 - 2'", "Am7 Cadd9; 5' - 3' 1' - 7 5' - 3' 4' - 3'", "Dm9 Fmaj7; 6' - 4' 3' - 1' 5' - 3' 1' - 6", "E7sus4 E7; 4' - 2' 1' - 2' 7# - 2' 5' 4'~2' 7#"] },
};
const CHQ = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], m69: [0, 3, 7, 9, 14], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], 9: [0, 4, 7, 10, 14], 13: [0, 4, 10, 14, 21], '7b9': [0, 4, 7, 10, 13], add9: [0, 4, 7, 14], '7sus4': [0, 5, 7, 10] };
const CHRX = new RegExp('^([A-G])([#b]?)(' + Object.keys(CHQ).filter(k => k).sort((a, b) => b.length - a.length).join('|') + ')?(?:/([A-G])(#?))?$');
const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 곡의 뼈대: 레벨의 form('A C* B' 꼴, * = 물 털기로 시작하는 후렴)을 마디로 폄. 노래와 채보가 같은 것을 씀
function layout(L) {
  const T = TUNES[L.st], bars = [], secs = []; let q = 0;
  const bar = (src, sec, i) => { const [c, m] = src.split(';'), tk = m.trim().split(/\s+/).map(x => x.split('~')), ch = c.trim().split(' '); bars.push({ q0: q, len: tk.length, sec, i, ch, mel: tk.map(x => x[0]), sub: tk.map(x => x[1]) }); q += tk.length; };
  L.form.split(' ').forEach((f, si) => { const s = { name: f[0], drop: f.includes('*'), q0: q, C: f[0] === 'C' || f[0] === 'D' }; secs.push(s); T[f[0]].forEach((b, i) => bar(b, si, i)); s.q1 = q; });
  secs.push({ name: 'E', q0: q, C: secs[secs.length - 1].C, end: true }); // 끝맺음 한 마디 → 마지막 화음
  bar(T.end || { 6: 'E7; 5 - 4 - 7#, -', 7: 'E7; 5 - 4 - 7#, - -' }[bars[0].len] || 'Dm E7; 4 - 1 - 2 - 7#, -', secs.length - 1, 0); secs[secs.length - 1].q1 = q;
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
  buf(n, midi) {
    const k = n + ':' + (midi || 0);
    if (n === 'key') return this.tone(k, 1.4, midi, [[1, .6, .55], [1.003, .16, .5], [2, .26, .32], [3, .1, .18], [4, .05, .1]], .005); // 먹먹한 피아노
    if (n === 'kick') return this.make(k, .3, (d, L, sr) => { let p = 0; for (let i = 0; i < L; i++) { const s = i / sr; p += 2 * Math.PI * (48 + 110 * Math.exp(-s * 38)) / sr; d[i] = Math.tanh(1.6 * Math.sin(p)) * Math.exp(-s * 13) + (s < .006 ? (Math.random() - .5) * .35 : 0); } });
    if (n === 'snare') return this.make(k, .24, (d, L, sr) => { let lp = 0; for (let i = 0; i < L; i++) { const s = i / sr, r = Math.random() * 2 - 1; lp += (r - lp) * .25; d[i] = (r - lp) * .5 * Math.exp(-s * 22) + .4 * Math.sin(2 * Math.PI * 190 * s) * Math.exp(-s * 34); } });
    if (n === 'rim') return this.make(k, .09, (d, L, sr) => { for (let i = 0; i < L; i++) { const s = i / sr; d[i] = (.6 * Math.sin(2 * Math.PI * 820 * s) + .4 * Math.sin(2 * Math.PI * 1730 * s)) * Math.exp(-s * 70) + (Math.random() - .5) * .3 * Math.exp(-s * 160); } });
    if (n === 'clap') return this.make(k, .26, (d, L, sr) => { let a = 0, lp = 0; for (let i = 0; i < L; i++) { const s = i / sr, r = Math.random() * 2 - 1; lp += (r - lp) * .55; const h = lp - a; a += (lp - a) * .12; let e = 0; for (const o of [0, .011, .021]) if (s >= o) e = Math.max(e, Math.exp(-(s - o) * (o === .021 ? 26 : 190))); d[i] = h * e * 1.1; } }); // 손뼉: 셋이 살짝 어긋나게 겹침
    if (n === 'hat' || n === 'open' || n === 'crash') return this.make(k, n === 'crash' ? 1.8 : n === 'open' ? .22 : .07, (d, L, sr) => { const q = n === 'crash' ? 2.6 : n === 'open' ? 15 : 60; let a = 0, b = 0; for (let i = 0; i < L; i++) { const r = Math.random() * 2 - 1, h = r - a; a = r; d[i] = (h - b * .4) * .4 * Math.exp(-i / sr * q); b = h; } });
  },
};

// ---------- 장르마다의 밴드 ----------
// use = 받아야 할 녹음, kit = 북, pk = [줄을 튕기는 소리, 크기, 밝기, 한 옥타브 아래를 겹치는 크기(없어도 됨)], mix = 악기마다의 크기(tools/render_songs.js STEMS로 재서 맞춤)
// play(c) = 한 칸의 연주, stab(c, v) = 다 같이 짧게 찌르기(두 번 딱딱·엇박·후렴 첫 박). c = { q, i 마디 안의 칸, n 마디 길이, V 화음, B 베이스, R5 다섯째, m 가락, m2 나뉜 뒤 음, len 가락 길이(칸), lv 두께 0~3, C 후렴, top 절의 첫 칸, last 절의 끝 한 박, hit 쳐야 할 칸 }
const under = (c, m, k) => { const o = []; for (let x = m - 3; x > m - 26 && o.length <= k; x--) if (c.ch.pcs.includes(((x - c.s.key) % 12 + 12) % 12)) o.push(x); return o[k]; }; // 가락 아래로 k번째 화음 음(화성 붙이기)
const cap = (m, hi) => { while (m > hi) m -= 12; return m; };
const at = (p, i) => p[i % p.length] !== '.';
// 재즈 화음: 뿌리음은 베이스에 맡기고 색깔 있는 음만
const shell = (c, lo = 55) => { const P = c.ch.pcs, r = P.filter((x, i) => i && !(P.length > 4 && x === (c.ch.root + 7) % 12)); return r.map(x => c.s.near(x, lo)).sort((a, z) => a - z); };
// 걷는 베이스: 뿌리 → 셋째 → 다섯째 → 다음 화음으로 반음 다가감
const walk = c => { const h = c.bar.ch.length > 1 ? c.n / 2 : c.n, j = c.i % h, s = c.s, r = s.near(c.ch.root, 33), nx = s.near(s.chordAt(c.q + 1).root, 33); if (j === h - 1) return nx + (c.bar.i % 2 ? 1 : -1); const t = c.ch.pcs.map(x => (x - c.ch.root + 12) % 12).sort((a, z) => a - z), P = [0, t[1], t[2], t[3] || 12, 12, t[3] || t[2], t[2], t[1]]; return r + P[j % 8]; };
const BAND = {
  1: { nm: '피아노 독주', use: ['vlapizz'], pk: ['vlapizz', .58, 1.4, .6], // 북 없이 왼손이 박자를 잡음. 줄은 비올라를 손가락으로 뜯는 소리(사용자: 줄에 어울리는 현악기로)
    play(c) { const { i, V, B, R5, lv, C } = c, P = (m, o, v, len, pan = 0) => c.add('piano', m, o, v, { len, pan }), H = [B, R5, V[0], V[1], V[2], V[1], V[0], R5];
      if (i === 0) { P(B, 0, C ? .34 : .27, 2.4, -.2); if (lv > 1) P(B - 12, 0, C ? .28 : .16, 2.4, -.2); } else if (i === 4) P(lv > 1 ? B : R5, 0, .2, 1.6, -.2);
      if (lv === 0) { if (i % 4 === 2) V.slice(0, 3).forEach(m => P(m, 0, .085, 1.2, -.1)); }
      else { if (i) P(H[i % 8], 0, C ? .12 : .1, 1.1, -.15); if (C) P([V[1], V[2], V[0] + 12, V[2], V[0] + 12, V[2], V[1], V[2]][i % 8], .25, .085, .9, -.05); }
      if (c.last && c.nextC) P(c.s.voice(c.ch, 60)[i % 3] + 12, .25, .1, .8, .2);
      if (c.m) { const v = (C ? .3 : .27) * (c.hit ? .7 : 1); P(c.m, 0, v, Math.max(1, c.len / 2), .1); if (C) { P(c.m - 12, 0, v * .6, c.len / 2, .05); if (c.len > 1) P(under(c, c.m, 0), 0, v * .35, c.len / 2, .05); } } },
    stab(c, v) { [c.B, ...c.V].forEach(m => c.add('piano', m, 0, .15 * v, { len: .5, pan: -.1 })); },
    fin(c) { const U = c.s.voice(c.ch, 60); [c.B - 12, c.B, c.V[1], c.V[2], U[0] + 12, U[1] + 12, U[0] + 24].forEach((m, i) => c.add('piano', m, i * .13, .24 - i * .015, { len: 5, pan: i * .06 - .2 })); } },
  2: { nm: '현악 왈츠', use: ['harp', 'pizz', 'celpizz', 'violin', 'strings', 'vlens', 'timp'], mix: { violin: 1.25, celpizz: 1.2, timp: 1.4 }, pk: ['harp', .5, 1.4],
    play(c) { const { i, V, B, lv, C } = c, H = [V[0], V[1], V[2], V[0] + 12, V[2], V[1]];
      if (i === 0) { c.add('celpizz', B, 0, C ? .42 : .34, { pan: -.25 }); if (lv > 1) c.add('celpizz', B + 12, 0, .16, { pan: -.25 }); if (C) c.add('timp', B, 0, .22, { pan: .2 }); }
      if ((i === 2 || i === 4) && lv) V.slice(0, 3).forEach((m, k) => c.add('pizz', m + (m < 55 ? 12 : 0), k * .006, C ? .13 : .11, { pan: .3 - k * .1 }));
      if (i === 2 && !lv) c.add('harp', V[1], 0, .1); if (lv) c.add('harp', H[i], 0, C ? .12 : .09, { pan: -.35 }); if (C) c.add('harp', H[(i + 2) % 6] + 12, .25, .08, { pan: -.3 });
      if (i === 0 && lv > 1) V.forEach((m, k) => c.add('strings', m, 0, C ? .055 : .035, { len: c.n / 2, pan: k * .3 - .3 }));
      if (c.top && C) [...Array(9)].forEach((_, k) => c.add('harp', V[k % 3] + 12 * (k / 3 | 0), k * .055, .07 + k * .008, { pan: k * .08 - .3 })); // 하프를 주르륵
      if (c.m) { const v = c.hit ? .7 : 1; if (lv < 1 || c.sec.name === 'A') c.add(lv > 1 ? 'violin' : 'harp', c.m, 0, (lv > 1 ? .2 : .28) * v, { len: c.len / 2, pan: .15 }); else c.add('violin', c.m, 0, (C ? .24 : .21) * v, { len: c.len / 2, pan: .15 });
        if (C) { c.add('vlens', cap(c.m, 84), 0, .16 * v, { len: c.len / 2, pan: -.1 }); if (c.len > 1) c.add('vlens', under(c, cap(c.m, 84), 1), 0, .1, { len: c.len / 2, pan: -.25 }); } } },
    stab(c, v) { c.V.forEach((m, k) => c.add('pizz', m + 12, k * .008, .12 * v)); c.add('celpizz', c.B, 0, .3 * v); },
    fin(c) { [c.B, ...c.V].forEach((m, k) => c.add('strings', m, 0, .06, { len: 3.4, pan: k * .2 - .3 })); c.add('timp', c.B, 0, .3); c.add('celpizz', c.B, 0, .4); [...Array(12)].forEach((_, k) => c.add('harp', c.V[k % 3] + 12 * (k / 3 | 0), .1 + k * .1, .16 - k * .007, { pan: k * .06 - .3 })); } },
  3: { nm: '스윙 빅밴드', kit: 'jz', use: ['bass', 'banjo', 'trumpet', 'bone', 'sax', 'clar', 'jz'], mix: { bass: .8, trumpet: 1.5, bone: 1.5, sax: 1.25, piano: 1.6, d: 1.15 }, pk: ['banjo', .5, 1.2],
    play(c) { const { q, i, lv, C, d } = c, sw = .333, even = !(q & 1);
      if (lv || i % 4 === 0) c.add('bass', walk(c), 0, C ? .5 : .44, { len: .46 }); if (lv > 1 && i % 8 === 7) c.add('bass', walk(c) - 2, sw, .2);
      d(lv ? 'ride' : 'foot', 0, even ? .3 : .38); if (!even) { d('foot', 0, .32); if (lv) d('ride', sw, .22); } if (lv) d('kick', 0, C ? (even ? .5 : .2) : .16); // 딩, 딩가딩
      if (lv && !even) d('brush', 0, C ? .5 : .28); if (C && i % 8 === 7) d('snare', sw, .3); if (lv === 2 && i === 5) d('rim', sw, .24);
      if (lv) shell(c).slice(0, 3).forEach((m, k) => c.add('banjo', m, k * .006, (even ? .05 : .085), { len: .16, pan: -.45, cut: 3800 })); // 한 박마다 자그락
      if (lv && (i === 1 || (C && i === 6))) shell(c, 58).forEach(m => c.add('piano', m, sw, .07, { len: .22, pan: .4 }));
      if (lv > 1 && !C && i % 4 === 0) shell(c, 50).slice(0, 3).forEach((m, k) => c.add('bone', m, 0, .06, { len: 1.8, pan: k * .15 + .1 }));
      const say = (m, o, l) => { const v = c.hit && !o ? .7 : 1, nm = c.sec.name;
        if (nm === 'C') { const t = cap(m, 84); c.add('trumpet', t, o, .23 * v, { len: l, pan: .1 }); c.add('trumpet', under(c, t, 0), o, .12 * v, { len: l, pan: .25 }); c.add('sax', cap(under(c, t, 1), 78), o, .14 * v, { len: l, pan: -.2 }); c.add('bone', cap(under(c, t, 2), 66), o, .14 * v, { len: l, pan: -.35 }); }
        else if (nm === 'D') { c.add('clar', cap(m, 91), o, .28 * v, { len: l, pan: .1 }); c.add('sax', cap(m - 12, 78), o, .13 * v, { len: l, pan: -.2 }); }
        else if (nm === 'B') c.add('sax', cap(m, 78), o, .27 * v, { len: l * 1.05, pan: -.1 }); else { c.add('clar', m, o, .25 * v, { len: l, pan: .12 }); if (lv > 1) c.add('trumpet', cap(m, 82) - 0, o, .1 * v, { len: l, pan: .3 }); } };
      if (c.m) say(c.m, 0, c.m2 ? .27 : Math.min(c.len / 2, 1.4) * .86); if (c.m2) say(c.m2, sw, .15 + Math.min(2, c.len2) * .4);
      if (c.last) d('snare', sw, .2 + .14 * (q & 1)); },
    stab(c, v) { const U = shell(c, 62), l = .17; c.add('trumpet', U[U.length - 1], 0, .17 * v, { len: l, pan: .2 }); c.add('trumpet', U[1], 0, .12 * v, { len: l, pan: .3 }); U.slice(0, 2).forEach(m => c.add('bone', cap(m - 12, 66), 0, .13 * v, { len: l, pan: -.3 })); c.add('sax', cap(U[0], 76), 0, .13 * v, { len: l, pan: -.1 }); c.add('bass', c.B, 0, .4 * v); c.d('kick', 0, .5 * v); c.d('snare', 0, .4 * v); } },
  4: { nm: '탱고', use: ['accord', 'violin', 'bass', 'celpizz', 'pizz', 'strings'], mix: { accord: 1.5, violin: 1.25, piano: .85, d: 1.2 }, pk: ['pizz', .55, 1.4],
    play(c) { const { i, V, B, R5, lv, C } = c, acc = i === 0 || i === 3 || i === 6; // 셋·셋·둘
      if (lv ? acc : i === 0 || i === 6) { const b = i === 3 ? R5 : B; c.add('bass', b, 0, C ? .5 : .42, { len: i === 6 ? .45 : .7 }); c.add('piano', b, 0, C ? .22 : .15, { len: .5, pan: -.3 }); if (lv > 1) c.add('piano', b - 12, 0, .14, { len: .5, pan: -.3 }); }
      if (lv && acc) V.forEach((m, k) => { c.add('accord', m, 0, (C ? .1 : .075) * (i ? 1 : 1.2), { len: .19, pan: -.3 }); if (lv > 1) c.add('piano', m + 12, 0, .055, { len: .25, pan: .3 }); });
      if (lv > 1 && (i === 2 || i === 5)) c.add('celpizz', cap(V[1], 62), 0, .14, { pan: .3 }); if (C && i & 1) c.add('pizz', V[(i >> 1) % 3] + 12, 0, .09, { pan: -.4 });
      if (C && i === 0) V.forEach((m, k) => c.add('strings', m, 0, .05, { len: c.n / 2 / c.bar.ch.length, pan: k * .3 - .3 }));
      c.d('kick', 0, acc && lv ? .34 : 0); if (lv) c.d('rim', 0, i === 3 || i === 6 ? .2 : i & 1 ? .05 : .09); if (C && i === 4) c.d('snare', 0, .16); // 활로 북을 긁듯 마른 소리만
      const say = (m, o, l) => { const v = c.hit && !o ? .7 : 1; if (C) { c.add('violin', m, o, .25 * v, { len: l, pan: .15 }); c.add('accord', cap(m - 12, 80), o, .15 * v, { len: l, pan: -.15 }); if (l > .6) c.add('violin', under(c, m, 0), o, .09, { len: l, pan: .35 }); } else if (c.sec.name === 'B') c.add('violin', m, o, .24 * v, { len: l, pan: .1 }); else c.add('accord', m, o, .25 * v, { len: l * .92, pan: .05 }); };
      if (c.m) say(c.m, 0, c.m2 ? .22 : c.len / 2); if (c.m2) say(c.m2, .25, .24);
      if (c.last && c.nextC) for (const o of [0, .25]) c.add('piano', c.s.voice(c.ch, 60)[(i * 2 + o * 4) % 3] + 12, o, .1, { len: .3 }); },
    stab(c, v) { c.V.forEach(m => { c.add('accord', m, 0, .12 * v, { len: .16, pan: -.2 }); c.add('piano', m + 12, 0, .1 * v, { len: .2, pan: .2 }); }); c.add('piano', c.B, 0, .24 * v, { len: .3 }); c.add('bass', c.B, 0, .45 * v, { len: .3 }); c.d('kick', 0, .5 * v); c.d('rim', 0, .28 * v); },
    fin(c) { [[c.R5, 0], [c.B, .5]].forEach(([b, o], k) => { c.add('bass', b, o, .5); c.add('piano', b, o, .26, { len: .4 }); c.V.forEach(m => { c.add('accord', m, o, .13, { len: .2 }); c.add('piano', m + 12, o, .12, { len: .3 }); }); c.add('violin', c.V[k ? 0 : 2] + 12, o, .2, { len: .2 }); }); } }, // 탱고의 끝: 짠, 짠
  5: { nm: '발칸 브라스', kit: 'mc', use: ['tuba', 'bone', 'trumpet', 'clar', 'accord', 'zither', 'mc'], mix: { tuba: .75, trumpet: 1.45, bone: 2.2, clar: 1.3, d: 1.5 }, pk: ['zither', .55, 2.2],
    play(c) { const { q, i, n, V, B, R5, lv, C } = c, W = n === 8 ? ['x.o.x.o.', 'x..x..x.'] : ['x..o..', 'x..x..'], w = W[C ? 1 : 0][i];
      const down = n === 8 ? i % 4 === 0 : i === 0 || i === 3; if (down || (C && w === 'x')) c.add('tuba', i ? R5 - (R5 > 50 ? 12 : 0) : B, 0, C ? .6 : .5, { len: .4 });
      if (lv && (i & 1) === (n === 8 || i < 3 ? 1 : 0) && i) V.slice(0, 3).forEach((m, k) => c.add(k ? 'accord' : 'bone', k ? m : cap(m, 64), 0, C ? .085 : .07, { len: .13, pan: k * .25 - .35 })); // 쿵 '짝'
      c.d('kick', 0, down ? (lv ? .55 : .4) : C && w === 'x' ? .4 : 0); if (lv) { c.d('snare', 0, down ? .12 : i & 1 ? .22 : .14); if (C || lv > 1) c.d('snare', .25, C ? .12 : .07); c.d('tamb', 0, i & 1 ? .22 : .1); if (n === 8 ? i === 4 : i === 3) c.d('rim', 0, C ? .34 : .2); }
      if (c.top && C) c.d('clash', 0, .3); if (c.last) for (const o of [.125, .25, .375]) c.d('snare', o, .14 + .1 * (q & 1));
      const say = (m, o, l) => { const v = c.hit && !o ? .7 : 1; if (C) { const t = cap(m, 84); c.add('trumpet', t, o, .23 * v, { len: l * .9, pan: .1 }); c.add('trumpet', under(c, t, 0), o, .13 * v, { len: l * .9, pan: .3 }); c.add('clar', cap(m, 89), o, .13 * v, { len: l, pan: -.25 }); c.add('bone', cap(m - 24, 64), o, .1 * v, { len: l, pan: -.35 }); }
        else if (c.sec.name === 'B') { c.add('clar', m, o, .27 * v, { len: l, pan: -.1 }); if (l > .6) c.add('accord', under(c, m, 0), o, .1, { len: l, pan: .25 }); } else { c.add(lv > 1 ? 'trumpet' : 'accord', cap(m, 84), o, .24 * v, { len: l * .9, pan: .1 }); if (lv) c.add('clar', m, o, .12 * v, { len: l, pan: -.2 }); } };
      if (c.m) say(c.m, 0, c.m2 ? .22 : c.len / 2); if (c.m2) say(c.m2, .25, .22); },
    stab(c, v) { c.V.slice(0, 3).forEach((m, k) => { c.add('trumpet', m + 12, 0, .12 * v, { len: .16, pan: k * .2 - .1 }); c.add('bone', cap(m, 64), 0, .12 * v, { len: .16, pan: -.3 }); }); c.add('tuba', c.B, 0, .55 * v); c.d('kick', 0, .6 * v); c.d('rim', 0, .35 * v); } },
  6: { nm: '쿨 재즈', kit: 'jz', use: ['bass', 'sax', 'mute', 'vib', 'egclean', 'jz'], mix: { bass: 1.1, sax: 1.25, mute: 1.4, d: 1.3 }, pk: ['egclean', .5, .42], // 어둡게 깎은 전자기타 = 재즈 기타
    play(c) { const { q, i, lv, C } = c, X = shell(c, 53);
      if (C) { if (!(i & 1)) { const s = c.s, j = i / 2, t = c.ch.pcs.map(x => (x - c.ch.root + 12) % 12).sort((a, z) => a - z), r = s.near(c.ch.root, 33); c.add('bass', i === 8 ? s.near(s.chordAt(q + 2).root, 33) - 1 : r + [0, t[1], t[2], 12, 0][c.bar.ch.length > 1 ? j % 3 : j], 0, .52, { len: .95 }); } }
      else if (i === 0 || i === 6 || (lv && (i === 3 || i === 8))) c.add('bass', { 0: c.B, 3: c.R5, 6: c.B + 12, 8: c.R5 }[i], 0, i ? .4 : .5, { len: i === 0 ? 1.4 : .9 });
      if (i === 0 || i === 3 || i === 6) { const v = i === 3 ? .085 : .07; if (lv || i !== 3) X.forEach((m, k) => c.add('piano', m, k * .008, v * (C ? 1.15 : 1), { len: i === 3 ? 1.2 : .35, pan: .3 })); } // 쿵 · 짠 · 쿵
      if (!(i & 1)) { c.d('ride', 0, i % 4 === 2 ? .38 : .28); if (i === 2 || i === 6) c.d('foot', 0, .3); } else if (i === 3 || i === 7) c.d('ride', 0, .2);
      if (i === 0) c.d('stir', 0, .22); if (lv && (i === 2 || i === 6 || i === 8)) c.d('brush', 0, i === 8 ? .24 : .34); if (lv > 1 && (i === 5 || i === 9)) c.d(C ? 'snare' : 'brush', 0, .16); if (lv && i === 0) c.d('kick', 0, .3); if (C && i === 6) c.d('kick', 0, .3);
      if (c.top && C) c.d('crash', 0, .13);
      if (c.m) { const v = c.hit ? .7 : 1, l = c.len / 2, N = c.sec.name, m = c.m;
        if (N === 'A') c.add(lv > 1 ? 'mute' : 'vib', cap(m, 84), 0, (lv > 1 ? .2 : .26) * v, { len: l, pan: .1 }); else if (N === 'B') c.add('sax', cap(m, 80), 0, .27 * v, { len: l * 1.04, pan: -.1 });
        else if (N === 'C') { c.add('sax', cap(m - 12, 80), 0, .27 * v, { len: l * 1.02, pan: -.12 }); c.add('mute', cap(m, 84), 0, .15 * v, { len: l, pan: .2 }); }
        else { c.add('piano', m, 0, .27 * v, { len: l, pan: .1 }); c.add('vib', m, 0, .12 * v, { pan: -.2 }); if (l > .6) c.add('piano', under(c, m, 1), 0, .1, { len: l }); } } },
    stab(c, v) { shell(c, 53).forEach(m => c.add('piano', m, 0, .11 * v, { len: .2, pan: .2 })); c.add('bass', c.B, 0, .45 * v, { len: .3 }); c.d('kick', 0, .4 * v); c.d('snare', 0, .34 * v); c.d('foot', 0, .3 * v); } },
  7: { nm: '하드 록', kit: 'rk', use: ['egdist', 'pbass', 'rk'], vol: .88, mix: { egdist: 2.1, pbass: .7, d: 1.35 }, pk: ['egdist', .36, 1.2],
    power(c, v, l, cut) { const r = c.s.near(c.ch.bass, 40); for (const [m, w] of [[r, 1], [r + 7, .8], [r + 12, .5]]) { c.add('egdist', m, 0, v * w, { len: l, pan: -.7, cut }); c.add('egdist', m, .018, v * w, { len: l, pan: .7, cut: cut && cut * 1.25 }); } }, // 왼쪽·오른쪽에서 두 번 친 것처럼
    play(c) { const { q, i, n, lv, C } = c, r = c.s.near(c.ch.bass, 28);
      const hitp = C ? 'x..x..x.' : 'x..x..x.'; if (lv || i % 2 === 0) c.add('pbass', r, 0, C ? .5 : .42, { len: .42 });
      if (at(hitp, i)) this.power(c, C ? .085 : .07, C ? (i === 6 ? .9 : 1.4) : .3, C ? 0 : 2600); else if (!C && lv) { c.add('egdist', c.s.near(c.ch.bass, 40), 0, .09, { len: .1, pan: -.6, cut: 1100 }); c.add('egdist', c.s.near(c.ch.bass, 40), .25, .06, { len: .08, pan: .6, cut: 1000 }); } // 손바닥으로 막은 '줄줄'
      c.d('kick', 0, (C ? 'x.x..x..' : 'x..x..x.')[i] === 'x' ? .62 : 0); if (C && i === 5) c.d('kick', .25, .4); if (i % 4 === 2 && lv) c.d('snare', 0, C ? .62 : .5);
      if (C) { if (!(i & 1)) c.d('open', 0, .26); } else c.d('hat', 0, i & 1 ? .22 : .34); if (c.top) c.d('crash', 0, C ? .34 : .2); if (C && i === 0 && c.bar.i === 2) c.d('crash', 0, .2);
      if (c.last) { const t = q & 1; c.d(t ? 'tomlo' : 'tom', 0, .5); c.d(t ? 'tomlo' : 'tom', .25, .42); }
      if (c.m) { const v = c.hit ? .75 : 1, l = c.len / 2, m = cap(c.m - 12, 76); if (C) { c.add('egdist', m + (c.sec.name === 'D' ? 0 : 12), 0, .17 * v, { len: l, pan: .1 }); if (c.sec.name === 'D') c.add('egdist', under(c, m, 0) + 12, 0, .12 * v, { len: l, pan: -.15 }); } else c.add('egdist', m, 0, (lv > 1 ? .16 : .14) * v, { len: l * .9, pan: .05, cut: 5200 }); } },
    stab(c, v) { this.power(c, .1 * v, .2, 0); c.add('pbass', c.s.near(c.ch.bass, 28), 0, .5 * v, { len: .25 }); c.d('kick', 0, .65 * v); c.d('snare', 0, .6 * v); c.d('open', 0, .2 * v); },
    fin(c) { this.power(c, .12, 3.4, 0); c.add('pbass', c.s.near(c.ch.bass, 28), 0, .6, { len: 3 }); c.d('kick', 0, .7); c.d('snare', 0, .5); c.d('crash', 0, .4); [0, 7, 12].forEach((x, k) => c.add('egdist', c.s.near(c.ch.root, 64) + x, .05, .08, { len: 3, pan: k * .3 - .3 })); } },
  8: { nm: '바로크 오르간', use: ['harpsi', 'fullorg', 'pedal', 'celspic', 'timp'], vol: .92, mix: { fullorg: 1.45, pedal: .85, timp: .75 }, pk: ['harpsi', .5, 1.6],
    play(c) { const { i, n, V, B, lv, C } = c, H = [V[0], V[1], V[2], V[0] + 12, V[1] + 12, V[0] + 12, V[2]];
      if (i === 0 || i === 4 || (C && i === 2)) { c.add('pedal', cap(i === 4 ? c.R5 : B, 48) - (lv > 1 && B > 40 ? 12 : 0), 0, C ? .5 : lv ? .38 : .28, { len: i === 0 ? (C ? .9 : 1.9) : 1.3 }); if (lv) c.add('celspic', B, 0, .22, { pan: -.25 }); } else if (lv > 1) c.add('celspic', V[i % 3] - 12, 0, .11, { pan: -.25 });
      c.add('harpsi', H[i % 7], 0, lv ? .12 : .1, { pan: -.3 }); if (lv) c.add('harpsi', H[(i * 2 + 1) % 7] + (C ? 12 : 0), .25, .085, { pan: .3 }); // 쉬지 않고 구르는 열여섯 분음표
      if (i === 0 && lv > 1) V.forEach((m, k) => c.add('fullorg', m, 0, C ? .075 : .045, { len: n / 2, pan: k * .25 - .25 }));
      if (i === 0 && lv) c.add('timp', B, 0, C ? .42 : .24, { pan: .15 }); if (C && i === 4) c.add('timp', c.R5, 0, .3, { pan: .15 }); if (C && i === 6) { c.add('timp', B, 0, .2); c.add('timp', B, .25, .26); }
      if (c.top && C) c.d('crash', 0, .16);
      const say = (m, o, l) => { const v = c.hit && !o ? .75 : 1; if (C) { c.add('fullorg', cap(m, 84), o, .22 * v, { len: l * .94, pan: .1 }); c.add('fullorg', cap(m, 84) - 12, o, .12 * v, { len: l * .94, pan: -.1 }); } else if (lv > 1 || c.sec.name === 'B') c.add('fullorg', m, o, .2 * v, { len: l * .9, pan: .1 }); else { c.add('harpsi', m, o, .25 * v, { pan: .1 }); c.add('harpsi', m + 12, o, .1 * v, { pan: .15 }); } };
      if (c.m) say(c.m, 0, c.m2 ? .23 : c.len / 2); if (c.m2) say(c.m2, .25, .24); },
    stab(c, v) { c.V.forEach((m, k) => { c.add('fullorg', m + 12, 0, .1 * v, { len: .2, pan: k * .2 - .2 }); c.add('harpsi', m, k * .008, .14 * v); }); c.add('pedal', cap(c.B, 48), 0, .45 * v, { len: .25 }); c.add('timp', c.B, 0, .4 * v); c.add('celspic', c.B, 0, .25 * v); },
    fin(c) { [c.B - 12, c.B].forEach(m => c.add('pedal', m, 0, .42, { len: 2.1 })); [...c.V, c.V[0] + 12, c.V[1] + 12, c.V[2] + 12].forEach((m, k) => { c.add('fullorg', m, 0, .11, { len: 2.1, pan: k * .12 - .3 }); c.add('harpsi', m, k * .05, .14); }); c.add('timp', c.B, 0, .5); for (let k = 0; k < 14; k++) c.add('timp', c.B, .2 + k * .1, .1 + k * .008); } },
  9: { nm: '매스 록', kit: 'jz', use: ['egclean', 'ebass', 'jz'], mix: { egclean: 1.15, ebass: .85, d: 1.8 }, pk: ['egclean', .5, 1.5], // 깨끗한 전자기타 두 대가 서로 다른 박으로 맞물림
    play(c) { const { q, i, lv, C, s } = c, per = s.perOf(c.bar), a = i % per === 0, b = i % 3 === 0, X = [...s.voice(c.ch, 57)], N = X.length, r = s.near(c.ch.bass, 31);
      // 손가락으로 두드리는 기타: 다섯 음짜리 무늬가 열두 칸 위에서 계속 어긋남. 처음부터 쉬지 않고 달림
      for (const [o, z] of [[0, 0], [.25, 1]]) { const k = (q * 2 + z) % 5, m = [X[0], X[N - 1], X[1] + 12, X[2], X[0] + 12][k]; c.add('egclean', m, o, (C ? .075 : .07) * (k ? 1 : 1.35), { len: .4, pan: o ? .15 : -.15, cut: 7000 }); }
      if (b) c.add('egclean', s.polyTone(q, 'b'), 0, c.hit ? .15 : .24, { len: 1.3, pan: -.5 }); if (a) c.add('egclean', s.polyTone(q, 'a'), 0, c.hit && !b ? .12 : .21, { len: .9, pan: .5 });
      if (C && (i === 0 || i === 6)) X.forEach((m, k) => c.add('egclean', m, k * .014, .09, { len: 2.2, pan: k * .25 - .4 }));
      // 베이스: 조용할 땐 세 칸마다, 두꺼워지면 셋씩 묶어 앞의 둘을 치며 달림
      if (b) c.add('ebass', i % 6 ? r + 12 : r, 0, i % 6 ? .42 : .55, { len: lv > 1 ? .45 : 1.2 }); else if (lv > 1 && i % 3 === 1) c.add('ebass', r, 0, .36, { len: .4 }); else if (C && i % 6 === 5) c.add('ebass', r + 7, .25, .3, { len: .22 });
      // 북: 기타 둘이 어긋나는 동안 작은북은 두 칸 박자의 뒷박을 곧게 지켜서 빠르기가 또렷함
      if (b && i !== 6) c.d('kick', 0, i ? .42 : .6); if (lv && (i === 4 || i === 8)) c.d('kick', 0, .36); if (C && i === 11) c.d('kick', .25, .34);
      if (i % 4 === 2) c.d(lv ? 'snare' : 'rim', 0, C ? .56 : lv ? .44 : .3); if (lv > 1 && i % 4 === 1) c.d('snare', .25, .1);
      if (a && C) c.d('ride', 0, .3); c.d(C && i % 6 === 5 ? 'open' : 'hat', 0, i & 1 ? .22 : .34); c.d('hat', .25, lv > 1 ? .2 : .12); if (c.top) c.d('crash', 0, C ? .3 : .16);
      if (c.last) { c.d('tom', 0, .4); c.d('snare', .25, .3); }
      const v = c.hit ? .75 : 1, lead = (m, o, len) => { c.add('egclean', m - 12, o, (C ? .24 : .17) * v, { len: len / 2, pan: .05 }); if (C) c.add('egclean', m - 24, o + .01, .1, { len: len / 2, pan: -.05 }); };
      if (c.m) lead(c.m, 0, c.m2 ? .5 : c.len); if (c.m2) lead(c.m2, .25, c.len2); },
    stab(c, v) { c.s.voice(c.ch, 57).forEach((m, k) => c.add('egclean', m, k * .008, .15 * v, { len: .3, pan: k * .3 - .4 })); c.add('ebass', c.s.near(c.ch.bass, 31), 0, .55 * v, { len: .3 }); c.d('kick', 0, .6 * v); c.d('snare', 0, .5 * v); } },
};
// 길게 끄는 악기: 적힌 길이만큼 소리를 내고 멈춤. 멈췄다 이어질 때 남은 만큼 다시 이어 냄
const HOLD = new Set(['violin', 'strings', 'vlens', 'sax', 'trumpet', 'mute', 'bone', 'clar', 'accord', 'fullorg', 'pedal', 'egdist', 'tuba']);

const SONG = {
  on: false, t0: 0, bpm: 80, next: 0, timer: 0, key: 62,
  start(cfg, t0) { // cfg: { bpm, L(레벨), hits·pair·drops(칸 번호 q) }
    Object.assign(this, cfg); this.t0 = t0; this.hold = false; this.stopAt = null; this.next = -8; this.on = true; this.compose();
    clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 25); this.pump();
  },
  stop() { this.on = false; clearInterval(this.timer); AU.pk = null; },
  spb() { return 60 / this.bpm; },
  vs() { return Math.min(this.spb(), 120 / (G.bpm || this.bpm)); }, // 소리 하나하나의 길이를 정하는 한 박(슬로우 모션에서도 끝없이 늘어지지 않게)
  at(q) { return this.t0 + SONG.beatOf(q, this.sw) * this.spb(); },
  // 칸 번호 ↔ 박자. 절뚝이는 곡(swing)은 반 박이 조금 뒤로 밀림. 채보도 이걸 써서 노래와 딱 맞음
  beatOf(q, sw = .5) { return Math.floor(q / 2) + (q & 1 ? sw : 0); },
  stepOf(b) { return Math.floor(b + .001) * 2 + (b - Math.floor(b + .001) > .3 ? 1 : 0); },
  beatNowAt(t) { return (t - this.t0) / this.spb(); },
  back() { // 멈췄다 이어짐: 예약만 되고 못 울린 소리부터 다시 예약하고, 한창 울리던 긴 소리(우는 현·관악기·오르간·차오르는 심벌)는 남은 길이만큼 다시 이어 냄
    this.hold = false; if (!this.on || !AU.ctx) return; const t = AU.now(), b = this.beatNowAt(t), s = this.vs(), end = this.stopAt == null ? 1e9 : this.stepOf(this.stopAt);
    let q = Math.min(this.next, end); while (q > -8 && q - 1 < end && this.at(q - 1) >= t - .02) q--; this.next = q;
    for (let p = Math.max(0, q - 16); p < q; p++) for (const e of this.events(p)) {
      const swell = e.n === 'riser' && e.k === 10, left = this.beatOf(p, this.sw) + e.o + (swell ? 4 : e.len || 0) - b; if (left < .3) continue;
      if (swell) { if (SND.on.drum) SND.swell(t, left * s, .5, AU.music); } else if (HOLD.has(e.n)) this.play({ ...e, len: left }, t, s);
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
    const ahead = AU.now() + 0.18, stop = this.stopAt == null ? 1e9 : this.stepOf(this.stopAt); // stopAt: 이 박부터는 신호가 있을 때까지 안 울림(물 털기 첫 연습)
    while (this.at(this.next) < ahead && this.next < stop) {
      const t = this.at(this.next);
      if (t >= AU.now() - 0.02) this.beat(this.next, t);
      if (this.next++ > this.fin + 12) { this.stop(); break; }
    }
  },

  // ---------- 곡 펴기 ----------
  compose() {
    const T = this.T = TUNES[this.L.st]; this.vox = null; if (T.poly) this.vox = new Map(buildChart(this.L).notes.map(n => [n.q, n.vo])); this.stage = this.L.st; Object.assign(this, layout(this.L)); this.sw = T.swing || .5; AU.pk = BAND[this.stage].pk;
    this.key = this.L.stage.key; this.tonic = this.key > 63 ? this.key : this.key + 12; this.hits = this.hits || new Set; this.pair = this.pair || new Set; this.drops = this.drops || [];
    this.map = []; for (const b of this.bars) { b.pc = b.ch.map(c => this.parse(c)); for (let i = 0; i < b.len; i++) this.map.push(b); }
  },
  parse(s) { const m = s.match(CHRX), pc = (n, a) => (PCN[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) - 9 + 12) % 12, r = pc(m[1], m[2]);
    return { root: r, bass: m[4] ? pc(m[4], m[5]) : r, pcs: CHQ[m[3] || ''].map(x => (r + x) % 12) }; },
  barAt(q) { return this.map[Math.max(0, Math.min(this.fin - 1, q))]; },
  chordAt(q) { if (q >= this.fin) return this.parse(this.L.pic && !this.T.last ? 'A' : this.T.last || 'Am'); const b = this.barAt(q), i = Math.max(0, q) - b.q0; return b.pc[b.pc.length > 1 && i >= b.len / 2 ? 1 : 0]; },
  deg(tok) { return this.tonic + [0, 2, 3, 5, 7, 8, 10][+tok[0] - 1] + (tok.includes('#') ? 1 : 0) - (tok.includes('b') ? 1 : 0) + (tok.includes("'") ? 12 : 0) - (tok.includes(',') ? 12 : 0); },
  near(pc, lo) { return lo + ((this.key + pc - lo) % 12 + 12) % 12; }, // lo부터 한 옥타브 안에서 그 음
  voice(ch, lo) { return ch.pcs.map(p => this.near(p, lo)).sort((a, z) => a - z); },

  // ---------- 편곡: 칸 q에 울릴 소리들 {n 악기('d' = 북), m 음(북은 이름), o 칸 안의 자리(박), v 크기, len 길이(박), pan} ----------
  events(q) {
    const E = [], T = this.T, W = BAND[this.stage], pk = W.pk[0], ch = this.chordAt(q);
    const add = (n, m, o, v, x) => E.push({ n, m, o, v, ...x }), d = (n, o, v, x) => { if (v > 0) add('d', n, o, v, x); };
    const c = { s: this, q, i: 0, ch, V: this.voice(ch, 54), B: this.near(ch.bass, 36), R5: this.near((ch.root + 7) % 12, 40), add, d };
    if (q >= this.fin) { // 마지막 화음
      if (q > this.fin) return E; if (W.fin) W.fin(c); else { W.stab(c, 1.1); d('crash', 0, .2); const U = this.voice(ch, 60); [c.B, ...c.V, U[1] + 12, U[2] + 12].forEach((m, i) => add(pk, m, .06 + i * .07, .14, { len: 4, pan: i * .12 - .3 })); } return E;
    }
    const bar = this.barAt(q), i = q - bar.q0, sec = this.secs[bar.sec], C = sec.C, first = bar.sec === 0, D = this.drops, next = this.secs[bar.sec + 1];
    const nd = D.find(x => x > q), k = nd === undefined ? 99 : nd - q, build = k <= 16, x = build ? (16 - k) / 16 : 0, onDrop = D.includes(q), hit = this.hits.has(q);
    Object.assign(c, { i, n: bar.len, bar, sec, C, hit, lv: C ? 3 : first ? (bar.i < T.A.length / 2 ? 0 : 1) : 2, top: q === sec.q0 && !sec.end, last: q >= sec.q1 - 2 && !sec.end, nextC: next && next.C }); // lv = 편곡 두께
    if (k <= 2) { // 숨 멎는 한 박: 울림만 남고, 후렴 첫 음으로 올라가는 짧은 두 음이 손을 놓을 자리로 이끎
      const w = this.deg(this.barAt(nd).mel[0]); if (k === 1) { add(pk, w - 3, 0, .14, { len: .25 }); add(pk, w - 1, .25, .18, { len: .25 }); } return E;
    }
    const tk = bar.mel[i], t2 = bar.sub[i], on = z => z && z !== '-' && z !== '.', run = p => { let n = 1; while (p + n < bar.len && bar.mel[p + n] === '-') n++; return k < n + 3 ? Math.max(1, k - 2) : n; };
    c.len = run(i); c.m = on(tk) ? this.deg(tk) : 0; c.m2 = on(t2) ? this.deg(t2) : 0; c.len2 = c.len - .5;
    // 딱딱: 두 박은 북과 반주를 다 멈추고 모두가 같이 짧게 두 번. 이어지는 박은 노래가 받아침
    const tw = this.pair.has(q) ? 1 : this.pair.has(q - 2) ? 2 : 0;
    if (tw && !build) { W.stab(c, tw === 2 ? 1.3 : 1.12); SND.on.drum && E.push({ n: 'd', m: 'clap', o: 0, v: .4 }); const m = this.melAt(q - (tw - 1) * 2); add(pk, m, 0, .2, { len: .3 }); if (c.top && C) d('crash', 0, .2); return E; }
    if (this.pair.has(q - 1)) return E; // 두 '딱' 사이는 비움
    if (build) { // 물 털기 앞 8박: 가락은 이어지고 북이 촘촘해지며 뜯는 소리가 한 칸씩 올라감
      if (!(q & 1) || k <= 8) { d('kick', 0, .36 + .2 * x); add(W.use.find(n => /bass|tuba/.test(n)) || 'piano', c.B, 0, .3 + .12 * x, { len: .4 }); }
      if (k > 8 && i % 4 === 2) d('snare', 0, .22); const n = k > 8 ? 0 : k > 4 ? 1 : 2; for (let z = 0; z < n; z++) d('snare', z / n / 2, .14 + .22 * x, { pan: z ? .15 : -.15 });
      const lad = [0, 1, 2, 3].flatMap(o => this.voice(ch, 57).map(z => z + 12 * o)); for (const o of k > 8 ? [0] : [0, .25]) add(pk, lad[Math.min(lad.length - 1, (16 - k >> 1) + (o || q & 1 ? 1 : 0))], o, .06 + .09 * x, { len: .4, pan: o ? .3 : -.3 });
      if (c.m) { const L = { 4: 'accord', 5: 'clar', 6: 'sax', 7: 'egdist' }[this.stage] || pk; add(L, cap(c.m, 86), 0, .17, { len: c.len / 2, pan: .1 }); } if (i === 0 || i === 4) c.V.forEach((m, z) => add({ 4: 'strings', 5: 'accord', 6: 'vib' }[this.stage] || pk, m, 0, .035 + .05 * x, { len: 1.7, pan: z * .2 - .2 }));
      E.push({ n: 'riser', m: 0, o: 0, v: x, k }); return E;
    }
    W.play(c);
    if (this.pair.has(q + 1)) d('snare', 0, .22); // 딱딱 바로 앞 '따'로 예고
    if (hit && !onDrop && q & 1 && !T.poly) W.stab(c, .62); // 엇박은 다 같이 찔러 줌(귀로 듣고 칠 수 있게)
    if (C && c.top) { W.stab(c, onDrop ? 1.5 : .8); d('crash', 0, onDrop ? .3 : .14); if (onDrop) { SND.on.drum && E.push({ n: 'd', m: 'kick', base: 1, o: 0, v: .7 }); } } // 후렴 첫 박: 쉼 끝에 한꺼번에
    return E;
  },
  melAt(q) { const b = this.barAt(q); let j = q - b.q0; while (j && (b.mel[j] === '-' || b.mel[j] === '.')) j--; return b.mel[j] === '.' || b.mel[j] === '-' ? this.near(this.chordAt(q).root, 66) : this.deg(b.mel[j]); },

  // ---------- 예약 ----------
  beat(q, t) {
    if (q < 0) { if (!(q & 1)) AU.pluck(this.tonic + (q === -8 ? 12 : 7), t, .2, AU.music, .6); return; } // 카운트인
    for (const e of this.events(q)) this.play(e, t + e.o * this.vs(), this.vs());
  },
  play(e, t, spb) {
    const W = BAND[this.stage], m = AU.music, pan = Math.max(-1, Math.min(1, e.pan || 0)), v = e.v * (W.mix && W.mix[e.n] || 1) * (W.vol || 1);
    if (e.n === 'riser') { if (SND.on.drum) { if (e.k === 10) SND.swell(t, spb * 4, .5, m); } else AU.sweep(t, spb / 2, 420 * 9 ** e.v, 420 * 9 ** (e.v + .0625), .015 + .1 * e.v, .015 + .1 * (e.v + .0625)); return; } // 마지막 네 박 동안 심벌이 차올라 숨 멎는 박 앞에서 꼭대기
    if (e.n === 'd') return SND.hit(e.base ? null : W.kit, e.m, t, v, m, pan);
    const n = SND.on[e.n] ? e.n : SND.on.piano ? 'piano' : null; if (!n) return AU.shot(INST.buf('key', e.m), t, v, m, pan); // 아직 못 받은 악기는 피아노가 대신
    SND.play(n, e.m, t, v, m, pan, e.cut || 0, HOLD.has(n) ? Math.max(.1, (e.len || .4) * spb) : e.len ? Math.max(.09, e.len * spb) : 0);
  },

  // ---------- 플레이어 소리도 노래의 한 부분 ----------
  // 튕긴 소리 = 그 자리의 가락. 세게 = 높게, 살살 = 한 옥타브 낮게
  // 폴리리듬(9장): 두 리듬이 치는 음. b = 낮은 기타(세 칸마다), a = 높은 기타(두 칸 또는 네 칸마다)
  perOf(bar) { const L = this.L, s = this.secs[bar.sec]; if (s.end) return 2; const p = (L.hit[s.name] || L.hit.A).split('|'), m = p[bar.i % p.length]; return /[aAk]/.test(m) ? ([...m].some((c, i) => 'aAk'.includes(c) && i % 4) ? 2 : 4) : L.per || 2; }, // 채보에 적힌 a의 자리에서 읽음
  polyTone(q, v) { const ch = this.chordAt(q), i = q - this.barAt(q).q0; if (v === 'b') { const V = this.voice(ch, 45); return V[[0, 2, 1, 2][i / 3 & 3] % V.length]; }
    const U = this.voice(ch, 66), k = i / this.perOf(this.barAt(q)), H = [...U, U[0] + 12]; return H[[2, 1, 0, 1, 2, 3][k % 6 | 0] % H.length]; },
  playerNote(beat, strong) {
    const pq = this.vox && this.vox.get(Math.max(0, this.stepOf(beat))); if (pq && beat < this.fin / 2 - .1) { const q = this.stepOf(beat); return pq === 'b' ? this.polyTone(q, 'b') : pq === 'a' ? this.polyTone(q, 'a') : this.near(this.chordAt(q).root, 57); } // 치는 사람이 그 리듬의 음을 냄
    let q = Math.max(0, this.stepOf(beat)); if (this.pair.has(q - 2)) q -= 2; const ch = this.chordAt(q); // 딱딱의 두 번째는 첫 번째와 같은 음
    let m = q >= this.fin ? this.tonic : this.melAt(q); const pc = ((m - this.key) % 12 + 12) % 12;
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
