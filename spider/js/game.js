// 게임 화면: 가로줄 하나, 가운데 작은 거미. 잎은 오른쪽→왼쪽으로 날아오고 거미가 튀어 올라 들이받아 쳐냄, 물방울은 위에서, 물건은 위·아래에서
'use strict';
const IMG = {};
function img(n) { if (!IMG[n]) { const i = new Image(); i.src = 'art/' + n + '.webp'; IMG[n] = i; } return IMG[n]; }
function preload(names) { return Promise.all(names.map(n => new Promise(res => { const i = img(n); if (i.complete && i.naturalWidth) res(); else { i.addEventListener("load", res, { once: true }); i.addEventListener("error", res, { once: true }); } }))); }

const cv = document.getElementById('cv'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const GEO = {}, GEOH = {};
// 시즌 2 '옆으로 누운 줄'(ROT): 놀이판만 90도 돌려 그림. 돌린 판 안에서는 W·H가 서로 바뀐 것처럼 계산
// 돌린 판의 점 (x, y) → 화면 (y, H - x)
let ROT = false;
// 시즌 2 '세 갈래 줄'(TRI): 가운데에서 세 가닥이 만나는 Y자 줄. 물건이 오는 방향 TAX[k](위·왼쪽 아래·오른쪽 아래)
// 거미 자리 = 가운데 - TAX[축] * S.d (S.d 양수 = 물건 반대쪽으로 당김), 당길 땐 손이 간 쪽과 가장 가까운 축을 고름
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
  GEO.R = Math.min(H * (rot ? 0.27 : 0.2), W * 0.45, 190);
  GEO.Aw = GEO.R * 0.45; GEO.As = GEO.R;
  GEO.half = GEO.R * 0.24;
  const span = Math.min(W * 0.47, 560);
  GEO.xL = GEO.cx - span; GEO.xR = GEO.cx + span;
  GEO.speed = (W - GEO.cx + 70) / 3.6;
  GEO.PM = Math.min(150, GEO.R * 0.85);
  GEO.leaf = Math.max(34, GEO.R * 0.3);
}
addEventListener('resize', resize); resize();

const PERF = 0.07, GOOD = 0.15; // 초
const G = { on: false };
const S = { d: 0, mode: 'rest', pose: 'stand', poseT: 0 };
const PT = [], POPS = [], TM = [];
let SHAKE = 0, ZOOM = 0;

function beatNow() { return (AU.now() - G.t0 - G.lat) / G.spb; }
function ampOf(str) { return str === 's' ? GEO.As : str === 'one' ? GEO.R * 0.72 : GEO.Aw; }

function startLevel(L, opt = {}) {
  const ch = buildChart(L);
  const rate = opt.practice ? 0.75 : 1;
  Object.assign(G, {
    on: true, L, st: L.stage, notes: ch.notes, total: ch.total, practice: !!opt.practice,
    bpm: L.bpm * rate, perf: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, hp: 100, ended: false, paused: false,
    rescued: [], got: [], guide: L.st === 1 || L.id === '2-1' || L.id === '2-2', babies: [], strOn: L.idx >= LEVELS.findIndex(x => x.id === '2-2'), upOnly: L.st === 1, tipDone: {},
  });
  G.spb = 60 / G.bpm;
  ROT = !!L.stage.rot; TRI = !!L.stage.tri; TAX = L.stage.tri === 4 ? TAX4 : TAX3; S.ax = 0; resize();
  G.lat = (AU.ctx && (AU.ctx.outputLatency || AU.ctx.baseLatency) || 0.02) + (+(localStorage.getItem('sp-sync') || 0)) / 1000;
  Object.assign(S, { d: 0, mode: 'rest', pose: 'stand', held: false, charge: 0, charged: false, vw: 0, vwv: 0, tgt: 0, rebase: false, lastT: 0 });
  PT.length = 0; POPS.length = 0; IMP.length = 0; TM.length = 0; WATER.beads.length = 0; WATER.wet = 0; WATER.rain.length = 0; G.coach = null;
  if (L.st === 5 || L.babies) G.babies = [{ x: 0.42, img: 'D3_baby1', hurt: 0 }, { x: -0.42, img: 'D3_baby3', hurt: 0 }];
  AU.ensure(); AU.music.gain.value = 0.75; SONG.hold = false;
  G.t0 = AU.now() + 0.5 + 4 * G.spb; // 4박 카운트인
  SONG.hits = new Set(G.notes.filter(n => n.kind !== 'stay').map(n => n.b));
  SONG.start({ bpm: G.bpm, beats: G.total, key: L.stage.key, minor: L.stage.minor, prog: L.stage.prog, stage: L.st }, G.t0);
  UI.hud(true); UI.hudUpdate();
  requestAnimationFrame(loop);
}

function endLevel(fail) {
  if (G.ended) return; G.ended = true;
  SONG.stop();
  const N = G.notes.length;
  const acc = Math.round(((G.perf + G.good * 0.7) / N) * 1000) / 10;
  setTimeout(() => { G.on = false; UI.hud(false); UI.result({ L: G.L, acc, fail, perf: G.perf, good: G.good, miss: G.miss, maxCombo: G.maxCombo, rescued: G.rescued, got: G.got, practice: G.practice, hp: G.hp }); }, fail ? 1400 : 900);
}

// ---------- 판정 ----------
function judge(n, ok, dt, why) {
  if (ok) TM.push({ dt, t: performance.now() }), TM.length > 14 && TM.shift();
  if (ok) {
    const p = Math.abs(dt) <= (n.kind === 'drop' ? 0.12 : PERF); n.state = 1; n.res = p ? 'p' : 'g';
    p ? G.perf++ : G.good++; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
    if (G.st.n >= 3) G.hp = Math.min(100, G.hp + (p ? 3 : 2));
    pop(p ? '완벽' : '좋아', p ? '#d9572b' : '#3f7f4f', p ? '' : dt < 0 ? '빠름' : '느림');
  } else {
    n.state = 2; G.miss++; G.combo = 0; bump(n);
    if (G.st.n >= 3 && !G.practice) G.hp -= n.kind === 'drop' ? 18 : 12;
    pop(why || '놓침', '#5a514a');
    if (G.hp <= 0) { G.hp = 0; endLevel(true); }
  }
  UI.hudUpdate();
}
function pop(t, c, sub) { POPS.push({ t, c, sub, a: 0 }); if (POPS.length > 3) POPS.shift(); }
function bump(n) {
  S.pose = 'curl'; S.poseT = performance.now() + 450; SHAKE = 7; AU.bump();
  if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
  if (n && n.kind === 'stay') n.burst = performance.now();
}

const EB = (k, s) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2, EIO = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; // 전작 곡선
function actionable(n) { return n.kind !== 'stay'; }
// 놓고 나서 거미가 꼭대기에 닿기까지(ms). 놓는 때 = 물건이 만날 자리에 닿기 UP ms 전 → 들이받는 순간이 정확히 박자
const UP = 60;
function winOf(n) { return n.kind === 'drop' ? 0.26 : GOOD; } // 물 털기는 흔들다 놓는 거라 넉넉하게
function trOf(n) { return n.b; } // 손 떼는 순간 = 정박(귀에 들리는 박자). 거미가 닿는 건 그 직후 UP ms
const IMP = [];

function release(dir, str) {
  const b = beatNow(), t = AU.now();
  // 소리: 다음 장애물 박자 기준으로 화음 음
  const nx = G.notes.find(n => n.state === 0 && n.b > b - 1);
  const sup = str === 'super';
  AU.pluck(SONG.playerNote(nx ? nx.b : b, str !== 'w'), t, str === 'w' ? 0.42 : 0.55, AU.sfx, str === 'w' ? 0.45 : 0.7);
  if (sup) { AU.pluck(43, t, 0.5, AU.sfx, 0.3); AU.pluck(91, t, 0.12, AU.sfx, 0.9); }
  // 전작 튕김 곡선: 지금 잡힌 자리에서 출발, 목표를 살짝 지나쳤다(s) 머물고 돌아옴 + 용수철 출렁
  const amp = sup ? GEO.As * 1.35 : ampOf(str), vsp = Math.min(1, Math.abs(P.vY) / 40);
  S.mode = 'fly'; S.fly = { b0: b, dir, from: S.d, to: -dir * amp, s: 1.7 + vsp * 0.9 + (sup || str === 's' ? 0.9 : 0) }; S.pose = 'swing'; S.rebase = true;
  if (sup) SHAKE = Math.max(SHAKE, 8);
  if (str === 'super') str = 's';
  // 가까운 장애물 찾기
  let best = null, bdt = 1e9;
  for (const n of G.notes) {
    if (n.state || !actionable(n)) continue;
    const dt = (b - trOf(n)) * G.spb;
    if (Math.abs(dt) <= winOf(n) && Math.abs(dt) < Math.abs(bdt)) { best = n; bdt = dt; }
  }
  if (best) {
    const n = best;
    if (n.kind === 'drop') { if (!sup) return judge(n, false, bdt, '흔들어!'); waterBurst(n); return judge(n, true, bdt); }
    if (n.kind === 'any') { n.kdir = 1; return judge(n, dir === 1, bdt, '반대!'); }
    if (n.kind === 'drip') return judge(n, str === 'w' && dir !== 0, bdt, str === 's' ? '살살!' : '놓침');
    const okDir = n.dir === dir && (!TRI || (n.ax || 0) === S.ax), okStr = n.str === str || !G.strOn;
    if (n.kind === 'rescue') return judge(n, okDir && okStr, bdt, !okDir ? '반대!' : !okStr ? (n.str === 's' ? '무거워!' : '너무 세게!') : '놓침');
    return judge(n, okDir && okStr, bdt, !okDir ? '반대!' : !okStr ? (n.str === 's' ? '힘껏!' : '살살!') : '놓침');
  }
  // 맞힐 게 없는데 튕김: 곧 올 물건이 있으면 그걸 '빨라'로 놓친 걸로, 아니면 아무 일 없음
  const soon = G.notes.find(n => !n.state && actionable(n) && n.kind !== 'drop' && (trOf(n) - b) * G.spb > GOOD && (trOf(n) - b) * G.spb < 0.42);
  if (soon) return judge(soon, false, 0, '빨라');
  if (!G.notes.some(n => !n.state && n.kind === 'stay' && Math.abs((b - trOf(n)) * G.spb) <= 0.28)) return; // 헛손질 벌칙 없음(사용자 요청)
  // 가만히 있어야 할 때 튕김
  for (const n of G.notes) if (!n.state && n.kind === 'stay' && Math.abs((b - trOf(n)) * G.spb) <= 0.28) return judge(n, false, 0, '가만히!');
}

