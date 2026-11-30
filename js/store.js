/* ============ LƯU TRỮ ============
   Không tài khoản: một người dùng, lưu trong localStorage của trình duyệt (một khoá duy nhất).
   Có tài khoản Firebase (js/cloud.js): Store.useAccount(uid) đổi sang khoá riêng của tài khoản
   (bộ nhớ đệm), và mỗi lần lưu thì gọi Store.onSaved để Cloud gửi phần đổi lên Firestore. */
/* ?p=2, ?p=3… mở một nhân vật riêng trong cùng trình duyệt (để thử nhiều người chơi trên một máy) */
const STORE_KEY = (() => { const p = new URLSearchParams(location.search).get('p') || ''; return /^[a-z0-9]{1,8}$/i.test(p) ? 'gi_v1_p' + p : 'gi_v1'; })();
let storeKey = STORE_KEY;
const IMPORT_MAX_BYTES = 5 * 1024 * 1024;   // file sao lưu thật chỉ vài trăm KB

const Store = {
  state: null,
  _t: 0,
  blank() {
    return {
      v: 1,
      profile: null,            // {name, gender:'m'|'f', variant:0..2, outfit:'tvdt'|'qlq'|null, declared:false, createdAt}
      subj: {},                 // sid -> {stats:{qid:{s,c,w}}, maxFloor, read:[chapterNo], tests:[{d,ts,score,n,pass,grade,dev}], hinted, pos}
      days: {},                 // 'YYYY-MM-DD' -> số câu đã làm trong ngày
      mapZoom: 1                // thêm khi dùng: mapAngle (số), practiceMode ('one'|'list')
    };
  },

  /* Kiểm và làm sạch dữ liệu tiến độ, dù đến từ localStorage hay từ file nhập.
     Chỉ giữ trường đã biết, đúng kiểu, trong giới hạn; trường lạ bị bỏ. Trả về { state, errors }.
     Cùng một bộ lọc cho cả hai nguồn: file nhập có lỗi thì từ chối cả file (importJSON);
     dữ liệu đã lưu có lỗi thì bỏ phần lỗi, giữ phần đúng (load). */
  clean(raw) {
    const errors = [], bad = (path, why) => { if (errors.length < 100) errors.push(path + ': ' + why); };
    const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
    const safeKey = k => typeof k === 'string' && k.length <= 40 && /^[A-Za-z0-9_.-]+$/.test(k) && !/^(__proto__|constructor|prototype)$/.test(k);
    const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
    const at = k => String(k).slice(0, 30);
    const DATE = /^\d{4}-\d{2}-\d{2}$/;
    const out = this.blank();
    if (!isObj(raw)) { bad('state', 'không phải dữ liệu tiến độ'); return { state: out, errors }; }

    const p = raw.profile;
    if (p != null) {
      if (!isObj(p) || typeof p.name !== 'string' || !p.name.trim()) bad('profile', 'thiếu tên hoặc sai kiểu');
      else out.profile = {
        name: p.name.trim().slice(0, 24),
        gender: p.gender === 'f' ? 'f' : 'm',                                 // đã bỏ lựa chọn Trung tính
        variant: int(p.variant, 0, 2) ? p.variant : 0,
        outfit: p.outfit === 'tvdt' || p.outfit === 'qlq' ? p.outfit : null,
        declared: p.declared === true,
        createdAt: typeof p.createdAt === 'string' ? p.createdAt.slice(0, 40) : (Number.isFinite(p.createdAt) ? p.createdAt : null)
      };
    }

    if (raw.subj != null && !isObj(raw.subj)) bad('subj', 'sai kiểu');
    else if (raw.subj) Object.keys(raw.subj).forEach(sid => {
      const s = raw.subj[sid], path = 'subj.' + at(sid);
      if (!safeKey(sid) || !isObj(s)) { bad(path, 'không hợp lệ'); return; }
      const o = { stats: {}, maxFloor: 0, read: [], tests: [], hinted: false };
      if (isObj(s.stats)) Object.keys(s.stats).forEach(qid => {
        const v = s.stats[qid];
        if (safeKey(qid) && isObj(v) && int(v.s, 0, 1e6) && int(v.c, 0, 1e6) && int(v.w, 0, 1e6)) o.stats[qid] = { s: v.s, c: v.c, w: v.w };
        else bad(path + '.stats.' + at(qid), 'không hợp lệ');
      });
      else if (s.stats != null) bad(path + '.stats', 'sai kiểu');
      if (s.maxFloor != null) { if (int(s.maxFloor, 0, 100)) o.maxFloor = s.maxFloor; else bad(path + '.maxFloor', 'không hợp lệ'); }
      if (Array.isArray(s.read) && s.read.length <= 1000) s.read.forEach((c, i) => {
        if (int(c, 0, 1e6) || (typeof c === 'string' && c.length <= 20)) o.read.push(c); else bad(path + '.read[' + i + ']', 'không hợp lệ');
      });
      else if (s.read != null) bad(path + '.read', 'sai kiểu hoặc quá dài');
      if (Array.isArray(s.tests) && s.tests.length <= 5000) s.tests.forEach((t, i) => {
        if (isObj(t) && typeof t.d === 'string' && DATE.test(t.d) && Number.isFinite(t.ts) && int(t.n, 1, 1000) && int(t.score, 0, t.n)
            && typeof t.pass === 'boolean' && typeof t.grade === 'string' && t.grade.length <= 30) {
          const x = { d: t.d, ts: t.ts, score: t.score, n: t.n, pass: t.pass, grade: t.grade }; if (t.dev === true) x.dev = true;
          o.tests.push(x);
        } else bad(path + '.tests[' + i + ']', 'không hợp lệ');
      });
      else if (s.tests != null) bad(path + '.tests', 'sai kiểu hoặc quá dài');
      if (s.hinted === true) o.hinted = true;
      if (s.pos != null) { if (int(s.pos, 0, 1e12) || safeKey(s.pos)) o.pos = s.pos; else bad(path + '.pos', 'không hợp lệ'); }
      out.subj[sid] = o;
    });

    if (raw.days != null && !isObj(raw.days)) bad('days', 'sai kiểu');
    else if (raw.days) Object.keys(raw.days).forEach(k => {
      const v = raw.days[k];
      if (DATE.test(k) && int(v, 0, 1e6)) out.days[k] = v; else bad('days.' + at(k), 'không hợp lệ');
    });

    // Cài đặt hiển thị: sai thì dùng mặc định, không tính là lỗi
    if (typeof raw.mapZoom === 'number' && raw.mapZoom >= .55 && raw.mapZoom <= 2.4) out.mapZoom = raw.mapZoom;
    if (Number.isFinite(raw.mapAngle)) out.mapAngle = raw.mapAngle;
    if (raw.practiceMode === 'one' || raw.practiceMode === 'list') out.practiceMode = raw.practiceMode;
    return { state: out, errors };
  },

  onSaved: null,              // (state) => void; Cloud gắn vào sau khi đã có hồ sơ trên máy chủ
  /* Chuyển sang bộ nhớ đệm của một tài khoản; null = về khoá không tài khoản */
  useAccount(uid) { storeKey = uid ? 'gi_v1_u_' + String(uid).replace(/[^A-Za-z0-9]/g, '').slice(0, 64) : STORE_KEY; },
  /* Tiến độ đã có trên trình duyệt này khi chơi không tài khoản (để đưa vào tài khoản mới) */
  legacy() {
    try { const raw = JSON.parse(localStorage.getItem(STORE_KEY)); if (!raw) return null; const r = this.clean(raw); return r.state.profile ? r.state : null; } catch (e) { return null; }
  },
  /* Xoá bộ nhớ đệm của tài khoản hiện tại (khi xoá tài khoản) */
  forget() { try { localStorage.removeItem(storeKey); } catch (e) { /* bỏ qua */ } },

  load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(storeKey)); } catch (e) { raw = null; }
    const r = raw == null ? { state: this.blank(), errors: [] } : this.clean(raw);
    if (r.errors.length) console.warn('Đã bỏ qua phần dữ liệu đã lưu không hợp lệ:', r.errors);
    this.state = r.state;
    return this.state;
  },
  /* Ghi trễ 300ms để gộp nhiều thay đổi liên tiếp */
  save(now) {
    clearTimeout(this._t);
    const write = () => {
      try { localStorage.setItem(storeKey, JSON.stringify(this.state)); } catch (e) { if (!this.onSaved) toast('Không lưu được tiến độ: bộ nhớ trình duyệt bị chặn hoặc đầy.', 'bad'); }
      if (this.onSaved) this.onSaved(this.state);
    };
    if (now) write(); else this._t = setTimeout(write, 300);
  },
  sub(sid) {
    const s = this.state.subj;
    if (!s[sid]) s[sid] = { stats: {}, maxFloor: 0, read: [], tests: [], hinted: false };
    return s[sid];
  },
  reset() { this.state = this.blank(); this.save(true); },
  exportJSON() { return JSON.stringify({ app: 'GameInvestor', exported: new Date().toISOString(), state: this.state }, null, 1); },
  /* Nhập file sao lưu: chỉ nhận khi MỌI mục đều hợp lệ; có lỗi thì không đổi gì */
  importJSON(text) {
    if (typeof text !== 'string' || text.length > IMPORT_MAX_BYTES) throw new Error('File quá lớn, không phải bản sao lưu của Game Investor.');
    let o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('File không đọc được: không phải dữ liệu JSON.'); }
    if (!o || o.app !== 'GameInvestor' || !o.state) throw new Error('File không phải bản sao lưu của Game Investor.');
    const r = this.clean(o.state);
    if (r.errors.length) throw new Error('File sao lưu có mục không hợp lệ (' + r.errors.slice(0, 3).join('; ') + (r.errors.length > 3 ? '; …' : '') + '). Chưa nhập gì.');
    if (!r.state.profile) throw new Error('File sao lưu không có nhân vật. Chưa nhập gì.');
    this.state = r.state; this.save(true);
  }
};
window.addEventListener('beforeunload', () => Store.state && Store.save(true));
