// 박자 맞추기: 1초에 한 번씩 나는 '띵' 4번을 듣고, 다음 12번은 '띵'에 맞춰 줄을 당겼다 놓음(전작 싱크 맞추기 방식).
// '띵' 사이 한가운데마다 낮고 짧은 '뚝'이 나서, 다음 '띵'이 언제 올지 세기 쉬움(재는 건 '띵'만)
// 누른 때와 소리의 차이를 모아 위아래 20%씩 버리고 평균을 내서 그만큼 자동으로 보정('sp-sync', ms)
'use strict';
const SYNC = (() => {
  const INK = '#28242f', PLUM = '#412c60', PALE = '#a79fb2', BG = '#ddd5dc', SPB = 1, LISTEN = 4, TAPS = 12, ALL = LISTEN + TAPS, N = 40, SPAN = JW.good * SPB, $s = q => document.querySelector('#sync ' + q);
  let cv, c, W, H, run = null, raf = 0, last = 0, taps = [], shift = 0, goal = 0, u, v, w, z, held = null, ready = false, rig = rigNew(.5);
  const px = (x, y, col, a = 1, b = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), a, b); };
  const say = t => { $s('.symsg').innerHTML = `<span>${t}</span>`; }, ms = v => (v > 0 ? '+' : '') + v + 'ms', cur = () => +(localStorage.getItem('sp-sync') || 0);
  function save(n) { n = Math.max(-200, Math.min(300, Math.round(n))); localStorage.setItem('sp-sync', n); $s('#s-sync').value = n; $s('#s-syncv').textContent = ms(n); }
  const label = t => { const b = $s('[data-act=syncgo]'), l = b.querySelector('.lb') || b; l.textContent = t; };
  function size() { const a = Math.floor(cv.offsetWidth / 2), b = Math.floor(cv.offsetHeight / 2); if (a && (cv.width !== a || cv.height !== b)) { cv.width = a; cv.height = b; } W = cv.width; H = cv.height; c = cv.getContext('2d'); }
  function open() {
    stop(); taps = []; shift = goal = 0; [u, v, w, z] = [0, 0, 0, 0].map(() => new Float32Array(N + 1)); held = null;
    document.getElementById('sync').style.setProperty('--dbg', pxURL('C3_room')); show('sync'); paperAll(document.getElementById('sync')); label('시작'); save(cur());
    say('‘띵-뚝’을 네 번 듣고, 다섯 번째부터<br><b>‘띵’</b>에 맞춰 줄을 당겼다 놓아요.');
    if (!ready) { ready = true; cv = $s('.sycv'); const E = document.getElementById('sync');
      E.addEventListener('pointerdown', e => { if (held || e.target.closest('button, input, label')) return; e.preventDefault(); held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: clock(), far: 0, tx: 0, ty: 0 }; });
      addEventListener('pointermove', e => { if (!held || e.pointerId !== held.id) return; const a = e.clientX - held.x, b = e.clientY - held.y, d = Math.hypot(a, b), m = 70, q = d > m ? m * (1 + .3 * Math.log(d / m)) / d : 1; held.far = Math.max(held.far, d); held.tx = a * q / 2; held.ty = b * q / 2; });
      for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (h.far < 10) poke(); tap(h.far < 10 ? h.t : clock()); }); // 톡 누르기는 누른 때, 당겼으면 게임처럼 놓은 때를 잼
      addEventListener('keydown', e => { if (!run || e.repeat || ['Escape', 'Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); poke(); tap(clock()); }); }
    size(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function tock(t) { // '뚝': 나무 두드리는 듯 낮고 짧게. '띵'과 헷갈리지 않게 높이와 길이를 크게 다르게
    const o = AU.ctx.createOscillator(), e = AU.ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(560, t); o.frequency.exponentialRampToValueAtTime(260, t + .05);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.42, t + .002); e.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(e); e.connect(AU.sfx); o.start(t); o.stop(t + .1); }
  function poke() { for (let i = 1; i < N; i++) v[i] -= 420 * Math.sin(Math.PI * i / N) ** 2; }
  function go() { AU.ensure(); AU.pluckBuf(84, .9); AU.pluckBuf(91, .9); document.activeElement?.blur(); taps = []; shift = goal = 0; run = { n0: AU.now() + .9, next: 0 }; label('다시'); say('듣기 <b>4</b>'); }
  function stop() { run = null; held = null; } // 소리는 0.2초 앞까지만 예약하므로 나가면 바로 멎음
  function tap(t) {
    if (!run) return; const x = t - outLat() - run.n0, k = Math.round(x / SPB), e = x - k * SPB; if (k < LISTEN || k >= ALL || Math.abs(e) > SPB * .45 || taps.some(q => q.k === k)) return;
    taps.push({ k, e, at: performance.now() }); }
  function end() {
    run = null; const T = taps.map(q => q.e).sort((a, b) => a - b), n = T.length; if (n < 7) return say(`${TAPS}번 중 <b>${n}번</b>만 들어왔어요.<br>소리마다 한 번씩, 다시 해 볼까요?`);
    const cut = T.slice(Math.floor(n * .2), Math.ceil(n * .8)), avg = cut.reduce((a, b) => a + b, 0) / cut.length, sd = Math.sqrt(cut.reduce((a, b) => a + (b - avg) ** 2, 0) / cut.length);
    if (sd > .06) return say('들쭉날쭉해서 이번엔 바꾸지 않았어요.<br>소리에 몸을 맡기고 다시 해 볼까요?');
    const m = Math.round(avg * 1000); save(m); goal = avg; AU.pluck(76, AU.now(), .3, AU.sfx, .6); AU.pluck(83, AU.now() + .09, .3, AU.sfx, .6);
    say(Math.abs(m) < 12 ? `이미 거의 딱 맞아요! <b>${ms(m)}</b>` : `소리보다 평균 <b>${Math.abs(m)}ms ${m > 0 ? '늦게' : '빨리'}</b> 튕겨서<br>그만큼 자동으로 맞췄어요.`); }
  function step(h) { const g = held ? 20 : 6, K = 60000, F = 50; let a = 0, b = 0;
    for (let i = 1; i < N; i++) { const p = v[i], q = z[i]; v[i] += (K * (u[i - 1] + u[i + 1] - 2 * u[i]) - g * p + F * (a + v[i + 1] - 2 * p)) * h; z[i] += (K * (w[i - 1] + w[i + 1] - 2 * w[i]) - g * q + F * (b + z[i + 1] - 2 * q)) * h; a = p; b = q; }
    for (let i = 1; i < N; i++) { u[i] += v[i] * h; w[i] += z[i] * h; } if (held) { const e = 1 - Math.exp(-h * 60), i = N / 2; u[i] += (held.ty - u[i]) * e; w[i] += (held.tx - w[i]) * e; v[i] = z[i] = 0; } }
  function draw(now) {
    c.clearRect(0, 0, W, H); const r = rng(9); for (let x = 0; x < W; x += 7) { const a = r() * 3 | 0, b = r() * 3 | 0; px(x, a, BG, Math.min(7, W - x), H - a - b); } for (let y = 0; y < H; y += 6) { const a = r() * 3 | 0; if (a) { c.clearRect(0, y, a, 6); c.clearRect(W - a, y, a, 6); } }
    // 들은 소리와 튕긴 소리 표시: 앞의 넷은 빈 칸(듣기), 뒤의 열둘은 튕기면 채워짐
    const beat = run ? (AU.now() - outLat() - run.n0) / SPB : -1, g = Math.min(12, Math.floor((W - 24) / (ALL + 1))), X0 = Math.round((W - g * (ALL - 1) - g * .6) / 2);
    for (let i = 0; i < ALL; i++) { const x = X0 + i * g + (i >= LISTEN ? g * .6 : 0) - 2, on = run && Math.floor(beat) === i && beat - i < .3, hit = taps.some(t => t.k === i); px(x, 10 - (on ? 1 : 0), i < LISTEN ? PALE : PLUM, 5 + (on ? 1 : 0), 5 + (on ? 1 : 0)); if (!hit && !(on && i < LISTEN) && !(run && i < LISTEN && beat >= i)) px(x + 1, 11 - (on ? 1 : 0), BG, 3 + (on ? 1 : 0), 3 + (on ? 1 : 0)); }
    if (run) for (let i = 0; i < ALL - 1; i++) { const on = beat - i >= .5 && beat - i < .72, x = X0 + (i + .5) * g + (i >= LISTEN ? g * .6 : i === LISTEN - 1 ? g * .3 : 0); if (on) px(x - 1, 11, PLUM, 3, 3); } // 사이 '뚝'
    // 줄과 거미
    const y0 = Math.round(H * .46), a = W * .09, b = W * .91; let p = null; for (let i = 0; i <= N; i++) { const q = [a + (b - a) * i / N + w[i], y0 + u[i]]; if (p) { const m = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))); for (let j = 0; j < m; j++) px(p[0] + (q[0] - p[0]) * j / m, p[1] + (q[1] - p[1]) * j / m, INK, 2, 2); } p = q; }
    for (const x of [a, b]) { px(x - 3, y0 - 2, PLUM, 6, 6); px(x - 2, y0 - 1, PALE, 2, 2); }
    c.drawImage(rigDraw(rig), Math.round(W / 2 + w[N / 2] - 64 * rig.z), Math.round(y0 + u[N / 2] - 78 * rig.z));
    // 타이밍 막대: 가운데 노랑 = CRUSH 자리. 다 재고 나면 내가 친 자리들이 평균만큼 가운데로 옮겨 옴
    const bw = Math.round(W * .86 / 2), M = Math.round(W / 2), Y = H - 17, at = e => M + Math.max(-1, Math.min(1, e / SPAN)) * (bw - 2), pw = Math.round(JW.perf * SPB / SPAN * bw);
    px(M - bw - 2, Y - 2, INK, bw * 2 + 4, 12); px(M - bw, Y, '#8b8794', bw * 2, 8); px(M - pw, Y, '#f0c45c', pw * 2, 8); px(M - 1, Y, 'rgba(40,36,47,.55)', 2, 8);
    taps.forEach((t, i) => { const x = at(t.e - shift), k = Math.max(0, 1 - (now - t.at) / 260), l = i === taps.length - 1 && run ? 3 : 1; px(x - 1 - (l > 1 ? 1 : 0), Y - l - k * 4, INK, l > 1 ? 4 : 3, 8 + l * 2 + k * 4); px(x - (l > 1 ? 1 : 0), Y - l + 1 - k * 4, '#fefaf0', l > 1 ? 2 : 1, 6 + l * 2 + k * 4); }); }
  function frame(now) {
    if (!document.getElementById('sync').classList.contains('on')) { raf = 0; stop(); return; } raf = requestAnimationFrame(frame); const d = Math.min(.04, (now - last) / 1000); last = now;
    if (run) { while (run.next < ALL && run.n0 + run.next * SPB < AU.now() + .2) { const t = run.n0 + run.next * SPB, l = run.next < LISTEN; AU.pluck(l ? 91 : 84, t, .5, AU.sfx, .9); AU.noise2(t, .5, .05, 2400); if (run.next < ALL - 1) tock(t + SPB / 2); run.next++; }
      const k = Math.floor((AU.now() - outLat() - run.n0) / SPB); if (k !== run.k) { run.k = k; if (k >= 0 && k < LISTEN) say(`듣기 <b>${LISTEN - k}</b>`); else if (k === LISTEN) say('<b>지금부터 ‘띵’에 맞춰 튕겨요!</b>'); } if (AU.now() - outLat() - run.n0 > (ALL - .5) * SPB && !held) end(); }
    shift += (goal - shift) * (1 - Math.exp(-d * 5)); for (let q = d; q > 0; q -= 1 / 500) step(1 / 500); size();
    { const m = N / 2, k = 3 / rig.z, p = held ? 1 / (H * .24) : 0; rig.z = Math.max(.3, Math.round(H * .24 / 62 * 32) / 32); rigMove(rig, d, { vx: z[m] * k, vy: v[m] * k, px: w[m] * p, py: u[m] * p, gx: 0, gy: 0, now, grip: !!held, wet: false, hitT: -9999, hit: [0, -1], big: false, dizT: 0, pose: 'stand' }); } // 거미는 게임 화면과 같은 몸놀림
    draw(now); }
  return { open, go, stop, save, get s() { return { run, taps, SPB, u }; } };
})();
