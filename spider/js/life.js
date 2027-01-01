// 오래 쌓이는 것들: 연습한 날 수, 도전 횟수, 받아 준 꼬마, 마지막으로 온 때. 전부 이 기기에만(sp-life)
// 여기 모인 숫자를 첫 화면(title.js)·일기장·거미스타그램·백과(extra.js)가 읽어서 조금씩 달라짐
'use strict';
const LIFE = (() => {
  const KEY = 'sp-life', blank = () => ({ days: 0, day: '', seen: 0, tries: {}, fail: { id: '', n: 0 }, kids: 0, hit: 0, last: '', fol: [], noti: [], unread: 0, follow: 0 });
  let d = blank(), away = 0; // away = 지난번에 온 뒤로 며칠이 지났는지
  const ymd = t => `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`, now = () => new Date();
  function load() { try { d = { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { d = blank(); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function visit() { const t = now(), y = ymd(t); if (d.seen) away = Math.max(away, Math.floor((t - d.seen) / 864e5)); if (d.day !== y) { d.day = y; d.days++; } d.seen = +t; save(); }
  load(); visit();
  // 지금 몇 시인지·무슨 철인지. 겨울 눈, 봄 꽃잎, 여름 반딧불, 가을 은행잎
  const hour = () => now().getHours() + now().getMinutes() / 60, season = () => ['snow', 'snow', 'petal', 'petal', 'petal', 'glow', 'glow', 'glow', 'leaf', 'leaf', 'leaf', 'snow'][now().getMonth()];
  const LIT = [[0, .3], [1, .14], [2, .05], [5, .08], [6.5, .3], [8, .22], [17, .4], [19, .8], [22, .7], [23, .45], [24, .3]]; // 시각마다 불 켜진 집의 비율
  const lit = () => { const h = hour(), i = Math.max(1, LIT.findIndex(q => q[0] > h)), [a, x] = LIT[i - 1], [b, y] = LIT[i]; return x + (y - x) * (h - a) / (b - a); };
  const moon = () => { const p = (+now() / 864e5 - 10962.76) / 29.530588; return p - Math.floor(p); }; // 0 그믐 → .5 보름 → 1. 기준: 2000년 1월 6일 18시 14분의 삭
  const ago = t => { const s = (now() - t) / 1000; return s < 60 ? '방금' : s < 3600 ? `${s / 60 | 0}분 전` : s < 86400 ? `${s / 3600 | 0}시간 전` : `${s / 86400 | 0}일 전`; };
  const two = n => String(n).padStart(2, '0'), stamp = t => { const q = new Date(t); return `${q.getFullYear()}-${two(q.getMonth() + 1)}-${two(q.getDate())} ${two(q.getHours())}:${two(q.getMinutes())}:${two(q.getSeconds())}`; };
  return { get d() { return d; }, save, load, visit, now, hour, season, lit, moon, ago, stamp, get away() { return away; }, swept() { away = 0; }, day: () => [now().getMonth() + 1, now().getDate()],
    wipe() { localStorage.removeItem(KEY); d = blank(); away = 0; visit(); } };
})();
