// 물리: 거미(공) · 줄(파동) · 거미줄(실 매듭들) · 떨어지고 튕겨 나가는 물건
// 정해진 동작을 재생하지 않고, 매 순간 힘 → 속도 → 위치를 계산함. 좌표는 놀이판(px), 시간은 초
'use strict';
const B = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, free: 1 }; // 거미: 쉬는 자리(cx, cy)에서 떨어진 만큼
const PHY = { acc: 0, stop: 0, web: [], webT: 0, bodies: [], hitT: 0, trail: [], key: '' };
const CAM = { x: 0, y: 0, vx: 0, vy: 0 }; // 맞을 때 화면이 맞은 쪽으로 밀렸다 돌아옴
const STR = []; // 가닥: { ax, ay(묶인 자리), ox, oy(기둥 흔들림), u(휘어짐) … }
const SN = 21, STEP = 0.002, OMG = 25; // 줄 마디 수, 한 번에 계산하는 시간, 거미가 줄에 매달려 떨리는 빠르기(전작 용수철과 같음)
const U1 = () => GEO.R / 190; // 화면 크기에 맞춘 단위

function grav() { return ROT ? [-1, 0] : [0, 1]; } // 놀이판을 돌린 장에서도 화면 아래가 아래
function strEnds() { // 줄이 묶인 자리들
  const { cx, cy, xL, xR, R } = GEO;
  if (!TRI) return [[xL, cy], [xR, cy]];
  const L = Math.min(Math.min(W, H) * 0.46, R * 2.4);
  return TAX.map(t => { const Lt = TAX === TAX4 ? Math.min(Math.abs(t.x) * W * 0.44 + Math.abs(t.y) * H * 0.37, R * 3.4) : L; return [cx - t.x * Lt, Math.min(cy - t.y * Lt, Math.max(H - 94, cy + R * 1.25))]; }); // 아래 기둥이 타이밍 막대를 덮거나 화면 밖으로 나가지 않게
}
function physReset() {
  PHY.dead = PHY.win = null;
  Object.assign(B, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, free: 1 });
  PHY.bodies.length = 0; PHY.trail.length = 0; FLU.length = 0; SILK.length = 0; PHY.stop = 0; PHY.acc = 0; PHY.hitT = 0; CAM.x = CAM.y = CAM.vx = CAM.vy = 0;
  physLayout();
}
function physLayout() {
  STR.length = 0;
  for (const [x, y] of strEnds()) STR.push({ ax: x, ay: y, ox: 0, oy: 0, ovx: 0, ovy: 0, u: new Float32Array(SN + 2), w: new Float32Array(SN + 2), uv: new Float32Array(SN + 2), wv: new Float32Array(SN + 2) });
  buildWebs(); PHY.key = [W, H, ROT, TRI, GEO.R].join();
}
// 가닥 k의 s 자리(0 = 묶인 곳, 1 = 거미)가 지금 있는 곳
function strPt(k, s) {
  if (PHY.dead) return deadPt(k, s);
  const q = STR[k], f = s * (SN + 1), i = Math.min(SN, Math.floor(f)), t = f - i, ax = q.ax + q.ox, ay = q.ay + q.oy;
  return [ax + (GEO.cx + B.x - ax) * s + q.u[i] * (1 - t) + q.u[i + 1] * t, ay + (GEO.cy + B.y - ay) * s + q.w[i] * (1 - t) + q.w[i + 1] * t];
}
// 거미 속도가 툭 바뀌면 줄은 관성 때문에 뒤처짐 → 휘어짐이 줄을 타고 퍼짐
function kickBall(dx, dy) {
  B.vx += dx; B.vy += dy;
  for (const q of STR) { for (let i = 1; i <= SN; i++) { const s = i / (SN + 1); q.uv[i] -= dx * s * .55; q.wv[i] -= dy * s * .55; }
    const L = Math.hypot(q.ax - GEO.cx, q.ay - GEO.cy), nx = (q.ax - GEO.cx) / L, ny = (q.ay - GEO.cy) / L, p = Math.hypot(dx, dy) * .035; q.ovx -= nx * p; q.ovy -= ny * p; }
}

// 놓기: 당긴 만큼 줄에 쌓인 힘으로 반대쪽으로 날아감. (ux, uy) = 날아갈 쪽, amp = 다다를 거리
function launch(ux, uy, amp) {
  const p = -(B.x * ux + B.y * uy), a = amp * 1.24, v0 = Math.sqrt(Math.max(0, a * a - p * p)) * OMG;
  const lim = 1500 * U1(), sp = Math.hypot(B.vx, B.vy), k = sp > lim ? lim / sp : 1, hv = (B.vx * k) * ux + (B.vy * k) * uy;
  // 손이 움직이던 속도는 옆으로 휘청이는 데 남고, 앞으로는 줄의 힘
  const sx = B.vx * k - ux * hv, sy = B.vy * k - uy * hv;
  kickBall(sx * .5 + ux * v0 - B.vx, sy * .5 + uy * v0 - B.vy); B.free = 0;
}
function ballStep(b, h) {
  if (b.held) { const w = 75 - 10 * (S.en || 0); b.fx = w * w * (b.tx - b.x) - 1.45 * w * b.vx; b.fy = w * w * (b.ty - b.y) - 1.45 * w * b.vy; }
  else { const q = Math.max(0, Math.min(1, (b.free - .12) / .05)), c = 3.4 + 20 * q, om = OMG * (1 + .4 * q), wx = TRI ? om : om * 1.12, gv = grav(), sag = (b.sag || 0) + (b.pull || 0) * q; // 치고 난 뒤엔 줄이 팽팽하게 잡아 금방 멎음
    b.fx = -wx * wx * (b.x - gv[0] * sag) - c * b.vx; b.fy = -om * om * (b.y - gv[1] * sag) - c * b.vy; }
  b.vx += b.fx * h; b.vy += b.fy * h; b.x += b.vx * h; b.y += b.vy * h; b.free += h;
}
function strandStep(h) {
  const c2 = 19 * 19 * (SN + 1) * (SN + 1), lim = GEO.R * .3, g0 = grav(), G0 = 700 * U1();
  for (const q of STR) {
    const { u, w, uv, wv } = q;
    for (let i = 1; i <= SN; i++) {
      const s = i / (SN + 1), ld = q.load ? q.load[i] || 0 : 0;
      uv[i] += (c2 * (u[i + 1] - 2 * u[i] + u[i - 1]) - s * B.fx * .55 + g0[0] * G0 * (1 + ld) - 17 * uv[i] + 150 * (uv[i + 1] - 2 * uv[i] + uv[i - 1])) * h;
      wv[i] += (c2 * (w[i + 1] - 2 * w[i] + w[i - 1]) - s * B.fy * .55 + g0[1] * G0 * (1 + ld) - 17 * wv[i] + 150 * (wv[i + 1] - 2 * wv[i] + wv[i - 1])) * h;
    }
    for (let i = 1; i <= SN; i++) { u[i] = Math.max(-lim, Math.min(lim, u[i] + uv[i] * h)); w[i] = Math.max(-lim, Math.min(lim, w[i] + wv[i] * h)); }
    q.ovx += (-3600 * q.ox - 26 * q.ovx) * h; q.ovy += (-3600 * q.oy - 26 * q.ovy) * h; q.ox += q.ovx * h; q.oy += q.ovy * h; // 기둥
  }
}

