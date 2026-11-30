/* ============ NHẠC NỀN ============
   Tự sinh bằng Web Audio (không dùng file nhạc, không lo bản quyền, chạy cả khi không có mạng).
   Hai kiểu, chọn ở menu nút loa (khoá gi_music_style); mặc định Vui vẻ:
   - calm  "Tập trung" (mã lưu vẫn là calm): nhịp 54, tiếng nền mềm đổi hợp âm mỗi 4 ô nhịp (Cmaj9 – Am9 – Fmaj9 – Gsus),
           nốt trầm ngân dài, chuông gió thưa, tiếng sóng xa thở nhẹ
   - happy "Vui vẻ": kiểu nhạc game 8-bit, nhịp 120, vòng C – G – Am – F / C – F – G – C, bè trầm nảy,
           đàn rải, giai điệu tự sinh (mỗi đoạn 8 ô nhịp lặp 2 lần cho dễ nhớ rồi sinh đoạn mới), trống nhẹ
   Mỗi kiểu phát qua một "đường ra" (bus) riêng. Đổi kiểu hoặc tắt nhạc thì bỏ luôn bus cũ: mọi nốt của kiểu cũ
   (kể cả nốt đang ngân dài và tiếng vang) im ngay sau ~0,06 giây, kiểu mới vào liền.
   Trình duyệt chỉ cho phát âm thanh sau lần chạm/bấm đầu tiên, nên nhạc bắt đầu từ lúc đó.
   Nút loa (mọi phần tử [data-snd]) mở menu Vui vẻ / Tập trung / Tắt nhạc (khoá gi_music). Chuyển sang tab khác thì tạm dừng. */
