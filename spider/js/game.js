// 게임 화면: 가로줄 하나, 가운데 작은 거미. 잎은 오른쪽→왼쪽으로 날아오고 거미가 튀어 올라 들이받아 쳐냄, 물방울은 위에서, 물건은 위·아래에서
'use strict';
const IMG = {};
function img(n) { if (!IMG[n]) { const i = new Image(); i.src = 'art/' + n + '.webp'; IMG[n] = i; } return IMG[n]; }
// 그림을 받아 둠. 앞서 못 받은 그림은 다시 받아 보고, 그래도 안 오면 기다리지 않고 넘어감(그림 하나 때문에 다음 레벨이 안 열리면 안 됨)
function preload(names) { return Promise.race([new Promise(r => setTimeout(r, 4000)), Promise.all(names.map(n => new Promise(res => {
  const i = img(n); if (i.complete && i.naturalWidth) return res();
  i.addEventListener('load', res, { once: true }); i.addEventListener('error', res, { once: true }); if (i.complete) i.src = i.src;
})))]); }

const cv = document.getElementById('cv'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const GEO = {}, GEOH = {};
// 6장 '세로 줄'(ROT): 놀이판만 90도 돌려 그림. 돌린 판 안에서는 W·H가 서로 바뀐 것처럼 계산
// 돌린 판의 점 (x, y) → 화면 (y, H - x)
let ROT = false;
// 시즌 2 '세 갈래 줄'(TRI): 가운데에서 세 가닥이 만나는 Y자 줄. 물건이 오는 방향 TAX[k](위·왼쪽 아래·오른쪽 아래)
// 거미 자리는 phys.js의 B(가운데에서 떨어진 만큼). 치는 축은 당긴 쪽과 가장 가까운 축을 고름
let TRI = false;
const TAX3 = [{ x: 0, y: -1 }, { x: -Math.cos(Math.PI / 6), y: Math.sin(Math.PI / 6) }, { x: Math.cos(Math.PI / 6), y: Math.sin(Math.PI / 6) }];
const TAX4 = [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }]; // 십자 줄(전작 상하좌우): 위·아래·왼쪽·오른쪽
let TAX = TAX3;
function triPull(dx, dy) { let k = 0, best = -1e9; TAX.forEach((u, i) => { const d = -(dx * u.x + dy * u.y); if (d > best) { best = d; k = i; } }); return [k, Math.max(0, best)]; }
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  geo(GEOH, W, H, false);
  geo(GEO, ROT ? H : W, ROT ? W : H, ROT);
}
function geo(GEO, W, H, rot) {
  const port = H > W;
  GEO.cx = W / 2; GEO.cy = H * (port ? 0.53 : 0.54);
  GEO.R = Math.min(H * (rot ? 0.27 : 0.2), W * (rot ? 0.3 : TRI && TAX === TAX4 ? 0.38 : 0.45), 190); // 십자 줄은 옆에서 치는 과녁이 화면 안에 다 들어오게
  GEO.Aw = GEO.R * 0.45; GEO.As = GEO.R * 0.85;
  GEO.half = GEO.R * 0.24;
  const span = Math.min(W * 0.47, 560), clear = rot ? Math.max(W / 2 - 116, W * .26) : 1e9; // 옆으로 누운 판: 아래 기둥은 타이밍 막대 위에, 위 기둥은 좁은 화면에서만 글자 아래에
  GEO.xL = GEO.cx - Math.min(span, clear); GEO.xR = GEO.cx + (H > W * 1.2 ? span : Math.min(span, clear));
  GEO.speed = (W - GEO.cx + 70) / 3.6;
  GEO.PM = Math.min(210, GEO.R * 1.1);
  GEO.leaf = Math.max(34, GEO.R * 0.3);
}
addEventListener('resize', () => { resize(); if (UI.still) UI.still = 1; }); resize();

// 판정 폭: 정해진 초가 아니라 한 박 길이에 대한 비율(사용자: 느린 레벨은 넓게, 빠른 레벨은 좁게). 연습(느린 재생)도 그만큼 넓어짐
// perf·good = CRUSH·BRUSH, dropP·dropG = 물 털기, early = 이만큼 앞서 놓으면 MISS '빠름', stay = 가만히 있기
const JW = { perf: .12, good: .25, dropP: .18, dropG: .38, early: .5, stay: .35 };
// 빠른 배속에서는 한 박이 너무 짧아 사람이 맞출 수 없게 되므로, 폭이 이 초(CRUSH .045, BRUSH .09)보다 좁아지지 않게 함
const JW0 = { ...JW };
function jwSet(spd) { Object.assign(JW, JW0); if (spd <= 1) return; const f = (k, s, m) => { JW[k] = Math.min(m, Math.max(JW0[k], s / G.spb)); }; f('perf', .045, .28); f('good', .09, .45); f('dropP', .07, .4); f('dropG', .14, .7); JW.early = Math.max(JW.early, JW.good + .15); }
const jw = k => JW[k] * G.spb; // 지금 노래 빠르기에서 몇 초인지
const BRUSH = 0.85; // BRUSH 하나가 정확도에 더하는 몫(CRUSH = 1, MISS = 0, 사용자가 정함)
const SOFT = 0.7; // 방향·박자는 맞고 세기만 틀렸을 때(BRUSH로 셈, G.soft = 그 수)
const accSum = () => G.perf + G.good * BRUSH - G.soft * (BRUSH - SOFT);
const G = { on: false };
const HARD = .66; // 막대의 이만큼을 넘겨 당기면 힘껏(그 아래는 전부 살살). 화면이 크면 약 138px
const S = { get d() { return B.y; }, pose: 'stand', poseT: 0 };
const PT = [], POPS = [], TM = [];
let SHAKE = 0, ZOOM = 0, FR = 1;

// 소리 시계는 몇 ms씩 뭉쳐서 넘어감 → 화면 시계로 이어 붙여 물건이 매끄럽게 움직이게(크게 벌어지면 바로 맞춤)
const CLK = { o: null };
function clock() { const p = performance.now() / 1000, d = AU.now() - p; if (CLK.o === null || Math.abs(d - CLK.o) > .03) CLK.o = d; else CLK.o += (d - CLK.o) * .04; return p + CLK.o; }
// 소리가 귀에 닿기까지 늦는 만큼(기기) + 박자 맞추기로 잰 만큼(사람)
function outLat() { return AU.ctx && (AU.ctx.outputLatency || AU.ctx.baseLatency) || 0.02; }
function latNow() { return outLat() + (+(localStorage.getItem('sp-sync') || 0)) / 1000; }
function beatNow() { return (clock() - G.t0 - G.lat) / G.spb; }
function ampOf(str) { return str === 's' ? GEO.As : str === 'one' ? GEO.R * 0.72 : GEO.Aw; }

function startLevel(L, opt = {}) {
  const ch = buildChart(L);
  const rate = opt.spd || 1; // 배속. 1보다 느리면 연습
  Object.assign(G, {
    on: true, L, st: L.stage, notes: ch.notes, total: ch.total, spd: rate, L0bpm: L.bpm, practice: rate < 1,
    bpm: L.bpm * rate, perf: 0, good: 0, soft: 0, miss: 0, combo: 0, brk: 0, maxCombo: 0, hp: 100, ended: false, paused: false,
    rescued: [], got: [], reel: null, guide: L.st === 1 || L.id === '2-1' || L.id === '2-2', babies: [], strOn: L.idx >= LEVELS.findIndex(x => x.id === '2-2'), upOnly: L.st === 1, tipDone: {},
  });
  G.spb = 60 / G.bpm; jwSet(rate);
  ROT = !!L.stage.rot && !L.turn; G.turnB = turnBeat(L); G.turnK = 1; G.turnJ = -1; G.turnHit = 0; TRI = !!L.stage.tri; TAX = L.stage.tri === 4 ? TAX4 : TAX3; S.ax = 0; resize();
  G.lat = latNow();
  Object.assign(S, { pose: 'stand', held: false, charge: 0, charged: false, lastT: 0, lv: 0, dizT: 0 }); physReset(); rigReset();
  PT.length = 0; POPS.length = 0; IMP.length = 0; TM.length = 0; WATER.beads.length = 0; WATER.wet = 0; WATER.rain.length = 0; G.coach = G.coachN = G.lead = G.tipq = null; G.rate = G.rr = 1; P.kb = 0;
  AU.ensure(); AU.music.gain.value = 0.75; SONG.hold = false;
  G.t0 = AU.now() + (opt.lead || 0.5) + 4 * G.spb; // 4박 카운트인
  const qs = f => G.notes.filter(f).map(n => n.q); SONG.start({ bpm: G.bpm, L, pair: new Set(qs(n => n.tw === 1)), hits: new Set(qs(n => n.kind !== 'stay')), drops: qs(n => n.kind === 'drop') }, G.t0);
  UI.hud(true); UI.hudUpdate();
  G.enter = opt.enter && !GO.calm() ? { t: opt.enter === 1 ? .12 : 0, y: -1e4, v: 0, hit: 0 } : null;
  const id = ++RUN; requestAnimationFrame(() => loop(id));
}

function endLevel(fail) {
  if (G.ended) return; G.ended = true; const none = !fail && !(G.perf + G.good); if (none) fail = true; // 하나도 못 쳤으면 기뻐하지 않고 기록도 안 남김
  SONG.stop();
  const N = G.notes.filter(n => n.state !== 3).length; // 3 = 첫 번째를 놓쳐서 사라진 두 번째
  const acc = Math.round((accSum() / N) * 1000) / 10;
  const done = () => { if (!G.on || G.dieDone) return; G.dieDone = 1; G.on = false; UI.hud(false); UI.result({ L: G.L, acc, fail, perf: G.perf, good: G.good, miss: G.miss, maxCombo: G.maxCombo, rescued: G.rescued, kids: [G.babies.length, G.notes.filter(n => n.kind === 'kid').length], got: G.got, practice: G.practice, spd: G.spd, hp: G.hp }); };
  G.dieDone = 0; G.done = done; P.id = null; S.held = false; S.charge = 0; S.charged = false;
  if (none) return done();
  if (!fail) { TM.length = 0; UI.hud(false); winStart(); return; } // 해냄: 실을 뽑으며 내려간 다음에 결과창(phys.js winStep)
  // 쓰러짐: 줄이 끊어지고 거미가 떨어진 다음에 결과창(phys.js deadStep)
  P.id = null; S.held = false; S.charge = 0; S.charged = false; S.pose = 'curl'; S.poseT = performance.now() + 9e5; TM.length = 0; UI.hud(false); deadStart(); AU.kick(AU.now(), .8);
}

// 쓰러질 때 소리와 조각들(phys.js가 부름)
function deadFx(x, y, tx, ty, last) {
  const t = AU.now(); AU.noise2(t, last ? .5 : .36, last ? .22 : .13, 2600); AU.pluck(last ? 45 : 57, t, last ? .7 : .5, AU.sfx, .9); AU.pluck(last ? 38 : 50, t + .02, .4, AU.sfx, .2); if (last) AU.kick(t, 1);
  if (last) for (let i = 0; i < 5; i++) AU.pluck(67 - i * 4, t + .12 + i * .09, .16 - i * .02, AU.sfx, .4); // 떨어지는 소리
  CAM.vx += tx * (last ? 500 : 380); CAM.vy += ty * (last ? 500 : 380); S.pose = last ? 'curl' : 'swing';
  for (let k = 0; k < (last ? 26 : 16); k++) { const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 8; PT.push({ x, y, vx: Math.cos(a) * v + tx * 3, vy: Math.sin(a) * v + ty * 3, life: 1, kind: 'dust', col: '#fcf7ed' }); }
  if (navigator.vibrate) try { navigator.vibrate(last ? 60 : 25); } catch (e) {}
}
// 기뻐할 때 소리와 하트(phys.js가 부름): 1 들썩, 2 실 붙이기, 3 줄에서 내려섬, 4·5 멈칫, 6 멈춰서 웃기, 8 마저 내려감
function winFx(n) {
  const t = AU.now(), k = G.st.key + 12, c = [0, G.st.minor ? 3 : 4, 7, 12], { cx, cy, R } = GEO, x = PHY.win.fly ? PHY.win.x : cx + B.x, y = PHY.win.fly ? PHY.win.y : cy + B.y;
  if (n === 1) AU.pluck(k, t, .45, AU.sfx, .6); else if (n === 2) AU.pluck(k - 12, t, .3, AU.sfx, .2);
  else if (n === 4 || n === 5) AU.pluck(k + c[n - 3], t, .45, AU.sfx, .6); else if (n === 6) c.forEach((q, i) => AU.pluck(k + q, t + i * .06, .42, AU.sfx, .6));
  if (n === 3 || n === 4 || n === 5 || n === 8) AU.noise2(t + (n === 4 || n === 5 ? .24 : 0), .05, .22, 2300); // 실이 풀리는 스르륵
  const gv = grav(), m = { 1: 2, 4: 1, 5: 1, 6: 5 }[n] || 0; for (let i = 0; i < m; i++) { const a = (Math.random() - .5) * 2.2, v = 3 + Math.random() * 4; PT.push({ x, y, vx: -gv[0] * v * Math.cos(a) - gv[1] * v * Math.sin(a), vy: -gv[1] * v * Math.cos(a) + gv[0] * v * Math.sin(a), life: 1.5, kind: 'heart', col: i % 3 === 2 ? '#f0c45c' : '#c23039' }); }
}
// 내려오는 거미: 동작마다 한 장씩 그린 도트(redraw2026/winspider/draw.py → art/win_spider.webp). [첫 칸, 장수, 기운 모습 수], 한 장 128칸, 한 줄 20장
const WS = { joy: [0, 4, 1], dab: [4, 3, 1], over: [7, 5, 1], reel: [12, 8, 7], stop: [68, 4, 7], turn: [96, 12, 7], idle: [180, 4, 7], wave: [208, 7, 7], bye: [257, 9, 7] };
function winFrame(D) { // 지금 어느 동작의 몇 번째 장인지
  const n = (t, d) => Math.floor(Math.max(0, t) / d);
  if (!D.fly) return D.n < 2 ? ['joy', n(D.t, .075)] : ['dab', Math.min(2, [0, 1, 1, 2][n(D.t - WINS.dab, .04)] ?? 2)];
  const f = D.t - D.t0; if (f < WINS.over) return ['over', Math.min(4, n(f, WINS.over / 5))];
  if (D.hold > 0) { const last = D.k === WINS.stop.length, e = WINS.rest[D.k - 1] - D.hold; // e = 멈춘 지 몇 초
    if (e < .16) return ['stop', Math.min(3, n(e, .04))]; if (D.k === 1) return ['turn', Math.min(11, n(e - .16, .0325))];
    return last ? D.hold < .08 ? ['bye', 0] : ['wave', n(e - .16, .07)] : ['idle', n(e - .16, .08)]; }
  return D.k === WINS.stop.length ? ['bye', 1 + n(f, .05) % 8] : ['reel', n(f, .05)];
}
function drawWinSpider() {
  const D = PHY.win, { cx, cy, R } = GEO, gv = grav(), i = img('win_spider'), x0 = cx + B.x, y0 = cy + B.y; if (!i.naturalWidth) return;
  const [name, k] = winFrame(D), [s, len, tilts] = WS[name], ti = tilts > 1 ? Math.max(0, Math.min(6, Math.round(D.rot * 180 / Math.PI / 8) + 3)) : 0, q = s + ti * len + k % len;
  const z = D.fly ? 1 + 1.05 * Math.min(1, Math.max(0, (D.x - cx) * gv[0] + (D.y - cy) * gv[1]) / (D.room * WINS.stop[WINS.stop.length - 1])) : 1, u = R * .0054 * z, slip = D.fly ? Math.min(1, (D.t - D.t0) / WINS.over) : 0;
  const px = D.fly ? D.x : x0, py = D.fly ? D.y : y0, off = -16 + 36 * slip * slip * (3 - 2 * slip); // off = 매달린 자리에서 몸 가운데까지(줄 위 → 줄 아래)
  glow(px + gv[0] * off * u, py + gv[1] * off * u, R * .52 * z, '#ede7e6', .5);
  if (D.fly) { pxLine(x0, y0, px, py, 3, '#100d16'); pxLine(x0, y0, px, py, 1, '#f6eef6'); }
  g.translate(px, py); if (ROT) g.rotate(-turnA()); g.drawImage(i, q % 20 * 128, Math.floor(q / 20) * 128, 128, 128, -64 * u, (off - 62) * u, 128 * u, 128 * u);
}
const HEART = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];
function drawHeart(x, y, col) { // 작은 도트 하트(먹색 테)
  const u = pxU(); g.save(); g.translate(Math.round(x / u) * u, Math.round(y / u) * u); if (ROT) g.rotate(-turnA());
  for (const [c, o] of [['#100d16', 1], [col, 0]]) { g.fillStyle = c; HEART.forEach((r, j) => { for (let i = 0; i < 9; i++) if (r[i] === '#') g.fillRect((i - 4.5 - o) * u, (j - 4 - o) * u, u * (1 + 2 * o), u * (1 + 2 * o)); }); } g.restore();
}
function drawWin() { const D = PHY.win; if (D.end && D.t > D.end + .05 || D.t > 8) G.done(); }
function deadTick() { AU.noise2(AU.now(), .07 + Math.random() * .08, .03, 3500 + Math.random() * 2500); }
function deadBit(x, y) { PT.push({ x, y, vx: (Math.random() - .5) * 2, vy: -Math.random(), life: .8, kind: 'dust', col: '#d6d0d1' }); }
function drawDead() { if (PHY.dead.t - (PHY.dead.end ?? 9) > .75) G.done(); } // 거미가 떨어진 뒤 결과창. 배경과 찢어진 거미줄은 결과창 뒤에 그대로 남아 흔들림

// ---------- 판정 ----------
const JN = { p: 'CRUSH', g: 'BRUSH', m: 'MISS' }; // 판정 이름(사용자: 영어로). BRUSH = 스침
const falls = n => n.kind === 'rescue' || n.kind === 'band' || n.kind === 'any';
function judge(n, ok, dt, why, soft) { // soft: 맞혔지만 세기가 틀림(그 이유)
  if (G.lead && n === G.lead.n) leadDone(n, ok);
  if (n === G.coachN) { G.coachN = null; wake(1); SONG.letGo(); } // 첫 물 털기를 스스로 제때 놓음: 붙잡아 둔 노래를 바로 이어 줌
  if (ok) TM.push({ dt, t: performance.now() }), TM.length > 14 && TM.shift();
  if (ok) {
    const p = !soft && Math.abs(dt) <= jw(n.kind === 'drop' ? 'dropP' : 'perf'); if (soft) G.soft++; n.state = 1; n.res = p ? 'p' : 'g';
    p ? G.perf++ : (G.good++, G.brk = 1); G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
    if (G.st.n >= 3) G.hp = Math.min(100, G.hp + (p ? 3 : 2));
    pop(p ? JN.p : JN.g, p ? '#ffd84a' : '#e85c58', p ? '' : soft ? soft : dt < 0 ? '빠름' : '늦음');
  } else {
    if (n.tw === 1) n.mate.state = 3; // 첫 번을 놓치면 두 번째는 안 옴(벌은 한 번만)
    n.state = 2; G.miss++; G.combo = G.brk = 0; if (n.kind === 'kid') AU.pluck(SONG.tone(beatNow(), 0, 52), AU.now(), .2, AU.sfx, .5); else if (!falls(n)) bump(n);
    if (G.st.n >= 3 && !G.practice) G.hp -= (n.kind === 'drop' ? 18 : 12) * Math.min(1, 34 / G.notes.length); // 칠 게 많은 레벨일수록 한 번 놓친 벌은 작게
    pop(JN.m, '#cacfca', why);
    if (G.hp <= 0) { G.hp = 0; endLevel(true); }
  }
  UI.hudUpdate();
}
function pop(t, c, sub) { POPS.push({ t, c, sub, a: 0 }); if (POPS.length > 3) POPS.shift(); }
function bump(n) {
  S.pose = 'curl'; S.poseT = performance.now() + 450; CAM.vy += 260; AU.bump();
  if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
  if (n && n.kind === 'stay') n.burst = performance.now();
}

function actionable(n) { return n.kind !== 'stay' && n.kind !== 'kid'; } // 튕겨서 치는 것
function winOf(n) { return jw(n.kind === 'drop' ? 'dropG' : 'good'); } // 물 털기는 흔들다 놓는 거라 넉넉하게
function trOf(n) { return n.b; } // 손 떼는 순간 = 정박(귀에 들리는 박자). 거미가 닿는 건 줄이 되튀는 0.08초쯤 뒤
const IMP = [];

// 놓기: 지금 거미가 있는 자리에서 줄의 힘으로 날아감. (ux, uy) = 날아갈 쪽(안 주면 치는 축 방향)
function release(dir, str, kb, ux, uy) {
  const b = beatNow(), t = AU.now(), R = GEO.R, sup = str === 'super';
  const nx = G.notes.find(n => n.state === 0 && n.b > b - 1 && n.kind !== 'kid');
  AU.pluck(SONG.playerNote(nx ? nx.b : b, str !== 'w'), t, str === 'w' ? 0.42 : 0.55, AU.sfx, str === 'w' ? 0.45 : 0.7);
  if (ux === undefined) { const a = TRI ? TAX[S.ax] : { x: 0, y: -dir }; ux = a.x; uy = a.y; }
  const pl = Math.hypot(B.x, B.y);
  launch(ux, uy, sup ? R * 1.45 : str === 's' ? Math.max(R * 0.98, pl * 1.3) : str === 'one' ? Math.max(R * 0.72, Math.min(R * 1.05, pl * 1.3)) : Math.max(R * 0.5, Math.min(R * 0.7, pl * 1.3)));
  S.pose = 'swing'; S.swT = performance.now();
  if (sup) superFx(ux, uy);
  if (sup) str = 's';
  // 가까운 물건 찾기
  let n = null, bdt = 1e9;
  for (const m of G.notes) {
    if (m.state || !actionable(m)) continue;
    const dt = (b - trOf(m)) * G.spb;
    if (Math.abs(dt) <= winOf(m) && Math.abs(dt) < Math.abs(bdt)) { n = m; bdt = dt; }
  }
  if (n) {
    if (n.kind === 'drop') { if (!sup) return judge(n, false, bdt, '흔들어서 털기'); waterBurst(n, ux, uy); return judge(n, true, bdt); }
    const okDir = (n.dir || 1) === dir && (!TRI || (n.ax || 0) === S.ax), okStr = n.kind === 'any' || n.tw === 2 || n.str === str || !G.strOn; // 딱딱의 두 번째는 세기를 안 봄(사용자 요청)
    judge(n, okDir, bdt, '반대쪽이에요', okStr ? '' : n.str === 's' ? '더 세게' : '너무 셌어요'); // 세기만 틀리면 놓침이 아니라 SOFT만큼(사용자 요청)
    if (n.tw && okDir) SND.drum('clap', AU.now(), n.tw === 2 ? .7 : .55); // 딱딱: 손을 떼는 순간 손뼉(부딪힌 뒤에 내면 노래 손뼉과 겹쳐 지저분함)
    // 물건은 이제부터 물리로 움직임: 제대로 = 만나서 튕김, 반대쪽 = 그대로 떨어져 거미와 부딪힘
    const bd = addBody(n, itemAt(n, b), { st: okDir ? 'meet' : 'free' });
    if (!okStr && n.str === 's') bd.m = .8; // 살살 쳤어도 밀려나긴 하게(제 무게 1.5면 거미만 튕김)
    if (n.tw === 2 && okDir && n.str === 's' && str === 'w') bd.m = MASS.one; // 실이 풀린 뒤라 살살 쳐도 시원하게 날아감
    if (bd.st !== 'free') meetBody(bd, ux, uy);
    return;
  }
  // 맞힐 게 없는데 튕김: 곧 올 물건이 있으면 그걸 놓친 걸로, 아니면 아무 일 없음(헛손질 벌칙 없음, 사용자 요청)
  const soon = G.notes.find(n => !n.state && actionable(n) && n.kind !== 'drop' && trOf(n) - b > JW.good && trOf(n) - b < JW.early);
  if (sup) { const d = G.notes.find(n => !n.state && n.kind === 'drop'); if (d && trOf(d) - b > 0 && trOf(d) - b < 4.3) return pop('아직!', '#c9cbd0', '고리가 딱 겹칠 때 손을 떼요'); }
  if (soon) { judge(soon, false, 0, '빠름'); if (falls(soon)) addBody(soon, itemAt(soon, b)); return; }
  for (const n of G.notes) if (!n.state && n.kind === 'stay' && Math.abs(b - trOf(n)) <= JW.stay) return judge(n, false, 0, '가만히 있기');
}
// 가득 흔들어 놓았을 때: 던진 쪽으로 화면이 쏠리고 번쩍
function superFx(ux, uy) {
  const t = AU.now(), now = performance.now(); PHY.stop = .03; CAM.vx += ux * 700; CAM.vy += uy * 700; ZOOM = 0.04; WATER.flash = now;
  const db = Math.round(beatNow()); AU.pluck(SONG.tone(db, 0, 38), t, 0.6, AU.sfx, 0.3); AU.pluck(SONG.tone(db, 1, 86), t, 0.14, AU.sfx, 0.9); AU.kick(t, 0.9); AU.noise2(t, 0.35, 0.22, 900);
  for (let k = 0; k < 26; k++) { const a = Math.atan2(uy, ux) + (Math.random() - .5) * 1.1, v = 10 + Math.random() * 22; PT.push({ x: GEO.cx + B.x, y: GEO.cy + B.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .8, kind: 'dust' }); }
  if (navigator.vibrate) try { navigator.vibrate([30, 20, 60]); } catch (e) {}
}
// 물건과 부딪힌 순간(phys.js가 부름)
function onHit(b, good, x, y, nx, ny) {
  const now = performance.now(), n = b.n, heavy = b.m > 1, res = n.kind === 'rescue';
  PHY.hitT = now; PHY.hitA = Math.atan2(ny, nx); PHY.hitBig = heavy; if (good && n.res === 'p') S.dizT = now + 850; // 제대로 박았으면 잠깐 어지러움
  const dust = (c, v0) => { for (let k = 0; k < c; k++) { const a = Math.atan2(ny, nx) + (Math.random() - .5) * 2.2, v = v0 * (.4 + Math.random()); PT.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .9, kind: 'dust', col: heavy ? '#c1b0b0' : '#e9e2d2' }); } };
  if (good) {
    if (heavy) PHY.stop = .035; const p = heavy ? 460 : 220; CAM.vx += nx * p; CAM.vy += ny * p; if (heavy) ZOOM = Math.max(ZOOM, .018);
    AU.bump(); AU.noise2(AU.now(), heavy ? .32 : .2, .07, heavy ? 900 : 2200); if (heavy) AU.kick(AU.now(), 0.85);
    if (navigator.vibrate) try { navigator.vibrate(heavy ? 35 : 15); } catch (e) {}
    if (n.tw === 1) { n.mate.from = { b: beatNow(), x: b.x, y: b.y, rot: b.rot }; b.t = 99; for (let k = 0; k < 14; k++) { const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 7; PT.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: .8, kind: 'dust', col: '#fcf6ec' }); } } // 감긴 실이 풀려 흩어짐
    else { G.got.push(b.item); if (res) G.rescued.push(b.item); }
    IMP.push({ x, y, t: now, big: heavy }); silkHit(b, x, y, nx, ny, heavy); dust(heavy ? 18 : 10, heavy ? 11 : 8);
  } else { bump(n); dust(6, 5); }
}

