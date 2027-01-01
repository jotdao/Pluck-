// 타이틀 화면을 살아 있게: 하늘·구름 두 겹·건물·창문 불빛·실·거미를 층으로 나눠 매 순간 다시 그림
// 줄은 게임처럼 진짜로 출렁임(파동). 거미가 걷고 뛰면 줄이 눌리고, 마우스로 줄을 스치면 떨리고, 잡아 당겼다 놓으면 게임처럼 튕김(당긴 반대로 튀고, 위에 선 거미도 줄 힘으로 떠오름)
const TITLE = (() => {
  const N = 48, K = 88000, DT = 1 / 480, rnd = (a, b) => a + (b - a) * Math.random(), im = {};
  let w, z, held = -1, tx = 0, ty = 0, gx = 0, gy = 0, far = 0, fling = 0, bits = [], vs0 = 0; // w·z = 줄의 좌우 움직임, held = 손에 잡힌 자리
  let D, cv2, c, key = '', t = 0, last = 0, u, v, sp, stars, wins, fly, motes, shoot, blinkEye, mx = null, my = null, raf = 0, nextWin = 0, nextFly = 3, nextShoot = 6;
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
    wins = D.win.map((w, i) => ({ w, on: i % 5 < 2, a: i % 5 < 2 ? 1 : 0 })); fly = []; shoot = null;
    motes = Array.from({ length: k === 'pc' ? 16 : 9 }, () => ({ x: rnd(0, D.W), y: rnd(D.hz * .6, D.H * .95), p: rnd(0, 6.3), s: rnd(2, 5) }));
    for (let i = 0; i < 400; i++) wave(DT); }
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
  function drop() { if (held < 0) return; const i = held, tap = far < 4, A = tap ? D.H * .03 : Math.hypot(u[i], w[i]), f = Math.min(1, A / (D.H * .16)); held = -1; fling = 1.2;
    if (tap) for (let k = 1; k < N; k++) u[k] += A * (k < i ? k / i : (N - k) / (N - i)); // 살짝 누르기만 해도 조금 당겼다 놓은 만큼 튕김
    if (tap && Math.abs(i / N * (D.x1 - D.x0) + D.x0 - sp.x) < 24 && sp.h <= 0) { sp.st = 'wave'; sp.T = 1.7; }
    AU.ensure(); const T = AU.now(), n = [57, 60, 62, 64, 67, 69, 72, 74][Math.min(7, i / N * 8 | 0)]; AU.pluck(n, T, .16 + .4 * f, AU.sfx, .35 + .45 * f); if (f > .45) AU.pluck(n - 12, T, .3 * f, AU.sfx, .3); // 소리는 놓을 때만
    for (let k = 0; k < 4 + 16 * f; k++) { const q = Math.max(1, Math.min(N - 1, i + rnd(-9, 9) | 0)), x = D.x0 + (D.x1 - D.x0) * q / N; bits.push({ x: x + w[q], y: base(x) + u[q], vx: rnd(-26, 26) - w[i] * 1.6, vy: rnd(-34, 8) - u[i] * 1.8, t: rnd(.7, 1.5) }); } }
  // 거미가 하는 일: 쉬기, 걷기, 폴짝, 두 번 구르기, 손 흔들기
  function next() { const r = Math.random();
    if (r < .42) { sp.st = 'walk'; const m = (D.x1 - D.x0) * .24; sp.tx = rnd(D.x0 + m, D.x1 - m); if (Math.abs(sp.tx - sp.x) < 14) sp.tx = sp.x + (sp.x > (D.x0 + D.x1) / 2 ? -22 : 22); sp.dir = Math.sign(sp.tx - sp.x); sp.T = 9; }
    else if (r < .68) hop(); else if (r < .84) { sp.st = 'wave'; sp.T = 1.7; } else { sp.st = 'pump'; sp.T = 1.5; } }
  function hop() { if (sp.h > 0) return; sp.st = 'crouch'; sp.T = .3; }
  function spider(h) {
    sp.T -= h; sp.load = 1; sp.eye -= h; if (sp.eye < -.13) sp.eye = rnd(1.4, 4.5);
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
    clouds('c2', D.y2, D.W * .0035 + 1); clouds('c1', D.y1, D.W * .006 + 2.4);
    for (const f of fly) { // 실을 돛처럼 띄워 날아가는 새끼 거미
      const x = f.x, y = f.y + Math.sin(t * .9 + f.p) * 3, L = f.L; let a = x, b = y; c.fillStyle = '#f4ede6'; for (let i = 1; i <= L; i++) { const q = i / L; c.fillRect(Math.round(x + q * L * .55 + Math.sin(t * 1.6 + f.p + q * 4) * 2.4 * q), Math.round(y - i), 1, 1); }
      const k = '#0d0a12', w = Math.sin(t * 5 + f.p) > 0 ? 1 : 0; px(x - 2, y - 1, '#b0aab0', 6, 1); px(x - 3, y, '#b0aab0', 8, 2); px(x - 2, y + 2, '#b0aab0', 6, 2); px(x - 1, y, k, 4, 3); px(x - 2, y + 1, k, 6, 1); px(x - 3, y + 2 + w, k); px(x + 4, y + 3 - w, k); px(x - 2, y + 3, k); px(x + 3, y + 3, k); px(x, y + 1, '#f3eee5'); px(x + 2, y + 1, '#f3eee5'); }
    c.drawImage(C, 0, 0);
    for (const q of wins) if (q.a > 0) { const [x, y, w, h] = q.w; px(x, y, q.a > .6 ? '#f0c45c' : '#6f6266', w, h); if (q.a > .6 && w > 2) px(x, y, '#fff0b4', w - 1, 1); }
    // 실과 거미줄
    const R = D.W * .12, nr = D.H * .11, mid = (D.x0 + D.x1) / 2;
    const web = (x, y) => { const f = Math.min(1, Math.abs(x - (x < mid ? D.x0 : D.x1)) / R), s = Math.max(0, 1 - Math.abs(y - base(x)) / nr); return [x + X(x) * s + Math.sin(t * 1.3 + y * .05) * gust * 1.7 * f * (1 - s), y + U(x) * s + Math.sin(t * 1.7 + x * .08 + y * .05) * gust * 1.2 * f * (1 - s)]; };
    D.L.forEach((l, i) => { if (l[0] === 3) line(l[1], (x, y, q) => [x + Math.sin(t * .7 + i) * gust * 2 * Math.sin(Math.PI * q), y + Math.sin(t * .9 + i * 2) * gust * 2.4 * Math.sin(Math.PI * q)], 'rgba(249, 243, 234,.8)'); else if (l[0] === 2) line(l[1], web, 'rgba(249, 243, 234,.88)'); });
    for (const l of D.L) if (l[0] === 1) line(l[1], (x, y) => [x + X(x), y + U(x)], '#1d1928'); for (const l of D.L) if (l[0] === 0) line(l[1], (x, y) => [x + X(x), y + U(x)], '#f9f3ea');
    for (const b of bits) px(b.x, b.y, b.t > .4 ? '#d1c9ce' : '#877f90'); // 줄에서 털린 먼지
    if (sp.h < 2) { const r = D.W * (key === 'm' ? .035 : .013); for (let x = -r; x <= r; x++) { const X0 = sp.x + x; px(X0 + X(X0), base(X0) + U(X0), '#6a6672'); } } // 딛고 선 자리는 몸에 가려 줄도 어두움
    // 거미
    const nm = sp.st === 'wave' ? (Math.sin(sp.T * 15) > 0 ? 'wave' : 'stand') : 'stand', g = im[`tl_${nm}_${key}.png`];
    if (g.naturalWidth) { let w = g.width, h = g.height; if (sp.st === 'crouch' || sp.st === 'land') { h -= 3; w += 4; } else if (sp.h > 0) { h += sp.vy > 0 ? 2 : 0; w -= sp.vy > 0 ? 2 : 0; } else if (sp.st === 'walk') { h -= sp.walk & 1; w += (sp.walk & 1) * 2; } else if (sp.st === 'pump') { const q = Math.sin(sp.T * 12.6) > 0; h -= q ? 2 : 0; w += q ? 2 : 0; } else if (Math.sin(t * 2.4) > .3) h -= 1;
      const x = Math.round(sp.x + (sp.h > 0 ? 0 : X(sp.x)) - w / 2), y = Math.round(base(sp.x) + U(sp.x) - sp.h - h + 3); c.save(); if (sp.dir < 0) { c.translate(x * 2 + w, 0); c.scale(-1, 1); }
      const r = rim(nm, g), r2 = back(nm, g); for (const [a, b] of [[-1, 0], [0, 1], [1, 0]]) c.drawImage(a * sp.dir > 0 ? r : r2, x + a, y + b, w, h); c.drawImage(r, x, y - 1, w, h); // 달빛은 오른쪽 위에서: 그쪽 테만 밝고 배 밑은 어두움
      c.drawImage(sp.eye < 0 ? shut(nm, g) : g, x, y, w, h); c.restore(); }
    for (const m of motes) { const a = Math.sin(t * .8 + m.p); if (a > -.2) px(m.x + Math.sin(t * .5 + m.p) * 6, m.y, a > .5 ? 'rgba(238, 230, 221,.8)' : 'rgba(224, 212, 209,.4)'); } }
  const shut = (n, g) => flat('x', n, g, '#100e17'), rim = (n, g) => flat('r', n, g, '#d1c9ce'), back = (n, g) => flat('b', n, g, '#6a6672'); // 눈 감은 모습, 밤하늘에서 보이게 두르는 밝은 테
  function flat(z, n, g, col) { const k = z + n + key; if (im[k]) return im[k]; const q = document.createElement('canvas'); q.width = g.width; q.height = g.height; const x = q.getContext('2d'); x.drawImage(g, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, q.width, q.height); return im[k] = q; }
  function step(h) {
    t += h; for (let r = h; r > 0; r -= DT) { spider(DT); wave(DT); }
    if ((nextWin -= h) < 0 && wins.length) { const w = wins[Math.random() * wins.length | 0]; w.on = !w.on; nextWin = rnd(.9, 3); } for (const w of wins) w.a = Math.max(0, Math.min(1, w.a + (w.on ? h * 5 : -h * 5)));
    if ((nextFly -= h) < 0 && fly.length < 2) { fly.push({ x: -12, y: rnd(D.hz * .45, D.hz * .85), p: rnd(0, 6), L: rnd(14, 24) | 0, s: rnd(.022, .034) }); nextFly = rnd(9, 18); } for (const f of fly) { f.x += D.W * f.s * h * (key === 'm' ? 1.6 : 1); f.y -= h * 1.6; } fly = fly.filter(f => f.x < D.W + 30);
    if (shoot) { shoot.x += 260 * h; shoot.y += 114 * h; if ((shoot.T -= h) < 0) shoot = null; } else if ((nextShoot -= h) < 0) { shoot = { x: rnd(.1, .7) * D.W, y: rnd(.02, .14) * D.H, T: .5 }; nextShoot = rnd(12, 24); }
    for (const b of bits) { b.t -= h; b.vy += 150 * h; b.vx *= 1 - 1.4 * h; b.x += b.vx * h; b.y += b.vy * h; } bits = bits.filter(b => b.t > 0);
    for (const m of motes) { m.x += m.s * h; m.y -= m.s * .5 * h; if (m.x > D.W + 8 || m.y < D.hz * .5) { m.x = rnd(-8, D.W * .8); m.y = D.H * rnd(.7, .98); } } }
  function frame(now) {
    if (!cv2.parentNode.classList.contains('on')) { raf = 0; return; } raf = requestAnimationFrame(frame);
    const k = innerWidth > innerHeight ? 'pc' : 'm'; if (k !== key) setup(k); const h = (now - last) / 1000; if (h < .022) return; last = now; step(Math.min(.05, h)); draw(); }
  function at(e) { const r = cv2.getBoundingClientRect(), s = Math.max(r.width / D.W, r.height / D.H); return [(e.clientX - r.left - r.width / 2) / s + D.W / 2, (e.clientY - r.top - r.height / 2) / s + D.H / 2]; }
  function start() {
    if (!cv2) { cv2 = document.createElement('canvas'); cv2.className = 'tlive'; const T = document.getElementById('title'); T.prepend(cv2);
      T.addEventListener('pointermove', e => { if (!D) return; const [x, y] = at(e); if (held > 0) return pull(x, y); if (e.pointerType === 'mouse') T.style.cursor = near(x, y) && !e.target.closest('button, a') ? 'grab' : ''; if (my !== null && x > D.x0 && x < D.x1) { const b = base(x); if ((my - b) * (y - b) < 0) { const p = Math.max(-1, Math.min(1, (y - my) / 14)); kick(x, p * D.H * .7 + Math.sign(p) * D.H * .15); if (Math.abs(x - sp.x) < 34) hop(); } } mx = x; my = y; });
      T.addEventListener('pointerdown', e => { if (!D || held > 0 || e.target.closest('button, a')) return; const [x, y] = at(e); mx = x; my = y; if (near(x, y)) { grab(x, y); T.setPointerCapture(e.pointerId); T.style.cursor = 'grabbing'; e.preventDefault(); } });
      for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) T.addEventListener(q, () => { if (held < 0) return; drop(); T.style.cursor = ''; mx = my = null; }); }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function leap() { if (!D || held > 0 || sp.h > 0) return; sp.st = 'crouch'; sp.T = .2; sp.big = 1; kick(sp.x, D.H * .3, 3); } // 튕기기 단추를 누르면 웅크렸다가 크게 뛰어오름
  function place() { if (!D) return [innerWidth / 2, innerHeight / 2]; const r = cv2.getBoundingClientRect(), s = Math.max(r.width / D.W, r.height / D.H), y = base(sp.x) + U(sp.x) - sp.h - 10; return [(sp.x - D.W / 2) * s + r.left + r.width / 2, (y - D.H / 2) * s + r.top + r.height / 2]; } // 거미의 화면 자리
  return { start, leap, at: place, get s() { return { sp, u, D, t }; }, run: n => { for (let i = 0; i < n * 40; i++) step(1 / 40); draw(); } };
})();
