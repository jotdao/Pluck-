// 저해상도 효과: 원래 그림을 '거미 그림의 한 칸 크기'에 맞춰 낮춘 해상도로 줄였다가 번짐 없이 키움.
// 윤곽선을 새로 그리지 않고, 음영은 원래 그림 그대로(줄일 때 부드럽게 평균)
'use strict';
const PIX = { c: new Map() };
// 낙서 거미 한 칸 ≈ 화면에서 R/74 px
function pixBlock() { return Math.max(1.6, GEO.R / 74); }

function pixSmall(i, sw, sh) {
  // 한 번에 확 줄이면 거칠어서 반씩 여러 번 줄임(음영이 곱게 남음)
  let src = i, w = i.naturalWidth || i.width, h = i.naturalHeight || i.height;
  while (w / 2 > sw * 1.2) {
    const c = document.createElement('canvas'); c.width = Math.round(w / 2); c.height = Math.round(h / 2);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    src = c; w = c.width; h = c.height;
  }
  const c = document.createElement('canvas'); c.width = Math.max(1, sw); c.height = Math.max(1, sh);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
// 화면을 덮는 배경(cover)
function pixCover(name, Wd, Hd) {
  const i = img(name); if (!i.naturalWidth) return null;
  const blk = pixBlock(), key = 'cv:' + name + ':' + Wd + 'x' + Hd + ':' + blk.toFixed(2);
  if (!PIX.c.has(key)) {
    const s = Math.max(Wd / i.naturalWidth, Hd / i.naturalHeight), dw = i.naturalWidth * s, dh = i.naturalHeight * s;
    PIX.c.set(key, { cv: pixSmall(i, Math.round(dw / blk), Math.round(dh / blk)), x: (Wd - dw) / 2, y: (Hd - dh) / 2, w: dw, h: dh });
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
