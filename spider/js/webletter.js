// 등급 글자(P S A B C D)를 폰트 없이 거미줄로 엮음: 글자 뼈대를 따라 두 가닥 겉줄 + 가운데 줄 + 휘어진 가로실, 끝은 벽에 붙잡아 맨 실
// 겉줄은 매듭과 매듭 사이가 안쪽으로 살짝 당겨짐(진짜 거미줄 테두리처럼). 전부 도트 한 칸씩 찍음
'use strict';
const WEBL = {
  // 획 = [x, y, 굵기의 반] 매듭들(글자 높이를 1로). hole = 뚫린 자리에 치는 옅은 거미줄의 가운데와 둘레
  P: { s: [[[.2, .0, .08], [.225, .26, .075], [.2, .52, .08], [.215, .78, .075], [.17, 1, .1]], [[.2, .05, .035], [.46, .04, .05], [.7, .12, .085], [.76, .29, .09], [.64, .46, .075], [.42, .55, .045], [.22, .54, .03]]], hole: [[.45, .29], [[.29, .1], [.45, .1], [.6, .19], [.65, .3], [.55, .42], [.4, .5], [.29, .5], [.3, .28]]] },
  S: { s: [[[.76, .25, .02], [.7, .1, .045], [.5, .02, .05], [.28, .07, .08], [.17, .22, .09], [.27, .38, .09], [.47, .49, .09], [.66, .6, .09], [.75, .77, .09], [.62, .93, .08], [.4, .99, .05], [.19, .91, .045], [.11, .74, .02]]] },
  A: { s: [[[.46, .0, .03], [.36, .3, .035], [.25, .62, .035], [.08, 1, .06]], [[.46, .0, .05], [.55, .27, .08], [.66, .6, .085], [.82, 1, .1]], [[.25, .66, .025], [.45, .69, .03], [.66, .65, .025]]], hole: [[.45, .47], [[.46, .22], [.53, .42], [.58, .6], [.45, .65], [.32, .6], [.39, .4]]] },
  B: { s: [[[.2, .0, .08], [.225, .24, .075], [.2, .48, .08], [.22, .74, .075], [.18, 1, .085]], [[.2, .045, .035], [.44, .03, .05], [.63, .1, .08], [.67, .24, .085], [.56, .38, .07], [.38, .46, .04], [.24, .47, .03]], [[.36, .46, .03], [.58, .5, .055], [.76, .62, .09], [.77, .79, .095], [.62, .93, .08], [.4, .975, .045], [.18, .96, .035]]], hole: [[.46, .72], [[.29, .52], [.48, .54], [.64, .64], [.67, .78], [.56, .88], [.4, .92], [.29, .92], [.3, .7]]] },
  C: { s: [[[.8, .28, .02], [.74, .12, .05], [.54, .02, .05], [.33, .07, .075], [.18, .25, .09], [.13, .5, .095], [.18, .75, .09], [.34, .93, .075], [.55, .99, .05], [.74, .9, .04], [.83, .74, .02]]], hole: [[.52, .5], [[.62, .1], [.42, .13], [.28, .3], [.24, .5], [.28, .72], [.42, .88], [.62, .92]], 1] },
  D: { s: [[[.2, .0, .08], [.225, .26, .075], [.2, .5, .08], [.22, .76, .075], [.18, 1, .085]], [[.2, .045, .035], [.45, .04, .05], [.67, .16, .08], [.78, .36, .095], [.78, .62, .095], [.66, .84, .08], [.44, .965, .05], [.18, .96, .035]]], hole: [[.46, .5], [[.29, .1], [.45, .1], [.6, .22], [.68, .38], [.68, .62], [.58, .79], [.42, .91], [.29, .92], [.3, .5]]] },
};
// H = 글자 높이(칸), col = [r, g, b], rot = 기울기. o.weave면 한 가닥씩 엮이는 모습을 보여 줌
function webLetter(ch, H, col, o = {}) {
  const D = WEBL[ch], pad = o.pad ?? Math.round(H * .14), c = o.canvas || document.createElement('canvas'), W = Math.round(H * .92), big = H >= 48, mid = H >= 20;
  if (!o.canvas) { c.width = W + pad * 2; c.height = H + pad * 2; c.setAttribute('aria-label', ch); c.setAttribute('role', 'img'); }
  const g = c.getContext('2d'), r = rng(ch.charCodeAt(0) * 97 + 5), ox = c.width / 2, oy = c.height / 2, cs = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), ops = [];
  const T = (x, y) => { const X = (x - .46) * H, Y = (y - .5) * H; return [ox + X * cs - Y * sn, oy + X * sn + Y * cs]; };
  const ink = (w, a) => ({ w, f: `rgba(${col},${a})` });
  const line = (p, q, k) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))), d = []; let last = ''; for (let i = 0; i <= n; i++) { const x = Math.round(p[0] + (q[0] - p[0]) * i / n - k.w / 2), y = Math.round(p[1] + (q[1] - p[1]) * i / n - k.w / 2), id = x + ',' + y; if (id !== last) d.push([x, y]); last = id; } ops.push({ d, k }); };
  const curve = (p, m, q, k) => { let a = p; for (let i = 1; i <= 6; i++) { const t = i / 6, b = [(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * m[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * m[1] + t * t * q[1]]; line(a, b, k); a = b; } };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], RAIL = ink(big ? 2 : 1, 1), THR = ink(1, big ? .85 : 1), LIGHT = ink(1, .34), fills = [];
  if (big && D.hole) { // 뚫린 자리: 옅은 둥근 거미줄
    const [m, ring, open] = D.hole, M = T(...m), P = ring.map(p => T(...p)), n = P.length; P.forEach(p => line(M, p, LIGHT));
    for (const f of [.3, .52, .76]) for (let i = 0; i < n - (open ? 1 : 0); i++) { const a = mix(M, P[i], f), b = mix(M, P[(i + 1) % n], f + .04), h = mix(mix(a, b, .5), M, .16); if (r() > .1) curve(a, h, b, LIGHT); }
  }
  for (const S of D.s) {
    const K = S.map(([x, y, h], i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return { c: [x, y], l: [x + nx * h, y + ny * h], r: [x - nx * h, y - ny * h], n: [nx, ny], h }; });
    for (let i = 0; i < K.length - 1; i++) {
      const A = K[i], Z = K[i + 1], sag = .3, mL = mix(mix(A.l, Z.l, .5), mix(A.c, Z.c, .5), sag), mR = mix(mix(A.r, Z.r, .5), mix(A.c, Z.c, .5), sag), q = (p, m, z, t) => mix(mix(p, m, t), mix(m, z, t), t);
      { const f = []; for (let k = 0; k <= 6; k++) f.push(T(...q(A.l, mL, Z.l, k / 6))); for (let k = 6; k >= 0; k--) f.push(T(...q(A.r, mR, Z.r, k / 6))); fills.push(f); }
      const len = Math.hypot(Z.c[0] - A.c[0], Z.c[1] - A.c[1]), m = Math.max(1, Math.round(len * H / (big ? 5 : 4)));
      if (mid && (A.h + Z.h) * H > 4) { if (big) line(T(...A.c), T(...Z.c), THR); // 가운데 줄과 휘어진 가로실
        for (let k = 0; k < m; k++) { const t = (k + .5 + (r() - .5) * .3) / m, C = mix(A.c, Z.c, Math.min(1, t + .5 / m * (big ? 1 : 0))), Lp = q(A.l, mL, Z.l, t), Rp = q(A.r, mR, Z.r, t); line(T(...Lp), T(...C), THR); line(T(...C), T(...Rp), THR); } }
      curve(T(...A.l), T(...mL), T(...Z.l), RAIL); curve(T(...A.r), T(...mR), T(...Z.r), RAIL);
    }
    K.forEach((k, i) => { // 매듭: 겉줄 밖으로 조금 뻗은 실, 획 끝은 부챗살처럼 붙잡아 맴
      line(T(...k.l), T(...k.r), big ? RAIL : THR); const end = i === 0 || i === K.length - 1;
      if (end) { const z = K[i ? i - 1 : 1], dx = k.c[0] - z.c[0], dy = k.c[1] - z.c[1], l = Math.hypot(dx, dy) || 1, e = (big ? .07 : .06) + r() * .05; for (const [p, s] of [[k.l, .55], [k.r, -.55]]) line(T(...p), T(p[0] + (dx / l + k.n[0] * s) * e, p[1] + (dy / l + k.n[1] * s) * e), THR); }
      else if (big) for (const [p, s] of [[k.l, 1], [k.r, -1]]) if (r() < .5) { const e = .02 + r() * .035; line(T(...p), T(p[0] + k.n[0] * s * e, p[1] + k.n[1] * s * e), THR); }
      if (big) for (const p of [k.l, k.r]) line(T(...p), T(...p), ink(4, 1)); });
  }
  const paint = m => { g.clearRect(0, 0, c.width, c.height); g.fillStyle = o.fill ? `rgba(${o.fill},${m})` : `rgba(${col},${(big ? .27 : mid ? .45 : 1) * m})`; // 옅은 솜털 바탕: 멀리서도 글자로 읽히게
    const I = document.createElement('canvas'); I.width = c.width; I.height = c.height; const q = I.getContext('2d'); q.fillStyle = '#000'; for (const f of fills) { q.beginPath(); f.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.fill(); }
    const d = q.getImageData(0, 0, c.width, c.height).data; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 127) g.fillRect(x, y, 1, 1);
    const N = Math.ceil(ops.length * m); for (let i = 0; i < N; i++) { const { d, k } = ops[i]; g.fillStyle = k.f; for (const [x, y] of d) { if (k.w === 1 && k.f !== LIGHT.f && !o.fill) g.clearRect(x, y, 1, 1); g.fillRect(x, y, k.w, k.w); } } };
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
function gradeArt(box, ch) {
  const Q = GRADE[ch], H = innerHeight <= 680 ? 54 : 72, w = webLetter(ch, H, Q.col, { ...Q, weave: true }); w.style.width = w.width * 2 + 'px'; w.className = 'gl';
  if (Q.web) for (const k of [-1, 0, 1, 2]) box.append(gradeWeb(Math.round(H * .8), Q.web, k));
  box.append(w);
  if (ch === 'P') { const i = img('D7_wave'), go = () => { const s = HOW.fit('D7_wave', Math.round(H * .27)); if (!s) return; const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); c.className = 'gsp'; c.style.width = c.width * 2 + 'px'; c.setAttribute('aria-hidden', 'true'); box.append(c); }; HOW.fit('D7_wave', 9); setTimeout(go, 650); }
}
