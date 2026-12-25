// 소리: 뜯는 현악기(카플러스-스트롱) + 가벼운 북. 노래 시계 = actx.currentTime
'use strict';
const AU = {
  ctx: null, master: null, music: null, sfx: null, ks: new Map(),
  vol: +(localStorage.getItem('sp-vol') ?? 0.8),
  ensure() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C({ latencyHint: 'interactive' });
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      this.master = this.ctx.createGain(); this.master.gain.value = this.vol; const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; this.master.connect(lim); lim.connect(this.ctx.destination); // 크게 터질 때 찢어지지 않게
      this.music = this.ctx.createGain(); this.music.gain.value = 0.75; this.music.connect(this.master);
      this.sfx = this.ctx.createGain(); this.sfx.gain.value = 1; this.sfx.connect(this.master);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    return this.ctx;
  },
  unlock() { // 아이폰: 손길 안에서 무음 한 번
    const c = this.ensure();
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
  },
  setVol(v) { this.vol = v; localStorage.setItem('sp-vol', v); if (this.master) this.master.gain.value = v; },
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  // 줄 하나 뜯은 소리를 미리 계산해 둠
  pluckBuf(midi, bright = 0.5, dur = 1.6) {
    const key = midi + ':' + bright;
    if (this.ks.has(key)) return this.ks.get(key);
    const c = this.ctx, sr = c.sampleRate, f = 440 * Math.pow(2, (midi - 69) / 12);
    const N = Math.max(2, Math.round(sr / f)), L = Math.floor(sr * dur);
    const buf = c.createBuffer(1, L, sr), y = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < N; i++) { const n = Math.random() * 2 - 1; prev = prev + (n - prev) * (0.25 + bright * 0.7); y[i] = prev; }
    const damp = 0.996 - (1 - bright) * 0.004;
    for (let i = N; i < L; i++) y[i] = 0.5 * (y[i - N] + y[i - N + 1 < i ? i - N + 1 : i - N]) * damp;
    let pk = 0; for (let i = 0; i < N * 4 && i < L; i++) pk = Math.max(pk, Math.abs(y[i]));
    const g = 0.9 / (pk || 1); for (let i = 0; i < L; i++) y[i] *= g;
    for (let i = L - 2000; i < L; i++) if (i > 0) y[i] *= (L - i) / 2000;
    this.ks.set(key, buf); return buf;
  },
  pluck(midi, t, vol = 0.5, out, bright = 0.5, pan = 0) {
    const c = this.ctx; if (!c) return;
    const s = c.createBufferSource(); s.buffer = this.pluckBuf(midi, bright);
    const g = c.createGain(); g.gain.value = vol;
    let node = g;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    s.connect(g); node.connect(out || this.sfx); s.start(Math.max(t, c.currentTime));
  },
  kick(t, v = 0.5) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.25);
  },
  noise(t, v = 0.12, dur = 0.05, hp = 6000) {
    const c = this.ctx;
    if (!this._nb) { const b = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this._nb = b; }
    const s = c.createBufferSource(); s.buffer = this._nb; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.music); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  },
  sweep(t, dur, f0, f1, v0, v1) { // 차오르는 바람 소리(박자마다 이어 붙임: 멈췄다 이어도 안 어긋나게)
    const c = this.ctx; if (!this._nb) this.noise(t, 0.0001); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this._nb; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(v0, t); g.gain.linearRampToValueAtTime(v1, t + dur); s.connect(f); f.connect(g); g.connect(this.music); s.start(t); s.stop(t + dur);
  },
  hum(e, key) { // 흔드는 동안 차오르는 울림: 기(e)가 모일수록 높고 밝게. 0이면 끔
    const c = this.ctx; if (!c) return; let h = this._hum; if (!h) { if (e <= 0) return; h = this._hum = { o: c.createOscillator(), o2: c.createOscillator(), f: c.createBiquadFilter(), g: c.createGain() }; h.o.type = h.o2.type = 'sawtooth'; h.o2.detune.value = 9; h.f.type = 'lowpass'; h.f.Q.value = 5; h.g.gain.value = 0; h.o.connect(h.f); h.o2.connect(h.f); h.f.connect(h.g); h.g.connect(this.sfx); h.o.start(); h.o2.start(); }
    const t = c.currentTime, fr = 440 * Math.pow(2, (key - 24 - 69 + 24 * e) / 12); if (e <= 0) { h.g.gain.setTargetAtTime(0, t, .012); return; }
    h.o.frequency.setTargetAtTime(fr, t, .05); h.o2.frequency.setTargetAtTime(fr, t, .05); h.f.frequency.setTargetAtTime(180 + 2600 * e * e, t, .05); h.g.gain.setTargetAtTime(.02 + .11 * e, t, .05);
  },
  sub(t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(36, t + .7); g.gain.setValueAtTime(.42, t); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.connect(g); g.connect(this.music); o.start(t); o.stop(t + .95); }, // 터질 때 바닥을 울리는 소리
  // 효과음
  bump() { const c = this.ensure(), t = c.currentTime; const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.15); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.22); this.noise2(t, 0.18, 0.12, 900); },
  noise2(t, v, dur, hp) { const c = this.ctx; if (!this._nb) this.noise(t, 0.0001); const s = c.createBufferSource(); s.buffer = this._nb; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + dur + 0.02); },
  splash() { const c = this.ensure(), t = c.currentTime; this.noise2(t, 0.3, 0.25, 2500); this.pluck(91, t, 0.12, this.sfx, 0.9); },
  tick() { const c = this.ensure(), t = c.currentTime; this.pluck(84, t, 0.18, this.sfx, 0.8); },
  paper() { const c = this.ensure(), t = c.currentTime; this.noise2(t, 0.12, 0.06, 3500); },
};

