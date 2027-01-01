// 화면 흐름: 타이틀 → (처음이면) 도입 9컷 → 1강 → 1-1. 그 뒤로는 연습 일기장에서 고르기
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get best() { try { return JSON.parse(localStorage.getItem('sp-best')) || {}; } catch (e) { return {}; } },
  setBest(id, acc) { const b = this.best; if (!(id in b) || acc > b[id]) { b[id] = acc; localStorage.setItem('sp-best', JSON.stringify(b)); return true; } return false; },
  get full() { try { return JSON.parse(localStorage.getItem('sp-full')) || {}; } catch (e) { return {}; } }, // 풀콤보: 1 = 놓침 없음, 2 = 전부 CRUSH
  setFull(id, v) { const f = this.full; if (!(f[id] >= v)) { f[id] = v; localStorage.setItem('sp-full', JSON.stringify(f)); } },
  get fast() { try { return JSON.parse(localStorage.getItem('sp-fast')) || {}; } catch (e) { return {}; } }, // 빠른 배속 기록 { 레벨: { 배속: 정확도 } }
  setFast(id, v, acc) { const f = this.fast, o = f[id] || (f[id] = {}); if (!(v in o) || acc > o[v]) { o[v] = acc; localStorage.setItem('sp-fast', JSON.stringify(f)); return true; } return false; },
  flag(k, v) { if (v === undefined) return localStorage.getItem('sp-' + k) === '1'; localStorage.setItem('sp-' + k, v ? '1' : '0'); },
};
const eul = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 === 0 ? '를' : '을'; }; // 받침 있으면 '을', 없으면 '를'
function grade(a) { return a >= 100 ? 'P' : a >= 95 ? 'S' : a >= 90 ? 'A' : a >= 80 ? 'B' : a >= 65 ? 'C' : 'D'; }
function cleared(L) { const b = store.best[L.id]; if (b === undefined) return false; return b >= needOf(L); }
const needOf = L => L.st <= 2 ? 0 : L.st === 3 ? 50 : 65; // 마지막 레벨에서 다음 장이 열리는 정확도: 1·2장은 끝까지만, 3장은 절반, 그 뒤는 C
const lastMain = () => LEVELS.filter(l => !l.stage.s2).pop(); // 메인의 마지막 = 6-S
const exOld = () => store.flag('exold'); // 6장이 EX이던 때 5-S를 깨서 EX·빠른 배속을 이미 연 사람은 그대로 열어 둠
try { if (localStorage.getItem('sp-mig6') === null) { localStorage.setItem('sp-mig6', '1'); if (store.best['5-3'] >= 65) store.flag('exold', 1); } } catch (e) {}
const lastOf = st => LEVELS.find(l => l.st === st && l.last);
// 장 단위로 열림: 장이 열리면 그 장의 레벨은 전부 열림. 앞 장의 마지막(1-S)을 깨면 다음 장, 6-S를 깨면 EX(7~9장) 전부. 기록이 있는 장은 계속 열려 있음
function isOpen(L) { return store.flag('all') || L.st === 1 || (L.stage.s2 ? cleared(lastMain()) || exOld() : cleared(lastOf(L.st - 1))) || LEVELS.some(l => l.st === L.st && store.best[l.id] !== undefined); }

const dexSeen = () => { const d = dex.get(); return store.flag('all') ? Object.fromEntries(RELICS.map(r => [r.id, d[r.id] || 0])) : d; }; // '모든 레벨 열기'면 백과도 다 보여 줌(기록은 안 건드려서 다시 잠그면 원래대로)
const SPD_SLOW = [.5, .6, .7, .8, .9], SPD_FAST = [1.25, 1.5, 1.75, 2, 2.5, 3], SPDS = [...SPD_SLOW, 1, ...SPD_FAST], fastOpen = () => store.flag('all') || cleared(lastMain()) || exOld();
const exOpen = () => LEVELS.some(l => l.stage.s2 && isOpen(l)); // EX는 6-S를 깨기 전에는 있다는 것도 안 보여 줌
const exNew = () => cleared(lastMain()) && !store.flag('exseen'); // 해금 알림은 한 번만

// 찢은 종이 가장자리 만들기
function tear(el, seed = Math.random() * 1000) {
  // 계단처럼 꺾인 픽셀 가장자리(가로·세로 선만, 2px 단위)
  const r = rng(Math.floor(seed * 9973)), j = () => (Math.floor(r() * 3) * 2) + 'px', pts = [], n = 18, m = 4;
  let a = j(); for (let i = 0; i < n; i++) { const x0 = (i / n * 100).toFixed(2) + '%', x1 = ((i + 1) / n * 100).toFixed(2) + '%'; pts.push(`${x0} ${a}`, `${x1} ${a}`); a = j(); }
  for (let i = 0; i < m; i++) { const y0 = (i / m * 100).toFixed(1) + '%', y1 = ((i + 1) / m * 100).toFixed(1) + '%', b = j(); pts.push(`calc(100% - ${b}) ${y0}`, `calc(100% - ${b}) ${y1}`); }
  for (let i = n; i > 0; i--) { const x0 = (i / n * 100).toFixed(2) + '%', x1 = ((i - 1) / n * 100).toFixed(2) + '%', b = j(); pts.push(`${x0} calc(100% - ${b})`, `${x1} calc(100% - ${b})`); }
  for (let i = m; i > 0; i--) { const y0 = (i / m * 100).toFixed(1) + '%', y1 = ((i - 1) / m * 100).toFixed(1) + '%', b = j(); pts.push(`${b} ${y0}`, `${b} ${y1}`); }
  el.style.clipPath = `polygon(${pts.join(',')})`;
}
function paperBtn(b) {
  if (!b.firstElementChild || b.firstElementChild.tagName !== 'SPAN') { const s = document.createElement('span'), t = b.innerHTML, ic = b.dataset.ic; // data-ic = 기호, data-only = 글자 없이 기호만
    s.innerHTML = (ic ? icon(ic) : '') + (b.dataset.only === undefined ? `<em class="lb">${t}</em>` : ''); if (ic) { b.title = b.textContent; b.setAttribute('aria-label', b.textContent); }
    b.textContent = ''; b.appendChild(s); }
  tear(b.firstElementChild);
  b.style.rotate = '0deg';
}
// 풀콤보 딱지: 거미줄 실로 박음질한 리본. 전부 CRUSH = 노랑, BRUSH가 섞임 = 먹색. 큰 것(결과창)은 끝에 꼬마 거미가 매달림.
// 글자는 글꼴 상자가 아니라 실제로 칠해진 획을 재서 한가운데에 놓음(글꼴 상자로 맞추면 위로 치우쳐 보임)
const FCB = {};
function fullBadge(cr, big) {
  const key = '' + cr + big; if (FCB[key]) return FCB[key];
  const S = 4, INK = '#28242f', [face, lit, back, silk, txt] = cr ? ['#f0c45c', '#fbdf93', '#b8862f', '#8a5d1c', INK] : ['#3a3445', '#574f66', '#1d1925', '#b9b3c4', '#fcf6ec'], font = big ? '700 50px WebCrush, sans-serif' : '700 32px WebCrush, sans-serif';
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); g.font = font; const tw = Math.ceil(g.measureText('풀콤보').width / S), H = big ? 23 : 12, T = big ? 7 : 3, w = tw + (big ? 14 : 6), W = w + T * 2, y1 = big ? 2 : 0;
  c.width = W * S; c.height = (H + y1 + (big ? 13 : 1)) * S; const px = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x * S, y * S, a * S, b * S); };
  // 뒤로 접힌 꼬리: 제비 꼬리처럼 갈라짐
  for (const f of [0, 1]) for (let y = 0; y < H - (big ? 3 : 2); y++) { const h = H - (big ? 3 : 2), cut = Math.round((1 - Math.abs(y - (h - 1) / 2) / (h / 2)) * T * .55), len = T + 2 - cut, Y = y + y1 + (big ? 3 : 2), edge = y === 0 || y === h - 1; px(f ? W - T - 2 : cut, Y, len, 1, edge ? INK : back); px(f ? W - cut - 1 : cut, Y, 1, 1, INK); }
  // 앞판
  px(T, y1, w, H, INK); px(T + 1, y1 + 1, w - 2, H - 2, face); px(T + 1, y1 + 1, w - 2, 1, lit); px(T + 1, y1 + H - 2, w - 2, 1, back);
  if (big) { // 박음질 두 줄과 왼쪽 위 구석에 친 거미줄
    for (let x = T + 3; x < T + w - 4; x += 4) { px(x, y1 + 3, 2, 1, silk); px(x, y1 + H - 4, 2, 1, silk); }
    const kx = W - 4, y0 = y1 + H - 1; px(kx, y0 - 2, 1, 7, INK); // 오른쪽 꼬리에 매달린 꼬마
    ['x..xx..x', '.xxxxxx.', 'xxoxxoxx', '.xxxxxx.', 'x.x..x.x'].forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') px(kx - 4 + i, y0 + 5 + j, 1, 1, q === 'o' ? '#fcf6ec' : INK); }));
  }
  const k = document.createElement('canvas'); k.width = c.width; k.height = 120; const q = k.getContext('2d', { willReadFrequently: true }); q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = txt; q.fillText('풀콤보', k.width / 2, 60);
  const d = q.getImageData(0, 0, k.width, 120).data; let a = 1e9, b = -1, l = 1e9, r = -1; for (let i = 3; i < d.length; i += 4) if (d[i] > 90) { const p = i >> 2, x = p % k.width, y = p / k.width | 0; a = Math.min(a, y); b = Math.max(b, y); l = Math.min(l, x); r = Math.max(r, x); }
  g.drawImage(k, Math.round(c.width / 2 - (l + r + 1) / 2), Math.round((y1 + H / 2) * S - (a + b + 1) / 2));
  const out = `<img class="fc${big ? ' big' : ''}" alt="풀콤보" width="${c.width / 2}" height="${c.height / 2}" src="${c.toDataURL()}">`; if (document.fonts.check(font, '풀콤보')) FCB[key] = out; return out; // 글꼴을 아직 못 받았으면 다음에 다시 그림
}
function paperAll(root = document) { $$('.pb', root).forEach(paperBtn); $$('.paper', root).forEach(p => { p.style.borderRadius = '0'; }); }

// 멈춤: 소리 장치는 끄지 않고(아이폰은 다시 켜기를 거절할 수 있음) 게임 시계만 붙잡음.
// 풀 때 멈춰 있던 시간만큼 게임·노래 시작 시각을 뒤로 밀어서, 멈춘 동안 장애물이 지나가 버리지 않게 함
function holdOn() {
  if (G.paused) return; G.pb = beatNow(); G.paused = true; G.hold = AU.now(); SONG.hold = true; AU.hush();
}
function holdOff(at = AU.now()) { // at: 다시 흐르기 시작한 시각(박자에 맞춰 풀 때)
  if (!G.paused) return; // 두 번 풀면 노래가 멈춘 시간만큼 또 밀림
  const dt = at - (G.hold ?? at); G.t0 += dt; SONG.t0 += dt; G.paused = false; SONG.back();
}
function show(id) { GO.k++; $$('.scr').forEach(s => { s.classList.toggle('on', s.id === id); s.inert = false; }); MENU.screen(id); }
function setAcc(c) { document.documentElement.style.setProperty('--acc', c); }

