// 화면 흐름: 타이틀 → (처음이면) 도입 9컷 → 1강 → 1-1. 그 뒤로는 연습 일기장에서 고르기
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get best() { try { return JSON.parse(localStorage.getItem('sp-best') || '{}'); } catch (e) { return {}; } },
  setBest(id, acc) { const b = this.best; if (!(id in b) || acc > b[id]) { b[id] = acc; localStorage.setItem('sp-best', JSON.stringify(b)); return true; } return false; },
  flag(k, v) { if (v === undefined) return localStorage.getItem('sp-' + k) === '1'; localStorage.setItem('sp-' + k, v ? '1' : '0'); },
};
function grade(a) { return a >= 100 ? 'P' : a >= 95 ? 'S' : a >= 90 ? 'A' : a >= 80 ? 'B' : a >= 65 ? 'C' : 'D'; }
function cleared(L) { const b = store.best[L.id]; if (b === undefined) return false; return L.st <= 2 ? true : b >= 65; }
function isOpen(L) { return store.flag('all') || L.idx === 0 || cleared(LEVELS[L.idx - 1]) || store.best[L.id] !== undefined; }

// 찢은 종이 가장자리 만들기
function tear(el, seed = Math.random() * 1000) {
  const r = rng(Math.floor(seed * 9973)), j = () => (r() * 3.4).toFixed(1) + 'px', pts = [], n = 7;
  for (let i = 0; i <= n; i++) pts.push(`calc(${(i / n * 100).toFixed(1)}% + 0px) ${j()}`);
  for (let i = 1; i <= 3; i++) pts.push(`calc(100% - ${j()}) ${(i / 4 * 100).toFixed(1)}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n * 100).toFixed(1)}% calc(100% - ${j()})`);
  for (let i = 3; i >= 1; i--) pts.push(`${j()} ${(i / 4 * 100).toFixed(1)}%`);
  el.style.clipPath = `polygon(${pts.join(',')})`;
}
function paperBtn(b) {
  if (!b.firstElementChild || b.firstElementChild.tagName !== 'SPAN') { const s = document.createElement('span'); s.innerHTML = b.innerHTML; b.textContent = ''; b.appendChild(s); }
  tear(b.firstElementChild);
  b.style.rotate = ((Math.random() - .5) * 2.4).toFixed(2) + 'deg';
}
function paperAll(root = document) { $$('.pb', root).forEach(paperBtn); $$('.paper', root).forEach(p => { p.style.borderRadius = '3px 10px 4px 11px / 11px 4px 9px 3px'; }); }

function show(id) { $$('.scr').forEach(s => s.classList.toggle('on', s.id === id)); }
function setAcc(c) { document.documentElement.style.setProperty('--acc', c); }