// ---------- 입력 ----------
// ---------- 입력: 전작(pluck!) 잡기·흔들기·놓기 그대로 옮김 ----------
// 흔들기 = 방향이 바뀔 때마다(14px 넘게 움직인 뒤) 'rev'. 두 번째 rev부터 그 사이 시간(최대 0.3초)을 박자로 나눠 charge에 더함 → 1이 되면 가득(띵)
// 가득 찬 채로 놓으면 SUPER(1.35배) 튕김. 방향 = 놓을 때 당겨 있던 반대쪽, 거의 안 당겨져 있으면 손이 가던 쪽
const P = { id: null, sx: 0, sy: 0, lx: 0, ly: 0, vX: 0, vY: 0, gx: 0, gy: 0, trX: 0, trY: 0, rev: 0, lastRevT: 0, pull: 0 };
const toBoard = (x, y) => ROT ? [-y, x] : [x, y]; // 화면에서 움직인 만큼 → 놀이판에서 움직인 만큼
cv.addEventListener('pointerdown', e => {
  AU.unlock();
  if (G.on && PHY.win && PHY.win.t > .25) return void G.done();
  if (G.on && PHY.dead && PHY.dead.t > 1) return void G.done(); // 눌러서 바로 결과로
  if (!G.on || (G.paused && !guiding()) || G.ended) return;
  const got = (e.isPrimary !== false || P.id !== null) && catchKid(); // 이미 줄을 잡고 있어도 다른 손가락으로 받을 수 있음
  if (P.id !== null) return;
  P.kb = 0;
  Object.assign(P, { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, vX: 0, vY: 0, gx: 0, gy: 0, trX: 0, trY: 0, rev: 0, lastRevT: performance.now(), pull: 0 });
  S.charge = 0; S.charged = false; S.en = 0; S.held = true; S.soft = !!got; if (!got) S.pose = 'stand'; S.lv = 0; B.tx = B.ty = 0; // soft: 꼬마를 받느라 누른 손. 끌기 전까지는 줄을 붙들지 않아야 푹 눌렸다 튀어 오름
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== P.id) return;
  const [dx, dy] = toBoard(e.clientX - P.sx, e.clientY - P.sy), [mx, my] = toBoard(e.clientX - P.lx, e.clientY - P.ly); P.lx = e.clientX; P.ly = e.clientY;
  // 거미는 손을 따라 어느 쪽으로든 그대로 움직임. 멀리 당길수록 줄이 버텨서 덜 따라옴
  const R = GEO.R, r = Math.hypot(dx, dy), f = r < R * .7 ? r : R * .7 + R * .3 * (1 - Math.exp(-(r - R * .7) / (R * .3))), k = r ? f / r : 0;
  B.tx = dx * k; B.ty = dy * k; if (r > R * .1) S.soft = false;
  if (TRI) { const [a, d] = triPull(dx, dy); if (d > 8) S.ax = a; P.pull = d; } else P.pull = dy;
  P.vX = P.vX * .5 + mx * .5; P.vY = P.vY * .5 + my * .5;
  // 흔들기: 가로든 세로든 방향이 바뀔 때마다(전작과 같음)
  const sx = Math.sign(mx), sy = Math.sign(my); P.trX += Math.abs(mx); P.trY += Math.abs(my);
  if (sx && sx !== P.gx) { if (P.gx && P.trX > 14) onRev(); P.gx = sx; P.trX = 0; }
  if (sy && sy !== P.gy) { if (P.gy && P.trY > 14) onRev(); P.gy = sy; P.trY = 0; }
  // 살살/힘껏 경계를 넘는 순간 줄 색이 바뀜. 당기는 동안엔 소리를 내지 않음(소리는 놓을 때만)
  const pn = Math.abs(P.pull) / GEO.PM, lv = pn < .07 ? 0 : !G.strOn ? 1 : pn >= HARD ? 2 : 1;
  S.lv = lv;
});
const wetNow = () => !!G.coach || G.notes.some(n => n.kind === 'drop' && !n.state && Math.abs(beatNow() - trOf(n)) < 4.4); // 물 털 때인지
// 꼬마 받기(전작 '오브 클릭'): 떨어지는 꼬마가 내 거미에 닿는 박에 화면을 누름. 맞는 때가 아니면 아무 일도 없음(벌 없음)
// 꼬마 받기(사용자: "장애물은 거미줄로 튕겨냈으니, 꼬마는 거미줄로 끌어당기듯", "디즈니 12법칙으로 더 찰지게", "카멜레온 혀로 챱 먹이 먹는 찰짐"). 거미가 위로 뛰어오르지 않음
// ph 0 실 쏘기 → ph 1 끈적한 끝이 챱 붙어 꼬마가 눌렸다가, 실이 고무처럼 늘어나며 팽팽해짐(거미는 웅크려 뒤로 버팀) → 마지막 WHIP초에 확 낚아챔(점점 빠르게, 길게 늘어남) → ph 2 철퍼덕 납작(다리는 늦게 따라 떨어짐) → 곁을 돌아 줄에 매달려 크게 대롱
const gripped = () => S.held && !S.soft;
const SHOT = .034, WHIP = .07, STICK = .085, SWING = .22; // 실이 닿기까지, 낚아채는 시간, 납작 붙어 있는 시간, 곁을 돌아 매달리기까지(초). 도착은 누르고 16분음표 뒤(f.up)라 노래와 맞음
function reelOf() { const f = G.reel, n = G.nextFall; if (!f) { const d = n && n.kind === 'kid' && !n.state && !G.ended ? n.b - beatNow() : 9; return d > -.15 && d < .6 ? .55 * Math.min(1, (.6 - d) / .4) : 0; } /* 받기 직전부터 웅크려 꼬마를 겨눔 */ return f.ph === 0 ? .1 : f.ph !== 1 ? 0 : f.wh ? 1.25 : .35 + .75 * f.ten; } // 거미가 실을 당기며 버티는 정도
function reelPull(dt) { const f = G.reel, z = f && f.ph === 1 && !gripped() ? GEO.R * (f.wh ? .13 : .07 * f.ten) : 0, c = B.pull || 0; B.pull = c + (z - c) * (1 - Math.exp(-dt * (z > c ? 34 : 9))); } // 뒤로 버티는 만큼 줄이 내려감. 천천히 풀려서 위로 되튀지 않음(phys.js ballStep)
function kidFly(bb, dt) {
  const f = bb.fly, gv = grav(), R = GEO.R, sx = GEO.cx + B.x, sy = GEO.cy + B.y; f.a += dt;
  if (f.ph < 2) {
    const hx = sx - gv[0] * R * .25, hy = sy - gv[1] * R * .25; // 다 끌려온 자리: 거미 머리 위에 철퍼덕
    if (!f.ph) { const k = Math.min(1, f.a / SHOT); f.net = f.ten = 0; f.k = k; f.x = f.x0; f.y = f.y0; if (k === 1) { f.ph = 1; f.vib = 1; } return; }
    const w0 = f.up - WHIP, ten = f.ten = Math.min(1, (f.a - SHOT) / (w0 - SHOT)), p = f.k = Math.max(0, Math.min(1, (f.a - w0) / WHIP)), e = p ** 2.4, back = .1 * (1 - (1 - ten) ** 2); f.wh = p > 0;
    const sh = f.wh ? 0 : ten * ten * R * .014 * Math.sin(f.a * 170); // 버티느라 바르르
    f.net = Math.min(1, ten * 3); f.vib = f.wh ? 0 : 1 - ten * .75; f.sq = f.wh ? 1.16 + .22 * Math.sin(Math.PI * Math.min(1, p * .85)) : ten < .4 ? 1 - .26 * Math.sin(Math.PI * ten / .4) : 1 + .16 * (ten - .4) / .6; // 끝이 챱 붙는 순간 눌림
    if (f.wh) f.tr = [[f.x, f.y], ...(f.tr || [])].slice(0, 3);
    f.x = f.x0 + (hx - f.x0) * (e - back * (1 - e)) + gv[1] * sh; f.y = f.y0 + (hy - f.y0) * (e - back * (1 - e)) - gv[0] * sh;
    if (p === 1) {
      const now = performance.now(), c = Math.atan2(f.y - sy, f.x - sx), z = Math.atan2(bb.y - sy, bb.x - sx); Object.assign(f, { ph: 2, a: 0, k: 0, vib: 1, a0: c, r0: Math.hypot(f.x - sx, f.y - sy), turn: Math.atan2(Math.sin(z - c), Math.cos(z - c)) });
      PHY.hitT = now; PHY.hitA = Math.atan2(-gv[1], -gv[0]); PHY.hitBig = false; S.pose = 'wave'; S.poseT = now + 520; CAM.vx += gv[0] * 170; CAM.vy += gv[1] * 170; ZOOM = Math.max(ZOOM, .016);
      if (!gripped()) { B.vx += gv[0] * R * 2; B.vy += gv[1] * R * 2; }
      IMP.push({ x: f.x, y: f.y, t: now, big: false });
      for (let i = 0; i < 4; i++) { const a = (i / 3 - .5) * 2, v = 5; PT.push({ x: f.x - gv[1] * R * .3 * a - gv[0] * R * .16, y: f.y + gv[0] * R * .3 * a - gv[1] * R * .16, vx: -gv[0] * v * Math.cos(a) - gv[1] * v * Math.sin(a), vy: -gv[1] * v * Math.cos(a) + gv[0] * v * Math.sin(a), life: 1.1, kind: 'heart', col: i % 2 ? '#f0c45c' : '#c23039' }); }
    }
    return;
  }
  f.sq = 1 - .36 * Math.exp(-f.a * 11) * Math.cos(f.a * 30); f.vib = Math.exp(-f.a * 9); f.tr = null; // 납작 → 길쭉 → 제 모양으로 말랑하게
  const u = f.k = Math.max(0, Math.min(1, (f.a - STICK) / SWING)), e = 1 - (1 - u) ** 2 * (1 + u * .6), dx = bb.x - sx, dy = bb.y - sy, r = f.r0 + (Math.hypot(dx, dy) - f.r0) * e + R * .14 * Math.sin(Math.PI * u), z = Math.atan2(dy, dx), an = f.a0 + f.turn * e + Math.atan2(Math.sin(z - f.a0 - f.turn), Math.cos(z - f.a0 - f.turn)) * e; // 거미를 가운데 두고 돎
  f.x = sx + Math.cos(an) * r; f.y = sy + Math.sin(an) * r; f.net = 1 - u;
  if (u >= 1) { bb.fly = null; if (G.reel === f) G.reel = null; bb.om += 5 * (Math.sign((GEO.cx - bb.hx) * gv[1] - (GEO.cy - bb.hy) * gv[0]) || 1); /* 안쪽으로 대롱(바깥으로 차면 휴대폰에서 화면 밖으로 나감) */ const q = STR[bb.k], m = Math.max(1, Math.min(SN, Math.round(bb.s * (SN + 1)))); for (let i = -2; i <= 2; i++) if (q.uv[m + i] !== undefined && m + i > 0 && m + i <= SN) { const v = R * 5 * (1 - Math.abs(i) * .3); q.uv[m + i] += gv[0] * v; q.wv[m + i] += gv[1] * v; } AU.noise2(AU.now(), .07, .03, 1900); } // 매달린 자리의 줄도 출렁
}
function drawKidFly(bb, now) { // 실이 꼬마를 감싸 붙들고, 꼬마는 실을 잡은 채 다리를 뒤로 끌며 따라옴
  const f = bb.fly, R = GEO.R, gv = grav(), sx = GEO.cx + B.x, sy = GEO.cy + B.y, dx = f.x - sx, dy = f.y - sy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, z = 1 + (f.ph < 2 ? .42 : .42 * (1 - f.k)), u = kidU() * z, br = 8.5 * u; // 떨어질 때 크기에서 매달린 크기로
  const a = Math.atan2(-gv[0], gv[1]) + (f.ph === 2 ? f.turn * .22 * Math.sin(Math.PI * f.k) : 0), st = ((Math.round(a / (Math.PI / 24)) % 48) + 48) % 48, pose = f.ph === 1 && f.wh ? 'reel' : f.ph === 2 && f.a < STICK * 2 ? 'flop' : 'hang', eye = f.ph === 1 ? 2 : f.ph === 2 && f.a < .13 ? 1 : 0, sq = Math.round((f.sq || 1) * 25) / 25;
  const go = f.ph ? 1 : Math.min(1, f.a / SHOT), o = R * (f.ph === 1 ? .1 : .13), ox = sx + ux * o - gv[0] * R * .06, oy = sy + uy * o - gv[1] * R * .06, W1 = rgba(252, 246, 236, 1), W2 = rgba(236, 231, 230, .75), al = f.ph < 2 ? 1 : Math.max(0, 1 - f.k * .5);
  // 카멜레온 혀 같은 굵은 실 한 가닥: 뿌리와 끝은 굵고 가운데는 늘어난 만큼 가늚. 끝은 끈적한 덩이
  const N = 64, tx = ox + (f.x - ox) * go, ty = oy + (f.y - oy) * go, len = Math.hypot(tx - ox, ty - oy) / R, thin = Math.max(0, Math.min(1, len / .8)), pu = pxU(), ink = rgba(14, 11, 20, 1), blob = (x, y, r, c) => { const X = Math.round(x / pu), Y = Math.round(y / pu); const n = Math.ceil(r); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= r * r + .3) layDot(X + i, Y + j, 1, c); };
  const pt = t => { const wv = f.ph ? Math.sin(t * 7 + f.a * 95) * f.vib * R * (f.ph === 2 ? .06 : .03) * Math.sin(Math.PI * t) : Math.sin(t * 6) * R * .03 * Math.sin(Math.PI * t); return [ox + (tx - ox) * t - uy * wv, oy + (ty - oy) * t + ux * wv]; }, wd = t => (f.ph === 2 ? 1.1 - f.k * .5 : 1.3 - .4 * thin) + 1.1 * Math.abs(2 * t - 1) ** 3 * (f.ph === 2 ? 1 - f.k : 1);
  layBegin(); const each = (x, c) => { for (let i = 0; i <= N; i++) { const q = pt(i / N), q1 = pt(Math.min(1, (i + .5) / N)), r = wd(i / N) + x; blob(...q, r, c); blob(...q1, r, c); } if (!f.ph) blob(tx, ty, 3 + x, c); }; each(1, ink); each(0, W1);
  if (f.ph) for (const s of [-1, 1]) for (const c of [.35, .8]) { const [mx, my] = pt(1 - .16 * c), ex = f.x - uy * s * br * c - ux * br * .35, ey = f.y + ux * s * br * c - uy * br * .35; layLine(mx, my, ex, ey, 1, W1); } // 덩이에서 배로 들러붙은 가닥
  if (f.net > 0) { const h = br * .98 * (f.sq || 1), X = f.x - ux * h, Y = f.y - uy * h, spl = f.ph === 1 && !f.wh ? (1 - f.ten) ** .7 : 0; for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2 + .3, l = br * (.35 + 1.35 * spl) * f.net; layLine(X, Y, X + Math.cos(t) * l, Y + Math.sin(t) * l, 1, W1); if (spl > .25) blob(X + Math.cos(t) * l * 1.12, Y + Math.sin(t) * l * 1.12, 1, W1); } blob(X, Y, 2.6 * f.net + 1, ink); blob(X, Y, 2.6 * f.net, W1); } // 배에 챱 붙은 끈적한 덩이(꼬마 뒤에): 붙는 순간 사방으로 튐
  layEnd(al);
  const im = kidPx(pose, pose === 'reel' ? Math.floor(now / 30) % 8 : pose === 'flop' ? Math.min(7, Math.floor(f.a / STICK / 2 * 8)) : f.ph === 1 ? Math.floor(now / 45) % 8 : Math.floor(now / 90) % 8, 1, st, eye, sq), put = (x, y, al) => { g.globalAlpha = al; g.drawImage(im, x - 32 * u, y - 32 * u, 64 * u, 64 * u); };
  g.save(); g.imageSmoothingEnabled = false; if (f.tr) f.tr.forEach(([x, y], i) => put(x, y, [.34, .2, .1][i])); put(f.x, f.y, 1); g.restore(); // 낚아챌 땐 잔상
}
function catchKid() {
  const L = G.lead; let n, dt;
  if (L && L.n.kind === 'kid') { n = L.n; if (n.b - (G.paused ? G.pb : beatNow()) > JW.good) return pop('아직!', '#c9cbd0', '꼬마가 빈자리에 쏙 들어오면 눌러요'); if (L.fz) { L.fz = 0; holdOff(); } snapTo(n.b); dt = 0; }
  else { if (G.paused) return; const b = beatNow(); n = G.notes.find(n => n.kind === 'kid' && !n.state && Math.abs(b - n.b) * G.spb <= winOf(n)); if (!n) return; dt = (b - n.b) * G.spb; }
  const p = kidPos(n, beatNow()), t = AU.now(), now = performance.now(); judge(n, true, dt);
  G.babies.push({ i: G.babies.length, img: kidImg(n), x: null, fly: { ph: 0, a: 0, x: p.x, y: p.y, x0: p.x, y0: p.y, k: 0, net: 0, vib: 0, st: 0, up: Math.max(.165, Math.min(.2, 15 / G.bpm)) } });
  const up = G.babies[G.babies.length - 1].fly.up; G.reel = G.babies[G.babies.length - 1].fly;
  AU.pluck(n.vo ? SONG.playerNote(n.b, true) : SONG.tone(n.b, 0, 76), t, .46, AU.sfx, .75, 0, .08); AU.noise2(t, .1, .03, 3400); // 팅(실을 쏨, 짧게 막음)
  AU.noise2(t + up - WHIP, .13, WHIP, 1500); // 휙
  AU.pluck(SONG.tone(n.b, 1, 76), t + up, .52, AU.sfx, .65, 0, .16); AU.pluck(SONG.tone(n.b, 2, 79), t + up + .012, .34, AU.sfx, .7, 0, .16); AU.noise2(t + up, .2, .045, 420); // 톡(거미 품에 닿음): 화음을 짧게. 끈적한 소리·길게 울리는 낮은 줄은 쓰지 말 것(사용자 2026-12-29)
  if (navigator.vibrate) try { navigator.vibrate([10, Math.round(up * 1000) - 10, 28]); } catch (er) {}
  return true;
}
function onRev() {
  const nt = performance.now(), wet = wetNow(); // 흔들기는 물 털 때만 셈. 평소엔 세게 당기다 손이 되튀는 것까지 흔들기로 세서 세기 막대가 꺼지고, 놓으면 늘 힘껏이 됐음
  if (wet && P.rev >= 1 && !S.charged) {
    S.charge += Math.min(300, nt - P.lastRevT) / 1000 / (G.spb || 0.75);
    if (S.charge >= 1) { S.charge = 1; S.charged = true; if (wet) { const bb = beatNow(); AU.pluck(SONG.tone(bb, 0, 79), AU.now(), 0.16, AU.sfx, 0.9); AU.pluck(SONG.tone(bb, 2, 79), AU.now() + 0.06, 0.16, AU.sfx, 0.9); } if (navigator.vibrate) try { navigator.vibrate(15); } catch (er) {} if (G.coach && !G.coach.now) coachGo(); }
  }
  if (wet && P.rev >= 1) { // 흔들 때마다 기가 한 단계씩: 소리가 한 음씩 올라가고 물 덩이가 불룩
    const e0 = S.en || 0; S.en = Math.min(G.coach ? .3 : 1, Math.max(e0, 0) + Math.min(300, nt - P.lastRevT) / 1000 / ((G.spb || .75) * 2.8)); WATER.pulse = 1;
    const a = Math.floor(e0 * 9.99), z = Math.floor(S.en * 9.99); if (z > a) AU.pluck(SONG.tone(beatNow(), z, 64), AU.now(), .08 + .07 * S.en, AU.sfx, .5);
  }
  if (wet && nt - (P.swT || 0) > 70) { P.swT = nt; const v = Math.min(1, Math.hypot(P.vX, P.vY) / 45); AU.noise2(AU.now(), .05 + .12 * v, .09, 500 + 900 * v + 900 * (S.charge || 0)); }
  P.rev++; P.lastRevT = nt;
}
function up(e) {
  if (e.pointerId !== P.id) return;
  P.id = null; S.held = false; WATER.last = S.en || 0; S.en = 0;
  if (G.coach) return G.coach.now && S.charged ? coachDrop() : coachRelease();
  if (G.on && G.lead && G.lead.n.kind === 'kid') { S.charge = 0; return; }
  if (G.on && !G.ended && G.lead && !leadLet()) { S.charge = 0; return; }
  if (!G.on || G.paused || G.ended) { S.charged = false; S.charge = 0; return; }
  const pull = Math.max(-GEO.PM, Math.min(GEO.PM, P.pull)), pn = pull / GEO.PM;
  if (S.charged) { // 가득 차서 놓음: 당긴 쪽의 정반대로 크게. 거의 안 당겼으면 손이 가던 쪽을 당긴 쪽으로 봄(전작과 같음)
    let px = B.tx, py = B.ty; if (Math.hypot(px, py) < GEO.R * .12) [px, py] = toBoard(P.vX, P.vY);
    const l = Math.hypot(px, py); S.charged = false; S.charge = 0;
    const ux = l ? -px / l : 0, uy = l ? -py / l : -1; if (TRI) S.ax = triPull(-ux, -uy)[0];
    return release(TRI ? 1 : uy <= 0 ? 1 : -1, 'super', false, ux, uy);
  }
  S.charge = 0;
  if (Math.abs(pn) < .07) return; // 거의 안 당김: 줄이 알아서 제자리로
  release(pull > 0 ? 1 : -1, !G.strOn ? 'one' : Math.abs(pn) >= HARD ? 's' : 'w', false); // 아래로 당기면 위로
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// 키보드: ↑/↓ 살살, Shift+↑/↓ 힘껏, 스페이스 연타 = 흔들기, Esc 일시정지
addEventListener('keydown', e => {
  if (!G.on || G.ended) return;
  if (e.key === 'Escape' || e.key === 'p') { UI.pause(); return; }
  if ((G.paused && !guiding()) || e.repeat || PHY.win) return;
  if (e.key === ' ' && !wetNow()) { e.preventDefault(); AU.unlock(); P.kb = 1; catchKid(); return; } // 꼬마 받기
  if (G.lead && G.lead.n.kind === 'kid') return;
  if (G.lead && e.key.startsWith('Arrow') && P.id === null) { e.preventDefault(); AU.unlock(); if (!leadKey(e)) return; }
  if (e.key === ' ' && wetNow() && P.id === null) { e.preventDefault(); AU.unlock(); if (!S.held) { S.held = true; P.rev = 1; P.lastRevT = performance.now() - 200; } onRev(); B.tx = (P.rev % 2 ? 1 : -1) * GEO.R * .35; return; } // 물 털기: 스페이스를 연달아 = 흔들기
  if (S.held && P.id === null && e.key.startsWith('Arrow')) { // 흔들다 방향키 = 놓기
    e.preventDefault(); const full = S.charged; S.held = false; S.en = 0; B.tx = B.ty = 0; P.vX = 0; P.vY = 1; if (G.coach) return G.coach.now && full ? coachDrop() : coachRelease(); S.charged = false; S.charge = 0; return release(1, full ? 'super' : 'w', false); }
  if (G.coach) return;
  if (TRI) { const k = (TAX === TAX4 ? { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3 } : { ArrowUp: 0, ArrowLeft: 1, ArrowRight: 2 })[e.key]; if (k !== undefined) { AU.unlock(); S.ax = k; release(1, e.shiftKey ? 's' : 'w', false); e.preventDefault(); } return; }
  const kU = ROT ? 'ArrowLeft' : 'ArrowUp', kD = ROT ? 'ArrowRight' : 'ArrowDown';
  if (e.key === kU || (e.key === kD && !G.upOnly)) { AU.unlock(); release(e.key === kU ? 1 : -1, !G.strOn ? 'one' : e.shiftKey ? 's' : 'w', false); e.preventDefault(); }
});

// ---------- 그리기 ----------
function drawImg(n, x, y, w, rot = 0, a = 1, flip = false) {
  const i = img(n); if (!i.naturalWidth) return;
  const h = w * i.naturalHeight / i.naturalWidth;
  if (i.naturalWidth <= 72 && !flip) { drawItem(i, n, x, y, w, rot, a); return; } // 새 물건(64칸 도트)
  const src = /^D[37]_/.test(n) ? i : (pixSprite(n, w) || i); // 낙서 거미는 원래 도트, 나머지는 같은 칸 크기로 낮춤
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha *= a; g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1);
  g.drawImage(src, -w / 2, -h / 2, w, h); g.restore();
}
// 거미 낙서는 그대로 두고 바깥에 밝은 테만 한 줄(어두운 배경에서도 보이게)
const RIM = new Map();
function rimmed(i, n) {
  if (!RIM.has(n)) {
    const k = 5, w = i.naturalWidth, h = i.naturalHeight, m = document.createElement('canvas'), c = document.createElement('canvas'); m.width = w; m.height = h; c.width = w + k * 2; c.height = h + k * 2;
    const q = m.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#f9f3e9'; q.fillRect(0, 0, w, h);
    const p = c.getContext('2d'); p.imageSmoothingEnabled = false; for (const [x, y] of [[-k, 0], [k, 0], [0, -k], [0, k], [-3, -3], [3, -3], [-3, 3], [3, 3]]) p.drawImage(m, x + k, y + k); p.drawImage(i, k, k); c.k = k; RIM.set(n, c);
  }
  return RIM.get(n);
}
// 물건 도트: 칸이 기울지 않게 24방향으로 미리 돌려 둔 그림을 씀
const ITC = new Map();
function drawItem(i, n, x, y, w, rot, a) {
  const st = ((Math.round(rot / (Math.PI / 12)) % 24) + 24) % 24, key = n + st, iw = i.naturalWidth, ih = i.naturalHeight, s = w / iw;
  if (!ITC.has(key)) {
    const N = Math.ceil(Math.hypot(iw, ih)) + 2, c = document.createElement('canvas'); c.width = c.height = N;
    const q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.translate(N / 2, N / 2); q.rotate(st * Math.PI / 12); q.drawImage(i, -Math.round(iw / 2), -Math.round(ih / 2));
    const b = document.createElement('canvas'), z = b.getContext('2d'); b.width = b.height = N * 3; z.imageSmoothingEnabled = false; z.drawImage(c, 0, 0, N * 3, N * 3); ITC.set(key, b); // 정확히 3배로 키워 두고 부드럽게 맞춤(칸 크기가 들쭉날쭉해져 깨져 보이지 않게)
  }
  const c = ITC.get(key), d = c.width / 3 * s; g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium'; g.globalAlpha *= a; g.drawImage(c, x - d / 2, y - d / 2, d, d); g.restore();
}
// 직접 그린 픽셀 배경(휴대폰 세로 / 컴퓨터 가로)
const PXBG = new Set(['C1_home', 'A1_orchard', 'A3_shops', 'A5_rain_alley', 'A4_bridge', 'C2_eaves', 'C2b_slack', 'C2b_slack_dark', 'C3_room', 'C6_peek', 'C5_broadcast', 'C4_thread', 'S7_snow', 'S8_deck', 'S9_stairs']);
function pxURL(n) { const p = pxName(n); return p ? `url(art/${p}.webp)` : pixURL(n); }
function pxName(n) { return PXBG.has(n) ? `px_${n}_${innerWidth > innerHeight ? 'pc' : 'm'}` : null; }
function cover(n, play) { // play: 게임 중엔 어둡게 가라앉힌 판(pg_)
  const pn = play && pxName(n) ? pxName(n).replace('px_', 'pg_') : pxName(n), ok = m => m && img(m).naturalWidth ? img(m) : null, pi = pn && (ok(pn) || ok(pn.replace(/_(pc|m)$/, (_, k) => k === 'pc' ? '_m' : '_pc'))); // 휴대폰을 눕히거나 세운 직후엔 새 그림을 받는 동안 있던 그림으로
  if (pi) { const s = Math.max(W / pi.naturalWidth, H / pi.naturalHeight), w = pi.naturalWidth * s, h = pi.naturalHeight * s; g.save(); g.imageSmoothingEnabled = false; g.drawImage(pi, (W - w) / 2, (H - h) / 2, w, h); if (play) { g.fillStyle = 'rgb(10,6,20)'; for (const [x, y, a, c] of [[-60, -60, W + 120, 60], [-60, H, W + 120, 60], [-60, 0, 60, H], [W, 0, 60, H]]) g.fillRect(x, y, a, c); } g.restore(); return; }
  const pb = pixCover(n, W, H);
  if (pb) { g.save(); g.imageSmoothingEnabled = false; g.drawImage(pb.cv, pb.x, pb.y, pb.w, pb.h); g.restore(); return; }
  const i = img(n); if (!i.naturalWidth) { g.fillStyle = '#e2dcd6'; g.fillRect(0, 0, W, H); return; }
  const s = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * s, h = i.naturalHeight * s;
  g.drawImage(i, (W - w) / 2, (H - h) / 2, w, h);
}
// 거미가 바닥에 드리우는 그림자: 줄은 높이 매여 있고 그 아래에 바닥이 있다는 것이 보이게. 내려올수록 진하고 또렷, 튀어 오르면 옅고 작음. 자리는 빛 반대쪽으로 조금 밀림(장마다)
const GSH = [], GSX = { 1: -.25, 2: .3, 3: .15, 4: 0, 5: 0, 6: 0, 7: .3, 8: -.2, 9: .2 };
function groundSpot(x, y, r) { // x, y = 거미의 화면 자리, r = 몸 크기
  if (!GSH.length) for (let k = 0; k < 4; k++) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 48; c.height = 14; q.fillStyle = '#07060b'; // 또렷한 것 → 번진 것
    for (let j = 0; j < 14; j++) for (let i = 0; i < 48; i++) { const d = Math.hypot((i - 23.5) / 24, (j - 6.5) / 7), v = (1 - d) / (.12 + k * .16), t = [.1, .6, .85, .35][(i & 1) + (j & 1) * 2]; if (v > t) q.fillRect(i, j, 1, 1); } GSH.push(c); }
  const gy = H * .885, f = Math.max(0, Math.min(1, (gy - y) / (H * .6))), w = r * (1.5 - .45 * f), k = Math.min(3, Math.floor(f * 4)), u = pxU(), X = x + (gy - y) * (GSX[G.st.n] || 0) * .5; if (y > gy) return;
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha *= .72 - .3 * f; g.drawImage(GSH[k], Math.round((X - w / 2) / u) * u, Math.round((gy - w * .14) / u) * u, w, w * .29); g.restore();
}
function groundShade(b) {
  const { cx, cy, R } = GEO, D = PHY.win, at = (x, y) => ROT ? [W / 2 + y - W / 2, H / 2 - x + H / 2] : [x, y];
  groundSpot(...at(D && D.fly ? D.x : cx + B.x, D && D.fly ? D.y : cy + B.y), R * .62);
  for (const bb of G.babies) if (bb.x != null && bb.m !== 7) groundSpot(...at(bb.x, bb.y), R * .24);
  for (const n of G.notes) if (n.kind === 'kid' && !n.state) { const p = kidPos(n, b); if (p.f > 0 && p.f < 1.3) groundSpot(...at(p.x, p.y), R * .24); }
}
function hash(a) { const x = Math.sin(a * 127.1) * 43758.5453; return x - Math.floor(x); }

