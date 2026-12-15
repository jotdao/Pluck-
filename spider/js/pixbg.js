// 배경을 직접 그림: 그림판에서 마우스로 그린 것처럼 저해상도·들쭉날쭉 선·단색 면.
// 화면 비율에 맞춰 작은 격자(한 칸 = 3~5px)에 그린 뒤 그대로 키움(번짐 없음)
'use strict';
const PIX = { cache: {} };

function pixPainter(w, h, seed) {
  const r = rng(seed), d = new Uint8ClampedArray(w * h * 4);
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const P = {
    w, h, r, d,
    set(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; },
    fill(c) { c = hex(c); for (let i = 0; i < w * h; i++) { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } },
    rect(x, y, rw, rh, c) { c = hex(c); for (let j = Math.round(y); j < Math.round(y + rh); j++) for (let i = Math.round(x); i < Math.round(x + rw); i++) P.set(i, j, c); },
    // 다각형 칠하기(스캔라인)
    poly(pts, c, ol) {
      const col = hex(c); let y0 = 1e9, y1 = -1e9;
      pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, Math.ceil(y1)); y++) {
        const xs = [], yy = y + 0.5;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) P.set(x, y, col);
      }
      if (ol) P.outline(pts, ol);
    },
    outline(pts, c, th = 1) { for (let i = 0; i < pts.length; i++) P.line(pts[i][0], pts[i][1], pts[(i + 1) % pts.length][0], pts[(i + 1) % pts.length][1], c, th, 0); },
    // 손으로 그은 선: 브레즌햄 + 살짝 흔들림
    line(x0, y0, x1, y1, c, th = 1, wob = 0.6) {
      const col = typeof c === 'string' ? hex(c) : c;
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      let off = 0;
      for (let i = 0; i <= n; i++) {
        if (wob && i % 4 === 0) off = Math.max(-1, Math.min(1, off + (r() - .5) * wob * 2));
        const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        const nx = -(y1 - y0) / n, ny = (x1 - x0) / n;
        const cx = Math.round(x + nx * off), cy = Math.round(y + ny * off);
        const o = Math.floor(th / 2);
        for (let a = 0; a < th; a++) for (let b2 = 0; b2 < th; b2++) P.set(cx + a - o, cy + b2 - o, col);
      }
    },
    // 울퉁불퉁 덩어리(구름·덤불·언덕)
    blob(cx, cy, rx, ry, c, ol, bump = 0.18, n = 18) {
      const pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - .5) * bump * 2; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
      P.poly(pts, c, ol); return pts;
    },
    circle(cx, cy, rad, c, ol) { P.blob(cx, cy, rad, rad, c, ol, 0.04, Math.max(10, Math.round(rad * 2))); },
    // 나뭇가지(재귀): 굵기는 단계마다 줄어듦
    branch(x, y, ang, len, th, depth, c, tips, bound) {
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      P.line(x, y, x2, y2, c, Math.max(1, Math.round(th)), 0.8);
      if (bound && (x2 < bound[0] || x2 > bound[1])) { tips.push([x2, y2]); return; }
      if (depth <= 0 || len < 3) { tips.push([x2, y2]); return; }
      const k = 2 + (r() < .4 ? 1 : 0);
      for (let i = 0; i < k; i++) P.branch(x2, y2, ang + (r() - .5) * 1.3, len * (0.62 + r() * 0.15), th * 0.62, depth - 1, c, tips, bound);
    },
    dots(n, area, c) { for (let i = 0; i < n; i++) P.set(area[0] + r() * area[2], area[1] + r() * area[3], hex(c)); },
    canvas() { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(d, w, h), 0, 0); return cv; },
  };
  return P;
}