// ---------- 입력 ----------
// ---------- 입력: 전작(pluck!) 잡기·흔들기·놓기 그대로 옮김 ----------
// 흔들기 = 방향이 바뀔 때마다(14px 넘게 움직인 뒤) 'rev'. 두 번째 rev부터 그 사이 시간(최대 0.3초)을 박자로 나눠 charge에 더함 → 1이 되면 가득(띵)
// 가득 찬 채로 놓으면 SUPER(1.35배) 튕김. 방향 = 놓을 때 당겨 있던 반대쪽, 거의 안 당겨져 있으면 손이 가던 쪽
const P = { id: null, y0: 0, y: 0, lm: 0, vY: 0, sg: 0, tr: 0, rev: 0, lastRevT: 0 };
cv.addEventListener('pointerdown', e => {
  AU.unlock();
  if (!G.on || (G.paused && !G.coach) || G.ended || P.id !== null) return;
  const ay = TRI ? 0 : ROT ? e.clientX : e.clientY; P.sx = e.clientX; P.sy = e.clientY;
  Object.assign(P, { id: e.pointerId, y0: ay, y: ay, lm: ay, vY: 0, sg: 0, tr: 0, rev: 0, lastRevT: performance.now() });
  S.charge = 0; S.charged = false; S.held = true; S.mode = 'held'; S.pose = 'stand'; S.rebase = true;
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== P.id) return;
  let ay = ROT ? e.clientX : e.clientY; // 옆줄은 좌우로 당김(오른쪽으로 당기면 왼쪽으로 튕김)
  if (TRI) { const [k, d] = triPull(e.clientX - P.sx, e.clientY - P.sy); if (d > 8) S.ax = k; ay = d; } // 세 갈래: 손이 간 쪽 가닥으로
  P.y = ay;
  const my = ay - P.lm; P.lm = ay; P.vY = P.vY * .5 + my * .5;
  const sy = Math.sign(my); P.tr += Math.abs(my);
  if (sy && sy !== P.sg) { if (P.sg && P.tr > 14) onRev(); P.sg = sy; P.tr = 0; }
});
function onRev() {
  const nt = performance.now();
  if (P.rev >= 1 && !S.charged) {
    S.charge += Math.min(300, nt - P.lastRevT) / 1000 / (G.spb || 0.75);
    if (S.charge >= 1) { S.charge = 1; S.charged = true; AU.pluck(81, AU.now(), 0.16, AU.sfx, 0.9); AU.pluck(88, AU.now() + 0.06, 0.16, AU.sfx, 0.9); if (navigator.vibrate) try { navigator.vibrate(15); } catch (er) {} }
  }
  P.rev++; P.lastRevT = nt;
}
function up(e) {
  if (e.pointerId !== P.id) return;
  P.id = null; S.held = false;
  if (G.coach) return coachRelease();
  if (!G.on || G.paused || G.ended) { S.mode = 'rest'; S.rebase = true; return; }
  const pull = Math.max(G.upOnly ? 0 : -GEO.PM, Math.min(GEO.PM, P.y - P.y0)), pn = pull / GEO.PM;
  const pl = Math.abs(pn) > .04;
  if (S.charged) { // 가득 차서 놓음: 당긴 반대쪽(거의 안 당겼으면 손이 가던 쪽)으로 크게
    const pp = pl ? pull : P.vY, dir = Math.sign(pp) || 1;
    S.charged = false; S.charge = 0;
    const dropNear = G.notes.some(n => n.kind === 'drop' && !n.state && Math.abs((beatNow() - trOf(n)) * G.spb) < 0.5);
    return release(G.upOnly || dropNear ? 1 : dir, 'super', true); // 큰 물방울은 늘 위에 있으니 위로 들이받음
  }
  S.charge = 0;
  if (Math.abs(pn) < .07) { S.mode = 'rest'; S.rebase = true; return; } // 전작 level 0: 거의 안 당김 = 안 튕김
  const dir = pull > 0 ? 1 : -1; // 아래로 당기면 위로
  const str = !G.strOn ? 'one' : Math.abs(pn) >= 0.58 ? 's' : 'w';
  release(dir, str, false);
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// 키보드: ↑/↓ 살살, Shift+↑/↓ 힘껏, 스페이스 흔들고 놓기 대신 Esc 일시정지
addEventListener('keydown', e => {
  if (!G.on || G.ended) return;
  if (e.key === 'Escape' || e.key === 'p') { UI.pause(); return; }
  if (G.paused || e.repeat) return;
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
    const q = m.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff2dc'; q.fillRect(0, 0, w, h);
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
    const q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.translate(N / 2, N / 2); q.rotate(st * Math.PI / 12); q.drawImage(i, -Math.round(iw / 2), -Math.round(ih / 2)); ITC.set(key, c);
  }
  const c = ITC.get(key), d = c.width * s; g.save(); g.imageSmoothingEnabled = false; g.globalAlpha *= a; g.drawImage(c, x - d / 2, y - d / 2, d, d); g.restore();
}
// 직접 그린 픽셀 배경(휴대폰 세로 / 컴퓨터 가로)
const PXBG = new Set(['C1_home', 'A1_orchard', 'A3_shops', 'A5_rain_alley', 'A4_bridge', 'C2_eaves', 'C2b_slack', 'C2b_slack_dark', 'C3_room', 'C4b_doorcrack', 'C5_broadcast', 'C4_thread', 'S7_snow', 'S8_deck', 'S9_stairs']);
function pxURL(n) { const p = pxName(n); return p ? `url(art/${p}.webp)` : pixURL(n); }
function pxName(n) { return PXBG.has(n) ? `px_${n}_${innerWidth > innerHeight ? 'pc' : 'm'}` : null; }
function cover(n) {
  const pn = pxName(n), pi = pn && img(pn);
  if (pi && pi.naturalWidth) { const s = Math.max(W / pi.naturalWidth, H / pi.naturalHeight), w = pi.naturalWidth * s, h = pi.naturalHeight * s; g.save(); g.imageSmoothingEnabled = false; g.drawImage(pi, (W - w) / 2, (H - h) / 2, w, h); g.restore(); return; }
  const pb = pixCover(n, W, H);
  if (pb) { g.save(); g.imageSmoothingEnabled = false; g.drawImage(pb.cv, pb.x, pb.y, pb.w, pb.h); g.restore(); return; }
  const i = img(n); if (!i.naturalWidth) { g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, W, H); return; }
  const s = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * s, h = i.naturalHeight * s;
  g.drawImage(i, (W - w) / 2, (H - h) / 2, w, h);
}
function hash(a) { const x = Math.sin(a * 127.1) * 43758.5453; return x - Math.floor(x); }

// 줄 높이(거미가 끌어당긴 모양): x에서의 y
function stringY(x) {
  const { cx, cy, xL, xR } = GEO, d = S.d;
  if (x < cx) return cy + d * (x - xL) / (cx - xL);
  return cy + d * (xR - x) / (xR - cx);
}
function crayonLine(pts, w, col, dark) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (dark) { g.strokeStyle = dark; g.lineWidth = w + 2.2; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
}
function web(x, y, s, flip) { // 줄 끝 작은 거미줄 장식
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
  g.strokeStyle = 'rgba(250,244,230,.75)'; g.lineWidth = 1.2;
  const ang = [-1.2, -0.75, -0.3, 0.3, 0.75, 1.2];
  ang.forEach(a => { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * s, Math.sin(a) * s); g.stroke(); });
  [0.4, 0.7, 0.95].forEach(r => { g.beginPath(); ang.forEach((a, i) => { const px = Math.cos(a) * s * r, py = Math.sin(a) * s * r; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); });
  g.restore();
}

function loop() {
  if (!G.on) return;
  requestAnimationFrame(loop);
  const b = G.paused ? G.pb : beatNow(), now = performance.now();
  update(b, now);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (ZOOM > 0.002) { const zx = ROT ? GEO.cy : GEO.cx, zy = ROT ? H - GEO.cx : GEO.cy; g.translate(zx, zy); g.scale(1 + ZOOM, 1 + ZOOM); g.translate(-zx, -zy); ZOOM *= 0.88; }
  if (SHAKE > 0.2) { g.translate((Math.random() - .5) * SHAKE, (Math.random() - .5) * SHAKE); SHAKE *= 0.86; }
  cover(G.st.bg);
  if (G.st.n === 4 || G.st.rain) drawRain(b, now);
  g.fillStyle = 'rgba(40,30,20,.08)'; g.fillRect(-10, -10, W + 20, H + 20);
  if (ROT) { g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 2); g.translate(-H / 2, -W / 2); [W, H] = [H, W]; }
  for (const n of G.notes) if (n.kind === 'stay') drawBand(n, b, now);
  waterStep(b, now);
  drawString();
  drawBeads(now);
  drawBabies(b, now);
  // 다음에 칠 물건(G.nextFall)만 진하게·고리 표시, 뒤에 줄 선 건 흐리고 작게. 다음 것이 맨 위에 그려지게 거꾸로 그림
  const isF = n => n.kind === 'rescue' || n.kind === 'band' || n.kind === 'any';
  G.nextFall = G.notes.find(n => !n.state && isF(n));
  for (let i = G.notes.length - 1; i >= 0; i--) { const n = G.notes[i]; if (n.kind === 'drop') drawDrop(n, b, now); else if (n.kind === 'drip') drawDrip(n, b); else if (isF(n)) drawFall(n, b, now); }
  drawSpider(now);
  drawMeter();
  drawParticles();
  drawImpacts(now);
  let keep = null;
  if (ROT) { g.restore(); [W, H] = [H, W]; keep = { ...GEO }; Object.assign(GEO, GEOH); } // 글자·표시는 돌리지 않고 화면 기준으로
  drawWet(now);
  drawPops();
  drawTiming(now);
  drawCoach(now);
  drawCount(b);
  drawHint(b);
  if (keep) Object.assign(GEO, keep);
  if (!G.paused) UI.progress(Math.max(0, Math.min(1, b / G.total)));
}