// ---------- 화면 전환 ----------
// 웹사이트처럼 옅어지거나 미끄러지지 않고, 만화 영화처럼 한 장씩 짠 동작으로 바꿈(사용자 2027-01-02: 고프레임·웹사이트 같은 모션 싫음, 디즈니 12원칙).
// 거미줄이 화면 가장자리에서 짜여 들어와 주인공 둘레로 오므라듦 → 잠깐 머묾 → 살짝 벌어졌다(예비 동작) 탁 닫힘 → 까만 사이에 화면을 바꿈 → 벌어지며 열림.
// 모든 동작은 초당 24장. 속도는 숫자 표(장마다의 자리)로 정함. 늦어져도 장을 건너뛰지 않음
const GO = {
  k: 0, MS: 1000 / 24, busy: 0, // k = 화면이 바뀐 횟수(기다리는 사이 다른 데로 갔는지 봄)
  calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  // n장짜리 동작: fn(몇 번째 장). 거짓을 돌려주면 끝. 첫 장은 바로 그림
  film(fn) { let i = 0, t0 = performance.now(); if (fn(0) === false) return; const go = now => { if (now - t0 >= this.MS - 3) { t0 = Math.max(t0 + this.MS, now - this.MS); if (fn(++i) === false) return; } requestAnimationFrame(go); }; requestAnimationFrame(go); },

  // ----- 거미줄 조리개 -----
  ANG: [0, 27, 61, 88, 122, 149, 183, 208, 243, 271, 299, 334], FAR: [1, .92, 1.06, .95, 1.03, .9, 1.05, .96, 1, .93, 1.07, .97], // 줄마다 벌어진 각과 길이가 조금씩 다름(손으로 친 줄처럼)
  rim() { // 각도마다 테두리까지의 비율: 살과 살 사이는 안쪽으로 처짐
    if (this._rim) return this._rim; const q = new Float32Array(720), A = this.ANG, N = A.length;
    for (let i = 0; i < N; i++) { const a = A[i] * 2, b = (i + 1 < N ? A[i + 1] : 360) * 2; for (let k = a; k < b; k++) { const t = (k - a) / (b - a); q[k] = (this.FAR[i] * (1 - t) + this.FAR[(i + 1) % N] * t) * (1 - .17 * Math.sin(Math.PI * t)); } } return this._rim = q;
  },
  paint([cx, cy], R) { // (cx, cy) = 화면 자리, R = 구멍 크기(px). 도트 한 칸씩 찍음
    const c = this.cv || (this.cv = Object.assign(document.createElement('canvas'), { id: 'iris' })); if (!c.parentNode) document.body.append(c);
    const u = Math.max(2, Math.min(6, Math.round(innerHeight / 290))), w = Math.ceil(innerWidth / u), h = Math.ceil(innerHeight / u); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c.style.width = w * u + 'px'; c.style.height = h * u + 'px'; this.im = null; }
    const g = c.getContext('2d'), im = this.im || (this.im = g.createImageData(w, h)), px = new Uint32Array(im.data.buffer), q = this.rim(), r = R / u, x0 = cx / u, y0 = cy / u, gap = 7 + r * .16; px.fill(0);
    const INK = 0xff160d10, HI = 0xffeaf3f9, LO = 0xff4d3f45, mid = 0xff827a88, sp = this.ANG.map(a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]); // 색은 ABGR
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy); if (d < r * .74 - 1) continue; if (d > (r + gap * 4.5) * 1.08) { px[y * w + x] = INK; continue; }
      const a = Math.atan2(dy, dx) * 360 / Math.PI, k = ((a | 0) + 720) % 720, s = d / q[k] - r; if (s < 0) continue; // 구멍 안
      px[y * w + x] = s < 1.5 ? HI : s % gap < 1 && s < gap * 4.5 ? (s < gap * 2 ? mid : LO) : INK; }
    for (const [a, b] of sp) for (let d = r * .8; d < w + h; d++) { const x = Math.round(x0 + a * d), y = Math.round(y0 + b * d); if (x < 0 || y < 0 || x >= w || y >= h) { if (d > r + 40) break; continue; } const i = y * w + x; if (px[i]) px[i] = d < r + gap * 2 ? HI : d < r + gap * 4.5 ? mid : LO; }
    g.putImageData(im, 0, 0);
  },
  off() { if (this.cv) this.cv.remove(); },
  // from·to: 구멍 가운데를 주는 함수, r: 머무는 크기, ready: 다 받았다는 약속, swap: 까만 사이에 할 일, after: 열리기 시작할 때 할 일
  cut({ from, r = 90, to, ready, swap, after, quick }) {
    if (this.busy) return; if (this.calm()) return Promise.resolve(ready).then(swap).then(after);
    this.busy = 1; let ok = !ready, i2 = -1, off = 0, p = from(); if (ready) Promise.resolve(ready).then(() => { ok = 1; }, () => { ok = 1; });
    const far = ([x, y]) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.35, lerp = k => r + (far(p) - r) * k;
    // 닫기: 가장자리에 걸림 → 도로 살짝 밀림 → 빨려 들 듯 오므라듦 → 지나치게 조였다 되돌아와 머묾 → 벌어졌다 탁
    const IN = quick ? [lerp(.62), lerp(.3), lerp(.06), r * .88, r] : [lerp(.8), lerp(.72), lerp(.76), lerp(.58), lerp(.3), lerp(.1), r * .84, r * 1.06, r, r * .98, r], SHUT = quick ? [r * 1.1, r * .4, 0] : [r * 1.1, r * 1.16, r * .55, r * .12, 0];
    this.film(i => {
      p = from ? from() : p; if (i < IN.length) return this.paint(p, IN[i]);
      if (i2 < 0) { if (!ok) return this.paint(p, r * [1, 1.03, 1.05, 1.03, 1, .98][(i >> 1) % 6]); i2 = i; } // 아직 못 받았으면 거미줄이 숨 쉬듯 흔들리며 기다림
      const j = i - i2; if (j < SHUT.length) return this.paint(p, SHUT[j]);
      if (j === SHUT.length) { from = null; try { swap(); } catch (e) { console.error(e); } return; }
      if (!off) { off = i; p = to(); if (after) after(); }
      const m = far(p), OUT = quick ? [.07, .2, .5, .85] : [.05, .13, .17, .15, .13, .32, .62, .95]; // 열기: 뽁 뚫림 → 한 번 움찔 → 확 벌어짐
      if (i - off < OUT.length) return this.paint(p, m * OUT[i - off]); this.off(); this.busy = 0; return false;
    });
  },

  // ----- 자리 찾기 -----
  mid: () => [innerWidth / 2, innerHeight / 2],
  on(e) { const q = e && e.getBoundingClientRect(); return q && q.width > 40 ? [q.left + q.width / 2, q.top + q.height / 2] : this.mid(); },
  photo() { return this.on($('.dphoto .ph')); },
  spider() { const x = GEO.cx + B.x, y = GEO.cy + B.y; return ROT ? [y, innerHeight - x] : [x, y]; }, // 게임 속 거미의 화면 자리

  // ----- 일기장이 실에 매달려 내려옴 -----
  // 떨어지며 빨라짐 → 실이 팽팽해지며 지나침 → 튀어 올랐다 잦아듦. 색인표와 사진은 한 박자 늦게 따라와 덜렁임. 자리 잡으면 실이 풀려 위로 말려 올라감
  hang(short) {
    const b = $('.book'), pb = $$('#diary > .pb'), gd = GUIDE.on() && GUIDE.el; if (!b || this.calm()) return;
    const q = b.getBoundingClientRect(), z = q.width / b.offsetWidth || 1, D = short ? Math.min(220, q.bottom) : q.bottom + 30, n = v => Math.round(v / 2) * 2;
    const Y = [...(short ? [-1, -.45] : [-1, -.88, -.62, -.24]).map(v => n(v * D / z)), 26, 36, 16, -12, -18, -8, 6, 10, 4, -2, 0, 0], F = [0, 0, -14, -44, -130], lag = [['.tabs', 1, .16, 8], ['.dphoto', 2, .2, 10], ['.srel', 3, .24, 10]].map(([s, d, k, m]) => [$(s), d, k, m]);
    const th = [18, 82].map(x => { const e = document.createElement('i'); e.className = 'bthread'; e.style.left = x + '%'; b.append(e); return e; }), all = [b, ...pb, ...lag.map(l => l[0])].filter(Boolean);
    all.forEach(e => { e.style.willChange = 'translate'; }); const clear = () => { all.forEach(e => { e.style.translate = e.style.willChange = ''; }); th.forEach(e => e.remove()); if (gd) gd.style.visibility = ''; }; if (this.unhang) this.unhang(); let live = 1; this.unhang = () => { live = 0; clear(); this.unhang = null; }; if (gd) gd.style.visibility = 'hidden';
    const at = i => Y[Math.max(0, Math.min(Y.length - 1, i))];
    this.film(i => {
      if (!live) return false; if (i >= Y.length + F.length) { this.unhang(); return false; }
      b.style.translate = `0 ${at(i)}px`; if (at(i) === 26) { AU.paper(); AU.pluck(50, AU.now(), .3, AU.sfx, .4); } // 실이 팽팽해지는 순간
      for (const [e, d, k, m] of lag) if (e) { const v = at(i - d) - at(i - d - 1); e.style.translate = i < 4 ? '' : `0 ${n(Math.max(-2, Math.min(m, v * k)))}px`; }
      pb.forEach((e, j) => { e.style.translate = `0 ${[-90, -90, -90, -90, -40, 10, -6, 2][i - j * 2] ?? (i < j * 2 ? -90 : 0)}px`; }); // 구석 단추는 따로, 하나씩 늦게
      if (i >= Y.length) th.forEach((e, j) => { e.style.translate = `${i - Y.length > 1 ? (j ? -4 : 4) : 0}px ${F[i - Y.length]}vh`; });
      if (i === Y.length - 2 && gd) { gd.style.visibility = ''; this.pop($('.card', gd)); }
    });
  },
  // ----- 쪽지·창이 뜰 때: 접힌 종이가 튀어 펴짐(납작 → 길쭉 → 눌림 → 제자리). 옅어지지 않음 -----
  POP: [[1.16, .12], [.94, 1.1], [1.04, .95], [.99, 1.02], [1, 1]],
  pop(e, origin = '50% 50%') { if (!e || this.calm()) return; const k = e.popK = (e.popK || 0) + 1, P = this.POP; this.film(i => { if (e.popK !== k) return false; const [x, y] = P[Math.min(i, P.length - 1)]; e.style.transformOrigin = origin; e.style.scale = i >= P.length - 1 ? '' : `${x} ${y}`; return i < P.length - 1; }); },
  fold(e) { if (!e || this.calm()) return; e.popK = (e.popK || 0) + 1; this.film(i => { if (i > 2) { e.style.scale = ''; if (this.busy) e.style.visibility = 'hidden'; return false; } e.style.scale = ['1.03 .94', '.97 1.06', '1.12 .2'][i]; }); return () => { e.style.visibility = ''; }; }, // 고른 창은 접혀 사라짐(닫히는 거미줄 속에 거미가 보이게)
  // 게임 중 표시는 위에서 툭 내려와 걸림
  hud() { const L = $$('#hud .pz, #hud .hp'); if (!this.calm()) this.film(i => { L.forEach((e, j) => { const y = [-120, -60, 8, -4, 0][Math.max(0, Math.min(4, i - j))]; e.style.translate = y ? `0 ${y}px` : ''; }); return i < 6; }); },

  // ----- 어디서 어디로 -----
  open(fn) { const [x, y] = TITLE.at(); TITLE.leap(); this.cut({ from: () => [x, y - 30], r: 96, to: () => this.mid(), swap: fn, after: () => { if ($('#diary').classList.contains('on')) this.hang(); } }); }, // 거미가 웅크렸다 뛰어오르고, 공중에 뜬 사이 거미줄이 그 둘레로 닫힘
  close(fn) { this.cut({ from: () => this.photo(), r: 70, quick: 1, to: () => TITLE.at(), swap: fn }); },
  rise(fn) { if (this.busy) return; const un = this.fold($('#pause.on .card, #result.on .card')); this.cut({ from: () => this.spider(), r: 80, quick: 1, to: () => this.mid(), swap: () => { if (un) un(); fn(); }, after: () => this.hang(1) }); },
  level(from, ready, start) { // 레벨로: 일기장에서는 장 사진 둘레로, 게임에서는 거미 둘레로 닫힘. 열리면 거미가 실을 타고 내려앉음(game.js enter)
    const s = from && from.id, again = s === 'pause' || s === 'result', un = again && this.fold($('.card', from));
    this.cut({ from: () => s === 'diary' ? this.photo() : again ? this.spider() : this.mid(), r: s === 'diary' ? Math.min(150, ($('.dphoto').offsetWidth || 200) * .42) : 80, quick: again, ready, to: () => this.spider(), swap: () => { if (un) un(); start(); }, after: () => this.hud() });
  },
};

