// 노래: 장마다 직접 쓴 곡(절 A, 절 B, 후렴 C 각 4마디. D = 후렴이 이어질 때 번갈아 나오는 같은 화음의 다른 가락) + 편곡 + 박자마다 예약
// 규칙: 물 털기 = 후렴의 첫 박. 기 모으기는 노래를 끊지 않고 그 절의 3·4마디(4마디째는 늘 돌아가려는 화음)를 그대로 연주하면서 쌓아 올림
'use strict';
// ch: 마디마다 화음(으뜸음을 장조 C, 단조 A로 놓고 적음. 한 마디 두 개면 반 마디씩)
// mel: 마디마다 8분음표 8칸. 숫자 = 음계 음, ' 한 옥타브 위, , 아래, # 반음 위, - 이어짐, . 쉼
const TUNES = {
  1: { lead: 'box', A: ['C|G/B|Am7|F G', "3 - 5 - 3 2 1 - | 2 - - 5, - - 2 - | 1 - 3 - 1 2 3 - | 4 - 3 1 2 - - ."],
    B: ['C|G/B|Am7|F G', "3 - 5 - 6 5 3 - | 2 - 3 2 7, - 5, - | 6, - 1 - 3 2 1 - | 6, - 1 - 2 - . ."],
    C: ['C|Em7|F|Gsus G', "5 - 5 6 - 5 3 - | 5 - 3 2 - 3 7, - | 6, - 1 - 4 - 3 1 | 2 - 1 - 7, - 2 -"],
    D: "3 - 5 1' - 5 3 - | 2 - 3 5 - 3 2 - | 1 - 4 6 - 4 1 - | 2 - 5 - 7, - 2 -" },
  2: { lead: 'box', A: ['Am|Fmaj7|Cmaj7|G E7', "1 - 3 - 5 - 4 3 | 3 - - 1 6, - - . | 3 - 5 - 3 2 7, - | 2 - 4 2 5, - 7#, -"],
    B: ['Am|Fmaj7|Cmaj7|G E7', "5 - - 4 3 - 1 - | 1 - 3 - 6 - 5 3 | 5 - - 3 7 - 5 - | 4 - 2 - 7#, - 2 -"],
    C: ['Fmaj7|G|Am7|Dm7 E7', "6 - 5 3 - 1 3 - | 4 - 2 4 - 4 7 - | 1' - 7 5 - 3 5 - | 6 - 4 - 5 - 2 -"],
    D: "3 - 1 3 - 5 6 - | 7 - 4 2 - 4 7 - | 5 - 3 1 - 3 5 - | 6 - 1' - 7# - 5 -" },
  // 3장 '연달아' = 딱딱 노래. 통통 튀는 박자(swing), 둘째·넷째 마디는 '딱 딱' 두 박 + 노래가 받아치는 두 박. 후렴은 마디마다
  3: { lead: 'mar', swing: .61, A: ['C|Am7|Dm7|G7', "5 - 3 5 6 5 3 - | 1' . 1' . 6 5 3 1 | 4 - 2 4 6 4 2 - | 5 . 7 . 6 5 4 2"],
    B: ['Em7|Am7|Dm7|G7', "7 - 5 3 5 - 3 2 | 3 . 5 . 6 1' 6 5 | 6 - 4 2 4 - 2 1 | 2 . 5 . 7 6 5 4"],
    C: ['Fmaj7|G7|Em7 A7|Dm7 G7', "6 . 1' . 6 5 4 6 | 7 . 2' . 7 6 5 7 | 3' . 3' . 1#' 7 6 5 | 4 . 6 . 7 - 5 -"],
    D: "1' . 1' . 6 - 4 5 | 2' . 2' . 7 - 5 6 | 7 . 5 . 6 - 1#' 3' | 4' . 2' . 7 5 2 5" },
  4: { lead: 'mar', A: ['Am|Dm|Fmaj7|E7', "1 - . 3 - . 5 - | 4 - . 6 - . 4 - | 3 - . 5 - . 6 - | 5 - 4 - 2 - 7#, -"],
    B: ['Am|Dm|Fmaj7|E7', "5 - 3 1 5 - 3 1 | 6 - 4 1 6 - 4 - | 1' - 6 3 1' - 6 - | 7# - 5 - 4 - 2 -"],
    C: ['Am|Fmaj7|Dm7|Esus E7', "1' - 1' 7 5 - 7 1' | 1' - 6 5 3 - 5 6 | 4' - 3' 1' 6 - 1' - | 2' - 1' - 7# - 5 -"],
    D: "5 - 3 5 - 1' 5 - | 6 - 3 6 - 1' 3' - | 4' - 1' 6 4 - 6 - | 5 - 1' - 7# - 2' -" },
  5: { lead: 'box', A: ['C|Am7|F|G7', "3 - 3 4 5 - 3 - | 1 - 6, 1 3 - 1 - | 4 - 4 5 6 - 4 - | 5 - 4 2 7, - 2 -"],
    B: ['C|Am7|F|G7', "5 - 1' - 5 4 3 - | 6 - 5 3 1 - 3 - | 6 - 1' - 6 5 4 - | 5 - 7 - 2' - 7 -"],
    C: ['C|G/B|Am7|F G', "1' - 1' 7 1' - 5 - | 2' - 2' 1' 7 - 5 - | 3' - 3' 2' 1' - 6 - | 6 - 1' - 2' - 7 -"],
    D: "5 - 3 5 - 1' 3' - | 2' - 7 5 - 7 2' - | 1' - 6 5 3 - 5 - | 4 - 6 - 7 - 2' -" },
  6: { lead: 'mar', A: ['Am|Fmaj7|Dm7|E7', "1 - 3 2 1 - 5, - | 6, - 1 7, 6, - 3 - | 4 - 3 1 6, - 4 - | 2 - 7#, - 5, - 7#, -"],
    B: ['Am|Fmaj7|Dm7|E7', "5 - 5 4 3 - 1 - | 3 - 3 1 6, - 1 - | 4 - 6 4 1 - 4 - | 5 - 4 2 7#, - 2 -"],
    C: ['Fmaj7|G|Am|Dm7 E7', "3 - 5 6 - 5 3 - | 2 - 4 7 - 4 2 - | 5 - 3 5 - 1' 5 - | 4 - 6 4 5 - 7# -"],
    D: "6 - 5 3 - 1 3 - | 4 - 2 4 - 7 4 - | 3 - 1 3 - 5 3 - | 6 - 4 - 5 - 2 -" },
  7: { lead: 'box', A: ['C|F|Am7|Dm7 G', "3 - 1 5, - 1 3 - | 4 - 1 6, - 1 4 - | 3 - 1 6, - 1 3 5 | 4 - 1 - 2 - 7, -"],
    B: ['C|F|Am7|Dm7 G', "5, - 1 2 3 - 5 - | 6, - 1 3 4 - 1 - | 1 - 3 5 3 - 1 - | 4 3 2 1 7, - 5, -"],
    C: ['C|G/B|Am7|F G', "5 - 3 1 3 - 5 - | 5 - 2 7, 2 - 5 - | 5 - 3 1 3 - 6 5 | 4 - 6 4 2 - 7, -"],
    D: "1 - 3 5 - 3 1 - | 2 - 5, 7, - 2 5 - | 3 - 1 6, - 1 3 - | 1 - 4 - 5 - 2 -" },
  8: { lead: 'mar', A: ['Am|Em7|Fmaj7|Dm E7', "5 - - 3 1 - 3 - | 2 - - 7, 5, - 7, - | 1 - - 3 6 - 5 3 | 4 - 1 - 2 - 7#, -"],
    B: ['Am|Em7|Fmaj7|Dm E7', "1 3 5 3 1' - 5 - | 7 - 5 2 5 - 7 - | 6 - 5 3 1 - 3 - | 6 - 4 - 5 - 7# -"],
    C: ['Am|Cmaj7|Fmaj7|E7', "1' - 5 1' - 7 5 - | 7 - 5 7 - 5 3 - | 6 - 3 6 - 5 3 1 | 2 - 4 - 5 - 7# -"],
    D: "5 - 3 5 - 7 1' - | 7 - 3 5 - 3 7 - | 6 - 1' 6 - 3 1 - | 2 - 5 - 4 - 7# -" },
  9: { lead: 'box', A: ['C|Fmaj7|Am7|G', "1 - 5, 1 3 - 1 - | 4 - 3 1 6, - 1 - | 3 - 3 2 1 - 6, - | 2 - 5, - 7, - 2 -"],
    B: ['C|Fmaj7|Am7|G', "3 - 5 3 1 - 3 - | 6 - 4 3 1 - 4 - | 5 - 3 1 6, - 1 - | 2 - 4 3 2 - 5, -"],
    C: ['Fmaj7|G|Em7 Am7|Dm7 G', "4 - 3 1 4 - 6 - | 5 - 4 2 5 - 7 - | 5 - 3 2 3 - 1 - | 4 - 1 - 2 - 5 -"],
    D: "6 - 4 1 - 4 6 - | 7 - 5 2 - 5 7 - | 3 - 5 7 6 - 3 - | 4 - 6 - 5 - 7 -" },
};
const CHQ = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus: [0, 5, 7] };
const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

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
    if (n === 'box') return this.tone(k, 1.5, midi, [[1, .62, .5], [2, .1, .3], [3, .16, .16], [5.4, .07, .05]], .002);
    if (n === 'mar') return this.tone(k, .9, midi, [[1, .75, .24], [3.93, .2, .06], [9.2, .06, .02]], .002);
    if (n === 'bass') return this.tone(k, 1.3, midi, [[1, .55, .6], [2, .32, .4], [3, .18, .22], [4, .1, .13], [5, .05, .08]], .004);
    if (n === 'lead') { const T = Math.round(len * 20) / 20; // 후렴에서 노래하듯 길게 부는 소리
      return this.make(k + ':' + T, T + .16, (d, L, sr) => { const f = 440 * 2 ** ((midi - 69) / 12); let p = 0;
        for (let i = 0; i < L; i++) { const s = i / sr, vib = s > .16 ? Math.sin((s - .16) * 34) * .0045 * Math.min(1, (s - .16) * 5) : 0; p += 2 * Math.PI * f * (1 + vib) / sr;
          const e = Math.min(1, s / .02) * (.72 + .28 * Math.exp(-s * 7)) * (s > T ? Math.max(0, 1 - (s - T) / .16) : 1); d[i] = e * (.6 * Math.sin(p) + .2 * Math.sin(2 * p) + .13 * Math.sin(3 * p) + .04 * Math.sin(5 * p)); } }); }
    if (n === 'kick') return this.make(k, .3, (d, L, sr) => { let p = 0; for (let i = 0; i < L; i++) { const s = i / sr; p += 2 * Math.PI * (48 + 110 * Math.exp(-s * 38)) / sr; d[i] = Math.tanh(1.6 * Math.sin(p)) * Math.exp(-s * 13) + (s < .006 ? (Math.random() - .5) * .35 : 0); } });
    if (n === 'snare') return this.make(k, .24, (d, L, sr) => { let lp = 0; for (let i = 0; i < L; i++) { const s = i / sr, r = Math.random() * 2 - 1; lp += (r - lp) * .25; d[i] = (r - lp) * .5 * Math.exp(-s * 22) + .4 * Math.sin(2 * Math.PI * 190 * s) * Math.exp(-s * 34); } });
    if (n === 'rim') return this.make(k, .09, (d, L, sr) => { for (let i = 0; i < L; i++) { const s = i / sr; d[i] = (.6 * Math.sin(2 * Math.PI * 820 * s) + .4 * Math.sin(2 * Math.PI * 1730 * s)) * Math.exp(-s * 70) + (Math.random() - .5) * .3 * Math.exp(-s * 160); } });
    if (n === 'clap') return this.make(k, .26, (d, L, sr) => { let a = 0, lp = 0; for (let i = 0; i < L; i++) { const s = i / sr, r = Math.random() * 2 - 1; lp += (r - lp) * .55; const h = lp - a; a += (lp - a) * .12; let e = 0; for (const o of [0, .011, .021]) if (s >= o) e = Math.max(e, Math.exp(-(s - o) * (o === .021 ? 26 : 190))); d[i] = h * e * 1.1; } }); // 손뼉: 셋이 살짝 어긋나게 겹침
    if (n === 'hat' || n === 'open' || n === 'crash') return this.make(k, n === 'crash' ? 1.8 : n === 'open' ? .22 : .07, (d, L, sr) => { const q = n === 'crash' ? 2.6 : n === 'open' ? 15 : 60; let a = 0, b = 0; for (let i = 0; i < L; i++) { const r = Math.random() * 2 - 1, h = r - a; a = r; d[i] = (h - b * .4) * .4 * Math.exp(-i / sr * q); b = h; } });
  },
};

