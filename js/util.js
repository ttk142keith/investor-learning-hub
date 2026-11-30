/* Tiện ích dùng chung */
/* Đang chạy trên máy (nháy đúp index.html hoặc máy chủ thử localhost)? Chế độ thử chỉ có ở đây, không bao giờ trên bản đưa lên mạng */
/* Phiên bản xuất bản: tools/xuat-ban.ps1 gắn ?v=… vào mọi file trong index.html; các file nạp sau (content/*.js, cloud.js)
   dùng cùng chuỗi này để trình duyệt không lấy file cũ trong bộ nhớ đệm sau khi cập nhật. Chạy trên máy: chuỗi rỗng. */
const ASSET_V = (() => { try { return new URL(document.currentScript.src).search; } catch (e) { return ''; } })();
const LOCAL_DEV =location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('vi-VN');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Ngày theo giờ Việt Nam, dạng YYYY-MM-DD */
const vnDate = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
/* Bỏ dấu tiếng Việt để tìm kiếm */
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/* Thông báo xếp chồng như trang vở: cái mới nằm trên cùng (lật vào từ dưới),
   cái cũ lùi ra sau, nhỏ dần, chỉ lộ mép trên; thấy tối đa 3 lớp */
function toast(html, kind = '') {
  const box = $('#toasts'), t = document.createElement('div');
  t.className = 'toast ' + kind; t.innerHTML = html; t.setAttribute('role', 'status');
  box.appendChild(t); restackToasts();
  setTimeout(() => { t.classList.add('out'); restackToasts(); }, 2600);
  setTimeout(() => { t.remove(); restackToasts(); }, 3100);
}
function restackToasts() {
  const live = $$('#toasts .toast:not(.out)').reverse();   // mới nhất trước
  live.forEach((t, d) => { t.style.setProperty('--d', d); t.style.zIndex = 20 - d; t.classList.toggle('behind', d >= 1); t.classList.toggle('deep', d >= 3); });
}
/* Hộp thoại: buttons = [{label, primary, onClick}] — onClick trả false thì giữ hộp thoại */
function modal(html, buttons = [{ label: 'Đóng' }]) {
  const m = $('#modal'), card = $('#modalCard');
  card.innerHTML = html + '<div class="modal-btns"></div>';
  const row = card.querySelector('.modal-btns');
  buttons.forEach(b => {
    const el = document.createElement('button');
    el.className = 'btn' + (b.primary ? ' primary' : ''); el.textContent = b.label;
    el.onclick = () => { if (b.onClick && b.onClick() === false) return; m.hidden = true; };
    row.appendChild(el);
  });
  m.hidden = false;
  const first = row.querySelector('.primary') || row.querySelector('button'); first && first.focus();
}
function closeModal() { $('#modal').hidden = true; }
