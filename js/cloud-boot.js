/* Chỉ nạp Firebase (js/cloud.js + SDK từ gstatic) khi đã điền cấu hình và trang chạy qua http(s).
   Chưa điền cấu hình, hoặc mở bằng nháy đúp file://, thì app chạy kiểu cũ: không tài khoản,
   tiến độ chỉ lưu trong trình duyệt (giống chế độ DEMO của app Sân 8).
   window.CloudLoad: Promise<Cloud|null>; app.js chờ nó trước khi chọn màn đầu. */
const C = window.FIREBASE_CONFIG || {};
window.CloudLoad = (C.apiKey && C.projectId && /^https?:$/.test(location.protocol))
  ? import('./cloud.js' + new URL(import.meta.url).search).then(() => window.Cloud, e => {
      console.error(e);
      throw new Error('Không nạp được Firebase. Kiểm tra mạng, rồi tải lại trang.');
    })
  : Promise.resolve(null);
