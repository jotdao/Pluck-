// 타이틀 화면을 살아 있게: 하늘·구름 두 겹·건물·창문 불빛·실·거미를 층으로 나눠 매 순간 다시 그림
// 줄은 게임처럼 진짜로 출렁임(파동). 거미가 걷고 뛰면 줄이 눌리고, 마우스로 줄을 스치면 떨리고, 잡아 당겼다 놓으면 게임처럼 튕김(당긴 반대로 튀고, 위에 선 거미도 줄 힘으로 떠오름)
const TITLE = (() => {
  const N = 48, K = 88000, DT = 1 / 480, rnd = (a, b) => a + (b - a) * Math.random(), im = {};
  let w, z, held = -1, tx = 0, ty = 0, gx = 0, gy = 0, far = 0, fling = 0, bits = [], vs0 = 0; // w·z = 줄의 좌우 움직임, held = 손에 잡힌 자리
  let D, cv2, c, key = '', t = 0, last = 0, u, v, sp, stars, wins, fly, motes, shoot, blinkEye, mx = null, my = null, raf = 0, nextWin = 0, nextFly = 3, nextShoot = 6;
  let dust, kids, fall, still = 0, zz = [], far1 = 5, far2 = null, said = [], echo = []; // 줄에 쌓인 것, 놀러 온 꼬마들, 철마다 날리는 것, 손 안 댄 시간, 잠꼬대, 멀리서 들리는 줄, 내가 튕긴 박자와 건너편의 답
  const load = n => im[n] || (im[n] = Object.assign(new Image(), { src: `art/${n}` }));
  const sx = x => Math.max(0, Math.min(N, (x - D.x0) / (D.x1 - D.x0) * N)), on = a => x => { const s = sx(x), i = Math.min(N - 1, s | 0), f = s - i, A = a(); return A[i] * (1 - f) + A[i + 1] * f; }, U = on(() => u), X = on(() => w), V = on(() => v);
  const base = x => D.ys + D.sag * Math.sin(Math.PI * sx(x) / N); // 가만히 있을 때 줄 높이
  function kick(x, p, w = 1.6) { const s = sx(x); w *= N / 24; for (let i = 1; i < N; i++) v[i] += p * Math.exp(-((i - s) ** 2) / (2 * w * w)); }
  function setup(k) {
    key = k; D = TL[k]; cv2.width = D.W; cv2.height = D.H; c = cv2.getContext('2d'); c.imageSmoothingEnabled = false; u = new Float32Array(N + 1); v = new Float32Array(N + 1); w = new Float32Array(N + 1); z = new Float32Array(N + 1); held = -1; bits = [];
    let lo = 0; for (const l of D.L) if (l[0] === 0) for (let i = 1; i < l[1].length; i += 2) lo = Math.max(lo, l[1][i] - D.ys); D.sag = lo;
    ['sky', 'city', 'c1', 'c2'].forEach(n => load(`tl_${n}_${k}.webp`)); ['stand', 'wave'].forEach(n => load(`tl_${n}_${k}.png`));
    sp = { x: (D.x0 + D.x1) / 2 + D.W * .03, dir: 1, st: 'idle', T: 1.2, h: 0, vy: 0, load: 1, tx: 0, eye: 2, walk: 0 };
    stars = Array.from({ length: k === 'pc' ? 110 : 70 }, () => ({ x: rnd(0, D.W) | 0, y: Math.pow(Math.random(), 1.6) * D.hz * .55 | 0, p: rnd(0, 6.3), s: rnd(.6, 2.2), b: Math.random() < .3 }));
    const li = LIFE.lit(); wins = D.win.map((w, i) => { const on = (i * 7 + 3) % D.win.length < D.win.length * li; return { w, on, a: on ? 1 : 0 }; }); fly = []; shoot = null; company();
    motes = Array.from({ length: k === 'pc' ? 16 : 9 }, () => ({ x: rnd(0, D.W), y: rnd(D.hz * .6, D.H * .95), p: rnd(0, 6.3), s: rnd(2, 5) }));
    for (let i = 0; i < 400; i++) wave(DT); }
  // ---------- 오래 둔 줄, 놀러 온 꼬마, 철마다 날리는 것 ----------
  const KS = [.36, .62, .47, .7, .29], DUST = ['#8f8894', '#b9b3c0'], SNOW = ['#d9d5dc', '#fdf8ef'];
  function company() {
    const a = LIFE.away; dust = new Float32Array(N + 1); if (a >= 2) for (let i = 4; i < N - 3; i++) dust[i] = Math.min(3, rnd(0, .5 + a * .22)); // 며칠 비운 만큼 먼지가 앉음
    const k = LIFE.d.kids, n = k < 1 ? 0 : k < 10 ? 1 : k < 25 ? 2 : k < 50 ? 3 : k < 100 ? 4 : 5; kids = KS.slice(0, n).map((s, i) => ({ s, L: 15 + (i * 7) % 12, th: rnd(-.2, .2), om: 0, p: rnd(0, 6), v0: 0, eye: rnd(1, 4) }));
    const f = LIFE.season(); fall = Array.from({ length: f === 'snow' ? (key === 'pc' ? 70 : 42) : f === 'glow' ? 9 : key === 'pc' ? 22 : 14 }, () => ({ x: rnd(0, D.W), y: rnd(0, D.H), p: rnd(0, 6.3), s: rnd(.7, 1.3) })); zz = []; echo = []; said = []; still = 0; }
  const KID = ['....xxxxx....', '..xxxxxxxxx..', '.xxxxxxxxxxx.', 'xxxooxxxooxxx', 'x.xooxxxoox.x', 'xxxxxxxxxxxxx', 'x.xxxxxxxxx.x', 'x.x.xxxxx.x.x', '..x.x...x.x..'];
  function drawKid(q) {
    const x0 = D.x0 + (D.x1 - D.x0) * q.s, X0 = x0 + X(x0), Y0 = base(x0) + U(x0), L = q.L + Math.sin(t * .5 + q.p) * 2.5, bx = X0 + Math.sin(q.th) * L, by = Y0 + Math.cos(q.th) * L; line([X0, Y0, (X0 + bx) / 2, (Y0 + by) / 2, bx, by], (x, y) => [x, y], '#d1c9ce');
    const x = Math.round(bx) - 6, y = Math.round(by), on = (i, j) => (KID[j] || '')[i] && KID[j][i] !== '.'; c.fillStyle = '#c4bdc8';
    for (let j = -1; j < 10; j++) for (let i = -1; i < 14; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) c.fillRect(x + i, y + j, 1, 1);
    KID.forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') { c.fillStyle = k === 'o' && q.eye > 0 ? '#fcf6ec' : '#0d0a12'; c.fillRect(x + i, y + j, 1, 1); } })); }
  function kidStep(h) { for (const q of kids) { const i = Math.round(q.s * N), a = (z[i] - q.v0) / h; q.v0 = z[i]; q.om += (-46 * Math.sin(q.th) - 1.1 * q.om - Math.max(-60, Math.min(60, a / q.L * .5)) + v[i] * .05 * Math.sin(t * 9 + q.p)) * h; q.th = Math.max(-1.25, Math.min(1.25, q.th + q.om * h)); q.eye -= h; if (q.eye < -.13) q.eye = rnd(1.5, 5); } }
  function litter(h) { // 쌓인 것은 줄이 빠르게 움직인 자리에서 털려 나감
    const snow = LIFE.season() === 'snow'; let n = 0;
    for (let i = 2; i < N - 1; i++) { const d0 = dust[i]; if (d0 >= .5 && Math.hypot(v[i], z[i]) > D.H * .5) { const x = D.x0 + (D.x1 - D.x0) * i / N; for (let k = 0; k < Math.min(4, d0 * 2); k++) bits.push({ x: x + w[i] + rnd(-3, 3), y: base(x) + u[i], vx: rnd(-22, 22), vy: rnd(-26, 12) + v[i] * .12, t: rnd(.8, 1.8), col: snow ? SNOW : DUST }); dust[i] = 0; n++; } else if (snow && Math.random() < h * .035) dust[i] = Math.min(2.4, d0 + .5); }
    if (n) LIFE.swept(); }
  function weather(h) { const k = LIFE.season(), W0 = D.W, sway = .55 + .45 * Math.sin(t * .37) * Math.sin(t * .23 + 1);
    for (const q of fall) { if (k === 'glow') { q.x += Math.sin(t * .6 + q.p) * 5 * h; q.y += Math.cos(t * .43 + q.p * 2) * 4 * h; q.y = Math.max(D.hz, Math.min(D.H - 8, q.y)); continue; }
      const sp1 = k === 'snow' ? 17 : 13; q.y += sp1 * q.s * h; q.x += (Math.sin(t * .9 * q.s + q.p) * (k === 'snow' ? 4 : 13) + sway * (k === 'snow' ? 5 : 9)) * h; if (q.y > D.H + 4) { q.y = -4; q.x = rnd(0, W0); } if (q.x > W0 + 4) q.x = -3; } }
  function drawFall() { const k = LIFE.season(); for (const q of fall) { const x = q.x, y = q.y, f = Math.sin(t * 2.2 * q.s + q.p);
    if (k === 'snow') px(x, y, q.s > 1 ? '#f3f0f4' : '#a39cab', q.s > 1 ? 2 : 1, q.s > 1 ? 2 : 1); else if (k === 'glow') { if (Math.sin(t * 1.4 * q.s + q.p) > .1) { px(x - 1, y - 1, 'rgba(240, 196, 92,.25)', 4, 4); px(x, y, '#f0c45c', 2, 2); } }
    else if (k === 'petal') { px(x, y, '#e9dfe0', f > 0 ? 3 : 2, f > 0 ? 2 : 3); px(x + 1, y + 1, '#b9a9ad'); } else { px(x, y, '#d9ab45', f > 0 ? 4 : 2, 2); px(x + 1, y + 2, '#a37a2c', f > 0 ? 2 : 1, 1); } } }
  function drawMoon() { const r = key === 'pc' ? 10 : 11, cx = key === 'pc' ? D.W * .565 : D.W * .76, cy = key === 'pc' ? 52 : 74, p = LIFE.moon(), k = Math.cos(p * 2 * Math.PI); // k = 밝은 면과 어두운 면을 가르는 타원의 폭
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r + r * .6) continue; const e = Math.sqrt(Math.max(0, r * r - y * y)) * k, on = p < .5 ? x > e : x < -e, spot = (x + 3) ** 2 + (y + 2) ** 2 < 7 || (x - 3) ** 2 + (y - 4) ** 2 < 4; px(cx + x, cy + y, on ? (spot ? '#cfc6c4' : '#efe6da') : '#2b2733'); } }
  function drawDust() { const snow = LIFE.season() === 'snow', C0 = snow ? SNOW : DUST; for (let i = 2; i < N - 1; i++) if (dust[i] >= .5) { const a = D.x0 + (D.x1 - D.x0) * i / N, b = (D.x1 - D.x0) / N; for (let k = 0; k < b; k++) { const x = a + k, q = (i * 13 + k * 7) % 5; if (q < 1 + dust[i] * 1.5) px(x + X(x), base(x) + U(x) - 1 - (dust[i] > 1.4 && q % 2 ? 1 : 0), C0[q & 1]); } } }
  function drawBulbs() { const [m, d] = LIFE.day(); if (m !== 12 || d < 24 || d > 25) return; for (let i = 5; i < N - 3; i += 4) { const x = D.x0 + (D.x1 - D.x0) * i / N, y = base(x) + U(x) + 1, on = (Math.floor(t * 1.6) + i / 4) % 3 > 0, col = i % 8 === 5 ? '#f0c45c' : '#c23039'; px(x + X(x), y, '#6a6672'); px(x + X(x) - 1, y + 1, on ? col : '#4a4251', 3, 3); if (on) px(x + X(x), y + 1, '#fff0b4'); } } // 성탄절 이틀만: 옛 인류의 꼬마전구
  const ZZ = ['xxx', '..x', '.x.', 'x..', 'xxx']; // 코 고는 글자 모양
  function drawSleep() { for (const q of zz) { const k = q.t < .8 ? 1 : 2; ZZ.forEach((r, j) => [...r].forEach((o, i) => { if (o === 'x') px(q.x + Math.sin(q.t * 2.4) * 3 + i * k, q.y - q.t * 11 + j * k, q.t > 2.1 ? '#6a6672' : '#d1c9ce', k, k); })); } }
  // ---------- 밤거리의 다른 줄들 ----------
  const ready = () => AU.ctx && AU.ctx.state === 'running' && !document.hidden, flick = (q, T) => { if (q) q.fl = T; };
  function neighbours(h) {
    if ((far1 -= h) < 0) { far1 = rnd(9, 20); if (ready() && !echo.length) { const q = wins[Math.random() * wins.length | 0], n = 2 + (Math.random() * 3 | 0), g = [.24, .32, .42][Math.random() * 3 | 0], m = [57, 60, 64, 67, 69]; far2 = { q, k: n, g, T: 0, pan: q ? q.w[0] / D.W * 1.6 - .8 : 0, m }; } } // 멀리서 누가 줄을 튕김: 그 집 창문이 같이 깜빡
    if (far2 && (far2.T -= h) < 0) { if (ready()) AU.pluck(far2.m[Math.random() * 5 | 0], AU.now(), .035, AU.sfx, .05, far2.pan); flick(far2.q, .16); far2.T = far2.g * (Math.random() < .3 ? 2 : 1); if (--far2.k < 1) far2 = null; }
    // 메인을 다 깬 뒤: 두 번 넘게 튕기고 기다리면, 건너편에서 같은 박자로 답이 옴
    const quiet = said.length ? t - said[said.length - 1].t : 0; if (said.length && quiet > 1.5 && held < 0) { if (said.length > 1 && typeof LIFE.answer === 'function' && LIFE.answer()) { const t0 = said[0].t, q = wins[key === 'pc' ? 15 : 1] || wins[0]; echo = said.map(s => ({ T: s.t - t0 + .5, n: s.n + 7, a: s.a })); echo.q = q; echo.N = echo.length; } said = []; }
    for (const e of echo) if ((e.T -= h) < 0 && !e.done) { e.done = 1; if (ready()) { AU.pluck(e.n, AU.now(), .07 + .08 * e.a, AU.sfx, .2, .75); } flick(echo.q, .3); kick(D.x1 - (D.x1 - D.x0) * .06, -D.H * (.35 + .5 * e.a), 1.3); sp.dir = 1; } // 줄 오른쪽 끝에서 떨림이 건너옴
    if (echo.length && echo.every(e => e.done)) { echo = []; sp.st = 'idle'; sp.T = .9; sp.glad = 1; }
    for (const q of wins) if (q.fl > 0) q.fl -= h; }
  function drowse(h) { // 오래 가만히 두면 잠듦. 새벽엔 더 빨리
    still += h; const lim = LIFE.hour() < 5 ? 14 : 32; if (still > lim && sp.st === 'idle' && sp.h <= 0 && held < 0 && !echo.length) { sp.st = 'sleep'; sp.T = 1; }
    if (sp.st === 'sleep') { sp.T = 1; if ((sp.nz = (sp.nz ?? 1) - h) < 0) { sp.nz = 1.5; zz.push({ x: sp.x + 9 * sp.dir, y: base(sp.x) + U(sp.x) - 18, t: 0 }); } } for (const q of zz) q.t += h; zz = zz.filter(q => q.t < 2.6); }
  function stir(near) { still = 0; if (sp.st !== 'sleep' || !near) return; sp.st = 'idle'; sp.T = .6; sp.nz = 1; hop(); } // 화들짝
  function wave(h) {
    const s = sx(sp.x), F = sp.h > 0 ? 0 : sp.load * D.H * .0062 * K * 4 / N;
    const g = held > 0 ? 16 : 5.5, C = 60; let v0 = 0, z0 = 0; // C = 잘게 떨리는 것일수록 빨리 잦아듦
    for (let i = 1; i < N; i++) { const q = Math.max(0, 1 - Math.abs(i - s)), vi = v[i], zi = z[i]; v[i] += (K * (u[i - 1] + u[i + 1] - 2 * u[i]) + F * q - g * vi + C * (v0 + v[i + 1] - 2 * vi)) * h; z[i] += (K * (w[i - 1] + w[i + 1] - 2 * w[i]) - g * zi + C * (z0 + z[i + 1] - 2 * zi)) * h; v0 = vi; z0 = zi; }
    for (let i = 1; i < N; i++) { u[i] += v[i] * h; w[i] += z[i] * h; }
    if (held > 0) { const e = 1 - Math.exp(-h * 55); u[held] += (ty - u[held]) * e; w[held] += (tx - w[held]) * e; v[held] = z[held] = 0; } }
  // 줄 잡기: 줄이나 거미 가까이를 누르면 잡힘. 손을 모든 쪽으로 따라오고, 멀어질수록 뻣뻣해짐
  const reach = () => key === 'm' ? 26 : 20;
  const near = (x, y) => x > D.x0 + 12 && x < D.x1 - 12 && (Math.abs(y - base(x) - U(x)) < reach() || (Math.abs(x - sp.x - X(sp.x)) < 24 && Math.abs(y - base(sp.x) - U(sp.x) + 12) < 28));
  function grab(x, y) { held = Math.max(3, Math.min(N - 3, Math.round(sx(x)))); tx = w[held]; ty = u[held]; gx = x - tx; gy = y - ty; far = 0; if (sp.h <= 0) { sp.st = 'idle'; sp.T = 1; } }
  function pull(x, y) { const a = x - gx, b = y - gy, d = Math.hypot(a * 1.5, b), m = D.H * (key === 'm' ? .13 : .16), q = d > m ? m * (1 + .3 * Math.log(d / m)) / d : 1; tx = a * q; ty = b * q; far = Math.max(far, d); }
  function drop() { if (held < 0) return; const i = held, tap = far < 4, A = tap ? D.H * .03 : Math.hypot(u[i], w[i]), f = Math.min(1, A / (D.H * .16)); held = -1; fling = 1.2; if (said.length && t - said[said.length - 1].t > 1.5 || echo.length) { said = []; echo = []; }
    if (tap) for (let k = 1; k < N; k++) u[k] += A * (k < i ? k / i : (N - k) / (N - i)); // 살짝 누르기만 해도 조금 당겼다 놓은 만큼 튕김
    if (tap && Math.abs(i / N * (D.x1 - D.x0) + D.x0 - sp.x) < 24 && sp.h <= 0) { sp.st = 'wave'; sp.T = 1.7; }
    AU.ensure(); const T = AU.now(), n = [57, 60, 62, 64, 67, 69, 72, 74][Math.min(7, i / N * 8 | 0)]; AU.pluck(n, T, .16 + .4 * f, AU.sfx, .35 + .45 * f); said.push({ t, n, a: f }); if (said.length > 8) said.shift(); if (f > .45) AU.pluck(n - 12, T, .3 * f, AU.sfx, .3); // 소리는 놓을 때만
    for (let k = 0; k < 4 + 16 * f; k++) { const q = Math.max(1, Math.min(N - 1, i + rnd(-9, 9) | 0)), x = D.x0 + (D.x1 - D.x0) * q / N; bits.push({ x: x + w[q], y: base(x) + u[q], vx: rnd(-26, 26) - w[i] * 1.6, vy: rnd(-34, 8) - u[i] * 1.8, t: rnd(.7, 1.5) }); } }
  // 거미가 하는 일: 쉬기, 걷기, 폴짝, 두 번 구르기, 손 흔들기
  function next() { const r = Math.random();
    if (r < .42) { sp.st = 'walk'; const m = (D.x1 - D.x0) * .24; sp.tx = rnd(D.x0 + m, D.x1 - m); if (Math.abs(sp.tx - sp.x) < 14) sp.tx = sp.x + (sp.x > (D.x0 + D.x1) / 2 ? -22 : 22); sp.dir = Math.sign(sp.tx - sp.x); sp.T = 9; }
    else if (r < .68) hop(); else if (r < .84) { sp.st = 'wave'; sp.T = 1.7; } else { sp.st = 'pump'; sp.T = 1.5; } }
  function hop() { if (sp.h > 0) return; sp.st = 'crouch'; sp.T = .3; }
  function spider(h) {
    sp.T -= h; sp.load = 1; if (sp.glad && sp.st === 'idle' && sp.T < .3) { sp.glad = 0; sp.big = 1; hop(); } sp.eye -= h; if (sp.eye < -.13) sp.eye = rnd(1.4, 4.5);
    const vs = -V(sp.x), cap = D.H * (key === 'm' ? .42 : .3); fling -= h;
    if (sp.h > 0) { sp.vy -= D.H * .95 * h; sp.Y -= sp.vy * h; sp.h = U(sp.x) - sp.Y; // 공중: 줄이 출렁여도 거미는 제 힘으로 떨어짐
      if (sp.h <= 0) { if (sp.vy > 0 && sp.up) { sp.Y = U(sp.x) - .1; sp.h = .1; sp.vy = Math.max(sp.vy, Math.min(cap, vs)); } else { sp.h = 0; kick(sp.x, -sp.vy * 1.3); sp.st = sp.up ? 'wave' : 'land'; sp.T = sp.up ? 1.3 : .22; sp.up = 0; } } return; }
    if (fling > 0 && held < 0 && vs > D.H * .12 && vs < vs0) { sp.up = 1; sp.h = .1; sp.Y = U(sp.x) - .1; sp.vy = Math.min(cap, vs0); sp.st = 'air'; vs0 = 0; return; } // 줄이 위로 튀다가 느려지는 순간 거미가 그 빠르기로 떠오름
    vs0 = vs; if (held > 0) { sp.st = 'idle'; sp.T = Math.max(sp.T, .4); return; }
    if (sp.st === 'walk') { sp.x += sp.dir * D.W * (key === 'm' ? .055 : .026) * h; const w = sp.walk; sp.walk += h * 7; if ((w | 0) !== (sp.walk | 0)) kick(sp.x, D.H * .012, 1); if ((sp.tx - sp.x) * sp.dir <= 0 || sp.T < 0) { sp.st = 'idle'; sp.T = rnd(.8, 2.4); } return; }
    if (sp.st === 'crouch') sp.load = 2.8; if (sp.st === 'pump') sp.load = 1 + 1.3 * Math.max(0, Math.sin(sp.T * 12.6)); if (sp.st === 'land') sp.load = 1.5;
    if (sp.T < 0) { if (sp.st === 'crouch') { sp.h = .1; sp.Y = U(sp.x) - .1; sp.vy = D.H * (sp.big ? .4 : rnd(.17, .25)); sp.big = 0; sp.st = 'air'; } else if (sp.st === 'idle') next(); else { sp.st = 'idle'; sp.T = rnd(.7, 2.2); } } }
  function px(x, y, col, w = 1, h = 1) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
  function line(p, f, col) { // 한 칸 굵기 도트 선
    c.fillStyle = col; let [x, y] = f(p[0], p[1], 0); const n = p.length / 2;
    for (let i = 1; i < n; i++) { const [a, b] = f(p[i * 2], p[i * 2 + 1], i / (n - 1)), m = Math.max(1, Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y)))); for (let j = 0; j < m; j++) c.fillRect(Math.round(x + (a - x) * j / m - .5), Math.round(y + (b - y) * j / m - .5), 1, 1); x = a; y = b; } }
  function clouds(n, y, s) { const g = im[`tl_${n}_${key}.webp`]; if (!g.naturalWidth) return; const o = Math.round(t * s + D.PW * .5) % D.PW; c.drawImage(g, o, y); c.drawImage(g, o - D.PW, y); }
  function draw() {
    const S = im[`tl_sky_${key}.webp`], C = im[`tl_city_${key}.webp`]; if (!S.naturalWidth || !C.naturalWidth) return; const gust = .55 + .45 * Math.sin(t * .37) * Math.sin(t * .23 + 1);
    c.drawImage(S, 0, 0);
    for (const s of stars) { const a = Math.sin(t * s.s + s.p); if (a > -.35) px(s.x, s.y, a > .55 ? (s.b ? '#fdf8ef' : '#d1c9ce') : '#877f90'); if (s.b && a > .93) { px(s.x - 1, s.y, '#877f90'); px(s.x + 1, s.y, '#877f90'); px(s.x, s.y - 1, '#877f90'); px(s.x, s.y + 1, '#877f90'); } }
    if (shoot) for (let i = 0; i < 16; i++) px(shoot.x - i * 1.6, shoot.y - i * .7, i < 3 ? '#fdf8ef' : i < 8 ? '#d1c9ce' : '#877f90');
    drawMoon(); clouds('c2', D.y2, D.W * .0035 + 1); clouds('c1', D.y1, D.W * .006 + 2.4);
    for (const f of fly) { // 실을 돛처럼 띄워 날아가는 새끼 거미
      const x = f.x, y = f.y + Math.sin(t * .9 + f.p) * 3, L = f.L; let a = x, b = y; c.fillStyle = '#f4ede6'; for (let i = 1; i <= L; i++) { const q = i / L; c.fillRect(Math.round(x + q * L * .55 + Math.sin(t * 1.6 + f.p + q * 4) * 2.4 * q), Math.round(y - i), 1, 1); }
      const k = '#0d0a12', w = Math.sin(t * 5 + f.p) > 0 ? 1 : 0; px(x - 2, y - 1, '#b0aab0', 6, 1); px(x - 3, y, '#b0aab0', 8, 2); px(x - 2, y + 2, '#b0aab0', 6, 2); px(x - 1, y, k, 4, 3); px(x - 2, y + 1, k, 6, 1); px(x - 3, y + 2 + w, k); px(x + 4, y + 3 - w, k); px(x - 2, y + 3, k); px(x + 3, y + 3, k); px(x, y + 1, '#f3eee5'); px(x + 2, y + 1, '#f3eee5'); }
    c.drawImage(C, 0, 0);
    for (const q of wins) if (q.a > 0 || q.fl > 0) { if (q.fl > 0 && q.a > .6) continue; const [x, y, w, h] = q.w; if (q.fl > 0) { px(x, y, '#f0c45c', w, h); continue; } px(x, y, q.a > .6 ? '#f0c45c' : '#6f6266', w, h); if (q.a > .6 && w > 2) px(x, y, '#fff0b4', w - 1, 1); }
    // 실과 거미줄
    const R = D.W * .12, nr = D.H * .11, mid = (D.x0 + D.x1) / 2;
    const web = (x, y) => { const f = Math.min(1, Math.abs(x - (x < mid ? D.x0 : D.x1)) / R), s = Math.max(0, 1 - Math.abs(y - base(x)) / nr); return [x + X(x) * s + Math.sin(t * 1.3 + y * .05) * gust * 1.7 * f * (1 - s), y + U(x) * s + Math.sin(t * 1.7 + x * .08 + y * .05) * gust * 1.2 * f * (1 - s)]; };
    D.L.forEach((l, i) => { if (l[0] === 3) line(l[1], (x, y, q) => [x + Math.sin(t * .7 + i) * gust * 2 * Math.sin(Math.PI * q), y + Math.sin(t * .9 + i * 2) * gust * 2.4 * Math.sin(Math.PI * q)], 'rgba(249, 243, 234,.8)'); else if (l[0] === 2) line(l[1], web, 'rgba(249, 243, 234,.88)'); });
    for (const l of D.L) if (l[0] === 1) line(l[1], (x, y) => [x + X(x), y + U(x)], '#1d1928'); for (const l of D.L) if (l[0] === 0) line(l[1], (x, y) => [x + X(x), y + U(x)], '#f9f3ea');
    drawDust(); drawBulbs(); kids.forEach(drawKid);
    for (const b of bits) px(b.x, b.y, b.col ? b.col[b.t > .5 ? 1 : 0] : b.t > .4 ? '#d1c9ce' : '#877f90'); // 줄에서 털린 먼지
    if (sp.h < 2) { const r = D.W * (key === 'm' ? .035 : .013); for (let x = -r; x <= r; x++) { const X0 = sp.x + x; px(X0 + X(X0), base(X0) + U(X0), '#6a6672'); } } // 딛고 선 자리는 몸에 가려 줄도 어두움
    // 거미
    const nm = sp.st === 'wave' ? (Math.sin(sp.T * 15) > 0 ? 'wave' : 'stand') : 'stand', g = im[`tl_${nm}_${key}.png`];
    if (g.naturalWidth) { let w = g.width, h = g.height; if (sp.st === 'crouch' || sp.st === 'land') { h -= 3; w += 4; } else if (sp.h > 0) { h += sp.vy > 0 ? 2 : 0; w -= sp.vy > 0 ? 2 : 0; } else if (sp.st === 'walk') { h -= sp.walk & 1; w += (sp.walk & 1) * 2; } else if (sp.st === 'sleep') { const q = Math.sin(t * 1.5) > 0 ? 1 : 0; h -= 4 - q; w += 4 - q; } else if (sp.st === 'pump') { const q = Math.sin(sp.T * 12.6) > 0; h -= q ? 2 : 0; w += q ? 2 : 0; } else if (Math.sin(t * 2.4) > .3) h -= 1;
      const x = Math.round(sp.x + (sp.h > 0 ? 0 : X(sp.x)) - w / 2), y = Math.round(base(sp.x) + U(sp.x) - sp.h - h + 3); c.save(); if (sp.dir < 0) { c.translate(x * 2 + w, 0); c.scale(-1, 1); }
      const r = rim(nm, g), r2 = back(nm, g); for (const [a, b] of [[-1, 0], [0, 1], [1, 0]]) c.drawImage(a * sp.dir > 0 ? r : r2, x + a, y + b, w, h); c.drawImage(r, x, y - 1, w, h); // 달빛은 오른쪽 위에서: 그쪽 테만 밝고 배 밑은 어두움
      c.drawImage(sp.eye < 0 || sp.st === 'sleep' ? shut(nm, g) : g, x, y, w, h); c.restore(); }
    drawSleep(); drawFall();
    for (const m of motes) { const a = Math.sin(t * .8 + m.p); if (a > -.2) px(m.x + Math.sin(t * .5 + m.p) * 6, m.y, a > .5 ? 'rgba(238, 230, 221,.8)' : 'rgba(224, 212, 209,.4)'); } }
  const shut = (n, g) => flat('x', n, g, '#100e17'), rim = (n, g) => flat('r', n, g, '#d1c9ce'), back = (n, g) => flat('b', n, g, '#6a6672'); // 눈 감은 모습, 밤하늘에서 보이게 두르는 밝은 테
  function flat(z, n, g, col) { const k = z + n + key; if (im[k]) return im[k]; const q = document.createElement('canvas'); q.width = g.width; q.height = g.height; const x = q.getContext('2d'); x.drawImage(g, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, q.width, q.height); return im[k] = q; }
  function step(h) {
    t += h; for (let r = h; r > 0; r -= DT) { spider(DT); wave(DT); kidStep(DT); }
    drowse(h); litter(h); weather(h); neighbours(h);
    if ((nextWin -= h) < 0 && wins.length) { const on = wins.filter(w => w.on).length / wins.length, li = LIFE.lit(), w = wins[Math.random() * wins.length | 0]; w.on = on < li - .1 ? true : on > li + .1 ? false : !w.on; nextWin = rnd(1.5, 5); } for (const w of wins) w.a = Math.max(0, Math.min(1, w.a + (w.on ? h * 5 : -h * 5)));
    const bug = LIFE.day().join() === '3,14'; if ((nextFly -= h) < 0 && fly.length < (bug ? 9 : 2)) { fly.push({ x: -12, y: rnd(D.hz * .45, D.hz * .85), p: rnd(0, 6), L: rnd(14, 24) | 0, s: rnd(.022, .034) }); nextFly = bug ? rnd(.8, 2) : rnd(9, 18); } /* 3월 14일 = 거미를 구하는 날: 꼬마들이 떼로 날아감 */ for (const f of fly) { f.x += D.W * f.s * h * (key === 'm' ? 1.6 : 1); f.y -= h * 1.6; } fly = fly.filter(f => f.x < D.W + 30);
    if (shoot) { shoot.x += 260 * h; shoot.y += 114 * h; if ((shoot.T -= h) < 0) shoot = null; } else if ((nextShoot -= h) < 0) { shoot = { x: rnd(.1, .7) * D.W, y: rnd(.02, .14) * D.H, T: .5 }; nextShoot = rnd(12, 24); }
    for (const b of bits) { b.t -= h; b.vy += 150 * h; b.vx *= 1 - 1.4 * h; b.x += b.vx * h; b.y += b.vy * h; } bits = bits.filter(b => b.t > 0);
    for (const m of motes) { m.x += m.s * h; m.y -= m.s * .5 * h; if (m.x > D.W + 8 || m.y < D.hz * .5) { m.x = rnd(-8, D.W * .8); m.y = D.H * rnd(.7, .98); } } }
  function frame(now) {
    if (!cv2.parentNode.classList.contains('on')) { raf = 0; return; } raf = requestAnimationFrame(frame);
    const k = innerWidth > innerHeight ? 'pc' : 'm'; if (k !== key) setup(k); const h = (now - last) / 1000; if (h < .022) return; last = now; step(Math.min(.05, h)); draw(); }
  function at(e) { const r = cv2.getBoundingClientRect(), s = Math.max(r.width / D.W, r.height / D.H); return [(e.clientX - r.left - r.width / 2) / s + D.W / 2, (e.clientY - r.top - r.height / 2) / s + D.H / 2]; }
  function start() {
    if (!cv2) { cv2 = document.createElement('canvas'); cv2.className = 'tlive'; const T = document.getElementById('title'); T.prepend(cv2);
      T.addEventListener('pointermove', e => { if (!D) return; const [x, y] = at(e); stir(Math.hypot(x - sp.x, y - base(sp.x)) < 46); if (held > 0) return pull(x, y); if (e.pointerType === 'mouse') T.style.cursor = near(x, y) && !e.target.closest('button, a') ? 'grab' : ''; if (my !== null && x > D.x0 && x < D.x1) { const b = base(x); if ((my - b) * (y - b) < 0) { const p = Math.max(-1, Math.min(1, (y - my) / 14)); kick(x, p * D.H * .7 + Math.sign(p) * D.H * .15); if (Math.abs(x - sp.x) < 34) hop(); } } mx = x; my = y; });
      T.addEventListener('pointerdown', e => { if (!D || held > 0 || e.target.closest('button, a')) return; const [x, y] = at(e); stir(1); mx = x; my = y; if (near(x, y)) { grab(x, y); T.setPointerCapture(e.pointerId); T.style.cursor = 'grabbing'; e.preventDefault(); } });
      for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) T.addEventListener(q, () => { if (held < 0) return; drop(); T.style.cursor = ''; mx = my = null; }); }
    if (D) company(); // 돌아올 때마다: 새로 받아 준 꼬마, 철
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function leap() { if (!D || held > 0 || sp.h > 0) return; sp.st = 'crouch'; sp.T = .2; sp.big = 1; kick(sp.x, D.H * .3, 3); } // 튕기기 단추를 누르면 웅크렸다가 크게 뛰어오름
  function place() { if (!D) return [innerWidth / 2, innerHeight / 2]; const r = cv2.getBoundingClientRect(), s = Math.max(r.width / D.W, r.height / D.H), y = base(sp.x) + U(sp.x) - sp.h - 10; return [(sp.x - D.W / 2) * s + r.left + r.width / 2, (y - D.H / 2) * s + r.top + r.height / 2]; } // 거미의 화면 자리
  return { start, leap, at: place, get s() { return { sp, u, D, t, kids, dust, wins, echo, said }; }, run: n => { for (let i = 0; i < n * 40; i++) step(1 / 40); draw(); } };
})();
