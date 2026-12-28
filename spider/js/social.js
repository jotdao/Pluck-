// 릴스의 좋아요·댓글창·공유창. 누른 하트와 내가 쓴 댓글은 이 기기에만 남음(sp-reels). 진짜로 밖에 보내는 것은 없음: 거미 세계 안의 놀이
'use strict';
const SOCIAL = (() => {
  // 레벨마다 다는 댓글 [이름, 글]. 이름이 '떨리미'면 작성자 표시
  const TALK = {
    '1-1': [[['처음잡은줄', '당기고 기다리는 게 제일 어려워요…'], ['떨리미', '빈자리만 보고 있으면 돼요♥']]],
    '1-2': [[['느긋한거미', '두 박이 이렇게 짧았나요'], ['낙엽수집가', '치고 바로 당겨 두니까 진짜 되네']]],
    '1-3': [[['박치탈출', '눈 감고 노래만 들었더니 맞았어요'], ['떨리미', '그거예요 그거!']]],
    '1-4': [[['쿵따요정', '쿵 따 쿵 따 하루 종일 하는 중'], ['처마밑3층', '옆집 시끄러워요']]],
    '2-1': [[['거꾸로매달림', '저는 원래 거꾸로 살아서 쉬웠음'], ['처음잡은줄', '위로 당긴다. 위로. 위로…']]],
    '2-2': [[['힘조절실패', '눈송이를 우주로 보냄'], ['떨리미', '살짝만요 살짝만!']], [['다리여덟개', '열쇠 치고 다리 하나 저려요'], ['힘조절실패', '드디어 제 시대가 왔네요']]],
    '2-3': [[['과수원지킴이', '노랑은 살짝, 빨강은 끝까지. 벽에 적어 둠'], ['박치탈출', '머리로는 아는데 다리가 안 따라 줘요']]],
    '3-1': [[['꽃잎맞는중', '놓자마자 당기기! 세 번 봤더니 됐어요'], ['느긋한거미', '쉬는 시간은 언제 주나요']]],
    '3-2': [[['딱딱중독', '딱 딱 할 때 기분 너무 좋다'], ['떨리미', '두 번째는 힘 빼도 돼요♥']]],
    '4-1': [[['비오면우울', '털고 나니까 기분까지 뽀송해짐'], ['처마밑3층', '제 쪽으로 털지 마세요']]],
    '5-1': [[['튜바듣는거미', '쿵 소리만 따라가니까 안 넘어져요'], ['박치탈출', '네 박 세 박 네 박 세 박 으악']], [['꼬마엄마', '우리 애도 저렇게 받아 주셨어요 ㅠㅠ'], ['꼬마2호', '또 떨어질래!']]],
    '5-2': [[['꼬마엄마', '무거운 거 막아 줘서 고마워요'], ['힘조절실패', '이 영상은 자신 있습니다']]],
    '5-3': [[['다리밑왕거미', '뚝 떨어지는 거 아직도 깜짝 놀람'], ['떨리미', '미리 당겨 두면 안 무서워요!']]],
    '6-1': [[['문틀사는거미', '드디어 세로줄 강의가'], ['거꾸로매달림', '저는 옆으로도 삽니다']]],
    '6-2': [[['문틀사는거미', '오는 쪽 반대로. 이거 하나면 끝'], ['처음잡은줄', '왼쪽이 어느 쪽이죠']]],
    '6-4': [[['딱딱중독', '한 박마다 오니까 심장이 같이 뛰어요'], ['느긋한거미', '저는 여기까지인가 봐요']]],
    '7-1': [[['눈쌓인가지', '진한 것만 보라는 말 듣고 바로 깸'], ['박치탈출', '빨라졌는데 하는 건 똑같네?']]],
    '7-3': [[['딱딱중독', '완강했습니다 선생님'], ['떨리미', '자랑스러워요♥♥']]],
    '8-1': [[['다리밑왕거미', '네 방향이라니 다리가 여덟 개라 다행'], ['처음잡은줄', '저 이제 처음 아니에요']]],
    '9-1': [[['두귀쫑긋', '낮은 소리만 들으려고 했더니 들려요!'], ['박치탈출', '제 이름 바꿀 때가 된 듯']], [['두귀쫑긋', '위에서 오는 건 조금 더 촘촘해요'], ['떨리미', '귀가 좋으시네요!']], [['낙엽수집가', '만났다가 헤어졌다가… 왜 눈물이'], ['모솔여덟다리', '저는 만난 적도 없는데요']]],
    '9-2': [[['두귀쫑긋', '세지 말고 노래처럼. 진짜 그 말이 맞음'], ['딱딱중독', '3 대 4 이제 콧노래로 불러요']]],
  };
  const ANY = [['모솔여덟다리', '이거 보고 고백하러 갑니다'], ['낙엽수집가', '저장해 두고 매일 봐요'], ['처마밑3층', '밤 열 시 넘으면 연습 금지입니다'], ['줄끊긴날', '어제 줄 끊어졌는데 다시 묶었어요'], ['이슬싫어', '배경 노래 제목 아시는 분?'], ['꼬마3호', '언니 나도 튕길래'], ['다리여덟개', '손이 모자라요. 여덟 개인데'], ['구석이좋아', '구석에서 조용히 따라 하는 중'], ['과수원지킴이', '설명 진짜 쉽다'], ['무늬자랑', '떨리미 님 리본 어디 거예요?']];
  const TO = [['꼬마들', '보냈어요. 꼬마들이 벌써 따라 하고 있어요.'], ['옆집 거미', '보냈어요. 벽 너머에서 톡, 소리가 났어요.'], ['그 애', '…아니야. 아직은.'], ['나에게', '나에게 보냈어요. 이따 또 봐야지.']];
  const SEND = { '그 애': 0 };
  const $q = s => document.querySelector('#tip ' + s), num = n => n >= 10000 ? (n / 10000).toFixed(1) + '만' : n.toLocaleString('ko-KR');
  let id = '', k = 0, L = null, base = {}, timer = 0;
  const all = () => { try { return JSON.parse(localStorage.getItem('sp-reels')) || {}; } catch (e) { return {}; } }, mine = () => ({ like: 0, c: [], cl: [], sent: 0, ...all()[id] });
  const save = o => { const d = all(); d[id] = { ...mine(), ...o }; try { localStorage.setItem('sp-reels', JSON.stringify(d)); } catch (e) {} };
  const rnd = s => rng([...s].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7)); // 이름마다 늘 같은 숫자
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

  function open(level, i, tp) {
    L = level; k = i; id = L.id + '-' + k; const r = rnd('reel' + id); base = { like: 12000 + Math.floor(r() * 80000), cmt: 300 + Math.floor(r() * 2600), share: 200 + Math.floor(r() * 3000), me: tp.me || '' }; close(); counts();
  }
  function counts() {
    const m = mine(); const set = (s, ic, n, on, label) => { const b = $q(s); b.innerHTML = icon(ic); b.append(el('b', '', num(n))); b.classList.toggle('on', !!on); b.setAttribute('aria-label', `${label} ${num(n)}`); };
    set('.alike', 'heart', base.like + m.like, m.like, '좋아요'); $q('.alike').setAttribute('aria-pressed', !!m.like); set('.acmt', 'comment', base.cmt + m.c.length, 0, '댓글'); set('.ashare', 'share', base.share + m.sent, 0, '공유');
    $q('.allc').textContent = `댓글 ${num(base.cmt + m.c.length)}개 모두 보기`; }
  function like(only) { // only: 두 번 톡톡(이미 눌렀으면 하트만 다시 튀어나옴)
    const m = mine(); if (!only || !m.like) { save({ like: only || !m.like ? 1 : 0 }); counts(); } if (!mine().like) return;
    const a = $q('.alike'); a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); if (AU.ctx) AU.pluck(74, AU.now(), .2, AU.sfx, .6);
  }
  function bigHeart(x, y) { const h = el('i', 'bigheart'); h.innerHTML = icon('heart'); h.style.left = x + 'px'; h.style.top = y + 'px'; $q('.rscr').append(h); setTimeout(() => h.remove(), 700); }

  // ---------- 아래에서 올라오는 창 ----------
  function sheet(title, kind) { const p = $q('.post'), s = $q('.sheet'); p.scrollTop = 0; p.classList.add('sheeton'); s.dataset.kind = kind; s.hidden = false; $q('.shead b').textContent = title; const b = $q('.sbody'); b.textContent = ''; b.scrollTop = 0; $q('.sform').hidden = kind !== 'cmt'; $q('.sclose').innerHTML = icon('close'); return b; }
  function close() { const s = $q('.sheet'); s.hidden = true; $q('.post').classList.remove('sheeton'); $q('.sform input').value = ''; $q('.sform input').blur(); }
  function comments() {
    const m = mine(), b = sheet(`댓글 ${num(base.cmt + m.c.length)}개`, 'cmt'), r = rnd('talk' + id), pool = [...ANY]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const list = [...m.c.map(t => ['나', t]).reverse(), ...(base.me ? [['나', base.me]] : []), ...((TALK[L.id] || [])[k] || []), ...pool.slice(0, 5)];
    list.forEach(([who, t], i) => {
      const key = who + t, row = el('div', 'crow' + (who === '나' ? ' me' : '')), av = el('span', 'cav'), tx = el('div', 'ctx'), hd = el('div', 'chd'), n = who === '나' ? 0 : Math.floor(rnd(key)() ** 2 * 900) + 3, h = el('button', 'clike');
      if (who === '나') { const g = el('img'); g.src = 'art/D7_stand.webp'; g.alt = ''; av.append(g); } else if (who === '떨리미') { av.className = 'av'; av.innerHTML = '<i></i><i></i><b></b>'; } else { const c = ['#4a4251', '#6a616d', '#827882', '#3c3544'][Math.floor(rnd(who)() * 4)]; av.style.background = c; av.innerHTML = '<i></i><i></i>'; }
      hd.append(el('b', '', who)); if (who === '떨리미') hd.append(el('em', '', '작성자')); hd.append(el('small', '', who === '나' || i < 4 ? '방금' : `${2 + i}분`)); tx.append(hd, el('p', '', t));
      const draw = () => { const on = mine().cl.includes(key); h.innerHTML = icon('heart'); if (n + on) h.append(el('b', '', num(n + on))); h.classList.toggle('on', on); h.setAttribute('aria-label', '댓글 좋아요'); h.setAttribute('aria-pressed', on); };
      h.addEventListener('click', () => { const c = mine().cl; save({ cl: c.includes(key) ? c.filter(q => q !== key) : [...c, key] }); draw(); }); draw(); row.append(av, tx, h); b.append(row); });
  }
  function write() { const i = $q('.sform input'), t = i.value.trim(); if (!t) return; save({ c: [...mine().c, t].slice(-20) }); i.value = ''; counts(); comments(); if (AU.ctx) AU.pluck(69, AU.now(), .2, AU.sfx, .5); }
  function share() {
    const b = sheet('어디로 보낼까요?', 'share'), g = el('div', 'sgrid');
    TO.forEach(([who, say]) => { const c = el('button', 'sto'), p = el('span', 'sface'), im = el('img'); im.src = `art/${who === '꼬마들' ? 'D3_baby1' : who === '나에게' ? 'D7_stand' : who === '옆집 거미' ? 'D7_wave' : 'D7_hang'}.webp`; im.alt = ''; p.append(im); c.append(p, el('b', '', who));
      c.addEventListener('click', () => { if (!(who in SEND)) { save({ sent: mine().sent + (c.classList.contains('on') ? 0 : 1) }); c.classList.add('on'); counts(); if (AU.ctx) AU.pluck(76, AU.now(), .2, AU.sfx, .6); } $q('.ssay').textContent = say; }); g.append(c); });
    b.append(g, el('p', 'ssay', '')); }

  // 영상을 두 번 톡톡 = 좋아요
  let tapT = 0; $q('.rscr').addEventListener('pointerdown', e => { const n = performance.now(); if (n - tapT < 330) { const r = $q('.rscr').getBoundingClientRect(); bigHeart(e.clientX - r.left, e.clientY - r.top); like(true); tapT = 0; } else tapT = n; });
  $q('.sform').addEventListener('submit', e => { e.preventDefault(); write(); });
  $q('.sform input').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); // 글을 쓰는 동안 스페이스·엔터가 게임을 이어 버리지 않게
  return { open, like, comments, share, close, get up() { return !$q('.sheet').hidden; }, TALK };
})();
