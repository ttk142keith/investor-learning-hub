/* ============ TRÒ CHUYỆN TRÊN PHỐ ============
   Chạm vào nhân vật khác -> nhân vật mình đi lại gần -> gửi lời mời -> bên kia đồng ý thì mở khung chat.
   Đang làm bài kiểm tra thì tự từ chối để không bị làm phiền. Lời nhắn hiện thành bong bóng trên đầu.
   Mỗi lúc chỉ trò chuyện với một người; lịch sử chỉ nằm trong tab đang mở. */
const Chat = (() => {
  let withId = null, ended = false, pendingTo = null, pendingT = 0, rankAt = 0, rankCache = null;
  const nameOf = pid => { const p = Net.peers.get(pid); return p ? p.name : 'Người chơi'; };
  const onMap = () => document.body.dataset.screen === 'scrMap';

  function start() {
    Net.on('peer', p => { City.peerUpsert(p); counts(); });
    Net.on('leave', pid => {
      City.peerRemove(pid); counts();
      if (withId === pid && !ended) { sys(nameOf(pid) + ' đã rời thành phố.'); finish(); }
      if (pendingTo === pid) pendingTo = null;
    });
    Net.on('chat-req', incoming);
    Net.on('chat-acc', m => { if (pendingTo !== m.from) return; clearTimeout(pendingT); pendingTo = null; openWith(m.from); });
    Net.on('chat-dec', m => {
      if (pendingTo !== m.from) return; clearTimeout(pendingT); pendingTo = null;
      toast(esc(nameOf(m.from)) + (m.why === 'busy' ? ' đang làm bài kiểm tra, chưa trò chuyện được.' : ' chưa trò chuyện được lúc này.'));
    });
    Net.on('chat-msg', m => {
      const text = String(m.text || '').slice(0, 200); if (!text) return;
      City.bubble(m.from, text);
      if (withId !== m.from || ended) return;
      line(text, 'them');
      if (!onMap()) toast('<b>' + esc(nameOf(m.from)) + ':</b> ' + esc(text));
    });
    Net.on('chat-end', m => { if (withId === m.from && !ended) { sys(nameOf(m.from) + ' đã kết thúc cuộc trò chuyện.'); finish(); } });

    $('#chatForm').onsubmit = e => { e.preventDefault(); send(); };
    $('#chatX').onclick = close;
    Net.start(state);
  }

  /* Trạng thái gửi cho người khác: tên, trang phục, vị trí, đang ở phố hay đang học */
  function state() {
    const p = Store.state.profile; if (!p) return null;
    const now = Date.now();
    if (!rankCache || now - rankAt > 3000) { rankCache = Game.rank(); rankAt = now; }
    const m = City.me(), study = document.body.dataset.screen === 'scrStudy';
    const r2 = v => Math.round(v * 100) / 100;
    return { name: p.name, gender: p.gender, variant: p.variant, rank: rankCache.idx, outfit: rankCache.outfit,
      x: r2(m.x), z: r2(m.z), h: r2(m.h), scene: study ? 'study' : 'map', sid: study ? Study.current() : null };
  }
  function counts() {
    const c = {}; let online = 0;
    Net.peers.forEach(p => { online++; if (p.scene === 'study' && p.sid) c[p.sid] = (c[p.sid] || 0) + 1; });
    City.setStudyCounts(c);
    const h = $('#hudOnline'); if (h) { const t = online ? online + ' người cùng phố' : ''; if (h.textContent !== t) h.textContent = t; }
  }

  /* Người chơi chạm vào một nhân vật khác */
  function approach(pid) {
    const p = Net.peers.get(pid); if (!p) return;
    if (withId === pid && !ended) { show(); return; }
    if (pendingTo === pid) { toast('Đang chờ ' + esc(p.name) + ' trả lời…'); return; }
    if (Net.chatOff() && !p.bot) {                  // phố trực tuyến: chỉ lại gần, chưa có trò chuyện
      City.walkToPeer(pid, (ok, why) => {
        if (why === 'zone') toast(esc(p.name) + ' đang ở khu CCHN; cổng chưa mở với bạn.');
        else if (ok) toast('Bạn đang đứng cạnh ' + esc(p.name) + '. Tính năng trò chuyện sẽ mở sau.');
      });
      return;
    }
    City.walkToPeer(pid, (ok, why) => {
      if (why === 'zone') { toast(esc(p.name) + ' đang ở khu CCHN; cổng chưa mở với bạn.'); return; }
      if (!ok) { toast(esc(p.name) + ' đã đi chỗ khác. Lại gần rồi chạm lần nữa.'); return; }
      pendingTo = pid; Net.send(pid, 'chat-req');
      toast('Đã mời ' + esc(p.name) + ' trò chuyện…');
      clearTimeout(pendingT); pendingT = setTimeout(() => { if (pendingTo === pid) { pendingTo = null; toast(esc(p.name) + ' chưa trả lời.'); } }, 20000);
    });
  }
  function incoming(m) {
    if (Study.busy()) { Net.send(m.from, 'chat-dec', { why: 'busy' }); return; }
    const nm = nameOf(m.from);
    modal('<h2>' + esc(nm) + ' muốn trò chuyện</h2><p>' + esc(nm) + ' vừa lại gần bạn trên phố.</p><p class="small muted">Lời nhắn không được lưu lại. Đừng chia sẻ mật khẩu, số tài khoản hay thông tin cá nhân.</p>', [
      { label: 'Trò chuyện', primary: true, onClick: () => { if (!Net.peers.has(m.from)) { toast(esc(nm) + ' đã rời thành phố.'); return; } Net.send(m.from, 'chat-acc'); openWith(m.from); } },
      { label: 'Để sau', onClick: () => Net.send(m.from, 'chat-dec') }]);
  }

  function openWith(pid) {
    if (withId && withId !== pid && !ended) Net.send(withId, 'chat-end');
    withId = pid; ended = false;
    $('#chatName').textContent = nameOf(pid);
    $('#chatLog').innerHTML = '';
    $('#chatIn').disabled = false; $('#chatForm button').disabled = false;
    sys('Bắt đầu trò chuyện với ' + nameOf(pid) + '. Lời nhắn không được lưu lại.');
    show(); $('#chatIn').focus();
  }
  function show() { $('#chat').classList.add('on'); }
  function send() {
    const inp = $('#chatIn'), text = inp.value.trim().slice(0, 200);
    if (!text || !withId || ended) return;
    Net.send(withId, 'chat-msg', { text }); line(text, 'me'); City.bubble('me', text); inp.value = '';
  }
  function close() {
    if (withId && !ended) Net.send(withId, 'chat-end');
    withId = null; ended = false; $('#chat').classList.remove('on');
  }
  function finish() { ended = true; $('#chatIn').disabled = true; $('#chatForm button').disabled = true; }
  function line(text, who) {
    const d = document.createElement('div'); d.className = 'cm ' + who; d.textContent = text;
    const log = $('#chatLog'); log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  const sys = t => line(t, 'sys');

  return { start, approach };
})();
