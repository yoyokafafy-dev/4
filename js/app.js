// ==========================================
// مسلمين العالم - المنطق البرمجي الرئيسي للتطبيق
// ==========================================

const KAABA_COORDS = { lat: 21.422487, lng: 39.826206 };

const PRESET_CITIES = [
    { id: 'cairo', name: 'القاهرة، مصر', lat: 30.0444, lng: 31.2357, method: 5 },
    { id: 'makkah', name: 'مكة المكرمة، السعودية', lat: 21.4225, lng: 39.8262, method: 4 },
    { id: 'madinah', name: 'المدينة المنورة، السعودية', lat: 24.4672, lng: 39.6111, method: 4 },
    { id: 'riyadh', name: 'الرياض، السعودية', lat: 24.7136, lng: 46.6753, method: 4 },
    { id: 'dubai', name: 'دبي، الإمارات', lat: 25.2048, lng: 55.2708, method: 8 },
    { id: 'jerusalem', name: 'القدس، فلسطين', lat: 31.7683, lng: 35.2137, method: 3 },
    { id: 'amman', name: 'عمّان، الأردن', lat: 31.9539, lng: 35.9106, method: 3 },
    { id: 'baghdad', name: 'بغداد، العراق', lat: 33.3152, lng: 44.3661, method: 3 },
    { id: 'rabat', name: 'الرباط، المغرب', lat: 34.0209, lng: -6.8416, method: 3 },
    { id: 'istanbul', name: 'إسطنبول، تركيا', lat: 41.0082, lng: 28.9784, method: 13 }
];

const AZAN_SOURCES = {
    makkah: 'audio/makkah.mp3',
    madinah: 'audio/madinah.mp3',
    alaqsa: 'audio/alaqsa.mp3'
};
const AZAN_FALLBACK_URL = 'audio/makkah.mp3';

const PRAYER_META = [
    { key: 'Fajr', name: 'الفجر', icon: 'fa-cloud-moon', hasAzan: true },
    { key: 'Sunrise', name: 'الشروق', icon: 'fa-sun', hasAzan: false },
    { key: 'Dhuhr', name: 'الظهر', icon: 'fa-sun', hasAzan: true },
    { key: 'Asr', name: 'العصر', icon: 'fa-cloud-sun', hasAzan: true },
    { key: 'Maghrib', name: 'المغرب', icon: 'fa-moon', hasAzan: true },
    { key: 'Isha', name: 'العشاء', icon: 'fa-star-and-crescent', hasAzan: true }
];

const state = {
    activeTab: 'prayers',
    coords: JSON.parse(localStorage.getItem('user_coords')) || { lat: 30.0444, lng: 31.2357 },
    locationLabel: localStorage.getItem('user_location_label') || 'القاهرة، مصر',
    calcMethod: parseInt(localStorage.getItem('calc_method')) || 5,
    prayers: [
        { key: 'Fajr', name: 'الفجر', time: '04:45', icon: 'fa-cloud-moon', hasAzan: true },
        { key: 'Sunrise', name: 'الشروق', time: '06:12', icon: 'fa-sun', hasAzan: false },
        { key: 'Dhuhr', name: 'الظهر', time: '12:05', icon: 'fa-sun', hasAzan: true },
        { key: 'Asr', name: 'العصر', time: '15:15', icon: 'fa-cloud-sun', hasAzan: true },
        { key: 'Maghrib', name: 'المغرب', time: '17:55', icon: 'fa-moon', hasAzan: true },
        { key: 'Isha', name: 'العشاء', time: '19:15', icon: 'fa-star-and-crescent', hasAzan: true }
    ],
    autoAzanEnabled: localStorage.getItem('auto_azan_enabled') !== 'false',
    azanVoice: localStorage.getItem('azan_voice') || 'makkah',
    isAzanPlaying: false,
    audioUnlocked: false,
    lastTriggeredPrayerKey: '',
    nextPrayerTimer: null,
    audioContext: null,

    // Subha state
    subhaTotal: parseInt(localStorage.getItem('subha_total')) || 0,
    subhaSession: parseInt(localStorage.getItem('subha_session')) || 0,
    subhaTarget: parseInt(localStorage.getItem('subha_target')) || 33,
    subhaSound: localStorage.getItem('subha_sound') !== 'false',
    autoTasbihInterval: null,
    isAutoTasbihRunning: false,

    // Adhkar state
    adhkarCategory: 'morning',
    adhkarSearch: '',
    adhkarRemaining: {},
    favorites: JSON.parse(localStorage.getItem('adhkar_favorites') || '[]'),

    // Qibla state
    qiblaAngle: 136,
    compassHeading: 0,
    compassActive: false
};

// Safe Firebase Analytics logger
function logAppEvent(eventName, params = {}) {
    try {
        if (typeof window.firebaseLogEvent === 'function') {
            window.firebaseLogEvent(eventName, params);
        }
    } catch (_) {
        // Ignore analytics errors when offline or blocked
    }
}