const INK = '#1c1815';
PIX.scenes = {
  // 2장: 초겨울, 서리 내린 과수원. 가운데 세로 절반은 비움(줄·잎이 지나가는 자리)
  2(P) {
    const { w, h, r } = P, m = Math.min(w, h), hz = Math.round(h * 0.66);
    P.fill('#c7d1d3');
    for (let i = 0; i < 14; i++) { const y = r() * hz * 0.8, x = r() * w; P.line(x, y, x + 6 + r() * 14, y, '#d3dcde', 1, 0); }
    // 해
    P.circle(w * 0.74, h * 0.13, m * 0.07, '#f0e7cf', INK);
    // 구름
    [[0.2, 0.09, 0.16], [0.55, 0.06, 0.11], [0.9, 0.24, 0.12]].forEach(([x, y, s]) => {
      P.blob(w * x, h * y, m * s, m * s * 0.38, '#eef0ea', INK, 0.22, 20);
    });
    // 먼 폐허 도시
    for (let x = 0; x < w;) {
      const bw = m * (0.06 + r() * 0.08), bh = m * (0.08 + r() * 0.22), top = hz - bh;
      const pts = [[x, hz], [x, top + r() * 3], [x + bw * 0.4, top - r() * 2], [x + bw * 0.55, top + 2 + r() * 5], [x + bw, top + r() * 3], [x + bw, hz]];
      P.poly(pts, '#a7b2b6', '#8d989c');
      for (let k = 0; k < 4; k++) P.set(x + 2 + r() * (bw - 4), top + 3 + r() * (bh - 6), [126, 137, 141]);
      x += bw + r() * m * 0.05;
    }
    // 언덕
    const hill = [[-5, h], [-5, hz + 2]];
    for (let x = 0; x <= w + 5; x += 6) hill.push([x, hz + 2 - Math.sin(x / w * 5 + 1) * m * 0.025 - r() * 1.2]);
    hill.push([w + 5, h]); P.poly(hill, '#b9b49c', INK);
    // 땅
    const gr = [[-5, h], [-5, hz + m * 0.06]];
    for (let x = 0; x <= w + 5; x += 7) gr.push([x, hz + m * 0.06 + Math.sin(x / w * 3) * m * 0.02 + r()]);
    gr.push([w + 5, h]); P.poly(gr, '#a8977a', INK);
    // 서리 덩어리
    for (let i = 0; i < 9; i++) P.blob(r() * w, hz + m * 0.12 + r() * (h - hz - m * 0.12), m * (0.04 + r() * 0.07), m * 0.018, '#e9ece6', null, 0.3, 12);
    // 마른 풀
    for (let i = 0; i < 40; i++) { const x = r() * w, y = hz + m * 0.08 + r() * (h - hz); P.line(x, y, x + (r() - .5) * 4, y - 3 - r() * 4, '#6d5a3f', 1, 0); }
    // 울타리(왼쪽 아래)
    for (let i = 0; i < 4; i++) { const x = w * 0.02 + i * m * 0.07, y = h * 0.8 + i * 2; P.poly([[x, y], [x + 4, y - 2], [x + 4, y + m * 0.16], [x, y + m * 0.16]], '#7b6247', INK); }
    P.line(0, h * 0.84, w * 0.02 + 3 * m * 0.07 + 6, h * 0.84 + 6, '#7b6247', 3, 0.5); P.line(0, h * 0.84, w * 0.02 + 3 * m * 0.07 + 6, h * 0.84 + 6, INK, 1, 0.5);
    // 감나무(왼쪽): 가운데로 너무 들어오지 않게
    const tipsL = [], tipsR = [];
    P.branch(w * 0.06, h * 0.98, -1.3, m * 0.3, m * 0.035, 5, INK, tipsL, [-50, w * 0.28]);
    tipsL.forEach((t, i) => { if (i % 3 === 0) { P.circle(t[0], t[1] + 3, m * 0.022, '#e0833a', INK); P.set(t[0], t[1] + 1, [60, 90, 40]); } if (i % 4 === 1) P.line(t[0] - 2, t[1], t[0] + 3, t[1], '#f4f6f2', 2, 0); });
    // 오른쪽: 기운 헛간 모서리 + 앙상한 나무
    const sx = w * 0.84;
    P.poly([[sx, h * 0.5], [w + 5, h * 0.42], [w + 5, h * 0.86], [sx + 2, h * 0.88]], '#8a6e50', INK);
    for (let k = 1; k < 6; k++) P.line(sx + k * (w - sx) / 6, h * 0.5 - k * 2, sx + k * (w - sx) / 6 + 1, h * 0.88, '#6f5640', 1, 0.4);
    P.poly([[sx - m * 0.05, h * 0.5], [w + 5, h * 0.36], [w + 5, h * 0.42], [sx - m * 0.02, h * 0.54]], '#5c6670', INK);
    P.line(sx - m * 0.05, h * 0.5 - 1, w, h * 0.36 - 1, '#eef1ee', 2, 0.3);
    P.branch(w * 0.95, h * 0.36, -1.75, m * 0.16, m * 0.025, 4, INK, tipsR, [w * 0.72, w + 50]);
    tipsR.forEach((t, i) => { if (i % 3 === 0) P.circle(t[0], t[1] + 3, m * 0.02, '#e0833a', INK); });
    // 눈송이 몇 점
    for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * hz; if (x > w * 0.3 && x < w * 0.7) continue; P.set(x, y, [250, 250, 246]); P.set(x + 1, y, [250, 250, 246]); }
  },
};

function pixBG(stage, W, H) {
  const sc = PIX.scenes[stage]; if (!sc) return null;
  const px = Math.max(3, Math.round(Math.min(W, H) / 150));
  const key = stage + ':' + W + 'x' + H;
  if (!PIX.cache[key]) { const P = pixPainter(Math.ceil(W / px), Math.ceil(H / px), 1234 + stage * 77); sc(P); PIX.cache[key] = { cv: P.canvas(), px }; }
  return PIX.cache[key];
}
