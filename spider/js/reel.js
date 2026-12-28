// 거미스타그램 릴스: 설명 게시물 위쪽의 짧은 시범 영상.
// 녹화한 파일이 아니라 진짜 게임(phys.js + game.js)을 한 벌 더 띄워 작은 화면에서 돌리고, 가상의 손가락이 진짜 입력으로 당겼다 놓음.
// 그래서 게임 그림·손맛을 고치면 영상도 저절로 같이 바뀜. 영상마다 무엇이 언제 나오는지는 아래 REELS에 적음
'use strict';
const REEL = (() => {
  // n: 나오는 물건 [박, 종류, 덧붙임]. 종류: o 세기 없음, w 가벼움, s 무거움, k 꼬마, d 물방울, T 두 번(실에 감김). 덧붙임: dir -1 = 아래(옆줄은 오른쪽)에서, ax = 십자·세 갈래에서 오는 쪽
  // h: 맨 처음 제목. cap: [박, 글] 직접 정한 자막(없으면 '당기고 → 쏙 → 놓기!'를 자동으로). slow: 느리게 보여 줄 물건 번호들
  const REELS = {
    '1-1': [{ h: '줄 튕기는 법', n: [[4, 'o'], [8, 'o']], slow: [0] }],
    '1-2': [{ h: '두 박마다 와요', n: [[3, 'o'], [5, 'o'], [7, 'o'], [9, 'o']], cap: [[3, '놓고'], [3.6, '바로 다시 당기기'], [5, '놓고'], [5.6, '바로 다시 당기기'], [7, '놓고'], [7.6, '바로 다시 당기기'], [9, '놓기!']] }],
    '1-3': [{ h: '간격이 달라요', n: [[3, 'o'], [6, 'o'], [8, 'o'], [11, 'o'], [13, 'o']], cap: [[3.4, '길게 쉬고'], [6, '하나'], [6.8, '바로 또'], [8, '둘!'], [8.8, '길게 쉬고'], [11, '하나'], [11.8, '바로 또'], [13, '둘!']] }],
    '1-4': [{ h: '박자 사이에 와요', n: [[3, 'o'], [4.5, 'o'], [7, 'o'], [8.5, 'o']], cap: [[3, '쿵'], [4.5, '따!'], [5.3, '박자 사이에 하나 더'], [7, '쿵'], [8.5, '따!']] }],
    '2-1': [{ h: '아래에서 올라오면', n: [[4, 'o', { dir: -1 }], [7, 'o', { dir: -1 }]], slow: [0] }],
    '2-2': [{ h: '가벼운 건', n: [[4, 'w'], [7, 'w']], slow: [0] }, { h: '무거운 건', n: [[4, 's'], [7, 's']], slow: [0] }],
    '2-3': [{ h: '위아래로 섞여 와요', n: [[4, 'w'], [7, 's', { dir: -1 }], [10, 's'], [13, 'w', { dir: -1 }]], way: 1 }],
    '3-1': [{ h: '같은 쪽에서 연달아', n: [[3, 'w'], [5, 's'], [7, 'w'], [9, 's']], cap: [[3, '놓고'], [3.6, '바로 다시 당기기'], [5, '놓고'], [5.6, '바로 다시 당기기'], [7, '놓고'], [7.6, '바로 다시 당기기'], [9, '놓기!']] }],
    '3-2': [{ h: '실에 감긴 건 두 번', n: [[4, 'T'], [9, 'T', { str: 's' }]], cap: [[2, '당기고'], [4, '딱'], [4.3, '바로 다시 당겨서'], [5, '딱!'], [6, '두 번째는 세기 상관없음'], [9, '딱'], [10, '딱!']], slow: [0, 1] }],
    '4-1': [{ h: '물방울이 맺히면', n: [[7, 'd']], cap: [[2.4, '줄을 꾹 잡고'], [3.6, '위아래로 흔들흔들'], [6, '노래가 터질 때'], [7, '놓기!']], slow: [0] }],
    '5-1': [{ h: '네 박, 세 박', n: [[3, 'w'], [7, 'w'], [10, 'w'], [14, 'w']], cap: [[3, '네 박 쉬고'], [7, '세 박 쉬고'], [10, '네 박 쉬고'], [14, '번갈아 와요']] }, { h: '꼬마가 떨어지면', n: [[4, 'k'], [7, 'k']], cap: [[2, '당기지 말고'], [3.3, '빈자리에 쏙 들어오면'], [4, '톡 누르기!'], [5.6, '빈자리에 쏙'], [7, '톡!']], slow: [0] }],
    '5-2': [{ h: '무거운 건', n: [[4, 's'], [7, 's']], slow: [0] }],
    '5-3': [{ h: '매달려 있다가 뚝!', n: [[4.5, 'w', { sud: 1.5, hang: 1.75 }], [9, 's', { sud: 1.5, hang: 1.75 }]], cap: [[1.6, '미리 당겨 두고'], [3, '뚝 떨어지면'], [4.5, '놓기!'], [6.2, '미리 당겨 두고'], [7.5, '뚝!'], [9, '놓기!']] }],
    '6-1': [{ h: '왼쪽에서 오면', n: [[4, 'w'], [7, 's']], way: 1, slow: [0] }],
    '6-2': [{ h: '오른쪽에서 오면', n: [[4, 'w', { dir: -1 }], [7, 's', { dir: -1 }]], way: 1, slow: [0] }],
    '6-4': [{ h: '한 박마다 몰아쳐요', n: [[4, 'w'], [5, 'w', { dir: -1 }], [6, 'w'], [7, 'w', { dir: -1 }], [10, 'w'], [11, 'w', { dir: -1 }], [12, 'w'], [13, 'w', { dir: -1 }]], cap: [[4, '치자마자'], [5, '바로'], [6, '다음'], [7, '다음!'], [8.4, '쉬는 틈에 숨 고르기'], [10, '치자마자'], [11, '바로'], [12, '다음'], [13, '다음!']] }],
    '7-1': [{ h: '빨라졌어요', n: [[4, 'w'], [5.5, 's'], [7, 'w', { dir: -1 }], [8.5, 's'], [10, 'w']], cap: [[2.4, '진한 것 하나만 보기'], [5.5, '다음이 진해지면'], [8.5, '또 그것만!']] }],
    '7-3': [{ h: '빠르게 한 박마다', n: [[5, 'w'], [6, 'w'], [7, 'w'], [8, 'w'], [11, 'w'], [12, 'w'], [13, 'w'], [14, 'w']], cap: [[5, '당기고 놓고'], [7, '당기고 놓고'], [9, '짧고 가볍게'], [11, '당기고 놓고'], [13, '당기고 놓고']] }],
    '8-1': [{ h: '네 방향에서 와요', n: [[4, 'w', { ax: 2 }], [7, 'w', { ax: 3 }], [10, 'w', { ax: 0 }], [13, 'w', { ax: 1 }]], way: 1, slow: [0] }],
    '9-1': [{ h: '낮은 소리는 왼쪽', n: [[4, 'w', { ax: 1 }], [5.5, 'w', { ax: 1 }], [7, 'w', { ax: 1 }], [10, 'w', { ax: 1 }]], cap: [[2.4, '오른쪽 위로 당기고'], [4, '놓기!'], [5.5, '놓기!'], [7, '놓기!'], [8.4, '오른쪽 위로'], [10, '놓기!']], slow: [0] }, { h: '높은 소리는 위', n: [[4, 'w', { ax: 0 }], [5, 'w', { ax: 0 }], [7, 'w', { ax: 0 }], [8, 'w', { ax: 0 }]], cap: [[2.4, '아래로 당기고'], [4, '놓기!'], [5, '또!'], [6, '아래로 당기고'], [7, '놓기!'], [8, '또!']], slow: [0] }, { h: '만날 땐 무거운 것', n: [[4, 's', { ax: 2 }], [7, 's', { ax: 2 }]], cap: [[2.4, '왼쪽 위로 끝까지'], [4, '놓기!'], [5.6, '왼쪽 위로 끝까지'], [7, '놓기!']], slow: [0] }],
    '9-2': [{ h: '셋이랑 넷이 같이', n: [[3, 's', { ax: 2 }], [4.5, 'w', { ax: 1 }], [6, 'w', { ax: 1 }], [7, 'w', { ax: 0 }], [9, 's', { ax: 2 }], [11, 'w', { ax: 0 }], [12, 'w', { ax: 1 }]], cap: [[3, '길게'], [6, '짧게'], [7, '길게'], [11, '짧게'], [12.6, '노래처럼 들어요']] }],
  };
  const $q = s => document.querySelector('#tip ' + s), YEL = '#ffd84a', RED = '#ff8078';
  let E = null, wait = null, cv, vt = 0, raf = 0, last = 0, R = null, L = null, N = [], F = null, fresh = true, rate = 1, tick = 0, cb = null, hooks = {}, shown = '';
  const loud = () => localStorage.getItem('sp-reel-mute') !== '1' && !!AU.ctx;
  const at = t => AU.now() + Math.max(0, t - vt); // 영상 시계 → 소리 시계

  // 게임 한 벌 더 띄우기: 바깥 세상(시계·소리·저장·화면 표시)만 가짜로 바꿔 끼움
  const FAKE = {
    document: { hidden: false, addEventListener() {}, createElement: t => document.createElement(t), getElementById: id => id === 'cv' ? cv : { classList: { contains: () => false } } },
    window: { get devicePixelRatio() { return window.devicePixelRatio; } }, performance: { now: () => vt * 1000 }, localStorage: { getItem: () => null, setItem() {} }, navigator: {},
    requestAnimationFrame: f => { cb = f; return 1; }, addEventListener() {}, holdOn() {}, holdOff() {}, UI: { hud() {}, hudUpdate() {}, progress() {}, pause() {}, result() {}, tip() {} },
    AU: { ctx: null, music: { gain: {} }, get sfx() { return AU.sfx; }, now: () => vt, ensure() {}, unlock() {}, hush() {}, bump() { if (loud()) AU.bump(); }, splash(...a) { if (loud()) AU.splash(...a); },
      pluck(m, t, ...a) { if (loud()) AU.pluck(m, at(t), ...a); }, kick(t, ...a) { if (loud()) AU.kick(at(t), ...a); }, noise2(t, ...a) { if (loud()) AU.noise2(at(t), ...a); } },
    SND: { drum(n, t, ...a) { if (loud()) SND.drum(n, at(t), ...a); } },
    SONG: { t0: 0, bpm: 60, spb() { return 60 / this.bpm; }, start() {}, stop() {}, letGo() {}, back() {}, tone: (...a) => SONG.tone(...a), playerNote: (...a) => SONG.playerNote(...a) },
    buildChart: () => ({ notes: N, total: 1e4 }),
  };
  function boot() { // js 파일을 그대로 읽어 함수 하나로 감쌈
    return wait || (wait = Promise.all(['phys', 'game'].map(n => fetch(`js/${n}.js`).then(r => { if (!r.ok) throw new Error(n); return r.text(); }))).then(src => {
      cv = $q('.rcv'); cv.addEventListener = (k, f) => { hooks[k] = f; }; const keys = Object.keys(FAKE), s = document.createElement('script');
      s.textContent = `window.__reel = function (${keys.join(', ')}, innerWidth, innerHeight) { 'use strict';\n${src.join('\n')}\nreturn { G, GEO, B, S, startLevel, beatNow, preload, pxName, TM, get TAX() { return TAX; }, get TRI() { return TRI; }, get ROT() { return ROT; }, size(w, h) { innerWidth = w; innerHeight = h; resize(); } }; };`;
      document.head.append(s); s.remove(); E = window.__reel(...keys.map(k => FAKE[k]), 360, 440); delete window.__reel; return E;
    }).catch(e => { console.warn('릴스를 못 띄움', e); wait = null; return null; }));
  }

  // ---------- 물건과 손가락 ----------
  function notes() { // REELS의 짧은 표기 → 진짜 채보
    const out = [], mk = (b, k, o = {}) => ({ kind: 'band', dir: 1, str: k === 'o' ? 'one' : k === 's' ? 's' : 'w', b, q: b * 2, state: 0, ...o });
    for (const [b, k, o] of R.n) {
      if (k === 'k') out.push({ kind: 'kid', b, q: b * 2, state: 0 }); else if (k === 'd') out.push({ kind: 'drop', b, q: b * 2, state: 0 });
      else { const n = mk(b, k, o); n.item = n.str === 's' ? L.stage.heavy : L.stage.light; out.push(n); if (k === 'T') { const m = { ...n, b: b + 1, q: n.q + 2, tw: 2, from: null }; n.tw = 1; n.mate = m; out.push(m); } }
    }
    return out;
  }
  // 당길 쪽(화면 기준)과 그 말
  function way(n) { if (E.TRI) { const u = E.TAX[n.ax || 0]; return [-u.x, -u.y, E.TAX.length === 4 ? ['아래로', '위로', '오른쪽으로', '왼쪽으로'][n.ax || 0] : ['아래로', '오른쪽 위로', '왼쪽 위로'][n.ax || 0]]; } const d = n.dir || 1; return E.ROT ? [d, 0, d > 0 ? '오른쪽으로' : '왼쪽으로'] : [0, d, d > 0 ? '아래로' : '위로']; }
  const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  function finger(b) { // 이 박에 손가락이 있을 자리. 다음에 칠 물건 하나만 봄
    const { G, GEO } = E, W = cv.clientWidth, H = cv.clientHeight, rot = E.ROT, X = rot ? W * .5 + (GEO.cy - W * .5) : GEO.cx, Y = rot ? H - GEO.cx : GEO.cy, r = GEO.R, hx = X + r * .42, hy = Y + r * .06;
    const i = N.findIndex(n => !n.state && n.b > b - .02 || n === F.n && F.down), n = N[i], prev = N[i - 1]; let x = hx, y = hy, down = false;
    if (n) {
      const gap = prev ? n.b - prev.b : 9, grab = n.kind === 'kid' ? n.b : n.kind === 'drop' ? n.b - 4.2 : Math.max(n.b - 1.9, prev ? prev.b + Math.min(.55, gap * .3) : -9), len = Math.min(.55, gap * .3);
      if (b >= grab && b < n.b) {
        down = true;
        if (n.kind === 'drop') { const u = b - grab, a = r * .5 * ease(u / 1.2 - .5); y += a * Math.sin((b - n.b) * Math.PI * 4 + Math.PI / 2); x += a * .12 * Math.sin(b * 5); }
        else if (n.kind !== 'kid') { const [wx, wy] = way(n), d = GEO.PM * (n.str === 's' ? .9 : n.str === 'w' ? .42 : .55) * ease((b - grab - .1) / len); x += wx * d; y += wy * d; }
      } else if (n.kind === 'kid' && b >= n.b && !n.state) down = true;
    }
    return { x, y, down, n };
  }
  function drive(b) {
    const w = finger(b), ev = (x, y) => ({ pointerId: 1, isPrimary: true, clientX: x, clientY: y, preventDefault() {} });
    if (w.n && w.n.kind === 'kid' && w.down) { hooks.pointerdown(ev(w.x, w.y)); hooks.pointerup(ev(w.x, w.y)); F.tap = vt; F.x = w.x; F.y = w.y; return; } // 톡 누르기
    if (w.down && !F.down) { hooks.pointerdown(ev(w.x, w.y)); F.down = true; F.n = w.n; F.x = w.x; F.y = w.y; }
    else if (w.down) { hooks.pointermove(ev(w.x, w.y)); F.x = w.x; F.y = w.y; }
    else if (F.down) { hooks.pointerup(ev(F.x, F.y)); F.down = false; F.n = null; F.up = vt; } // 놓은 자리에 잠깐 있다가 돌아감
    else if (vt - F.up > .22) { F.x += (w.x - F.x) * .16; F.y += (w.y - F.y) * .16; }
  }
  const HAND = ['...XX...........', '..XooX..........', '..XooX..........', '..XooX..........', '..XooXXX........', '..XooXooXXX.....', '..XooXooXooXX...', 'XXXooXooXooXoX..', 'XoXoooooooooooX.', 'XooXooooooooooX.', '.XooooooooooooX.', '..XoooooooooooX.', '..XooooooooooX..', '...XoooooooooX..', '...XooooooooX...', '...XXXXXXXXXX...'];
  let hand = null;
  function handURL() { if (hand) return hand; const c = document.createElement('canvas'); c.width = c.height = 16; const q = c.getContext('2d'); HAND.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') { q.fillStyle = k === 'X' ? '#100d16' : y > 13 || x > 12 ? '#d3cdc8' : '#fcf7ed'; q.fillRect(x, y, 1, 1); } })); return hand = c.toDataURL(); }

  // ---------- 자막 ----------
  function script() { // 자막 목록 [박, 글, 색]
    const out = [[0, R.h, '#fff']], yes = b => N.some(m => Math.abs(m.b - b) < .01);
    if (R.cap) R.cap.forEach(([b, t]) => out.push([b, t, yes(b) ? YEL : '#fff']));
    else N.forEach((n, i) => {
      const w = way(n), p = N[i - 1], amt = n.str === 's' ? '끝까지' : n.str === 'w' ? '살짝만' : ''; out.push([Math.max(n.b - 1.9, p ? p.b + .9 : 0), [n.str === 'one' || R.way || L.idx > 5 && n.dir < 0 ? w[2] : '', amt].filter(Boolean).join(' ') + (amt && /쪽/.test(w[2]) && (R.way || L.idx > 5 && n.dir < 0) ? '' : ' 당기고'), n.str === 's' ? RED : n.str === 'w' ? YEL : '#fff']);
      if ((R.slow || []).includes(i)) out.push([n.b - .5, '빈자리에 쏙 들어오면', '#fff']); out.push([n.b, '놓기!', YEL]);
    });
    return out.sort((a, b) => a[0] - b[0]);
  }
  let CAP = [], END = 10;
  function begin() { // 처음부터 다시 돌림
    N = notes(); E.startLevel({ ...L, tips: null, coach: false }); E.G.guide = false; E.G.t0 = vt - E.G.lat - .02; F = { x: cv.clientWidth * .7, y: cv.clientHeight * .7, down: false, up: -9, tap: -9, n: null }; tick = 0; rate = 1; shown = '';
    CAP = script(); END = N[N.length - 1].b + 2.2;
    $q('.rlane').innerHTML = Array.from({ length: Math.floor(END) }, (_, i) => `<i style="left:${(i + 1) / END * 100}%"></i>`).join('') + N.map(n => `<b class="${n.str === 's' ? 's' : n.kind === 'kid' ? 'k' : ''}" style="left:${n.b / END * 100}%"></b>`).join('') + '<u></u>';
  }
  function frame(now) {
    if (!document.getElementById('tip').classList.contains('on')) { raf = 0; return; }
    raf = requestAnimationFrame(frame); const d = Math.min(.05, (now - last) / 1000); last = now; step(d); }
  function step(d) {
    const s = N.find((n, i) => (R.slow || []).includes(i) && vb() > n.b - .55 && vb() < n.b + .1), to = s ? .3 : 1; rate += (to - rate) * Math.min(1, d * 14); vt += d * rate;
    const b = vb(); if (b > END) begin(); drive(vb()); E.TM.length = 0; const f = cb; cb = null; f && f(vt * 1000);
    if (Math.floor(b) > tick) { tick = Math.floor(b); if (loud() && rate > .6) AU.noise2(AU.now(), .045, .03, 5200); } // 조용한 박자 소리
    // 자막·손가락·박자 줄
    const c = CAP.filter(q => q[0] <= b).pop() || CAP[0], el = $q('.rcap'), key = c[0] + c[1]; if (key !== shown) { shown = key; el.textContent = c[1]; el.style.color = c[2]; el.style.fontSize = ''; const o = el.scrollWidth / el.clientWidth; if (o > 1) el.style.fontSize = Math.floor(parseFloat(getComputedStyle(el).fontSize) / o * .96) + 'px'; /* 긴 글은 한 줄에 들어가게 줄임 */ el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
    const h = $q('.rhand'), press = F.down || vt - F.tap < .14; h.style.transform = `translate(${Math.round(F.x - 12)}px, ${Math.round(F.y - (press ? 0 : 9))}px)`; h.classList.toggle('press', press); h.classList.toggle('let', !F.down && vt - Math.max(F.up, F.tap) < .3);
    $q('.rlane u').style.left = Math.min(100, b / END * 100) + '%';
  }
  const vb = () => E.beatNow();

  // ---------- 열기 ----------
  async function open(level, k) {
    L = level; R = (REELS[L.id] || [])[k]; const box = $q('.rscr'), post = $q('.post'); if (!R) return post.classList.add('noreel');
    $q('.rhand').src = handURL(); mark(); $q('.rcap').textContent = R.h; const mine = R, ok = await boot(); if (R !== mine) return; post.classList.toggle('noreel', !ok); if (!ok) return;
    E.size(box.clientWidth, box.clientHeight); await E.preload([E.pxName(L.stage.bg).replace('px_', 'pg_'), L.stage.anchor, L.stage.light, L.stage.heavy, 'D3_baby1', 'D3_baby2', 'D3_baby3'].filter(Boolean)); if (R !== mine) return;
    begin(); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function fit() { if (E && raf) { const b = $q('.rscr'); E.size(b.clientWidth, b.clientHeight); begin(); } }
  function mark() { const m = localStorage.getItem('sp-reel-mute') === '1', b = $q('.rsnd'); b.innerHTML = icon(m ? 'mute' : 'sound'); b.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기'); }
  function mute() { localStorage.setItem('sp-reel-mute', localStorage.getItem('sp-reel-mute') === '1' ? '0' : '1'); mark(); }
  addEventListener('resize', () => setTimeout(fit, 60));
  return { open, boot, mute, REELS, step, get on() { return !!raf; }, get E() { return E; }, get beat() { return E ? vb() : 0; }, get rate() { return rate; }, stop() { cancelAnimationFrame(raf); raf = 0; } };
})();