// Initialization
window.addEventListener('DOMContentLoaded', () => {
    populateCitySelector();
    updateDateDisplays();
    initAzanSettingsUI();
    loadPrayerTimes();
    initSubhaUI();
    initAdhkarUI();
    updateQiblaCalculations();
    initCompassListeners();
});

// ==========================================
// 1. التنقل بين الأقسام
// ==========================================
function switchTab(tabId) {
    state.activeTab = tabId;
    const tabs = ['prayers', 'subha', 'adhkar', 'qibla'];

    tabs.forEach(tab => {
        const section = document.getElementById(`section-${tab}`);
        const topBtn = document.getElementById(`tab-${tab}`);
        const mobileBtn = document.getElementById(`mobile-tab-${tab}`);

        const isActive = tab === tabId;
        if (section) section.classList.toggle('hidden', !isActive);

        if (topBtn) {
            topBtn.className = isActive
                ? 'nav-tab py-2.5 px-3 rounded-xl text-xs md:text-sm font-bold flex flex-col md:flex-row items-center justify-center gap-1.5 transition-all duration-300 bg-gradient-to-r from-gold-600 to-gold-500 text-emerald-950 shadow-md'
                : 'nav-tab py-2.5 px-3 rounded-xl text-xs md:text-sm font-bold flex flex-col md:flex-row items-center justify-center gap-1.5 text-emerald-200 hover:bg-emerald-900/50 transition-all duration-300';
        }

        if (mobileBtn) {
            mobileBtn.className = isActive
                ? 'flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl text-gold-400 bg-emerald-900/60 font-bold transition'
                : 'flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl text-emerald-300/75 hover:text-gold-300 transition';
        }
    });

    logAppEvent('tab_switch', { tab: tabId });
}

// ==========================================
// 2. التاريخ الهجري والميلادي ومواقيت الصلاة
// ==========================================
function updateDateDisplays(hijriData = null) {
    const now = new Date();
    const gregorian = now.toLocaleDateString('ar-EG', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    let hijriStr = '';
    if (hijriData && hijriData.day && hijriData.month && hijriData.year) {
        hijriStr = `${hijriData.day} ${hijriData.month.ar} ${hijriData.year} هـ`;
    } else {
        try {
            hijriStr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }).format(now);
        } catch (_) {
            hijriStr = '';
        }
    }

    const headerDateEl = document.getElementById('currentDateDisplay');
    const hijriEl = document.getElementById('hijriDateDisplay');
    if (headerDateEl) headerDateEl.textContent = gregorian;
    if (hijriEl) hijriEl.textContent = hijriStr ? `${hijriStr} • ${gregorian}` : gregorian;
}