// 줄 높이(거미가 끌어당긴 모양): x에서의 y
function stringY(x) {
  const px = GEO.cx + B.x, k = x < px ? 0 : 1, q = STR[k]; if (!q) return GEO.cy;
  return strPt(k, Math.max(0, Math.min(1, (x - q.ax) / (px - q.ax))))[1];
}
let RUN = 0; // 다시 하기로 새 판이 시작되면 옛 판의 그리기는 멈춤
function loop(id) {
  if (id !== RUN || (!G.on && !((PHY.dead || PHY.win) && document.getElementById('result').classList.contains('on')))) return;
  requestAnimationFrame(() => loop(id));
  if (UI.still && G.paused && UI.still++ > 2) return; // 설명 릴스가 떠 있는 동안은 뒤의 멈춘 화면을 다시 그리지 않음
  if (!G.paused && (AU.now() - G.t0) / G.spb < -1) G.lat = latNow(); // 소리 장치가 막 켜졌을 땐 늦는 값이 아직 0일 수 있어 세는 동안 다시 잼
  const b = G.paused ? G.pb : beatNow(), now = performance.now();
  FR = S.lastT ? Math.min(3, (now - S.lastT) / 16.667) : 1; // 60분의 1초를 1로 본 지난 시간(144Hz 화면에서도 같은 빠르기)
  G.rr += (G.rate - G.rr) * Math.min(1, FR * .1); // 느려진 만큼 '거미가 닿기까지'도 짧게 침(itemPos)
  enterStep(G.paused ? 0 : Math.min(.05, FR / 60), now); update(b, now);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (ZOOM > 0.002) { const zx = ROT ? GEO.cy : GEO.cx, zy = ROT ? H - GEO.cx : GEO.cy; g.translate(zx, zy); g.scale(1 + ZOOM, 1 + ZOOM); g.translate(-zx, -zy); ZOOM *= Math.pow(.88, FR); }
  g.translate(CAM.x, CAM.y);
  if (SHAKE > 0.2) { g.translate((Math.random() - .5) * SHAKE, (Math.random() - .5) * SHAKE); SHAKE *= Math.pow(.86, FR); }
  cover(G.st.bg, true);
  groundShade(b);
  if (G.st.n === 4 || G.st.rain) drawRain(b, now);
  if (!ROT && !PHY.dead && !PHY.win) drawTiming(now); // 타이밍 막대는 물건보다 뒤에(아래에서 오는 물건을 가리지 않게)
  const rat = turnRattle(b); if (rat) { g.save(); g.translate(GEO.cx, GEO.cy); g.rotate(rat); g.translate(-GEO.cx, -GEO.cy); } // 돌기 전 덜컹
  if (ROT) { g.save(); g.translate(W / 2, H / 2); g.rotate(turnA()); g.translate(-H / 2, -W / 2); [W, H] = [H, W]; }
  for (const n of G.notes) if (n.kind === 'stay') drawBand(n, b, now);
  waterStep(b, now); blobStep(FR / 60); ringStep(FR / 60);
  drawWebs();
  drawString();
  drawBeads(now);
  drawMeter(); drawBabies(); // 세기 막대는 매달린 꼬마 뒤에
  fluidStep(G.paused ? 0 : FR / 60); drawFluid(); silkStep(G.paused ? 0 : FR / 60); drawImpacts(now); drawBodies(now); if (!ROT) drawPops(); // 이미 친 것·판정 글자는 다음에 칠 물건보다 뒤에(떨어지는 길을 가리지 않게)
  // 다음에 칠 물건(G.nextFall)만 진하게·고리 표시, 뒤에 줄 선 건 흐리고 작게. 다음 것이 맨 위에 그려지게 거꾸로 그림
  const isF = n => falls(n) || n.kind === 'kid';
  G.nextFall = G.notes.find(n => !n.state && isF(n));
  const dA = PHY.dead ? Math.max(0, 1 - PHY.dead.t / .35) : 1; g.save(); g.globalAlpha = dA; // 쓰러지면 남은 물건은 사라짐
  if (dA > 0) for (let i = G.notes.length - 1; i >= 0; i--) { const n = G.notes[i]; if (n.kind === 'drop') drawDrop(n, b, now); else if (falls(n)) drawFall(n, b, now); }
  g.restore();
  drawBlob(now, 0); drawBlob(now, 1); drawSpider(now); drawKidFlies(now); // 물 덩이는 거미 뒤에(얼굴을 가리지 않게)
  drawParticles();
  let keep = null;
  if (ROT) { g.restore(); [W, H] = [H, W]; keep = { ...GEO }; Object.assign(GEO, GEOH); } else if (rat) g.restore(); // 글자·표시는 돌리지 않고 화면 기준으로
  drawWet(now);
  if (ROT) drawPops();
  if (dA > 0) { // 떨어지는 꼬마는 판정 글자보다 위에(글자에 가려 안 보이면 못 받음)
    const back = keep && { ...GEO }; if (keep) { Object.assign(GEO, keep); g.save(); g.translate(W / 2, H / 2); g.rotate(turnA()); g.translate(-H / 2, -W / 2); [W, H] = [H, W]; }
    g.save(); g.globalAlpha = dA; for (let i = G.notes.length - 1; i >= 0; i--) if (G.notes[i].kind === 'kid') drawKid(G.notes[i], b, now); g.restore();
    if (keep) { g.restore(); [W, H] = [H, W]; Object.assign(GEO, back); }
  }
  if (PHY.dead) drawDead(); else if (PHY.win) drawWin(); else { if (ROT) drawTiming(now); drawCoach(now); drawLead(now); drawCount(b); drawHint(b); }
  drawAlarm(b);
  if (keep) Object.assign(GEO, keep);
  if (!G.paused) UI.progress(Math.max(0, Math.min(1, b / G.total)));
}

// ---------- 6-S 보스 기믹(사용자 2026-12-29): 가로줄로 시작해서, 빨간 경보가 박자에 맞춰 번쩍인 뒤 놀이판이 세로로 돎 ----------
// 글자·효과음 없이 담백하게(사용자: 오글거리는 효과음이나 경고 문자 넣지 말 것). 도는 앞뒤 마디는 채보에서 비워 둠(levels.js L.turn)
const TURN_WARN = 4, TURN_LEN = 1.1, TURN_RAT = 2; // 경보 박 수, 넘어가는 데 걸리는 박, 덜컹거리는 박
const turnA = () => -Math.PI / 2 * (G.turnK == null ? 1 : G.turnK); // 놀이판이 돌아간 각도
function turnNow() {
  ROT = true; resize(); physLayout();
  S.held = false; S.charge = 0; S.charged = false; P.id = null; P.pull = 0; Object.assign(B, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
  PHY.bodies.length = 0; PHY.trail.length = 0; FLU.length = 0; SILK.length = 0; PT.length = 0; IMP.length = 0; // 가로줄 때 날리던 것들은 자리가 달라져서 치움
}
// 사용자 2026-12-29: "부드럽게 슝 도는 것 말고, 덜컹덜컹거리다가 쿵 하고 넘어가는 느낌". 돌기 전 두 박 동안 반 박마다 점점 크게 덜컹(turnRattle), 그 뒤 휙 넘어가 조금 지나쳤다가 쿵 멎음
function turnStep(b) {
  if (G.turnB == null) return;
  if (!ROT && b >= G.turnB && !G.ended && !PHY.dead) turnNow();
  const k = Math.max(0, Math.min(1, (b - G.turnB) / TURN_LEN)), z = k - 1; G.turnK = ROT ? 1 + 2.9 * z * z * z + 1.9 * z * z : 1; // 지나쳤다 돌아옴
  if (G.paused) return;
  const d = b - G.turnB, j = d >= -TURN_RAT && d < 0 ? Math.floor((d + TURN_RAT) * 2) : -1;
  if (j >= 0 && G.turnJ !== j) { G.turnJ = j; SHAKE = Math.max(SHAKE, 5 + j * 2.5); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} }
  if (ROT && k >= .6 && !G.turnHit) { G.turnHit = 1; SHAKE = 20; if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} } // 쿵
}
function turnRattle(b) { // 돌기 전 덜컹: 반 박마다 한 번 툭 꺾였다가 떨며 제자리로
  if (G.turnB == null || ROT) return 0; const d = b - G.turnB; if (d < -TURN_RAT || d >= 0) return 0;
  const x = (d + TURN_RAT) * 2, j = Math.floor(x), fr = x - j; return -[.045, .065, .09, .13][j] * Math.exp(-fr * 4.5) * Math.cos(fr * Math.PI * 3);
}
// 회전 표지판: 빨간 판 위에 흰 돌림 화살표. 글자 없음. 한 번 계산해 둠
const TURN_SIGN = (() => { const N = 17, c = 8, m = []; for (let y = 0; y < N; y++) { m.push([]); for (let x = 0; x < N; x++) { const dx = x - c, dy = y - c, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), edge = (x < 2 || x > N - 3) && (y < 2 || y > N - 3) && Math.abs(dx) + Math.abs(dy) > 14; m[y].push(edge ? 0 : r > 3.4 && r < 5.6 && !(a > -1.25 && a < -.1) ? 2 : 1); } }
  for (const [x, y] of [[13, 3], [12, 4], [13, 4], [14, 4], [11, 5], [12, 5], [13, 5], [14, 5], [15, 5], [13, 6], [14, 6], [15, 6]]) m[y][x] = 2; return m; })(); // 화살촉(시계 반대쪽으로 도는 끝)
function drawAlarm(b) { // 화면 가장자리의 빨간 테 + 가운데 위 표지판: 도는 박 앞에서 박마다 한 번씩 번쩍, 넘어가는 동안 한 번 길게
  if (G.turnB == null || PHY.dead || PHY.win) return; const d = b - G.turnB; if (d < -TURN_WARN || d > TURN_LEN) return;
  const ph = d < 0 ? 1 - (d - Math.floor(d)) : 1 - d / TURN_LEN, a = (d < 0 ? .5 : .7) * ph * ph, t = Math.max(6, Math.round(Math.min(W, H) * .022)), N = 6;
  g.save(); g.fillStyle = '#e23a44';
  for (let i = 0; i < N; i++) { g.globalAlpha = a * (1 - i / N); const o = i * t; g.fillRect(o, o, W - o * 2, t); g.fillRect(o, H - o - t, W - o * 2, t); g.fillRect(o, o + t, t, H - o * 2 - t * 2); g.fillRect(W - o - t, o + t, t, H - o * 2 - t * 2); }
  if (d < 0) { const u = Math.max(3, Math.round(Math.min(W, H) * .0075)), n = TURN_SIGN.length, x0 = Math.round(W / 2 - n * u / 2), y0 = Math.round(Math.max(64, H * .13)); g.globalAlpha = .45 + .55 * ph;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = TURN_SIGN[y][x]; if (!v) continue; g.fillStyle = v === 2 ? '#fcf6ec' : '#c23039'; g.fillRect(x0 + x * u, y0 + y * u, u, u); } }
  g.restore();
}
function update(b, now) {
  turnStep(b);
  // 거미·줄·거미줄·물건: 전부 물리로(phys.js)
  reelPull(G.paused ? 0 : FR / 60); B.sag = Math.min(GEO.R * 0.22, WATER.mass * GEO.R * 0.02);
  for (const q of STR) { q.load = q.load || new Float32Array(SN + 2); q.load.fill(0); }
  if (!TRI) for (const d of WATER.beads) if (d.fall <= 0) { const k = d.u < 0 ? 0 : 1, i = Math.round((1 - Math.abs(d.u)) * (SN + 1)); STR[k].load[Math.max(1, Math.min(SN, i))] += d.r / GEO.R * 260; } // 물방울 무게로 줄이 처짐
  physFrame(Math.min(.033, S.lastT ? (now - S.lastT) / 1000 : 0));
  babyStep(Math.min(.033, S.lastT ? (now - S.lastT) / 1000 : 0));
  if (S.pose === 'swing' && now - S.swT > 260) S.pose = 'stand';
  S.lastT = now;
  // 흔들기 게이지: 멈추면 천천히 빠짐(전작)
  if (S.held && !S.charged && performance.now() - P.lastRevT > 300) S.charge = Math.max(0, (S.charge || 0) - FR / 60 / (G.spb * 2.5));
  if (S.held && S.en && performance.now() - P.lastRevT > 350) S.en = Math.max(0, S.en - FR / 60 / (G.spb * 2)); // 멈추면 모인 기가 샘
  if ((S.pose === 'curl' || S.pose === 'wave') && now > S.poseT) S.pose = 'stand';
  leadStep(b);
  if (G.paused || G.ended) return;
  // 이 레벨에서 새로 나오는 것: 처음 다가올 때 멈추고 거미스타그램 게시물로 알려 줌
  if (G.L.tips && b > -1) {
    const nx = G.notes.findIndex(n => !n.state);
    if (nx >= 0) {
      const n = G.notes[nx], p = G.notes[nx - 1], x = G.notes[nx + 1];
      G.L.tips.forEach((tp, k) => {
        const key = 'sp-tip3-' + G.L.id + '-' + k;
        if (G.tipDone[k] || localStorage.getItem(key) === '1') return;
        if (n.b - b < (tp.early || 3.6) && tp.at(n, p, x)) { G.tipDone[k] = 1; localStorage.setItem(key, '1'); G.tipq = tp; }
      });
      if (!G.paused && !G.lead && !G.tipq && n.kind !== 'drop' && n.b - b < 3.2) G.L.tips.forEach((tp, k) => { if (!G.lead && localStorage.getItem(leadKeyOf(k)) !== '1' && tp.at(n, p, x)) leadGo(n, k); });
    }
  }
  if (G.paused) return;
  // 물기 털기 첫 번: 놓을 때가 되면 멈추고 하나씩 따라 하게(전작 튜토리얼 멈춤처럼)
  if (G.L.coach && !G.coachDone) { const n = G.notes.find(n => n.kind === 'drop' && !n.state); if (n && (near0() || b >= trOf(n) - 4.1)) { G.coach = { n }; G.coachDone = 1; holdOn(); return; } }
  // 놓는 때: 노래가 터지는 첫 박에서 한 번 더 멈추고 '지금 놓으세요'. 손을 떼면 그 순간 노래가 터짐(coachDrop). 그 전에 스스로 잘 놓았으면 안 멈춤
  if (G.coachN) { const n = G.coachN; if (near0() || b >= trOf(n)) { G.coachN = null; holdOn(); G.pb = trOf(n); G.coach = { n, now: 1 }; return; } }
  for (const n of G.notes) if (n.sud && !n.state && !n.cut && b >= n.b - n.sud) { n.cut = 1; AU.noise2(AU.now(), .1, .05, 3200); } // 매달린 실이 툭 끊김(늘 반 박 자리)
  // 놓침 처리
  for (const n of G.notes) {
    if (n.state) continue;
    if (n.kind === 'stay') { if (b > n.b + 0.25) { n.state = 1; n.res = 'p'; G.perf++; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); pop(JN.p, '#ffd84a'); UI.hudUpdate(); } continue; }
    if ((b - trOf(n)) * G.spb > winOf(n)) { judge(n, false, 0, n.kind === 'drop' ? '흠뻑 젖었어요' : n.kind === 'kid' ? '꼬마를 놓쳤어요' : ''); if (falls(n)) addBody(n, itemAt(n, b)); }
  }
  if (b > G.total + .75) endLevel(false); // 마지막 화음을 울린 뒤 1.75박
}

function drawBand(n, b, now) {
  const lf = G.st.leaf, R = GEO.R, cy = GEO.cy, sz = GEO.leaf;
  const burst = n.burst ? (now - n.burst) / 700 : 0;
  if (burst > 1) return;
  const fade = 1 - burst;
  const t = now / 1000;
  if (n.kind === 'stay') { // 솜털: 위에서 천천히 내려와 거미 곁을 스쳐 지나감. 쳐내면(튕기면) 흩어짐
    if (b < n.b - 3.2 || b > n.b + 2.6) return;
    const fy = cy + (b - n.b) * R * 0.95, fx = GEO.cx + Math.sin(b * 1.3 + n.b) * R * 0.18;
    for (let k = -1; k <= 1; k++) {
      const h1 = hash(n.b * 7.3 + k), h2 = hash(n.b * 3.1 + k * 5.7);
      const ox = burst ? (h1 - .5) * 160 * burst : 0, oy = burst ? (h2 - .3) * 140 * burst + 60 * burst * burst : 0;
      drawImg(lf.stay, fx + k * sz * 0.7 + ox, fy + (h1 - .5) * sz * .6 + Math.sin(t * 1.6 + k) * 3 + oy, sz * (0.85 + h2 * .3), (h1 - .5) + burst * 4 * (h2 - .5), (1 - Math.abs(k) * .18) * fade);
    }
  }
}