const SONG = {
  on: false, t0: 0, bpm: 80, beats: 64, next: 0, timer: 0, key: 62, stage: 1, warm: [],
  start(cfg, t0) {
    Object.assign(this, cfg); this.t0 = t0; this.hold = false; this.stopAt = null; this.next = -4; this.on = true; this.compose();
    clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 25); this.pump();
  },
  stop() { this.on = false; clearInterval(this.timer); },
  spb() { return 60 / this.bpm; },
  letGo() { // 붙잡아 둔 박을 풂. 이미 지났으면 지금 바로 울림
    const b = this.stopAt, t = AU.now(); this.stopAt = null; if (b == null) return;
    if (this.next === b && this.t0 + b * this.spb() < t) { this.beat(b, t, this.spb()); this.next++; }
    this.pump();
  },
  pump() {
    if (!this.on || !AU.ctx || this.hold) return;
    for (let i = 0; i < 2 && this.warm.length; i++) { const e = this.warm.pop(); this.bufOf(e); } // 세는 동안 악기 소리를 조금씩 미리 계산
    const ahead = AU.now() + 0.18, spb = this.spb();
    while (this.t0 + this.next * spb < ahead && !(this.stopAt != null && this.next >= this.stopAt)) { // stopAt: 이 박부터는 신호가 있을 때까지 안 울림(물 털기 첫 연습)
      const b = this.next, t = this.t0 + b * spb;
      if (t >= AU.now() - 0.02 && b < this.beats + 4) this.beat(b, t, spb);
      this.next++;
      if (b > this.beats + 6) { this.stop(); break; }
    }
  },

  // ---------- 곡 짜기: 16박 묶음마다 절(A·B)인지 후렴(C)인지, 끝은 어디인지 ----------
  compose() {
    const T = TUNES[this.stage] || TUNES[1], D = this.drops || [], N = Math.ceil(this.beats / 16), first = D.length ? D[0] / 16 : 1e9;
    const hi = Math.round((8 + .62 * (this.beats - 12)) / 16); // 채보가 빽빽해지는 자리
    this.tonic = this.key > 63 ? this.key : this.key + 12;
    this.fin = Math.floor((this.beats - 1) / 4) * 4; // 마지막 화음이 울리는 박
    this.sec = []; let nv = 0, nc = 0;
    for (let i = 0; i < N; i++) {
      const c = D.length ? D.includes(i * 16) || (i >= hi && i > first && !D.includes(i * 16 + 16)) : i >= hi || (hi >= 4 && i === 2);
      this.sec.push(c ? (nc++ % 2 ? 'D' : 'C') : nv++ % 2 ? 'B' : 'A');
    }
    this.P = {}; for (const s of 'ABC') this.P[s] = { ch: T[s][0].split('|').map(m => m.split(' ').map(c => this.parse(c))), mel: T[s][1].split('|').map(m => m.trim().split(/\s+/)) };
    this.P.D = { ch: this.P.C.ch, mel: T.D.split('|').map(m => m.trim().split(/\s+/)) };
    this.lead = T.lead; this.sw = T.swing || .5;
    // 끝맺음 한 마디: 돌아가려는 화음 → 으뜸화음
    this.P.E = { ch: [(this.minor ? ['Dm7', 'E7'] : ['F', 'G']).map(c => this.parse(c))], mel: [(this.minor ? '4 - 1 - 2 - 7#, -' : '4 - 6 - 5 - 7, -').split(' ')] };
    const seen = new Set; this.warm = []; for (let b = 0; b < this.beats; b++) for (const e of this.events(b)) { const k = e.n + e.m + ':' + (e.len || 0) + (e.br || ''); if (e.n !== 'pad' && !seen.has(k)) { seen.add(k); this.warm.unshift(e); } }
  },
  parse(s) { const m = s.match(/^([A-G])(maj7|m7|m|7|sus)?(?:\/([A-G]))?$/), o = this.minor ? 9 : 0, r = (PCN[m[1]] - o + 12) % 12;
    return { root: r, bass: m[3] ? (PCN[m[3]] - o + 12) % 12 : r, pcs: CHQ[m[2] || ''].map(q => (r + q) % 12) }; },
  secOf(b) { return this.sec[Math.max(0, Math.min(this.sec.length - 1, Math.floor(b / 16)))]; },
  isC(i) { return this.sec[i] === 'C' || this.sec[i] === 'D'; }, // 후렴인지
  closing(b) { return b >= this.fin - 4 && b < this.fin && !(this.drops || []).includes(this.fin - 4); },
  chordAt(b) {
    b = Math.max(0, b);
    if (b >= this.fin) return this.parse(this.minor ? 'Am' : 'C');
    const m = this.closing(b) ? this.P.E.ch[0] : this.P[this.secOf(b)].ch[Math.floor(b / 4) % 4];
    return m[m.length > 1 && b % 4 >= 2 ? 1 : 0];
  },
  deg(tok) { const s = this.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]; return this.tonic + s[+tok[0] - 1] + (tok.includes('#') ? 1 : 0) + (tok.includes("'") ? 12 : 0) - (tok.includes(',') ? 12 : 0); },
  melAt(b) { const p = this.closing(b) ? this.P.E.mel[0] : this.P[this.secOf(b)].mel[Math.floor(b / 4) % 4]; return p[Math.floor((b % 4) * 2 + .001)]; },
  near(pc, lo) { return lo + ((this.key + pc - lo) % 12 + 12) % 12; }, // lo부터 한 옥타브 안에서 그 음
  voice(ch, lo) { return ch.pcs.map(p => this.near(p, lo)).sort((a, z) => a - z); },

  // ---------- 편곡: 박자 b에 울릴 소리들 {n 악기, m 음, o 박 안의 자리, v 크기, len 길이(박), pan} ----------
  events(b) {
    const E = [], add = (n, m, o, v, x) => E.push({ n, m, o, v, ...x }), pos = b % 4, ch = this.chordAt(b), D = this.drops || [];
    const nd = D.find(d => d > b), k = nd === undefined ? 99 : nd - b, ld = D.filter(d => d <= b).pop(), p = ld === undefined ? 99 : b - ld;
    const V = this.voice(ch, 55), B = this.near(ch.bass, 36), R5 = this.near((ch.root + 7) % 12, 40), hit = this.hits && this.hits.has(b);
    if (b >= this.fin) { // 마지막 화음: 넓게 한 번 긁고 남은 울림 속에 종소리 몇 개
      if (b > this.fin) return E;
      const T = this.voice(ch, 60); add('bass', B, 0, .5); add('kick', 0, 0, .5); add('crash', 0, 0, .12); add('pad', V, 0, .05, { len: 4 });
      [V[0], V[1], V[2], T[1] + 12, T[2] + 12].forEach((m, i) => add('harp', m, i * .05, .26, { br: .6, pan: (i - 2) * .2 }));
      [0, 2, 1].forEach((q, i) => add('box', T[q] + 12, .5 + i * .5, .15 - i * .03, { pan: i % 2 ? .3 : -.3 })); return E;
    }
    const s = this.secOf(b), blk = Math.floor(b / 16), build = k <= 8, C = this.isC(blk), intro = blk === 0;
    const toC = !build && b % 16 === 15 && this.isC(blk + 1), lv = C ? 3 : intro ? (b < 8 ? 0 : 1) : 2; // 편곡 두께
    const x = build ? (8 - k) / 8 : 0;
    if (k === 1) { // 숨 멎는 한 박: 울림만 남고, 후렴 첫 음으로 올라가는 짧은 두 음이 손을 놓을 자리로 이끎
      const L = this.minor ? [0, 2, 3, 5, 7, 8, 11] : [0, 2, 4, 5, 7, 9, 11], w = this.deg(this.P[this.secOf(b + 1)].mel[0][0]), pc = ((w - this.key) % 12 + 12) % 12, i = Math.max(0, L.indexOf(pc));
      const dn = j => { const q = i - j; return w - pc + L[(q + 7) % 7] - (q < 0 ? 12 : 0); };
      E.push({ n: 'riser', m: 0, o: 0, v: 0, end: 1 }); add('harp', dn(2), .5, .2, { br: .7 }); add('harp', dn(1), .75, .26, { br: .7 }); return E;
    }
    // 딱딱: 두 박은 북과 반주를 다 멈추고 모두가 같이 짧게 두 번, 이어지는 두 박은 노래가 통통 받아침
    const pr = this.pair || new Set, tw = pr.has(b) ? 1 : pr.has(b - 1) ? 2 : 0;
    if (tw && !build) {
      const tk = this.melAt(b), m = this.deg(tk === '-' || tk === '.' ? '1' : tk), v = tw === 2 ? 1.12 : 1;
      add('clap', 0, 0, .5 * v); add('snare', 0, 0, .3 * v); add('kick', 0, 0, .55); add('bass', B + (tw === 2 ? 12 : 0), 0, .46);
      V.forEach((q, i) => add('harp', q + 12, i * .012, .17 * v, { br: .75, pan: (i - 1.5) * .25 }));
      add('mar', m, 0, .24 * v, { pan: -.1 }); add('mar', m + 12, 0, .1 * v, { pan: .2 }); if (C) add('lead', m, 0, .17 * v, { len: .3, pan: .08 });
      if (C && b % 16 === 0 && !this.isC(blk - 1)) add('crash', 0, 0, .2);
      if (tw === 2) { add('snare', 0, .5, .13); add('hat', 0, .75, .1); } return E;
    }
    // 멜로디: 플레이어가 치는 박은 조금 비켜 줌(튕기는 소리가 그 음을 채움)
    const line = this.closing(b) ? this.P.E.mel[0] : this.P[s].mel[Math.floor(b / 4) % 4];
    for (let i = 0; i < 2; i++) {
      const j = pos * 2 + i, tk = line[j]; if (tk === '-' || tk === '.') continue;
      let len = 1; while (j + len < 8 && line[j + len] === '-') len++; if (k * 2 - i < len + 2) len = Math.max(1, k * 2 - i - 2);
      const m = this.deg(tk), v = (hit && !i ? .6 : 1) * (i ? .88 : 1);
      if (C) { add('lead', m, i / 2, .2 * v, { len: len / 2, pan: .08 }); add(this.lead, m, i / 2, .17 * v, { pan: -.12 });
        if (!build && len > 1) { const h = this.voice(ch, m - 10).filter(q => q < m - 2).pop(); if (h) add('lead', h, i / 2, .085, { len: len / 2, pan: -.3 }); } }
      else add(this.lead, m, i / 2, (lv === 0 ? .25 : .3) * v, { pan: .1 });
    }
    // 하프: 화음을 타고 흐르는 반주(장마다 다른 모양)
    const H = [...V, V[0] + 12, V[1] + 12], pat = [[0, 2, 1, 3, 2, 4, 3, 2], [0, 1, 2, 3, 4, 3, 2, 1], [0, 3, 2, 4, 1, 3, 2, 4]][this.stage % 3];
    if (!(build && k <= 4)) for (let i = 0; i < 2; i++) if (lv > 0 || !i || pos % 2) add('harp', H[pat[(pos * 2 + i) % 8] % H.length], i / 2, (C ? .15 : .13) * (i ? .8 : 1), { br: .5, pan: i ? .35 : -.35 });
    if (C && !build) for (const o of [.25, .75]) add('harp', H[(pos + (o > .5 ? 3 : 1)) % H.length] + 12, o, .05, { br: .6, pan: o > .5 ? .5 : -.5 });
    // 깔리는 화음: 반 마디씩
    if (pos % 2 === 0) add('pad', V, 0, build ? .035 + .03 * x : [.022, .03, .036, .046][lv], { len: 2, cut: build ? 900 + 2200 * x : C ? 2000 : 1100, duck: C && !build });
    // 베이스: 후렴은 8분음표로 밀고, 마디 끝에서 다음 화음으로 걸어감
    const nx = this.near(this.chordAt(b + 1).bass, 36), chg = nx !== B, walk = nx + (nx > B ? -1 : 1) * (this.stage % 2 ? 2 : 1);
    if (build && k <= 4) { for (const o of [0, .5]) add('bass', B, o, .34 + .1 * x); }
    else if (C) { add('bass', B, 0, .46); add('bass', pos % 2 ? (chg && this.inKey(walk) ? walk : R5) : B + (pos === 2 ? 12 : 0), .5, .32); }
    else if (pos === 0) add('bass', B, 0, .42);
    else if (pos === 2) { add('bass', this.chordAt(b - 2).root === ch.root ? R5 : B, 0, .32); if (lv > 1) add('bass', B, .5, .22); }
    else if (pos === 3 && lv > 1 && this.inKey(walk)) add('bass', walk, .5, .24);
    // 북: 쿵(0·2) 짝(1·3)
    if (build) {
      add('kick', 0, 0, .42 + .16 * x); if (k <= 4) add('kick', 0, .5, .36 + .14 * x); else if (pos % 2) add('snare', 0, 0, .2);
      const n = k > 4 ? 0 : k > 2 ? 2 : 4; for (let i = 0; i < n; i++) add('snare', 0, i / n, .1 + .16 * (x + i / n / 8), { pan: i % 2 ? .15 : -.15 });
      for (const o of [0, .5]) add('hat', 0, o, .1 + .08 * x);
      // 줄 뜯기가 화음을 타고 한 칸씩 올라감
      const m2 = k > 4 ? 2 : 4, lad = [0, 1, 2, 3].flatMap(o => this.voice(ch, 60).map(q => q + 12 * o)); for (let i = 0; i < m2; i++) add('harp', lad[Math.min(lad.length - 1, (8 - k) + (i % 2 ? 1 : 0))], i / m2, .07 + .13 * (x + i / m2 / 8), { br: .55, pan: i % 2 ? .3 : -.3 });
      E.push({ n: 'riser', m: 0, o: 0, v: x });
    } else {
      if (pos % 2 === 0) add('kick', 0, 0, C ? .62 : lv ? .44 : .34);
      if (C && pos === 1) add('kick', 0, .5, .36); if (C && pos === 3) add('kick', 0, .75, .3); if (lv === 2 && pos === 2) add('kick', 0, .5, .26);
      if (pos % 2 && lv) add(C || lv === 2 ? 'snare' : 'rim', 0, 0, C ? .42 : lv === 2 ? .26 : .22);
      if (lv) { add('hat', 0, 0, C ? .16 : .09); add(C && pos === 3 ? 'open' : 'hat', 0, .5, C ? .2 : .13); if (C || lv === 2) for (const o of [.25, .75]) add('hat', 0, o, .045); } else add('hat', 0, .5, .07);
      if (pr.has(b + 1)) { add('snare', 0, .5, .2); add('snare', 0, .75, .28); add('kick', 0, .5, .3); } // 딱딱 바로 앞 '따닥'으로 예고
      else if (toC) for (let i = 0; i < 4; i++) add('snare', 0, i / 4, .14 + .07 * i);
      else if (blk && b % 16 === 15) { add('snare', 0, .5, .16); add('snare', 0, .75, .2); }
    }
    if (hit && p) add('rim', 0, 0, .3); // 쳐야 할 박자엔 딱 소리(손 떼는 박자가 귀로 들리게)
    // 후렴 첫 박: 쉼 끝에 화음 전체가 한꺼번에
    if (C && b % 16 === 0 && (p === 0 || !this.isC(blk - 1))) { const big = p === 0 ? 1 : .6; add('crash', 0, 0, .26 * big); if (p === 0) add('sub', B, 0, 1); [B + 12, ...V, V[0] + 12].forEach((m, i) => add('harp', m, i * .012, .26 * big, { br: .65, pan: (i - 2) * .2 })); }
    return E;
  },
  inKey(m) { return (this.minor ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11]).includes(((m - this.key) % 12 + 12) % 12); },

  // ---------- 예약 ----------
  sway(o) { const s = this.sw; return s === .5 || o < .05 ? o : o < .5 ? o * s / .5 : s + (o - .5) * (1 - s) / .5; }, // 통통 튀게: 반 박을 조금 뒤로. 정박은 그대로
  bufOf(e) { if (e.n === 'pad' || e.n === 'sub' || e.n === 'riser') return null; return e.n === 'harp' ? AU.pluckBuf(e.m, e.br) : INST.buf(e.n, e.m, (e.len || 0) * this.spb()); },
  beat(b, t, spb) {
    if (b < 0) { if (b >= -4) AU.pluck(this.tonic + (b === -4 ? 12 : 7), t, .12, AU.music, .9); return; } // 카운트인
    for (const e of this.events(b)) this.play(e, t + this.sway(e.o) * spb, spb);
  },
  play(e, t, spb) {
    const c = AU.ctx, m = AU.music;
    if (e.n === 'riser') return e.end ? AU.sweep(t, spb * .3, 4500, 6500, .13, .001) : AU.sweep(t, spb, 500 * 9 ** e.v, 500 * 9 ** (e.v + .125), .015 + .11 * e.v, .015 + .11 * (e.v + .125));
    if (e.n === 'sub') return AU.sub(t, 440 * 2 ** ((e.m - 69) / 12));
    if (e.n === 'pad') return AU.pad(e.m, t, e.len * spb, e.v, e.cut || 1100, e.duck ? spb : 0);
    AU.shot(this.bufOf(e), t, e.v, m, e.pan || 0);
  },

  // ---------- 플레이어 소리도 노래의 한 부분 ----------
  // 튕긴 소리 = 그 박의 멜로디 음. 세게 = 높게, 살살 = 한 옥타브 낮게
  playerNote(beat, strong) {
    let b = Math.max(0, Math.floor(beat)), tk = b >= this.fin ? '1' : this.melAt(b), q = b;
    while ((tk === '-' || tk === '.') && q > Math.floor(b / 4) * 4) { q -= .5; tk = this.melAt(q); }
    let m = this.deg(tk), ch = this.chordAt(b); const pc = ((m - this.key) % 12 + 12) % 12;
    if (!ch.pcs.includes(pc)) m = this.voice(ch, m - 5)[1]; // 지나가는 음이면 화음 안의 가까운 음으로
    return strong ? (m < 70 ? m + 12 : m) : (m >= 70 ? m - 12 : m);
  },
  // 지금 화음의 i번째 음(lo부터 위로)
  tone(beat, i, lo) { const v = this.voice(this.chordAt(Math.max(0, Math.floor(beat))), lo); return v[i % v.length] + 12 * Math.floor(i / v.length); },
};
