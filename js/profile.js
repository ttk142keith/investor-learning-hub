/* ============ NHÀ CỦA BẠN (hồ sơ) + DANH SÁCH TOÀ NHÀ ============ */
const Profile = (() => {
  let stage = null;

  function open() {
    const p = Store.state.profile, r = Game.rank(), sk = Game.streak();
    const certs = Content.subjects.map(s => ({ s, i: Game.info(s.id) }));
    const masterNames = { tvdt: 'Bậc thầy Tư vấn đầu tư', qlq: 'Bậc thầy Quản lý quỹ' };
    $('#panelBody').innerHTML =
      '<div id="pfStage" class="room-stage" title="Kéo ngang để xoay căn phòng"></div><div class="pf-top"><div class="pf-info">' +
      '<h2>' + esc(p.name) + '</h2><p class="rank-name">' + esc(r.name) + '</p>' +
      '<div class="stats">' + [['Tổng XP', fmt(Game.totalXp())], ['Tầng đã xây', r.reached + '/' + r.total], ['Chuỗi ngày', sk.days + ' ngày'], ['Hôm nay', sk.today + ' câu']].map(([l, v]) => '<div class="stat"><small>' + l + '</small><b>' + v + '</b></div>').join('') + '</div>' +
      (r.idx < 4 ? '<p class="small muted">Bậc tiếp theo khi đạt ' + Math.round((RULES.rankPct[Math.min(r.idx + 1, 3)] || 1) * 100) + '% tổng số tầng' + (r.idx === 3 ? '; Bậc thầy cần đạt cả hai phần thi CCHN.' : '.') + '</p>' : '') +
      (r.masters.length > 1 ? '<div class="fld">Trang phục Bậc thầy<div class="seg" id="pfOutfit">' + r.masters.map(m => '<button data-o="' + m + '"' + (r.outfit === m ? ' class="on"' : '') + '>' + masterNames[m] + '</button>').join('') + '</div></div>' : '') +
      '</div></div>' +
      '<h3>Nhân vật</h3><div class="fld"><div class="seg" id="pfGender">' + [['m', 'Nam'], ['f', 'Nữ']].map(([g, l]) => '<button data-g="' + g + '"' + (p.gender === g ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div></div>' +
      '<div class="fld">Màu áo (bậc Tập sự, Chuyên viên)<div class="swatches" id="pfVariant"></div></div>' +
      '<label class="fld">Tên hiển thị<span class="small muted"> · hiện trên đầu nhân vật, người khác trên phố đều thấy</span><input id="pfName" maxlength="24" autocomplete="nickname" value="' + esc(p.name) + '"></label>' +
      '<h3>Chứng chỉ và tiến độ từng môn</h3><table class="tbl"><tr><th>Môn</th><th>Tầng</th><th>Chứng chỉ</th></tr>' +
      certs.map(({ s, i }) => '<tr><td>' + esc(s.short) + '</td><td class="num">' + i.floor + '/' + i.L + '</td><td>' + (i.best && i.best.pass ? '<span class="chip ok">' + esc(i.best.grade) + '</span>' : '<span class="muted small">chưa</span>') + '</td></tr>').join('') + '</table>' +
      '<h3>Thiết lập</h3>' +
      '<label class="check"><input type="checkbox" id="pfDeclared"' + (p.declared ? ' checked' : '') + '> Tôi đã có chứng chỉ chuyên môn Cơ bản và Pháp luật (tắt lời nhắc học môn nền tảng; không cộng XP hay level)</label>' +
      '<div class="row"><button class="btn" id="pfExport">Xuất dữ liệu ra file</button><label class="btn">Nhập dữ liệu từ file<input type="file" id="pfImport" accept=".json" hidden></label></div>' +
      (App.cloud() ? '<h3>Tài khoản</h3><p class="small muted">Đăng nhập bằng Google: <b>' + esc(App.cloud().email()) + '</b>. Tiến độ được lưu lên máy chủ và học tiếp được trên máy khác.</p>' +
        '<div class="row"><button class="btn" id="pfSignOut">Đăng xuất</button><button class="btn danger" id="pfDelete">Xoá tài khoản</button>' +
        (App.cloud().isAdmin() ? '<button class="btn primary" id="pfAdmin">Quản trị</button>' : '') + '</div>' : '') +
      (LOCAL_DEV ? '<details class="dev"><summary>Chế độ thử (chỉ để kiểm tra bản local)</summary><p class="small muted">Tự cộng tiến độ để xem nhanh các bậc, tầng và cổng CCHN. Kết quả thi tạo ra ở đây được đánh dấu "(thử)".</p><div class="row">' +
      '<button class="btn" data-dev="q40">+40 câu đúng mỗi môn</button><button class="btn" data-dev="cccm">Đạt kiểm tra 5 môn điều kiện</button>' +
      '<button class="btn" data-dev="cchn">Đạt 2 phần thi CCHN Môi giới</button><button class="btn" data-dev="cchnqlq">Đạt 2 phần thi CCHN QLQ</button>' +
      '<button class="btn" data-dev="bots">' + (Bots.active() ? 'Bỏ nhân vật mô phỏng' : 'Thêm 3 nhân vật mô phỏng') + '</button>' +
      '<button class="btn danger" data-dev="reset">Xoá toàn bộ dữ liệu</button></div></details>' : '');   // Chế độ thử chỉ khi chạy trên máy
    $('#panel').hidden = false;
    if (stage) stage.dispose();
    stage = Avatar.room($('#pfStage')); drawAvatar();
    swatches($('#pfVariant'), p.gender, p.variant, v => { p.variant = v; Store.save(); drawAvatar(); App.avatarChanged(); });
    $('#pfGender').onclick = e => { const b = e.target.closest('button'); if (!b) return; p.gender = b.dataset.g; $$('#pfGender button').forEach(x => x.classList.toggle('on', x === b)); swatches($('#pfVariant'), p.gender, p.variant, v => { p.variant = v; Store.save(); drawAvatar(); App.avatarChanged(); }); Store.save(); drawAvatar(); App.avatarChanged(); };
    const po = $('#pfOutfit'); if (po) po.onclick = e => { const b = e.target.closest('button'); if (!b) return; p.outfit = b.dataset.o; Store.save(); open(); App.avatarChanged(); };
    $('#pfName').onchange = e => {
      const v = e.target.value.trim().slice(0, 24);
      if (!v) { e.target.value = p.name; toast('Tên hiển thị không được để trống.', 'bad'); return; }
      if (v === p.name) return;
      p.name = v; e.target.value = v; Store.save(true); $('#panelBody h2').textContent = v; App.avatarChanged();
      toast('Đã đổi tên hiển thị. Người khác trên phố sẽ thấy tên mới.');
    };
    $('#pfDeclared').onchange = e => { p.declared = e.target.checked; Store.save(); };
    $('#pfExport').onclick = exportFile;
    $('#pfImport').onchange = e => { importFile(e.target.files[0]); e.target.value = ''; };
    $$('[data-dev]').forEach(b => b.onclick = () => dev(b.dataset.dev));
    if ($('#pfSignOut')) {
      $('#pfSignOut').onclick = () => App.signOut().catch(e => toast('Chưa đăng xuất được: ' + esc(e.message), 'bad'));
      $('#pfDelete').onclick = () => { close(); App.deleteAccount(); };
      if ($('#pfAdmin')) $('#pfAdmin').onclick = () => adminPanel();
    }
  }
  function drawAvatar() { const p = Store.state.profile, r = Game.rank(); stage.show(p.gender, r.idx, { variant: p.variant, outfit: r.outfit }); }
  function close() { $('#panel').hidden = true; if (stage) { stage.dispose(); stage = null; } }

  function swatches(el, g, cur, onPick) {
    const C = Avatar.TEE[g] || Avatar.TEE.m;   // cùng màu áo phông của nhân vật (js/avatar.js)
    el.innerHTML = C.map((c, i) => '<button class="sw' + (i === cur ? ' on' : '') + '" data-v="' + i + '" aria-label="Màu ' + (i + 1) + '"></button>').join('');
    $$('.sw', el).forEach((b, i) => { b.style.background = C[i]; });   // tô màu bằng JS, không dùng thuộc tính style= (CSP chặn)
    el.onclick = e => { const b = e.target.closest('.sw'); if (!b) return; $$('.sw', el).forEach(x => x.classList.toggle('on', x === b)); onPick(+b.dataset.v); };
  }

  function exportFile() {
    const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'GameInvestor-' + vnDate() + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function importFile(f) {
    if (!f) return;
    if (f.size > IMPORT_MAX_BYTES) { toast('File quá lớn, không phải bản sao lưu của Game Investor.', 'bad'); return; }
    f.text().then(t => { try { Store.importJSON(t); close(); App.afterDataChange(); toast('Đã nhập dữ liệu.'); } catch (e) { toast(esc(e.message), 'bad'); } });
  }

  function dev(kind) {
    if (!LOCAL_DEV) return;
    if (kind === 'bots') {
      if (Bots.active()) { Bots.remove(); toast('Đã bỏ nhân vật mô phỏng.'); } else { Bots.add(3); toast('Đã thêm 3 nhân vật mô phỏng. Chạm vào họ để trò chuyện.'); }
      close(); return;
    }
    if (kind === 'reset') {
      modal('<h2>Xoá toàn bộ dữ liệu?</h2><p>Nhân vật, tiến độ và kết quả thi trên trình duyệt này sẽ bị xoá và không khôi phục được (trừ khi bạn đã xuất ra file).</p>',
        [{ label: 'Giữ lại', primary: true }, { label: 'Xoá hết', onClick: () => { Store.reset(); close(); location.reload(); } }]);
      return;
    }
    if (kind === 'q40') Content.subjects.forEach(s => {
      const st = Store.sub(s.id).stats; let k = 0;
      Content.questions(s.id).forEach(q => { if (k < 40 && !(st[q.id] && st[q.id].c > 0)) { st[q.id] = { s: 1, c: 1, w: 0 }; k++; } });
    });
    const pass = sid => { const n = Math.min(Game.examCfg(sid).n, Content.questions(sid).length); Game.recordTest(sid, Math.ceil(n * .8), n, true); };
    if (kind === 'cccm') RULES.prereq.cchnqlq.forEach(pass);
    if (kind === 'cchn' || kind === 'cchnqlq') {
      if (!Game.unlocked(kind)) { toast('Cần mở khoá khu này trước: bấm "Đạt kiểm tra 5 môn điều kiện".', 'bad'); return; }
      Content.subjects.filter(s => s.program === kind).forEach(s => pass(s.id));
    }
    Content.subjects.forEach(s => Game.commitFloor(s.id));
    Store.save(true); App.afterDataChange(); open(); toast('Đã cập nhật tiến độ thử.');
  }

  /* ---------- Quản trị (chỉ email quản trị; luật máy chủ kiểm lại mọi thao tác) ---------- */
  async function adminPanel() {
    const C = App.cloud(), A = C.admin, me = C.uid();
    if (stage) { stage.dispose(); stage = null; }
    $('#panelBody').innerHTML = '<h2>Quản trị</h2><p class="muted">Đang tải…</p>';
    $('#panel').hidden = false;
    let d;
    try { d = await A.overview(); }
    catch (e) { $('#panelBody').innerHTML = '<h2>Quản trị</h2><p class="err">Không tải được: ' + esc(C.errorText(e)) + '</p><p class="small muted">Nếu báo "không có quyền": dán lại firebase/firestore.rules mới nhất vào Firebase Console → Firestore → Rules → Publish.</p>'; return; }
    const day = s => s ? new Date(s).toLocaleDateString('vi-VN') : '—';
    const nBan = d.users.filter(u => u.banned).length;
    $('#panelBody').innerHTML = '<h2>Quản trị</h2>' +
      '<div class="stats">' + [['Hồ sơ', fmt(d.count)], ['Bị chặn', fmt(nBan)], ['Đăng ký mới', d.signupOpen ? 'Đang mở' : 'Đang đóng']].map(([l, v]) => '<div class="stat"><small>' + l + '</small><b>' + v + '</b></div>').join('') + '</div>' +
      '<div class="row"><button class="btn' + (d.signupOpen ? ' danger' : ' primary') + '" id="adSignup">' + (d.signupOpen ? 'Đóng đăng ký mới' : 'Mở lại đăng ký mới') + '</button><button class="btn" id="adReload">Tải lại</button></div>' +
      '<p class="small muted"><b>Đóng đăng ký:</b> người đã có hồ sơ vẫn vào bình thường; tài khoản mới bị từ chối. <b>Chặn:</b> không vào được, không hiện trên phố. <b>Xoá dữ liệu:</b> xoá hồ sơ và tiến độ; người đó đăng nhập lại sẽ phải tạo hồ sơ mới (muốn ngăn hẳn thì Chặn). ' +
      'Tài khoản đăng nhập (email) xem và xoá ở Firebase Console → Authentication → Users; cột Mã khớp với cột User UID ở đó.</p>' +
      '<label class="fld">Tìm theo tên<input id="adFind" autocomplete="off"></label>' +
      '<table class="tbl" id="adTbl"><tr><th>Tên</th><th>Mã</th><th>Tạo</th><th>Hoạt động</th><th></th></tr>' +
      d.users.map(u => '<tr data-name="' + esc(fold(u.name)) + '"><td>' + esc(u.name) + (u.banned ? ' <span class="chip">Chặn</span>' : '') + (u.uid === me ? ' <span class="chip ok">Bạn</span>' : '') + '</td>' +
        '<td class="small muted">' + esc(u.uid.slice(0, 6)) + '…</td><td class="small">' + day(u.createdAt) + '</td><td class="small">' + day(u.updatedAt) + '</td><td>' +
        (u.uid === me ? '' : '<button class="btn" data-ban="' + esc(u.uid) + '" data-nm="' + esc(u.name) + '">' + (u.banned ? 'Bỏ chặn' : 'Chặn') + '</button>' +
          (u.noProfile ? '' : ' <button class="btn danger" data-del="' + esc(u.uid) + '" data-nm="' + esc(u.name) + '">Xoá dữ liệu</button>')) +
        '</td></tr>').join('') + '</table>' +
      (d.count > d.users.filter(u => !u.noProfile).length ? '<p class="small muted">Đang hiện 300 hồ sơ mới nhất.</p>' : '');

    const run = (p, ok) => p.then(() => { toast(ok); adminPanel(); }).catch(e => toast('Chưa làm được: ' + esc(C.errorText(e)), 'bad'));
    $('#adReload').onclick = () => adminPanel();
    $('#adSignup').onclick = () => run(A.setSignupOpen(!d.signupOpen), d.signupOpen ? 'Đã đóng đăng ký mới.' : 'Đã mở lại đăng ký mới.');
    $('#adFind').oninput = e => { const q = fold(e.target.value.trim()); $$('#adTbl tr[data-name]').forEach(r => { r.hidden = !!q && r.dataset.name.indexOf(q) < 0; }); };
    $$('[data-ban]').forEach(b => b.onclick = () => {
      const u = d.users.find(x => x.uid === b.dataset.ban), nm = b.dataset.nm;
      if (u.banned) { run(A.unban(u.uid), 'Đã bỏ chặn ' + esc(nm) + '.'); return; }
      modal('<h2>Chặn ' + esc(nm) + '?</h2><p>Người này không vào được trang, không hiện trên phố. Dữ liệu vẫn giữ; bỏ chặn được bất cứ lúc nào.</p>',
        [{ label: 'Không', primary: true }, { label: 'Chặn', onClick: () => run(A.ban(u.uid, nm), 'Đã chặn ' + esc(nm) + '.') }]);
    });
    $$('[data-del]').forEach(b => b.onclick = () => {
      const nm = b.dataset.nm;
      modal('<h2>Xoá dữ liệu của ' + esc(nm) + '?</h2><p>Hồ sơ, nhân vật, tiến độ và kết quả thi bị xoá ngay, <b>không khôi phục được</b>. Tài khoản đăng nhập Google vẫn còn trong Firebase Auth (xoá ở Console nếu muốn).</p>',
        [{ label: 'Giữ lại', primary: true }, { label: 'Xoá dữ liệu', onClick: () => run(A.deleteData(b.dataset.del), 'Đã xoá dữ liệu của ' + esc(nm) + '.') }]);
    });
  }

  /* Danh sách toà nhà: lối đi nhanh, dùng được bằng bàn phím */
  function list() {
    const open1 = { cchn: Game.unlocked('cchn'), cchnqlq: Game.unlocked('cchnqlq') };
    const groups = [['foundation', 'Quảng trường nền tảng'], ['specialty', 'Khu chuyên môn'], ['cchn', 'Toà Tư vấn đầu tư (CCHN Môi giới)'], ['cchnqlq', 'Toà Quản lý quỹ (CCHN QLQ)']];
    $('#panelBody').innerHTML = '<h2>Danh sách toà nhà</h2>' + groups.map(([z, title]) => {
      const ss = Content.subjects.filter(s => s.zone === z); if (!ss.length) return '';
      const locked = (z === 'cchn' && !open1.cchn) || (z === 'cchnqlq' && !open1.cchnqlq);
      return '<h3>' + title + (locked ? ' <span class="chip">Khoá</span>' : '') + '</h3><div class="blist">' + ss.map(s => {
        const i = Game.info(s.id);
        return '<button class="bitem" data-sid="' + esc(s.id) + '"><b>' + esc(s.short) + '</b><span class="small muted">' + esc(s.name) + '</span><span>' + (locked ? 'Chưa mở' : 'Tầng ' + i.floor + '/' + i.L) + (i.best && i.best.pass ? ' · <span class="chip ok">' + esc(i.best.grade) + '</span>' : '') + '</span></button>';
      }).join('') + '</div>';
    }).join('');
    $('#panel').hidden = false;
    $$('.bitem').forEach(b => b.onclick = () => { close(); App.goSubject(b.dataset.sid); });
  }

  return { open, close, list, swatches };
})();
