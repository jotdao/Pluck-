// 릴스의 좋아요·댓글창·공유창. 누른 하트와 내가 쓴 댓글은 이 기기에만 남음(sp-reels). 진짜로 밖에 보내는 것은 없음: 거미 세계 안의 놀이
'use strict';
const SOCIAL = (() => {
  // 레벨마다 다는 댓글 [이름, 글]. 이름이 '떨리미'면 작성자 표시
  const TALK = {
    '1-1': [[['처음잡은줄', '당기고 기다리는 게 제일 어려워요…'], ['떨리미', '빈자리만 보고 있으면 돼요♥']]],
    '1-2': [[['느긋한거미', '두 박이 이렇게 짧았나요'], ['낙엽수집가', '치고 바로 당겨 두니까 진짜 되네']]],
    '1-3': [[['박치탈출', '눈 감고 노래만 들었더니 맞았어요'], ['떨리미', '그거예요 그거!']], [['쿵따요정', '쿵 따 쿵 따 하루 종일 하는 중'], ['처마밑3층', '옆집 시끄러워요']]],
    '2-1': [[['거꾸로매달림', '저는 원래 거꾸로 살아서 쉬웠음'], ['처음잡은줄', '위로 당긴다. 위로. 위로…']]],
    '2-2': [[['힘조절실패', '눈송이를 우주로 보냄'], ['떨리미', '살짝만요 살짝만!']], [['다리여덟개', '열쇠 치고 다리 하나 저려요'], ['힘조절실패', '드디어 제 시대가 왔네요']]],
    '2-3': [[['과수원지킴이', '노랑은 살짝, 빨강은 끝까지. 벽에 적어 둠'], ['박치탈출', '머리로는 아는데 다리가 안 따라 줘요']]],
    '3-1': [[['꽃잎맞는중', '놓자마자 당기기! 세 번 봤더니 됐어요'], ['느긋한거미', '쉬는 시간은 언제 주나요']]],
    '3-2': [[['딱딱중독', '딱 딱 할 때 기분 너무 좋다'], ['떨리미', '두 번째는 힘 빼도 돼요♥']]],
    '4-1': [[['비오면우울', '털고 나니까 기분까지 뽀송해짐'], ['처마밑3층', '제 쪽으로 털지 마세요']]],
    '5-1': [[['튜바듣는거미', '쿵 소리만 따라가니까 안 넘어져요'], ['박치탈출', '네 박 세 박 네 박 세 박 으악']], [['꼬마엄마', '우리 애도 저렇게 받아 주셨어요 ㅠㅠ'], ['꼬마2호', '또 떨어질래!']]],
    '5-2': [[['꼬마엄마', '무거운 거 막아 줘서 고마워요'], ['힘조절실패', '이 영상은 자신 있습니다']], [['다리밑왕거미', '뚝 떨어지는 거 아직도 깜짝 놀람'], ['떨리미', '미리 당겨 두면 안 무서워요!']]],
    '6-1': [[['문틀사는거미', '드디어 세로줄 강의가'], ['거꾸로매달림', '저는 옆으로도 삽니다']]],
    '6-2': [[['문틀사는거미', '오는 쪽 반대로. 이거 하나면 끝'], ['처음잡은줄', '왼쪽이 어느 쪽이죠']]],
    '6-3': [[['딱딱중독', '한 박마다 오니까 심장이 같이 뛰어요'], ['느긋한거미', '저는 여기까지인가 봐요']]],
    '7-1': [[['눈쌓인가지', '진한 것만 보라는 말 듣고 바로 깸'], ['박치탈출', '먼저 보인 거 쳤다가 헛손질함 ㅋㅋ']]],
    '8-1': [[['다리밑왕거미', '네 방향이라니 다리가 여덟 개라 다행'], ['처음잡은줄', '저 이제 처음 아니에요']]],
    '9-1': [[['두귀쫑긋', '낮은 소리만 들으려고 했더니 들려요!'], ['박치탈출', '제 이름 바꿀 때가 된 듯']], [['두귀쫑긋', '위에서 오는 건 조금 더 촘촘해요'], ['떨리미', '귀가 좋으시네요!']], [['낙엽수집가', '만났다가 헤어졌다가… 왜 눈물이'], ['모솔여덟다리', '저는 만난 적도 없는데요']]],
    '9-2': [[['두귀쫑긋', '세지 말고 노래처럼. 진짜 그 말이 맞음'], ['딱딱중독', '3 대 4 이제 콧노래로 불러요']]],
  };
  const ANY = [['모솔여덟다리', '이거 보고 고백하러 갑니다'], ['낙엽수집가', '저장해 두고 매일 봐요'], ['처마밑3층', '밤 열 시 넘으면 연습 금지입니다'], ['줄끊긴날', '어제 줄 끊어졌는데 다시 묶었어요'], ['이슬싫어', '배경 노래 제목 아시는 분?'], ['꼬마3호', '언니 나도 튕길래'], ['다리여덟개', '손이 모자라요. 여덟 개인데'], ['구석이좋아', '구석에서 조용히 따라 하는 중'], ['과수원지킴이', '설명 진짜 쉽다'], ['무늬자랑', '떨리미 님 리본 어디 거예요?']];
  const TO = [['꼬마들', '보냈어요. 꼬마들이 벌써 따라 하고 있어요.'], ['옆집 거미', '보냈어요. 벽 너머에서 톡, 소리가 났어요.'], ['그 애', '…아니야. 아직은.'], ['나에게', '나에게 보냈어요. 이따 또 봐야지.']];
  const SEND = { '그 애': 0 };
  // 내가 쓴 댓글에 달리는 답글: 글 속 낱말을 보고 고름. 맞는 게 없으면 아래 ETC에서
  const RE = [[/죽|그만두|포기|못하겠|못 하겠/, '떨리미', '…괜찮아요? 오늘은 줄 내려놓고 푹 쉬어요. 강의는 어디 안 가요.'], [/어려|힘들|어렵|안 ?되|못 ?해|망했/, '떨리미', '느리게 배속으로 한번 해 봐요! 저도 처음엔 줄에 제 다리 감았어요♥'], [/깼|성공|클리어|됐다|해냈/, '떨리미', '헐 진짜요?! 그 손맛 기억해 둬요♥'], [/리본/, '떨리미', '제가 짰어요! 도안은 비밀♥'], [/제목/, '떨리미', '…제목은 못 본 척해 주세요.'], [/좋아해|사랑|고백|짝사랑|썸/, '모솔여덟다리', '여기 이런 얘기 하는 데 아니에요. 저 울어요.'], [/외로|심심|혼자/, '구석이좋아', '저도 구석에 있어요. 같이 구석 해요.'], [/시끄|조용/, '처마밑3층', '드디어 말이 통하는 분이.'], [/노래|음악|곡|브금/i, '두귀쫑긋', '저도 이 노래만 들려요. 튜바가 특히.'], [/꼬마|아기|애기|귀여/, '꼬마3호', '나 귀엽다는 거지'], [/안녕|하이|ㅎㅇ|반가/, '떨리미', '안녕하세요♥ 줄은 잘 쉬고 있었어요?'], [/고마|감사|ㄳ|ㄱㅅ/, '떨리미', '제가 더 고맙죠! 다음 강의도 꼭 봐요♥'], [/배고|먹|밥|야식/, '과수원지킴이', '감은 안 됩니다.'], [/잠|졸려|새벽|자야/, '처마밑3층', '제발 주무세요.'], [/거미/, '다리여덟개', '네?'], [/사람|인간|인류/, '낙엽수집가', '인류요? 그거 멸망한 거 아니에요?'], [/ㅋㅋ|ㅎㅎ|웃/, '꼬마2호', 'ㅋㅋㅋㅋㅋㅋ 왜 웃어요?'], [/ㅠ|ㅜ|슬프|울/, '꼬마엄마', '아이고, 이리 와요. 줄 한번 안아 줄게요.'], [/\?|뭐|왜|어떻게/, '떨리미', '좋은 질문! 정답은 빈자리에 쏙 들어올 때 놓기예요♥'], [/게임|재밌|재미|최고|좋다|좋아/, '떨리미', '꺄 저장하고 친구한테도 보내 줘요♥']];
  const ETC = [['떨리미', '댓글 고마워요♥ 다 읽고 있어요!'], ['처음잡은줄', '오 저도 똑같이 생각했어요'], ['느긋한거미', '천천히 읽었는데 맞는 말이네요'], ['다리여덟개', '다리 여덟 개 다 들고 찬성'], ['낙엽수집가', '이 댓글 저장했어요']];
  const answer = t => { const r = RE.find(q => q[0].test(t)); return r ? [r[1], r[2]] : ETC[[...t].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % ETC.length]; };
  // 지금 몇 시인지, 이 레벨에서 몇 번 졌는지에 따라 달리는 댓글
  const nowTalk = () => { const h = LIFE.hour(), q = LIFE.d, n = q.fail.id === L.id ? q.fail.n : 0, o = []; if (n > 1) o.push(['줄끊긴날', `저 이거 ${n * 4 + 3}번 만에 됐어요. 진짜로요`]); if (h >= 22 || h < 2) o.push(['처마밑3층', '지금 몇 시인 줄 아세요…?']); else if (h < 5) o.push(['구석이좋아', '이 시간에 깨어 있는 거미 저뿐인 줄']); else if (h < 8) o.push(['느긋한거미', '일어나자마자 이거 봄']); const s = LIFE.season(); o.push(s === 'snow' ? ['이슬싫어', '요즘 줄이 얼어서 소리가 쨍해요'] : s === 'petal' ? ['무늬자랑', '줄에 꽃잎 붙었는데 안 떼는 중'] : s === 'glow' ? ['이슬싫어', '습해서 줄이 늘어져요…'] : ['낙엽수집가', '제 계절입니다']); return o; };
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
    set('.alike', 'heart', base.like + m.like, m.like, '좋아요'); $q('.alike').setAttribute('aria-pressed', !!m.like); set('.acmt', 'comment', base.cmt + m.c.length + Object.keys(m.re || {}).length, 0, '댓글'); set('.ashare', 'share', base.share + m.sent, 0, '공유');
    $q('.allc').textContent = `댓글 ${num(base.cmt + m.c.length + Object.keys(m.re || {}).length)}개 모두 보기`; }
  function like(only) { // only: 두 번 톡톡(이미 눌렀으면 하트만 다시 튀어나옴)
    const m = mine(); if (!only || !m.like) { save({ like: only || !m.like ? 1 : 0 }); counts(); } if (!mine().like) return;
    const a = $q('.alike'); a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); if (AU.ctx) AU.pluck(74, AU.now(), .2, AU.sfx, .6);
  }
  function bigHeart(x, y) { const h = el('i', 'bigheart'); h.innerHTML = icon('heart'); h.style.left = x + 'px'; h.style.top = y + 'px'; $q('.rscr').append(h); setTimeout(() => h.remove(), 700); }

  // ---------- 아래에서 올라오는 창 ----------
  function sheet(title, kind) { const p = $q('.post'), s = $q('.sheet'); p.scrollTop = 0; p.classList.add('sheeton'); s.dataset.kind = kind; s.hidden = false; $q('.shead b').textContent = title; const b = $q('.sbody'); b.textContent = ''; b.scrollTop = 0; $q('.sform').hidden = kind !== 'cmt'; $q('.sclose').innerHTML = icon('close'); return b; }
  function close() { const s = $q('.sheet'); s.hidden = true; $q('.post').classList.remove('sheeton'); $q('.sform input').value = ''; $q('.sform input').blur(); }
  function comments() {
    const m = mine(), b = sheet(`댓글 ${num(base.cmt + m.c.length + Object.keys(m.re || {}).length)}개`, 'cmt'), r = rnd('talk' + id), pool = [...ANY]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const list = [...m.c.map(t => ['나', t]).reverse(), ...(base.me ? [['나', base.me]] : []), ...((TALK[L.id] || [])[k] || []), ...nowTalk(), ...pool.slice(0, 5)];
    list.forEach(([who, t], i) => {
      const key = who + t, row = el('div', 'crow' + (who === '나' ? ' me' : '')), av = el('span', 'cav'), tx = el('div', 'ctx'), hd = el('div', 'chd'), n = who === '나' ? 0 : Math.floor(rnd(key)() ** 2 * 900) + 3, h = el('button', 'clike');
      if (who === '나') { const g = el('img'); g.src = 'art/D7_stand.webp'; g.alt = ''; av.append(g); } else if (who === '떨리미') { av.className = 'av'; av.innerHTML = '<i></i><i></i><b></b>'; } else { const c = ['#4a4251', '#6a616d', '#827882', '#3c3544'][Math.floor(rnd(who)() * 4)]; av.style.background = c; av.innerHTML = '<i></i><i></i>'; }
      hd.append(el('b', '', who)); if (who === '떨리미') hd.append(el('em', '', '작성자')); hd.append(el('small', '', who === '나' || i < 4 ? '방금' : `${2 + i}분`)); tx.append(hd, el('p', '', t));
      const draw = () => { const on = mine().cl.includes(key); h.innerHTML = icon('heart'); if (n + on) h.append(el('b', '', num(n + on))); h.classList.toggle('on', on); h.setAttribute('aria-label', '댓글 좋아요'); h.setAttribute('aria-pressed', on); };
      h.addEventListener('click', () => { const c = mine().cl; save({ cl: c.includes(key) ? c.filter(q => q !== key) : [...c, key] }); draw(); }); draw(); row.append(av, tx, h); b.append(row); if (who === '나' && i < m.c.length) { const a = m.re && m.re[t]; if (a) b.append(reply(a)); else if (wait === t) b.append(reply(null, wait)); } });
  }
  // 답글: 잠깐 '쓰는 중'이 떴다가 달림
  let wait = '';
  function reply(a, t) { const w = a ? a[0] : answer(t)[0], r = el('div', 'crow re'), tx = el('div', 'ctx'), hd = el('div', 'chd'); hd.append(el('b', '', w)); if (w === '떨리미') hd.append(el('em', '', '작성자')); tx.append(hd, a ? el('p', '', a[1]) : el('p', 'typing', '쓰는 중…')); r.append(typeof EX === 'undefined' ? el('span', 'cav') : EX.face(w), tx); return r; }
  function answerTo(t) { const key = id; wait = t; setTimeout(() => { const all0 = all(), m = { c: [], ...all0[key] }; if (!m.c.includes(t)) return; m.re = Object.fromEntries(Object.entries({ ...(m.re || {}), [t]: answer(t) }).filter(([k]) => m.c.includes(k))); all0[key] = m; try { localStorage.setItem('sp-reels', JSON.stringify(all0)); } catch (e) {} if (wait === t) wait = ''; if (id === key && !$q('.sheet').hidden && $q('.sheet').dataset.kind === 'cmt') { const y = $q('.sbody').scrollTop; counts(); comments(); $q('.sbody').scrollTop = y; if (AU.ctx) AU.pluck(81, AU.now(), .14, AU.sfx, .5); } }, 1500 + Math.min(1500, t.length * 60)); }
  function write() { const i = $q('.sform input'), t = i.value.trim(); if (!t) return; save({ c: [...mine().c, t].slice(-20) }); i.value = ''; answerTo(t); counts(); comments(); if (AU.ctx) AU.pluck(69, AU.now(), .2, AU.sfx, .5); }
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
