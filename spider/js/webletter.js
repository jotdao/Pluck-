// 등급 글자(P S A B C D)를 폰트 없이 거미줄로 엮음. 붓으로 쓴 듯 굵은 획은 확실히 굵게, 가는 획은 실 한 올처럼(필압).
// 획들을 한 덩어리로 합친 뒤 그 테두리에만 겉줄을 침(획이 만나는 자리에 줄이 겹쳐 뭉치지 않게). 안쪽에는 고르게 처진 가로실, 뾰족한 끝은 벽에 맨 실. 전부 도트 한 칸씩
'use strict';
const WEBL = (() => {
  // 획 = [x, y, 굵기의 반] 점들(글자 높이를 1로), 점 사이는 부드러운 곡선. foot = 획 끝을 양옆으로 뾰족하게 당겨 맨 발. hole = 뚫린 자리에 치는 옅은 거미줄의 가운데와 둘레
  const foot = (x, y, a, b) => { const s = y < .5 ? 1 : -1; return [[x - a, y, .004], [x - a * .45, y + s * .012, .018], [x, y + s * .02, .03], [x + b * .45, y + s * .012, .018], [x + b, y, .004]]; };
  const stem = [[.25, .01, .094], [.25, .5, .076], [.25, .99, .094]];
  return {
    P: { s: [stem, foot(.24, .012, .19, .12), foot(.25, .988, .2, .2), [[.26, .024, .016], [.46, .022, .02], [.65, .1, .06], [.725, .275, .1], [.65, .45, .06], [.46, .53, .02], [.27, .526, .014]]], hole: [[.47, .28], [[.34, .05], [.47, .05], [.58, .14], [.62, .28], [.58, .42], [.47, .5], [.34, .5], [.34, .28]]] },
    S: { s: [[[.73, .3, .01], [.68, .12, .03], [.5, .018, .02], [.3, .075, .05], [.21, .23, .088], [.32, .39, .1], [.5, .5, .108], [.68, .63, .1], [.74, .79, .088], [.62, .935, .05], [.42, .985, .02], [.22, .89, .032], [.14, .69, .01]]] },
    A: { s: [[[.47, .03, .016], [.31, .5, .017], [.14, .985, .02]], [[.43, .0, .012], [.51, .16, .07], [.63, .56, .088], [.77, .985, .092]], [[.27, .665, .015], [.45, .665, .015], [.66, .665, .015]], foot(.14, .988, .15, .14), foot(.77, .988, .2, .18)], hole: [[.44, .47], [[.44, .16], [.5, .34], [.56, .52], [.6, .64], [.44, .64], [.29, .64], [.35, .44]]] },
    B: { s: [stem, foot(.24, .012, .19, .12), foot(.24, .988, .19, .12), [[.26, .024, .016], [.45, .022, .02], [.61, .085, .055], [.665, .23, .088], [.6, .38, .055], [.45, .455, .018], [.27, .46, .014]], [[.4, .46, .014], [.55, .478, .024], [.69, .56, .065], [.75, .725, .1], [.68, .895, .062], [.48, .977, .02], [.26, .976, .015]]], hole: [[.47, .72], [[.34, .49], [.48, .49], [.6, .58], [.64, .72], [.6, .86], [.48, .95], [.34, .95], [.34, .72]]] },
    C: { s: [[[.8, .33, .01], [.76, .14, .032], [.57, .018, .02], [.36, .09, .058], [.22, .29, .096], [.19, .5, .104], [.22, .71, .096], [.36, .91, .058], [.57, .982, .02], [.74, .89, .026], [.83, .7, .01]]], hole: [[.55, .5], [[.66, .08], [.48, .09], [.36, .26], [.31, .5], [.36, .74], [.48, .91], [.66, .93]], 1] },
    D: { s: [stem, foot(.24, .012, .19, .12), foot(.24, .988, .19, .12), [[.26, .024, .016], [.44, .024, .021], [.65, .13, .06], [.76, .32, .098], [.775, .5, .106], [.76, .68, .098], [.65, .87, .06], [.44, .976, .021], [.26, .976, .016]]], hole: [[.48, .5], [[.34, .05], [.47, .06], [.6, .2], [.65, .5], [.6, .8], [.47, .94], [.34, .95], [.34, .5]]] },
  };
})();
// H = 글자 높이(칸), col = [r, g, b], rot = 기울기. o.weave면 획을 따라 엮이는 모습을 보여 줌
function webLetter(ch, H, col, o = {}) {
  const D = WEBL[ch], pad = o.pad ?? Math.round(H * .14), c = o.canvas || document.createElement('canvas'), W = Math.round(H * .94), big = H >= 44;
  if (!o.canvas) { c.width = W + pad * 2; c.height = H + pad * 2; c.setAttribute('aria-label', ch); c.setAttribute('role', 'img'); }
  const N = c.width, M = c.height, g = c.getContext('2d'), r = rng(ch.charCodeAt(0) * 97 + 5), cs = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0);
  const T = (x, y) => { const X = (x - .47) * H, Y = (y - .5) * H; return [N / 2 + X * cs - Y * sn, M / 2 + X * sn + Y * cs]; };
  const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), min = (big ? 1 : .7) / H;
  // 1) 획마다 촘촘한 점을 뽑고, 양쪽 테두리를 따라 칠해 한 덩어리로 합침
  const mask = () => { const k = document.createElement('canvas'); k.width = N; k.height = M; return k.getContext('2d', { willReadFrequently: true }); }, bits = q => { const d = q.getImageData(0, 0, N, M).data, b = new Uint8Array(N * M); for (let i = 0; i < b.length; i++) b[i] = d[i * 4 + 3] > 127; return b; };
  let all = new Uint8Array(N * M), done = 0; const strokes = D.s.map(S => {
    const P = []; for (let i = 0; i < S.length - 1; i++) { const a = S[Math.max(0, i - 1)], b = S[i], z = S[i + 1], e = S[Math.min(S.length - 1, i + 2)]; for (let k = 0; k < 16; k++) P.push([0, 1, 2].map(j => cat(a[j], b[j], z[j], e[j], k / 16))); } P.push(S[S.length - 1]);
    let len = 0; const Q = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) len += Math.hypot(p[0] - a[0], p[1] - a[1]); const h = Math.max(min, p[2] > .04 ? p[2] * 1.14 : p[2]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return { p, h, n, len, l: T(p[0] + n[0] * h, p[1] + n[1] * h), r: T(p[0] - n[0] * h, p[1] - n[1] * h), c: T(p[0], p[1]) }; });
    // 겉줄은 매듭에서 매듭으로 팽팽히 걸린 실: 바깥으로 볼록할 수 없고, 매듭 사이가 획 안쪽으로 당겨짐
    const straight = Math.hypot(S[0][0] - S[S.length - 1][0], S[0][1] - S[S.length - 1][1]) > len * .97, knots = []; if (S[0][2] > .005) { const n = straight ? Math.max(2, Math.round(len / .25)) : Math.round(len / .4) * 2; for (let j = 0, i = 0; j <= n; j++) { while (i < Q.length - 1 && Q[i].len < len * j / n - 1e-6) i++; knots.push(i); } // 매듭 자리는 고르게
      for (let j = 0; j < knots.length - 1; j++) { const A = Q[knots[j]], Z = Q[knots[j + 1]]; for (const e of ['l', 'r']) { const a = A[e], z = Z[e], C = [(A.c[0] + Z.c[0]) / 2, (A.c[1] + Z.c[1]) / 2], M0 = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2], vx = C[0] - M0[0], vy = C[1] - M0[1], d = Math.hypot(vx, vy) || 1, hh = (A.h + Z.h) / 2 * H, pull = Math.min(hh * .42, Math.max(0, d - .8)), m = [M0[0] + vx / d * pull, M0[1] + vy / d * pull];
        for (let i = knots[j] + 1; i < knots[j + 1]; i++) { const u = (Q[i].len - A.len) / (Z.len - A.len); Q[i][e] = [0, 1].map(w => (1 - u) ** 2 * a[w] + 2 * u * (1 - u) * m[w] + u * u * z[w]); } } } }
    const q = mask(); q.beginPath(); Q.forEach((k, i) => i ? q.lineTo(...k.l) : q.moveTo(...k.l)); for (let i = Q.length - 1; i >= 0; i--) q.lineTo(...Q[i].r); q.fill(); const own = bits(q), before = all.slice(); for (let i = 0; i < own.length; i++) all[i] |= own[i];
    const R = { Q, straight, knots, len, own, before, at: done }; done += Math.max(.3, len); return R; });
  // 2) 겉줄 = 덩어리의 테두리. 오른쪽·아래는 두 칸, 왼쪽·위는 한 칸: 펜촉을 눕혀 쓴 듯한 굵기
  const on = (x, y) => x >= 0 && y >= 0 && x < N && y < M && all[y * N + x], px = new Map(), put = (x, y, a, t, f) => { const i = y * N + x; if (x < 0 || y < 0 || x >= N || y >= M || (px.has(i) && px.get(i)[0] >= a)) return; px.set(i, [a, t, f]); };
  const when = (x, y) => { let b = 1e9, t = 0; for (const S of strokes) for (let i = 0; i < S.Q.length; i += 3) { const k = S.Q[i], d = (k.c[0] - x) ** 2 + (k.c[1] - y) ** 2; if (d < b) { b = d; t = (S.at + k.len) / done; } } return t; };
  for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) if (on(x, y)) { const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1) || (big && (!on(x + 2, y) || !on(x, y + 2))); put(x, y, edge ? 1 : 0, when(x, y), 1); }
  const line = (a, b, al, t, ok) => { const m = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= m; i++) { const x = Math.floor(a[0] + (b[0] - a[0]) * i / m), y = Math.floor(a[1] + (b[1] - a[1]) * i / m); if (ok(y * N + x)) put(x, y, al, t, 0); } };
  const bow = (a, m, b, al, t, ok) => { let p = a; for (let i = 1; i <= 8; i++) { const u = i / 8, q = [0, 1].map(j => (1 - u) ** 2 * a[j] + 2 * u * (1 - u) * m[j] + u * u * b[j]); line(p, q, al, t, ok); p = q; } };
  // 3) 안쪽 실: 획 가운데를 따라가는 줄 + 같은 간격으로 처진 가로실. 가는 획에는 넣지 않음
  const gap = (big ? 6 : 5) / H; for (const S of strokes) { let next = gap * .6; const ok = i => S.own[i] && !S.before[i];
    S.Q.forEach((k, i) => { const t = (S.at + k.len) / done, w = k.h * H; if (w < (big ? 3 : 2.2)) { next = Math.max(next, k.len + gap * .4); return; } const z = S.Q[i + 1]; if (big && z) line(k.c, z.c, .5, t, ok);
      if (k.len >= next) { next = k.len + gap; const s = w * .6, tx = k.n[1], ty = -k.n[0]; const m = [k.c[0] + (tx * cs - ty * sn) * s * 2, k.c[1] + (tx * sn + ty * cs) * s * 2]; bow(k.l, m, k.r, big ? .72 : .6, t, ok); } }); }
  const out = i => !all[i];
  // 매듭마다 가로로 묶은 실 + 바깥에서 매듭을 잡아당기는 짧은 실(이 실이 있어서 모서리가 섬)
  if (big) for (const S of strokes) S.knots.slice(1, -1).forEach((i, j) => { const k = S.Q[i], t = (S.at + k.len) / done, A = S.Q[S.knots[j]].c, Z = S.Q[S.knots[j + 2]].c, bx = k.c[0] - (A[0] + Z[0]) / 2, by = k.c[1] - (A[1] + Z[1]) / 2; // b = 획이 굽은 바깥쪽
    if (k.h * H < 2.2) return; line(k.l, k.r, .9, t, q => S.own[q] && !S.before[q]);
    if (S.straight) return; // 곧은 기둥에는 가시처럼 보여서 안 붙임
    for (const p of [k.l, k.r]) { const dx = p[0] - k.c[0], dy = p[1] - k.c[1], l = Math.hypot(dx, dy) || 1; if ((dx * bx + dy * by) / l > H * .018) { const v = (r() - .5) * 1.1, e = H * (.035 + r() * .055); line(p, [p[0] + (dx * Math.cos(v) - dy * Math.sin(v)) / l * e, p[1] + (dx * Math.sin(v) + dy * Math.cos(v)) / l * e], .6, t, out); } } });
  if (big && D.hole) { const [m, ring, open] = D.hole, C = T(...m), P = ring.map(p => T(...p)), n = P.length, mid = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    P.forEach(p => line(C, mid(C, p, 1.12), .3, .9, out)); for (const f of [.3, .55, .8]) for (let i = 0; i < n - (open ? 1 : 0); i++) { const a = mid(C, P[i], f), b = mid(C, P[(i + 1) % n], f); bow(a, mid(mid(a, b, .5), C, .3), b, .3, .9, out); } }
  // 4) 뾰족한 획 끝에서 벽으로 뻗은 실 한 올
  if (big) for (const S of strokes) for (const [k, z] of [[S.Q[0], S.Q[6]], [S.Q[S.Q.length - 1], S.Q[S.Q.length - 7]]]) if (k.p[2] < .012 && Math.abs(k.p[0] - .36) > .005) for (const w of S.Q[S.Q.length >> 1].p[2] < .035 ? [.15, .62] : [-.3, .3]) { const dx = k.c[0] - z.c[0], dy = k.c[1] - z.c[1], l = Math.hypot(dx, dy) || 1, e = H * (.06 + r() * .05); const v = w * (S.Q[0].p[1] < .5 || S.Q.length > 80 ? 1 : -1) * (k === S.Q[0] ? 1 : -1), u = [Math.cos(v), Math.sin(v)]; line(k.c, [k.c[0] + (dx * u[0] - dy * u[1]) / l * e, k.c[1] + (dx * u[1] + dy * u[0]) / l * e], .7, 1, out); }
  // 5) 발과 굵은 획 사이 구석에 친 작은 거미줄
  if (big) for (const F of D.s) if (F.length === 5 && F[0][2] < .005) { const [x, y] = F[2], s = y < .5 ? 1 : -1, w = F[4][0] > .9 || x < .3 && ch !== 'A' ? .09 : .02; for (const v of [-1, 1]) for (const d of [.045, .085]) { const X = x + v * w, a = T(X, y + s * d * 1.15), b = T(X + v * d, y); bow(a, T(X + v * d * .22, y + s * d * .3), b, .6, 1, out); } }
  const fill = o.fill || col, base = o.base ?? (o.fill ? 1 : .25), list = [...px]; // 옅은 바탕: 멀리서도 글자로 읽히게
  const paint = m => { g.clearRect(0, 0, N, M); for (const [i, [a, t, f]] of list) { if (t > m) continue; const x = i % N, y = i / N | 0; if (f || all[i]) { g.fillStyle = `rgba(${fill},${base})`; g.fillRect(x, y, 1, 1); } if (a) { g.fillStyle = `rgba(${col},${a})`; g.fillRect(x, y, 1, 1); } } };
  if (o.weave && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const t0 = performance.now(), step = () => { const m = Math.min(1, (performance.now() - t0) / 700); paint(m); if (m < 1 && c.isConnected !== false) requestAnimationFrame(step); }; paint(0); requestAnimationFrame(step); } else paint(1);
  return c;
}

