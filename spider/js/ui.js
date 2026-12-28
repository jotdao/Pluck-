// 화면 흐름: 타이틀 → (처음이면) 도입 9컷 → 1강 → 1-1. 그 뒤로는 연습 일기장에서 고르기
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get best() { try { return JSON.parse(localStorage.getItem('sp-best')) || {}; } catch (e) { return {}; } },
  setBest(id, acc) { const b = this.best; if (!(id in b) || acc > b[id]) { b[id] = acc; localStorage.setItem('sp-best', JSON.stringify(b)); return true; } return false; },
  get full() { try { return JSON.parse(localStorage.getItem('sp-full')) || {}; } catch (e) { return {}; } }, // 풀콤보: 1 = 놓침 없음, 2 = 전부 CRUSH
  setFull(id, v) { const f = this.full; if (!(f[id] >= v)) { f[id] = v; localStorage.setItem('sp-full', JSON.stringify(f)); } },
  flag(k, v) { if (v === undefined) return localStorage.getItem('sp-' + k) === '1'; localStorage.setItem('sp-' + k, v ? '1' : '0'); },
};
const eul = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 === 0 ? '를' : '을'; }; // 받침 있으면 '을', 없으면 '를'
function grade(a) { return a >= 100 ? 'P' : a >= 95 ? 'S' : a >= 90 ? 'A' : a >= 80 ? 'B' : a >= 65 ? 'C' : 'D'; }
function cleared(L) { const b = store.best[L.id]; if (b === undefined) return false; return b >= needOf(L); }
const needOf = L => L.st <= 2 ? 0 : L.st === 3 ? 50 : 65; // 다음 레벨이 열리는 정확도: 1·2장은 끝까지만, 3장은 절반, 그 뒤는 C
const lastMain = () => LEVELS.filter(l => l.st <= 5).pop();
function isOpen(L) { return store.flag('all') || L.idx === 0 || (L.st > 5 ? cleared(lastMain()) : false) || L.st <= 5 && cleared(LEVELS[L.idx - 1]) || store.best[L.id] !== undefined; }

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
function show(id) { $$('.scr').forEach(s => s.classList.toggle('on', s.id === id)); MENU.screen(id); }
function setAcc(c) { document.documentElement.style.setProperty('--acc', c); }

// 팝업·도감에 쓸 그림과 글꼴을 첫 화면이 뜬 뒤 미리 받아 풀어 둠(열 때 받으면 그만큼 늦게 뜸). 바로 필요한 것부터 네 개씩
const HEROPH = Object.assign(new Image(), { src: 'art/heroph.webp' }); // 폰 보는 주인공: 9초짜리 움직이는 그림 한 장, 초당 8장(art/heroine/v11_mp4/conv.py)
const HEROLIT = k => `art/heroph_${k}.webp`; // 도입부 방에 선 모습: 모니터(왼쪽 뒤)와 휴대폰 빛을 계산해 칠한 것(같은 폴더 paint.py)
const WARM = [];
async function warmUp() {
  REEL.boot(); // 설명 릴스에 쓸 게임 한 벌
  const st = STAGES.map(s => s.bg), list = [...RELICS.map(r => r.id + '.webp'), ...st.map(b => pxName(b)).filter(Boolean).map(p => p + '.webp'), 'D3_baby1.webp', 'D3_baby2.webp', 'D3_baby3.webp', 'D7_swing.webp', 'D7_curl.webp', 'D7_wave.webp', 'win_spider.webp'];
  list[store.flag('intro') ? 'push' : 'unshift'](HEROLIT(innerWidth > innerHeight ? 'pc' : 'm').slice(4), 'px_C5_broadcast_' + (innerWidth > innerHeight ? 'pc' : 'm') + '.webp');
  HEROPH.decode().catch(() => {});
  if (document.fonts) for (const [f, w] of [['WebCrush', 400], ['WebCrush', 700], ['WebCrushTitle', 700], ['WebCrushTitle', 400], ['Galmuri11', 400], ['Galmuri11', 700]]) document.fonts.load(`${w} 20px ${f}`, '가').catch(() => {});
  const next = async () => { while (list.length) { const i = new Image(); i.src = 'art/' + list.shift(); WARM.push(i); await i.decode().catch(() => {}); } };
  await Promise.all([next(), next(), next(), next()]);
}

