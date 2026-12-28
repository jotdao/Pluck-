// 일기장 오른쪽 쪽의 작은 그림: 이 레벨에서 물건이 어디서 오고, 줄을 어느 쪽으로 얼마나 당겼다 놓는지 도트로 보여 줌.
// 순서와 무게는 실제 레벨 규칙(pick)에서 뽑고, 거미는 용수철, 물건은 부딪혀 튕기는 물체로 계산함
'use strict';
const HOW = (() => {
  const INK = '#28242f', PLUM = '#412c60', PALE = '#a79fb2', im = {}, DOT = 2, S3 = Math.sin(Math.PI / 6), C3 = Math.cos(Math.PI / 6);
  const load = n => im[n] || (im[n] = Object.assign(new Image(), { src: `art/${n}.webp` }));
  let cv, c, W, H, L, seq, dirs, form, clock = 0, raf = 0, last = 0, t, i, s, ob, st, again = 0, hang = false, small = {}, rig = rigNew(.5), kid = Object.assign(rigNew(.25), { col: 0xffffffff });
  // 물건이 오는 쪽(가운데에서 본 방향)
  const from = n => form === 'tri' ? [[0, -1], [-C3, S3], [C3, S3]][n.ax] : form === 'cross' ? [[0, -1], [0, 1], [-1, 0], [1, 0]][n.ax] : form === 'side' ? [-n.dir, 0] : [0, -n.dir];
  function fit(name, h) { const k = name + h; if (small[k]) return small[k]; const g = load(name); if (!g.naturalWidth) return null; // 그림을 도트 칸 크기로 줄임
    const w = Math.max(1, Math.round(h * g.naturalWidth / g.naturalHeight)), a = document.createElement('canvas'); a.width = w; a.height = h; const x = a.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, w, h);
    const I = x.getImageData(0, 0, w, h); for (let q = 3; q < I.data.length; q += 4) I.data[q] = I.data[q] > 110 ? 255 : 0; x.putImageData(I, 0, 0); return small[k] = a; }
  const px = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  function line(x0, y0, x1, y1, col, th = 1, gap = 0) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let q = 0; q <= n; q++) if (!gap || q % (gap * 2) < gap) px(x0 + (x1 - x0) * q / n, y0 + (y1 - y0) * q / n, col, th, th); }
  function head(x, y, dx, dy, n, col) { const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; for (let v = -n - 1; v <= n + 1; v++) for (let u = -n - 1; u <= n + 1; u++) { const a = -(u * dx + v * dy), e = Math.abs(u * dy - v * dx); if (a >= -.5 && a <= n && e <= a + .3) px(x + u, y + v, col); } } // 화살촉(뾰족한 끝이 x, y)
  function next() { i = (i + 1) % seq.length; t = 0; again = 0; st = 'come'; ob = null; }
  function set(canvas, level) {
    cv = canvas; L = level; const r = rng(7 + L.idx), S = L.stage; form = S.rot ? 'side' : S.tri === 3 ? 'tri' : S.tri === 4 ? 'cross' : 'flat';
    seq = []; const seen = new Set; const kids = !!L.kids; for (let q = 0; q < 60; q++) { const n = L.pick(q, r); const k = n.str === 's' ? 's' : 'w', id = (n.ax ?? n.dir) + k; if (!seen.has(id)) { seen.add(id); seq.push({ dir: n.dir, ax: n.ax, str: k, sud: !!L.sud && n.dir === 1, tw: (L.duo || L.twins) && (n.dir === 1 || !!L.stage.rot) && (!L.sud || k === 's') }); } }
    dirs = [...new Map(seq.map(n => { const u = from(n); return [u.map(v => v.toFixed(1)).join(), u]; })).values()]; hang = kids;
    [S.light, S.heavy].filter(Boolean).forEach(load); i = -1; s = { x: 0, y: 0, vx: 0, vy: 0 }; clock = 0; rigReset(rig); rigReset(kid); next(); size(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function size() { if (!cv) return; if (!raf && L && cv.offsetParent) { last = performance.now(); raf = requestAnimationFrame(frame); } /* 화면을 돌려 가려졌다 다시 보이면 이어서 움직임 */ W = Math.max(60, Math.floor(cv.offsetWidth / DOT)); H = Math.max(24, Math.floor(cv.offsetHeight / DOT)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c = cv.getContext('2d'); }
  const R = u => Math.abs(u[0]) < .1 ? H * .5 : Math.abs(u[1]) < .1 ? Math.min(W * .5, H * 1.1) : Math.min(W * .5, H * .78);
  function step(h) {
    const n = seq[i], u = from(n), beat = 60 / L.bpm, ti = beat * 2.2, w = 15, tr = ti - 1.45 / w, A = H * (again ? .16 : n.str === 's' ? .24 : .11), rc = H * .2; t += h; clock += h;
    const pull = st === 'come' && t > (again ? ti - beat * .7 : ti * .25) && t < tr; s.pull = pull ? A : 0;
    if (pull) { const k = 1 - Math.exp(-h * 9); s.x += (-u[0] * A - s.x) * k; s.y += (-u[1] * A - s.y) * k; s.vx = s.vy = 0; }
    else { s.vx += (-w * w * s.x - 5 * s.vx) * h; s.vy += (-w * w * s.y - 5 * s.vy) * h; s.x += s.vx * h; s.y += s.vy * h; }
    if (st === 'come') { const q2 = (t - ti + beat) / beat, d = rc + (again ? H * .9 * q2 * Math.max(0, 1 - q2) : n.sud && !n.tw ? (H * .4 - rc) * (1 - Math.max(0, t / ti * 2 - 1) ** 2) : (R(u) + H * .12 - rc) * Math.max(0, 1 - t / ti)) - Math.max(0, t - ti) * H; ob = { x: u[0] * d, y: u[1] * d };
      if (t > tr && Math.hypot(ob.x - s.x, ob.y - s.y) < rc) { const v = Math.max(H * 1.6, (s.vx * u[0] + s.vy * u[1]) * .9); ob.vx = u[0] * v + H * .35 * (i % 2 ? 1 : -1) * Math.abs(u[1]); ob.vy = u[1] * v - H * .3 * Math.abs(u[0]); s.vx *= .35; s.vy *= .35; s.hit = .16; s.hitT = clock * 1000; s.diz = s.hitT + 850; s.hu = u; s.big = n.str === 's'; if (n.tw && !again) { again = 1; t = ti - beat; } else st = 'fly'; } }
    else { ob.vy += H * 2.2 * h; ob.x += ob.vx * h; ob.y += ob.vy * h; if (t > ti + beat * 1.3) next(); }
    s.hit = Math.max(0, (s.hit || 0) - h); }
  // 거미: 게임 화면과 똑같은 몸놀림(game.js rigMove). 이 그림은 게임보다 살살 움직이므로 빠르기는 키워서 넘김
  function spider(d) { const u = from(seq[i]), k = 4 / rig.z, on = st === 'come'; rig.z = Math.max(.3, Math.round(H * .3 / 62 * 32) / 32); const p = s.pull ? .75 / (H * .24) : 0; if (s.pull) s.diz = 0;
    rigMove(rig, d, { vx: s.vx * k, vy: s.vy * k, px: s.x * p, py: s.y * p, gx: on ? u[0] : 0, gy: on ? u[1] : 0, now: clock * 1000, grip: !!s.pull, wet: false, hitT: s.hitT ?? -9999, hit: s.hu || [0, -1], big: !!s.big, dizT: s.diz || 0, pose: 'stand' });
    kid.z = Math.max(.2, rig.z / 2); rigMove(kid, d, { vx: 0, vy: 0, px: 0, py: 0, gx: 0, gy: 0, now: clock * 1000, grip: false, wet: false, hitT: -9999, hit: [0, -1], big: false, dizT: 0, pose: 'stand' }); }
  function draw() {
    c.clearRect(0, 0, W, H); const X = Math.round(W / 2), Y = Math.round(H / 2), x = X + s.x, y = Y + s.y, n = seq[i], u = from(n);
    // 줄과 묶인 기둥
    const e = Math.min(W * .42, H * 1.05), v = H * .46, ends = form === 'flat' ? [[-e, 0], [e, 0]] : form === 'side' ? [[0, -v], [0, v]] : form === 'cross' ? [[-v * 1.5, 0], [v * 1.5, 0], [0, -v], [0, v]] : [[0, v], [-C3 * v * 1.2, -S3 * v * 1.5], [C3 * v * 1.2, -S3 * v * 1.5]];
    for (const [a, b] of ends) { line(X + a, Y + b, x, y, INK, 2); px(X + a - 2, Y + b - 2, PLUM, 6, 6); px(X + a - 1, Y + b - 1, PALE, 2, 2); }
    // 물건이 올 수 있는 쪽: 옅은 점선과 화살촉, 지금 오는 쪽은 진하게
    for (const d of dirs) { const on = st === 'come' && d[0].toFixed(1) === u[0].toFixed(1) && d[1].toFixed(1) === u[1].toFixed(1), q = H * .25, r = R(d) - 3, o = form === 'flat' || form === 'side' || Math.abs(d[0] * d[1]) > .1 ? 0 : 0; if (!on) { line(X + d[0] * r + o, Y + d[1] * r, X + d[0] * (q + 3), Y + d[1] * (q + 3), PALE, 1, 2); head(X + d[0] * q, Y + d[1] * q, -d[0], -d[1], 4, PALE); } }
    if (hang && H >= 50) for (const k of form === 'side' ? [[0, -v * .85], [0, v * .45]] : form === 'tri' ? [ends[1], ends[2]].map(p => p.map(q => q * .78)) : [[-e * .62, 0], [e * .62, 0]]) { // 꼬마 거미: 줄에서 짧은 실로 매달림
      const q = form === 'flat' ? .38 : form === 'tri' ? .22 : 1 - Math.min(1, Math.hypot(...k) / (k[0] ? v * 1.5 : v)), ax = X + k[0] + s.x * q, ay = Y + k[1] + s.y * q, o = form === 'side' ? H * .16 : 0, bx = ax + o, by = ay + H * (o ? .03 : .06); line(ax, ay, bx, by, INK, 1); c.drawImage(rigDraw(kid), Math.round(bx - 64 * kid.z), Math.round(by - 41 * kid.z)); }
    // 당기는 쪽: 거미 옆의 굵은 보라 화살표. 줄이 쉬는 자리에서 시작하고 길이가 곧 당기는 세기
    if (s.pull) { const l = s.pull + H * .1, o = H * .3, ax = X + u[1] * o, ay = Y - u[0] * o, bx = ax - u[0] * l, by = ay - u[1] * l; line(ax - 1, ay - 1, bx - 1, by - 1, PLUM, 3); head(bx - u[0] * 5, by - u[1] * 5, -u[0], -u[1], 6, PLUM); }
    c.drawImage(rigDraw(rig), Math.round(x - 64 * rig.z), Math.round(y - 78 * rig.z));
    const o = ob && fit(n.str === 's' ? L.stage.heavy : L.stage.light, Math.round(H * (n.str === 's' ? .28 : .23))); if (o) { const ox = Math.round(X + ob.x - o.width / 2), oy = Math.round(Y + ob.y - o.height / 2); c.drawImage(o, ox, oy); if (n.tw && !again && st === 'come') for (const q of [.2, .5, .8]) { line(ox - 2, oy + o.height * q + 2, ox + o.width + 1, oy + o.height * q - 2, INK, 2); line(ox - 2, oy + o.height * q + 2, ox + o.width + 1, oy + o.height * q - 2, '#fcf6ec', 1); } }
    if (s.hit > 0) for (let q = 0; q < 6; q++) { const a = q * 1.05, r = H * .2 + (.16 - s.hit) * 90; px(x + u[0] * H * .12 + Math.cos(a) * r, y + u[1] * H * .12 + Math.sin(a) * r, INK, 2, 2); }
  }
  function frame(now) { if (!cv || !cv.isConnected || !cv.offsetParent) { raf = 0; return; } raf = requestAnimationFrame(frame); const d = Math.min(.05, (now - last) / 1000); if (d < .015) return; last = now; for (let q = 0; q < 8; q++) step(d / 8); size(); spider(d); draw(); }
  return { fit, set, size, sim(d) { for (let q = 0; q < d * 240; q++) { step(1 / 240); if (q % 4 === 3) spider(1 / 60); } draw(); } };
})();

// ---------- 도트 조각 ----------
// 찢은 종이 판: 단추와 같은 계단 가장자리. kind: '' 네모, 'tab' 아래는 곧게, 'arrow' 오른쪽이 화살촉
function torn(el, kind = '', seed = 1) {
  let b = el.querySelector(':scope > .tbg'); if (!b) { b = document.createElement('i'); b.className = 'tbg'; el.prepend(b); }
  const r = rng(seed * 977 + 5), j = () => [0, 0, 2, 2, 4][r() * 5 | 0], w = el.offsetWidth || 200, h = el.offsetHeight || 48, n = Math.max(4, Math.round(w / 14)), m = Math.max(2, Math.round(h / 12)), P = [], X = v => typeof v === 'number' ? v + 'px' : v, add = (x, y) => P.push(X(x) + ' ' + X(y)), pc = q => (q * 100).toFixed(2) + '%';
  const tip = kind === 'arrow' ? 20 : 0;
  for (let i = 0; i < n; i++) { const y = i === 0 || (!tip && i === n - 1) ? 4 : j(); add(`calc(${pc(i / n)} - ${tip * i / n}px)`, y); add(`calc(${pc((i + 1) / n)} - ${tip * (i + 1) / n}px)`, y); }
  if (tip) { const k = 5; for (let i = 0; i < k; i++) { const x = `calc(100% - ${20 - i * 4}px)`; add(x, pc(i / k / 2)); add(x, pc((i + 1) / k / 2)); } for (let i = k - 1; i >= 0; i--) { const x = `calc(100% - ${20 - i * 4}px)`; add(x, pc(1 - (i + 1) / k / 2)); add(x, pc(1 - i / k / 2)); } }
  else for (let i = 0; i < m; i++) { const x = `calc(100% - ${j()}px)`; add(x, pc(i / m)); add(x, pc((i + 1) / m)); }
  if (kind === 'tab') { add('100%', '100%'); add(0, '100%'); } else for (let i = n; i > 0; i--) { const y = `calc(100% - ${i === 1 || (!tip && i === n) ? 4 : j()}px)`; add(`calc(${pc(i / n)} - ${tip * i / n}px)`, y); add(`calc(${pc((i - 1) / n)} - ${tip * (i - 1) / n}px)`, y); }
  for (let i = m; i > 0; i--) { const x = j(); add(x, pc(i / m)); add(x, pc((i - 1) / m)); }
  b.style.clipPath = `polygon(${P.join(',')})`; }
// 최고 기록 등급: 결과창과 똑같이 거미줄이 보이는 글자. 자리가 작아서 한 칸을 1px로 촘촘하게(작은 칸으로 줄이면 거미줄이 뭉개짐)
function stampArt(ch) { const a = webLetter(ch, innerWidth <= 760 || innerHeight <= 680 ? 50 : 62, 'PS'.includes(ch) ? GRADE[ch].col : [65, 44, 96], { ...('PS'.includes(ch) ? GRADE[ch] : 0), pad: 6, base: 'PS'.includes(ch) ? 1 : .42 }); a.className = 'stamp big'; return a; }
