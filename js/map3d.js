/* ============ BẢN ĐỒ 3D: PHỐ TÀI CHÍNH KIỂU SA BÀN ============
   Đồ hoạ theo bản thử ban-thu-thanh-pho-3d (16/11/2026): bộ vẽ js/geometry.js, công trình js/landmarks.js,
   nhân vật chibi js/avatar.js; camera chiếu song song, kéo ngang để xoay, nút +/− để phóng.
   Bố cục giữ như bản khối: Quảng trường nền tảng (Cơ bản, Pháp luật) ở đầu phố, khu chuyên môn hai bên,
   cổng khu CCHN phía sau với 4 toà thi. Phân tích BCTC và Nhà của bạn chuyển vào cuối hai dãy bên (góc dưới
   trái/phải) để mọi cửa đều quay ra quảng trường — đứng ở cửa không bị chính toà nhà che khuất.
   Mọi toà quay cửa vào quảng trường nên nhân vật đi thẳng tới cửa; sang khu CCHN thì đi qua cổng.
   Tiến độ hiện ở bảng điện trước cửa (mỗi ô một level); tốt nghiệp thì bảng vàng, có thảm đỏ, chi tiết nhấn chuyển vàng.
   Quảng trường học tập (25/11/2026): dải vườn, bồn cây, nhóm người trò chuyện; nhân vật tự đi vòng các vật cản này.
   Đơn vị: mét (bản khối cũ ~ 1/3,2). Giữ nguyên các hàm City.* mà app.js, chat.js, net.js đang gọi. */