const Music = (() => {
  const KEY = 'gi_music', SKEY = 'gi_music_style';
  // Mặc định: Vui vẻ (chốt 13/11/2026); người dùng chọn Tập trung thì nhớ
  let on = true, style = 'happy', ctx = null, master = null, bus = null, wet = null, timer = 0, next = 0, step = 0, extras = [];
  try { on = localStorage.getItem(KEY) !== 'off'; style = localStorage.getItem(SKEY) === 'calm' ? 'calm' : 'happy'; } catch (e) { /* bộ nhớ bị chặn: dùng mặc định */ }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    return true;
  }
  /* Đường ra của kiểu nhạc đang phát. Mọi nốt, tiếng vang, tiếng sóng của kiểu đó đều đi qua đây. */
  function newBus() {
    bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
    extras = []; step = 0; S().setup();
  }
  /* Bỏ đường ra hiện tại: hạ về 0 trong `fade` giây (tránh tiếng "bụp") rồi ngắt hẳn */
  function dropBus(fade) {
    if (!bus) return;
    const old = bus, oldExtras = extras, t = ctx.currentTime;
    old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => {
      oldExtras.forEach(n => { try { if (n.stop) n.stop(); } catch (e) { /* đã dừng */ } try { n.disconnect(); } catch (e) { /* bỏ qua */ } });
      try { old.disconnect(); } catch (e) { /* bỏ qua */ }
    }, fade * 1000 + 60);
    bus = null; wet = null; extras = [];
  }
  /* Tiếng vang: các đường trễ có phản hồi, lọc bớt âm cao. Mỗi kiểu nhạc dựng lại theo nhịp của nó. */
  function makeWet(taps, amount, cut) {
    const w = ctx.createGain(); w.gain.value = amount;
    taps.forEach(([t, g]) => {
      const dl = ctx.createDelay(3), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
      dl.delayTime.value = t; fb.gain.value = g; lp.type = 'lowpass'; lp.frequency.value = cut;
      w.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(bus);
      extras.push(dl, fb, lp);
    });
    extras.push(w); return w;
  }
  function env(o, peak, t, att, dur, dest) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); (Array.isArray(dest) ? dest : [dest]).forEach(d => g.connect(d)); o.start(t); o.stop(t + dur + .05);
  }
  function osc(type, f, detune) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune; return o; }
  let noiseBuf = null;
  function noise() {
    if (!noiseBuf) { const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, n); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s;
  }

  /* ---------- Kiểu "Tập trung" ---------- */
  const CALM = (() => {
    const BPM = 54, STEP = 60 / BPM / 2, CS = 32;
    const CHORDS = [[48, 55, 59, 62, 64], [45, 52, 55, 59, 60], [41, 48, 52, 55, 57], [43, 50, 55, 57, 62]];
    const BELLS = [76, 79, 81, 84, 86, 88];
    function setup() {
      wet = makeWet([[STEP * 3, .45], [STEP * 5 + .07, .4]], .5, 1400);
      // Tiếng sóng xa: tiếng ồn nâu lọc trầm, âm lượng lên xuống chậm như hơi thở (~12 giây)
      const len = ctx.sampleRate * 6, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
      const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      src.buffer = buf; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 420;
      g.gain.value = .05; lfo.frequency.value = 1 / 12; depth.gain.value = .035;
      lfo.connect(depth); depth.connect(g.gain); src.connect(lp); lp.connect(g); g.connect(bus);
      src.start(); lfo.start(); extras.push(src, lfo, lp, g, depth);
    }
    function pad(notes, t, dur) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = .3; f.connect(bus); f.connect(wet);
      notes.forEach((m, k) => [-5, 5].forEach(dt => {
        const o = osc(k < 2 ? 'sine' : 'triangle', hz(m), dt), g = ctx.createGain(), peak = .022 - k * .002;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 3.5);
        g.gain.setValueAtTime(peak, t + dur - 2.5); g.gain.linearRampToValueAtTime(0, t + dur + 2.5);
        o.connect(g); g.connect(f); o.start(t); o.stop(t + dur + 2.6);
      }));
    }
    function schedule(t, s) {
      const ch = CHORDS[Math.floor(s / CS) % CHORDS.length], pos = s % CS;
      if (pos === 0) { pad(ch, t, CS * STEP); env(osc('sine', hz(ch[0] - 12)), .07, t, 1.2, 9, bus); }
      if (pos % 2 === 0 && pos > 2 && Math.random() < .17) {
        const m = rnd(BELLS), tt = t + Math.random() * .08;
        env(osc('sine', hz(m)), .03, tt, .04, 4.5, [bus, wet]);
        env(osc('sine', hz(m) * 2.01), .006, tt, .04, 2, [bus, wet]);
      }
    }
    return { STEP, VOL: .36, setup, schedule };
  })();

  /* ---------- Kiểu "Vui vẻ" (nhạc game 8-bit) ---------- */
  const HAPPY = (() => {
    const BPM = 120, STEP = 60 / BPM / 2, BAR = 8;              // bước = nốt móc đơn, 8 bước = 1 ô nhịp
    const PROG = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [60, 64, 67], [53, 57, 60], [55, 59, 62], [60, 64, 67]];
    const SCALE = [72, 74, 76, 79, 81, 84, 86, 88];             // ngũ cung Đô trưởng, quãng giai điệu
    const RHY = [[1, 0, 1, 1, 0, 1, 0, 1], [1, 0, 0, 1, 1, 0, 1, 0], [1, 1, 0, 1, 0, 1, 1, 0], [1, 0, 1, 0, 1, 0, 0, 0]];
    let phrase = null, plays = 0, lead = null;
    /* Giai điệu 8 ô nhịp: đi từng bậc trên âm giai, phách mạnh ưu tiên nốt thuộc hợp âm, ô cuối về nốt chủ */
    function makePhrase() {
      const out = []; let idx = 2;
      for (let b = 0; b < PROG.length; b++) {
        const r = b === PROG.length - 1 ? RHY[3] : rnd(RHY.slice(0, 3)), pcs = PROG[b].map(m => m % 12);
        for (let k = 0; k < BAR; k++) {
          if (!r[k]) { out.push(null); continue; }
          idx = Math.max(0, Math.min(SCALE.length - 1, idx + rnd([-2, -1, -1, 0, 1, 1, 2])));
          if (k % 4 === 0 && pcs.indexOf(SCALE[idx] % 12) < 0) { const near = SCALE.findIndex((m, i) => Math.abs(i - idx) <= 1 && pcs.indexOf(m % 12) >= 0); if (near >= 0) idx = near; }
          out.push(b === PROG.length - 1 && k === 4 ? 72 : SCALE[idx]);
        }
      }
      return out;
    }
    function setup() {
      wet = makeWet([[STEP * 3, .25]], .22, 3000);
      lead = ctx.createBiquadFilter(); lead.type = 'lowpass'; lead.frequency.value = 3200; lead.connect(bus); lead.connect(wet); extras.push(lead);
      phrase = makePhrase(); plays = 0;
    }
    function kick(t) {
      const o = osc('sine', 150), g = ctx.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .18);
      g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.0001, t + .25);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + .3);
    }
    function hat(t, peak, dur, freq, type) {
      const s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = type; f.frequency.value = freq;
      g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + .02);
    }
    function schedule(t, s) {
      const total = PROG.length * BAR, i = s % total, b = Math.floor(i / BAR), k = i % BAR, ch = PROG[b];
      if (i === 0 && s > 0) { plays++; if (plays >= 2) { phrase = makePhrase(); plays = 0; } }   // mỗi đoạn lặp 2 lần
      // Bè trầm nảy
      if ([0, 3, 4, 6].indexOf(k) >= 0) env(osc('triangle', hz(ch[k === 6 ? 2 : 0] - 24)), .16, t, .005, .26, bus);
      // Đàn rải (sóng vuông nhẹ)
      const arp = [0, 1, 2, 1][k % 4];
      env(osc('square', hz(ch[arp] + 12)), .018, t, .004, .14, lead);
      // Giai điệu (vuông + tam giác cho tròn tiếng)
      const m = phrase[i];
      if (m) { env(osc('square', hz(m)), .03, t, .006, .3, lead); env(osc('triangle', hz(m), 4), .04, t, .006, .34, lead); }
      // Trống nhẹ: trống cái phách 1 và 3, trống con phách 2 và 4, chũm chọe nốt lẻ
      if (k === 0 || k === 4) kick(t);
      if (k === 2 || k === 6) hat(t, .07, .12, 1800, 'bandpass');
      if (k % 2 === 1) hat(t, .025, .04, 7000, 'highpass');
    }
    return { STEP, VOL: .6, setup, schedule };
  })();

  const STYLES = { calm: CALM, happy: HAPPY };
  const S = () => STYLES[style];

  function tick() {
    while (next < ctx.currentTime + .3) { S().schedule(next, step); next += S().STEP; step++; }
  }
  /* quick = đang nghe đổi sang kiểu khác: lên âm lượng ngay, không vào dần */
  function start(quick) {
    if (!on) return;
    if (!ctx && !build()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!bus) newBus();
    if (!timer) { next = ctx.currentTime + .05; timer = setInterval(tick, 80); tick(); }   // xếp nốt đầu ngay, không chờ 80 ms
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(S().VOL, ctx.currentTime, quick ? .03 : (style === 'calm' ? 1.5 : .4));
  }
  function stop() {
    if (!ctx) return;
    clearInterval(timer); timer = 0;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, .05);
    dropBus(.12);                                              // bỏ hết nốt đang ngân để lúc bật lại không còn sót
    setTimeout(() => { if (!on && ctx.state === 'running') ctx.suspend(); }, 400);
  }
  /* Đổi kiểu nhạc: cắt kiểu cũ ngay (~0,06 giây) và vào kiểu mới liền; chọn kiểu cũng bật nhạc nếu đang tắt */
  function setStyle(st) {
    if (!STYLES[st]) return;
    const changed = st !== style, wasOn = on;
    try { localStorage.setItem(SKEY, st); } catch (e) { /* bỏ qua */ }
    if (!on) { on = true; try { localStorage.setItem(KEY, 'on'); } catch (e) { /* bỏ qua */ } }
    if (changed) {
      clearInterval(timer); timer = 0;
      if (ctx) dropBus(.06);
      style = st;
    }
    render();
    start(wasOn && changed);
  }
  const LABEL = { happy: 'Vui vẻ', calm: 'Tập trung' };
  function render() {
    $$('[data-snd]').forEach(b => {
      b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', !!menu);
      b.setAttribute('aria-label', 'Nhạc nền: ' + (on ? LABEL[style] : 'đang tắt') + '. Bấm để chọn'); b.title = on ? 'Nhạc: ' + LABEL[style] : 'Nhạc đang tắt';
      b.innerHTML = on
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    });
  }
  function setOn(v) {
    on = v;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* không lưu được thì chỉ áp dụng lần này */ }
    if (on) start(); else stop();
    render();
  }
  function toggle() { setOn(!on); }

  /* Menu ngay tại nút loa: Vui vẻ / Tập trung / Tắt nhạc */
  let menu = null, menuBtn = null;
  function openMenu(btn) {
    closeMenu(); menuBtn = btn;
    menu = document.createElement('div'); menu.className = 'snd-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Nhạc nền');
    const item = (k, icon, title, sub, checked) => '<button type="button" role="menuitemradio" data-k="' + k + '" aria-checked="' + checked + '"><span class="ic" aria-hidden="true">' + icon + '</span><span class="tx"><b>' + title + '</b><small>' + sub + '</small></span><span class="ck" aria-hidden="true">' + (checked ? '✓' : '') + '</span></button>';
    menu.innerHTML = '<div class="snd-h">Nhạc nền</div>' +
      item('happy', '🎮', 'Vui vẻ', 'Nhạc game sôi động', on && style === 'happy') +
      item('calm', '🎧', 'Tập trung', 'Êm, chậm, dễ tập trung học', on && style === 'calm') +
      item('off', '🔇', 'Tắt nhạc', 'Không phát nhạc nền', !on);
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect();
    menu.style.top = Math.round(r.bottom + 6) + 'px';
    menu.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px';
    menu.onclick = e => {
      const it = e.target.closest('[data-k]'); if (!it) return;
      if (it.dataset.k === 'off') setOn(false); else setStyle(it.dataset.k);
      closeMenu(true);
    };
    menu.onkeydown = e => {
      const items = $$('[role=menuitemradio]', menu), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    };
    ($('[aria-checked=true]', menu) || $('[role=menuitemradio]', menu)).focus();
    render();
  }
  function closeMenu(refocus) {
    if (!menu) return;
    menu.remove(); menu = null; render();
    if (refocus && menuBtn) menuBtn.focus();
  }
  function init() {
    $$('[data-snd]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (menu && menuBtn === b) closeMenu(); else openMenu(b); }));
    document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target) && !e.target.closest('[data-snd]')) closeMenu(); }, true);
    document.addEventListener('keydown', e => { if (menu && e.key === 'Escape') { e.stopPropagation(); closeMenu(true); } }, true);
    window.addEventListener('resize', () => closeMenu());
    render();
    const unlock = () => { if (on) start(); if (ctx && ctx.state === 'running') { document.removeEventListener('pointerdown', unlock, true); document.removeEventListener('keydown', unlock, true); } };
    document.addEventListener('pointerdown', unlock, true); document.addEventListener('keydown', unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) { clearInterval(timer); timer = 0; ctx.suspend(); }
      else if (on) start();
    });
  }
  return { init, toggle, setOn, setStyle, style: () => style, isOn: () => on, state: () => (ctx ? ctx.state : 'none') };
})();
document.addEventListener('DOMContentLoaded', Music.init);
