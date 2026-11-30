/* ============ CẤU HÌNH FIREBASE ============
   1) Dán cấu hình web của dự án Firebase vào đây
      (Firebase Console > Project settings > Your apps > Web app > Config).
   2) Để trống apiKey => app chạy kiểu cũ: không tài khoản, tiến độ chỉ lưu trong trình duyệt.
   Các giá trị này KHÔNG phải bí mật: ai mở trang cũng thấy. Dữ liệu được bảo vệ bằng
   firebase/firestore.rules (dán vào Firebase Console > Firestore > Rules).
   Hướng dẫn đầy đủ: HUONG-DAN-FIREBASE-GITHUB.md */
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAWitAtWyHqNQT58H-Vbb3dFW5pEmS9mM0',
  authDomain: 'investor-learning-hub.firebaseapp.com',
  projectId: 'investor-learning-hub',
  appId: '1:133529563259:web:f4c80ce7ecda75e13c72de',

  // Realtime Database (phố trực tuyến: thấy nhau trên phố). Để trống = tắt, mỗi người chỉ thấy mình.
  // Firebase Console > Realtime Database > Data: đường link trên cùng, vd https://<dự-án>-default-rtdb.asia-southeast1.firebasedatabase.app
  databaseURL: 'https://investor-learning-hub-default-rtdb.asia-southeast1.firebasedatabase.app',

  // Email Google của người quản trị: thấy mục "Quản trị" trong Nhà của bạn.
  // Phải khớp với email trong firebase/firestore.rules và firebase/database.rules.json (máy chủ kiểm lại).
  adminEmails: ['ttk.142510@gmail.com'],

  // Tăng mỗi khi sửa chữ trên màn đồng ý; mỗi hồ sơ lưu phiên bản người đó đã đồng ý.
  // 1.1 (30/11/2026): thêm dòng "Hiện cho người khác" (phố trực tuyến).
  // 1.2 (30/11/2026): gộp 3 ô đồng ý thành 1 ô.
  consentVersion: '1.2',

  // Hiện trên màn đồng ý. Điền trước khi mời người khác dùng.
  ownerName: 'Vincent Tran',               // họ và tên chủ trang
  contactEmail: 'ttk.142510@gmail.com',    // hộp thư nhận yêu cầu về dữ liệu
  region: 'Singapore (asia-southeast1)'    // vùng đã chọn khi tạo Firestore
};