// 등급별 색과 꾸밈. P(완벽) = 먹색 실 사이에 불빛 노랑을 채운 색유리 + 뒤의 금빛 거미줄 + 기뻐하는 거미, S = 빨강 + 뒤의 붉은 거미줄
const GRADE = { P: { col: [40, 36, 47], fill: [240, 196, 92], web: [206, 150, 40] }, S: { col: [176, 40, 52], fill: [232, 158, 158], web: [184, 48, 58] }, A: { col: [40, 36, 47] }, B: { col: [92, 84, 100] }, C: { col: [65, 44, 96] }, D: { col: [65, 44, 96] } };
// 글자 뒤의 둥근 거미줄(반지름 R칸): 가운데가 조금 치우치고 살 길이가 들쭉날쭉, 가로실은 안쪽으로 처짐. k = 떨림이 지나가는 둘레 번호(0 안쪽 → 2 바깥, -1이면 전체 옅게)
function gradeWeb(R, col, k = -1) {
  const c = document.createElement('canvas'), N = c.width = c.height = R * 2 + 4, g = c.getContext('2d'), r = rng(77), n = 15, hx = N * .47, hy = N * .53, P = []; const dot = (x, y, a, w = 1) => { g.fillStyle = `rgba(${col},${a})`; g.clearRect(Math.round(x), Math.round(y), w, w); g.fillRect(Math.round(x), Math.round(y), w, w); };
  const line = (a, b, al) => { const m = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= m; i++) dot(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m, al); };
  for (let i = 0; i < n; i++) { const a = (i + (r() - .5) * .45) / n * Math.PI * 2, l = R * (.8 + r() * .2); P.push([Math.cos(a) * l, Math.sin(a) * l]); }
  const at = (i, f) => [hx + P[i % n][0] * f, hy + P[i % n][1] * f]; 
  if (k < 0) P.forEach((p, i) => line([hx, hy], at(i, 1), .3));
  for (let t = 1; t <= 8; t++) for (let i = 0; i < n; i++) { const f = .12 + t * .1 + i / n * .06, a = at(i, f), b = at(i + 1, f + .004), skip = r() < .1 || (t > 6 && r() < .3), m = [(a[0] + b[0]) / 2 + (hx - (a[0] + b[0]) / 2) * .13, (a[1] + b[1]) / 2 + (hy - (a[1] + b[1]) / 2) * .13];
    if (!skip && (k < 0 || Math.floor((t - 1) / 3) === k)) { line(a, m, k < 0 ? .42 : 1); line(m, b, k < 0 ? .42 : 1); } }
  c.className = k < 0 ? 'gweb' : 'gweb wv d' + k; c.style.width = c.style.height = N * 2 + 'px'; c.setAttribute('aria-hidden', 'true'); return c;
}
// 결과창에 넣는 한 벌: 글자(+ P와 S는 뒤의 거미줄, P는 글자 위에서 손 흔드는 거미)
function gradeArt(box, ch, size) { // size: 일기장처럼 자리가 정해진 곳. 그땐 거미도 안 앉힘
  const Q = GRADE[ch], H = size ? size : innerHeight <= 680 ? 54 : innerWidth <= 760 && innerHeight <= 800 ? 62 : 72, w = webLetter(ch, H, Q.col, { ...Q, weave: true }); w.style.width = w.width * 2 + 'px'; w.className = 'gl';
  if (Q.web) for (const k of [-1, 0, 1, 2]) box.append(gradeWeb(Math.round(H * .8), Q.web, k));
  box.append(w);
  if (ch === 'P' && !size) { const i = img('D7_wave'), go = () => { const s = HOW.fit('D7_wave', Math.round(H * .27)); if (!s) return; const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); c.className = 'gsp'; c.style.width = c.width * 2 + 'px'; c.setAttribute('aria-hidden', 'true'); box.append(c); }; HOW.fit('D7_wave', 9); setTimeout(go, 650); }
}
