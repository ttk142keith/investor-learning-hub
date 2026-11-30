/* ============ NHÂN VẬT (chibi đa giác) ============
   Dựng theo nhân vật trong bản thử ban-thu-thanh-pho-3d/model.js (Plaza.person), thêm tham số
   giới tính, màu áo và trang phục theo bậc (đặc tả mục 5.2, concept 24/11/2026):
     Tập sự: áo phông, quần kaki, ba lô, sổ · Chuyên viên: sơ mi xắn tay, dây đeo thẻ, thắt lưng
     Chuyên viên chính: vest xanh than mở, quần xám, máy tính bảng · Chuyên gia: com-lê xanh than, cà vạt / khăn vàng, cặp da
     Bậc thầy: com-lê xanh than / đỏ đô viền vàng, ghim cài áo, khối vàng trên đầu. Kính và tóc giữ nguyên qua mọi bậc.
   Avatar.look(gender, rankIdx, {variant, outfit}) -> mô tả trang phục (có .key)
   Avatar.mesh(look, step) -> Geometry.Mesh, cao 3,27 đơn vị; nhân Avatar.SCALE để ra 1,70 m. step -1..1 là dáng bước.
   Avatar.stage(el): bục xoay xem nhân vật (tạo nhân vật, lên bậc). Avatar.room(el): nhân vật trong phòng (Nhà của bạn). */
