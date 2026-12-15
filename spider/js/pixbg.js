// 저해상도 효과: 원래 그림을 '거미 그림의 한 칸 크기'에 맞춰 낮춘 해상도로 줄였다가 번짐 없이 키움.
// 윤곽선을 새로 그리지 않고, 음영은 원래 그림 그대로(줄일 때 부드럽게 평균)
'use strict';
const PIX = { c: new Map() };
// 낙서 거미 한 칸 ≈ 화면에서 R/74 px
function pixBlock() { return Math.max(2, GEO.R / 64); }

function pixSmall(i, sw, sh, gr) {
  // 한 번에 확 줄이면 거칠어서 반씩 여러 번 줄임(음영이 곱게 남음)
  let src = i, w = i.naturalWidth || i.width, h = i.naturalHeight || i.height;
  while (w / 2 > sw * 1.2) {
    const c = document.createElement('canvas'); c.width = Math.round(w / 2); c.height = Math.round(h / 2);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    src = c; w = c.width; h = c.height;
  }
  const c = document.createElement('canvas'); c.width = Math.max(1, sw); c.height = Math.max(1, sh);
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
  if (gr) pixGrade(x, c.width, c.height, gr);
  pixArt(x, c.width, c.height);
  return c;
}
// 픽셀 그림 느낌: 색 수를 줄이고(팔레트), 음영 경계엔 바둑판 디더링, 반투명은 없앰, 외톨이 점은 정리
PIX.k = 16; PIX.d = 0.15; PIX.sat = 1.25; PIX.hue = 0.3;
function pixArt(x, w, h) {
  const im = x.getImageData(0, 0, w, h), d = im.data, n = w * h;
  // 채도를 살짝 올려 픽셀 그림처럼 또렷하게
  for (let o = 0; o < d.length; o += 4) { const l = d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11; for (let c = 0; c < 3; c++) d[o + c] = Math.max(0, Math.min(255, l + (d[o + c] - l) * PIX.sat)); }
  // 1) 팔레트 고르기(k-평균, 표본 추출)
  const sm = [], step = Math.max(1, Math.floor(n / 6000));
  for (let i = 0; i < n; i += step) if (d[i * 4 + 3] > 128) sm.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  if (sm.length < 4) return;
  const k = Math.min(PIX.k, sm.length);
  sm.sort((a, b) => (a[0] * .3 + a[1] * .59 + a[2] * .11) - (b[0] * .3 + b[1] * .59 + b[2] * .11));
  let C = []; for (let j = 0; j < k; j++) C.push(sm[Math.floor((j + .5) * sm.length / k)].slice());
  for (let it = 0; it < 8; it++) {
    const S = C.map(() => [0, 0, 0, 0]);
    for (const p of sm) { let bi = 0, bd = 1e9; for (let j = 0; j < k; j++) { const c = C[j], e = (p[0] - c[0]) ** 2 * 2 + (p[1] - c[1]) ** 2 * 4 + (p[2] - c[2]) ** 2 * 3; if (e < bd) { bd = e; bi = j; } } const s = S[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
    C = C.map((c, j) => S[j][3] ? [S[j][0] / S[j][3], S[j][1] / S[j][3], S[j][2] / S[j][3]] : c);
  }
  // 팔레트 색 다듬기: 어두운 색은 남보라 쪽, 밝은 색은 따뜻한 쪽으로(픽셀 그림의 색 이동 음영)
  const P = C.map(c => { const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, a = PIX.hue * (1 - l) ** 1.5, b = PIX.hue * .35 * l * l;
    return [c[0] + (58 - c[0]) * a + (255 - c[0]) * b, c[1] + (48 - c[1]) * a + (236 - c[1]) * b * .8, c[2] + (96 - c[2]) * a + (200 - c[2]) * b * .3]; });
  // 2) 칸마다 가장 가까운 색(2x2 바둑판 디더링으로 중간 음영 표현)
  const B = [0, 2, 3, 1], idx = new Int16Array(n);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const i = y * w + xx, o = i * 4; if (d[o + 3] <= 128) { idx[i] = -1; continue; }
    let b1 = 0, d1 = 1e9, b2 = 0, d2 = 1e9;
    for (let j = 0; j < k; j++) { const c = C[j], e = (d[o] - c[0]) ** 2 * 2 + (d[o + 1] - c[1]) ** 2 * 4 + (d[o + 2] - c[2]) ** 2 * 3; if (e < d1) { d2 = d1; b2 = b1; d1 = e; b1 = j; } else if (e < d2) { d2 = e; b2 = j; } }
    // 두 색 사이 어디쯤인지 → 바둑판 문턱과 비교
    const r = Math.sqrt(d1) / (Math.sqrt(d1) + Math.sqrt(d2) + 1e-6);
    idx[i] = (r > .5 - PIX.d * ((B[(y & 1) * 2 + (xx & 1)] + .5) / 4)) ? b2 : b1;
  }
  // 3) 외톨이 점 정리(주변 8칸 중 같은 색이 하나도 없으면 가장 많은 이웃 색으로)
  const out = idx.slice();
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
    const i = y * w + xx, v = idx[i]; if (v < 0) continue; let same = 0; const cnt = {};
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const u = idx[i + dy * w + dx]; if (u === v) same++; else if (u >= 0) cnt[u] = (cnt[u] || 0) + 1; }
    if (!same) { let bu = v, bc = 0; for (const u in cnt) if (cnt[u] > bc) { bc = cnt[u]; bu = +u; } out[i] = bu; }
  }
  for (let i = 0; i < n; i++) { const o = i * 4; if (out[i] < 0) { d[o + 3] = 0; continue; } const c = P[out[i]]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
  x.putImageData(im, 0, 0);
}
// 화면을 덮는 배경(cover)
function pixCover(name, Wd, Hd) {
  const i = img(name); if (!i.naturalWidth) return null;
  const blk = pixBlock(), key = 'cv:' + name + ':' + Wd + 'x' + Hd + ':' + blk.toFixed(2);
  if (!PIX.c.has(key)) {
    const s = Math.max(Wd / i.naturalWidth, Hd / i.naturalHeight), dw = i.naturalWidth * s, dh = i.naturalHeight * s;
    PIX.c.set(key, { cv: pixSmall(i, Math.round(dw / blk), Math.round(dh / blk), PIXG[name] || PIXG._), x: (Wd - dw) / 2, y: (Hd - dh) / 2, w: dw, h: dh });
  }
  return PIX.c.get(key);
}
// 소품(잎·물건 등): 화면에 그릴 폭 기준으로 줄인 그림
function pixSprite(name, dispW) {
  const i = img(name); if (!i.naturalWidth) return null;
  const blk = pixBlock(), sw = Math.max(4, Math.round(dispW / blk)), key = 'sp:' + name + ':' + sw;
  if (!PIX.c.has(key)) PIX.c.set(key, pixSmall(i, sw, Math.max(4, Math.round(sw * i.naturalHeight / i.naturalWidth))));
  return PIX.c.get(key);
}
// CSS 배경용(타이틀·도입 컷·일기장)
function pixURL(name) {
  const p = pixCover(name, innerWidth, innerHeight); if (!p) return `url(art/${name}.webp)`;
  const key = 'url:' + name + ':' + p.cv.width;
  if (!PIX.c.has(key)) PIX.c.set(key, `url(${p.cv.toDataURL('image/png')})`);
  return PIX.c.get(key);
}