function populateCitySelector() {
    const select = document.getElementById('citySelect');
    if (!select) return;
    select.innerHTML = `<option value="">-- اختر مدينة سريعة --</option>` +
        PRESET_CITIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

function selectPresetCity(cityId) {
    if (!cityId) return;
    const city = PRESET_CITIES.find(c => c.id === cityId);
    if (!city) return;

    state.coords = { lat: city.lat, lng: city.lng };
    state.locationLabel = city.name;
    state.calcMethod = city.method;

    localStorage.setItem('user_coords', JSON.stringify(state.coords));
    localStorage.setItem('user_location_label', state.locationLabel);
    localStorage.setItem('calc_method', String(state.calcMethod));

    loadPrayerTimes();
    updateQiblaCalculations();
    showToast(`تم تحديث الموقع إلى ${city.name}`);
}

function detectUserLocation() {
    if (!navigator.geolocation) {
        showToast('المتصفح لا يدعم تحديد الموقع التلقائي', 'error');
        return;
    }

    showToast('جاري تحديد موقعك بدقة...');
    navigator.geolocation.getCurrentPosition(
        position => {
            state.coords = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };
            state.locationLabel = `موقعك الحالي (${state.coords.lat.toFixed(2)}, ${state.coords.lng.toFixed(2)})`;
            localStorage.setItem('user_coords', JSON.stringify(state.coords));
            localStorage.setItem('user_location_label', state.locationLabel);

            loadPrayerTimes();
            updateQiblaCalculations();
            showToast('تم تحديث مواقيت الصلاة واتجاه القبلة لموقعك');
        },
        () => {
            showToast('تعذر الوصول للموقع، يمكنك اختيار مدينتك من القائمة', 'error');
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

function cleanApiTime(rawTime) {
    // AlAdhan sometimes appends "(EET)" or "(+03)"
    return String(rawTime || '').split(' ')[0].trim();
}

function loadPrayerTimes() {
    const locationEl = document.getElementById('locationName');
    if (locationEl) locationEl.textContent = state.locationLabel;

    renderPrayerCards();
    startCountdownLoop();

    const { lat, lng } = state.coords;
    const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${state.calcMethod}`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (data?.data?.timings) {
                const t = data.data.timings;
                state.prayers = PRAYER_META.map(meta => ({
                    ...meta,
                    time: cleanApiTime(t[meta.key])
                }));

                if (data.data.date?.hijri) {
                    updateDateDisplays(data.data.date.hijri);
                }

                renderPrayerCards();
                startCountdownLoop();
            }
        })
        .catch(() => {
            // Keep default/cached times silently if offline
        });
}

function getNextPrayerInfo() {
    const now = new Date();
    const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

    for (const prayer of state.prayers) {
        const [h, m] = prayer.time.split(':').map(Number);
        const prayerSeconds = h * 3600 + m * 60;
        if (prayerSeconds > nowSeconds) {
            return { prayer, diffSeconds: prayerSeconds - nowSeconds };
        }
    }

    // All prayers passed today -> Fajr tomorrow
    const fajr = state.prayers[0];
    const [h, m] = fajr.time.split(':').map(Number);
    const tomorrowFajrSeconds = (24 * 3600) + (h * 3600 + m * 60);
    return { prayer: fajr, diffSeconds: tomorrowFajrSeconds - nowSeconds };
}

function renderPrayerCards(nextPrayerKey = null) {
    const grid = document.getElementById('prayerTimesGrid');
    if (!grid) return;

    const activeKey = nextPrayerKey || getNextPrayerInfo().prayer.key;

    grid.innerHTML = state.prayers.map(p => {
        const isNext = p.key === activeKey;
        return `
            <div class="glass-panel p-4 rounded-2xl border text-center flex flex-col items-center justify-center transition-all duration-300 ${isNext ? 'prayer-card-active scale-[1.03]' : 'border-gold-500/20 hover:border-gold-400/60'}">
                <div class="w-10 h-10 rounded-full flex items-center justify-center mb-2 ${isNext ? 'bg-gold-500 text-emerald-950 shadow-md' : 'bg-emerald-950/70 text-gold-400'}">
                    <i class="fa-solid ${p.icon} text-lg"></i>
                </div>
                <span class="text-xs font-bold ${isNext ? 'text-gold-300' : 'text-emerald-200'}">${p.name}</span>
                <span class="text-xl font-extrabold text-white font-mono mt-1">${formatTo12Hour(p.time)}</span>
                <span class="text-[11px] font-mono text-emerald-300/70">${p.time}</span>
                ${isNext ? '<span class="mt-2 text-[10px] bg-gold-500/20 text-gold-300 border border-gold-400/40 px-2 py-0.5 rounded-full font-bold">القادمة</span>' : ''}
            </div>
        `;
    }).join('');
}

function formatTo12Hour(time24) {
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const suffix = h >= 12 ? 'م' : 'ص';
    h = h % 12 || 12;
    return `${h}:${mStr} ${suffix}`;
}

function startCountdownLoop() {
    if (state.nextPrayerTimer) clearInterval(state.nextPrayerTimer);

    const tick = () => {
        const now = new Date();
        const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        // Check if an Azan prayer just arrived (guarded per-day/per-prayer so background tabs never miss it)
        if (state.autoAzanEnabled) {
            const matchedPrayer = state.prayers.find(p => p.hasAzan && p.time === currentHHMM);
            if (matchedPrayer) {
                const triggerId = `${todayStr}_${matchedPrayer.key}`;
                if (state.lastTriggeredPrayerKey !== triggerId) {
                    state.lastTriggeredPrayerKey = triggerId;
                    triggerAutomaticAzan(matchedPrayer);
                }
            }
        }

        const { prayer, diffSeconds } = getNextPrayerInfo();
        if (state.currentNextKey !== prayer.key) {
            state.currentNextKey = prayer.key;
            renderPrayerCards(prayer.key);
        }

        const nameEl = document.getElementById('nextPrayerName');
        const timeEl = document.getElementById('nextPrayerTimeLabel');
        const countdownEl = document.getElementById('countdownDisplay');

        if (nameEl) nameEl.textContent = prayer.name;
        if (timeEl) timeEl.textContent = `موعدها: ${formatTo12Hour(prayer.time)}`;

        const hrs = Math.floor(diffSeconds / 3600);
        const mins = Math.floor((diffSeconds % 3600) / 60);
        const secs = diffSeconds % 60;

        if (countdownEl) {
            countdownEl.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }
    };

    tick();
    state.nextPrayerTimer = setInterval(tick, 1000);
    if (!state.visibilityListenerAdded) {
        state.visibilityListenerAdded = true;
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') tick();
        });
    }
}

// ==========================================
// 3. محرك الأذان وزر قفل الأذان
// ==========================================
function initAzanSettingsUI() {
    const toggle = document.getElementById('autoAzanToggle');
    const voiceSelect = document.getElementById('azanVoiceSelect');
    const audioEl = document.getElementById('azanAudio');

    if (toggle) toggle.checked = state.autoAzanEnabled;
    if (voiceSelect) voiceSelect.value = state.azanVoice;
    if (audioEl && AZAN_SOURCES[state.azanVoice]) {
        audioEl.src = AZAN_SOURCES[state.azanVoice];
    }

    setupAudioUnlockListeners();
    updateAudioUnlockBadge();
}

function setupAudioUnlockListeners() {
    if (state.unlockListenerAdded) return;
    state.unlockListenerAdded = true;

    const unlockOnGesture = (event) => {
        if (state.audioUnlocked || state.isAzanPlaying) return;
        if (event?.target?.closest?.('[data-azan-play-btn]')) return;
        unlockAzanAudio(true);
    };

    document.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    document.addEventListener('keydown', unlockOnGesture, { passive: true });
}

function updateAudioUnlockBadge() {
    const btn = document.getElementById('audioUnlockBtn');
    if (!btn) return;
    if (state.audioUnlocked) {
        btn.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-300"></i> <span>صوت الأذان جاهز تلقائيًا</span>';
        btn.className = 'bg-emerald-900/70 border border-emerald-400/40 text-emerald-200 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition';
    } else {
        btn.innerHTML = '<i class="fa-solid fa-bell text-gold-300 animate-pulse"></i> <span>اضغط لتفعيل صوت الأذان التلقائي</span>';
        btn.className = 'bg-amber-900/80 hover:bg-amber-800 border border-gold-400/70 text-gold-200 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow';
    }
}

function unlockAzanAudio(silent = false) {
    unlockAudioContext();
    const audioEl = document.getElementById('azanAudio');
    if (!audioEl || state.isAzanPlaying) return;

    const primaryUrl = AZAN_SOURCES[state.azanVoice] || AZAN_FALLBACK_URL;
    if (audioEl.getAttribute('src') !== primaryUrl) {
        audioEl.setAttribute('src', primaryUrl);
    }

    // Prime the HTML5 Audio element during a user gesture so scheduled Azans are allowed
    audioEl.muted = true;
    audioEl.play().then(() => {
        if (!state.isAzanPlaying) {
            audioEl.pause();
            audioEl.currentTime = 0;
        }
        audioEl.muted = false;
        state.audioUnlocked = true;
        updateAudioUnlockBadge();
        if (!silent) {
            showToast('تم تفعيل صوت الأذان التلقائي في المتصفح بنجاح');
        }
    }).catch(() => {
        audioEl.muted = false;
    });
}

function toggleAutoAzan(checked) {
    state.autoAzanEnabled = checked;
    localStorage.setItem('auto_azan_enabled', String(checked));
    if (checked) {
        unlockAzanAudio(true);
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
        showToast('تم تفعيل تنبيه الأذان التلقائي');
    } else {
        showToast('تم إيقاف التشغيل التلقائي للأذان');
    }
}

function changeAzanVoice(voiceKey) {
    if (!AZAN_SOURCES[voiceKey]) return;
    state.azanVoice = voiceKey;
    localStorage.setItem('azan_voice', voiceKey);
    const audioEl = document.getElementById('azanAudio');
    if (audioEl) {
        const wasPlaying = state.isAzanPlaying;
        audioEl.src = AZAN_SOURCES[voiceKey];
        if (wasPlaying) playAzanSound('تجربة صوت الأذان');
    }
    showToast('تم تغيير صوت المؤذن');
}

function triggerAutomaticAzan(prayer) {
    playAzanSound(`حان الآن موعد أذان ${prayer.name}`);
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('مسلمين العالم - حان وقت الصلاة', {
            body: `حان الآن موعد أذان ${prayer.name} (${formatTo12Hour(prayer.time)})`
        });
    }
}

function playAzanSound(bannerTitle = 'الأذان يعمل الآن') {
    const audioEl = document.getElementById('azanAudio');
    const headerBanner = document.getElementById('azanPlayerContainer');
    const azanOverlay = document.getElementById('azanAlertBanner');
    const azanTitleEl = document.getElementById('azanAlertTitle');

    state.isAzanPlaying = true;
    if (headerBanner) headerBanner.classList.remove('hidden');
    if (azanOverlay) azanOverlay.classList.remove('hidden');
    if (azanTitleEl) azanTitleEl.textContent = bannerTitle;

    if (audioEl) {
        const primaryUrl = AZAN_SOURCES[state.azanVoice] || AZAN_FALLBACK_URL;
        if (audioEl.getAttribute('src') !== primaryUrl) {
            audioEl.setAttribute('src', primaryUrl);
            audioEl.load();
        }
        audioEl.muted = false;
        audioEl.volume = 1;
        audioEl.currentTime = 0;

        audioEl.onerror = () => {
            if (audioEl.getAttribute('src') !== AZAN_FALLBACK_URL) {
                audioEl.setAttribute('src', AZAN_FALLBACK_URL);
                audioEl.load();
                audioEl.play().catch(() => playFallbackChime());
            } else {
                playFallbackChime();
            }
        };

        audioEl.play().then(() => {
            state.audioUnlocked = true;
            updateAudioUnlockBadge();
        }).catch(err => {
            if (err?.name === 'NotAllowedError') {
                showToast('المتصفح منع التشغيل التلقائي — اضغط "تجربة الأذان" أو زر التفعيل للسماح بالصوت', 'error');
            } else {
                playFallbackChime();
                showToast('تعذر تحميل ملف الأذان، تم تشغيل تنبيه صوتي بديل', 'info');
            }
        });

        audioEl.onended = () => {
            stopAzanAudio(true);
        };
    }

    logAppEvent('azan_played', { voice: state.azanVoice });
}

function stopAzanAudio(silent = false) {
    const audioEl = document.getElementById('azanAudio');
    const headerBanner = document.getElementById('azanPlayerContainer');
    const azanOverlay = document.getElementById('azanAlertBanner');

    if (audioEl) {
        audioEl.pause();
        audioEl.currentTime = 0;
    }

    state.isAzanPlaying = false;
    if (headerBanner) headerBanner.classList.add('hidden');
    if (azanOverlay) azanOverlay.classList.add('hidden');

    if (!silent) {
        showToast('تم قفل وإيقاف صوت الأذان');
    }
}

function unlockAudioContext() {
    if (!state.audioContext) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) state.audioContext = new AudioCtx();
    }
    if (state.audioContext && state.audioContext.state === 'suspended') {
        state.audioContext.resume();
    }
}

function playSoftClickTone(freq = 660, duration = 0.045) {
    try {
        unlockAudioContext();
        if (!state.audioContext) return;
        const osc = state.audioContext.createOscillator();
        const gain = state.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, state.audioContext.currentTime);
        gain.gain.setValueAtTime(0.06, state.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, state.audioContext.currentTime + duration);
        osc.connect(gain);
        gain.connect(state.audioContext.destination);
        osc.start();
        osc.stop(state.audioContext.currentTime + duration);
    } catch (_) {
        // Ignore WebAudio errors
    }
}

function playFallbackChime() {
    playSoftClickTone(523.25, 0.25);
    setTimeout(() => playSoftClickTone(659.25, 0.3), 260);
    setTimeout(() => playSoftClickTone(783.99, 0.45), 540);
}

// ==========================================
// 4. المسبحة الإلكترونية (التسبيح اليدوي والتلقائي)
// ==========================================
function initSubhaUI() {
    updateSubhaDisplay();
    const targetSelect = document.getElementById('subhaTargetSelect');
    const soundCheck = document.getElementById('subhaSoundToggle');
    if (targetSelect) targetSelect.value = String(state.subhaTarget);
    if (soundCheck) soundCheck.checked = state.subhaSound;
}

function updateSubhaDisplay() {
    const sessionEl = document.getElementById('subhaCounter');
    const totalEl = document.getElementById('subhaTotalDisplay');
    const goalTextEl = document.getElementById('subhaGoalText');
    const progressCircle = document.getElementById('subhaProgressCircle');

    if (sessionEl) sessionEl.textContent = state.subhaSession;
    if (totalEl) totalEl.textContent = state.subhaTotal;

    const target = state.subhaTarget;
    if (goalTextEl) {
        goalTextEl.textContent = target > 0 ? `${state.subhaSession} / ${target}` : `${state.subhaSession} (مفتوح)`;
    }

    if (progressCircle) {
        const radius = 84;
        const circumference = 2 * Math.PI * radius;
        progressCircle.style.strokeDasharray = `${circumference}`;
        if (target > 0) {
            const ratio = Math.min((state.subhaSession % target === 0 && state.subhaSession > 0) ? 1 : (state.subhaSession % target) / target, 1);
            progressCircle.style.strokeDashoffset = `${circumference * (1 - ratio)}`;
        } else {
            progressCircle.style.strokeDashoffset = `${circumference * 0.25}`;
        }
    }
}

function incrementSubha() {
    state.subhaSession += 1;
    state.subhaTotal += 1;
    localStorage.setItem('subha_session', String(state.subhaSession));
    localStorage.setItem('subha_total', String(state.subhaTotal));

    updateSubhaDisplay();

    const btn = document.getElementById('subhaBtn');
    if (btn) {
        btn.classList.remove('subha-pulse');
        void btn.offsetWidth;
        btn.classList.add('subha-pulse');
    }

    if (state.subhaSound) {
        const isMilestone = state.subhaTarget > 0 && state.subhaSession % state.subhaTarget === 0;
        playSoftClickTone(isMilestone ? 880 : 620, isMilestone ? 0.14 : 0.04);
    }

    if (navigator.vibrate) {
        navigator.vibrate(35);
    }

    if (state.subhaTarget > 0 && state.subhaSession % state.subhaTarget === 0) {
        showToast(`ما شاء الله! أتممت ${state.subhaTarget} تسبيحة`);
        logAppEvent('tasbih_milestone', { target: state.subhaTarget });
    }
}

function toggleAutoTasbih() {
    const toggleBtn = document.getElementById('autoTasbihBtn');
    if (state.isAutoTasbihRunning) {
        clearInterval(state.autoTasbihInterval);
        state.autoTasbihInterval = null;
        state.isAutoTasbihRunning = false;
        if (toggleBtn) {
            toggleBtn.innerHTML = '<i class="fa-solid fa-play"></i> تسبيح متواصل تلقائي';
            toggleBtn.className = 'bg-emerald-800/80 hover:bg-emerald-700 text-gold-300 border border-gold-500/30 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition';
        }
        showToast('تم إيقاف التسبيح التلقائي');
    } else {
        state.isAutoTasbihRunning = true;
        incrementSubha();
        state.autoTasbihInterval = setInterval(incrementSubha, 1100);
        if (toggleBtn) {
            toggleBtn.innerHTML = '<i class="fa-solid fa-pause"></i> إيقاف التسبيح التلقائي';
            toggleBtn.className = 'bg-gold-500 hover:bg-gold-400 text-emerald-950 border border-gold-300 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-md animate-pulse';
        }
        showToast('بدأ التسبيح المتواصل تلقائيًا');
    }
}

function changeDhikr() {
    const select = document.getElementById('dhikrSelect');
    const customWrapper = document.getElementById('customDhikrWrapper');
    const activeLabel = document.getElementById('activeDhikrLabel');
    if (!select) return;

    if (select.value === '__custom__') {
        if (customWrapper) customWrapper.classList.remove('hidden');
        const customInput = document.getElementById('customDhikrInput');
        if (activeLabel && customInput) activeLabel.textContent = customInput.value.trim() || 'اذكر الله';
    } else {
        if (customWrapper) customWrapper.classList.add('hidden');
        if (activeLabel) activeLabel.textContent = select.value;
    }
}

function updateCustomDhikrLabel(val) {
    const activeLabel = document.getElementById('activeDhikrLabel');
    if (activeLabel) activeLabel.textContent = val.trim() || 'اذكر الله';
}

function changeSubhaTarget(val) {
    state.subhaTarget = parseInt(val, 10) || 0;
    localStorage.setItem('subha_target', String(state.subhaTarget));
    updateSubhaDisplay();
}

function toggleSubhaSound(checked) {
    state.subhaSound = checked;
    localStorage.setItem('subha_sound', String(checked));
}

function resetSubha(resetAll = false) {
    if (state.isAutoTasbihRunning) toggleAutoTasbih();
    state.subhaSession = 0;
    localStorage.setItem('subha_session', '0');
    if (resetAll) {
        state.subhaTotal = 0;
        localStorage.setItem('subha_total', '0');
    }
    updateSubhaDisplay();
    showToast(resetAll ? 'تم تصفير العداد الإجمالي والحالي' : 'تم إرجاع العداد الحالي للصفر');
}

// ==========================================
// 5. الأدعية والأذكار الشاملة
// ==========================================
function initAdhkarUI() {
    (window.ADHKAR_DATA || []).forEach(item => {
        state.adhkarRemaining[item.id] = item.count;
    });
    renderAdhkarCategories();
    renderAdhkarList();
}

function normalizeArabic(text) {
    return String(text || '')
        .replace(/[\u064B-\u065F\u0670]/g, '') // Remove tashkeel
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .trim()
        .toLowerCase();
}

function renderAdhkarCategories() {
    const container = document.getElementById('adhkarCategoriesBar');
    if (!container) return;

    container.innerHTML = (window.ADHKAR_CATEGORIES || []).map(cat => {
        const isActive = state.adhkarCategory === cat.id;
        return `
            <button onclick="selectAdhkarCategory('${cat.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shrink-0 ${isActive ? 'bg-gradient-to-r from-gold-500 to-gold-400 text-emerald-950 shadow-md' : 'bg-emerald-950/70 text-emerald-200 border border-gold-500/20 hover:bg-emerald-900'}">
                <i class="fa-solid ${cat.icon}"></i>
                <span>${cat.label}</span>
            </button>
        `;
    }).join('');
}

function selectAdhkarCategory(catId) {
    state.adhkarCategory = catId;
    renderAdhkarCategories();
    renderAdhkarList();
}

function searchAdhkar(query) {
    state.adhkarSearch = query;
    renderAdhkarList();
}

function renderAdhkarList() {
    const container = document.getElementById('adhkarContainer');
    const countBadge = document.getElementById('adhkarCountBadge');
    if (!container) return;

    const queryNorm = normalizeArabic(state.adhkarSearch);
    const allItems = window.ADHKAR_DATA || [];

    const filtered = allItems.filter(item => {
        const matchesCat =
            state.adhkarCategory === 'all' ||
            (state.adhkarCategory === 'favorites' && state.favorites.includes(item.id)) ||
            item.category === state.adhkarCategory;

        if (!matchesCat) return false;
        if (!queryNorm) return true;

        return (
            normalizeArabic(item.title).includes(queryNorm) ||
            normalizeArabic(item.text).includes(queryNorm) ||
            normalizeArabic(item.note).includes(queryNorm)
        );
    });

    if (countBadge) countBadge.textContent = `${filtered.length} ذكر ودعاء`;

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="col-span-full glass-panel rounded-2xl p-8 text-center text-emerald-200/80">
                <i class="fa-solid fa-book-open text-3xl text-gold-400 mb-3"></i>
                <p class="font-bold">لا توجد أذكار مطابقة لبحثك حاليًا</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(item => {
        const remaining = state.adhkarRemaining[item.id] ?? item.count;
        const isDone = remaining <= 0;
        const isFav = state.favorites.includes(item.id);
        const progressPercent = Math.round(((item.count - remaining) / item.count) * 100);

        return `
            <article class="glass-panel p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between space-y-4 ${isDone ? 'border-emerald-400/60 bg-emerald-900/50 opacity-85' : 'border-gold-500/25 hover:border-gold-400/60'}">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="text-sm font-extrabold text-gold-300">${item.title}</h3>
                        ${item.note ? `<p class="text-[11px] text-emerald-300/75 mt-0.5">${item.note}</p>` : ''}
                    </div>
                    <button onclick="toggleFavoriteDhikr('${item.id}')" title="إضافة للمفضلة" class="w-8 h-8 rounded-full flex items-center justify-center transition ${isFav ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-950/60 text-emerald-300/60 hover:text-rose-300'}">
                        <i class="fa-${isFav ? 'solid' : 'regular'} fa-heart"></i>
                    </button>
                </div>

                <p onclick="decrementDhikrCount('${item.id}')" class="quran-font text-xl md:text-2xl text-right text-amber-50 cursor-pointer select-none leading-loose">
                    ${item.text}
                </p>

                <div class="space-y-2.5 pt-2 border-t border-emerald-800/60">
                    <div class="w-full h-1.5 bg-emerald-950/80 rounded-full overflow-hidden">
                        <div class="h-full bg-gradient-to-r from-gold-500 to-emerald-400 transition-all duration-300" style="width: ${progressPercent}%"></div>
                    </div>

                    <div class="flex items-center justify-between gap-2 text-xs">
                        <button onclick="decrementDhikrCount('${item.id}')" class="px-4 py-1.5 rounded-xl font-bold flex items-center gap-2 transition ${isDone ? 'bg-emerald-600/80 text-white' : 'bg-gold-500 hover:bg-gold-400 text-emerald-950 shadow'}">
                            ${isDone ? '<i class="fa-solid fa-check"></i> تم بحمد الله' : `<i class="fa-solid fa-hand-pointer"></i> متبقي: ${remaining} / ${item.count}`}
                        </button>

                        <div class="flex items-center gap-2">
                            ${isDone ? `<button onclick="resetDhikrItem('${item.id}')" class="text-emerald-300 hover:text-gold-300 px-2 py-1 rounded-lg bg-emerald-950/60 transition" title="إعادة"><i class="fa-solid fa-rotate-left"></i></button>` : ''}
                            <button onclick="copyDhikrText('${item.id}')" class="text-emerald-200 hover:text-gold-300 px-2.5 py-1 rounded-lg bg-emerald-950/60 flex items-center gap-1 transition">
                                <i class="fa-regular fa-copy"></i> نسخ
                            </button>
                        </div>
                    </div>
                </div>
            </article>
        `;
    }).join('');
}

function decrementDhikrCount(id) {
    const current = state.adhkarRemaining[id] ?? 0;
    if (current > 0) {
        state.adhkarRemaining[id] = current - 1;
        if (state.subhaSound) playSoftClickTone(current === 1 ? 820 : 580, 0.04);
        if (navigator.vibrate) navigator.vibrate(25);
        renderAdhkarList();
    }
}

function resetDhikrItem(id) {
    const item = (window.ADHKAR_DATA || []).find(d => d.id === id);
    if (!item) return;
    state.adhkarRemaining[id] = item.count;
    renderAdhkarList();
}

function toggleFavoriteDhikr(id) {
    if (state.favorites.includes(id)) {
        state.favorites = state.favorites.filter(favId => favId !== id);
        showToast('تمت الإزالة من المفضلة');
    } else {
        state.favorites.push(id);
        showToast('تمت الإضافة إلى المفضلة');
    }
    localStorage.setItem('adhkar_favorites', JSON.stringify(state.favorites));
    renderAdhkarList();
}

function copyDhikrText(id) {
    const item = (window.ADHKAR_DATA || []).find(d => d.id === id);
    if (!item) return;
    navigator.clipboard?.writeText(item.text)
        .then(() => showToast('تم نسخ الذكر بنجاح'))
        .catch(() => showToast('تعذر النسخ التلقائي', 'error'));
}

// ==========================================
// 6. بوصلة القبلة الدقيقة (حساب كروي حقيقي)
// ==========================================
function toRad(deg) {
    return (deg * Math.PI) / 180;
}

function toDeg(rad) {
    return (rad * 180) / Math.PI;
}

function calculateQiblaBearing(lat, lng) {
    const phi1 = toRad(lat);
    const phi2 = toRad(KAABA_COORDS.lat);
    const deltaLambda = toRad(KAABA_COORDS.lng - lng);

    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) -
        Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

    const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
    return bearing;
}

function calculateDistanceToKaabaKm(lat, lng) {
    const R = 6371;
    const dLat = toRad(KAABA_COORDS.lat - lat);
    const dLng = toRad(KAABA_COORDS.lng - lng);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_COORDS.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function getArabicDirectionLabel(deg) {
    const dirs = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
    return dirs[Math.round(deg / 45) % 8];
}

function updateQiblaCalculations() {
    const { lat, lng } = state.coords;
    state.qiblaAngle = calculateQiblaBearing(lat, lng);
    const distanceKm = calculateDistanceToKaabaKm(lat, lng);

    const degTextEl = document.getElementById('qiblaDegreeText');
    const distEl = document.getElementById('qiblaDistanceText');
    const locEl = document.getElementById('qiblaLocationText');

    if (degTextEl) {
        const rounded = Math.round(state.qiblaAngle);
        degTextEl.textContent = `${rounded}° (${getArabicDirectionLabel(rounded)})`;
    }
    if (distEl) {
        distEl.textContent = `${distanceKm.toLocaleString('ar-EG')} كم تقريبًا إلى مكة المكرمة`;
    }
    if (locEl) {
        locEl.textContent = state.locationLabel;
    }

    renderCompassTransforms();
}

function renderCompassTransforms() {
    const compassRing = document.getElementById('compassRing');
    const needle = document.getElementById('qiblaNeedle');
    const alignedBadge = document.getElementById('qiblaAlignedBadge');

    if (compassRing) {
        compassRing.style.transform = `rotate(${-state.compassHeading}deg)`;
    }

    const relativeAngle = ((state.qiblaAngle - state.compassHeading) % 360 + 360) % 360;
    if (needle) {
        needle.style.transform = `rotate(${relativeAngle}deg)`;
    }

    if (alignedBadge) {
        const isAligned = relativeAngle <= 8 || relativeAngle >= 352;
        alignedBadge.classList.toggle('hidden', !isAligned);
    }
}

function initCompassListeners() {
    if ('ondeviceorientationabsolute' in window) {
        window.addEventListener('deviceorientationabsolute', handleDeviceOrientation);
    } else if (window.DeviceOrientationEvent) {
        window.addEventListener('deviceorientation', handleDeviceOrientation);
    }
}

function handleDeviceOrientation(event) {
    let heading = null;
    if (typeof event.webkitCompassHeading === 'number') {
        heading = event.webkitCompassHeading;
    } else if (typeof event.alpha === 'number') {
        heading = 360 - event.alpha;
    }

    if (heading !== null && !Number.isNaN(heading)) {
        state.compassHeading = (heading + 360) % 360;
        const slider = document.getElementById('manualCompassSlider');
        if (slider) slider.value = String(Math.round(state.compassHeading));
        renderCompassTransforms();
    }
}

function setManualHeading(deg) {
    state.compassHeading = parseFloat(deg) || 0;
    const label = document.getElementById('manualHeadingLabel');
    if (label) label.textContent = `${Math.round(state.compassHeading)}°`;
    renderCompassTransforms();
}

function requestCompassPermission() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission()
            .then(response => {
                if (response === 'granted') {
                    initCompassListeners();
                    showToast('تم تفعيل حساس البوصلة بنجاح');
                } else {
                    showToast('تم رفض إذن البوصلة، يمكنك استخدام التوجيه اليدوي', 'error');
                }
            })
            .catch(() => showToast('تعذر تفعيل الحساس على هذا الجهاز', 'error'));
    } else {
        initCompassListeners();
        showToast('حساس البوصلة مفعل — يمكنك أيضًا تجربة الشريط اليدوي على الكمبيوتر');
    }
}

// ==========================================
// 7. إشعارات خفيفة (Toast)
// ==========================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const colors = type === 'error'
        ? 'bg-red-900/95 border-red-400/60 text-red-100'
        : 'bg-emerald-900/95 border-gold-400/60 text-gold-100';

    const icon = type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check';

    const toast = document.createElement('div');
    toast.className = `toast-enter flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl text-xs font-bold ${colors}`;
    toast.innerHTML = `<i class="fa-solid ${icon} text-gold-400"></i><span>${message}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.25s ease';
        setTimeout(() => toast.remove(), 260);
    }, 3000);
}
