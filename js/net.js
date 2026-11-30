/* ============ NHIỀU NGƯỜI CHƠI ============
   Bản local (giai đoạn 1): các tab/cửa sổ trên CÙNG MỘT MÁY, cùng địa chỉ http://localhost:8124,
   thấy nhau qua BroadcastChannel. Mỗi tab là một người chơi; mở thêm tab ?p=2, ?p=3… để có
   nhân vật riêng (xem store.js). Giai đoạn 2: thay "kênh" bằng Supabase Realtime (presence +
   broadcast) và giữ nguyên API Net.on / Net.send.
   Tin nhắn không được lưu ở đâu cả, chỉ nằm trong bộ nhớ của tab đang mở.

   Gói tin: {t, from, to?, …}
     state    vị trí và trang phục (gửi khi đổi, tối thiểu 2 giây/lần)
     hello    vừa vào phố, nhờ mọi người gửi lại state · bye  rời phố
     chat-req / chat-acc / chat-dec / chat-msg {text} / chat-end */
/* Có tài khoản Firebase và đã cấu hình databaseURL: dùng "phố trực tuyến" (Cloud.street, Realtime Database)
   thay cho BroadcastChannel, để người ở máy khác cũng thấy nhau. Chế độ này chỉ có vị trí và nhân vật,
   CHƯA có trò chuyện (chờ ý kiến pháp lý). Trạng thái chỉ gửi khi đổi, tối đa 2 giây một lần; máy chủ tự
   xoá người rời trang, nên không cần gói hello/bye và không tự bỏ người đứng yên. */
const Net = (() => {
  const id = 'u' + Math.random().toString(36).slice(2, 10);
  const peers = new Map(), handlers = {};
  let ch = null, getState = null, lastSent = '', lastAt = 0, started = false, cloud = false;
  const emit = (e, x) => (handlers[e] || []).forEach(f => { try { f(x); } catch (err) { console.error(err); } });

  function post(msg) {
    msg.from = id;
    if (msg.to && Bots.has(msg.to)) { Bots.handle(msg); return; }
    if (cloud) { if (msg.t === 'state' && msg.s) Cloud.street.send(msg.s); return; }   // chỉ gửi vị trí; không chat
    if (ch) ch.postMessage(msg);
  }
  function receive(msg) {
    if (!msg || typeof msg.t !== 'string' || msg.from === id || (msg.to && msg.to !== id)) return;
    if (msg.t === 'state' && msg.s) {
      const isNew = !peers.has(msg.from);
      const p = Object.assign(peers.get(msg.from) || {}, clean(msg.s), { id: msg.from, last: Date.now(), bot: !!msg.bot });
      peers.set(msg.from, p); emit('peer', p);
      if (isNew && !msg.bot && !cloud) sendState(true);
      return;
    }
    if (msg.t === 'hello') { sendState(true); return; }   // người mới vào phố: gửi lại state của mình
    if (!peers.has(msg.from)) return;               // chưa biết là ai thì bỏ qua
    if (msg.t === 'bye') { drop(msg.from); return; }
    if (msg.t.indexOf('chat-') === 0) emit(msg.t, msg);
  }
  /* Chỉ nhận các trường cần thiết, đúng kiểu */
  function clean(s) {
    const num = v => Number.isFinite(+v) ? +v : 0;
    return {
      name: String(s.name || 'Người chơi').slice(0, 24), gender: s.gender === 'f' ? 'f' : 'm',
      variant: Math.max(0, Math.min(2, num(s.variant) | 0)), rank: Math.max(0, Math.min(4, num(s.rank) | 0)),
      outfit: s.outfit === 'qlq' || s.outfit === 'tvdt' ? s.outfit : null,
      x: num(s.x), z: num(s.z), h: num(s.h), scene: s.scene === 'study' ? 'study' : 'map', sid: s.scene === 'study' ? String(s.sid || '') : null
    };
  }
  function drop(pid) { if (peers.delete(pid)) emit('leave', pid); }
  function sendState(force) {
    if (!getState) return; const s = getState(); if (!s) return;
    const j = JSON.stringify(s), now = Date.now();
    if (cloud) { if (j === lastSent || (!force && now - lastAt < 2000)) return; }   // chỉ khi đổi, tối đa 2 giây/lần
    else if (!force && j === lastSent && now - lastAt < 2000) return;
    lastSent = j; lastAt = now; post({ t: 'state', s });
  }
  function start(stateFn) {
    if (started) return; started = true; getState = stateFn;
    cloud = !!(window.Cloud && Cloud.street && Cloud.street.ready());
    if (cloud) {
      Cloud.street.join(
        (pid, s) => receive({ t: 'state', from: pid, s }),
        pid => drop(pid)
      ).catch(e => { console.warn('Không vào được phố trực tuyến:', e); });
      window.addEventListener('pagehide', () => Cloud.street.leave());
    } else {
      if ('BroadcastChannel' in window) { try { ch = new BroadcastChannel('game-investor-city'); ch.onmessage = e => receive(e.data); } catch (e) { ch = null; } }
      post({ t: 'hello' });
      window.addEventListener('pagehide', () => post({ t: 'bye' }));
    }
    sendState(true);
    setInterval(() => {
      sendState(false);
      if (cloud) return;
      const now = Date.now(); peers.forEach((p, k) => { if (!p.bot && now - p.last > 6000) drop(k); });
    }, 200);
  }
  function on(e, f) { (handlers[e] = handlers[e] || []).push(f); }

  return {
    id, peers, on, start, drop, sendState, receive,
    send: (to, t, data) => post(Object.assign({ t, to }, data || {})),
    online: () => !!ch || cloud,
    chatOff: () => cloud            // phố trực tuyến chưa có trò chuyện
  };
})();