// ---------- 물건 ----------
const MASS = { w: .3, one: .45, s: 1.5 }, BALLR = .17; // 거미 무게 = 1
function addBody(n, it, o) { const b = Object.assign({ n, x: it.x, y: it.y, vx: it.vx, vy: it.vy, w: it.w, rot: it.rot, om: it.om || 0, r: it.w * .46, m: MASS[n.str] || .4, item: it.item, st: 'free', g: 500 * U1(), t: 0 }, o); PHY.bodies.push(b); n.body = b; return b; }
// 제때 놓았을 때: 거미가 날아갈 길과 물건이 떨어지는 길을 앞질러 계산해 만나는 순간을 찾음. 살짝 어긋나면 물건 속도를 조금만 고쳐 줌(몇 칸 차이로 헛치지 않게)
function meetBody(b, ux, uy) {
  const c = { ...B, held: 0 }, rs = BALLR * GEO.R + b.r, P = []; let ix = b.x, iy = b.y, vm = 0;
  for (let t = 0; t < .2; t += STEP) {
    ballStep(c, STEP); ix += b.vx * STEP; iy += b.vy * STEP; const vp = c.vx * ux + c.vy * uy; vm = Math.max(vm, vp); P.push([t + STEP, c.x, c.y, vp]);
    const dx = ix - GEO.cx - c.x, dy = iy - GEO.cy - c.y, d = Math.hypot(dx, dy);
    if (t > .012 && d < rs && vp > vm * .4 && (dx * ux + dy * uy) / d > .72) return; // 그대로 두어도 잘 만남
  }
  const want = (b.x - GEO.cx) * ux + (b.y - GEO.cy) * uy - rs; let best = null, bd = 1e9;
  for (const q of P) { if (q[0] < .03 || q[3] < vm * .42) continue; const d = Math.abs(q[1] * ux + q[2] * uy - want); if (d < bd) { bd = d; best = q; } }
  if (!best) best = P[Math.floor(P.length / 2)];
  const side = Math.max(-.45, Math.min(.45, ((b.x - GEO.cx - best[1]) * -uy + (b.y - GEO.cy - best[2]) * ux) / rs)), k = Math.sqrt(1 - side * side); // 비껴 맞은 만큼은 남겨 비스듬히 날아가게
  b.vx = (GEO.cx + best[1] + (ux * k - uy * side) * rs * .97 - b.x) / best[0]; b.vy = (GEO.cy + best[2] + (uy * k + ux * side) * rs * .97 - b.y) / best[0]; b.g = 0;
}
function bodyStep(h) {
  const gv = grav(), G2 = 2700 * U1();
  for (let i = PHY.bodies.length - 1; i >= 0; i--) {
    const b = PHY.bodies[i], g0 = b.hit ? G2 : b.g; b.t += h;
    const dr = b.hit ? (b.m < 1 ? .9 : .15) : 0;
    b.vx += (gv[0] * g0 - b.vx * dr) * h; b.vy += (gv[1] * g0 - b.vy * dr) * h; b.x += b.vx * h; b.y += b.vy * h; b.rot += b.om * h;
    if (!b.hit) {
      const dx = b.x - GEO.cx - B.x, dy = b.y - GEO.cy - B.y, d = Math.hypot(dx, dy) || 1, rs = BALLR * GEO.R + b.r;
      if (d < rs) { const nx = dx / d, ny = dy / d, rel = (B.vx - b.vx) * nx + (B.vy - b.vy) * ny; if (rel > 0) { collide(b, nx, ny, rel); break; } }
    }
    // 쳐 낸 물건은 다시 안 돌아옴: 화면 밖으로 나가면 끝, 화면 안에서 힘이 다해 되돌아오려 하면 그 자리에서 사라짐(새로 떨어지는 것과 헷갈리지 않게)
    const bw = ROT ? H : W, bh = ROT ? W : H, o = b.r * 1.3, out = b.x < -o || b.x > bw + o || b.y < -o || b.y > bh + o;
    if (b.hit && b.st === 'meet' && (b.fade || (b.x - GEO.cx) * b.vx + (b.y - GEO.cy) * b.vy < 0)) b.fade = (b.fade || 0) + h / .16;
    if (b.t > 3 || (b.hit && out) || b.fade >= 1 || b.x < -bw * .5 || b.x > bw * 1.5 || b.y < -bh * .6 || b.y > bh * 1.3) PHY.bodies.splice(i, 1);
  }
}
// 부딪힘: 운동량 보존 + 튕김. 가벼운 건 휙, 무거운 건 묵직하게 날아가고 그만큼 거미도 되밀림
function collide(b, nx, ny, rel) {
  const good = b.st === 'meet', e = good ? .85 : .35, J = (1 + e) * rel / (1 + 1 / b.m), tx = -ny, ty = nx, rt = (B.vx - b.vx) * tx + (B.vy - b.vy) * ty, Jt = .22 * rt / (1 + 1 / b.m);
  b.vx += (J * nx + Jt * tx) / b.m; b.vy += (J * ny + Jt * ty) / b.m; b.om = (rt * .5 / b.r) + (Math.abs(nx) > .05 ? Math.sign(nx) : 1) * (good ? 9 : 4);
  if (good) { const s = Math.hypot(b.vx, b.vy), u = U1(), k = Math.max(1150 * u, 3700 * u * s / (s + 2600 * u)) / s; b.vx *= k; b.vy *= k; }
  else if (Math.abs(b.vx) < 120 * U1() && !ROT) b.vx += (nx >= 0 ? 1 : -1) * 160 * U1();
  kickBall(-(J * nx + Jt * tx), -(J * ny + Jt * ty)); b.hit = true; b.hx = nx; b.hy = ny;
  onHit(b, good, GEO.cx + B.x + nx * BALLR * GEO.R, GEO.cy + B.y + ny * BALLR * GEO.R, nx, ny);
}

