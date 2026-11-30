/* ============ TÀI KHOẢN VÀ ĐỒNG BỘ (Firebase) ============
   Cùng cách vận hành với app Sân 8 Tao Đàn: Firebase Auth + Firestore, SDK nạp từ gstatic,
   cấu hình ở js/firebase-config.js, luật bảo mật ở firebase/firestore.rules (dán vào Firebase Console).
   Chỉ được nạp khi đã điền cấu hình (xem js/cloud-boot.js).

   Đăng nhập: chỉ Google, bằng cửa sổ bật lên của Firebase (signInWithPopup).
   Người đã có hồ sơ bấm nút là vào; người mới qua màn tuổi + đồng ý rồi mới tạo hồ sơ,
   không đồng ý thì tài khoản đăng nhập vừa tạo bị xoá (discardNew).

   Dữ liệu (Firestore):
     users/{uid}                 name, gender, variant, outfit, declared, settings, days, consent, createdAt, updatedAt
     users/{uid}/subjects/{sid}  stats, maxFloor, read, tests, hinted, pos?, updatedAt
   Không chép email, tên hay ảnh Google vào Firestore (Firebase Auth đã giữ email).

   Đồng bộ: Store.save() ghi localStorage như cũ rồi gọi Cloud.queue(); tối đa 30 giây một lần
   (và khi ẩn/rời trang) chỉ gửi phần đã đổi (hồ sơ, hoặc từng môn) trong một lô ghi.
   Mở app: bản trên máy chủ thắng.

   Phố trực tuyến (Realtime Database, firebase/database.rules.json):
     street/{uid}  n g v r o x z h s i t  (tên hiển thị, nhân vật, bậc, vị trí, đang ở phố/đang học, môn, thời điểm)
   Chỉ gửi khi nhân vật đổi chỗ (tối đa 2 giây một lần); rời trang hoặc mất mạng thì máy chủ tự xoá.
   Chỉ nhận 30 người hoạt động gần nhất để giữ dung lượng trong gói miễn phí.

   Quản trị (chỉ email trong adminEmails; luật máy chủ kiểm lại): đếm, xem danh sách hồ sơ,
   mở/đóng đăng ký mới (config/app.signupOpen), chặn (bans/{uid} ở cả Firestore và Realtime Database), xoá dữ liệu. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signOut, deleteUser
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import {
  initializeFirestore, doc, getDoc, getDocs, setDoc, deleteDoc, collection, writeBatch, serverTimestamp,
  query as fsQuery, orderBy, limit, getCountFromServer
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import {
  getDatabase, ref, set, remove, onDisconnect, query, orderByChild, limitToLast,
  onChildAdded, onChildChanged, onChildRemoved, onValue, serverTimestamp as rtdbNow
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-database.js';

const C = window.FIREBASE_CONFIG || {};
const app = initializeApp({ apiKey: C.apiKey, authDomain: C.authDomain, projectId: C.projectId, appId: C.appId, databaseURL: C.databaseURL || undefined });
// Không gắn popupRedirectResolver lúc khởi tạo: mã Google chỉ nạp khi bấm đăng nhập
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
auth.languageCode = 'vi';
const db = initializeFirestore(app, {});

const provider = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };

let uid = null;
const ready = new Promise(res => { const off = onAuthStateChanged(auth, u => { uid = u ? u.uid : null; off(); res(u); }); });
onAuthStateChanged(auth, u => { uid = u ? u.uid : null; });

const userRef = () => doc(db, 'users', uid);
const subRef = sid => doc(db, 'users', uid, 'subjects', sid);

/* ---------- Chuyển đổi giữa Store.state và tài liệu Firestore ---------- */
function userFields(st) {
  const p = st.profile, settings = { mapZoom: st.mapZoom };
  if (Number.isFinite(st.mapAngle)) settings.mapAngle = st.mapAngle;
  if (st.practiceMode === 'one' || st.practiceMode === 'list') settings.practiceMode = st.practiceMode;
  return { name: p.name, gender: p.gender, variant: p.variant | 0, outfit: p.outfit || null, declared: !!p.declared, settings, days: st.days || {} };
}
function subjFields(s) {
  const o = { stats: s.stats || {}, maxFloor: s.maxFloor | 0, read: s.read || [], tests: s.tests || [], hinted: !!s.hinted };
  if (s.pos != null) o.pos = s.pos;
  return o;
}
const tsIso = t => (t && typeof t.toDate === 'function') ? t.toDate().toISOString() : null;

