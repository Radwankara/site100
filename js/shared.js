// js/shared.js — Shared Global Components
// Chatbot + Notification Bell + Active Nav Link Fixer

(function () {
    'use strict';

    var NOTIF_LOG_KEY = 'bloodBank_notifLog';
    var NOTIF_SEEN_KEY = 'bloodBank_notifSeen';
    var EMAIL_LOG_KEY = 'bloodBank_emailLog';

    // ── helpers ──────────────────────────────────────────────────────────────
    function _getData(key, def) {
        try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
    }
    function _setData(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
    function _getAuth() { return _getData('bloodBank_auth', null); }

    // ── Toast container ──────────────────────────────────────────────────────
    function _ensureToast() {
        if (!document.getElementById('toast-container')) {
            var tc = document.createElement('div');
            tc.id = 'toast-container';
            tc.className = 'fixed bottom-8 left-8 z-[200] flex flex-col gap-3 pointer-events-none';
            document.body.appendChild(tc);
        }
    }

    function _toast(msg, type) {
        _ensureToast();
        var c = document.getElementById('toast-container');
        if (!c) return;
        var d = document.createElement('div');
        var icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-circle-xmark' : 'fa-circle-info');
        var col  = type === 'success' ? 'bg-emerald-600' : (type === 'error' ? 'bg-red-600' : 'bg-blue-600');
        d.className = col + ' text-white px-6 py-4 rounded-2xl shadow-xl pointer-events-auto flex items-center gap-3';
        d.style.animation = 'fadeInUp .3s ease';
        d.innerHTML = '<i class="fa-solid ' + icon + ' text-xl"></i><span class="font-bold">' + msg + '</span>';
        c.appendChild(d);
        setTimeout(function () { d.style.opacity = '0'; d.style.transition = 'opacity .5s'; setTimeout(function () { d.remove(); }, 500); }, 4000);
    }

    // ── Notification data helpers ─────────────────────────────────────────────
    function _getLog()  { return _getData(NOTIF_LOG_KEY,  []); }
    function _getSeen() { return _getData(NOTIF_SEEN_KEY, {}); }
    function _saveLog(l)  { _setData(NOTIF_LOG_KEY,  l.slice(0, 100)); }
    function _saveSeen(s) { _setData(NOTIF_SEEN_KEY, s); }

    // ── Check for new approvals / rejections ──────────────────────────────────
    function _checkNotifications(user) {
        var seen    = _getSeen();
        var log     = _getLog();
        var emails  = _getData(EMAIL_LOG_KEY, []);
        var changed = false;

        function _push(key, statusNow, msg, emailBody) {
            if ((statusNow === 'approved' || statusNow === 'rejected') && seen[key] !== statusNow) {
                log.unshift({
                    id: key + '_' + Date.now(),
                    reqKey: key,
                    type: key.split('_')[0],
                    msg: msg,
                    status: statusNow,
                    seen: false,
                    timestamp: Date.now()
                });
                emails.unshift({ to: user.email || '', subject: msg.replace(/[✅❌]/g, '').trim().substring(0, 60), body: emailBody, timestamp: Date.now() });
                seen[key] = statusNow;
                changed = true;
            } else if (!seen[key]) {
                seen[key] = statusNow;
            }
        }

        // Blood requests (donor match)
        var reqs = _getData('bloodBank_bloodRequests', []);
        reqs.forEach(function (r) {
            if (String(r.donorId) !== String(user.id) && r.donorName !== user.fullName) return;
            var k = 'req_' + r.id;
            var hosp = r.hospitalName || '';
            if (r.status === 'approved') {
                _push(k, r.status,
                    '✅ تمت الموافقة على طلب تبرعك بالدم (' + r.bloodType + ')' + (hosp ? ' — ' + hosp : ''),
                    'تهانينا! تمت الموافقة على طلب التبرع بالدم فصيلة ' + r.bloodType + '. يُرجى التواصل مع المستشفى لتحديد موعد التبرع.');
            } else {
                _push(k, r.status,
                    '❌ تم رفض طلب تبرعك بالدم (' + r.bloodType + ')' + (hosp ? ' — ' + hosp : ''),
                    'نأسف لإعلامك برفض طلب التبرع بالدم فصيلة ' + r.bloodType + '.');
            }
        });

        // Patient requests (submitted by user)
        var patients = _getData('bloodBank_patients', []);
        patients.forEach(function (p) {
            if (p.submittedBy !== user.email && p.submittedBy !== user.fullName && String(p.donorId) !== String(user.id)) return;
            var k = 'pat_' + p.id;
            if (p.status === 'approved') {
                _push(k, p.status,
                    '✅ تمت الموافقة على طلب الدم للمريض (' + p.bloodType + ')',
                    'تمت الموافقة على طلب الدم للمريض فصيلة ' + p.bloodType + '.');
            } else {
                _push(k, p.status,
                    '❌ تم رفض طلب الدم للمريض (' + p.bloodType + ')',
                    'نأسف لإعلامك برفض طلب الدم للمريض فصيلة ' + p.bloodType + '.');
            }
        });

        if (changed || Object.keys(seen).length > 0) {
            _saveLog(log);
            _saveSeen(seen);
            _setData(EMAIL_LOG_KEY, emails.slice(0, 50));
        }

        return { log: log, changed: changed };
    }

    // ── Render notification list HTML ─────────────────────────────────────────
    function _renderNotifList(log) {
        if (!log || log.length === 0) {
            return '<div class="p-8 text-center text-slate-400 text-sm"><i class="fa-solid fa-bell-slash text-4xl block mb-3 text-slate-200"></i>لا توجد إشعارات حتى الآن</div>';
        }
        return log.map(function (n) {
            var bg   = n.seen ? 'bg-white' : 'bg-amber-50';
            var icon = n.status === 'approved' ? 'fa-check-circle text-emerald-500' : 'fa-circle-xmark text-red-500';
            var date = n.timestamp ? new Date(n.timestamp).toLocaleDateString('ar-EG') : '';
            var dot  = !n.seen ? '<span class="w-2.5 h-2.5 bg-amber-500 rounded-full shrink-0 mt-1.5"></span>' : '';
            return '<div class="' + bg + ' p-4 hover:bg-slate-50 transition cursor-pointer" onclick="window._notifRead(\'' + n.id + '\')">' +
                '<div class="flex gap-3 items-start">' +
                '<i class="fa-solid ' + icon + ' text-lg mt-0.5 shrink-0"></i>' +
                '<div class="flex-1 min-w-0">' +
                '<p class="text-sm font-bold text-slate-700 leading-relaxed">' + n.msg + '</p>' +
                '<p class="text-xs text-slate-400 mt-1"><i class="fa-solid fa-envelope ml-1"></i>تم إرسال بريد إلكتروني · ' + date + '</p>' +
                '</div>' + dot +
                '</div></div>';
        }).join('<div class="border-t border-slate-100"></div>');
    }

    // ── Update badge count ────────────────────────────────────────────────────
    function _updateBadge(log) {
        var unseen = log.filter(function (n) { return !n.seen; }).length;
        var badge = document.getElementById('notifBadge');
        if (!badge) return;
        if (unseen > 0) {
            badge.textContent = unseen > 9 ? '9+' : unseen;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }

    // ── Public notif actions ──────────────────────────────────────────────────
    window._notifRead = function (id) {
        var log = _getLog().map(function (n) { return n.id === id ? Object.assign({}, n, { seen: true }) : n; });
        _saveLog(log);
        _updateBadge(log);
        var list = document.getElementById('notifList');
        if (list) list.innerHTML = _renderNotifList(log);
    };

    window._notifReadAll = function () {
        var log = _getLog().map(function (n) { return Object.assign({}, n, { seen: true }); });
        _saveLog(log);
        _updateBadge(log);
        var list = document.getElementById('notifList');
        if (list) list.innerHTML = _renderNotifList(log);
    };

    window._toggleNotifPanel = function () {
        var panel = document.getElementById('notifPanel');
        if (!panel) return;
        panel.classList.toggle('hidden');
        // Close chatbot if open
        var cbPanel = document.getElementById('chatbotPanel');
        if (cbPanel && !cbPanel.classList.contains('hidden')) cbPanel.classList.add('hidden');
    };

    // ── Inject Notification Bell ──────────────────────────────────────────────
    function _injectBell(user) {
        if (document.getElementById('notif-bell-widget')) return;

        var result = _checkNotifications(user);
        var log    = result.log;
        var changed = result.changed;
        var unseen = log.filter(function (n) { return !n.seen; }).length;

        var wrap = document.createElement('div');
        wrap.id = 'notif-bell-widget';
        wrap.className = 'fixed bottom-6 right-6 z-[91]';
        wrap.innerHTML =
            '<button onclick="window._toggleNotifPanel()" title="الإشعارات"' +
            ' class="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full shadow-lg flex items-center justify-center text-white text-2xl hover:scale-110 transition transform relative">' +
            '<i class="fa-solid fa-bell"></i>' +
            '<span id="notifBadge" class="' + (unseen > 0 ? '' : 'hidden') + ' absolute -top-1 -right-1 w-6 h-6 bg-red-600 text-white text-xs font-black rounded-full flex items-center justify-center">' +
            (unseen > 9 ? '9+' : unseen) + '</span></button>' +

            '<div id="notifPanel" class="hidden absolute bottom-20 right-0 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden" style="max-height:420px;">' +
            '<div class="bg-gradient-to-r from-amber-500 to-orange-500 p-4 text-white flex items-center justify-between">' +
            '<h4 class="font-bold text-base"><i class="fa-solid fa-bell ml-2"></i>الإشعارات</h4>' +
            '<button onclick="window._notifReadAll()" class="text-xs bg-white bg-opacity-20 hover:bg-opacity-30 transition px-3 py-1 rounded-full font-bold">قراءة الكل</button>' +
            '</div>' +
            '<div id="notifList" class="overflow-y-auto" style="max-height:300px;">' +
            _renderNotifList(log) +
            '</div>' +
            '<div class="p-2 bg-slate-50 border-t border-slate-100 text-center text-xs text-slate-400">📧 يُرسل بريد إلكتروني عند كل إشعار</div>' +
            '</div>';

        document.body.appendChild(wrap);

        // Show toasts for new notifications
        if (changed) {
            var newOnes = log.filter(function (n) { return !n.seen; }).slice(0, 2);
            newOnes.forEach(function (n, i) {
                setTimeout(function () {
                    _toast('🔔 ' + n.msg.substring(0, 55) + (n.msg.length > 55 ? '…' : ''), n.status === 'approved' ? 'success' : 'error');
                }, i * 2000);
            });
            setTimeout(function () {
                _toast('📧 تم إرسال إشعار على بريدك الإلكتروني', 'info');
            }, newOnes.length * 2000 + 500);
        }
    }

    // ── Chatbot Widget (injected only if page doesn't already have one) ────────
    function _injectChatbot() {
        if (document.getElementById('chatbot-widget')) return;

        var wrap = document.createElement('div');
        wrap.id = 'chatbot-widget';
        wrap.className = 'fixed bottom-6 left-6 z-[90]';
        wrap.innerHTML =
            '<button onclick="window._toggleChatbot()" title="المساعد الذكي"' +
            ' class="w-16 h-16 bg-gradient-to-br from-red-500 to-red-700 rounded-full shadow-lg flex items-center justify-center text-white text-2xl hover:scale-110 transition transform">' +
            '<i class="fa-solid fa-robot" id="chatbotIcon"></i></button>' +

            '<div id="chatbotPanel" class="hidden absolute bottom-20 left-0 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">' +
            '<div class="bg-gradient-to-r from-red-600 to-red-700 p-4 text-white">' +
            '<h4 class="font-bold"><i class="fa-solid fa-robot ml-2"></i>مساعد بنك الدم</h4>' +
            '<p class="text-xs text-red-100">أسئلني عن أي شيء!</p></div>' +
            '<div id="chatbotMessages" class="h-64 overflow-y-auto p-4 space-y-3 bg-slate-50">' +
            '<div class="flex gap-2"><div class="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-600 shrink-0"><i class="fa-solid fa-robot text-xs"></i></div>' +
            '<div class="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm text-sm text-slate-700">مرحباً! أنا مساعدك الذكي. كيف يمكنني مساعدتك اليوم؟</div></div>' +
            '</div>' +
            '<div class="p-3 bg-white border-t border-slate-100 flex gap-2">' +
            '<input type="text" id="chatbotInput" placeholder="اكتب رسالتك..." class="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm text-right" onkeypress="if(event.key===\'Enter\')window._sendChat()">' +
            '<button onclick="window._sendChat()" class="w-10 h-10 bg-red-600 text-white rounded-xl flex items-center justify-center hover:bg-red-700 transition">' +
            '<i class="fa-solid fa-paper-plane text-sm"></i></button></div></div>';

        document.body.appendChild(wrap);
    }

    window._toggleChatbot = function () {
        var p = document.getElementById('chatbotPanel');
        var i = document.getElementById('chatbotIcon');
        if (!p) return;
        p.classList.toggle('hidden');
        if (i) i.className = p.classList.contains('hidden') ? 'fa-solid fa-robot' : 'fa-solid fa-xmark';
        // Close notif panel
        var np = document.getElementById('notifPanel');
        if (np && !np.classList.contains('hidden')) np.classList.add('hidden');
    };

    window._sendChat = function () {
        var input = document.getElementById('chatbotInput');
        var msg = input ? input.value.trim() : '';
        if (!msg) return;
        var c = document.getElementById('chatbotMessages');
        if (!c) return;
        c.innerHTML += '<div class="flex gap-2 flex-row-reverse"><div class="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-slate-600 shrink-0"><i class="fa-solid fa-user text-xs"></i></div><div class="bg-red-600 text-white p-3 rounded-2xl rounded-tr-none shadow-sm text-sm">' + msg + '</div></div>';
        if (input) input.value = '';
        c.scrollTop = c.scrollHeight;
        setTimeout(function () {
            var reply = (typeof window.getChatbotReply === 'function') ? window.getChatbotReply(msg) : _cbReply(msg);
            c.innerHTML += '<div class="flex gap-2"><div class="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-600 shrink-0"><i class="fa-solid fa-robot text-xs"></i></div><div class="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm text-sm text-slate-700">' + reply + '</div></div>';
            c.scrollTop = c.scrollHeight;
        }, 650);
    };

    function _cbReply(msg) {
        var l = msg.toLowerCase();
        if (l.includes('مرحب') || l.includes('سلام') || l.includes('هلا')) return 'أهلاً وسهلاً! 🌟 أنا هنا لمساعدتك في أي استفسار عن التبرع بالدم.';
        if (l.includes('تبرع') || l.includes('دم')) return 'التبرع بالدم ينقذ حياة! 💉 يمكنك التسجيل كمتبرع من صفحة "سجل الآن" أو البحث عن متبرعين من صفحة البحث.';
        if (l.includes('فصيلة') || l.includes('نوع الدم')) return 'نحن ندعم جميع فصائل الدم: A+, A-, B+, B-, AB+, AB-, O+, O-، وكذلك RH Null (الدم الذهبي) في مستشفيات القاهرة.';
        if (l.includes('مستشفى') || l.includes('مستشفيات')) return 'يمكن للمستشفيات التسجيل في منصتنا وإدارة مخزون الدم. اذهب إلى "تسجيل مستشفى" لمعرفة المزيد.';
        if (l.includes('شروط') || l.includes('متطلب')) return 'شروط التبرع: العمر 18-65، الوزن +50 كجم، وعدم وجود أمراض معدية. راجع صفحة "شروط التبرع".';
        if (l.includes('اتصل') || l.includes('تواصل') || l.includes('هاتف')) return 'يمكنك التواصل معنا عبر الخط الساخن: 19999 📞 أو البريد: support@bloodbank.eg';
        if (l.includes('موقع') || l.includes('عنوان')) return 'مقرنا: القاهرة - مصر الجديدة - شارع العروبة 📍';
        if (l.includes('ساعات') || l.includes('مواعيد')) return 'نحن متواجدون على مدار 24 ساعة، 7 أيام في الأسبوع! ⏰';
        if (l.includes('شكر')) return 'العفو! 🙏 شكراً لك على اهتمامك بإنقاذ الأرواح.';
        if (l.includes('rh null') || l.includes('ذهبي')) return 'الدم الذهبي (RH Null) نادر جداً وتتوفر خدمته فقط في مستشفيات القاهرة. راجع صفحة البحث للعثور على متبرعين.';
        return 'شكراً لسؤالك! 🤔 يمكنك زيارة صفحة "للتواصل معنا" للمزيد من المساعدة.';
    }

    // ── Active nav link fixer ─────────────────────────────────────────────────
    function _fixActiveNav() {
        try {
            var page = (window.location.pathname.split('/').pop() || 'index.html');
            var items = document.querySelectorAll('a.nav-item[href]');
            items.forEach(function (a) {
                // Strip any hardcoded active inline colours
                a.classList.remove('text-red-600', 'bg-red-50', 'nav-link-active');
                if (!a.classList.contains('text-slate-600')) a.classList.add('text-slate-600');
                var href = a.getAttribute('href') || '';
                if (href === page || (page === '' && href === 'index.html')) {
                    a.classList.add('nav-link-active');
                    a.classList.remove('text-slate-600');
                }
            });
        } catch (e) {}
    }

    // ── Donation Tips Data ────────────────────────────────────────────────────
    var TIPS = [
        { icon: '💧', text: 'اشرب كمية كافية من الماء قبل التبرع بساعتين على الأقل لتجنب الدوار.' },
        { icon: '🍽️', text: 'تناول وجبة خفيفة صحية قبل التبرع وتجنب التبرع على معدة فارغة.' },
        { icon: '⏰', text: 'يمكن التبرع بالدم الكامل كل 56 يوماً للرجال وكل 84 يوماً للنساء.' },
        { icon: '😴', text: 'احرص على النوم الجيد ليلة التبرع — النوم الكافي يرفع مناعتك.' },
        { icon: '🏃', text: 'تجنب المجهود البدني الشديد يوم التبرع، والراحة بعد التبرع مهمة.' },
        { icon: '❤️', text: 'كيس دم واحد قد ينقذ 3 أرواح! تبرعك هدية حياة لا تُقدَّر بثمن.' },
        { icon: '🩺', text: 'التبرع بالدم ينشّط إنتاج خلايا الدم الجديدة ويُحسّن صحة القلب.' },
        { icon: '🧴', text: 'احرص على ترطيب جسمك وتناول أطعمة غنية بالحديد قبل التبرع.' },
        { icon: '📋', text: 'أبلغ الطاقم الطبي عن أي أدوية تتناولها قبل البدء في عملية التبرع.' },
        { icon: '🌟', text: 'فصيلة O- هي المتبرع الشامل — يمكن إعطاؤها لأي شخص في حالات الطوارئ.' },
    ];

    // ── Floating Tip Popup (shown on every page after delay) ─────────────────
    function _showTipPopup() {
        if (document.getElementById('tip-popup')) return;
        var tip = TIPS[Math.floor(Math.random() * TIPS.length)];

        var popup = document.createElement('div');
        popup.id = 'tip-popup';
        popup.setAttribute('style',
            'position:fixed;bottom:110px;left:24px;z-index:95;width:288px;' +
            'transform:translateY(140px) scale(0.9);opacity:0;' +
            'transition:transform 0.55s cubic-bezier(0.34,1.56,0.64,1),opacity 0.4s ease;');
        popup.innerHTML =
            '<div style="background:linear-gradient(135deg,#dc2626,#be123c);color:#fff;border-radius:1.25rem;padding:1rem;box-shadow:0 20px 40px rgba(220,38,38,.35);position:relative;overflow:hidden;">' +
            '<div style="position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(255,255,255,.06);border-radius:inherit;pointer-events:none;"></div>' +
            '<button onclick="window._dismissTip()" style="position:absolute;top:8px;left:10px;color:rgba(255,255,255,.8);font-size:1.25rem;line-height:1;background:none;border:none;cursor:pointer;padding:0;z-index:1;" title="إغلاق">&times;</button>' +
            '<div style="display:flex;align-items:flex-start;gap:.75rem;">' +
            '<span style="font-size:2rem;flex-shrink:0;margin-top:2px;">' + tip.icon + '</span>' +
            '<div style="flex:1;">' +
            '<p style="font-size:.7rem;font-weight:700;color:rgba(255,255,255,.7);margin:0 0 4px;letter-spacing:.05em;">💡 نصيحة التبرع بالدم</p>' +
            '<p style="font-size:.83rem;font-weight:700;line-height:1.5;margin:0;">' + tip.text + '</p>' +
            '</div></div>' +
            '<div style="margin-top:.75rem;height:3px;background:rgba(255,255,255,.2);border-radius:999px;overflow:hidden;">' +
            '<div id="tipBar" style="height:100%;width:100%;background:#fff;border-radius:999px;transition:width 12s linear;"></div>' +
            '</div></div>';

        document.body.appendChild(popup);

        // Animate in
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                popup.style.transform = 'translateY(0) scale(1)';
                popup.style.opacity = '1';
                setTimeout(function () { var b = document.getElementById('tipBar'); if (b) b.style.width = '0%'; }, 80);
            });
        });

        // Auto-dismiss
        setTimeout(function () { window._dismissTip(); }, 13000);
    }

    window._dismissTip = function () {
        var p = document.getElementById('tip-popup');
        if (!p) return;
        p.style.transform = 'translateY(140px) scale(0.9)';
        p.style.opacity = '0';
        setTimeout(function () { if (p.parentNode) p.remove(); }, 500);
    };

    // Pre-fill email on login page if coming from quick-relogin icon
    function _prefillLogin() {
        var page = window.location.pathname.split('/').pop().replace('.html', '');
        if (page !== 'login' && page !== '') return; // '' = index stripped by serve
        var shouldPrefill = localStorage.getItem('_bb_prefillLogin');
        if (!shouldPrefill) return;
        localStorage.removeItem('_bb_prefillLogin');
        var email = localStorage.getItem('_bb_lastEmail') || '';
        if (!email) return;
        var emailInput = document.getElementById('loginEmail') ||
                         document.querySelector('input[type="email"]');
        if (emailInput) {
            emailInput.value = email;
            // Focus password field for immediate entry
            var pwInput = document.getElementById('loginPassword') ||
                          document.querySelector('input[type="password"]');
            if (pwInput) setTimeout(function () { pwInput.focus(); }, 100);
        }
    }

    // ── Register as donor (requires login) ───────────────────────────────────
    window._goRegisterDonor = function () {
        var auth = _getAuth();
        if (auth && auth.role === 'donor') {
            window.location.href = 'user-dashboard.html';
        } else if (auth && auth.role === 'hospital') {
            window.location.href = 'hospital-dashboard.html';
        } else {
            // Not logged in — redirect to login first
            window.location.href = 'login.html';
        }
    };

    // ── Inject Email Quick-Login Icon in Navbar ───────────────────────────────
    function _injectEmailIcon() {
        var auth = _getAuth();
        if (auth) return; // Already logged in, no need
        var savedEmail = localStorage.getItem('_bb_lastEmail');
        if (!savedEmail) return;

        // Find nav-auth div (desktop)
        var navAuth = document.querySelector('.nav-auth');
        if (!navAuth) return;
        if (document.getElementById('_bb_emailIconBtn')) return;

        var btn = document.createElement('button');
        btn.id = '_bb_emailIconBtn';
        btn.title = 'دخول سريع: ' + savedEmail;
        btn.className = 'relative group flex items-center justify-center bg-red-50 border border-red-200 text-red-600 font-bold w-9 h-9 rounded-full hover:bg-red-100 transition';
        btn.innerHTML =
            '<i class="fa-solid fa-envelope text-base"></i>' +
            '<span class="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></span>';
        btn.addEventListener('click', function () {
            var lastAuth = localStorage.getItem('_bb_lastAuth');
            if (lastAuth) {
                try {
                    var authObj = JSON.parse(lastAuth);
                    authObj.loginTime = Date.now();
                    localStorage.setItem('bloodBank_auth', JSON.stringify(authObj));
                    window.location.href = 'user-dashboard.html';
                    return;
                } catch (e) {}
            }
            window.location.href = 'user-dashboard.html';
        });

        // Insert before the login link
        navAuth.insertBefore(btn, navAuth.firstChild);
    }

    // ── Bootstrap ─────────────────────────────────────────────────────────────
    function _init() {
        _ensureToast();
        _injectChatbot();
        _fixActiveNav();
        _prefillLogin();
        _injectEmailIcon();

        var auth = _getAuth();
        if (auth && auth.user && auth.role === 'donor') {
            _injectBell(auth.user);
        }

        // Show floating tip popup after 9 seconds (on every page, once per 30min)
        var lastTip = parseInt(localStorage.getItem('_bb_lastTip') || '0');
        var now = Date.now();
        if (now - lastTip > 30 * 60 * 1000) {
            setTimeout(function () {
                localStorage.setItem('_bb_lastTip', String(Date.now()));
                _showTipPopup();
            }, 9000);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _init);
    } else {
        _init();
    }

})();