// ---------- 물: 알갱이 유체 ----------
// 알갱이끼리 너무 붙으면 밀고 조금 떨어지면 당김(표면장력) → 막이 찢어져 물줄기가 되고, 물줄기가 끊겨 방울이 됨 (Clavet 2005, double density relaxation)
// { x, y, vx, vy(px/초), r, t, ride: 거미에 붙어 있을 남은 시간, dx, dy }
const FLU = [], FLUMAX = 520;
function addWater(x, y, vx, vy, r, o) { if (FLU.length < FLUMAX) FLU.push(Object.assign({ x, y, vx, vy, r, t: 0, ride: 0, nb: 0 }, o)); }
function fluidStep(dt) {
  if (!FLU.length || dt <= 0) return;
  const n = 2, h = Math.min(.033, dt) / n; for (let k = 0; k < n; k++) fluidSub(h);
}
function fluidSub(h) {
  const L = GEO.R * .1, G0 = 3300 * U1(), gv = grav(), bw = ROT ? H : W, bh = ROT ? W : H, f = h * 60, cell = new Map();
  for (let i = FLU.length - 1; i >= 0; i--) {
    const p = FLU[i]; p.t += h;
    if (p.ride > 0) { // 아직 거미에 매달려 감: 거미가 가장 빠를 때쯤 하나씩 떨어져 나와 그 속도로 날아감
      p.ride -= h; p.x = GEO.cx + B.x + p.dx; p.y = GEO.cy + B.y + p.dy;
      if (p.ride <= 0) { p.vx += B.vx * p.k; p.vy += B.vy * p.k; }
    } else { // 중력 + 공기 저항(홀로 떨어진 작은 방울일수록 빨리 느려짐)
      const sp = Math.hypot(p.vx, p.vy) / U1(), c = (p.nb > 2 ? .25 : .7) + sp / (p.nb > 2 ? 2600 : 1300), d = Math.exp(-c * h);
      p.vx = (p.vx + gv[0] * G0 * h) * d; p.vy = (p.vy + gv[1] * G0 * h) * d;
    }
    p.px = p.x; p.py = p.y; if (p.ride <= 0) { p.x += p.vx * h; p.y += p.vy * h; }
    if (p.t > 1.5 || p.x < -L * 3 || p.x > bw + L * 3 || p.y > bh + L * 3 || p.y < -bh * .5) { FLU.splice(i, 1); }
  }
  const key = (a, b) => a * 4096 + b;
  for (const p of FLU) { p.ci = Math.floor(p.x / L); p.cj = Math.floor(p.y / L); const k = key(p.ci, p.cj), c = cell.get(k); if (c) c.push(p); else cell.set(k, [p]); }
  for (const p of FLU) {
    if (p.ride > 0) continue;
    const N = []; let a = 0, b = 0, vx = 0, vy = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cell.get(key(p.ci + i, p.cj + j)) || []) {
      if (o === p || o.ride > 0) continue; const dx = o.x - p.x, dy = o.y - p.y, d = Math.sqrt(dx * dx + dy * dy); if (d >= L) continue;
      const q = 1 - d / L; a += q * q; b += q * q * q; vx += (o.vx - p.vx) * q; vy += (o.vy - p.vy) * q; N.push([o, d > .01 ? dx / d : Math.random() - .5, d > .01 ? dy / d : Math.random() - .5, q]);
    }
    p.nb = N.length; if (!N.length) continue;
    const P = Math.max(-.045, .016 * (a - 2.6)), Pn = .035 * b; let mx = 0, my = 0;
    for (const [o, nx, ny, q] of N) { const D = Math.min(.12, f * f * (P * q + Pn * q * q)) * L * .5; o.x += nx * D; o.y += ny * D; mx -= nx * D; my -= ny * D; }
    p.x += mx; p.y += my; const v = Math.min(.5, .05 * f); p.x += vx / N.length * v * h; p.y += vy / N.length * v * h;
  }
  for (const p of FLU) if (p.ride <= 0) { p.vx = (p.x - p.px) / h; p.vy = (p.y - p.py) / h; }
}

// ---------- 끈적한 실: 부딪힌 물건에 붙어 늘어나다 끊김 ----------
// 그림을 재생하지 않고 실 하나하나를 점을 이은 끈으로 계산함(Verlet). 한쪽은 줄·거미에, 한쪽은 날아가는 물건에 붙음
// → 물건이 멀어지면 팽팽해지다 저마다 다른 때 끊어지고, 끊긴 끝은 탄력으로 오그라들며 공기에 밀려 하늘거리다 사라짐
const SILK = [], SKN = 9;
function silkHit(b, x, y, nx, ny, heavy) {
  const R = GEO.R, tx = -ny, ty = nx, M = heavy ? 13 : 9, S = { t: 0, b, nx, ny, T: [], X: [] }, rnd = Math.random, fly = Math.hypot(b.vx, b.vy);
  // 붙은 자리: 거미 몸 둘레와 그 옆 줄. 옆으로 늘어선 차례대로 놓아 이웃한 실끼리만 이어지게
  const A = []; for (let j = 0; j < M; j++) { const k = j % STR.length, s = 1 - (.03 + rnd() * rnd() * (heavy ? .42 : .32)), q = rnd() < .45 ? null : [k, s], p = q ? strPt(k, s) : [GEO.cx + B.x + (rnd() - .5) * R * .26, GEO.cy + B.y + (rnd() - .5) * R * .12]; A.push([p[0] * tx + p[1] * ty, p, q, p[0] - GEO.cx - B.x, p[1] - GEO.cy - B.y]); }
  A.sort((a, b) => a[0] - b[0]);
  for (let j = 0; j < M; j++) {
    const [, p, q, ox, oy] = A[j], w = ((j + .5) / M - .5) * 1.5 + (rnd() - .5) * .3, ang = -b.rot, hx = -nx * b.r * .55 + tx * w * b.r, hy = -ny * b.r * .55 + ty * w * b.r, N = [], len = R * (.55 + rnd() * (heavy ? 1.35 : .95));
    for (let i = 0; i < SKN; i++) { const f = i / (SKN - 1), X = p[0] + (b.x + hx - p[0]) * f, Y = p[1] + (b.y + hy - p[1]) * f, v = fly * f * .5, sw = (rnd() - .5) * 500 * U1() * f; N.push({ x: X, y: Y, ox: X - (nx * v + tx * sw) / 240, oy: Y - (ny * v + ty * sw) / 240 }); }
    S.T.push({ N, q, ax: ox, ay: oy, hx: Math.cos(ang) * hx - Math.sin(ang) * hy, hy: Math.sin(ang) * hx + Math.cos(ang) * hy, len, max: len * (1.05 + rnd() * .3), cut: 0, k: 1, bold: rnd() < .3, ct: 0 });
  }
  // 이웃 실 사이를 잇는 가는 실: 간격도 자리도 제각각, 조금만 벌어져도 끊어짐
  for (let j = 0; j < M - 1; j++) for (let c = 0, n = 2 + Math.floor(rnd() * 3); c < n; c++) { const i = 1 + Math.floor(rnd() * (SKN - 2)), i2 = Math.max(1, Math.min(SKN - 2, i + Math.floor(rnd() * 3) - 1)); S.X.push({ a: S.T[j].N[i], b: S.T[j + 1].N[i2], max: R * (.2 + rnd() * .34), rest: R * (.05 + rnd() * .1), on: 1, sag: .06 + rnd() * .2 }); }
  SILK.push(S); if (SILK.length > 4) SILK.shift();
}
function silkStep(dt) {
  const h = 1 / 240, gv = grav(), G0 = 420 * U1();
  for (let z = SILK.length - 1; z >= 0; z--) {
    const S = SILK[z]; S.acc = (S.acc || 0) + dt; if (S.t > .8) { SILK.splice(z, 1); continue; }
    while (S.acc >= h) {
      S.acc -= h; S.t += h; const gone = S.b.t > 90 || S.b.fade, ca = Math.cos(S.b.rot), sa = Math.sin(S.b.rot);
      for (const T of S.T) {
        const N = T.N, L = SKN - 1, dr = T.cut ? .965 : .985;
        for (const p of N) { const vx = (p.x - p.ox) * dr, vy = (p.y - p.oy) * dr; p.ox = p.x; p.oy = p.y; p.x += vx + (gv[0] * G0 + Math.sin(S.t * 19 + p.y * .03) * 260 * U1()) * h * h; p.y += vy + (gv[1] * G0 + Math.cos(S.t * 17 + p.x * .03) * 260 * U1()) * h * h; } // 아주 가벼워서 거의 안 떨어지고 바람에 하늘거림
        const pin = () => { const a = T.q ? strPt(T.q[0], T.q[1]) : [GEO.cx + B.x + T.ax, GEO.cy + B.y + T.ay]; N[0].x = a[0]; N[0].y = a[1]; if (!gone && !T.off) { N[L].x = S.b.x + ca * T.hx - sa * T.hy; N[L].y = S.b.y + sa * T.hx + ca * T.hy; } };
        if (gone) T.off = 1; if (T.cut) { T.k += (.55 - T.k) * h * 9; T.ct += h; }
        pin(); const seg = T.len / L * T.k;
        for (let it = 0; it < 7; it++) { for (let i = 0; i < L; i++) { if (T.cut === i + 1) continue; const a = N[i], c = N[i + 1], dx = c.x - a.x, dy = c.y - a.y, d = Math.sqrt(dx * dx + dy * dy); if (d <= seg) continue; const m = (d - seg) / d * .5 * .8; a.x += dx * m; a.y += dy * m; c.x -= dx * m; c.y -= dy * m; } pin(); } // 당기기만 하고 밀지는 못함
        if (!T.cut && (Math.hypot(N[L].x - N[0].x, N[L].y - N[0].y) > T.max || (gone && S.t > .1))) T.cut = 1 + Math.floor((.15 + Math.random() * .7) * L); // 약한 자리에서 끊김
      }
      for (const c of S.X) { if (!c.on) continue; const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y, d = Math.hypot(dx, dy); if (d > c.max) { c.on = 0; continue; } if (d > c.rest) { const m = (d - c.rest) / d * .12; c.a.x += dx * m; c.a.y += dy * m; c.b.x -= dx * m; c.b.y -= dy * m; } } // 이웃 실을 서로 끌어당겨 Y자로 모이게
    }
  }
}