const Avatar = (() => {
  const SKIN = '#ffd5b2';
  const SCALE = 1.70 / (3.268 - .136);   // đo từ đế giày tới sợi tóc cao nhất
  const STEPS = [0, .5, 1, .5, 0, -.5, -1, -.5];
  /* Màu áo tự chọn ở bậc Tập sự / Chuyên viên (Profile.swatches dùng TEE để vẽ ô màu) */
  const TEE = { m: ['#6f8b5b', '#4f7fae', '#c0704f'], f: ['#c0647f', '#7d74b8', '#6f8b5b'] };
  const SHIRT = { m: ['#bcd4ee', '#f3efe4', '#efc7cf'], f: ['#bcd4ee', '#efc7cf', '#f3efe4'] };
  const GOLD = '#d5ab5f';
  const NAVY = '#314966', BURGUNDY = '#7b4544', BROWN_SHOE = '#493d37';

  function tint(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
  }

  function look(g, r, opt = {}) {
    const f = g === 'f', gg = f ? 'f' : 'm', v = Math.max(0, Math.min(2, (opt.variant | 0))), master = opt.outfit || 'tvdt';
    r = Math.max(0, Math.min(4, r | 0));
    /* Theo concept 24/11/2026 (docs/mockups/nang-cap-3d/cap-bac-*.png): kính tròn và tóc nâu giữ nguyên qua mọi bậc,
       nữ tóc ngắn ngang vai có kẹp vàng, mặc quần tây; bậc đổi qua trang phục và đồ cầm tay. */
    const L = {
      female: f, rank: r, hair: '#45312f', glasses: true, shoes: BROWN_SHOE, pants: NAVY, skirt: null,
      top: NAVY, front: 'tee', open: false, tie: null, scarf: null, belt: null, rolled: false, lanyard: false,
      item: null, backpack: false, diamond: false, trim: null, brooch: null,
      hairStyle: f ? 'bob' : 'short'
    };
    const neck = f ? 'scarf' : 'tie';   // nam thắt cà vạt, nữ thắt khăn lụa
    if (r === 0) Object.assign(L, { top: TEE[gg][v], pants: '#d4c09b', shoes: '#efece2', backpack: true, item: 'book' });
    else if (r === 1) Object.assign(L, { top: SHIRT[gg][v], front: 'shirt', rolled: true, lanyard: true, belt: '#6b4630' });
    else if (r === 2) Object.assign(L, { top: NAVY, pants: '#8b8e90', front: 'suit', open: true, item: 'tablet' });
    else if (r === 3) Object.assign(L, { top: NAVY, front: 'suit', [neck]: GOLD, item: 'briefcase' });
    else {
      const suit = master === 'qlq' ? BURGUNDY : NAVY;
      Object.assign(L, { top: suit, pants: suit, front: 'suit', [neck]: GOLD, brooch: GOLD, trim: GOLD,
        item: master === 'qlq' ? 'portfolio' : 'chart', diamond: true });
    }
    L.key = [gg, r, r < 2 ? v : 0, r === 4 ? master : ''].join('|');
    return L;
  }

  /* ---------- Bề mặt cong (giữ nguyên cách dựng của bản thử) ---------- */
  const curvedSurface = Geometry.curvedSurface;
  const oval = Geometry.oval;

  /* ---------- Đầu, tóc, mặt ---------- */
  function faceDetails(m, L) {
    const hair = L.hair, f = L.female, covered = f && (L.hairStyle === 'long' || L.hairStyle === 'bob');
    if (f && L.hairStyle === 'long') oval(m, 0, 1.95, -.24, .87, .86, .58, hair, 0, 18, 10);   // tóc dài phía sau, buông tới vai
    if (f && L.hairStyle === 'bob') {
      // Tóc ngắn ngang vai: khối sau gáy, hai bên phồng che tai, đuôi tóc hơi cụp vào.
      oval(m, 0, 2.14, -.26, .84, .86, .56, hair, 0, 24, 14);
      for (const side of [-1, 1]) {
        oval(m, side * .67, 1.98, -.12, .23, .49, .38, '#573e35', side * .12, 18, 12);
        oval(m, side * .77, 2.02, -.09, .105, .38, .29, '#684b3c', side * .16, 12, 10);
      }
    }
    oval(m, 0, 2.20, 0, .79, .73, .66, SKIN, 0, 28, 16);
    if (!covered || L.hairStyle === 'bob') for (const side of [-1, 1]) {
      oval(m, side * .75, 2.15, .01, .145, .17, .12, SKIN);
      oval(m, side * .79, 2.15, .10, .072, .095, .025, '#eab394');
    }
    // Chân tóc cao ở đường ngôi, ôm thấp quanh gáy và tai.
    curvedSurface(m, (a, v) => {
      const front = Math.cos(a), boundary = -.30 + .90 * Math.max(0, front) ** 2 + .17 * Math.sin(a) * Math.max(0, front);
      const lat = boundary + (Math.PI / 2 - boundary) * v, s = Math.sin(lat), c = Math.cos(lat);
      return [.835 * c * Math.sin(a) - .09 * v, 2.23 + .84 * s, .704 * c * front - .035];
    }, hair, 32, 10);
    // Lọn tóc thon, chải từ đường ngôi xuống trán.
    function lock(x0, y0, x1, y1, lift, width, tone) {
      curvedSurface(m, (a, t) => {
        const swell = Math.sin(Math.PI * t) ** .7, dx = x1 - x0, dy = y1 - y0 + lift * Math.PI * Math.cos(Math.PI * t);
        const len = Math.hypot(dx, dy), spread = width * swell * Math.sin(a);
        const x = x0 + (x1 - x0) * t - dy / len * spread, y = y0 + (y1 - y0) * t + lift * Math.sin(Math.PI * t) + dx / len * spread;
        const z = .70 * Math.sqrt(Math.max(.035, 1 - (x / .85) ** 2 - ((y - 2.23) / .84) ** 2));
        return [x, y, z + .018 + .065 * swell * Math.cos(a)];
      }, tone, 10, 14);
    }
    const t1 = tint(hair, 1.25), t2 = tint(hair, 1.38), t3 = tint(hair, 1.18), t4 = tint(hair, 1.22);
    if (f) {
      lock(.40, 2.87, -.69, 2.69, .23, .14, t1); lock(.38, 2.89, -.68, 2.52, .16, .125, t2);
      lock(.38, 2.88, -.52, 2.48, .07, .12, t3); lock(.38, 2.89, .73, 2.52, .055, .09, t4);
      if (L.hairStyle === 'bun') { oval(m, 0, 3.02, -.40, .31, .29, .29, hair, 0, 12, 7); oval(m, 0, 2.86, -.36, .2, .05, .2, '#b8873a', 0, 10, 3); }
      if (L.hairStyle === 'tail') { oval(m, 0, 2.47, -.80, .16, .16, .16, '#c8673f', 0, 10, 5); oval(m, 0, 2.05, -.84, .2, .5, .2, hair, 0, 12, 8); }
      if (L.hairStyle === 'bob') oval(m, .61, 2.67, .43, .075, .033, .027, '#dcb472', .70, 12, 6);
    } else {
      lock(.40, 2.87, -.69, 2.69, .23, .14, t1);
      lock(.38, 2.89, -.68, 2.52, .16, .125, t2);
      lock(.38, 2.88, -.52, 2.48, .07, .12, t3);
      lock(.38, 2.89, .73, 2.52, .055, .09, t4);
    }
    const surface = (x, y) => .66 * Math.sqrt(Math.max(.02, 1 - (x / .79) ** 2 - ((y - 2.2) / .73) ** 2));
    const onFace = (x, y, offset) => [x, y, surface(x, y) + offset];
    function spot(x, y, rx, ry, color, offset) {
      const center = onFace(x, y, offset);
      for (let i = 0; i < 20; i++) {
        const point = j => onFace(x + rx * Math.cos(j * Math.PI / 10), y + ry * Math.sin(j * Math.PI / 10), offset);
        m.face([center, point(i), point(i + 1)], color);
      }
    }
    // Nét vẽ ôm theo má để nụ cười và gọng kính vẫn đọc được khi nhìn nghiêng.
    function line(path, width, color, offset, steps) {
      const edges = t => {
        const [x, y] = path(t), [xx, yy] = path(t + .001), len = Math.hypot(xx - x, yy - y) || 1;
        const dx = -(yy - y) * width / (2 * len), dy = (xx - x) * width / (2 * len);
        return [onFace(x + dx, y + dy, offset), onFace(x - dx, y - dy, offset)];
      };
      let prev = edges(0);
      for (let i = 1; i <= steps; i++) { const next = edges(i / steps); m.face([prev[0], prev[1], next[1], next[0]], color); prev = next; }
    }
    for (const side of [-1, 1]) {
      const x = side * .285;
      spot(x, 2.245, .112, .144, '#fff3dc', .014);
      spot(x, 2.245, .092, .130, '#6d4732', .021);
      spot(x - .008, 2.25, .058, .095, '#302a27', .025);
      spot(x - .027, 2.302, .030, .033, '#fffaf0', .036);
      spot(x + .035, 2.194, .014, .013, '#cdad89', .030);
      spot(side * .46, 2.06, .098, .044, '#efa998', .018);
      line(t => [x - .10 + t * .20, 2.455 + .03 * Math.sin(t * Math.PI)], f ? .02 : .026, tint(hair, .9), .020, 9);
      if (L.glasses) {
        line(t => [x + .223 * Math.cos(2 * Math.PI * t), 2.25 + .194 * Math.sin(2 * Math.PI * t)], .024, '#503e38', .055, 32);
        line(t => [side * (.51 + t * .245), 2.29 + .047 * t], .022, '#503e38', .047, 10);
      }
    }
    if (L.glasses) line(t => [-.065 + t * .13, 2.277 + .030 * Math.sin(t * Math.PI)], .022, '#503e38', .056, 8);
    oval(m, 0, 2.13, .65, .062, .059, .064, '#f3bd97', 0, 12, 6);
    line(t => [-.118 + .236 * t, 2.031 - .054 * Math.sin(t * Math.PI)], .028, f ? '#c8606a' : '#a6574a', .019, 12);
  }

  /* ---------- Phía trước thân áo: may theo bề mặt cong của thân ---------- */
  function front(m, L) {
    function depth(x, y) {
      const torso = y <= 1.34 ? .27 * 1.03 * Math.sqrt(Math.max(0, 1 - (x / .45) ** 2)) : 0;
      const shoulder = .275 * Math.sqrt(Math.max(0, 1 - (x / .452) ** 2 - ((y - 1.30) / .238) ** 2));
      return Math.max(torso, shoulder);
    }
    function cloth(rows, color, offset) {
      function row(y, left, right) {
        return Array.from({ length: 7 }, (_, i) => { const x = left + (right - left) * i / 6; return [x, y, depth(x, y) + offset]; });
      }
      let last = row(...rows[0]);
      for (let r = 1; r < rows.length; r++) {
        const a = rows[r - 1], b = rows[r], steps = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / .04));
        for (let j = 1; j <= steps; j++) {
          const next = row(...a.map((v, k) => v + (b[k] - v) * j / steps));
          for (let i = 0; i < 6; i++) m.face([last[i], last[i + 1], next[i + 1], next[i]], color);
          last = next;
        }
      }
    }
    if (L.front === 'suit') {
      // Vest mở (Chuyên viên chính): lộ dải sơ mi kem dài tới thắt lưng
      if (L.open) cloth([[1.49, -.195, .195], [1.36, -.16, .16], [1.12, -.115, .115], [.74, -.10, .10]], '#f6ecd8', .009);
      else cloth([[1.49, -.195, .195], [1.39, -.171, .171], [1.04, 0, 0]], '#fff6e4', .009);
      if (L.tie) cloth([[1.43, -.043, .043], [1.37, -.027, .027], [1.22, -.04, .04], [1.17, 0, 0]], L.tie, .022);
      if (L.scarf) {
        // Khăn lụa thắt nơ ở cổ, hai đuôi rủ lệch
        cloth([[1.47, -.11, .11], [1.41, -.07, .07], [1.37, -.02, .02]], L.scarf, .026);
        cloth([[1.40, -.075, -.015], [1.27, -.13, -.06], [1.21, -.11, -.07]], tint(L.scarf, .9), .03);
        cloth([[1.40, .015, .07], [1.30, .05, .12], [1.25, .07, .11]], tint(L.scarf, 1.06), .03);
      }
      const lapel = tint(L.top, 1.32);
      for (const side of [-1, 1]) {
        cloth([[1.49, .195, .195], [1.36, .14, .32], [1.31, .115, .23], [1.25, .085, .27], [1.025, 0, 0]].map(([y, a, b]) => [y, side * a, side * b]), lapel, .018);
        if (L.trim) cloth([[1.49, .17, .195], [1.36, .29, .32], [1.31, .20, .23], [1.25, .24, .27], [1.025, 0, .03]].map(([y, a, b]) => [y, side * a, side * b]), L.trim, .024);
      }
      if (L.trim) cloth([[1.16, -.33, -.21], [1.10, -.33, -.21]], L.trim, .02);     // khăn cài túi ngực
      if (L.brooch) cloth([[1.21, .2, .27], [1.15, .2, .27]], L.brooch, .022);
    } else if (L.front === 'shirt') {
      cloth([[1.50, -.2, .2], [1.41, -.17, .17], [1.36, 0, 0]], tint(L.top, 1.06), .012);
      cloth([[1.40, -.012, .012], [.74, -.012, .012]], tint(L.top, .86), .01);
      if (L.tie) cloth([[1.43, -.043, .043], [1.37, -.027, .027], [.93, -.05, .05], [.86, 0, 0]], L.tie, .022);
      if (L.lanyard) {
        // Dây đeo thẻ xanh rêu chạy từ cổ xuống giữa ngực, thẻ trắng có ảnh
        const cord = '#2f6550';
        cloth([[1.47, -.15, -.12], [1.30, -.08, -.055], [1.13, -.025, -.005]], cord, .02);
        cloth([[1.47, .12, .15], [1.30, .055, .08], [1.13, .005, .025]], cord, .02);
        cloth([[1.13, -.085, .085], [.90, -.085, .085]], '#f4f1e6', .026);
        cloth([[1.08, -.045, .045], [1.00, -.045, .045]], '#4f7fae', .032);
        cloth([[.97, -.06, .06], [.95, -.06, .06]], '#9aa7a0', .032);
      }
    } else {
      cloth([[1.50, -.13, .13], [1.45, -.085, .085], [1.42, 0, 0]], SKIN, .008);
      cloth([[1.20, -.13, .13], [1.05, -.13, .13]], tint(L.top, 1.28), .012);           // hình in trên áo phông
      if (L.backpack) for (const side of [-1, 1]) cloth([[1.50, side * .17, side * .26], [.96, side * .15, side * .24]], '#86603f', .016);
    }
  }

  /* ---------- Đồ cầm tay phải (đi theo nhịp tay) ---------- */
  function handItem(m, L) {
    if (L.item === 'briefcase') {
      // Cặp da nâu, khoá vàng
      m.softBox(0, .40, 0, .21, .37, .53, '#a7784e', .043);
      m.softBox(0, .77, 0, .07, .092, .18, '#785539', .018);
      m.slab(.108, .64, 0, .016, .066, .08, '#d8b672');
    } else if (L.item === 'portfolio') {
      // Bìa danh mục đầu tư bọc da, mặt ngoài có biểu đồ tròn vàng
      m.softBox(0, .46, 0, .075, .44, .40, '#9b714b', .02);
      const cy = .68, r = .105, x = .04;
      m.face(Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10; return [x, cy + r * Math.cos(a), r * Math.sin(a)]; }), GOLD);
      m.face([[x + .002, cy, 0]].concat(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 10; return [x + .002, cy + r * Math.cos(a), r * Math.sin(a)]; })), '#f2d27c');
    } else if (L.item === 'book') {
      m.softBox(0, .58, .02, .085, .36, .27, '#c9b088', .02);
      m.slab(.046, .60, .02, .012, .32, .24, '#f3efe0');
    } else if (L.item === 'tablet' || L.item === 'chart') {
      m.softBox(0, .58, .02, .045, .42, .30, '#394f59', .015);
      m.slab(.026, .61, .02, .006, .36, .25, L.item === 'chart' ? '#3b3f42' : '#8fb8e6');
      if (L.item === 'chart') [[.06, -.07], [.11, 0], [.17, .07]].forEach(([h, z]) => m.slab(.031, .64, .02 + z, .006, h, .045, GOLD));
    }
  }

  function mesh(L, step = 0, { simple = false } = {}) {
    const m = new Geometry.Mesh({ simple }), skin = SKIN;
    m.disc(0, .105, 0, .49, .32, '#c2bea7');
    m.group(0, .12 + Math.abs(step) * .055, 0, 0, () => {
      for (const side of [-1, 1]) {
        const z = side * step * .19;
        oval(m, side * .195, .48, z, .169, .40, .17, L.pants, side * .045);
        oval(m, side * .195, .15, z + .072, .185, .134, .252, L.shoes);
        m.softBox(side * .195, .08, z + .077, .34, .075, .43, tint(L.shoes, .85), .025);
      }
      if (L.skirt) m.drum(0, .50, 0, .50, .34, .30, L.skirt, 20, .88);
      if (L.backpack) { m.softBox(0, .80, -.37, .58, .62, .22, '#b78d59', .06); m.softBox(0, .86, -.49, .38, .28, .06, '#94683f', .02); }
      m.drum(0, .70, 0, .437, .27, .64, L.top, 20, 1.03);
      if (L.belt) { m.drum(0, .70, 0, .447, .28, .075, L.belt, 20, 1.0); m.slab(0, .70, .275, .1, .075, .02, '#d8b672'); }
      oval(m, 0, 1.30, 0, .452, .238, .275, L.top);
      oval(m, 0, 1.53, 0, .14, .17, .14, skin);
      front(m, L);
      for (const side of [-1, 1]) {
        const swing = -side * step * .16;
        if (L.rolled) {
          // Tay áo xắn tới khuỷu: ống tay ngắn, nếp xắn, cẳng tay để trần
          oval(m, side * .47, 1.20, swing, .155, .23, .167, L.top, side * .19);
          oval(m, side * .497, .99, swing + .01, .138, .055, .152, tint(L.top, .9), side * .19);
          oval(m, side * .505, .93, swing + .03, .108, .15, .118, skin, side * .19);
        } else oval(m, side * .477, 1.092, swing, .155, .325, .167, L.top, side * .19);
        if (L.trim) oval(m, side * .508, .93, swing + .03, .118, .045, .125, L.trim);
        oval(m, side * .515, .845, swing + .053, .107, .128, .11, skin);
      }
      if (L.front === 'suit' && !L.open) oval(m, .06, .868, .27, .032, .032, .014, L.trim || '#c79c62', 0, 8, 4);
      if (L.front === 'suit') for (const side of [-1, 1]) m.softBox(side * .26, .87, .233, .17, .034, .032, tint(L.top, 1.32), .008);
      if (L.item) m.group(.55, 0, -step * .16, -.60, () => handItem(m, L));
      faceDetails(m, L);
      if (L.diamond) {
        m.group(0, 3.5, 0, .6, () => m.softBox(0, 0, 0, .22, .22, .22, '#e7b556', .018));
      }
    });
    return m;
  }

  /* Lưới đã nạp sẵn theo dáng bước: dùng chung giữa mọi nhân vật cùng trang phục */
  function pose(R, L, i, simple = !R.gl) {
    const s = STEPS[((i % STEPS.length) + STEPS.length) % STEPS.length];
    return R.part('ava|' + L.key + '|' + (simple ? 'low' : 'full') + '|' + s, () => mesh(L, s, { simple }));
  }
  function prepare(R, L) { for (let i = 0; i < STEPS.length; i++) pose(R, L, i); }

  /* ---------- Khung xem có xoay (dùng cho bục nhân vật và căn phòng) ---------- */
  function viewer(el, o) {
    const s = Geometry.surface(el), R = Geometry.renderer(s.canvas), cv = s.canvas;
    let ang = o.angle, drag = null, lastTouch = -1e9, alive = true, raf = 0, dirty = true;
    cv.style.touchAction = 'pan-y'; cv.style.cursor = 'grab'; cv.style.display = 'block'; cv.style.width = '100%'; cv.style.height = '100%';
    cv.addEventListener('pointerdown', e => { if (!e.isPrimary) return; drag = { x: e.clientX, a: ang }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
    cv.addEventListener('pointermove', e => {
      if (!drag || !e.isPrimary) return;
      ang = o.clamp(drag.a - (e.clientX - drag.x) / Math.max(140, s.w * .5)); lastTouch = performance.now(); dirty = true;
    });
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { drag = null; lastTouch = performance.now(); }));
    const ro = new ResizeObserver(() => { dirty = true; }); ro.observe(el);
    function frame(ms) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!el.isConnected || el.offsetParent === null) return;
      const t = ms / 1000;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (o.sway && !reduced && !drag && performance.now() - lastTouch > 2500) { const goal = o.angle + o.sway * Math.sin(t * .6); if (Math.abs(goal - ang) > 1e-4) { ang += (goal - ang) * .03; dirty = true; } }
      const bob = o.bob && !reduced ? o.bob(t) : null;
      if (bob !== null) dirty = true;
      if (!dirty) return;
      dirty = false;
      s.fit();
      const cam = o.camera(ang, s.w, s.h);
      R.draw(o.parts(R, bob || 0), cam, s.w, s.h, s.dpr);
    }
    raf = requestAnimationFrame(frame);
    return {
      R, redraw() { dirty = true; },
      dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); cv.remove(); }
    };
  }
  /* Khung camera vừa khít một tập điểm */
  function fitCamera(points, angle, tilt, w, h, margin, shift = [0, 0]) {
    const unit = Geometry.camera(angle, 1, 0, 0, tilt), pr = points.map(unit.project);
    const xs = pr.map(p => p[0]), ys = pr.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const scale = margin * Math.min(w / (x1 - x0), h / (y1 - y0));
    return Geometry.camera(angle, scale, w / 2 - (x0 + x1) * scale / 2 + shift[0] * w, h / 2 - (y0 + y1) * scale / 2 + shift[1] * h, tilt);
  }

  /* Bục xoay xem nhân vật (màn tạo nhân vật, hộp thoại lên bậc). Kéo ngang để xoay. */
  function stage(el) {
    let L = null, podium = null;
    const ring = Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI / 18; return [1.52 * Math.cos(a), -.25, 1.52 * Math.sin(a)]; });
    const v = viewer(el, {
      angle: .30, sway: .5, clamp: a => a,
      camera: (a, w, h) => fitCamera([...ring, [0, L && L.diamond ? 3.95 : 3.32, 0]], a, .14, w, h, .80),
      parts(R, bob) {
        if (!podium) podium = R.upload(Interiors.podium());
        const out = [{ mesh: podium }];
        if (L) out.push({ mesh: pose(R, L, 0), angle: .05, y: -.111 });
        return out;
      }
    });
    return {
      show(g, r, opt) { L = look(g, r, opt); v.redraw(); },
      dispose: v.dispose
    };
  }

  /* Nhân vật đứng trong căn phòng học (phòng cắt mặt trước như bản thử) — dùng cho Nhà của bạn */
  function room(el, theme) {
    let L = null, parts = null;
    const isLaw = theme === 'law';
    const corners = (a, b, c, d, y) => [a, b].flatMap(x => [c, d].map(z => [x, y, z]));
    const v = viewer(el, {
      angle: .37, sway: .12, clamp: a => Math.max(-.55, Math.min(.95, a)),
      // Khung hẹp hơn bản thử một chút để nhân vật đủ lớn trong khung hồ sơ
      camera: (a, w, h) => fitCamera([...corners(-3.9, 4.9, -3.3, 3.3, -.3), [-3.9, 3.3, -3.6], [4.9, 3.3, -3.6]], a, .42, w, h, 1.0),
      parts(R) {
        if (!parts) parts = [R.upload(Interiors.floor(isLaw)), R.upload(Interiors.room(isLaw))];
        const out = [{ mesh: parts[0] }, { mesh: parts[1] }];
        if (L) out.push({ mesh: pose(R, L, 0), x: 1.12, z: 1.27, angle: -.12, scale: SCALE, y: .014 });
        return out;
      }
    });
    return {
      show(g, r, opt) { L = look(g, r, opt); v.redraw(); },
      dispose: v.dispose
    };
  }

  return { look, mesh, pose, prepare, stage, room, SCALE, STEPS, TEE, tint };
})();
