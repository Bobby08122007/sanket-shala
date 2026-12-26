// js/ui-shell.js — Option 4: Royal Plum & Warm Sandstone
import { getActiveProfile, saveProfile, signOutUser, supabase } from './supabase-client.js';

const GUEST_TRIAL_DURATION_MS = 15 * 60 * 1000;
const GUEST_TRIAL_KEY = 'sanket_guest_trial_start';
const THEME_STORAGE_KEY = 'sanket_shala_theme';

let spotlightBound = false;

export function initThemeFromStorage() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    document.documentElement.classList.toggle('dark-theme', saved === 'dark');
  } catch {}
  try {
    if (!document.querySelector('link[rel="icon"]')) {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/png';
      link.href = './assets/logo.png';
      document.head?.appendChild(link);
    }
  } catch {}
}

export function bindCardSpotlightEffect() {
  if (spotlightBound || typeof document === 'undefined') return;
  spotlightBound = true;
  document.addEventListener('pointermove', (e) => {
    const card = e.target?.closest?.('.glass-subcard, .seq-card, .alpha-item');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, { passive: true });
}

export function launchCelebrationConfetti() {
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
  document.getElementById('sanketConfettiLayer')?.remove();

  const wrap = document.createElement('div');
  wrap.id = 'sanketConfettiLayer';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999;contain:layout style paint;';

  const colors = ['#3B185F', '#A12568', '#F472B6', '#FBBF24', '#34D399', '#C084FC'];
  const count = 16;
  const durationMs = 820;

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    const size = 6 + (i % 3) * 2;
    const startX = 32 + Math.random() * 36;
    const startY = 48 + (Math.random() - 0.5) * 10;
    const dx = (Math.random() - 0.5) * 220;
    const peakY = -90 - Math.random() * 110;
    const endY = 90 + Math.random() * 90;
    const spin = (Math.random() - 0.5) * 320;
    piece.style.cssText = `position:fixed;left:${startX}vw;top:${startY}vh;width:${size}px;height:${Math.round(size * 0.65)}px;border-radius:2px;background:${colors[i % colors.length]};will-change:transform,opacity;`;
    wrap.appendChild(piece);

    if (typeof piece.animate === 'function') {
      piece.animate(
        [
          { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(0.9)', opacity: 1 },
          { transform: `translate3d(${(dx * 0.55).toFixed(1)}px, ${peakY.toFixed(1)}px, 0) rotate(${(spin * 0.55).toFixed(0)}deg) scale(1)`, opacity: 1, offset: 0.42 },
          { transform: `translate3d(${dx.toFixed(1)}px, ${endY.toFixed(1)}px, 0) rotate(${spin.toFixed(0)}deg) scale(0.7)`, opacity: 0 }
        ],
        {
          duration: durationMs + (i % 4) * 35,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards'
        }
      );
    }
  }

  document.body.appendChild(wrap);
  window.setTimeout(() => {
    if (wrap.isConnected) wrap.remove();
  }, 960);
}

initThemeFromStorage();

const ACTIVE_NAV_CLS =
  'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white text-[#3B185F] shadow-sm whitespace-nowrap min-h-[38px] inline-flex items-center transition';
const INACTIVE_NAV_CLS =
  'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-white/90 hover:bg-white/15 hover:text-white border border-transparent whitespace-nowrap min-h-[38px] inline-flex items-center transition';

function getRemainingGuestTrialMs() {
  let start = Number(localStorage.getItem(GUEST_TRIAL_KEY) || '0');
  if (!start || Number.isNaN(start)) {
    start = Date.now();
    localStorage.setItem(GUEST_TRIAL_KEY, String(start));
  }
  return Math.max(0, GUEST_TRIAL_DURATION_MS - (Date.now() - start));
}

function formatCountdown(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createLocalGuestProfile() {
  return {
    id: 'local-guest',
    full_name: 'Guest Learner',
    username: 'sanket_learner',
    xp: 0,
    streak: 1,
    preferred_language: 'ISL',
    mastered_isl: [],
    completed_items: [],
    sentence_history: []
  };
}

export function showToast(message, type = 'info') {
  let container = document.getElementById('sanketToastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'sanketToastContainer';
    container.className = 'fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none';
    document.body.appendChild(container);
  }

  while (container.children.length >= 3) {
    container.firstElementChild.remove();
  }

  const tone =
    type === 'success' ? 'border-[#3B185F] bg-[#3B185F] text-white' :
    type === 'error' ? 'border-[#A12568] bg-[#A12568] text-white' :
    'border-[#3B185F]/30 bg-white text-[#1F122B]';

  const icon = type === 'success' ? '✦' : type === 'error' ? '!' : '◈';
  const toast = document.createElement('div');
  toast.className = `toast-enter px-4 py-3 rounded-2xl border ${tone} text-xs font-semibold shadow-xl flex items-center gap-2.5`;
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3400);
}

const NAV_ITEMS = [
  { href: 'index.html', label: 'Sign In' },
  { href: 'practice.html', label: 'Practice Studio' },
  { href: 'translator.html', label: 'Text-to-Sign' },
  { href: 'lessons.html', label: 'Lessons & Streaks' },
  { href: 'session.html', label: 'AI Voice Session' },
  { href: 'guide.html', label: 'Handbook' },
  { href: 'about.html', label: 'About & Support' }
];

let guestTimerInterval = null;
let authListenerBound = false;
let profileUpdateHandler = null;

let loaderShowTimer = null;
let loaderEscapeTimer = null;

function ensureLoaderEl() {
  if (typeof document === 'undefined') return null;
  let el = document.getElementById('sanketSlowLoader');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'sanketSlowLoader';
  el.className = 'hidden-loader';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `
    <div class="sanket-loader-stage">
      <div class="sanket-loader-ring" aria-hidden="true"></div>
      <img src="./assets/logo.png" alt="Sanket Shala Loading" class="sanket-loader-logo" />
    </div>
    <p id="sanketLoaderMsg" class="mt-4 text-sm font-bold text-[#3B185F] text-center">Loading Sanket Shala...</p>
    <p id="sanketLoaderSub" class="mt-1 text-xs text-[#645375] text-center max-w-xs">Optimizing connection — please wait a moment.</p>
    <div id="sanketLoaderActions" class="hidden mt-4 flex items-center gap-2">
      <button type="button" id="sanketLoaderRetryBtn" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#3B185F] to-[#A12568] text-white text-xs font-bold min-h-[38px] cursor-pointer">↺ Reload</button>
      <button type="button" id="sanketLoaderDismissBtn" class="px-3.5 py-2 rounded-xl bg-white border border-[#3B185F]/25 text-[#3B185F] text-xs font-bold min-h-[38px] cursor-pointer">Continue</button>
    </div>
  `;
  document.body.appendChild(el);
  el.querySelector('#sanketLoaderRetryBtn')?.addEventListener('click', () => window.location.reload());
  el.querySelector('#sanketLoaderDismissBtn')?.addEventListener('click', () => hideSanketLoader());
  return el;
}

export function showSanketLoader(message = 'Loading Sanket Shala...', { delayMs = 380 } = {}) {
  if (typeof document === 'undefined') return;
  clearTimeout(loaderShowTimer);
  clearTimeout(loaderEscapeTimer);

  const effectiveType = navigator?.connection?.effectiveType || '';
  const isSlowNet = effectiveType === 'slow-2g' || effectiveType === '2g' || navigator?.onLine === false;
  const wait = isSlowNet ? 0 : Math.max(0, delayMs);

  const present = () => {
    const el = ensureLoaderEl();
    if (!el) return;
    const msgEl = el.querySelector('#sanketLoaderMsg');
    const subEl = el.querySelector('#sanketLoaderSub');
    const actionsEl = el.querySelector('#sanketLoaderActions');
    if (msgEl) msgEl.textContent = message;
    if (subEl) {
      subEl.textContent =
        navigator?.onLine === false
          ? 'No internet connection detected. You can reload or continue offline.'
          : 'Slow internet detected — preparing Sanket Shala...';
    }
    actionsEl?.classList.add('hidden');
    el.classList.remove('hidden-loader');
    loaderEscapeTimer = window.setTimeout(() => {
      actionsEl?.classList.remove('hidden');
    }, 6000);
  };

  if (wait === 0) present();
  else loaderShowTimer = window.setTimeout(present, wait);
}

export function hideSanketLoader() {
  clearTimeout(loaderShowTimer);
  clearTimeout(loaderEscapeTimer);
  const el = typeof document !== 'undefined' ? document.getElementById('sanketSlowLoader') : null;
  if (el) el.classList.add('hidden-loader');
}

export async function initPageShell({ activePage = 'practice.html', onLanguageChange = null, onProfileLoaded = null } = {}) {
  initThemeFromStorage();
  bindCardSpotlightEffect();
  showSanketLoader('Loading Sanket Shala...', { delayMs: 420 });

  if (!window.__sanketNetListenersBound) {
    window.__sanketNetListenersBound = true;
    window.addEventListener('offline', () => {
      showSanketLoader('Connection Lost — Offline Mode', { delayMs: 0 });
    });
    window.addEventListener('online', () => {
      hideSanketLoader();
    });
    document.addEventListener('click', (evt) => {
      const link = evt.target?.closest?.('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || link.target === '_blank') return;
      showSanketLoader('Opening page...', { delayMs: 320 });
    });
  }

  if (guestTimerInterval) {
    clearInterval(guestTimerInterval);
    guestTimerInterval = null;
  }

  let hasActiveSession = false;
  if (supabase?.auth) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      hasActiveSession = Boolean(session?.user);
      if (hasActiveSession) {
        localStorage.removeItem(GUEST_TRIAL_KEY);
      }
    } catch {
      hasActiveSession = false;
    }
  }

  let profile = createLocalGuestProfile();
  let isCloud = false;

  try {
    const res = await getActiveProfile();
    if (res?.profile && typeof res.profile === 'object') {
      profile = { ...profile, ...res.profile };
    }
    isCloud = Boolean(res?.isCloud);
  } catch {
    profile = createLocalGuestProfile();
    isCloud = false;
  }

  const isAuthenticated = Boolean(isCloud || hasActiveSession);

  if (isAuthenticated) {
    localStorage.removeItem(GUEST_TRIAL_KEY);
  }

  let remainingGuestMs = isAuthenticated ? null : getRemainingGuestTrialMs();
  if (!isAuthenticated && remainingGuestMs <= 0) {
    localStorage.removeItem(GUEST_TRIAL_KEY);
    window.location.href = 'index.html';
    return null;
  }

  const currentLang = 'ISL';
  profile.preferred_language = 'ISL';

  function applyStatsToHeader(nextData = profile) {
    if (nextData && typeof nextData === 'object' && nextData !== profile) {
      Object.assign(profile, nextData, { preferred_language: 'ISL' });
    }
    const safeXp = Math.max(0, Number(profile.xp ?? 0) || 0);
    const safeStreak = Math.max(1, Number(profile.streak ?? 1) || 1);
    const xpEl = document.getElementById('shellXpText');
    const streakEl = document.getElementById('shellStreakText');
    if (xpEl) xpEl.textContent = `${safeXp} XP`;
    if (streakEl) streakEl.textContent = `${safeStreak}d`;
  }

  if (profileUpdateHandler) {
    window.removeEventListener('sanket:profile-updated', profileUpdateHandler);
  }
  profileUpdateHandler = (e) => {
    if (e?.detail?.profile) {
      applyStatsToHeader(e.detail.profile);
    } else {
      applyStatsToHeader(profile);
    }
  };
  window.addEventListener('sanket:profile-updated', profileUpdateHandler);

  const headerEl = document.getElementById('sanketHeader');

  if (headerEl) {
    const navLinksHtml = NAV_ITEMS.map((item) => {
      const isActive = item.href === activePage;
      return `<a href="${item.href}" style="${isActive ? 'color:#3B185F !important;' : ''}" class="${isActive ? ACTIVE_NAV_CLS : INACTIVE_NAV_CLS}">${item.label}</a>`;
    }).join('');

    const displayName = profile.full_name || 'Learner';
    const displayHandle = profile.username || 'sanket_learner';
    const streakVal = Number(profile.streak ?? 1);
    const xpVal = Number(profile.xp ?? 0);

    headerEl.innerHTML = `
      <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <a href="practice.html" class="flex items-center gap-3 group min-w-0">
          <div class="w-11 h-11 rounded-full bg-white p-0.5 border border-white/40 group-hover:scale-105 flex items-center justify-center shrink-0 overflow-hidden shadow-md transition">
            <img src="./assets/logo.png" alt="Sanket Shala Logo" class="w-full h-full object-cover rounded-full" />
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-bold text-base tracking-tight text-white truncate">Sanket <span class="text-white/90">Shala</span></span>
              <span class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 text-white border border-white/25">
                ${isAuthenticated ? 'Cloud Synced' : 'Guest Trial'}
              </span>
            </div>
            <p class="text-[11px] text-white/80 truncate">${displayName} • @${displayHandle}</p>
          </div>
        </a>

        <div class="flex items-center gap-2 sm:gap-2.5">
          ${!isAuthenticated ? `
            <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 border border-white/20">
              <span class="text-xs text-white">⏳</span>
              <span id="guestTrialCountdown" class="text-xs font-mono font-bold text-white">${formatCountdown(remainingGuestMs)}</span>
            </div>
          ` : ''}

          <span class="px-2.5 py-1.5 rounded-xl bg-white/15 border border-white/25 text-xs font-bold text-white" title="Indian Sign Language">
            ISL
          </span>

          <div class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 transition">
            <span class="text-white text-sm">🔥</span>
            <span id="shellStreakText" class="text-xs font-bold text-white">${streakVal}d</span>
          </div>

          <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 transition">
            <span class="text-white text-sm">✦</span>
            <span id="shellXpText" class="text-xs font-bold text-white">${xpVal} XP</span>
          </div>

          <button id="shellThemeBtn" type="button" title="Toggle Royal Night / Pearl Theme"
            class="px-2.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white min-h-[38px] transition cursor-pointer">
            ${document.documentElement.classList.contains('dark-theme') ? '☀️' : '🌙'}
          </button>

          ${isAuthenticated
            ? `<button id="shellLogoutBtn" type="button" class="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white min-h-[38px] transition cursor-pointer">Logout</button>`
            : `<a href="index.html" style="color:#3B185F !important;" class="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF7FC] text-xs font-bold min-h-[38px] inline-flex items-center transition">Sign In</a>`
          }
        </div>
      </div>

      <nav class="max-w-7xl mx-auto mt-3 pt-2.5 border-t border-white/20 flex items-center gap-1.5 overflow-x-auto pb-1" style="-webkit-overflow-scrolling: touch;">
        ${navLinksHtml}
      </nav>
    `;

    if (!isAuthenticated) {
      guestTimerInterval = setInterval(() => {
        const left = getRemainingGuestTrialMs();
        const badge = document.getElementById('guestTrialCountdown');
        if (badge) badge.textContent = formatCountdown(left);
        if (left <= 0) {
          clearInterval(guestTimerInterval);
          guestTimerInterval = null;
          localStorage.removeItem(GUEST_TRIAL_KEY);
          window.location.href = 'index.html';
        }
      }, 1000);
    }

    headerEl.querySelector('#shellLogoutBtn')?.addEventListener('click', async () => {
      await signOutUser();
      window.location.href = 'index.html';
    });

    const themeBtn = headerEl.querySelector('#shellThemeBtn');
    themeBtn?.addEventListener('click', () => {
      const nextDark = !document.documentElement.classList.contains('dark-theme');
      document.documentElement.classList.toggle('dark-theme', nextDark);
      try { localStorage.setItem(THEME_STORAGE_KEY, nextDark ? 'dark' : 'light'); } catch {}
      themeBtn.textContent = nextDark ? '☀️' : '🌙';
    });
  }

  if (supabase?.auth && !authListenerBound) {
    authListenerBound = true;
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        localStorage.removeItem(GUEST_TRIAL_KEY);
      }
    });
  }

  if (supabase && isCloud && profile.id !== 'local-guest') {
    supabase
      .channel(`profile_sync_${profile.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${profile.id}` },
        (payload) => {
          applyStatsToHeader(payload.new);
          if (typeof onProfileLoaded === 'function') onProfileLoaded(profile);
        }
      )
      .subscribe();
  }

  if (typeof onLanguageChange === 'function') {
    onLanguageChange(currentLang, profile);
  }
  if (typeof onProfileLoaded === 'function') {
    onProfileLoaded(profile);
  }
  hideSanketLoader();

  return {
    profile,
    isCloud,
    getLanguage: () => currentLang,
    refreshStats: () => applyStatsToHeader(profile),
    saveLocalProgress: async () => {
      if (!isCloud && typeof saveProfile === 'function') {
        await saveProfile(profile, false);
      }
    }
  };
}