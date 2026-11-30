/* ============ CÔNG TRÌNH BIỂU TƯỢNG (đa giác phẳng, kiểu sa bàn) ============
   Đổi từ khối vuông sang phong cách bản thử ban-thu-thanh-pho-3d (16/11/2026).
   Chợ (Cơ bản), toà mái vòm (Pháp luật), Bitexco, Landmark 81 và cổng lấy nguyên từ bản thử; các toà còn lại dựng mới cùng cách.
   Chỉ GỢI hình khối; nhãn trên bản đồ vẫn là tên môn, không ghi tên hay logo thương mại (đặc tả 6.1).
   Mỗi mô hình vẽ trong toạ độ riêng (mặt có cửa quay về +z, tâm lô đất ở gốc), rồi được phóng theo META[id].scale.
   gold = true khi tốt nghiệp: các chi tiết nhấn chuyển vàng (mặt đồng hồ, vòm kính, sân trực thăng…).
   Landmarks.build(m, id, {gold, open}) · Landmarks.meta(id) -> {scale, x0, x1, z0, z1, h} (mét, chưa xoay)
   Landmarks.board(m, info) bảng điện tiến độ · Landmarks.ground(L) nền sa bàn · tree/bench/lamp/hedge/fence: cảnh quan. */
const Landmarks = (() => {
  const ivory = '#f6e8c7', stone = '#dfcba5', dark = '#234b4b', gold = '#cea45e';
  const GOLD = '#e2b24c', GOLD2 = '#f2cf74';
  const oval = Geometry.oval, curvedSurface = Geometry.curvedSurface, roofTiles = Geometry.roofTiles;
  const META = {
    coban: { scale: 1.3 }, phapluat: { scale: 1.3 }, moigioi: { scale: 1.3 }, bctc: { scale: 1.25 }, baolanh: { scale: 1.25 },
    qtct: { scale: 1.2 }, phantich: { scale: 1.5 }, quanlyquy: { scale: 1.5 }, phaisinh: { scale: 1.45 },
    'cchn-luat': { scale: 1.5 }, 'cchn-chuyenmon': { scale: 1.5 }, 'cchnqlq-luat': { scale: 1.5 }, 'cchnqlq-cm': { scale: 1.5 },
    gate: { scale: 1.38 }, home: { scale: 1.3 }
  };

  /* ---------- Chi tiết dùng chung (từ bản thử) ---------- */
  function arch(m, x, y, z, w, h, color) {
    const r = w / 2, base = y + h - r;
    const points = [[x - r, y, z], [x + r, y, z]];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; points.push([x + Math.cos(a) * r, base + Math.sin(a) * r, z]); }
    m.face(points, color);
  }
  function clock(m, x, y, z, r, rim = '#ac8b51', face = '#fff6d9') {
    const disk = (zz, rr, col) => m.face(Array.from({ length: 32 }, (_, i) => {
      const a = 2 * Math.PI * i / 32; return [x + rr * Math.cos(a), y + rr * Math.sin(a), zz];
    }), col);
    disk(z, r, rim); disk(z + .008, r * .88, face);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, dx = Math.sin(a), dy = Math.cos(a);
      m.face([[.68, -.023], [.83, -.023], [.83, .023], [.68, .023]].map(([t, s]) => [x + r * (dx * t + dy * s), y + r * (dy * t - dx * s), z + .016]), dark);
    }
    m.face([[x - .04 * r / .58, y - .035 * r / .58, z + .02], [x + .045 * r / .58, y + .02 * r / .58, z + .02], [x - r * .4, y + r * .34, z + .02]], dark);
    m.face([[x - .035 * r / .58, y - .04 * r / .58, z + .021], [x + .04 * r / .58, y + .04 * r / .58, z + .021], [x + r * .4, y + r * .42, z + .021]], dark);
  }
  /* Mái hai dốc có đỉnh chạy theo trục z (đầu hồi nhìn ra phía trước) */
  function roofZ(m, x, y, z, w, d, h, ridge, color) { m.group(x, y, z, Math.PI / 2, () => m.roof(0, 0, 0, d, w, h, ridge, color)); }
  function door(m, x, y, z, w, h) { m.slab(x, y, z, w, h, .05, dark); m.slab(x, y, z + .03, .035, h * .95, .03, gold); }
  function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }

  /* ---------- Toà nhà theo môn ---------- */
  const MODELS = {
    /* Cơ bản — chợ có tháp đồng hồ (bản thử). Vàng: mặt đồng hồ, chóp tháp */
    coban(m, A) {
      m.slab(0, 0, 0, 7.9, .23, 4.6, stone, ivory, .2);
      m.slab(0, .23, -.15, 7.45, 1.7, 3.65, ivory);
      for (const side of [-1, 1]) {
        const x = side * 2.55;
        m.roof(x, 1.88, -.12, 2.7, 3.97, .92, 1.35, '#cc8159');
        m.slab(x, 2.78, -.12, 1.46, .09, .18, '#da9b6e');
        for (const gap of [-.59, .59]) {
          arch(m, x + gap, .24, 1.681, .91, 1.32, '#c3a97e');
          arch(m, x + gap, .24, 1.692, .7, 1.18, '#426263');
          m.slab(x + gap, .24, 1.705, .045, 1.02, .024, '#c5b58d');
        }
        m.slab(x, 1.69, 1.72, 2.55, .1, .2, stone);
      }
      m.slab(0, .23, .2, 2.7, 3.53, 3.3, ivory);
      m.slab(0, 3.68, .2, 2.91, .2, 3.45, stone, ivory);
      m.slab(0, 3.88, .36, 2.16, 1.59, 2.2, '#faedce');
      m.slab(0, 5.42, .36, 2.46, .17, 2.52, stone, ivory);
      m.roof(0, 5.58, .36, 2.57, 2.65, .82, .42, A('#d88659', GOLD));
      m.slab(0, 6.37, .36, .44, .1, .22, A(gold, GOLD2));
      clock(m, 0, 4.72, 1.475, .58, A('#ac8b51', GOLD), A('#fff6d9', GOLD2));
      arch(m, 0, .23, 1.857, 1.53, 1.68, stone);
      arch(m, 0, .23, 1.87, 1.3, 1.50, '#365453');
      m.slab(0, .23, 1.88, .045, 1.42, .035, '#b19e74');
      m.slab(0, 0, 2.37, 2.03, .115, .36, stone, ivory);
      for (const x of [-1.17, 1.17]) m.slab(x, .24, 1.85, .18, 3.18, .14, stone);
      m.slab(0, 2.86, 1.91, 2.2, .2, .16, '#e1cc99');
    // Raised cornices, inset glazing and quiet tile seams give detail without textures.
    for(const side of [-1,1]){
      for(const x of [side*2.55-.59,side*2.55+.59]){
        m.slab(x,.75,1.72,.68,.035,.025,gold);
        m.softBox(x,.18,1.77,1.06,.10,.30,ivory,.025);
        arch(m,x,1.01,1.724,.67,.39,'#839e86');
      }
      m.softBox(side*2.55,.05,2.05,2.30,.28,.48,stone,.06);
      for(let j=0;j<5;j++)oval(m,side*2.55-.9+j*.45,.45,2.05,.29,.27,.25,j%2?'#8a9d63':'#748b58',0,10,5);
      roofTiles(m,side*2.55,1.88,-.12,2.7,3.97,.92,1.35);
    }
    roofTiles(m,0,5.58,.36,2.57,2.65,.82,.42);
    m.softBox(0,.22,1.9,1.53,.10,.24,ivory,.025);
    for(const x of [-.54,.54])m.softBox(x,.33,1.9,.45,.92,.045,'#41635b',.018);
    for(const x of [-.10,.10])m.slab(x,.85,1.94,.027,.18,.035,gold);
    for(const x of [-.92,.92]){
      m.slab(x,1.28,2.0,.12,.28,.11,'#ddae58');
      m.softBox(x,1.27,2.0,.16,.06,.14,dark,.02);
    }
    },
    /* Pháp luật — toà mái vòm hàng cột (bản thử). Vàng: vòm kính */
    phapluat(m, A) {
      m.slab(0, 0, .2, 7.7, .19, 5.35, stone, ivory, .28);
      m.slab(0, .19, .02, 7.3, .19, 4.78, '#dfd4b8', ivory, .22);
      m.drum(0, .38, -.12, 3.4, 1.98, 2.58, '#527775', 36);
      m.drum(0, 2.93, -.12, 3.73, 2.18, .24, stone, 36, 1, ivory);
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12, x = Math.cos(a) * 3.48, z = -.12 + Math.sin(a) * 2.03;
        if (z > 1.8 && Math.abs(x) < .60) continue;
        m.drum(x, .38, z, .17, .17, .2, stone, 8);
        m.drum(x, .57, z, .125, .125, 2.2, ivory, 8, .86);
        m.drum(x, 2.77, z, .17, .17, .18, ivory, 8);
      }
      m.drum(0, 3.17, -.12, 3.6, 2.07, .15, ivory, 36);
      m.drum(0, 3.32, -.12, 2.7, 1.51, .16, A('#a9baaa', '#c99a3c'), 32);
      m.drum(0, 3.48, -.12, 2.36, 1.32, .62, A('#9cc6bc', GOLD), 32, .65);
      m.drum(0, 4.1, -.12, 1.54, .86, .10, ivory, 32);
      m.slab(0, .39, 2.05, 1.65, 1.45, .11, dark);
      m.slab(0, .39, 2.12, .045, 1.43, .04, gold);
      for (let i = 0; i < 3; i++) m.slab(0, 0, 2.96 - i * .23, 2.6, .09 + i * .12, .37, stone, ivory);
    // A rounded copper-green dome with fine ribs, retaining the original door scale.
    curvedSurface(m,(a,t)=>{
      const lat=t*Math.PI/2;
      return [2.72*Math.cos(lat)*Math.sin(a),3.36+.91*Math.sin(lat),-.12+1.53*Math.cos(lat)*Math.cos(a)];
    },A('#719b88', GOLD),40,10);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      for(let j=0;j<10;j++){
        const point=(da,t)=>[2.731*Math.cos(t)*Math.sin(a+da),3.37+.92*Math.sin(t),-.12+1.541*Math.cos(t)*Math.cos(a+da)];
        m.face([point(-.005,j*.145),point(.005,j*.145),point(.005,(j+1)*.145),point(-.005,(j+1)*.145)],'#b6c5a6');
      }
    }
    m.drum(0,4.25,-.12,.57,.34,.07,ivory,32);
    for(const x of [-.62,.62])m.softBox(x,.5,2.13,.44,1.08,.05,'#648777',.02);
    for(const x of [-.1,.1])m.slab(x,1.02,2.19,.028,.22,.03,gold);
    },
    /* Môi giới — bưu điện mặt tiền vàng, cửa vòm, khung cửa xanh, đồng hồ giữa. Vàng: đồng hồ, đỉnh mái */
    moigioi(m, A) {
      const yel = '#e6c27a', yel2 = '#efcf8e', green = '#4f7a64', tile = '#c9714d';
      m.slab(0, 0, 0, 8.2, .22, 4.5, stone, ivory, .18);
      m.slab(0, .22, -.1, 7.8, 1.95, 3.6, yel);
      m.slab(0, 2.17, -.1, 8.0, .16, 3.8, ivory);
      m.roof(0, 2.33, -.1, 7.6, 3.5, .78, 5.2, tile);
      for (const side of [-1, 1]) {
        const x = side * 3.4;
        m.slab(x, .22, .05, 1.3, 2.3, 3.95, yel2);
        m.slab(x, 2.52, .05, 1.44, .14, 4.08, ivory);
        roofZ(m, x, 2.66, .05, 1.36, 3.95, .55, 2.9, tile);
        arch(m, x, .5, 2.03, .78, 1.45, ivory); arch(m, x, .56, 2.04, .58, 1.3, green);
        m.slab(x, .56, 2.05, .03, 1.2, .02, ivory);
      }
      for (const side of [-1, 1]) for (const k of [0, 1]) {
        const x = side * (1.75 + k * .7);
        arch(m, x, .45, 1.71, .5, 1.05, ivory); arch(m, x, .5, 1.72, .36, .92, green);
        m.slab(x, 1.62, 1.71, .42, .34, .02, green);
      }
      m.slab(0, .22, .25, 2.7, 2.9, 3.6, yel2);
      m.slab(0, 3.12, .25, 2.9, .16, 3.75, ivory);
      m.slab(0, 3.28, 1.25, 2.1, .9, .5, yel2);
      m.slab(0, 4.18, 1.25, 2.3, .1, .62, ivory);
      clock(m, 0, 3.72, 1.51, .34, A('#ac8b51', GOLD), A('#fff6d9', GOLD2));
      m.roof(0, 3.28, .1, 2.6, 2.2, .7, 1.4, tile);
      m.roof(0, 4.28, 1.25, 2.3, .62, .45, 1.6, A(tile, GOLD));
      m.slab(0, 4.73, 1.25, .5, .08, .1, A(gold, GOLD2));
      arch(m, 0, .22, 2.06, 1.55, 2.05, ivory); arch(m, 0, .22, 2.07, 1.22, 1.82, '#3f5f55');
      m.slab(0, .22, 2.08, .04, 1.5, .03, '#b19e74');
      m.slab(0, 0, 2.5, 2.4, .12, .5, stone, ivory);
    },
    /* Phân tích đầu tư — tháp búp sen, sân đỗ trực thăng nhô ra (bản thử) trên khối đế. Vàng: sân trực thăng */
    phantich(m, A) {
      m.slab(0, 0, .3, 4.6, .9, 3.8, '#cdd6cf', '#e5e6d6', .2);
      door(m, 0, 0, 2.21, 1.2, .75);
      m.group(0, .9, 0, 0, () => {
        for (let i = 0; i < 11; i++) {
          const a = i / 11, base = 1.2 + .24 * Math.sin(a * 3.6) - a * .22;
          const top = 1.2 + .24 * Math.sin((i + 1) / 11 * 3.6) - (i + 1) / 11 * .22;
          m.drum(0, i * .76, 0, base, .79 * base, .76, i % 3 === 1 ? '#81aeb0' : '#71a3a7', 24, top / base);
          m.drum(0, i * .76 + .69, 0, top + .014, .79 * top + .014, .055, '#c1d6cd', 24);
        }
        m.drum(.9, 5.56, .08, 1.18, .76, .22, A('#b1c6ba', GOLD), 24, 1.09, A('#e4dfc6', GOLD2));
        m.drum(0, 8.36, 0, .9, .69, .35, '#83aaa8', 24, .83);
      });
    },
    /* Quản lý quỹ — chùm ống kính cao thấp, chóp khung (bản thử) trên khối đế. Vàng: khung chóp */
    quanlyquy(m, A) {
      m.slab(0, 0, .15, 4.3, .9, 3.4, '#cdd6cf', '#e5e6d6', .2);
      door(m, 0, 0, 1.86, 1.2, .75);
      const stems = [[-.77, .14, 6.6], [.75, .13, 7.7], [0, .71, 8.7], [-.43, -.34, 9.75], [.33, -.41, 10.85], [0, 0, 12.0]];
      for (const [x, z, h] of stems) {
        m.slab(x, 0, z, .83, h, .84, '#78a4aa', '#cddacf', .08);
        for (const dx of [-.29, .27]) m.slab(x + dx, 0, z + .43, .055, h, .035, '#b7cfc8');
        for (let j = 1; j < h; j += .7) m.slab(x, j, z + .42, .73, .033, .026, '#9cbab6');
      }
      m.drum(0, 12, 0, .14, .14, .54, A('#9cae9e', GOLD), 8, .65); m.drum(0, 12.54, 0, .048, .048, .95, A(gold, GOLD2), 6, .3);
    },
    /* Phân tích BCTC — ngân hàng hàng cột, mái mansard, vòm đồng. Vàng: vòm đồng */
    bctc(m, A) {
      const wall = '#efe3c4';
      m.slab(0, 0, 0, 7.8, .35, 4.8, stone, ivory, .2);
      m.slab(0, .35, -.1, 7.2, 2.3, 3.9, wall);
      m.slab(0, 2.65, -.1, 7.5, .18, 4.1, ivory);
      m.roof(0, 2.83, -.1, 7.3, 4.0, .85, 5.6, '#6b7b7e');
      for (let i = 0; i < 6; i++) { const x = -3.0 + i * 1.2; m.slab(x, 3.1, 1.55, .32, .36, .2, '#8a989a'); }
      m.drum(0, 3.55, -.1, .98, .98, .42, ivory, 18);
      m.dome(0, 3.97, -.1, .92, .92, .92, A('#7fae9b', GOLD), 16, 6);
      m.drum(0, 4.82, -.1, .16, .16, .38, A(gold, GOLD2), 8, .55);
      for (let i = 0; i < 6; i++) {
        const x = -2.5 + i;
        m.drum(x, .35, 2.1, .18, .18, .15, stone, 8);
        m.drum(x, .5, 2.1, .13, .13, 1.95, ivory, 8, .9);
        m.drum(x, 2.43, 2.1, .19, .19, .12, ivory, 8);
        if (i < 5) { m.slab(x + .5, .75, 1.86, .4, .62, .03, '#4e6668'); m.slab(x + .5, 1.6, 1.86, .4, .5, .03, '#4e6668'); }
      }
      m.slab(0, 2.5, 2.1, 6.0, .25, .52, ivory);
      m.face([[-3.0, 2.75, 2.36], [3.0, 2.75, 2.36], [0, 3.4, 2.36]], ivory);
      m.face([[-2.4, 2.82, 2.37], [2.4, 2.82, 2.37], [0, 3.27, 2.37]], '#e6d8b5');
      door(m, 0, .35, 1.87, 1.0, 1.45);
      m.slab(0, 0, 2.58, 3.0, .22, .44, stone, ivory);
    },
    /* Bảo lãnh phát hành — nhà hát vòm lớn mặt tiền, tượng hai bên. Vàng: tượng */
    baolanh(m, A) {
      const wall = '#f3e6c8', face = '#f7ebd2';
      m.slab(0, 0, .1, 7.8, .3, 5.0, stone, ivory, .2);
      for (let i = 0; i < 3; i++) m.slab(0, 0, 2.85 - i * .22, 4.2, .1 + i * .1, .36, stone, ivory);
      m.slab(0, .3, -.2, 7.0, 2.8, 4.0, wall);
      m.slab(0, 3.1, -.2, 7.2, .14, 4.2, ivory);
      m.roof(0, 3.24, -.25, 6.8, 3.7, .6, 5.0, '#93ab9e');
      m.slab(0, .3, 1.55, 3.4, 3.35, .7, face);
      m.slab(0, 3.65, 1.55, 3.6, .14, .8, ivory);
      arch(m, 0, .3, 1.91, 2.55, 2.95, '#e2cfa6'); arch(m, 0, .3, 1.92, 2.15, 2.68, '#c9b083');
      m.slab(0, .3, 1.94, 1.6, 1.35, .03, '#3d5c5a');
      arch(m, 0, 1.75, 1.95, 1.3, .95, '#86a3a0');
      m.face(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [Math.cos(a) * .7, 3.79 + Math.sin(a) * .42, 1.9]; }).concat([[-.7, 3.79, 1.9]]), A('#d9b45f', GOLD));
      for (const side of [-1, 1]) {
        const x = side * 2.85;
        m.slab(x, .3, 1.5, 1.25, 3.45, .95, face);
        m.slab(x, 3.75, 1.5, 1.35, .14, 1.05, ivory);
        arch(m, x, .62, 1.98, .62, 1.15, ivory); arch(m, x, .66, 1.99, .48, 1.04, '#5d7b77');
        m.slab(x, 2.2, 1.98, .5, .7, .02, '#5d7b77');
        m.slab(x, 3.89, 1.5, .44, .26, .44, stone, ivory);
        m.drum(x, 4.15, 1.5, .14, .11, .5, A('#f4efe3', GOLD), 8, .75);
        m.dome(x, 4.74, 1.5, .12, .12, .12, A('#f4efe3', GOLD2), 8, 4);
        m.slab(x + side * .12, 4.42, 1.5, .08, .3, .07, A('#f4efe3', GOLD));
      }
    },
    /* Quản trị công ty — dinh thự trắng trên thềm đá, màn "đốt trúc", mái đua. Vàng: mái tầng thượng */
    qtct(m, A) {
      m.slab(0, 0, 0, 9.0, .55, 5.4, '#d6cfba', '#e4dcc6', .15);
      m.slab(0, 0, 2.9, 2.8, .2, .5, stone, ivory); m.slab(0, .2, 2.65, 2.8, .2, .3, stone, ivory);
      m.slab(0, .55, -.2, 7.6, 2.5, 3.6, '#f2efe6');
      m.slab(0, .75, 1.61, 7.0, 2.1, .02, '#88a3a1');
      for (let x = -3.4; x <= 3.41; x += .34) m.slab(x, .75, 1.7, .075, 2.12, .16, '#f8f5ec');
      m.slab(0, 1.78, 1.82, 7.2, .07, .12, '#e7e1d1');
      m.slab(0, 3.05, -.2, 8.7, .2, 4.7, '#f7f4ec', '#fbf9f2');
      m.slab(0, 3.25, -.5, 3.4, .8, 2.2, A('#ece6d6', GOLD));
      m.slab(0, 4.05, -.5, 4.1, .12, 2.8, A('#f7f4ec', GOLD2));
      door(m, 0, .55, 1.63, 1.1, 1.5);
      for (const side of [-1, 1]) { m.drum(side * 3.9, .55, 2.25, .32, .32, .3, '#cfc6ad', 10); m.dome(side * 3.9, 1.0, 2.25, .3, .28, .3, '#86a571', 9, 4); }
    },
    /* Phái sinh — gợi Saigon Marina IFC tại Ba Son (chốt 24/11/2026).
       Thân kính vuông, năm tầng vườn giật cấp gần đỉnh, khối kính mái bằng phía trên.
       Vàng khi tốt nghiệp: viền tầng giật cấp và viền mái. */
    phaisinh(m, A) {
      const glass = '#80a6a5', frame = '#cbd0bf', trim = '#e4d7b8', leaf = '#889b66';
      // Các nan kính là mặt phẳng ghép vào bốn mặt để giảm số tam giác.
      function glazedBlock(y, h, w, d, rows) {
        m.slab(0, y, -.15, w, h, d, glass, '#b4c6bc', .04);
        for (let side = 0; side < 4; side++) {
          const width = side % 2 ? d : w, depth = side % 2 ? w : d;
          m.group(0, 0, -.15, side * Math.PI / 2, () => {
            const front = depth / 2 + .008, columns = Math.round(width / .46);
            for (let col = 0; col <= columns; col++) {
              const x = -.5 * width + .035 + (width - .07) * col / columns;
              m.face([[x - .016, y, front], [x + .016, y, front], [x + .016, y + h, front], [x - .016, y + h, front]], frame);
            }
            for (let row = 0; row <= rows; row++) {
              const level = y + .02 + (h - .04) * row / rows;
              m.face([[-width / 2 + .025, level - .018, front], [width / 2 - .025, level - .018, front], [width / 2 - .025, level + .018, front], [-width / 2 + .025, level + .018, front]], trim);
            }
          });
        }
      }
      m.slab(0, 0, 0, 5.8, .12, 3.8, stone, ivory, .15);
      glazedBlock(.12, 1.5, 5.38, 3.12, 2);
      m.slab(0, 1.62, -.15, 5.68, .18, 3.55, trim, ivory, .07);
      glazedBlock(1.80, 9.06, 2.65, 2.32, 22);
      m.slab(0, 10.86, -.15, 2.82, .12, 2.49, A(trim, GOLD), A(ivory, GOLD2), .04);
      // Năm tầng vườn rộng dần về phía dưới theo hình tham chiếu.
      for (let level = 0; level < 5; level++) {
        const y = 7.05 + level * .43, w = 4.12 - level * .24, d = 3.32 - level * .18;
        m.rings(rect(-w / 2 + .10, w / 2 - .10, -.15 - d / 2 + .10, -.15 + d / 2 - .10),
          rect(-w / 2, w / 2, -.15 - d / 2, -.15 + d / 2), y, y + .22, '#8e9e8a', '#c2c9a6');
        m.slab(0, y + .22, -.15, w + .04, .075, d + .04, A(trim, GOLD), A(ivory, GOLD2), .035);
        for (const side of [-1, 1]) {
          m.slab(0, y + .295, -.15 + side * (d / 2 - .11), w - .14, .105, .16, leaf, '#a8b683', .04);
          m.slab(side * (w / 2 - .11), y + .295, -.15, .16, .105, d - .38, leaf, '#a8b683', .04);
        }
      }
      for (const side of [-1, 1]) {
        m.slab(side * 2.02, 1.8, -.15, .95, .16, 2.92, trim, ivory, .04);
        m.slab(side * 2.02, 1.96, -.15, .80, .11, 2.75, leaf, '#a8b683', .08);
        m.drum(side * 2.28, .12, 1.38, .24, .24, .23, trim, 8);
        m.dome(side * 2.28, .48, 1.38, .24, .20, .24, leaf, 8, 4);
      }
      door(m, 0, .12, 1.425, 1.30, 1.48);
      for (const x of [-.72, .72]) m.slab(x, .12, 1.47, .12, 1.49, .18, trim);
      m.slab(0, 1.61, 1.53, 1.70, .105, .85, trim, ivory, .04);
      // Bảng môn học biểu thị hai chiều tăng và giảm.
      m.slab(1.63, .62, 1.43, .97, .68, .09, '#b8a06e', trim, .03);
      m.slab(1.63, .68, 1.482, .85, .56, .02, dark);
      const arrowParts = [
        [[-.15, -.13], [-.105, -.175], [.07, 0], [.025, .045]],
        [[-.075, .14], [.16, .14], [.16, -.095]]
      ];
      for (const shape of arrowParts) {
        m.face(shape.map(([x, y]) => [1.41 + x, .97 + y, 1.499]), '#b1c87b');
        m.face(shape.map(([x, y]) => [1.84 + x, .94 - y, 1.499]), '#ce8d6c');
      }
    },
    /* CCHN MG · Luật — khối kính Sở giao dịch có bảng điện chạy chữ. Vàng: mái */
    'cchn-luat'(m, A) {
      m.slab(0, 0, 0, 5.8, .3, 4.8, stone, ivory, .15);
      m.slab(0, .3, 0, 5.2, 6.0, 4.2, '#7f9fae', '#a9c0c6');
      for (let y = 1; y < 6; y++) m.slab(0, .3 + y * .95, 2.11, 5.22, .05, .02, '#c4d4d2');
      for (let x = -2.1; x <= 2.11; x += .7) m.slab(x, .3, 2.11, .05, 6.0, .02, '#a9bfc0');
      m.slab(0, 6.3, 0, 5.5, .28, 4.5, A('#e1e4dc', GOLD));
      m.slab(1.1, 6.58, -.6, 1.8, .6, 1.6, A('#cfd6d0', GOLD2));
      m.slab(0, 1.62, 2.14, 5.3, .44, .06, '#1f2a2c');
      for (let k = 0; k < 14; k++) for (let r = 0; r < 2; r++) m.slab(-2.4 + k * .37 + r * .18, 1.68 + r * .18, 2.18, .2, .11, .02, (k + r * 2) % 3 ? '#5fd18a' : '#e2645a');
      m.slab(0, 1.2, 2.45, 2.4, .08, .7, '#e6e3d6');
      door(m, 0, .3, 2.12, 1.4, .9);
    },
    /* CCHN MG · Chuyên môn — tháp vát đỉnh. Vàng: đỉnh vát */
    'cchn-chuyenmon'(m, A) {
      m.slab(0, 0, .2, 5.4, 1.2, 4.4, '#cfcabb', '#e2ddce', .15);
      door(m, 0, 0, 2.41, 1.3, .9);
      m.slab(0, 1.2, -.1, 3.2, 9.0, 3.0, '#7d93a8', '#93a8b8');
      for (let x = -1.2; x <= 1.21; x += .4) m.slab(x, 1.2, 1.41, .06, 9.0, .02, '#b6c4cc');
      for (let y = 2.2; y < 10; y += 1.2) m.slab(0, y, 1.41, 3.22, .04, .02, '#a6b6c1');
      m.rings(rect(-1.6, 1.6, -1.6, 1.4), rect(-1.6, 1.6, -1.6, -.4), 10.2, 12.3, A('#8ea6b8', GOLD), A('#a9bccb', GOLD2));
      m.drum(-1.2, 12.3, -1.3, .05, .05, .9, '#c9d3cf', 6, .4);
    },
    /* CCHN QLQ · Luật — tháp giật cấp có chóp. Vàng: chóp */
    'cchnqlq-luat'(m, A) {
      m.slab(0, 0, .2, 5.0, 1.0, 4.2, '#cfcabb', '#e2ddce', .15);
      door(m, 0, 0, 2.31, 1.3, .85);
      let y = 1.0;
      for (const [w, d, h] of [[3.4, 3.0, 6.0], [2.8, 2.5, 2.8], [2.2, 2.0, 2.0], [1.5, 1.4, 1.2]]) {
        m.slab(0, y, -.1, w, h, d, '#88a0ad', '#d7ddd8');
        for (let x = -w / 2 + .35; x < w / 2 - .2; x += .45) m.slab(x, y, -.1 + d / 2 + .01, .08, h, .02, '#c3cfd2');
        m.slab(0, y + h - .12, -.1, w + .1, .12, d + .1, '#d7ddd8');
        y += h;
      }
      m.drum(0, y, -.1, .14, .14, 2.6, A('#c9d3cf', GOLD), 8, .12);
    },
    /* CCHN QLQ · Chuyên môn — tháp đá ô cửa kính, mũ mái hai tầng. Vàng: mũ mái */
    'cchnqlq-cm'(m, A) {
      const st = '#d8d3c4', cap = '#6f6aa3';
      m.slab(0, 0, .2, 5.2, 1.0, 4.2, '#cfcabb', '#e2ddce', .15);
      door(m, 0, 0, 2.31, 1.3, .85);
      m.slab(0, 1.0, -.1, 3.8, 7.8, 3.4, st);
      for (let r = 0; r < 9; r++) for (let c = 0; c < 5; c++) m.slab(-1.45 + c * .725, 1.35 + r * .82, 1.61, .42, .5, .03, '#5b6e85');
      m.slab(0, 8.8, -.1, 4.4, .3, 4.0, A(cap, GOLD));
      m.slab(0, 9.1, -.1, 3.0, .7, 2.6, st);
      m.slab(0, 9.8, -.1, 3.6, .28, 3.2, A(cap, GOLD2));
      m.slab(0, 10.08, -.1, 1.2, .3, 1.0, A('#8e88c4', GOLD));
    },
    /* Cổng khu CCHN — gác có cửa sổ tròn, hai tầng mái (bản thử). Mở khu: cửa sổ sáng vàng, hai cánh cửa mở vào trong */
    gate(m, A, o) {
      for (const x of [-1.48, 1.48]) {
        m.slab(x, 0, 0, .52, .22, .68, stone); m.slab(x, .22, 0, .38, 2.1, .5, '#c09872');
        m.slab(x, 2.29, 0, .65, .19, .73, ivory);
      }
      m.slab(0, 2.43, 0, 3.76, .21, 1.5, '#a45e42');
      m.roof(0, 2.62, 0, 4.25, 1.87, .47, 3.0, '#bd7955');
      m.slab(0, 3.06, 0, 2.03, .95, 1.06, '#ac694f');
      m.face(Array.from({ length: 20 }, (_, i) => [.34 * Math.cos(i * Math.PI / 10), 3.54 + .34 * Math.sin(i * Math.PI / 10), .537]), o.open ? '#ffd257' : '#f5dfa3');
      m.slab(0, 3.22, .55, .055, .64, .03, '#9a6746');
      m.slab(0, 3.51, .55, .65, .055, .03, '#9a6746');
      m.roof(0, 3.99, 0, 2.85, 1.87, .59, 1.7, '#b5704a');
      m.slab(0, 4.56, 0, 1.83, .085, .16, gold);
      if (o.open) for (const s of [-1, 1]) m.slab(s * 1.2, .02, -.62, .1, 2.05, 1.12, '#7a3b2b');
      else for (const s of [-1, 1]) { m.slab(s * .645, .02, 0, 1.25, 2.05, .1, '#7a3b2b'); m.slab(s * .16, .9, .06, .06, .06, .04, gold); }
    },
    /* Nhà của bạn — nhà ống phố cổ: tường vàng, cửa chớp xanh, ban công, mái ngói */
    home(m) {
      const wall = '#e8c062', green = '#4f7a50', wood = '#7a4a2a';
      m.slab(0, 0, 0, 4.0, .15, 5.6, stone, ivory, .1);
      m.slab(0, .15, -.3, 3.3, 3.9, 4.6, wall);
      m.slab(0, .15, 2.01, 2.5, 1.5, .04, wood);
      for (let i = -2; i <= 2; i++) m.slab(i * .5, .2, 2.04, .03, 1.4, .02, '#5c3820');
      m.slab(0, 1.72, 2.25, 3.4, .07, .55, green);
      m.slab(0, 1.92, 2.22, 3.3, .1, .5, ivory);
      for (let i = 0; i < 9; i++) m.slab(-1.6 + i * .4, 2.02, 2.44, .04, .42, .04, '#3f6b45');
      m.slab(0, 2.42, 2.44, 3.3, .05, .06, '#3f6b45');
      for (const side of [-1, 1]) {
        m.slab(side * .8, 2.15, 2.01, .7, 1.15, .04, '#86b4c9');
        m.slab(side * .8 - .44, 2.15, 2.03, .16, 1.15, .04, green); m.slab(side * .8 + .44, 2.15, 2.03, .16, 1.15, .04, green);
        m.drum(side * 1.3, 2.02, 2.3, .13, .13, .18, '#b9744c', 8); m.dome(side * 1.3, 2.32, 2.3, .2, .2, .2, '#7d9b5f', 8, 4);
      }
      m.slab(0, 3.55, 2.02, .9, .4, .04, '#86b4c9');
      m.slab(0, 4.05, -.3, 3.5, .1, 4.8, '#c9a26a');
      roofZ(m, 0, 4.15, -.3, 3.6, 4.9, 1.05, 3.4, '#b5523b');
      m.drum(1.45, 1.25, 2.3, .13, .13, .26, '#c8473a', 8, .85);
    }
  };

  function build(m, id, o = {}) {
    const f = MODELS[id]; if (!f) return;
    f(m, (c, g) => (o.gold ? (g || GOLD) : c), o);
  }

  /* Kích thước thật (mét) của từng mô hình, đo một lần */
  const metas = {};
  function meta(id) {
    if (metas[id]) return metas[id];
    const m = new Geometry.Mesh(); build(m, id, { open: false });
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, h = 0;
    for (const f of m.faces) for (const [x, y, z] of f.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); h = Math.max(h, y); }
    const k = META[id].scale;
    return (metas[id] = { scale: k, x0: x0 * k, x1: x1 * k, z0: z0 * k, z1: z1 * k, h: h * k });
  }

  /* ---------- Bảng điện tiến độ (giống bảng giá chứng khoán) ----------
     N ô = N level, xếp từ hàng dưới lên; ô đã đạt sáng xanh, ô đang xây sáng dần từ dưới lên, ô chưa đạt tối.
     Tốt nghiệp: cả bảng vàng và cờ đuôi nheo vàng. Khu CCHN chưa mở: bảng tắt. Bảng quay về phía nam (camera). */
  function board(m, inf) {
    const L = inf.L, cols = L <= 5 ? L : (L <= 8 ? 4 : 5), rows = Math.ceil(L / cols);
    const C = .26, G = .06, W = cols * (C + G) + G, H = rows * (C + G) + G, y0 = .92;
    for (const s of [-1, 1]) m.slab(s * (W / 2 - .12), 0, 0, .09, y0 + .05, .09, '#4d5a52');
    m.slab(0, y0, 0, W + .1, H + .1, .13, dark, '#2e5856', .03);
    for (let i = 0; i < L; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      const x = -W / 2 + G + C / 2 + c * (C + G), y = y0 + .05 + G + r * (C + G);
      let col;
      if (inf.locked) col = '#33403f';
      else if (inf.graduated) col = (c + r) % 2 ? GOLD2 : GOLD;
      else if (i < inf.floor) col = '#8fd08a';
      else col = '#4a6660';
      m.slab(x, y, .075, C, C, .02, col);
      if (!inf.locked && !inf.graduated && i === inf.floor && inf.partial > .02) m.slab(x, y, .09, C, C * inf.partial, .015, '#c8efb6');
    }
    if (inf.graduated) {
      const px = W / 2 + .02, top = y0 + H + .1;
      m.slab(px, 0, 0, .05, top + .55, .05, '#6e6a58');
      m.face([[px, top + .55, 0], [px, top + .25, 0], [px + .5, top + .4, 0]], GOLD);
    }
    return { w: W + .1, h: y0 + H + .1 };
  }

  /* ---------- Cảnh quan (bản thử) ---------- */
  function tree(m,x,z,k,tone){
    m.drum(x,0,z,.74*k,.66*k,.17,'#c2bc9e',12,1,'#849b70');
    m.drum(x,.17,z,.13*k,.13*k,1.12*k,'#876d50',8,.83);
    const canopy=[[0,1.9,0,.79,tone],[-.49,1.55,.12,.57,'#8fa66b'],[.48,1.60,.06,.56,'#819b60'],[-.1,1.62,.47,.58,'#98ae72'],[.12,2.27,-.07,.53,'#a4b87b']];
    for(const [dx,dy,dz,r,col] of canopy.slice(0,m.simple?3:5))
      oval(m,x+dx*k,dy*k,z+dz*k,r*k,r*.9*k,r*.87*k,col,0,12,7);
  }
  function bench(m, x, z, a) {
    m.group(x, 0, z, a, () => {
      for (const u of [-.60, .60]) m.slab(u, 0, 0, .12, .43, .57, '#395454');
      for (let i = 0; i < 3; i++) m.slab(0, .41, -.18 + i * .18, 1.65, .09, .13, '#bb8d59');
      for (const u of [-.61, .61]) m.slab(u, .42, -.24, .08, .48, .08, dark);
      m.slab(0, .73, -.24, 1.65, .19, .10, '#c9a06a');
    });
  }
  function lamp(m, x, z) {
    m.group(x, 0, z, 0, () => {
      m.drum(0, 0, 0, .20, .20, .21, dark, 8);
      m.drum(0, .21, 0, .073, .073, 1.6, dark, 8, .76);
      m.drum(0, 1.81, 0, .16, .16, .37, '#fff2be', 6, 1.36);
      m.drum(0, 2.18, 0, .24, .24, .18, dark, 6, .28);
    }, 1.45);
  }
  function hedge(m, x, z, w, d) { m.slab(x, 0, z, w, .55, d, '#869f72', '#9cb487', .18); }
  /* Bồn cỏ viền đá, hàng cây bụi thấp chạy quanh mép (concept quảng trường 24/11/2026). [x0,x1] × [z0,z1] tính bằng mét */
  function bed(m, x0, x1, z0, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, t = .34;
    m.slab(cx, 0, cz, w, .17, d, '#cdbf9f', ivory, .1);
    m.slab(cx, .17, cz, w - .2, .025, d - .2, '#93ad74', '#9cb77c');
    for (const z of [z0 + .1 + t / 2, z1 - .1 - t / 2]) m.slab(cx, .17, z, w - .2, .36, t, '#7f9a69', '#91ab77', .12);
    for (const x of [x0 + .1 + t / 2, x1 - .1 - t / 2]) m.slab(x, .17, cz, t, .36, d - .2 - 2 * t, '#7f9a69', '#91ab77', .12);
  }
  /* Bồn cây vuông giữa quảng trường: bồn cỏ có một cây lớn ở giữa */
  function planter(m, x, z, size, k, tone) {
    bed(m, x - size / 2, x + size / 2, z - size / 2, z + size / 2);
    m.group(0, .19, 0, 0, () => tree(m, x, z, k, tone));
  }
  /* Người đi dạo trên quảng trường: dáng đơn giản ít mặt (bản thử visitor) để đông người vẫn nhẹ.
     style: số nguyên chọn màu áo, da, tóc, váy, cà vạt, túi. Không có tên, không bấm vào được. */
  const COATS = ['#2f3d5a', '#4b5058', '#7d8288', '#b49f7c', '#3d5a52', '#6b3b45', '#29354d'];
  const SKINS = ['#f3cfac', '#e8bb94', '#f6dbbf', '#d9a882'];
  const HAIRS = ['#4a3328', '#2f2a28', '#5a3a29', '#6e4a33', '#3a2c26'];
  function person(m, style) {
    const coat = COATS[style % COATS.length], skin = SKINS[style % 4], hair = HAIRS[style % 5];
    const female = style % 2 === 1, skirt = female && style % 4 === 1;
    for (const side of [-1, 1]) {
      const x = side * .095;
      m.slab(x, 0, .025, .15, .085, .24, '#3a302a');
      m.slab(x, .085, 0, .135, skirt ? .3 : .39, .15, skirt ? skin : '#363c48');
    }
    if (skirt) m.drum(0, .3, 0, .22, .15, .2, coat, 8, .95);
    m.drum(0, .46, 0, .235, .155, .36, coat, 8, 1.1);
    m.drum(0, .82, 0, .26, .17, .1, coat, 8, .62);
    m.face([[-.1, .915, .125], [.1, .915, .125], [0, .69, .163]], '#f4efe4');
    if (!female && style % 3 === 0) m.face([[0, .9, .145], [.032, .82, .162], [.013, .72, .172], [-.018, .78, .167]], '#c39a48');
    if (female && style % 3 === 0) m.face([[-.07, .9, .15], [.07, .9, .15], [0, .8, .168]], '#d9a93f');
    for (const side of [-1, 1]) {
      m.drum(side * .25, .5, 0, .072, .082, .33, coat, 6, .9);
      m.drum(side * .25, .44, .02, .058, .062, .08, skin, 6);
    }
    m.drum(0, .9, 0, .07, .07, .1, skin, 5);
    m.dome(0, 1.25, 0, .34, .35, .31, skin, 9, 4);
    m.dome(0, 1.31, -.035, .365, .33, .33, hair, 9, 4);
    if (female) m.dome(0, 1.12, -.12, .34, .3, .22, hair, 8, 3);
    for (const x of [-.11, .11]) m.slab(x, 1.2, .29, .048, .055, .012, '#3a2c26');
    m.slab(0, 1.1, .3, .07, .018, .01, '#c77a6a');
    if (style % 5 === 2) m.slab(.31, .28, .02, .09, .22, .27, '#7b4a2c');
    else if (style % 7 === 3) m.slab(.29, .38, .04, .03, .26, .2, '#2c2c2a');
  }
  /* Tường rào thấp chạy dọc trục x, cột trụ mỗi 2,4 m */
  function fence(m, xa, xb, z) {
    const len = xb - xa, cx = (xa + xb) / 2;
    m.slab(cx, 0, z, len, .62, .28, '#cdbf9f', ivory);
    m.slab(cx, .62, z, len + .04, .08, .34, ivory);
    for (let x = xa; x <= xb + .01; x += Math.max(1.2, len / Math.max(1, Math.round(len / 2.4)))) {
      m.slab(x, 0, z, .42, .95, .42, '#c09872'); m.slab(x, .95, z, .5, .1, .5, ivory);
    }
  }

  /* ---------- Nền sa bàn ----------
     L: {x0,x1,z0,z1} mép sa bàn; pave: [[x0,x1,z0,z1]…] mặt lát; lanes: lối đi; lots: lô đất dưới toà; rose: [x,z] la bàn. */
  function ground(L, { simple = false } = {}) {
    const m = new Geometry.Mesh({ simple });
    const w = L.x1 - L.x0, d = L.z1 - L.z0, cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2;
    m.slab(cx, -.72, cz, w - .1, .38, d - .1, '#889a84', '#a4b39a', 1.2);
    m.slab(cx, -.34, cz, w - .05, .16, d - .05, '#bea879', '#d9ca9e', 1.2);
    m.slab(cx, -.18, cz, w, .18, d, '#c5c8ad', '#b0c09c', 1.2);
    const tones = ['#e8e0c9', '#eae3cf', '#e3dbc3', '#e6dfca'];
    for (const [x0, x1, z0, z1] of L.lots || []) m.slab((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, .026, z1 - z0, '#d3cdb4', '#d6d0b8', .3);
    for (const [x0, x1, z0, z1] of L.lanes || []) m.slab((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, .03, z1 - z0, '#e2dac1', '#e6ddc4', .12);
    for (const [x0, x1, z0, z1] of L.pave || []) {
      m.slab((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, .032, z1 - z0, '#dcd5bc', '#ded9bf', .6);
      // Gạch lát là các mặt phẳng ghép, không có ảnh texture.
      const TW = 1.2, TD = 1.04, nx = Math.floor((x1 - x0 - .6) / TW), nz = Math.floor((z1 - z0 - .6) / TD);
      const ox = (x0 + x1) / 2 - nx * TW / 2, oz = (z0 + z1) / 2 - nz * TD / 2;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = ox + (i + .5) * TW, z = oz + (j + .5) * TD;
        m.face([[x - .59, .04, z - .51], [x + .59, .04, z - .51], [x + .59, .04, z + .51], [x - .59, .04, z + .51]], tones[Math.abs(i * 7 + j * 11) % 4]);
      }
    }
    if (L.rose) {
      const [rx, rz] = L.rose;
      m.drum(rx, .046, rz, 2.6, 2.6, .018, '#c4b984', 40);
      m.drum(rx, .064, rz, 2.48, 2.48, .012, '#dad3b0', 40);
      m.drum(rx, .076, rz, 2.1, 2.1, .012, '#e4ddc3', 40);
      for (let i = 0; i < 4; i++) m.group(rx, .09, rz, i * Math.PI / 2, () => {
        m.face([[0, 0, -1.9], [.3, 0, 0], [0, 0, -.3]], '#899e86');
        m.face([[0, 0, -1.9], [-.3, 0, 0], [0, 0, -.3]], '#b5bda0');
      });
    }
    return m;
  }

  return { build, meta, board, ground, tree, bench, lamp, hedge, fence, bed, planter, person, has: id => !!MODELS[id], GOLD };
})();