const City = (() => {
  const UNIT = 3.2;                 // 1 đơn vị bản đồ khối cũ ≈ 3,2 m (Bots đổi tốc độ theo số này)
  const GATE_Z = -21.5, LANE_Z = -13.3;
  const LAYOUT = {
    coban: { x: -10.5, z: -17.6, face: 'S' }, phapluat: { x: 10.5, z: -18.0, face: 'S' },
    phantich: { x: -21, z: -10, face: 'E' }, phaisinh: { x: -21, z: 0, face: 'E' }, moigioi: { x: -21, z: 11, face: 'E' }, bctc: { x: -21, z: 22.5, face: 'E' },
    quanlyquy: { x: 21, z: -10, face: 'W' }, baolanh: { x: 21, z: 0, face: 'W' }, qtct: { x: 21, z: 11.5, face: 'W' },
    'cchn-luat': { x: -16.5, z: -36, face: 'S' }, 'cchn-chuyenmon': { x: -5.5, z: -36, face: 'S' },
    'cchnqlq-luat': { x: 5.5, z: -36, face: 'S' }, 'cchnqlq-cm': { x: 16.5, z: -36, face: 'S' }
  };
  // Nhà của bạn ở cuối dãy phía đông (góc dưới bên phải bản đồ), cửa quay ra quảng trường để không bị toà che
  const HOME = { x: 21, z: 22.5, face: 'W' };
  const ROT = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 };
  const PLAZA = { x0: -16, x1: 16, z0: -12.6, z1: 26.6 };     // quảng trường chính: chạm đất là đi tới
  const CZONE = { x0: -20.5, x1: 20.5, z0: -30, z1: -23.6 };  // quảng trường khu CCHN
  const PN = { x: 0, z: -12.2 }, GF = { x: 0, z: -18.6 }, GB = { x: 0, z: -25 };   // điểm qua cổng
  const SPEED = 6.5, TILT = .62, ANG0 = .22, ANG_MIN = -.75, ANG_MAX = 1.0;
  const GROUND = {
    x0: -30, x1: 30, z0: -44, z1: 34.5,
    pave: [[-17.2, 17.2, -13.8, 28.6], [-22.4, 22.4, -31.8, -22.4]],
    lanes: [[-2.7, 2.7, -22.8, -13.4], [-2.3, 2.3, 28.4, 34.1]],
    lots: [], rose: [0, 6]
  };
  const TREES = [[-26.6, -16, 1.32, '#7e996d'], [-26.6, -4.5, .95, '#9baa72'], [-26.6, 5.5, 1.22, '#839b70'], [-26.6, 17, 1.1, '#9aad78'], [-26.6, 29.5, 1.0, '#8caa79'],
    [26.6, -16, 1.22, '#839b70'], [26.6, -5, 1.07, '#879e6f'], [26.6, 5.8, 1.27, '#8caa79'], [26.6, 17.3, .92, '#799b70'], [26.6, 29.5, 1.05, '#93ac79'],
    [-17, 31.4, 1.0, '#93ac79'], [-5.2, 31.6, .85, '#8caa79'], [5.2, 31.6, .9, '#96ae78'], [17, 31.4, 1.05, '#879e6f'],
    [-24.5, -19.2, 1.0, '#96ae78'], [24.5, -19.2, 1.0, '#8caa79'], [-26.6, -27, 1.15, '#7e996d'], [26.6, -27, 1.15, '#839b70'],
    [-26.6, -40.5, 1.0, '#9baa72'], [26.6, -40.5, 1.0, '#93ac79']];
  const LAMPS = [[-6, -12.4], [6, -12.4], [-6, 27.6], [6, 27.6], [-16.6, -5.2], [-16.6, 5.0], [-16.6, 17.0], [16.6, -5.5], [16.6, 5.4], [16.6, 17.4], [-6.5, -23.2], [6.5, -23.2],
    [-2.9, 25.3], [2.9, 25.3], [-4.6, 5.6], [4.6, 5.6]];
  const BENCHES = [[-6.4, 24.8, Math.PI], [6.4, 24.8, Math.PI], [-12.6, 24.8, Math.PI], [12.6, 24.8, Math.PI], [-12, -24.4, 0], [12, -24.4, 0]];
  /* Quảng trường học tập (concept docs/mockups/nang-cap-3d/quang-truong-va-nhan-vat-concept.png, làm 25/11/2026):
     dải vườn phía nam, sáu bồn cây vuông, các nhóm người đứng trò chuyện. Tránh cửa toà, bảng điện và lối lên cổng. */
  const BEDS = [[-14.8, -10.5, 25.6, 28.4], [-9.4, -3.4, 25.6, 28.4], [3.4, 9.4, 25.6, 28.4], [10.5, 14.8, 25.6, 28.4]];
  const PLANTERS = [[-7, -5, '#839b70'], [7, -5, '#8caa79'], [-10, 5.5, '#96ae78'], [10, 5.5, '#7e996d'], [-7, 16.5, '#8caa79'], [7, 16.5, '#839b70']];
  const PLANTER = 3;
  // [x, z, số người]: mỗi nhóm đứng quanh một điểm, quay mặt vào nhau
  const GROUPS = [[-4.6, -9.6, 3], [4.8, -9.2, 2], [-11.6, -5.2, 2], [11.8, -4.8, 3], [-4.2, 10.5, 2], [5.2, 1.6, 3],
    [-11.8, 17.0, 3], [11.6, 16.8, 2], [-6.6, 22.6, 2], [8.0, 22.4, 3]];
  const GROUP_R = 1.05, PAD = .45;
  // Vật cản để nhân vật đi vòng (đã nới thêm PAD): bồn cây, dải vườn, ghế, nhóm người
  const BLOCKS = [
    ...BEDS.map(([x0, x1, z0, z1]) => [x0, x1, z0, z1]),
    ...PLANTERS.map(([x, z]) => [x - PLANTER / 2, x + PLANTER / 2, z - PLANTER / 2, z + PLANTER / 2]),
    ...BENCHES.filter(b => b[1] > GATE_Z).map(([x, z]) => [x - .9, x + .9, z - .4, z + .4]),
    ...GROUPS.map(([x, z]) => [x - GROUP_R, x + GROUP_R, z - GROUP_R, z + GROUP_R])
  ].map(([x0, x1, z0, z1]) => [x0 - PAD, x1 + PAD, z0 - PAD, z1 + PAD]);

  let el, labelsEl, handlers, active = false, S = null, R = null;
  let groundPart, decorPart, decorMesh, cityPart = null, cityMesh = null;
  let angle = ANG0, zoom = 1, cam = null, dirty = true, last = 0;
  // Điểm xuất phát hơi lệch ngẫu nhiên để nhiều người vào phố không đứng chồng lên nhau
  const pos = { x: (Math.random() - .5) * 6, z: 15 + Math.random() * 4 };
  let heading = 0, face = 0, path = [], onArrive = null, phase = 0, moving = false;
  const camT = { x: pos.x, z: pos.z };
  let look = null, labels = [], dyn = [], meLbl = null, studyCounts = {}, chase = null;
  const meTop = { x: 0, y: 2.3, z: 0 };

  const sinA = f => Math.sin(ROT[f]), cosA = f => Math.cos(ROT[f]);
  /* Toạ độ trong lô của toà -> toạ độ thế giới */
  function toWorld(lay, lx, lz) { const c = cosA(lay.face), s = sinA(lay.face); return { x: lay.x + c * lx + s * lz, z: lay.z - s * lx + c * lz }; }
  function metaOf(id) { return Landmarks.meta(id === 'home' ? 'home' : id); }
  function doorOf(lay, id) {
    const mt = metaOf(id), gap = (lay.face === 'E' || lay.face === 'W') ? 2.3 : 1.5;
    return toWorld(lay, 0, mt.z1 + gap);
  }
  /* Bảng điện đặt ở chỗ không bị toà che khi nhìn từ phía nam và không chắn lối đi giữa các cửa */
  function boardSpot(lay, id) {
    const mt = metaOf(id), s = sinA(lay.face), side = Math.sign(lay.x) || 1;
    if (lay.face === 'N') return toWorld(lay, -side * (mt.x1 + 1.3), mt.z1 * .25);
    if (lay.face === 'S') return toWorld(lay, side * (mt.x1 - 1.15), mt.z1 + .95);
    return toWorld(lay, -Math.sign(s) * (mt.x1 - 1.0), mt.z1 + .9);
  }

  function init(container, labelLayer, h) {
    el = container; labelsEl = labelLayer; handlers = h;
    S = Geometry.surface(el, 2); R = Geometry.renderer(S.canvas);
    S.canvas.setAttribute('aria-label', 'Bản đồ thành phố học tập');
    zoom = Math.max(.55, Math.min(2.4, Store.state.mapZoom || 1));
    angle = typeof Store.state.mapAngle === 'number' ? Store.state.mapAngle : ANG0;
    // Lô đất dưới mỗi toà
    const lot = (lay, id, pad) => {
      const mt = metaOf(id), pts = [[mt.x0, mt.z0], [mt.x1, mt.z0], [mt.x1, mt.z1], [mt.x0, mt.z1]].map(([a, b]) => toWorld(lay, a, b));
      GROUND.lots.push([Math.min(...pts.map(p => p.x)) - pad, Math.max(...pts.map(p => p.x)) + pad, Math.min(...pts.map(p => p.z)) - pad, Math.max(...pts.map(p => p.z)) + pad]);
    };
    Object.keys(LAYOUT).forEach(id => lot(LAYOUT[id], id, .5)); lot(HOME, 'home', .4);
    groundPart = R.upload(Landmarks.ground(GROUND, { simple: !R.gl }));
    decorMesh = buildDecor(); decorPart = R.upload(decorMesh);
    new ResizeObserver(() => { dirty = true; }).observe(el);
    bindInput();
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { dirty = true; });
    meLbl = addDyn(meTop, '<span class="bb"></span><b class="nm"></b>', 'name me');   // tên của mình, giống cách người khác nhìn thấy
    requestAnimationFrame(loop);
  }

  /* Cây, ghế, đèn, rào, cổng — phần không đổi theo tiến độ (cổng vẽ ở refresh vì đổi khi mở) */
  function buildDecor() {
    const m = new Geometry.Mesh({ simple: !R.gl });
    for (const [x, z, k, tone] of TREES) Landmarks.tree(m, x, z, k * 1.3, tone);
    for (const [x, z, a] of BENCHES) Landmarks.bench(m, x, z, a);
    for (const [x, z] of LAMPS) Landmarks.lamp(m, x, z);
    Landmarks.fence(m, -29.4, -3.1, GATE_Z); Landmarks.fence(m, 3.1, 29.4, GATE_Z);
    Landmarks.hedge(m, -13.5, -22.7, 15.5, .9); Landmarks.hedge(m, 13.5, -22.7, 15.5, .9);
    for (const x of [-9, 9]) { Landmarks.hedge(m, x, 29.4, 5, .9); }
    // Dải vườn phía nam: mỗi bồn một hai cây, xen bụi tròn
    const tones = ['#7e996d', '#8caa79', '#96ae78', '#839b70'];
    BEDS.forEach(([x0, x1, z0, z1], i) => {
      Landmarks.bed(m, x0, x1, z0, z1);
      const n = Math.max(1, Math.round((x1 - x0) / 3));
      for (let j = 0; j < n; j++) {
        const x = x0 + (x1 - x0) * (j + .5) / n, z = (z0 + z1) / 2 + .15;
        m.group(0, .19, 0, 0, () => Landmarks.tree(m, x, z, .95 + .12 * ((i + j) % 3), tones[(i + j) % 4]));
      }
    });
    for (const [x, z, tone] of PLANTERS) Landmarks.planter(m, x, z, PLANTER, 1.08, tone);
    // Người đứng trò chuyện: vị trí cố định theo số thứ tự để lần nào vào phố cũng giống nhau
    GROUPS.forEach(([cx, cz, n], g) => {
      const base = n === 2 ? Math.PI / 2 + (g % 2 ? .35 : -.35) : g * .9;
      for (let i = 0; i < n; i++) {
        const t = base + i * 2 * Math.PI / n, x = cx + .72 * Math.sin(t), z = cz + .72 * Math.cos(t);
        const style = g * 5 + i * 3 + (g >> 1);
        m.group(x, .05, z, Math.atan2(cx - x, cz - z), () => Landmarks.person(m, style), .97 + .03 * ((g + i) % 3));
      }
    });
    return m;
  }

  /* ---------- Toà nhà theo tiến độ ---------- */
  function partial(inf) {
    if (inf.floor >= inf.L || inf.floor !== inf.now) return 0;
    const k = inf.floor, prev = k > 0 ? inf.th[k - 1] : 0, next = k < inf.L - 1 ? inf.th[k] : inf.target;
    let f = next > prev ? (inf.correct - prev) / (next - prev) : 0;
    if (k === inf.L - 1 && !inf.passed) f = Math.min(f, .9);
    return Math.max(0, Math.min(1, f));
  }
  function refresh() {
    if (!R) return;
    const m = new Geometry.Mesh({ simple: !R.gl });
    clearLabels();
    const open = { cchn: Game.unlocked('cchn'), cchnqlq: Game.unlocked('cchnqlq') }, anyOpen = open.cchn || open.cchnqlq;
    Content.subjects.forEach(s => {
      const lay = LAYOUT[s.id]; if (!lay || !Landmarks.has(s.id)) return;
      const inf = Game.info(s.id), locked = (s.zone === 'cchn' && !open.cchn) || (s.zone === 'cchnqlq' && !open.cchnqlq);
      const mt = metaOf(s.id), a = ROT[lay.face];
      m.owner = { type: 'building', sid: s.id };
      m.group(lay.x, .05, lay.z, a, () => Landmarks.build(m, s.id, { gold: inf.graduated }), mt.scale);
      const b = boardSpot(lay, s.id);
      m.group(b.x, .05, b.z, 0, () => Landmarks.board(m, { L: inf.L, floor: inf.floor, partial: locked ? 0 : partial(inf), graduated: inf.graduated, locked }));
      if (inf.graduated) m.group(lay.x, .05, lay.z, a, () => m.slab(0, 0, mt.z1 + 1.15, 1.15, .02, 2.3, '#b23a3a', '#c24444'));
      const chip = locked ? '<i class="lk">Khoá</i>' : (inf.best && inf.best.pass ? '<i class="ok">' + esc(inf.best.grade) + '</i>' : '');
      addLabel({ x: lay.x, y: mt.h + .9, z: lay.z },
        '<b>' + esc(s.short) + '</b><span>' + (locked ? '—' : inf.floor + '/' + inf.L + ' tầng') + '</span>' + chip + '<em class="who" data-sid="' + esc(s.id) + '"></em>', s.zone,
        { x: lay.x, y: 1.2, z: lay.z });
    });
    // Cổng khu CCHN: cửa sổ tròn sáng vàng, hai cánh mở khi đã mở khu
    const gm = Landmarks.meta('gate');
    m.owner = { type: 'gate' };
    m.group(0, .05, GATE_Z, 0, () => Landmarks.build(m, 'gate', { open: anyOpen }), gm.scale);
    // Nhà của bạn
    const hm = metaOf('home');
    m.owner = { type: 'home' };
    m.group(HOME.x, .05, HOME.z, ROT[HOME.face], () => Landmarks.build(m, 'home'), hm.scale);
    m.owner = null;
    addLabel({ x: HOME.x, y: hm.h + .8, z: HOME.z }, '<b>Nhà của bạn</b><span>Hồ sơ</span>', 'home');
    addLabel({ x: 0, y: gm.h + .7, z: GATE_Z }, '<b>Cổng khu CCHN</b><span>' + (anyOpen ? 'Đã mở' : 'Cần chứng chỉ môn') + '</span>', 'gate', { x: 0, y: 1, z: GATE_Z });
    // Biển chỉ dẫn hai cụm toà thi, đặt trên quảng trường CCHN trước khe giữa hai toà
    addLabel({ x: -11, y: .3, z: -30.6 }, '<b>Toà Tư vấn đầu tư</b>', 'cchn big');
    addLabel({ x: 11, y: .3, z: -30.6 }, '<b>Toà Quản lý quỹ</b>', 'cchnqlq big');
    const next = R.upload(m);
    if (cityPart) R.release(cityPart);
    cityPart = next; cityMesh = m; dirty = true;
    setStudyCounts(studyCounts, true);
    setAvatar();
  }

  function setAvatar() {
    const p = Store.state.profile; if (!p) return;
    if (meLbl) meLbl.el.querySelector('.nm').textContent = p.name;
    const r = Game.rank();
    look = Avatar.look(p.gender, r.idx, { variant: p.variant, outfit: r.outfit });
    // Chuẩn bị dáng bước khi nạp/đổi trang phục, để lần chạm đi đầu tiên không phải dựng lưới.
    if (R) Avatar.prepare(R, look);
    dirty = true;
  }

  /* ---------- Nhãn HTML bám theo toà nhà / nhân vật ---------- */
  function clearLabels() { labels.forEach(l => l.el.remove()); labels = []; }
  /* base (tuỳ chọn): điểm thấp trên thân toà nhà. Toà cao có đỉnh khuất sau thanh trên cùng
     thì nhãn được ghim xuống ngay dưới thanh, miễn là thân toà còn trong khung nhìn. */
  function addLabel(v, html, cls, base) {
    const d = document.createElement('div'); d.className = 'ml ' + (cls || ''); d.innerHTML = html;
    labelsEl.appendChild(d); const l = { el: d, v, base: base || null, w: 0, h: 0 }; labels.push(l); return l;
  }
  /* Nhãn động (tên và bong bóng lời nói trên đầu nhân vật); v cập nhật mỗi khung hình */
  function addDyn(v, html, cls) {
    const d = document.createElement('div'); d.className = 'ml ' + (cls || ''); d.innerHTML = html;
    labelsEl.appendChild(d); const l = { el: d, v, hide: false }; dyn.push(l); return l;
  }
  function removeDyn(l) { l.el.remove(); dyn = dyn.filter(x => x !== l); }
  const P = v => cam.project([v.x, v.y, v.z]);
  function placeLabels() {
    const w = S.w, h = S.h;
    const hud = document.querySelector('#scrMap .hud');
    const top = hud ? hud.getBoundingClientRect().bottom - labelsEl.getBoundingClientRect().top + 6 : 6;
    const shown = [];
    labels.forEach(l => {
      const [x, y0] = P(l.v);
      let y = y0, by = h * 2;                           // y: mép dưới của nhãn
      if (x < -w * .1 || x > w * 1.1 || y > h * 1.1) { l.el.style.display = 'none'; return; }
      if (l.el.style.display === 'none' || !l.h) { l.el.style.display = ''; l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
      if (l.base) {
        by = P(l.base)[1];
        if (by < top + l.h) { l.el.style.display = 'none'; return; }   // cả thân toà đã khuất
        if (y < top + l.h) y = top + l.h;                               // đỉnh khuất sau thanh trên cùng: ghim ngay dưới thanh
      } else if (y < -h * .1) { l.el.style.display = 'none'; return; }
      shown.push({ l, x, y, by });
    });
    // Nhãn chồng nhau: nhãn gần camera (thấp hơn trên màn hình) giữ chỗ, nhãn sau lùi lên trên;
    // không lùi được vì vướng thanh trên cùng thì xuống dưới (không quá chân toà).
    shown.sort((a, b) => b.y - a.y);
    const hit = (p, q) => Math.abs(p.x - q.x) < (p.l.w + q.l.w) / 2 + 4 && p.y - p.l.h < q.y + 3 && q.y - q.l.h < p.y + 3;
    shown.forEach((p, i) => {
      for (let pass = 0; pass < 6; pass++) {
        const q = shown.slice(0, i).find(o => hit(p, o)); if (!q) break;
        const up = q.y - q.l.h - 4;
        p.y = up - p.l.h >= top ? up : Math.min(p.by, q.y + p.l.h + 4);
      }
      p.l.el.style.display = ''; p.l.el.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-100%)';
    });
    dyn.forEach(l => {
      const [x, y] = P(l.v);
      if (l.hide || x < -40 || x > w + 40 || y < -40 || y > h + 60) { l.el.style.display = 'none'; return; }
      l.el.style.display = ''; l.el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
    });
  }
  /* Số người đang học trong từng toà (phòng tự học chung) */
  function setStudyCounts(c, force) {
    if (!force && JSON.stringify(c) === JSON.stringify(studyCounts)) return;
    studyCounts = c;
    labels.forEach(l => {
      const em = l.el.querySelector('em.who'); if (!em) return;
      const n = c[em.dataset.sid] || 0, txt = n ? n + ' người đang học' : '';
      if (em.textContent !== txt) { em.textContent = txt; l.h = 0; }
    });
    dirty = true;
  }

  /* ---------- Người chơi khác ---------- */
  const others = new Map();   // id -> {look, pos, tgt, h, ang, vis, phase, moving, top, lbl}
  function peerUpsert(p) {
    if (!R) return;
    let o = others.get(p.id);
    if (!o) {
      o = { look: null, key: '', pos: { x: +p.x || 0, z: +p.z || 0 }, tgt: { x: +p.x || 0, z: +p.z || 0 }, h: 0, ang: +p.h || 0, vis: true, phase: 0, moving: false, top: { x: 0, y: 2.3, z: 0 } };
      o.lbl = addDyn(o.top, '<span class="bb"></span><b class="nm"></b>', 'name');
      others.set(p.id, o);
    }
    const key = [p.gender, p.rank, p.variant, p.outfit].join('|');
    if (o.key !== key) { o.look = Avatar.look(p.gender, p.rank || 0, { variant: p.variant || 0, outfit: p.outfit }); o.key = key; }
    o.tgt.x = +p.x || 0; o.tgt.z = +p.z || 0; o.h = +p.h || 0; o.vis = p.scene === 'map';
    const nm = o.lbl.el.querySelector('.nm'); if (nm.textContent !== p.name) nm.textContent = p.name || '';
    dirty = true;
  }
  function peerRemove(id) {
    const o = others.get(id); if (!o) return;
    removeDyn(o.lbl); others.delete(id); dirty = true;
  }
  /* Bong bóng lời nói trên đầu: id = 'me' hoặc id người chơi */
  function bubble(id, text) {
    const l = id === 'me' ? meLbl : (others.get(id) || {}).lbl; if (!l) return;
    const bb = l.el.querySelector('.bb'); bb.textContent = text; l.el.classList.add('talk');
    clearTimeout(l.bt); l.bt = setTimeout(() => { l.el.classList.remove('talk'); bb.textContent = ''; }, 6000);
  }
  const turn = (from, to, k) => { let d = to - from; d = Math.atan2(Math.sin(d), Math.cos(d)); return from + d * k; };
  function stepOthers(dt) {
    others.forEach(o => {
      const show = o.vis && !!o.look;
      if (o.lbl.hide !== !show) { o.lbl.hide = !show; dirty = true; }
      if (!show) { o.pos.x = o.tgt.x; o.pos.z = o.tgt.z; return; }
      const dx = o.tgt.x - o.pos.x, dz = o.tgt.z - o.pos.z, d = Math.hypot(dx, dz);
      let mv = false;
      if (d > 5 * UNIT) { o.pos.x = o.tgt.x; o.pos.z = o.tgt.z; dirty = true; }
      else if (d > .05) {
        const s = Math.min(d, Math.max(SPEED * .9, d * 4) * dt); o.pos.x += dx / d * s; o.pos.z += dz / d * s;
        o.h = Math.atan2(dx, dz); mv = d > .2; dirty = true;
      }
      o.moving = mv; if (mv) o.phase += dt * 12.5;
      const na = turn(o.ang, o.h, Math.min(1, dt * 10)); if (Math.abs(na - o.ang) > 1e-3) { o.ang = na; dirty = true; }
      o.top.x = o.pos.x; o.top.z = o.pos.z; o.top.y = o.look.diamond ? 2.5 : 2.2;
    });
  }
  /* Đi tới cạnh một người chơi, đuổi theo nếu họ đang đi (tối đa 12 giây); cb(true) khi đã đứng đủ gần */
  function standNear(o) {
    const dx = pos.x - o.pos.x, dz = pos.z - o.pos.z, L = Math.hypot(dx, dz) || 1;
    const t = { x: o.pos.x + dx / L * 1.6, z: o.pos.z + dz / L * 1.6 };
    return clampZone(t, inCchn(o.pos));
  }
  function walkToPeer(id, cb) {
    const o = others.get(id); if (!o || !o.vis) { cb(false); return; }
    if (inCchn(o.pos) !== inCchn(pos) && !(Game.unlocked('cchn') || Game.unlocked('cchnqlq'))) { cb(false, 'zone'); return; }
    walk(standNear(o)); chase = { id, cb, t0: performance.now() };
  }
  function stepChase() {
    if (!chase) return;
    const o = others.get(chase.id), c = chase;
    if (!o || !o.vis || performance.now() - c.t0 > 12000) { chase = null; path = []; c.cb(false); return; }
    if (Math.hypot(o.pos.x - pos.x, o.pos.z - pos.z) < 2.5) { chase = null; path = []; heading = Math.atan2(o.pos.x - pos.x, o.pos.z - pos.z); dirty = true; c.cb(true); return; }
    // Cùng khu: đi tới vị trí mới của họ (tính lại đường vòng vài lần mỗi giây, không phải mỗi khung hình)
    const now = performance.now();
    if (inCchn(o.pos) === inCchn(pos) && zoneOf(o.pos) === zoneOf(pos) && !(now - (c.t || 0) < 250)) {
      c.t = now; const t = standNear(o);
      path = zoneOf(pos) === 'plaza' ? detour(pos, free(t)) : [t];
    }
  }
  /* Điểm đứng cho nhân vật mô phỏng: cửa các toà khu ngoài và vài điểm trên quảng trường */
  function spots() {
    const s = Content.subjects.filter(x => x.zone === 'foundation' || x.zone === 'specialty').map(x => { const d = doorOf(LAYOUT[x.id], x.id); return { x: d.x, z: d.z, sid: x.id }; });
    [[-6.4, 7.6], [6.4, 7.6], [-3.6, -6], [3.6, -6], [0, 16], [-11, 1], [11, 1], [-3.6, 20.5], [3.6, 20.5]].forEach(([x, z]) => s.push({ x, z, sid: null }));
    return s.map(p => Object.assign(p, free(p)));
  }

  /* ---------- Đi vòng vật cản trên quảng trường ----------
     Vật cản là hình chữ nhật (BLOCKS). Đường thẳng vướng thì tìm đường ngắn nhất qua các góc vật cản. */
  const inside = (p, r) => p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3];
  /* Đoạn a→b có cắt vào trong r không (chạm mép, chạm góc không tính) */
  function crosses(a, b, r) {
    let t0 = 0, t1 = 1;
    const dx = b.x - a.x, dz = b.z - a.z, p = [-dx, dx, -dz, dz], q = [a.x - r[0], r[1] - a.x, a.z - r[2], r[3] - a.z];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-9) { if (q[i] <= 1e-9) return false; continue; }
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t;
      if (t1 - t0 <= 1e-6) return false;
    }
    return true;
  }
  /* Điểm nằm trong vật cản thì dời tới chỗ trống gần nhất (vật cản có thể chồng nhau, vd. ghế sát bồn vườn):
     thử chiếu điểm lên mép và góc của mọi vật cản, lấy điểm gần nhất không nằm trong vật cản nào. */
  function free(p) {
    if (!BLOCKS.some(r => inside(p, r))) return { x: p.x, z: p.z };
    let best = null, bd = Infinity;
    for (const r of BLOCKS) {
      const xs = [r[0] - .05, r[1] + .05], zs = [r[2] - .05, r[3] + .05];
      const cand = [...xs.map(x => [x, p.z]), ...zs.map(z => [p.x, z]), ...xs.flatMap(x => zs.map(z => [x, z]))];
      for (const [x, z] of cand) {
        if (x < PLAZA.x0 || x > PLAZA.x1 || z < PLAZA.z0 || z > PLAZA.z1) continue;
        const d = Math.hypot(x - p.x, z - p.z);
        if (d < bd && !BLOCKS.some(o => inside({ x, z }, o))) { bd = d; best = { x, z }; }
      }
    }
    return best || { x: p.x, z: p.z };
  }
  function detour(a, b, depth = 0) {
    // Đang đứng sát vật cản (trong vùng nới thêm): bước ra mép gần nhất trước rồi mới tìm đường
    if (depth < 2 && BLOCKS.some(r => inside(a, r))) {
      const out = free(a);
      if (out.x !== a.x || out.z !== a.z) return [out, ...detour(out, b, depth + 1)];
    }
    const blocks = BLOCKS.filter(r => !inside(a, r) && !inside(b, r));
    const blocked = (p, q) => blocks.some(r => crosses(p, q, r));
    if (!blocked(a, b)) return [b];
    const nodes = [a, b];
    for (const r of blocks) for (const x of [r[0] - .04, r[1] + .04]) for (const z of [r[2] - .04, r[3] + .04])
      if (x >= PLAZA.x0 - .6 && x <= PLAZA.x1 + .6 && z >= PLAZA.z0 - .6 && z <= PLAZA.z1 + .6 && !blocks.some(o => inside({ x, z }, o))) nodes.push({ x, z });
    const n = nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
    dist[0] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === 1) break;
      done[u] = true;
      for (let v = 0; v < n; v++) {
        if (done[v]) continue;
        const d = dist[u] + Math.hypot(nodes[u].x - nodes[v].x, nodes[u].z - nodes[v].z);
        if (d < dist[v] && !blocked(nodes[u], nodes[v])) { dist[v] = d; prev[v] = u; }
      }
    }
    if (prev[1] < 0) return [b];
    const out = [];
    for (let v = 1; v > 0; v = prev[v]) out.unshift(nodes[v]);
    return out;
  }

  /* ---------- Đường đi: quảng trường chính, lối lên cổng, khu CCHN ---------- */
  const inCchn = v => v.z < GATE_Z;
  const zoneOf = v => v.z < GATE_Z ? 'c' : (v.z < LANE_Z ? 'lane' : 'plaza');
  function clampZone(p, cchn) {
    if (cchn) return { x: Math.max(CZONE.x0, Math.min(CZONE.x1, p.x)), z: Math.max(CZONE.z0, Math.min(CZONE.z1, p.z)) };
    return { x: Math.max(PLAZA.x0, Math.min(PLAZA.x1, p.x)), z: Math.max(PLAZA.z0, Math.min(PLAZA.z1, p.z)) };
  }
  function route(target, start = pos) {
    const a = zoneOf(start), b = zoneOf(target), pts = [];
    if (a === 'plaza' && b !== 'plaza') pts.push(PN);
    if (a !== 'c' && b === 'c') pts.push(GF, GB);
    if (a === 'c' && b !== 'c') { pts.push(GB, GF); if (b === 'plaza') pts.push(PN); }
    if (a === 'lane' && b === 'plaza') pts.push(PN);
    pts.push(b === 'plaza' ? free(target) : target);
    // Đoạn nằm trong quảng trường chính thì đi vòng bồn cây, ghế, nhóm người
    const out = []; let from = start;
    for (const p of pts) {
      if (zoneOf(from) === 'plaza' && zoneOf(p) === 'plaza') out.push(...detour(from, p)); else out.push(p);
      from = p;
    }
    return out.map(p => ({ x: p.x, z: p.z }));
  }
  function walk(target, cb) {
    if (R && look) Avatar.prepare(R, look);
    path = route(target); onArrive = cb || null; chase = null;
  }
  function walkToSid(sid, cb) { walk(doorOf(LAYOUT[sid], sid), cb); }
  function walkToHome(cb) { walk(doorOf(HOME, 'home'), cb); }
  function walkToGate(cb) { walk(inCchn(pos) ? GB : GF, cb); }

  /* ---------- Camera ---------- */
  function makeCam() {
    const half = (S.w < 700 ? 14 : 20) * zoom;
    const scale = Math.min(S.w, S.h * 1.25) / (2 * half);
    const unit = Geometry.camera(angle, scale, 0, 0, TILT), [px, py] = unit.project([camT.x, 0, camT.z]);
    const wide = Math.max(0, Math.min(1, (zoom - 1) / .6));
    return Geometry.camera(angle, scale, S.w / 2 - px, S.h * (.56 - .04 * wide) - py, TILT);
  }
  function rotate(a) { angle = Math.max(ANG_MIN, Math.min(ANG_MAX, a)); Store.state.mapAngle = angle; Store.save(); dirty = true; compass(); }
  function compass() { const n = document.getElementById('mapNeedle'); if (n) n.style.transform = 'rotate(' + (-angle) + 'rad)'; }

  /* ---------- Chạm, kéo, cuộn ---------- */
  function pick(sx, sy) {
    let best = null, bd = 1e9;
    others.forEach((o, id) => {
      if (!o.vis || !o.look) return;
      const [x, y] = cam.project([o.pos.x, .85, o.pos.z]), r = Math.max(16, cam.scale * .8), dx = sx - x, dy = sy - y;
      if (Math.abs(dx) < r * .75 && Math.abs(dy) < r * 1.3 && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = { type: 'peer', id }; }
    });
    if (best) return best;
    // Mặt tam giác gần camera nhất dưới điểm chạm, kể cả sau khi xoay
    let depth = -Infinity, owner = null;
    for (const mesh of [cityMesh, decorMesh]) for (const f of mesh.faces) {
      const pts = f.p.map(cam.project), a = pts[0];
      for (let i = 1; i < pts.length - 1; i++) {
        const b = pts[i], c = pts[i + 1], area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(area) < .001) continue;
        const u = ((sx - a[0]) * (c[1] - a[1]) - (sy - a[1]) * (c[0] - a[0])) / area;
        const v = ((b[0] - a[0]) * (sy - a[1]) - (b[1] - a[1]) * (sx - a[0])) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const d = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        if (d > depth) { depth = d; owner = f.owner; }
      }
    }
    return owner;
  }
  function bindInput() {
    const cv = S.canvas; let down = null;
    cv.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button > 0) return;
      down = { x: e.clientX, y: e.clientY, a: angle, moved: false };
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    });
    cv.addEventListener('pointermove', e => {
      if (!down || !e.isPrimary) return;
      const dx = e.clientX - down.x;
      if (!down.moved && Math.abs(dx) > 8) down.moved = true;
      if (down.moved) { angle = Math.max(ANG_MIN, Math.min(ANG_MAX, down.a - dx / Math.max(180, S.w * .7))); dirty = true; compass(); }
    });
    cv.addEventListener('pointercancel', () => { down = null; });
    cv.addEventListener('pointerup', e => {
      if (!down || !e.isPrimary) return;
      const d = down; down = null;
      if (d.moved) { Store.state.mapAngle = angle; Store.save(); return; }
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || !cam) return;
      const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
      const hit = pick(sx, sy);
      if (hit) { handlers.onPick(hit); return; }
      const [x, z] = cam.unproject(sx, sy, 0);
      if (z < GATE_Z + 1.4 && z > GATE_Z - 1.6 && Math.abs(x) < 3.2) { handlers.onPick({ type: 'gate' }); return; }
      if (z >= GATE_Z) {
        if (z < LANE_Z && Math.abs(x) < 2.4) walk({ x, z: Math.max(GATE_Z + 2.4, z) });
        else walk(clampZone({ x, z }, false));
      }
      else if (Game.unlocked('cchn') || Game.unlocked('cchnqlq')) walk(clampZone({ x, z }, true));
      else handlers.onPick({ type: 'gate' });
    });
    cv.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
  }
  function zoomBy(f) { zoom = Math.max(.55, Math.min(2.4, zoom * f)); Store.state.mapZoom = zoom; Store.save(); dirty = true; }

  /* ---------- Vòng vẽ: chỉ vẽ lại khi có gì thay đổi ---------- */
  function loop(ms) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms;
    if (!active || !look || !cityPart) return;
    stepChase();
    moving = false;
    if (path.length) {
      const t = path[0], dx = t.x - pos.x, dz = t.z - pos.z, d = Math.hypot(dx, dz), step = SPEED * dt;
      if (d <= step) { pos.x = t.x; pos.z = t.z; path.shift(); if (!path.length && onArrive) { const f = onArrive; onArrive = null; setTimeout(f, 120); } }
      else { pos.x += dx / d * step; pos.z += dz / d * step; heading = Math.atan2(dx, dz); moving = true; }
      dirty = true;
    }
    if (moving) phase += dt * 12.5;
    const nf = turn(face, heading, Math.min(1, dt * 10)); if (Math.abs(nf - face) > 1e-3) { face = nf; dirty = true; }
    stepOthers(dt);
    // Thu nhỏ thì camera lùi dần về giữa thành phố để thấy cả khu CCHN phía sau
    const wide = Math.max(0, Math.min(1, (zoom - 1) / .6)), fx = Math.max(-19, Math.min(19, pos.x)), fz = Math.max(-38, Math.min(27, pos.z - 2.5));
    const k = Math.min(1, dt * 3), tx = fx * (1 - wide), tz = fz + (-5 - fz) * wide;
    if (Math.abs(tx - camT.x) + Math.abs(tz - camT.z) > .002) { camT.x += (tx - camT.x) * k; camT.z += (tz - camT.z) * k; dirty = true; }
    if (!dirty) return;
    dirty = false;
    S.fit(); cam = makeCam();
    // Nhìn xa: nhãn toà rút còn một dòng tên để đỡ chồng nhau
    const far = zoom > 1.45;
    if (far !== labelsEl.classList.contains('far')) { labelsEl.classList.toggle('far', far); labels.forEach(l => { l.h = 0; }); }
    meTop.x = pos.x; meTop.z = pos.z; meTop.y = look.diamond ? 2.5 : 2.2;
    const parts = [{ mesh: groundPart, static: true }, { mesh: decorPart, static: true }, { mesh: cityPart, static: true }];
    others.forEach(o => {
      if (!o.vis || !o.look) return;
      parts.push({ mesh: Avatar.pose(R, o.look, o.moving ? Math.floor(o.phase) : 0, !R.gl || cam.scale * 1.7 < 72), x: o.pos.x, z: o.pos.z, angle: o.ang, scale: Avatar.SCALE, y: .04 - .136 * Avatar.SCALE });
    });
    parts.push({ mesh: Avatar.pose(R, look, moving ? Math.floor(phase) : 0), x: pos.x, z: pos.z, angle: face, scale: Avatar.SCALE, y: .04 - .136 * Avatar.SCALE });
    R.draw(parts, cam, S.w, S.h, S.dpr);
    placeLabels();
  }

  return {
    init, refresh, setAvatar, walkToSid, walkToHome, walkToGate, walkToPeer,
    peerUpsert, peerRemove, bubble, setStudyCounts, spots, zoomBy, unit: UNIT,
    me: () => ({ x: pos.x, z: pos.z, h: heading, moving: path.length > 0 }),
    setActive(v) { if (!R) return; active = v; labelsEl.style.display = v ? '' : 'none'; if (v) { dirty = true; compass(); } },
    rotateBy(d) { rotate(angle + d); },
    resetView() { zoom = 1; Store.state.mapZoom = 1; rotate(ANG0); },
    layout: LAYOUT,
    /* Cho kiểm thử: đường đi từ from tới to (không di chuyển nhân vật), cửa từng toà, vật cản */
    plan: (from, to) => route(to, from),
    door: sid => sid === 'home' ? doorOf(HOME, 'home') : doorOf(LAYOUT[sid], sid),
    blocks: () => BLOCKS.map(r => r.slice())
  };
})();
