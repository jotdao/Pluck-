// 도입부 컷 위에 겹쳐 그리는 살아 있는 그림: 줄(파동), 거미, 하트, 문틈을 엿보는 주인공, 마지막 컷의 튕기는 줄
// 배경 그림과 같은 칸(PC 960x600, 휴대폰 360x784)에 그려서 도트 크기가 똑같음. 자리는 cutdata.js
'use strict';
const CutFX = (() => {
  // 구운 그림자의 자리: [왼쪽, 위, 너비, 높이]
  const SHPOS = { sh_C2_eaves_pc: [272, 338, 69, 90], sh_C2_eaves_m: [83, 468, 50, 76], sh_C2_eavesb_pc: [437, 215, 29, 54], sh_C2_eavesb_m: [0, 357, 141, 120], sh_C2b_slack_pc: [236, 348, 72, 92], sh_C2b_slack_m: [83, 471, 53, 69], sh_C2b_slack_dark_pc: [268, 336, 81, 73], sh_C2b_slack_dark_m: [83, 473, 49, 71] };
  const CREAM = '#efe6da', INK = '#0d0a12', RED = '#c23039', im = {};
  let cv, c, W = 0, H = 0, k = '', name = '', D, S = null, raf = 0, last = 0, t = 0, onPluck = null;
  const load = n => im[n] || (im[n] = Object.assign(new Image(), { src: `art/${n}` }));
  const cvs = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const px = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  function path(P, col, w = 1) { // 한 칸짜리 점으로 잇는 선
    c.fillStyle = col;
    for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], [a, b] = P[i], m = Math.max(1, Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y)))); for (let j = 0; j <= m; j++) c.fillRect(Math.round(x + (a - x) * j / m), Math.round(y + (b - y) * j / m), w, w); } }

  // ---------- 그림 조각 ----------
  const spr = {}, HRT = {};
  // 장면마다 빛: x, y = 빛이 오는 쪽(화면에서), body = 몸 색 계단(그늘 → 빛 받는 쪽), rim = 빛 쪽 테, back = 그늘 쪽 테(어두운 배경에서도 모양이 보일 만큼만)
  const LIGHT = {
    day: { x: .62, y: -.78, body: [INK, '#1d1928', '#38333f', '#5a5462'], rim: CREAM, back: '#6a6672' },
    night: { x: .5, y: -.86, body: [INK, '#17141f', '#2a2634', '#403c4a'], rim: '#c9c3c8', back: '#6a6672' },
    window: { x: -.1, y: -1, body: [INK, '#1d1720', '#3a2c26', '#7a5a30'], rim: '#f0c45c', back: '#6a6672' }, // 노란 창을 등지고 앉음
    alley: { x: .5, y: -.86, body: [INK, INK, '#1d1928', '#2c2936'], rim: CREAM, back: '#8a858d' } };
  function spider(pose, w, eye, lt = LIGHT.day) { // 낙서 거미를 배경 칸 크기에 맞춰 줄이고, 장면의 빛으로 칠함: 빛 쪽은 밝고 배 밑은 가장 어두움
    const key = pose + w + eye + lt.rim + lt.body[3]; if (spr[key]) return spr[key]; const g = load(`D7_${pose}.webp`); if (!g.naturalWidth) return null;
    const h = Math.round(w * g.naturalHeight / g.naturalWidth), a = cvs(w + 2, h + 2), x = a.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(g, 1, 1, w, h);
    const I = x.getImageData(0, 0, w + 2, h + 2), d = I.data, n = (w + 2) * (h + 2), v = new Uint8Array(n);
    for (let i = 0; i < n; i++) v[i] = d[i * 4 + 3] < 105 ? 0 : d[i * 4] > 110 ? 2 : 1;
    const put = (i, s) => { const q = parseInt(s.slice(1), 16); d[i * 4] = q >> 16; d[i * 4 + 1] = q >> 8 & 255; d[i * 4 + 2] = q & 255; d[i * 4 + 3] = 255; };
    const Wd = w + 2, sol = (X, Y) => X >= 0 && Y >= 0 && X < Wd && Y < h + 2 && v[Y * Wd + X] > 0, deep = (X, Y, dx, dy, m) => { for (let q = 1; q <= m; q++) if (!sol(Math.round(X + dx * q), Math.round(Y + dy * q))) return q; return m + 1; }; // 그쪽으로 몇 칸 가면 몸 밖인지
    const tone = i => { const X = i % Wd, Y = i / Wd | 0, m = Math.max(3, w * .3 | 0), a = deep(X, Y, lt.x, lt.y, m), b = deep(X, Y, -lt.x, -lt.y, m), e = a / (a + b), q = a + b < w * .12 ? (a < 2 ? 2 : 0) : 3.4 * (1 - e * 1.55) + ((X + Y) & 1 ? .22 : -.22); return Math.max(0, Math.min(3, Math.round(q))); };
    for (let i = 0; i < n; i++) { if (v[i] === 1) put(i, lt.body[tone(i)]); else if (v[i] === 2) put(i, eye); else { const X = i % (w + 2); if ((X && v[i - 1]) || (X < w + 1 && v[i + 1]) || v[i - w - 2] || v[i + w + 2]) { const s = lt.x * (!!v[i - 1] - !!(X < w + 1 && v[i + 1])) + lt.y * (!!v[i - Wd] - !!v[i + Wd]); put(i, s > .1 ? lt.rim : lt.back); } else d[i * 4 + 3] = 0; } }
    x.putImageData(I, 0, 0); let b = h + 1; while (b > 0) { let s = 0; for (let X = 0; X < w + 2; X++) s |= v[b * (w + 2) + X]; if (s) break; b--; } a.foot = b; return spr[key] = a; }
  // 하트: 작은 크기는 한 칸씩 직접 찍은 본, 큰 것은 동그라미 둘 + 뾰족한 아래. 위쪽 홈이 또렷해야 하트로 읽히므로 폭은 늘 홀수
  const HMAP = { 5: '.#.#.|#####|#####|.###.|..#..', 7: '.##.##.|#######|#######|.#####.|..###..|...#...', 9: '.##...##.|####.####|#########|#########|.#######.|..#####..|...###...|....#....', 11: '.###...###.|#####.#####|#####.#####|###########|###########|.#########.|..#######..|...#####...|....###....|.....#.....', 13: '..##.....##..|.####...####.|######.######|######.######|#############|#############|.###########.|..#########..|...#######...|....#####....|.....###.....|......#......' };
  function heart(n, col = RED) {
    n = Math.max(5, n | 1); const key = n + col; if (HRT[key]) return HRT[key]; const M = HMAP[n]?.split('|'), c0 = n * .245, r = n * .262, tip = n * .93, mid = (n - 1) / 2;
    const on = (i, j) => { if (i < 0 || j < 0 || i >= n || j >= n) return false; if (M) return M[j]?.[i] === '#'; const x = Math.abs(i - mid), y = j + .5; if (Math.hypot(x - c0, y - r) <= r) return true; const q = r * 1.28; return y >= r * .98 && y <= tip && (y <= q ? x <= c0 + r * Math.sqrt(Math.max(0, 1 - ((y - r) / r) ** 2)) : x <= (c0 + r * .96) * Math.pow((tip - y) / (tip - q), .86)); };
    const a = cvs(n + 2, n + 2), x = a.getContext('2d');
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { if (on(i, j)) { x.fillStyle = col === RED ? (on(i + 1, j + 1) && on(i, j + 1) ? RED : '#8e1e2a') : col; x.fillRect(i + 1, j + 1, 1, 1); } else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) { x.fillStyle = CREAM; x.fillRect(i + 1, j + 1, 1, 1); } }
    if (col === RED) { const s = Math.max(1, Math.round(n / 8)); x.fillStyle = '#f4b8b0'; x.fillRect(Math.round(n * .2) + 1, Math.round(n * .16) + 1, s, s); }
    return HRT[key] = a; }
  const drawHeart = (x, y, n, a = 1, col) => { if (a <= 0) return; c.globalAlpha = a > .66 ? 1 : a > .33 ? .66 : .33; const g = heart(Math.max(5, Math.round(n)), col); c.drawImage(g, Math.round(x - g.width / 2), Math.round(y - g.height / 2)); c.globalAlpha = 1; };
  function drawSpider(o, x, y) { const g = spider(o.pose || 'stand', o.w, o.eye || '#f6f1e6', LIGHT[o.lt || 'day']); if (!g) return; const sq = o.sq || 0, w = g.width + Math.round(sq * 2), h = g.height - Math.round(sq * 2);
    c.save(); c.translate(Math.round(x), Math.round(y - (o.h || 0))); if (o.dir < 0) c.scale(-1, 1); c.drawImage(g, -Math.round(w / 2), -Math.round(g.foot * h / g.height) - (o.up || 0), w, h); c.restore(); }

  // ---------- 줄: 파동 방정식 ----------
  // 가속 = (빠르기)^2 x 휘어진 정도 - 마찰. 잘게 떨리는 것일수록 빨리 잦아듦
  class Silk {
    constructor(a, b, o) { Object.assign(this, { a, b, sag: 8, c: 170, damp: .5, visc: 6, n: 72, sponge: 0 }, o); const M = Math.hypot(b[0] - a[0], b[1] - a[1]); this.L ||= M; this.nx = -(b[1] - a[1]) / M; this.ny = (b[0] - a[0]) / M; if (this.ny < 0) { this.nx *= -1; this.ny *= -1; }
      const n = this.n; this.u = new Float32Array(n + 1); this.v = new Float32Array(n + 1); this.dx = this.L / n; this.h = Math.min(1 / 240, .55 * this.dx / this.c, .3 * this.dx * this.dx / this.visc); this.acc = 0; this.drive = null; }
    step(dt) { this.acc += dt; const { u, v, n, h, dx } = this, C = this.c * this.c / dx / dx, V = this.visc / dx / dx;
      while (this.acc >= h) { this.acc -= h;
        for (let i = 1; i < n; i++) { const e = Math.min(i, n - i) / n, g = this.damp + (e < this.sponge ? 26 * (1 - e / this.sponge) : 0); v[i] += (C * (u[i - 1] + u[i + 1] - 2 * u[i]) - g * v[i] + V * (v[i - 1] + v[i + 1] - 2 * v[i])) * h; }
        for (let i = 1; i < n; i++) u[i] += v[i] * h;
        const q = this.drive; if (q) { q.t += h; const e = q.t / q.T; if (e >= 1) this.drive = null; else { const i = Math.max(1, Math.min(n - 1, Math.round(q.s * n))); const y = q.amp * Math.sin(q.t * q.f * 6.283) * Math.sin(Math.PI * e); v[i] = (y - u[i]) / h * .3; u[i] = y; } } } }
    // 원근: 묶인 자리의 셋째 값(1m가 몇 칸인지)으로, 멀어질수록 물결·거미·하트가 작아지고 간격도 좁아짐. k = 가까운 끝을 1로 본 크기
    k(s) { const { a, b } = this; return a[2] ? 1 / ((1 - s) + s * a[2] / b[2]) : 1; }
    at(s) { s = Math.max(0, Math.min(1, s)); let wt = 0; for (const [q, m] of this.wt || []) wt += m * (s < q ? s / q : (1 - s) / (1 - q)); const f = s * this.n, i = Math.min(this.n - 1, f | 0), k = this.k(s), q = (this.u[i] * (1 - f + i) + this.u[i + 1] * (f - i)) * k, g = (this.sag * 4 * s * (1 - s) + wt) * k, e = this.a[2] ? s * k * this.a[2] / this.b[2] : s; return [this.a[0] + (this.b[0] - this.a[0]) * e + this.nx * q, this.a[1] + (this.b[1] - this.a[1]) * e + this.ny * q + g]; }
    kick(s, p, w = .02) { for (let i = 1; i < this.n; i++) v0(this, i, p * Math.exp(-((i / this.n - s) ** 2) / (2 * w * w))); }
    draw(col = '#fff4e8', sh = 'rgba(13,10,18,.75)') { const P = []; for (let i = 0; i <= this.n; i++) P.push(this.at(i / this.n)); if (sh) path(P.map(([x, y]) => [x + (Math.abs(this.ny) < .5 ? 1 : 0), y + (Math.abs(this.ny) < .5 ? 0 : 1)]), sh); path(P, col); if (this.a[2] > 100) path(P.filter((_, i) => this.k(i / this.n) > .72), col, 2); }
  }
  const v0 = (q, i, d) => { q.v[i] += d; };

  // ---------- 마음을 주고받는 한 쌍 ----------
  // 보내는 거미가 다리로 줄을 구르면 물결이 퍼지고, 하트가 그 물결과 같은 빠르기로 건너감
  class Pair {
    constructor(o) { Object.assign(this, { both: true, hs: 11, amp: 5, f: 5, rest: 1.1, w: 30 }, o); this.st = 'wait'; this.T = o.delay ?? .8; this.from = 0; this.pop = []; for (const p of this.P) Object.assign(p, { w: p.w || this.w, h: 0, vy: 0, sq: 0 }); this.silk.wt = this.P.filter(p => !p.at).map(p => [p.s, p.w * .07]); this.rest0 = this.P.map(p => this.silk.at(p.s)); }
    pos(i) { const p = this.P[i], q = this.silk.at(p.s); return p.at ? p.at : [q[0], q[1] + 1]; }
    wd(i) { const p = this.P[i]; return p.at ? p.w : Math.round(p.w * this.silk.k(p.s)); }
    hz(s) { return this.hs * this.silk.k(s); }
    top(i) { const [x, y] = this.pos(i), p = this.P[i]; return [x, y - this.wd(i) * .78 - this.hz(p.s) * .8 - p.h]; }
    step(dt) { const a = this.P[this.from], b = this.P[1 - this.from], q = this.silk, d = Math.sign(b.s - a.s); this.T -= dt; q.step(dt);
      for (const p of this.P) { p.sq *= Math.exp(-dt * 9); if (p.h > 0 || p.vy > 0) { p.vy -= p.w * 13 * dt; p.h += p.vy * dt; if (p.h <= 0) { p.h = 0; p.vy = 0; p.sq = 1.6; if (!p.at) q.kick(p.s, this.amp * 9); } } }
      for (const p of this.pop) p.t += dt; this.pop = this.pop.filter(p => p.t < 1.5);
      if (this.T > 0) { if (this.st === 'pump') a.sq = 1.5 * Math.max(0, Math.sin((this.pumpT += dt) * this.f * 6.283)); return this.st === 'go' && (this.hx += q.c * d * dt / q.L); }
      if (this.st === 'wait') { this.st = 'charge'; this.T = .75; }
      else if (this.st === 'charge') { this.st = 'pump'; this.pumpT = 0; this.T = .35; q.drive = { t: 0, T: .85, f: this.f, amp: this.amp, s: Math.max(.03, Math.min(.97, a.s)) }; }
      else if (this.st === 'pump') { this.st = 'go'; this.hx = a.s; this.T = Math.abs(b.s - a.s) * q.L / q.c; }
      else if (this.st === 'go') { if (b.cold) { this.st = 'cold'; this.T = 2.2; } else { this.st = 'got'; this.T = .5; b.vy = b.w * 3.2; b.h = .01; } }
      else if (this.st === 'got' || this.st === 'cold') { if (this.st === 'got') this.pop.push({ i: 1 - this.from, t: 0 }); this.st = 'wait'; this.T = this.rest; if (this.both) this.from = 1 - this.from; } }
    draw() { this.P.forEach((p, i) => { if (p.cast) castOn(p.cast, this.pos(i)[1] - p.h - this.rest0[i][1]); }); this.silk.draw(this.col, this.sh);
      this.P.forEach((p, i) => { const [x, y] = this.pos(i), w = this.wd(i); if (p.at) sillShade(x, y, w, p.h, p.lt === 'window' ? 1 : -1); else if (p.h < 2) under(this.silk, p.s, w); drawSpider({ ...p, w }, x, y); });
      const a = this.from, b = 1 - a, ease = x => x * x * (3 - 2 * x), mix = (p, q, e, up = 0) => [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e - up * 4 * e * (1 - e)], A = this.hz(this.P[a].s), B = this.hz(this.P[b].s);
      if (this.st === 'charge') { const e = 1 - this.T / .75, [x, y] = this.top(a); drawHeart(x, y, A * Math.min(1, .45 + e * .9), 1); }
      else if (this.st === 'pump') { const e = ease(1 - Math.max(0, this.T) / .35), [x, y] = mix(this.top(a), this.silk.at(this.P[a].s), e); drawHeart(x, y - A * .3 * e, A); }
      else if (this.st === 'go') { const [x, y] = this.silk.at(this.hx), h = this.hz(this.hx); drawHeart(x, y - h * .3, h); }
      else if (this.st === 'got') { const e = ease(1 - Math.max(0, this.T) / .5), [x, y] = mix(this.silk.at(this.P[b].s), this.top(b), e, 4); drawHeart(x, y, B * (1 + .35 * Math.sin(Math.PI * e))); }
      else if (this.st === 'cold') { const e = 1 - this.T / 2.2, [x, y] = this.silk.at(this.P[b].s); drawHeart(x, y - B * .3, B, 1.4 - e * 1.4, e > .35 ? '#7e7884' : undefined); }
      for (const p of this.pop) { const [x, y] = this.top(p.i), h = this.hz(this.P[p.i].s); drawHeart(x + Math.sin(p.t * 6) * 2, y - p.t * h * 1.1, h * 1.1, 1.6 - p.t); } }
  }

  // ---------- 그림자 ----------
  // 거미가 햇빛·달빛을 가려 옥상 난간과 벽에 지는 그림자. 입체 장면에서 빛을 따라 잰 모양(art/redraw2026/shadow2026/bake.py)이라 난간 모서리에서 꺾임. 거미 높이 다섯 가지(-24 ~ 24칸)를 가로로 이어 붙인 그림
  function castOn(n, dy) { const g = load(`${n}_${k}.webp`), R = SHPOS[`${n}_${k}`]; if (!g.naturalWidth || !R) return; const i = Math.max(0, Math.min(4, Math.round(2 - dy / 12))); c.drawImage(g, i * R[2], 0, R[2], R[3], R[0], R[1], R[2], R[3]); }
  // 창턱에 앉은 거미: 배 밑은 진하고, 빛 반대쪽으로 갈수록 옅게 번짐. 뛰면 작고 옅어짐. to = 1 앞쪽(창을 등짐), -1 왼쪽(해를 받음)
  function sillShade(x, y, w, h, to) { const f = Math.max(.45, 1 - h / (w * 1.6)), a = w * .5 * f, b = Math.max(2, w * .09), X0 = Math.round(x + (to < 0 ? -w * .08 : 0)), Y0 = Math.round(y);
    for (let j = -Math.ceil(b); j <= b; j++) for (let i = -Math.ceil(a); i <= a; i++) { const e = (i / a) ** 2 + (j / b) ** 2, X = X0 + i, Y = Y0 + j; if (e < .45 || e < 1 && (X + Y) & 1) px(X, Y, `rgba(13,10,18,${(e < .45 ? .62 : .5) * f})`); } }
  // 줄을 딛고 선 자리: 몸에 가려 줄도 어두워짐
  function under(S, s, w) { const [x] = S.at(s), P = []; for (let i = -40; i <= 40; i++) { const q = S.at(s + i / 400); if (Math.abs(q[0] - x) < w * .2) P.push(q); } path(P, '#6a6672', S.a[2] > 100 && S.k(s) > .72 ? 2 : 1); }

  // ---------- 장면 ----------
  const pc = () => k === 'pc';
  const SCN = {
    C2_eaves() { const p = new Pair({ silk: new Silk(D.a, D.b, { L: pc() ? 1000 : 900, sag: pc() ? 34 : 30, c: pc() ? 430 : 390, visc: 60, n: 110, sponge: .08 }), P: [{ s: .2, dir: 1, cast: 'sh_C2_eaves' }, { s: .86, dir: -1, cast: 'sh_C2_eavesb' }], w: pc() ? 104 : 84, hs: pc() ? 40 : 36, amp: pc() ? 20 : 17, f: 4.4 }); return { step: d => p.step(d), draw: () => p.draw() }; },
    C2b_slack() { const p = new Pair({ silk: new Silk(D.me, D.hisL, { L: pc() ? 1100 : 1000, sag: pc() ? 40 : 34, c: pc() ? 420 : 380, visc: 60, n: 110, sponge: .06 }), P: [{ s: .2, dir: 1, eye: '#e23a44', cast: 'sh_C2b_slack' }, { s: 1, at: D.his, dir: 1, cold: true, lt: 'window', w: pc() ? 44 : 38 }], both: false, w: pc() ? 104 : 84, hs: pc() ? 40 : 36, amp: pc() ? 20 : 17, f: 4.4, rest: 1 }); return { step: d => p.step(d), draw: () => p.draw() }; },
    C2b_slack_dark() { // 내 줄은 축 늘어져 가만히, 그의 다른 줄은 옆집과 바쁘게
      const mine = new Silk(D.me, D.hisL, { L: 1100, sag: pc() ? 120 : 100 }), me = { pose: 'curl', w: Math.round((pc() ? 92 : 76) * mine.k(.2)), eye: '#e23a44', dir: 1, lt: 'night' }; mine.wt = [[.2, pc() ? 8 : 7]];
      const p = new Pair({ silk: new Silk(D.hisR, D.otherL, { L: pc() ? 330 : 330, sag: pc() ? 12 : 4, c: pc() ? 230 : 220, visc: 16, n: 80, sponge: .04 }), P: [{ s: 0, at: D.his, dir: 1, lt: 'window', w: pc() ? 44 : 38 }, { s: 1, at: D.other, dir: -1, lt: 'window', w: pc() ? 34 : 34 }], hs: pc() ? 20 : 18, amp: pc() ? 9 : 8, f: 4.4, rest: .15, delay: .3 });
      return { step: d => p.step(d), draw() { castOn('sh_C2b_slack_dark', 0); mine.draw('#b0aab0'); under(mine, .2, me.w); const [x, y] = mine.at(.2); drawSpider(me, x, y + 3); p.draw(); } }; },
    C6_peek() { // 어두운 방 안, 문 뒤에 숨어 골목을 엿보는 뒷모습(사용자 그림). 좁은 문틈으로 둘씩 짝지은 거미들이 보임
      // 줄은 둘 다 그림 속 물건에 묶여 있음. 하나는 우리 집 처마(문 위, 화면 밖)에서 건너편 벽의 못으로 멀어지며 내려가고(가까운 쪽이 큼), 하나는 건너편 창턱 밑에 빨랫줄처럼 늘어짐
      // 주인공은 사용자가 만든 움직임(문을 짚고 기웃하며 틈으로 몸을 기울임) 30장, 가로 10장씩. 초당 8장(폰 보는 주인공과 같음). 다 기운 뒤에는 끝의 몇 장을 오가며 숨 쉬듯 있음
      const hero = load(`heropeek_${k}.webp`), N = 30, TAIL = 10, FPS = 8, WAIT = 1, HAND = pc() ? 147 : 130;
      let time = 0; const pose = () => { const i = Math.floor(Math.max(0, time - WAIT) * FPS); if (i < N) return i; const q = (i - N + 1) % (2 * TAIL); return N - 1 - (q <= TAIL ? q : 2 * TAIL - q); };
      const [near, sill, web] = pc()
        ? [{ a: [372, 48, 150], b: [523, 150, 72], P: [.595, .862], w: 34, hs: 15 }, { a: [414, 217], b: [526, 214], P: [.61, .87], w: 15, hs: 9 }, 9]
        : [{ a: [112, 92, 150], b: [257, 200, 72], P: [.655, .89], w: 30, hs: 14 }, { a: [231, 240], b: [326, 246], P: [.08, .25], w: 13, hs: 7 }, 8];
      const mk = (o, sag, amp, delay, rest) => new Pair({ silk: new Silk(o.a, o.b, { L: 170, sag, c: 95, visc: 5, sponge: .08, n: 70 }), P: [{ s: o.P[0], dir: 1, lt: 'alley' }, { s: o.P[1], dir: -1, lt: 'alley' }], w: o.w, hs: o.hs, amp, f: 4.5, rest, delay, col: '#17131f', sh: '#efe6da' });
      const P = [mk(sill, 11, 2, 2.3, .8), mk(near, 14, 5, .8, .5)];
      // 못에 줄을 붙들어 맨 짧은 실 몇 가닥(벽에 붙은 자리)
      const knot = (x, y, r, A) => { for (const g of A) path([[x, y], [x + Math.cos(g) * r, y + Math.sin(g) * r]], '#17131f'); px(x - 1, y - 1, '#17131f', 3, 3); px(x - 1, y - 1, CREAM); };
      // 문틈 모양: 배경 그림에서 밝은 틈이 시작하고 끝나는 칸을 재어 옮긴 것(위, 아래의 왼쪽/오른쪽 끝). 이 밖으로는 한 칸도 안 나감
      const [gy0, gy1, l0, l1, r0, r1] = pc() ? [77, 540, 472, 472, 533, 529] : [115, 530, 215, 210, 266, 257];
      return { step(d) { P.forEach(p => p.step(d)); if (hero.naturalWidth) time += d; }, draw() { c.save(); c.beginPath(); for (let y = gy0; y < gy1; y++) { const e = (y - gy0) / (gy1 - gy0), l = Math.ceil(l0 + (l1 - l0) * e), r = Math.floor(r0 + (r1 - r0) * e); c.rect(l, y, r - l, 1); } c.clip();
        knot(near.b[0], near.b[1], web, [-1.2, -.35, .5, 1.5]); knot(...(pc() ? sill.b : sill.a), web * .6, pc() ? [-1.5, -.2] : [-1.6, 3.3]); P.forEach(p => p.draw()); c.restore();
        if (hero.naturalWidth) { const w = hero.naturalWidth / 10, h = hero.naturalHeight / 3, i = pose(); c.drawImage(hero, i % 10 * w, Math.floor(i / 10) * h, w, h, D.edge[0] + 4 - HAND, D.foot[1] - h + 6, w, h); } } }; },
    C4_thread: bigString,
  };

  // ---------- 마지막 컷: 손으로 당겼다 놓는 줄 ----------
  // 잡은 자리를 손이 붙들면 줄이 V로 꺾이고, 놓으면 꺾인 모서리 둘이 양쪽으로 갈라져 달려가 기둥에서 되튐(진짜 줄이 튕기는 모양).
  // 줄에 묶인 거미줄은 점과 실(베를레)로 따라오고, 쌓인 먼지는 줄이 빠르게 움직인 자리에서 떨어져 나와 바닥으로 내려앉음
  function bigString() {
    const [ax, ay] = D.a, [bx, by] = D.b, L = bx - ax, N = 96, dx = L / N, hz = pc() ? 5.2 : 5.6, C = 2 * L * hz, HH = .5 * dx / (C * 1.35), sag = pc() ? 10 : 6, U = pc() ? 1.35 : 1;
    const u = new Float32Array(N + 1), v = new Float32Array(N + 1), w = new Float32Array(N + 1), z = new Float32Array(N + 1), pt = s => { const f = Math.max(0, Math.min(1, s)) * N, i = Math.min(N - 1, f | 0), e = f - i; return [ax + L * s + w[i] * (1 - e) + w[i + 1] * e, ay + (by - ay) * s + sag * 4 * s * (1 - s) + u[i] * (1 - e) + u[i + 1] * e]; };
    let held = -1, tx = 0, ty = 0, hx = 0, hy = 0, acc = 0, wacc = 0; const dust = Array.from({ length: N + 1 }, (_, i) => i > 3 && i < N - 3 ? (Math.random() * 3.4 | 0) : 0), fly = [];
    // 거미줄
    const M = [], K = [], node = (x, y, pin) => M.push({ x, y, px: x, py: y, pin }) - 1, link = (a, b, m = 1) => K.push([a, b, Math.hypot(M[a].x - M[b].x, M[a].y - M[b].y) * m]);
    for (const side of [0, 1]) { const S = side ? -1 : 1, ox = side ? bx : ax, RR = (side ? 78 : 96) * U, ns = 6, nr = 6, G = []; // 기둥과 줄 사이 구석 그물
      for (let i = 0; i < ns; i++) { const an = i / (ns - 1) * 1.571, len = RR * (i === 0 ? 1.12 : i === ns - 1 ? 1 : .8 + .12 * Math.sin(i * 2.7 + side)); G.push([]); for (let r = 1; r <= nr; r++) { const q = len * Math.pow(r / nr, .85), x = ox + S * Math.cos(an) * q, y = ay + Math.sin(an) * q; G[i].push(i === 0 ? node(...pt((x - ax) / L), { s: (x - ax) / L }) : node(x, y, i === ns - 1 ? { x: ox, y } : null)); } }
      const hub = node(ox, ay + 1, { x: ox, y: ay + 1 }); for (let i = 1; i < ns - 1; i++) { link(hub, G[i][0], 1.02); for (let r = 1; r < nr; r++) link(G[i][r - 1], G[i][r], 1.02); }
      for (let i = 1; i < ns; i++) for (let r = 0; r < nr; r++) if ((i * 7 + r * 3 + side) % 11 !== 4) link(G[i - 1][r], G[i][r], 1.0 + .02 * (r % 2)); }
    const hang = (s1, s2, m, sl) => { const a = pt(s1), b = pt(s2), ids = [node(...a, { s: s1 })]; for (let i = 1; i < m; i++) { const e = i / m; ids.push(node(a[0] + (b[0] - a[0]) * e, a[1] + 60 * U * e * (1 - e))); } ids.push(node(...b, { s: s2 })); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * sl / m; for (let i = 0; i < m; i++) K.push([ids[i], ids[i + 1], l]); return ids; };
    const h1 = hang(.36, .55, 9, 1.16), h2 = hang(.43, .62, 8, 1.1), dang = (id, n, l) => { let p = id; for (let i = 1; i <= n; i++) { const q = node(M[id].x, M[id].y + l * i); K.push([p, q, l]); p = q; } return p; }, tail = [dang(h1[5], 5, 7 * U), dang(node(...pt(.7), { s: .7 }), 6, 7 * U)];
    link(h1[6], h2[3], 1);
    for (let i = 0; i < 300; i++) webStep(1 / 240);
    function webStep(h) { for (const m of M) { if (m.pin) { const p = m.pin.s !== undefined ? pt(m.pin.s) : [m.pin.x, m.pin.y]; m.x = p[0]; m.y = p[1]; continue; } const d = Math.exp(-3.2 * h), x = m.x + (m.x - m.px) * d, y = m.y + (m.y - m.py) * d + 620 * U * h * h; m.px = m.x; m.py = m.y; m.x = x; m.y = y; }
      for (let r = 0; r < 5; r++) for (const [a, b, l] of K) { const p = M[a], q = M[b], X = q.x - p.x, Y = q.y - p.y, d = Math.hypot(X, Y); if (d <= l || !d) continue; const e = (d - l) / d, wa = p.pin ? 0 : q.pin ? 1 : .5, wb = q.pin ? 0 : p.pin ? 1 : .5; p.x += X * e * wa; p.y += Y * e * wa; q.x -= X * e * wb; q.y -= Y * e * wb; } }
    function strStep(h) { let st = 0; for (let i = 0; i < N; i++) st += (u[i + 1] - u[i]) ** 2; const T = 1 + Math.min(.8, 2.2 * st / dx / L), a = C * C * T / dx / dx, vis = (held >= 0 ? 2600 : 420) * U * U / dx / dx, g = held >= 0 ? 30 : 2.1; // 크게 당길수록 줄이 늘어나 팽팽해짐
      for (let i = 1; i < N; i++) { v[i] += (a * (u[i - 1] + u[i + 1] - 2 * u[i]) - g * v[i] + vis * (v[i - 1] + v[i + 1] - 2 * v[i])) * h; z[i] += (a * (w[i - 1] + w[i + 1] - 2 * w[i]) - (g + 3) * z[i] + vis * (z[i - 1] + z[i + 1] - 2 * z[i])) * h; }
      for (let i = 1; i < N; i++) { u[i] += v[i] * h; w[i] += z[i] * h; }
      if (held >= 0) { const e = 1 - Math.exp(-h * 60); hx += (tx - hx) * e; hy += (ty - hy) * e; u[held] = hy; w[held] = hx; v[held] = z[held] = 0; } }
    return {
      step(d) { d = Math.min(d, .034); acc += d; while (acc >= HH) { acc -= HH; strStep(HH); }
        wacc += d; while (wacc >= 1 / 240) { wacc -= 1 / 240; webStep(1 / 240); }
        for (let i = 1; i < N; i++) if (dust[i] && held < 0 && Math.abs(v[i]) > 260 * U) { const [x, y] = pt(i / N); while (dust[i]) { dust[i]--; fly.push({ x: x + Math.random() * 3, y, vx: z[i] * .3 + (Math.random() - .5) * 60, vy: v[i] * (.1 + Math.random() * .22), s: Math.random() < .3 ? 2 : 1, g: Math.random() < .3 ? 1 : .35, t: 0 }); } }
        for (const p of fly) { p.t += d; const dr = p.g === 1 ? 1.2 : 3.4; p.vy += (260 * U * p.g - p.vy * dr) * d; p.vx += (-p.vx * dr + Math.sin(p.t * 3 + p.x) * 14) * d; p.x += p.vx * d; p.y += p.vy * d; }
        for (let i = fly.length - 1; i >= 0; i--) if (fly[i].t > 5 || fly[i].y > H * .82) fly.splice(i, 1);
        },
      draw() { for (const [a, b] of K) path([[M[a].x, M[a].y], [M[b].x, M[b].y]], '#8a8490'); for (const q of tail) px(M[q].x - 1, M[q].y - 1, '#b0aab0', 3, 2);
        const P = []; for (let i = 0; i <= N; i++) P.push(pt(i / N)); path(P.map(([x, y]) => [x, y + 1]), '#8a8490'); path(P, '#fff4e8');
        for (let i = 1; i < N; i++) if (dust[i]) px(P[i][0], P[i][1] - 1, i % 3 ? '#8a8490' : '#c8c2c4', 1 + (i % 2), 1);
        for (const s of [.36, .43, .55, .62, .7]) { const [x, y] = pt(s); px(x - 1, y - 1, '#fff4e8', 3, 3); }
        for (const p of fly) px(p.x, p.y, p.g === 1 ? '#c8c2c4' : '#8a8490', p.s, p.s); },
      down(x, y) { held = Math.max(4, Math.min(N - 4, Math.round((x - ax) / L * N))); const p = pt(held / N); hx = w[held]; hy = u[held]; this.gx = x - hx; this.gy = y - hy; if (Math.abs(y - p[1]) > 40 * U) this.gy = y - hy; tx = hx; ty = hy; this.far = 0; },
      move(x, y) { if (held < 0) return; const m = (pc() ? 150 : 130), X = x - this.gx, Y = y - this.gy, d = Math.hypot(X * 1.6, Y), q = d > m ? m * (1 + .25 * Math.log(d / m)) / d : 1; tx = X * q; ty = Y * q; this.far = Math.max(this.far, d); },
      up() { if (held < 0) return; if (this.far < 6) { hy = u[held] = 30 * U; for (let i = 1; i < N; i++) u[i] = 30 * U * (i < held ? i / held : (N - i) / (N - held)); } // 살짝 누르기만 해도 조금 당겼다 놓은 만큼 튕김
        const p = Math.min(1, Math.hypot(hx, hy) / (130 * U)); held = -1; if (p < .04) return; onPluck && onPluck(p); },
      get dbg() { return { u, held, fly, M, HH }; } };
  }

  // ---------- 화면 ----------
  function frame(now) {
    if (!S || !cv.parentNode.classList.contains('on')) { raf = 0; return; } raf = requestAnimationFrame(frame); if (kk() !== k) { last = now; return; } const d = Math.min(.05, (now - last) / 1000); last = now; run(d); }
  // 셀 애니메이션처럼 초당 12장만 그림(한 장을 다섯 번씩 보여 줌). 계산은 매번 해서 빠르기는 그대로. 더 줄이면 물결이 한 장 사이에 반 넘게 지나가 거꾸로 가는 것처럼 보임
  // 손으로 튕기는 마지막 컷은 손을 바로 따라와야 해서 그대로
  const FPS = 12; let shown = -1;
  function run(d) { t += d; S.step(d); const n = S.down ? -1 : Math.floor(t * FPS); if (n >= 0 && n === shown) return; shown = n; c.clearRect(0, 0, W, H); S.draw(); }
  const kk = () => innerWidth > innerHeight ? 'pc' : 'm';
  const at = e => { const r = cv.getBoundingClientRect(), s = Math.max(r.width / W, r.height / H); return [(e.clientX - r.left - r.width / 2) / s + W / 2, (e.clientY - r.top - r.height / 2) / s + H / 2]; };
  function set(n) {
    name = n; if (!cv) { cv = cvs(1, 1); cv.className = 'fx'; const I = document.getElementById('intro'); I.insertBefore(cv, I.querySelector('.cut').nextSibling);
      I.addEventListener('pointerdown', e => { if (S && S.down && !e.target.closest('button, .cap')) { S.down(...at(e)); e.preventDefault(); } });
      addEventListener('pointermove', e => { if (S && S.move) S.move(...at(e)); }); for (const q of ['pointerup', 'pointercancel']) addEventListener(q, () => { if (S && S.up) S.up(); });
      ['stand', 'curl'].forEach(p => load(`D7_${p}.webp`)); }
    for (const q of Object.keys(SHPOS)) if (q.endsWith('_' + kk())) load(q + '.webp');
    k = kk(); W = pc() ? 960 : 360; H = pc() ? 600 : 784; cv.width = W; cv.height = H; c = cv.getContext('2d'); c.imageSmoothingEnabled = false; D = (CUTD[n] || {})[k]; S = SCN[n] && D ? SCN[n]() : null; t = 0; shown = -1; last = performance.now(); if (S && !raf) raf = requestAnimationFrame(frame); }
  // 이 컷에 얹는 그림들(배경과 같이 받아 두려고 ui.js가 물어봄)
  const art = (n, s) => !CUTD[n] ? [] : [...(n === 'C4_thread' ? [] : ['D7_stand.webp', 'D7_curl.webp']), ...Object.keys(SHPOS).filter(q => q === `sh_${n}_${s}` || q === `sh_${n}b_${s}`).map(q => q + '.webp'), ...(n === 'C6_peek' ? [`heropeek_${s}.webp`] : [])];
  return { set, art, stop() { S = null; name = ''; if (c) c.clearRect(0, 0, W, H); }, get el() { return cv; }, set onPluck(f) { onPluck = f; }, tap() { if (S && S.down) { S.down(W / 2, D.a[1]); S.up(); } }, get s() { return S; }, run: n => { for (let i = 0; i < n * 60; i++) S.step(1 / 60); c.clearRect(0, 0, W, H); S.draw(); } };
})();