function update(b, now) {
  // 거미 위치
  if (S.held && P.id !== null) {
    const pull = Math.max(G.upOnly ? -6 : -GEO.PM, Math.min(GEO.PM, P.y - P.y0));
    S.d += (pull * 0.62 - S.d) * 0.45;
  } else if (S.mode === 'fly') {
    const u = b - S.fly.b0, F = S.fly, OUT = .28, STAY = 0, BACK = .34; // 전작 곡선이지만 꼭대기에서 버티지 않고 바로 떨어짐(박치기라서)
    let tgt;
    if (u < OUT) tgt = F.from + (F.to - F.from) * EB(u / OUT, F.s);
    else if (u < OUT + STAY) tgt = F.to;
    else if (u < OUT + STAY + BACK) tgt = F.to * (1 - EIO((u - OUT - STAY) / BACK));
    else { tgt = 0; S.mode = 'rest'; }
    S.tgt = tgt;
    if (u > 0.4 && S.pose === 'swing') S.pose = 'stand';
  } else {
    S.tgt = Math.min(GEO.R * 0.22, WATER.mass * GEO.R * 0.02);
  }
  // 전작 용수철(VW): 목표가 툭 바뀌면(놓기·잡기) 그 차이만큼 출렁이다 가라앉음
  if (!S.held) {
    const dt = Math.min(.033, S.lastT ? (now - S.lastT) / 1000 : 0);
    if (S.rebase) { S.vw = S.d - S.tgt; S.rebase = false; }
    if (dt > 0) for (let k = 0; k < 3; k++) { const h = dt / 3; S.vwv += (-640 * S.vw - 10 * S.vwv) * h; S.vw += S.vwv * h; }
    S.d = S.tgt + S.vw;
  } else { S.vw = 0; S.vwv = 0; }
  S.lastT = now;
  // 흔들기 게이지: 멈추면 천천히 빠짐(전작)
  if (S.held && !S.charged && performance.now() - P.lastRevT > 300) S.charge = Math.max(0, (S.charge || 0) - 1 / 60 / (G.spb * 2.5));
  if (S.pose === 'curl' && now > S.poseT) S.pose = 'stand';
  if (G.paused || G.ended) return;
  // 이 레벨에서 새로 나오는 것: 처음 다가올 때 멈추고 거미스타그램 게시물로 알려 줌
  if (G.L.tips && b > -1) {
    const nx = G.notes.findIndex(n => !n.state);
    if (nx >= 0) {
      const n = G.notes[nx], p = G.notes[nx - 1];
      G.L.tips.forEach((tp, k) => {
        const key = 'sp-tip3-' + G.L.id + '-' + k;
        if (G.tipDone[k] || localStorage.getItem(key) === '1') return;
        if (n.b - b < (tp.early || 3.6) && tp.at(n, p)) { G.tipDone[k] = 1; localStorage.setItem(key, '1'); UI.tip(tp); }
      });
    }
  }
  if (G.paused) return;
  // 물기 털기 첫 번: 놓을 때가 되면 멈추고 하나씩 따라 하게(전작 튜토리얼 멈춤처럼)
  if (G.L.coach && !G.coachDone) { const n = G.notes.find(n => n.kind === 'drop' && !n.state); if (n && b >= trOf(n) - 0.6 / G.spb * 0.5) { G.coach = { n, step: 0 }; G.coachDone = 1; holdOn(); return; } }
  // 놓침 처리
  for (const n of G.notes) {
    if (n.state) continue;
    if (n.kind === 'stay') { if (b > n.b + 0.25) { n.state = 1; n.res = 'p'; G.perf++; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); pop('가만히 완벽', '#d9572b'); UI.hudUpdate(); } continue; }
    if ((b - trOf(n)) * G.spb > winOf(n)) judge(n, false, 0, n.kind === 'drop' ? '흠뻑…' : '놓침');
  }
  if (b > G.total + 1.5) endLevel(false);
}

function drawGuideLine(b) {
  const nx = G.notes.find(n => !n.state && (n.kind === 'band' || n.kind === 'stay' || n.kind === 'any') && n.b - b < 4.5);
  const st = G.st.n, x = GEO.cx + 0.5 * GEO.speed;
  const a = st <= 2 ? 0.55 : 0.2;
  g.save(); g.strokeStyle = `rgba(250,244,230,${nx ? a : a * 0.4})`; g.lineWidth = 2.5; g.setLineDash([7, 9]);
  g.beginPath(); g.moveTo(x, GEO.cy - GEO.R * 1.5); g.lineTo(x, GEO.cy + GEO.R * 1.5); g.stroke(); g.restore();
}

function drawBand(n, b, now) {
  const lf = G.st.leaf, R = GEO.R, cy = GEO.cy, sz = GEO.leaf;
  const burst = n.burst ? (now - n.burst) / 700 : 0;
  if (burst > 1) return;
  const fade = 1 - burst;
  const t = now / 1000;
  if (n.kind === 'any') {
    if (n.state === 1 && b >= n.b) { const f = b - n.b; if (f > 1.4) return; const d = n.kdir || 1;
      drawImg(lf.any, GEO.cx + f * W * 0.5, cy - d * f * R * 1.4 + f * f * R * 1.1, R * 0.62, f * 9, f > 1 ? (1.4 - f) / .4 : 1); return; }
    const a = n.state === 2 && x < GEO.cx ? Math.max(0, 1 - (GEO.cx - x) / (R * 1.2)) : 1;
    drawImg(lf.any, x, cy, R * 0.62, Math.sin(t * 2 + n.b) * 0.12, a);
    return;
  }
  if (n.kind === 'stay') { // 솜털: 위에서 천천히 내려와 거미 곁을 스쳐 지나감. 쳐내면(튕기면) 흩어짐
    if (b < n.b - 3.2 || b > n.b + 2.6) return;
    const fy = cy + (b - n.b) * R * 0.95, fx = GEO.cx + Math.sin(b * 1.3 + n.b) * R * 0.18;
    for (let k = -1; k <= 1; k++) {
      const h1 = hash(n.b * 7.3 + k), h2 = hash(n.b * 3.1 + k * 5.7);
      const ox = burst ? (h1 - .5) * 160 * burst : 0, oy = burst ? (h2 - .3) * 140 * burst + 60 * burst * burst : 0;
      drawImg(lf.stay, fx + k * sz * 0.7 + ox, fy + (h1 - .5) * sz * .6 + Math.sin(t * 1.6 + k) * 3 + oy, sz * (0.85 + h2 * .3), (h1 - .5) + burst * 4 * (h2 - .5), (1 - Math.abs(k) * .18) * fade);
    }
    return;
  }
  // 잎 한 장이 거미가 튀어 오를 높이로 날아옴 → 박자에 맞춰 튕기면 거미가 들이받아 쳐냄
  const gy = cy - n.dir * ampOf(n.str), name = hash(n.b * 1.7) < .5 ? lf.s : lf.w, s = sz * 1.5;
  if (n.state === 1) {
    const hb = Math.max(n.b, n.hitB ?? (n.hitB = n.b));
    if (b >= hb) {
      const f = b - hb; if (f > 1.4) return;
      if (!n.knocked) { n.knocked = 1; SHAKE = n.str === 's' ? 6 : 3; AU.noise2(AU.now(), 0.16, 0.08, 1600);
        for (let k = 0; k < 10; k++) PT.push({ x: GEO.cx, y: gy, vx: (Math.random() - .5) * 7, vy: -Math.random() * 3, life: .7, kind: 'dust' }); }
      const side = hash(n.b * 2.3) < .3 ? -1 : 1;
      const kx = GEO.cx + side * f * W * 0.5, ky = gy - n.dir * f * R * 1.4 + f * f * R * 1.1;
      drawImg(name, kx, ky, s * (1 + f * .2), side * f * 10, f > 1 ? (1.4 - f) / .4 : 1);
      return;
    }
  }
  const pass = n.state === 2 && x < GEO.cx ? Math.max(0, 1 - (GEO.cx - x) / (R * 1.2)) : 1;
  if (pass <= 0) return;
  drawImg(name, x, gy + Math.sin(t * 2.2 + n.b) * 3, s, Math.sin(t * 1.4 + n.b) * 0.18 + (n.state === 2 ? (GEO.cx - x) / 80 : 0), pass);
  // 맞힐 자리 표시(1·2단계만): 거미가 닿을 높이에 점선 동그라미
  if (!n.state && G.st.n <= 2 && n.b - b < 3) {
    g.save(); g.strokeStyle = 'rgba(255,250,236,.7)'; g.lineWidth = 2; g.setLineDash([3, 5]);
    g.beginPath(); g.arc(GEO.cx, gy, s * 0.55, 0, Math.PI * 2); g.stroke(); g.restore();
  }
}

