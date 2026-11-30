/* ============ BÊN TRONG TOÀ NHÀ ============
   Lý thuyết · Luyện đề · Kiểm tra / Thi CCHN · Mốc số · Công thức · Review đề · Tiến độ */
const Study = (() => {
  let sid = null, tab = null, onLeave = null;
  let F = { topic: '', status: 'all', q: '' }, shown = 20;
  let exam = null, timer = 0, chapterOpen = null;
  let mode = 'list', seq = [], cur = 0;   // Luyện đề: 'list' danh sách | 'one' từng câu
  let filterOpen = false;                  // Luyện đề: ô "Bộ lọc" đang mở hay đang gập

  const TABS = [
    { id: 'hoc', label: 'Lý thuyết', has: d => d.chapters.length },
    { id: 'luyen', label: 'Luyện đề', has: () => true },
    { id: 'thi', label: s => s.program === 'cccm' ? 'Bài kiểm tra' : 'Thi CCHN', has: () => true },
    { id: 'mocso', label: 'Mốc số', has: d => d.marks.length },
    { id: 'congthuc', label: 'Công thức', has: d => d.formulas.length },
    { id: 'review', label: 'Review đề', has: d => d.review && d.review.sections },
    { id: 'tiendo', label: 'Tiến độ', has: () => true }
  ];
  const D = () => Content.data[sid], S = () => Content.subject(sid);

  function open(id, leave) {
    sid = id; onLeave = leave; F = { topic: '', status: 'all', q: '' }; shown = 20; exam = null; chapterOpen = null; filterOpen = false;
    const s = S();
    $('#stName').textContent = s.name;
    $('#stMeta').textContent = Content.questions(sid).length + ' câu' + (D().chapters.length ? ' · ' + D().chapters.length + ' chương lý thuyết' : '');
    const tabs = TABS.filter(t => t.has(D()));
    $('#stTabs').innerHTML = tabs.map(t => '<button role="tab" data-tab="' + t.id + '">' + esc(typeof t.label === 'function' ? t.label(s) : t.label) + '</button>').join('');
    floorBar();
    show(tabs[0].id === 'hoc' && Game.info(sid).seen > 0 ? 'luyen' : tabs[0].id);
  }
  function leave() {
    if (exam && !exam.done) {
      modal('<h2>Bỏ dở bài đang làm?</h2><p>Bài làm dở sẽ không được chấm.</p>', [
        { label: 'Ở lại làm tiếp', primary: true },
        { label: 'Bỏ bài, ra phố', onClick: () => { stopTimer(); exam = null; exLayout(false); onLeave && onLeave(); } }]);
      return;
    }
    stopTimer(); exLayout(false); onLeave && onLeave();
  }

  function floorBar() {
    const i = Game.info(sid), cfg = Game.examCfg(sid), segs = [];
    for (let k = 0; k < i.L; k++) segs.push('<i class="' + (k < i.floor ? (i.graduated && k === i.L - 1 ? 'gold' : 'on') : '') + '"></i>');
    let msg;
    if (i.graduated) msg = 'Đã tốt nghiệp môn này.';
    else if (i.needTest) msg = 'Đã đủ câu đúng. Đạt ' + (S().program === 'cccm' ? 'bài kiểm tra' : 'bài thi') + ' để xây tầng tốt nghiệp.';
    else if (i.nextAt != null) msg = 'Còn ' + Math.max(0, i.nextAt - i.correct) + ' câu đúng nữa để xây tầng ' + (i.floor + 1) + (i.floor + 1 === i.L ? ' (cần thêm đạt bài kiểm tra)' : '') + '.';
    else msg = '';
    const cert = i.best && i.best.pass ? '<span class="chip ok">' + (S().program === 'cccm' ? 'Chứng chỉ môn: ' : 'Đã đạt: ') + esc(i.best.grade) + ' (' + esc(i.best.score) + '/' + esc(i.best.n) + ')</span>'
      : '<span class="chip">' + (S().program === 'cccm' ? 'Chưa có chứng chỉ môn' : 'Chưa đạt bài thi') + '</span>';
    $('#stFloor').innerHTML = '<div class="fl-top"><b>Tầng ' + i.floor + '/' + i.L + '</b>' + cert + '<span class="muted small">' + fmt(Game.xpOf(sid)) + ' XP · đúng ' + i.correct + '/' + i.n + '</span></div><div class="fl-segs">' + segs.join('') + '</div><div class="small muted">' + esc(msg) + '</div>';
  }

  function show(t) {
    if (exam && !exam.done && t !== 'thi') { toast('Đang làm bài. Nộp bài hoặc bỏ bài trước khi chuyển mục.'); return; }
    tab = t; oneBar((t === 'luyen' && mode === 'one') || (t === 'thi' && exRunning())); $$('#stTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
    const body = $('#stBody'); body.scrollTop = 0;
    ({ hoc: renderTheory, luyen: renderPractice, thi: renderExam, mocso: renderMarks, congthuc: renderFormulas, review: renderReview, tiendo: renderProgress })[t](body);
    window.scrollTo(0, 0);
  }

  /* ---------- Phản hồi sau mỗi câu ---------- */
  function celebrate(ev) {
    if (ev.xp > 0) toast('+' + ev.xp + ' XP', 'xp');
    if (ev.floorUp) {
      const s = S(), f = ev.floorUp;
      toast(f.to >= f.L ? 'Tốt nghiệp môn <b>' + esc(s.short) + '</b>! Tầng vàng đã được xây.' : 'Toà <b>' + esc(s.short) + '</b> lên tầng ' + f.to + '/' + f.L, 'up');
    }
    if (ev.rankUp) App.rankUp(ev.rankUp);
    if (ev.unlocked && ev.unlocked.length) App.unlockedNotice(ev.unlocked);
    floorBar(); App.hud();
  }

  /* Nhãn nhỏ dưới dòng đầu thẻ câu: chỉ những điều cần lưu ý (nguồn đáp án nằm ở lời giải) */
  function badges(q) {
    const b = [];
    if (q.suspect) b.push('<span class="chip warn">Cần kiểm tra</span>');
    if (q.legalCheck) b.push('<span class="chip bad">Đối chiếu luật mới</span>');
    return b.join('');
  }
  /* Dòng đầu thẻ câu kiểu trang sách: chủ đề bên trái, "số câu / tổng" bên phải, nhãn ở dòng dưới */
  function qMeta(q, i, n, tags) {
    return '<div class="q-meta"><span class="q-topic">' + esc(q.topic || 'Câu ' + (i + 1)) + '</span>' +
      '<span class="q-pos" title="Mã câu #' + esc(q.id) + '">' + (i + 1) + (n ? ' / ' + n : '') + '</span>' +
      (tags ? '<span class="q-tags">' + tags + '</span>' : '') + '</div>';
  }
  function qCard(q, i, n) {
    const st = Store.sub(sid).stats[q.id];
    const state = st ? (st.c > 0 ? '<span class="chip ok">Đã đúng</span>' : '<span class="chip warn">Từng sai</span>') : '';
    return '<article class="q" data-id="' + esc(q.id) + '">' + qMeta(q, i, n, state + badges(q)) +
      '<div class="q-stem">' + esc(q.stem) + '</div><div class="opts">' +
      (q.options || []).map(o => '<button class="opt" data-k="' + esc(o.key) + '"><b>' + esc(o.key) + '</b><span>' + esc(o.text) + '</span></button>').join('') +
      '</div><div class="q-exp" hidden></div></article>';
  }
  /* Lời giải: phần giải thích trước, dòng nhỏ cuối ghi đáp án và nguồn đáp án (gốc hay AI soạn) */
  function explain(q) {
    return (q.answerNote ? '<p class="note">' + esc(q.answerNote) + '</p>' : '') +
      '<p class="ans-src' + (q.verified ? '' : ' ai') + '">Đáp án <b>' + esc(String(q.answer).toUpperCase()) + '</b> · ' +
      (q.verified ? 'đáp án gốc' : 'đáp án do AI biên soạn, nên đối chiếu tài liệu') + '</p>';
  }

  /* ---------- Luyện đề ---------- */
  function filtered() {
    const st = Store.sub(sid).stats, q = fold(F.q.trim());
    return Content.questions(sid).filter(x => {
      if (F.topic && x.topic !== F.topic) return false;
      const s = st[x.id];
      if (F.status === 'new' && s) return false;
      if (F.status === 'wrong' && !(s && s.c === 0 && s.w > 0)) return false;
      if (F.status === 'right' && !(s && s.c > 0)) return false;
      if (q && fold(x.stem + ' ' + (x.options || []).map(o => o.text).join(' ')).indexOf(q) < 0) return false;
      return true;
    });
  }
  function renderPractice(body) {
    const topics = Array.from(new Set(Content.questions(sid).map(q => q.topic).filter(Boolean)));
    const ai = S().aiBank ? '<div class="banner warn">Bộ câu hỏi môn này do AI soạn từ slide bài giảng, chưa có đề gốc để đối chiếu.</div>' : '';
    // Như app gốc: chưa chọn thì điện thoại mặc định Từng câu, màn rộng mặc định Danh sách; chọn rồi thì nhớ
    const pm = Store.state.practiceMode;
    mode = pm === 'one' || pm === 'list' ? pm : (matchMedia('(max-width: 600px)').matches ? 'one' : 'list');
    // Thanh công cụ gọn: "Bộ lọc" gập lại (chủ đề, trạng thái, tìm kiếm), nút ☰/▣ luôn hiện bên phải
    body.innerHTML = ai + '<div class="p-tools"><details class="p-filter" id="pFilter"' + (filterOpen ? ' open' : '') + '>' +
      '<summary><span>Bộ lọc</span><span id="pFiltN" class="pf-n"></span><span id="pCount" class="pf-c"></span></summary>' +
      '<div class="filters">' +
      '<select id="fTopic" aria-label="Chủ đề"><option value="">Mọi chủ đề</option>' + topics.map(t => '<option' + (t === F.topic ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>' +
      '<select id="fStatus" aria-label="Trạng thái">' + [['all', 'Mọi câu'], ['new', 'Chưa làm'], ['wrong', 'Từng sai, chưa đúng'], ['right', 'Đã đúng']].map(([v, l]) => '<option value="' + v + '"' + (F.status === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
      '<input id="fQ" type="search" placeholder="Tìm trong câu hỏi" value="' + esc(F.q) + '"></div></details>' +
      '<div class="vseg" id="pMode" role="group" aria-label="Cách xem câu hỏi"><button type="button" data-m="list">☰ Danh sách</button><button type="button" data-m="one">▣ Từng câu</button></div></div>' +
      '<div id="pList"></div><div id="pMore"></div>';
    $('#pFilter').addEventListener('toggle', e => { filterOpen = e.target.open; });
    $('#fTopic').onchange = e => { F.topic = e.target.value; shown = 20; draw('start'); };
    $('#fStatus').onchange = e => { F.status = e.target.value; shown = 20; draw('start'); };
    let tq = 0; $('#fQ').oninput = e => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; shown = 20; draw('start'); }, 250); };
    $('#pMode').onclick = e => {
      const b = e.target.closest('button'); if (!b || b.dataset.m === mode) return;
      mode = b.dataset.m; Store.state.practiceMode = mode; Store.save(); draw('resume');
    };
    draw('resume');
  }
  function draw(how) {
    $$('#pMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode));
    const nf = (F.topic ? 1 : 0) + (F.status !== 'all' ? 1 : 0) + (F.q.trim() ? 1 : 0);   // số bộ lọc đang bật
    $('#pFiltN').textContent = nf ? '(' + nf + ')' : '';
    oneBar(mode === 'one');
    if (mode === 'one') drawOne(how); else drawList();
  }
  /* Thanh Trước / Câu x/y / Sau cố định ở đáy màn hình (chỉ khi làm từng câu) */
  function oneBar(on) { document.body.classList.toggle('one-on', !!on); }

  /* Làm từng câu: chốt danh sách theo bộ lọc lúc bắt đầu (trả lời xong không làm câu nhảy mất),
     nhớ câu đang làm của từng môn để lần sau học tiếp */
  function drawOne(how) {
    if (how) {
      seq = filtered().map(q => q.id);
      const k = how === 'resume' ? seq.indexOf(Store.sub(sid).pos) : -1;
      cur = k >= 0 ? k : 0;
    }
    const n = seq.length;
    $('#pCount').textContent = n + ' câu'; $('#pMore').innerHTML = '';
    $('#oneN').textContent = n ? 'Câu ' + Math.min(cur + 1, n) + '/' + n : '0 câu';
    $('#onePrev').disabled = cur <= 0; $('#oneNext').disabled = !n || cur >= n;
    $('#oneNext').textContent = 'Sau →';
    if (!n) { $('#pList').innerHTML = '<p class="empty">Không còn câu nào khớp bộ lọc.</p>'; return; }
    if (cur >= n) {
      $('#pList').innerHTML = '<div class="card one-end"><h3>Đã đi hết ' + n + ' câu</h3><p class="muted">Làm lại từ đầu, hoặc chuyển sang ôn những câu từng sai.</p>' +
        '<div class="row"><button class="btn primary" id="oRestart">Làm lại từ đầu</button><button class="btn" id="oWrong">Ôn câu từng sai</button><button class="btn" id="oBack">← Câu trước</button></div></div>';
      $('#oRestart').onclick = () => { cur = 0; drawOne(); };
      $('#oBack').onclick = () => { cur = n - 1; drawOne(); };
      $('#oWrong').onclick = () => { F.status = 'wrong'; $('#fStatus').value = 'wrong'; draw('start'); };
      return;
    }
    const q = Content.questions(sid).find(x => x.id === seq[cur]);
    Store.sub(sid).pos = q.id; Store.save();
    $('#pList').innerHTML = qCard(q, cur, n) +
      '<p class="small muted one-keys">Phím tắt: A–D hoặc 1–4 chọn đáp án · Enter hoặc → câu sau · ← câu trước</p>';
    const top = $('#pList').getBoundingClientRect().top; if (top < 0) window.scrollBy(0, top - 12);
  }
  function go(d) { const c = cur + d; if (c < 0 || c > seq.length) return; cur = c; drawOne(); }
  /* Phím tắt khi làm từng câu */
  function onKey(e) {
    if (tab === 'thi' && exRunning() && document.body.dataset.screen === 'scrStudy' && $('#modal').hidden && $('#panel').hidden
        && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '')) {
      const k = e.key.toLowerCase();
      if (k === 'f') { e.preventDefault(); toggleFlag(); return; }   // F = đánh dấu, nên đáp án chỉ nhận A–E / 1–5
      const i = 'abcde'.indexOf(k) >= 0 ? 'abcde'.indexOf(k) : '12345'.indexOf(k);
      if (k.length === 1 && i >= 0) { const o = $$('#exMain .opt')[i]; if (o) { e.preventDefault(); o.click(); } return; }
      if (k === 'arrowright') { e.preventDefault(); if (exam.cur < exam.qs.length - 1) exStep(1); return; }
      if (k === 'arrowleft') { e.preventDefault(); exStep(-1); return; }
      return;
    }
    if (tab !== 'luyen' || mode !== 'one' || document.body.dataset.screen !== 'scrStudy' || !$('#modal').hidden || !$('#panel').hidden) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target.tagName || ''))) return;
    const k = e.key.toLowerCase(), card = $('#pList .q');
    const idx = 'abcdef'.indexOf(k) >= 0 ? 'abcdef'.indexOf(k) : ('123456'.indexOf(k) >= 0 ? '123456'.indexOf(k) : -1);
    if (idx >= 0 && card && !card.dataset.done) { const o = $$('.opt', card)[idx]; if (o) { e.preventDefault(); o.click(); } return; }
    if (k === 'arrowright' || (k === 'enter' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); go(1); }
    else if (k === 'arrowleft') { e.preventDefault(); go(-1); }
  }
  function drawList() {
    const list = filtered(), part = list.slice(0, shown);
    $('#pCount').textContent = list.length + ' câu';
    $('#pList').innerHTML = part.length ? part.map((q, i) => qCard(q, i, list.length)).join('') : '<p class="empty">Không còn câu nào khớp bộ lọc.</p>';
    $('#pMore').innerHTML = list.length > shown ? '<button class="btn" id="pMoreBtn">Xem thêm ' + Math.min(20, list.length - shown) + ' câu</button>' : '';
    const mb = $('#pMoreBtn'); if (mb) mb.onclick = () => { shown += 20; drawList(); };
  }
  function onPracticeClick(e) {
    const b = e.target.closest('.opt'); if (!b) return;
    const card = b.closest('.q'); if (card.dataset.done) return;
    const q = Content.questions(sid).find(x => String(x.id) === card.dataset.id); if (!q) return;   // so dạng chuỗi: mã câu có thể là số hoặc chữ
    const right = b.dataset.k === q.answer;
    card.dataset.done = 1;
    $$('.opt', card).forEach(o => { if (o.dataset.k === q.answer) o.classList.add('right'); });
    if (!right) b.classList.add('wrong');
    const ex = $('.q-exp', card); ex.innerHTML = explain(q); ex.hidden = false;
    celebrate(Game.answer(sid, q.id, right));
    if (mode === 'one') { const nb = $('#oneNext'); nb.textContent = cur + 1 < seq.length ? 'Câu tiếp →' : 'Xong →'; nb.focus({ preventScroll: true }); }
  }

  /* ---------- Bài kiểm tra / thi CCHN ---------- */
  function renderExam(body) {
    if (exam && !exam.done) return drawExam(body);
    if (exam && exam.done) return drawResult(body);
    const s = S(), cfg = Game.examCfg(sid), n = Math.min(cfg.n, Content.questions(sid).length), need = Math.ceil(n * cfg.pass);
    const st = Store.sub(sid), hist = st.tests.slice(-10).reverse();
    const grades = s.program === 'cccm' ? '<table class="tbl"><tr><th>Xếp loại</th><th>Số câu đúng (trên 50)</th></tr><tr><td>Xuất sắc</td><td>từ 45</td></tr><tr><td>Giỏi</td><td>40–44</td></tr><tr><td>Khá</td><td>30–39</td></tr><tr><td>Trung bình</td><td>25–29</td></tr><tr><td>Không đạt</td><td>dưới 25</td></tr></table>' : '';
    const why = s.program === 'cccm'
      ? 'Đạt bài kiểm tra là có <b>chứng chỉ môn</b>. Chứng chỉ của Cơ bản, Pháp luật, Môi giới, Phân tích là điều kiện mở khu CCHN Môi giới; thêm Quản lý quỹ để mở CCHN Quản lý quỹ.'
      : 'Đạt cả hai phần thi (Pháp luật và Chuyên môn) để nhận danh hiệu <b>' + (s.program === 'cchn' ? 'Bậc thầy Tư vấn đầu tư' : 'Bậc thầy Quản lý quỹ') + '</b>.';
    body.innerHTML = '<div class="card"><h2>' + (s.program === 'cccm' ? 'Bài kiểm tra CCCM' : 'Bài thi CCHN') + '</h2>' +
      '<p class="big-stat">' + n + ' câu · ' + cfg.min + ' phút · đạt từ ' + need + '/' + n + ' câu (' + Math.round(cfg.pass * 100) + '%)</p>' +
      (n < cfg.n ? '<p class="small muted">Môn có ' + n + ' câu nên đề dùng toàn bộ câu, ngưỡng đạt giữ theo tỉ lệ.</p>' : '') +
      '<p>' + why + '</p>' + grades + '<p class="small muted">Đề rút ngẫu nhiên, rải đều các chủ đề. Thi lại không giới hạn, giữ kết quả tốt nhất. Câu làm trong bài cũng được tính vào tiến độ học.</p>' +
      '<button class="btn primary big" id="exStart">Bắt đầu làm bài</button></div>' +
      (hist.length ? '<div class="card"><h3>Các lần làm gần đây</h3><table class="tbl"><tr><th>Ngày</th><th>Điểm</th><th>Kết quả</th></tr>' + hist.map(t => '<tr><td>' + esc(t.d) + (t.dev ? ' <i class="small muted">(thử)</i>' : '') + '</td><td>' + esc(t.score) + '/' + esc(t.n) + '</td><td>' + (t.pass ? '<span class="chip ok">' : '<span class="chip">') + esc(t.grade) + '</span></td></tr>').join('') + '</table></div>' : '');
    $('#exStart').onclick = () => {
      const qs = Game.sampleExam(sid);
      exam = { qs, ans: {}, flags: {}, cur: 0, end: Date.now() + cfg.min * 60000, done: false };
      exNavF = 'all'; startTimer(); drawExam(body);
    };
  }

  /* Làm bài: mỗi màn một câu, chữ to dễ đọc. 🚩 đánh dấu câu cần xem lại.
     Bảng câu dạng lịch (ô số câu: đã làm / chưa làm / cần xem lại) để bấm nhảy nhanh:
     màn rộng thì luôn hiện ở cột phải, điện thoại thì bấm "Câu x/y" hoặc "☰ Bảng câu" để mở.
     Thanh đáy: ← Trước | Câu x/y | Sau → (câu cuối thì "Sau" thành "Nộp bài"). */
  let exNavF = 'all';
  const exRunning = () => !!(exam && !exam.done);
  function exLayout(on) { document.body.classList.toggle('ex-on', !!on); oneBar(on); }
  function drawExam(body) {
    exLayout(true);
    body.innerHTML = '<div class="exbar"><span id="exTime" class="ex-time"></span><span id="exCount"></span>' +
      '<button class="btn ex-gridbtn" id="exGridBtn" type="button" aria-label="Bảng câu hỏi"><span aria-hidden="true">☰</span><span class="lbl"> Bảng câu</span></button><button class="btn primary" id="exSubmit" type="button">Nộp bài</button></div>' +
      '<div class="ex-wrap"><div class="ex-main" id="exMain"></div><aside class="ex-side" id="exSide" aria-label="Bảng câu hỏi"></aside></div>';
    $('#exSubmit').onclick = () => submitExam(false);
    $('#exGridBtn').onclick = openExamNav;
    drawExamQ();
  }
  function drawExamQ() {
    const i = exam.cur, q = exam.qs[i], n = exam.qs.length, a = exam.ans[q.id], fl = !!exam.flags[q.id];
    $('#exMain').innerHTML = '<article class="q exq' + (fl ? ' flagged' : '') + '" data-id="' + esc(q.id) + '">' +
      qMeta(q, i, n, fl ? '<span class="chip warn">🚩 Cần xem lại</span>' : '') +
      '<div class="q-stem">' + esc(q.stem) + '</div><div class="opts">' +
      (q.options || []).map(o => '<button class="opt' + (a === o.key ? ' pick' : '') + '" data-k="' + esc(o.key) + '" aria-pressed="' + (a === o.key) + '"><b>' + esc(o.key) + '</b><span>' + esc(o.text) + '</span></button>').join('') +
      '</div><div class="exq-foot"><button type="button" class="btn ex-flag" id="exFlag" aria-pressed="' + fl + '">🚩 ' + (fl ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại') + '</button>' +
      (a ? '<button type="button" class="btn" id="exClear">Bỏ chọn đáp án</button>' : '') + '</div></article>' +
      '<p class="small muted one-keys">Phím tắt: A–D hoặc 1–4 chọn đáp án · F đánh dấu xem lại · ← → chuyển câu</p>';
    $('#exFlag').onclick = toggleFlag;
    const c = $('#exClear'); if (c) c.onclick = () => { delete exam.ans[q.id]; drawExamQ(); };
    $('#oneN').textContent = 'Câu ' + (i + 1) + '/' + n + ' ▾';
    $('#onePrev').disabled = i === 0;
    $('#oneNext').disabled = false; $('#oneNext').textContent = i === n - 1 ? 'Nộp bài' : 'Sau →';
    drawGrid($('#exSide'), false);
    tick();
  }
  function exGoto(i) {
    if (!exRunning()) return;
    exam.cur = Math.max(0, Math.min(exam.qs.length - 1, i)); drawExamQ();
    const top = $('#exMain').getBoundingClientRect().top; if (top < 120 || top > innerHeight * .5) window.scrollBy(0, top - 130);
  }
  function exStep(d) { if (!exRunning()) return; if (d > 0 && exam.cur === exam.qs.length - 1) { submitExam(false); return; } exGoto(exam.cur + d); }
  function toggleFlag() { const id = exam.qs[exam.cur].id; if (exam.flags[id]) delete exam.flags[id]; else exam.flags[id] = true; drawExamQ(); }
  /* Bảng câu dạng lịch; lọc Tất cả / Chưa làm / Đã làm / Cần xem lại */
  function drawGrid(el, inModal) {
    if (!el) return;
    const a = exam.ans, fl = exam.flags, n = exam.qs.length, ci = exam.cur;
    const nDone = exam.qs.filter(q => a[q.id]).length, nFlag = exam.qs.filter(q => fl[q.id]).length;
    const want = q => exNavF === 'all' || (exNavF === 'todo' && !a[q.id]) || (exNavF === 'done' && a[q.id]) || (exNavF === 'flag' && fl[q.id]);
    const tiles = exam.qs.map((q, i) => {
      if (!want(q)) return '';
      const cls = (a[q.id] ? ' done' : '') + (fl[q.id] ? ' flag' : '') + (i === ci ? ' cur' : '');
      const lb = 'Câu ' + (i + 1) + ': ' + (fl[q.id] ? 'cần xem lại, ' : '') + (a[q.id] ? 'đã chọn ' + a[q.id].toUpperCase() : 'chưa làm') + (i === ci ? ', đang xem' : '');
      return '<button type="button" class="exn-t' + cls + '" data-i="' + i + '" aria-label="' + esc(lb) + '"' + (i === ci ? ' aria-current="true"' : '') + '><span class="n">' + (i + 1) + '</span><span class="k" aria-hidden="true">' + (a[q.id] ? esc(a[q.id]) : '') + '</span></button>';
    }).join('');
    const f = (k, l, c) => '<button type="button" class="exn-f f-' + k + '" data-f="' + k + '" aria-pressed="' + (exNavF === k) + '"><i aria-hidden="true"></i>' + l + ' <b>' + c + '</b></button>';
    const empty = { todo: 'Đã trả lời đủ tất cả các câu.', done: 'Chưa trả lời câu nào.', flag: 'Chưa đánh dấu câu nào. Bấm “🚩 Đánh dấu xem lại” ở câu chưa chắc để gom vào đây.' }[exNavF] || '';
    el.innerHTML = '<div class="exn"><h3>Bảng câu hỏi</h3><div class="exn-tabs" role="group" aria-label="Lọc theo trạng thái">' +
      f('all', 'Tất cả', n) + f('todo', 'Chưa làm', n - nDone) + f('done', 'Đã làm', nDone) + f('flag', 'Cần xem lại', nFlag) + '</div>' +
      (tiles ? '<div class="exn-grid">' + tiles + '</div>' : '<p class="small muted exn-empty">' + empty + '</p>') + '</div>';
    el.onclick = e => {
      const t = e.target.closest('.exn-t'); if (t) { if (inModal) closeModal(); exGoto(+t.dataset.i); return; }
      const fb = e.target.closest('.exn-f'); if (fb) { exNavF = fb.dataset.f; drawGrid(el, inModal); if (!inModal) drawGrid($('#exNavHost'), true); }
    };
  }
  function openExamNav() {
    if (!exRunning()) return;
    modal('<div id="exNavHost" class="exn-host"></div>', [{ label: 'Đóng', primary: true }]);
    drawGrid($('#exNavHost'), true);
  }
  function onExamClick(e) {
    const b = e.target.closest('#exMain .opt'); if (!b || !exRunning()) return;
    exam.ans[exam.qs[exam.cur].id] = b.dataset.k; drawExamQ();
  }
  function startTimer() { stopTimer(); timer = setInterval(tick, 1000); }
  function stopTimer() { clearInterval(timer); timer = 0; }
  function tick() {
    if (!exRunning()) return;
    const left = Math.max(0, exam.end - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
    const t = $('#exTime'); if (t) { t.textContent = m + ':' + String(s).padStart(2, '0'); t.classList.toggle('low', left < 5 * 60000); }
    const nf = Object.keys(exam.flags).length;
    const c = $('#exCount'); if (c) c.textContent = 'Đã làm ' + Object.keys(exam.ans).length + '/' + exam.qs.length + (nf ? ' · 🚩 ' + nf : '');
    if (left <= 0) submitExam(true);
  }
  function submitExam(timeout) {
    const idx = pred => exam.qs.map((q, i) => pred(q) ? i : -1).filter(i => i >= 0);
    const miss = idx(q => !exam.ans[q.id]), flg = idx(q => exam.flags[q.id]);
    if (!timeout && (miss.length || flg.length)) {
      const chips = arr => '<div class="chips">' + arr.map(i => '<button type="button" data-i="' + i + '"' + (exam.flags[exam.qs[i].id] ? ' class="flag"' : '') + '>' + (i + 1) + '</button>').join('') + '</div>';
      modal('<h2>Nộp bài?</h2>' +
        (miss.length ? '<div class="cf-list">Còn <b>' + miss.length + '</b> câu chưa chọn, sẽ tính là sai:' + chips(miss) + '</div>' : '') +
        (flg.length ? '<div class="cf-list">Có <b>' + flg.length + '</b> câu bạn đánh dấu cần xem lại:' + chips(flg) + '</div>' : '') +
        '<p class="small muted">Bấm số câu để quay lại câu đó.</p>',
        [{ label: 'Làm tiếp', primary: true }, { label: 'Nộp bài', onClick: () => finish(false) }]);
      $$('#modalCard .cf-list button').forEach(b => b.onclick = () => { closeModal(); exGoto(+b.dataset.i); });
      return;
    }
    finish(timeout);
  }
  function finish(timeout) {
    stopTimer();
    let score = 0, xp = 0, floorUp = null, rankUp = null;
    exam.qs.forEach(q => {
      const a = exam.ans[q.id]; if (!a) return;
      const r = a === q.answer; if (r) score++;
      const ev = Game.answer(sid, q.id, r); xp += ev.xp; floorUp = ev.floorUp || floorUp; rankUp = ev.rankUp || rankUp;
    });
    const res = Game.recordTest(sid, score, exam.qs.length);
    exam.done = true; exam.result = res; exam.timeout = timeout; exLayout(false); closeModal();
    const testXp = res.test.pass && Store.sub(sid).tests.filter(t => t.pass && t.d === res.test.d).length === 1 ? (S().program === 'cccm' ? RULES.xp.testCccm : RULES.xp.testCchn) : 0;
    celebrate({ xp: xp + testXp, floorUp: res.floorUp || floorUp, rankUp: res.rankUp || rankUp, unlocked: res.unlocked });
    drawResult($('#stBody'));
  }
  function drawResult(body) {
    const t = exam.result.test;
    body.innerHTML = '<div class="card result ' + (t.pass ? 'pass' : 'fail') + '"><h2>' + (t.pass ? 'Đạt' : 'Chưa đạt') + ' · ' + esc(t.grade) + '</h2>' +
      '<p class="big-stat">' + esc(t.score) + '/' + esc(t.n) + ' câu đúng</p>' + (exam.timeout ? '<p class="small muted">Hết giờ, bài được nộp tự động.</p>' : '') +
      '<div class="row"><button class="btn primary" id="exAgain">Làm bài mới</button><button class="btn" id="exPractice">Về luyện đề</button></div></div>' +
      '<h3>Xem lại bài làm</h3>' + exam.qs.map((q, i) => {
        const a = exam.ans[q.id];
        return '<article class="q">' + qMeta(q, i, exam.qs.length, (a === q.answer ? '<span class="chip ok">Đúng</span>' : '<span class="chip bad">' + (a ? 'Sai' : 'Bỏ trống') + '</span>') +
          (exam.flags && exam.flags[q.id] ? '<span class="chip warn">🚩 Đã đánh dấu</span>' : '')) +
          '<div class="q-stem">' + esc(q.stem) + '</div><div class="opts">' + (q.options || []).map(o => '<div class="opt ' + (o.key === q.answer ? 'right' : (o.key === a ? 'wrong' : '')) + '"><b>' + esc(o.key) + '</b><span>' + esc(o.text) + '</span></div>').join('') + '</div><div class="q-exp">' + explain(q) + '</div></article>';
      }).join('');
    $('#exAgain').onclick = () => { exam = null; renderExam(body); };
    $('#exPractice').onclick = () => { exam = null; show('luyen'); };
  }

  /* ---------- Lý thuyết ---------- */
  function renderTheory(body) {
    const chs = D().chapters, read = Store.sub(sid).read;
    if (chapterOpen != null) {
      const c = chs[chapterOpen];
      body.innerHTML = '<button class="btn" id="chBack">← Danh sách chương</button><article class="chapter"><p class="muted small">Chương ' + esc(c.chapter) + '</p><h2>' + esc(c.title) + '</h2>' +
        (c.intro ? '<p class="intro">' + esc(c.intro) + '</p>' : '') +
        (c.sections || []).map(s => '<h3>' + esc(s.heading) + '</h3><ul>' + (s.points || []).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>').join('') +
        ((c.keyTerms || []).length ? '<h3>Thuật ngữ chính</h3><dl class="terms">' + c.keyTerms.map(k => '<dt>' + esc(k.term) + '</dt><dd>' + esc(k.def) + '</dd>').join('') + '</dl>' : '') +
        (c.note ? '<p class="banner">' + esc(c.note) + '</p>' : '') + '</article>' +
        '<div class="row center">' + (chapterOpen > 0 ? '<button class="btn" id="chPrev">← Chương trước</button>' : '') +
        (read.indexOf(c.chapter) >= 0 ? '<span class="chip ok">Đã đọc</span>' : '<button class="btn primary" id="chRead">Đã đọc xong (+' + RULES.xp.chapter + ' XP)</button>') +
        (chapterOpen < chs.length - 1 ? '<button class="btn" id="chNext">Chương sau →</button>' : '') + '</div>';
      $('#chBack').onclick = () => { chapterOpen = null; renderTheory(body); };
      const p = $('#chPrev'), n = $('#chNext'), r = $('#chRead');
      if (p) p.onclick = () => { chapterOpen--; renderTheory(body); window.scrollTo(0, 0); };
      if (n) n.onclick = () => { chapterOpen++; renderTheory(body); window.scrollTo(0, 0); };
      if (r) r.onclick = () => { const x = Game.readChapter(sid, c.chapter); if (x) celebrate({ xp: x }); renderTheory(body); };
      return;
    }
    body.innerHTML = '<div class="chlist">' + chs.map((c, i) => '<button class="chcard" data-ch="' + i + '"><span class="muted small">Chương ' + esc(c.chapter) + '</span><b>' + esc(c.title) + '</b>' + (read.indexOf(c.chapter) >= 0 ? '<span class="chip ok">Đã đọc</span>' : '') + '</button>').join('') + '</div>';
    $$('.chcard', body).forEach(b => b.onclick = () => { chapterOpen = +b.dataset.ch; renderTheory(body); window.scrollTo(0, 0); });
  }

  /* ---------- Mốc số, công thức, review ---------- */
  function renderMarks(body) {
    body.innerHTML = D().marks.map(g => '<div class="card"><h3>' + esc(g.group) + '</h3><table class="tbl">' + (g.items || []).map(it =>
      '<tr><td>' + esc(it.label) + '</td><td class="num"><b>' + esc(it.value) + '</b> ' + esc(it.unit || '') + '</td><td class="small muted">' + esc(it.basis || '') + (it.trap ? '<br><span class="warn-t">Bẫy: ' + esc(it.trap) + '</span>' : '') + '</td></tr>').join('') + '</table></div>').join('');
  }
  function renderFormulas(body) {
    body.innerHTML = D().formulas.map(g => '<div class="card"><h3>' + esc(g.group) + '</h3>' + (g.items || []).map(it =>
      '<div class="formula"><b>' + esc(it.name) + '</b><code>' + esc(it.formula) + '</code>' + (it.vars ? '<p class="small muted">' + esc(it.vars) + '</p>' : '') +
      (it.example ? '<p class="small"><i>Ví dụ:</i> ' + esc(it.example) + '</p>' : '') + (it.note ? '<p class="small warn-t">' + esc(it.note) + '</p>' : '') + '</div>').join('') + '</div>').join('');
  }
  function renderReview(body) {
    const r = D().review;
    const item = x => Array.isArray(x) ? '<div class="qa"><b>' + esc(x[0]) + '</b><p>' + esc(x.slice(1).join(' — ')) + '</p></div>' : (typeof x === 'object' ? '<div class="qa">' + Object.keys(x).map(k => '<p><b>' + esc(k) + ':</b> ' + esc(x[k]) + '</p>').join('') + '</div>' : '<p>' + esc(x) + '</p>');
    body.innerHTML = (r.disclaimer ? '<div class="banner warn">' + esc(r.disclaimer) + '</div>' : '') + r.sections.map(s => '<div class="card"><h3>' + esc(s.heading || '') + '</h3>' +
      (s.body ? '<p class="pre">' + esc(s.body) + '</p>' : '') + Object.keys(s).filter(k => Array.isArray(s[k])).map(k => s[k].map(item).join('')).join('') + '</div>').join('');
  }

  /* ---------- Tiến độ ---------- */
  function renderProgress(body) {
    const i = Game.info(sid), st = Store.sub(sid).stats, qs = Content.questions(sid), by = {};
    qs.forEach(q => { const k = q.topic || '—', b = by[k] = by[k] || { n: 0, c: 0, w: 0 }; b.n++; const s = st[q.id]; if (s) { if (s.c > 0) b.c++; else if (s.w > 0) b.w++; } });
    body.innerHTML = '<div class="stats">' + [['Tầng', i.floor + '/' + i.L], ['Đã đúng', i.correct], ['Từng sai, chưa đúng', i.wrong], ['Chưa làm', i.n - i.seen], ['XP môn', fmt(Game.xpOf(sid))]]
      .map(([l, v]) => '<div class="stat"><small>' + l + '</small><b>' + v + '</b></div>').join('') + '</div>' +
      '<div class="card"><h3>Theo chủ đề</h3><table class="tbl"><tr><th>Chủ đề</th><th>Số câu</th><th>Đã đúng</th><th>Từng sai</th></tr>' +
      Object.keys(by).map(k => '<tr><td>' + esc(k) + '</td><td class="num">' + by[k].n + '</td><td class="num">' + by[k].c + ' <span class="muted small">(' + Math.round(by[k].c / by[k].n * 100) + '%)</span></td><td class="num">' + by[k].w + '</td></tr>').join('') + '</table></div>';
  }

  function bind() {
    $('#stBack').onclick = leave;
    $('#stTabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) show(b.dataset.tab); });
    $('#stBody').addEventListener('click', e => { if (tab === 'luyen') onPracticeClick(e); else if (tab === 'thi') onExamClick(e); });
    document.addEventListener('keydown', onKey);
    $('#onePrev').onclick = () => tab === 'thi' ? exStep(-1) : go(-1);
    $('#oneNext').onclick = () => tab === 'thi' ? exStep(1) : go(1);
    $('#oneN').onclick = () => { if (tab === 'thi') openExamNav(); };
    // Vuốt ngang trên điện thoại để chuyển câu
    let sx = 0, sy = 0;
    $('#stBody').addEventListener('touchstart', e => { const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    $('#stBody').addEventListener('touchend', e => {
      const inEx = tab === 'thi' && exRunning(); if (!inEx && (tab !== 'luyen' || mode !== 'one')) return;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { const d = dx < 0 ? 1 : -1; if (inEx) { if (d > 0 && exam.cur === exam.qs.length - 1) return; exStep(d); } else go(d); }
    }, { passive: true });
  }
  return { open, bind, refreshHeader: floorBar, current: () => sid, busy: () => !!(exam && !exam.done) };
})();
