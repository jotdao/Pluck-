// 숨은 디테일 모음(2027-01-02): 거미스타그램 휴대폰(떨리미·나·알림), 알림 쪽지, 백과의 검색·역사·토론·숨은 문서, 일기장 귀퉁이 낙서와 正 자, 반창고.
// ui.js의 함수를 감싸서 덧붙이기만 함. 쌓이는 숫자는 life.js
'use strict';
LIFE.answer = () => store.flag('all') || cleared(lastMain()); // 첫 화면에서 건너편이 답해 주는 조건
const EX = (() => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, d = () => LIFE.d, pass = id => { const L = LEVELS.find(l => l.id === id); return cleared(L); };
  ICONS.phone = `
................
...##########...
..############..
..##++++++++##..
..##++++++++##..
..##++#++#++##..
..##+######+##..
..##+######+##..
..##++####++##..
..##+++##+++##..
..##++++++++##..
..##++++++++##..
..############..
..#####..#####..
...##########...
................`;
  // ---------- 나를 팔로우하는 거미들: [이름, 언제, 한 줄 소개] ----------
  const FAN = [
    ['처음잡은줄', () => pass('1-4'), '저도 이제 막 시작했어요'],
    ['과수원지킴이', () => pass('2-4'), '감은 먹지 마세요'],
    ['꼬마2호', () => d().kids > 0, '또 떨어질 거예요'],
    ['딱딱중독', () => pass('3-3'), '딱 딱'],
    ['처마밑3층', () => pass('4-3'), '밤 열 시 이후 연습 금지'],
    ['모솔여덟다리', () => pass('5-3'), '다리는 여덟인데 잡을 손이 없음'],
    ['꼬마엄마', () => d().kids >= 30, '애가 셋입니다. 아니 넷'],
    ['무늬자랑', () => Object.keys(store.full).length > 0, '오늘의 무늬'],
    ['떨리미', () => pass('6-4'), '줄 튕기기 강의 ♥'],
    ['눈쌓인가지', () => pass('7-3'), '겨울에만 올라옴'],
    ['다리밑왕거미', () => pass('8-3'), '크지만 겁이 많음'],
    ['두귀쫑긋', () => pass('9-3'), '듣고 있어요'],
  ];
  const note = (who, txt, k) => ({ who, txt, k, t: +LIFE.now() });
  function check() { // 새로 생긴 일을 찾아 알림에 적음
    const q = d(), out = []; for (const [who, f] of FAN) if (!q.fol.some(x => x.who === who) && f()) { q.fol.push({ who, t: +LIFE.now() }); out.push(note(who, '회원님을 팔로우하기 시작했어요.', 'fol')); }
    if (pass('6-4') && !q.noti.some(n => n.k === 'saw')) out.push(note('그 애', '회원님의 게시물을 봤어요.', 'saw'));
    if (out.length) { q.noti.unshift(...[...out].reverse()); q.noti.length = Math.min(40, q.noti.length); q.unread += out.length; LIFE.save(); badge(); } return out; }
  function face(who, cls = 'cav') { const a = el('span', cls); if (who === '나') { const g = el('img'); g.src = 'art/D7_stand.webp'; g.alt = ''; a.append(g); return a; } if (who === '떨리미') { a.className = 'av'; a.innerHTML = '<i></i><i></i><b></b>'; return a; }
    const r = [...who].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7); a.style.background = who === '그 애' ? '#a79fb0' : ['#4a4251', '#6a616d', '#827882', '#3c3544'][r % 4]; a.innerHTML = '<i></i><i></i>'; if (who.startsWith('꼬마') && who !== '꼬마엄마') a.classList.add('tiny'); return a; }

  // ---------- 알림 쪽지: 위에서 거미줄에 매달려 툭 내려왔다 올라감(게임 중에는 안 뜸) ----------
  const ts = el('div'); ts.id = 'gtoast'; ts.setAttribute('role', 'status'); document.body.append(ts); let line = [], up = 0;
  function toast(list) { line.push(...list); if (!up) next(); }
  function next() { const n = line.shift(); if (!n || !$('#result.on, #diary.on')) { line = []; up = 0; ts.classList.remove('on'); return; } up = 1; const p = el('p'); p.append(el('b', '', n.who), ' 님이 ' + n.txt); ts.replaceChildren(face(n.who), p); ts.classList.add('on'); AU.ensure(); AU.pluck(81, AU.now(), .1, AU.sfx, .5); AU.pluck(86, AU.now() + .09, .1, AU.sfx, .5);
    const Y = [-110, -84, -30, 14, 8, -4, 0], O = [4, 8, -40, -110], HOLD = GO.calm() ? 60 : 66; GO.film(i => { const j = i - Y.length - HOLD, gone = !$('#result.on, #diary.on'); ts.style.translate = `0 ${i < Y.length ? Y[i] : j < 0 ? 0 : O[Math.min(j, 3)]}px`; if (j > 3 || gone) { up = 0; next(); return false; } }); }

  // ---------- 휴대폰: 떨리미 프로필 / 나 / 알림 ----------
  const sec = el('section', 'scr dim'); sec.id = 'gram'; sec.innerHTML = '<div class="post gp" role="dialog" aria-label="거미스타그램"><div class="ghd"><b>거미스타그램</b><button class="sclose" data-g="close" aria-label="닫기"></button></div><div class="gbody"></div><nav class="gnav"><button data-g="t">떨리미</button><button data-g="me">나</button><button data-g="n">알림<i></i></button></nav></div>'; $('#result').after(sec);
  const btn = el('button', 'pb small gramb', '거미스타그램'); btn.dataset.ic = 'phone'; btn.dataset.only = ''; btn.dataset.g = 'open'; $('#diary').append(btn); paperBtn(btn); const dot = el('i', 'gdot'); btn.append(dot);
  function badge() { const n = d().unread; for (const e of [dot, $('.gnav i', sec)]) { e.textContent = n > 9 ? '9+' : n; e.hidden = !n; } btn.setAttribute('aria-label', '거미스타그램' + (n ? `, 새 알림 ${n}개` : '')); }
  const stat = (n, t) => { const e = el('div'); e.append(el('b', '', n), el('span', '', t)); return e; };
  let tab = 't';
  const reels = () => LEVELS.filter(isOpen).flatMap(L => (L.tips || []).map((tp, k) => ({ L, k, h: ((REEL.REELS[L.id] || [])[k] || {}).h })).filter(x => x.h));
  function draw(go) {
    if (go) tab = go; const b = $('.gbody', sec), q = d(); b.textContent = ''; b.scrollTop = 0; $$('.gnav button', sec).forEach(e => { e.classList.toggle('on', e.dataset.g === tab); e.setAttribute('aria-pressed', e.dataset.g === tab); }); $('.sclose', sec).innerHTML = icon('close');
    if (tab === 't') {
      const R = reels(), back = q.fol.some(x => x.who === '떨리미'), h = el('div', 'gtop'), s = el('div', 'gst'); s.append(stat(R.length, '릴스'), stat((18.2 + q.fol.length * .1 + q.follow * .0001).toFixed(1) + '만', '팔로워'), stat(back ? 1 : 0, '팔로잉')); h.append(face('떨리미'), s);
      const bio = el('div', 'gbio'); bio.append(el('b', '', '떨리미'), el('p', '', '줄 튕기기로 꼬시는 법, 1강부터 차근차근♥\n문의는 줄 두 번 톡톡. 협찬 아님, 진짜 제 줄 써요.')); if (back) bio.append(el('span', 'gtag', '나를 팔로우해요'));
      const f = el('button', 'gfo' + (q.follow ? ' on' : ''), q.follow ? '팔로잉' : '팔로우'); f.dataset.g = 'follow'; const g = el('div', 'ggrid');
      [...R].reverse().forEach(({ L, k, h }) => { const c = el('button', 'gcell'); c.style.backgroundImage = `url(art/${photo(L.stage)})`; c.append(el('b', '', h)); c.setAttribute('aria-label', h + ' 릴스 보기'); c.addEventListener('click', () => replay(L, k)); g.append(c); }); b.append(h, bio, f, g);
    } else if (tab === 'me') {
      const h = el('div', 'gtop'), s = el('div', 'gst'); s.append(stat(q.days + '일', '연습'), stat(q.fol.length, '팔로워'), stat(q.kids, '받아 준 꼬마')); h.append(face('나'), s); b.append(h); const bio = el('div', 'gbio'); bio.append(el('b', '', '나'), el('p', '', '소개글이 없어요.')); b.append(bio);
      if (!q.fol.length) b.append(el('p', 'gnone', '아직 팔로워가 없어요.')); else b.append(el('h3', 'gh', '팔로워')); [...q.fol].reverse().forEach(x => { const r = el('div', 'grow'), t = el('div'); t.append(el('b', '', x.who), el('p', '', (FAN.find(a => a[0] === x.who) || [])[2] || '')); r.append(face(x.who), t); b.append(r); });
    } else {
      if (!q.noti.length) b.append(el('p', 'gnone', '새 알림이 없어요.')); q.noti.forEach((n, i) => { const r = el('div', 'grow' + (i < q.unread ? ' new' : '')), t = el('div'), p = el('p'); p.append(el('b', '', n.who), ' 님이 ' + n.txt); t.append(p, el('small', '', LIFE.ago(n.t))); r.append(face(n.who), t); b.append(r); }); q.unread = 0; LIFE.save(); badge();
    } }
  function open(t) { if (GO.busy) return; if (UI.rd) UI.readyOff(); ts.classList.remove('on'); line = []; draw(t || (d().unread ? 'n' : 't')); sec.style.setProperty('--dbg', pxURL('C3_room')); show('gram'); AU.ensure(); AU.pluck(74, AU.now(), .2, AU.sfx, .6); if (!t) GO.pop($('.gp', sec)); }
  let rep = 0;
  function replay(L, k) { // 지난 릴스 다시 보기: 게임을 멈추는 대신 일기장에서 바로 틂
    const tp = L.tips[k]; rep = 1; SND.soon(L.st); Object.assign(SONG, { L, pair: new Set, hits: new Set, drops: [], bpm: L.bpm || SONG.bpm }); SONG.compose(); // 판을 한 번도 안 튼 채로 봐도 그 장의 음으로 울리게
    $('#tip .ptxt span').innerHTML = tp.t; $('#tip .cmt span').textContent = tp.me || ''; $('#tip .cmt').style.visibility = tp.me ? 'visible' : 'hidden'; $('#tip .post').classList.remove('open'); $('#tip .post').scrollTop = 0; $('#tip .newtag').hidden = true; $('#tip [data-act=tipok] .lb').textContent = '돌아가기';
    SOCIAL.open(L, k, tp); show('tip'); AU.tick(); REEL.open(L, k); }
  const wrap = (o, k, f) => { const g = o[k]; o[k] = function (...a) { return f.call(this, g.bind(this), ...a); }; };
  wrap(UI, 'resume', (g) => { if (!rep) return g(); rep = 0; REEL.stop(); AU.pk = null; SOCIAL.close(); $('#tip .newtag').hidden = false; $('#tip [data-act=tipok] .lb').textContent = '알겠어요'; open('t'); });
  document.addEventListener('click', e => { const t = e.target.closest('[data-g]'); if (!t || GO.busy) return; AU.unlock(); const a = t.dataset.g;
    if (a === 'open') open(); else if (a === 'close') UI.diary(UI.stage); else if (a === 'follow') { d().follow = d().follow ? 0 : 1; LIFE.save(); AU.pluck(76, AU.now(), .2, AU.sfx, .6); const y = $('.gbody', sec).scrollTop; draw(); $('.gbody', sec).scrollTop = y; if (d().follow) $('.gfo', sec).focus({ preventScroll: true }); } else { draw(a); AU.paper(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sec.classList.contains('on')) UI.diary(UI.stage); });
  sec.addEventListener('click', e => { if (e.target === sec) UI.diary(UI.stage); });
  wrap(MENU, 'screen', function (g, id) { g(id === 'gram' ? 'diary' : id); });

  // ---------- 판이 끝날 때마다 ----------
  wrap(UI, 'result', (g, r) => {
    const q = d(), id = r.L.id; q.tries[id] = (q.tries[id] || 0) + 1; if (r.kids) q.kids += r.kids[0]; if ((r.got || []).length && !r.practice) { q.hit = +LIFE.now(); q.last = r.got[r.got.length - 1]; } q.fail = r.fail ? { id, n: q.fail.id === id ? q.fail.n + 1 : 1 } : { id: '', n: 0 }; LIFE.save(); G.patch = !!r.fail; // 떨어졌으면 다음 판에 반창고
    g(r); if (r.fail && q.fail.n > 1) $('#result .res-hero').append(helper()); const n = check(); if (n.length) setTimeout(() => toast(n), 900); });
  // 두 번 넘게 떨어지면 꼬마가 반창고를 들고 내려옴
  const KID = ['....xxxxx....', '..xxxxxxxxx..', '.xxxxxxxxxxx.', 'xxxooxxxooxxx', 'x.xooxxxoox.x', 'xxxxxxxxxxxxx', 'x.xxxxxxxxx.x', 'x.x.xxxxx.x.x', '..x.x...x.x..'];
  function helper() { const c = el('canvas', 'rkid'), g = c.getContext('2d'); c.width = 19; c.height = 44; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '꼬마가 반창고를 들고 왔어요'); const px = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
    const Y = [-20, -12, 0, 8, 12, 10, 12]; const at = y => { g.clearRect(0, 0, 19, 44); px(9, 0, 1, 14 + y, '#8d8397'); KID.forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') px(3 + i, 12 + y + j, 1, 1, k === 'o' ? '#fcf6ec' : '#28242f'); })); px(2, 21 + y, 15, 7, '#28242f'); px(3, 22 + y, 13, 5, '#e3c08f'); px(7, 22 + y, 5, 5, '#f6e7cd'); px(4, 24 + y, 1, 1, '#a67f4c'); px(14, 24 + y, 1, 1, '#a67f4c'); };
    at(12); if (!GO.calm()) GO.film(i => { at(Y[Math.max(0, Math.min(6, i - 8))]); return i < 16; }); return c; }

  // ---------- 일기장: 귀퉁이 플립북 낙서, 正 자, 연습 며칠째 ----------
  // 장마다 한 장씩 이어진 그림이라, 장을 넘기면 거미가 움직임. 누르면 아홉 장이 주르륵 넘어감
  const DOOD = [[0, 0, 0], [3, 3, 0], [-7, -2, 0], [-13, 0, .8], [-16, 0, 2.2], [-15, 0, 3.6], [-9, 0, 5.4], [4, 5, 6.28], [0, 0, 0, 1]]; // [거미 높이, 줄 꺼짐, 돈 각도, 하트]
  const dood = el('button', 'dood'); dood.setAttribute('aria-label', '귀퉁이 낙서 넘겨 보기'); const dc = el('canvas'); dc.width = 40; dc.height = 32; dood.append(dc);
  function doodle(n) { const g = dc.getContext('2d'), [y, s, a, h] = DOOD[n], X = 20, Y = 23 + y, p = (x, y) => g.fillRect(Math.round(x), Math.round(y), 1, 1), ln = (x0, y0, x1, y1) => { const m = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= m; i++) p(x0 + (x1 - x0) * i / m, y0 + (y1 - y0) * i / m); };
    g.clearRect(0, 0, 40, 32); g.fillStyle = '#9a8bab'; ln(1, 27, 20, 27 + s); ln(20, 27 + s, 38, 27); g.fillStyle = '#54416f'; const R = (x, y) => [X + x * Math.cos(a) - y * Math.sin(a), Y + x * Math.sin(a) + y * Math.cos(a)];
    for (const k of [-1, 1]) for (const [kx, ky, fx, fy] of [[6, -4, 9, 3], [5, -1, 7, 4], [4, 1, 5, 4]]) { ln(...R(k * 3, 0), ...R(k * kx, ky)); ln(...R(k * kx, ky), ...R(k * fx, fy)); }
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 17) p(X + i, Y + j); g.fillStyle = '#f8f6f2'; p(...R(-2, 0)); p(...R(2, 0));
    if (h) { g.fillStyle = '#54416f'; ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'].forEach((r, j) => [...r].forEach((k, i) => { if (k === 'x') p(27 + i, 7 + j); })); } }
  dood.addEventListener('click', () => { if (GO.busy) return; AU.ensure(); const st = UI.stage; GO.film(i => { if (UI.stage !== st) return false; const k = i >> 1; if (k > 8) { doodle(st - 1); return false; } if (!(i & 1)) { doodle(k); AU.noise2(AU.now(), .05, .03, 3500); } }); });
  const JEONG = [[1, 1, 7, 1], [4, 1, 1, 8], [5, 4, 3, 1], [2, 4, 1, 5], [0, 8, 9, 1]]; // 正의 다섯 획(9칸)
  function tally(n) { const k = Math.min(n, 60), m = Math.ceil(k / 5), w = Math.min(12, m), c = el('canvas', 'tally'); c.width = w * 12; c.height = Math.ceil(m / 12) * 12; c.style.width = c.width * 2 + 'px'; const g = c.getContext('2d'); g.fillStyle = '#54416f'; for (let i = 0; i < k; i++) { const q = i / 5 | 0, x = q % 12 * 12, y = (q / 12 | 0) * 12, [a, b, W, H] = JEONG[i % 5]; g.fillRect(x + a, y + b + (q * 7 % 3 === 1 ? 1 : 0), W, H); } c.setAttribute('role', 'img'); c.setAttribute('aria-label', `지금까지 ${n}번 도전`); c.title = `지금까지 ${n}번 도전`; return c; }
  wrap(UI, 'diary', (g, ...a) => { LIFE.visit(); check(); g(...a); $('.page.left').append(dood); doodle(UI.stage - 1); badge(); $('.splace').textContent += `, 연습 ${d().days}일째`; });
  wrap(UI, 'pick', (g, L) => { g(L); const n = d().tries[L.id], o = $('.info .pout'); if (n && o) o.append(tally(n)); });
  wrap(UI, 'title', g => { LIFE.visit(); g(); });
  // 소리 크기 막대: 움직이면 그 크기로 줄이 울림
  let vt = 0; $('#s-vol').addEventListener('input', () => { const n = performance.now(); if (n - vt < 110) return; vt = n; AU.ensure(); AU.pluck(57 + Math.round(+$('#s-vol').value * 12), AU.now(), .4, AU.sfx, .6); });

  // 예전부터 하던 사람: 깬 레벨에서 받아 준 꼬마 수를 어림해 둠
  if (!d().kids && LEVELS.some(L => store.best[L.id] !== undefined)) { d().kids = Math.round(LEVELS.reduce((s, L) => s + (store.best[L.id] !== undefined ? L.kids * store.best[L.id] / 100 : 0), 0)); LIFE.save(); }
  check(); badge(); if ($('#title').classList.contains('on')) TITLE.start();
  return { open, toast, check, face, tally, doodle };
})();