// 도트 그림을 1.3배, 0.9배처럼 어중간한 크기로 그냥 늘리면 어떤 칸은 두 줄, 어떤 칸은 한 줄이 되어 깨져 보임.
// 그래서 먼저 정확히 4배로 키워 두고 그걸 부드럽게 줄여 보여 줌: 칸 크기가 고르고 가장자리도 또렷함
const CRISP = new Map();
function crisp(root) { root.querySelectorAll('img[src*="art/D"]').forEach(e => { const k = e.getAttribute('src'), put = () => {
  if (!CRISP.has(k)) { const w = e.naturalWidth, h = e.naturalHeight; if (!w || w > 72) return; const c = document.createElement('canvas'); c.width = w * 4; c.height = h * 4; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(e, 0, 0, w * 4, h * 4); CRISP.set(k, c.toDataURL()); }
  e.src = CRISP.get(k); }; if (CRISP.has(k) || e.complete && e.naturalWidth) put(); else e.addEventListener('load', put, { once: true }); }); }
const UI = {
  sel: null, stage: 1,
  // ---------- 타이틀 ----------
  title() { ROT = false; resize(); show('title'); TITLE.start(); setAcc('#b8303a'); G.on = false; SONG.stop(); $('#title').style.backgroundImage = innerWidth > innerHeight ? 'url(art/px_title_pc.webp)' : 'url(art/px_title_m.webp)'; document.documentElement.style.setProperty('--sph', (161 * GEO.R * .5 / 240).toFixed(1) + 'px'); },

  // ---------- 도입부 9컷 ----------
  CUTS: [
    { bg: 'A3_shops', a: '3세기 이후, 인류는 멸망했다.', b: '폐허 속에서, 거미들은 살아남아 문명을 이루기 시작했다.' },
    { bg: 'C2_eaves', a: '안부도, 사랑 고백도', b: '이 거미 문명에서는 모두 줄을 타고 건너간다.' },
    { bg: 'C2b_slack', a: '그해 가을, 나는 한 사람의 줄에', b: '처음으로 내 마음을 실어 보냈다.' },
    { bg: 'C2b_slack_dark', a: '대답은 오지 않았다.', b: '그 줄은 그저, 다른 박자에 맞춰 흔들리고 있었다.', dark: true },
    { bg: 'C3_room', a: '그날 이후로 나는 문을 닫았다. 바깥의 어떤 떨림도 들어오지 않도록.', b: '계절이 두 번, 돌아왔다 갔다.' },
    { bg: 'C6_peek', side: 'right', a: '문틈 너머로 오늘도 줄들이 둘씩 짝을 지어 운다. 옆집도, 그 옆집도, 작년에 알을 깬 꼬맹이들까지.', b: '…이대로 가다간, 내 줄은 평생 혼자만 울다 끝나겠지. 으으…' },
    { bg: 'C5_broadcast', hero: { anim: HEROLIT, big: [480, 480], m: [191, 660], pc: [784, 566] }, a: '(거미스타그램 @떨리미) "남자들 다 꼬시는 에겐녀 줄튕기기♥1탄"', b: '…어차피 아무도 안 보니까, 딱 한 번만.' },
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
    const c = this.CUTS[this.ci];
    $('.diarycut', sec)?.remove();
    this.heroShow(c.hero);
    if (c.diary) {
      cap.style.display = 'none';
      const d = document.createElement('div'); d.className = 'diarycut'; d.innerHTML = '<div class="pg">다시, 1일째.<small>(@떨리미 게시물 따라 하기)</small></div>';
      CutFX.stop(); cut.style.backgroundImage = pxURL('C3_room'); sec.insertBefore(d, $('.skip', sec)); AU.paper(); return;
    }
    cut.classList.add('fade');
    setTimeout(() => {
      cut.style.backgroundImage = pxURL(c.bg); cut.style.backgroundPosition = c.hero ? `${this.heroX}px bottom` : ''; // 주인공이 선 컷은 발이 안 잘리게 바닥에 맞춤
      cut.style.filter = '';
      cut.classList.remove('fade'); CutFX.set(c.bg); CutFX.el.classList.remove('fade');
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
    if (h.anim) { el.src = h.anim(k); setTimeout(() => el.classList.add('on'), this.ci ? 350 : 0); return; }
    const D = h.D || [500, 500, 450, 150, 500], N = h.n || 5, set = h.set || 'hero'; let f = 0;
    const step = () => { el.src = h.big ? `art/${set}_${f + 1}.png` : `art/${set}_${k}_${f + 1}.png`; this.heroT = setTimeout(() => { f = (f + 1) % N; step(); }, D[f]); };
    step(); setTimeout(() => el.classList.add('on'), this.ci ? 350 : 0);
  },
  cutTap() {
    if (performance.now() < (this.lock || 0)) return;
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
    this.liked = false; this.likeN = 10000 + Math.floor(Math.random() * 80000); this.like(); $('#tip .cnt b').textContent = 200 + Math.floor(Math.random() * 3000);
    show('tip'); paperAll($('#tip')); AU.tick(); REEL.open(G.L, G.L.tips.indexOf(tp)); this.tipHero();
  },
  like(on) { if (on) this.liked = !this.liked; const b = $('#tip .likes'), n = this.likeN + this.liked; b.innerHTML = icon('heart') + `<b>${(n / 10000).toFixed(1)}만</b>`; b.classList.toggle('on', this.liked); b.setAttribute('aria-label', '좋아요'); b.setAttribute('aria-pressed', this.liked); },
  // 폰 보는 주인공. 옆에 설 자리가 있으면 릴스와 키를 맞춰 나란히 서고(둘을 한 묶음으로 화면 가운데에), 없으면 릴스 뒤에서 폰 든 손까지 보이게 상체만
  tipHero() {
    const el = $('#tip .phero'), post = $('#tip .post'); el.classList.remove('on'); post.style.marginLeft = post.style.maxWidth = '';
    const K = 194 / 480, gap = 10, low = innerHeight <= 520 && innerWidth > innerHeight, free = innerWidth - post.offsetWidth - gap - 24, side = low || free >= 180;
    let h, w;
    if (side) {
      w = Math.min(post.offsetHeight * K, low ? Math.max(free, 120) : free); h = w / K;
      if (w > free) post.style.maxWidth = innerWidth - w - gap - 24 + 'px'; post.style.marginLeft = w + gap + 'px';
    } else { h = Math.min(innerHeight * .5, 480, (post.offsetTop - 12) / .5); w = h * K; if (h < 200) return; }
    const L = post.offsetLeft, T = post.offsetTop, B = T + post.offsetHeight;
    Object.assign(el.style, { width: w + 'px', height: h + 'px', left: (side ? L - w - gap : L + 4) + 'px', top: (side ? B - h : T - h * .5) + 'px' }); el.classList.toggle('peek', !side);
    el.src = HEROPH.src; el.classList.add('on');
  },
  // ---------- 연습 일기장 ----------
  diary(stage) {
    ROT = false; resize(); show('diary'); G.on = false; SONG.stop(); $('#diary').style.setProperty('--dbg', pxURL('C3_room'));
    const b = store.best;
    if (!stage) { // 가장 최근에 열린 단계
      const open = LEVELS.filter(isOpen); stage = (this.sel ? this.sel.st : (open[open.length - 1] || LEVELS[0]).st);
    }
    this.stage = stage;
    const S = STAGES[stage - 1]; setAcc(S.color);
    // 메인(1~5장)과 EX(6~9장)를 똑같은 모양으로 묶음: 이름표 + 묶음 줄 + 장들
    $('.tabs').innerHTML = [0, 1].map(k => { const G = STAGES.filter(s => !!s.s2 === !!k); return `<div class="season ${G.includes(S) ? 'on' : ''}" style="--n:${G.length}" role="group" aria-label="${k ? 'EX' : '메인'}"><span class="sname">${k ? 'EX' : '메인'}</span>${G.map(s => { const open = isOpen(LEVELS.find(l => l.st === s.n)); return `<button class="tab ${s.n === stage ? 'on' : ''} ${open ? '' : 'lock'}" data-st="${s.n}"><b>${s.n}</b>장</button>`; }).join('')}</div>`; }).join('');
    $('.sttl').innerHTML = `<b>${S.n}장</b> ${S.name}`; $('.splace').textContent = `${S.s2 ? 'EX' : '메인'} · ${S.season}, ${S.place} · ${BAND[stage].nm}`; SND.need(stage);
    const Ls = LEVELS.filter(l => l.st === stage);
    $('.cells').innerHTML = Ls.map(L => {
      const open = isOpen(L), bb = b[L.id];
      return `<button class="cell ${open ? '' : 'lock'}" data-lv="${L.id}"><span class="no">${L.id}</span><span class="nm">${open ? L.name : '잠김'}${L.boss && open ? '<em>보스</em>' : ''}</span>${!open ? icon('lock') : bb !== undefined ? `<span class="gr">${grade(bb)}</span>` : ''}</button>`;
    }).join('');
    $$('.cells .gr').forEach(e => { const w = webLetter(e.textContent, 28, [65, 44, 96], { pad: 1, base: 1 }); e.replaceChildren(w); }); // 등급도 거미줄 글자
    $('.dphoto .ph').style.backgroundImage = pxURL(S.bg);
    const last = Ls[Ls.length - 1];
    $('.sdiary').textContent = cleared(last) ? '“' + S.diary + '”' : '';
    let pick = this.sel && this.sel.st === stage ? this.sel : (Ls.filter(isOpen).find(L => b[L.id] === undefined) || Ls.filter(isOpen).pop() || Ls[0]);
    this.pick(pick);
  },
  pick(L) {
    this.sel = L;
    $$('.cell').forEach(c => c.classList.toggle('sel', c.dataset.lv === L.id));
    const open = isOpen(L), bb = store.best[L.id], S = L.stage;
    const prev = LEVELS[L.idx - 1], d = dex.get();
    // 이 장에서 나오는 유물: 얻은 건 그림, 아직이면 물음표
    const rel = RELICS.filter(r => r.id === S.light || r.id === S.heavy).map(r => d[r.id]
      ? `<div class="rel"><span><img src="art/${r.id}.webp" alt=""></span><b>${r.nm}</b></div>`
      : '<div class="rel no"><span>?</span><b>???</b></div>').join('');
    const lv = Math.max(1, Math.min(5, Math.ceil((L.bpm - 68) / 8))), chip = (ic, t) => `<span class="chip">${icon(ic)}${t}</span>`;
    $('.info').innerHTML = open ? `
      <h3><span class="lid">${L.id}</span>${L.name}</h3>
      <div class="how box"><canvas aria-hidden="true"></canvas><div class="chips">${L.drops ? chip('drop', '흔들어 털기') : ''}${L.twins ? chip('duo', '두 번 딱딱') : ''}${L.kids ? chip('kid', '꼬마 받기') : ''}${L.sud ? chip('sud', '갑자기 뚝') : ''}${L.meter ? chip('beat', L.meter) : ''}${L.off ? chip('beat', '엇박') : ''}${L.fast ? chip('beat', '1박 연타') : ''}</div></div>
      <p class="what">${L.what}</p>
      <div class="stats box">
        <div title="빠르기 ${L.bpm}">${icon('speed')}<span>빠르기<b class="pips">${[1, 2, 3, 4, 5].map(q => `<i class="${q <= lv ? 'on' : ''}"></i>`).join('')}</b></span></div>
        <div>${icon('clock')}<span>시간<b>${L.sec}초</b></span></div>
        <div>${icon(L.st >= 3 ? 'heart' : 'noheart')}<span>체력<b>${L.st >= 3 ? '있음' : '없음'}</b></span></div>
      </div>
      <div class="two">
        <div class="best box"><h4 class="slab">최고 기록</h4><div class="rec">${bb !== undefined ? `<span class="recn"><b>${bb}%</b>${store.full[L.id] ? fullBadge(store.full[L.id] > 1, false) : ''}</span>` : '<b class="none">아직 없음</b>'}</div></div>
        <div class="relbox box"><h4 class="slab">나오는 유물</h4><div class="rels">${rel || '<b class="none">2장부터 나와요</b>'}</div></div>
      </div>
      <div class="ibtns">
        <button class="pb small" data-ic="snail" data-act="practice">연습 0.75배</button>
        <button class="pb main" data-ic="play" data-act="start">튕기기</button>
      </div>` : `<h3><span class="lid">${L.id}</span>아직 잠겨 있어요</h3><p class="what why">${L.st > 5 ? `${lastMain().id} ‘${lastMain().name}’${eul(lastMain().name)} C 이상 받으면 EX가 전부 열려요.` : prev ? `${prev.id} ‘${prev.name}’${eul(prev.name)} ${!needOf(prev) ? '끝까지 하면' : `${needOf(prev)}% 이상 받으면`} 열려요.` : ''}</p>`;
    if (open && bb !== undefined) $('.rec').prepend(stampArt(grade(bb)));
    crisp($('.info')); this.dots(); if (open) HOW.set($('.how canvas'), L);
    paperAll($('.info'));
  },
  // 일기장의 모든 조각에 도트 가장자리를 입힘(창 크기가 바뀌면 다시)
  dots() {
    $$('.tab').forEach((e, i) => torn(e, 'tab', i + 1)); $$('.cell').forEach((e, i) => torn(e, e.classList.contains('sel') && innerWidth > innerHeight && innerWidth > 760 ? 'arrow' : '', i + 20));
    $$('#diary .box').forEach((e, i) => torn(e, '', i + 40)); torn($('.dphoto'), '', 60); $$('.page').forEach((e, i) => torn(e, '', i + 70));
  },
  begin(L, opt = {}) {
    show(null); Promise.all([Promise.race([SND.need(L.st, true), new Promise(r => setTimeout(r, 6000))]), preload([pxName(L.stage.bg).replace('px_', 'pg_'), L.stage.anchor, ...Object.values(L.stage.leaf), 'D7_stand', 'D7_swing', 'D7_curl', 'D7_wave', 'win_spider', 'D3_baby1', 'D3_baby2', 'D3_baby3', ...LIGHT, ...HEAVY])]).then(() => startLevel(L, opt));
  },

  // ---------- 게임 중 ----------
  hud(on) { $('#hud').classList.toggle('on', on); if (on) { $('#hud .hp').classList.toggle('on', G.st.n >= 3 && !G.practice); paperAll($('#hud')); } },
  hudUpdate() {
    const c = $('#hud .combo'), cr = G.brk !== 1; // 이어 친 게 전부 CRUSH면 CRUSH COMBO(노랑), BRUSH가 하나라도 섞이면 COMBO(회색)
    if (+c.dataset.n !== G.combo) { c.dataset.n = G.combo; c.className = 'combo' + (cr ? ' cr' : ''); c.innerHTML = G.combo >= 2 ? `<b>${G.combo}<small>${cr ? 'CRUSH COMBO' : 'COMBO'}</small></b>` : ''; }
    const n = G.perf + G.good + G.miss;
    $('#hud .acc').textContent = n ? (Math.round(accSum() / n * 1000) / 10) + '%' : '';
    $('#hud .hp i').style.width = `calc(${Math.max(0, G.hp)}% - 4px)`;
  },
  progress(f) { $('#hud .prog i').style.width = f * 100 + '%'; $('#hud .prog b').style.left = f * 100 + '%'; },
  pause() {
    if (!G.on || G.ended || (G.paused && !guiding()) || $('#pause').classList.contains('on')) return;
    if (!guiding()) holdOn(); /* 따라 하기 안내로 이미 멈춰 있으면 그대로 */ show('pause'); paperAll($('#pause'));
  },
  resume() {
    $('#tip .phero')?.classList.remove('on'); this.still = 0; REEL.stop();
    if (AU.ctx && AU.ctx.state !== 'running') AU.ctx.resume().catch(() => {}); // 누른 손길 안에서
    if (guiding()) return show(null); // 안내로 돌아감
    show(null); if (!G.paused || this.cntT) return;
    // 3·2·1을 노래 박자에 맞춰 셈: 마지막 '1'이 멈춘 자리 바로 앞의 정박이라, 세던 박자 그대로 노래가 이어짐
    const c = $('#count'), K = Math.min(G.spb, 60 / G.bpm), N = K > .75 ? 2 : 3, fr = SONG.beatNowAt(G.hold), run = N - 1 + fr - Math.floor(fr), t0 = AU.now(), p0 = performance.now(), end = t0 + run * K; let k = -1; c.classList.add('on');
    const step = () => { const i = Math.min(N - 1, Math.floor((AU.now() - t0) / K)); if (i > k) { k = i; c.textContent = N - k; AU.pluck(SONG.tonic + (k ? 7 : 12), AU.now(), .12, AU.sfx, .6); }
      const late = performance.now() - p0 > (run * K + 1.5) * 1000; if (!G.on || AU.now() >= end || late) { clearInterval(this.cntT); this.cntT = 0; c.classList.remove('on'); if (G.on) holdOff(late ? AU.now() : end); } }; // late: 소리 시계가 멈춰 있어도 게임은 이어짐
    this.cntT = setInterval(step, 20); step();
  },
  quit() { clearInterval(this.cntT); this.cntT = 0; $('#count').classList.remove('on'); G.on = false; G.ended = true; SONG.stop(); SONG.hold = false; if (AU.music) AU.music.gain.value = 0.75; AU.ctx && AU.ctx.state === 'suspended' && AU.ctx.resume(); this.hud(false); },

  // ---------- 결과 ----------
  result(r) {
    const { L } = r, gr = grade(r.acc);
    let newBest = false, stageDone = false;
    if (!r.fail && !r.practice) {
      const last = LEVELS.filter(x => x.st === L.st).pop(), wasCleared = cleared(last);
      newBest = store.setBest(L.id, r.acc);
      stageDone = last.id === L.id && !wasCleared && cleared(L);
    }
    const next = LEVELS[L.idx + 1], canNext = next && isOpen(next) && !r.fail;
    const fresh = r.practice ? [] : dex.add(r.got || []);
    const N = r.perf + r.good + r.miss || 1, seg = (k, n) => n ? `<i class="${k}" style="flex:${n}"></i>` : '', full = !r.fail && !r.miss && r.maxCombo >= N, leg = (k, n) => `<span class="${k}"><b>${n}</b>${JN[k]}</span>`;
    if (full && !r.practice) store.setFull(L.id, r.perf >= N ? 2 : 1);
    $('#result .card').innerHTML = `
      <div class="res-lv">${L.id} ${L.name}${r.practice ? ' (연습)' : ''}</div>
      <div class="res-hero${r.fail ? ' fail' : ''}">
        ${r.fail ? '<h2>오늘은 여기까지…</h2>' : `<strong class="res-gr" aria-label="${gr}"></strong>`}
        <div class="res-acc">${r.acc}<small>%</small>${newBest && !r.fail ? '<em>새 기록</em>' : ''}</div>
      </div>
      <div class="res-hit">
        <div class="res-bar">${seg('p', r.perf)}${seg('g', r.good)}${seg('m', r.miss)}</div>
        <div class="res-leg">${leg('p', r.perf)}${leg('g', r.good)}${leg('m', r.miss)}</div>
        <div class="res-tags">${r.kids && r.kids[1] ? `<div class="res-kid${r.kids[0] === r.kids[1] ? ' all' : ''}">${icon('kid')}받아 준 꼬마 <b>${r.kids[0]}</b> / ${r.kids[1]}</div>` : ''}${full ? fullBadge(r.perf >= N, true) : ''}</div>
        ${full ? '' : `<div class="res-max">가장 길게 이어 친 횟수 ${r.maxCombo}번</div>`}
      </div>
      ${fresh.length ? `<div class="res-relic">${fresh.map(i => `<span><img src="art/${i}.webp" alt=""><i>NEW</i><b>${RELICS.find(x => x.id === i).nm}</b></span>`).join('')}</div>` : ''}
      ${stageDone ? `<div class="res-diary">${L.stage.diary}</div>` : ''}
      ${!r.fail && L.st <= 5 && r.acc < needOf(L) && !cleared(L) && !r.practice ? `<div class="res-need">${needOf(L)}% 이상이면 ${L === lastMain() ? 'EX가 전부' : '다음 레벨이'} 열려요.</div>` : ''}
      <div class="res-btns">
        ${canNext ? '<button class="pb main" data-ic="next" data-act="next">다음</button>' : `<button class="pb main" data-ic="retry" data-act="retry">${r.fail ? '다시 하기' : '한 번 더'}</button>`}
        <div>${canNext ? '<button class="pb small" data-ic="retry" data-act="retry">한 번 더</button>' : ''}${r.fail ? '<button class="pb small" data-ic="snail" data-act="practice">느리게</button>' : ''}<button class="pb small" data-ic="diary" data-act="diary">일기장</button></div>
      </div>`;
    show('result'); // 창부터 띄우고 꾸밈은 그다음(꾸미다 탈이 나도 화면이 멈추지 않게)
    if (!r.fail) gradeArt($('#result .res-gr'), gr);
    crisp($('#result')); paperAll($('#result')); this.last = r; const fc = $('#result'); fc.classList.remove('fell'); if (r.fail) { void fc.offsetWidth; fc.classList.add('fell'); }
  },

  // ---------- 유물 도감 ----------
  dexOpen() {
    this.dexFrom = $('#diary').classList.contains('on') ? 'diary' : 'title';
    const d = dex.get(), got = RELICS.filter(r => d[r.id]).length;
    $('#dex .dcount').textContent = `${got} / ${RELICS.length}`;
    $('#dex .dgrid').innerHTML = RELICS.map(r => {
      const n = d[r.id], st = STAGES.find(s => s.light === r.id || s.heavy === r.id);
      return n ? `<div class="dcard"><span class="dpic"${st ? ` style="background-image:${pxURL(st.bg)}"` : ''}><img src="art/${r.id}.webp" alt=""></span><b>${r.nm}</b><small>옛 이름: ${r.old}</small><p>${r.t}</p><em>${n}번 쳐냄</em></div>`
        : `<div class="dcard lock"><span class="dpic"><img src="art/${r.id}.webp" alt=""></span><b>???</b><small>${st ? `${st.n}장 ${st.place}에서 떨어져요` : ''}</small></div>`;
    }).join('');
    $('#dex').style.setProperty('--dbg', pxURL('C3_room')); show('dex'); crisp($('#dex')); paperAll($('#dex'));
  },
  // ---------- 설정 ----------
  settings() {
    $('#settings').style.setProperty('--dbg', pxURL('C3_room')); show('settings'); paperAll($('#settings'));
    $('#s-vol').value = AU.vol;
    $('#s-meter').checked = localStorage.getItem('sp-meter') === '1'; $('#s-all').checked = store.flag('all');
  },
};

// ---------- 버튼 연결 ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-lv],[data-st]'); if (!t) return;
  AU.unlock();
  if (t.classList.contains('pb')) { t.classList.add('hit'); setTimeout(() => t.classList.remove('hit'), 140); AU.pluck(t.classList.contains('main') ? 69 : 62, AU.now(), 0.25, AU.sfx, 0.5); }
  if (t.dataset.st) { const s = +t.dataset.st; UI.sel = null; UI.diary(s); return; }
  if (t.dataset.lv) { const L = LEVELS.find(l => l.id === t.dataset.lv); UI.pick(L); AU.paper(); return; }
  const a = t.dataset.act, L = UI.sel;
  ({
    play: () => store.flag('intro') ? UI.diary() : UI.intro(() => { UI.sel = LEVELS[0]; UI.begin(LEVELS[0]); }),
    story: () => UI.intro(() => UI.title()),
    settings: () => UI.settings(),
    sync: () => SYNC.open(),
    syncgo: () => SYNC.go(),
    syncback: () => { SYNC.stop(); UI.settings(); },
    dex: () => UI.dexOpen(),
    dexback: () => UI.dexFrom === 'diary' ? UI.diary(UI.stage) : UI.title(),
    skip: () => { store.flag('intro', 1); UI.after ? UI.after() : UI.diary(); },
    tipok: () => UI.resume(),
    reelsound: () => REEL.mute(),
    reellike: () => UI.like(true),
    reelmore: () => { $('#tip .post').classList.toggle('open'); },
    tipreset: () => { Object.keys(localStorage).filter(k => k.startsWith('sp-tip')).forEach(k => localStorage.removeItem(k)); $('.lb', t).textContent = '다시 보이게 했어요'; },
    home: () => UI.title(),
    start: () => UI.begin(L),
    practice: () => { const lv = $('#result').classList.contains('on') ? G.L : L; UI.quit(); UI.begin(lv, { practice: true, noLesson: true }); },
    pause: () => UI.pause(),
    resume: () => UI.resume(),
    retry: () => { const lv = G.L; UI.quit(); UI.begin(lv, { practice: G.practice, noLesson: true }); },
    diary: () => { UI.quit(); UI.diary(G.L ? G.L.st : undefined); },
    next: () => { const n = LEVELS[G.L.idx + 1]; UI.sel = n; UI.begin(n); },
    sback: () => UI.title(),
    wipe: () => { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; $('.lb', t).textContent = '정말 지울까요? 한 번 더'; return; } { ['sp-best', 'sp-intro', 'sp-all', 'sp-dex', 'sp-full'].forEach(k => localStorage.removeItem(k)); Object.keys(localStorage).filter(k => k.startsWith('sp-tip')).forEach(k => localStorage.removeItem(k)); UI.title(); } },
  }[a] || (() => {}))();
});
CutFX.onPluck = p => UI.onCutPluck(p);
$('#intro').addEventListener('click', e => { if (e.target.closest('[data-act]') || (UI.CUTS[UI.ci]?.pluck && (UI.waitPluck || !e.target.closest('.cap')))) return; UI.cutTap(); });
$('#s-vol').addEventListener('input', e => AU.setVol(+e.target.value));
$('#s-sync').addEventListener('input', e => SYNC.save(+e.target.value));
$('#s-meter').addEventListener('change', e => localStorage.setItem('sp-meter', e.target.checked ? '1' : '0'));
$('#s-all').addEventListener('change', e => store.flag('all', e.target.checked));
addEventListener('keydown', e => {
  if ($('#intro').classList.contains('on') && (e.key === 'Enter' || e.key === ' ')) UI.cutTap();
  if ($('#tip').classList.contains('on') && (e.key === 'Enter' || e.key === ' ')) UI.resume();
});

paperAll();
UI.title();
preload(['B_title', 'D7_hang', 'D7_stand', 'C3_room']).then(warmUp);
addEventListener('resize', () => { if ($('#tip').classList.contains('on')) UI.tipHero(); }); // 창 크기를 바꾸면 주인공도 다시 자리 잡음
addEventListener('resize', () => { if ($('#diary').classList.contains('on')) { UI.dots(); HOW.size(); } });