function pxU() { return Math.max(2, Math.round(GEO.R / 80)); }
function pxDot(x, y, w, col) { const u = pxU(); g.fillStyle = col; g.fillRect(Math.round(x / u) * u - (w * u) / 2 | 0, Math.round(y / u) * u - (w * u) / 2 | 0, w * u, w * u); }
function pxLine(x0, y0, x1, y1, w, col) {
  const u = pxU(), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / u));
  for (let i = 0; i <= n; i++) pxDot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, col);
}
// 나무 기둥: 결·옹이·거미줄 감은 자리까지 점으로 찍어 한 번만 만들고 돌려 씀. (x1,y1)→(x2,y2), 줄은 가운데에 묶임
const POST = new Map();
function pxPost(x1, y1, x2, y2) {
  const u = pxU(), n = Math.max(12, Math.round(Math.hypot(x2 - x1, y2 - y1) / u)), Wd = 13;
  if (!POST.has(n)) {
    const c = document.createElement('canvas'); c.width = Wd; c.height = n; const q = c.getContext('2d'), dot = (x, y, col, w = 1, h = 1) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
    const rim = 'rgba(222, 216, 216,.42)', ink = '#110f18', wood = ['#6a616d', '#5a515f', '#5a515f', '#4a4251', '#3c3544', '#3c3544', '#2e2837', '#221e2b', '#221e2b'];
    dot(1, 0, rim, Wd - 2, n); dot(0, 1, rim, Wd, n - 2); dot(1, 1, ink, Wd - 2, n - 2);
    for (let x = 0; x < 9; x++) for (let y = 2; y < n - 2; y++) {
      const r = hash(x * 3.7 + Math.floor((y + hash(x) * 17) / (5 + x % 3 * 3)) * 9.1), k = Math.max(0, Math.min(8, x + (r > .8 ? 2 : r < .16 ? -1 : 0))); dot(x + 2, y, wood[k]);
    }
    for (let y = 9; y < n - 12; y += 23) { if (Math.abs(y - n / 2) < 14) continue; const x = 4 + Math.floor(hash(y) * 3); dot(x, y, '#2e2837', 3, 4); dot(x + 1, y + 1, '#17131e', 1, 2); dot(x - 1, y - 1, '#6a616d', 3, 1); }
    dot(2, 2, '#827882', 7, 1); dot(2, 3, '#6a616d', 8, 1); dot(2, n - 4, '#221e2b', 9, 2);
    // 감긴 실: 가운데 매듭 자리는 촘촘히, 위아래 끝은 두 줄씩
    const wrap = (y, m) => { for (let i = 0; i < m; i++) for (let x = 0; x < Wd; x++) { const yy = y + i * 2 + (x > 6 ? 1 : 0) - (i % 3 === 1 && x < 4 ? 1 : 0); dot(x, yy, x < 3 ? '#d4cdce' : x < 9 ? '#afa8af' : '#78707d'); dot(x, yy + 1, x < 9 ? '#443d4e' : '#25202e'); } };
    wrap(Math.round(n / 2) - 5, 5); wrap(8, 2); wrap(n - 13, 2);
    POST.set(n, c);
  }
  const c = POST.get(n), a = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2, L = Math.hypot(x2 - x1, y2 - y1);
  g.save(); g.imageSmoothingEnabled = false; g.translate((x1 + x2) / 2, (y1 + y2) / 2); g.rotate(a); g.drawImage(c, -Wd * u / 2, -L / 2, Wd * u, L); g.restore();
}
function postOf(q) { // 기둥의 가운데(x, y), 줄이 뻗는 쪽(tx, ty), 기둥이 뻗는 쪽(nx, ny), 가운데에서 끝까지 h, 두께의 절반 e
  const { R } = GEO, u = pxU(), L = Math.hypot(GEO.cx - q.ax, GEO.cy - q.ay), tx = (q.ax - GEO.cx) / L, ty = (q.ay - GEO.cy) / L;
  return { tx, ty, nx: -ty, ny: tx, h: !TRI ? R * 1.7 : TAX === TAX4 ? (Math.abs(ty) > .5 ? Math.min(R * 0.9, W * 0.15) : R * 1.2) : R * 0.8, x: q.ax + q.ox + tx * u * 3, y: q.ay + q.oy + ty * u * 3, e: u * 6 };
}
function drawString() {
  STR.forEach((q, k) => { // 기둥: 가닥과 직각으로 길게. 줄이 확 당겨지면 같이 떨림
    const { x, y, nx, ny, h } = postOf(q); pxPost(x + nx * h, y + ny * h, x - nx * h, y - ny * h);
  });
  // 줄 색 = 지금 세기(노랑 살살, 빨강 힘껏). 가득 흔들었으면 하얗게 달아오름
  const lv = S.held ? S.lv : 0, wet = WATER.wet > 0.3;
  const col = S.held && S.charged ? rgba(255, 255, 246, 1) : lv === 2 ? rgba(232, 92, 88, 1) : lv === 1 && G.strOn ? rgba(255, 222, 96, 1) : wet ? rgba(222, 221, 221, 1) : rgba(253, 248, 238, 1);
  const tw = lv === 2 ? rgba(217, 204, 200, 1) : wet ? rgba(149, 150, 164, 1) : rgba(186, 178, 183, 1);
  drawRope(col, tw);
}

// ---------- 내 거미의 몸놀림 ----------
// 그림 한 장을 늘이거나 돌리지 않고, 한 화면마다 몸·눈·다리 여덟 개의 자리를 새로 정해 도트로 찍음(깼을 때 거미 redraw2026/winspider/draw.py와 같은 몸, 같은 칸)
// 애니메이션 법칙: 당기면 웅크려 노려보고(예비 동작) → 쏘면 길쭉해지며 다리가 뒤로 끌리고(늘어남·힘의 여운) → 닿으면 납작 눌려 눈을 질끈(눌림·과장) → 다리가 저마다 늦게 따라와 출렁이고 → 제대로 쳤으면 눈이 빙글빙글 어지러움(덧붙는 동작)
// 거미가 있는 자리와 빠르기는 phys.js 그대로라 박자와 판정에는 영향이 없음
const rigNew = (z = 1) => ({ z, legs: [], qc: 0, qs: 0, vc: 0, vs: 0, yaw: 0, look: 0, tilt: 0, tv: 0, hc: 0, hs: 0, curl: 0, bx: 0, by: 0, cr: 0, hit: 0, t: 0, c: null }), RIG = rigNew(); // z = 도트 크기(1 = 게임 화면, 일기장 설명 그림은 더 작게 찍음)
// 낙서 거미(2027-01-02 사용자: 크레용으로 끄적인 것처럼, 다리 길이 제각각, 대칭 금지). 왼쪽 넷, 오른쪽 넷이 모두 다름. [방향각(0 앞, 90 옆), 무릎 거리, 무릎 높이, 발 거리, 발 높이, 굵기, 삐뚤한 정도]
const LEGS = [[30, 25, 17, 22, 42, 1, 1.2], [56, 36, 8, 35, 36, .8, -1.6], [82, 41, -1, 50, 31, 1.12, 1], [116, 41, -14, 54, 11, .86, -1.3], [39, 22, 21, 31, 36, .84, -1], [63, 33, 13, 38, 41, 1.14, 1.4], [88, 36, 5, 45, 31, .9, -1.2], [114, 43, -9, 55, 17, 1.04, 1.7]];
// 몸 도장(68x60칸, 가운데 34, 30): 크레용으로 왔다 갔다 칠한 자국. 1 = 까망, 2 = 덜 칠해진 자리. 만든 곳 redraw2026/concept2027/body.py
const BODY = new Uint8Array(4080); { let k = 0; for (const c of '@@@@@@@@@@@@@@@@@@@@@@@@(E\'C$F@9I`Q@3X$D@.^@\'^B`G@%J`J`E`I`D@%HcK`CbM@HdNcM=LbNeI=F`IaPeG;FbIbPdG9FcKbPdF8GcKbK`DeE8JaL`F`F`EcE7LbG`E`DcE`DbF7DaH`I`JbIaE6EbI`H`JcHaE4GcHaGaIcM4Ib[cF`F3IdI`K`EeJ3JcP`KgF3F`G`F`KaIgF3FbLaJbHeG3FbH`F`JaJcG3FcH`EbIbIaG5EdHaEaIcH`G5FdMcIbN5FeE`IbIcL5FfD`JbHfH7FdF`F`DbB`FeG9EeFaIcIbG9FeF`KdN<IaEbJcM>QaIcB`I@QcHcG@\'PdG`J@\'PeP@(^B%B@+[@2U@:B$J$D@@B$C@@@@@@@@@@@@@@@@@@@:') { const v = c.charCodeAt(0) - 36, n = v % 30 + 1; BODY.fill(v / 30 | 0, k, k + n); k += n; } }
const scr = (x, y) => ROT ? [y, -x] : [x, y]; // 놀이판에서의 쪽 → 화면에서 보이는 쪽
function rigReset(K = RIG) { Object.assign(K, { qc: 0, qs: 0, vc: 0, vs: 0, yaw: 0, look: 0, tilt: 0, tv: 0, curl: 0, bx: 0, by: 0, cr: 0, hit: K === RIG ? PHY.hitT : -9999, t: 0 }); K.legs = Array.from({ length: 8 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })); }
function rigStep(dt, now) { // 게임 속 거미의 사정을 모아 몸놀림에 넘김
  const R = GEO.R, U = R * .0054, [vx, vy] = scr(B.vx / U, B.vy / U), [px, py] = scr(B.x / R, B.y / R), n = G.nextFall, rl = gripped() ? 0 : reelOf(), gv = grav(), [rx, ry] = scr(gv[0] * rl * .52, gv[1] * rl * .52); let gx = 0, gy = 0; // 눈길: 다음에 칠 물건 쪽
  if (n && !G.ended) { const o = itemPos(n, beatNow()), d = Math.hypot(o.x - GEO.cx, o.y - GEO.cy) || 1; if (o.f > 0) [gx, gy] = scr((o.x - GEO.cx) / d, (o.y - GEO.cy) / d); }
  const E = G.enter; rigMove(RIG, dt, { vx, vy: vy + (E ? E.v / U : 0), px: px + rx, py: py + ry, gx, gy, now, grip: gripped() || rl > 0, wet: S.held && (S.en || 0) > .05, ...(E && E.hit ? { hitT: E.hit, hit: [0, 1], big: 1 } : { hitT: PHY.hitT, hit: scr(Math.cos(PHY.hitA), Math.sin(PHY.hitA)), big: PHY.hitBig }), dizT: S.dizT || 0, pose: S.pose });
}
function rigMove(K, dt, I) { // I: 빠르기(칸/초), 당긴 자리(px, py), 눈길(gx, gy), 마지막으로 부딪힌 때와 쪽
  if (!K.legs.length) rigReset(K); if (dt <= 0) return; K.t += dt;
  const { vx, vy, px, py, now, wet } = I, sp = Math.hypot(vx, vy), pull = I.grip ? Math.min(1, Math.hypot(px, py) / .8) : 0;
  // 부딪힌 순간: 부딪힌 쪽으로 눌림. 무거운 물건일수록 깊게
  if (I.hitT !== K.hit) { K.hit = I.hitT; const [hx, hy] = I.hit, a = Math.atan2(hy, hx), q = I.big ? .25 : .17; K.qc = -q * Math.cos(2 * a); K.qs = -q * Math.sin(2 * a); K.vc = K.vs = 0; K.hc = K.qc; K.hs = K.qs; K.tv += (Math.abs(hx) > .15 ? -Math.sign(hx) : Math.random() < .5 ? 1 : -1) * (I.big ? 5.5 : 3); }
  const h = (now - I.hitT) / 1000, a = Math.atan2(vy, vx), st = h < .07 ? 0 : Math.min(.24, sp / 11000), ax = Math.atan2(py, px), br = pull || sp > 300 ? 0 : .022 * Math.sin(K.t * 5.2);
  const hold = h < (I.big ? .065 : .04) ? 1 : 0; // 눌린 모습이 눈에 남을 만큼만 버팀(화면이나 거미의 움직임은 멈추지 않음)
  const tc = hold ? K.hc : st * Math.cos(2 * a) - pull * .13 * Math.cos(2 * ax) - br, ts = hold ? K.hs : st * Math.sin(2 * a) - pull * .13 * Math.sin(2 * ax);
  let { gx, gy } = I; if (pull > .15) { const d = Math.hypot(px, py); gx = -px / d; gy = -py / d; } // 당겼으면 날아갈 쪽을 봄
  if (!isFinite(gx + gy)) gx = gy = 0;
  const N = Math.max(1, Math.ceil(dt / .004)), e = dt / N;
  for (let k = 0; k < N; k++) {
    const w = 62; K.vc += (w * w * (tc - K.qc) - .55 * w * K.vc) * e; K.vs += (w * w * (ts - K.qs) - .55 * w * K.vs) * e; K.qc += K.vc * e; K.qs += K.vs * e;
    K.tv += (-520 * (K.tilt - Math.max(-.22, Math.min(.22, vx / 9000))) - 13 * K.tv) * e; K.tilt += K.tv * e;
    // 다리: 몸이 가는 쪽의 반대로 끌림. 바깥·뒤쪽 다리일수록 더 많이, 더 늦게(겹치는 움직임)
    K.legs.forEach((l, i) => { const j = i % 4, z = i < 4 ? 1 : 1.12, T = .0046 * (1 + j * .16) * z, m = 15 + j * 2, f = 58 - j * 6 - (i > 3 ? 3 : 0), s = Math.min(1, m / (sp * T || 1)); l.vx += (f * f * (-vx * T * s - l.x) - .62 * f * l.vx) * e; l.vy += (f * f * (-vy * T * s - l.y) - .62 * f * l.vy) * e; l.x += l.vx * e; l.y += l.vy * e; });
  }
  const s = (r) => 1 - Math.exp(-dt * r); K.yaw += (gx * 24 + (gx > .2 ? 0 : 7) - K.yaw) * s(14); K.look += (gy * (gy < 0 ? 6 : 5) - K.look) * s(14); K.cr += (pull - K.cr) * s(pull > K.cr ? 30 : 45);
  const d = Math.hypot(px, py) || 1; K.bx += (px / d * pull * 5 - K.bx) * s(40); K.by += (py / d * pull * 5 - K.by) * s(40);
  const curl = I.pose === 'curl', diz = now < I.dizT && h > .13 && pull < .3; // 다음 것을 치려고 당기면 정신을 차림
  K.eye = curl ? 'shut' : h < (I.big ? .15 : .1) ? 'tight' : wet && sp > 250 ? 'tight' : diz ? 'dizzy' : I.pose === 'wave' ? 'happy' : pull > .15 ? 'glare' : sp > 1500 ? 'wide' : K.t % 3.4 < .1 ? 'shut' : 'dot';
  K.curl += ((curl ? 1 : 0) - K.curl) * s(38); K.fast = Math.min(1, sp / 3200); K.shiver = pull > .55 && !wet ? Math.round(Math.sin(K.t * 70)) * .7 : 0; K.diz = diz ? Math.min(1, (I.dizT - now) / 250) : 0; K.spin = h * 15; // 고개가 작은 동그라미를 그리며 휘청
}
function rigDraw(K = RIG) { [K.c, K.q, K.c2, K.q2] = [K.c2, K.q2, K.c, K.q]; // 두 장을 번갈아 씀(phys.js LAYS와 같은 까닭). 128칸 도트 한 장. 가운데 (64, 62) = 몸 가운데. 작게 찍을 땐 줄이지 않고 작은 칸에 바로 찍음
  const z = K.z, N = Math.ceil(128 * z), sm = z < 1, Z = v => Math.round(v * z); if (!K.c || K.c.width !== N) { K.c = document.createElement('canvas'); K.c.width = K.c.height = N; K.q = K.c.getContext('2d'); K.im = K.q.createImageData(N, N); K.px = new Uint32Array(K.im.data.buffer); K.m = new Uint8Array(N * N); }
  const { m, px } = K, CX = 64, CY = 62; m.fill(0); px.fill(0);
  const q = Math.min(.27, Math.hypot(K.qc, K.qs)), a = Math.atan2(K.qs, K.qc) / 2, ca = Math.cos(a), sa = Math.sin(a), k1 = 1 + q, k2 = 1 / k1, A = ca * ca * k1 + sa * sa * k2, D = sa * sa * k1 + ca * ca * k2, C = ca * sa * (k1 - k2); // 눌린 만큼 옆으로 퍼져 부피는 그대로
  const tl = K.tilt + K.diz * Math.sin(K.spin * .75) * .13, ct = Math.cos(tl), si = Math.sin(tl), ox = K.bx + K.shiver + K.diz * Math.cos(K.spin * .75) * 3.5, oy = K.by + K.diz * Math.sin(K.spin * .75) * 1.8;
  const P = (x, y) => { const X = A * x + C * y, Y = C * x + D * y; return [CX + ox + X * ct - Y * si, CY + oy + X * si + Y * ct]; }; // 몸에 붙은 자리
  for (let y = Z(22); y < Z(106); y++) for (let x = Z(22); x < Z(106); x++) { const u = (x + .5) / z - CX - ox, v = (y + .5) / z - CY - oy, X = u * ct + v * si, Y = -u * si + v * ct, s = D * X - C * Y, t = A * Y - C * X; // 넓이가 그대로라 역행렬이 이렇게 간단함
    const e = Math.floor(s + 34), r = Math.floor(t + 30); if (e >= 0 && e < 68 && r >= 0 && r < 60) m[y * N + x] = BODY[r * 68 + e]; }
  const dr = Math.max(z < .4 ? .5 : 1.1, 3.8 * z * z), dot = (x, y, w) => { x *= z; y *= z; for (let j = Math.floor(y - 2); j <= y + 2; j++) for (let i = Math.floor(x - 2); i <= x + 2; i++) if (i > 2 && j > 2 && i < N - 3 && j < N - 3 && (i + .5 - x) ** 2 + (j + .5 - y) ** 2 < dr * w) m[j * N + i] = 1; };
  for (let i = 0; i < 8; i++) {
    const j = i % 4, s = i < 4 ? -1 : 1, l = K.legs[i], b = LEGS[i], az = (s * b[0] + K.yaw * .6) * Math.PI / 180, sn = Math.sin(az), cs = Math.cos(az), c = K.cr, f = K.fast, cu = K.curl;
    const kr = (b[1] + c * 6 - f * 7) * (1 - cu * .12), ky = b[2] - c * 9 + cu * 4, fr = (b[3] + c * 5 - f * 13) * (1 - cu * .42), fy = b[4] - c * 3 - cu * 12; // 웅크리면 무릎이 올라가고, 날아갈 땐 모으고, 놀라면 오므림
    const r = P(18 * sn, 8 + cs * 2), kx = CX + ox * .6 + kr * sn + l.x * .45, kY = CY + oy * .6 + ky + cs * 3 + l.y * .45, fx = CX + fr * sn + l.x, fY = CY + fy + cs * 4 + l.y;
    // 무릎에서 꺾이는 두 획. 가운데가 살짝 삐뚤고, 발끝으로 갈수록 가늘어짐
    for (const [x1, y1, x2, y2, g] of [[r[0], r[1], kx, kY, -b[6] * .7], [kx, kY, fx, fY, b[6]]]) { const L = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.ceil(L * 1.3); for (let t = 0; t <= n; t++) { const u = t / n, o = g * Math.sin(u * 5.2); dot(x1 + (x2 - x1) * u - (y2 - y1) / L * o, y1 + (y2 - y1) * u + (x2 - x1) / L * o, b[5] * (x2 === fx && u > .6 ? 1.3 - u * .6 : 1)); } }
  }
  const RIMC = 0xffe9f3f9, INK = 0xff000000, MISS = 0xff4a3c44, RED = K.col || 0xff443ae2; // 바깥 테 두 칸(아주 작은 꼬마는 다리 사이가 하얗게 메워져서 테 없이)
  if (z >= .4) for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) { const i = y * N + x; if (!m[i] || (m[i - 1] && m[i + 1] && m[i - N] && m[i + N])) continue; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u * u + v * v < (sm ? 3 : 7)) px[i + v * N + u] = RIMC; }
  for (let i = 0; i < N * N; i++) if (m[i]) px[i] = m[i] > 1 && z >= .4 ? MISS : INK;
  for (const s of [-1, 1]) { // 눈: 몸이 눌려도 눈 모양은 그대로라 표정이 안 뭉개짐
    const t = (s * 24 + K.yaw) * Math.PI / 180, c = Math.cos(t), [ex, ey] = P(23 * Math.sin(t), 3 + K.look), sz = z < .4 ? 1.6 : 1, w = Math.max(1.6, 4.7 * Math.min(1, c * 1.15)) * sz, E = K.eye;
    const e8 = sm ? 10 : 8; for (let y = Math.floor((ey - e8) * z); y < (ey + e8) * z; y++) for (let x = Math.floor((ex - e8) * z); x < (ex + e8) * z; x++) { const U = (x + .5) / z - ex, V = (y + .5) / z - ey, au = Math.abs(U), i = y * N + x; if (!m[i]) continue;
      if (E === 'dizzy' ? U * U + V * V < (sm ? 84 : 72) && (((Math.hypot(U, V) / (sm ? 6.4 : 4.2) - (Math.atan2(V, U) + K.spin) / 6.2832) % 1) + 1) % 1 < .5 : E === 'tight' ? au < w + .3 && Math.abs(Math.abs(V) - (U * s * .75 + 2.6)) < 1.4 && Math.abs(V) < 5.5 : E === 'happy' ? au < w + .8 && Math.abs(V - (au * .85 - 2)) < 1.5 : E === 'shut' ? au < w + .5 && Math.abs(V) < 1.2 : E === 'wide' ? (U / (w * 1.18)) ** 2 + (V / 5.8) ** 2 < 1 : (U / w) ** 2 + (V / 4.7 / sz) ** 2 < 1 && (E !== 'glare' || V > -1.4 - U * s * .55)) px[i] = RED; } }
  if (K === RIG && G.patch) for (let y = Math.floor(28 * z); y < 76 * z; y++) for (let x = Math.floor(44 * z); x < 100 * z; x++) { // 떨어진 다음 판: 이마에 비스듬한 반창고
    const u = (x + .5) / z - CX - ox, v = (y + .5) / z - CY - oy, X = u * ct + v * si, Y = -u * si + v * ct, s = D * X - C * Y - 9 - K.yaw * .25, t = A * Y - C * X + 11, a = s * .87 + t * .5, b = -s * .5 + t * .87, i = y * N + x; if (!m[i] || Math.abs(a) > 9 || Math.abs(b) > 4) continue;
    px[i] = Math.abs(a) > 8 || Math.abs(b) > 3 ? 0xff3b5f86 : Math.abs(a) < 3 ? 0xffd9ecf8 : (Math.round(a) & 3) === 1 && Math.abs(b) < 1 ? 0xff5f8ab4 : 0xff93c4e6; }
  K.q.putImageData(K.im, 0, 0); return K.c;
}
const GLOW = new Map();
function glow(x, y, r, col, a) { // 계단진 둥근 빛(도트)
  if (!GLOW.has(col)) { const c = document.createElement('canvas'), N = c.width = c.height = 48, q = c.getContext('2d'); q.fillStyle = col;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i - 23.5, j - 23.5) / 24, v = d < .42 ? .75 : d < .6 ? .45 : d < .8 ? .22 : d < 1 ? .09 : 0; if (v) { q.globalAlpha = v; q.fillRect(i, j, 1, 1); } } GLOW.set(col, c); }
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha *= a; g.drawImage(GLOW.get(col), x - r, y - r, r * 2, r * 2); g.restore();
}
// 레벨에 들어설 때: 거미가 실을 타고 내려와 줄에 내려앉음. 떨어질 땐 다리가 위로 끌리고(rigMove), 닿으면 몸이 눌리고 줄이 푹 꺼졌다 튐(진짜 줄 물리). 타고 온 실은 툭 끊겨 말려 올라감. 세는 네 박 전에 끝남
const ENT = { wait: .2, fall: .34 };
function enterStep(dt, now) {
  const E = G.enter; if (!E) return; if (G.ended || (S.held && !E.hit)) { G.enter = null; RIG.hit = PHY.hitT; return; } E.t += dt;
  const q = (Math.floor(E.t * 24) / 24 - ENT.wait) / ENT.fall, D = (ROT ? H - GEOH.cy : GEO.cy) + GEO.R; E.q = Math.floor(E.t * 24);
  if (q < 1) { const p = Math.max(0, q); E.y = -D * (1 - p * p); E.v = q > 0 ? 2 * p * D / ENT.fall : 0; }
  else if (!E.hit) { E.hit = now; E.y = E.v = 0; E.q0 = E.q; const v = grav(); kickBall(v[0] * GEO.R * 8, v[1] * GEO.R * 8); B.free = 0; AU.pluck(G.st.key + 12, AU.now(), .4, AU.sfx, .6);
    for (let k = 0; k < 10; k++) { const d = k % 2 ? 1 : -1; PT.push({ x: GEO.cx, y: GEO.cy, vx: v[1] * d * (2 + Math.random() * 4) - v[0] * 2, vy: v[0] * d * (2 + Math.random() * 4) - v[1] * 2, life: .8, kind: 'dust', col: '#fcf7ed' }); } }
  else if (E.q - E.q0 > 8) { G.enter = null; RIG.hit = PHY.hitT; } // 진짜로 부딪힌 게 아니니 몸놀림이 한 번 더 눌리지 않게
}
function drawSpider(now) {
  const { cx, cy, R } = GEO; g.save(); g.imageSmoothingEnabled = false;
  if (PHY.win) { drawWinSpider(); g.restore(); return; }
  rigStep(G.paused ? 0 : Math.min(.05, FR / 60), now); const c = rigDraw(), u = R * .0054, up = (ROT ? -turnA() : 0) + (PHY.dead ? PHY.dead.rot : 0);
  const E = G.enter, gv = grav(), ex = E ? gv[0] * E.y : 0, ey = E ? gv[1] * E.y : 0;
  if (E) { const k = E.hit ? E.q - E.q0 : 0, d0 = E.hit ? [0, .1, .3, .6, 1][Math.min(4, k >> 1)] * R * 6 : 0, w = pxU(), L = W + H; g.fillStyle = '#f4ede6'; // 타고 내려온 실
    if (d0 < R * 6) for (let d = d0 + R * .2; d < L; d += w) { const z = E.hit ? Math.round(Math.sin((d - d0) / R * 7 + k) * 3 * Math.exp(-(d - d0) / R)) * w : 0; g.fillRect(Math.round(cx + ex - gv[0] * d + gv[1] * z), Math.round(cy + ey - gv[1] * d + gv[0] * z), w, w); } }
  const put = (x, y, a) => { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(up); g.drawImage(c, -64 * u, -78 * u, 128 * u, 128 * u); g.restore(); }; // 몸 가운데는 줄보다 16칸 위
  PHY.trail.forEach(([x, y, sp], k) => { if (sp > 1300 * U1()) put(cx + x, cy + y, .06 + k * .05); }); // 빠를 때 잔상
  const hot = S.held && (S.charge || 0), j = S.charged ? (Math.random() - .5) * 5 : 0;
  glow(cx + B.x + ex, cy + B.y + ey, R * (.52 + .1 * (hot || 0)), S.charged ? '#ffd84a' : '#ede7e6', .5);
  put(cx + B.x + j + ex, cy + B.y + j * .6 + ey, 1); g.restore();
}