// 노래: 단계마다 조성·화음, 박자마다 예약(앞 0.15초만)
const SONG = {
  on: false, t0: 0, bpm: 80, beats: 64, next: 0, timer: 0, key: 62, prog: [0, 5, 3, 4], stage: 1, rate: 1,
  // 화음: 음계 도수 → 3화음 (장조/단조)
  chord(bar) {
    const deg = this.prog[bar % this.prog.length];
    const scale = this.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    return [0, 2, 4].map(i => this.key + scale[(deg + i) % 7] + 12 * Math.floor((deg + i) / 7));
  },
  start(cfg, t0) {
    Object.assign(this, cfg); this.t0 = t0; this.hold = false; this.next = -4; this.on = true;
    clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 25); this.pump();
  },
  stop() { this.on = false; AU.hum(0, 60); clearInterval(this.timer); },
  spb() { return 60 / this.bpm; },
  pump() {
    if (!this.on || !AU.ctx || this.hold) return;
    const ahead = AU.now() + 0.18, spb = this.spb();
    while (this.t0 + this.next * spb < ahead) {
      const b = this.next, t = this.t0 + b * spb;
      if (t >= AU.now() - 0.02 && b < this.beats + 4) this.beat(b, t, spb);
      this.next++;
      if (b > this.beats + 6) { this.stop(); break; }
    }
  },
  beat(b, t, spb) {
    if (b < 0) { if (b >= -4) this.noise(t, 0.05); return; } // 카운트인 딸깍
    if (b >= this.beats) return;
    const bar = Math.floor(b / 4), pos = b % 4, ch = this.chord(bar), m = AU.music;
    const hi = this.stage >= 3;
    // 물 털기가 있는 곡: 두 마디 동안 기를 모으고(build), 놓는 박자에 터뜨리고(burst) 두 마디 신나게
    const D = this.drops || [], nd = D.find(d => d > b), ld = D.filter(d => d <= b).pop();
    if (nd !== undefined && nd - b <= 8) return this.build(nd - b, t, spb, this.chord(Math.floor(nd / 4)), m);
    if (ld !== undefined && b - ld < 8) return this.burst(b - ld, t, spb, ch, m);
    if (pos === 0 || pos === 2) AU.kick(t, pos === 0 ? 0.42 : 0.3);
    if (this.hits && this.hits.has(b)) { AU.noise2(t, 0.2, 0.07, 1900); if (pos % 2) AU.kick(t, 0.3); } // 쳐야 할 박자엔 탁 소리(손 떼는 박자가 귀로 들리게)
    if (hi) AU.noise(t + spb / 2, 0.045, 0.04);
    if (pos === 0) AU.pluck(ch[0] - 24, t, 0.42, m, 0.25);          // 베이스
    if (pos === 2 && this.stage >= 2) AU.pluck(ch[0] - 12, t, 0.22, m, 0.3);
    // 하프 아르페지오(조용히)
    const arp = [ch[0], ch[1], ch[2], ch[1] + 12];
    AU.pluck(arp[pos], t, 0.12, m, 0.55, -0.3);
    if (this.stage >= 4) AU.pluck(arp[(pos + 2) % 4] + 12, t + spb / 2, 0.06, m, 0.6, 0.3);
  },
  // 기 모으기: k = 터질 때까지 남은 박자(8 → 1). 북과 줄 뜯기가 점점 촘촘하고 높아지고, 바람 소리가 차오르다 마지막 박에 뚝 멎음
  build(k, t, spb, ch, m) {
    const x = (8 - k) / 8, scale = this.minor ? [0, 2, 3, 5, 7, 8, 10, 12] : [0, 2, 4, 5, 7, 9, 11, 12];
    if (k > 1) AU.sweep(t, spb, 500 * Math.pow(9, x), 500 * Math.pow(9, x + .125), .02 + .13 * x, .02 + .13 * (x + .125));
    else { AU.sweep(t, spb * .3, 4500, 6500, .15, .001); return; } // 숨 멎는 한 박
    const n = k > 4 ? 2 : 4;
    for (let i = 0; i < n; i++) { const q = t + i * spb / n, v = x + i / n / 8; AU.pluck(ch[0] + 12 + scale[8 - k], q, .1 + .16 * v, m, .55, i % 2 ? .3 : -.3); if (k <= 4 || i === 0) AU.noise(q, .06 + .14 * v, .06, 1800); }
    AU.kick(t, .34 + .2 * x); if (k <= 4) AU.kick(t + spb / 2, .3 + .2 * x);
  },
  // 터짐: p = 터진 뒤 지난 박자(0 → 7)
  burst(p, t, spb, ch, m) {
    if (p === 0) { AU.sub(t); AU.noise(t, .3, 1.3, 4200); [-12, 0, 4, 7, 12].forEach((_, i) => AU.pluck([ch[0] - 12, ch[0], ch[1], ch[2], ch[0] + 12][i], t + i * .012, .27, m, .6, (i - 2) * .2)); }
    AU.kick(t, p === 0 ? .68 : .5); if (p % 2) AU.noise(t, .2, .1, 1700); AU.noise(t + spb / 2, .09, .05);
    AU.pluck(ch[0] - 24, t, .42, m, .35); AU.pluck(ch[0] - 24, t + spb / 2, .36, m, .35);
    const mel = [ch[0], ch[2], ch[1], ch[2], ch[0] + 12, ch[2], ch[1] + 12, ch[2]];
    for (let i = 0; i < 2; i++) AU.pluck(mel[(p * 2 + i) % 8] + 12, t + i * spb / 2, .24, m, .65, i ? .25 : -.25);
  },
  noise(t, v) { AU.pluck(96, t, v * 2, AU.music, 0.9); },
  // 플레이어가 튕긴 소리: 세게 = 높은 음, 살살 = 낮은 화음 음
  playerNote(beat, strong) {
    const ch = this.chord(Math.floor(Math.max(0, beat) / 4));
    return strong ? ch[(Math.floor(beat) % 3)] + 12 : ch[Math.floor(beat) % 2] ;
  },
};
