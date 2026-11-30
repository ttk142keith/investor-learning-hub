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

  // Tăng mỗi khi sửa chữ trên màn đồng ý; mỗi hồ sơ lưu phiên bản người đó đã đồng ý.
  consentVersion: '1.0',

  // Hiện trên màn đồng ý. Điền trước khi mời người khác dùng.
  ownerName: 'Vincent Tran',               // họ và tên chủ trang
  contactEmail: 'ttk.142510@gmail.com',    // hộp thư nhận yêu cầu về dữ liệu
  region: 'Singapore (asia-southeast1)'    // vùng đã chọn khi tạo Firestore
};
