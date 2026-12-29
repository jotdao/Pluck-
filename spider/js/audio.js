// 소리: 뜯는 현악기(카플러스-스트롱), 효과음, 울림. 노래는 song.js. 노래 시계 = actx.currentTime
'use strict';
const AU = {
  ctx: null, master: null, music: null, sfx: null, ks: new Map(), pk: null,
  vol: +(localStorage.getItem('sp-vol') ?? 0.8),
  ensure() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C({ latencyHint: 'interactive' });
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      this.master = this.ctx.createGain(); this.master.gain.value = this.vol; const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; const top = this.ctx.createGain(); top.gain.value = .93; this.master.connect(lim); lim.connect(top); top.connect(this.ctx.destination); // 크게 터질 때 찢어지지 않게
      this.music = this.ctx.createGain(); this.music.gain.value = 0.75; const trim = this.ctx.createGain(); trim.gain.value = .72; const lo = this.ctx.createBiquadFilter(), hi = this.ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 160; lo.gain.value = -2; hi.type = 'highshelf'; hi.frequency.value = 2200; hi.gain.value = 6; this.music.connect(lo); this.musicTo = lo; lo.connect(hi); hi.connect(trim); trim.connect(this.master); // 튕기는 소리가 노래 위로 들리게
      this.sfx = this.ctx.createGain(); this.sfx.gain.value = 1; this.sfx.connect(this.master);
      // 같은 방에서 울리는 느낌: 노래와 튕기는 소리를 한 울림에 섞음
      const sr = this.ctx.sampleRate, ir = this.ctx.createBuffer(2, Math.floor(sr * 1.7), sr);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { const s = i / sr; lp += (Math.random() * 2 - 1 - lp) * (.12 + .5 * Math.exp(-s * 4)); d[i] = s < .012 ? 0 : lp * Math.exp(-s * 3.6); } }
      const rv = this.ctx.createConvolver(), rs = this.ctx.createGain(), rx = this.ctx.createGain(), hp = this.ctx.createBiquadFilter(); rv.buffer = ir; rs.gain.value = .3; rx.gain.value = .2; hp.type = 'highpass'; hp.frequency.value = 220;
      trim.connect(rs); this.sfx.connect(rx); rs.connect(hp); rx.connect(hp); hp.connect(rv); rv.connect(this.master);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    return this.ctx;
  },
  // 노래 멈추기: 울리던 소리와 이미 예약한 소리를 짧게 줄여 없애고, 다음 노래는 새 길로 냄(옛 소리가 멈췄다 풀릴 때 중간부터 툭 튀어나오지 않게)
  hush() {
    const o = this.music, t = this.now(); if (!o) return; o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + .06); setTimeout(() => o.disconnect(), 400);
    this.music = this.ctx.createGain(); this.music.gain.value = .75; this.music.connect(this.musicTo);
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
    const P = sr / f, N = Math.max(2, Math.floor(P - .6)), fr = P - .5 - N, C = (1 - fr) / (1 + fr), L = Math.floor(sr * dur); // 소수점까지 맞춰야 높은 음이 안 어긋남
    const buf = c.createBuffer(1, L, sr), y = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < N; i++) { const n = Math.random() * 2 - 1; prev = prev + (n - prev) * (0.25 + bright * 0.7); y[i] = prev; }
    const damp = 0.996 - (1 - bright) * 0.004;
    let x1 = 0, o1 = 0;
    for (let i = N; i < L; i++) { const x = .5 * (y[i - N] + (i > N ? y[i - N - 1] : 0)) * damp; o1 = C * x + x1 - C * o1; x1 = x; y[i] = o1; }
    let pk = 0; for (let i = 0; i < N * 4 && i < L; i++) pk = Math.max(pk, Math.abs(y[i]));
    const g = 0.9 / (pk || 1); for (let i = 0; i < L; i++) y[i] *= g;
    for (let i = L - 2000; i < L; i++) if (i > 0) y[i] *= (L - i) / 2000;
    this.ks.set(key, buf); return buf;
  },
  pluck(midi, t, vol = 0.5, out, bright = 0.5, pan = 0, len = 0) { // len을 주면 그만큼만 울리고 손끝으로 톡 막음
    const c = this.ctx; if (!c) return;
    const pk = this.pk; // 곡마다 다른 줄 소리(song.js BAND의 pk)
    if (pk && SND.on[pk[0]]) {
      const go = (m, v) => SND.play(pk[0], m, t, v, out || this.sfx, pan, 900 * 2 ** (bright * 4.2) * pk[2], len, len && .025);
      if (pk[3]) go(midi - 12, vol * pk[1] * pk[3]); return go(midi, vol * pk[1]);
    }
    if (SND.on.guitar) return SND.play('guitar', midi, t, vol, out || this.sfx, pan, 900 * 2 ** (bright * 4.2), len, len && .025); // 진짜 기타 녹음(다 받기 전에는 아래 계산한 소리)
    const s = c.createBufferSource(); s.buffer = this.pluckBuf(midi, bright);
    const g = c.createGain(); g.gain.value = vol; if (len) g.gain.setTargetAtTime(0, t + len, .025);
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
  sub(t, f = 41) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .22); g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + 1); o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 1.05); }, // 터질 때 바닥을 울리는 소리(그 화음의 뿌리음으로 떨어짐)
  shot(buf, t, vol, out, pan = 0) { // 미리 계산한 소리 하나 울리기
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g);
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    node.connect(out || this.sfx); s.start(Math.max(t, c.currentTime));
  },
  pad(notes, t, dur, v, cut, duck) { // 뒤에 깔리는 화음. duck = 한 박 길이(북이 칠 때마다 살짝 물러남)
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), d = c.createGain(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .14); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .3);
    if (duck) for (let q = 0; q < dur - .01; q += duck) { d.gain.setValueAtTime(.45, t + q); d.gain.linearRampToValueAtTime(1, t + q + duck * .55); }
    f.connect(g); g.connect(d); d.connect(this.music);
    for (const m of notes) for (const e of [-5, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((m - 69) / 12); o.detune.value = e; o.connect(f); o.start(t); o.stop(t + dur + .32); }
  },
  // 효과음
  bump() { const c = this.ensure(), t = c.currentTime; const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.15); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.22); this.noise2(t, 0.18, 0.12, 900); },
  noise2(t, v, dur, hp) { const c = this.ctx; if (!this._nb) this.noise(t, 0.0001); const s = c.createBufferSource(); s.buffer = this._nb; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + dur + 0.02); },
  splash(m = 91) { const c = this.ensure(), t = c.currentTime; this.noise2(t, 0.3, 0.25, 2500); this.pluck(m, t, 0.12, this.sfx, 0.9); },
  tick() { const c = this.ensure(), t = c.currentTime; this.pluck(84, t, 0.18, this.sfx, 0.8); },
  paper() { const c = this.ensure(), t = c.currentTime; this.noise2(t, 0.12, 0.06, 3500); },
};