// ---------- 거미줄: 매듭(점)과 실 ----------
// 실제 거미줄 사진(2026-12-26, 주인님이 보내 준 8장)에서 뽑은 규칙
//  1) 테두리 실은 안쪽 실에 끌려 오목하게 휜다  2) 방사실의 가운데는 위로 치우치고, 가운데 둘레는 비어 있다
//  3) 가로실은 촘촘하고 일정한 간격, 방사실 사이에서 아래로 처진다. 끝에서는 되돌아온다  4) 큰 실은 밝고 굵게, 잔실은 거의 안 보이게
//  5) 구석에는 솜처럼 엉킨 잔실이 뭉친다  6) 당겨진 실 셋이 만나면 Y자로 갈라져 둥근 구멍이 된다  7) 찢긴 자리와 늘어진 실오라기, 먼지 뭉치
// 실은 늘어나기만 버티고 밀지는 못함. 줄에 붙은 매듭은 줄과 같이 움직임. l = [매듭, 매듭, 원래 길이, 밝기 단계(0 잔실, 1 가로실, 2 큰 실)]
function buildWebs() {
  const web = PHY.web = [], { R, cx, cy } = GEO; let sd = (G.st ? G.st.n : 1) * 7919 + 13;
  const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; }, rr = (a, b) => a + (b - a) * rnd();
  const mk = () => { const w = { N: [], L: [], fuzz: [], dust: [] }; web.push(w); return w; };
  const node = (w, x, y, pin) => { w.N.push({ x, y, px: x, py: y, pin }); return w.N.length - 1; };
  const link = (w, a, b, sl, lv) => { const p = w.N[a], q = w.N[b]; w.L.push([a, b, Math.hypot(p.x - q.x, p.y - q.y) * sl, lv]); };
  const thread = (w, a, b, sl, m, lv) => { // 두 매듭 사이를 m마디로 이은 실. 지나는 매듭 번호를 돌려줌
    const p = w.N[a], q = w.N[b], L = Math.hypot(p.x - q.x, p.y - q.y) * sl / m, ids = [a];
    for (let i = 1; i < m; i++) ids.push(node(w, p.x + (q.x - p.x) * i / m, p.y + (q.y - p.y) * i / m)); ids.push(b);
    for (let i = 0; i < m; i++) w.L.push([ids[i], ids[i + 1], L, lv]); return ids; };
  const strPin = (w, k, s) => { const [x, y] = strPt(k, s); return node(w, x, y, { k, s }); };
  const postPin = (w, k, x, y) => node(w, x, y, { p: k, x, y }), fix = (w, x, y) => node(w, x, y, { p: -1, x, y });
  const gv = grav(), dang = (w, id, len, lv = 1) => { const m = Math.max(3, Math.round(len / (R * .05))); let last = id; const p = w.N[id]; for (let i = 1; i <= m; i++) { const c = node(w, p.x + gv[0] * len * i / m, p.y + gv[1] * len * i / m); w.L.push([last, c, len / m, lv]); last = c; } if (rnd() < .5) w.dust.push(last); };
  // 둥근 그물: pts = 매달린 자리(둘레 순서). old = 낡은 정도(0 새것 ~ 1 거의 무너짐)
  const orb = (w, pts, hx, hy, gap, old) => {
    const hub = node(w, hx, hy), rim = [], sp = [];
    for (let i = 0; i < pts.length; i++) { const p = w.N[pts[i]], q = w.N[pts[(i + 1) % pts.length]], m = Math.max(2, Math.round(Math.hypot(p.x - q.x, p.y - q.y) / (R * .26))); const ids = thread(w, pts[i], pts[(i + 1) % pts.length], .94, m, 2); ids.pop(); rim.push(...ids); }
    for (const id of rim) if (w.N[id].pin || rnd() > .12 + old * .2) sp.push(id);
    const rows = sp.map(id => { const p = w.N[id], D = Math.hypot(p.x - hx, p.y - hy), end = D * rr(.74, .93), ids = []; let last = hub;
      for (let r = 0, d = gap * 1.9; d < end; r++, d += gap * (1 + r * .035)) { const t = (d + rr(-.13, .13) * gap) / D, c = node(w, hx + (p.x - hx) * t, hy + (p.y - hy) * t); link(w, last, c, .95, r % 3 === 2 && rnd() < .5 ? 2 : 1); ids.push(c); last = c; }
      link(w, last, id, .9, 1); return ids; });
    const n = sp.length, tear = Math.floor(rr(0, n)), tw = old > .4 ? 2 : 1;
    for (let i = 0; i < n; i++) { const a = rows[i], b = rows[(i + 1) % n], torn = (i - tear + n) % n < tw, up = w.N[sp[i]].y < hy;
      for (let r = 0; r < Math.max(a.length, b.length); r++) {
        if (r < a.length && r < b.length) { if (rnd() < .03 + old * .22 || (torn && r > 1 && rnd() < .75)) { if (rnd() < .3) dang(w, a[r], gap * rr(1, 3), 0); continue; } link(w, a[r], b[r], rr(1.01, 1.05 + old * .16) + (up ? 0 : .02), 1); }
        else if ((r === a.length || r === b.length) && r > 0 && rnd() < .8) link(w, (a[r] ?? a[a.length - 1]), (b[r] ?? b[b.length - 1]), 1.03, 1); } } // 끝에서 되돌아옴
    w.dust.push(hub); return { rows, rim: sp, hub }; };
  // 구석에 뭉친 솜털 같은 잔실: 기둥과 줄 사이를 마구 가로지름. 매듭 없이 줄 모양만 따라감
  const fuzz = (w, k, px, py, len, sz, n) => { for (let i = 0; i < n; i++) { const a = Math.pow(rnd(), 1.5), t = Math.min(len * .9, sz * (.04 + a * .8)), s = sz * (.05 + Math.min(1, a * rr(.5, 1.6)) * .95); w.fuzz.push([k, STR[k].ax + px * t, STR[k].ay + py * t, Math.min(.8, s / len), rr(.02, .16), rnd() < .3 ? 1 : 0]); } };
  STR.forEach((q, k) => {
    const L = Math.hypot(cx - q.ax, cy - q.ay), dx = (cx - q.ax) / L, dy = (cy - q.ay) / L, S1 = d => Math.min(.82, d / L), lay = Math.abs(dx * gv[1] - dy * gv[0]) > .5;
    const reach = .94 * (!TRI ? R * 1.6 : TAX === TAX4 ? (Math.abs(dy) > .5 ? Math.min(R * 0.9, W * 0.15) : R * 1.2) : R * 0.8); // 기둥 길이 안쪽에만 매닮
    for (const side of [-1, 1]) { // 기둥과 줄이 만나는 구석 두 곳. 한쪽은 크고 한쪽은 작게
      const main = side < 0, px = -dy * side, py = dx * side, sz = R * (TRI ? (main ? .5 : .24) : (main ? .8 : .42)), w = mk();
      fuzz(w, k, px, py, L, sz * .62, main ? 26 : 12);
      const m = main ? 5 : 3, th = []; let f = rr(.26, .34);
      for (let i = 0; i < m; i++) { // 기둥에서 줄로 건너가는 큰 실들
        const t = Math.min(reach * (.7 + .3 * i / m), sz * f * rr(.85, 1.15)), s = S1(sz * f * rr(1.0, 1.6)); th.push(thread(w, postPin(w, k, q.ax + px * t, q.ay + py * t), strPin(w, k, s), rr(.97, 1.04), 6, i % 2 && i < m - 1 ? 1 : 2)); f += rr(.16, .3); }
      for (let i = 0; i + 1 < m; i++) for (let r = 1; r < 6; r++) { if (rnd() < .22) continue; const c = Math.max(1, Math.min(5, r + (rnd() < .3 ? (rnd() < .5 ? 1 : -1) : 0))); link(w, th[i][r], th[i + 1][c], rr(.8, 1.0), 1); if (rnd() < .25) link(w, th[i][r], th[i + 1][Math.min(5, c + 1)], rr(.9, 1.05), 0); } // 사이를 당기는 실 → 둥근 구멍
      if (main) { w.dust.push(th[1][3]); dang(w, th[m - 1][Math.floor(rr(2, 5))], R * rr(.12, .3), 1); if (lay) dang(w, th[m - 2][3], R * rr(.08, .2), 0); }
    }
    // 줄 밑에 물결처럼 늘어진 자락 + 끊어진 실오라기
    const w = mk();
    if (lay) { let s = TRI ? .5 : rr(.36, .44); for (let i = 0; i < (TRI ? 1 : 3); i++) { const s1 = s + rr(.07, .17); if (s1 > .84) break; const a = strPin(w, k, s), b = strPin(w, k, s1), up = thread(w, a, b, rr(1.06, 1.2), 8, 1), dn = thread(w, a, b, rr(1.35, 1.7), 8, 2);
        for (const r of [2, 3, 5, 6]) if (rnd() < .7) link(w, up[r], dn[r], rr(.7, 1), 0); if (rnd() < .55) dang(w, dn[Math.floor(rr(3, 6))], R * rr(.06, .2), 1); s = rnd() < .6 ? s1 : s1 + rr(.03, .1); } }
    for (let i = 0; i < 2; i++) dang(w, strPin(w, k, rr(.4, .88)), R * rr(.05, .2), 1);
  });
  // 위쪽 구석의 큰 그물: 한쪽은 성한 것, 한쪽은 낡아서 처진 것. 실 하나로 줄과 이어져 떨림이 전해짐
  if (!TRI && !ROT) for (const k of [0, 1]) {
    const q = STR[k], sg = k ? -1 : 1, top = cy - R * 1.7, ex = k ? W + 6 : -6, w = mk(), wd = Math.min(W * .34, R * 1.35) * (k ? .8 : 1), old = k ? .75 : .12;
    if (top < 60) continue;
    const y0 = -6, h = top - y0;
    const pts = [postPin(w, k, q.ax + sg * 4, top + R * rr(.16, .3)), fix(w, ex, top - h * rr(.12, .24)), fix(w, ex, top - h * rr(.7, .85)), fix(w, ex + sg * wd * rr(.3, .42), y0), fix(w, ex + sg * wd * rr(1.05, 1.2), y0)];
    const o = orb(w, pts, ex + sg * wd * .47, top - h * .58, Math.max(pxU() * 3.6, wd / 17), old);
    const far = o.rim[o.rim.length - 1]; thread(w, far, strPin(w, k, rr(.17, .26)), rr(1.0, 1.04), 10, 1); for (let i = 0; i < (k ? 3 : 1); i++) dang(w, o.rim[Math.max(0, o.rim.length - 2 - i)], R * rr(.2, .75), 1); }
  for (let i = 0; i < 120; i++) webStep(1 / 120); // 처음부터 자리 잡힌 모양으로
}
function webStep(h) {
  const gv = grav(), g0 = 800 * U1() * h * h, bx = GEO.cx + B.x, by = GEO.cy + B.y, br = GEO.R * .2;
  for (const w of PHY.web) {
    const N = w.N;
    for (const n of N) {
      if (n.pin) { const p = n.pin; if (p.k !== undefined) { const q = strPt(p.k, p.s); n.x = q[0]; n.y = q[1]; } else if (p.p >= 0) { n.x = p.x + STR[p.p].ox; n.y = p.y + STR[p.p].oy; } continue; }
      const vx = (n.x - n.px) * .962, vy = (n.y - n.py) * .962; n.px = n.x; n.py = n.y; n.x += vx + gv[0] * g0; n.y += vy + gv[1] * g0;
      for (const b of PHY.bodies) { const dx = n.x - b.x, dy = n.y - b.y, d = dx * dx + dy * dy; if (d < b.r * b.r) { n.x += b.vx * h * .35; n.y += b.vy * h * .35; } } // 지나가는 물건에 쓸림
      const dx = n.x - bx, dy = n.y - by, d = Math.sqrt(dx * dx + dy * dy); if (d < br && d > 1) { n.x += dx / d * (br - d) * .3; n.y += dy / d * (br - d) * .3; }
    }
    for (let it = 0; it < 5; it++) for (const l of w.L) {
      const a = N[l[0]], b = N[l[1]], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy); if (d <= l[2] || d === 0) continue; // hypot은 같은 값을 몇 배 느리게 냄
      const ia = a.pin ? 0 : 1, ib = b.pin ? 0 : 1; if (!ia && !ib) continue; const f = (d - l[2]) / d / (ia + ib) * .9;
      a.x += dx * f * ia; a.y += dy * f * ia; b.x -= dx * f * ib; b.y -= dy * f * ib;
    }
  }
}

