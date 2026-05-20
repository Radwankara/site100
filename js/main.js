// Shared Utilities for Blood Bank App

// ===== Version-Based Data Reset (تصفير البيانات عند تغيير الإصدار) =====
const APP_VERSION = '3.0';
(function() {
    const storedVersion = localStorage.getItem('bloodBank_version');
    if (storedVersion !== APP_VERSION) {
        const keysToReset = [
            'bloodBank_donors', 'bloodBank_hospitals', 'bloodBank_pendingHospitals',
            'bloodBank_inventory', 'bloodBank_emergencyRequests', 'bloodBank_waitingList',
            'bloodBank_appointments', 'bloodBank_bloodRequests', 'bloodBank_patients',
            'bloodBank_contactMessages', 'bloodBank_activityLog', 'bloodBank_donorQuestionnaires',
            'bloodBank_auth', 'bloodBank_hasVisited'
        ];
        keysToReset.forEach(function(key) { localStorage.removeItem(key); });
        localStorage.setItem('bloodBank_version', APP_VERSION);
    }
})();

function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    if (menu) menu.classList.toggle('hidden');
}

function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const div = document.createElement('div');
    const icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-circle-xmark' : 'fa-circle-info');
    const color = type === 'success' ? 'bg-emerald-600' : (type === 'error' ? 'bg-red-600' : 'bg-blue-600');
    div.className = `${color} text-white px-6 py-4 rounded-2xl shadow-xl animate__animated animate__fadeInUp pointer-events-auto flex items-center gap-3`;
    div.innerHTML = `<i class="fa-solid ${icon} text-xl"></i> <span class="font-bold">${msg}</span>`;
    container.appendChild(div);
    setTimeout(() => {
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.5s';
        setTimeout(() => div.remove(), 500);
    }, 3500);
}

function closeModal() {
    const modal = document.getElementById('order-modal');
    if (modal) modal.remove();
}