// ---- 픽셀 펜(2px 칸에 맞춰 찍음): 줄·기둥·거미줄을 배경과 같은 결로 ----
function pxU() { return Math.max(2, Math.round(GEO.R / 80)); }
function pxDot(x, y, w, col) { const u = pxU(); g.fillStyle = col; g.fillRect(Math.round(x / u) * u - (w * u) / 2 | 0, Math.round(y / u) * u - (w * u) / 2 | 0, w * u, w * u); }
function pxLine(x0, y0, x1, y1, w, col) {
  const u = pxU(), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / u));
  for (let i = 0; i <= n; i++) pxDot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, col);
}
function pxSag(x0, y0, x1, y1, sag, w, col) { // 늘어진 실(가운데가 처짐)
  const u = pxU(), n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / u));
  for (let i = 0; i <= n; i++) { const t = i / n; pxDot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag, w, col); }
}
// 모서리 거미줄: (x,y)에서 a0~a1 방향으로 부채꼴
function pxWeb(x, y, r, a0, a1, col) {
  const k = 5;
  for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k; pxLine(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, col); }
  for (const f of [0.35, 0.62, 0.88]) for (let i = 0; i < k; i++) {
    const p = a0 + (a1 - a0) * i / k, q = a0 + (a1 - a0) * (i + 1) / k;
    pxSag(x + Math.cos(p) * r * f, y + Math.sin(p) * r * f, x + Math.cos(q) * r * f, y + Math.sin(q) * r * f, -r * 0.06 * f, 1, col);
  }
}
// 나무 기둥: 결·옹이·거미줄 감은 자리까지 점으로 찍어 한 번만 만들고 돌려 씀. (x1,y1)→(x2,y2), 줄은 가운데에 묶임
const POST = new Map();
function pxPost(x1, y1, x2, y2) {
  const u = pxU(), n = Math.max(12, Math.round(Math.hypot(x2 - x1, y2 - y1) / u)), Wd = 13;
  if (!POST.has(n)) {
    const c = document.createElement('canvas'); c.width = Wd; c.height = n; const q = c.getContext('2d'), dot = (x, y, col, w = 1, h = 1) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
    const rim = 'rgba(255,246,226,.8)', ink = '#22142a', wood = ['#b87c5e', '#a0664f', '#a0664f', '#84504a', '#6a3e44', '#6a3e44', '#50303c', '#3c2434', '#3c2434'];
    dot(1, 0, rim, Wd - 2, n); dot(0, 1, rim, Wd, n - 2); dot(1, 1, ink, Wd - 2, n - 2);
    for (let x = 0; x < 9; x++) for (let y = 2; y < n - 2; y++) {
      const r = hash(x * 3.7 + Math.floor((y + hash(x) * 17) / (5 + x % 3 * 3)) * 9.1), k = Math.max(0, Math.min(8, x + (r > .8 ? 2 : r < .16 ? -1 : 0))); dot(x + 2, y, wood[k]);
    }
    for (let y = 9; y < n - 12; y += 23) { if (Math.abs(y - n / 2) < 14) continue; const x = 4 + Math.floor(hash(y) * 3); dot(x, y, '#50303c', 3, 4); dot(x + 1, y + 1, '#2e1a2a', 1, 2); dot(x - 1, y - 1, '#b87c5e', 3, 1); }
    dot(2, 2, '#d49a70', 7, 1); dot(2, 3, '#b87c5e', 8, 1); dot(2, n - 4, '#3c2434', 9, 2);
    // 감긴 실: 가운데 매듭 자리는 촘촘히, 위아래 끝은 두 줄씩
    const wrap = (y, m) => { for (let i = 0; i < m; i++) for (let x = 0; x < Wd; x++) { const yy = y + i * 2 + (x > 6 ? 1 : 0) - (i % 3 === 1 && x < 4 ? 1 : 0); dot(x, yy, x < 3 ? '#fffaf0' : x < 9 ? '#f0e2d2' : '#b89aa4'); dot(x, yy + 1, x < 9 ? '#8a6470' : '#4a2c3c'); } };
    wrap(Math.round(n / 2) - 5, 5); wrap(8, 2); wrap(n - 13, 2);
    POST.set(n, c);
  }
  const c = POST.get(n), a = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2, L = Math.hypot(x2 - x1, y2 - y1);
  g.save(); g.imageSmoothingEnabled = false; g.translate((x1 + x2) / 2, (y1 + y2) / 2); g.rotate(a); g.drawImage(c, -Wd * u / 2, -L / 2, Wd * u, L); g.restore();
}
// 꼰 거미줄: 먹 테 + 밝은 실 두 칸, 세 칸마다 꼬인 그늘
function pxRope(x0, y0, x1, y1, ink) {
  const u = pxU(), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / u)), v = Math.abs(y1 - y0) > Math.abs(x1 - x0);
  pxLine(x0, y0, x1, y1, 4, ink);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, k = i % 4; pxDot(x, y, 2, '#fff6e4'); if (k < 2) pxDot(x + (v ? (k ? u : 0) : 0), y + (v ? 0 : (k ? u : 0)), 1, '#d8a8a8'); }
}
function drawTriString() { // 십자·세 갈래: 가닥마다 보통 줄과 같은 꾸밈(끝에 긴 기둥+밝은 테, 모서리 거미줄, 늘어진 자락, 매듭)
  const { cx, cy, R } = GEO, u = pxU(), a = TAX[S.ax || 0], px = cx - a.x * S.d, py = cy - a.y * S.d;
  const ink = '#2b2030', silk = '#f6eedb', silkD = 'rgba(246,238,219,.55)';
  const wink = WATER.wet > 0.3 ? '#1e2a44' : ink, L = Math.min(Math.min(W, H) * 0.46, R * 2.4);
  const ends = TAX.map(t => { const Lt = TAX === TAX4 ? Math.min(Math.abs(t.x) * W * 0.44 + Math.abs(t.y) * H * 0.37, R * 3.4) : L; return { t, x: cx - t.x * Lt, y: cy - t.y * Lt }; });
  // 기둥: 가닥 끝에 가닥과 직각으로 길게
  for (const e of ends) {
    const nx = -e.t.y, ny = e.t.x, h = TAX === TAX4 && Math.abs(e.t.y) > .5 ? Math.min(R * 0.9, W * 0.15) : TAX === TAX4 ? R * 1.35 : R * 0.8, ox = -e.t.x * u * 2, oy = -e.t.y * u * 2;
    const x1 = e.x + ox + nx * h, y1 = e.y + oy + ny * h, x2 = e.x + ox - nx * h, y2 = e.y + oy - ny * h;
    pxPost(x1, y1, x2, y2);
  }
  // 모서리 거미줄: 기둥과 가닥 사이 한쪽 구석
  ends.forEach((e, i) => { const ang = Math.atan2(e.t.y, e.t.x), sd = i % 2 ? 1 : -1;
    pxWeb(e.x + e.t.x * u * 2, e.y + e.t.y * u * 2, R * (i % 2 ? 0.36 : 0.42), ang + (sd > 0 ? 0.05 : -Math.PI / 2 + 0.05), ang + (sd > 0 ? Math.PI / 2 - 0.05 : -0.05), silkD); });
  // 늘어진 자락: 누운 가닥 밑에만(중력 방향으로 처짐)
  for (const e of ends) {
    if (Math.abs(e.t.x) < 0.5) continue;
    for (const [t0, t1, sg] of [[0.18, 0.34, 0.07], [0.52, 0.62, 0.05], [0.72, 0.9, 0.08]]) {
      const ax = e.x + (px - e.x) * t0, ay = e.y + (py - e.y) * t0, bx = e.x + (px - e.x) * t1, by = e.y + (py - e.y) * t1;
      pxSag(ax, ay, bx, by, R * sg, 1, silkD);
    }
  }
  // 굵은 줄
  for (const e of ends) pxRope(e.x, e.y, px, py, wink);
  for (const e of ends) { pxDot(e.x, e.y, 5, ink); pxDot(e.x, e.y, 2, silk); }
}
function drawString() {
  if (TRI) return drawTriString();
  const { cx, cy, xL, xR, R, H: _ } = GEO, d = S.d, u = pxU();
  const ink = '#2b2030', silk = '#f6eedb', silkD = 'rgba(246,238,219,.55)';
  const top = cy - R * 1.75, bot = cy + R * 1.75;
  // 기둥 두 개(위아래로 길게)
  for (const [x, s] of [[xL, -1], [xR, 1]]) {
    const px = x + s * u * 2;
    pxPost(px, top, px, bot);
  }
  // 모서리 거미줄: 왼쪽은 줄 아래, 오른쪽은 줄 위
  pxWeb(xL + u * 2, cy, R * 0.42, 0.05, Math.PI / 2 - 0.05, silkD);
  pxWeb(xR - u * 2, cy, R * 0.36, Math.PI + 0.05, Math.PI * 1.5 - 0.05, silkD);
  // 줄 밑에 늘어진 거미줄 자락(줄과 같이 움직임)
  for (const [t0, t1, sg] of [[0.18, 0.34, 0.07], [0.52, 0.62, 0.05], [0.72, 0.9, 0.08]]) {
    for (const side of [-1, 1]) {
      const xa = side < 0 ? xL + (cx - xL) * t0 : cx + (xR - cx) * (1 - t1), xb = side < 0 ? xL + (cx - xL) * t1 : cx + (xR - cx) * (1 - t0);
      pxSag(xa, stringY(xa), xb, stringY(xb), R * sg, 1, silkD);
    }
  }
  // 굵은 줄: 거미 자리에서 V자로 꺾임
  const wink = WATER.wet > 0.3 ? '#1e2a44' : ink;
  pxRope(xL, cy, cx, cy + d, wink); pxRope(cx, cy + d, xR, cy, wink);
  // 매듭
  pxDot(xL, cy, 5, ink); pxDot(xR, cy, 5, ink); pxDot(xL, cy, 2, silk); pxDot(xR, cy, 2, silk);
}