/* Chữ ký của phần đã có trên máy chủ, để chỉ gửi phần đổi */
let sig = { user: '', subj: {} };
function signature(st) {
  const s = { user: JSON.stringify(userFields(st)), subj: {} };
  Object.keys(st.subj || {}).forEach(k => { s.subj[k] = JSON.stringify(subjFields(st.subj[k])); });
  return s;
}

/* ---------- Đọc. Trả null nếu tài khoản chưa có hồ sơ ---------- */
async function load() {
  if (!uid) throw new Error('Chưa đăng nhập.');
  const u = await getDoc(userRef());
  if (!u.exists()) return null;
  const d = u.data(), subs = await getDocs(collection(db, 'users', uid, 'subjects'));
  const raw = {
    v: 1,
    profile: { name: d.name, gender: d.gender, variant: d.variant, outfit: d.outfit || null, declared: d.declared === true, createdAt: tsIso(d.createdAt) },
    subj: {}, days: d.days || {},
    mapZoom: d.settings && d.settings.mapZoom != null ? d.settings.mapZoom : 1
  };
  if (d.settings && Number.isFinite(d.settings.mapAngle)) raw.mapAngle = d.settings.mapAngle;
  if (d.settings && d.settings.practiceMode) raw.practiceMode = d.settings.practiceMode;
  subs.forEach(s => { const x = Object.assign({}, s.data()); delete x.updatedAt; raw.subj[s.id] = x; });
  const r = Store.clean(raw);
  if (r.errors.length) console.warn('Bỏ qua phần dữ liệu trên máy chủ không hợp lệ:', r.errors);
  sig = signature(r.state);
  return r.state;
}

