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
      this.master = this.ctx.createGain(); this.master.gain.value = this.vol; const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; this.master.connect(lim); lim.connect(this.ctx.destination); // 크게 터질 때 찢어지지 않게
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
const PACK = { sax: { 50: [0, 117141], 54: [117141, 222413], 58: [222413, 341311], 62: [341311, 459176], 66: [459176, 555589], 70: [555589, 672384], 74: [672384, 807390], 79: [807390, 931063] }, trumpet: { 53: [0, 109468], 57: [109468, 222266], 60: [222266, 332341], 63: [332341, 448586], 65: [448586, 555307], 67: [555307, 661367], 70: [661367, 768786], 74: [768786, 878538], 77: [878538, 994724], 81: [994724, 1115903], 84: [1115903, 1210059] }, mute: { 58: [0, 143822], 60: [143822, 268206], 63: [268206, 405796], 68: [405796, 559072], 70: [559072, 728694], 74: [728694, 892536], 77: [892536, 1053206], 81: [1053206, 1198899] }, bone: { 39: [0, 93497], 46: [93497, 175642], 50: [175642, 262505], 53: [262505, 354846], 60: [354846, 443326], 63: [443326, 539191] }, tuba: { 34: [0, 29666], 39: [29666, 59040], 46: [59040, 87250], 50: [87250, 113883], 53: [113883, 142517] }, clar: { 50: [0, 121663], 53: [121663, 230358], 58: [230358, 338596], 62: [338596, 440246], 65: [440246, 541636], 70: [541636, 642206], 74: [642206, 752774], 77: [752774, 870834], 82: [870834, 985074], 86: [985074, 1084142] }, accord: { 50: [0, 81255], 54: [81255, 176326], 57: [176326, 265594], 60: [265594, 370010], 64: [370010, 472147], 67: [472147, 588526], 71: [588526, 678688], 74: [678688, 747178], 79: [747178, 821022] }, harpsi: { 36: [0, 81032], 40: [81032, 160377], 44: [160377, 241273], 48: [241273, 320147], 52: [320147, 393032], 56: [393032, 468045], 60: [468045, 540053], 64: [540053, 616065], 68: [616065, 681653], 72: [681653, 753489], 76: [753489, 817274], 80: [817274, 879706], 84: [879706, 945159] }, fullorg: { 45: [0, 100100], 51: [100100, 205144], 57: [205144, 316998], 63: [316998, 421687], 69: [421687, 528901], 75: [528901, 639486], 81: [639486, 748640] }, pedal: { 24: [0, 101126], 27: [101126, 198604], 30: [198604, 297226], 33: [297226, 403109], 36: [403109, 506928], 39: [506928, 613541], 42: [613541, 719099], 45: [719099, 826533], 48: [826533, 937252], 51: [937252, 1051864], 54: [1051864, 1166773] }, zither: { 47: [0, 56399], 49: [56399, 113354], 51: [113354, 169480], 54: [169480, 230020], 56: [230020, 291019], 59: [291019, 350189], 61: [350189, 407482], 63: [407482, 467041], 66: [467041, 526193], 68: [526193, 581472], 71: [581472, 632621], 73: [632621, 681487], 75: [681487, 734887], 78: [734887, 785960], 80: [785960, 834893], 83: [834893, 880677] }, banjo: { 50: [0, 46149], 54: [46149, 81785], 57: [81785, 127033], 61: [127033, 172219], 64: [172219, 220842], 67: [220842, 264332], 71: [264332, 309963], 74: [309963, 357107], 78: [357107, 395645], 81: [395645, 429832] }, harp: { 41: [0, 79354], 45: [79354, 143851], 52: [143851, 217679], 59: [217679, 284590], 65: [284590, 343659], 69: [343659, 405882], 76: [405882, 463846], 83: [463846, 533958], 89: [533958, 597527], 93: [597527, 664766] }, pizz: { 55: [0, 37500], 60: [37500, 64650], 64: [64650, 98714], 67: [98714, 129466], 72: [129466, 156419], 76: [156419, 192433], 79: [192433, 221900], 88: [221900, 259296], 93: [259296, 289124] }, vlapizz: { 48: [0, 38972], 52: [38972, 64314], 55: [64314, 104879], 59: [104879, 141990], 62: [141990, 181207], 65: [181207, 208644], 69: [208644, 234230], 72: [234230, 259338], 76: [259338, 292720], 79: [292720, 320083], 83: [320083, 342272], 86: [342272, 363295] }, celpizz: { 36: [0, 31429], 40: [31429, 63647], 47: [63647, 96421], 53: [96421, 127093], 57: [127093, 159263], 64: [159263, 190454] }, celspic: { 36: [0, 26991], 40: [26991, 56538], 47: [56538, 86634], 53: [86634, 115713], 57: [115713, 146317], 64: [146317, 176953] }, vlens: { 55: [0, 159958], 59: [159958, 314503], 66: [314503, 485296], 72: [485296, 656603], 76: [656603, 835822], 83: [835822, 1018311] }, egclean: { 40: [0, 52007], 45: [52007, 108947], 48: [108947, 160669], 52: [160669, 217994], 55: [217994, 276459], 59: [276459, 338301], 64: [338301, 399490], 67: [399490, 460678], 71: [460678, 520418], 74: [520418, 579172], 77: [579172, 639239], 80: [639239, 695818], 85: [695818, 741517] }, egdist: { 40: [0, 88392], 45: [88392, 176990], 48: [176990, 266117], 52: [266117, 357808], 55: [357808, 450523], 59: [450523, 543971], 64: [543971, 633497], 67: [633497, 720862], 71: [720862, 807027], 74: [807027, 891443], 77: [891443, 977491], 80: [977491, 1066409], 85: [1066409, 1145397] }, ebass: { 28: [0, 40084], 30: [40084, 79632], 32: [79632, 119488], 34: [119488, 160148], 36: [160148, 201459], 38: [201459, 242915] }, pbass: { 28: [0, 45899], 30: [45899, 88079], 32: [88079, 130328], 34: [130328, 173939], 36: [173939, 217396], 38: [217396, 261270], 40: [261270, 304751] }, timp: { 37: [0, 56332], 40: [56332, 110945], 42: [110945, 168918] }, jz: { kick: [0, 20797], snare: [20797, 45599], snare2: [45599, 69223], rim: [69223, 89202], ride: [89202, 162540], ride2: [162540, 241981], foot: [241981, 263606], hat: [263606, 281338], hat2: [281338, 298719], open: [298719, 337853], crash: [337853, 456889], tom: [456889, 480877], brush: [480877, 504210], brush2: [504210, 527698], stir: [527698, 577632] }, rk: { kick: [0, 22704], snare: [22704, 49609], snare2: [49609, 76825], hat: [76825, 95950], hat2: [95950, 114939], open: [114939, 161707], crash: [161707, 281853], tom: [281853, 309581], tomlo: [309581, 343476] }, mc: { kick: [0, 25615], snare: [25615, 48897], snare2: [48897, 71604], rim: [71604, 93509], clash: [93509, 176841], tamb: [176841, 203434] } }; // 악기 하나 = 파일 하나. [시작, 끝] 바이트(art/sound_src/genre/pack.py가 씀)
const SND = {
  on: {}, buf: {},
  gain: { piano: 1.9, guitar: .95, vib: 1.8, violin: 2.4, bass: 2.1, strings: 4.6, sax: 2.5, trumpet: 2.2, mute: 2, bone: 2.4, tuba: 1.5, clar: 2.4, accord: 2.3, harpsi: 2.4, fullorg: 2.2, pedal: 1.5, zither: 2.4, banjo: 2.4, harp: 2.5, pizz: 2.5, vlapizz: 2.5, celpizz: 2, celspic: 2.2, vlens: 2.6, egclean: 2.2, egdist: 2.1, ebass: 1.6, pbass: 1.6, timp: 2.6, kick: 2.5, snare: 1.1, rim: 1.2, clap: 1.2, hat: .42, open: .85, crash: 1.25, swell: 1,
    jz_kick: 2.3, jz_snare: 1.3, jz_snare2: 1.4, jz_rim: 1.5, jz_ride: 1.3, jz_ride2: .83, jz_foot: .75, jz_hat: 1.4, jz_hat2: 1.7, jz_open: 1.2, jz_crash: 1.2, jz_tom: 2, jz_brush: 1.1, jz_brush2: 1.05, jz_stir: .6,
    rk_kick: 3.3, rk_snare: 1.25, rk_snare2: 1.12, rk_hat: .8, rk_hat2: .82, rk_open: .9, rk_crash: 1.3, rk_tom: 1.6, rk_tomlo: 1.9, mc_kick: 3, mc_snare: 1.1, mc_snare2: .95, mc_rim: .8, mc_clash: 1.1, mc_tamb: .4 },
  atk: { violin: .02, strings: .16, vlens: .08, sax: .012, trumpet: .008, mute: .012, bone: .012, clar: .015, accord: .01, fullorg: .012, pedal: .012 },
  rel: { piano: .16, violin: .08, strings: .14, vlens: .12, sax: .05, trumpet: .04, mute: .05, bone: .05, tuba: .05, clar: .05, accord: .035, fullorg: .05, pedal: .07, egclean: .05, egdist: .035, ebass: .05, pbass: .04, bass: .06, banjo: .03, harp: .2 }, // 소리가 차오르는 시간, 손을 뗀 뒤 잦아드는 빠르기(초)
  set: {
    piano: { 36: -1, 40: -5, 44: 0, 48: 0, 52: -3, 56: -3, 60: -2, 64: -2, 68: 0, 72: 0, 76: 1, 80: 0, 84: 3 },
    guitar: { 40: -1, 43: 4, 47: 4, 50: 1, 53: 1, 56: 5, 59: 7, 62: 8, 65: 3, 67: 3, 71: 14, 74: 10, 77: -2, 80: -3, 83: 2 },
    bass: { 36: -35, 38: 8, 40: 1, 42: -1, 44: 0, 45: 8, 49: 4, 52: 2, 56: -29, 59: -13 }, // 콘트라베이스 뜯기
    drum: { kick: 0, snare: 0, rim: 0, clap: 0, hat: 0, open: 0, crash: 0, swell: 0 },
    vib: { 64: 0, 67: 0, 71: 0, 74: 0, 77: 0, 81: 0, 84: 0, 88: 0 }, // 비브라폰
    violin: { 60: 21, 64: 6, 67: -3, 72: -2, 76: 5, 79: 4, 84: -9, 88: 14 },
    strings: { 53: 2, 57: -4, 62: -12, 65: -1 }, // 첼로 둘, 비올라 둘(여럿이 같이 켬)
    // 장르별 악기(2026-12-28)
    sax: { 50: 2, 54: 3, 58: -10, 62: 9, 66: -13, 70: 0, 74: 3, 79: 2 },
    trumpet: { 53: 5, 57: -7, 60: -4, 63: -1, 65: 6, 67: -2, 70: -1, 74: -5, 77: 3, 81: -4, 84: -3 },
    mute: { 58: -1, 60: 4, 63: 0, 68: -2, 70: -3, 74: 3, 77: 2, 81: -1 },
    bone: { 39: 0, 46: 0, 50: 0, 53: 0, 60: 0, 63: 0 },
    tuba: { 34: -25, 39: 0, 46: -13, 50: -6, 53: -3 },
    clar: { 50: -1, 53: -1, 58: 1, 62: -2, 65: 2, 70: 2, 74: 2, 77: 3, 82: 5, 86: 6 },
    accord: { 50: 29, 54: 7, 57: 23, 60: 17, 64: 17, 67: 15, 71: 14, 74: 16, 79: 7 },
    harpsi: { 36: 9, 40: 0, 44: 3, 48: 5, 52: 5, 56: 8, 60: 5, 64: 5, 68: 4, 72: 4, 76: 4, 80: 2, 84: 4 },
    fullorg: { 45: 1, 51: 2, 57: -1, 63: -3, 69: 0, 75: -3, 81: -1 },
    pedal: { 24: -5, 27: -2, 30: 1, 33: -2, 36: -3, 39: 0, 42: -1, 45: -2, 48: -4, 51: -1, 54: -3 },
    zither: { 47: 4, 49: 6, 51: 15, 54: 20, 56: 12, 59: 8, 61: 9, 63: 4, 66: 2, 68: -1, 71: 1, 73: 0, 75: 0, 78: 2, 80: 0, 83: -8 },
    banjo: { 50: 7, 54: 1, 57: 5, 61: 6, 64: -1, 67: 3, 71: 1, 74: 3, 78: 2, 81: 0 },
    harp: { 41: -2, 45: 3, 52: 2, 59: -8, 65: 0, 69: -9, 76: -12, 83: -13, 89: -13, 93: -19 },
    pizz: { 55: -13, 60: -23, 64: -18, 67: -12, 72: -2, 76: 5, 79: 0, 88: -11, 93: -22 },
    vlapizz: { 48: -8, 52: -8, 55: 5, 59: -14, 62: -4, 65: -7, 69: -3, 72: -7, 76: 0, 79: 3, 83: -1, 86: -21 }, // 비올라 여럿이 뜯기(1장 줄 소리)
    celpizz: { 36: -2, 40: 4, 47: -2, 53: 2, 57: 1, 64: -1 },
    celspic: { 36: 6, 40: -5, 47: 8, 53: 4, 57: 2, 64: -2 },
    vlens: { 55: 1, 59: 0, 66: 3, 72: 0, 76: 0, 83: 1 },
    egclean: { 40: 7, 45: 10, 48: 7, 52: 8, 55: 6, 59: 3, 64: -1, 67: 1, 71: 1, 74: 4, 77: 3, 80: 2, 85: -3 },
    egdist: { 40: 5, 45: 9, 48: 6, 52: 9, 55: 1, 59: 3, 64: -2, 67: 1, 71: 1, 74: 3, 77: 2, 80: 2, 85: -4 },
    ebass: { 28: 2, 30: 21, 32: 9, 34: 12, 36: 1, 38: -1 },
    pbass: { 28: 19, 30: 30, 32: 20, 34: 11, 36: 10, 38: 7, 40: 4 },
    timp: { 37: 33, 40: 23, 42: 42 },
    jz: { kick: 0, snare: 0, snare2: 0, rim: 0, ride: 0, ride2: 0, foot: 0, hat: 0, hat2: 0, open: 0, crash: 0, tom: 0, brush: 0, brush2: 0, stir: 0 }, // 재즈 북(3·6·9장)
    rk: { kick: 0, snare: 0, snare2: 0, hat: 0, hat2: 0, open: 0, crash: 0, tom: 0, tomlo: 0 }, // 록 북(7장)
    mc: { kick: 0, snare: 0, snare2: 0, rim: 0, clash: 0, tamb: 0 }, // 행진 북(5장)
  },
  // 처음엔 어디서나 쓰는 것만(기타·피아노·북), 나머지는 그 장을 할 때 받음(need)
  async load() { await Promise.all(['guitar', 'piano'].map(n => this.get(n))); await this.get('drum'); },
  job: {}, pack: {},
  get(n) { return this.on[n] ? Promise.resolve() : this.job[n] ||= Promise.all(Object.keys(this.set[n]).map(m => this.one(n, m))).then(() => { this.on[n] = true; }).catch(() => {}).then(() => { delete this.job[n]; delete this.pack[n]; }); }, // 한 악기를 못 받아도 나머지는 씀
  // 녹음을 두 배 촘촘하게(96k) 풀어 둠: 브라우저는 음 높이를 바꿔 틀 때 점 사이를 직선으로만 이어서, 44.1k 그대로면 높은 소리가 깎이고 거칠어짐
  fine(C) { try { return new C(2, 1, 96000); } catch (e) { return new C(2, 1, 44100); } },
  async one(n, m) {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = this.dec ||= this.fine(C), drum = n === 'drum' || isNaN(m); // 소리 허락(첫 손길) 전에도 풀어 둘 수 있음
    const url = PACK[n] ? `snd/${n}.flac` : `snd/${n}_${m}.flac`, load = () => fetch(url).then(f => { if (!f.ok) throw new Error(url); return f.arrayBuffer(); }), d = PACK[n] ? (await (this.pack[n] ||= load().catch(load))).slice(...PACK[n][m]) : await load().catch(load), b = await new Promise((y, x) => dec.decodeAudioData(d, y, x));
    const y = b.getChannelData(0); let pk = 0, i = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); if (m !== 'swell') while (Math.abs(y[i]) < pk * (n === 'guitar' ? .12 : .04)) i++;
    (this.buf[n] ||= {})[m] = { b, at: Math.max(0, i / b.sampleRate - .001) }; // 앞의 빈틈을 건너뛰어 박자가 안 밀리게
  },
  // 이 장의 악기를 받음. keep이면 다른 장의 악기는 버림(휴대폰 메모리)
  need(st, keep) {
    const W = BAND[st], u = [...W.use]; if (keep) for (const n of Object.keys(this.on)) if (!u.includes(n) && !['guitar', 'piano', 'drum'].includes(n)) { delete this.on[n]; delete this.buf[n]; }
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
SND.ready = SND.load().catch(() => {}); // 못 받으면 계산한 소리로 그대로 감
