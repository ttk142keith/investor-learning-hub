/* ============ LUẬT CHƠI ============
   Mọi con số (XP, level, bậc, mở khoá) đều TÍNH LẠI từ dữ liệu học, không lưu riêng —
   trừ maxFloor (để level đã đạt không bao giờ bị mất khi bộ câu hỏi đổi). Xem docs/DAC-TA.md. */
const RULES = {
  qPerLevel: 40, minLevels: 3, maxLevels: 15, gradPct: 0.9,
  xp: { firstRight: 10, firstWrong: 2, chapter: 20, testCccm: 100, testCchn: 200, gradPctOfMax: 0.2 },
  streakMin: 10,
  rankPct: [0, 0.15, 0.40, 0.70],               // Tập sự, Chuyên viên, Chuyên viên chính, Chuyên gia
  hintPct: 0.2,                                  // gợi ý mềm khi môn nền tảng dưới 20% câu đúng
  exam: {
    cccm:    { n: 50, min: 60, pass: 0.5 },      // ✅ 50 câu / 60 phút, đạt từ 25/50
    cchn:    { n: 35, min: 60, pass: 0.6 },      // ✅ 60 phút, đạt từ 60% · 🔸 số câu
    cchnqlq: { n: 50, min: 90, pass: 0.6 }       // ✅ 90 phút, đạt từ 60% · 🔸 số câu
  },
  prereq: {
    cchn:    ['coban', 'phapluat', 'moigioi', 'phantich'],
    cchnqlq: ['coban', 'phapluat', 'moigioi', 'phantich', 'quanlyquy']
  }
};
const RANKS = [
  { id: 0, name: 'Tập sự' }, { id: 1, name: 'Chuyên viên' }, { id: 2, name: 'Chuyên viên chính' }, { id: 3, name: 'Chuyên gia' },
  { id: 4, name: 'Bậc thầy Tư vấn đầu tư', master: 'tvdt', program: 'cchn' },
  { id: 4, name: 'Bậc thầy Quản lý quỹ', master: 'qlq', program: 'cchnqlq' }
];