/* ============ NHÂN VẬT MÔ PHỎNG (Chế độ thử) ============
   Vài nhân vật tự đi lại giữa các toà, thỉnh thoảng vào học, trả lời trò chuyện bằng câu soạn sẵn.
   Chỉ có trong tab đang mở, để xem nhanh cảnh nhiều người mà không cần mở thêm tab. */
const Bots = (() => {
  const list = new Map(); let timer = 0;
  const NAMES = ['Minh An', 'Thu Hà', 'Quốc Bảo', 'Lan Chi', 'Đức Huy'];
  const LINES = [
    'Chào bạn! Mình đang ôn {mon}.',
    'Bạn ôn tới tầng mấy rồi?',
    'Phần mốc số với tỉ lệ sở hữu khó nhớ thật.',
    'Mình hay làm lại câu sai vào buổi tối, nhớ lâu hơn.',
    'Đạt đủ 4 môn điều kiện là mở được cổng CCHN đó, cố lên!',
    'Mình đi làm thêm vài câu luyện đề đây, hẹn gặp lại nhé!'
  ];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function add(n) {
    const spots = City.spots();
    for (let i = 0; i < n; i++) {
      const bid = 'bot' + i + Math.random().toString(36).slice(2, 6), sp = pick(spots), g = pick(['m', 'f']);
      list.set(bid, { id: bid, s: { name: NAMES[i % NAMES.length] + ' (mô phỏng)', gender: g, variant: i % 3, rank: Math.floor(rnd(0, 4)), outfit: null, x: sp.x, z: sp.z, h: 0, scene: 'map', sid: null },
        tgt: null, wait: rnd(.5, 3), study: 0, chat: null, line: 0, mon: 'Cơ bản' });
    }
    if (!timer) timer = setInterval(step, 100);
    step();
  }
  function step() {
    const dt = .1, spots = City.spots();
    list.forEach(b => {
      const s = b.s;
      if (b.chat) { /* đứng yên khi đang trò chuyện */ }
      else if (s.scene === 'study') { b.study -= dt; if (b.study <= 0) { s.scene = 'map'; s.sid = null; b.wait = rnd(1, 3); } }
      else if (b.tgt) {
        // Đi theo các điểm vòng qua bồn cây, nhóm người (City.plan); điểm cuối là b.tgt
        const w = b.way && b.way.length > 1 ? b.way[0] : b.tgt;
        const dx = w.x - s.x, dz = w.z - s.z, d = Math.hypot(dx, dz), st = 1.8 * (City.unit || 1) * dt;
        if (d <= st && w !== b.tgt) { s.x = w.x; s.z = w.z; b.way.shift(); }
        else if (d <= st) {
          s.x = b.tgt.x; s.z = b.tgt.z;
          if (b.tgt.sid && Math.random() < .5) { s.scene = 'study'; s.sid = b.tgt.sid; b.study = rnd(8, 20); const sub = Content.subject(b.tgt.sid); if (sub) b.mon = sub.short; }
          else b.wait = rnd(1, 4);
          b.tgt = null;
        } else { s.x += dx / d * st; s.z += dz / d * st; s.h = Math.atan2(dx, dz); }
      } else { b.wait -= dt; if (b.wait <= 0) { b.tgt = pick(spots); b.way = City.plan ? City.plan({ x: s.x, z: s.z }, b.tgt) : null; } }
      Net.receive({ t: 'state', from: b.id, bot: true, s: Object.assign({}, s, { x: +s.x.toFixed(2), z: +s.z.toFixed(2), h: +s.h.toFixed(2) }) });
    });
  }
  /* Gói tin người chơi gửi tới một nhân vật mô phỏng */
  function handle(msg) {
    const b = list.get(msg.to); if (!b) return;
    const reply = (t, data, ms) => setTimeout(() => { if (list.has(b.id)) Net.receive(Object.assign({ t, from: b.id, to: Net.id }, data || {})); }, ms);
    if (msg.t === 'chat-req') {
      if (b.s.scene !== 'map') { reply('chat-dec', {}, 600); return; }
      b.chat = msg.from; b.line = 0; b.tgt = null; reply('chat-acc', {}, 800);
      reply('chat-msg', { text: LINES[b.line++].replace('{mon}', b.mon) }, 1600);
    } else if (msg.t === 'chat-msg' && b.chat === msg.from) {
      const text = LINES[Math.min(b.line++, LINES.length - 1)].replace('{mon}', b.mon);
      reply('chat-msg', { text }, rnd(900, 1800));
    } else if (msg.t === 'chat-end' && b.chat === msg.from) { b.chat = null; b.wait = rnd(1, 3); }
  }
  function remove() { list.forEach((b, k) => Net.drop(k)); list.clear(); clearInterval(timer); timer = 0; }

  return { add, remove, handle, has: bid => list.has(bid), active: () => list.size > 0 };
})();
