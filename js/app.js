/* ============ ĐIỀU PHỐI MÀN HÌNH ============ */
const App = (() => {
  let onbStage = null, onbG = 'm', onbV = 0, hudStage = null;
  let cloud = null, consent = null;   // cloud = window.Cloud khi có cấu hình Firebase; consent = đồng ý vừa tích ở màn đăng nhập

  function screen(id) {
    ['scrLogin', 'scrOnboard', 'scrMap', 'scrStudy'].forEach(s => { $('#' + s).hidden = s !== id; });
    City.setActive(id === 'scrMap');
    document.body.dataset.screen = id;
  }
  const bootFail = (what, e) => { $('#boot').hidden = false; $('#bootMsg').textContent = what + ': ' + e.message; console.error(e); };

  function boot() {
    Promise.all([Content.load(), window.CloudLoad || Promise.resolve(null)]).then(async ([, c]) => {
      Study.bind();
      cloud = c;
      if (!cloud) {                                   // không tài khoản: như trước
        Store.load(); $('#boot').hidden = true;
        if (!Store.state.profile) onboard(); else enterCity();
        return;
      }
      $('#bootMsg').textContent = 'Đang kiểm tra đăng nhập…';
      const user = await cloud.ready;
      if (!user) { $('#boot').hidden = true; login(); return; }
      await afterSignIn();
    }).catch(e => bootFail('Lỗi khởi động', e));
  }

  /* ---------- Đăng nhập: nút Google → có hồ sơ thì vào thẳng; tài khoản mới thì tuổi + đồng ý ---------- */
  function login() {
    screen('scrLogin');
    $('#lgStart').hidden = false; $('#lgStep1').hidden = true; $('#lgBye').hidden = true; $('#lgErr0').hidden = true;
    $('#lgGoogle').disabled = false;
    $('#lgGoogle').onclick = () => {
      $('#lgGoogle').disabled = true; $('#lgErr0').hidden = true;
      cloud.signInGoogle()
        .then(() => { $('#boot').hidden = false; $('#bootMsg').textContent = 'Đang tải tiến độ…'; return afterSignIn(); })
        .catch(e => { $('#boot').hidden = true; $('#lgGoogle').disabled = false; $('#lgErr0').textContent = 'Đăng nhập không thành công: ' + cloud.errorText(e); $('#lgErr0').hidden = false; console.error(e); });
    };
  }

  /* Thông báo trên thẻ đăng nhập (bị chặn, đóng đăng ký…) rồi quay về nút Google */
  function loginNotice(msg) {
    login(); $('#lgErr0').textContent = msg; $('#lgErr0').hidden = false;
  }

  /* Tài khoản Google chưa có hồ sơ: hỏi tuổi và xin đồng ý trước khi tạo hồ sơ */
  async function consentStep() {
    const C = window.FIREBASE_CONFIG || {};
    if (!(await cloud.signupOpen())) {             // quản trị đã đóng đăng ký mới
      await cloud.discardNew(); Store.useAccount(null);
      loginNotice('Trang đang tạm ngừng nhận tài khoản mới. Tài khoản đăng nhập vừa tạo đã được xoá, không có dữ liệu nào được lưu.');
      return;
    }
    screen('scrLogin');
    $('#lgStart').hidden = true; $('#lgStep1').hidden = false; $('#lgBye').hidden = true;
    $('#lgWho').textContent = cloud.email() || 'Google';
    $('#lgOwner').textContent = C.ownerName || '[Họ và tên chủ trang]';
    $('#lgEmail').textContent = C.contactEmail || '[email liên hệ]';
    $('#lgRegion').textContent = C.region || '[vùng lưu Firestore]';
    const boxes = [$('#lgAgree')];                 // một ô gộp: điều khoản + xử lý dữ liệu + chuyển ra nước ngoài (biên nhận ghi cả ba = true)
    const yearOk = () => { const y = +$('#lgYear').value, now = new Date().getFullYear(); return /^\d{4}$/.test($('#lgYear').value) && y > now - 120 && y <= now; };
    const check = () => { $('#lgErr').hidden = true; $('#lgGo').disabled = !(yearOk() && boxes.every(b => b.checked)); };
    $('#lgYear').oninput = check; boxes.forEach(b => { b.onchange = check; }); check();
    const accept = () => { $('#lgYear').value = ''; consent = { version: cloud.consentVersion }; Store.state = Store.blank(); onboard(); };   // không giữ năm sinh
    // Từ chối (kể cả chưa đủ 18): xoá tài khoản đăng nhập vừa tạo; chưa có dữ liệu học nào trên máy chủ
    const refuse = msg => {
      $('#lgYear').value = ''; boxes.forEach(b => { b.checked = false; }); consent = null;
      cloud.discardNew().finally(() => { Store.useAccount(null); $('#lgStep1').hidden = true; $('#lgBye').hidden = false; $('#lgBye p').textContent = msg || 'Bạn chưa đồng ý nên chưa tạo hồ sơ. Tài khoản đăng nhập vừa tạo đã được xoá, không có dữ liệu học nào được lưu.'; });
    };
    $('#lgNo').onclick = () => refuse();
    $('#lgBack').onclick = () => login();
    const under18 = () => refuse('Trang chỉ dành cho người từ đủ 18 tuổi. Tài khoản đăng nhập vừa tạo đã được xoá, không có dữ liệu nào được lưu.');
    $('#lgGo').onclick = () => {
      const age = new Date().getFullYear() - +$('#lgYear').value;
      if (age < 18) { under18(); return; }
      // Sinh năm (năm nay - 18) thì có thể chưa qua sinh nhật: hỏi thêm
      if (age === 18) { modal('<h2>Bạn đã đủ 18 tuổi chưa?</h2><p>Bạn sinh năm ' + (new Date().getFullYear() - 18) + '. Năm nay bạn đã qua sinh nhật chưa?</p>', [{ label: 'Đã qua sinh nhật', primary: true, onClick: accept }, { label: 'Chưa', onClick: under18 }]); return; }
      accept();
    };
  }

  /* Sau khi đăng nhập: có hồ sơ thì vào phố; chưa có thì hỏi tuổi + đồng ý rồi tạo nhân vật */
  async function afterSignIn() {
    if (await cloud.banned()) {
      const C = window.FIREBASE_CONFIG || {};
      await cloud.signOut(); Store.useAccount(null); $('#boot').hidden = true;
      loginNotice('Tài khoản này đã bị khoá. Cần hỗ trợ, liên hệ ' + (C.contactEmail || 'chủ trang') + '.');
      return;
    }
    Store.useAccount(cloud.uid());
    Store.load();                                   // bộ nhớ đệm của tài khoản này (nếu có)
    let remote;
    try { remote = await cloud.load(); }
    catch (e) {
      if (!Store.state.profile) throw e;            // chưa từng tải về máy này: không vào được khi mất mạng
      toast('Không kết nối được máy chủ. Đang dùng tiến độ đã lưu trên máy này.', 'bad');
      remote = undefined;
    }
    if (remote) { Store.state = remote; Store.save(true); }
    if (remote === null) {                          // tài khoản mới, chưa có hồ sơ
      $('#boot').hidden = true; consentStep(); return;
    }
    if (remote !== undefined) { cloud.startSync(); Store.onSaved = st => cloud.queue(st); }
    $('#boot').hidden = true; enterCity();
    streetNotice();
  }
  /* Người đã đồng ý bản 1.0 (trước khi có phố trực tuyến): báo một lần trên máy này */
  function streetNotice() {
    if (!cloud.street.ready()) return;
    const k = 'gi_street_note_' + cloud.uid();
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; }
    modal('<h2>Phố đã có người thật</h2><p>Từ nay, khi bạn đang mở trang, <b>tên hiển thị, nhân vật, bậc và vị trí trên phố</b> của bạn hiện cho người khác đang online, và bạn cũng thấy họ. Rời trang thì tự xoá, không lưu lại. Email không bao giờ hiện.</p><p class="small muted">Muốn đổi tên hiển thị: Nhà của bạn → Tên hiển thị. Không muốn xuất hiện: Nhà của bạn → Xoá tài khoản.</p>', [{ label: 'Đã hiểu', primary: true }]);
  }

  /* ---------- Tạo nhân vật ---------- */
  function onboard() {
    screen('scrOnboard');
    onbStage = Avatar.stage($('#onbStage'));
    const draw = () => onbStage.show(onbG, 0, { variant: onbV });
    const sw = () => Profile.swatches($('#onbVariant'), onbG, onbV, v => { onbV = v; draw(); });
    $('#onbGender').onclick = e => { const b = e.target.closest('button'); if (!b) return; onbG = b.dataset.g; $$('#onbGender button').forEach(x => x.classList.toggle('on', x === b)); sw(); draw(); };
    // Có tài khoản và trình duyệt này đã có tiến độ chơi không tài khoản: gợi ý đưa vào tài khoản
    const old = cloud ? Store.legacy() : null;
    $('#onbMigrate').hidden = !old;
    if (old) {
      $('#onbMigrateName').textContent = old.profile.name;
      if (!$('#onbName').value) $('#onbName').value = old.profile.name;
      onbG = old.profile.gender; onbV = old.profile.variant;
      $$('#onbGender button').forEach(x => x.classList.toggle('on', x.dataset.g === onbG));
    }
    sw(); draw();
    $('#onbName').oninput = () => { $('#onbErr').hidden = true; };
    $('#onbGo').onclick = async () => {
      const name = $('#onbName').value.trim().slice(0, 24);
      if (!name) { $('#onbErr').textContent = 'Nhập tên hiển thị trước khi vào thành phố.'; $('#onbErr').hidden = false; $('#onbName').focus(); return; }
      const base = old && $('#onbMigrateCb').checked ? JSON.parse(JSON.stringify(old)) : Store.blank();
      base.profile = { name, gender: onbG, variant: onbV, outfit: base.profile ? base.profile.outfit : null, declared: base.profile ? base.profile.declared : false, createdAt: new Date().toISOString() };
      if (cloud) {
        $('#onbGo').disabled = true;
        try { await cloud.create(base, consent.version); }
        catch (e) { $('#onbGo').disabled = false; $('#onbErr').textContent = 'Không tạo được hồ sơ trên máy chủ: ' + (e.code || e.message); $('#onbErr').hidden = false; console.error(e); return; }
        $('#onbGo').disabled = false; consent = null;
        cloud.startSync(); Store.onSaved = st => cloud.queue(st);
        try { localStorage.setItem('gi_street_note_' + cloud.uid(), '1'); } catch (e) { /* đã đọc ở màn đồng ý */ }
      }
      Store.state = base;
      Store.save(true); onbStage.dispose(); onbStage = null; enterCity();
      modal('<h2>Chào ' + esc(name) + '!</h2><p>Đây là phố tài chính của bạn. Mỗi toà nhà là một môn học: <b>mỗi câu trả lời đúng là một viên gạch</b>, đủ gạch thì toà nhà lên tầng.</p><p>Nên bắt đầu ở <b>Quảng trường nền tảng</b> (Cơ bản và Pháp luật). Muốn mở <b>khu chứng chỉ hành nghề</b> phía sau cổng, bạn cần đạt bài kiểm tra của các môn điều kiện.</p>',
        [{ label: 'Bắt đầu', primary: true }]);
    };
  }

  /* ---------- Bản đồ ---------- */
  let cityReady = false;
  function enterCity() {
    screen('scrMap');
    if (!cityReady) {
      City.init($('#mapStage'), $('#mapLabels'), { onPick });
      $('#hudMe').onclick = () => City.walkToHome(() => Profile.open());
      $('#btnList').onclick = () => Profile.list();
      $('#btnZoomIn').onclick = () => City.zoomBy(1 / 1.2);
      $('#btnZoomOut').onclick = () => City.zoomBy(1.2);
      $('#btnRotL').onclick = () => City.rotateBy(-.2);
      $('#btnRotR').onclick = () => City.rotateBy(.2);
      $('#btnView').onclick = () => City.resetView();
      $('#panelX').onclick = () => Profile.close();
      $('#panel').addEventListener('click', e => { if (e.target.id === 'panel') Profile.close(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (!$('#panel').hidden) Profile.close(); } });
      cityReady = true;
      Chat.start();
    }
    City.refresh(); City.setActive(true); hud();
  }
  function onPick(u) {
    if (u.type === 'home') City.walkToHome(() => Profile.open());
    else if (u.type === 'gate') City.walkToGate(gateInfo);
    else if (u.type === 'building') goSubject(u.sid);
    else if (u.type === 'peer') Chat.approach(u.id);
  }
  function goSubject(sid) {
    const s = Content.subject(sid);
    if ((s.zone === 'cchn' || s.zone === 'cchnqlq') && !Game.unlocked(s.zone)) { City.walkToGate(gateInfo); return; }
    City.walkToSid(sid, () => enterBuilding(sid));
  }
  function enterBuilding(sid) {
    if (Game.needsHint(sid)) {
      const s = Content.subject(sid), st = Store.sub(sid);
      modal('<h2>Gợi ý trước khi vào toà ' + esc(s.short) + '</h2><p>Môn này dùng nhiều kiến thức <b>Cơ bản</b> và <b>Pháp luật</b> về chứng khoán. Bạn đã nắm hai môn nền tảng này chưa?</p><p class="small muted">Học theo thứ tự nào cũng được cộng XP và level như nhau.</p>', [
        { label: 'Vào học luôn', primary: true, onClick: () => { st.hinted = true; Store.save(); openStudy(sid); } },
        { label: 'Tôi đã có chứng chỉ', onClick: () => { Store.state.profile.declared = true; Store.save(); openStudy(sid); } },
        { label: 'Về học Cơ bản', onClick: () => { st.hinted = true; Store.save(); goSubject('coban'); } }]);
      return;
    }
    openStudy(sid);
  }
  function openStudy(sid) { screen('scrStudy'); Study.open(sid, () => { enterCity(); }); }

  function gateInfo() {
    const row = (prog, title, master) => {
      const ok = Game.unlocked(prog);
      return '<div class="card"><h3>' + title + ' ' + (ok ? '<span class="chip ok">Đã mở</span>' : '<span class="chip">Khoá</span>') + '</h3><p class="small muted">Mở khi có chứng chỉ môn (đạt bài kiểm tra 50 câu/60 phút) của:</p><ul class="checklist">' +
        RULES.prereq[prog].map(sid => { const i = Game.info(sid); return '<li class="' + (i.passed ? 'done' : '') + '"><button class="linkbtn" data-go="' + esc(sid) + '">' + esc(Content.subject(sid).short) + '</button> ' + (i.passed ? '<span class="chip ok">' + esc(i.best.grade) + '</span>' : '<span class="small muted">chưa đạt</span>') + '</li>'; }).join('') +
        '</ul><p class="small">Đạt cả 2 phần thi để thành <b>' + master + '</b>.</p></div>';
    };
    modal('<h2>Khu chứng chỉ hành nghề</h2>' + row('cchn', 'CCHN Môi giới chứng khoán', 'Bậc thầy Tư vấn đầu tư') + row('cchnqlq', 'CCHN Quản lý quỹ', 'Bậc thầy Quản lý quỹ') +
      '<p class="small muted">Đã có chứng chỉ ngoài đời? Ở bản có tài khoản, admin sẽ duyệt hồ sơ để công nhận chứng chỉ môn.</p>', [{ label: 'Đóng', primary: true }]);
    $$('#modalCard [data-go]').forEach(b => b.onclick = () => { closeModal(); goSubject(b.dataset.go); });
  }

  /* ---------- Thanh trạng thái ---------- */
  function hud() {
    const p = Store.state.profile; if (!p) return;
    const r = Game.rank(), sk = Game.streak();
    $('#hudName').textContent = p.name; $('#hudRank').textContent = r.name;
    $('#hudBarFill').style.width = Math.round((r.idx >= 3 ? 1 : r.toNext) * 100) + '%';
    $('#hudXp').textContent = fmt(Game.totalXp()) + ' XP';
    $('#hudStreak').textContent = 'Chuỗi ' + sk.days + ' ngày';
    $('#hudFloors').textContent = r.reached + '/' + r.total + ' tầng';
    $('#hudAva').textContent = (p.name.trim()[0] || '?').toUpperCase();
  }
  function rankUp(r) {
    modal('<h2>Lên bậc: ' + esc(r.name) + '</h2><div id="ruStage" class="avatar-stage"></div><p>Trang phục mới đã sẵn sàng. Ra phố để xem nhân vật của bạn.</p>', [{ label: 'Tuyệt', primary: true, onClick: () => { st && st.dispose(); } }]);
    const p = Store.state.profile, st = Avatar.stage($('#ruStage')); st.show(p.gender, r.idx, { variant: p.variant, outfit: r.outfit });
    City.setAvatar();
  }
  function unlockedNotice(progs) {
    const names = { cchn: 'Toà Tư vấn đầu tư (CCHN Môi giới)', cchnqlq: 'Toà Quản lý quỹ (CCHN Quản lý quỹ)' };
    setTimeout(() => modal('<h2>Cổng khu CCHN đã mở</h2><p>Bạn đã đủ chứng chỉ môn để vào ' + progs.map(p => '<b>' + names[p] + '</b>').join(' và ') + '.</p>', [{ label: 'Đi xem', primary: true }]), 400);
  }

  /* ---------- Tài khoản (gọi từ Nhà của bạn) ---------- */
  async function signOut() {
    if (!cloud) return;
    await cloud.signOut(); Store.onSaved = null; Store.useAccount(null);
    location.reload();
  }
  /* Xoá tài khoản: gõ XOA, rồi đăng nhập lại bằng Google (Firebase đòi đăng nhập gần đây) */
  function deleteAccount() {
    if (!cloud) return;
    modal('<h2>Xoá tài khoản?</h2><p>Hồ sơ, nhân vật, tiến độ và kết quả thi trên máy chủ sẽ bị xoá ngay và không khôi phục được. Nên <b>xuất dữ liệu ra file</b> trước nếu muốn giữ.</p>' +
      '<label class="fld">Gõ <b>XOA</b> để xác nhận<input id="delTxt" maxlength="3" autocomplete="off"></label>' +
      '<p class="err" id="delErr" hidden></p>',
      [{ label: 'Giữ lại', primary: true },
       { label: 'Xác nhận bằng Google và xoá', onClick: () => {
         if ($('#delTxt').value.trim().toUpperCase() !== 'XOA') { $('#delErr').textContent = 'Gõ XOA vào ô trên trước.'; $('#delErr').hidden = false; return false; }
         $('#delErr').hidden = true;
         cloud.deleteAccount().then(() => {
           Store.onSaved = null; Store.forget(); Store.useAccount(null);
           closeModal(); toast('Đã xoá tài khoản và toàn bộ dữ liệu trên máy chủ.');
           setTimeout(() => location.reload(), 1200);
         }).catch(e => { $('#delErr').textContent = 'Chưa xoá được: ' + cloud.errorText(e); $('#delErr').hidden = false; console.error(e); });
         return false;                                 // giữ hộp thoại tới khi xoá xong
       } }]);
  }

  return {
    boot, hud, rankUp, unlockedNotice, goSubject, signOut, deleteAccount,
    cloud: () => cloud,
    avatarChanged() { City.setAvatar(); hud(); },
    afterDataChange() { City.refresh(); hud(); }
  };
})();
document.addEventListener('DOMContentLoaded', App.boot);