// 배경 색 입히기: 밝기에 따라 [그림자, 어두운 중간, 밝은 중간, 빛] 네 색을 섞음(그라데이션 맵) + 위쪽 하늘엔 노을빛
// a = 섞는 정도, sky = 위에서 아래로 번지는 하늘색
const PIXG = {
  _:            { st: ['#2a2148', '#7a5a78', '#e0a27c', '#fff0cf'], a: .5, sky: '#f4b08c' },
  B_title:      { st: ['#2b2350', '#8c5a7a', '#f0a77e', '#fff2d2'], a: .55, sky: '#f7a99a' },
  C1_home:      { st: ['#2b2148', '#86566a', '#e8a070', '#fff0c8'], a: .5, sky: '#f6b48a' },
  A1_orchard:   { st: ['#1f2447', '#5b6a92', '#c9b3c8', '#f4f1ff'], a: .55, sky: '#c9b7e6' },
  A3_shops:     { st: ['#1e2a45', '#3f7a86', '#e7a99a', '#fff1dc'], a: .5, sky: '#9fd6d0' },
  A5_rain_alley:{ st: ['#141c36', '#324e72', '#7fa6c0', '#dcecf4'], a: .6, sky: '#7d9cc4' },
  A4_bridge:    { st: ['#241a45', '#8a3f6a', '#ef8a5c', '#ffe0a0'], a: .55, sky: '#ff9a6a' },
  C3_room:      { st: ['#21183a', '#6a4a62', '#c98d6a', '#f6dcb4'], a: .5 },
  C2b_slack:    { st: ['#1c1a3c', '#4c4a7a', '#b08aa8', '#f0dcea'], a: .55 },
  C4b_doorcrack:{ st: ['#140f26', '#463458', '#c48a62', '#ffd9a0'], a: .55 },
};
function hx(h) { return [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)); }
function pixGrade(x, w, h, gr) {
  const im = x.getImageData(0, 0, w, h), d = im.data, S = gr.st.map(hx), sky = gr.sky && hx(gr.sky);
  // 밝기 범위를 넓혀 대비를 키움
  let lo = 255, hi = 0; for (let o = 0; o < d.length; o += 16) { const l = d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11; if (l < lo) lo = l; if (l > hi) hi = l; }
  const span = Math.max(40, hi - lo);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const o = (y * w + xx) * 4; let l = ((d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11) - lo) / span; l = Math.max(0, Math.min(1, l));
    l = l * l * (3 - 2 * l) * .6 + l * .4; // 살짝 S자 곡선
    const t = l * 3, k = Math.min(2, Math.floor(t)), f = t - k, A = S[k], B = S[k + 1];
    // 감·단풍처럼 원래 색이 진한 곳은 덜 덮어서 살림
    const mx = Math.max(d[o], d[o + 1], d[o + 2]), mn = Math.min(d[o], d[o + 1], d[o + 2]), sat = mx ? (mx - mn) / mx : 0;
    const a = gr.a * Math.max(.15, 1 - sat * 1.6);
    for (let c = 0; c < 3; c++) {
      let v = d[o + c] + ((A[c] + (B[c] - A[c]) * f) - d[o + c]) * a;
      if (sky && l > .55) { const sk = Math.max(0, 1 - y / (h * .55)) * (l - .55) * 1.1; v += (sky[c] - v) * sk; }
      d[o + c] = v;
    }
  }
  x.putImageData(im, 0, 0);
}