/* ---------- Tạo hồ sơ lần đầu, kèm biên nhận đồng ý ---------- */
async function create(st, consentVersion) {
  if (!uid) throw new Error('Chưa đăng nhập.');
  const b = writeBatch(db);
  b.set(userRef(), Object.assign(userFields(st), {
    consent: { version: String(consentVersion || C.consentVersion || '1.0'), adult: true, terms: true, privacy: true, transfer: true, at: serverTimestamp() },
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  Object.keys(st.subj || {}).forEach(k => b.set(subRef(k), Object.assign(subjFields(st.subj[k]), { updatedAt: serverTimestamp() })));
  await b.commit();
  sig = signature(st);
}

/* ---------- Gửi thay đổi (gộp, chỉ phần đổi, thử lại khi lỗi) ----------
   Gửi tối đa 30 giây một lần trong lúc học, và gửi ngay khi ẩn hoặc rời trang.
   Gói miễn phí của Firestore cho 20.000 lượt ghi mỗi ngày; một giờ học tốn khoảng 120–240 lượt. */
const PUSH_EVERY = 30000;
let timer = 0, busy = false, again = false, latest = null, lastWarn = 0, enabled = false;
function queue(st) {
  if (!enabled || !uid || !st || !st.profile) return;
  latest = st;
  if (!timer) timer = setTimeout(() => { timer = 0; push(); }, PUSH_EVERY);
}
async function push() {
  if (!enabled || !uid || !latest || !latest.profile) return;
  if (busy) { again = true; return; }
  const now = signature(latest), b = writeBatch(db);
  let n = 0;
  if (now.user !== sig.user) { b.update(userRef(), Object.assign(userFields(latest), { updatedAt: serverTimestamp() })); n++; }
  Object.keys(now.subj).forEach(k => {
    if (now.subj[k] !== sig.subj[k]) { b.set(subRef(k), Object.assign(subjFields(latest.subj[k]), { updatedAt: serverTimestamp() })); n++; }
  });
  if (!n) return;
  busy = true;
  try {
    await b.commit();
    sig = now;
  } catch (e) {
    console.error('Không lưu được lên máy chủ:', e);
    if (Date.now() - lastWarn > 60000) { lastWarn = Date.now(); window.toast && toast('Chưa lưu được tiến độ lên máy chủ. Sẽ thử lại; tiến độ vẫn còn trên máy này.', 'bad'); }
    clearTimeout(timer); timer = setTimeout(() => { timer = 0; push(); }, 10000);
  } finally {
    busy = false;
    if (again) { again = false; push(); }
  }
}
async function flush() { clearTimeout(timer); timer = 0; await push(); }
document.addEventListener('visibilitychange', () => { if (enabled && document.visibilityState === 'hidden') flush(); });
window.addEventListener('pagehide', () => { if (enabled) flush(); });

/* ---------- Đăng nhập, đăng xuất, xoá tài khoản ---------- */
async function signInGoogle() {
  const r = await signInWithPopup(auth, provider(), browserPopupRedirectResolver);
  uid = r.user.uid; return r.user;
}
async function leave() {
  await flush().catch(() => {});
  enabled = false; sig = { user: '', subj: {} }; latest = null;
  await signOut(auth); uid = null;
}
/* Xác thực lại bằng Google (Firebase đòi đăng nhập gần đây), rồi xoá tiến độ, hồ sơ, tài khoản */
async function deleteAccount() {
  const u = auth.currentUser; if (!u) throw new Error('Chưa đăng nhập.');
  await reauthenticateWithPopup(u, provider(), browserPopupRedirectResolver);
  enabled = false; clearTimeout(timer); timer = 0;
  const subs = await getDocs(collection(db, 'users', u.uid, 'subjects'));
  const b = writeBatch(db);
  subs.forEach(s => b.delete(s.ref));
  b.delete(doc(db, 'users', u.uid));
  await b.commit();
  await deleteUser(u);
  uid = null;
}

/* Người mới đăng nhập Google nhưng không đồng ý: chưa có dữ liệu Firestore nào; xoá luôn tài khoản
   đăng nhập vừa tạo để Firebase Auth không giữ email. Đăng nhập đã lâu (Firebase đòi đăng nhập lại) thì chỉ đăng xuất. */
async function discardNew() {
  const u = auth.currentUser; enabled = false;
  if (!u) return false;
  try { await deleteUser(u); uid = null; return true; }
  catch (e) { await signOut(auth); uid = null; return false; }
}

/* ---------- Phố trực tuyến (Realtime Database) ---------- */
let rtdb = null, myRef = null, streetOffs = [], lastStreet = null;
const streetReady = () => !!(C.databaseURL && uid);
/* Rút gọn trạng thái của Net (tên, nhân vật, vị trí…) thành bản ghi street/{uid} */
function compact(s) {
  const o = { n: String(s.name || '').slice(0, 24) || 'Người chơi', g: s.gender === 'f' ? 'f' : 'm', v: s.variant | 0, r: s.rank | 0,
    x: +s.x || 0, z: +s.z || 0, h: +s.h || 0, s: s.scene === 'study' ? 'study' : 'map', t: rtdbNow() };
  if (s.outfit === 'tvdt' || s.outfit === 'qlq') o.o = s.outfit;
  if (o.s === 'study' && s.sid) o.i = String(s.sid).slice(0, 40);
  return o;
}
function expand(v) {
  return { name: v.n, gender: v.g, variant: v.v, rank: v.r, outfit: v.o || null, x: v.x, z: v.z, h: v.h, scene: v.s, sid: v.i || null };
}
async function streetJoin(onUpsert, onRemove) {
  if (!streetReady()) return false;
  rtdb = rtdb || getDatabase(app, C.databaseURL);
  myRef = ref(rtdb, 'street/' + uid);
  // Mỗi lần (kết nối lại) máy chủ: hẹn xoá bản ghi của mình khi mất kết nối, rồi gửi lại vị trí cuối
  streetOffs.push(onValue(ref(rtdb, '.info/connected'), snap => {
    if (snap.val() !== true || !myRef) return;
    onDisconnect(myRef).remove().then(() => { if (lastStreet) set(myRef, Object.assign({}, lastStreet, { t: rtdbNow() })).catch(() => {}); });
  }));
  const q = query(ref(rtdb, 'street'), orderByChild('t'), limitToLast(30));
  const up = s => { if (s.key !== uid && s.val()) onUpsert(s.key, expand(s.val())); };
  const err = e => console.warn('Phố trực tuyến:', e && e.code);
  streetOffs.push(onChildAdded(q, up, err), onChildChanged(q, up, err), onChildRemoved(q, s => onRemove(s.key), err));
  return true;
}
function streetSend(s) {
  if (!myRef) return;
  lastStreet = compact(s);
  set(myRef, lastStreet).catch(e => console.warn('Phố trực tuyến:', e && e.code));
}
async function streetLeave() {
  streetOffs.forEach(f => { try { f(); } catch (e) { /* bỏ qua */ } }); streetOffs = [];
  if (myRef) { const r = myRef; myRef = null; await remove(r).catch(() => {}); }
}

/* ---------- Chặn, đóng đăng ký ---------- */
async function banned() {
  if (!uid) return false;
  try { return (await getDoc(doc(db, 'bans', uid))).exists(); } catch (e) { return false; }   // luật cũ chưa có bans: coi như không bị chặn
}
async function signupOpen() {
  try { const s = await getDoc(doc(db, 'config', 'app')); return !s.exists() || s.data().signupOpen !== false; } catch (e) { return true; }
}

/* ---------- Quản trị (luật máy chủ chỉ cho email quản trị) ---------- */
const isAdmin = () => {
  const u = auth.currentUser; if (!u || !u.emailVerified) return false;
  return (C.adminEmails || []).map(x => String(x).toLowerCase()).indexOf(String(u.email || '').toLowerCase()) >= 0;
};
const admin = {
  async overview() {
    const [cnt, list, bans, open] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getDocs(fsQuery(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(300))),
      getDocs(collection(db, 'bans')),
      signupOpen()
    ]);
    const banned = {}; bans.forEach(b => { banned[b.id] = b.data(); });
    const users = []; list.forEach(s => { const d = s.data(); users.push({ uid: s.id, name: d.name, createdAt: tsIso(d.createdAt), updatedAt: tsIso(d.updatedAt), banned: !!banned[s.id] }); });
    // Người bị chặn đã xoá hồ sơ vẫn hiện trong danh sách chặn
    Object.keys(banned).forEach(k => { if (!users.some(u => u.uid === k)) users.push({ uid: k, name: banned[k].name || '(đã xoá hồ sơ)', createdAt: null, updatedAt: null, banned: true, noProfile: true }); });
    return { count: cnt.data().count, users, signupOpen: open };
  },
  async setSignupOpen(open) { await setDoc(doc(db, 'config', 'app'), { signupOpen: !!open, updatedAt: serverTimestamp() }); },
  async ban(u, name) {
    await setDoc(doc(db, 'bans', u), { name: String(name || '').slice(0, 24), at: serverTimestamp() });
    if (C.databaseURL) {
      rtdb = rtdb || getDatabase(app, C.databaseURL);
      await set(ref(rtdb, 'bans/' + u), true);
      await remove(ref(rtdb, 'street/' + u)).catch(() => {});
    }
  },
  async unban(u) {
    await deleteDoc(doc(db, 'bans', u));
    if (C.databaseURL) { rtdb = rtdb || getDatabase(app, C.databaseURL); await remove(ref(rtdb, 'bans/' + u)); }
  },
  /* Xoá hồ sơ và tiến độ. Tài khoản đăng nhập Google (email) chỉ xoá được ở Firebase Console > Authentication > Users. */
  async deleteData(u) {
    const subs = await getDocs(collection(db, 'users', u, 'subjects'));
    const b = writeBatch(db);
    subs.forEach(s => b.delete(s.ref));
    b.delete(doc(db, 'users', u));
    await b.commit();
  }
};

/* Lỗi Firebase → câu dễ hiểu */
function errorText(e) {
  const c = (e && e.code) || '';
  if (c.includes('popup-closed-by-user') || c.includes('cancelled-popup-request')) return 'Bạn đã đóng cửa sổ Google trước khi chọn tài khoản.';
  if (c.includes('popup-blocked')) return 'Trình duyệt chặn cửa sổ bật lên. Cho phép cửa sổ bật lên cho trang này rồi bấm lại.';
  if (c.includes('unauthorized-domain')) return 'Tên miền này chưa được thêm vào Firebase (Authentication > Settings > Authorized domains).';
  if (c.includes('operation-not-supported') || c.includes('web-storage-unsupported')) return 'Trình duyệt này không hỗ trợ đăng nhập. Mở bằng Chrome hoặc Safari.';
  if (c.includes('network')) return 'Không có kết nối mạng.';
  if (c.includes('permission-denied')) return 'Máy chủ từ chối thao tác này (luật bảo mật Firestore).';
  if (c.includes('requires-recent-login')) return 'Cần đăng nhập lại bằng Google để xác nhận.';
  return (e && e.message) || String(e);
}

window.Cloud = {
  ready,
  consentVersion: String(C.consentVersion || '1.0'),
  uid: () => uid,
  email: () => (auth.currentUser && auth.currentUser.email) || '',
  signInGoogle, load, create, errorText,
  startSync() { enabled = true; },
  queue, flush, signOut: leave, deleteAccount, discardNew,
  banned, signupOpen, isAdmin, admin,
  street: { ready: streetReady, join: streetJoin, send: streetSend, leave: streetLeave }
};