// 거미: 꿀렁(튈 때) 4프레임 + 가만히 매달림 2프레임. 프레임은 뚝뚝 끊어서 손그림 애니처럼
function spiderSquash(now) {
  if (S.mode === 'fly' && S.fly) {
    const f = (beatNow() - S.fly.b0) * G.spb * 1000; // 놓은 뒤 ms
    if (f < UP) return [0.78, 1.32]; // 쭉 늘어나며 튀어 오름
    if (f < UP + 70) return [1.36, 0.68]; // 부딪히는 순간 납작
    const fr = Math.min(2, Math.floor((f - UP - 70) / 70));
    if (f < UP + 280) return [[0.9, 1.14], [1.08, 0.94], [1, 1]][fr];
    return [1, 1];
  }
  if (S.held) { const k = Math.min(1, Math.abs(S.d) / GEO.PM); return [1 + k * 0.22, 1 - k * 0.18]; } // 당기는 동안 눌림
  if (S.wob && now - S.wob < 300) { const fr = Math.floor((now - S.wob) / 75); return [[1.3, 0.72], [0.88, 1.16], [1.08, 0.94], [1, 1]][Math.min(3, fr)]; }
  return Math.floor(now / 520) % 2 ? [1.05, 0.95] : [1, 1]; // 매달려 숨쉬기
}
function drawSpider(now) {
  const { cx, cy, R } = GEO;
  const pose = S.pose === 'curl' ? 'D7_curl' : S.pose === 'swing' ? 'D7_swing' : S.pose === 'wave' ? 'D7_wave' : 'D7_stand';
  const w = R * (pose === 'D7_swing' ? 0.42 : 0.5);
    const i = img(pose); if (!i.naturalWidth) return;
  const h = w * i.naturalHeight / i.naturalWidth;
  const a = TRI ? TAX[S.ax || 0] : { x: 0, y: -1 };
  const [sx, sy] = spiderSquash(now), ay = cy - a.y * S.d + h * 0.1; // 줄 잡은 곳(배 아래)을 축으로
  g.save(); g.imageSmoothingEnabled = false; g.translate(cx - a.x * S.d, ay); g.scale(sx, sy);
  const rc = rimmed(i, pose), e = rc.k * w / i.naturalWidth; g.drawImage(rc, -w / 2 - e, -h * 0.72 - e, w + 2 * e, h + 2 * e);
  g.restore();
}

function drawMeter() {
  const on = S.held && G.strOn && !G.coach && !G.notes.some(n => n.kind === 'drop' && !n.state && beatNow() > n.b - 3.2);
  if (!on) return;
  const pull = Math.max(-GEO.PM, Math.min(GEO.PM, P.y - P.y0)), x = GEO.cx + GEO.R * 0.62, cy = GEO.cy, PM = GEO.PM;
  const sgn = pull >= 0 ? 1 : -1;
  g.save();
  // 종이 띠
  g.fillStyle = '#f3ead7'; g.fillRect(x - 9, cy - PM * 0.7 * 0 + (sgn > 0 ? 0 : -PM * 0.7), 18, PM * 0.7);
  g.fillStyle = 'rgba(232,196,64,.85)'; g.fillRect(x - 7, sgn > 0 ? cy : cy - PM * 0.7 * 0.58, 14, PM * 0.7 * 0.58);
  g.fillStyle = 'rgba(200,70,50,.85)'; g.fillRect(x - 7, sgn > 0 ? cy + PM * 0.7 * 0.58 : cy - PM * 0.7, 14, PM * 0.7 * 0.42);
  g.fillStyle = '#2b2520'; g.fillRect(x - 13, cy + pull * 0.7 - 2, 26, 4);
  g.font = '700 12px Galmuri11, sans-serif'; g.textAlign = 'left';
  g.fillText(Math.abs(pull) >= PM * 0.58 ? '힘껏' : '살살', x + 16, cy + pull * 0.7 + 5);
  g.restore();
}