// 팝업·도감에 쓸 그림과 글꼴을 첫 화면이 뜬 뒤 미리 받아 풀어 둠(열 때 받으면 그만큼 늦게 뜸). 바로 필요한 것부터 네 개씩
const HEROLIT = k => `art/heroph_${k}.webp`; // 도입부 방에 선 모습: 모니터(왼쪽 뒤)와 휴대폰 빛을 계산해 칠한 것(같은 폴더 paint.py)
const WARM = new Map(); // 받아 둔 그림: 이름 → { i, p: 받아서 풀기까지의 약속(성공 = true), ok }
function warm(n) {
  const o = WARM.get(n); if (o) return o; const i = new Image(), w = { i, ok: false }; i.src = 'art/' + n; WARM.set(n, w);
  w.p = i.decode().then(() => w.ok = true, () => { if (i.complete && i.naturalWidth) return w.ok = true; WARM.delete(n); return false; }); return w; // 못 받은 건 잊어버려서 다음에 다시 받아 봄
}
const side = () => innerWidth > innerHeight ? 'pc' : 'm';
// 컷 하나가 다 차려지는 데 드는 그림: 배경, 위에 얹는 거미·그림자, 주인공. 이게 다 와야 컷을 보여 줌
const cutArt = c => c.diary ? ['px_C3_room_' + side() + '.webp', 'dd_day1.webp'] : [`px_${c.bg}_${side()}.webp`, ...CutFX.art(c.bg, side()), ...(c.hero ? [HEROLIT(side()).slice(4)] : [])];
async function warmAll(list, n = 4) { list = [...list]; const next = async () => { while (list.length) await warm(list.shift()).p; }; await Promise.all(Array.from({ length: n }, next)); }
// 받는 차례: 첫 화면 → 곧 볼 것(처음이면 도입부 컷 차례대로, 아니면 일기장) → 소리와 나머지 그림 → 설명 릴스.
// 전에는 소리 45개(5.5MB)를 맨 먼저 한꺼번에 받아서, 도입부 배경이 늦고 그 위의 거미와 실만 먼저 떠 있었음
const photo = S => `px_${S.bg}_pc.webp`; // 일기장에 붙은 장 사진: 휴대폰에서도 가로 그림(세로 그림을 가로 칸에 넣으면 대부분 잘림)
async function warmUp() {
  if (document.fonts) for (const [f, w] of [['WebCrush', 400], ['WebCrush', 700], ['WebCrushTitle', 700], ['WebCrushTitle', 400]]) document.fonts.load(`${w} 20px ${f}`, '가').catch(() => {});
  if (document.fonts) for (const w of [400, 700]) document.fonts.load(`${w} 20px Galmuri11`, '♥').catch(() => {}); // 기호만 든 작은 파일
  const cuts = [...new Set(UI.CUTS.flatMap(cutArt))], st = STAGES.map(s => pxName(s.bg)).filter(Boolean).map(p => p + '.webp'), ph = STAGES.map(photo), seen = store.flag('intro');
  await Promise.race([warmAll(seen ? ['px_C3_room_' + side() + '.webp', ph[(UI.lastStage() || 1) - 1]] : cuts), new Promise(r => setTimeout(r, 8000))]); // 그림이 너무 늦으면 소리도 같이 받기 시작
  SND.boot();
  await warmAll([...new Set([...ph, ...st]), ...RELICS.map(r => r.id + '.webp'), 'D3_baby1.webp', 'D3_baby2.webp', 'D3_baby3.webp', 'D7_swing.webp', 'D7_curl.webp', 'D7_wave.webp', 'win_spider.webp', ...cuts]);
  REEL.boot(); // 설명 릴스에 쓸 게임 한 벌(먼저 필요하면 릴스를 열 때 띄움)
}

// 도트 그림을 1.3배, 0.9배처럼 어중간한 크기로 그냥 늘리면 어떤 칸은 두 줄, 어떤 칸은 한 줄이 되어 깨져 보임.
// 그래서 먼저 정확히 4배로 키워 두고 그걸 부드럽게 줄여 보여 줌: 칸 크기가 고르고 가장자리도 또렷함
const CRISP = new Map();
function crisp(root) { root.querySelectorAll('img[src*="art/D"]').forEach(e => { const k = e.getAttribute('src'), put = () => {
  if (!CRISP.has(k)) { const w = e.naturalWidth, h = e.naturalHeight; if (!w || w > 72) return; const c = document.createElement('canvas'); c.width = w * 4; c.height = h * 4; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(e, 0, 0, w * 4, h * 4); CRISP.set(k, c.toDataURL()); }
  e.src = CRISP.get(k); }; if (CRISP.has(k) || e.complete && e.naturalWidth) put(); else e.addEventListener('load', put, { once: true }); }); }
