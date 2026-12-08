document.addEventListener('DOMContentLoaded', () => {
  const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzMNB7D2p_qCWhvTulP9GY274aSkJPxr-7l8YGkVFj3hPYlISysdNfAw0ndFYNNII4-gw/exec';
  const MAX_BEAN_PHOTOS = 3;

  // COUNTRY_LIST (below, after COUNTRY_FLAGS) drives the origin/purchase-country
  // autocomplete; COUNTRY_FLAGS drives flag lookups. Deriving one from the
  // other keeps them from silently drifting apart again.

  const COUNTRY_FLAGS = {
    // Coffee-growing origins first (most likely values for this app)
    'Ethiopia': '🇪🇹',
    'Colombia': '🇨🇴',
    'Brazil': '🇧🇷',
    'Kenya': '🇰🇪',
    'Panama': '🇵🇦',
    'Costa Rica': '🇨🇷',
    'Guatemala': '🇬🇹',
    'El Salvador': '🇸🇻',
    'Honduras': '🇭🇳',
    'Nicaragua': '🇳🇮',
    'Rwanda': '🇷🇼',
    'Burundi': '🇧🇮',
    'Uganda': '🇺🇬',
    'Tanzania': '🇹🇿',
    'Peru': '🇵🇪',
    'Bolivia': '🇧🇴',
    'Mexico': '🇲🇽',
    'Indonesia': '🇮🇩',
    'Yemen': '🇾🇪',
    'Ecuador': '🇪🇨',
    'Papua New Guinea': '🇵🇬',
    'India': '🇮🇳',
    'China': '🇨🇳',
    'Vietnam': '🇻🇳',
    'Thailand': '🇹🇭',
    'Laos': '🇱🇦',
    'Myanmar': '🇲🇲',
    'Dominican Republic': '🇩🇴',
    'Jamaica': '🇯🇲',
    'Haiti': '🇭🇹',
    'Japan': '🇯🇵',
    'Taiwan': '🇹🇼',
    'South Korea': '🇰🇷',
    'United States': '🇺🇸',
    'Philippines': '🇵🇭',
    'Malawi': '🇲🇼',
    'Zambia': '🇿🇲',
    'Zimbabwe': '🇿🇼',
    'DR Congo': '🇨🇩',
    'Cameroon': '🇨🇲',
    'Ivory Coast': '🇨🇮',
    'Ghana': '🇬🇭',
    'Sierra Leone': '🇸🇱',
    'Timor-Leste': '🇹🇱',
    'Nepal': '🇳🇵',
    'Sri Lanka': '🇱🇰',
    'Venezuela': '🇻🇪',
    'Paraguay': '🇵🇾',
    'Cuba': '🇨🇺',
    'Puerto Rico': '🇵🇷',

    // Purchase-country / roaster-market coverage (major world economies + APAC/SEA)
    'Singapore': '🇸🇬',
    'Malaysia': '🇲🇾',
    'Hong Kong': '🇭🇰',
    'Australia': '🇦🇺',
    'New Zealand': '🇳🇿',
    'United Kingdom': '🇬🇧',
    'Ireland': '🇮🇪',
    'France': '🇫🇷',
    'Germany': '🇩🇪',
    'Netherlands': '🇳🇱',
    'Belgium': '🇧🇪',
    'Switzerland': '🇨🇭',
    'Austria': '🇦🇹',
    'Italy': '🇮🇹',
    'Spain': '🇪🇸',
    'Portugal': '🇵🇹',
    'Denmark': '🇩🇰',
    'Sweden': '🇸🇪',
    'Norway': '🇳🇴',
    'Finland': '🇫🇮',
    'Iceland': '🇮🇸',
    'Poland': '🇵🇱',
    'Czech Republic': '🇨🇿',
    'Greece': '🇬🇷',
    'Turkey': '🇹🇷',
    'Israel': '🇮🇱',
    'United Arab Emirates': '🇦🇪',
    'Saudi Arabia': '🇸🇦',
    'Qatar': '🇶🇦',
    'South Africa': '🇿🇦',
    'Nigeria': '🇳🇬',
    'Egypt': '🇪🇬',
    'Morocco': '🇲🇦',
    'Canada': '🇨🇦',
    'Argentina': '🇦🇷',
    'Chile': '🇨🇱',
    'Uruguay': '🇺🇾',
    'Russia': '🇷🇺',
    'Ukraine': '🇺🇦'
  };

  const COUNTRY_LIST = Object.keys(COUNTRY_FLAGS);

  const state = {
    beans: [],
    filteredBeans: [],
    activeView: 'library',
    activeTag: '',
    openBeanId: null, // null = default (first bean open), '' = all collapsed
    animateBeanId: '',
    beansAnimating: false,
    filters: { country: new Set(), region: new Set(), roast: new Set(), process: new Set(), variety: new Set(), tag: new Set() },
    settings: {
      sheetUrl: '',
      scriptUrl: APPS_SCRIPT_URL,
      photoFolder: '',
      settingsLocked: true
    },
    selectedBeanId: '',
    modalMode: 'add',
    beanTags: [],
    uploadedPhotos: [], // up to MAX_BEAN_PHOTOS entries; see createEmptyPhotoEntry()
    currentRecipeData: null,
    currentRecipeStyle: 'hot',
    currentLogs: [],
    openLogIds: new Set(),
    brewLogDraftId: '',
    isResearchingBean: false,
    autofillPreference: 'log', // 'log' by default; switches to 'recipe' right after generating one
    beanSort: 'newest',
    tagsExpanded: false,
    recipeIsFreshProposal: false,
    brewIntent: 'hot',
    brewIntentTouched: false,
    wakeLock: null,
    wakeLockWanted: true,
    addStep: 1,
    researched: false,
    icedOverride: false,
    beansLoading: false,
    beansError: ''
  };

  const els = {
    viewTitle: document.getElementById('viewTitle'),
    appStatus: document.getElementById('appStatus'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    installAppBtn: document.getElementById('installAppBtn'),
    wakeLockToggle: document.getElementById('wakeLockToggle'),

    navButtons: Array.from(document.querySelectorAll('.nav-btn[data-view]')),
    panels: {
      library: document.getElementById('view-library'),
      helper: document.getElementById('view-helper'),
      settings: document.getElementById('view-settings')
    },

    beanSearchInput: document.getElementById('beanSearchInput'),
    tagFilterBar: document.getElementById('tagFilterBar'),
    beanList: document.getElementById('beanList'),

    helperBeanSelect: document.getElementById('helperBeanSelect'),
    helperBeanSummary: document.getElementById('helperBeanSummary'),
    generateRecipeBtn: document.getElementById('generateRecipeBtn'),
    recipeStatus: document.getElementById('recipeStatus'),
    recipeStyleToggle: document.getElementById('recipeStyleToggle'),
    helperOutput: document.getElementById('helperOutput'),
    recipeEngineStatus: document.getElementById('recipeEngineStatus'),
    lockToggleBtn: document.getElementById('lockToggleBtn'),
    lockStatusText: document.getElementById('lockStatusText'),
    brewIntentToggle: document.getElementById('brewIntentToggle'),
    generationNotice: document.getElementById('generationNotice'),
    recipeCardBody: document.getElementById('recipeCardBody'),
    recipeGeneratingOverlay: document.getElementById('recipeGeneratingOverlay'),
    recipeGeneratingText: document.getElementById('recipeGeneratingText'),
    beanSortSelect: document.getElementById('beanSortSelect'),
    forceRegenerateBtn: document.getElementById('forceRegenerateBtn'),

    brewLogList: document.getElementById('brewLogList'),
    brewLogForm: document.getElementById('brewLogForm'),
    brewLogFormTitle: document.getElementById('brewLogFormTitle'),
    brewLogId: document.getElementById('brewLogId'),
    brewDate: document.getElementById('brewDate'),
    brewStyle: document.getElementById('brewStyle'),
    brewGrind: document.getElementById('brewGrind'),
    brewDose: document.getElementById('brewDose'),
    brewWater: document.getElementById('brewWater'),
    brewTemp: document.getElementById('brewTemp'),
    brewNotes: document.getElementById('brewNotes'),
    saveBrewLogBtn: document.getElementById('saveBrewLogBtn'),
    resetBrewLogBtn: document.getElementById('resetBrewLogBtn'),
    cancelBrewLogEditBtn: document.getElementById('cancelBrewLogEditBtn'),
    brewLogStatus: document.getElementById('brewLogStatus'),

    settingsForm: document.getElementById('settings-form'),
    sheetUrl: document.getElementById('sheetUrl'),
    scriptUrl: document.getElementById('scriptUrl'),
    photoFolder: document.getElementById('photoFolder'),
    photoFolderHint: document.getElementById('photoFolderHint'),
    settingsLocked: document.getElementById('settingsLocked'),

    openAddBeanBtn: document.getElementById('openAddBeanBtn'),
    addBeanModal: document.getElementById('addBeanModal'),
    closeAddBeanBtn: document.getElementById('closeAddBeanBtn'),
    addBeanSubtitle: document.getElementById('addBeanSubtitle'),
    addBeanForm: document.getElementById('addBeanForm'),
    pickPhotoBtn: document.getElementById('pickPhotoBtn'),
    researchBeanBtn: document.getElementById('researchBeanBtn'),
    researchStatus: document.getElementById('researchStatus'),
    researchSourceNote: document.getElementById('researchSourceNote'),

    beanId: document.getElementById('beanId'),

    beanAvatar: document.getElementById('beanAvatar'),
    beanPhotoFile: document.getElementById('beanPhotoFile'),
    beanPhotoCameraFile: document.getElementById('beanPhotoCameraFile'),
    beanPhotoMeta: document.getElementById('beanPhotoMeta'),
    ocrStatusLine: document.getElementById('ocrStatusLine'),
    beanPhotoText: document.getElementById('beanPhotoText'),

    beanName: document.getElementById('beanName'),
    beanRoaster: document.getElementById('beanRoaster'),
    beanOriginCountry: document.getElementById('beanOriginCountry'),
    beanOriginRegion: document.getElementById('beanOriginRegion'),
    beanPurchaseCountry: document.getElementById('beanPurchaseCountry'),
    beanVariety: document.getElementById('beanVariety'),
    beanProducer: document.getElementById('beanProducer'),
    beanFarm: document.getElementById('beanFarm'),
    beanAltitude: document.getElementById('beanAltitude'),
    beanProcess: document.getElementById('beanProcess'),
    beanRoast: document.getElementById('beanRoast'),
    beanNotes: document.getElementById('beanNotes'),
    beanTagInput: document.getElementById('beanTagInput'),
    beanTagsPreview: document.getElementById('beanTagsPreview'),

    countryOptions: document.getElementById('countryOptions'),

    topProgress: document.getElementById('topProgress'),
    coldStart: document.getElementById('coldStart'),
    beanCount: document.getElementById('beanCount'),
    sortToggleBtn: document.getElementById('sortToggleBtn'),
    sortPop: document.getElementById('sortPop'),
    tagsToggleBtn: document.getElementById('tagsToggleBtn'),

    icedNote: document.getElementById('icedNote'),
    icedNoteText: document.getElementById('icedNoteText'),
    icedTryBtn: document.getElementById('icedTryBtn'),
    startBrewBtn: document.getElementById('startBrewBtn'),
    brewTime: document.getElementById('brewTime'),
    brewFormCard: document.getElementById('brewFormCard'),
    stepper: document.getElementById('stepper'),

    prefBrewMode: document.getElementById('prefBrewMode'),
    prefAnim: document.getElementById('prefAnim'),
    prefVibe: document.getElementById('prefVibe'),
    prefSound: document.getElementById('prefSound'),
    tryVibeBtn: document.getElementById('tryVibeBtn'),
    trySoundBtn: document.getElementById('trySoundBtn'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),

    addBeanTitle: document.getElementById('addBeanTitle'),
    addSteps: document.getElementById('addSteps'),
    snapSection: document.getElementById('snapSection'),
    skipResearchBtn: document.getElementById('skipResearchBtn'),
    researchPanel: document.getElementById('researchPanel'),
    researchBar: document.getElementById('researchBar'),
    researchChecklist: document.getElementById('researchChecklist'),
    reviewSection: document.getElementById('reviewSection'),
    reviewSummary: document.getElementById('reviewSummary'),
    moreDetails: document.getElementById('moreDetails'),
    addSaveBar: document.getElementById('addSaveBar'),
    saveBeanBtn: document.getElementById('saveBeanBtn'),

    brewMode: document.getElementById('brewMode'),
    bmClose: document.getElementById('bmClose'),
    bmTitle: document.getElementById('bmTitle'),
    bmDots: document.getElementById('bmDots'),
    bmStage: document.getElementById('bmStage'),
    bmPhase: document.getElementById('bmPhase'),
    bmClock: document.getElementById('bmClock'),
    bmTarget: document.getElementById('bmTarget'),
    bmBarWrap: document.getElementById('bmBarWrap'),
    bmBar: document.getElementById('bmBar'),
    bmSub: document.getElementById('bmSub'),
    bmNext: document.getElementById('bmNext'),
    bmSheet: document.getElementById('bmSheet'),
    bmPrimary: document.getElementById('bmPrimary'),
    bmSecondary: document.getElementById('bmSecondary')
  };

  let statusToastTimer = null;

  // ============================================================
  // Device preferences (stored per device, not in the sheet)
  // ============================================================
  const PREFS_STORAGE_KEY = 'beanLedgerPrefs';
  const prefs = { brewMode: true, animations: 'full', vibration: true, sound: false };

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function loadPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) || '{}');
      if (typeof raw.brewMode === 'boolean') prefs.brewMode = raw.brewMode;
      if (raw.animations === 'simple' || raw.animations === 'full') prefs.animations = raw.animations;
      if (typeof raw.vibration === 'boolean') prefs.vibration = raw.vibration;
      if (typeof raw.sound === 'boolean') prefs.sound = raw.sound;
    } catch (error) {
      // Storage unavailable or corrupt: keep defaults.
    }
    applyPrefs();
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch (error) {
      // Private mode etc.: prefs just won't persist.
    }
  }

  function applyPrefs() {
    document.documentElement.dataset.anim = (prefs.animations === 'simple' || reducedMotion()) ? 'simple' : 'full';
    if (els.prefBrewMode) els.prefBrewMode.checked = prefs.brewMode;
    if (els.prefVibe) els.prefVibe.checked = prefs.vibration;
    if (els.prefSound) els.prefSound.checked = prefs.sound;
    if (els.prefAnim) {
      Array.from(els.prefAnim.querySelectorAll('[data-anim]')).forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.anim === prefs.animations);
      });
    }
  }

  function vibrate(pattern, force) {
    if (!force && !prefs.vibration) return false;
    try {
      if (navigator.vibrate) return !!navigator.vibrate(pattern);
    } catch (error) {
      // Ignore: not supported.
    }
    return false;
  }

  let audioCtx = null;
  function beep(freq, ms, force) {
    if (!force && !prefs.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + ms / 1000);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + ms / 1000 + 0.05);
    } catch (error) {
      // Audio is a nicety; never break the brew over it.
    }
  }

  const CUES = {
    start: { vibe: [80], beep: [660, 120] },
    pour: { vibe: [140], beep: [880, 160] },
    rest: { vibe: [50], beep: [520, 100] },
    drawdown: { vibe: [90, 60, 90], beep: [740, 200] },
    shaker: { vibe: [90, 60, 90], beep: [740, 200] },
    done: { vibe: [220, 90, 220], beep: [988, 320] },
    saved: { vibe: [40, 40, 80], beep: [784, 140] }
  };

  function cue(kind) {
    const c = CUES[kind];
    if (!c) return;
    vibrate(c.vibe);
    beep(c.beep[0], c.beep[1]);
  }

  // ============================================================
  // Top progress bar, cold-start note, humane errors
  // ============================================================
  let inflight = 0;
  let progressValue = 0;
  let progressTimer = null;

  function paintProgress() {
    if (!els.topProgress) return;
    const bar = els.topProgress.firstElementChild;
    if (bar) bar.style.width = `${Math.round(progressValue * 100)}%`;
  }

  function progressStart() {
    inflight += 1;
    if (inflight > 1 || !els.topProgress) return;
    progressValue = 0.08;
    paintProgress();
    els.topProgress.classList.add('is-on');
    progressTimer = setInterval(() => {
      progressValue += (0.9 - progressValue) * 0.08;
      paintProgress();
    }, 400);
  }

  function progressDone() {
    inflight = Math.max(0, inflight - 1);
    if (inflight > 0 || !els.topProgress) return;
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = null;
    progressValue = 1;
    paintProgress();
    setTimeout(() => {
      if (inflight > 0 || !els.topProgress) return;
      els.topProgress.classList.remove('is-on');
      progressValue = 0;
      paintProgress();
    }, 350);
  }

  function humanizeError(message) {
    const text = String(message || '').trim();
    if (!text) return 'Something went wrong. Try again.';
    if (/failed to fetch|networkerror|load failed|network request failed/i.test(text)) {
      return "Can't reach the server. Check your connection and try again.";
    }
    if (/invalid json/i.test(text)) {
      return 'The server sent something unexpected. Give it a moment and try again.';
    }
    return text;
  }

  // ============================================================
  // Button "saved" flash and win animations
  // ============================================================
  function flashSaved(btn, label) {
    if (!btn || btn.dataset.flashing) return;
    const original = btn.textContent;
    btn.dataset.flashing = '1';
    btn.textContent = `✓ ${label || 'Saved'}`;
    btn.classList.add('is-saved');
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove('is-saved');
      delete btn.dataset.flashing;
    }, 1400);
  }

  function winSvg(kind) {
    const base = 'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
    if (kind === 'kettle') {
      return `<svg ${base}><defs><clipPath id="wkClip"><path d="M11 22h18.4l-1.6 14.8a4 4 0 0 1-4 3.6H16.6a4 4 0 0 1-4-3.6L11 22z"/></clipPath></defs>
        <g clip-path="url(#wkClip)"><rect class="w-fill" x="10" y="22" width="22" height="20" fill="currentColor" stroke="none" opacity="0.35"/></g>
        <path d="M11 22h18.4l-1.6 14.8a4 4 0 0 1-4 3.6H16.6a4 4 0 0 1-4-3.6L11 22z"/><path d="M15.2 22c0-2.6 2-4.6 4.8-4.6s4.8 2 4.8 4.6"/><path d="M28.8 30.4c4.8-.2 7.8-3 7.8-7.6 0-2.8-.8-5.2-2.4-7.4l4-3"/><path d="M11.8 24.8c-3.8-.6-5.8 2-5.4 4.8.4 2.6 2.6 4 5.8 3.8"/></svg>`;
    }
    if (kind === 'bean') {
      return `<svg ${base}><g class="w-bean"><g transform="rotate(-28 24 24)"><ellipse cx="24" cy="24" rx="13" ry="18"/><path d="M19.6 11.6c4.8 4 4.8 20.8 0 24.8"/></g></g></svg>`;
    }
    return `<svg ${base}><circle class="w-ring" cx="24" cy="24" r="20"/><path class="w-draw" d="M14 25l7 7 14-15"/></svg>`;
  }

  function playWin(kind, label) {
    cue('saved');
    const full = document.documentElement.dataset.anim === 'full';
    const el = document.createElement('div');
    el.className = 'win';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="win__card">${winSvg(full ? kind : 'check')}<strong>${escapeHtml(label || 'Done')}</strong></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), full ? 1700 : 1100);
  }


  function setStatus(message, tone = 'info') {
    if (!els.appStatus) return;
    els.appStatus.textContent = tone === 'error' ? humanizeError(message) : (message || '');
    els.appStatus.dataset.status = tone;

    // On mobile the status is a floating toast; show it, then auto-hide.
    // On desktop the visibility class has no effect (pill is always shown).
    els.appStatus.classList.add('app-status--visible');
    if (statusToastTimer) clearTimeout(statusToastTimer);
    const hideDelay = tone === 'error' || tone === 'warn' ? 6000 : 3500;
    statusToastTimer = setTimeout(() => {
      if (els.appStatus) els.appStatus.classList.remove('app-status--visible');
    }, hideDelay);
  }

  function setRecipeEngineStatus(message, tone = 'info') {
    if (!els.recipeEngineStatus) return;
    els.recipeEngineStatus.textContent = message || '';
    els.recipeEngineStatus.dataset.status = tone || 'info';
  }

  function setBrewLogStatus(message, tone = 'info') {
    if (!els.brewLogStatus) return;
    els.brewLogStatus.textContent = message || '';
    els.brewLogStatus.dataset.status = tone || 'info';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replaceument.getElementById('skipResearchBtn'),
    researchPanel: document.getElementById('researchPanel'),
    researchBar: document.getElementById('researchBar'),
    researchChecklist: document.getElementById('researchChecklist'),
    reviewSection: document.getElementById('reviewSection'),
    reviewSummary: document.getElementById('reviewSummary'),
    moreDetails: document.getElementById('moreDetails'),
    addSaveBar: document.getElementById('addSaveBar'),
    saveBeanBtn: document.getElementById('saveBeanBtn'),

    brewMode: document.getElementById('brewMode'),
    bmClose: document.getElementById('bmClose'),
    bmTitle: document.getElementById('bmTitle'),
    bmDots: document.getElementById('bmDots'),
    bmStage: document.getElementById('bmStage'),
    bmPhase: document.getElementById('bmPhase'),
    bmClock: document.getElementById('bmClock'),
    bmTarget: document.getElementById('bmTarget'),
    bmBarWrap: document.getElementById('bmBarWrap'),
    bmBar: document.getElementById('bmBar'),
    bmSub: document.getElementById('bmSub'),
    bmNext: document.getElementById('bmNext'),
    bmSheet: document.getElementById('bmSheet'),
    bmPrimary: document.getElementById('bmPrimary'),
    bmSecondary: document.getElementById('bmSecondary')
  };

  let statusToastTimer = null;

  // ============================================================
  // Device preferences (stored per device, not in the sheet)
  // ============================================================
  const PREFS_STORAGE_KEY = 'beanLedgerPrefs';
  const prefs = { brewMode: true, animations: 'full', vibration: true, sound: false };

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function loadPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) || '{}');
      if (typeof raw.brewMode === 'boolean') prefs.brewMode = raw.brewMode;
      if (raw.animations === 'simple' || raw.animations === 'full') prefs.animations = raw.animations;
      if (typeof raw.vibration === 'boolean') prefs.vibration = raw.vibration;
      if (typeof raw.sound === 'boolean') prefs.sound = raw.sound;
    } catch (error) {
      // Storage unavailable or corrupt: keep defaults.
    }
    applyPrefs();
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch (error) {
      // Private mode etc.: prefs just won't persist.
    }
  }

  function applyPrefs() {
    document.documentElement.dataset.anim = (prefs.animations === 'simple' || reducedMotion()) ? 'simple' : 'full';
    if (els.prefBrewMode) els.prefBrewMode.checked = prefs.brewMode;
    if (els.prefVibe) els.prefVibe.checked = prefs.vibration;
    if (els.prefSound) els.prefSound.checked = prefs.sound;
    if (els.prefAnim) {
      Array.from(els.prefAnim.querySelectorAll('[data-anim]')).forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.anim === prefs.animations);
      });
    }
  }

  function vibrate(pattern, force) {
    if (!force && !prefs.vibration) return false;
    try {
      if (navigator.vibrate) return !!navigator.vibrate(pattern);
    } catch (error) {
      // Ignore: not supported.
    }
    return false;
  }

  let audioCtx = null;
  function beep(freq, ms, force) {
    if (!force && !prefs.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + ms / 1000);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + ms / 1000 + 0.05);
    } catch (error) {
      // Audio is a nicety; never break the brew over it.
    }
  }

  const CUES = {
    start: { vibe: [80], beep: [660, 120] },
    pour: { vibe: [140], beep: [880, 160] },
    rest: { vibe: [50], beep: [520, 100] },
    drawdown: { vibe: [90, 60, 90], beep: [740, 200] },
    shaker: { vibe: [90, 60, 90], beep: [740, 200] },
    done: { vibe: [220, 90, 220], beep: [988, 320] },
    saved: { vibe: [40, 40, 80], beep: [784, 140] }
  };

  function cue(kind) {
    const c = CUES[kind];
    if (!c) return;
    vibrate(c.vibe);
    beep(c.beep[0], c.beep[1]);
  }

  // ============================================================
  // Top progress bar, cold-start note, humane errors
  // ============================================================
  let inflight = 0;
  let progressValue = 0;
  let progressTimer = null;

  function paintProgress() {
    if (!els.topProgress) return;
    const bar = els.topProgress.firstElementChild;
    if (bar) bar.style.width = `${Math.round(progressValue * 100)}%`;
  }

  function progressStart() {
    inflight += 1;
    if (inflight > 1 || !els.topProgress) return;
    progressValue = 0.08;
    paintProgress();
    els.topProgress.classList.add('is-on');
    progressTimer = setInterval(() => {
      progressValue += (0.9 - progressValue) * 0.08;
      paintProgress();
    }, 400);
  }

  function progressDone() {
    inflight = Math.max(0, inflight - 1);
    if (inflight > 0 || !els.topProgress) return;
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = null;
    progressValue = 1;
    paintProgress();
    setTimeout(() => {
      if (inflight > 0 || !els.topProgress) return;
      els.topProgress.classList.remove('is-on');
      progressValue = 0;
      paintProgress();
    }, 350);
  }

  function humanizeError(message) {
    const text = String(message || '').trim();
    if (!text) return 'Something went wrong. Try again.';
    if (/failed to fetch|networkerror|load failed|network request failed/i.test(text)) {
      return "Can't reach the server. Check your connection and try again.";
    }
    if (/invalid json/i.test(text)) {
      return 'The server sent something unexpected. Give it a moment and try again.';
    }
    return text;
  }

  // ============================================================
  // Button "saved" flash and win animations
  // ============================================================
  function flashSaved(btn, label) {
    if (!btn || btn.dataset.flashing) return;
    const original = btn.textContent;
    btn.dataset.flashing = '1';
    btn.textContent = `✓ ${label || 'Saved'}`;
    btn.classList.add('is-saved');
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove('is-saved');
      delete btn.dataset.flashing;
    }, 1400);
  }

  function winSvg(kind) {
    const base = 'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
    if (kind === 'kettle') {
      return `<svg ${base}><defs><clipPath id="wkClip"><path d="M11 22h18.4l-1.6 14.8a4 4 0 0 1-4 3.6H16.6a4 4 0 0 1-4-3.6L11 22z"/></clipPath></defs>
        <g clip-path="url(#wkClip)"><rect class="w-fill" x="10" y="22" width="22" height="20" fill="currentColor" stroke="none" opacity="0.35"/></g>
        <path d="M11 22h18.4l-1.6 14.8a4 4 0 0 1-4 3.6H16.6a4 4 0 0 1-4-3.6L11 22z"/><path d="M15.2 22c0-2.6 2-4.6 4.8-4.6s4.8 2 4.8 4.6"/><path d="M28.8 30.4c4.8-.2 7.8-3 7.8-7.6 0-2.8-.8-5.2-2.4-7.4l4-3"/><path d="M11.8 24.8c-3.8-.6-5.8 2-5.4 4.8.4 2.6 2.6 4 5.8 3.8"/></svg>`;
    }
    if (kind === 'bean') {
      return `<svg ${base}><g class="w-bean"><g transform="rotate(-28 24 24)"><ellipse cx="24" cy="24" rx="13" ry="18"/><path d="M19.6 11.6c4.8 4 4.8 20.8 0 24.8"/></g></g></svg>`;
    }
    return `<svg ${base}><circle class="w-ring" cx="24" cy="24" r="20"/><path class="w-draw" d="M14 25l7 7 14-15"/></svg>`;
  }

  function playWin(kind, label) {
    cue('saved');
    const full = document.documentElement.dataset.anim === 'full';
    const el = document.createElement('div');
    el.className = 'win';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="win__card">${winSvg(full ? kind : 'check')}<strong>${escapeHtml(label || 'Done')}</strong></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), full ? 1700 : 1100);
  }


  function setStatus(message, tone = 'info') {
    if (!els.appStatus) return;
    els.appStatus.textContent = tone === 'error' ? humanizeError(message) : (message || '');
    els.appStatus.dataset.status = tone;

    // On mobile the status is a floating toast; show it, then auto-hide.
    // On desktop the visibility class has no effect (pill is always shown).
    els.appStatus.classList.add('app-status--visible');
    if (statusToastTimer) clearTimeout(statusToastTimer);
    const hideDelay = tone === 'error' || tone === 'warn' ? 6000 : 3500;
    statusToastTimer = setTimeout(() => {
      if (els.appStatus) els.appStatus.classList.remove('app-status--visible');
    }, hideDelay);
  }

  function setRecipeEngineStatus(message, tone = 'info') {
    if (!els.recipeEngineStatus) return;
    els.recipeEngineStatus.textContent = message || '';
    els.recipeEngineStatus.dataset.status = tone || 'info';
  }

  function setBrewLogStatus(message, tone = 'info') {
    if (!els.brewLogStatus) return;
    els.brewLogStatus.textContent = message || '';
    els.brewLogStatus.dataset.status = tone || 'info';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeTags(value) {
    if (Array.isArray(value)) {
      return value.map((item) => String(item || '').trim()).filter(Boolean);
    }
    return String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function uniqueStrings(items) {
    const seen = new Set();
    return items.filter((item) => {
      const key = String(item || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  const COUNTRY_FLAGS_LOWER = Object.keys(COUNTRY_FLAGS).reduce((acc, name) => {
    acc[name.toLowerCase()] = COUNTRY_FLAGS[name];
    return acc;
  }, {});

  function countryFlag(country) {
    const key = String(country || '').trim();
    // Unknown or missing origin gets the white flag rather than nothing.
    if (!key) return '🏳️';
    return COUNTRY_FLAGS[key] || COUNTRY_FLAGS_LOWER[key.toLowerCase()] || '🏳️';
  }

  function resolveScriptUrl() {
    return String((state.settings && state.settings.scriptUrl) || APPS_SCRIPT_URL).trim();
  }

  function extractFolderId(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const match = raw.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) return match[1];
    return raw;
  }

  function normalizeRecipeStyleKey(style) {
    return style === 'icedhalfshaken' ? 'iced_half_shaken' : style;
  }

  // Mirrors the backend calibration so locked recipes rendered client-side
  // (and any recipe saved before calibration existed) show the right dial number.
  // On this Perfetto: espresso ~4.0–5.0, V60 filter 5.5–7.5; generic advice
  // that puts espresso near 2.0 reads ~2.5 numbers too low.
  const GRIND_FILTER_MIN = 5.0;
  const GRIND_FILTER_MAX = 7.5;
  const GRIND_LEGACY_OFFSET = 2.5;

  function calibrateGrindInfo(grindText) {
    const match = String(grindText || '').match(/(\d+(?:\.\d+)?)/);
    if (!match) return { text: grindText || '', rawToken: '', finalToken: '' };

    let value = Number(match[1]);
    if (value < GRIND_FILTER_MIN) {
      value += GRIND_LEGACY_OFFSET;
    }
    value = Math.max(GRIND_FILTER_MIN, Math.min(GRIND_FILTER_MAX, value));
    // Stepless dial: keep 0.1 precision so the field matches the AI's prose.
    value = Math.round(value * 10) / 10;

    return {
      text: `${value.toFixed(1)} on Eureka Mignon Perfetto`,
      rawToken: match[1],
      finalToken: value.toFixed(1)
    };
  }

  function calibrateGrindText(grindText) {
    return calibrateGrindInfo(grindText).text;
  }

  // If calibration changed the grind number, rewrite mentions of the old
  // number in prose (why / expected notes) so they stay consistent.
  function syncGrindMentions(text, rawToken, finalToken) {
    if (!text || !rawToken || !finalToken) return text || '';
    if (Number(rawToken) === Number(finalToken)) return text;

    const escaped = rawToken.replace('.', '\\.');
    const pattern = new RegExp(`(^|[^0-9.])${escaped}(?![0-9.])`, 'g');
    return String(text).replace(pattern, (matched, prefix) => `${prefix}${finalToken}`);
  }

  function normalizeRecipeDataShape(data) {
    if (!data || typeof data !== 'object') return data;

    const normalized = {
      ...data,
      defaultStyle: normalizeRecipeStyleKey(data.defaultStyle || 'hot'),
      availableStyles: Array.isArray(data.availableStyles)
        ? data.availableStyles.map(normalizeRecipeStyleKey)
        : ['hot'],
      recipes: {}
    };

    const incomingRecipes = data.recipes || {};
    Object.keys(incomingRecipes).forEach((key) => {
      const normalizedKey = normalizeRecipeStyleKey(key);
      const recipe = incomingRecipes[key] || {};
      const grindInfo = calibrateGrindInfo(recipe.grind);
      normalized.recipes[normalizedKey] = {
        ...recipe,
        grind: grindInfo.text,
        why: syncGrindMentions(recipe.why, grindInfo.rawToken, grindInfo.finalToken),
        expected_notes: syncGrindMentions(recipe.expected_notes, grindInfo.rawToken, grindInfo.finalToken),
        pours: normalizePours(recipe.pours)
      };
    });

    return normalized;
  }

  function normalizePours(pours) {
    if (!Array.isArray(pours)) return [];

    return pours.map((pour) => {
      if (typeof pour === 'string') {
        return {
          start: '',
          end: '',
          water_g: '',
          text: pour
        };
      }

      if (!pour || typeof pour !== 'object') {
        return {
          start: '',
          end: '',
          water_g: '',
          text: ''
        };
      }

      return {
        start: String(pour.start || pour.start_time || '').trim(),
        end: String(pour.end || pour.end_time || '').trim(),
        water_g: String(pour.water_g != null ? pour.water_g : (pour.water || '')).trim(),
        text: String(pour.text || '').trim()
      };
    });
  }

  // Show only the date (e.g. "Jul 24, 2026") no matter what shape the sheet
  // sent back — full metadata stays untouched in the backend.
  function formatLogDate(value) {
    const raw = String(value || '').trim();
    if (!raw) return 'Unknown date';
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  // Brew time is stored as whole seconds (so Sheets never turns it into a
  // time-of-day) and shown/typed as m:ss.
  function parseClock(value) {
    const raw = String(value == null ? '' : value).trim();
    if (!raw) return null;
    const m = raw.match(/^(\d+):(\d{1,2})$/);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    if (/^\d+(\.\d+)?$/.test(raw)) return Math.round(Number(raw));
    return null;
  }

  function formatClock(totalSeconds) {
    const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }

  function displayBrewTime(raw) {
    const text = String(raw == null ? '' : raw).trim();
    if (!text) return '';
    return /^\d+(\.\d+)?$/.test(text) ? formatClock(Number(text)) : text;
  }

  function brewStyleBadgeHtml(style) {
    const key = String(style || '').toLowerCase();
    if (key.indexOf('iced') !== -1) {
      return '<span class="log-style log-style--iced">🧊 Iced</span>';
    }
    if (key.indexOf('hot') !== -1) {
      return '<span class="log-style log-style--hot">🔥 Hot</span>';
    }
    return '';
  }

  // Single entry point for the brew-style value: keeps the hidden input and
  // the tap pills in sync no matter who sets it (user tap, autofill, edit).
  function setBrewStyleValue(value) {
    const normalized = String(value || '').toLowerCase().indexOf('iced') !== -1 ? 'iced' : 'hot';
    if (els.brewStyle) els.brewStyle.value = normalized;
    Array.from(document.querySelectorAll('[data-brew-style]')).forEach((btn) => {
      btn.classList.toggle('active', (btn.dataset.brewStyle || '') === normalized);
    });
  }

  function renderPoursHtml(pours, waterTargetG, targetTime) {
    const normalized = normalizePours(pours).filter((pour) => {
      return pour.text || pour.start || pour.end || pour.water_g;
    });

    if (!normalized.length) return '';

    const structured = normalized.filter((p) => !(p.text && !p.start && !p.end && !p.water_g));
    const amounts = structured.map((p) => Number(p.water_g) || 0);
    const target = Number(waterTargetG) || 0;

    // The AI is asked for per-pour amounts, but sometimes returns cumulative
    // scale readings anyway. Detect that case so we never double-accumulate:
    // non-decreasing values whose last entry already hits the target while
    // their sum overshoots it are cumulative readings, not additions.
    const sum = amounts.reduce((acc, value) => acc + value, 0);
    const nonDecreasing = amounts.every((value, i) => i === 0 || value >= amounts[i - 1]);
    const alreadyCumulative = target > 0
      && amounts.length > 1
      && nonDecreasing
      && Math.abs(amounts[amounts.length - 1] - target) <= 2
      && sum > target * 1.2;

    let cumulative = 0;

    // Convert structured pours into per-pour additions (undoing cumulative
    // input when detected), then condense to at most 3 pours — bloom, first,
    // second — by merging any extra tail pours into the last one. Merging
    // additions preserves the total water exactly.
    let entries = [];
    normalized.forEach((pour) => {
      if (pour.text && !pour.start && !pour.end && !pour.water_g) {
        entries.push({ text: pour.text });
        return;
      }

      const amount = Number(pour.water_g) || 0;
      let addition;
      if (alreadyCumulative) {
        addition = amount - cumulative;
        cumulative = amount;
      } else {
        addition = amount;
        cumulative += amount;
      }
      entries.push({ start: pour.start || '', end: pour.end || '', addition });
    });

    const structuredEntries = entries.filter((e) => !e.text);
    if (structuredEntries.length > 3) {
      const kept = structuredEntries.slice(0, 2);
      const tail = structuredEntries.slice(2);
      kept.push({
        start: tail[0].start,
        end: tail[tail.length - 1].end || tail[tail.length - 1].start,
        addition: tail.reduce((acc, e) => acc + e.addition, 0)
      });
      entries = entries.filter((e) => e.text).concat(kept);
    }

    let runningTotal = 0;
    let pourNumber = 0;

    const rows = entries.map((entry) => {
      if (entry.text) {
        return `<li class="pour-row pour-row--text">${escapeHtml(entry.text)}</li>`;
      }

      pourNumber += 1;
      runningTotal += entry.addition;
      const time = [entry.start, entry.end].filter(Boolean).join('–') || '—';

      return `
        <li class="pour-row">
          <span class="pour-row__num">${pourNumber}</span>
          <span class="pour-row__time">${escapeHtml(time)}</span>
          <span class="pour-row__total">${runningTotal} g</span>
          <span class="pour-row__add">+${entry.addition}</span>
        </li>
      `;
    }).join('');

    const drawdownRow = targetTime
      ? `<li class="pour-row pour-row--drawdown">⏳ Drawdown — no more pours; let the bed drain until <strong>${escapeHtml(String(targetTime))}</strong>, then remove the dripper.</li>`
      : '';

    return `
      <div class="recipe-block">
        <h4>Pours</h4>
        <ul class="pour-list">
          <li class="pour-row pour-row--head" aria-hidden="true">
            <span class="pour-row__num">#</span>
            <span class="pour-row__time">Time</span>
            <span class="pour-row__total">Pour to</span>
            <span class="pour-row__add">Add</span>
          </li>
          ${rows}
          ${drawdownRow}
        </ul>
      </div>
    `;
  }

  const APP_TOKEN_STORAGE_KEY = 'beanLedgerAppToken';
  const THEME_STORAGE_KEY = 'beanLedgerTheme';

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (error) {}
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    // Keep Chrome's browser chrome tinted to match the active theme.
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', theme === 'dark' ? '#171210' : '#f5f1ea');
    });

    if (els.themeToggleBtn) {
      els.themeToggleBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
      els.themeToggleBtn.setAttribute(
        'aria-label',
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      );
    }
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (error) {}
    applyTheme(next);
  }

  // --- PWA install prompt (one-tap install instead of digging through the
  // browser's ⋮ menu). Chrome only fires beforeinstallprompt when a service
  // worker is registered, the manifest is valid, and the app isn't already
  // installed — so the button only ever appears when it will actually work;
  // there's no fallback UI for browsers that don't support this (e.g. iOS
  // Safari), since a button that does nothing there would be worse than none.
  let deferredInstallPrompt = null;

  function isRunningInstalled() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true; // iOS Safari's own flag, if ever opened there
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('service-worker.js').catch(() => {
      // Non-fatal: without a service worker, the install button simply
      // never appears (Chrome requires one) — the rest of the app is fine.
    });
  }

  function bindInstallPrompt() {
    if (isRunningInstalled()) return; // Already installed — nothing to offer.

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault(); // Suppress Chrome's default mini-infobar; we show our own button instead.
      deferredInstallPrompt = event;
      if (els.installAppBtn) els.installAppBtn.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (els.installAppBtn) els.installAppBtn.classList.add('hidden');
      setStatus('Installed — find Bean Ledger on your home screen.', 'success');
    });

    if (els.installAppBtn) {
      els.installAppBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        els.installAppBtn.disabled = true;
        deferredInstallPrompt.prompt();
        try {
          await deferredInstallPrompt.userChoice; // Resolves once the person accepts or dismisses.
        } catch (error) {}
        // A captured prompt can only be used once either way — hide the
        // button regardless of outcome; it reappears if the browser ever
        // fires beforeinstallprompt again (e.g. after a dismissal, on some
        // Chrome versions, after a delay).
        deferredInstallPrompt = null;
        els.installAppBtn.classList.add('hidden');
        els.installAppBtn.disabled = false;
      });
    }
  }

  // --- Screen Wake Lock (keep the display on while actively brewing) ---
  // Supported on Chrome/Android and Safari 16.4+; feature-detected so older
  // browsers just don't see the toggle rather than erroring.
  function wakeLockSupported() {
    return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  }

  function updateWakeLockToggleUi() {
    if (!els.wakeLockToggle) return;
    if (!wakeLockSupported()) {
      els.wakeLockToggle.classList.add('hidden');
      return;
    }
    els.wakeLockToggle.classList.remove('hidden');

    const held = !!state.wakeLock;
    els.wakeLockToggle.classList.toggle('wake-lock-toggle--on', held);
    const icon = els.wakeLockToggle.querySelector('.wake-lock-toggle__icon');
    const label = els.wakeLockToggle.querySelector('.wake-lock-toggle__label');
    if (icon) icon.textContent = held ? '☀️' : '🌙';
    if (label) {
      label.textContent = held
        ? 'Screen staying on while you brew'
        : (state.wakeLockWanted ? 'Screen will stay on here' : 'Tap to keep screen on while brewing');
    }
  }

  async function requestWakeLock() {
    if (!wakeLockSupported() || state.wakeLock) return;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      state.wakeLock = sentinel;
      // The OS/browser can release it on its own (e.g. very low battery) —
      // reflect that back in the UI instead of showing a stale "on" state.
      sentinel.addEventListener('release', () => {
        if (state.wakeLock === sentinel) state.wakeLock = null;
        updateWakeLockToggleUi();
      });
    } catch (error) {
      state.wakeLock = null;
    }
    updateWakeLockToggleUi();
  }

  async function releaseWakeLock() {
    if (state.wakeLock) {
      try {
        await state.wakeLock.release();
      } catch (error) {}
      state.wakeLock = null;
    }
    updateWakeLockToggleUi();
  }

  function toggleWakeLockWanted() {
    state.wakeLockWanted = !state.wakeLockWanted;
    if (state.wakeLockWanted && state.activeView === 'helper') {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
  }

  // Wake locks are auto-released by the browser whenever the page goes
  // hidden (screen off, app backgrounded, tab switched) — re-acquire the
  // moment the Brew view becomes visible again, so a phone that locked
  // itself mid-brew wakes back up already held rather than staying asleep.
  function bindWakeLockVisibilityHandling() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.activeView === 'helper' && state.wakeLockWanted) {
        requestWakeLock();
      }
    });
  }

  function getAppToken() {
    try {
      return localStorage.getItem(APP_TOKEN_STORAGE_KEY) || '';
    } catch (error) {
      return '';
    }
  }

  function setAppToken(token) {
    try {
      localStorage.setItem(APP_TOKEN_STORAGE_KEY, String(token || '').trim());
    } catch (error) {
      // Ignore storage failures (private mode etc.); token just won't persist.
    }
  }

  function promptForAppToken() {
    const token = window.prompt(
      'This app is protected by a token.\n\nEnter the value of the APP_TOKEN script property (Apps Script → Project Settings → Script properties):'
    );
    if (token === null) return false;
    setAppToken(token);
    return true;
  }

  async function fetchJson(url, options = {}, allowTokenRetry = true) {
    progressStart();
    // Free Apps Script hosting sleeps when idle. If a plain load takes more
    // than a few seconds, say why instead of leaving the screen looking stuck.
    let coldTimer = null;
    if (!options.method || options.method === 'GET') {
      coldTimer = setTimeout(() => {
        if (els.coldStart) els.coldStart.classList.remove('hidden');
      }, 4000);
    }
    try {
      return await fetchJsonRaw(url, options, allowTokenRetry);
    } finally {
      if (coldTimer) clearTimeout(coldTimer);
      if (els.coldStart) els.coldStart.classList.add('hidden');
      progressDone();
    }
  }

  async function fetchJsonRaw(url, options = {}, allowTokenRetry = true) {
    const method = options.method || 'GET';
    const token = getAppToken();
    const init = { method, headers: {} };

    let requestUrl = url;
    if (method === 'GET' && token) {
      requestUrl += (url.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(token);
    }

    if (method !== 'GET' && options.body) {
      init.headers['Content-Type'] = 'text/plain;charset=utf-8';
      init.body = JSON.stringify({ ...options.body, token });
    }

    const response = await fetch(requestUrl, init);
    const text = await response.text();
    let json;

    try {
      json = JSON.parse(text);
    } catch (error) {
      throw new Error(`Invalid JSON response: ${text.slice(0, 200)}`);
    }

    if (!response.ok || json.success === false) {
      const message = json.error || `Request failed (${response.status})`;

      // If the backend rejected our token, ask for it once and retry.
      if (allowTokenRetry && /unauthorized/i.test(message)) {
        if (promptForAppToken()) {
          return fetchJson(url, options, false);
        }
      }

      throw new Error(message);
    }

    return json;
  }

  function populateCountryDatalist() {
    if (!els.countryOptions) return;
    els.countryOptions.innerHTML = COUNTRY_LIST
      .map((country) => `<option value="${escapeHtml(country)}"></option>`)
      .join('');
  }

  function setView(viewName) {
    state.activeView = viewName;

    Object.entries(els.panels).forEach(([name, panel]) => {
      if (!panel) return;
      panel.classList.toggle('hidden', name !== viewName);
    });

    els.navButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    if (els.viewTitle) {
      const titleMap = {
        library: '',
        helper: 'Brew',
        settings: 'Settings'
      };
      els.viewTitle.textContent = titleMap[viewName] || 'Bean Ledger';
    }

    // Only worth keeping the screen awake while actively on the brewing
    // screen — release it everywhere else so it doesn't drain the battery
    // while browsing the bean library or settings.
    if (viewName === 'helper' && state.wakeLockWanted) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
  }

  function applySettingsLockState() {
    const locked = !!state.settings.settingsLocked;
    [els.sheetUrl, els.scriptUrl, els.photoFolder].forEach((input) => {
      if (!input) return;
      input.readOnly = locked;
      input.classList.toggle('settings-readonly', locked);
    });
  }

  function updatePhotoFolderHint() {
    if (!els.photoFolderHint) return;
    const folderId = extractFolderId(els.photoFolder ? els.photoFolder.value : '');
    if (folderId) {
      els.photoFolderHint.textContent = `Using Drive folder ID: ${folderId}. Each bean's photos land in their own subfolder inside it.`;
    } else {
      els.photoFolderHint.textContent = 'Paste a full Google Drive folder URL and it will auto-convert to the folder ID. Photos are organized into a subfolder per bean inside it.';
    }
  }

  async function loadSettings() {
    try {
      const response = await fetchJson(`${resolveScriptUrl()}?type=settings`);
      const data = response.data || {};

      state.settings = {
        sheetUrl: data.sheetUrl || '',
        scriptUrl: data.scriptUrl || APPS_SCRIPT_URL,
        photoFolder: data.photoFolder || '',
        settingsLocked: data.settingsLocked !== false
      };
    } catch (error) {
      state.settings = {
        sheetUrl: '',
        scriptUrl: APPS_SCRIPT_URL,
        photoFolder: '',
        settingsLocked: true
      };
      setStatus(`Settings fallback: ${error.message}`, 'warn');
    }

    if (els.sheetUrl) els.sheetUrl.value = state.settings.sheetUrl || '';
    if (els.scriptUrl) els.scriptUrl.value = state.settings.scriptUrl || APPS_SCRIPT_URL;
    if (els.photoFolder) els.photoFolder.value = state.settings.photoFolder || '';
    if (els.settingsLocked) els.settingsLocked.checked = true;
    state.settings.settingsLocked = true;
    applySettingsLockState();
    updatePhotoFolderHint();
  }

  async function saveSettings(event) {
    event.preventDefault();

    const payload = {
      action: 'saveSettings',
      sheetUrl: els.sheetUrl ? els.sheetUrl.value.trim() : '',
      scriptUrl: els.scriptUrl ? els.scriptUrl.value.trim() : '',
      photoFolder: extractFolderId(els.photoFolder ? els.photoFolder.value : ''),
      settingsLocked: !!(els.settingsLocked && els.settingsLocked.checked)
    };

    try {
      setStatus('Saving settings…', 'info');
      const response = await fetchJson(resolveScriptUrl(), {
        method: 'POST',
        body: payload
      });

      const data = response.data || {};
      state.settings = {
        sheetUrl: data.sheetUrl || '',
        scriptUrl: data.scriptUrl || APPS_SCRIPT_URL,
        photoFolder: data.photoFolder || '',
        settingsLocked: data.settingsLocked !== false
      };

      if (els.sheetUrl) els.sheetUrl.value = state.settings.sheetUrl || '';
      if (els.scriptUrl) els.scriptUrl.value = state.settings.scriptUrl || APPS_SCRIPT_URL;
      if (els.photoFolder) els.photoFolder.value = state.settings.photoFolder || '';
      if (els.settingsLocked) els.settingsLocked.checked = state.settings.settingsLocked;

      applySettingsLockState();
      updatePhotoFolderHint();
      setStatus('Shared settings saved.', 'success');
      flashSaved(els.saveSettingsBtn, 'Saved');
    } catch (error) {
      setStatus(error.message || 'Could not save settings.', 'error');
    }
  }

  function normalizeBeanFromApi(bean) {
    const tags = Array.isArray(bean.tags) ? bean.tags : normalizeTags(bean.tags);
    return {
      ...bean,
      id: String(bean.id || ''),
      bean: bean.bean || bean.name || '',
      tags,
      recipe_locked: bean.recipe_locked === true || String(bean.recipe_locked).toLowerCase() === 'true',
      locked_recipe_json: bean.locked_recipe_json || '',
      brew_count: Number(bean.brew_count || 0)
    };
  }

  async function loadBeans() {
    state.beansLoading = true;
    state.beansError = '';
    if (!state.beans.length) renderBeanList(); // skeleton cards while the first load runs

    try {
      const response = await fetchJson(`${resolveScriptUrl()}?type=beans`);
      state.beans = Array.isArray(response.data)
        ? response.data.map((bean, index) => ({ ...normalizeBeanFromApi(bean), _idx: index }))
        : [];
      state.beansLoading = false;
      filterAndRenderBeans();
      renderHelperBeanOptions();
      syncHelperBeanSummary();
    } catch (error) {
      state.beansLoading = false;
      state.beansError = humanizeError(error.message || 'Could not load beans.');
      if (!state.beans.length) {
        filterAndRenderBeans();
        renderHelperBeanOptions();
      }
      setStatus(state.beansError, 'error');
    }
  }

  // Tags arrive from AI research with inconsistent casing and occasional
  // prefixes like "Tasting notes: buckwheat" — normalize before counting so
  // "Ethiopia" and "ethiopia" merge and junk prefixes disappear.
  function cleanTag(tag) {
    return String(tag || '')
      .replace(/^(tasting\s+)?notes?\s*:\s*/i, '')
      .trim()
      .toLowerCase();
  }

  function buildTagCounts(beans) {
    const counts = new Map();
    beans.forEach((bean) => {
      bean.tags.forEach((tag) => {
        const key = cleanTag(tag);
        if (!key) return;
        counts.set(key, (counts.get(key) || 0) + 1);
      });
    });
    // Most-used first so the collapsed row shows the most useful filters.
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function renderTagFilters(beans) {
    if (!els.tagFilterBar) return;

    const VISIBLE_COLLAPSED = 8;
    const counts = buildTagCounts(beans);
    const allActive = !state.activeTag ? 'active' : '';

    let visible = counts;
    let hiddenCount = 0;
    if (!state.tagsExpanded && counts.length > VISIBLE_COLLAPSED) {
      visible = counts.slice(0, VISIBLE_COLLAPSED);
      // Never hide the currently active tag.
      if (state.activeTag && !visible.some(([tag]) => tag === state.activeTag)) {
        const activeEntry = counts.find(([tag]) => tag === state.activeTag);
        if (activeEntry) visible = visible.concat([activeEntry]);
      }
      hiddenCount = counts.length - visible.length;
    }

    const buttons = [
      `<button type="button" class="tag-filter ${allActive}" data-tag-filter="">All</button>`,
      ...visible.map(([tag, count]) => {
        const active = state.activeTag === tag ? 'active' : '';
        return `<button type="button" class="tag-filter ${active}" data-tag-filter="${escapeHtml(tag)}">${escapeHtml(tag)} <span>${count}</span></button>`;
      })
    ];

    if (hiddenCount > 0) {
      buttons.push(`<button type="button" class="tag-filter tag-filter--more" data-tag-expand="true">+${hiddenCount} more ▾</button>`);
    } else if (state.tagsExpanded && counts.length > VISIBLE_COLLAPSED) {
      buttons.push(`<button type="button" class="tag-filter tag-filter--more" data-tag-expand="false">Show less ▴</button>`);
    }

    els.tagFilterBar.innerHTML = buttons.join('');

    Array.from(els.tagFilterBar.querySelectorAll('[data-tag-expand]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tagsExpanded = btn.dataset.tagExpand === 'true';
        renderTagFilters(state.beans);
      });
    });

    Array.from(els.tagFilterBar.querySelectorAll('[data-tag-filter]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTag = btn.dataset.tagFilter || '';
        filterAndRenderBeans();
      });
    });
  }

  function filterAndRenderBeans() {
    const search = String(els.beanSearchInput ? els.beanSearchInput.value : '').trim().toLowerCase();

    state.filteredBeans = state.beans.filter((bean) => {
      const matchesTag = !state.activeTag || bean.tags.some((tag) => cleanTag(tag) === state.activeTag);
      if (!matchesTag) return false;
      if (!search) return true;

      const haystack = [
        bean.bean,
        bean.roaster,
        bean.origin_country,
        bean.origin_region,
        bean.purchase_country,
        bean.variety,
        bean.producer,
        bean.farm,
        bean.process,
        bean.roast,
        bean.notes,
        bean.photo_text,
        bean.tags.join(' ')
      ].join(' ').toLowerCase();

      return haystack.includes(search);
    });

    // Sort: created_at when present, otherwise sheet row order (which is add order).
    const addStamp = (bean) => {
      const t = bean.created_at ? new Date(bean.created_at).getTime() : NaN;
      return Number.isNaN(t) ? (bean._idx || 0) : t;
    };
    const sorters = {
      newest: (a, b) => addStamp(b) - addStamp(a),
      oldest: (a, b) => addStamp(a) - addStamp(b),
      name: (a, b) => String(a.bean || '').localeCompare(String(b.bean || '')),
      brews: (a, b) => Number(b.brew_count || 0) - Number(a.brew_count || 0)
    };
    state.filteredBeans.sort(sorters[state.beanSort] || sorters.newest);

    renderTagFilters(state.beans);
    renderBeanList();

    if (els.beanCount) {
      const total = state.beans.length;
      const shown = state.filteredBeans.length;
      els.beanCount.textContent = !total ? '' : (shown === total ? String(total) : `${shown} of ${total}`);
    }
    if (els.tagsToggleBtn) els.tagsToggleBtn.classList.toggle('has-value', !!state.activeTag);
  }

  function lockIconSvg() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  }

  function chevronSvg() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  }

  // Two-letter badge for a country. Derived from the flag emoji so there is
  // no second lookup table to keep in sync; falls back to the name's initials.
  function countryCode(country) {
    const flag = countryFlag(country);
    const points = Array.from(flag).map((ch) => ch.codePointAt(0));
    if (points.length === 2 && points.every((cp) => cp >= 0x1F1E6 && cp <= 0x1F1FF)) {
      return points.map((cp) => String.fromCharCode(cp - 0x1F1E6 + 65)).join('');
    }
    const name = String(country || '').trim();
    return name ? name.slice(0, 2).toUpperCase() : '☕';
  }

  // The dark "business card" used for the open bean in the library and for
  // step 1 of the Brew tab.
  function beanCardHtml(bean, withActions) {
    const brews = Number(bean.brew_count || 0);
    const originLabel = [bean.origin_country, bean.origin_region].filter(Boolean).join(' · ') || 'Origin unknown';
    const notes = String(bean.notes || '').trim();
    const shortNotes = notes.length > 150 ? `${notes.slice(0, 147).trimEnd()}…` : notes;
    const facts = [
      bean.process ? `<div class="bcard__fact"><dt>Process</dt><dd>${escapeHtml(bean.process)}</dd></div>` : '',
      bean.roast ? `<div class="bcard__fact"><dt>Roast</dt><dd>${escapeHtml(bean.roast)}</dd></div>` : '',
      shortNotes ? `<div class="bcard__fact bcard__fact--wide"><dt>Tasting notes</dt><dd>${escapeHtml(shortNotes)}</dd></div>` : ''
    ].join('');

    const actions = withActions ? `
      <div class="bcard__actions">
        <button type="button" class="bcard__btn bcard__btn--go bean-use-btn" data-bean-id="${escapeHtml(bean.id)}">Brew this</button>
        <button type="button" class="bcard__btn bean-edit-btn" data-bean-id="${escapeHtml(bean.id)}">Edit</button>
      </div>
      <button type="button" class="bcard__del bean-delete-btn" data-bean-id="${escapeHtml(bean.id)}">Delete bean</button>
    ` : '';

    return `
      <article class="bcard">
        <svg class="bcard__deco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><g transform="rotate(-28 12 12)"><ellipse cx="12" cy="12" rx="6.5" ry="9"/><path d="M9.8 5.8c2.4 2 2.4 10.4 0 12.4"/></g></svg>
        <div class="bcard__top">
          <span class="bcard__badge">${escapeHtml(countryCode(bean.origin_country))}</span>
          <span class="bcard__label">${escapeHtml(originLabel)}</span>
          ${bean.recipe_locked ? `<span class="bcard__lock">${lockIconSvg()}Recipe locked</span>` : ''}
        </div>
        <h3 class="bcard__name">${escapeHtml(bean.bean || 'Untitled bean')}</h3>
        <div class="bcard__sub">${escapeHtml(bean.roaster || 'Unknown roaster')} · ${brews} brew${brews === 1 ? '' : 's'}</div>
        ${facts ? `<dl class="bcard__facts">${facts}</dl>` : ''}
        ${actions}
      </article>
    `;
  }

  function clearRecipeForBeanChange() {
    state.currentRecipeData = null;
    state.currentRecipeStyle = 'hot';
    state.recipeIsFreshProposal = false;
    state.autofillPreference = 'log';
    renderGenerationNotice(null);
    renderRecipeOutput();
    if (els.recipeStatus) els.recipeStatus.textContent = 'No recipe generated yet.';
    setRecipeEngineStatus('No recipe generated yet.', 'info');
  }

  function renderBeanList() {
    if (!els.beanList) return;

    if (state.beansLoading && !state.beans.length) {
      els.beanList.innerHTML = '<div class="skeleton skeleton--card"></div><div class="skeleton skeleton--row"></div><div class="skeleton skeleton--row"></div><div class="skeleton skeleton--row"></div>';
      return;
    }

    if (state.beansError && !state.beans.length) {
      els.beanList.innerHTML = `
        <div class="error-card">
          <strong>Couldn't load your beans</strong>
          <span>${escapeHtml(state.beansError)}</span>
          <button type="button" id="retryBeansBtn">Retry</button>
        </div>
      `;
      const retry = document.getElementById('retryBeansBtn');
      if (retry) retry.addEventListener('click', () => loadBeans());
      return;
    }

    if (!state.filteredBeans.length) {
      els.beanList.innerHTML = state.beans.length
        ? '<div class="empty-state">No beans match. Try a different search or tag.</div>'
        : '<div class="empty-state">No beans yet. Tap the + button to add your first bag.</div>';
      return;
    }

    let openId = state.openBeanId || '';
    if (!state.filteredBeans.some((bean) => bean.id === openId)) {
      openId = state.filteredBeans[0].id;
      state.openBeanId = openId;
    }

    els.beanList.innerHTML = state.filteredBeans.map((bean) => {
      if (bean.id === openId) return beanCardHtml(bean, true);

      const brews = Number(bean.brew_count || 0);
      return `
        <button type="button" class="bean-row" data-bean-open="${escapeHtml(bean.id)}">
          <span class="cbadge">${escapeHtml(countryCode(bean.origin_country))}</span>
          <span class="bean-row__main">
            <span class="bean-row__name" style="display:block">${escapeHtml(bean.bean || 'Untitled bean')}</span>
            <span class="bean-row__sub" style="display:block">${escapeHtml(bean.roaster || 'Unknown roaster')} · ${brews} brew${brews === 1 ? '' : 's'}</span>
          </span>
          ${bean.recipe_locked ? `<span class="bean-row__lock" title="Recipe locked">${lockIconSvg()}</span>` : ''}
          <span class="bean-row__chev">${chevronSvg()}</span>
        </button>
      `;
    }).join('');

    Array.from(els.beanList.querySelectorAll('[data-bean-open]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.openBeanId = btn.dataset.beanOpen || '';
        renderBeanList();
      });
    });

    Array.from(els.beanList.querySelectorAll('.bean-use-btn')).forEach((btn) => {
      btn.addEventListener('click', async () => {
        const beanId = btn.dataset.beanId || '';
        const changed = state.selectedBeanId !== beanId;
        state.selectedBeanId = beanId;
        state.brewIntentTouched = false;
        state.icedOverride = false;
        if (els.helperBeanSelect) els.helperBeanSelect.value = beanId;
        if (changed) clearRecipeForBeanChange();
        syncHelperBeanSummary();
        setView('helper');
        window.scrollTo({ top: 0 });
        await loadLogsForSelectedBean();
      });
    });

    Array.from(els.beanList.querySelectorAll('.bean-edit-btn')).forEach((btn) => {
      btn.addEventListener('click', () => {
        const bean = state.beans.find((item) => item.id === btn.dataset.beanId);
        if (bean) openBeanModal(bean);
      });
    });

    Array.from(els.beanList.querySelectorAll('.bean-delete-btn')).forEach((btn) => {
      btn.addEventListener('click', async () => {
        const beanId = btn.dataset.beanId;
        if (!beanId) return;
        if (!window.confirm('Delete this bean and all of its brew logs?')) return;

        try {
          setStatus('Deleting bean…', 'info');
          await fetchJson(resolveScriptUrl(), {
            method: 'POST',
            body: { action: 'deleteBean', beanId }
          });

          if (state.openBeanId === beanId) state.openBeanId = '';
          if (state.selectedBeanId === beanId) {
            state.selectedBeanId = '';
            state.currentLogs = [];
            state.currentRecipeData = null;
            renderBrewLogList();
            renderRecipeOutput();
            resetBrewLogForm();
          }

          await loadBeans();
          setStatus('Bean deleted.', 'success');
        } catch (error) {
          setStatus(error.message || 'Could not delete bean.', 'error');
        }
      });
    });
  }

  function renderHelperBeanOptions() {
    if (!els.helperBeanSelect) return;

    const options = [
      `<option value="">Select bean</option>`,
      ...state.beans.map((bean) => `<option value="${escapeHtml(bean.id)}">${escapeHtml(bean.bean || bean.name || 'Untitled bean')}</option>`)
    ];

    els.helperBeanSelect.innerHTML = options.join('');

    if (state.selectedBeanId) {
      els.helperBeanSelect.value = state.selectedBeanId;
    }
  }

  function getSelectedHelperBean() {
    const beanId = els.helperBeanSelect ? els.helperBeanSelect.value : '';
    return state.beans.find((bean) => bean.id === beanId) || null;
  }

  function syncHelperBeanSummary() {
    const bean = getSelectedHelperBean();

    if (!bean) {
      if (els.helperBeanSummary) {
        els.helperBeanSummary.innerHTML = '<div class="helper-bean-empty">Pick a bean to start. Use “Brew this” on the Beans tab, or choose one below.</div>';
      }
      renderBrewIntentToggle();
      updateLockUi();
      updateStepper();
      return;
    }

    state.selectedBeanId = bean.id;

    if (els.helperBeanSummary) {
      els.helperBeanSummary.innerHTML = beanCardHtml(bean, false);
    }

    renderBrewIntentToggle();
    updateLockUi();
    updateStepper();
  }

  function updateStepper() {
    if (!els.stepper) return;
    const steps = Array.from(els.stepper.querySelectorAll('.step'));
    const hasBean = !!getSelectedHelperBean();
    const hasRecipe = !!(state.currentRecipeData && state.currentRecipeData.recipes);
    const done = [hasBean, hasBean, hasRecipe, false];
    let activeSet = false;

    steps.forEach((el, i) => {
      const isDone = !!done[i];
      const isActive = !isDone && !activeSet;
      if (isActive) activeSet = true;
      el.classList.toggle('is-done', isDone);
      el.classList.toggle('is-active', isActive);
      const dot = el.querySelector('.step__dot');
      if (dot) dot.textContent = isDone ? '✓' : String(i + 1);
    });
  }

  function getCurrentRecipe() {
    const data = state.currentRecipeData;
    if (!data || !data.recipes) return null;
    return data.recipes[state.currentRecipeStyle] || data.recipes.hot || null;
  }

  function updateStartBrewBtn() {
    if (!els.startBrewBtn) return;
    els.startBrewBtn.classList.toggle('hidden', !getCurrentRecipe());
  }

  // One button, immediate action: lock the recipe on screen, or unlock.
  // Also gates "Generate New Recipe": with nothing locked, it's identical
  // to plain Generate (both just call the AI), so disable it until locking
  // gives it a distinct job — overriding the locked recipe on demand.
  function updateLockUi() {
    const bean = getSelectedHelperBean();
    const hasRecipe = !!(state.currentRecipeData && state.currentRecipeData.recipes);

    if (els.forceRegenerateBtn) {
      const locked = !!(bean && bean.recipe_locked);
      els.forceRegenerateBtn.disabled = !locked;
      els.forceRegenerateBtn.title = locked
        ? 'Ask the AI for a fresh recipe, overriding the locked one for this generation.'
        : 'Lock a recipe first to enable — with nothing locked, this does the same thing as Generate Recipe.';
    }

    if (!els.lockToggleBtn || !els.lockStatusText) return;

    if (!bean) {
      els.lockToggleBtn.classList.add('hidden');
      els.lockStatusText.classList.add('hidden');
      return;
    }

    const locked = !!bean.recipe_locked;
    els.lockToggleBtn.classList.remove('hidden');
    els.lockStatusText.classList.remove('hidden');

    if (locked) {
      els.lockToggleBtn.textContent = '🔓 Unlock';
      els.lockToggleBtn.disabled = false;
      els.lockStatusText.dataset.status = 'success';
      els.lockStatusText.textContent = hasRecipe && state.recipeIsFreshProposal
        ? 'New proposal shown — the previous locked recipe still wins on Generate. Lock this one to replace it.'
        : 'Locked — Generate Recipe always returns this recipe.';
    } else {
      els.lockToggleBtn.textContent = '🔒 Lock This Recipe';
      els.lockToggleBtn.disabled = !hasRecipe;
      els.lockStatusText.dataset.status = hasRecipe ? 'warn' : 'info';
      els.lockStatusText.textContent = hasRecipe
        ? 'Not locked — this recipe will be lost unless you lock it.'
        : 'Generate a recipe, then lock the one worth keeping.';
    }
  }

  async function toggleRecipeLock() {
    const bean = getSelectedHelperBean();
    if (!bean) return;

    try {
      setButtonsBusy([els.lockToggleBtn], true);

      if (!bean.recipe_locked) {
        if (!state.currentRecipeData) {
          setStatus('Generate a recipe first, then lock it.', 'warn');
          return;
        }

        await fetchJson(resolveScriptUrl(), {
          method: 'POST',
          body: {
            action: 'lockRecipe',
            beanId: bean.id,
            recipeData: state.currentRecipeData
          }
        });

        bean.recipe_locked = true;
        bean.locked_recipe_json = JSON.stringify(state.currentRecipeData);
        state.recipeIsFreshProposal = false;
        setStatus('Recipe locked for this bean.', 'success');
        playWin('check', 'Recipe locked');
      } else {
        await fetchJson(resolveScriptUrl(), {
          method: 'POST',
          body: {
            action: 'unlockRecipe',
            beanId: bean.id
          }
        });

        bean.recipe_locked = false;
        bean.locked_recipe_json = '';
        setStatus('Recipe unlocked.', 'success');
      }

      updateLockUi();
      await refreshSelectedBeanCounts();
    } catch (error) {
      setStatus(error.message || 'Could not change recipe lock.', 'error');
    } finally {
      setButtonsBusy([els.lockToggleBtn], false);
      updateLockUi();
    }
  }

  function getLockedRecipeFromBean(bean) {
    if (!bean || !bean.locked_recipe_json) return null;
    try {
      return normalizeRecipeDataShape(JSON.parse(bean.locked_recipe_json));
    } catch (error) {
      return null;
    }
  }

  function getLatestLog() {
    return Array.isArray(state.currentLogs) && state.currentLogs.length ? state.currentLogs[0] : null;
  }

  function renderRecipeStyleToggle(data) {
    if (!els.recipeStyleToggle) return;

    const styles = Array.isArray(data.availableStyles) ? data.availableStyles.map(normalizeRecipeStyleKey) : [];
    if (styles.length <= 1) {
      els.recipeStyleToggle.classList.add('hidden');
      els.recipeStyleToggle.innerHTML = '';
      return;
    }

    els.recipeStyleToggle.classList.remove('hidden');
    els.recipeStyleToggle.innerHTML = styles.map((style) => {
      const label = style === 'iced_half_shaken' ? 'Iced' : 'Hot';
      const active = style === state.currentRecipeStyle ? 'active' : '';
      return `<button type="button" class="recipe-style-btn ${active}" data-recipe-style="${style}">${label}</button>`;
    }).join('');

    Array.from(els.recipeStyleToggle.querySelectorAll('[data-recipe-style]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.currentRecipeStyle = normalizeRecipeStyleKey(btn.dataset.recipeStyle || 'hot');
        renderRecipeOutput();
        refillBrewLogForm();
      });
    });
  }

  function renderRecipeOutput() {
    renderRecipeOutputInner();
    updateStartBrewBtn();
    updateStepper();
  }

  function renderRecipeOutputInner() {
    if (!els.helperOutput) return;

    if (!state.currentRecipeData || !state.currentRecipeData.recipes) {
      els.helperOutput.innerHTML = `
        <div class="helper-placeholder">
          Generate a recipe to see grind size, pours, time, and expected notes.
        </div>
      `;
      if (els.recipeStyleToggle) {
        els.recipeStyleToggle.classList.add('hidden');
        els.recipeStyleToggle.innerHTML = '';
      }
      renderGenerationNotice(null);
      return;
    }

    const recipe = state.currentRecipeData.recipes[state.currentRecipeStyle] || state.currentRecipeData.recipes.hot;
    if (!recipe) {
      els.helperOutput.innerHTML = `<div class="helper-placeholder">No recipe returned.</div>`;
      return;
    }

    renderRecipeStyleToggle(state.currentRecipeData);

    const extraIcedFields = recipe.hot_water_g || recipe.brew_ice_g ? `
      <div class="recipe-grid">
        ${recipe.hot_water_g ? `<div><strong>Hot water</strong><span>${escapeHtml(recipe.hot_water_g)} g</span></div>` : ''}
        ${recipe.brew_ice_g ? `<div><strong>Brew ice</strong><span>${escapeHtml(recipe.brew_ice_g)} g</span></div>` : ''}
        ${recipe.shaker_ice_g ? `<div><strong>Shaker ice</strong><span>${escapeHtml(recipe.shaker_ice_g)} g</span></div>` : ''}
      </div>
    ` : '';

    const grindText = String(recipe.grind || '');
    const grindParts = grindText.split(/\s+on\s+/i);
    const grindValue = grindParts[0] || grindText;
    const grindSub = grindParts.length > 1 ? grindParts.slice(1).join(' on ') : '';

    els.helperOutput.innerHTML = `
      <div class="recipe-output">
        <div class="recipe-grid">
          <div><strong>Grind</strong><span class="grind-value">${escapeHtml(grindValue)}</span>${grindSub ? `<small class="grind-sub">${escapeHtml(grindSub)}</small>` : ''}</div>
          <div><strong>Dose</strong><span>${escapeHtml(recipe.dose_g || '')} g</span></div>
          <div><strong>Water</strong><span>${escapeHtml(recipe.water_total_g || '')} g</span></div>
          <div><strong>Temp</strong><span>${escapeHtml(recipe.water_temp_c || '')} °C</span></div>
          <div><strong>Time</strong><span>${escapeHtml(recipe.target_time || '')}</span></div>
          <div><strong>Ratio</strong><span>${escapeHtml(recipe.ratio || '')}</span></div>
        </div>

        ${extraIcedFields}

        ${recipe.why ? `
          <div class="recipe-block">
            <h4>Why this recipe</h4>
            <p>${escapeHtml(recipe.why)}</p>
          </div>
        ` : ''}

        ${renderPoursHtml(recipe.pours, recipe.hot_water_g || recipe.water_total_g, recipe.target_time)}

        ${recipe.finish ? `
          <div class="recipe-block">
            <h4>Finish</h4>
            <p>${escapeHtml(recipe.finish)}</p>
          </div>
        ` : ''}

        ${recipe.expected_notes ? `
          <div class="recipe-block">
            <h4>Expected notes</h4>
            <p>${escapeHtml(recipe.expected_notes)}</p>
          </div>
        ` : ''}
      </div>
    `;
  }

  function resetBrewLogForm() {
    state.brewLogDraftId = '';
    if (els.brewLogForm) els.brewLogForm.reset();
    if (els.brewLogId) els.brewLogId.value = '';
    if (els.brewLogFormTitle) els.brewLogFormTitle.textContent = 'Log this brew';
    if (els.cancelBrewLogEditBtn) els.cancelBrewLogEditBtn.classList.add('hidden');
    refillBrewLogForm();

    if (!state.selectedBeanId) {
      setBrewLogStatus('Select a bean to begin logging brews.', 'info');
    } else {
      setBrewLogStatus('Autofill reset. You can log a fresh brew now.', 'info');
    }
  }

  function refillBrewLogForm() {
    if (state.brewLogDraftId) return;

    const latestLog = getLatestLog();
    const recipe = state.currentRecipeData && state.currentRecipeData.recipes
      ? (state.currentRecipeData.recipes[state.currentRecipeStyle] || state.currentRecipeData.recipes.hot)
      : null;

    if (els.brewDate && !els.brewDate.value) {
      els.brewDate.value = new Date().toISOString().slice(0, 10);
    }

    const activeStyleValue = String(state.currentRecipeStyle || 'hot').indexOf('iced') !== -1 ? 'iced' : 'hot';

    // Right after generating (or loading a locked) recipe, the recipe's numbers are
    // what you're about to brew with — so they win over the previous log's values.
    if (state.autofillPreference === 'recipe' && recipe) {
      if (els.brewGrind) els.brewGrind.value = recipe.grind || '';
      if (els.brewDose) els.brewDose.value = recipe.dose_g || '';
      if (els.brewWater) els.brewWater.value = recipe.water_total_g || '';
      if (els.brewTemp) els.brewTemp.value = recipe.water_temp_c || '';
      setBrewStyleValue(activeStyleValue);
      if (els.brewNotes) els.brewNotes.value = '';
      setBrewLogStatus('Autofilled from the current generated recipe.', 'success');
      return;
    }

    if (latestLog) {
      if (els.brewGrind) els.brewGrind.value = latestLog.grind || '';
      if (els.brewDose) els.brewDose.value = latestLog.dose_g || '';
      if (els.brewWater) els.brewWater.value = latestLog.water_g || '';
      if (els.brewTemp) els.brewTemp.value = latestLog.water_temp_c || '';
      setBrewStyleValue(latestLog.brew_style || 'hot');
      if (els.brewNotes) els.brewNotes.value = latestLog.notes || '';
      setBrewLogStatus('Autofilled from the latest brew log.', 'success');
      return;
    }

    if (recipe) {
      if (els.brewGrind) els.brewGrind.value = recipe.grind || '';
      if (els.brewDose) els.brewDose.value = recipe.dose_g || '';
      if (els.brewWater) els.brewWater.value = recipe.water_total_g || '';
      if (els.brewTemp) els.brewTemp.value = recipe.water_temp_c || '';
      setBrewStyleValue(activeStyleValue);
      if (els.brewNotes) els.brewNotes.value = '';
      setBrewLogStatus('Autofilled from the current generated recipe.', 'success');
      return;
    }

    if (state.selectedBeanId) {
      setBrewLogStatus('No previous brew or recipe yet. Fill in the brew details manually.', 'info');
    }
  }

  function renderBrewLogList() {
    if (!els.brewLogList) return;

    if (!state.selectedBeanId) {
      els.brewLogList.innerHTML = `<div class="empty-state">Select a bean to see its brew log.</div>`;
      return;
    }

    if (!state.currentLogs.length) {
      els.brewLogList.innerHTML = `<div class="empty-state">No brew logs yet for this bean.</div>`;
      return;
    }

    els.brewLogList.innerHTML = state.currentLogs.map((log) => {
      const isOpen = state.openLogIds.has(log.id);
      return `
        <article class="brew-log-item">
          <button
            type="button"
            class="brew-log-item__summary"
            data-log-toggle="${escapeHtml(log.id)}"
            aria-expanded="${isOpen ? 'true' : 'false'}"
          >
            <span class="brew-log-item__summary-date">
              <span>☕</span>
              <span>${escapeHtml(formatLogDate(log.brew_date))}</span>
              ${brewStyleBadgeHtml(log.brew_style)}
            </span>
            <span class="brew-log-item__summary-toggle" aria-hidden="true">${isOpen ? '−' : '+'}</span>
          </button>

          <div class="brew-log-item__details ${isOpen ? '' : 'hidden'}">
            <div class="brew-log-item__grid">
              <div><strong>Grind</strong>${escapeHtml(log.grind || '')}</div>
              <div><strong>Dose</strong>${escapeHtml(log.dose_g || '')} g</div>
              <div><strong>Water</strong>${escapeHtml(log.water_g || '')} g</div>
              <div><strong>Temp</strong>${escapeHtml(log.water_temp_c || '')} °C</div>
              ${log.brew_time ? `<div><strong>Time</strong>${escapeHtml(displayBrewTime(log.brew_time))}</div>` : ''}
            </div>
            ${log.notes ? `<div class="brew-log-item__notes">${escapeHtml(log.notes || '')}</div>` : ''}
            <div class="action-row">
              <button type="button" class="bean-edit-btn" data-log-edit="${escapeHtml(log.id)}">Edit Log</button>
              <button type="button" class="bean-delete-btn bean-delete-btn--ghost" data-log-delete="${escapeHtml(log.id)}">Delete Log</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    Array.from(els.brewLogList.querySelectorAll('[data-log-toggle]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.logToggle || '';
        if (!id) return;
        if (state.openLogIds.has(id)) {
          state.openLogIds.delete(id);
        } else {
          state.openLogIds.add(id);
        }
        renderBrewLogList();
      });
    });

    Array.from(els.brewLogList.querySelectorAll('[data-log-edit]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.logEdit || '';
        const log = state.currentLogs.find((item) => item.id === id);
        if (!log) return;
        startEditBrewLog(log);
      });
    });

    Array.from(els.brewLogList.querySelectorAll('[data-log-delete]')).forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.logDelete || '';
        if (!id) return;
        if (!window.confirm('Delete this brew log?')) return;

        try {
          await fetchJson(resolveScriptUrl(), {
            method: 'POST',
            body: {
              action: 'deleteBrewLog',
              logId: id
            }
          });
          state.openLogIds.delete(id);
          await loadLogsForSelectedBean();
          await refreshSelectedBeanCounts();
          setStatus('Brew log deleted.', 'success');
          setBrewLogStatus('Brew log deleted.', 'success');
        } catch (error) {
          setStatus(error.message || 'Could not delete brew log.', 'error');
          setBrewLogStatus(error.message || 'Could not delete brew log.', 'error');
        }
      });
    });
  }

  async function loadLogsForSelectedBean() {
    // Fresh log data means the latest log is the source of truth again,
    // until the next recipe is generated.
    state.autofillPreference = 'log';

    const bean = getSelectedHelperBean();
    if (!bean || !bean.id) {
      state.currentLogs = [];
      state.openLogIds = new Set();
      renderBrewLogList();
      resetBrewLogForm();
      setBrewLogStatus('Select a bean to begin logging brews.', 'info');
      renderBrewIntentToggle();
      return;
    }

    try {
      const response = await fetchJson(`${resolveScriptUrl()}?type=logs&beanId=${encodeURIComponent(bean.id)}`);
      state.currentLogs = Array.isArray(response.data) ? response.data : [];
      state.openLogIds = new Set();
      renderBrewLogList();
      resetBrewLogForm();
      refreshBrewIntentDefault();

      if (state.currentLogs.length) {
        setBrewLogStatus('Loaded brew history for this bean.', 'success');
      } else {
        setBrewLogStatus('No brew logs yet for this bean.', 'info');
      }
    } catch (error) {
      state.currentLogs = [];
      renderBrewLogList();
      resetBrewLogForm();
      setStatus(error.message || 'Could not load brew logs.', 'error');
      setBrewLogStatus(error.message || 'Could not load brew logs.', 'error');
    }
  }

  function startEditBrewLog(log) {
    state.brewLogDraftId = log.id || '';
    if (els.brewLogFormTitle) els.brewLogFormTitle.textContent = 'Edit brew log';
    if (els.cancelBrewLogEditBtn) els.cancelBrewLogEditBtn.classList.remove('hidden');
    if (els.brewLogId) els.brewLogId.value = log.id || '';
    if (els.brewDate) els.brewDate.value = log.brew_date || '';
    if (els.brewGrind) els.brewGrind.value = log.grind || '';
    if (els.brewDose) els.brewDose.value = log.dose_g || '';
    if (els.brewWater) els.brewWater.value = log.water_g || '';
    if (els.brewTemp) els.brewTemp.value = log.water_temp_c || '';
    if (els.brewTime) els.brewTime.value = displayBrewTime(log.brew_time);
    setBrewStyleValue(log.brew_style || 'hot');
    if (els.brewNotes) els.brewNotes.value = log.notes || '';
    setBrewLogStatus('Editing an existing brew log.', 'warn');
    if (els.brewLogForm) els.brewLogForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function saveBrewLog(event) {
    event.preventDefault();

    const bean = getSelectedHelperBean();
    if (!bean || !bean.id) {
      setStatus('Select a bean before saving a brew log.', 'warn');
      setBrewLogStatus('Select a bean before saving a brew log.', 'warn');
      return;
    }

    const timeRaw = els.brewTime ? els.brewTime.value.trim() : '';
    const timeSeconds = timeRaw ? parseClock(timeRaw) : null;
    if (timeRaw && timeSeconds === null) {
      setStatus('Brew time should look like 3:05.', 'warn');
      setBrewLogStatus('Brew time should look like 3:05.', 'warn');
      if (els.brewTime) els.brewTime.focus();
      return;
    }

    const logData = {
      id: els.brewLogId ? els.brewLogId.value.trim() : '',
      beanId: bean.id,
      brew_date: els.brewDate ? els.brewDate.value.trim() : '',
      grind: els.brewGrind ? els.brewGrind.value.trim() : '',
      dose_g: els.brewDose ? els.brewDose.value.trim() : '',
      water_g: els.brewWater ? els.brewWater.value.trim() : '',
      water_temp_c: els.brewTemp ? els.brewTemp.value.trim() : '',
      brew_style: els.brewStyle ? els.brewStyle.value : 'hot',
      brew_time: timeSeconds === null ? '' : String(timeSeconds),
      notes: els.brewNotes ? els.brewNotes.value.trim() : ''
    };

    const action = logData.id ? 'updateBrewLog' : 'saveBrewLog';

    try {
      setStatus(logData.id ? 'Updating brew log…' : 'Saving brew log…', 'info');
      setBrewLogStatus(logData.id ? 'Updating brew log…' : 'Saving brew log…', 'info');
      setButtonsBusy([els.saveBrewLogBtn], true);

      await fetchJson(resolveScriptUrl(), {
        method: 'POST',
        body: {
          action,
          logData
        }
      });

      await loadLogsForSelectedBean();
      await refreshSelectedBeanCounts();
      setStatus(logData.id ? 'Brew log updated.' : 'Brew log saved.', 'success');
      setBrewLogStatus(logData.id ? 'Brew log updated.' : 'Brew log saved.', 'success');
      flashSaved(els.saveBrewLogBtn, 'Saved');
      playWin('check', logData.id ? 'Log updated' : 'Brew logged');
    } catch (error) {
      setStatus(error.message || 'Could not save brew log.', 'error');
      setBrewLogStatus(error.message || 'Could not save brew log.', 'error');
    } finally {
      setButtonsBusy([els.saveBrewLogBtn], false);
    }
  }

  async function refreshSelectedBeanCounts() {
    const currentSelected = state.selectedBeanId;
    await loadBeans();
    state.selectedBeanId = currentSelected;
    if (els.helperBeanSelect) {
      els.helperBeanSelect.value = currentSelected;
    }
    syncHelperBeanSummary();
  }

  // The AI only judges iced suitability at generation time, so grey Iced out
  // up front for roasts that rarely work over ice. "Try anyway" overrides it.
  function icedSuitability(bean) {
    if (!bean) return { ok: true, reason: '' };
    const roast = String(bean.roast || '').trim();
    if (/dark/i.test(roast)) {
      return { ok: false, reason: `${roast} roasts tend to taste flat and bitter over ice.` };
    }
    return { ok: true, reason: '' };
  }

  function icedIsBlocked() {
    return !icedSuitability(getSelectedHelperBean()).ok && !state.icedOverride;
  }

  // Reflects state.brewIntent in the pill UI. Called on bean change, on
  // manual tap, and once brew history loads (to apply the smart default).
  function renderBrewIntentToggle() {
    if (!els.brewIntentToggle) return;

    const suit = icedSuitability(getSelectedHelperBean());
    const blocked = !suit.ok && !state.icedOverride;
    if (blocked && state.brewIntent === 'iced') state.brewIntent = 'hot';

    Array.from(els.brewIntentToggle.querySelectorAll('[data-brew-intent]')).forEach((btn) => {
      const intent = btn.dataset.brewIntent || '';
      btn.classList.toggle('active', intent === state.brewIntent);
      if (intent === 'iced') {
        btn.classList.toggle('is-unavailable', blocked);
        btn.setAttribute('aria-disabled', blocked ? 'true' : 'false');
      }
    });

    if (els.icedNote) {
      els.icedNote.classList.toggle('hidden', suit.ok);
      if (!suit.ok && els.icedNoteText) {
        els.icedNoteText.textContent = blocked
          ? `Iced is greyed out. ${suit.reason}`
          : `Iced unlocked for this bean. ${suit.reason}`;
      }
      if (els.icedTryBtn) els.icedTryBtn.classList.toggle('hidden', !blocked);
    }
  }

  // Smart default: once brew history for the selected bean has loaded, default
  // the intent picker to whatever style was last actually brewed for this
  // bean — but only if the user hasn't already made a deliberate choice this
  // bean-session (don't clobber a manual tap that happened before logs loaded).
  function refreshBrewIntentDefault() {
    if (state.brewIntentTouched) return;
    const latest = getLatestLog();
    state.brewIntent = latest && String(latest.brew_style || '').toLowerCase().indexOf('iced') !== -1
      ? 'iced'
      : 'hot';
    renderBrewIntentToggle();
  }

  const GENERATING_PHRASES = [
    'Reading the bean profile…',
    'Checking your last few brews…',
    'Calibrating the grinder…',
    'Dialing in the ratio…',
    'Balancing temperature and time…',
    'Writing up the pours…'
  ];

  function showRecipeGeneratingOverlay() {
    if (!els.recipeGeneratingOverlay) return;
    if (state.generatingPhraseTimer) {
      clearInterval(state.generatingPhraseTimer);
      state.generatingPhraseTimer = null;
    }
    els.recipeGeneratingOverlay.classList.remove('hidden');
    let i = 0;
    if (els.recipeGeneratingText) els.recipeGeneratingText.textContent = GENERATING_PHRASES[0];
    state.generatingPhraseTimer = setInterval(() => {
      i = (i + 1) % GENERATING_PHRASES.length;
      if (els.recipeGeneratingText) els.recipeGeneratingText.textContent = GENERATING_PHRASES[i];
    }, 1500);
  }

  function hideRecipeGeneratingOverlay() {
    if (state.generatingPhraseTimer) {
      clearInterval(state.generatingPhraseTimer);
      state.generatingPhraseTimer = null;
    }
    if (els.recipeGeneratingOverlay) els.recipeGeneratingOverlay.classList.add('hidden');
  }

  // Picks which style to actually show given the user's upfront pick, and
  // returns a notice to display when that pick couldn't be honored (e.g. the
  // AI judged this bean unsuited for iced, so only "hot" came back).
  function resolveRecipeStyleForIntent(recipeData, desiredStyleKey) {
    const recipes = (recipeData && recipeData.recipes) || {};
    if (recipes[desiredStyleKey]) {
      return { style: desiredStyleKey, notice: null };
    }
    if (desiredStyleKey === 'iced_half_shaken') {
      return {
        style: 'hot',
        notice: "This bean's profile doesn't suit an iced brew, so here's the hot recipe instead."
      };
    }
    // Desired hot but somehow missing (shouldn't normally happen) — fall back
    // to whatever the payload actually offers.
    const fallbackKey = Object.keys(recipes)[0];
    return { style: fallbackKey || 'hot', notice: null };
  }

  function renderGenerationNotice(message) {
    if (!els.generationNotice) return;
    if (!message) {
      els.generationNotice.classList.add('hidden');
      els.generationNotice.textContent = '';
      return;
    }
    els.generationNotice.classList.remove('hidden');
    els.generationNotice.textContent = message;
  }

  async function generateRecipe(forceAi = false) {
    const bean = getSelectedHelperBean();

    if (!bean) {
      if (els.recipeStatus) {
        els.recipeStatus.textContent = 'Select a bean first.';
      }
      setStatus('Select a bean first.', 'warn');
      return;
    }

    const desiredStyleKey = state.brewIntent === 'iced' ? 'iced_half_shaken' : 'hot';
    const lockedRecipe = getLockedRecipeFromBean(bean);
    const isLocked = !!bean.recipe_locked;

    showRecipeGeneratingOverlay();

    if (isLocked && lockedRecipe && !forceAi) {
      setButtonsBusy([els.generateRecipeBtn, els.forceRegenerateBtn], true);
      // Instant (no network call), but keep the overlay's minimum beat so it
      // doesn't just flash — a locked recipe still deserves a moment of
      // visible feedback rather than an instant content swap.
      await new Promise((resolve) => setTimeout(resolve, 350));

      state.currentRecipeData = normalizeRecipeDataShape(lockedRecipe);
      const resolved = resolveRecipeStyleForIntent(state.currentRecipeData, desiredStyleKey);
      state.currentRecipeStyle = resolved.style;
      state.autofillPreference = 'recipe';
      state.recipeIsFreshProposal = false;
      renderGenerationNotice(resolved.notice);
      renderRecipeOutput();
      refillBrewLogForm();
      updateLockUi();
      hideRecipeGeneratingOverlay();
      setButtonsBusy([els.generateRecipeBtn, els.forceRegenerateBtn], false);
      setRecipeEngineStatus('This bean is locked to its ideal recipe. AI generation was skipped.', 'success');
      if (els.recipeStatus) els.recipeStatus.textContent = 'Loaded locked recipe.';
      setStatus('Loaded locked recipe.', 'success');
      return;
    }

    const beanData = {
      id: bean.id,
      bean: bean.bean || bean.name || '',
      name: bean.bean || bean.name || '',
      roaster: bean.roaster || '',
      origin_country: bean.origin_country || '',
      origin_region: bean.origin_region || '',
      purchase_country: bean.purchase_country || '',
      variety: bean.variety || '',
      producer: bean.producer || '',
      farm: bean.farm || '',
      altitude: bean.altitude || '',
      process: bean.process || '',
      roast: bean.roast || '',
      notes: bean.notes || '',
      tags: bean.tags || [],
      photo_text: bean.photo_text || '',
      recipe_locked: bean.recipe_locked,
      locked_recipe_json: bean.locked_recipe_json || ''
    };

    try {
      if (els.recipeStatus) {
        els.recipeStatus.textContent = 'Generating recipe…';
      }
      setStatus('Generating recipe…', 'info');
      setButtonsBusy([els.generateRecipeBtn, els.forceRegenerateBtn], true);

      const response = await fetchJson(resolveScriptUrl(), {
        method: 'POST',
        body: {
          action: 'generateRecipe',
          beanData,
          latestLog: getLatestLog(),
          forceAi: !!forceAi
        }
      });

      state.currentRecipeData = normalizeRecipeDataShape(response.data || null);
      const resolved = resolveRecipeStyleForIntent(state.currentRecipeData, desiredStyleKey);
      state.currentRecipeStyle = resolved.style;
      state.autofillPreference = 'recipe';
      state.recipeIsFreshProposal = !!forceAi || !getSelectedHelperBean() || !getSelectedHelperBean().recipe_locked;
      renderGenerationNotice(resolved.notice);
      renderRecipeOutput();
      refillBrewLogForm();
      updateLockUi();

      const meta = state.currentRecipeData && state.currentRecipeData.meta ? state.currentRecipeData.meta : null;
      if (meta && meta.source === 'fallback') {
        setRecipeEngineStatus(meta.message || 'Fallback recipe used because AI was unavailable.', 'warn');
      } else if (meta && meta.source === 'locked') {
        setRecipeEngineStatus(meta.message || 'Locked recipe loaded.', 'success');
      } else if (meta && meta.source === 'ai') {
        setRecipeEngineStatus('Recipe generated with AI from your brew feedback. Not locked yet.', 'success');
      } else {
        setRecipeEngineStatus('Recipe generated.', 'success');
      }

      if (els.recipeStatus) {
        els.recipeStatus.textContent = 'Recipe ready.';
      }
      setStatus('Recipe generated.', 'success');
    } catch (error) {
      renderGenerationNotice(null);
      if (els.recipeStatus) {
        els.recipeStatus.textContent = error.message || 'Recipe generation failed.';
      }
      setRecipeEngineStatus(error.message || 'Recipe generation failed.', 'error');
      setStatus(error.message || 'Recipe generation failed.', 'error');
    } finally {
      setButtonsBusy([els.generateRecipeBtn, els.forceRegenerateBtn], false);
      hideRecipeGeneratingOverlay();
      updateLockUi();
    }
  }

  function createEmptyPhotoEntry() {
    return {
      fileId: '',
      fileName: '',
      driveLink: '',
      previewDataUrl: '',
      uploadDataUrl: '',
      photoText: '',
      ocrStatus: '',
      ocrSource: '',
      isDefault: false
    };
  }

  function resetUploadedPhotos() {
    state.uploadedPhotos = [];
  }

  function getDefaultPhotoEntry() {
    return state.uploadedPhotos.find((p) => p.isDefault) || state.uploadedPhotos[0] || null;
  }

  // Keeps exactly one entry flagged default at all times (the first photo
  // added becomes default automatically; after that it's a deliberate tap).
  function ensureDefaultPhotoFlag() {
    if (!state.uploadedPhotos.length) return;
    if (!state.uploadedPhotos.some((p) => p.isDefault)) {
      state.uploadedPhotos[0].isDefault = true;
    }
  }

  function setDefaultPhotoIndex(index) {
    state.uploadedPhotos.forEach((p, i) => {
      p.isDefault = i === index;
    });
    renderBeanAvatar();
    renderPhotoMeta();
  }

  function removePhotoAtIndex(index) {
    state.uploadedPhotos.splice(index, 1);
    ensureDefaultPhotoFlag();
    renderBeanAvatar();
    renderPhotoMeta();
  }

  function renderBeanAvatar() {
    if (!els.beanAvatar) return;

    const slots = [];
    for (let i = 0; i < MAX_BEAN_PHOTOS; i++) {
      const photo = state.uploadedPhotos[i];

      if (!photo) {
        slots.push(`
          <button type="button" class="bean-photo-slot bean-photo-slot--empty" data-add-photo-slot="true">
            <span class="bean-photo-slot__icon" aria-hidden="true">📷</span>
            <span class="bean-photo-slot__label">${i === 0 ? 'Add photo' : 'Add more'}</span>
          </button>
        `);
        continue;
      }

      const defaultBadge = photo.isDefault
        ? `<span class="bean-photo-slot__default-badge" title="Shows in your bean library">★ Default</span>`
        : `<button type="button" class="bean-photo-slot__star" data-set-default-index="${i}" title="Set as default photo">☆</button>`;

      const chipMap = {
        compressing: ['Shrinking…', 'is-working'],
        ready: ['Ready', ''],
        uploading: ['Uploading…', 'is-working'],
        reading: ['Reading label…', 'is-working'],
        done: ['Read ✓', 'is-done'],
        empty: ['No text found', 'is-error'],
        error: ['Failed', 'is-error']
      };
      const chip = chipMap[photo.stage];
      const chipHtml = chip ? `<span class="bean-photo-slot__chip ${chip[1]}">${chip[0]}</span>` : '';

      slots.push(`
        <div class="bean-photo-slot bean-photo-slot--filled">
          ${photo.previewDataUrl ? `<img src="${escapeHtml(photo.previewDataUrl)}" alt="Bean photo ${i + 1}" />` : ''}
          ${chipHtml}
          ${defaultBadge}
          <button type="button" class="bean-photo-slot__remove" data-remove-photo-index="${i}" aria-label="Remove this photo">✕</button>
        </div>
      `);
    }

    els.beanAvatar.innerHTML = slots.join('');

    Array.from(els.beanAvatar.querySelectorAll('[data-add-photo-slot]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (els.beanPhotoCameraFile) {
          els.beanPhotoCameraFile.click();
        } else if (els.beanPhotoFile) {
          els.beanPhotoFile.click();
        }
      });
    });

    Array.from(els.beanAvatar.querySelectorAll('[data-set-default-index]')).forEach((btn) => {
      btn.addEventListener('click', () => setDefaultPhotoIndex(Number(btn.dataset.setDefaultIndex)));
    });

    Array.from(els.beanAvatar.querySelectorAll('[data-remove-photo-index]')).forEach((btn) => {
      btn.addEventListener('click', () => removePhotoAtIndex(Number(btn.dataset.removePhotoIndex)));
    });
  }

  function renderPhotoMeta() {
    const count = state.uploadedPhotos.length;
    const defaultPhoto = getDefaultPhotoEntry();

    if (els.beanPhotoMeta) {
      if (count) {
        const savedCount = state.uploadedPhotos.filter((p) => p.driveLink).length;
        const parts = [`${count} photo${count === 1 ? '' : 's'}`];
        if (savedCount) parts.push(`${savedCount} saved to Drive`);
        els.beanPhotoMeta.textContent = parts.join(' · ');
      } else {
        els.beanPhotoMeta.textContent = 'No photos uploaded yet.';
      }
    }

    if (els.ocrStatusLine) {
      const status = (defaultPhoto && defaultPhoto.ocrStatus) || 'not run yet';
      const source = defaultPhoto && defaultPhoto.ocrSource ? ` (${defaultPhoto.ocrSource})` : '';
      els.ocrStatusLine.textContent = `OCR (default photo): ${status}${source}`;

      els.ocrStatusLine.classList.remove('ocr-status--neutral', 'ocr-status--success', 'ocr-status--warn');
      if (status === 'ok') {
        els.ocrStatusLine.classList.add('ocr-status--success');
      } else if (status === 'empty' || status === 'missing_api_key') {
        els.ocrStatusLine.classList.add('ocr-status--warn');
      } else {
        els.ocrStatusLine.classList.add('ocr-status--neutral');
      }
    }

    if (els.beanPhotoText) {
      els.beanPhotoText.value = (defaultPhoto && defaultPhoto.photoText) || '';
    }
  }

  function renderBeanTagsPreview() {
    if (!els.beanTagsPreview) return;

    if (!state.beanTags.length) {
      els.beanTagsPreview.innerHTML = `<div class="tags-empty">No tags added yet.</div>`;
      return;
    }

    els.beanTagsPreview.innerHTML = state.beanTags.map((tag, index) => `
      <button type="button" class="tag-pill tag-pill--removable" data-tag-index="${index}">
        ${escapeHtml(tag)} <span aria-hidden="true">×</span>
      </button>
    `).join('');

    Array.from(els.beanTagsPreview.querySelectorAll('[data-tag-index]')).forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.tagIndex);
        state.beanTags.splice(idx, 1);
        renderBeanTagsPreview();
      });
    });
  }

  function openBeanModal(bean = null) {
    state.modalMode = bean ? 'edit' : 'add';

    if (els.addBeanTitle) els.addBeanTitle.textContent = bean ? 'Edit bean' : 'Add bean';
    if (els.addBeanSubtitle) {
      els.addBeanSubtitle.textContent = bean
        ? 'Check the details, then save your changes.'
        : 'Snap the bag, we read and research it, you check it.';
    }
    state.researched = false;
    clearAiMarks();
    if (els.moreDetails) els.moreDetails.open = false;

    if (els.addBeanForm) els.addBeanForm.reset();
    state.beanTags = [];
    resetUploadedPhotos();

    if (bean) {
      if (els.beanId) els.beanId.value = bean.id || '';
      if (els.beanName) els.beanName.value = bean.bean || bean.name || '';
      if (els.beanRoaster) els.beanRoaster.value = bean.roaster || '';
      if (els.beanOriginCountry) els.beanOriginCountry.value = bean.origin_country || '';
      if (els.beanOriginRegion) els.beanOriginRegion.value = bean.origin_region || '';
      if (els.beanPurchaseCountry) els.beanPurchaseCountry.value = bean.purchase_country || '';
      if (els.beanVariety) els.beanVariety.value = bean.variety || '';
      if (els.beanProducer) els.beanProducer.value = bean.producer || '';
      if (els.beanFarm) els.beanFarm.value = bean.farm || '';
      if (els.beanAltitude) els.beanAltitude.value = bean.altitude || '';
      if (els.beanProcess) els.beanProcess.value = bean.process || '';
      if (els.beanRoast) els.beanRoast.value = bean.roast || '';
      if (els.beanNotes) els.beanNotes.value = bean.notes || '';

      state.beanTags = normalizeTags(bean.tags);

      // Prefer the multi-photo array; fall back to wrapping the legacy
      // singular fields into a one-item array for beans saved before
      // multi-photo existed — so old beans open exactly as before.
      let parsedPhotos = null;
      try {
        parsedPhotos = bean.photos_json ? JSON.parse(bean.photos_json) : null;
      } catch (error) {
        parsedPhotos = null;
      }

      if (Array.isArray(parsedPhotos) && parsedPhotos.length) {
        state.uploadedPhotos = parsedPhotos.slice(0, MAX_BEAN_PHOTOS).map((p) => ({
          fileId: p.fileId || p.file_id || '',
          fileName: p.fileName || p.file_name || '',
          driveLink: p.driveLink || p.drive_link || '',
          previewDataUrl: p.previewDataUrl || p.preview_data_url || '',
          uploadDataUrl: '',
          photoText: p.photoText || p.photo_text || '',
          ocrStatus: (p.photoText || p.photo_text) ? 'ok' : 'not run yet',
          ocrSource: (p.photoText || p.photo_text) ? 'saved' : '',
          isDefault: !!(p.isDefault || p.is_default)
        }));
        ensureDefaultPhotoFlag();
      } else if (bean.photo_file_id || bean.photo_preview_data_url || bean.photo_text) {
        state.uploadedPhotos = [{
          fileId: bean.photo_file_id || '',
          fileName: bean.photo_file_name || '',
          driveLink: bean.photo_drive_link || '',
          previewDataUrl: bean.photo_preview_data_url || '',
          uploadDataUrl: '',
          photoText: bean.photo_text || '',
          ocrStatus: bean.photo_text ? 'ok' : 'not run yet',
          ocrSource: bean.photo_text ? 'saved' : '',
          isDefault: true
        }];
      }
    } else if (els.beanId) {
      els.beanId.value = '';
    }

    renderBeanTagsPreview();
    renderBeanAvatar();
    renderPhotoMeta();
    setAddStep(bean ? 3 : 1);
    updateReviewSummary();

    if (els.researchStatus) {
      els.researchStatus.textContent = '';
    }
    if (els.researchSourceNote) {
      els.researchSourceNote.classList.add('hidden');
      els.researchSourceNote.textContent = '';
    }

    if (els.addBeanModal) {
      els.addBeanModal.classList.remove('hidden');
      els.addBeanModal.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('modal-open');
  }

  function closeBeanModal() {
    if (els.addBeanModal) {
      els.addBeanModal.classList.add('hidden');
      els.addBeanModal.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('modal-open');
  }

  function collectBeanFormData() {
    // Look up the bean actually being edited in the modal (by its hidden id field),
    // NOT the bean selected in the Recipe Helper. Using the helper selection here
    // could copy another bean's lock state and locked recipe onto this one.
    const editingId = els.beanId ? els.beanId.value.trim() : '';
    const editingBean = editingId
      ? state.beans.find((item) => item.id === editingId) || null
      : null;

    // Whichever photo is edited in the default field (typically edited via
    // the OCR textarea) wins for the default entry's text before saving.
    const defaultPhoto = getDefaultPhotoEntry();
    if (defaultPhoto && els.beanPhotoText) {
      defaultPhoto.photoText = els.beanPhotoText.value.trim();
    }

    const photosForSave = state.uploadedPhotos.map((p) => ({
      fileId: p.fileId || '',
      fileName: p.fileName || '',
      driveLink: p.driveLink || '',
      previewDataUrl: p.previewDataUrl || '',
      photoText: p.photoText || '',
      isDefault: !!p.isDefault
    }));

    return {
      id: els.beanId ? els.beanId.value.trim() : '',
      bean: els.beanName ? els.beanName.value.trim() : '',
      name: els.beanName ? els.beanName.value.trim() : '',
      roaster: els.beanRoaster ? els.beanRoaster.value.trim() : '',
      origin_country: els.beanOriginCountry ? els.beanOriginCountry.value.trim() : '',
      origin_region: els.beanOriginRegion ? els.beanOriginRegion.value.trim() : '',
      purchase_country: els.beanPurchaseCountry ? els.beanPurchaseCountry.value.trim() : '',
      variety: els.beanVariety ? els.beanVariety.value.trim() : '',
      producer: els.beanProducer ? els.beanProducer.value.trim() : '',
      farm: els.beanFarm ? els.beanFarm.value.trim() : '',
      altitude: els.beanAltitude ? els.beanAltitude.value.trim() : '',
      process: els.beanProcess ? els.beanProcess.value.trim() : '',
      roast: els.beanRoast ? els.beanRoast.value.trim() : '',
      notes: els.beanNotes ? els.beanNotes.value.trim() : '',
      tags: uniqueStrings(state.beanTags.slice()),
      // Legacy singular fields always mirror the default photo, so any code
      // (current or future) that only knows about one photo still works.
      photo_file_id: (defaultPhoto && defaultPhoto.fileId) || '',
      photo_file_name: (defaultPhoto && defaultPhoto.fileName) || '',
      photo_drive_link: (defaultPhoto && defaultPhoto.driveLink) || '',
      photo_preview_data_url: (defaultPhoto && defaultPhoto.previewDataUrl) || '',
      photo_text: (defaultPhoto && defaultPhoto.photoText) || '',
      photos_json: JSON.stringify(photosForSave),
      recipe_locked: editingBean ? !!editingBean.recipe_locked : false,
      locked_recipe_json: editingBean ? editingBean.locked_recipe_json || '' : ''
    };
  }

  const BASIC_FIELD_IDS = ['beanName', 'beanRoaster', 'beanOriginCountry', 'beanProcess', 'beanRoast'];

  function fieldWrap(id) {
    return document.querySelector(`.field[data-field="${id}"]`);
  }

  function clearAiMarks() {
    BASIC_FIELD_IDS.forEach((id) => {
      const wrap = fieldWrap(id);
      if (!wrap) return;
      wrap.classList.remove('is-ai');
      const tag = wrap.querySelector('.ai-tag');
      if (tag) tag.classList.add('hidden');
    });
  }

  function setAiMark(id, on) {
    const wrap = fieldWrap(id);
    if (!wrap) return;
    wrap.classList.toggle('is-ai', !!on);
    const tag = wrap.querySelector('.ai-tag');
    if (tag) tag.classList.toggle('hidden', !on);
  }

  function updateReviewSummary() {
    const filled = BASIC_FIELD_IDS.filter((id) => els[id] && els[id].value.trim()).length;

    BASIC_FIELD_IDS.forEach((id) => {
      const wrap = fieldWrap(id);
      const note = wrap ? wrap.querySelector('.field-note') : null;
      if (note) note.classList.toggle('hidden', !(state.researched && els[id] && !els[id].value.trim()));
    });

    if (!els.reviewSummary) return;
    let text;
    if (state.researched) {
      if (filled === BASIC_FIELD_IDS.length) text = 'Found all 5 basics. Check them, then save.';
      else if (filled === 0) text = 'Nothing readable on the label. Fill in what you know, then save.';
      else text = `Found ${filled} of 5 basics. Check them, then save.`;
    } else if (state.modalMode === 'edit') {
      text = 'Check the details, then save your changes.';
    } else {
      text = `Fill in the basics, then save. (${filled} of 5 so far)`;
    }
    els.reviewSummary.textContent = text;
    els.reviewSummary.classList.toggle('is-all', state.researched && filled === BASIC_FIELD_IDS.length);
  }

  function setAddStep(step) {
    state.addStep = step;

    if (els.addSteps) {
      Array.from(els.addSteps.querySelectorAll('[data-add-step]')).forEach((li) => {
        const n = Number(li.dataset.addStep);
        li.classList.toggle('is-active', n === step);
        li.classList.toggle('is-done', n < step);
      });
    }

    if (els.snapSection) els.snapSection.dataset.step = String(step);
    if (els.researchPanel) els.researchPanel.classList.toggle('hidden', step !== 2);
    if (els.reviewSection) els.reviewSection.classList.toggle('hidden', step !== 3);
    if (els.addSaveBar) els.addSaveBar.classList.toggle('hidden', step !== 3);
  }

  function applyResearchedBean(bean) {
    // Remember what was there so only genuinely AI-supplied values get the tag.
    const before = {};
    BASIC_FIELD_IDS.forEach((id) => { before[id] = els[id] ? els[id].value.trim() : ''; });

    if (els.beanName) els.beanName.value = bean.bean || bean.name || '';
    if (els.beanRoaster) els.beanRoaster.value = bean.roaster || '';
    if (els.beanOriginCountry) els.beanOriginCountry.value = bean.origin_country || '';
    if (els.beanOriginRegion) els.beanOriginRegion.value = bean.origin_region || '';
    if (els.beanPurchaseCountry) els.beanPurchaseCountry.value = bean.purchase_country || '';
    if (els.beanVariety) els.beanVariety.value = bean.variety || '';
    if (els.beanProducer) els.beanProducer.value = bean.producer || '';
    if (els.beanFarm) els.beanFarm.value = bean.farm || '';
    if (els.beanAltitude) els.beanAltitude.value = bean.altitude || '';
    if (els.beanProcess) els.beanProcess.value = bean.process || '';
    if (els.beanRoast) els.beanRoast.value = bean.roast || '';
    if (els.beanNotes) els.beanNotes.value = bean.notes || '';
    if (els.beanPhotoText) els.beanPhotoText.value = bean.photo_text || '';

    BASIC_FIELD_IDS.forEach((id) => {
      const now = els[id] ? els[id].value.trim() : '';
      setAiMark(id, !!now && now !== before[id]);
    });

    state.beanTags = uniqueStrings(normalizeTags(bean.tags));
    renderBeanTagsPreview();

    const defaultPhoto = getDefaultPhotoEntry();
    if (defaultPhoto) {
      defaultPhoto.photoText = bean.photo_text || defaultPhoto.photoText;
    }
    renderPhotoMeta();

    if (els.researchSourceNote) {
      if (bean.research_used_search) {
        els.researchSourceNote.textContent = '🔎 Enriched with a live web search for this bean.';
        els.researchSourceNote.classList.remove('hidden');
      } else {
        els.researchSourceNote.textContent = 'From bag text only — no matching web results found.';
        els.researchSourceNote.classList.remove('hidden');
      }
    }
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function setButtonsBusy(buttons, busy) {
    buttons.filter(Boolean).forEach((btn) => {
      btn.disabled = !!busy;
      btn.classList.toggle('is-busy', !!busy);
    });
  }

  // Phone cameras produce 10–50MB images; base64-encoding those makes uploads
  // slow/fragile and blows past Sheets' 50k-character cell limit. Downscale
  // before anything leaves the device.
  function resizeImageDataUrl(dataUrl, maxDimension, quality) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (error) {
          resolve(dataUrl); // Fall back to the original on any canvas failure.
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function syncSelectedPhotoPreview(file) {
    if (!file) return;

    if (state.uploadedPhotos.length >= MAX_BEAN_PHOTOS) {
      setStatus(`You can attach up to ${MAX_BEAN_PHOTOS} photos per bean.`, 'warn');
      return;
    }

    // Show the slot straight away with a "Shrinking…" chip so the tap feels heard.
    const entry = createEmptyPhotoEntry();
    entry.fileName = file.name;
    entry.stage = 'compressing';
    entry.ocrStatus = 'selected';
    entry.ocrSource = 'local';
    state.uploadedPhotos.push(entry);
    ensureDefaultPhotoFlag(); // first photo added becomes default automatically
    renderBeanAvatar();
    renderPhotoMeta();

    try {
      const originalDataUrl = await readFileAsDataUrl(file);
      // ~1600px is plenty for OCR on a bag label; ~480px thumbnail
      // is what we display and what gets stored in the sheet.
      const uploadDataUrl = await resizeImageDataUrl(originalDataUrl, 1600, 0.85);
      const previewDataUrl = await resizeImageDataUrl(uploadDataUrl, 480, 0.7);
      entry.previewDataUrl = previewDataUrl;
      entry.uploadDataUrl = uploadDataUrl;
      entry.stage = 'ready';
    } catch (error) {
      const idx = state.uploadedPhotos.indexOf(entry);
      if (idx !== -1) state.uploadedPhotos.splice(idx, 1);
      ensureDefaultPhotoFlag();
      renderBeanAvatar();
      renderPhotoMeta();
      setStatus('Could not read that photo. Try another one.', 'error');
      return;
    }

    renderBeanAvatar();
    renderPhotoMeta();

    const remaining = MAX_BEAN_PHOTOS - state.uploadedPhotos.length;
    if (els.researchStatus) {
      els.researchStatus.textContent = remaining > 0
        ? `Photo added (${state.uploadedPhotos.length}/${MAX_BEAN_PHOTOS}). Add another side, or tap Research bean.`
        : 'Photo added. Tap Research bean.';
    }
  }

  // Uploads every photo that's been picked but not yet sent to the backend
  // (i.e. has no fileId yet) — so Research Bean and Save Bean both work
  // whether you added one photo or all three.
  async function uploadPendingPhotos() {
    const pending = state.uploadedPhotos
      .map((photo, index) => ({ photo, index }))
      .filter(({ photo }) => !photo.fileId);

    if (!pending.length) return state.uploadedPhotos;

    let position = 0;
    for (const { photo, index } of pending) {
      const uploadDataUrl = photo.uploadDataUrl || photo.previewDataUrl;
      if (!uploadDataUrl) continue;

      // Each photo is its own request, so progress here is real. The server
      // does upload + OCR in one call; flip the chip to "Reading" after a beat.
      photo.stage = 'uploading';
      renderBeanAvatar();
      const readingTimer = setTimeout(() => {
        if (state.uploadedPhotos[index] === photo && photo.stage === 'uploading') {
          photo.stage = 'reading';
          renderBeanAvatar();
        }
      }, 1500);

      if (state.isResearchingBean) setResearchProgress(8 + (position / pending.length) * 34);
      position += 1;

      let response;
      try {
        response = await fetchJson(resolveScriptUrl(), {
          method: 'POST',
          body: {
            action: 'uploadBeanPhoto',
            previewDataUrl: uploadDataUrl,
            fileName: photo.fileName || `bean-photo-${index + 1}.jpg`
          }
        });
      } catch (error) {
        clearTimeout(readingTimer);
        photo.stage = 'error';
        renderBeanAvatar();
        throw error;
      }
      clearTimeout(readingTimer);

      const data = response.data || {};
      state.uploadedPhotos[index] = {
        ...photo,
        fileId: data.fileId || '',
        fileName: data.fileName || photo.fileName,
        driveLink: data.driveLink || '',
        photoText: data.photoText || photo.photoText || '',
        ocrStatus: data.ocrStatus || '',
        ocrSource: data.ocrSource || '',
        stage: (data.photoText || photo.photoText) ? 'done' : 'empty'
      };

      if (data.driveStatus && String(data.driveStatus).indexOf('failed') === 0) {
        setStatus(`Photo OCR ran, but the Drive upload failed (${data.driveStatus}). Check the photo folder in Settings.`, 'warn');
      }
      renderBeanAvatar();
    }

    renderPhotoMeta();
    return state.uploadedPhotos;
  }

  const RESEARCH_STEPS = ['Reading the label', 'Searching the web', 'Filling in details'];

  // The checklist is a guide to where we are: step 1 follows the real photo
  // uploads, step 2 is the real research call, and the jump to step 3 is
  // timed while that call is still running.
  function renderChecklist(activeIndex, allDone) {
    if (!els.researchChecklist) return;
    els.researchChecklist.innerHTML = RESEARCH_STEPS.map((label, i) => {
      let cls = '';
      let mark = '';
      if (allDone || i < activeIndex) {
        cls = 'is-done';
        mark = '✓';
      } else if (i === activeIndex) {
        cls = 'is-active';
      }
      return `<li class="${cls}"><span class="check-list__mark">${mark}</span><span>${label}</span></li>`;
    }).join('');
  }

  function setResearchProgress(percent) {
    if (els.researchBar) els.researchBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  async function researchBean() {
    if (state.isResearchingBean) return;

    state.isResearchingBean = true;
    setButtonsBusy([els.researchBeanBtn], true);
    setAddStep(2);
    renderChecklist(0, false);
    setResearchProgress(8);
    let stepTimer = null;

    try {
      await uploadPendingPhotos();
      renderChecklist(1, false);
      setResearchProgress(45);

      const beanData = collectBeanFormData();

      stepTimer = setTimeout(() => {
        renderChecklist(2, false);
        setResearchProgress(80);
      }, 9000);

      const response = await fetchJson(resolveScriptUrl(), {
        method: 'POST',
        body: { action: 'researchBean', beanData }
      });
      clearTimeout(stepTimer);
      stepTimer = null;

      const researchedBean = response.data && response.data.bean ? response.data.bean : null;
      if (!researchedBean) throw new Error('No researched bean returned.');

      renderChecklist(3, true);
      setResearchProgress(100);
      await new Promise((resolve) => setTimeout(resolve, 450));

      applyResearchedBean(researchedBean);
      state.researched = true;
      setAddStep(3);
      updateReviewSummary();
      if (els.researchStatus) els.researchStatus.textContent = '';
      cue('saved');
    } catch (error) {
      if (stepTimer) clearTimeout(stepTimer);
      const message = humanizeError(error.message || 'Research failed.');
      setAddStep(1);
      if (els.researchStatus) {
        els.researchStatus.textContent = `${message} You can tap Research bean to retry, or fill it in yourself.`;
      }
      setStatus(message, 'error');
    } finally {
      state.isResearchingBean = false;
      setButtonsBusy([els.researchBeanBtn], false);
    }
  }

  async function saveBean(event) {
    event.preventDefault();

    const beanData = collectBeanFormData();
    const action = beanData.id ? 'updateBean' : 'saveBean';

    try {
      setStatus(beanData.id ? 'Updating bean…' : 'Saving bean…', 'info');
      setButtonsBusy([els.saveBeanBtn], true);
      const response = await fetchJson(resolveScriptUrl(), {
        method: 'POST',
        body: { action, beanData }
      });

      const savedBean = response.data && response.data.bean ? response.data.bean : null;
      if (!savedBean) throw new Error('Bean save did not return a bean.');

      closeBeanModal();
      await loadBeans();

      if (state.selectedBeanId === savedBean.id) {
        if (els.helperBeanSelect) els.helperBeanSelect.value = state.selectedBeanId;
        syncHelperBeanSummary();
      }

      if (!beanData.id) state.openBeanId = savedBean.id;
      renderBeanList();
      setStatus(beanData.id ? 'Bean updated.' : 'Bean saved.', 'success');
      playWin('bean', beanData.id ? 'Bean updated' : 'Bean saved');
    } catch (error) {
      setStatus(error.message || 'Could not save bean.', 'error');
    } finally {
      setButtonsBusy([els.saveBeanBtn], false);
    }
  }

  function handleTagInputKeydown(event) {
    if (event.key !== 'Enter' && event.key !== ',') return;

    event.preventDefault();
    const raw = els.beanTagInput ? els.beanTagInput.value.trim() : '';
    if (!raw) return;

    const additions = raw.split(',').map((item) => item.trim()).filter(Boolean);
    state.beanTags = uniqueStrings(state.beanTags.concat(additions));
    if (els.beanTagInput) els.beanTagInput.value = '';
    renderBeanTagsPreview();
  }

  function handleTagInputBlur() {
    const raw = els.beanTagInput ? els.beanTagInput.value.trim() : '';
    if (!raw) return;

    const additions = raw.split(',').map((item) => item.trim()).filter(Boolean);
    state.beanTags = uniqueStrings(state.beanTags.concat(additions));
    if (els.beanTagInput) els.beanTagInput.value = '';
    renderBeanTagsPreview();
  }

  // ============================================================
  // Brew Mode: guided timer (or a plain instruction sheet when it's off)
  // ============================================================
  const bm = {
    open: false,
    plan: null,
    recipe: null,
    styleKey: 'hot',
    phase: 'idle', // ready | run | shaker | done
    readyEnd: 0,
    lastCount: 0,
    t0: 0,
    timer: null,
    lastKey: '',
    doneSeconds: 0
  };

  // Turn the recipe into timed steps. Mirrors renderPoursHtml: undo cumulative
  // scale readings if the AI sent them, then condense to at most 3 pours.
  function buildBrewPlan(recipe, styleKey) {
    const structured = normalizePours(recipe.pours).filter((pour) => {
      return (pour.start || pour.end || pour.water_g) && !(pour.text && !pour.start && !pour.end && !pour.water_g);
    });
    const target = Number(recipe.hot_water_g || recipe.water_total_g) || 0;
    const amounts = structured.map((pour) => Number(pour.water_g) || 0);
    const sum = amounts.reduce((acc, value) => acc + value, 0);
    const nonDecreasing = amounts.every((value, i) => i === 0 || value >= amounts[i - 1]);
    const alreadyCumulative = target > 0
      && amounts.length > 1
      && nonDecreasing
      && Math.abs(amounts[amounts.length - 1] - target) <= 2
      && sum > target * 1.2;

    let cumulative = 0;
    let entries = structured.map((pour) => {
      const amount = Number(pour.water_g) || 0;
      let addition;
      if (alreadyCumulative) {
        addition = amount - cumulative;
        cumulative = amount;
      } else {
        addition = amount;
        cumulative += amount;
      }
      return { start: pour.start, end: pour.end, addition };
    });

    if (entries.length > 3) {
      const tail = entries.slice(2);
      entries = entries.slice(0, 2).concat([{
        start: tail[0].start,
        end: tail[tail.length - 1].end || tail[tail.length - 1].start,
        addition: tail.reduce((acc, e) => acc + e.addition, 0)
      }]);
    }

    const names = ['Bloom', 'First pour', 'Second pour'];
    let total = 0;
    let prevEnd = 0;
    const pours = entries.map((entry, i) => {
      total += entry.addition;
      let startS = parseClock(entry.start);
      if (startS === null) startS = i === 0 ? 0 : prevEnd + 15;
      let endS = parseClock(entry.end);
      if (endS === null || endS <= startS) endS = startS + 30;
      prevEnd = endS;
      return { label: names[i] || `Pour ${i + 1}`, startS, endS, add: entry.addition, total };
    });

    const lastEnd = pours.length ? pours[pours.length - 1].endS : 0;
    let drawdownS = null;
    const clocks = String(recipe.target_time || '').match(/\d+:\d{2}/g);
    if (clocks && clocks.length) drawdownS = parseClock(clocks[clocks.length - 1]);
    if (!drawdownS || drawdownS <= lastEnd) drawdownS = Math.max(lastEnd + 60, 180);

    const iced = String(styleKey || '').indexOf('iced') !== -1;
    const shakerText = iced ? String(recipe.finish || '').trim() : '';
    const shakerIce = iced ? Number(recipe.shaker_ice_g) || 0 : 0;

    return {
      pours,
      drawdownS,
      drawdownLabel: formatClock(drawdownS),
      shaker: iced && (shakerText || shakerIce) ? { text: shakerText, ice: shakerIce } : null
    };
  }

  function bmPhaseAt(e) {
    const pours = bm.plan.pours;
    for (let i = 0; i < pours.length; i += 1) {
      const pour = pours[i];
      if (e < pour.startS) return { key: `rest${i}`, kind: 'rest', idx: i, pour, until: pour.startS };
      if (e < pour.endS) return { key: `pour${i}`, kind: 'pour', idx: i, pour, until: pour.endS };
    }
    return { key: 'drawdown', kind: 'drawdown', idx: pours.length, until: bm.plan.drawdownS };
  }

  function bmSetDots(currentIndex, allDone) {
    if (!els.bmDots || !bm.plan) return;
    const count = bm.plan.pours.length + 1 + (bm.plan.shaker ? 1 : 0);
    let html = '';
    for (let i = 0; i < count; i += 1) {
      const cls = allDone || i < currentIndex ? 'is-done' : (i === currentIndex ? 'is-now' : '');
      html += `<i class="${cls}"></i>`;
    }
    els.bmDots.innerHTML = html;
  }

  function bmSetBar(fraction) {
    if (els.bmBar) els.bmBar.style.width = `${Math.round(Math.max(0, Math.min(1, fraction)) * 100)}%`;
  }

  function bmShow(parts) {
    if (els.bmPhase) els.bmPhase.textContent = parts.phase || '';
    if (els.bmClock) els.bmClock.textContent = parts.clock || '';
    if (els.bmTarget) els.bmTarget.textContent = parts.target || '';
    if (els.bmSub) els.bmSub.textContent = parts.sub || '';
    if (els.bmNext) els.bmNext.textContent = parts.next || '';
    if (els.bmBarWrap) els.bmBarWrap.classList.toggle('hidden', parts.bar === undefined);
    if (parts.bar !== undefined) bmSetBar(parts.bar);
    if (els.brewMode && parts.data) els.brewMode.dataset.phase = parts.data;
  }

  function bmButtons(primary, secondary) {
    if (els.bmPrimary) {
      els.bmPrimary.classList.toggle('hidden', !primary);
      if (primary) els.bmPrimary.textContent = primary;
    }
    if (els.bmSecondary) {
      els.bmSecondary.classList.toggle('hidden', !secondary);
      if (secondary) els.bmSecondary.textContent = secondary;
    }
  }

  function bmFlash() {
    if (!els.brewMode || document.documentElement.dataset.anim !== 'full') return;
    els.brewMode.classList.remove('is-flash');
    void els.brewMode.offsetWidth;
    els.brewMode.classList.add('is-flash');
  }

  function bmOpenShell(sheetMode) {
    bm.open = true;
    if (!els.brewMode) return;
    els.brewMode.classList.remove('hidden');
    els.brewMode.classList.toggle('brewmode--sheet', !!sheetMode);
    if (els.bmStage) els.bmStage.classList.toggle('hidden', !!sheetMode);
    if (els.bmSheet) els.bmSheet.classList.toggle('hidden', !sheetMode);
    if (els.bmDots) els.bmDots.classList.toggle('hidden', !!sheetMode);
    const bean = getSelectedHelperBean();
    if (els.bmTitle) els.bmTitle.textContent = bean ? (bean.bean || 'Brew') : 'Brew';
    if (state.wakeLockWanted) requestWakeLock();
  }

  function openBrewMode(recipe) {
    bm.recipe = recipe;
    bm.styleKey = state.currentRecipeStyle;
    bm.plan = buildBrewPlan(recipe, bm.styleKey);
    bm.phase = 'ready';
    bm.readyEnd = Date.now() + 5000;
    bm.lastCount = 0;
    bm.lastKey = '';
    bm.doneSeconds = 0;
    bmOpenShell(false);
    bmSetDots(0, false);
    bmButtons('Start now', null);
    cue('start');
    if (bm.timer) clearInterval(bm.timer);
    bm.timer = setInterval(bmTick, 100);
    bmTick();
  }

  function bmBeginRun() {
    bm.phase = 'run';
    bm.t0 = Date.now();
    bm.lastKey = '';
    bmButtons(null, null);
    bmTick();
  }

  function bmTick() {
    if (!bm.open || !bm.plan) return;
    const now = Date.now();

    if (bm.phase === 'ready') {
      const left = Math.ceil((bm.readyEnd - now) / 1000);
      if (left <= 0) {
        bmBeginRun();
        return;
      }
      if (left !== bm.lastCount) {
        bm.lastCount = left;
        if (left <= 3) beep(600, 80);
      }
      const recipe = bm.recipe || {};
      const bits = [
        recipe.grind ? `Grind ${String(recipe.grind).split(/\s+on\s+/i)[0]}` : '',
        recipe.dose_g ? `${recipe.dose_g} g coffee` : '',
        recipe.water_temp_c ? `${recipe.water_temp_c}°C water` : ''
      ].filter(Boolean);
      bmShow({
        phase: 'Get ready',
        clock: String(left),
        target: bm.plan.pours.length ? `First: pour to ${bm.plan.pours[0].total} g` : '',
        sub: bits.join(' · '),
        next: 'Rinse the filter, add the coffee, zero the scale.',
        data: 'rest'
      });
      return;
    }

    if (bm.phase !== 'run') return;

    const e = (now - bm.t0) / 1000;
    const ph = bmPhaseAt(e);
    const pours = bm.plan.pours;

    if (ph.key !== bm.lastKey) {
      bm.lastKey = ph.key;
      cue(ph.kind === 'drawdown' ? 'drawdown' : ph.kind);
      bmFlash();
      bmSetDots(ph.kind === 'drawdown' ? pours.length : ph.idx, false);
      bmButtons(ph.kind === 'drawdown' ? 'Dripper is done' : null, null);
    }

    const clock = formatClock(Math.floor(e));

    if (ph.kind === 'pour') {
      const pour = ph.pour;
      const span = Math.max(1, pour.endS - pour.startS);
      const nextPour = pours[ph.idx + 1];
      bmShow({
        phase: pour.label,
        clock,
        target: `Pour to ${pour.total} g`,
        sub: `+${pour.add} g · ${Math.max(0, Math.ceil(ph.until - e))}s left`,
        next: nextPour
          ? `Next: rest, then ${nextPour.label} to ${nextPour.total} g at ${formatClock(nextPour.startS)}`
          : `Next: drawdown, should finish by ${bm.plan.drawdownLabel}`,
        bar: (e - pour.startS) / span,
        data: 'pour'
      });
    } else if (ph.kind === 'rest') {
      const from = ph.idx > 0 ? pours[ph.idx - 1].endS : 0;
      const span = Math.max(1, ph.until - from);
      bmShow({
        phase: 'Rest',
        clock,
        target: 'Let it sit',
        sub: `${ph.pour.label} to ${ph.pour.total} g in ${Math.max(0, Math.ceil(ph.until - e))}s`,
        next: '',
        bar: (e - from) / span,
        data: 'rest'
      });
    } else {
      const lastEnd = pours.length ? pours[pours.length - 1].endS : 0;
      const span = Math.max(1, bm.plan.drawdownS - lastEnd);
      const left = Math.ceil(bm.plan.drawdownS - e);
      bmShow({
        phase: 'Drawdown',
        clock,
        target: 'No more pours',
        sub: left > 0
          ? `Should finish by ${bm.plan.drawdownLabel} · ${left}s left`
          : `Past ${bm.plan.drawdownLabel}. Tap when the water has drained.`,
        next: bm.plan.shaker ? 'Next: shake it over ice' : '',
        bar: (e - lastEnd) / span,
        data: 'drawdown'
      });
    }
  }

  function bmFinishDrawdown() {
    if (bm.phase !== 'run') return;
    bm.doneSeconds = Math.round((Date.now() - bm.t0) / 1000);
    if (bm.timer) clearInterval(bm.timer);
    bm.timer = null;

    if (bm.plan.shaker) {
      bm.phase = 'shaker';
      bmSetDots(bm.plan.pours.length + 1, false);
      cue('shaker');
      const ice = bm.plan.shaker.ice;
      bmShow({
        phase: 'Shake it',
        clock: formatClock(bm.doneSeconds),
        target: ice ? `Shaker ice ${ice} g` : 'Add shaker ice',
        sub: bm.plan.shaker.text || 'Pour the coffee over fresh ice in a shaker and shake until cold.',
        next: 'Brew time is locked in.',
        data: 'rest'
      });
      if (els.bmBarWrap) els.bmBarWrap.classList.add('hidden');
      bmButtons('Shaken, finish', null);
    } else {
      bmShowDone();
    }
  }

  function bmShowDone() {
    bm.phase = 'done';
    bmSetDots(0, true);
    cue('done');
    bmShow({
      phase: 'Brew complete',
      clock: formatClock(bm.doneSeconds),
      target: 'Brew time',
      sub: 'You can adjust the time in the log if the timer started late.',
      next: '',
      data: 'done'
    });
    if (els.bmBarWrap) els.bmBarWrap.classList.add('hidden');
    bmButtons('Log this brew', 'Close');
    playWin('kettle', 'Brew finished');
  }

  function closeBrewMode(skipConfirm) {
    if (!bm.open) return true;
    if (!skipConfirm && (bm.phase === 'run' || bm.phase === 'ready')) {
      if (!window.confirm('Stop this brew?')) return false;
    }
    if (bm.timer) clearInterval(bm.timer);
    bm.timer = null;
    bm.open = false;
    bm.phase = 'idle';
    if (els.brewMode) els.brewMode.classList.add('hidden');
    return true;
  }

  function bmGoToLog(seconds) {
    closeBrewMode(true);
    if (seconds && els.brewTime) els.brewTime.value = formatClock(seconds);
    if (els.brewFormCard) els.brewFormCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (seconds) setBrewLogStatus('Brew time filled in from your timer. Add notes, then save.', 'success');
    setTimeout(() => { if (els.brewNotes) els.brewNotes.focus({ preventScroll: true }); }, 500);
  }

  function openBrewSheet(recipe) {
    const plan = buildBrewPlan(recipe, state.currentRecipeStyle);
    bm.plan = plan;
    bm.phase = 'sheet';

    const rows = [];
    const grind = String(recipe.grind || '');
    if (grind) rows.push(['Grind', grind]);
    if (recipe.dose_g) rows.push(['Coffee', `${recipe.dose_g} g`]);
    if (recipe.water_total_g) rows.push(['Water', `${recipe.hot_water_g || recipe.water_total_g} g${recipe.water_temp_c ? ` at ${recipe.water_temp_c}°C` : ''}`]);
    plan.pours.forEach((pour) => {
      rows.push([`${formatClock(pour.startS)}–${formatClock(pour.endS)}`, `${pour.label}: pour to ${pour.total} g (+${pour.add} g)`]);
    });
    rows.push(['Drawdown', `No more pours. Should finish by ${plan.drawdownLabel}.`]);
    if (plan.shaker) {
      rows.push(['Then', [plan.shaker.ice ? `Shaker ice ${plan.shaker.ice} g.` : '', plan.shaker.text].filter(Boolean).join(' ')]);
    }

    if (els.bmSheet) {
      els.bmSheet.innerHTML = `<ul class="sheet-list">${rows.map(([k, v]) => `<li><b>${escapeHtml(k)}</b><span>${escapeHtml(v)}</span></li>`).join('')}</ul>`;
    }
    bmOpenShell(true);
    bmButtons('Log this brew', null);
  }

  function startBrew() {
    const recipe = getCurrentRecipe();
    if (!recipe) {
      setStatus('Generate a recipe first.', 'warn');
      return;
    }
    if (prefs.brewMode) openBrewMode(recipe);
    else openBrewSheet(recipe);
  }

  function handleBmPrimary() {
    if (bm.phase === 'ready') bmBeginRun();
    else if (bm.phase === 'run') bmFinishDrawdown();
    else if (bm.phase === 'shaker') bmShowDone();
    else if (bm.phase === 'done') bmGoToLog(bm.doneSeconds);
    else if (bm.phase === 'sheet') bmGoToLog(0);
  }

  function bindEvents() {
    els.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setView(btn.dataset.view || 'library');
      });
    });

    if (els.beanSearchInput) {
      els.beanSearchInput.addEventListener('input', filterAndRenderBeans);
    }

    if (els.helperBeanSelect) {
      els.helperBeanSelect.addEventListener('change', async () => {
        const nextId = els.helperBeanSelect.value || '';
        const changed = state.selectedBeanId !== nextId;
        state.selectedBeanId = nextId;
        state.brewIntentTouched = false;
        state.icedOverride = false;
        if (changed) clearRecipeForBeanChange();
        syncHelperBeanSummary();
        await loadLogsForSelectedBean();
      });
    }

    if (els.generateRecipeBtn) {
      els.generateRecipeBtn.addEventListener('click', () => generateRecipe(false));
    }

    if (els.lockToggleBtn) {
      els.lockToggleBtn.addEventListener('click', toggleRecipeLock);
    }

    if (els.forceRegenerateBtn) {
      els.forceRegenerateBtn.addEventListener('click', () => generateRecipe(true));
    }

    if (els.brewLogForm) {
      els.brewLogForm.addEventListener('submit', saveBrewLog);
    }

    if (els.resetBrewLogBtn) {
      els.resetBrewLogBtn.addEventListener('click', () => {
        state.brewLogDraftId = '';
        if (els.brewLogId) els.brewLogId.value = '';
        if (els.brewLogFormTitle) els.brewLogFormTitle.textContent = 'Log this brew';
        if (els.cancelBrewLogEditBtn) els.cancelBrewLogEditBtn.classList.add('hidden');
        if (els.brewLogForm) els.brewLogForm.reset();
        refillBrewLogForm();
      });
    }

    if (els.cancelBrewLogEditBtn) {
      els.cancelBrewLogEditBtn.addEventListener('click', resetBrewLogForm);
    }

    if (els.settingsForm) {
      els.settingsForm.addEventListener('submit', saveSettings);
    }

    if (els.settingsLocked) {
      els.settingsLocked.addEventListener('change', () => {
        if (!els.settingsLocked.checked) {
          const ok = window.confirm(
            'Unlock shared settings for editing?\n\nRemember to tick the lock again before saving so they stay protected.'
          );
          if (!ok) {
            els.settingsLocked.checked = true;
            return;
          }
        }
        state.settings.settingsLocked = els.settingsLocked.checked;
        applySettingsLockState();
      });
    }

    if (els.photoFolder) {
      els.photoFolder.addEventListener('input', updatePhotoFolderHint);
    }

    if (els.themeToggleBtn) {
      els.themeToggleBtn.addEventListener('click', toggleTheme);
    }

    if (els.wakeLockToggle) {
      els.wakeLockToggle.addEventListener('click', toggleWakeLockWanted);
    }

    Array.from(document.querySelectorAll('[data-brew-style]')).forEach((btn) => {
      btn.addEventListener('click', () => setBrewStyleValue(btn.dataset.brewStyle || 'hot'));
    });

    if (els.brewIntentToggle) {
      Array.from(els.brewIntentToggle.querySelectorAll('[data-brew-intent]')).forEach((btn) => {
        btn.addEventListener('click', () => {
          const wantsIced = btn.dataset.brewIntent === 'iced';
          if (wantsIced && icedIsBlocked()) {
            // Greyed out: explain instead of switching.
            if (els.icedNote) els.icedNote.classList.remove('hidden');
            vibrate(30);
            return;
          }
          state.brewIntent = wantsIced ? 'iced' : 'hot';
          state.brewIntentTouched = true;
          renderBrewIntentToggle();
        });
      });
    }

    if (els.beanSortSelect) {
      els.beanSortSelect.addEventListener('change', () => {
        state.beanSort = els.beanSortSelect.value || 'newest';
        filterAndRenderBeans();
      });
    }

    if (els.openAddBeanBtn) {
      els.openAddBeanBtn.addEventListener('click', () => openBeanModal());
    }

    if (els.sortToggleBtn && els.sortPop) {
      els.sortToggleBtn.addEventListener('click', () => {
        const open = els.sortPop.classList.toggle('hidden') === false;
        els.sortToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    if (els.tagsToggleBtn && els.tagFilterBar) {
      els.tagsToggleBtn.addEventListener('click', () => {
        const open = els.tagFilterBar.classList.toggle('hidden') === false;
        els.tagsToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    if (els.icedTryBtn) {
      els.icedTryBtn.addEventListener('click', () => {
        state.icedOverride = true;
        state.brewIntent = 'iced';
        state.brewIntentTouched = true;
        renderBrewIntentToggle();
      });
    }

    if (els.startBrewBtn) els.startBrewBtn.addEventListener('click', startBrew);
    if (els.bmPrimary) els.bmPrimary.addEventListener('click', handleBmPrimary);
    if (els.bmSecondary) els.bmSecondary.addEventListener('click', () => closeBrewMode(true));
    if (els.bmClose) els.bmClose.addEventListener('click', () => closeBrewMode(false));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && bm.open) closeBrewMode(false);
    });

    if (els.skipResearchBtn) {
      els.skipResearchBtn.addEventListener('click', () => {
        state.researched = false;
        setAddStep(3);
        updateReviewSummary();
        if (els.beanName) els.beanName.focus({ preventScroll: true });
      });
    }

    BASIC_FIELD_IDS.forEach((id) => {
      if (!els[id]) return;
      els[id].addEventListener('input', () => {
        setAiMark(id, false);
        updateReviewSummary();
      });
    });

    // Device preferences
    if (els.prefBrewMode) {
      els.prefBrewMode.addEventListener('change', () => {
        prefs.brewMode = els.prefBrewMode.checked;
        savePrefs();
      });
    }
    if (els.prefVibe) {
      els.prefVibe.addEventListener('change', () => {
        prefs.vibration = els.prefVibe.checked;
        savePrefs();
      });
    }
    if (els.prefSound) {
      els.prefSound.addEventListener('change', () => {
        prefs.sound = els.prefSound.checked;
        savePrefs();
        if (prefs.sound) beep(660, 120);
      });
    }
    if (els.prefAnim) {
      Array.from(els.prefAnim.querySelectorAll('[data-anim]')).forEach((btn) => {
        btn.addEventListener('click', () => {
          prefs.animations = btn.dataset.anim === 'simple' ? 'simple' : 'full';
          savePrefs();
          applyPrefs();
        });
      });
    }
    if (els.tryVibeBtn) {
      els.tryVibeBtn.addEventListener('click', () => {
        if (!vibrate([90, 70, 90], true)) {
          setStatus("This browser can't vibrate. On Android, check the system touch vibration setting.", 'warn');
        }
      });
    }
    if (els.trySoundBtn) {
      els.trySoundBtn.addEventListener('click', () => {
        beep(660, 140, true);
        setTimeout(() => beep(880, 180, true), 170);
      });
    }

    // Bottom-nav "Add" button (mobile)
    Array.from(document.querySelectorAll('[data-open-add-bean]')).forEach((btn) => {
      btn.addEventListener('click', () => openBeanModal());
    });

    if (els.closeAddBeanBtn) {
      els.closeAddBeanBtn.addEventListener('click', closeBeanModal);
    }

    if (els.addBeanModal) {
      els.addBeanModal.addEventListener('click', (event) => {
        const target = event.target;
        if (target instanceof HTMLElement && target.dataset.closeAddBean === 'true') {
          closeBeanModal();
        }
      });
    }

    if (els.pickPhotoBtn) {
      els.pickPhotoBtn.addEventListener('click', () => {
        if (els.beanPhotoFile) {
          els.beanPhotoFile.click();
        }
      });
    }

    if (els.beanPhotoFile) {
      els.beanPhotoFile.addEventListener('change', async () => {
        if (!els.beanPhotoFile.files || !els.beanPhotoFile.files[0]) return;
        await syncSelectedPhotoPreview(els.beanPhotoFile.files[0]);
        els.beanPhotoFile.value = '';
      });
    }

    if (els.beanPhotoCameraFile) {
      els.beanPhotoCameraFile.addEventListener('change', async () => {
        if (!els.beanPhotoCameraFile.files || !els.beanPhotoCameraFile.files[0]) return;
        await syncSelectedPhotoPreview(els.beanPhotoCameraFile.files[0]);
        els.beanPhotoCameraFile.value = '';
      });
    }

    if (els.researchBeanBtn) {
      els.researchBeanBtn.addEventListener('click', researchBean);
    }

    if (els.addBeanForm) {
      els.addBeanForm.addEventListener('submit', saveBean);
    }

    if (els.beanTagInput) {
      els.beanTagInput.addEventListener('keydown', handleTagInputKeydown);
      els.beanTagInput.addEventListener('blur', handleTagInputBlur);
    }
  }

  async function init() {
    loadPrefs();
    applyTheme(getPreferredTheme());
    registerServiceWorker();
    bindInstallPrompt();
    updateWakeLockToggleUi();
    bindWakeLockVisibilityHandling();
    populateCountryDatalist();
    bindEvents();
    setView('library');
    renderRecipeOutput();
    renderBeanTagsPreview();
    renderBeanAvatar();
    renderPhotoMeta();
    renderBrewLogList();
    resetBrewLogForm();
    renderBrewIntentToggle();
    updateStepper();
    setRecipeEngineStatus('No recipe generated yet.', 'info');
    setBrewLogStatus('Select a bean to begin logging brews.', 'info');

    try {
      await loadSettings();
    } catch (error) {
      setStatus(error.message || 'Could not load settings.', 'error');
    }

    try {
      await loadBeans();
    } catch (error) {
      setStatus(error.message || 'Could not load beans.', 'error');
    }
  }

  init().catch((error) => {
    console.error(error);
    setStatus(error.message || 'App initialization failed.', 'error');
  });
});