function drawMeter() { // 세기 막대: 가운데 줄에서 당긴 쪽으로. 노랑 = 살살, 빨강 = 힘껏
  const on = S.held && !S.soft && G.strOn && !G.coach && !wetNow();
  if (!on) return;
  const pull = Math.max(-GEO.PM, Math.min(GEO.PM, P.pull)), x = GEO.R * 0.63, cy = 0, { PM } = GEO, s = pull >= 0 ? 1 : -1, bar = (a, b, w, c) => { g.fillStyle = c; g.fillRect(x - w / 2, Math.min(cy + s * a, cy + s * b), w, Math.abs(b - a)); };
  g.save(); g.translate(GEO.cx, GEO.cy); if (TRI) { const u = TAX[S.ax]; g.rotate(Math.atan2(u.x, -u.y)); } // 세 갈래·십자 줄은 당긴 쪽으로 돌려서
  bar(0, PM, 14, 'rgba(12, 10, 17,.8)'); bar(3, PM * HARD - 1, 8, '#7a6420'); bar(PM * HARD + 1, PM - 3, 8, '#6e2029');
  const p = Math.abs(pull); bar(3, Math.min(p, PM * HARD - 1), 8, '#ffd84a'); if (p > PM * HARD) bar(PM * HARD + 1, Math.min(p, PM - 3), 8, '#c23039');
  g.fillStyle = '#ffffff'; g.fillRect(x - 11, cy + s * p - 2, 22, 4); g.restore();
}

