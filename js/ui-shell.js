// js/ui-shell.js — Option 4: Royal Plum & Warm Sandstone
import { getActiveProfile, saveProfile, signOutUser, supabase } from './supabase-client.js';

const GUEST_TRIAL_DURATION_MS = 15 * 60 * 1000;
const GUEST_TRIAL_KEY = 'sanket_guest_trial_start';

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

export async function initPageShell({ activePage = 'practice.html', onLanguageChange = null, onProfileLoaded = null } = {}) {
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
          <div class="w-10 h-10 rounded-xl bg-white/15 border border-white/25 group-hover:border-white/50 flex items-center justify-center shrink-0 transition">
            <svg class="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
            </svg>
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