function physFrame(dt) { // 한 화면만큼 계산. 맞는 순간에도 멈추지 않음
  if (PHY.dead) { deadStep(dt); return; }
  if (PHY.key !== [W, H, ROT, TRI, GEO.R].join()) physLayout();
  for (let k = 0; k < 4; k++) { const h = dt / 4; CAM.vx += (-900 * CAM.x - 26 * CAM.vx) * h; CAM.vy += (-900 * CAM.y - 26 * CAM.vy) * h; CAM.x += CAM.vx * h; CAM.y += CAM.vy * h; }
  // 멈춰 세우지 않음(끊겨 보임). 묵직한 순간에만 아주 잠깐 느리게. 화면 한 장의 시간을 딱 나눠 떨어지게 써서 남는 시간 때문에 떨리지 않게
  if (PHY.stop > 0) { PHY.stop -= dt; dt *= .45; }
  const n = Math.max(1, Math.ceil(dt / STEP)), h = dt / n; B.held = S.held && !S.soft; for (let i = 0; i < n; i++) { ballStep(B, h); strandStep(h); bodyStep(h); if (PHY.win) winStep(h); }
  PHY.webT = Math.min(.04, PHY.webT + dt); while (PHY.webT >= 1 / 120) { PHY.webT -= 1 / 120; webStep(1 / 120); }
  const sp = Math.hypot(B.vx, B.vy); PHY.trail.push([B.x, B.y, sp]); if (PHY.trail.length > 6) PHY.trail.shift();
}