// 거미위키피디아 로고: 한 조각이 빠진 거미줄 공과 거기 매달린 거미(40칸 도트)
function wikiLogo(c, dark) { // dark = 어두운 바탕: 거미와 줄을 밝게
  const g = c.getContext('2d'), R = 17, cx = 19.5, cy = 19.5, px = (x, y, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const hole = (x, y) => x > cx + 3 && y < cy - 5; g.clearRect(0, 0, 40, 40);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (Math.hypot(x - cx, y - cy) < R && !hole(x, y)) px(x, y, x + y > 46 ? '#cfc7d4' : '#e9e3e9');
  for (let a = 0; a < 720; a++) { const t = a * Math.PI / 360, s = Math.sin(t), k = Math.cos(t);
    for (const [ex, ey, col] of [[.42, 1, '#8d8397'], [1, .36, '#8d8397'], [1, 1, '#28242f']]) { const x = cx + k * R * ex, y = cy + s * R * ey; if (!hole(x, y)) px(x, y, col); } }
  for (let q = -R; q <= R; q++) { px(cx, cy + q, '#8d8397'); if (!hole(cx + q, cy)) px(cx + q, cy, '#8d8397'); }
  for (let y = 3; y < 15; y++) if (Math.hypot(23 - cx, y - cy) < R) px(23, y, '#28242f'); for (let x = 23; x < 34; x++) if (Math.hypot(x - cx, 14 - cy) < R) px(x, 14, '#28242f');
  for (let y = 0; y < 4; y++) px(30, y, dark ? '#a79fb0' : '#28242f');
  ['x..xx..x', '.xxxxxx.', 'xxoxxoxx', '.xxxxxx.', 'x.x..x.x'].forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') px(27 + i, 4 + j, q === 'o' ? '#e23a44' : dark ? '#f3eee5' : '#1d1925'); }));
}

const UI = {
  sel: null, stage: 1,
  // ---------- 타이틀 ----------
  title() { ROT = false; resize(); show('title'); TITLE.start(); setAcc('#b8303a'); G.on = false; SONG.stop(); $('#title').style.backgroundImage = innerWidth > innerHeight ? 'url(art/px_title_pc.webp)' : 'url(art/px_title_m.webp)'; document.documentElement.style.setProperty('--sph', (161 * GEO.R * .5 / 240).toFixed(1) + 'px'); },

  // ---------- 도입부 9컷 ----------
  CUTS: [
    { bg: 'A3_shops', a: '3세기 이후, 인류는 멸망했다.', b: '폐허 속에서, 거미들은 살아남아 문명을 이루기 시작했다.' },
    { bg: 'C2_eaves', a: '거미들은 말 대신 줄을 튕기도록 진화했다.', b: '안부도, 사랑 고백도 모두 줄을 타고 건너간다.' },
    { bg: 'C2b_slack', a: '그해 가을, 나는 한 거미의 줄에', b: '처음으로 내 마음을 실어 보냈다.' },
    { bg: 'C2b_slack_dark', a: '대답은 오지 않았다.', b: '그 줄은 그저, 다른 박자에 맞춰 흔들리고 있었다.', dark: true },
    { bg: 'C3_room', a: '그날 이후로 나는 문을 닫았다. 바깥의 어떤 떨림도 들어오지 않도록.', b: '계절이 두 번, 돌아왔다 갔다.' },
    { bg: 'C6_peek', side: 'right', a: '문틈 너머로 오늘도 줄들이 둘씩 짝을 지어 운다. 옆집도, 그 옆집도, 작년에 알을 깬 꼬맹이들까지.', b: '…나만 빼고 다 하네.' },
    { bg: 'C5_broadcast', hero: { anim: HEROLIT, big: [480, 480], m: [191, 660], pc: [784, 566] }, a: '(거미스타그램 @떨리미) "남자들 다 꼬시는 에겐녀 줄튕기기♥1탄"', b: '…제목 꼬라지 봐.' },
    { bg: 'C4_thread', a: '', b: '', pluck: true },
    { diary: true },
  ],
  intro(after) {
    show('intro'); this.ci = -1; this.after = after; this.cutNext();
  },
  cutNext() {
    const sec = $('#intro'), cut = $('.cut', sec), cap = $('.cap', sec);
    this.ci++;
    if (this.ci >= this.CUTS.length) { store.flag('intro', 1); return this.after ? this.after() : this.diary(); }
    // 다음 컷의 그림이 다 와 있을 때만 넘김. 아직이면 지금 컷을 그대로 두고 기다림(조각만 먼저 떠 있지 않게). 8초가 넘으면 글부터 보여 주고 그림은 오는 대로
    const c = this.CUTS[this.ci], k = this.cutK = (this.cutK || 0) + 1, need = cutArt(c), here = () => k === this.cutK && sec.classList.contains('on'), all = () => need.every(n => WARM.get(n)?.ok);
    clearTimeout(this.cutT); this.cutWait = !all();
    if (!this.cutWait) return this.cutPut(c, true);
    if (!this.ci) { $('.cut', sec).style.backgroundImage = ''; CutFX.stop(); this.heroShow(); $('.diarycut', sec)?.remove(); cap.style.display = 'none'; }
    this.cutT = setTimeout(() => { if (here() && this.cutWait) { cap.style.display = ''; if (!this.ci) this.capText('', '', 0, 0); $('.tapnext', cap).textContent = '그림을 불러오는 중'; } }, 600);
    const got = Promise.all(need.map(n => warm(n).p));
    Promise.race([got, new Promise(r => setTimeout(r, 8000))]).then(() => { if (!here()) return; clearTimeout(this.cutT); this.cutWait = false; const ok = all(); this.cutPut(c, ok); if (!ok) got.then(() => { if (here()) this.cutScene(c); }); });
  },
  cutScene(c) { // 배경과 그 위에 얹는 것을 같은 순간에 바꿈
    const cut = $('#intro .cut'); cut.style.backgroundImage = pxURL(c.bg); cut.style.backgroundPosition = c.hero ? `${this.heroX}px bottom` : ''; // 주인공이 선 컷은 발이 안 잘리게 바닥에 맞춤
    CutFX.set(c.bg); CutFX.el.classList.remove('fade');
  },
  cutPut(c, ok) {
    this.cutSide = side();
    const sec = $('#intro'), cut = $('.cut', sec), cap = $('.cap', sec);
    $('.diarycut', sec)?.remove();
    this.heroShow(c.hero);
    if (c.diary) {
      cap.style.display = 'none';
      const d = document.createElement('div'); d.className = 'diarycut'; d.innerHTML = '<div class="pg">다시, 1일째.<small>(@떨리미 따라 하기)</small><img src="art/dd_day1.webp" alt=""></div>';
      CutFX.stop(); cut.style.backgroundImage = pxURL('C3_room'); sec.insertBefore(d, $('.skip', sec)); AU.paper(); return;
    }
    cut.classList.add('fade');
    const k = this.cutK; setTimeout(() => {
      if (k !== this.cutK) return; cut.style.filter = '';
      cut.classList.remove('fade'); if (ok || c.pluck) this.cutScene(c); else { cut.style.backgroundImage = ''; CutFX.stop(); }
    }, this.ci ? 350 : 0);
    CutFX.el?.classList.add('fade');
    cap.classList.toggle('side', !!c.hero); cap.classList.toggle('right', c.side === 'right'); cap.classList.toggle('low', c.side === 'right');
    if (c.pluck) { cap.style.display = ''; this.capText('', '', 0, 0); $('.tapnext', cap).textContent = '줄을 잡아당겼다 놓아 보세요'; this.waitPluck = true; return; }
    cap.style.display = ''; $('.tapnext', cap).textContent = '눌러서 넘기기';
    this.capText(c.a, c.b, 500, 1700);
    this.lock = performance.now() + 900;
  },
  // 글 상자의 두 줄: 앞 컷 글이 다 사라진 뒤에 새 글로 바꾸고 한 줄씩 띄움(먼저 바꾸면 새 글 두 줄이 사라지는 동안 잠깐 다 보임). 빨리 넘기면 앞 컷의 예약은 지움
  capText(a, b, d1, d2) {
    const [l1, l2] = $$('#intro .cap p'), wait = l1.textContent || l2.textContent ? 350 : 0; (this.capT || []).forEach(clearTimeout);
    l1.classList.remove('on'); l2.classList.remove('on');
    this.capT = [setTimeout(() => { l1.textContent = a; l2.textContent = b; }, wait), setTimeout(() => a && l1.classList.add('on'), Math.max(d1, wait + 30)), setTimeout(() => b && l2.classList.add('on'), Math.max(d2, wait + 30))];
  },
  // 주인공 대기 동작(도트 5장, 배경 픽셀과 같은 배율로 그 자리에 세움)
  heroShow(h) {
    const el = $('#intro .hero'); clearTimeout(this.heroT);
    if (!h) { el.classList.remove('on'); return; }
    const pc = innerWidth > innerHeight, k = pc ? 'pc' : 'm', BW = pc ? 960 : 360, BH = pc ? 600 : 784;
    const IH = h.big ? h.big[pc ? 1 : 0] : (pc ? 240 : 300), IW = h.big ? IH * 194 / 480 : (pc ? 92 : 115), s = Math.max(innerWidth / BW, innerHeight / BH);
    const oy = innerHeight - BH * s, [cx, fy] = h[k], ox = Math.max(innerWidth - BW * s, Math.min((innerWidth - BW * s) / 2, innerWidth - (cx + IW / 2 + 6) * s)); this.heroX = ox; // 정사각형에 가까운 창에서는 배경을 옆으로 밀어 주인공 머리가 안 잘리게 함
    Object.assign(el.style, { width: IW * s + 'px', height: IH * s + 'px', left: ox + (cx - IW / 2) * s + 'px', top: oy + (fy - IH) * s + 'px' });
    if (h.anim) { if (el.getAttribute('src') !== h.anim(k)) el.src = h.anim(k); setTimeout(() => el.classList.add('on'), this.ci ? 350 : 0); return; }
    const D = h.D || [500, 500, 450, 150, 500], N = h.n || 5, set = h.set || 'hero'; let f = 0;
    const step = () => { el.src = h.big ? `art/${set}_${f + 1}.png` : `art/${set}_${k}_${f + 1}.png`; this.heroT = setTimeout(() => { f = (f + 1) % N; step(); }, D[f]); };
    step(); setTimeout(() => el.classList.add('on'), this.ci ? 350 : 0);
  },
  cutTap() {
    if (this.cutWait || performance.now() < (this.lock || 0)) return;
    if (this.waitPluck) return CutFX.tap(); // 자판으로 넘기는 사람: 엔터를 치면 살짝 튕김
    if (this.CUTS[this.ci]?.diary) { this.ci = this.CUTS.length - 1; }
    AU.paper(); this.cutNext();
  },

  // 마지막 컷에서 줄을 놓은 순간. 소리 크기와 높이는 당긴 만큼. 몇 번이고 다시 튕겨 볼 수 있고, 글 상자를 누르면 넘어감
  onCutPluck(p) {
    AU.ensure(); AU.pluck(p > .6 ? 62 : 67, AU.now(), .25 + .5 * p, AU.sfx, .35 + .5 * p); AU.pluck(74, AU.now() + 0.02, .3 * p, AU.sfx, .6);
    if (!this.waitPluck) return; this.waitPluck = false;
    this.capText('(톡.)', '…한 번만 더 해 볼까.', 500, 1500);
    $('#intro .tapnext').textContent = '여기를 눌러서 넘기기';
    this.lock = performance.now() + 1300;
  },

  // ---------- 거미스타그램 설명 게시물 (게임 멈추고 보여 줌) ----------
  tip(tp) {
    holdOn(); this.still = 1; // 뒤의 멈춘 게임은 그만 그림(영상이 매끄럽게)
    $('#tip .ptxt span').innerHTML = tp.t; $('#tip .cmt span').textContent = tp.me || '';
    $('#tip .cmt').style.visibility = tp.me ? 'visible' : 'hidden'; $('#tip .post').classList.remove('open'); $('#tip .post').scrollTop = 0;
    SOCIAL.open(G.L, G.L.tips.indexOf(tp), tp);
    show('tip'); paperAll($('#tip')); AU.tick(); REEL.open(G.L, G.L.tips.indexOf(tp));
  },
  // ---------- 연습 일기장 ----------
  lastStage() { return (LEVELS.filter(isOpen).pop() || LEVELS[0]).st; }, // 일기장을 열면 처음 펴지는 장
  diary(stage) {
    FLIP.stop();
    ROT = false; resize(); show('diary'); G.on = false; SONG.stop(); $('#diary').style.setProperty('--dbg', pxURL('C3_room'));
    const b = store.best;
    if (store.flag('guide') && exNew()) { stage = STAGES.find(s => s.s2).n; this.sel = null; }
    if (!stage) { // 가장 최근에 열린 단계
      const open = LEVELS.filter(isOpen); stage = (this.sel ? this.sel.st : (open[open.length - 1] || LEVELS[0]).st);
    }
    this.stage = stage;
    const S = STAGES[stage - 1]; setAcc(S.color);
    // 메인(1~6장)과 EX(7~9장)를 똑같은 모양으로 묶음: 이름표 + 묶음 줄 + 장들
    $('.tabs').innerHTML = (exOpen() ? [0, 1] : [0]).map(k => { const G = STAGES.filter(s => !!s.s2 === !!k); return `<div class="season ${exOpen() ? '' : 'only'} ${G.includes(S) ? 'on' : ''}" style="--n:${G.length}" role="group" aria-label="${k ? 'EX' : '메인'}"><span class="sname">${k ? 'EX' : '메인'}</span>${G.map(s => { const open = isOpen(LEVELS.find(l => l.st === s.n)); return `<button class="tab ${s.n === stage ? 'on' : ''} ${open ? '' : 'lock'}" data-st="${s.n}" aria-label="${s.n}장"><b>${s.n}</b><i class="jang">장</i></button>`; }).join('')}</div>`; }).join('');
    $('.sttl').innerHTML = `<b>${S.n}장</b> ${S.name}`; $('.splace').textContent = S.place; SND.soon(stage);
    const Ls = LEVELS.filter(l => l.st === stage);
    // 작은 네모 = 연습 레벨(등급 없이 깼다는 표시만), 넓은 칸 = 그 장의 주인공 N-S(등급은 여기만, 사용자 2026-12-29)
    $('.cells').style.setProperty('--n', Ls.length - 1);
    $('.cells').innerHTML = Ls.map(L => {
      const open = isOpen(L), bb = b[L.id], done = open && bb !== undefined;
      return `<button class="cell ${L.last ? 'fin' : ''} ${open ? '' : 'lock'}" data-lv="${L.id}"><span class="no">${L.no}</span><span class="nm">${open ? L.name : '잠김'}</span>${!open ? icon('lock') : !done ? '' : L.last ? `<span class="gr">${grade(bb)}</span>` : `<span class="ok" role="img" aria-label="깼어요">${icon('check')}</span>`}</button>`;
    }).join('');
    $$('.cells .gr').forEach(e => { const w = webLetter(e.textContent, 44, [65, 44, 96], { pad: 1, base: 1 }); e.replaceChildren(w); }); // 등급도 거미줄 글자
    $('.srel').innerHTML = this.objs(S); crisp($('.srel'));
    $('.dphoto .ph').style.backgroundImage = `url(art/${photo(S)})`;
    let pick = this.sel && this.sel.st === stage ? this.sel : (Ls.filter(isOpen).find(L => b[L.id] === undefined) || Ls.filter(isOpen).pop() || Ls[0]);
    this.pick(pick);
    if (!store.flag('guide')) GUIDE.open(GUIDE.first(stage), () => { store.flag('guide', 1); if (exNew()) this.diary(); });
    else if (exNew()) { GUIDE.open(GUIDE.ex, () => store.flag('exseen', 1)); [57, 64, 69, 76].forEach((n, i) => AU.pluck(n, AU.now() + i * .11, .3, AU.sfx, .8)); }
  },
  pick(L) {
    this.sel = L;
    const open = isOpen(L), bb = store.best[L.id];
    $$('.cell').forEach(c => c.classList.toggle('sel', open && c.dataset.lv === L.id));
    $('.info').innerHTML = open ? `
      <div class="pline"><h3><span class="lid">${L.no}</span>${L.name}</h3><div class="prec${bb === undefined ? ' none' : ''}"><span>최고<i> 기록</i></span><b>${bb === undefined ? '아직 없음' : bb + '%'}</b>${store.full[L.id] ? fullBadge(store.full[L.id] > 1, false) : ''}</div></div>
      <div class="pout chips">${this.chips(L)}</div>
      <div class="ibtns">
        <button class="pb main" data-ic="play" data-act="start">튕기기</button>
      </div>` : this.locked(L);
    crisp($('.info')); this.dots();
    paperAll($('.info'));
  },
  // 잠긴 장: 왜 잠겼는지 한 줄 + 지금 하면 되는 레벨로 가는 단추(빨간 단추는 늘 '다음에 할 일' 하나)
  locked(L) {
    const g = this.goal(), near = L.stage.s2 ? g === lastMain() : g.st === L.st - 1, what = L.stage.s2 ? 'EX 스테이지가' : `${L.st}장이`;
    return `<h3>${icon('lock')}아직 잠겨 있어요</h3>
      <p class="what why">${near ? `${g.no} ‘${g.name}’${eul(g.name)} ${!needOf(g) ? '끝까지 하면' : `${needOf(g)}% 이상 받으면`} ${what} 열려요.` : `앞의 장을 차례로 깨면 ${what} 열려요.`}</p>
      <div class="ibtns"><button class="pb main" data-ic="next" data-act="goal">${g.no} 하러 가기</button></div>`;
  },
  goal() { return STAGES.map(x => lastOf(x.n)).find(l => !cleared(l)) || lastMain(); }, // 지금 깨면 다음이 열리는 레벨
  // 컴퓨터에서만, 사진 밑: 이 장에서 날아오는 물건(살살 칠 것·힘껏 칠 것)
  objs(S) {
    const seen = dexSeen(), leaf = { D1_ginkgo: '은행잎', D8w_snowflake: '눈송이', D8sp_petal_pink: '꽃잎', D8su_leaf: '나뭇잎' };
    const one = (id, how) => { const R = RELICS.find(x => x.id === id), ok = !R || id in seen; return `<span class="ob${ok ? '' : ' no'}">${ok ? `<img src="art/${id}.webp" alt="">` : '<i>?</i>'}<span>${ok ? (R ? R.nm : leaf[id] || '') : '처음 보는 것'}${how ? `<em>${how}</em>` : ''}</span></span>`; };
    return `<h4 class="slab">날아오는 것</h4><div class="obs">${one(S.light, S.heavy ? '살살' : '')}${S.heavy ? one(S.heavy, '힘껏') : ''}</div>`;
  },
  chips(L) {
    const chip = (ic, t) => `<span class="chip">${icon(ic)}${t}</span>`; return `${L.drops ? chip('drop', '흔들어 털기') : ''}${L.twins ? chip('duo', '두 번 딱딱') : ''}${L.kids ? chip('kid', '꼬마 받기') : ''}${L.sud ? chip('sud', '갑자기 뚝') : ''}${L.vary ? chip('vary', '속도 제각각') : ''}${L.meter ? chip('meter', L.meter) : ''}${L.off ? chip('off', '엇박') : ''}${L.fast ? chip('fast', '1박 연타') : ''}`;
  },
  // 일기장의 모든 조각에 도트 가장자리를 입힘(창 크기가 바뀌면 다시)
  dots() {
    $$('.tab').forEach((e, i) => torn(e, 'tab', i + 1)); $$('.cell').forEach((e, i) => torn(e, '', i + 20));
    $$('#diary .box').forEach((e, i) => torn(e, '', i + 40)); torn($('.dphoto'), '', 60); $$('.page').forEach((e, i) => torn(e, '', i + 70));
  },
  // ---------- 튕기기를 누르면 뜨는 창: 나오는 것 + 배속 고르기(사용자 2026-12-29, 시간·빠르기·체력은 뺌). 1배보다 느리면 연습(기록 안 남음), 빠른 배속은 6-S를 깨면 열리고 기록을 따로 남김 ----------
  // 화면 가운데를 덮지 않고, 누른 단추 자리에서 작은 쪽지로 뜸. 배속은 줄 위의 거미를 밀어 고름(사용자: "화면은 꽉 찼는데 정보는 텅텅")
  ready(L) {
    const chips = this.chips(L);
    if (!this.rd) { this.rd = document.createElement('div'); this.rd.id = 'ready'; this.rd.innerHTML = '<div class="card paper" role="dialog" aria-modal="true" aria-labelledby="rd-h"></div>'; document.body.append(this.rd);
      this.rd.addEventListener('click', e => { if (e.target === this.rd) this.readyOff(); });
      this.rd.addEventListener('input', e => { const v = SPDS[e.target.value]; if (v === this.sv) return; this.spd(this.rL, v); AU.pluck(57 + Math.round(12 * Math.log2(v)), AU.now(), .25, AU.sfx, .6); }); }
    const c = $('.card', this.rd), open = fastOpen(), one = SPDS.indexOf(1), end = open ? SPDS.length - 1 : one; this.rL = L; // 6-S를 깨기 전에는 빠른 배속이 있다는 것도 안 보임
    c.innerHTML = `<h2 id="rd-h"><span class="lid">${L.no}</span>${L.name}</h2>
      <button class="rx" data-act="rclose" aria-label="닫기">${icon('close')}</button>
      ${chips ? `<div class="chips">${chips}</div>` : `<p class="rwhat">${L.what}</p>`}
      <div class="spd"><p class="spv" aria-live="polite"><b></b><span></span></p>
        <div class="spt" style="--one:${one / end}"><div class="knots">${SPDS.slice(0, end + 1).map(v => `<i${v === 1 ? ' class="one"' : ''}></i>`).join('')}</div><input type="range" min="0" max="${end}" step="1" aria-label="배속"></div>
        <div class="spl"><span>느리게</span>${open ? '<span class="one">1배</span><span>빠르게</span>' : '<b>1배</b>'}</div></div>
      <button class="pb main" data-ic="play" data-act="go">시작</button>`;
    this.rd.classList.add('on'); $('#diary').inert = true; paperAll(c); this.spd(L, 1); this.readyAt(); GO.pop(c, '50% 100%'); $('.pb.main', c).focus({ preventScroll: true });
  },
  readyAt() { // 쪽지의 시작 단추가 방금 누른 튕기기 단추 자리에 오게
    if (!this.rd || !this.rd.classList.contains('on')) return; const c = $('.card', this.rd), b = $('.info [data-act=start]'); if (!b) return;
    c.style.left = c.style.top = '0px'; const z = c.getBoundingClientRect().width / c.offsetWidth || 1, r = b.getBoundingClientRect(), w = c.offsetWidth * z, h = c.offsetHeight * z, fit = (v, n, m) => Math.round(Math.max(12, Math.min(m - n - 12, v)));
    c.style.left = fit(Math.min(r.left + r.width / 2 - w / 2, r.right + 16 * z - w), w, innerWidth) / z + 'px'; c.style.top = fit(r.bottom + 14 * z - h, h, innerHeight) / z + 'px';
  },
  spd(L, v) {
    const c = this.rd, f = (store.fast[L.id] || {})[v], bb = store.best[L.id], rg = $('input', c), rec = v > 1 ? f : bb; this.sv = v;
    rg.value = SPDS.indexOf(v); rg.setAttribute('aria-valuetext', v + '배속');
    c.classList.toggle('prac', v < 1); $('.pb.main .lb', c).textContent = v < 1 ? '연습 시작' : v > 1 ? '배속 시작' : '시작';
    $('.spv b', c).textContent = v + '배속'; $('.spv span', c).textContent = v < 1 ? '연습이라 기록에 안 남아요' : rec === undefined ? '아직 기록 없음' : `최고 ${rec}%`;
  },
  readyOff() { if (this.rd) this.rd.classList.remove('on'); $('#diary').inert = false; },
  begin(L, opt = {}) {
    if (GO.busy) return; const sec = $('.scr.on'), k = ++GO.k, again = opt.noLesson || opt.again;
    const ready = Promise.all([Promise.race([SND.need(L.st, true), new Promise(r => setTimeout(r, 6000))]), preload([pxName(L.stage.bg).replace('px_', 'pg_'), L.stage.anchor, ...Object.values(L.stage.leaf), 'D7_stand', 'D7_swing', 'D7_curl', 'D7_wave', 'win_spider', 'D3_baby1', 'D3_baby2', 'D3_baby3', ...LIGHT, ...HEAVY])]);
    GO.level(sec, ready, () => { if (k !== GO.k) return; this.readyOff(); show(null); startLevel(L, { ...opt, lead: again ? .5 : .8, enter: again ? 1 : 2 }); });
  },

  // ---------- 게임 중 ----------
  hud(on) { this.pgPx = -1; $('#hud').classList.toggle('on', on); if (on) { $('#hud .hp').classList.toggle('on', G.st.n >= 3 && !G.practice); paperAll($('#hud')); } },
  hudUpdate() {
    const c = $('#hud .combo'), cr = G.brk !== 1; // 이어 친 게 전부 CRUSH면 CRUSH COMBO(노랑), BRUSH가 하나라도 섞이면 COMBO(회색)
    if (+c.dataset.n !== G.combo) { c.dataset.n = G.combo; c.className = 'combo' + (cr ? ' cr' : ''); c.innerHTML = G.combo >= 2 ? `<b>${G.combo}<small>${cr ? 'CRUSH COMBO' : 'COMBO'}</small></b>` : ''; }
    const n = G.perf + G.good + G.miss;
    $('#hud .acc').textContent = n ? (Math.round(accSum() / n * 1000) / 10) + '%' : '';
    $('#hud .hp i').style.width = `calc(${Math.max(0, G.hp)}% - 4px)`;
  },
  progress(f) { const px = Math.round(f * innerWidth * (window.devicePixelRatio || 1)); if (px === this.pgPx) return; this.pgPx = px; // 화면 한 점도 안 움직일 만큼이면 그대로 둠
    $('#hud .prog i').style.width = f * 100 + '%'; $('#hud .prog b').style.left = f * 100 + '%'; },
  pause() {
    if (!G.on || G.ended || (G.paused && !guiding()) || $('#pause').classList.contains('on')) return;
    if (!guiding()) holdOn(); /* 따라 하기 안내로 이미 멈춰 있으면 그대로 */ show('pause'); paperAll($('#pause')); GO.pop($('#pause .card'));
  },
  resume() {
    $('#tip .phero')?.classList.remove('on'); this.still = 0; REEL.stop();
    if (AU.ctx && AU.ctx.state !== 'running') AU.ctx.resume().catch(() => {}); // 누른 손길 안에서
    if (guiding()) return show(null); // 안내로 돌아감
    show(null); if (!G.paused || this.cntT) return;
    // 3·2·1을 노래 박자에 맞춰 셈: 마지막 '1'이 멈춘 자리 바로 앞의 정박이라, 세던 박자 그대로 노래가 이어짐
    const c = $('#count'), K = Math.min(G.spb, 60 / G.bpm), N = K > .75 ? 2 : 3, M = K < .26 ? 3 : K < .45 ? 2 : 1 /* 빠른 배속에선 두세 박에 한 번씩 셈 */, fr = SONG.beatNowAt(G.hold), run = N * M - 1 + fr - Math.floor(fr), t0 = AU.now(), p0 = performance.now(), end = t0 + run * K; let k = -1; c.classList.add('on');
    const step = () => { const i = Math.min(N - 1, Math.floor((AU.now() - t0) / K / M)); if (i > k) { k = i; c.textContent = N - k; AU.pluck(SONG.tonic + (k ? 7 : 12), AU.now(), .12, AU.sfx, .6); }
      const late = performance.now() - p0 > (run * K + 1.5) * 1000; if (!G.on || AU.now() >= end || late) { clearInterval(this.cntT); this.cntT = 0; c.classList.remove('on'); if (G.on) holdOff(late ? AU.now() : end); } }; // late: 소리 시계가 멈춰 있어도 게임은 이어짐
    this.cntT = setInterval(step, 20); step();
  },
  quit() { clearInterval(this.cntT); this.cntT = 0; $('#count').classList.remove('on'); G.on = false; G.ended = true; SONG.stop(); SONG.hold = false; if (AU.music) AU.music.gain.value = 0.75; AU.ctx && AU.ctx.state === 'suspended' && AU.ctx.resume(); this.hud(false); },

  // ---------- 결과 ----------
  result(r) {
    const { L } = r, gr = grade(r.acc);
    let newBest = false;
    if (!r.fail && r.spd > 1) newBest = store.setFast(L.id, r.spd, r.acc);
    else if (!r.fail && !r.practice) newBest = store.setBest(L.id, r.acc);
    const next = LEVELS[L.idx + 1], canNext = next && isOpen(next) && !r.fail;
    const fresh = r.practice ? [] : dex.add(r.got || []);
    const N = r.perf + r.good + r.miss || 1, seg = (k, n) => n ? `<i class="${k}" style="flex:${n}"></i>` : '', full = !r.fail && !r.miss && r.maxCombo >= N, leg = (k, n) => `<span class="${k}"><b>${n}</b>${JN[k]}</span>`;
    if (full && r.spd === 1) store.setFull(L.id, r.perf >= N ? 2 : 1);
    $('#result .card').classList.remove('more'); $('#result .card').style.minHeight = '';
    $('#result .card').innerHTML = `
      <div class="res-lv">${L.no} ${L.name}${r.spd === 1 ? '' : ` (${r.practice ? '연습 ' : ''}${r.spd}배속)`}</div>
      <div class="res-hero${r.fail ? ' fail' : L.last ? '' : ' fail won'}">
        ${r.fail ? '<h2>오늘은 여기까지…</h2>' : L.last ? `<strong class="res-gr" aria-label="${gr}"></strong>` : '<h2>깼어요!</h2>'}
        <div class="res-acc">${r.acc}<small>%</small>${newBest && !r.fail ? '<em>새 기록</em>' : ''}</div>
      </div>
      <div class="res-hit">
        <div class="res-bar">${seg('p', r.perf)}${seg('g', r.good)}${seg('m', r.miss)}</div>
        <div class="res-leg">${leg('p', r.perf)}${leg('g', r.good)}${leg('m', r.miss)}</div>
        <div class="res-tags">${r.kids && r.kids[1] ? `<div class="res-kid${r.kids[0] === r.kids[1] ? ' all' : ''}">${icon('kid')}받아 준 꼬마 <b>${r.kids[0]}</b> / ${r.kids[1]}</div>` : ''}${full ? fullBadge(r.perf >= N, true) : ''}</div>
        ${full ? '' : `<div class="res-max">가장 길게 이어 친 횟수 ${r.maxCombo}번</div>`}
      </div>
      ${!full || r.kids && r.kids[1] ? '<button class="res-more" data-act="resmore" aria-expanded="false">자세히 보기</button>' : ''}
      ${fresh.length ? `<div class="res-relic">${fresh.map(i => `<span><img src="art/${i}.webp" alt=""><i>NEW</i><b>${RELICS.find(x => x.id === i).nm}</b></span>`).join('')}</div>` : ''}
      ${!r.fail && L.last && !L.stage.s2 && r.acc < needOf(L) && !cleared(L) && r.spd === 1 ? `<div class="res-need">${needOf(L)}% 이상이면 ${L === lastMain() ? 'EX 스테이지가' : '다음 장이'} 열려요.</div>` : ''}
      <div class="res-btns">
        ${canNext ? '<button class="pb main" data-ic="next" data-act="next">다음</button>' : `<button class="pb main" data-ic="retry" data-act="retry">${r.fail ? '다시 하기' : '한 번 더'}</button>`}
        <div>${canNext ? '<button class="pb small" data-ic="retry" data-act="retry">한 번 더</button>' : ''}${r.fail ? '<button class="pb small" data-ic="snail" data-act="practice">느리게</button>' : ''}<button class="pb small" data-ic="diary" data-act="diary">일기장</button></div>
      </div>`;
    show('result'); // 창부터 띄우고 꾸밈은 그다음(꾸미다 탈이 나도 화면이 멈추지 않게)
    if (!r.fail && L.last) gradeArt($('#result .res-gr'), gr);
    crisp($('#result')); paperAll($('#result')); this.last = r; const fc = $('#result'); fc.classList.remove('fell'); if (r.fail) { void fc.offsetWidth; fc.classList.add('fell'); } else GO.pop($('.card', fc));
  },

  // ---------- 인간 유물 백과(거미위키피디아 문서처럼) ----------
  dexOpen() {
    this.dexFrom = $('#diary').classList.contains('on') ? 'diary' : 'title';
    const d = dexSeen(), got = RELICS.filter(r => r.id in d), no = RELICS.filter(r => !(r.id in d)), N = got.length;
    const from = r => STAGES.filter(s => s.light === r.id || s.heavy === r.id), secret = s => s.s2 && !exOpen();
    const notes = [], wt = t => t.replace(/\(\((.+?)\)\)/g, (m, x) => { const n = notes.push(x); return `<sup><button id="wr-${n}" data-act="wgo" data-to="wf-${n}" aria-label="각주 ${n}: ${x}">[${n}]</button></sup>`; }).replace(/~~(.+?)~~/g, '<del>$1</del>').replace('[출처 필요]', '<sup>[출처 필요]</sup>');
    const H = (n, t, id) => `<h3${id ? ` id="${id}"` : ''}><button data-act="wgo" data-to="w-toc" aria-label="목차로">${n}.</button> ${t}</h3>`, H4 = (n, t) => `<h4 class="wsub"><i>${n}.</i> ${t}</h4>`;
    const sec = (r, i) => { const st = from(r), s = st[0], n = i + 2; return `<section class="wsec" id="w-${r.id}">${H(n, r.nm)}
      <aside class="wbox"><h4>${r.nm}</h4><div class="wpic"${s ? ` style="background-image:${pxURL(s.bg)}"` : ''}><img src="art/${r.id}.webp" alt="${r.old}"></div>
        <dl><dt>옛 이름</dt><dd>${r.old}</dd>${s ? `<dt>무게</dt><dd>${s.heavy === r.id ? '무거움' : '가벼움'}</dd><dt>발견 장소</dt><dd>${st.filter(x => !secret(x)).map(x => `${x.n}장 ${x.place}`).join('<br>')}</dd>` : ''}<dt>쳐낸 횟수</dt><dd>${d[r.id]}회</dd></dl></aside>
      ${H4(n + '.1', '개요')}<p>${wt(r.t)}</p>${H4(n + '.2', '여담')}<ul>${r.etc.map(x => `<li>${wt(x)}</li>`).join('')}</ul></section>`; };
    const body = got.map(sec).join(''), row = (n, t, to, red) => `<li><button${red ? ' class="red"' : ''} data-act="wgo" data-to="${to}"><i>${n}.</i>${t}</button></li>`, end = N + (no.length ? 3 : 2);
    $('#w-toc').innerHTML = `<h3>목차</h3><ol>${row(1, '개요', 'w-top')}${got.map((r, i) => row(i + 2, r.nm, 'w-' + r.id)).join('')}${no.length ? row(N + 2, `작성이 필요한 문서 (${no.length}개)`, 'w-none', 1) : ''}${notes.length ? row(end, '각주', 'w-notes') : ''}</ol>`;
    $('#dex .wbody').innerHTML = `<section class="wsec" id="w-top">${H(1, '개요')}<p>멸망한 인류가 남긴 물건을 통틀어 이르는 말. 줄을 향해 떨어지는 것을 쳐내면 해당 문서가 작성된다. ${N === RELICS.length ? `등재된 유물 ${RELICS.length}개의 문서가 모두 작성되었다.` : `등재된 유물 ${RELICS.length}개 가운데 ${N ? `${N}개의 문서가 작성되었다.` : '작성된 문서는 아직 없다.'}`}</p></section>
      ${body}
      ${no.length ? `<section class="wsec" id="w-none">${H(N + 2, '작성이 필요한 문서')}<ul class="wnone">${no.map(r => { const s = from(r)[0]; return `<li><img src="art/${r.id}.webp" alt=""><div><b>???</b><span>${!s ? '' : secret(s) ? '열람 권한이 없는 문서이다.' : `${s.n}장 ${s.place}에서 발견된다.`}</span></div></li>`; }).join('')}</ul></section>` : ''}
      ${notes.length ? `<section class="wsec" id="w-notes">${H(end, '각주')}<ol class="wfn">${notes.map((x, i) => `<li id="wf-${i + 1}"><button data-act="wgo" data-to="wr-${i + 1}" aria-label="본문으로">[${i + 1}]</button> ${x}</li>`).join('')}</ol></section>` : ''}`;
    wikiLogo($('#dex .wlogo'), 1); { const q = document.createElement('canvas'), g = $('#dex .wfav').getContext('2d'); q.width = q.height = 40; wikiLogo(q); g.clearRect(0, 0, 8, 5); g.drawImage(q, 27, 4, 8, 5, 0, 0, 8, 5); } $('#dex .wback').innerHTML = icon('back'); $('#dex .wrand').hidden = !N;
    $('#dex').style.setProperty('--dbg', pxURL('C3_room')); show('dex'); crisp($('#dex')); $('#dex .wscroll').scrollTop = 0; LAP.spot(); LAP.open();
  },
  // ---------- 설정 ----------
  settings() {
    jwSet(1);
    $('#settings').style.setProperty('--dbg', pxURL('C3_room')); show('settings'); paperAll($('#settings'));
    const v = +(localStorage.getItem('sp-sync') || 0); $('#s-cur').textContent = v ? `지금 ${v > 0 ? '+' : ''}${v}ms` : '아직 안 맞춤';
    $('#s-vol').value = AU.vol; fill($('#s-vol')); $('small', $('#settings [data-act=tipreset]').closest('.row')).textContent = '레벨 앞 영상'; this.wipeAsk(false);
    $('#s-meter').checked = localStorage.getItem('sp-meter') === '1'; $('#s-all').checked = store.flag('all'); $('#s-all').closest('.row').hidden = !store.flag('all') && !localStorage.getItem('sp-trial'); // 테스트용 칸은 시험판이거나 이미 켜 둔 사람에게만
  },
  // 기록 지우기는 되돌릴 수 없으니 그 줄에서 한 번 더 물어봄. 그때만 빨갛게
  wipeAsk(on) {
    const b = $('#settings [data-act=wipe]'), r = b.closest('.row'); r.classList.toggle('ask', on); b.dataset.sure = on ? '1' : '';
    $('span', r).innerHTML = on ? '정말 지울까요? <small>못 되돌려요</small>' : '기록 지우기'; ($('.lb', b) || b).textContent = on ? '네, 지워요' : '지우기';
  },
};

// ---------- 거미위키피디아를 보는 노트북 ----------
// 백과는 종이가 아니라 노트북 속 웹사이트(사용자 2027-01-02). 켜기: 닫힌 노트북이 툭 올라옴 → 뚜껑이 움찔했다 젖혀짐 → 로고가 깜빡 켜지고 거미가 줄을 타고 내려옴 → 쪽이 위에서부터 그려짐. 1초 안쪽
// 입체로 세우지 않고(어지럽다고 함) 납작하게 키만 늘림. 모든 동작은 초당 24장 숫자 표
const LAP = {
  u: () => Math.max(2, Math.min(6, Math.round(innerHeight / 290))), last: '',
  // 세로 화면: 노트북을 세로로 늘이면 어색하고, 작은 노트북에서 읽는 화면으로 장면을 바꿔 치면 끊겨 보임(사용자 2027-01-02).
  // → 가로로 넓은 큰 노트북 하나를 놓고 통째로 줄여 멀리 보이게 함. 켜지면 그 화면 그대로 다가와 읽는 화면이 됨(옆은 화면 밖). 끌 때는 거꾸로
  tall: () => matchMedia('(orientation: portrait)').matches, P: null,
  fit() {
    const [a, , , s] = this.parts(), V = innerWidth, H = $('#dex').clientHeight, u = this.u(); if (!this.tall()) { this.P = null; a.removeAttribute('style'); return; }
    const sat = parseFloat(getComputedStyle(a).scrollMarginTop) || 0, h = H - sat - 24 - 15 * u, W = Math.round(h * 1.5), fw = Math.min(V - 12, 620), s0 = (fw - 54) / W;
    this.P = { u, V, W, h, fw, s0, y0: H * .91 - 39 * u - 12 - h * s0, y1: 15 + sat }; a.style.setProperty('--W', W + 'px'); a.style.setProperty('--h', h + 'px'); this.at(1); a.style.setProperty('--hy', $('#dex .wbar').offsetHeight + 'px'); a.style.setProperty('--hh', $('#dex .whead').offsetHeight + 'px');
  },
  // p = 얼마나 다가갔나(0 = 멀리, 1 = 읽는 자리). dy = 화면에서 아래로 내린 만큼. 테두리·자판은 화면만큼 커지지는 않음
  at(p, dy = 0) {
    const P = this.P, a = $('#dex .lap'), c = $('#dex .ldeck'), q = Math.max(0, Math.min(1, p)), s = P.s0 ** (1 - p), t = (s - P.s0) / (1 - P.s0), mix = (x, y) => (x + (y - x) * q) / s, v = (k, n) => a.style.setProperty(k, n + 'px');
    const bt = mix(15, P.y1); v('--bt', bt); v('--bx', mix(12, 12)); v('--bb', mix(12, 9)); v('--e', 3 / s); a.style.scale = p === 1 ? '' : s; a.style.translate = `0 ${p === 1 ? dy : P.y0 + (P.y1 - P.y0) * t - bt * s + dy}px`;
    if (p !== 1) { const w = P.fw / P.s0; c.style.width = w + 'px'; c.style.height = 39 * P.u * (1 + .5 * q) / s + 'px'; c.style.marginLeft = -w / 2 + 'px'; } $('#dex').style.setProperty('--z', 1 + .5 * Math.max(0, t));
  },
  // 자판: 경첩 → 위쪽 글쇠 두 줄 반. lit = 화면이 켜져 글쇠 윗면에 빛이 닿음
  deck(lit) {
    const P = this.P, c = $('#dex .ldeck'), far = P && !!$('#dex .lap').style.scale, near = P && !far, u = this.u(), w = Math.ceil((far ? P.fw : near ? P.V : c.parentNode.clientWidth) / u), h = far ? 39 : near ? 15 : 25, g = c.getContext('2d'), R = (x, y, a, b, k) => { g.fillStyle = k; g.fillRect(x, y, a, b); };
    c.width = w; c.height = h; if (!far) { c.style.width = w * u + 'px'; c.style.height = h * u + 'px'; c.style.marginLeft = near ? -w * u / 2 + 'px' : ''; } // 멀리 있을 때 크기는 at()이 정함
    if (near) { // 바짝 다가가 자판 윗줄만 보임. 글쇠는 크고 양옆은 화면 밖으로 이어짐
      R(0, 0, w, 3, '#17131c'); R(0, 3, w, h, '#67606f'); R(0, 3, w, 1, lit ? '#b9b1c0' : '#85808c'); R(0, 6, w, h, '#211c27');
      for (let x = (w >> 1) - 9 - 20 * 9; x < w; x += 20) { R(x, 7, 19, 9, '#3c3644'); R(x, 7, 19, 1, lit ? '#a79fb0' : '#4d4656'); } return;
    }
    const m = w < 200 ? 2 : 8; R(m + 6, 0, w - m * 2 - 12, 3, '#17131c'); for (const x of [Math.round(w * .16), Math.round(w * .84) - 12]) { R(x, 0, 12, 3, '#57505f'); R(x, 0, 12, 1, '#7d7586'); } // 경첩
    for (let y = 3; y < h; y++) { const s = Math.max(0, m - Math.floor((y - 3) / 3)); R(s, y, w - s * 2, 1, y === 3 ? (lit ? '#b9b1c0' : '#85808c') : y < 6 ? '#736c7b' : '#67606f'); } // 아래로 갈수록 계단처럼 넓어짐
    R(w - m - 9, 4, 3, 1, lit ? '#f2c14e' : '#3b3542'); // 전원 불
    if (far) { const t = Math.round(w * .3); R(t, 29, w - t * 2, 6, '#57505f'); R(t, 29, w - t * 2, 1, '#4a4452'); R(0, 36, w, 2, '#3b3542'); R(3, 38, w - 6, 1, '#17131c'); } // 손목 자리와 터치판, 앞 모서리, 바닥 그림자
    const n = w < 200 ? 11 : Math.round(w / 24), a = m + 5, W = w - a * 2, kw = Math.floor((W + 1) / n), x0 = Math.round((w - kw * n + 1) / 2); R(x0 - 2, 6, kw * n + 3, far ? 22 : h, '#211c27');
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const off = r % 2 ? Math.floor(kw / 2) : 0, x = x0 + i * kw + off, y = 7 + r * 7, q = Math.min(kw - 1, x0 + kw * n - 1 - x), near = 1 - Math.abs(i - (n - 1) / 2) / n * 2; if (r % 2 && !i) { R(x0, y, off - 1, 6, '#3c3644'); R(x0, y, off - 1, 1, lit ? '#77707f' : '#4d4656'); } if (q < 2) continue;
      R(x, y, q, 6, '#3c3644'); R(x, y, q, 1, lit ? (near > .45 - r * .2 ? '#a79fb0' : '#77707f') : '#4d4656'); R(x, y + 5, q, 1, '#2d2834'); }
  },
  // 켜지는 화면: k = 거미가 내려온 칸(null = 깜깜)
  boot(k) {
    const c = $('#dex .lboot'), p = c.parentNode, u = this.u() / (this.P ? this.P.s0 : 1), w = c.width = Math.ceil(p.clientWidth / u), h = c.height = Math.ceil(p.clientHeight / u), g = c.getContext('2d'); c.style.width = w * u + 'px'; c.style.height = h * u + 'px'; g.fillStyle = '#131017'; g.fillRect(0, 0, w, h); if (k === null) return;
    const L = this.im || (this.im = (() => { const q = document.createElement('canvas'); q.width = q.height = 40; wikiLogo(q, 1); const b = document.createElement('canvas'); b.width = 12; b.height = 10; b.getContext('2d').drawImage(q, 26, 0, 12, 10, 0, 0, 12, 10); const x = q.getContext('2d'); x.clearRect(26, 0, 14, 10); return [q, b]; })()), x = (w >> 1) - 20, y = (h >> 1) - 22;
    g.drawImage(L[0], x, y); g.fillStyle = '#8d8397'; g.fillRect(x + 30, y - 14, 1, 18 + k); g.drawImage(L[1], 1, 4, 8, 5, x + 27, y + 4 + k, 8, 5); // 공과 거미를 따로
  },
  line(k) { const c = $('#dex .lboot'), g = c.getContext('2d'), w = Math.round(c.width * k); g.fillStyle = '#131017'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#e9e3e9'; g.fillRect((c.width - w) >> 1, c.height >> 1, w, 2); },
  parts: () => [$('#dex .lap'), $('#dex .lid'), $('#dex .lboot'), $('#dex .wscroll')],
  rest() { const [a, l, b, s] = this.parts(); a.style.translate = l.style.scale = l.style.willChange = s.style.clipPath = ''; b.style.display = 'none'; this.fit(); this.deck(1); },
  open() {
    this.rest(); if (GO.calm() || GO.busy) return; GO.busy = 1; const [a, l, b, s] = this.parts(), k = GO.k, P = this.P, D = P ? innerHeight - P.y0 - P.h * P.s0 : 96, _ = null;
    const RISE = [D, D * .4, -10, 4, 0], LID = [.03, .03, .03, .05, .02, .16, .55, .92, 1.025, .985, 1], SPI = [_, _, _, _, _, _, _, _, -12, _, -7, 0, 5, 3, 3, ...(P ? [] : [3])], PAGE = P ? [70, 0] : [100, 82, 46]; // 올라옴 / 뚜껑 / 거미 / 아직 안 그려진 쪽(%)
    const PUSH = P ? [-.05, .1, .36, .72, 1.03] : []; // 다가가기: 살짝 물러났다(예비 동작) 쑥 → 조금 지나침 → 제자리
    const put = (p, dy) => P ? this.at(p, dy) : a.style.translate = `0 ${dy}px`;
    b.style.display = 'block'; l.style.willChange = 'scale'; if (P) this.at(0); this.boot(null); this.deck(0); // willChange: 늘어난 그림 조각이 다 켜진 화면에 남지 않게
    GO.film(i => {
      if (GO.k !== k) { this.rest(); GO.busy = 0; return false; }
      l.style.scale = `1 ${LID[Math.min(i, LID.length - 1)]}`; if (i < 5) put(0, RISE[i]);
      if (i === 3) AU.pluck(50, AU.now(), .3, AU.sfx, .4); if (i === 8) { this.deck(1); AU.tick(); }
      if (i < SPI.length) { this.boot(SPI[i]); return; }
      let j = i - SPI.length; b.style.display = 'none'; if (j < PAGE.length) { s.style.clipPath = PAGE[j] ? `inset(0 0 ${PAGE[j]}% 0)` : ''; return; }
      j -= PAGE.length; if (j < PUSH.length) { if (!j) AU.paper(); put(PUSH[j]); return; }
      this.rest(); GO.busy = 0; return false;
    });
  },
  // 끄기: (세로 화면은 물러나서) 화면이 가는 줄로 오므라듦 → 뚜껑이 살짝 들렸다 탁 닫힘
  close(fn) {
    if (GO.calm()) return fn(); if (GO.busy) return; GO.busy = 1; const [a, l, b] = this.parts(), P = this.P, LID = [1, 1, 1.02, .6, .12, .02, .03], PULL = P ? [.66, .24, -.05, 0] : [];
    l.style.willChange = 'scale';
    GO.film(n => { if (n < PULL.length) { this.at(PULL[n]); if (!n) this.deck(1); return; } const i = n - PULL.length; if (!i) { b.style.display = 'block'; this.boot(null); }
      if (i < 2) this.line([1, .3][i]); else if (i === 2) { this.boot(null); this.deck(0); } l.style.scale = `1 ${LID[Math.min(i, 6)]}`; if (i === 5) { AU.paper(); P ? this.at(0, 6) : a.style.translate = '0 6px'; } if (i < 7) return; GO.busy = 0; fn(); this.rest(); if ($('#diary').classList.contains('on')) GO.hang(1); return false; });
  },
  // 왼쪽 목차에서 지금 읽는 곳 표시
  spot() { const s = $('#dex .wscroll'), y = s.getBoundingClientRect().top + 90, q = $$('#dex .wsec'); let n = q[0]; for (const e of q) if (e.getBoundingClientRect().top <= y) n = e; if (s.scrollTop > 40 && s.scrollTop + s.clientHeight > s.scrollHeight - 8) n = q[q.length - 1]; $$('#w-toc button').forEach(b => b.toggleAttribute('data-now', n && b.dataset.to === n.id)); },
};
{ let t = 0; $('#dex .wscroll').addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(() => { t = 0; LAP.spot(); }); }, { passive: true }); addEventListener('resize', () => { if ($('#dex').classList.contains('on') && !GO.busy) LAP.rest(); }); }