const UI = {
  sel: null, stage: 1,
  // ---------- 타이틀 ----------
  title() { show('title'); setAcc('#d98a3d'); G.on = false; SONG.stop(); },

  // ---------- 도입부 9컷 ----------
  CUTS: [
    { bg: 'A3_shops', a: '사람들이 떠나고, 도시는 조용해졌다.', b: '그 고요 속에서 우리는, 떨림으로 말하는 법을 배웠다.' },
    { bg: 'C2_eaves', a: '안부도, 다툼도, 차마 입으로 못 할 마음도.', b: '이 도시에서는 모두 줄을 타고 건너간다.' },
    { bg: 'C2b_slack', a: '그해 가을, 나는 한 사람의 줄에 내 마음을 실어 보냈다.', b: '조금 서두른, 어설픈 박자로.' },
    { bg: 'C2b_slack', a: '대답은 오지 않았다.', b: '그 줄은 그저, 다른 박자에 맞춰 흔들리고 있었다.', dark: true },
    { bg: 'C3_room', a: '그날 이후로 나는 문을 닫았다. 바깥의 어떤 떨림도 들어오지 않도록.', b: '계절이 두 번, 돌아왔다 갔다.' },
    { bg: 'C4b_doorcrack', a: '문틈 너머로 오늘도 줄들이 둘씩 짝을 지어 운다. 옆집도, 그 옆집도, 작년에 알을 깬 꼬맹이들까지.', b: '…이대로 가다간, 내 줄은 한 번도 함께 울어 보지 못하고 끝나겠지.' },
    { bg: 'C5_broadcast', a: '(방송) "줄 하나로 마음 훔치는 박자! 오늘은 1강이에요~ 자, 어깨 힘 빼시고요."', b: '…볼 생각은 없었는데. 손이 먼저 따라 하고 있었다.' },
    { bg: 'C4_thread', a: '', b: '', pluck: true },
    { diary: true },
  ],
  intro(after) {
    show('intro'); this.ci = -1; this.after = after; this.cutNext();
  },
  cutNext() {
    const sec = $('#intro'), cut = $('.cut', sec), cap = $('.cap', sec);
    this.ci++;
    if (this.ci >= this.CUTS.length) { store.flag('intro', 1); return this.after ? this.after() : this.diary(); }
    const c = this.CUTS[this.ci];
    $('.diarycut', sec)?.remove();
    if (c.diary) {
      cap.style.display = 'none';
      const d = document.createElement('div'); d.className = 'diarycut'; d.innerHTML = '<div class="pg">다시, 1일째.<small>(방송 1강 따라 하기)</small></div>';
      sec.insertBefore(d, $('.skip', sec)); AU.paper(); return;
    }
    cut.classList.add('fade');
    setTimeout(() => {
      cut.style.backgroundImage = `url(art/${c.bg}.webp)`;
      cut.style.filter = c.dark ? 'saturate(.55) brightness(.8)' : '';
      cut.classList.remove('fade');
    }, this.ci ? 350 : 0);
    const [l1, l2] = $$('p', cap);
    l1.classList.remove('on'); l2.classList.remove('on');
    if (c.pluck) { cap.style.display = ''; l1.textContent = ''; l2.textContent = ''; $('.tapnext', cap).textContent = '화면을 눌러 줄을 튕겨 보세요'; this.waitPluck = true; return; }
    cap.style.display = ''; $('.tapnext', cap).textContent = '눌러서 넘기기';
    l1.textContent = c.a; l2.textContent = c.b;
    setTimeout(() => l1.classList.add('on'), 500); setTimeout(() => l2.classList.add('on'), 1700);
    this.lock = performance.now() + 900;
  },
  cutTap() {
    if (performance.now() < (this.lock || 0)) return;
    if (this.waitPluck) {
      this.waitPluck = false; AU.ensure(); AU.pluck(62, AU.now(), 0.6, AU.sfx, 0.5); AU.pluck(74, AU.now() + 0.02, 0.25, AU.sfx, 0.6);
      const sec = $('#intro'); sec.classList.remove('shake'); void sec.offsetWidth; sec.classList.add('shake');
      const dust = $('.dust', sec); dust.innerHTML = '';
      for (let i = 0; i < 26; i++) { const d = document.createElement('i'); d.style.left = (35 + Math.random() * 30) + '%'; d.style.top = (40 + Math.random() * 20) + '%'; d.style.setProperty('--dx', (Math.random() - .5) * 220 + 'px'); d.style.setProperty('--dy', -(Math.random() * 160 + 20) + 'px'); dust.appendChild(d); }
      const [l1, l2] = $$('#intro .cap p'); l1.textContent = '(톡.)'; l2.textContent = '…아직, 울린다.';
      $('#intro .tapnext').textContent = '눌러서 넘기기';
      setTimeout(() => l1.classList.add('on'), 300); setTimeout(() => l2.classList.add('on'), 1200);
      this.lock = performance.now() + 1300; return;
    }
    if (this.CUTS[this.ci]?.diary) { this.ci = this.CUTS.length - 1; }
    AU.paper(); this.cutNext();
  },

  // ---------- 떨림 방송 강의 ----------
  LESSONS: {
    1: { t: '1강: 당기기', lines: [
      ['안녕 떨림러들~! <b>줄 하나로 마음 훔치는 박자</b>, 1강 시작할게요!', ''],
      ['줄을 잡고 <b>반대쪽으로 쭉</b> 당겼다 놓아 보세요. <b>아래로 당기면 위로</b> 튕겨요!', '…반대쪽으로.'],
      ['잎 사이에 <b>빈틈</b>이 있죠? 거기로 쏙 지나가는 거예요.', ''],
      ['잎이 <b>점선</b>에 닿을 때 놓으면 딱이에요~ 노래 박자 들리시죠?', '…어깨 힘, 빼고.'] ] },
    2: { t: '2강: 힘 조절', lines: [
      ['2강! 오늘은 <b>힘 조절</b>이에요. 무조건 세게 튕기면? 부담스러워요~', '…맞는 말이라 아프다.'],
      ['<b>작고 밝은 것</b>이 오면 <b>살살</b>, <b>크고 빨간 것</b>이 오면 <b>끝까지 힘껏</b>!', ''],
      ['당기는 동안 옆에 <b>살살 / 힘껏</b> 막대가 보일 거예요. 처음엔 그거 보면서 해요~', '…살살, 힘껏.'] ] },
    3: { t: '3강: 때로는 가만히', lines: [
      ['3강! 진짜 고수는 <b>기다릴 줄</b> 알아요.', ''],
      ['<b>하얀 솜털</b>이 오면? <b>아무것도 안 하기!</b> 가만히 있으면 알아서 지나가요.', '…가만히는 자신 있다. 2년 했으니까.'],
      ['아, 그리고 <b>크고 넓적한 잎 한 장</b>은 위든 아래든 <b>아무 쪽</b>으로나 튕기면 OK~', ''] ] },
    4: { t: '4강: 빗방울 털기', lines: [
      ['4강! 비 오는 날 줄이 무거워지면 박자가 죽어요.', ''],
      ['물방울이 줄에 떨어지면 <b>잡은 채로 위아래로 흔들흔들!</b>', '…흔들흔들.'],
      ['그리고 파란 <b>동그라미가 닫힐 때 놓기</b>. 그럼 물방울이 툭 날아가요~', ''] ] },
    4.5: { t: '4강 보충: 낙숫물', lines: [
      ['처마에서 <b>톡톡</b> 떨어지는 낙숫물은 흔들 필요 없어요.', ''],
      ['박자마다 <b>살살</b>, 톡톡 털어 주기만 하면 돼요. 방향은 아무 쪽이나!', '…톡, 톡.'] ] },
    5: { t: '5강: 아기들 지키기', lines: [
      ['마지막 5강! 줄 옆에 <b>아기 거미</b>들이 놀러 왔어요~', '…어, 귀엽다.'],
      ['근데 옛날 물건들이 아기들 쪽으로 <b>날아와요</b>! 그쪽으로 튕겨서 <b>쳐내 주세요</b>.', ''],
      ['<b>노란 고리</b>는 살살, <b>빨간 고리</b>는 힘껏. 고리가 작아질 때 놓아요!', '…지켜 줄게.'] ] },
  },
  lesson(no, then) {
    const Ls = this.LESSONS[no]; if (!Ls) return then();
    show('lesson'); this.lsn = { no, i: -1, then };
    $('#lesson .lno').textContent = Ls.t; this.lessonNext();
  },
  lessonNext() {
    const Ls = this.LESSONS[this.lsn.no]; this.lsn.i++;
    if (this.lsn.i >= Ls.lines.length) { store.flag('lesson-' + this.lsn.no, 1); return this.lsn.then(); }
    const [a, b] = Ls.lines[this.lsn.i];
    $('#lesson .say').innerHTML = a; $('#lesson .me span').textContent = b;
    $('#lesson .me').style.visibility = b ? 'visible' : 'hidden';
    $('[data-act=lnext] span').textContent = this.lsn.i === Ls.lines.length - 1 ? '따라 해 보기' : '다음';
    AU.tick();
  },

  // ---------- 연습 일기장 ----------
  diary(stage) {
    show('diary'); G.on = false; SONG.stop();
    const b = store.best;
    if (!stage) { // 가장 최근에 열린 단계
      const open = LEVELS.filter(isOpen); stage = (this.sel ? this.sel.st : (open[open.length - 1] || LEVELS[0]).st);
    }
    this.stage = stage;
    const S = STAGES[stage - 1]; setAcc(S.color);
    $('.tabs').innerHTML = STAGES.map(s => { const open = isOpen(LEVELS.find(l => l.st === s.n)); return `<button class="tab ${s.n === stage ? 'on' : ''} ${open ? '' : 'lock'}" style="--c:${s.color}" data-st="${s.n}">${s.n}장</button>`; }).join('');
    $('.sttl').textContent = `${S.n}장 · ${S.name}`; $('.splace').textContent = `${S.season}, ${S.place}`;
    const Ls = LEVELS.filter(l => l.st === stage);
    $('.cells').innerHTML = Ls.map(L => {
      const open = isOpen(L), bb = b[L.id];
      return `<button class="cell ${open ? '' : 'lock'}" data-lv="${L.id}"><span class="no">${L.id}${L.boss ? ' · 보스' : ''}</span><span class="nm">${open ? L.name : '……'}</span>${bb !== undefined ? `<span class="stamp">${grade(bb)}</span>` : ''}</button>`;
    }).join('');
    const last = Ls[Ls.length - 1];
    $('.sdiary').textContent = cleared(last) ? '“' + S.diary + '”' : '';
    let pick = this.sel && this.sel.st === stage ? this.sel : (Ls.filter(isOpen).find(L => b[L.id] === undefined) || Ls.filter(isOpen).pop() || Ls[0]);
    this.pick(pick);
  },
  pick(L) {
    this.sel = L;
    $$('.cell').forEach(c => c.classList.toggle('sel', c.dataset.lv === L.id));
    const open = isOpen(L), bb = store.best[L.id], S = L.stage;
    const prev = LEVELS[L.idx - 1];
    $('.info').innerHTML = open ? `
      <div class="lid">${L.id} · ${S.season}</div><h3>${L.name}</h3>
      <div class="what">${L.what}</div>
      <div class="meta">빠르기 ${L.bpm} · 약 ${L.sec}초${L.st >= 3 ? ' · 체력 있음' : ' · 게임 오버 없음'}</div>
      <div class="best">${bb !== undefined ? `<span class="stamp big">${grade(bb)}</span> 최고 ${bb}%` : '아직 안 해 봤어요'}</div>
      <div class="ibtns">
        ${L.lesson ? '<button class="pb small" data-act="relesson">강의 다시 보기</button>' : ''}
        <button class="pb small" data-act="practice">연습 0.75배</button>
        <button class="pb main" data-act="start">시작</button>
      </div>` : `<div class="lid">${L.id}</div><h3>아직 잠겨 있어요</h3><div class="what">${prev ? `${prev.id} ‘${prev.name}’을 ${prev.st <= 2 ? '끝까지 하면' : 'C 이상 받으면'} 열려요.` : ''}</div>`;
    paperAll($('.info'));
  },
  begin(L, opt = {}) {
    const go = () => { show(null); preload([L.stage.bg, L.stage.anchor, ...Object.values(L.stage.leaf), 'D7_stand', 'D7_swing', 'D7_curl', 'D3_baby1', 'D3_baby3']).then(() => startLevel(L, opt)); };
    if (L.lesson && !store.flag('lesson-' + L.lesson) && !opt.noLesson) this.lesson(L.lesson, go); else go();
  },

  // ---------- 게임 중 ----------
  hud(on) { $('#hud').classList.toggle('on', on); if (on) { $('#hud .hp').classList.toggle('on', G.st.n >= 3 && !G.practice); paperAll($('#hud')); } },
  hudUpdate() {
    $('#hud .combo').innerHTML = G.combo >= 3 ? `${G.combo}<small>연속</small>` : '';
    const n = G.perf + G.good + G.miss;
    $('#hud .acc').textContent = n ? (Math.round((G.perf + G.good * .7) / n * 1000) / 10) + '%' : '';
    $('#hud .hp i').style.width = `calc(${Math.max(0, G.hp)}% - 4px)`;
  },
  progress(f) { $('#hud .prog i').style.width = f * 100 + '%'; $('#hud .prog b').style.left = f * 100 + '%'; },
  pause() {
    if (!G.on || G.ended || G.paused) return;
    G.pb = beatNow(); G.paused = true; AU.ctx && AU.ctx.suspend(); show('pause'); paperAll($('#pause'));
  },
  resume() {
    show(null); let n = 3; const c = $('#count'); c.classList.add('on'); c.textContent = n;
    const t = setInterval(() => { n--; if (n > 0) { c.textContent = n; return; } clearInterval(t); c.classList.remove('on'); AU.ctx.resume().then(() => { G.paused = false; }); }, 450);
  },
  quit() { G.on = false; G.ended = true; SONG.stop(); AU.ctx && AU.ctx.state === 'suspended' && AU.ctx.resume(); this.hud(false); },

  // ---------- 결과 ----------
  result(r) {
    const { L } = r, gr = grade(r.acc);
    let newBest = false, stageDone = false;
    if (!r.fail && !r.practice) {
      const last = LEVELS.filter(x => x.st === L.st).pop(), wasCleared = cleared(last);
      newBest = store.setBest(L.id, r.acc);
      stageDone = last.id === L.id && !wasCleared && cleared(L);
    }
    const next = LEVELS[L.idx + 1], canNext = next && isOpen(next) && !r.fail;
    const items = [...new Set(r.rescued)];
    $('#result .card').innerHTML = `
      <div class="res-name">${L.id} · ${L.name}${r.practice ? ' · 연습' : ''}</div>
      ${r.fail ? '<h2>오늘은 여기까지…</h2>' : ''}
      <div class="res-top"><div class="res-acc">${r.acc}<small>%</small></div>${r.fail || r.practice ? '' : `<span class="stamp big">${gr}</span>`}</div>
      ${newBest && !r.fail ? '<div class="res-new">새 기록!</div>' : ''}
      <div class="res-row"><span>완벽 <b>${r.perf}</b></span><span>좋아 <b>${r.good}</b></span><span>놓침 <b>${r.miss}</b></span><span>최고 연속 <b>${r.maxCombo}</b></span></div>
      ${items.length ? `<div class="res-name">쳐내서 주운 것</div><div class="res-items">${items.map(i => `<img src="art/${i}.webp" alt="">`).join('')}</div>` : ''}
      ${stageDone ? `<div class="res-diary">연습 일기: “${L.stage.diary}”</div>` : ''}
      ${!r.fail && L.st >= 3 && r.acc < 65 && !r.practice ? '<div class="res-name">C(65%) 이상이면 다음 날이 열려요.</div>' : ''}
      <div class="res-btns">
        <button class="pb" data-act="retry">다시</button>
        ${r.fail ? '<button class="pb" data-act="practice">0.75배로 연습</button>' : ''}
        <button class="pb" data-act="diary">일기장</button>
        ${canNext ? '<button class="pb main" data-act="next">다음 ▶</button>' : ''}
      </div>`;
    show('result'); paperAll($('#result')); this.last = r;
  },

  // ---------- 설정 ----------
  settings() {
    show('settings'); paperAll($('#settings'));
    $('#s-vol').value = AU.vol; $('#s-sync').value = localStorage.getItem('sp-sync') || 0; $('#s-syncv').textContent = $('#s-sync').value + 'ms';
    $('#s-meter').checked = localStorage.getItem('sp-meter') === '1'; $('#s-all').checked = store.flag('all');
  },
};