// ---------- 해냈을 때: 줄에 실을 꾹 붙이고, 엉덩이에서 실을 뽑으며 쑥- 멈칫, 쑥- 멈칫 내려오다가, 멈춰서 웃고 마저 내려감 ----------
// 진짜 거미가 내려오는 방식: 실을 풀 땐 거의 떨어지고, 다리로 실을 잡으면 멈추며 실의 탄력으로 출렁임. 실을 얼마나 빨리 푸는지(Lv)만 정하고 출렁임·흔들림은 계산에 맡김
// 사용자(2026-12-28): 더 빠르게 → 5초쯤이던 것을 절반으로. 멈춤 셋을 둘로 줄이고 동작마다 짧게
const WINS = { hop: .03, dab: .3, go: .46, over: .25, stop: [.24, .54], rest: [.56, .6] }; // stop = 줄에서 화면 아래까지의 몇 할에서 멈추는지, rest = 멈춰 있는 시간(첫째는 실이 꼬여 한 바퀴, 마지막은 가까이서 웃기), over = 줄을 넘어가는 시간
function winStart() { PHY.win = { t: 0, n: 0, fly: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0, om: 0, L: 0, Lv: 0, k: 0, hold: 0, end: 0 }; B.held = 0; }
function winStep(h) {
  const D = PHY.win, gv = grav(), R = GEO.R, U = U1(), G2 = 3600 * U, side = [-gv[1], gv[0]]; D.t += h;
  if (!D.n && D.t > WINS.hop) { D.n = 1; launch(-gv[0], -gv[1], R * .2); winFx(1); } // 좋아서 들썩 한 번
  if (D.n === 1 && D.t > WINS.dab) { D.n = 2; B.vx += gv[0] * R * 2.4; B.vy += gv[1] * R * 2.4; winFx(2); } // 줄에 실을 꾹 붙임
  if (!D.fly) { if (D.t < WINS.go) return;
    Object.assign(D, { fly: 1, t0: D.t, x: GEO.cx + B.x, y: GEO.cy + B.y, L: R * .03, rot: 0, room: gv[1] ? H - GEO.cy : GEO.cx, vx: 0, vy: 0 }); B.vx -= gv[0] * R * 3; B.vy -= gv[1] * R * 3; B.free = 0; winFx(3); } // 옆으로 스르륵 미끄러져 줄 아래에 매달림. 가벼워진 줄은 위로 튕김
  // 실 풀기: 빨라졌다가 멈출 자리에서 다리로 꽉 잡음
  const last = D.k >= WINS.stop.length, goal = last ? 9e9 : WINS.stop[D.k] * D.room, vm = (last ? 1900 : 1150) * U * Math.max(1, D.room / (330 * U));
  if (D.t < D.t0 + WINS.over) D.Lv = 0; // 줄을 붙들고 넘어가는 중
  else if (D.hold > 0) { D.hold -= h; D.Lv = 0; if (D.hold <= 0 && last) winFx(8); }
  else { D.Lv = Math.min(vm, D.Lv + vm * 6 * h); D.L += D.Lv * h; if (D.L >= goal) { D.L = goal; D.hold = WINS.rest[D.k]; D.k++; const q = D.k % 2 ? 1 : -1; D.vx += side[0] * R * .55 * q; D.vy += side[1] * R * .55 * q; winFx(D.k === WINS.stop.length ? 6 : 3 + D.k); } }
  const ax = GEO.cx + B.x, ay = GEO.cy + B.y, dx = D.x - ax, dy = D.y - ay, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
  D.vx += gv[0] * G2 * h; D.vy += gv[1] * G2 * h;
  if (d > D.L) { const T = Math.max(0, 230 * (d - D.L) + 9 * ((D.vx - B.vx) * nx + (D.vy - B.vy) * ny - D.Lv)); D.vx -= T * nx * h; D.vy -= T * ny * h; B.vx += T * nx * h * .4; B.vy += T * ny * h * .4; B.free = 0; }
  const w = D.vx * side[0] + D.vy * side[1]; D.vx -= side[0] * w * 1.1 * h; D.vy -= side[1] * w * 1.1 * h; // 옆으로 흔들리는 건 서서히 잦아듦
  D.x += D.vx * h; D.y += D.vy * h;
  if (d > R * .12) { const a = Math.atan2(nx * side[0] + ny * side[1], nx * gv[0] + ny * gv[1]); D.om += (-150 * (D.rot + a * 1.2) - 13 * D.om) * h; D.rot += D.om * h; } // 몸은 실 방향으로
  const low = D.x * gv[0] + D.y * gv[1] - (gv[1] ? H : 0); if (!D.end && low > R * .5) D.end = D.t; if (D.end) { D.hold = 9; }
}

