/* ============ NỘI DUNG ============
   Nạp các file content/*.js (do tools/lay-noi-dung.ps1 sao chép từ app cũ) bằng thẻ <script>,
   nên mở index.html trực tiếp (nháy đúp) vẫn chạy. Giai đoạn 2: thay phần load() bằng truy vấn Supabase. */
window.GI_SRC = { data: {} };

const Content = {
  subjects: [],   // [{id, program, name, short, zone}]
  data: {},       // sid -> {questions, chapters, marks, formulas, review}
  manifest: null,

  load() {
    return loadScript('content/manifest.js')
      .then(() => Promise.all(GI_SRC.manifest.files.map(f => loadScript('content/' + f))))
      .then(() => { this.build(); this.manifest = GI_SRC.manifest; });
  },

  build() {
    const D = GI_SRC.data;
    const clone = x => JSON.parse(JSON.stringify(x));
    // Bỏ câu có cờ hidden (đề lỗi, chờ tài liệu gốc) như app cũ
    Object.keys(D).forEach(k => { D[k].questions = (D[k].questions || []).filter(q => !q.hidden); });
    const subs = GI_SRC.subjects.map(s => ({ id: s.id, name: s.name, aiBank: !!s.aiBank, program: 'cccm' }));

    // CCHN Môi giới
    const C = GI_SRC.cchn || {};
    const hide = arr => (arr || []).filter(q => !q.hidden);
    D['cchn-luat'] = { questions: hide(C.luatQuestions), chapters: C.luatChapters || [], marks: C.luatMarks || [], formulas: [], review: C.review || null };
    D['cchn-chuyenmon'] = { questions: hide(C.cmQuestions), chapters: C.cmChapters || [], marks: C.cmMarks || [], formulas: C.formulas || [], review: C.review || null };
    subs.push({ id: 'cchn-luat', program: 'cchn', name: 'CCHN Môi giới · Pháp luật về chứng khoán và TTCK Việt Nam' },
              { id: 'cchn-chuyenmon', program: 'cchn', name: 'CCHN Môi giới · Chuyên môn (Môi giới & Phân tích)' });

    // CCHN Quản lý quỹ: dựng theo đúng công thức của app cũ (bộ Luật lọc từ CCHN Luật + câu thêm; Chuyên môn = môn Quản lý quỹ + bài tập liên môn)
    const Q = GI_SRC.cchnqlq;
    if (Q && Q.luat) {
      const L = Q.luat, bank = sid => (D[sid] && D[sid].questions) || [];
      const luatQ = bank('cchn-luat').filter(q => (L.excludeTopics || []).indexOf(q.topic) < 0 || (L.keepIds || []).indexOf(q.id) >= 0).map(clone);
      (L.add || []).forEach(q => luatQ.push(Object.assign({ verified: false, suspect: false, confidence: 'high', legalCheck: false, sources: ['Đề CCHN QLQ 04/2026'], origNum: null }, q)));
      D['cchnqlq-luat'] = { questions: luatQ, chapters: D['cchn-luat'].chapters, marks: (Q.marksExtra || []).concat(D['cchn-luat'].marks), formulas: [], review: Q.review || null };
      const cmQ = bank('quanlyquy').map(clone);
      (Q.cmImport || []).forEach(m => {
        const src = bank(m.from).find(x => x.id === m.id);
        if (!src) { console.warn('CCHN QLQ: không thấy câu nguồn', m.from, m.id); return; }
        cmQ.push(Object.assign(clone(src), { id: m.newId, topic: m.topic, sources: [m.label + ' #' + m.id] }, m.patch || {}));
      });
      D['cchnqlq-cm'] = { questions: cmQ, chapters: (D.quanlyquy || {}).chapters || [], marks: [], formulas: Q.formulas || [], review: Q.review || null };
      subs.push({ id: 'cchnqlq-luat', program: 'cchnqlq', name: 'CCHN Quản lý quỹ · Pháp luật về chứng khoán và TTCK Việt Nam' },
                { id: 'cchnqlq-cm', program: 'cchnqlq', name: 'CCHN Quản lý quỹ · Chuyên môn quản lý quỹ' });
    }
    Object.keys(D).forEach(k => { const d = D[k]; d.chapters = d.chapters || []; d.marks = d.marks || []; d.formulas = d.formulas || []; });
    subs.forEach(s => { s.short = SHORT_NAME[s.id] || s.name; s.zone = zoneOf(s.id, s.program); });
    this.subjects = subs.filter(s => D[s.id]);
    this.data = D;
  },

  subject(sid) { return this.subjects.find(s => s.id === sid); },
  questions(sid) { return (this.data[sid] && this.data[sid].questions) || []; }
};

const SHORT_NAME = {
  coban: 'Cơ bản', phapluat: 'Pháp luật', moigioi: 'Môi giới', phantich: 'Phân tích đầu tư', baolanh: 'Bảo lãnh',
  bctc: 'Phân tích BCTC', quanlyquy: 'Quản lý quỹ', qtct: 'Quản trị công ty', phaisinh: 'Phái sinh',
  'cchn-luat': 'Luật · CCHN MG', 'cchn-chuyenmon': 'Chuyên môn · CCHN MG', 'cchnqlq-luat': 'Luật · CCHN QLQ', 'cchnqlq-cm': 'Chuyên môn · CCHN QLQ'
};
function zoneOf(id, program) {
  if (program === 'cchn') return 'cchn';
  if (program === 'cchnqlq') return 'cchnqlq';
  return (id === 'coban' || id === 'phapluat') ? 'foundation' : 'specialty';
}
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src + ASSET_V; s.onload = res; s.onerror = () => rej(new Error('Không tải được ' + src));
    document.head.appendChild(s);
  });
}