// ---------- 백과: 검색, 역사, 토론, 숨은 문서 ----------
const WIKI = (() => {
  // ((각주)) ~~취소선~~ [출처 필요] [[문서]] {{없는 문서}}. 말투 규칙은 유물 글과 같음(-다, 담담한 농담)
  const DOC = {
    '인류': ['멸망한 문명', ['거미 이전에 땅 위를 쓰던 종족. 다리가 둘뿐이라 자주 넘어졌다고 한다. 물건을 매우 많이 만들었고, 만든 것보다 더 많이 잃어버렸다. 자세한 것은 [[인간 유물 백과]] 참고.', '멸망한 까닭에 대해서는 여러 설이 있다. 마지막 기록이 전부 “잠깐만”으로 끝난다는 점이 자주 언급된다.[출처 필요]'], ['줄 없이 목소리로 대화했다. 그래서 멀리 있는 상대에게는 아무 말도 못 했을 것으로 보인다.((긴 줄을 깔아 해결했다는 반론이 있다. 그럼 처음부터 줄을 쓰지.))', '살아남은 인류를 봤다는 제보가 가끔 들어온다. 대부분 빨래였다. {{인류(생존)}}']],
    '거미줄': ['거미', ['거미가 몸에서 뽑는 실, 또는 그 실로 친 모든 것. 집이고, 길이고, 편지이고, 악기이다. 하나로 다 하려다 보니 늘 엉킨다.', '한쪽 끝을 튕기면 반대쪽 끝이 안다. 이 성질 때문에 비밀 이야기에는 적합하지 않다.'], ['먼지가 앉은 줄은 오래 튕기지 않은 줄이다. 튕기면 다시 깨끗해진다.', '비를 맞으면 무거워져서 울리지 않는다. 흔들어서 털면 된다. → [[비]]']],
    '줄 튕기기': ['거미의 문화', ['줄을 당겼다 놓아 떨림을 보내는 행위. 인사, 안부, 싸움, [[고백]]에 모두 쓰인다. 셋째와 넷째는 구별하기 어렵다는 지적이 있다.', '당기는 것보다 놓는 것이 어렵다는 것이 중론이다.((당기는 것은 혼자 정하지만 놓는 것은 박자가 정한다.))'], ['밤에 줄을 두 번 넘게 튕기고 가만히 기다리면, 모르는 집에서 같은 박자로 답이 오는 일이 있다고 한다. 메인 스테이지를 끝까지 마친 거미에게만 일어난다는 말도 있다.[출처 필요]', '최근 [[떨리미]]의 영상이 퍼지면서 밤늦게까지 연습하는 집이 늘었다. ~~옆집 거미의 수면 시간은 줄었다.~~']],
    '고백': ['줄 튕기기', ['마음을 떨림에 실어 상대의 줄로 보내는 일. 보내는 데는 한 박이면 되고, 기다리는 데는 정해진 길이가 없다.', '대답이 오지 않은 경우의 통계는 존재하지 않는다.((집계하던 거미가 도중에 그만두었다.))'], ['답이 아주 늦게 오는 수도 있다. 지금까지 알려진 가장 늦은 답은 계절이 두 번 바뀐 뒤에 왔다고 한다.[출처 필요]', '이 문서에는 한때 ‘실패담’ 문단이 있었으나 모솔여덟다리의 요청으로 삭제되었다.']],
    '떨리미': ['거미스타그램', ['거미스타그램에서 활동하는 줄 튕기기 강사. 대표작은 ‘남자들 다 꼬시는 에겐녀 줄튕기기♥1탄’. 제목에 비해 내용이 지나치게 성실하다는 평이 많다.', '강의는 1강에서 시작해 13강까지 이어지며, 요청이 쌓이면 EX편이 올라온다.'], ['리본은 직접 짠 것이다. 어디 거냐는 질문이 하루에 마흔 번쯤 달린다.', '본인이 줄 튕기기로 누군가를 꼬셨다는 기록은 없다. ~~중이 제 머리 못 깎는다.~~']],
    '꼬마 거미': ['거미', ['알에서 깬 지 얼마 안 된 거미. 실 한 가닥을 바람에 띄우고 날아다니다가, 바람이 그치면 그대로 떨어진다. 이것을 여행이라고 부른다.', '떨어지는 꼬마를 보면 받아 주는 것이 예의이다. 튕겨 내면 안 된다.'], ['받아 준 집의 위치를 기억했다가 친구를 데리고 다시 온다.((그 집 줄에 꼬마가 조롱조롱 매달려 있다면 그런 이유이다.))', '이름은 대개 번호이다. 너무 많아서 그렇다고 한다.']],
    '비': ['날씨', ['하늘에서 물이 떨어지는 현상. 거미줄에 맺히면 예쁘다. 집주인만 빼고 모두 그렇게 생각한다.'], ['물방울 하나의 무게는 꼬마 거미 한 마리와 비슷하다. 그래서 장마철에는 어느 쪽이 매달려 있는지 잘 보고 흔들어야 한다.', '4장의 골목은 일 년 내내 비가 오는 것으로 알려져 있으나 그냥 장마가 길 뿐이다.']],
    '모솔': ['거미의 문화', ['줄을 한 번도 나눠 써 본 적 없는 거미. 부끄러운 일은 아니라고 모두가 말하지만, 그렇게 말하는 거미는 대개 옆에 누가 있다.'], ['가을이 되면 이 문서의 조회 수가 오른다.', '이 문서를 가장 많이 고친 거미의 이름은 밝히지 않기로 한다.']],
    '처마': ['장소', ['지붕이 벽보다 조금 더 나온 부분. 비를 피할 수 있고 줄을 묶기 좋아 거미에게 가장 인기 있는 집터이다. 3층 이상을 권한다.'], ['옛 상가 처마는 월세가 없지만 옆집 소리가 전부 들린다. 밤 열 시 이후의 연습은 삼가자.']],
    '거미위키피디아': ['웹사이트', ['거미라면 누구나 짤 수 있는 백과사전. 누구나 끊을 수도 있다.', '다리가 여덟 개라 오타도 네 배로 난다.'], ['가장 오래된 토론은 ‘톱니 왕관이 정말 왕관인가’로, 아직 끝나지 않았다.', '문서 이름을 모르겠다면 아무거나 검색해 보자. 가끔 있다.']],
    '웹크러쉬': ['노래', ['줄 튕기기 연습용 노래의 모음, 또는 그것에 푹 빠진 상태. 말기에는 아무 줄이나 보면 튕기고 싶어진다.'], ['지금 이 문서를 읽고 있다면 이미 늦었다.']],
  };
  const ALIAS = { 인간: '인류', 사람: '인류', 줄: '거미줄', 실: '거미줄', 거미: '거미줄', 사랑: '고백', 짝사랑: '고백', 대답: '고백', 답: '줄 튕기기', 튕기기: '줄 튕기기', 줄튕기기: '줄 튕기기', 연습: '줄 튕기기', 꼬마: '꼬마 거미', 꼬마거미: '꼬마 거미', 물방울: '비', 장마: '비', 빗방울: '비', 솔로: '모솔', 상가: '처마', 거미위키: '거미위키피디아', 위키: '거미위키피디아', 백과: '거미위키피디아', webcrush: '웹크러쉬', pluck: '웹크러쉬', 거미스타그램: '떨리미', 인스타: '떨리미' };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), D = $('#dex'), doc = document.createElement('article'); doc.className = 'wdoc'; doc.hidden = true; $('.wpage', D).after(doc);
  // 머리띠에 검색칸, 제목 옆에 토론·역사
  const f = document.createElement('form'); f.className = 'wfind'; f.innerHTML = '<input type="search" maxlength="20" placeholder="문서 검색" aria-label="문서 검색" autocomplete="off" enterkeyhint="search"><button type="submit">찾기</button>'; $('.wrand', D).before(f);
  const tb = document.createElement('div'); tb.className = 'wtabs'; tb.innerHTML = '<button data-w="talk">토론</button><button data-w="hist">역사</button>'; $('.wtop h2', D).after(tb);
  { const c = $('.wcat', D), r = $('.wnote .red', D); c.innerHTML = c.innerHTML.replace('멸망한 문명', '<button data-w="doc:인류">멸망한 문명</button>').replace('줄에 걸린 물건', '<button data-w="doc:거미줄">줄에 걸린 물건</button>'); r.outerHTML = '<button class="red" data-w="doc:인류(생존)">인류(생존)</button>'; }
  let past = [], cur = '';
  const page = (h, body, url) => { doc.innerHTML = `<h2>${h}</h2>${body}`; $('.wpage', D).hidden = true; doc.hidden = false; $('.wurl span', D).textContent = '/' + url.replace(/ /g, '_'); $('.wscroll', D).scrollTop = 0; };
  const back = '<p class="whome"><button data-w="home">← 인간 유물 백과</button></p>';
  function render(t) {
    const notes = [], m = x => esc(x).replace(/\(\((.+?)\)\)/g, (_, q) => `<sup>[${notes.push(q)}]</sup>`).replace(/~~(.+?)~~/g, '<del>$1</del>').replace(/\[출처 필요\]/g, '<sup>[출처 필요]</sup>').replace(/\[\[(.+?)\]\]/g, (_, q) => `<button data-w="${q === '인간 유물 백과' ? 'home' : 'doc:' + q}">${q}</button>`).replace(/\{\{(.+?)\}\}/g, '<button class="red" data-w="doc:$1">$1</button>');
    if (t === 'hist') return hist(); if (t === 'talk') return talk(); const n = t.slice(4), q = DOC[n];
    if (!q) return page(esc(n), `<p class="wmiss">이 문서는 아직 없다.</p><p>${n === '인류(생존)' ? '지금까지 17번 만들어졌으나 모두 삭제되었다. 마지막 삭제 이유는 ‘빨래였음’이다.' : '아는 것이 있다면 직접 짜 보자. 모르는 것이라면 더 좋다.'}</p>${back}`, n);
    page(n, `<div class="wcat"><b>분류:</b>${q[0]}</div><section class="wsec"><h3>1. 개요</h3>${q[1].map(x => `<p>${m(x)}</p>`).join('')}</section><section class="wsec"><h3>2. 여담</h3><ul>${q[2].map(x => `<li>${m(x)}</li>`).join('')}</ul></section>${notes.length ? `<section class="wsec"><h3>3. 각주</h3><ol class="wfn">${notes.map((x, i) => `<li>[${i + 1}] ${esc(x)}</li>`).join('')}</ol></section>` : ''}${back}`, n); }
  // 편집 기록: 맨 위는 진짜로 내가 마지막으로 유물을 쳐낸 시각
  function hist() { const q = LIFE.d, now = +LIFE.now(), R = RELICS.find(r => r.id === q.last), n = R ? dex.get()[R.id] || 0 : 0;
    const L = [...(q.hit ? [[q.hit, '이름 없는 거미', `‘${R ? R.nm : ''}’ 쳐낸 횟수 ${n}회로 갱신`, 1]] : []), ...[[7.2, '구석이좋아', '띄어쓰기'], [9.1, '톱니왕관학파', '되돌림. 왕관 맞음', 412], [9.3, '처마밑3층', '왕관 아님. 머리에 안 맞음', -412], [9.4, '톱니왕관학파', '되돌림. 그건 님 머리가 큰 것', 412], [9.6, '처마밑3층', '왕관 아님', -412], [20, '다리여덟개', '두 분 다 그만하세요'], [31, '꼬마3호', 'ㅋㅋㅋㅋㅋㅋ', 6], [31.1, '구석이좋아', '꼬마3호의 편집을 되돌림', -6], [52, '모솔여덟다리', '‘고백’ 문서의 실패담 문단 삭제', -1204], [77, '처음잡은줄', '처음 고쳐 봐요. 이렇게 하는 거 맞나요', 2], [101, '낙엽수집가', '잎은 유물이 아니라고요? 왜요?', 88]].map(([h, ...x]) => [(q.hit ? Math.min(q.hit, now) : now) - h * 36e5 - (h * 7919 % 60) * 1e3, ...x])];
    page('역사', `<p class="wsrc">인간 유물 백과 문서의 편집 기록</p><ul class="whist">${L.map(([t, w, s, k = 1]) => `<li><time>${LIFE.stamp(t)}</time> <b>${w}</b> <em class="${k < 0 ? 'dn' : ''}">${k > 0 ? '+' : ''}${k}</em><p>${esc(s)}</p></li>`).join('')}</ul>${back}`, '역사/인간_유물_백과'); }
  const TALK = [['톱니왕관학파', '톱니 왕관은 왕관이 맞습니다. 둘레에 톱니가 있고, 위에 쓰기 좋게 생겼습니다.'], ['처마밑3층', '뒤집으면 접시인데요.'], ['톱니왕관학파', '접시에 왜 톱니가 있습니까.'], ['처마밑3층', '왕관에는 왜 있는데요.'], ['과수원지킴이', '저희 과수원에서만 이백 개 나왔습니다. 왕이 이백 명이었단 말인가요?'], ['톱니왕관학파', '네.'], ['다리여덟개', '제가 써 봤는데 다리 하나에 하나씩 끼면 딱 맞아요.'], ['꼬마3호', '저 이거 타고 놀아요'], ['구석이좋아', '…그럼 탈것으로 바꿀까요?'], ['톱니왕관학파', '왕의 탈것으로 합의 보겠습니다.'], ['처마밑3층', '지금 밤 열 시 넘었습니다.']];
  function talk() { page('토론', `<p class="wsrc">톱니 왕관이 정말 왕관인가 (진행 중)</p><ol class="wtalk">${TALK.map(([w, t], i) => `<li><div><b>#${i + 1}</b> ${w}</div><p>${t}</p></li>`).join('')}</ol>${back}`, '토론/톱니_왕관'); }
  function home() { past = []; cur = ''; doc.hidden = true; $('.wpage', D).hidden = false; $('.wurl span', D).textContent = '/인간_유물_백과'; }
  const go = t => { if (t === 'home') { home(); $('.wscroll', D).scrollTop = 0; return; } if (cur && cur !== t) past.push(cur); cur = t; render(t); };
  function find(s) { const q = s.trim(), k = q.toLowerCase().replace(/\s/g, ''); if (!k) return; const R = RELICS.find(r => [r.nm, r.old].some(x => x.replace(/\s/g, '') === k)) || (k.length > 1 && RELICS.find(r => [r.nm, r.old].some(x => x.replace(/\s/g, '').includes(k))));
    const n = Object.keys(DOC).find(x => x.replace(/\s/g, '') === k) || ALIAS[k]; if (n) return go('doc:' + n); if (R && R.id in dexSeen()) { home(); $('#w-' + R.id).scrollIntoView({ block: 'start' }); return; } go('doc:' + q); }
  f.addEventListener('submit', e => { e.preventDefault(); const i = $('input', f); AU.ensure(); AU.paper(); find(i.value); i.value = ''; i.blur(); }); $('input', f).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') e.target.blur(); });
  D.addEventListener('click', e => { const t = e.target.closest('[data-w]'); if (t) { e.stopPropagation(); if (GO.busy) return; AU.unlock(); AU.paper(); return go(t.dataset.w); }
    const a = e.target.closest('[data-act]'); if (!a || !cur) return; if (a.dataset.act === 'dexback') { e.stopPropagation(); if (past.length) { cur = past.pop(); render(cur); } else home(); AU.paper(); } else if (a.dataset.act === 'wrand') home(); }, true); // 숨은 문서에 있을 때 뒤로 = 앞 문서
  { const g = UI.dexOpen; UI.dexOpen = function () { home(); g.call(this); const q = LIFE.d, s = $$('.wsrc span', $('.wtop', D))[1]; if (q.hit) s.textContent = '최근 수정 시각: ' + LIFE.stamp(q.hit);
    // 유난히 많이 쳐낸 유물에는 목격담이 실림
    const d = dex.get(); for (const r of RELICS) { const n = d[r.id] || 0, u = $(`#w-${r.id} ul`); if (!u || n < 20) continue; const li = document.createElement('li'); li.textContent = n < 60 ? `최근 이 유물을 밤낮으로 쳐내는 거미가 있다는 제보가 들어왔다. 확인된 것만 ${n}회이다.` : n < 150 ? `한 거미가 이 유물을 ${n}회 쳐낸 사실이 확인되었다. 원한이 있는 것 아니냐는 의견이 나왔다.` : `한 거미가 이 유물을 ${n}회 쳐냈다. 이쯤 되면 유물 쪽에서 피해 다닌다는 설이 유력하다.`; u.append(li); } }; }
  return { go, find, home, DOC };
})();