// ---------- 쓰러질 때: 줄이 버티다 한 가닥씩 끊어지고, 거미줄이 찢어지고, 거미가 떨어짐 ----------
// 끊어진 줄도 계산으로 움직임: 가닥마다 매듭 줄(밧줄)로 바꿔 놓고, 정해진 때에 거미 곁에서 끊음
function deadStart() {
  const gv = grav(), sp = { x: GEO.cx + B.x, y: GEO.cy + B.y, px: GEO.cx + B.x - B.vx * .004, py: GEO.cy + B.y - B.vy * .004 };
  const ropes = STR.map((q, k) => { const N = []; for (let i = 0; i <= SN + 1; i++) { const p = strPt(k, i / (SN + 1)); N.push({ x: p[0], y: p[1], px: p[0], py: p[1] }); } return { N, l: Math.hypot(q.ax - sp.x, q.ay - sp.y) / (SN + 1), cut: -1, up: (q.ax - sp.x) * -gv[0] + (q.ay - sp.y) * -gv[1] }; });
  // 마지막까지 버티는 건 가장 위쪽 가닥(거미가 매달리게)
  const od = ropes.map((r, k) => k).sort((a, b) => ropes[a].up - ropes[b].up || b - a), n = od.length;
  PHY.dead = { t: 0, acc: 0, sp, ropes, cuts: od.map((k, i) => ({ k, t: i === n - 1 ? 1.28 : .5 + i * .3 / Math.max(1, n - 1) })), tick: 0, last: od[n - 1], rot: 0 };
  B.held = 0; PHY.trail.length = 0; WATER.beads.length = 0;
}
function deadPt(k, s) { const r = PHY.dead.ropes[k], f = s * (SN + 1), i = Math.min(SN, Math.floor(f)), t = r.cut === i + 1 ? (f - i < .5 ? 0 : 1) : f - i, a = r.N[i], b = r.N[i + 1]; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]; }
function deadSnap(k, last) {
  const D = PHY.dead, r = D.ropes[k], c = r.cut = last ? 17 : 19, U = U1(), q = STR[k], L = Math.hypot(q.ax - D.sp.x, q.ay - D.sp.y) || 1, tx = (q.ax - D.sp.x) / L, ty = (q.ay - D.sp.y) / L;
  for (let i = 1; i <= SN; i++) { const n = r.N[i], v = i < c ? i / c * 2100 * U : -420 * U, w = Math.sin(i * .9) * (i < c ? 520 : 160) * U; n.px = n.x - (tx * v - ty * w) * .004; n.py = n.y - (ty * v + tx * w) * .004; } // 당겨져 있던 힘이 풀려 기둥 쪽으로 채찍처럼 말려 감
  r.l *= .9; if (last) { D.sp.px += ty * U * 1.2; D.sp.py -= tx * U * 1.2; } else { D.sp.px += tx * 260 * U * .004; D.sp.py += ty * 260 * U * .004; }
  deadFx(r.N[c].x, r.N[c].y, tx, ty, last);
}
function deadStep(dt) {
  const D = PHY.dead, gv = grav(), U = U1(); D.t += dt;
  for (let k = 0; k < 4; k++) { const h = dt / 4; CAM.vx += (-900 * CAM.x - 26 * CAM.vx) * h; CAM.vy += (-900 * CAM.y - 26 * CAM.vy) * h; CAM.x += CAM.vx * h; CAM.y += CAM.vy * h; }
  // 마지막 가닥: 매달려 흔들리다 화면 가장자리에 닿기 전에 끊어짐
  const bw = ROT ? H : W, bh = ROT ? W : H, lc = D.cuts[D.cuts.length - 1], one = D.cuts.every(c => c.done || c === lc);
  if (!lc.done && one && D.t > .82 && (D.sp.x < bw * .17 || D.sp.x > bw * .83 || (!ROT && D.sp.y > bh * .8))) lc.t = Math.min(lc.t, D.t);
  for (const c of D.cuts) if (!c.done && D.t >= c.t) { if (c === lc) D.end = D.t; c.done = 1; deadSnap(c.k, c.k === D.last); }
  // 끊어지기 전엔 줄이 조금씩 늘어나며 파르르 떨림
  const strain = Math.min(1, D.t / .5); for (const r of D.ropes) if (r.cut < 0 && r.g === undefined) { r.g = r.l; }
  for (const r of D.ropes) if (r.cut < 0) r.l = r.g * (1 + .035 * strain * strain);
  D.acc = Math.min(.05, D.acc + dt);
  while (D.acc >= .004) { D.acc -= .004; const h2 = .004 * .004, G = 2700 * U;
    const mv = (n, g, dr) => { const vx = (n.x - n.px) * dr, vy = (n.y - n.py) * dr; n.px = n.x; n.py = n.y; n.x += vx + gv[0] * g * h2; n.y += vy + gv[1] * g * h2; };
    mv(D.sp, G, .9985);
    for (const r of D.ropes) { for (let i = 1; i <= SN; i++) { mv(r.N[i], 1500 * U, .988); if (r.cut < 0 && D.t < 1.3) { const j = (Math.random() - .5) * U * .9 * strain; r.N[i].y += j; r.N[i].x += j * .4; } } }
    for (let it = 0; it < 14; it++) for (const r of D.ropes) for (let i = 0; i <= SN; i++) { if (r.cut === i + 1) continue;
      const a = r.N[i], b = i === SN ? D.sp : r.N[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d <= r.l || !d) continue;
      const wa = i === 0 ? 0 : 1, wb = i === SN ? .06 : 1, f = (d - r.l) / d / (wa + wb); a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb; }
    for (const r of D.ropes) { r.N[SN + 1].x = D.sp.x; r.N[SN + 1].y = D.sp.y; } }
  B.x = D.sp.x - GEO.cx; B.y = D.sp.y - GEO.cy; B.vx = (D.sp.x - D.sp.px) / .004; B.vy = (D.sp.y - D.sp.py) / .004;
  if (D.cuts.every(c => c.done)) D.rot += dt * 5; else { const r = D.ropes[D.last], a = r.N[SN - 3], up = Math.atan2(D.sp.y - a.y, D.sp.x - a.x) - Math.atan2(gv[1], gv[0]); D.rot = D.cuts.some(c => c.done) ? Math.max(-.7, Math.min(.7, Math.atan2(Math.sin(up), Math.cos(up)))) : 0; }
  // 거미줄: 거미 가까운 쪽부터 실이 툭툭 끊어지며 번져 감. 줄에 묶였던 매듭도 풀려 늘어짐
  const rad = Math.max(0, D.t - .12) * GEO.R * 2.6; let broke = 0;
  if (D.t < 2.4) for (const w of PHY.web) {
    w.L = w.L.filter(l => { const a = w.N[l[0]], b = w.N[l[1]]; if (l[4] === undefined) l[4] = Math.random(); const d = Math.hypot(a.x - GEO.cx, a.y - GEO.cy) * (.8 + l[4] * .5); if (d < rad && l[4] < .62 && Math.random() < dt * 7) { broke++; if (broke < 5) deadBit(a.x, a.y); return false; } return Math.hypot(a.x - b.x, a.y - b.y) < l[2] * 2.2 + 4 * U; });
    w.fuzz = w.fuzz.filter(f => Math.hypot(f[1] - GEO.cx, f[2] - GEO.cy) > rad || Math.random() > dt * 5);
    for (const n of w.N) if (n.pin && n.pin.k !== undefined && D.t > .5 && Math.random() < dt * 1.6) n.pin = null; }
  if (broke && (D.tick -= dt) <= 0) { D.tick = .05; deadTick(); }
  PHY.webT = Math.min(.04, PHY.webT + dt); while (PHY.webT >= 1 / 120) { PHY.webT -= 1 / 120; webStep(1 / 120); }
  bodyStepDead(dt);
}
function bodyStepDead(dt) { const gv = grav(), G2 = 2700 * U1(); for (const b of PHY.bodies) { b.vx += gv[0] * G2 * dt; b.vy += gv[1] * G2 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.om * dt; } }