// 백과 각주: [1]에 마우스를 올리면(또는 Tab으로 고르면) 바로 위에 내용이 뜸(사용자 2026-12-30). 위가 모자라면 아래로
{ const D = $('#dex'), tip = D.appendChild(document.createElement('div')); tip.id = 'wtip'; tip.setAttribute('aria-hidden', 'true');
  const fnOf = e => e.target.closest('[id^=wr-]'), hide = () => tip.classList.remove('on');
  const open = b => { tip.textContent = $('#' + b.dataset.to).lastChild.textContent.trim(); tip.classList.add('on');
    const z = +getComputedStyle(tip).zoom || 1, r = b.getBoundingClientRect(), t = tip.getBoundingClientRect(), x = Math.max(12, Math.min(innerWidth - t.width - 12, r.left + r.width / 2 - t.width / 2)), y = r.top - t.height - 4, top = $('.wscroll', D).getBoundingClientRect().top;
    tip.style.left = x / z + 'px'; tip.style.top = (y < top + 4 ? r.bottom + 4 : y) / z + 'px'; };
  D.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = fnOf(e); b ? open(b) : hide(); });
  D.addEventListener('pointerleave', hide); D.addEventListener('scroll', hide, true); D.addEventListener('click', hide);
  D.addEventListener('focusin', e => { const b = fnOf(e); if (b && b.matches(':focus-visible')) open(b); }); D.addEventListener('focusout', hide); }