// 물 털기 신호: 흔들리는 거미가 아니라 화면에 가만히 있는 과녁에 그림. 노래의 마지막 한 마디에 맞춰 3·2·1을 한 박자씩 세고, 노래가 터지는 첫 박에 고리가 과녁에 겹침(글씨 없음, 사용자)
// 노란 고리 = 과녁, 바깥에서 좁혀 오는 고리가 과녁에 딱 닿는 때 = 놓을 때
const DASH = 18; // 다가오는 고리의 토막 수
const CUE = .13; // 과녁이 번쩍이는 걸 정박보다 조금 먼저(보고 손을 떼는 데 걸리는 시간)
function dotRing(x, y, r, th, col, from = 0, to = 1) { // 네모 점으로 찍은 고리(12시에서 시계 방향으로 from~to)
  const u = pxU(), N = Math.max(12, Math.round(Math.PI * 2 * r / (u * th * .8))); g.fillStyle = col;
  for (let i = Math.round(N * from); i < N * to; i++) { const a = i / N * Math.PI * 2 - Math.PI / 2; g.fillRect(Math.round((x + Math.cos(a) * r) / u - th / 2) * u, Math.round((y + Math.sin(a) * r) / u - th / 2) * u, u * th, u * th); }
}
// 고리·원판·실을 도트로(매끈한 선은 도트 화면에서 혼자 튐). 한 길로 모아 한 번에 칠해 겹친 점이 진해지지 않음
function pxRing(x, y, r, w, col, dash = 0) { // w = 굵기(화면 칸), dash = 토막 수(줄어들어도 토막이 제자리에서 같이 줄어듦)
  const u = pxU(), th = Math.max(1, Math.round(w / u)), N = Math.max(12, Math.round(Math.PI * 2 * r / (u * th * .9))); g.fillStyle = col; g.beginPath();
  for (let i = 0; i < N; i++) { const q = i / N; if (dash && q * dash % 1 > .56) continue; const a = q * Math.PI * 2 - Math.PI / 2; g.rect(Math.round((x + Math.cos(a) * r) / u - th / 2) * u, Math.round((y + Math.sin(a) * r) / u - th / 2) * u, u * th, u * th); }
  g.fill();
}
function pxDisc(x, y, r, col) { const u = pxU(); g.fillStyle = col; g.beginPath(); for (let q = -Math.ceil(r / u); q * u <= r; q++) { const h = Math.sqrt(Math.max(0, r * r - q * q * u * u)), X = Math.round((x - h) / u) * u; g.rect(X, Math.round(y / u + q) * u, Math.round((x + h) / u) * u - X, u); } g.fill(); }
function pxThread(P, col) { // 점들을 잇는 한 칸 굵기 실
  const u = pxU(); let last = ''; g.fillStyle = col; g.beginPath();
  for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / u)); for (let k = 0; k <= n; k++) { const X = Math.round((a + (c - a) * k / n) / u), Y = Math.round((b + (d - b) * k / n) / u), t = X + ',' + Y; if (t !== last) g.rect(X * u, Y * u, u, u); last = t; } }
  g.fill();
}
const RING = { x: 0, y: 0, vx: 0, vy: 0 }; // 판정 고리 두 개의 가운데: 줄에 이어진 듯 거미가 움직인 만큼의 1/5쯤만 용수철로 따라 흔들림(둘이 같이 움직여 겹치는 때는 그대로 읽힘)
function ringStep(dt) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n, w = 34, k = S.held ? .2 : 0; for (let i = 0; i < n; i++) { RING.vx += (w * w * (B.x * k - RING.x) - .5 * w * RING.vx) * h; RING.vy += (w * w * (B.y * k - RING.y) - .5 * w * RING.vy) * h; RING.x += RING.vx * h; RING.y += RING.vy * h; } }
function drawGauge(R0) { const cx = GEO.cx + RING.x, cy = GEO.cy + RING.y; dotRing(cx, cy, R0, 4, 'rgba(16, 13, 22,.6)'); dotRing(cx, cy, R0, 2, '#ffd23f'); } // 과녁. 얼마나 모였는지는 거미 둘레의 물 덩이로 보임
function drawDrop(n, b, now) {
  const { cx, cy, R } = GEO, qx = cx + RING.x, qy = cy + RING.y;
  if (n.state || G.coach) return;
  const r = trOf(n) - b, SP = 60 / G.bpm, sec = r * SP, go = sec <= CUE, R0 = R * .62;
  if (r > 4) return; // 마지막 한 마디
  if (go) { g.save(); g.globalAlpha = .28; pxDisc(qx, qy, R0, '#fefaf0'); g.restore(); }
  drawGauge(R0);
  if (go) dotRing(qx, qy, R0, 6, '#ffffff');
  else { const rr = R0 + r * R * .25; dotRing(qx, qy, rr, 4, 'rgba(16, 13, 22,.6)'); dotRing(qx, qy, rr, 2, '#ffffff'); }
  if (!go && r <= 3) { // 큰 숫자: 박자마다 톡 커졌다 자리 잡음
    const k = Math.ceil(r), t = String(k), age = (k - r) * SP, sc = 1 + Math.max(0, .3 - age * 2.4), y = Math.max(96, cy - R * 1.5);
    g.save(); g.translate(cx, y); g.scale(sc, sc); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `700 72px WebCrushTitle, WebCrush, Galmuri11, sans-serif`;
    g.lineWidth = 12; g.strokeStyle = '#100d16'; g.strokeText(t, 0, 0); g.fillStyle = '#fefaf0'; g.fillText(t, 0, 0); g.restore();
  }
  const by = Math.min(lowY(), cy + R * 1.25);
  if (go) return;
  if (!S.held) bubble(cx, by, '줄을 잡고 흔들기'); else if (!S.charged && (S.charge || 0) < .5 && r < 3) bubble(cx, by, '더 흔들기');
}
// ---------- 물: 빗방울이 줄에 맺혀 가운데로 흘러 모이고, 흔들면 떨어져 나감 ----------
const WATER = { beads: [], wet: 0, mass: 0, rain: [], lastD: 0, lastV: 0, t: 0, flash: 0 };
function waterStep(b, now) {
  const W2 = WATER, { cx, R, xL, xR } = GEO, half = cx - xL;
  // 물방울 노트: 3박 전부터 빗방울이 하나씩 떨어져 줄에 맺힘
  for (const n of G.notes) {
    if (n.kind !== 'drop' || n.state || b < n.b - 4.4) continue;
    n.sp = n.sp || 0;
    if (!n.cue && b > n.b - 3.15) { n.cue = 1; const t0 = G.t0; for (const k of [3, 2, 1]) { const t = t0 + (n.b - k) * G.spb; AU.noise2(t, 0.12, 0.09, 5000); AU.pluck(SONG.tone(n.b - k, 0, 76), t, .22, AU.sfx, .35); } }
    while (n.sp < 7 && b > n.b - 4.4 + n.sp * 0.28) { const k = n.sp++; const u = (hash(n.b * 9.1 + k) * 2 - 1) * 0.85;
      W2.beads.push({ u, v: 0, r: R * (0.045 + hash(n.b + k * 3.3) * 0.03), fall: 1, n, wob: 0 }); }
  }
  const dt = Math.min(2, (now - (W2.t || now)) / 16.7); W2.t = now;
  const vd = S.d - W2.lastD, acc = vd - W2.lastV; W2.lastD = S.d; W2.lastV = vd;
  let mass = 0;
  for (let i = W2.beads.length - 1; i >= 0; i--) {
    const d = W2.beads[i];
    if (d.fall > 0) { d.fall -= 0.09 * dt; if (d.fall <= 0) { d.wob = 1; AU.ctx && AU.pluck(SONG.tone(b, Math.floor(hash(d.u) * 4), 91), AU.now(), 0.05, AU.sfx, 0.9); } continue; }
    // 줄 기울기를 따라 낮은 쪽(가운데)으로 미끄러짐 + 마찰
    const slope = Math.sign(-d.u) * (S.d / half) ; d.v += slope * 0.0016 * dt * (S.d > 0 ? 1 : -0.3) - d.v * 0.06 * dt; d.u += d.v * dt;
    d.u = Math.max(-0.95, Math.min(0.95, d.u)); d.wob *= 0.9;
    // 줄이 확 꺾이면(흔들기) 관성 때문에 떨어져 나감: 큰 방울일수록 잘 떨어짐
    const kick = Math.abs(acc) * (1 - Math.abs(d.u) * 0.6);
    // 흔드는 동안엔 안 떨어지고 출렁출렁 부풀며 모임(놓는 순간 한꺼번에 터뜨리려고). 작은 물보라만 튐
    if (S.held && Math.abs(vd) > 3) { d.wob = Math.min(2, d.wob + 0.3); d.v += -d.u * 0.004 * dt; if (kick > 6 && Math.random() < 0.25) flingBead(d, vd, true); }
    mass += d.r / (R * 0.04);
  }
  // 가운데 가까운 방울끼리 합쳐짐(부피 보존)
  for (let i = 0; i < W2.beads.length; i++) for (let j = i + 1; j < W2.beads.length; j++) {
    const a = W2.beads[i], c = W2.beads[j]; if (a.fall > 0 || c.fall > 0) continue;
    if (Math.abs(a.u - c.u) * half < (a.r + c.r) * 0.8) { a.r = Math.cbrt(a.r ** 3 + c.r ** 3); a.u = (a.u + c.u) / 2; a.v = (a.v + c.v) / 2; a.wob = 1.2; W2.beads.splice(j, 1); j--; }
  }
  W2.mass = mass; W2.wet += ((W2.beads.length ? Math.min(1, 0.35 + mass * 0.12) : 0) - W2.wet) * 0.05;
}
function beadXY(d) { return d.u < 0 ? strPt(0, 1 + d.u) : strPt(1, 1 - d.u); } // 줄에 붙어 같이 흔들림
function flingBead(d, vd, spray) {
  const [x, y] = beadXY(d), n = spray ? 2 : 6, U = U1();
  for (let k = 0; k < n; k++) addWater(x + (Math.random() - .5) * d.r, y + d.r, (Math.random() - .5) * 260 * U + B.vx * .5, (Math.random() - .5) * 200 * U + B.vy * .5, GEO.R * (.016 + Math.random() * .012));
  AU.ctx && AU.noise2(AU.now(), spray ? 0.04 : 0.08, 0.05, 3000);
}
function waterBurst(n, ux = 0, uy = -1) { // 제대로 털었을 때: 줄이 탁 튕기며 모인 물이 던진 쪽으로 파바박
  const W2 = WATER, now = performance.now(), R = GEO.R, U = U1(), cx = GEO.cx + B.x, cy = GEO.cy + B.y, th = Math.atan2(uy, ux), e = W2.last || 0, rnd = Math.random;
  // 줄에 맺혀 있던 방울: 줄이 튕기는 쪽으로, 가운데에 가까울수록 세게 털려 나감
  for (const d of W2.beads) { if (d.fall > 0) continue; const [x, y] = beadXY(d), m = 5 + Math.round(d.r / R * 90), v = (1 - Math.abs(d.u) * .6) * 900 * U;
    for (let k = 0; k < m; k++) { const a = th + (rnd() - .5) * .9, s = v * (.35 + rnd() * .75); addWater(x + (rnd() - .5) * d.r * 2, y + d.r + (rnd() - .5) * d.r * 2, Math.cos(a) * s + d.u * 160 * U, Math.sin(a) * s, R * (.018 + rnd() * .022)); } }
  // 거미를 감싸던 물 덩이: 절반은 그 자리에서 왕관처럼 사방으로 터지고, 나머지는 거미에 실려 가다 가장 빠를 때 떨어져 던진 쪽으로 뻗음
  const n1 = 120 + Math.round(50 * e), n2 = 150 + Math.round(60 * e), lobes = 7 + Math.floor(rnd() * 4), ph = rnd() * 6.28, br = Math.max(BLOB.r, R * .2), size = () => R * (.012 + .034 * rnd() ** 2.2); // 큰 방울은 드물고 잔 방울이 많게
  const arm = [...Array(lobes)].map(() => .45 + rnd() * .75), J = [...Array(7)].map((_, j) => [(j - 3) * .2 + (rnd() - .5) * .16, .45 + rnd() * .6]); // 갈래마다 길이·방향이 달라야 자연스러움
  for (let k = 0; k < n1; k++) { const q = k / n1 * lobes, i = Math.floor(q), a = (i + .5 + (q - i - .5) * .8) / lobes * Math.PI * 2 + ph, f = (1 - Math.abs(q - i - .5) * 2) * arm[i], s = (130 + 760 * f * Math.sqrt(rnd()) + rnd() * 90) * (.85 + .3 * e) * U; // 갈래 하나하나가 물줄기로 뻗다 끊김
    addWater(cx + Math.cos(a) * br * .7, cy + Math.sin(a) * br * .7, Math.cos(a) * s, Math.sin(a) * s * .85 - 200 * U, size()); }
  for (let k = 0; k < n2; k++) { const [da, len] = J[k % 7], t = rnd(), c = Math.cos(th + da), sn = Math.sin(th + da), d = br * (rnd() - .5) * .5, dx = c * br * (.2 + t * .6) - sn * d, dy = sn * br * (.2 + t * .6) + c * d, v = (180 + 1150 * t * len) * (.85 + .3 * e) * U; // 앞쪽 물일수록 빨라서 길게 늘어남
    addWater(cx + dx, cy + dy, c * v + (rnd() - .5) * 60 * U, sn * v + (rnd() - .5) * 60 * U, size() * 1.1, { dx, dy, ride: .012 + (1 - t) * .03, k: .1 }); }
  BLOB.r = 0;
  W2.beads.length = 0; W2.flash = now; W2.ring = now; SHAKE = 6 + 2 * e; W2.wet = 0; ZOOM = 0.045; PHY.stop = .04;
  AU.splash(SONG.tone(n.b, 0, 86)); AU.splash(SONG.tone(n.b, 1, 86)); AU.bump(); AU.pluck(SONG.tone(n.b, 0, 74), AU.now(), 0.35, AU.sfx, 0.9); AU.pluck(SONG.tone(n.b, 2, 79), AU.now() + 0.03, 0.25, AU.sfx, 0.9); // 터지는 소리도 후렴 첫 화음의 음으로
  if (navigator.vibrate) try { navigator.vibrate([20, 30, 40]); } catch (e) {}
  n.splashed = 1;
}
// 물 덩이: 흔드는 만큼 거미 둘레에 물이 모여 커짐. 거미를 용수철로 뒤따라가서 묵직하게 출렁임
const BLOB = { x: 0, y: 0, vx: 0, vy: 0, r: 0 };
function blobStep(dt) { // dt = 초
  const e = S.held ? S.en || 0 : 0, W2 = WATER, R = GEO.R; BLOB.r += ((e > 0 ? .17 + .12 * e : 0) * R - BLOB.r) * Math.min(1, dt * (e > 0 ? 9 : 40)); W2.pulse = Math.max(0, (W2.pulse || 0) - dt * 5);
  if (e <= 0) { BLOB.x = B.x; BLOB.y = B.y; BLOB.vx = BLOB.vy = 0; return; }
  const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n, w = 46 - 18 * e; for (let i = 0; i < n; i++) { BLOB.vx += (w * w * (B.x - BLOB.x) - .9 * w * BLOB.vx) * h; BLOB.vy += (w * w * (B.y - BLOB.y) - .9 * w * BLOB.vy) * h; BLOB.x += BLOB.vx * h; BLOB.y += BLOB.vy * h; }
  // 둘레의 빗물이 거미에게 빨려 듦. 모일수록 많이, 빠르게
  W2.suck = (W2.suck || 0) + dt * (5 + 9 * e); while (W2.suck > 1) { W2.suck--; const a = Math.random() * 6.283, d = R * (.7 + Math.random() * .6); PT.push({ x: GEO.cx + B.x + Math.cos(a) * d, y: GEO.cy + B.y + Math.sin(a) * d, vx: -Math.sin(a) * 3, vy: Math.cos(a) * 3, life: 1.4, kind: 'suck', s: 2 + (Math.random() < .3 + e * .4), k: .5 + e }); }
}
function drawBlob(now, front) {
  if (BLOB.r < 4) return; const u = pxU(), { cx, cy } = GEO, e = S.en || 0, x = cx + (B.x + BLOB.x) / 2, y = cy + (B.y + BLOB.y) / 2, lx = BLOB.x - B.x, ly = BLOB.y - B.y, l = Math.min(1, Math.hypot(lx, ly) / (GEO.R * .5)), th = Math.atan2(ly, lx), r = BLOB.r * (1 + .14 * (WATER.pulse || 0)), ca = Math.cos(th), sa = Math.sin(th), ra = r * (1 + .3 * l), rb = r * (1 - .14 * l), M = Math.ceil(ra * 1.15 / u);
  const X0 = Math.round(x / u), Y0 = Math.round(y / u), f = (i, j) => { const px = i * u, py = j * u, a = (px * ca + py * sa) / ra, b = (-px * sa + py * ca) / rb, t = Math.atan2(py, px); return Math.hypot(a, b) - .05 * Math.sin(t * 3 + now / 90) - .04 * Math.sin(t * 5 - now / 70); };
  g.beginPath(); g.fillStyle = front ? '#eef0f4' : `rgba(176, 186, 206,${.28 + .22 * e})`; // 한 번에 칠해야 칸 사이에 줄이 안 생김
  for (let j = -M; j <= M; j++) { let run = null; for (let i = -M; i <= M + 1; i++) { const d = i > M ? 9 : f(i, j), edge = d < 1 && d > 1 - 2.2 * u / r, c = d >= 1 ? 0 : edge ? 2 : 1;
    if (!run || run.c !== c) { if (run && run.c && (run.c === 2) === !!front) { g.rect((X0 + run.i) * u, (Y0 + j) * u, (i - run.i) * u, u); } run = { c, i }; } } }
  g.fill();
  if (front) { g.fillStyle = '#ffffff'; const q = Math.max(1, Math.round(r / u * .16)); g.fillRect((X0 - Math.round(r / u * .55)) * u, (Y0 - Math.round(r / u * .55)) * u, q * 2 * u, q * u); g.fillRect((X0 - Math.round(r / u * .68)) * u, (Y0 - Math.round(r / u * .4)) * u, q * u, q * u); }
}
function drawBeads(now) {
  for (const d of WATER.beads) {
    const [x0, y0] = beadXY(d);
    if (d.fall > 0) { const y = y0 - d.fall * GEO.R * 2.2; pxLine(x0, y - GEO.R * 0.12, x0, y, 1, 'rgba(223, 222, 221,.85)'); continue; }
    const st = 1 + Math.sin(now / 60 + d.u * 9) * 0.25 * d.wob; // 흔들릴 때 출렁
    drawWater(x0, y0 + d.r * 1.15 * st, d.r * (2 - st) * 0.9 + d.r * 0.1);
  }
}
function drawRain(b, now) { // 진짜로 내리는 비(옅게). 물방울이 다가오면 더 세짐
  const W2 = WATER, heavy = G.notes.some(n => n.kind === 'drop' && !n.state && b > n.b - 4 && b < n.b + 0.3);
  const want = heavy ? 110 : 45;
  while (W2.rain.length < want) W2.rain.push({ x: Math.random() * (W + 200) - 100, y: Math.random() * H, v: 9 + Math.random() * 6, l: 10 + Math.random() * 14 });
  if (W2.rain.length > want) W2.rain.length = want;
  g.save(); g.strokeStyle = 'rgba(221, 219, 218,.28)'; g.lineWidth = 1.5; g.beginPath();
  for (const r of W2.rain) { r.y += r.v; r.x -= r.v * 0.18; if (r.y > H) { r.y = -20; r.x = Math.random() * (W + 200) - 50; } g.moveTo(r.x, r.y); g.lineTo(r.x + r.l * 0.18, r.y - r.l); }
  g.stroke(); g.restore();
}
function drawWet(now) {
  const fk = WATER.flash ? (now - WATER.flash) / 260 : 1;
  if (fk < 1) { g.save(); g.fillStyle = `rgba(232, 231, 229,${0.14 * (1 - fk)})`; g.fillRect(0, 0, W, H); g.restore(); } // 줄에 물이 맺히면 화면 가장자리가 젖어 보임(흔들어야 한다는 신호)
  const w = WATER.wet; if (w < 0.02) return;
  g.save();
  const gr = g.createRadialGradient(GEO.cx, GEO.cy, Math.min(W, H) * 0.3, GEO.cx, GEO.cy, Math.max(W, H) * 0.75);
  gr.addColorStop(0, 'rgba(98, 100, 118,0)'); gr.addColorStop(1, `rgba(98, 100, 118,${0.45 * w})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // 화면(유리)에 맺힌 물방울
  for (let k = 0; k < 18; k++) { const h1 = hash(k * 7.7), h2 = hash(k * 3.3 + 1), edge = h2 < .5;
    const x = edge ? (h1 < .5 ? h1 * W * 0.25 : W - (h1 - .5) * W * 0.25) : h1 * W, y = edge ? h2 * 2 * H : (h1 < .5 ? h2 * H * 0.15 : H - h2 * H * 0.12);
    const r = 4 + hash(k * 1.9) * 9, sl = (now / 1000 * (8 + k % 5)) % 30 * (k % 3 === 0 ? 1 : 0);
    g.globalAlpha = w * (0.5 + hash(k) * 0.4); drawWater(x, y + sl, r); }
  g.restore();
}
function drawTiming(now) {
  if (G.lead) return; // 따라 하기 중엔 설명 자리를 비움 // 타이밍 막대(아래 가운데): 가운데 노란 칸 = 딱 맞음, 왼쪽 = 빠름, 오른쪽 = 늦음. 판정이 좁은 빠른 레벨일수록 막대도 짧아짐(1초 = 늘 같은 길이)
  if (!TM.length) return;
  const last = TM[TM.length - 1], age = now - last.t, a = Math.max(.5, Math.min(1, (3200 - age) / 600));
  const GOOD = jw('good'), bw = Math.round(Math.min(420, W * .66) * Math.min(1, GOOD / .215) / 2) * 2, x0 = Math.round(W / 2 - bw / 2), h = 16, y0 = Math.round(H - (H < 480 ? 52 : 62)), mid = x0 + bw / 2, s = bw / 2 / GOOD, pw = Math.round(jw('perf') * s);
  const at = m => Math.round(mid + Math.max(-GOOD, Math.min(GOOD, m.dt)) * s);
  g.save(); g.globalAlpha = a;
  g.fillStyle = '#100d16'; g.fillRect(x0 - 4, y0 - 4, bw + 8, h + 8);
  g.fillStyle = '#7e8190'; g.fillRect(x0, y0, bw / 2 - pw, h);
  g.fillStyle = '#a09191'; g.fillRect(mid + pw, y0, bw / 2 - pw, h);
  g.fillStyle = '#f0c846'; g.fillRect(mid - pw, y0, pw * 2, h);
  g.fillStyle = 'rgba(16, 13, 22,.45)'; g.fillRect(mid - 1, y0, 2, h);
  TM.slice(-7, -1).forEach((m, i) => { g.fillStyle = `rgba(254, 250, 240,${.2 + i * .07})`; g.fillRect(at(m) - 1, y0, 2, h); });
  // 방금 친 자리: 크게 튀어나왔다가 자리 잡음
  const x = at(last), up = Math.round(Math.max(0, 1 - age / 160) * 8);
  g.fillStyle = '#100d16'; g.fillRect(x - 5, y0 - 10 - up, 10, h + 20 + up); g.fillStyle = '#fefaf0'; g.fillRect(x - 3, y0 - 8 - up, 6, h + 16 + up);
  g.font = '700 16px WebCrush, Galmuri11, sans-serif'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#100d16'; g.textBaseline = 'middle';
  for (const [t, c, al, tx] of [['빠름', '#cccdd1', 'right', x0 - 12], ['늦음', '#d9cdc6', 'left', x0 + bw + 12]]) { g.textAlign = al; g.strokeText(t, tx, y0 + h / 2 + 1); g.fillStyle = c; g.fillText(t, tx, y0 + h / 2 + 1); }
  g.restore();
}
// 물기 털기 처음: 멈춘 채로 잡기 → 흔들기 → 놓기를 하나씩
function drawCoach(now) {
  const c = G.coach; if (!c) return;
  const { cx, cy, R } = GEO;
  g.save(); g.fillStyle = 'rgba(19, 17, 26,.35)'; g.fillRect(0, 0, W, H); g.restore();
  const step = !S.held ? 0 : !S.charged ? 1 : 2;
  const t = ['① 줄을 꾹 잡아요', '② 잡은 채로 마음껏 흔들흔들', c.now ? '지금 놓으세요!' : '③ 놓지 말고 기다려요'][step];
  drawGauge(R * .62);
  if (c.now && step === 2) { const x = cx + RING.x, y = cy + RING.y, k = (now / 500) % 1; dotRing(x, y, R * .62, 6, '#ffffff'); g.save(); g.globalAlpha = 1 - k; dotRing(x, y, R * (.62 + .3 * k), 2, '#ffffff'); g.restore(); } // 고리가 딱 겹친 모습 그대로 멈춰서 바깥으로 퍼짐
  bubble(cx, cy - R * 1.35, t);
  if (step === 0 && !c.now) bubble(cx, cy + R * 1.35, '젖은 줄은 무거워서 안 울려요');
  // 손가락 그림 대신 화살표: 잡기 = 동그라미, 흔들기 = 위아래 화살표
  g.save(); g.strokeStyle = 'rgba(254, 250, 240,.9)'; g.lineWidth = 3;
  if (step === 1) { const o = Math.sin(now / 120) * R * 0.25, x = cx + R * 0.45; g.beginPath(); g.moveTo(x, cy - R * 0.35 + o * 0.3); g.lineTo(x, cy + R * 0.35 + o * 0.3); g.moveTo(x - 8, cy - R * 0.35 + 10 + o * 0.3); g.lineTo(x, cy - R * 0.35 + o * 0.3); g.lineTo(x + 8, cy - R * 0.35 + 10 + o * 0.3); g.moveTo(x - 8, cy + R * 0.35 - 10 + o * 0.3); g.lineTo(x, cy + R * 0.35 + o * 0.3); g.lineTo(x + 8, cy + R * 0.35 - 10 + o * 0.3); g.stroke(); }
  g.restore();
}
function coachRelease() { S.charge = 0; S.charged = false; pop('놓지 말고', '#c9cbd0', '동그라미가 다 찰 때까지 흔들어요'); }
function coachGo() { G.coachN = G.coach.n; SONG.stopAt = G.coach.n.b; G.coach = null; holdOff(); } // 다 찼으면 잡은 채로 박자가 다시 흐름: 놓는 연습은 진짜 3·2·1에 맞춰서
// '지금 놓으세요'에서 손을 뗌: 노래를 터지는 박 앞에 붙잡아 두었다가(SONG.stopAt) 떼는 순간 그 박부터 이어 감
function coachDrop() {
  let px = B.tx, py = B.ty; if (Math.hypot(px, py) < GEO.R * .12) [px, py] = toBoard(P.vX, P.vY); const l = Math.hypot(px, py), ux = l ? -px / l : 0, uy = l ? -py / l : -1;
  const n = G.coach.n; G.coach = null; S.charged = false; S.charge = 0; holdOff(); wake(1); snapTo(n.b); release(uy <= 0 ? 1 : -1, 'super', false, ux, uy); SONG.letGo();
}
// ---------- 처음 배우는 물건 따라 하기: 게시물을 안 읽어도 되게, 노래째로 느려지면서 '당기기 → 기다리기 → 놓기'를 한 줄씩 ----------
// 안 당기면 물건이 닿기 전에 스르르 멎어 기다리고, 점선 원이 딱 겹칠 때 한 번 더 스르르 멎어 '지금 놓으세요'. 해내면 다시 안 나옴
const leadKeyOf = k => 'sp-tip4-' + G.L.id + '-' + k;
const guiding = () => !!(G.coach || (G.lead && G.lead.fz)); // 안내 때문에 멈춘 상태인지(손은 받아야 함). lead.fz: 1 당길 때까지, 2 놓을 때, 3 놓을 때인데 아직 잘못 당김
function leadGo(n, k) { G.lead = { n, k, fz: 0 }; SONG.stopAt = n.b; } // 노래는 이 박 앞에서 기다렸다가 놓는 순간 이어짐
function leadDone(n, ok) { const L = G.lead; G.lead = null; wake(1); SONG.letGo(); if (!ok) return; if (n.tw === 1) return leadGo(n.mate, L.k); localStorage.setItem(leadKeyOf(L.k), '1'); }
function setRate(r) { // 노래와 게임을 같이 늦춤. 지금 박은 그대로 두고 한 박 길이만 바꿈
  const t = clock() - G.lat, b = (t - SONG.t0) / SONG.spb(); G.rate = r; SONG.bpm = G.bpm * r; G.spb = 60 / SONG.bpm; G.t0 = SONG.t0 = t - b * G.spb;
}
const leadAny = n => !G.strOn || n.tw === 2 || n.kind === 'any'; // 세기를 안 보는 물건
function leadPull() { // 지금 당긴 게 맞는지: 'ok' | 'none' 아직 | 'way' 다른 쪽 | 'more' 더 | 'less' 덜
  const n = G.lead.n, pn = Math.abs(P.pull) / GEO.PM; if (P.kb || n.kind === 'kid') return 'ok'; if (pn < .07) return 'none';
  if (TRI ? S.ax !== (n.ax || 0) : (P.pull > 0) !== ((n.dir || 1) === 1)) return 'way';
  return leadAny(n) ? (pn < .2 ? 'more' : 'ok') : n.str === 's' ? (pn < HARD ? 'more' : 'ok') : pn >= HARD ? 'less' : 'ok';
}
// 슬로우 모션: 멈출 자리가 가까울수록 느려져서 뚝 끊기지 않고 스르르 멎음. 거의 멎으면(CRAWL) 그때 시계를 붙잡음(holdOn). 노래도 같이 느려지며 작아짐
// 사용자: 느려지는 건 '지금 놓으세요' 때만. 그 전엔 제 빠르기, 멈출 자리 BRAKE박 앞에서부터 고르게 줄어듦
const CRAWL = .03, BRAKE = .45, stopAhead = left => Math.min(1, Math.sqrt(Math.max(0, left) / BRAKE)), NOWAT = .2;
const near0 = () => G.rate <= CRAWL;
function snapTo(b) { setRate(1); G.t0 = SONG.t0 = clock() - G.lat - b * G.spb; } // 귀에 들리는 박을 b로 맞춤
function wake(r) { if (G.rate < r) setRate(r); if (AU.music) AU.music.gain.value = .75; } // 손을 놓은 순간: 노래가 제 크기로 돌아오고, 빠르기는 부드럽게 되돌아감
function leadStep(b) {
  if (G.ended || (G.paused && !(G.lead && G.lead.fz)) || document.getElementById('pause').classList.contains('on')) return;
  const L = G.lead, q = L ? leadPull() : '', ok = L && (S.held || P.kb || L.n.kind === 'kid') && q === 'ok', left = L ? L.n.b - b : 0;
  if (L && G.paused) { if (L.fz === 1) { if (ok) { L.fz = 0; holdOff(); } } else L.fz = ok ? 2 : 3; return; } // 당겼으면 다시 흐름 / 겹친 채로 멎은 뒤에 손을 바꿔 잡아도 됨
  let to = 1;
  if (G.tipq) to = 0; // 게시물이 뜨기 전에도 스르르
  else if (L) to = stopAhead(ok || left < .3 ? left : left - .55); // 안 당겼으면 닿기 반 박 전에, 당겼으면 딱 겹칠 때 멎게
  else if (G.L.coach) { const n = G.coachN || (!G.coachDone && G.notes.find(n => n.kind === 'drop' && !n.state)); if (n) to = stopAhead((trOf(n) - (G.coachN ? 0 : 4.1) - b)); }
  const d = to - G.rate, r = G.tipq ? (Math.abs(d) < .01 ? to : G.rate + d * Math.min(1, FR * .14)) : G.rate + Math.max(-.14 * FR, Math.min(.08 * FR, d));
  if (r !== G.rate) { setRate(Math.max(CRAWL * .9, r)); if (AU.music) AU.music.gain.value = .75 * Math.min(1, G.rate / .35); }
  if (!near0()) return;
  if (G.tipq) { const tp = G.tipq; G.tipq = null; setRate(1); UI.tip(tp); }
  else if (L) { holdOn(); if (ok || left < .3) { G.pb = L.n.b; L.fz = ok ? 2 : 3; } else L.fz = 1; }
}
// 손을 뗐을 때: 놓을 때가 아니거나 잘못 당겼으면 벌 없이 다시. 맞으면 true(그대로 튕김)
function leadLet() {
  const L = G.lead, q = leadPull(), b = G.paused ? G.pb : beatNow(); if (q === 'none' || (G.paused && !L.fz)) return false;
  if (q !== 'ok') { pop('다시', '#c9cbd0', leadText(q)); return false; }
  if (L.n.b - b > JW.good) { pop('아직!', '#c9cbd0', P.kb ? '물건이 빈자리에 쏙 들어올 때 눌러요' : '물건이 빈자리에 쏙 들어올 때 손을 떼요'); return false; }
  if (L.fz) { L.fz = 0; holdOff(); } snapTo(L.n.b); return true; // '지금 놓으세요'를 보고 놓았으면 늘 딱 맞은 것으로(느려진 동안의 어긋남을 '빠름'으로 세지 않음)
}
// 당길 쪽(화면 기준) [가로, 세로, 말]
const leadWay = () => { const n = G.lead.n; return TRI ? (TAX === TAX4 ? [[0, 1, '아래로'], [0, -1, '위로'], [1, 0, '오른쪽으로'], [-1, 0, '왼쪽으로']] : [[0, 1, '아래로'], [.87, -.5, '오른쪽 위로'], [-.87, -.5, '왼쪽 위로']])[n.ax || 0] : ROT ? (n.dir === -1 ? [-1, 0, '왼쪽으로'] : [1, 0, '오른쪽으로']) : n.dir === -1 ? [0, -1, '위로'] : [0, 1, '아래로']; };
const leadArrow = () => { const n = G.lead.n, w = leadWay(); return TRI && TAX !== TAX4 ? ['ArrowUp', 'ArrowLeft', 'ArrowRight'][n.ax || 0] : w[0] ? (w[0] > 0 ? 'ArrowLeft' : 'ArrowRight') : w[1] > 0 ? 'ArrowUp' : 'ArrowDown'; };
const leadKeyName = () => (!leadAny(G.lead.n) && G.lead.n.str === 's' ? 'Shift+' : '') + { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[leadArrow()] + ' 키';
function leadKey(e) { // 자판: 당기는 동작이 없으니 겹칠 때 누르기만. 맞는 키를 제때 누르면 true
  const n = G.lead.n; P.kb = 1; if (e.key !== leadArrow() || (!leadAny(n) && e.shiftKey !== (n.str === 's'))) { pop('다시', '#c9cbd0', leadKeyName() + '를 눌러요'); return false; }
  return leadLet();
}
function leadText(q) {
  const n = G.lead.n, any = leadAny(n); if (q === 'more') return !any && n.str === 's' ? '더! 끝까지 당기세요' : '조금 더 당기세요'; if (q === 'less') return '너무 세요. 조금만 풀어요';
  return (n.tw === 2 ? '한 번 더! ' : '') + leadWay()[2] + (any ? '' : n.str === 's' ? ' 끝까지' : ' 살짝만') + ' 당기세요';
}
function leadSub(q) { // 말풍선 아래 작은 설명
  const n = G.lead.n; if (P.kb) return ''; if (q === 'ok') return G.lead.n.b - (G.paused ? G.pb : beatNow()) < NOWAT ? '' : '좋아요, 그대로 잡고 있어요';
  if (q === 'more' || q === 'less') return '흰 점선 자리에 거미를 맞춰요'; if (q === 'way') return '반대쪽이에요';
  if (n.tw === 1) return '실에 감긴 건 두 번 쳐야 해요. 먼저 한 번!'; if (n.tw === 2) return '바로 또 와요. 두 번째는 세기가 상관없어요';
  return leadAny(n) ? '흰 점선 자리까지 거미를 끌어요' : n.str === 's' ? '빨간 고리는 무거운 물건. 흰 점선 자리까지 쭉!' : '노란 고리는 가벼운 물건. 흰 점선 자리까지만';
}
function leadGhost(ux, uy) { // 거미를 끌어다 놓을 자리(놀이판 기준). 손으로 당긴 길이 → 거미가 실제로 가는 길이는 pointermove와 같은 식
  const L = G.lead, n = L.n; if (P.kb || ((S.held) && leadPull() === 'ok')) return;
  const R = GEO.R, d = GEO.PM * (leadAny(n) ? .5 : n.str === 's' ? .86 : .4), f = d < R * .7 ? d : R * .7 + R * .3 * (1 - Math.exp(-(d - R * .7) / (R * .3)));
  g.save(); g.globalAlpha = .65 + .35 * Math.sin(performance.now() / 180); dotRing(GEO.cx - ux * f, GEO.cy - uy * f, R * .23, 2, '#fcf6ec', 0, 1); g.restore();
  if (S.held && leadPull() === 'less') return; // 당길 쪽 화살표
  const wx = -ux, wy = -uy, o = R * (.3 + .12 * Math.sin(performance.now() / 160)), x0 = GEO.cx + wx * o, y0 = GEO.cy + wy * o, x1 = x0 + wx * R * .5, y1 = y0 + wy * R * .5, s = R * .14;
  g.save(); g.setLineDash([]); g.lineCap = 'square'; for (const [c, l] of [['#28242f', 12], ['#fcf6ec', 6]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1 - wx * s - wy * s, y1 - wy * s + wx * s); g.lineTo(x1, y1); g.lineTo(x1 - wx * s + wy * s, y1 - wy * s - wx * s); g.stroke(); } g.restore();
}
function drawLead(now) {
  const L = G.lead; if (!L || (G.paused && !L.fz)) return;
  const { cx, cy, R } = GEO, n = L.n, w = leadWay(), q = S.held || P.kb ? leadPull() : 'none', y = w[1] < 0 && !(TRI && w[0]) ? Math.max(120, cy - R * 1.6) : Math.min(lowY(), cy + R * 1.75), touch = n.b - (G.paused ? G.pb : beatNow()) < NOWAT;
  if (n.kind === 'kid') return bubble(cx, Math.min(lowY(), cy + R * 1.5), touch ? (P.kb ? '지금 스페이스!' : '지금 누르세요!') : '꼬마가 빈자리에 쏙 들어오면 화면을 눌러요');
  bubble(cx, y, q !== 'ok' ? leadText(q) : touch ? (P.kb ? `지금 ${leadKeyName()}!` : '지금 놓으세요!') : P.kb ? `물건이 빈자리에 쏙 들어오면 ${leadKeyName()}` : '물건이 빈자리에 쏙 들어오면 놓으세요');
  const sub = leadSub(q); if (sub) { const fs = Math.min(18, W / 24); g.save(); g.font = `700 ${fs}px WebCrush, Galmuri11, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#100d16'; g.strokeText(sub, cx, y + 48); g.fillStyle = '#fcf6ec'; g.fillText(sub, cx, y + 48); g.restore(); }
}
const DROPS = new Map();
function drawWater(x, y, r) { // 맺힌 물방울(도트): 위가 뾰족하고 아래가 무거운 모양, 터진 물과 같은 색·빛
  const u = pxU(), q = Math.max(1, Math.round(r / u * 2) / 2);
  if (!DROPS.has(q)) {
    const w = Math.ceil(q) * 2 + 3, h = Math.ceil(q * 2.5) + 3, c = document.createElement('canvas'), k = c.getContext('2d'), X = (w - 1) / 2, Y = h - 2 - q; c.width = w; c.height = h;
    const inn = (i, j) => { const dy = j - Y, dx = Math.abs(i - X); return dy >= 0 ? Math.hypot(dx, dy) <= q + .2 : dx <= (q + .2) * Math.pow(Math.max(0, 1 + dy / (q * 1.55)), .8) - (dy < -q * 1.55 ? 9 : 0); };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inn(i, j)) { const e = !inn(i - 1, j) || !inn(i + 1, j) || !inn(i, j - 1) || !inn(i, j + 1); k.fillStyle = e ? (i - X + (j - Y) * .8 < q * .35 ? '#f6f8fc' : '#8c98b6') : 'rgba(168, 184, 216,.34)'; k.fillRect(i, j, 1, 1); }
    if (q >= 2) { k.fillStyle = '#fff'; k.fillRect(Math.round(X - q * .45), Math.round(Y - q * .1), 1, Math.max(1, Math.round(q * .4))); }
    c.X = X; c.Y = Y; DROPS.set(q, c);
  }
  const c = DROPS.get(q); g.save(); g.imageSmoothingEnabled = false; g.drawImage(c, (Math.round(x / u) - Math.round(c.X)) * u, (Math.round(y / u) - Math.round(c.Y)) * u, c.width * u, c.height * u); g.restore();
}
// 아직 안 부딪힌 물건이 박자 b에 있어야 할 자리와 속도. 손 뗀 뒤 거미가 닿기까지 걸리는 0.08초를 더해 만날 자리에 옴
const REACH = .08, fallT = () => (G.L && G.L.fall || Math.max(120 / G.L0bpm, 1.5)) / (G.spd > 1 ? Math.sqrt(G.spd) : G.spd || 1); // 화면 끝에서 거미까지 오는 시간(초). 레벨의 fall로 더 빠르게
function itemPos(n, b) { // 자리는 박자 b만으로 정해짐: 한 박 길이는 늘 원래 빠르기(SP)로. G.spb는 슬로우 모션 때 수십 배로 늘어나서, 곱하면 흔들림 위상이 널뛰어 물건이 발작함
  const { cx, cy, R } = GEO, heavy = n.str === 's', SP = 60 / G.bpm, RE = REACH * G.rr, T = fallT() * (n.fs || 1), f = 1 - ((n.b - b) * SP + RE) / T, ph = b * SP; // n.fs = 7장 제각각: 물건마다 내려오는 시간이 다름
  const sway = heavy || TRI ? 0 : Math.sin(ph * 3.3 + n.b) * R * 0.1 * Math.max(0, 1 - f * .7), rot = heavy ? 0 : Math.sin(ph * 4.5 + n.b) * 0.45, D = ampOf(n.str) + R * 0.12;
  const dir = n.dir || 1, ty = cy - dir * D;
  if (n.tw === 2) { // 한 번 맞고 살짝 떴다가 다음 박에 다시 내려옴(던져 올린 물건처럼 포물선)
    const o = n.from; if (!o) return { x: cx, y: ty, rot: 0, f: -1 };
    const u = (b - o.b) * SP / ((n.b - o.b) * SP + RE);
    const A = TRI ? TAX[n.ax || 0] : { x: 0, y: -dir }, room = Math.min(cx / (Math.abs(A.x) || 1e-9), cy / (Math.abs(A.y) || 1e-9)) - D - R * .25, hop = Math.min(R * 2.6, Math.max(R * .8, room * 4)) * u * (1 - u); // A = 온 쪽. 그쪽으로 튀었다가 되돌아옴(좁은 화면에서는 화면 안에서만)
    return { x: o.x + (cx + A.x * D - o.x) * u + A.x * hop, y: o.y + (cy + A.y * D - o.y) * u + A.y * hop, rot: o.rot + (heavy ? .8 : 2.4) * Math.sin(u * Math.PI / 2), f: Math.max(0, u) };
  }
  if (TRI) { // 던져진 듯 포물선(위·아래는 곧게). 어느 쪽에서 오든 화면 바로 밖에서 출발해야 보이는 시간이 같음
    const u = TAX[n.ax || 0], arc = Math.abs(u.x) > .1 ? R * 2.2 : 0, m = R * .3, side = (u.x > 0 ? W - cx : cx) + m, end = u.y > 0 ? H - cy + m - arc : cy + m + arc;
    const far = Math.min(side / (Math.abs(u.x) || 1e-9), end / (Math.abs(u.y) || 1e-9)) - D, k = 1 - f, q = k * Math.abs(k), go = far * (far < R * 1.5 ? q : k); // 좁은 화면 옆쪽은 칠 자리가 가장자리에 붙어 있어, 빨리 들어와 천천히 다가오게
    return { x: cx + u.x * (D + go), y: cy + u.y * (D + go) + q * arc, rot, f };
  }
  if (n.sud) { // 갑자기 떨어지는 것: 위에 매달려 흔들리다, 떨어지기 직전 부르르 떨고 뚝
    const y0 = hangY(n), h = b - (n.b - n.sud), u = h * SP / (n.sud * SP + RE), inn = Math.min(1, (h + n.hang) / .35);
    if (h < 0) { const k = Math.max(0, 1 + h / .6); return { x: cx + Math.sin(ph * 55) * R * .035 * k, y: y0 - (1 - inn) * (1 - inn) * R * 1.2, rot: Math.sin(ph * 4) * .12 * (1 - k) + Math.sin(ph * 48) * .1 * k, f: inn < 0 ? -1 : 0 }; }
    return { x: cx, y: y0 + (ty - y0) * (.2 * u + .8 * u * u), rot: heavy ? 0 : u * .5, f: u };
  }
  if (ROT) return { x: cx + Math.min(R * 1.7 * (heavy ? 1.15 : 1), cx - 140) * (1 - f * f), y: (dir > 0 ? -R * .5 : H + R * .5) * (1 - f) + ty * f, rot: rot + Math.PI / 2, f }; // 옆줄: 옆으로 오면서 위에서 아래로 떨어짐(위쪽 글자·체력 밑으로는 안 지나가게)
  if (dir > 0) return { x: cx + sway, y: -R * .5 + (ty + R * .5) * (heavy ? .35 * f + .65 * f * f : f), rot, f }; // 무거운 건 점점 빨라짐
  return { x: cx + sway, y: H + R * .5 + (ty - H - R * .5) * (1.5 * f - .5 * f * f), rot, f }; // 아래에서 던져 올린 건 점점 느려짐
}
const hangY = n => Math.max(GEO.R * .45, Math.min(GEO.R * .8, GEO.cy - GEO.R * 2.2));
function itemOf(n) { return n.item || (n.item = n.kind === 'any' ? G.st.leaf.any : G.st.leaf[n.str === 's' ? 's' : 'w']); }
function itemW(n) { return GEO.R * (n.str === 's' ? 0.44 : 0.38); }
function itemAt(n, b) {
  const e = .01, p = itemPos(n, b), a = itemPos(n, b - e), c = itemPos(n, b + e), k = 1 / (2 * e * G.spb);
  return { x: p.x, y: p.y, rot: p.rot, vx: (c.x - a.x) * k, vy: (c.y - a.y) * k, w: itemW(n), item: itemOf(n) };
}
const colOf = n => n.tw === 2 ? '#fcf6ec' : n.str === 's' ? '#c23039' : '#ffd84a'; // 빨강 = 힘껏, 노랑 = 살살, 흰색 = 아무 세기나(딱딱의 두 번째)
function litRing(x, y, r, col) { g.save(); g.globalAlpha = .34; pxDisc(x, y, r, col); g.restore(); dotRing(x, y, r + 5, 3, '#ffffff'); } // '지금'
// 과녁 자리 = 손을 떼야 하는 바로 그 박에 물건이 있는 곳. 예전엔 0.08초 뒤 부딪히는 곳에 그려서, 제때인데도 물건이 아직 과녁 밖에 있었음
const aimPos = n => itemPos(n, trOf(n)), inTime = left => Math.abs(left) <= JW.perf;
const OUTL = new Map();
function outlined(n, col, fill = 0) { // 물건 모양의 빈자리: 바깥 한 줄만 남긴 도트
  const key = n + col + fill; if (OUTL.has(key)) return OUTL.get(key); const i = img(n); if (!i.naturalWidth) return null;
  const k = 3, w = i.naturalWidth + k * 2, h = i.naturalHeight + k * 2, c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d');
  for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) q.drawImage(i, k + x, k + y);
  q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out'; for (let a = 0; a < 3; a++) q.drawImage(i, k, k); if (fill) { q.globalCompositeOperation = 'destination-over'; q.globalAlpha = fill; const m = document.createElement('canvas'); m.width = w; m.height = h; const z = m.getContext('2d'); z.drawImage(i, k, k); z.globalCompositeOperation = 'source-in'; z.fillStyle = col; z.fillRect(0, 0, w, h); q.drawImage(m, 0, 0); } // fill: 속을 옅게 채움(작은 꼬마는 테두리만으로는 안 보임)
  c.k = k; OUTL.set(key, c); return c;
}
function drawSlot(n, p, w, col, a) { // 물건이 여기에 꼭 들어맞는 순간 = 놓을 때
  const c = outlined(itemOf(n), col); if (!c) return; const s = w / (c.width - c.k * 2);
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha *= a; g.translate(p.x, p.y); g.rotate(Math.round(p.rot / (Math.PI / 12)) * Math.PI / 12); g.drawImage(c, -c.width * s / 2, -c.height * s / 2, c.width * s, c.height * s); g.restore();
}
function drawFall(n, b, now) {
  if (n.state) return; // 부딪힌 뒤는 drawBodies
  const { cx, cy, R } = GEO, p = itemPos(n, b), w = itemW(n), isNext = n === G.nextFall, heavy = n.str === 's';
  if (p.f < 0) return;
  if (n.fs < .9 && !n.sud) { const d = n.dir || 1, l = w * (1.5 - n.fs), a = Math.min(1, p.f * 4) * .55; for (const k of [-1, 0, 1]) pxLine(p.x + k * w * .3, p.y - d * (w * .55 + l * (k ? .55 : 1)), p.x + k * w * .3, p.y - d * w * .55, 1, `rgba(252,246,236,${a})`); } // 빠른 것은 뒤에 바람 줄
  if (n.tw === 2) { // 풀린 실이 줄에 이어진 채 늘어났다가 되당겨짐
    const x0 = cx + B.x, y0 = cy + B.y, mx = (x0 + p.x) / 2 + (p.y - y0) * .1, my = (y0 + p.y) / 2 - (p.x - x0) * .1;
    g.save(); g.globalAlpha = .75; pxThread(Array.from({ length: 13 }, (_, i) => { const t = i / 12, v = 1 - t; return [v * v * x0 + 2 * v * t * mx + t * t * p.x, v * v * y0 + 2 * v * t * my + t * t * p.y]; }), '#fcf6ec'); g.restore();
  }
  if (n.sud) { // 매달린 실. 끊기면 남은 실이 위로 말려 올라감
    const h = b - (n.b - n.sud), y = h < 0 ? p.y - w * .4 : (hangY(n) - w * .4) * (1 - h / .4);
    if (y > 0) { g.save(); g.globalAlpha = .8; pxThread([[cx, 0], [h < 0 ? p.x : cx + Math.sin(h * 30) * R * .04, y]], '#fcf6ec'); g.restore(); }
  }
  // 폴리리듬: 다음다음 것의 과녁도 미리 옅게(방향이 반 박 만에 바뀌어서)
  if (!isNext && G.L.per && n.tw !== 2 && G.nextFall && n === G.notes.find(m => !m.state && m !== G.nextFall && falls(m))) { const t = aimPos(n), left = trOf(n) - b; g.save(); const col = heavy ? '#ee625d' : colOf(n); g.globalAlpha = .38; pxRing(t.x, t.y, w * .62, 3, col); pxRing(t.x, t.y, w * .62 + Math.max(0, left) * R * .2, 3, col, DASH); g.restore(); }
  if (!isNext) { // 아직 칠 차례가 아닌 것도 살살/힘껏 색은 은은하게 미리 보임(사용자 요청). 과녁·점선 원은 칠 차례에만
    glow(p.x, p.y, w * 1.1, colOf(n), .6);
    if (n.tw === 1) drawWrap(itemOf(n), p.x, p.y, w * .85, p.rot, .7); else drawImg(itemOf(n), p.x, p.y, w * (n.sud ? 1 : .8), p.rot, n.sud ? .75 : .6); return; }
  const u = TRI ? TAX[n.ax || 0] : { x: 0, y: -(n.dir || 1) }, aim = aimPos(n), tx = aim.x, ty = aim.y, left = trOf(n) - b, near = Math.max(0, 1 - Math.abs(left) * 2.5), col = colOf(n), ring = heavy && n.tw !== 2 ? '#ee625d' : col; // 어두운 빨강은 가는 선으로 그리면 안 보여서 고리만 밝게
  // 과녁: 물건이 제 모양 빈자리에 들어맞고, 줄어드는 고리가 안쪽 고리에 겹칠 때 놓기. CRUSH가 나는 동안은 과녁 속이 환하게 참
  if (inTime(left)) litRing(tx, ty, w * .62, ring); else drawSlot(n, aim, w, ring, .75 + near * .25);
  g.save(); g.globalAlpha = .55 + near * .45; pxRing(tx, ty, w * .62, 3 + near * 3, ring);
  if (G.lead && G.lead.n === n) leadGhost(u.x, u.y);
  if (G.lead && G.lead.n === n && G.lead.fz === 2) { const k = (now / 500) % 1; g.save(); g.globalAlpha = 1 - k; dotRing(tx, ty, w * .62 * (1 + .6 * k), 2, '#ffffff'); g.restore(); } // 따라 하기: 겹친 채로 멈춰 바깥으로 퍼짐
  if (left > -.2) { g.globalAlpha = .9; pxRing(tx, ty, w * .62 + Math.max(0, left) * R * .2, 3, ring, DASH); } g.restore();
  glow(p.x, p.y, w * (heavy ? 1.15 : 1.05), col, .8);
  if (n.tw === 1) drawWrap(itemOf(n), p.x, p.y, w, p.rot, 1); else drawImg(itemOf(n), p.x, p.y, w, p.rot, 1);
}
// 실에 감긴 물건('두 번 쳐야 함'). 감긴 동안 물건은 어둡게 가라앉고 그 위로 흰 실이 굵게 감겨, 하얀 물건에서도 또렷함. 첫 박에 실이 풀리면 원래 색으로 돌아옴
const WRAP = new Map();
function wrapped(n) {
  if (WRAP.has(n)) return WRAP.get(n); const i = img(n); if (!i.naturalWidth) return null;
  const iw = i.naturalWidth, ih = i.naturalHeight, k = 12, w = iw + k * 2, h = ih + k * 2, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(i, k, k); const im = x.getImageData(0, 0, w, h), d = im.data, on = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && src[Y * w + X], src = new Uint8Array(w * h), fat = new Uint8Array(w * h), silk = new Uint8Array(w * h);
  for (let q = 0; q < w * h; q++) src[q] = d[q * 4 + 3] > 110 ? 1 : 0;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) for (let v = -3; v <= 3 && !fat[Y * w + X]; v++) for (let u = -3; u <= 3; u++) if (u * u + v * v < 11 && on(X + u, Y + v)) { fat[Y * w + X] = 1; break; } // 실은 물건보다 조금 바깥까지
  const cx = w / 2, cy = h / 2, r = Math.max(iw, ih) / 2;
  const dot = (X, Y, t, free) => { for (let v = 0; v < t; v++) for (let u = 0; u < t; u++) { const a = Math.round(X) + u, b = Math.round(Y) + v; if (a > 0 && b > 0 && a < w - 1 && b < h - 1 && (free || fat[b * w + a])) silk[b * w + a] = 1; } };
  let N = 0, mx = 0, my = 0, xx = 0, yy = 0, xy = 0; for (let q = 0; q < w * h; q++) if (src[q]) { const X = q % w, Y = q / w | 0; N++; mx += X; my += Y; xx += X * X; yy += Y * Y; xy += X * Y; }
  mx /= N; my /= N; const axis = Math.atan2(2 * (xy / N - mx * my), (xx / N - mx * mx) - (yy / N - my * my)) / 2, thin = N < r * r * 2; // 가늘고 긴 물건(열쇠·숟가락·지팡이 사탕)은 굵은 실이 모양을 다 가려서, 길이에 가로질러 가늘게 감음
  const turns = thin ? [-.8, -.45, -.1, .25, .6].map(o => [axis + Math.PI / 2 - .3, o, 3]) : [[-.42, -.62, 3], [-.42, -.2, 4], [-.42, .2, 4], [-.42, .62, 3], [.62, -.38, 2], [.62, .4, 2]]; // 비스듬히 배를 두른 실 네 줄 + 엇갈린 가는 실 두 줄
  for (const [ang, off, t] of turns) {
    const ux = Math.cos(ang), uy = Math.sin(ang); for (let s = -r * 1.2; s <= r * 1.2; s += .4) { const o = off * r + (1 - (s / r) ** 2) * r * .16; dot(cx + ux * s - uy * o, cy + uy * s + ux * o, t); } }
  let ty = 0; while (ty < h - 1 && !fat[ty * w + Math.round(cx)]) ty++; // 맨 위의 매듭: 고리 둘과 늘어진 끝
  for (let a = 0; a < 6.3; a += .08) for (const q of [-1, 1]) dot(cx + q * (6 + Math.cos(a) * 5) - 1, Math.max(5, ty) - 1 + Math.sin(a) * 3.4 - q * Math.cos(a), 2, 1);
  dot(cx - 2, Math.max(4, ty - 2), 4, 1);
  for (let q = 0; q < w * h; q++) { const X = q % w, Y = q / w | 0, o = q * 4;
    if (silk[q]) { const sh = Y < h - 1 && !silk[q + w]; d[o] = sh ? 205 : 255; d[o + 1] = sh ? 196 : 250; d[o + 2] = sh ? 214 : 242; d[o + 3] = 255; continue; }
    const near = (X && silk[q - 1]) || (X < w - 1 && silk[q + 1]) || (Y && silk[q - w]) || (Y < h - 1 && silk[q + w]);
    if (near) { d[o] = 20; d[o + 1] = 15; d[o + 2] = 28; d[o + 3] = 255; } else if (src[q]) { let e = 0; for (let v = -2; v <= 2 && !e; v++) for (let u = -2; u <= 2; u++) if (!on(X + u, Y + v)) { e = 1; break; } if (!e) { d[o] = d[o] * .7 + 10; d[o + 1] = d[o + 1] * .66 + 8; d[o + 2] = d[o + 2] * .7 + 16; } } }
  x.putImageData(im, 0, 0); c.k = k; WRAP.set(n, c); return c;
}
function drawWrap(n, x, y, w, rot, a) {
  const c = wrapped(n); if (!c) return; const z = w / (c.width - c.k * 2);
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha *= a; g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(c, -c.width * z / 2, -c.height * z / 2, c.width * z, c.height * z); g.restore();
}
function drawBodies(now) { for (const b of PHY.bodies) { if (b.t > 90) continue; if (!b.hit) glow(b.x, b.y, b.w * 1.05, colOf(b.n), .7); if (b.n.tw === 1 && !b.hit) { drawWrap(b.item, b.x, b.y, b.w, b.rot, 1); continue; } drawImg(b.item, b.x, b.y, b.w * (b.hit && b.t < .12 ? 1.15 : 1) * (1 - .5 * (b.fade || 0)), b.rot, 1 - (b.fade || 0)); } }
// 꼬마 거미: 받으면 먼저 줄의 한 점에 실로 매달린 추. 실 길이는 그대로 두고 늘 화면 아래로 당겨지므로, 줄이 어느 쪽으로 놓였든 아래로 늘어지고 줄이 튕기면 따라 흔들림
function babyHang(bb) { // 처음 매달릴 자리: 받은 차례대로 가닥을 번갈아, 내 거미와 가까운 쪽부터. 앞 꼬마가 아직 거기 있으면 한 칸 바깥
  const gv = grav(), R = GEO.R, all = STR.map((q, k) => { const x = GEO.cx - q.ax, y = GEO.cy - q.ay, l = Math.hypot(x, y); return { k, l, up: (x * gv[0] + y * gv[1]) / l }; }).sort((a, z) => Math.abs(a.up) - Math.abs(z.up) || z.k - a.k), ok = all.filter(v => v.up <= .7).slice(0, 2), v = ok[bb.i % ok.length] || all[0]; // 위로 뻗은 세로줄은 내려갈 길이 없어서 안 씀
  const c0 = R * (Math.abs(v.up) > .7 ? .5 : .46), st = R * .34, max = Math.max(0, Math.floor((v.l * .8 - c0) / st)), sd = bb.i % 2 ? -1 : 1, near = s => G.babies.some(o => o !== bb && o.k === v.k && !(o.m > 3) && Math.abs(o.s - s) * v.l < st * .9);
  let j = 0, s = 0; for (; j <= max; j++) { s = 1 - (c0 + st * j) / v.l; if (!near(s)) break; }
  Object.assign(bb, { k: v.k, s: Math.max(.08, s), L: R * .24, sd, key: PHY.key, x: null, m: 0, c: 0 });
}
// 각도(th)와 도는 빠르기(om)만 가지고 계산함: 몸 자리로 속도를 되짚어 구하면, 줄에 닿아 밀려난 거리가 그대로 속도가 되어 프로펠러처럼 돌았음
function babyStep(dt) {
  if (!G.babies.length || !STR.length) return;
  const gv = grav(), p = [gv[1], -gv[0]], N = 6, h = dt / N, G2 = 1500 * U1(), TOP = 1.25; // p = 화면 오른쪽, TOP = 가장 크게 흔들리는 각도
  for (const bb of G.babies) {
    if (bb.m === 7) continue; if (bb.key !== PHY.key) { if (bb.m > 1) bb.key = PHY.key; else babyHang(bb); } if (bb.m > 1) { crawlStep(bb, G.paused ? 0 : dt); continue; } const L = bb.L, [hx, hy] = strPt(bb.k, bb.s), q = STR[bb.k];
    if (bb.x === null) Object.assign(bb, { th: 0, om: 0, hx, hy, pv: 0 });
    let tx = GEO.cx + B.x - q.ax, ty = GEO.cy + B.y - q.ay; { const l = Math.hypot(tx, ty) || 1, z = tx * gv[0] + ty * gv[1] < 0 ? -1 : 1; tx *= z / l; ty *= z / l; } // 그 자리에서 아래로 내려가는 줄의 방향
    const down = tx * gv[0] + ty * gv[1], fi = Math.atan2(tx * p[0] + ty * p[1], down), gap = .46;
    if (Math.abs(fi) > .5) bb.sd = -Math.sign(fi); const rest = down > .3 && bb.sd * fi > -gap ? Math.max(-1, Math.min(1, fi + bb.sd * gap)) : 0; // 줄에 몸이 닿으면 비켜서 매달림
    if (h) {
      const v = ((hx - bb.hx) * p[0] + (hy - bb.hy) * p[1]) / dt, push = Math.max(-2.5, Math.min(2.5, (v - bb.pv) / L * .35)); bb.pv = v; bb.om -= push * Math.cos(bb.th); // 매달린 줄이 옆으로 확 움직이면 그만큼 뒤로 처짐
      for (let i = 0; i < N; i++) { bb.om = (bb.om - G2 / L * Math.sin(bb.th - rest) * h) * Math.exp(-2.6 * h); bb.om = Math.max(-7, Math.min(7, bb.om)); bb.th += bb.om * h; if (Math.abs(bb.th) > TOP) { bb.th = TOP * Math.sign(bb.th); bb.om *= -.3; } }
    }
    const c = Math.cos(bb.th), n = Math.sin(bb.th); Object.assign(bb, { hx, hy, x: hx + (gv[0] * c + p[0] * n) * L, y: hy + (gv[1] * c + p[1] * n) * L });
    if (bb.fly) kidFly(bb, dt); else if (!G.paused) hangStep(bb, dt);
  }
}
// ---------- 구한 꼬마가 제 발로 집에 가는 길 ----------
// 매달려 한숨 돌림(m 0) → 실을 타고 올라감(1) → 줄에 올라섬(2) → 줄을 따라 기어감(3) → 기둥 모서리를 돎(4) → 기둥을 타고 내려감(5) → 기둥 끝에서 실을 뽑아 화면 아래로(6) → 끝(7)
// 발이 미끄러지지 않게 다리 순서는 간 거리로 정하고(18칸에 한 바퀴), 반 박 종종종 가다 반 박 멈춰 두리번거림
const KOFF = 13, kidU = () => GEO.R * .0054; // 몸 가운데에서 발바닥까지(칸)
// 꼬마끼리 겹치지 않게: 앞에 다른 꼬마가 있으면 기다렸다 감. 매달린 꼬마는 줄이 빌 때 올라감
function kidNear(bb) {
  const R = GEO.R, q = STR[bb.k], gv = grav(), x = GEO.cx - q.ax, y = GEO.cy - q.ay, side = Math.abs(x * gv[0] + y * gv[1]) > .7 * Math.hypot(x, y); // side = 세로줄: 매달린 꼬마가 길을 막으므로 뒤에서 기다림
  return G.babies.some(o => { if (o === bb || o.k !== bb.k || o.fly || o.x == null || o.m === 7) return false;
    if (bb.m === 0) return o.m > 0 && o.m < 4 && !(side && o.s > bb.s) && Math.hypot(o.x - bb.hx, o.y - bb.hy) < R * (o.s > bb.s ? .9 : .5);
    if (side && bb.m === 3 && o.m < 3) return o.s < bb.s && Math.hypot(o.x - bb.x, o.y - bb.y) < R * .46;
    return (o.m > bb.m || (o.m === bb.m && (bb.m === 3 ? o.s < bb.s : o.w > bb.w))) && Math.hypot(o.x - bb.x, o.y - bb.y) < R * .46; });
}
function hangStep(bb, dt) { if (!STR[bb.k]) return; bb.c += dt / G.spb; if (bb.m === 0 && bb.c > 1.1 && Math.abs(bb.th) < .45 && !kidNear(bb)) { bb.m = 1; bb.c = 0; bb.L0 = bb.L; } else if (bb.m === 1) { const k = Math.min(1, bb.c / .7), min = GEO.R * .09; bb.L = bb.L0 + (min - bb.L0) * k; bb.ph = (bb.ph || 0) + dt * 2.6; if (k === 1) crawlStart(bb); } }
function crawlStart(bb) {
  const gv = grav(), q = STR[bb.k], P = postOf(q), t = [P.tx, P.ty], u = kidU(), v = t[0] * gv[0] + t[1] * gv[1]; let d, top = false;
  if (Math.abs(v) > .7) d = [gv[1] * bb.sd, -gv[0] * bb.sd]; // 세로줄: 줄 옆에 붙어 내려가 아래 기둥 위를 걸음
  else { d = [P.nx, P.ny]; if (d[0] * gv[0] + d[1] * gv[1] < 0) d = [-d[0], -d[1]]; // 옆으로 뻗은 줄: 기둥의 아래쪽으로
    const x = P.x + t[0] * (P.e + u * 26), y = P.y + t[1] * (P.e + u * 26); top = x > 0 && x < W && y > 0 && y < H; } // 기둥 바깥쪽이 보이면 줄 위로 걸어 바깥쪽으로, 화면 끝이면(휴대폰) 줄 밑에 매달려 안쪽으로
  Object.assign(bb, { m: 2, c: 0, d, top, dist: 0, hold: 0, bx: bb.x, by: bb.y, ba: Math.atan2(gv[0], gv[1]) * -1, an: null });
}
function ropeAt(bb, s) { // 줄의 s 자리와 그 자리에서 꼬마가 디디는 쪽(줄에 직각)
  const [x, y] = strPt(bb.k, s), [a, b] = strPt(bb.k, Math.min(1, s + .03)), [c, e] = strPt(bb.k, Math.max(0, s - .03)), l = Math.hypot(a - c, b - e) || 1, w = bb.top ? -1 : 1; let nx = -(b - e) / l, ny = (a - c) / l; if ((nx * bb.d[0] + ny * bb.d[1]) * w < 0) { nx = -nx; ny = -ny; }
  return { x: x + nx * 2, y: y + ny * 2, nx, ny, hx: (c - a) / l, hy: (e - b) / l };
}
const angN = (nx, ny) => Math.atan2(nx, -ny), angMix = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; // 디디는 쪽 → 그림이 돌 각도
function crawlStep(bb, dt) {
  const R = GEO.R, u = kidU(), gv = grav(), q = STR[bb.k]; if (!q) { bb.m = 7; return; } const P = postOf(q), t = [P.tx, P.ty], d = bb.d, sg = bb.top ? 1 : -1, off = KOFF * u; bb.c += dt / G.spb;
  const beat = (bb.c + (bb.i % 2) * .5) % 1, go = bb.hold > 0 || (bb.m !== 4 && bb.m !== 6 && kidNear(bb)) ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, beat / .66))) ** .7, sp = R * .95 / G.spb * go * dt; bb.hold = Math.max(0, bb.hold - dt);
  const set = (x, y, nx, ny, hx, hy) => { bb.x = x + nx * off; bb.y = y + ny * off; bb.a = angN(nx, ny); bb.dir = hx * -ny + hy * nx >= 0 ? 1 : -1; bb.go = go > .05; };
  if (bb.m === 2 || bb.m === 3) {
    const L = Math.hypot(GEO.cx + B.x - q.ax, GEO.cy + B.y - q.ay), s1 = (P.e + (bb.top ? 0 : off)) / L; // 여기까지 오면 기둥
    if (bb.m === 3) { const i = Math.max(1, Math.min(SN, Math.round(bb.s * (SN + 1)))), v = Math.hypot(q.uv[i], q.wv[i]) + Math.hypot(B.vx, B.vy) * bb.s; if (v > R * 7) bb.hold = .22; bb.s -= sp / L; bb.dist += sp / u; } // 줄이 확 튕기면 떨어지지 않게 꼭 붙듦
    const o = ropeAt(bb, Math.max(bb.s, s1)); set(o.x, o.y, o.nx, o.ny, o.hx, o.hy);
    if (bb.m === 2) { const k = Math.min(1, bb.c / .4), e = k * k * (3 - 2 * k), hop = Math.sin(Math.PI * k) * R * .1 * (bb.top ? 1 : 0); bb.x = bb.bx + (bb.x - bb.bx) * e + t[0] * hop; bb.y = bb.by + (bb.y - bb.by) * e + t[1] * hop; bb.a = angMix(bb.ba, bb.a, e); bb.go = true; bb.dist += dt * 60; if (k === 1) { bb.m = 3; bb.c = 0; } }
    else if (bb.s <= s1) Object.assign(bb, { m: 4, w: 0, tn: 0 });
    return;
  }
  const n0 = [d[0] * -sg, d[1] * -sg], n1 = [t[0] * sg, t[1] * sg], C = [P.x + t[0] * P.e * sg, P.y + t[1] * P.e * sg]; // C = 꺾이는 모서리
  if (bb.m === 4) {
    if (bb.w < 1) { bb.w = Math.min(1, bb.w + (bb.top ? sp / (P.e * 2) : 1)); bb.dist += sp / u; const w = (1 - bb.w) * P.e * 2; if (bb.top) { set(C[0] - t[0] * w + n0[0] * 2, C[1] - t[1] * w + n0[1] * 2, n0[0], n0[1], t[0], t[1]); return; } }
    bb.tn = Math.min(1, bb.tn + dt / .24); bb.dist += dt * 50; const e = bb.tn * bb.tn * (3 - 2 * bb.tn), a = angMix(angN(...n0), angN(...n1), e), n = [Math.sin(a), -Math.cos(a)];
    const h = [t[0] * (1 - e) + d[0] * e, t[1] * (1 - e) + d[1] * e]; if (bb.top) set(C[0], C[1], n[0], n[1], h[0], h[1]); else { const x = C[0] + (n1[0] + n0[0]) * off, y = C[1] + (n1[1] + n0[1]) * off; set(x - n[0] * off, y - n[1] * off, n[0], n[1], h[0], h[1]); }
    bb.go = true; if (bb.tn === 1) { bb.m = 5; bb.w = bb.top ? 0 : off; } return;
  }
  const end = [C[0] + d[0] * P.h, C[1] + d[1] * P.h];
  if (bb.m === 5) { bb.w += sp; bb.dist += sp / u; set(C[0] + d[0] * bb.w, C[1] + d[1] * bb.w, n1[0], n1[1], d[0], d[1]); if (bb.w >= P.h - off * .6) Object.assign(bb, { m: 6, c: 0, w: 0, v: 0, bx: bb.x, by: bb.y, ba: bb.a }); return; }
  // 기둥 끝에 실을 붙이고 스르륵. 처음엔 살살, 갈수록 빠르게
  bb.v = Math.min(R * 2.2, bb.v + R * 1.5 * dt); bb.w += bb.v * dt; const k = Math.min(1, bb.c / .5), e = k * k * (3 - 2 * k), sw = Math.sin(bb.c * 3) * R * .05 * k, p = [gv[1], -gv[0]], X = end[0] + n1[0] * off * .5, Y = end[1] + n1[1] * off * .5;
  bb.hx = X; bb.hy = Y; const x = X + gv[0] * (off * 1.6 + bb.w) + p[0] * sw, y = Y + gv[1] * (off * 1.6 + bb.w) + p[1] * sw; bb.x = bb.bx + (x - bb.bx) * e; bb.y = bb.by + (y - bb.by) * e; bb.a = angMix(bb.ba, -Math.atan2(gv[0], gv[1]), e); bb.ph = (bb.ph || 0) + dt * 2.2; bb.go = k < 1;
  const low = ROT ? bb.x < -R * .3 : bb.y > H + R * .3; if (low) bb.m = 7;
}
// 꼬마 도트: 몸·눈·다리 여덟 개의 자리를 장마다 정해 한 칸씩 찍음(그림을 돌리거나 늘리지 않고, 기운 모습도 그 각도로 새로 찍음). 내 거미와 같은 칸 크기
const KSP = new Map(), KN = 64;
function kidPx(pose, f, dir, a, eye, sq = 1) { // sq: 위아래로 늘어난 정도(넓이는 그대로). pose: walk 기어감 / hang 실에 매달림 / reel 실에 끌려옴 / flop 철퍼덕, f: 0~7번째 장, a: 7.5도 단위로 기운 각도
  const key = [pose, f, dir, a, eye, sq].join(); if (KSP.size > 1500) KSP.clear(); if (KSP.has(key)) return KSP.get(key);
  const c = document.createElement('canvas'); c.width = c.height = KN; const q = c.getContext('2d'), im = q.createImageData(KN, KN), px = new Uint32Array(im.data.buffer), m = new Uint8Array(KN * KN), A = a * Math.PI / 24, ca = Math.cos(A), sa = Math.sin(A), M = KN / 2;
  const at = (x, y) => (x /= sq, y *= sq, [M + x * ca + y * sa, M + x * sa - y * ca]); // 꼬마가 보기에 오른쪽 x, 위쪽 y
  const dot = (X, Y, r) => { for (let j = Math.floor(Y - 2); j <= Y + 2; j++) for (let i = Math.floor(X - 2); i <= X + 2; i++) if (i > 2 && j > 2 && i < KN - 3 && j < KN - 3 && (i + .5 - X) ** 2 + (j + .5 - Y) ** 2 < r) m[j * KN + i] = 1; };
  const leg = (h, k, t) => { const P = [at(...h), at(k[0] * 1.8 - (h[0] + t[0]) * .4, k[1] * 1.8 - (h[1] + t[1]) * .4), at(...t)]; for (let i = 0; i <= 40; i++) { const u = i / 40, w = [(1 - u) ** 2, 2 * u * (1 - u), u * u]; dot(P[0][0] * w[0] + P[1][0] * w[1] + P[2][0] * w[2], P[0][1] * w[0] + P[1][1] * w[1] + P[2][1] * w[2], 1.6); } };
  const T = f / 8, bob = pose === 'walk' ? [0, 1, 1, 0, 0, 1, 1, 0][f] : 0;
  let far = null; const body = () => { for (let y = 0; y < KN; y++) for (let x = 0; x < KN; x++) { const X = x + .5 - M, Y = y + .5 - M, lx = X * ca + Y * sa, ly = -(-X * sa + Y * ca) - bob; if ((lx * sq / 9.6) ** 2 + (ly / sq / 8.4) ** 2 < 1) m[y * KN + x] = 1; } }; if (pose !== 'walk') body();
  if (pose === 'walk') for (const s of [1, 0]) { if (!s) { far = m.slice(); m.fill(0); body(); } for (let j = 0; j < 4; j++) { // 뒷줄 넷(어둡게)을 먼저, 앞줄 넷을 나중에. 뒷다리부터 앞다리로 물결치듯 차례로 디딤
    const X = [-17, -7, 7, 17][j] + s * 4 * (j < 2 ? 1 : -1), p = (((T - j * .25 * dir + s * .5) % 1) + 1) % 1, st = p < .5, x = (st ? 1 - p * 4 : p * 4 - 3) * 4.5 * dir, lift = st ? 0 : Math.sin((p - .5) * 2 * Math.PI) * 5, out = j % 3 === 0, sg = j < 2 ? -1 : 1; // 디딘 발은 간 만큼 뒤로 밀리고, 든 발은 앞으로 건너뜀
    leg([X * .42, 1 + bob], [X * (out ? .9 : 1.25) + sg + x * .45, (out ? 6 : -1) + bob + lift * .6], [X + x + (out ? sg * 1.5 : 0), -KOFF + 1 + lift]); } }
  else if (pose === 'reel') for (const s of [-1, 1]) [[20, 5, 8, 2], [18, 13, 7.5, 4], [12, 19, 6, 6], [4.5, 21.5, 3, 7]].forEach(([x, y, hx, hy], i) => { // 배에 감긴 실에 끌려 내려오느라 다리 여덟이 위로 날려 파닥임
    const w = Math.sin((T + i * .23 + (s > 0 ? .5 : 0)) * 2 * Math.PI) * 1.7; leg([s * hx, hy], [s * (x * .72 + 2.5), y * .55 + 1], [s * (x + w * (i > 1 ? 1 : .3)), y + w * (i > 1 ? .3 : 1)]); });
  else if (pose === 'flop') for (const s of [-1, 1]) [[21, 9, -5, 7.5, 1], [19, 13, -11, 7, -1], [13, 17, -15, 5.5, -4], [5, 20, -17, 3, -6]].forEach(([x, y0, y1, hx, hy], i) => { // 몸은 멈췄는데 위로 날리던 다리가 늦게 따라 떨어져 철썩
    const k = Math.max(0, Math.min(1, T * 1.9 - i * .12)), y = y0 + (y1 - y0) * k * k; leg([s * hx, hy], [s * (x * .72 + 3), y * .5 + 5 * (1 - k)], [s * x, y]); });
  else for (const s of [-1, 1]) { const w = Math.sin((T + (s > 0 ? .5 : 0)) * 2 * Math.PI); // 위 한 쌍은 번갈아 실을 잡고, 나머지 셋은 벌려서 꼼지락
    leg([s * 4, 5], [s * 6.5, 10 + w * 2], [s * 1.2, 14 + w * 3.5]); leg([s * 7, 3], [s * 13, 7.5 + w * .6], [s * 18, 4 + w]); leg([s * 8, 0], [s * 14, 1.5 - w * .5], [s * 18.5, -4 - w]); leg([s * 6, -4], [s * 11, -5], [s * 12.5, -11.5 + w]); }
  for (let y = 2; y < KN - 2; y++) for (let x = 2; x < KN - 2; x++) { const i = y * KN + x; if (m[i]) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u * u + v * v < 3) px[i + v * KN + u] = 0xffe9f3f9; }
  for (let i = 0; i < KN * KN; i++) if (m[i]) px[i] = 0xff000000; else if (far && far[i] && !px[i]) px[i] = 0xff2e232a;
  for (const s of [-1, 1]) { const [X, Y] = at(s * 4 + (pose === 'walk' ? dir * 2.6 : 0), (pose === 'walk' ? .8 : pose === 'reel' || pose === 'flop' ? 1.8 : -1.2) + bob); for (let y = Math.floor(Y - 3); y <= Y + 3; y++) for (let x = Math.floor(X - 3); x <= X + 3; x++) { const U = x + .5 - X, V = y + .5 - Y, lx = U * ca + V * sa, ly = U * sa - V * ca; if (m[y * KN + x] && (eye === 1 ? Math.abs(lx) < 2.6 && Math.abs(ly) < .8 : U * U + V * V < (eye ? 7.6 : 4.6))) px[y * KN + x] = 0xffffffff; } }
  q.putImageData(im, 0, 0); KSP.set(key, c); return c;
}
function drawCrawler(bb) {
  const u = kidU(), walk = bb.m > 1 && !(bb.m === 6 && bb.c > .25), a = bb.m > 1 ? bb.a : -Math.atan2(grav()[0], grav()[1]) - bb.th, st = ((Math.round(a / (Math.PI / 24)) % 48) + 48) % 48, T = performance.now() / 1000 + bb.i * 1.7, eye = bb.hold > 0 || T % 2.9 < .12 ? 1 : 0;
  const f = walk ? Math.floor(((bb.dist / 18) % 1) * 8) : bb.m === 0 ? 0 : Math.floor(((bb.ph || 0) % 1) * 8);
  if (bb.m < 2 || bb.m === 6) pxThread([[bb.hx, bb.hy], [bb.x, bb.y]], '#fcf6ec');
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(kidPx(walk ? 'walk' : 'hang', f, walk ? bb.dir : 1, st, eye), bb.x - 32 * u, bb.y - 32 * u, 64 * u, 64 * u); g.restore();
}
const KIDW = .2, kidImg = n => 'D3_baby' + (1 + Math.floor(hash(n.q * 3.7) * 3));
function drawBaby(name, hx, hy, x, y, w, L = 0) { // (hx, hy) 실이 묶인 곳 → (x, y) 몸 쪽. 그림에 짧은 실이 들어 있어서, 더 길게 매달린 만큼(L)만 실을 이어 그림
  const i = img(name); if (!i.naturalWidth) return; const h = w * i.naturalHeight / i.naturalWidth, rc = rimmed(i, name), e = rc.k * w / i.naturalWidth;
  g.save(); g.imageSmoothingEnabled = false; g.translate(hx, hy); g.rotate(Math.atan2(hx - x, y - hy)); if (L > 1) { g.fillStyle = '#fcf6ec'; g.fillRect(-1, 0, 2, L); } g.drawImage(rc, -w / 2 - e, L - 2 - e, w + 2 * e, h + 2 * e); g.restore();
}
function drawBabies() {
  const R = GEO.R;
  for (const bb of G.babies) if (bb.x != null && !bb.fly && bb.m !== 7) drawCrawler(bb);
}
function drawKidFlies(now) { // 거미보다 앞에
  const R = GEO.R; for (const bb of G.babies) if (bb.x != null && bb.fly) drawKidFly(bb, now);
}
// 떨어지는 꼬마: 긴 실을 늘어뜨리고 화면 위에서 살랑살랑 내려와 박자 n.b에 내 거미 머리에 닿음. 놓치면 그대로 아래로
function kidPos(n, b) { // 누르는 박에 꼬마가 있는 자리 = 가벼운 물건을 치는 바로 그 자리(사용자 2026-12-29: 혼자 너무 위에 있으면 누를 때를 맞추기 어려움). 세로줄(6장)은 줄 왼쪽의 치는 자리로, 화면 위에서 곧게 내려옴(줄과 안 겹침)
  const { cx, cy, R } = GEO, gv = grav(), SP = 60 / G.bpm, T = fallT(), f = 1 - (n.b - b) * SP / T, far = GEOH.cy + R * .4, Dk = ampOf('w') + R * .12, d0 = ROT ? 0 : Dk, d = d0 + (far - d0) * (1 - f);
  const sw = Math.sin(b * SP * 3 + n.b) * R * .06 * Math.max(0, 1 - f) + (ROT ? -Dk - R * .3 * Math.sin(Math.PI * Math.max(0, Math.min(1, f))) : R * .45 * Math.sin(Math.PI * Math.max(0, Math.min(1, f)))); // 앞뒤로 오는 물건과 겹치지 않게 바깥으로 돌아 들어옴
  return { x: cx - gv[0] * d + gv[1] * sw, y: cy - gv[1] * d - gv[0] * sw, f, tilt: Math.cos(b * SP * 3 + n.b) * .22 * Math.max(0, 1 - f) };
}
function drawKid(n, b, now) {
  if (n.state === 1) return; const p = kidPos(n, b); if (p.f < 0 || p.f > 2.2) return;
  const { R } = GEO, gv = grav(), w = R * .3, l = w * 1.2, up = Math.atan2(gv[0], gv[1]), knot = q => { const a = up + q.tilt; return [q.x - Math.sin(a) * l, q.y - Math.cos(a) * l]; }, next = n === G.nextFall && !n.state, [hx, hy] = knot(p);
  if (next) { // 치는 물건과 같은 규칙: 거미 머리 위에 가만히 있는 꼬마 모양 빈자리에 꼭 들어맞고 고리가 겹칠 때 = 누를 때. 흰색 = 당기지 않고 누르기만
    const left = n.b - b, near = Math.max(0, 1 - Math.abs(left) * 2.5), t = kidPos(n, n.b), r0 = R * .27, c = outlined(kidImg(n), '#fcf6ec', .45);
    if (inTime(left)) litRing(t.x, t.y, r0, '#fcf6ec');
    else if (c) { const s = w / (c.width - c.k * 2), [kx, ky] = knot(t); g.save(); g.imageSmoothingEnabled = false; g.translate(kx, ky); g.rotate(Math.atan2(kx - t.x, t.y - ky)); g.drawImage(c, -c.width * s / 2, -2 - c.k * s, c.width * s, c.height * s); g.restore(); }
    g.save(); g.globalAlpha *= .55 + near * .45; pxRing(t.x, t.y, r0, 3 + near * 3, '#fcf6ec');
    if (left > -.2) { g.globalAlpha = .9; pxRing(t.x, t.y, r0 + Math.max(0, left) * R * .2, 3, '#fcf6ec', DASH); }
    if (G.lead && G.lead.n === n && G.lead.fz === 2) { const k = (now / 500) % 1; g.globalAlpha = 1 - k; dotRing(t.x, t.y, r0 * (1 + .6 * k), 2, '#ffffff'); }
    g.restore();
  }
  g.save(); if (n.state) g.globalAlpha *= Math.max(0, 1 - Math.max(0, p.f - 1.1) / .9); glow(p.x, p.y, w * 1.25, '#fcf6ec', next ? .7 : .45); drawBaby(kidImg(n), hx, hy, p.x, p.y, w); g.restore();
}
// 들이받은 자리: 짧은 번쩍임 + 물건에 붙어 늘어나다 끊기는 실(phys.js silkStep). 정해진 무늬(동그라미·햇살·부채꼴 거미줄)는 찍어 낸 것 같다고 해서 안 씀
function drawImpacts(now) {
  for (let i = IMP.length - 1; i >= 0; i--) { const p = IMP[i], k = (now - p.t) / 110; if (k > 1) { IMP.splice(i, 1); continue; } glow(p.x, p.y, GEO.R * (p.big ? .42 : .28) * (.7 + k * .5), '#fffbf1', (1 - k) * .9); }
  if (!SILK.length) return; layBegin();
  for (const S of SILK) {
    const out = Math.max(0, Math.min(1, (.8 - S.t) / .35)), curve = (P, col) => { // 점들을 부드러운 곡선으로
      for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; let x = b.x, y = b.y; for (let q = 1; q <= 3; q++) { const t = q / 3, t2 = t * t, t3 = t2 * t, f = (u, v, w, z) => .5 * (2 * v + (w - u) * t + (2 * u - 5 * v + 4 * w - z) * t2 + (3 * v - u - 3 * w + z) * t3), X = f(a.x, b.x, c.x, d.x), Y = f(a.y, b.y, c.y, d.y); layLine(x, y, X, Y, 1, col); x = X; y = Y; } } };
    for (const c of S.X) if (c.on) { const mx = (c.a.x + c.b.x) / 2, my = (c.a.y + c.b.y) / 2, d = Math.hypot(c.a.x - c.b.x, c.a.y - c.b.y) * c.sag; curve([c.a, { x: mx - S.nx * d, y: my - S.ny * d }, c.b], rgba(236, 231, 230, .6 * out)); }
    for (const T of S.T) { const al = (T.bold ? 1 : .78) * out * Math.min(1, Math.max(0, 1.25 - T.ct * 2.2)), col = rgba(252, 246, 236, al); if (al < .04) continue; if (T.cut) { curve(T.N.slice(0, T.cut), col); curve(T.N.slice(T.cut), col); } else curve(T.N, col); }
  }
  layEnd();
}
// 물 그리기: 알갱이마다 둥근 힘을 칸에 더해, 일정 값이 넘는 칸만 물로 칠함 → 가까운 물은 한 덩이로 이어지고 멀어지면 끊김. 빛은 왼쪽 위에서
const FBUF = { c: null, q: null, w: 0, h: 0, f: null, im: null };
function drawFluid() {
  if (!FLU.length) return;
  const u = pxU(), P = [], bw = Math.ceil(W / u) + 1, bh = Math.ceil(H / u) + 1; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of FLU) {
    const r = p.r * (p.nb < 2 ? 1 : 1.35) * Math.min(1, 1.12 - p.t * .5, (1.5 - p.t) * 4) / u * 1.55, sp = Math.hypot(p.vx, p.vy), m = p.ride > 0 ? 0 : Math.min(3, Math.floor(sp * .02 / (p.r * .9)));
    for (let k = 0; k <= m; k++) { const x = (p.x - p.vx * .02 * k / Math.max(1, m)) / u, y = (p.y - p.vy * .02 * k / Math.max(1, m)) / u, q = r * (1 - k * .2); if (x < -q || y < -q || x > bw + q || y > bh + q) continue; P.push(x, y, q); x0 = Math.min(x0, x - q); y0 = Math.min(y0, y - q); x1 = Math.max(x1, x + q); y1 = Math.max(y1, y + q); }
  }
  if (!P.length) return;
  x0 = Math.max(-1, Math.floor(x0) - 1); y0 = Math.max(-1, Math.floor(y0) - 1); x1 = Math.min(bw + 1, Math.ceil(x1) + 2); y1 = Math.min(bh + 1, Math.ceil(y1) + 2);
  const w = x1 - x0, h = y1 - y0; if (w < 3 || h < 3) return;
  [FBUF.c, FBUF.q, FBUF.w, FBUF.h, FBUF.f, FBUF.im, FBUF.b] = [...(FBUF.b || [null, null, 0, 0, null, null]), [FBUF.c, FBUF.q, FBUF.w, FBUF.h, FBUF.f, FBUF.im]]; // 두 장을 번갈아 씀(phys.js LAYS)
  if (!FBUF.c) { FBUF.c = document.createElement('canvas'); FBUF.q = FBUF.c.getContext('2d'); }
  if (FBUF.w < w || FBUF.h < h) { FBUF.w = FBUF.c.width = Math.max(FBUF.w, w); FBUF.h = FBUF.c.height = Math.max(FBUF.h, h); FBUF.f = new Float32Array(FBUF.w * FBUF.h); FBUF.im = FBUF.q.createImageData(FBUF.w, FBUF.h); }
  const F = FBUF.f; F.fill(0, 0, w * h); const im = FBUF.im, D = new Uint32Array(im.data.buffer), W0 = FBUF.w, T = .3; for (let b = 0; b < h; b++) D.fill(0, b * W0, b * W0 + w); // 판을 매번 새로 만들지 않고 쓰던 것을 지워 씀(메모리 청소 때문에 덜컹이지 않게)
  for (let i = 0; i < P.length; i += 3) { const x = P[i] - x0, y = P[i + 1] - y0, r = P[i + 2], rr = r * r;
    for (let b = Math.max(0, Math.ceil(y - r)); b <= Math.min(h - 1, y + r); b++) for (let a = Math.max(0, Math.ceil(x - r)); a <= Math.min(w - 1, x + r); a++) { const d = 1 - ((a - x) * (a - x) + (b - y) * (b - y)) / rr; if (d > 0) F[b * w + a] += d * d; } }
  const C = (r, g, b, a) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0, lit = C(248, 250, 253, 255), dim = C(178, 190, 214, 190), body = C(168, 184, 216, 58), glint = C(214, 224, 242, 120), spec = C(255, 255, 255, 255);
  for (let b = 1; b < h - 1; b++) for (let a = 1; a < w - 1; a++) { const i = b * w + a, v = F[i], o = b * W0 + a; if (v < T) continue;
    const l = F[i - 1], r = F[i + 1], t = F[i - w], m = F[i + w], gx = r - l, gy = m - t;
    if (l < T || r < T || t < T || m < T) D[o] = gx + gy * 1.3 > -.02 ? lit : dim; // 물 가장자리: 빛 받는 쪽은 하얗게, 반대쪽은 옅게. 속은 비쳐 보여야 물 같음(진하게 칠하면 돌멩이처럼 보임)
    else { const s = Math.hypot(gx, gy) || 1, k = (gx * .6 + gy * .8) / s; D[o] = v < 1.15 && v > .62 && k > .93 ? spec : k < -.75 && v < .8 ? glint : body; } }
  FBUF.q.clearRect(0, 0, FBUF.w, FBUF.h); FBUF.q.putImageData(im, 0, 0, 0, 0, w, h);
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(FBUF.c, 0, 0, w, h, x0 * u - u / 2, y0 * u - u / 2, w * u, h * u); g.restore();
}
function drawParticles() {
  for (let i = PT.length - 1; i >= 0; i--) {
    const p = PT[i]; p.x += p.vx * FR; p.y += p.vy * FR; p.vy += 0.35 * FR; p.life -= 0.025 * FR;
    if (p.life <= 0) { PT.splice(i, 1); continue; }
    if (p.kind === 'dust') { p.vy -= 0.3 * FR; p.vx *= Math.pow(.93, FR); g.globalAlpha = Math.max(0, p.life); pxDot(p.x, p.y, 2, p.col || '#efeae2'); g.globalAlpha = 1; }
    else if (p.kind === 'suck') { const X = GEO.cx + B.x, Y = GEO.cy + B.y, dx = X - p.x, dy = Y - p.y, d = Math.hypot(dx, dy) || 1; if (!S.held || d < Math.max(BLOB.r, GEO.R * .15)) { p.life = 0; continue; } p.vy -= .35 * FR; const a = GEO.R * .006 * p.k * FR; p.vx = p.vx * Math.pow(.97, FR) + dx / d * a; p.vy = p.vy * Math.pow(.97, FR) + dy / d * a; pxLine(p.x, p.y, p.x - p.vx * 2.2, p.y - p.vy * 2.2, 1, 'rgba(222, 226, 236,.55)'); pxDot(p.x, p.y, p.s, '#eef0f4'); }
    else if (p.kind === 'heart') { const gv = grav(); p.vy -= .35 * FR; p.vx -= gv[0] * .12 * FR; p.vy -= gv[1] * .12 * FR; p.vx *= Math.pow(.95, FR); p.vy *= Math.pow(.95, FR); g.globalAlpha = Math.min(1, p.life * 2); drawHeart(p.x, p.y, p.col); g.globalAlpha = 1; }
    else pxDot(p.x, p.y, 3, `rgba(195, 196, 200,${p.life})`);
  }
}
function drawPops() {
  // 떨어지는 길을 비켜서 왼쪽에. 안내 말풍선이 떠 있을 땐 그 위 가운데에
  const mid = G.lead || G.coach, top = G.lead && G.lead.n.kind !== 'kid' && leadWay()[1] < 0 && !(TRI && leadWay()[0]), y = !mid ? GEO.cy - GEO.R * 1.45 : top ? Math.max(120, GEO.cy - GEO.R * 1.6) - 62 : GEO.cy - GEO.R * 1.75;
  POPS.forEach((p, k) => {
    p.a += FR; const life = p.a / 50; if (life > 1) return;
    const s = 1 + Math.max(0, 0.25 - p.a * 0.03);
    g.save(); g.font = '700 15px WebCrush, Galmuri14, Galmuri11, sans-serif'; const half = Math.max(p.sub ? g.measureText(p.sub).width / 2 : 0, 62) + 12, x = mid ? GEO.cx : Math.max(half, GEO.cx - GEO.R);
    g.translate(x, Math.max(58, y) - (k === POPS.length - 1 ? 0 : 30) - life * 10); g.scale(s, s);
    g.globalAlpha = (1 - life * life) * (k === POPS.length - 1 ? 1 : .35); g.font = `700 ${Math.max(24, Math.round(Math.min(34, GEO.R * 0.18)))}px WebCrushTitle, WebCrush, Galmuri11, sans-serif`; g.textAlign = 'center';
    g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#100d16'; g.strokeText(p.t, 0, 0); g.fillStyle = p.c; g.fillText(p.t, 0, 0);
    if (p.sub) { g.font = '700 15px WebCrush, Galmuri14, Galmuri11, sans-serif'; g.lineWidth = 4; g.strokeText(p.sub, 0, 22); g.fillStyle = '#fcf6ec'; g.fillText(p.sub, 0, 22); }
    g.restore();
  });
}
const lowY = () => H - (TRI || ROT ? 150 : 110); // 말풍선이 내려갈 수 있는 가장 아래. 아래쪽에 기둥이 있는 줄은 그 위로
function bubble(x, y, t) { // 찢은 종이 말풍선: 계단 모서리, 글자는 칸 가운데
  const u = pxU(); let fs = Math.round(Math.max(18, Math.min(24, GEO.R * 0.14)));
  g.save(); g.font = `700 ${fs}px WebCrush, Galmuri11, sans-serif`;
  // 좁은 화면에서 옆으로 넘치지 않게
  const room = (W - 40) / (g.measureText(t).width + fs * 1.5); if (room < 1) { fs = Math.max(13, Math.floor(fs * room)); g.font = `700 ${fs}px WebCrush, Galmuri11, sans-serif`; } g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const m = g.measureText(t), w = Math.round((m.width + fs * 1.5) / u / 2) * u, h = Math.round((fs + 18) / u / 2) * u;
  x = Math.round(x); y = Math.round(y);
  const plate = (e, col) => { g.fillStyle = col; g.fillRect(x - w - e, y - h - e + u, 2 * w + 2 * e, 2 * h + 2 * e - 2 * u); g.fillRect(x - w - e + u, y - h - e, 2 * w + 2 * e - 2 * u, 2 * h + 2 * e); };
  plate(u, '#28242f'); const up1 = y > GEO.cy, tail = (hw, o, t) => g.fillRect(x - hw * u, up1 ? y - h - (o + t) * u : y + h + o * u, 2 * hw * u, t * u); tail(4, 0, 2); tail(3, 2, 1); tail(2, 3, 1); tail(1, 4, 1); // 꼬리는 늘 거미 쪽으로
  plate(0, '#f3eee5'); tail(3, 0, 1); tail(2, 1, 1); tail(1, 2, 1);
  g.fillStyle = '#d3cdc8'; g.fillRect(x - w + u, y + h - u, 2 * w - 2 * u, u);
  const up = m.actualBoundingBoxAscent || fs * .8, dn = m.actualBoundingBoxDescent || 0;
  g.fillStyle = '#28242f'; g.fillText(t, x, Math.round(y + (up - dn) / 2)); g.restore();
}
function drawCount(b) {
  if (b >= 0 || G.paused) return;
  const n = Math.ceil(-b);
  if (n > 4) return;
  g.save(); g.font = `700 ${Math.round(GEO.R * 0.5 / 12) * 12}px WebCrushTitle, WebCrush, Galmuri11, sans-serif`; g.textAlign = 'center';
  g.globalAlpha = 0.85; g.lineWidth = 8; g.strokeStyle = '#100d16'; g.strokeText(n, GEO.cx, GEO.cy - GEO.R * 1.1); g.fillStyle = '#fcf6ec'; g.fillText(n, GEO.cx, GEO.cy - GEO.R * 1.1); g.restore();
}
// 처음 배우는 레벨: 앞 몇 개는 말풍선으로 알려 줌
// "지금"은 정말 CRUSH가 나는 동안에만(예전엔 반 박 전에 떠서, 보고 치면 놓침이었음)
function drawHint(b) {
  if (!G.guide || G.lead) return;
  const n = G.notes.find(n => !n.state && n.b - b < 3.2);
  if (!n) return;
  const idx = G.notes.indexOf(n);
  const sameKind = G.notes.slice(0, idx).filter(m => m.kind === n.kind).length;
  if (sameKind >= 3) return;
  const rise = !ROT && (TRI ? TAX[n.ax || 0].y > .9 : n.dir < 0), y = rise ? Math.max(H * .16, GEO.cy - GEO.R * 1.85) : Math.min(lowY(), GEO.cy + GEO.R * 1.85), left = trOf(n) - b, x = GEO.cx; // 아래에서 올라오는 것일 땐 위에 띄움(물건을 가리지 않게)
  let t = '';
  if (n.kind === 'band') {
    const way = n.dir > 0 ? '아래로 당겨서 (위로 튕겨요)' : '위로 당겨서 (아래로 튕겨요)';
    const pw = n.str === 's' ? '무거워! 끝까지 ' : n.str === 'w' ? '가벼워. 살짝 ' : '';
    if (G.upOnly) { t = left > JW.perf ? '아래로 당겨서 기다리기' : '지금 박치기!'; bubble(x, y, t); return; }
    t = left > JW.perf ? pw + way : '지금 박치기!';
  } else if (n.kind === 'stay') t = '가만히… 아무것도 안 하기';
  else if (n.kind === 'any') t = left > JW.perf ? '살살이든 힘껏이든 둘 다 OK' : '지금 박치기!';
  else if (n.kind === 'rescue') t = left > JW.perf ? (n.str === 's' ? '무거워! 끝까지 당겨서' : '가벼워. 살짝 당겨서') : '지금 박치기!';
  else return;
  bubble(x, y, t);
}

document.addEventListener('visibilitychange', () => { if (document.hidden && G.on && !G.ended && !G.paused) UI.pause(); });