const Game = {
  levelsOf(n) { return Math.max(RULES.minLevels, Math.min(RULES.maxLevels, Math.round(n / RULES.qPerLevel))); },
  examCfg(sid) { return RULES.exam[Content.subject(sid).program]; },

  grade(sid, score, n) {
    const p = n ? score / n : 0, prog = Content.subject(sid).program;
    if (prog !== 'cccm') return p >= RULES.exam[prog].pass ? 'Đạt' : 'Không đạt';
    return p >= 0.9 ? 'Xuất sắc' : p >= 0.8 ? 'Giỏi' : p >= 0.6 ? 'Khá' : p >= 0.5 ? 'Trung bình' : 'Không đạt';
  },

  /* Tình trạng một môn */
  info(sid) {
    const qs = Content.questions(sid), st = Store.sub(sid), n = qs.length, L = this.levelsOf(n);
    let correct = 0, wrong = 0, seen = 0;
    qs.forEach(q => { const s = st.stats[q.id]; if (!s) return; seen++; if (s.c > 0) correct++; else if (s.w > 0) wrong++; });
    const target = Math.ceil(n * RULES.gradPct);
    const th = []; for (let k = 1; k < L; k++) th.push(Math.ceil(k * target / (L - 1)));
    const passedTests = st.tests.filter(t => t.pass);
    const passed = passedTests.length > 0;
    const best = st.tests.reduce((b, t) => (!b || t.score / t.n > b.score / b.n) ? t : b, null);
    let now = th.filter(t => correct >= t).length;
    if (correct >= target && passed) now = L;
    const floor = Math.max(now, Math.min(st.maxFloor || 0, L));
    const nextAt = floor < L - 1 ? th[floor] : (floor === L - 1 ? target : null);
    return { sid, n, L, correct, wrong, seen, target, th, passed, best, floor, now, nextAt, graduated: floor >= L, needTest: floor === L - 1 && correct >= target && !passed };
  },

  /* Lưu tầng cao nhất đã đạt; trả về tầng cũ nếu vừa lên tầng */
  commitFloor(sid) {
    const i = this.info(sid), st = Store.sub(sid);
    if (i.now > (st.maxFloor || 0)) { const old = st.maxFloor || 0; st.maxFloor = i.now; Store.save(); return { from: old, to: i.now, L: i.L }; }
    return null;
  },

  xpOf(sid) {
    const qs = Content.questions(sid), st = Store.sub(sid), X = RULES.xp;
    let xp = 0;
    qs.forEach(q => { const s = st.stats[q.id]; if (!s) return; xp += s.c > 0 ? X.firstRight : (s.w > 0 ? X.firstWrong : 0); });
    xp += st.read.length * X.chapter;
    const passDays = new Set(st.tests.filter(t => t.pass).map(t => t.d)).size;
    xp += passDays * (Content.subject(sid).program === 'cccm' ? X.testCccm : X.testCchn);
    if (this.info(sid).graduated) xp += Math.round(qs.length * X.firstRight * X.gradPctOfMax);
    return xp;
  },
  totalXp() { return Content.subjects.reduce((a, s) => a + this.xpOf(s.id), 0); },

  passedTest(sid) { return Store.sub(sid).tests.some(t => t.pass); },
  unlocked(program) { return RULES.prereq[program].every(sid => this.passedTest(sid)); },
  masters() {
    const both = prog => Content.subjects.filter(s => s.program === prog).every(s => this.passedTest(s.id));
    const m = [];
    if (both('cchn')) m.push('tvdt');
    if (Content.subjects.some(s => s.program === 'cchnqlq') && both('cchnqlq')) m.push('qlq');
    return m;
  },

  /* Bậc nhân vật: 4 bậc đầu theo % tổng level (CCCM + CCHN), bậc 5 theo thi CCHN */
  rank() {
    let total = 0, reached = 0;
    Content.subjects.forEach(s => { const i = this.info(s.id); total += i.L; reached += i.floor; });
    const pct = total ? reached / total : 0;
    let idx = 0; RULES.rankPct.forEach((p, k) => { if (pct >= p) idx = k; });
    const masters = this.masters();
    const next = idx < 3 ? RULES.rankPct[idx + 1] : null;
    const toNext = next == null ? 1 : (pct - RULES.rankPct[idx]) / (next - RULES.rankPct[idx]);
    let r = RANKS[idx], outfit = null;
    if (masters.length) {
      const pref = Store.state.profile && Store.state.profile.outfit;
      outfit = masters.indexOf(pref) >= 0 ? pref : masters[0];
      r = RANKS.find(x => x.master === outfit);
    }
    return { idx: masters.length ? 4 : idx, name: r.name, outfit, masters, pct, total, reached, toNext: Math.max(0, Math.min(1, toNext)) };
  },

  streak() {
    const d = Store.state.days; let n = 0;
    const day = new Date();
    if ((d[vnDate(day)] || 0) < RULES.streakMin) day.setDate(day.getDate() - 1);   // hôm nay chưa đủ thì tính từ hôm qua
    while ((d[vnDate(day)] || 0) >= RULES.streakMin) { n++; day.setDate(day.getDate() - 1); }
    return { days: n, today: d[vnDate()] || 0 };
  },

  /* Ghi một câu trả lời. Trả về các sự kiện để giao diện báo: XP, lên tầng, lên bậc */
  answer(sid, qid, right) {
    const st = Store.sub(sid), s = st.stats[qid] || { s: 0, c: 0, w: 0 };
    const X = RULES.xp, before = s.c > 0 ? X.firstRight : (s.w > 0 ? X.firstWrong : 0);
    const rankBefore = this.rank();
    s.s++; right ? s.c++ : s.w++;
    st.stats[qid] = s;
    const after = s.c > 0 ? X.firstRight : (s.w > 0 ? X.firstWrong : 0);
    const k = vnDate(); Store.state.days[k] = (Store.state.days[k] || 0) + 1;
    Store.save();
    const floorUp = this.commitFloor(sid);
    const rankAfter = this.rank();
    return { xp: after - before, floorUp, rankUp: rankAfter.name !== rankBefore.name ? rankAfter : null };
  },

  readChapter(sid, no) {
    const st = Store.sub(sid);
    if (st.read.indexOf(no) >= 0) return 0;
    st.read.push(no); Store.save(); return RULES.xp.chapter;
  },

  /* Ghi kết quả bài kiểm tra / bài thi */
  recordTest(sid, score, n, dev) {
    const st = Store.sub(sid), cfg = this.examCfg(sid);
    const rankBefore = this.rank(), unlockBefore = { cchn: this.unlocked('cchn'), cchnqlq: this.unlocked('cchnqlq') };
    const pass = n > 0 && score / n >= cfg.pass;
    const t = { d: vnDate(), ts: Date.now(), score, n, pass, grade: this.grade(sid, score, n) };
    if (dev) t.dev = true;
    st.tests.push(t); Store.save();
    const floorUp = this.commitFloor(sid);
    const rankAfter = this.rank();
    const unlocked = ['cchn', 'cchnqlq'].filter(p => !unlockBefore[p] && this.unlocked(p));
    return { test: t, floorUp, rankUp: rankAfter.name !== rankBefore.name ? rankAfter : null, unlocked };
  },

  /* Đề ngẫu nhiên rải đều theo chủ đề */
  sampleExam(sid) {
    const qs = Content.questions(sid), want = Math.min(this.examCfg(sid).n, qs.length);
    const by = {}; qs.forEach(q => { (by[q.topic || '—'] = by[q.topic || '—'] || []).push(q); });
    const topics = Object.keys(by), pick = [];
    topics.forEach(t => { const k = Math.floor(by[t].length / qs.length * want); pick.push(...shuffle(by[t]).slice(0, k)); });
    const rest = shuffle(qs.filter(q => pick.indexOf(q) < 0));
    while (pick.length < want && rest.length) pick.push(rest.pop());
    return shuffle(pick);
  },

  /* Gợi ý mềm: môn chuyên môn CCCM, môn nền tảng còn dưới 20% câu đúng */
  needsHint(sid) {
    const s = Content.subject(sid), p = Store.state.profile;
    if (!s || s.zone !== 'specialty' || (p && p.declared) || Store.sub(sid).hinted) return false;
    return ['coban', 'phapluat'].some(f => { const i = this.info(f); return i.n && i.correct / i.n < RULES.hintPct; });
  }
};