// 진짜 악기 녹음(snd/, 모두 CC0): 몇 음만 받아 두고 사이 음은 가까운 녹음의 빠르기를 살짝 바꿔 냄. 숫자 = 음 높이: 녹음이 어긋난 정도(센트)
const PACK = { sax: { 50: [0, 106623], 54: [106623, 213246], 58: [213246, 319869], 62: [319869, 426492], 66: [426492, 533115], 70: [533115, 639738], 74: [639738, 746361], 79: [746361, 852984] }, trumpet: { 53: [0, 98264], 57: [98264, 196528], 60: [196528, 294792], 63: [294792, 393056], 65: [393056, 491320], 67: [491320, 589584], 70: [589584, 687848], 74: [687848, 786112], 77: [786112, 884376], 81: [884376, 982640], 84: [982640, 1080904] }, mute: { 58: [0, 98264], 60: [98264, 196528], 63: [196528, 294792], 68: [294792, 393056], 70: [393056, 491320], 74: [491320, 589584], 77: [589584, 687848], 81: [687848, 786112] }, bone: { 39: [0, 90950], 46: [90950, 181900], 50: [181900, 272850], 53: [272850, 363800], 60: [363800, 454750], 63: [454750, 545700] }, tuba: { 34: [0, 36615], 39: [36615, 75320], 41: [75320, 114025], 46: [114025, 152730], 50: [152730, 183076], 53: [183076, 221781] }, clar: { 50: [0, 98264], 53: [98264, 196528], 58: [196528, 294792], 62: [294792, 393056], 65: [393056, 491320], 70: [491320, 589584], 74: [589584, 687848], 77: [687848, 786112], 82: [786112, 884376], 86: [884376, 982640] }, accord: { 50: [0, 64827], 54: [64827, 138014], 57: [138014, 205976], 60: [205976, 284387], 64: [284387, 361753], 67: [361753, 451658], 71: [451658, 526934], 74: [526934, 581312], 79: [581312, 640915] }, harpsi: { 36: [0, 82591], 40: [82591, 165182], 44: [165182, 247773], 48: [247773, 330364], 52: [330364, 412955], 56: [412955, 495546], 60: [495546, 578137], 64: [578137, 660728], 68: [660728, 743319], 72: [743319, 825910], 76: [825910, 908501], 80: [908501, 991092], 84: [991092, 1073683] }, fullorg: { 45: [0, 98264], 48: [98264, 196528], 51: [196528, 294792], 54: [294792, 393056], 57: [393056, 491320], 60: [491320, 589584], 63: [589584, 687848], 66: [687848, 786112], 69: [786112, 884376], 72: [884376, 982640], 75: [982640, 1080904], 78: [1080904, 1179168], 81: [1179168, 1277432], 84: [1277432, 1375696] }, pedal: { 24: [0, 98264], 27: [98264, 196528], 30: [196528, 294792], 33: [294792, 393056], 36: [393056, 491320], 39: [491320, 589584], 42: [589584, 687848], 45: [687848, 786112], 48: [786112, 884376], 51: [884376, 982640], 54: [982640, 1080904] }, zither: { 47: [0, 106623], 49: [106623, 213246], 51: [213246, 319869], 54: [319869, 426492], 56: [426492, 533115], 59: [533115, 639738], 61: [639738, 746361], 63: [746361, 852984], 66: [852984, 959607], 68: [959607, 1066230], 71: [1066230, 1140461], 73: [1140461, 1214692], 75: [1214692, 1288923], 78: [1288923, 1363154], 80: [1363154, 1437385], 83: [1437385, 1511616] }, banjo: { 50: [0, 58558], 54: [58558, 117116], 57: [117116, 175674], 61: [175674, 234232], 64: [234232, 292790], 67: [292790, 351348], 71: [351348, 409906], 74: [409906, 468464], 78: [468464, 527022], 81: [527022, 581400] }, harp: { 41: [0, 106623], 45: [106623, 213246], 48: [213246, 319869], 52: [319869, 426492], 55: [426492, 533115], 59: [533115, 639738], 62: [639738, 746361], 65: [746361, 852984], 69: [852984, 959607], 72: [959607, 1066230], 76: [1066230, 1172853], 79: [1172853, 1279476], 83: [1279476, 1386099], 86: [1386099, 1492722], 89: [1492722, 1599345], 93: [1599345, 1705968], 98: [1705968, 1812591], 101: [1812591, 1888912] }, pizz: { 55: [0, 42885], 60: [42885, 85770], 64: [85770, 128655], 67: [128655, 171540], 72: [171540, 214425], 76: [214425, 257310], 79: [257310, 300195], 88: [300195, 343080], 93: [343080, 381785] }, vlapizz: { 48: [0, 82591], 52: [82591, 125476], 55: [125476, 208067], 59: [208067, 290658], 62: [290658, 373249], 65: [373249, 419268], 69: [419268, 460063], 72: [460063, 496678], 76: [496678, 545832], 79: [545832, 590806], 83: [590806, 613837], 86: [613837, 632689] }, celpizz: { 36: [0, 50199], 40: [50199, 100398], 43: [100398, 150597], 47: [150597, 200796], 50: [200796, 250995], 53: [250995, 301194], 57: [301194, 351393], 60: [351393, 401592], 64: [401592, 451791] }, celspic: { 36: [0, 34525], 40: [34525, 69050], 43: [69050, 103575], 47: [103575, 138100], 50: [138100, 172625], 53: [172625, 207150], 57: [207150, 241675], 60: [241675, 276200], 64: [276200, 310725] }, vlens: { 55: [0, 130656], 57: [130656, 261312], 59: [261312, 391968], 62: [391968, 522624], 66: [522624, 653280], 69: [653280, 783936], 72: [783936, 914592], 76: [914592, 1045248], 79: [1045248, 1175904], 83: [1175904, 1306560], 86: [1306560, 1437216] }, egclean: { 40: [0, 90950], 45: [90950, 181900], 48: [181900, 272850], 52: [272850, 363800], 55: [363800, 454750], 59: [454750, 545700], 64: [545700, 636650], 67: [636650, 727600], 71: [727600, 818550], 74: [818550, 909500], 77: [909500, 1000450], 80: [1000450, 1091400], 85: [1091400, 1182350] }, egdist: { 40: [0, 106623], 45: [106623, 213246], 48: [213246, 319869], 52: [319869, 426492], 55: [426492, 533115], 59: [533115, 639738], 64: [639738, 746361], 67: [746361, 852984], 71: [852984, 959607], 74: [959607, 1066230], 77: [1066230, 1172853], 80: [1172853, 1279476], 85: [1279476, 1386099] }, ebass: { 25: [0, 66917], 28: [66917, 133834], 30: [133834, 200751], 33: [200751, 267668], 36: [267668, 334585], 39: [334585, 401502], 42: [401502, 468419], 45: [468419, 535336], 48: [535336, 602253], 51: [602253, 669170], 54: [669170, 736087] }, pbass: { 28: [0, 66917], 30: [66917, 133834], 32: [133834, 200751], 34: [200751, 267668], 36: [267668, 334585], 38: [334585, 401502], 40: [401502, 468419], 45: [468419, 535336] }, timp: { 37: [0, 90950], 40: [90950, 181900], 42: [181900, 272850] }, jz: { kick: [0, 26166], snare: [26166, 49197], snare2: [49197, 70139], rim: [70139, 84811], ride: [84811, 151728], ride2: [151728, 218645], foot: [218645, 231227], hat: [231227, 241720], hat2: [241720, 252213], open: [252213, 278379], crash: [278379, 385002], tom: [385002, 419527], brush: [419527, 436289], brush2: [436289, 453051], stir: [453051, 479217] }, rk: { kick: [0, 23031], snare: [23031, 46062], snare2: [46062, 69093], hat: [69093, 78541], hat2: [78541, 87989], open: [87989, 118335], crash: [118335, 224958], tom: [224958, 251124], tomlo: [251124, 285649] }, mc: { kick: [0, 47064], snare: [47064, 65916], snare2: [65916, 82678], rim: [82678, 99440], clash: [99440, 173671], tamb: [173671, 188343] } }; // 악기 하나 = 파일 하나. [시작, 끝] 바이트(art/sound_src/genre/pack.py가 씀)
const SND = {
  on: {}, buf: {},
  gain: { piano: 1.9, guitar: .95, vib: 1.8, violin: 2.4, bass: 2.1, strings: 4.6, sax: 2.5, trumpet: 2.2, mute: 2, bone: 2.4, tuba: 1.5, clar: 2.4, accord: 2.3, harpsi: 2.4, fullorg: 2.2, pedal: 1.5, zither: 2.4, banjo: 2.4, harp: 2.5, pizz: 2.5, vlapizz: 2.5, celpizz: 2, celspic: 2.2, vlens: 2.6, egclean: 2.2, egdist: 2.1, ebass: 1.6, pbass: 1.6, timp: 2.6, kick: 2.5, snare: 1.1, rim: 1.2, clap: 1.2, hat: .42, open: .85, crash: 1.25, swell: 1,
    jz_kick: 2.3, jz_snare: 1.3, jz_snare2: 1.4, jz_rim: 1.5, jz_ride: 1.3, jz_ride2: .83, jz_foot: .75, jz_hat: 1.4, jz_hat2: 1.7, jz_open: 1.2, jz_crash: 1.2, jz_tom: 2, jz_brush: 1.1, jz_brush2: 1.05, jz_stir: .6,
    rk_kick: 3.3, rk_snare: 1.25, rk_snare2: 1.12, rk_hat: .8, rk_hat2: .82, rk_open: .9, rk_crash: 1.3, rk_tom: 1.6, rk_tomlo: 1.9, mc_kick: 3, mc_snare: 1.1, mc_snare2: .95, mc_rim: .8, mc_clash: 1.1, mc_tamb: .4 },
  atk: { violin: .02, strings: .16, vlens: .08, sax: .012, trumpet: .008, mute: .012, bone: .012, clar: .015, accord: .01, fullorg: .012, pedal: .012 },
  rel: { piano: .16, violin: .08, strings: .14, vlens: .12, sax: .05, trumpet: .04, mute: .05, bone: .05, tuba: .05, clar: .05, accord: .035, fullorg: .05, pedal: .07, egclean: .05, egdist: .035, ebass: .05, pbass: .04, bass: .06, banjo: .03, harp: .2 }, // 소리가 차오르는 시간, 손을 뗀 뒤 잦아드는 빠르기(초)
  set: {
    piano: { 24: -8, 28: -8, 32: -6, 36: -1, 40: -5, 44: 0, 48: 0, 52: -3, 56: -3, 60: -2, 64: -2, 68: 0, 72: 0, 76: 1, 80: 0, 84: 3 },
    guitar: { 40: -1, 43: 4, 47: 4, 50: 1, 53: 1, 56: 5, 59: 7, 62: 8, 65: 3, 67: 3, 71: 14, 74: 10, 77: -2, 80: -3, 83: 2 },
    bass: { 36: -35, 38: 8, 40: 1, 42: -1, 44: 0, 45: 8, 49: 4, 52: 2, 56: -29, 59: -13 }, // 콘트라베이스 뜯기
    drum: { kick: 0, snare: 0, rim: 0, clap: 0, hat: 0, open: 0, crash: 0, swell: 0 },
    vib: { 64: 0, 67: 0, 71: 0, 74: 0, 77: 0, 81: 0, 84: 0, 88: 0 }, // 비브라폰
    violin: { 60: 21, 64: 6, 67: -3, 72: -2, 76: 5, 79: 4, 84: -9, 88: 14 },
    strings: { 47: 2, 53: 2, 57: -4, 62: -12, 65: -1 }, // 첼로 둘, 비올라 둘(여럿이 같이 켬)
    // 장르별 악기(2026-12-28)
    sax: { 50: 2, 54: 3, 58: -10, 62: 9, 66: -13, 70: 0, 74: 3, 79: 2 },
    trumpet: { 53: 5, 57: -7, 60: -4, 63: -1, 65: 6, 67: -2, 70: -1, 74: -5, 77: 3, 81: -4, 84: -3 },
    mute: { 58: -1, 60: 4, 63: 0, 68: -2, 70: -3, 74: 3, 77: 2, 81: -1 },
    bone: { 39: 0, 46: 0, 50: 0, 53: 0, 60: 0, 63: 0 },
    tuba: { 34: -25, 39: 0, 41: -4, 46: -13, 50: -6, 53: -3 },
    clar: { 50: -1, 53: -1, 58: 1, 62: -2, 65: 2, 70: 2, 74: 2, 77: 3, 82: 5, 86: 6 },
    accord: { 50: 29, 54: 7, 57: 23, 60: 17, 64: 17, 67: 15, 71: 14, 74: 16, 79: 7 },
    harpsi: { 36: 9, 40: 0, 44: 3, 48: 5, 52: 5, 56: 8, 60: 5, 64: 5, 68: 4, 72: 4, 76: 4, 80: 2, 84: 4 },
    fullorg: { 45: 1, 48: 3, 51: 2, 54: 2, 57: -1, 60: 0, 63: -3, 66: 0, 69: 0, 72: -1, 75: -3, 78: 0, 81: -1, 84: -1 },
    pedal: { 24: -5, 27: -2, 30: 1, 33: -2, 36: -3, 39: 0, 42: -1, 45: -2, 48: -4, 51: -1, 54: -3 },
    zither: { 47: 4, 49: 6, 51: 15, 54: 20, 56: 12, 59: 8, 61: 9, 63: 4, 66: 2, 68: -1, 71: 1, 73: 0, 75: 0, 78: 2, 80: 0, 83: -8 },
    banjo: { 50: 7, 54: 1, 57: 5, 61: 6, 64: -1, 67: 3, 71: 1, 74: 3, 78: 2, 81: 0 },
    harp: { 41: -2, 45: 3, 48: 0, 52: 2, 55: -3, 59: -8, 62: -13, 65: 0, 69: -9, 72: -9, 76: -12, 79: -9, 83: -13, 86: -13, 89: -13, 93: -19, 98: -10, 101: -30 },
    pizz: { 55: -13, 60: -23, 64: -18, 67: -12, 72: -2, 76: 5, 79: 0, 88: -11, 93: -22 },
    vlapizz: { 48: -8, 52: -8, 55: 5, 59: -14, 62: -4, 65: -7, 69: -3, 72: -7, 76: 0, 79: 3, 83: -1, 86: -21 }, // 비올라 여럿이 뜯기(1장 줄 소리)
    celpizz: { 36: -2, 40: 4, 43: -6, 47: -2, 50: -1, 53: 2, 57: 1, 60: 3, 64: -1 },
    celspic: { 36: 6, 40: -5, 43: -1, 47: 8, 50: -1, 53: 4, 57: 2, 60: 11, 64: -2 },
    vlens: { 55: 1, 57: 1, 59: 0, 62: 0, 66: 3, 69: 2, 72: 0, 76: 0, 79: -1, 83: 1, 86: 1 },
    egclean: { 40: 7, 45: 10, 48: 7, 52: 8, 55: 6, 59: 3, 64: -1, 67: 1, 71: 1, 74: 4, 77: 3, 80: 2, 85: -3 },
    egdist: { 40: 5, 45: 9, 48: 6, 52: 9, 55: 1, 59: 3, 64: -2, 67: 1, 71: 1, 74: 3, 77: 2, 80: 2, 85: -4 },
    ebass: { 25: 18, 28: 29, 30: 11, 33: 1, 36: -4, 39: -3, 42: 3, 45: 8, 48: 11, 51: 9, 54: -7 },
    pbass: { 28: 19, 30: 30, 32: 20, 34: 11, 36: 10, 38: 7, 40: 4, 45: 8 },
    timp: { 37: 33, 40: 23, 42: 42 },
    jz: { kick: 0, snare: 0, snare2: 0, rim: 0, ride: 0, ride2: 0, foot: 0, hat: 0, hat2: 0, open: 0, crash: 0, tom: 0, brush: 0, brush2: 0, stir: 0 }, // 재즈 북(3·6·9장)
    rk: { kick: 0, snare: 0, snare2: 0, hat: 0, hat2: 0, open: 0, crash: 0, tom: 0, tomlo: 0 }, // 록 북(7장)
    mc: { kick: 0, snare: 0, snare2: 0, rim: 0, clash: 0, tamb: 0 }, // 행진 북(5장)
  },
  // 처음엔 어디서나 쓰는 것만(기타·피아노·북), 나머지는 그 장을 할 때 받음(need)
  async load() { await Promise.all(['guitar', 'piano'].map(n => this.get(n))); await this.get('drum'); },
  job: {}, pack: {},
  get(n) { return this.on[n] ? Promise.resolve() : this.job[n] ||= Promise.all(Object.keys(this.set[n]).map(m => this.one(n, m))).then(() => { if (this.want && !this.want.includes(n) && !['guitar', 'piano', 'drum'].includes(n)) delete this.buf[n]; else this.on[n] = true; }).catch(() => {}).then(() => { delete this.job[n]; delete this.pack[n]; }); }, // 한 악기를 못 받아도 나머지는 씀
  // 녹음을 두 배 촘촘하게(96k) 풀어 둠: 브라우저는 음 높이를 바꿔 틀 때 점 사이를 직선으로만 이어서, 44.1k 그대로면 높은 소리가 깎이고 거칠어짐
  fine(C) { try { return new C(2, 1, 96000); } catch (e) { return new C(2, 1, 44100); } },
  async one(n, m) {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = this.dec ||= this.fine(C), drum = n === 'drum' || isNaN(m); // 소리 허락(첫 손길) 전에도 풀어 둘 수 있음
    const url = PACK[n] ? `snd/${n}.mp3` : `snd/${n}_${m}.mp3`, load = () => fetch(url).then(f => { if (!f.ok) throw new Error(url); return f.arrayBuffer(); }), d = PACK[n] ? (await (this.pack[n] ||= load().catch(load))).slice(...PACK[n][m]) : await load().catch(load), b = await new Promise((y, x) => dec.decodeAudioData(d, y, x));
    const y = b.getChannelData(0); let pk = 0, i = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); if (m !== 'swell') while (Math.abs(y[i]) < pk * (n === 'guitar' ? .12 : .04)) i++;
    (this.buf[n] ||= {})[m] = { b, at: Math.max(0, i / b.sampleRate - .001) }; // 앞의 빈틈을 건너뛰어 박자가 안 밀리게
  },
  // 이 장의 악기를 받음. keep이면 다른 장의 악기는 버림(휴대폰 메모리)
  // 일기장에서 장을 넘겨 볼 때: 잠깐 머문 장의 악기만 미리 받고, 다른 장의 악기는 내려놓음(9장을 다 넘겨 보면 악기 전부가 메모리에 쌓였음)
  soon(st) { clearTimeout(this.wait); this.wait = setTimeout(() => this.need(st, true), 350); },
  need(st, keep) {
    clearTimeout(this.wait); this.boot(); const W = BAND[st], u = [...W.use]; this.want = u; if (keep) for (const n of Object.keys(this.on)) if (!u.includes(n) && !['guitar', 'piano', 'drum'].includes(n)) { delete this.on[n]; delete this.buf[n]; }
    return Promise.all([this.ready, ...u.map(n => this.get(n))]);
  },
  // len을 주면 그만큼 누르고 있다가 손을 뗌
  play(n, midi, t, vol, out, pan = 0, cut = 0, len = 0, off = 0) {
    const c = AU.ctx, m = Object.keys(this.set[n]).reduce((a, b) => Math.abs(b - midi) < Math.abs(a - midi) ? b : a), { b, at } = this.buf[n][m];
    const s = c.createBufferSource(), g = c.createGain(), v = vol * this.gain[n], atk = this.atk[n], rel = off || this.rel[n] || .16; s.buffer = b; s.playbackRate.value = 2 ** ((midi - m - this.set[n][m] / 100) / 12); t = Math.max(t, c.currentTime);
    if (atk) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); } else g.gain.setValueAtTime(v, t); if (len) g.gain.setTargetAtTime(0, t + Math.max(len, atk || 0), rel);
    let node = s; const to = x => { node.connect(x); node = x; };
    if (cut && cut < 12000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .3; to(f); }
    to(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; to(p); }
    node.connect(out); s.start(t, at); if (len) s.stop(t + len + rel * 8);
  },
  // 북·손뼉·심벌. 못 받았으면 계산한 소리로
  drum(n, t, vol, out, pan = 0) { this.on.drum ? this.cue(n, t, vol, out, pan) : AU.shot(INST.buf(n), t, vol, out, pan); },
  cue(n, t, vol, out, pan = 0, skip = 0, kit = 'drum') {
    const c = AU.ctx, { b, at } = this.buf[kit][n], s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol * this.gain[kit === 'drum' ? n : kit + '_' + n]; s.connect(g);
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    node.connect(out || AU.sfx); s.start(Math.max(t, c.currentTime), at + skip);
  },
  // 장르 북: 그 북 세트에 없는 소리는 기본 북으로. 이름 뒤에 2가 붙은 녹음이 있으면 번갈아(기관총처럼 들리지 않게)
  hit(kit, n, t, vol, out, pan = 0) {
    if (!kit || !this.on[kit] || !(n in this.set[kit])) { const b = { ride: 'hat', foot: 'hat', tamb: 'hat', brush: 'snare', stir: '', clash: 'crash', tom: 'kick', tomlo: 'kick' }[n] ?? n; return b && this.drum(b, t, vol, out, pan); }
    const two = n + '2' in this.set[kit] && (this.alt = !this.alt); this.cue(two ? n + '2' : n, t, vol, out, pan, 0, kit);
  },
  // 심벌이 스르르 커져서 dur초 뒤에 꼭대기가 되게(녹음의 꼭대기는 3.8초)
  swell(t, dur, vol, out) { this.cue('swell', t + Math.max(0, dur - 3.8), vol, out, 0, Math.max(0, 3.8 - dur)); },
};
// 첫 화면과 곧 볼 그림을 받은 뒤에 시작함(ui.js warmUp). 레벨을 시작하면 바로 시작(need). 못 받으면 계산한 소리로 그대로 감
SND.ready = new Promise(r => { SND.go = r; }); SND.boot = () => { if (SND.up) return; SND.up = 1; SND.load().catch(() => {}).then(SND.go); };