// ---------- 버튼 연결 ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-lv],[data-st]'); if (!t) return;
  AU.unlock();
  if (t.classList.contains('pb')) { t.classList.add('hit'); setTimeout(() => t.classList.remove('hit'), 140); AU.pluck(t.classList.contains('main') ? 69 : 62, AU.now(), 0.25, AU.sfx, 0.5); }
  if (t.dataset.st) { const s = +t.dataset.st; UI.sel = null; UI.diary(s); return; }
  if (t.dataset.lv) { const L = LEVELS.find(l => l.id === t.dataset.lv); UI.pick(L); AU.paper(); return; }
  const a = t.dataset.act, L = UI.sel;
  ({
    play: () => store.flag('intro') ? UI.diary() : UI.intro(() => UI.lesson(1, () => { UI.sel = LEVELS[0]; UI.begin(LEVELS[0], { noLesson: true }); })),
    story: () => UI.intro(() => UI.title()),
    settings: () => UI.settings(),
    skip: () => { store.flag('intro', 1); UI.after ? UI.after() : UI.diary(); },
    lnext: () => UI.lessonNext(),
    lskip: () => { store.flag('lesson-' + UI.lsn.no, 1); UI.lsn.then(); },
    home: () => UI.title(),
    start: () => UI.begin(L),
    practice: () => { const lv = $('#result').classList.contains('on') ? G.L : L; UI.quit(); UI.begin(lv, { practice: true, noLesson: true }); },
    relesson: () => UI.lesson(L.lesson, () => UI.diary(L.st)),
    pause: () => UI.pause(),
    resume: () => UI.resume(),
    retry: () => { const lv = G.L; UI.quit(); UI.begin(lv, { practice: G.practice, noLesson: true }); },
    diary: () => { UI.quit(); UI.diary(G.L ? G.L.st : undefined); },
    next: () => { const n = LEVELS[G.L.idx + 1]; UI.sel = n; UI.begin(n); },
    sback: () => UI.title(),
    wipe: () => { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.firstElementChild.textContent = '정말 지울까요? 한 번 더'; return; } { ['sp-best', 'sp-intro', 'sp-all'].forEach(k => localStorage.removeItem(k)); Object.keys(localStorage).filter(k => k.startsWith('sp-lesson')).forEach(k => localStorage.removeItem(k)); UI.title(); } },
  }[a] || (() => {}))();
});
$('#intro').addEventListener('click', e => { if (!e.target.closest('[data-act]')) UI.cutTap(); });
$('#s-vol').addEventListener('input', e => AU.setVol(+e.target.value));
$('#s-sync').addEventListener('input', e => { localStorage.setItem('sp-sync', e.target.value); $('#s-syncv').textContent = e.target.value + 'ms'; });
$('#s-meter').addEventListener('change', e => localStorage.setItem('sp-meter', e.target.checked ? '1' : '0'));
$('#s-all').addEventListener('change', e => store.flag('all', e.target.checked));
addEventListener('keydown', e => {
  if ($('#intro').classList.contains('on') && (e.key === 'Enter' || e.key === ' ')) UI.cutTap();
  if ($('#lesson').classList.contains('on') && (e.key === 'Enter' || e.key === ' ')) UI.lessonNext();
});

paperAll();
UI.title();
preload(['B_title', 'D7_hang', 'D7_stand', 'C3_room']);