// ---------- 책장 넘기기: 장을 바꾸면 종이 끝이 말려 접히며 책 위를 쓸고 넘어감 ----------
// 입체로 세우면 화면으로 튀어나와 어지럽다고 함(사용자 2026-12-29) → 원근 없이 납작하게. 접힌 선을 기준으로 앞면은 잘라 내고, 뒷면(새 쪽)을 거울처럼 접어 덮음
const FLIP = {
  MS: 1000 / 24, LEN: 14, TILT: .1, el: null, timer: 0, // LEN = 넘기는 데 쓰는 장수, TILT = 처음에 아래 귀퉁이가 먼저 들리는 기울기
  div(cls, ...kids) { const e = document.createElement('div'); e.className = cls; e.append(...kids); return e; },
  copy(e) { // 그림판까지 그대로 베낌(누를 수는 없게)
    const c = e.cloneNode(true), from = $$('canvas', e);
    $$('canvas', c).forEach((k, i) => { const f = from[i]; if (f.width && f.height) k.getContext('2d').drawImage(f, 0, 0); });
    $$('[data-act],[data-lv]', c).forEach(b => { b.removeAttribute('data-act'); b.removeAttribute('data-lv'); b.tabIndex = -1; });
    return c;
  },
  stop() { clearTimeout(this.timer); if (this.el) this.el.remove(); this.el = null; },
  grab(d) { // 넘기기 전 모습을 잡아 두고, 새 장을 그린 다음에 부를 함수를 돌려줌
    this.stop();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => AU.paper();
    const L = $('.page.left'), R = $('.page.right'), one = R.offsetTop > L.offsetTop + 9; // one = 휴대폰처럼 한 쪽짜리
    const old = [this.copy(L), this.copy(R)];
    return () => { this.turn(d, one, old, [this.copy(L), this.copy(R)]); }; // 새 쪽 그림도 한 번 그려 두고 베낌
  },
  // 네모(w×h)에서 (x-f)cos+(y-c)sin 이 k쪽인 부분만 남긴 다각형
  cut(w, h, f, c, a, k) {
    const P = [[0, 0], [w, 0], [w, h], [0, h]], v = ([x, y]) => k * ((x - f) * Math.cos(a) + (y - c) * Math.sin(a)), out = [];
    P.forEach((p, i) => { const q = P[(i + 1) % 4], A = v(p), B = v(q); if (A >= 0) out.push(p); if (A * B < 0) { const t = A / (A - B); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    return out;
  },
  turn(d, one, old, now) {
    const { div } = this, book = getComputedStyle($('.book')), W = parseFloat(book.width) / (one ? 1 : 2), H = parseFloat(book.height), c = H / 2, col = p => div('fcol', ...p);
    const back = one && d < 0, side = one ? 1 : d; // 한 쪽짜리에서 앞 장으로 = 새 쪽이 왼쪽에서 펼쳐지며 돌아옴
    const front = div('fpage', one ? col(back ? now : old) : d > 0 ? old[1] : old[0]), band = div('fband'), rear = div('fpage frear', ...(one ? [] : [d > 0 ? now[0] : now[1]]), band), lift = div('flift', rear);
    const shade = div('fshade'), under = div('funder', shade), still = one ? (back ? div('fpage', col(old)) : null) : div('fpage', d > 0 ? old[0] : old[1]);
    const box = this.el = div('flip ' + (side > 0 ? 'to-l' : 'to-r'), ...(still ? [still] : []), under, front, lift);
    const X = one ? 0 : W, at = (e, x) => { e.style.left = X + x + 'px'; e.style.width = W + 'px'; }; // X = 책등
    if (still) at(still, one ? 0 : side > 0 ? -W : 0); at(under, side > 0 ? 0 : -W); at(front, side > 0 ? 0 : -W); at(rear, 0);
    box.setAttribute('aria-hidden', 'true'); $('.book').append(box);
    const flat = P => `polygon(${(P.length ? P : [[0, 0]]).map(([x, y]) => `${(side > 0 ? x : W - x).toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
    const pose = t => {
      const e = (1 - Math.cos(Math.PI * t)) / 2, a = this.TILT * (1 - t) ** 2, f = W * (1 - e), C = Math.cos(a), S = Math.sin(a), g = (W - f) * C - c * S; // f = 접힌 자리(책등에서 잰 거리)
      front.style.clipPath = flat(this.cut(W, H, f, c, a, -1)); rear.style.clipPath = flat(this.cut(W, H, f, c, a, 1).map(([x, y]) => [W - x, y]));
      const C2 = Math.cos(2 * a), S2 = Math.sin(2 * a), tx = W - 2 * g * C, ty = -2 * g * S;
      rear.style.transform = side > 0 ? `matrix(${C2},${S2},${-S2},${C2},${tx},${ty})` : `matrix(${C2},${-S2},${S2},${C2},${-tx - W * C2},${ty + W * S2})`;
      const deg = a * side * 180 / Math.PI; band.style.transform = `translateX(${side > 0 ? W - f - 80 : f}px) rotate(${-deg}deg)`; shade.style.transform = `translateX(${side > 0 ? f : W - f - 80}px) rotate(${deg}deg)`;
    };
    const n = this.LEN; let shown = -1, t0 = performance.now(); AU.paper();
    const step = () => {
      const i = Math.floor((performance.now() - t0) / this.MS);
      if (i >= n) { this.stop(); AU.paper(); return; }
      if (i !== shown) { shown = i; const t = (i + 1) / (n + 1); pose(back ? 1 - t : t); }
      this.timer = setTimeout(step, Math.max(4, t0 + (i + 1) * this.MS - performance.now()));
    };
    step(); requestAnimationFrame(() => requestAnimationFrame(() => { t0 = performance.now(); shown = 0; })); // 첫 장이 화면에 나온 다음부터 셈(베낀 쪽을 처음 그리느라 앞부분을 건너뛰지 않게)
  },
};

// ---------- 버튼 반응: 마우스를 올리면 기호가 제 뜻대로 한 번 움직이고, 종이가 마우스 쪽으로 끌려옴 ----------
// 손맛은 게임과 같게: 튕기기 단추는 뒤로 당겼다가 튕겨 나감. 한 장 70ms로 끊어서 도트 애니메이션처럼. 자판·터치에는 안 씀
const HOVER = (() => {
  const mv = (...a) => a.map(([x, y = 0, r = 0]) => `translate(${x}px,${y}px) rotate(${r}deg)`), one = [0]; // 도트가 비뚤어지지 않게 두 칸씩만 움직이고, 돌 때는 90도씩만
  const pluck = k => mv([-4 * k], [-8 * k], [-10 * k], [12 * k], [6 * k], [-4 * k], [2 * k], one);
  const hop = mv([0, 2], [0, -6], [0, -8], [0, -6], [0, 2], [0, -2], one), shake = mv([-2], [2], [-4], [4], [-2], [2], one), spin = mv([0, -2, 90], [0, -4, 180], [0, -2, 270], one);
  const M = { play: pluck(1), next: pluck(1), back: pluck(-1), snail: mv([2], [4], [4], [6], [8], [8], [4], one), dex: spin, gear: spin, retry: spin, speed: shake, trash: shake, lock: shake };
  let b = null;
  const run = (e, fr) => { if (!e || matchMedia('(prefers-reduced-motion: reduce)').matches) return; e.getAnimations().forEach(a => a.cancel()); e.animate(fr.map((transform, i) => ({ transform, offset: i / fr.length, easing: 'steps(1)' })).concat({ transform: 'none' }), { duration: fr.length * 70 }); };
  const off = () => { if (b) { b.classList.remove('hv'); if (b.firstElementChild) b.firstElementChild.style.translate = ''; } b = null; };
  addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return; const n = e.target.closest && e.target.closest('.pb,.cell,.tab'); if (n === b) return; off(); if (!n || n.disabled) return; b = n; n.classList.add('hv');
    run(n.querySelector('.ic'), n.classList.contains('pb') ? M[n.dataset.ic] || hop : shake);
  });
  addEventListener('pointermove', e => { // 두 칸씩 끊어서 마우스 쪽으로
    if (!b || e.pointerType !== 'mouse' || !b.classList.contains('pb')) return; const q = b.getBoundingClientRect(), k = (v, m) => Math.round(Math.max(-1, Math.min(1, v)) * m / 2) * 2;
    b.firstElementChild.style.translate = `${k((e.clientX - q.left) / q.width * 2 - 1, 6)}px ${k((e.clientY - q.top) / q.height * 2 - 1, 2)}px`;
  });
  document.addEventListener('pointerleave', off); addEventListener('blur', off);
  return { run, M };
})();

// ---------- 일기장 안내 슬라이드(처음 한 번) · EX 해금 알림 ----------
// 진짜 화면에서 말하는 자리만 밝게 남기고, 설명 쪽지는 그 자리를 안 가리는 쪽에 놓음
const GUIDE = {
  first: st => [
    { pic: 'D7_wave', h: '여기는 일기장이에요', t: '줄 튕기기 연습을 모아 둔 곳이에요. 여러 레벨을 골라서 플레이할 수 있어요.' },
    { at: '.cells', h: '레벨 고르기', t: `${lastOf(st).no}는 메인 스테이지, 그 외의 레벨들은 튜토리얼이에요.` },
    { at: '.season', h: '다음 장 열기', t: `장의 마지막 레벨 ${lastOf(st).no}까지 깨면 다음 장이 열려요.` },
    { at: '[data-act=start]', h: '너무 어려우면 느리게', t: '튕기기를 누르면 배속을 고를 수 있어요. 느리게 하면 연습이라 기록에 남지 않으니 마음껏 틀려도 돼요.' },
  ],
  ex: [{ at: '.season:last-child', pic: 'D7_swing', h: 'EX 스테이지가 해금되었어요!', t: '6장까지 모두 깼어요. 7장부터는 훨씬 빨라지고, 줄이 네 방향으로 갈라지기도 해요. 튕기기를 누르면 1배보다 빠른 배속도 고를 수 있어요.' }],
  open(list, done) {
    if (!this.el) { this.el = document.createElement('div'); this.el.id = 'guide'; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-modal', 'true'); this.el.innerHTML = '<i class="gspot"></i><div class="card paper"></div>'; document.body.append(this.el); }
    this.list = list; this.done = done; this.i = 0; this.el.classList.add('on'); this.draw();
  },
  on() { return !!this.el && this.el.classList.contains('on'); },
  go(d) { const i = this.i + d; if (i < 0) return; if (i >= this.list.length) return this.close(); this.i = i; AU.paper(); this.draw(); },
  close() { this.el.classList.remove('on'); this.done(); },
  draw() {
    const s = this.list[this.i], n = this.list.length, end = this.i === n - 1, c = $('.card', this.el);
    c.innerHTML = `${s.pic ? `<img src="art/${s.pic}.webp" alt="">` : ''}<h2>${s.h}</h2><p aria-live="polite">${s.t}</p>
      ${n > 1 ? `<div class="gdots" aria-label="${n}장 중 ${this.i + 1}번째">${this.list.map((_, k) => `<i class="${k === this.i ? 'on' : ''}"></i>`).join('')}</div>` : ''}
      <div class="gbtns">${n < 2 || end && !this.i ? '' : this.i ? '<button class="pb small" data-ic="back" data-act="gprev">이전</button>' : '<button class="pb small" data-act="gskip">건너뛰기</button>'}<button class="pb main" data-ic="${end ? 'check' : 'next'}" data-act="gnext">${end ? '알겠어요' : '다음'}</button></div>`;
    paperAll(c); crisp(c); this.place(); if (!GO.busy) GO.pop(c); $('.pb.main', c).focus({ preventScroll: true });
  },
  place() {
    const s = this.list[this.i], c = $('.card', this.el), sp = $('.gspot', this.el), e = s.at && $('#diary ' + s.at), W = innerWidth, H = innerHeight, z = +getComputedStyle(c).zoom || 1, w = c.offsetWidth * z, h = c.offsetHeight * z, g = 20;
    let x = (W - w) / 2, y = (H - h) / 2;
    this.el.classList.toggle('flat', !e);
    if (e) {
      const q = e.getBoundingClientRect(), nm = $('.sname', e), m = 8, r = { l: q.left - m, t: (nm ? nm.getBoundingClientRect().top : q.top) - m, r: q.right + m, b: q.bottom + m };
      sp.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.r - r.l}px;height:${r.b - r.t}px`;
      const cx = (r.l + r.r - w) / 2, cy = (r.t + r.b - h) / 2;
      [x, y] = r.b + g + h < H - 8 ? [cx, r.b + g] : r.t - g - h > 8 ? [cx, r.t - g - h] : r.r + g + w < W - 8 ? [r.r + g, cy] : r.l - g - w > 8 ? [r.l - g - w, cy] : [cx, r.t > H - r.b ? 8 : H - h - 8];
    }
    c.style.left = Math.round(Math.max(8, Math.min(W - w - 8, x)) / z) + 'px'; c.style.top = Math.round(Math.max(8, Math.min(H - h - 8, y)) / z) + 'px';
  },
};

// ---------- 버튼 연결 ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-lv],[data-st]'); if (!t || GO.busy) return; // 화면이 바뀌는 동안은 안 받음
  AU.unlock();
  if (t.classList.contains('pb')) { t.classList.add('hit'); setTimeout(() => t.classList.remove('hit'), 140); AU.pluck(t.classList.contains('main') ? 69 : 62, AU.now(), 0.25, AU.sfx, 0.5); }
  if (t.dataset.st) { const s = +t.dataset.st; if (s === UI.stage) return; const turn = FLIP.grab(s > UI.stage ? 1 : -1); UI.sel = null; UI.diary(s); turn(); return; }
  if (t.dataset.lv) { const L = LEVELS.find(l => l.id === t.dataset.lv); UI.pick(L); AU.paper(); return; }
  const a = t.dataset.act, L = UI.sel;
  ({
    play: () => GO.open(() => store.flag('intro') ? UI.diary() : UI.intro(() => { UI.sel = LEVELS[0]; UI.begin(LEVELS[0]); })),
    story: () => UI.intro(() => UI.title()),
    settings: () => UI.settings(),
    sync: () => SYNC.open(),
    syncgo: () => SYNC.go(),
    syncback: () => { SYNC.stop(); UI.settings(); },
    dex: () => UI.dexOpen(),
    wrand: () => { const q = $$('#dex .wsec:has(.wbox)'), n = q.filter(e => e.id !== LAP.last), e = (n.length ? n : q)[Math.floor(Math.random() * (n.length || q.length))]; LAP.last = e.id; e.scrollIntoView({ block: 'start' }); }, // 위키의 '아무 문서'
    wgo: () => { $('#' + t.dataset.to).scrollIntoView({ block: 'start' }); AU.paper(); },
    dexback: () => LAP.close(() => UI.dexFrom === 'diary' ? UI.diary(UI.stage) : UI.title()),
    skip: () => { store.flag('intro', 1); UI.after ? UI.after() : UI.diary(); },
    tipok: () => UI.resume(),
    reelsound: () => REEL.mute(),
    reellike: () => SOCIAL.like(),
    reelcmt: () => SOCIAL.comments(),
    reelshare: () => SOCIAL.share(),
    reelclose: () => SOCIAL.close(),
    reelmore: () => { $('#tip .post').classList.toggle('open'); },
    tipreset: () => { Object.keys(localStorage).filter(k => k.startsWith('sp-tip')).forEach(k => localStorage.removeItem(k)); $('small', t.closest('.row')).textContent = '다시 떠요'; },
    goal: () => { const g = UI.goal(), turn = FLIP.grab(g.st > UI.stage ? 1 : -1); UI.sel = g; UI.diary(g.st); turn(); },
    home: () => GO.close(() => UI.title()),
    start: () => UI.ready(L),
    rclose: () => { UI.readyOff(); AU.paper(); },
    go: () => UI.begin(L, { spd: UI.sv }),
    resmore: () => { const c = $('#result .card'); c.style.minHeight = c.offsetHeight + 'px'; const on = c.classList.toggle('more'); t.textContent = on ? '접기' : '자세히 보기'; t.setAttribute('aria-expanded', on); AU.paper(); },
    practice: () => { const lv = $('#result').classList.contains('on') ? G.L : L; UI.quit(); UI.begin(lv, { spd: .7, noLesson: true }); },
    pause: () => UI.pause(),
    resume: () => UI.resume(),
    retry: () => { const lv = G.L; UI.quit(); UI.begin(lv, { spd: G.spd, noLesson: true }); },
    diary: () => GO.rise(() => { UI.quit(); UI.diary(G.L ? G.L.st : undefined); }),
    next: () => { const n = LEVELS[G.L.idx + 1]; if (n.stage.s2 && exNew()) return GO.rise(() => { UI.quit(); UI.diary(); }); UI.sel = n; UI.begin(n, { spd: Math.max(1, G.spd) }); }, // EX가 막 열렸으면 일기장에서 알림부터
    gnext: () => GUIDE.go(1),
    gprev: () => GUIDE.go(-1),
    gskip: () => GUIDE.close(),
    sback: () => UI.title(),
    wipe: () => { if (!t.dataset.sure) return UI.wipeAsk(true); { ['sp-best', 'sp-intro', 'sp-all', 'sp-dex', 'sp-full', 'sp-reels', 'sp-guide', 'sp-exseen', 'sp-exold', 'sp-fast'].forEach(k => localStorage.removeItem(k)); LIFE.wipe(); Object.keys(localStorage).filter(k => k.startsWith('sp-tip')).forEach(k => localStorage.removeItem(k)); UI.title(); } },
  }[a] || (() => {}))();
});
CutFX.onPluck = p => UI.onCutPluck(p);
$('#intro').addEventListener('click', e => { if (e.target.closest('[data-act]') || (UI.CUTS[UI.ci]?.pluck && (UI.waitPluck || !e.target.closest('.cap')))) return; UI.cutTap(); });
const fill = e => e.style.setProperty('--v', (e.value - e.min) / (e.max - e.min)); // 막대의 채워진 만큼
$('#s-vol').addEventListener('input', e => { AU.setVol(+e.target.value); fill(e.target); });
$$('.rx').forEach(b => { b.innerHTML = icon('close'); });
$('#s-sync').addEventListener('input', e => SYNC.save(+e.target.value));
$('#s-meter').addEventListener('change', e => localStorage.setItem('sp-meter', e.target.checked ? '1' : '0'));
$('#s-all').addEventListener('change', e => store.flag('all', e.target.checked));
addEventListener('keydown', e => {
  if (GUIDE.on()) { if (e.key === 'Escape') GUIDE.close(); else if (e.key === 'ArrowRight') GUIDE.go(GUIDE.i < GUIDE.list.length - 1 ? 1 : 0); else if (e.key === 'ArrowLeft') GUIDE.go(-1); else if (e.key === 'Tab') { const b = $$('.pb', GUIDE.el), k = b.indexOf(document.activeElement); e.preventDefault(); b[(k + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } return; }
  if (UI.rd && UI.rd.classList.contains('on') && e.key === 'Escape') return UI.readyOff();
  if (e.key === 'Escape') { const b = $('#settings.on [data-act=sback], #sync.on [data-act=syncback], #dex.on [data-act=dexback]'); if (b) return b.click(); } // 닫는 키는 모든 창에서 Esc
  if ($('#intro').classList.contains('on') && (e.key === 'Enter' || e.key === ' ')) UI.cutTap();
  if ($('#tip').classList.contains('on') && SOCIAL.up) { if (e.key === 'Escape') SOCIAL.close(); } // 댓글창·공유창이 떠 있으면 게임으로 안 돌아감
  else if ($('#tip').classList.contains('on') && !e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) UI.resume();
});

paperAll();
UI.title();
preload(['D7_hang', 'D7_stand']).then(warmUp);
addEventListener('resize', () => { // 도입부에서 휴대폰을 돌리면 배경·거미·주인공을 그 방향 그림으로 한꺼번에 바꿈
  const s = side(), c = UI.CUTS[UI.ci]; if (!$('#intro').classList.contains('on') || !c || UI.cutWait) return; const turned = UI.cutSide && UI.cutSide !== s; UI.cutSide = s; if (!turned && !c.hero) return;
  const k = UI.cutK, go = () => { if (k !== UI.cutK || side() !== s) return; if (c.diary) return void ($('#intro .cut').style.backgroundImage = pxURL('C3_room')); UI.heroShow(c.hero); if (turned) UI.cutScene(c); else $('#intro .cut').style.backgroundPosition = `${UI.heroX}px bottom`; }; Promise.all(cutArt(c).map(n => warm(n).p)).then(go);
});
addEventListener('resize', () => { if (GO.unhang) GO.unhang(); FLIP.stop(); UI.readyAt(); if ($('#diary').classList.contains('on')) { UI.dots(); if (GUIDE.on()) GUIDE.place(); } });