// ---------- 줄·거미줄 그리기: 도트 한 칸 크기의 작은 판에 찍고 키움 ----------
// 판은 찍을 때마다 새 것으로 돌려 씀: 아이폰은 그림을 나중에 모아서 옮기므로, 판 하나에 거미줄을 찍고 바로 줄을 덮어 찍으면 아직 안 옮겨진 거미줄이 위에서부터 지워져 깜빡였음
const LAYS = Array.from({ length: 9 }, () => ({ c: document.createElement('canvas') })); let LAY = LAYS[0], layN = 0;
function layBegin() {
  LAY = LAYS[layN = (layN + 1) % LAYS.length]; const u = pxU(), w = Math.ceil(W / u), h = Math.ceil(H / u);
  if (LAY.w !== w || LAY.h !== h) { LAY.c.width = LAY.w = w; LAY.c.height = LAY.h = h; LAY.q = LAY.c.getContext('2d'); LAY.im = LAY.q.createImageData(w, h); LAY.b = new Uint32Array(LAY.im.data.buffer); LAY.y0 = 0; LAY.y1 = h - 1; }
  LAY.u = u; LAY.p0 = LAY.y0; LAY.p1 = LAY.y1; if (LAY.y1 >= LAY.y0) LAY.b.fill(0, LAY.y0 * w, (LAY.y1 + 1) * w); LAY.y0 = h; LAY.y1 = -1; // 지난번에 찍은 줄만 지움(y0~y1 = 이번에 찍은 줄, p0~p1 = 판에 남아 있는 지난번 줄)
}
function layEnd(a = 1) { const a0 = Math.min(LAY.y0, LAY.p0), a1 = Math.max(LAY.y1, LAY.p1); if (a1 >= a0) LAY.q.putImageData(LAY.im, 0, 0, 0, a0, LAY.w, a1 - a0 + 1); if (LAY.y1 < LAY.y0) return; g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = a; g.drawImage(LAY.c, 0, 0, LAY.w * LAY.u, LAY.h * LAY.u); g.restore(); }
const rgba = (r, gg, b, a) => ((a * 255 | 0) << 24 | b << 16 | gg << 8 | r) >>> 0;
function layDot(x, y, w, col) { const o = (w - 1) >> 1; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const X = x - o + i, Y = y - o + j; if (X >= 0 && Y >= 0 && X < LAY.w && Y < LAY.h) { LAY.b[Y * LAY.w + X] = col; if (Y < LAY.y0) LAY.y0 = Y; if (Y > LAY.y1) LAY.y1 = Y; } } }
function layLine(x0, y0, x1, y1, w, col, col2) {
  const u = LAY.u; x0 = Math.round(x0 / u); y0 = Math.round(y0 / u); x1 = Math.round(x1 / u); y1 = Math.round(y1 / u);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, k = 0;
  if (dx - dy > 6000) return;
  for (;;) { layDot(x0, y0, w, col2 && ((x0 + y0) & 3) === 0 ? col2 : col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
const WCOL = [[236, 228, 240, .13], [236, 228, 240, .3], [246, 238, 246, .55]].map(c => rgba(...c)), WDUST = rgba(251, 246, 239, .7), WFUZ = rgba(236, 230, 227, .22);
function drawWebs() {
  layBegin(); const gv = grav();
  for (const w of PHY.web) { // 잔실 → 가로실 → 큰 실 차례로 찍어 큰 실이 위에 남게
    for (const [k, x, y, s, sag, b] of w.fuzz) { const q = STR[k], [x1, y1] = strPt(k, s), x0 = x + q.ox, y0 = y + q.oy, d = Math.hypot(x1 - x0, y1 - y0) * sag, mx = (x0 + x1) / 2 + gv[0] * d, my = (y0 + y1) / 2 + gv[1] * d; layLine(x0, y0, mx, my, 1, b ? WFUZ : WCOL[0]); layLine(mx, my, x1, y1, 1, b ? WFUZ : WCOL[0]); }
    for (const lv of [0, 1, 2]) for (const l of w.L) { if (l[3] !== lv) continue; const a = w.N[l[0]], b = w.N[l[1]], d = Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
      const sl = l[2] > d ? Math.sqrt(.375 * d * (l[2] - d)) : 0; // 남는 길이만큼 가운데가 처짐
      if (sl > LAY.u * .7) { const mx = (a.x + b.x) / 2 + gv[0] * sl, my = (a.y + b.y) / 2 + gv[1] * sl; layLine(a.x, a.y, mx, my, 1, WCOL[lv]); layLine(mx, my, b.x, b.y, 1, WCOL[lv]); } else layLine(a.x, a.y, b.x, b.y, 1, WCOL[lv]); }
    for (const id of w.dust) { const n = w.N[id], x = Math.round(n.x / LAY.u), y = Math.round(n.y / LAY.u); layDot(x, y, 2, WDUST); layDot(x + 2, y - 1, 1, WCOL[1]); layDot(x - 2, y + 1, 1, WCOL[1]); }
  }
  layEnd();
}
function drawRope(col, tw) { // 굵은 줄: 휘어진 모양 그대로
  layBegin(); const ink = rgba(14, 12, 20, 1);
  for (const pass of [0, 1]) STR.forEach((q, k) => { let p = strPt(k, 0); for (let i = 1; i <= SN + 1; i++) { const n = strPt(k, i / (SN + 1)); if (PHY.dead && PHY.dead.ropes[k].cut === i) { p = n; continue; } pass ? layLine(p[0], p[1], n[0], n[1], 2, col, tw) : layLine(p[0], p[1], n[0], n[1], 4, ink); p = n; } });
  STR.forEach(q => { layDot(Math.round((q.ax + q.ox) / LAY.u), Math.round((q.ay + q.oy) / LAY.u), 6, ink); layDot(Math.round((q.ax + q.ox) / LAY.u), Math.round((q.ay + q.oy) / LAY.u), 4, col); });
  layEnd();
}