function openRequestModal(donorName) {
    const overlay = document.createElement('div');
    overlay.id = 'requestModalOverlay';
    overlay.className = 'fixed inset-0 bg-slate-900 bg-opacity-50 flex justify-center items-center z-50 transition-opacity';
    overlay.innerHTML = `
        <div class="bg-white rounded-3xl p-8 max-w-md w-full mx-4 text-center shadow-2xl">
            <h3 class="text-2xl font-bold mb-4 text-slate-800">طلب تبرع عاجل</h3>
            <p class="text-slate-600 mb-8 font-medium leading-relaxed">
                هل أنت متأكد من رغبتك في إرسال طلب تبرع للمتبرع <span class="text-red-600 font-bold">${donorName}</span>؟
            </p>
            <div class="flex gap-4 justify-center">
                <button onclick="closeRequestModal()" class="px-6 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition w-1/2">إلغاء</button>
                <button onclick="confirmFakeRequest()" class="px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition w-1/2">نعم، أرسل الطلب</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
}

function closeRequestModal() {
    const overlay = document.getElementById('requestModalOverlay');
    if (overlay) overlay.remove();
}

function confirmFakeRequest() {
    closeRequestModal();
    showToast('تم إرسال طلبك بنجاح للمتبرع.', 'success');
}

// ===== Role-Based Authentication System =====

const AUTH_KEY = 'bloodBank_auth';

function getAuth() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || null; } catch { return null; }
}
function setAuth(data) { localStorage.setItem(AUTH_KEY, JSON.stringify(data)); }
function clearAuth() {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem('isAdminLoggedIn');
}
function login(role, userData) {
    const authObj = { role, user: userData, loginTime: Date.now() };
    setAuth(authObj);
    if (userData && userData.email) {
        localStorage.setItem('_bb_lastEmail', userData.email);
        localStorage.setItem('_bb_lastAuth', JSON.stringify(authObj));
    }
}
function logout() {
    clearAuth();
    showToast('تم تسجيل الخروج بنجاح');
    setTimeout(() => window.location.href = 'index.html', 1000);
}
function getCurrentUser() { const auth = getAuth(); return auth ? auth.user : null; }
function getCurrentRole() { const auth = getAuth(); return auth ? auth.role : null; }
function isLoggedIn() { return !!getAuth(); }
function requireRole(roles, redirectTo = 'login.html') {
    const auth = getAuth();
    if (!auth || !roles.includes(auth.role)) { window.location.href = redirectTo; return false; }
    return true;
}

// ===== Data Management Helpers =====

const DATA_KEYS = {
    donors: 'bloodBank_donors',
    hospitals: 'bloodBank_hospitals',
    pendingHospitals: 'bloodBank_pendingHospitals',
    inventory: 'bloodBank_inventory',
    emergencyRequests: 'bloodBank_emergencyRequests',
    waitingList: 'bloodBank_waitingList',
    appointments: 'bloodBank_appointments',
    bloodRequests: 'bloodBank_bloodRequests',
    patients: 'bloodBank_patients',
    contactMessages: 'bloodBank_contactMessages',
    adminLoggedIn: 'isAdminLoggedIn',
    activityLog: 'bloodBank_activityLog',
    donorQuestionnaires: 'bloodBank_donorQuestionnaires',
    notifications: 'bloodBank_notifications'
};

// ===== Notifications System =====
function getNotifications() { return getData(DATA_KEYS.notifications); }
function addDonorNotification(donorId, message, type) {
    if (!donorId) return;
    const notifs = getNotifications();
    notifs.unshift({
        id: Date.now(),
        donorId: String(donorId),
        message,
        type: type || 'info',
        read: false,
        timestamp: Date.now(),
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString('ar-EG')
    });
    setData(DATA_KEYS.notifications, notifs.slice(0, 50));
}
function getUnreadCount(donorId) {
    return getNotifications().filter(n => n.donorId === String(donorId) && !n.read).length;
}
function markAllRead(donorId) {
    const notifs = getNotifications().map(n => n.donorId === String(donorId) ? { ...n, read: true } : n);
    setData(DATA_KEYS.notifications, notifs);
}

function getActivityLog() { return getData(DATA_KEYS.activityLog); }
function logActivity(type, description, icon, colorClass) {
    try {
        const log = getActivityLog();
        log.unshift({
            id: Date.now(),
            type,
            description,
            icon: icon || 'fa-bell',
            colorClass: colorClass || 'bg-slate-500',
            timestamp: Date.now(),
            date: new Date().toLocaleDateString('ar-EG'),
            time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
        });
        setData(DATA_KEYS.activityLog, log.slice(0, 100));
    } catch(e) {}
}

function getData(key, defaultVal = []) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : defaultVal; } catch { return defaultVal; }
}
function setData(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

// Donors
function getDonors() { return getData(DATA_KEYS.donors); }
function saveDonor(donor) {
    const donors = getDonors();
    donor.id = donor.id || Date.now();
    donor.adminStatus = donor.adminStatus || 'pending';
    donor.registeredAt = donor.registeredAt || Date.now();
    donors.push(donor);
    setData(DATA_KEYS.donors, donors);
    const loc = donor.governorate || donor.city || '';
    logActivity('donor', `تسجيل متبرع جديد: ${donor.fullName} (${donor.bloodType})${loc ? ' — ' + loc : ''}`, 'fa-heart-pulse', 'bg-emerald-500');
}

// Approved Hospitals
function getHospitals() { return getData(DATA_KEYS.hospitals); }
function saveHospital(hospital) {
    const hospitals = getHospitals();
    hospital.id = hospital.id || Date.now();
    hospitals.push(hospital);
    setData(DATA_KEYS.hospitals, hospitals);
}

// Pending Hospitals
function getPendingHospitals() { return getData(DATA_KEYS.pendingHospitals); }
function savePendingHospital(hospital) {
    const pending = getPendingHospitals();
    hospital.id = hospital.id || Date.now();
    hospital.status = 'pending';
    hospital.date = new Date().toLocaleDateString('ar-EG');
    pending.push(hospital);
    setData(DATA_KEYS.pendingHospitals, pending);
    logActivity('hospital', `طلب تسجيل مستشفى جديد: ${hospital.name}`, 'fa-hospital', 'bg-amber-500');
}
function approveHospital(id) {
    const pending = getPendingHospitals();
    const idx = pending.findIndex(h => h.id === id);
    if (idx === -1) return null;
    const hospital = { ...pending[idx], status: 'approved' };
    pending.splice(idx, 1);
    setData(DATA_KEYS.pendingHospitals, pending);
    saveHospital(hospital);
    return hospital;
}
function rejectHospital(id) {
    const pending = getPendingHospitals();
    const idx = pending.findIndex(h => h.id === id);
    if (idx === -1) return false;
    pending.splice(idx, 1);
    setData(DATA_KEYS.pendingHospitals, pending);
    return true;
}

// Inventory
function getInventory() { return getData(DATA_KEYS.inventory, {}); }
function setInventory(inv) { setData(DATA_KEYS.inventory, inv); }
function updateHospitalInventory(hospitalId, bloodType, quantity) {
    const inv = getInventory();
    if (!inv[hospitalId]) inv[hospitalId] = {};
    inv[hospitalId][bloodType] = Math.max(0, parseInt(quantity) || 0);
    setInventory(inv);
}
function getHospitalInventory(hospitalId) {
    const inv = getInventory();
    const defaults = { 'A+': 0, 'A-': 0, 'B+': 0, 'B-': 0, 'AB+': 0, 'AB-': 0, 'O+': 0, 'O-': 0 };
    return { ...defaults, ...(inv[hospitalId] || {}) };
}

// إرجاع قائمة فصائل الدم بناءً على موقع المستشفى (RH Null فقط في القاهرة)
function getBloodTypesForHospital(hospitalId) {
    const baseTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const hospital = getHospitals().find(h => String(h.id) === String(hospitalId));
    const isCairo = hospital && hospital.location && hospital.location.includes('القاهرة');
    if (isCairo) return [...baseTypes, 'RH Null'];
    return baseTypes;
}

// التحقق إذا كان المستشفى في القاهرة
function isHospitalInCairo(hospitalId) {
    const hospital = getHospitals().find(h => String(h.id) === String(hospitalId));
    return !!(hospital && hospital.location && hospital.location.includes('القاهرة'));
}

// Emergency Requests
function getEmergencyRequests() { return getData(DATA_KEYS.emergencyRequests); }
function addEmergencyRequest(req) {
    const reqs = getEmergencyRequests();
    req.id = req.id || Date.now();
    req.date = new Date().toLocaleDateString('ar-EG');
    req.status = 'active';
    reqs.push(req);
    setData(DATA_KEYS.emergencyRequests, reqs);
}

// Waiting List
function getWaitingList() { return getData(DATA_KEYS.waitingList); }
function addToWaitingList(patient) {
    const list = getWaitingList();
    patient.id = patient.id || Date.now();
    patient.date = new Date().toLocaleDateString('ar-EG');
    list.push(patient);
    setData(DATA_KEYS.waitingList, list);
}

// Appointments
function getAppointments() { return getData(DATA_KEYS.appointments); }
function addAppointment(app) {
    const apps = getAppointments();
    app.id = app.id || Date.now();
    apps.push(app);
    setData(DATA_KEYS.appointments, apps);
}

// Blood Requests (User requesting blood from hospital)
function getBloodRequests() { return getData(DATA_KEYS.bloodRequests); }
function addBloodRequest(req) {
    const reqs = getBloodRequests();
    req.id = req.id || Date.now();
    req.date = new Date().toLocaleDateString('ar-EG');
    req.status = 'pending';
    reqs.push(req);
    setData(DATA_KEYS.bloodRequests, reqs);
    logActivity('bloodRequest', `طلب دم جديد من: ${req.requesterName || 'مجهول'} (${req.bloodType})`, 'fa-droplet', 'bg-red-500');
}
function getHospitalBloodRequests(hospitalId) {
    return getBloodRequests().filter(r => String(r.hospitalId) === String(hospitalId));
}
function updateBloodRequestStatus(id, status, appointmentDate, approvedBy) {
    const reqs = getBloodRequests();
    const req = reqs.find(r => r.id === id);
    if (req) {
        req.status = status;
        if (appointmentDate) req.appointmentDate = appointmentDate;
        if (approvedBy) req.approvedBy = approvedBy;
        if (status === 'approved') {
            req.approvedAt = Date.now();
            if (req.hospitalId && req.bloodType) {
                const inv = getInventory();
                if (!inv[req.hospitalId]) inv[req.hospitalId] = {};
                const qty = parseInt(req.quantity) || 1;
                inv[req.hospitalId][req.bloodType] = (inv[req.hospitalId][req.bloodType] || 0) + qty;
                setInventory(inv);
            }
        }
        setData(DATA_KEYS.bloodRequests, reqs);
        if (req.requesterId) {
            if (status === 'approved') {
                const apptText = appointmentDate ? ` — الموعد: ${appointmentDate}` : '';
                addDonorNotification(req.requesterId, `تمت الموافقة على طلب التبرع بفصيلة ${req.bloodType}${apptText}`, 'success');
                const updated = getBloodRequests().map(r => {
                    if (String(r.requesterId) === String(req.requesterId) && r.id !== id && r.status === 'pending') {
                        return { ...r, status: 'cancelled_approved_elsewhere' };
                    }
                    return r;
                });
                setData(DATA_KEYS.bloodRequests, updated);
            } else if (status === 'rejected') {
                addDonorNotification(req.requesterId, `تم رفض طلب التبرع بفصيلة ${req.bloodType}`, 'error');
            }
        }
    }
}

// Patients (from Patient_page.html)
function getPatients() { return getData(DATA_KEYS.patients); }
function savePatient(patient) {
    const patients = getPatients();
    patient.id = patient.id || Date.now();
    patient.date = new Date().toLocaleDateString('ar-EG');
    patient.status = 'pending';
    patients.push(patient);
    setData(DATA_KEYS.patients, patients);
    const hosp = patient.targetHospitalName ? ' — ' + patient.targetHospitalName : '';
    logActivity('patient', `طلب دم من مريض: ${patient.fullName} (${patient.bloodType})${hosp}`, 'fa-bed-pulse', 'bg-purple-500');
    return patient.id;
}
function getPatientsByHospital(hospitalId) {
    return getPatients().filter(p => String(p.targetHospitalId) === String(hospitalId));
}
function updatePatientStatus(id, status, appointmentDate) {
    const patients = getPatients();
    const p = patients.find(pt => pt.id === id);
    if (p) {
        p.status = status;
        if (appointmentDate) p.appointmentDate = appointmentDate;
        if (status === 'approved') p.approvedAt = Date.now();
        setData(DATA_KEYS.patients, patients);
        if (p.requesterId) {
            if (status === 'approved') {
                const apptText = appointmentDate ? ` — الموعد: ${appointmentDate}` : '';
                addDonorNotification(p.requesterId, `تمت الموافقة على طلب الدم للمريض ${p.fullName} (${p.bloodType})${apptText}`, 'success');
            } else if (status === 'rejected') {
                addDonorNotification(p.requesterId, `تم رفض طلب الدم للمريض ${p.fullName} (${p.bloodType})`, 'error');
            }
        }
    }
}

// Contact Messages
function getContactMessages() { return getData(DATA_KEYS.contactMessages); }
function saveContactMessage(msg) {
    const msgs = getContactMessages();
    msg.id = msg.id || Date.now();
    msg.date = new Date().toLocaleDateString('ar-EG');
    msgs.push(msg);
    setData(DATA_KEYS.contactMessages, msgs);
}

// ===== Donor Questionnaires (استمارات التبرع) =====
function getDonorQuestionnaires() { return getData(DATA_KEYS.donorQuestionnaires); }
function saveDonorQuestionnaire(q) {
    const qs = getDonorQuestionnaires();
    q.id = q.id || Date.now();
    q.date = new Date().toLocaleDateString('ar-EG');
    q.status = 'pending';
    qs.push(q);
    setData(DATA_KEYS.donorQuestionnaires, qs);
    logActivity('questionnaire', `استمارة تبرع جديدة من: ${q.donorName} (${q.donorBloodType})`, 'fa-clipboard-list', 'bg-blue-500');
}
function getHospitalQuestionnaires(hospitalId) {
    return getDonorQuestionnaires().filter(q => String(q.hospitalId) === String(hospitalId));
}
function updateQuestionnaireStatus(id, status, appointmentDate) {
    const qs = getDonorQuestionnaires();
    const q = qs.find(x => x.id === id);
    if (q) {
        q.status = status;
        if (appointmentDate) q.appointmentDate = appointmentDate;
        if (status === 'approved') {
            q.approvedAt = Date.now();
            if (q.hospitalId && q.donorBloodType) {
                const inv = getInventory();
                if (!inv[q.hospitalId]) inv[q.hospitalId] = {};
                inv[q.hospitalId][q.donorBloodType] = (inv[q.hospitalId][q.donorBloodType] || 0) + 1;
                setInventory(inv);
            }
        }
        setData(DATA_KEYS.donorQuestionnaires, qs);
        if (q.donorId) {
            if (status === 'approved') {
                const apptText = appointmentDate ? ` — الموعد: ${appointmentDate}` : '';
                addDonorNotification(q.donorId, `تمت الموافقة على استمارة التبرع (${q.donorBloodType})${apptText}`, 'success');
            } else if (status === 'rejected') {
                addDonorNotification(q.donorId, `تم رفض استمارة التبرع (${q.donorBloodType})`, 'error');
            }
        }
    }
}

// ===== Clear Results Data =====
function clearAllResultsData() {
    setData(DATA_KEYS.emergencyRequests, []);
    setData(DATA_KEYS.waitingList, []);
    setData(DATA_KEYS.bloodRequests, []);
    setData(DATA_KEYS.inventory, {});
    showToast('تم مسح جميع النتائج والبيانات بنجاح', 'success');
    setTimeout(() => window.location.reload(), 1000);
}

// ===== Navbar Updater =====
function updateNavbarAuth() {
    const auth = getAuth();

    let dashboardLink = '', dashboardLabel = '';
    if (auth) {
        if (auth.role === 'admin') { dashboardLink = 'admin-dashboard.html'; dashboardLabel = 'لوحة الأدمن'; }
        else if (auth.role === 'hospital') { dashboardLink = 'hospital-dashboard.html'; dashboardLabel = 'لوحة المستشفى'; }
        else if (auth.role === 'donor') { dashboardLink = 'user-dashboard.html'; dashboardLabel = 'حسابي'; }
    }

    // ---- Notification Bell (donor only) ----
    function buildNotifBell(donorId) {
        const count = getUnreadCount(donorId);
        const badge = count > 0 ? `<span id="notifBadge" class="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center leading-none">${count > 9 ? '9+' : count}</span>` : `<span id="notifBadge" class="hidden absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center leading-none"></span>`;
        return `<div class="relative" id="notifWrapper">
            <button onclick="toggleNotifDropdown('${donorId}')" class="relative flex items-center justify-center w-9 h-9 rounded-full bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 border border-slate-200 transition shadow-sm" title="الإشعارات">
                <i class="fa-solid fa-bell text-sm"></i>
                ${badge}
            </button>
            <div id="notifDropdown" class="hidden absolute left-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 overflow-hidden">
                <div class="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                    <span class="font-bold text-slate-700 text-sm">الإشعارات</span>
                    <button onclick="clearNotifDropdown('${donorId}')" class="text-xs text-slate-400 hover:text-red-500 transition">مسح الكل</button>
                </div>
                <div id="notifList" class="max-h-72 overflow-y-auto"></div>
            </div>
        </div>`;
    }

    // ---- Desktop auth area ----
    // Support both id="desktop-auth" (old pages) and class="nav-auth" (public pages)
    const desktopAuth = document.getElementById('desktop-auth') || document.querySelector('.nav-auth');
    if (desktopAuth) {
        if (auth) {
            const bellHtml = auth.role === 'donor' && auth.user ? buildNotifBell(auth.user.id) : '';
            desktopAuth.innerHTML =
                `${bellHtml}<a href="${dashboardLink}" class="font-bold text-red-600 hover:text-red-700 transition text-sm px-3 flex items-center gap-1"><i class="fa-solid fa-circle-user"></i> ${dashboardLabel}</a>
                 <button onclick="logout()" class="bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-700 font-bold text-sm px-4 py-2 rounded-full transition flex items-center gap-1"><i class="fa-solid fa-right-from-bracket"></i> خروج</button>`;
            if (auth.role === 'donor' && auth.user) renderNotifList(auth.user.id);
        } else {
            desktopAuth.innerHTML =
                `<a href="login.html" class="font-bold text-slate-600 hover:text-red-600 transition text-sm px-3">دخول</a>
                 <a href="register.html" class="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-full font-bold shadow-lg transition text-sm">سجل الآن</a>`;
        }
    }

    // ---- Mobile auth area ----
    // Support id="mobile-auth" (old pages) OR replace links after <hr> inside #mobile-menu (public pages)
    const mobileAuth = document.getElementById('mobile-auth');
    if (mobileAuth) {
        if (auth) {
            mobileAuth.innerHTML =
                `<a href="${dashboardLink}" class="p-3 font-bold text-red-600 rounded-xl flex items-center gap-2"><i class="fa-solid fa-circle-user"></i>${dashboardLabel}</a>
                 <button onclick="logout()" class="p-3 font-bold text-slate-700 hover:bg-red-50 hover:text-red-600 rounded-xl transition text-right w-full flex items-center gap-2"><i class="fa-solid fa-right-from-bracket"></i>خروج</button>`;
        } else {
            mobileAuth.innerHTML =
                `<a href="login.html" class="p-3 font-bold text-slate-700 hover:bg-red-50 hover:text-red-600 rounded-xl transition text-center"><i class="fa-solid fa-right-to-bracket ml-2"></i>تسجيل الدخول</a>
                 <a href="register.html" class="p-3 bg-red-600 text-white text-center rounded-xl font-bold hover:bg-red-700 transition shadow-md"><i class="fa-solid fa-user-plus ml-2"></i>سجل كمتبرع</a>`;
        }
    } else {
        // Public pages: find <hr> inside #mobile-menu and replace the siblings after it
        const mobileMenu = document.getElementById('mobile-menu');
        if (mobileMenu) {
            const hr = mobileMenu.querySelector('hr');
            if (hr) {
                let next = hr.nextElementSibling;
                while (next) { const tmp = next.nextElementSibling; next.remove(); next = tmp; }
                if (auth) {
                    hr.insertAdjacentHTML('afterend',
                        `<a href="${dashboardLink}" class="p-3 font-bold text-red-600 rounded-xl flex items-center gap-2"><i class="fa-solid fa-circle-user"></i> ${dashboardLabel}</a>
                         <button onclick="logout()" class="p-3 font-bold text-slate-700 hover:bg-red-50 hover:text-red-600 rounded-xl transition text-right w-full flex items-center gap-2"><i class="fa-solid fa-right-from-bracket"></i> خروج</button>`);
                } else {
                    hr.insertAdjacentHTML('afterend',
                        `<a href="login.html" class="p-3 font-bold text-slate-700 hover:bg-red-50 hover:text-red-600 rounded-xl transition text-center"><i class="fa-solid fa-right-to-bracket ml-2"></i>تسجيل الدخول</a>
                         <a href="register.html" class="p-3 bg-red-600 text-white text-center rounded-xl font-bold hover:bg-red-700 transition shadow-md"><i class="fa-solid fa-user-plus ml-2"></i>سجل كمتبرع</a>`);
                }
            }
        }
    }
}

// ===== Notification Bell Helpers =====
function renderNotifList(donorId) {
    const list = document.getElementById('notifList');
    if (!list) return;
    const notifs = getNotifications().filter(n => n.donorId === String(donorId));
    if (notifs.length === 0) {
        list.innerHTML = `<div class="p-6 text-center text-slate-400 text-sm"><i class="fa-solid fa-bell-slash text-2xl mb-2 block"></i>لا توجد إشعارات</div>`;
        return;
    }
    list.innerHTML = notifs.map(n => {
        const icon = n.type === 'success' ? 'fa-check-circle text-emerald-500' : (n.type === 'error' ? 'fa-circle-xmark text-red-500' : 'fa-circle-info text-blue-500');
        const bg = n.read ? 'bg-white' : 'bg-red-50';
        return `<div class="${bg} px-4 py-3 border-b border-slate-50 flex items-start gap-3">
            <i class="fa-solid ${icon} mt-0.5 flex-shrink-0"></i>
            <div class="flex-1 min-w-0">
                <p class="text-sm text-slate-700 font-${n.read ? 'normal' : 'bold'} leading-snug">${n.message}</p>
                <p class="text-xs text-slate-400 mt-1">${n.date} — ${n.time}</p>
            </div>
        </div>`;
    }).join('');
}
function toggleNotifDropdown(donorId) {
    const dropdown = document.getElementById('notifDropdown');
    if (!dropdown) return;
    const isHidden = dropdown.classList.contains('hidden');
    if (isHidden) {
        dropdown.classList.remove('hidden');
        renderNotifList(donorId);
        markAllRead(donorId);
        const badge = document.getElementById('notifBadge');
        if (badge) badge.classList.add('hidden');
        document.addEventListener('click', function closeDropdown(e) {
            const wrapper = document.getElementById('notifWrapper');
            if (wrapper && !wrapper.contains(e.target)) {
                dropdown.classList.add('hidden');
                document.removeEventListener('click', closeDropdown);
            }
        });
    } else {
        dropdown.classList.add('hidden');
    }
}
function clearNotifDropdown(donorId) {
    const notifs = getNotifications().filter(n => n.donorId !== String(donorId));
    setData(DATA_KEYS.notifications, notifs);
    renderNotifList(donorId);
    const badge = document.getElementById('notifBadge');
    if (badge) badge.classList.add('hidden');
}

// ===== Quick Login =====
function quickLogin() {
    const savedQL = localStorage.getItem('bloodBank_quickLogin');
    if (!savedQL) { showToast('لا توجد بيانات محفوظة', 'error'); return; }
    const { email, password } = JSON.parse(savedQL);
    const donors = getDonors();
    const donor = donors.find(d => d.email.toLowerCase() === email.toLowerCase() && d.password === password);
    if (!donor) { showToast('لم يتم العثور على الحساب المحفوظ', 'error'); return; }
    login('donor', donor);
    showToast('تم الدخول بنجاح!');
    setTimeout(() => { window.location.href = 'user-dashboard.html'; }, 600);
}

// ===== First Visit Welcome Modal =====
function checkFirstVisit() {
    if (isLoggedIn()) return;
    const hasVisited = localStorage.getItem('bloodBank_hasVisited');
    if (!hasVisited) {
        setTimeout(() => { const modal = document.getElementById('firstVisitModal'); if (modal) modal.classList.remove('hidden'); }, 1500);
    }
}
function closeFirstVisitModal() {
    const modal = document.getElementById('firstVisitModal');
    if (modal) modal.classList.add('hidden');
    localStorage.setItem('bloodBank_hasVisited', 'true');
}

function setActiveNavLink() {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const navbarLinks = document.querySelectorAll('#navbar a[href]');
    navbarLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPath) { link.classList.add('nav-link-active'); } else { link.classList.remove('nav-link-active'); }
        const parentNavItem = link.closest('.nav-item, .nav-item-mobile');
        if (parentNavItem) {
            if (href === currentPath) { parentNavItem.classList.add('nav-item-active'); } else { parentNavItem.classList.remove('nav-item-active'); }
        }
    });
}

// ===== Seed Demo Data (يُضاف مرة واحدة فقط إذا لم تكن هناك بيانات) =====
function seedDemoData() {
    // Hospitals
    if (getHospitals().length === 0) {
        const hospitals = [
            { id: 1001, name: 'مستشفى القصر العيني', license: 'QA-2024-001', contactPerson: 'د. أحمد منصور', phone: '01001234567', email: 'qasr@bloodbank.eg', location: 'القاهرة — الجيزة', password: 'hospital123', status: 'approved' },
            { id: 1002, name: 'مستشفى المعهد القومي للقلب', license: 'NHI-2024-002', contactPerson: 'د. سمية الغزالي', phone: '01112345678', email: 'heart@bloodbank.eg', location: 'القاهرة — أبو الريش', password: 'hospital123', status: 'approved' },
            { id: 1003, name: 'مستشفى الإسكندرية العام', license: 'ALX-2024-003', contactPerson: 'د. محمود السيد', phone: '01223456789', email: 'alex@bloodbank.eg', location: 'الإسكندرية — المنتزه', password: 'hospital123', status: 'approved' },
            { id: 1004, name: 'مستشفى المنصورة الجامعي', license: 'MAN-2024-004', contactPerson: 'د. هبة رمضان', phone: '01334567890', email: 'mans@bloodbank.eg', location: 'المنصورة — الدقهلية', password: 'hospital123', status: 'approved' },
            { id: 1005, name: 'مستشفى أسيوط الجامعي', license: 'ASY-2024-005', contactPerson: 'د. سامي عبد الله', phone: '01445678901', email: 'assiut@bloodbank.eg', location: 'أسيوط', password: 'hospital123', status: 'approved' },
            { id: 1006, name: 'مستشفى طنطا الجامعي', license: 'TAN-2024-006', contactPerson: 'د. نادية حلمي', phone: '01556789012', email: 'tanta@bloodbank.eg', location: 'طنطا — الغربية', password: 'hospital123', status: 'approved' },
        ];
        setData(DATA_KEYS.hospitals, hospitals);
        const inv = {
            1001: { 'A+': 5, 'A-': 2, 'B+': 8, 'B-': 1, 'AB+': 3, 'AB-': 0, 'O+': 12, 'O-': 4, 'RH Null': 1 },
            1002: { 'A+': 3, 'A-': 0, 'B+': 6, 'B-': 2, 'AB+': 1, 'AB-': 0, 'O+': 9,  'O-': 2, 'RH Null': 2 },
            1003: { 'A+': 7, 'A-': 3, 'B+': 4, 'B-': 1, 'AB+': 2, 'AB-': 1, 'O+': 11, 'O-': 3 },
            1004: { 'A+': 4, 'A-': 1, 'B+': 5, 'B-': 0, 'AB+': 2, 'AB-': 0, 'O+': 8,  'O-': 2 },
            1005: { 'A+': 6, 'A-': 2, 'B+': 7, 'B-': 1, 'AB+': 3, 'AB-': 1, 'O+': 10, 'O-': 3 },
            1006: { 'A+': 5, 'A-': 1, 'B+': 4, 'B-': 2, 'AB+': 2, 'AB-': 0, 'O+': 7,  'O-': 1 },
        };
        setInventory(inv);
    }

    // Donors (15 متبرع)
    if (getDonors().length === 0) {
        const now = Date.now();
        const donors = [
            { id: 2001, fullName: 'محمد علي إبراهيم',     email: 'mohamed@demo.com', password: 'demo123', phone: '01001111111', bloodType: 'O+',      governorate: 'القاهرة',     city: 'القاهرة',     hospitalId: 1001, adminStatus: 'approved', gender: 'male',   registeredAt: now - 15*86400000 },
            { id: 2002, fullName: 'فاطمة حسن سالم',       email: 'fatma@demo.com',   password: 'demo123', phone: '01112222222', bloodType: 'A+',      governorate: 'الجيزة',      city: 'الجيزة',      hospitalId: 1001, adminStatus: 'approved', gender: 'female', registeredAt: now - 12*86400000 },
            { id: 2003, fullName: 'أحمد سعيد النجار',     email: 'ahmed@demo.com',   password: 'demo123', phone: '01223333333', bloodType: 'B+',      governorate: 'الإسكندرية', city: 'الإسكندرية', hospitalId: 1003, adminStatus: 'approved', gender: 'male',   registeredAt: now - 10*86400000 },
            { id: 2004, fullName: 'نور الهدى عبد الرحمن', email: 'nour@demo.com',    password: 'demo123', phone: '01334444444', bloodType: 'AB-',     governorate: 'المنصورة',   city: 'المنصورة',   hospitalId: 1004, adminStatus: 'pending',  gender: 'female', registeredAt: now - 2*86400000 },
            { id: 2005, fullName: 'عمر خالد فؤاد',        email: 'omar@demo.com',    password: 'demo123', phone: '01005555555', bloodType: 'O-',      governorate: 'القاهرة',     city: 'القاهرة',     hospitalId: 1002, adminStatus: 'approved', gender: 'male',   registeredAt: now - 8*86400000 },
            { id: 2006, fullName: 'ريم محمود طه',          email: 'reem@demo.com',    password: 'demo123', phone: '01116666666', bloodType: 'RH Null', governorate: 'القاهرة',     city: 'القاهرة',     hospitalId: 1001, adminStatus: 'approved', gender: 'female', registeredAt: now - 20*86400000 },
            { id: 2007, fullName: 'كريم مصطفى جلال',      email: 'karim@demo.com',   password: 'demo123', phone: '01227777777', bloodType: 'A-',      governorate: 'الإسكندرية', city: 'الإسكندرية', hospitalId: 1003, adminStatus: 'approved', gender: 'male',   registeredAt: now - 5*86400000 },
            { id: 2008, fullName: 'سلمى يوسف السيد',      email: 'salma@demo.com',   password: 'demo123', phone: '01338888888', bloodType: 'B-',      governorate: 'الغربية',     city: 'طنطا',        hospitalId: 1006, adminStatus: 'approved', gender: 'female', registeredAt: now - 7*86400000 },
            { id: 2009, fullName: 'حسام الدين عمران',     email: 'hossam@demo.com',  password: 'demo123', phone: '01449999999', bloodType: 'AB+',     governorate: 'أسيوط',       city: 'أسيوط',       hospitalId: 1005, adminStatus: 'approved', gender: 'male',   registeredAt: now - 3*86400000 },
            { id: 2010, fullName: 'مريم عصام حسني',       email: 'mariam@demo.com',  password: 'demo123', phone: '01550000000', bloodType: 'O+',      governorate: 'القاهرة',     city: 'القاهرة',     hospitalId: 1001, adminStatus: 'approved', gender: 'female', registeredAt: now - 1*86400000 },
            { id: 2011, fullName: 'طارق أسامة منصور',     email: 'tarek@demo.com',   password: 'demo123', phone: '01661111111', bloodType: 'B+',      governorate: 'الدقهلية',    city: 'المنصورة',   hospitalId: 1004, adminStatus: 'approved', gender: 'male',   registeredAt: now - 6*86400000 },
            { id: 2012, fullName: 'دينا حمدي عوض',        email: 'dina@demo.com',    password: 'demo123', phone: '01772222222', bloodType: 'A+',      governorate: 'الجيزة',      city: 'الجيزة',      hospitalId: 1001, adminStatus: 'pending',  gender: 'female', registeredAt: now - 3600000 },
            { id: 2013, fullName: 'ياسين رضا عبدالعال',   email: 'yassin@demo.com',  password: 'demo123', phone: '01883333333', bloodType: 'O-',      governorate: 'الإسكندرية', city: 'الإسكندرية', hospitalId: 1003, adminStatus: 'approved', gender: 'male',   registeredAt: now - 4*86400000 },
            { id: 2014, fullName: 'رنا إبراهيم حجازي',   email: 'rana@demo.com',    password: 'demo123', phone: '01994444444', bloodType: 'AB+',     governorate: 'أسيوط',       city: 'أسيوط',       hospitalId: 1005, adminStatus: 'approved', gender: 'female', registeredAt: now - 9*86400000 },
            { id: 2015, fullName: 'عبدالرحمن نبيل قاسم', email: 'abdel@demo.com',   password: 'demo123', phone: '01105555555', bloodType: 'O+',      governorate: 'الغربية',     city: 'طنطا',        hospitalId: 1006, adminStatus: 'approved', gender: 'male',   registeredAt: now - 11*86400000 },
        ];
        setData(DATA_KEYS.donors, donors);
    }

    // Blood Requests (8 طلبات)
    if (getBloodRequests().length === 0) {
        const reqs = [
            { id: 3001, requesterId: 2001, requesterName: 'محمد علي إبراهيم',  requesterPhone: '01001111111', requesterEmail: 'mohamed@demo.com', bloodType: 'O+',  quantity: 2, hospitalId: 1001, hospitalName: 'مستشفى القصر العيني',            date: '١٥/٥/٢٠٢٦', status: 'approved', appointmentDate: '٢٠/٥/٢٠٢٦ | 09:00 (صباحي)', approvedBy: 'hospital', approvedAt: Date.now() - 3*3600000, seenByDonor: true },
            { id: 3002, requesterId: 2002, requesterName: 'فاطمة حسن سالم',    requesterPhone: '01112222222', requesterEmail: 'fatma@demo.com',   bloodType: 'A+',  quantity: 1, hospitalId: 1001, hospitalName: 'مستشفى القصر العيني',            date: '١٦/٥/٢٠٢٦', status: 'pending' },
            { id: 3003, requesterId: 2003, requesterName: 'أحمد سعيد النجار',  requesterPhone: '01223333333', requesterEmail: 'ahmed@demo.com',   bloodType: 'B+',  quantity: 3, hospitalId: 1003, hospitalName: 'مستشفى الإسكندرية العام',         date: '١٦/٥/٢٠٢٦', status: 'pending' },
            { id: 3004, requesterId: 2005, requesterName: 'عمر خالد فؤاد',     requesterPhone: '01005555555', requesterEmail: 'omar@demo.com',    bloodType: 'O-',  quantity: 2, hospitalId: 1002, hospitalName: 'مستشفى المعهد القومي للقلب',     date: '١٧/٥/٢٠٢٦', status: 'rejected' },
            { id: 3005, requesterId: 2007, requesterName: 'كريم مصطفى جلال',   requesterPhone: '01227777777', requesterEmail: 'karim@demo.com',   bloodType: 'A-',  quantity: 2, hospitalId: 1003, hospitalName: 'مستشفى الإسكندرية العام',         date: '١٧/٥/٢٠٢٦', status: 'approved', appointmentDate: '٢١/٥/٢٠٢٦ | 10:00 (صباحي)', approvedBy: 'hospital', approvedAt: Date.now() - 6*3600000 },
            { id: 3006, requesterId: 2008, requesterName: 'سلمى يوسف السيد',   requesterPhone: '01338888888', requesterEmail: 'salma@demo.com',   bloodType: 'B-',  quantity: 1, hospitalId: 1006, hospitalName: 'مستشفى طنطا الجامعي',            date: '١٧/٥/٢٠٢٦', status: 'pending' },
            { id: 3007, requesterId: 2009, requesterName: 'حسام الدين عمران',  requesterPhone: '01449999999', requesterEmail: 'hossam@demo.com',  bloodType: 'AB+', quantity: 2, hospitalId: 1005, hospitalName: 'مستشفى أسيوط الجامعي',           date: '١٧/٥/٢٠٢٦', status: 'approved', appointmentDate: '٢٢/٥/٢٠٢٦ | 08:00 (صباحي)', approvedBy: 'hospital', approvedAt: Date.now() - 24*3600000 },
            { id: 3008, requesterId: 2010, requesterName: 'مريم عصام حسني',    requesterPhone: '01550000000', requesterEmail: 'mariam@demo.com',  bloodType: 'O+',  quantity: 1, hospitalId: 1001, hospitalName: 'مستشفى القصر العيني',            date: '١٧/٥/٢٠٢٦', status: 'pending' },
        ];
        setData(DATA_KEYS.bloodRequests, reqs);
    }

    // Patients (6 مرضى)
    if (getPatients().length === 0) {
        const patients = [
            { id: 4001, fullName: 'سارة محمد أبو العلا', phone: '01009876543', requesterEmail: 'sara@demo.com',    bloodType: 'A+',  quantity: 2, medicalCondition: 'حادث سيارة — نزيف داخلي',       targetHospitalId: 1001, targetHospitalName: 'مستشفى القصر العيني',        requesterId: 9001, date: '١٥/٥/٢٠٢٦', status: 'approved', approvedAt: Date.now() - 5*3600000 },
            { id: 4002, fullName: 'يوسف إبراهيم شوقي',  phone: '01198765432', requesterEmail: 'yousef@demo.com',  bloodType: 'B-',  quantity: 3, medicalCondition: 'جراحة مفتوحة في القلب',         targetHospitalId: 1002, targetHospitalName: 'مستشفى المعهد القومي للقلب', requesterId: 9002, date: '١٦/٥/٢٠٢٦', status: 'pending' },
            { id: 4003, fullName: 'منى صلاح الدين',      phone: '01287654321', requesterEmail: 'mona@demo.com',    bloodType: 'O+',  quantity: 4, medicalCondition: 'فقر دم حاد — تلاسيميا',         targetHospitalId: 1003, targetHospitalName: 'مستشفى الإسكندرية العام',     requesterId: 9003, date: '١٧/٥/٢٠٢٦', status: 'pending' },
            { id: 4004, fullName: 'ماجدة رفعت خليل',     phone: '01376543210', requesterEmail: 'magda@demo.com',   bloodType: 'AB+', quantity: 2, medicalCondition: 'عملية ولادة قيصرية',            targetHospitalId: 1004, targetHospitalName: 'مستشفى المنصورة الجامعي',     requesterId: 9004, date: '١٦/٥/٢٠٢٦', status: 'approved', approvedAt: Date.now() - 2*86400000 },
            { id: 4005, fullName: 'إبراهيم أنور رمضان',  phone: '01465432109', requesterEmail: 'ibrahim@demo.com', bloodType: 'O-',  quantity: 5, medicalCondition: 'سرطان الدم — علاج كيماوي',      targetHospitalId: 1005, targetHospitalName: 'مستشفى أسيوط الجامعي',       requesterId: 9005, date: '١٥/٥/٢٠٢٦', status: 'pending' },
            { id: 4006, fullName: 'لطيفة سعد الحامد',    phone: '01554321098', requesterEmail: 'latifa@demo.com',  bloodType: 'B+',  quantity: 2, medicalCondition: 'فشل كلوي حاد',                  targetHospitalId: 1006, targetHospitalName: 'مستشفى طنطا الجامعي',        requesterId: 9006, date: '١٧/٥/٢٠٢٦', status: 'pending' },
        ];
        setData(DATA_KEYS.patients, patients);
    }

    // Waiting List (3 حالات)
    if (getWaitingList().length === 0) {
        const waitingList = [
            { id: 6001, name: 'هاني سامي درويش',   phone: '01001231231', bloodType: 'O-',  notes: 'مريض سرطان — يحتاج دم بشكل عاجل',   hospitalId: 1001, hospitalName: 'مستشفى القصر العيني',            date: '١٥/٥/٢٠٢٦' },
            { id: 6002, name: 'إسراء عبد الفتاح', phone: '01112312312', bloodType: 'AB+', notes: 'جراحة ورم في الدماغ',                  hospitalId: 1002, hospitalName: 'مستشفى المعهد القومي للقلب',    date: '١٦/٥/٢٠٢٦' },
            { id: 6003, name: 'وائل محمد خليفة',   phone: '01223123123', bloodType: 'A-',  notes: 'حادث عمل — كسر مضاعف مع نزيف',       hospitalId: 1003, hospitalName: 'مستشفى الإسكندرية العام',       date: '١٧/٥/٢٠٢٦' },
        ];
        setData(DATA_KEYS.waitingList, waitingList);
    }

    // Emergency Requests (3 طوارئ)
    if (getEmergencyRequests().length === 0) {
        const emergencies = [
            { id: 5001, hospitalId: 1001, hospitalName: 'مستشفى القصر العيني',         bloodType: 'O-',  quantity: 5, urgency: 'urgent', city: 'القاهرة',     status: 'active', date: '١٧/٥/٢٠٢٦' },
            { id: 5002, hospitalId: 1002, hospitalName: 'مستشفى المعهد القومي للقلب', bloodType: 'AB+', quantity: 3, urgency: 'normal', city: 'القاهرة',     status: 'active', date: '١٦/٥/٢٠٢٦' },
            { id: 5003, hospitalId: 1003, hospitalName: 'مستشفى الإسكندرية العام',    bloodType: 'B-',  quantity: 4, urgency: 'urgent', city: 'الإسكندرية', status: 'active', date: '١٧/٥/٢٠٢٦' },
        ];
        setData(DATA_KEYS.emergencyRequests, emergencies);
    }

    // Activity Log (10 سجلات)
    if (getActivityLog().length === 0) {
        const t = Date.now();
        const logs = [
            { id: t-1,  type: 'donor',          description: 'تسجيل متبرع جديد: مريم عصام حسني (O+) — القاهرة',           icon: 'fa-heart-pulse',    colorClass: 'bg-emerald-500', timestamp: t-3600000,    date: '١٧/٥/٢٠٢٦', time: '09:15' },
            { id: t-2,  type: 'bloodRequest',   description: 'طلب دم جديد من: مريم عصام حسني (O+) — مستشفى القصر العيني', icon: 'fa-droplet',        colorClass: 'bg-red-500',     timestamp: t-2*3600000,  date: '١٧/٥/٢٠٢٦', time: '08:45' },
            { id: t-3,  type: 'blood_approved', description: 'تمت الموافقة على طلب تبرع: حسام الدين عمران (AB+)',           icon: 'fa-calendar-check', colorClass: 'bg-emerald-500', timestamp: t-5*3600000,  date: '١٦/٥/٢٠٢٦', time: '16:30' },
            { id: t-4,  type: 'patient',        description: 'طلب دم من مريض: لطيفة سعد الحامد (B+) — طنطا',               icon: 'fa-bed-pulse',      colorClass: 'bg-purple-500',  timestamp: t-6*3600000,  date: '١٦/٥/٢٠٢٦', time: '15:00' },
            { id: t-5,  type: 'donor',          description: 'تسجيل متبرع جديد: دينا حمدي عوض (A+) — الجيزة',              icon: 'fa-heart-pulse',    colorClass: 'bg-emerald-500', timestamp: t-8*3600000,  date: '١٦/٥/٢٠٢٦', time: '13:20' },
            { id: t-6,  type: 'blood_approved', description: 'تمت الموافقة على طلب تبرع: كريم مصطفى جلال (A-)',             icon: 'fa-calendar-check', colorClass: 'bg-emerald-500', timestamp: t-10*3600000, date: '١٦/٥/٢٠٢٦', time: '11:45' },
            { id: t-7,  type: 'patient',        description: 'طلب دم طارئ: إبراهيم أنور رمضان (O-) — أسيوط',              icon: 'fa-bed-pulse',      colorClass: 'bg-purple-500',  timestamp: t-12*3600000, date: '١٦/٥/٢٠٢٦', time: '09:00' },
            { id: t-8,  type: 'donor',          description: 'تسجيل متبرع جديد: طارق أسامة منصور (B+) — المنصورة',         icon: 'fa-heart-pulse',    colorClass: 'bg-emerald-500', timestamp: t-86400000,   date: '١٥/٥/٢٠٢٦', time: '14:30' },
            { id: t-9,  type: 'patient_approved',description:'تمت الموافقة على طلب مريض: ماجدة رفعت خليل (AB+)',           icon: 'fa-check-circle',   colorClass: 'bg-emerald-500', timestamp: t-26*3600000, date: '١٥/٥/٢٠٢٦', time: '12:00' },
            { id: t-10, type: 'bloodRequest',   description: 'طلب دم جديد من: سلمى يوسف السيد (B-) — طنطا',                icon: 'fa-droplet',        colorClass: 'bg-red-500',     timestamp: t-28*3600000, date: '١٥/٥/٢٠٢٦', time: '10:15' },
        ];
        setData(DATA_KEYS.activityLog, logs);
    }

    // Questionnaires (5 استمارات)
    if (getDonorQuestionnaires().length === 0) {
        const questionnaires = [
            { id: 7001, donorId: 2001, donorName: 'محمد علي إبراهيم', donorBloodType: 'O+',  donorPhone: '01001111111', hospitalId: 1001, hospitalName: 'مستشفى القصر العيني',        date: '١٥/٥/٢٠٢٦', status: 'approved', appointmentDate: '٢٠/٥/٢٠٢٦ | 09:00 (صباحي)', approvedAt: Date.now() - 3*3600000 },
            { id: 7002, donorId: 2007, donorName: 'كريم مصطفى جلال', donorBloodType: 'A-',  donorPhone: '01227777777', hospitalId: 1003, hospitalName: 'مستشفى الإسكندرية العام',   date: '١٦/٥/٢٠٢٦', status: 'approved', appointmentDate: '٢١/٥/٢٠٢٦ | 10:00 (صباحي)', approvedAt: Date.now() - 6*3600000 },
            { id: 7003, donorId: 2008, donorName: 'سلمى يوسف السيد', donorBloodType: 'B-',  donorPhone: '01338888888', hospitalId: 1006, hospitalName: 'مستشفى طنطا الجامعي',       date: '١٧/٥/٢٠٢٦', status: 'pending' },
            { id: 7004, donorId: 2010, donorName: 'مريم عصام حسني',  donorBloodType: 'O+',  donorPhone: '01550000000', hospitalId: 1001, hospitalName: 'مستشفى القصر العيني',        date: '١٧/٥/٢٠٢٦', status: 'pending' },
            { id: 7005, donorId: 2013, donorName: 'ياسين رضا عبدالعال', donorBloodType: 'O-', donorPhone: '01883333333', hospitalId: 1003, hospitalName: 'مستشفى الإسكندرية العام', date: '١٦/٥/٢٠٢٦', status: 'rejected' },
        ];
        setData(DATA_KEYS.donorQuestionnaires, questionnaires);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    seedDemoData();
    updateNavbarAuth();
    checkFirstVisit();
    setActiveNavLink();
});