function drawDrop(n, b, now) {
  // 전작 벽돌 깨기 흐름 그대로: 잡고 흔들어 노란 게이지를 채우고, 가운데 큰 숫자 1·2·3을 박자에 맞춰 세다가 '3'에서 놓기.
  // 거미 둘레로 줄어드는 고리가 게이지 고리와 겹치는 순간 = 3. 큰 빗방울은 그 순간 거미 머리에 떨어짐
  const { cx, cy, R } = GEO;
  if (n.state || G.coach) return;
  const tr = trOf(n), fall = 3.2;
  if (b < tr - fall) return;
  const sy = cy + S.d, ty = sy - R * 0.42, w = R * 0.16, f = Math.min(1, (b - (tr - fall)) / fall), y = -R * 0.5 + (ty + R * 0.5) * f * f;
  drawWater(cx, y, w * (1 + Math.sin(now / 90) * 0.04));
  drawCharge(now);
  const r = tr - b, now0 = Math.abs(r) <= .18, pu = .5 + .5 * Math.sin(now / 110);
  const msg = now0 ? '3' : r > 1 && r <= 2.2 ? '1' : r > .18 && r <= 1 ? '2' : '';
  if (msg) { g.save(); g.textAlign = 'center'; g.font = `700 ${Math.round(Math.min(now0 ? 84 : 64, W / (now0 ? 6 : 8)) / 12) * 12}px Galmuri11, sans-serif`;
    g.lineWidth = 7; g.strokeStyle = 'rgba(20,10,40,.85)'; g.strokeText(msg, cx, H * 0.24);
    g.fillStyle = now0 ? '#ffffff' : S.charged ? '#ffd23f' : `rgba(255,${200 + 55 * pu | 0},${120 + 100 * pu | 0},1)`; g.fillText(msg, cx, H * 0.24); g.restore(); }
  if (r > -.1 && r < 2.2) { const rr = R * 0.3 + Math.max(0, r) * R * 0.34; g.save(); g.strokeStyle = now0 ? '#ffffff' : 'rgba(255,210,63,.9)'; g.lineWidth = now0 ? 6 : 3; g.beginPath(); g.arc(cx, sy, rr, 0, Math.PI * 2); g.stroke(); g.restore(); }
  if (!S.held && r < 2.4) bubble(cx, cy + R * 1.05, '잡고 위아래로 흔들기');
  else if (S.held && !S.charged && (S.charge || 0) < .2) bubble(cx, cy + R * 1.05, '위아래로 흔들기');
}
function drawCharge(now) { // 전작 게이지: 거미 둘레 노란 고리가 흔든 만큼 참, 가득 차면 노란 빛이 두근
  const { cx, cy, R } = GEO, x = cx, y = cy + S.d, rr = R * 0.3, c = S.charged ? 1 : (S.charge || 0);
  if (!S.held || c <= 0) return;
  g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,210,63,.25)'; g.lineWidth = 7; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * c); g.stroke();
  if (S.charged) { const pu = .5 + .5 * Math.sin(now / 80), gl = g.createRadialGradient(x, y, 10, x, y, rr * 2); gl.addColorStop(0, `rgba(255,210,63,${.35 + .25 * pu})`); gl.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, rr * 2, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
// ---------- 물: 빗방울이 줄에 맺혀 가운데로 흘러 모이고, 흔들면 떨어져 나감 ----------
const WATER = { beads: [], wet: 0, mass: 0, rain: [], lastD: 0, lastV: 0, t: 0, flash: 0 };
function waterStep(b, now) {
  const W2 = WATER, { cx, R, xL, xR } = GEO, half = cx - xL;
  // 물방울 노트: 3박 전부터 빗방울이 하나씩 떨어져 줄에 맺힘
  for (const n of G.notes) {
    if (n.kind !== 'drop' || n.state || b < n.b - 3.2) continue;
    n.sp = n.sp || 0;
    if (!n.cue && b > n.b - 3) { n.cue = 1; const t0 = G.t0; for (const k of [2, 1]) AU.noise2(t0 + (n.b - k) * G.spb, 0.22, 0.09, 5000); }
    while (n.sp < 7 && b > n.b - 3.2 + n.sp * 0.28) { const k = n.sp++; const u = (hash(n.b * 9.1 + k) * 2 - 1) * 0.85;
      W2.beads.push({ u, v: 0, r: R * (0.045 + hash(n.b + k * 3.3) * 0.03), fall: 1, n, wob: 0 }); }
  }
  const dt = Math.min(2, (now - (W2.t || now)) / 16.7); W2.t = now;
  const vd = S.d - W2.lastD, acc = vd - W2.lastV; W2.lastD = S.d; W2.lastV = vd;
  let mass = 0;
  for (let i = W2.beads.length - 1; i >= 0; i--) {
    const d = W2.beads[i];
    if (d.fall > 0) { d.fall -= 0.09 * dt; if (d.fall <= 0) { d.wob = 1; AU.ctx && AU.pluck(96 + Math.floor(hash(d.u) * 5), AU.now(), 0.05, AU.sfx, 0.9); } continue; }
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
function beadXY(d) { const x = GEO.cx + d.u * (GEO.cx - GEO.xL); return [x, stringY(x)]; }
function flingBead(d, vd, spray) {
  const [x, y] = beadXY(d), n = spray ? 2 : 4 + Math.round(d.r / GEO.R * 60);
  for (let k = 0; k < n; k++) PT.push({ x, y: y + d.r, vx: (Math.random() - .5) * 5 + d.u * 3, vy: vd * 0.9 + (Math.random() - .5) * 4, life: 1, kind: 'drop' });
  AU.ctx && AU.noise2(AU.now(), spray ? 0.04 : 0.08, 0.05, 3000);
}
function waterBurst(n) { // 제대로 털었을 때: 줄이 탁 튕기며 모인 물이 파바박 사방으로
  const W2 = WATER, now = performance.now(), cx = GEO.cx, cy = GEO.cy + S.d;
  let vol = 0;
  for (const d of W2.beads) { vol += d.r; const [x, y] = beadXY(d), m = 8 + Math.round(d.r / GEO.R * 160);
    for (let k = 0; k < m; k++) { const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.6, v = 7 + Math.random() * 13; PT.push({ x, y: y + d.r, vx: Math.cos(a) * v + d.u * 6, vy: Math.sin(a) * v, life: 1.3 + Math.random() * .5, kind: 'splash', s: 2 + Math.floor(Math.random() * 3) }); } }
  for (let k = 0; k < 70; k++) { const a = Math.random() * Math.PI * 2, v = 8 + Math.random() * 16; PT.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, life: 1.4 + Math.random() * .6, kind: 'splash', s: 2 + Math.floor(Math.random() * 4) }); }
  // 큰 물덩이 몇 개는 포물선으로 멀리
  for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 12 + Math.random() * 8; PT.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2, kind: 'blob', r: GEO.R * (0.04 + Math.random() * 0.04) }); }
  W2.beads.length = 0; W2.flash = now; W2.ring = now; SHAKE = 18; W2.wet = 0; ZOOM = 0.07;
  AU.splash(); AU.splash(); AU.bump(); AU.pluck(79, AU.now(), 0.35, AU.sfx, 0.9); AU.pluck(86, AU.now() + 0.03, 0.25, AU.sfx, 0.9);
  if (navigator.vibrate) try { navigator.vibrate([20, 30, 40]); } catch (e) {}
  IMP.push({ x: cx, y: cy, t: now, big: true, word: '탈탈!', col: '#bfe4ff' });
  S.wob = now; n.splashed = 1;
}
function drawBeads(now) {
  for (const d of WATER.beads) {
    const x0 = GEO.cx + d.u * (GEO.cx - GEO.xL);
    if (d.fall > 0) { const y = stringY(x0) - d.fall * GEO.R * 2.2; pxLine(x0, y - GEO.R * 0.12, x0, y, 1, 'rgba(200,228,250,.85)'); continue; }
    const y = stringY(x0), st = 1 + Math.sin(now / 60 + d.u * 9) * 0.25 * d.wob; // 흔들릴 때 출렁
    drawWater(x0, y + d.r * 1.15 * st, d.r * (2 - st) * 0.9 + d.r * 0.1);
  }
}
function drawRain(b, now) { // 진짜로 내리는 비(옅게). 물방울이 다가오면 더 세짐
  const W2 = WATER, heavy = G.notes.some(n => n.kind === 'drop' && !n.state && b > n.b - 4 && b < n.b + 0.3);
  const want = heavy ? 110 : 45;
  while (W2.rain.length < want) W2.rain.push({ x: Math.random() * (W + 200) - 100, y: Math.random() * H, v: 9 + Math.random() * 6, l: 10 + Math.random() * 14 });
  if (W2.rain.length > want) W2.rain.length = want;
  g.save(); g.strokeStyle = 'rgba(205,222,245,.28)'; g.lineWidth = 1.5; g.beginPath();
  for (const r of W2.rain) { r.y += r.v; r.x -= r.v * 0.18; if (r.y > H) { r.y = -20; r.x = Math.random() * (W + 200) - 50; } g.moveTo(r.x, r.y); g.lineTo(r.x + r.l * 0.18, r.y - r.l); }
  g.stroke(); g.restore();
}
function drawWet(now) {
  const fk = WATER.flash ? (now - WATER.flash) / 260 : 1;
  if (fk < 1) { g.save(); g.fillStyle = `rgba(210,238,255,${0.45 * (1 - fk)})`; g.fillRect(0, 0, W, H); g.restore(); } // 줄에 물이 맺히면 화면 가장자리가 젖어 보임(흔들어야 한다는 신호)
  const w = WATER.wet; if (w < 0.02) return;
  g.save();
  const gr = g.createRadialGradient(GEO.cx, GEO.cy, Math.min(W, H) * 0.3, GEO.cx, GEO.cy, Math.max(W, H) * 0.75);
  gr.addColorStop(0, 'rgba(60,110,170,0)'); gr.addColorStop(1, `rgba(60,110,170,${0.45 * w})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // 화면(유리)에 맺힌 물방울
  for (let k = 0; k < 18; k++) { const h1 = hash(k * 7.7), h2 = hash(k * 3.3 + 1), edge = h2 < .5;
    const x = edge ? (h1 < .5 ? h1 * W * 0.25 : W - (h1 - .5) * W * 0.25) : h1 * W, y = edge ? h2 * 2 * H : (h1 < .5 ? h2 * H * 0.15 : H - h2 * H * 0.12);
    const r = 4 + hash(k * 1.9) * 9, sl = (now / 1000 * (8 + k % 5)) % 30 * (k % 3 === 0 ? 1 : 0);
    g.globalAlpha = w * (0.5 + hash(k) * 0.4); drawWater(x, y + sl, r); }
  g.restore();
}
function drawTiming(now) { // 전작 타이밍 막대: 가운데 노란 칸 = 완벽, 왼쪽 파랑 = 빠름, 오른쪽 주황 = 느림
  const last = TM.length ? TM[TM.length - 1].t : 0, a = Math.max(0, Math.min(1, (3200 - (now - last)) / 600));
  if (a <= 0) return;
  const bw = Math.min(180, W * 0.42), x0 = 14, y0 = H - 46, s = bw / 2 / GOOD;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(30,24,36,.65)'; g.fillRect(x0 - 4, y0 - 10, bw + 8, 22);
  g.fillStyle = 'rgba(80,150,210,.75)'; g.fillRect(x0, y0 - 3, bw / 2 - PERF * s, 8);
  g.fillStyle = 'rgba(220,140,70,.75)'; g.fillRect(x0 + bw / 2 + PERF * s, y0 - 3, bw / 2 - PERF * s, 8);
  g.fillStyle = 'rgba(240,200,70,.95)'; g.fillRect(x0 + bw / 2 - PERF * s, y0 - 3, PERF * s * 2, 8);
  TM.forEach((m, i) => { const k = (i + 1) / TM.length; g.fillStyle = `rgba(255,250,236,${0.25 + k * 0.75})`; g.fillRect(Math.round(x0 + bw / 2 + Math.max(-GOOD, Math.min(GOOD, m.dt)) * s) - 1, y0 - 8, i === TM.length - 1 ? 4 : 2, 18); });
  g.font = '700 11px Galmuri11, sans-serif'; g.fillStyle = '#cfe6ff'; g.textAlign = 'left'; g.fillText('빠름', x0, y0 - 13); g.textAlign = 'right'; g.fillStyle = '#f0c08a'; g.fillText('느림', x0 + bw, y0 - 13);
  g.restore();
}
// 물기 털기 처음: 멈춘 채로 잡기 → 흔들기 → 놓기를 하나씩
function drawCoach(now) {
  const c = G.coach; if (!c) return;
  const { cx, cy, R } = GEO;
  g.save(); g.fillStyle = 'rgba(20,16,28,.35)'; g.fillRect(0, 0, W, H); g.restore();
  const step = !S.held ? 0 : !S.charged ? 1 : 2;
  const t = ['① 줄을 꾹 잡아요', '② 잡은 채로 위아래로 흔들흔들', '③ 가득! 이제 손을 떼요'][step];
  if (S.held) drawCharge(now);
  bubble(cx, cy - R * 0.9, t);
  bubble(cx, cy + R * 1.0, '젖은 줄은 무거워서 안 울려요');
  // 손가락 그림 대신 화살표: 잡기 = 동그라미, 흔들기 = 위아래 화살표
  g.save(); g.strokeStyle = 'rgba(255,250,236,.9)'; g.lineWidth = 3;
  if (step === 0) { const r = R * 0.18 + Math.sin(now / 200) * 4; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
  if (step === 1) { const o = Math.sin(now / 120) * R * 0.25, x = cx + R * 0.45; g.beginPath(); g.moveTo(x, cy - R * 0.35 + o * 0.3); g.lineTo(x, cy + R * 0.35 + o * 0.3); g.moveTo(x - 8, cy - R * 0.35 + 10 + o * 0.3); g.lineTo(x, cy - R * 0.35 + o * 0.3); g.lineTo(x + 8, cy - R * 0.35 + 10 + o * 0.3); g.moveTo(x - 8, cy + R * 0.35 - 10 + o * 0.3); g.lineTo(x, cy + R * 0.35 + o * 0.3); g.lineTo(x + 8, cy + R * 0.35 - 10 + o * 0.3); g.stroke(); }
  g.restore();
}
function coachRelease() {
  const c = G.coach;
  if (!S.charged) { S.mode = 'rest'; S.charge = 0; pop('동그라미를 채워요', '#3d7fb8'); return; }
  S.charged = false; S.charge = 0;
  G.coach = null; holdOff(); waterBurst(c.n); judge(c.n, true, 0); S.mode = 'fly'; S.fly = { b0: beatNow(), dir: 1, from: S.d, to: -GEO.As * 1.35, s: 2.6 }; S.pose = 'swing'; S.rebase = true;
}
function drawWater(x, y, r) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#9fd0ec'; g.strokeStyle = 'rgba(40,70,100,.5)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -r * 1.5); g.bezierCurveTo(r * 0.9, -r * 0.4, r, r * 0.9, 0, r); g.bezierCurveTo(-r, r * 0.9, -r * 0.9, -r * 0.4, 0, -r * 1.5); g.fill(); g.stroke();
  g.fillStyle = '#f4fbff'; g.beginPath(); g.ellipse(-r * 0.32, r * 0.05, r * 0.16, r * 0.26, 0.3, 0, Math.PI * 2); g.fill();
  g.restore();
}
function drawDrip(n, b) {
  const { cx, R } = GEO, x = cx + R * 0.42, tr = trOf(n);
  if (n.state) { if (n.doneB === undefined) { n.doneB = b; for (let k = 0; k < 5; k++) PT.push({ x, y: stringY(x), vx: (Math.random() - .5) * 4, vy: -Math.random() * 4 - (n.state === 1 ? 2 : 0), life: 0.7, kind: 'drop' }); } return; }
  if (b < tr - 1.6 || b > tr + 0.4) return;
  const f = Math.min(1, (b - (tr - 1.6)) / 1.6), y = -20 + (stringY(x) - 8 + 20) * f * f;
  drawWater(x, y, R * 0.07);
}
function drawRescue(n, b, now) { return drawFall(n, b, now); }
// 떨어지는(아래 방향이면 솟아오르는) 장애물: 거미가 튀어 올라 들이받으면 포물선을 그리며 튕겨 나가 떨어짐
function drawFallTri(n, b, now) { // 세 갈래: 물건이 자기 방향에서 곧게 다가와 가운데 옆 과녁에서 만남
  const { cx, cy, R } = GEO, tr = trOf(n), heavy = n.str === 's', u = TAX[n.ax || 0], item = n.item;
  const w = R * (heavy ? 0.4 : 0.34), D = ampOf(n.str) + R * 0.12, tx = cx + u.x * D, ty = cy + u.y * D;
  const far = Math.max(W, H) * 0.75, isNext = n === G.nextFall;
  if (n.state === 1) {
    if (n.hitB === undefined) n.hitB = b + 0.09;
    if (b < n.hitB) { drawImg(item, tx, ty, w); return; }
    if (!n.counted) { n.counted = 1; n.hs = now + (heavy ? 110 : 60); SHAKE = heavy ? 16 : 8; AU.bump(); if (heavy) AU.kick(AU.now(), 0.7); S.wob = 0; G.got.push(item);
      IMP.push({ x: tx, y: ty, t: now, big: heavy });
      for (let k = 0; k < 14; k++) { const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 6; PT.push({ x: tx, y: ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: .9, kind: 'dust' }); } }
    if (now < n.hs) { drawImg(item, tx, ty, w * 1.25); return; }
    const f = b - n.hitB - 70 / 1000 / G.spb; if (f > 1.3) return;
    drawImg(item, tx + u.x * f * R * 3.6, ty + u.y * f * R * 3.6 - f * R * 1.2 + f * f * R * 4.2, w * (1.12 - f * .35), f * 14, f > .5 ? Math.max(0, (1.3 - f) / .8) * .8 : 1);
    return;
  }
  const fall = Math.max(2, 1.5 / G.spb);
  if (n.state === 2) { const f = b - (n.missB ?? (n.missB = b)); if (f > 0.9) return;
    drawImg(item, tx - u.x * f * R * 2, ty - u.y * f * R * 2 + f * f * R * 3, w, f * 3, (1 - f / 0.9) * .7); return; }
  if (b < tr - fall) return;
  const f0 = Math.min(1, (b - (tr - fall)) / fall), k = 1 - f0, x = tx + u.x * far * k, y = ty + u.y * far * k + k * k * R * 2.2; // 던져진 듯 포물선(중력): 아래서 오면 느려지며 올라오고 위에선 빨라지며 떨어짐
  const left = tr - b, r = w * 0.55 + Math.max(0, left) * R * 0.16;
  if (isNext && b > n.b - fall * 0.8) { g.save(); g.strokeStyle = 'rgba(255,250,236,.9)'; g.lineWidth = 3; g.setLineDash([8, 6]);
    g.beginPath(); g.arc(tx, ty, r, 0, Math.PI * 2); g.stroke(); const near = Math.max(0, 1 - Math.abs(left) * 2.5);
    g.setLineDash([]); g.lineWidth = 2 + near * 3; g.strokeStyle = `rgba(255,214,120,${0.35 + near * 0.65})`; g.beginPath(); g.arc(tx, ty, w * 0.55, 0, Math.PI * 2); g.stroke(); g.restore(); }
  drawImg(item, x, y, isNext ? w : w * .78, heavy ? 0 : Math.sin(now / 220 + n.b) * 0.45, isNext ? 1 : .45);
}
function drawFall(n, b, now) {
  if (TRI) return drawFallTri(n, b, now);
  const { cx, cy, R } = GEO, lf = G.st.leaf, tr = trOf(n);
  const any = n.kind === 'any', res = n.kind === 'rescue';
  const dir = any ? 1 : (n.dir || 1), heavy = n.str === 's';
  const item = n.item || (n.item = any ? lf.any : hash(n.b * 1.7) < .5 ? lf.s : lf.w);
  const light = !heavy; // 무게: 가벼운 건(잎·클립) 팔랑팔랑 / 무거운 건(열쇠·병뚜껑) 흔들림 없이 뚝
  const ty = any ? cy - GEO.Aw - R * 0.1 : cy - dir * (ampOf(n.str) + R * 0.12);
  const w = res ? R * (heavy ? 0.4 : 0.34) : any ? R * 0.5 : R * (heavy ? 0.4 : 0.34);
  const side = hash(n.b) < .5 ? -1 : 1, RU = ROT ? Math.PI / 2 : 0; // RU: 옆줄에서도 물건이 화면에 똑바로 서 보이게
  const GA = R * 1.7; // 옆줄: 위쪽 높이에서 던져져 중력대로 떨어지며 들어옴(돌린 판 x 오프셋)
  if (n.state === 1) {
    const kd = any ? (n.kdir || 1) : dir;
    // 거미가 꼭대기에 닿는 순간(n.hitB)까지는 만날 자리에서 기다림
    if (n.hitB === undefined) n.hitB = b + 0.09; // 놓은 뒤 거미(전작 곡선)가 목표에 닿을 때
    if (b < n.hitB) { drawImg(item, cx, ty, w, RU); return; }
    if (!n.counted) { n.counted = 1; n.hs = now + (heavy ? 110 : 60); SHAKE = heavy ? 16 : 8; AU.bump(); if (heavy) AU.kick(AU.now(), 0.7); S.wob = 0;
      if (res) G.rescued.push(item);
      if (n.kind !== 'any') G.got.push(item);
      IMP.push({ x: cx, y: ty + kd * w * .25, t: now, big: heavy });
      for (let k = 0; k < 14; k++) { const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 6; PT.push({ x: cx, y: ty + kd * w * .25, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: .9, kind: 'dust' }); } }
    // 맞은 직후 아주 잠깐 멈칫(납작) → 밀쳐 낸 쪽으로 확 솟았다가 포물선으로 화면 아래까지 떨어짐
    if (now < n.hs) { drawImg(item, cx, ty - kd * R * 0.04, w * 1.25, RU); return; }
    const f = b - n.hitB - 70 / 1000 / G.spb;
    if (f > 1.3) return; // 쳐낸 건 빨리 퇴장(다음 물건을 가리지 않게)
    // 옆줄(ROT): 돌린 판의 x = 화면 위아래(+x가 화면 위). 옆으로 날아가며 중력대로 화면 아래로 떨어짐
    const x = ROT ? cx + f * R * 1.8 - f * f * R * 4.5 : cx + side * f * W * 0.3, y = ROT ? ty - kd * f * R * 3.6 : ty - kd * f * R * 3.6 + f * f * R * 4.2;
    drawImg(item, x, y, w * (f < .12 ? 1.25 - f : 1.12 - f * .35), side * f * 18 + RU, f > .5 ? Math.max(0, (1.3 - f) / .8) * .8 : 1);
    return;
  }
  const fall = Math.max(2, 1.5 / G.spb), sy = dir > 0 ? -R * 0.5 : H + R * 0.5; // 속도는 늘 같게(약 1.5초)
  if (n.state === 2) {
    // 못 쳐냈으면 줄을 지나쳐 그대로 떨어짐(아래에서 온 건 도로 떨어짐)
    const f = (b - (n.missB ?? (n.missB = b)));
    if (f > 0.9) return;
    const y0 = sy + (ty - sy) * Math.min(1, (n.missB - (tr - fall)) / fall);
    if (ROT) drawImg(item, cx - f * f * R * 5, y0 + dir * f * R * 2, w, f * 3 + RU, (1 - f / 0.9) * .7);
    else { const y = dir > 0 ? y0 + f * R * 1.6 + f * f * R * 3 : y0 + f * f * R * 3.2;
    drawImg(item, cx + f * R * 0.3, y, w, f * 3, (1 - f / 0.9) * .7); }
    if (res && f < 0.8) G.babies.forEach(bb => bb.hurt = now);
    return;
  }
  if (b < tr - fall) return;
  const f0 = Math.min(1, (b - (tr - fall)) / fall); // 놓을 때(tr) 딱 과녁에 들어와서 기다림
  const f = heavy && !ROT ? Math.pow(f0, 1.6) : f0; // 무거운 건 점점 빨라지며 뚝
  const y = sy + (ty - sy) * f;
  const gx = ROT ? GA * (heavy ? 1.15 : 1) * (1 - f0 * f0) : 0; // 옆줄: 옆으로 오면서 위에서 아래로 떨어짐(점점 빨리)
  // 만날 자리에 닫히는 점선 고리: 고리가 잎 크기로 작아질 때 놓기
  const left = tr - b, r = w * 0.55 + Math.max(0, left) * R * 0.16;
  const isNext = n === G.nextFall;
  if (isNext && b > n.b - fall * 0.8) { g.save(); g.strokeStyle = 'rgba(255,250,236,.9)'; g.lineWidth = 3; g.setLineDash([8, 6]);
    g.beginPath(); g.arc(cx, ty, r, 0, Math.PI * 2); g.stroke();
    // 안쪽 과녁(물건 크기): 바깥 고리가 여기 딱 겹칠 때 놓기
    const near = Math.max(0, 1 - Math.abs(left) * 2.5);
    g.setLineDash([]); g.lineWidth = 2 + near * 3; g.strokeStyle = `rgba(255,214,120,${0.35 + near * 0.65})`;
    g.beginPath(); g.arc(cx, ty, w * 0.55, 0, Math.PI * 2); g.stroke(); g.restore(); }
  if (heavy && isNext) { // 무거움 표시: 무게 선
    for (const k of [-1, 0, 1]) ROT ? pxLine(cx + gx + w * 0.62, y + k * w * 0.22, cx + gx + w * (0.62 + 0.3 * f0), y + k * w * 0.22, 1, 'rgba(246,238,219,.55)')
      : pxLine(cx + k * w * 0.22, y - w * 0.62 - dir * 0, cx + k * w * 0.22, y - w * (0.62 + 0.3 * f0) , 1, 'rgba(246,238,219,.55)');
  }
  drawImg(item, cx + gx + (light ? Math.sin(now / 300 + n.b) * R * 0.09 : 0), y, isNext ? w : w * .78, (light ? Math.sin(now / 220 + n.b) * 0.45 : 0) + RU, isNext ? 1 : .45);
}
function drawBabies(b, now) {
  if (!G.babies.length) return;
  for (const bb of G.babies) {
    const x = GEO.cx + bb.x * GEO.R * 1.1, y = stringY(x);
    const i = img(bb.img); if (!i.naturalWidth) continue;
    const w = GEO.R * 0.2, h = w * i.naturalHeight / i.naturalWidth;
    const hurt = bb.hurt ? Math.max(0, 1 - (now - bb.hurt) / 600) : 0;
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.rotate(Math.sin(now / 500 + bb.x * 3) * 0.08 + Math.sin(now / 40) * 0.3 * hurt);
    const rc = rimmed(i, bb.img), e = rc.k * w / i.naturalWidth; g.drawImage(rc, -w / 2 - e, -2 - e, w + 2 * e, h + 2 * e); g.restore();
  }
}
function drawImpacts(now) { // 들이받은 자리: 번쩍 + 퍼지는 고리 + 방사선 + '콩!'
  for (let i = IMP.length - 1; i >= 0; i--) {
    const p = IMP[i], k = (now - p.t) / 320; if (k > 1) { IMP.splice(i, 1); continue; }
    const R = GEO.R * (p.big ? 0.62 : 0.5), e = 1 - (1 - k) * (1 - k);
    g.save(); g.translate(p.x, p.y);
    if (k < 0.22) { g.fillStyle = `rgba(255,252,238,${0.9 - k * 3})`; g.beginPath(); g.arc(0, 0, R * (0.35 + k), 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = `rgba(255,248,226,${1 - k})`; g.lineWidth = Math.max(2, 6 * (1 - k));
    g.beginPath(); g.arc(0, 0, R * (0.3 + e * 0.9), 0, Math.PI * 2); g.stroke();
    g.lineWidth = Math.max(2, 5 * (1 - k)); g.beginPath();
    for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2 + 0.2, r0 = R * (0.45 + e * 0.6), r1 = r0 + R * 0.35 * (1 - k); g.moveTo(Math.cos(t) * r0, Math.sin(t) * r0); g.lineTo(Math.cos(t) * r1, Math.sin(t) * r1); }
    g.stroke();
    const s = 1 + Math.max(0, 0.4 - k * 2);
    g.globalAlpha = 1 - k * k; g.font = `700 ${Math.round(Math.max(24, GEO.R * 0.2) / 12) * 12}px Galmuri11, sans-serif`; g.textAlign = 'center';
    g.translate(R * 0.75, -R * 0.55 - e * 14); g.scale(s, s); g.lineWidth = 6; g.strokeStyle = '#2b2520'; g.strokeText(p.word || '콩!', 0, 0); g.fillStyle = p.col || '#fff6dc'; g.fillText(p.word || '콩!', 0, 0);
    g.restore();
  }
}
function drawParticles() {
  for (let i = PT.length - 1; i >= 0; i--) {
    const p = PT[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.life -= 0.025;
    if (p.life <= 0) { PT.splice(i, 1); continue; }
    if (p.kind === 'dust') { p.vy -= 0.3; p.vx *= 0.93; g.globalAlpha = Math.max(0, p.life); pxDot(p.x, p.y, 2, '#f3ead7'); g.globalAlpha = 1; }
    else if (p.kind === 'splash') { p.vx *= 0.985; pxDot(p.x, p.y, p.s, `rgba(${180 + p.s * 10},225,250,${Math.min(1, p.life)})`); }
    else if (p.kind === 'blob') { p.vy -= 0.05; g.globalAlpha = Math.min(1, p.life); drawWater(p.x, p.y, p.r); g.globalAlpha = 1; if (p.y > H) p.life = 0; }
    else pxDot(p.x, p.y, 3, `rgba(159,208,236,${p.life})`);
  }
}
function drawPops() {
  const y = GEO.cy - GEO.R * 1.75;
  POPS.forEach((p, k) => {
    p.a += 1; const life = p.a / 50; if (life > 1) return;
    const s = 1 + Math.max(0, 0.25 - p.a * 0.03);
    g.save(); g.translate(GEO.cx, Math.max(70, y) - (k === POPS.length - 1 ? 0 : 30) - life * 10); g.scale(s, s);
    g.globalAlpha = 1 - life * life; g.font = `700 ${Math.max(24, Math.round(Math.min(48, GEO.R * 0.24) / 12) * 12)}px Galmuri11, sans-serif`; g.textAlign = 'center';
    g.lineWidth = 6; g.strokeStyle = '#f6eedb'; g.strokeText(p.t, 0, 0); g.fillStyle = p.c; g.fillText(p.t, 0, 0);
    if (p.sub) { g.font = '700 12px Galmuri11, sans-serif'; g.lineWidth = 4; g.strokeText(p.sub, 0, 20); g.fillStyle = p.sub === '빠름' ? '#3d7fb8' : '#c96a2b'; g.fillText(p.sub, 0, 20); }
    g.restore();
  });
}
function bubble(x, y, t) { // 찢은 종이 말풍선: 계단 모서리, 글자는 칸 가운데
  const u = pxU(), fs = Math.max(12, Math.round(Math.max(17, GEO.R * 0.11) / 12) * 12);
  g.save(); g.font = `700 ${fs}px Galmuri11, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const m = g.measureText(t), w = Math.round((m.width + fs * 1.5) / u / 2) * u, h = Math.round((fs + 18) / u / 2) * u;
  x = Math.round(x); y = Math.round(y);
  const plate = (e, col) => { g.fillStyle = col; g.fillRect(x - w - e, y - h - e + u, 2 * w + 2 * e, 2 * h + 2 * e - 2 * u); g.fillRect(x - w - e + u, y - h - e, 2 * w + 2 * e - 2 * u, 2 * h + 2 * e); };
  plate(u, '#2b2520'); g.fillRect(x - 4 * u, y + h, 8 * u, 2 * u); g.fillRect(x - 3 * u, y + h + 2 * u, 6 * u, u); g.fillRect(x - 2 * u, y + h + 3 * u, 4 * u, u); g.fillRect(x - u, y + h + 4 * u, 2 * u, u);
  plate(0, '#f6eedb'); g.fillRect(x - 3 * u, y + h, 6 * u, u); g.fillRect(x - 2 * u, y + h + u, 4 * u, u); g.fillRect(x - u, y + h + 2 * u, 2 * u, u);
  g.fillStyle = '#dccdb0'; g.fillRect(x - w + u, y + h - u, 2 * w - 2 * u, u);
  const up = m.actualBoundingBoxAscent || fs * .8, dn = m.actualBoundingBoxDescent || 0;
  g.fillStyle = '#2b2520'; g.fillText(t, x, Math.round(y + (up - dn) / 2)); g.restore();
}
function drawCount(b) {
  if (b >= 0 || G.paused) return;
  const n = Math.ceil(-b);
  if (n > 4) return;
  g.save(); g.font = `700 ${Math.round(GEO.R * 0.5 / 12) * 12}px Galmuri11, sans-serif`; g.textAlign = 'center';
  g.globalAlpha = 0.85; g.lineWidth = 8; g.strokeStyle = '#f6eedb'; g.strokeText(n, GEO.cx, GEO.cy - GEO.R * 1.1); g.fillStyle = '#2b2520'; g.fillText(n, GEO.cx, GEO.cy - GEO.R * 1.1); g.restore();
}
// 처음 배우는 레벨: 앞 몇 개는 말풍선으로 알려 줌
function drawHint(b) {
  if (!G.guide) return;
  const n = G.notes.find(n => !n.state && n.b - b < 3.2);
  if (!n) return;
  const idx = G.notes.indexOf(n);
  const sameKind = G.notes.slice(0, idx).filter(m => m.kind === n.kind).length;
  if (sameKind >= 3) return;
  const y = GEO.cy + GEO.R * 1.85, left = trOf(n) - b, x = GEO.cx;
  let t = '';
  if (n.kind === 'band') {
    const way = n.dir > 0 ? '아래로 당겨서 (위로 튕겨요)' : '위로 당겨서 (아래로 튕겨요)';
    const pw = n.str === 's' ? '무거워! 끝까지 ' : n.str === 'w' ? '가벼워. 살짝 ' : '';
    if (G.upOnly) { t = left > 0.5 ? '아래로 당겨서 기다리기' : '지금 박치기!'; bubble(x, Math.min(H - 110, y), t); return; }
    t = left > 0.5 ? pw + way : '지금 박치기!';
  } else if (n.kind === 'stay') t = '가만히… 아무것도 안 하기';
  else if (n.kind === 'any') t = left > 0.5 ? '살살이든 힘껏이든 둘 다 OK' : '지금 박치기!';
  else if (n.kind === 'rescue') t = left > 0.5 ? (n.str === 's' ? '무거워! 끝까지 당겨서' : '가벼워. 살짝 당겨서') : '지금 박치기!';
  else if (n.kind === 'drip') t = left > 0.4 ? '살짝 당겨서' : '톡!';
  else return;
  bubble(x, Math.min(H - 110, y), t);
}

document.addEventListener('visibilitychange', () => { if (document.hidden && G.on && !G.ended && !G.paused) UI.pause(); });
