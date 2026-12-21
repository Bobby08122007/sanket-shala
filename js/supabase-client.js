import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_CONFIG, APP_CONFIG } from './config.js';

const isConfigured =
  Boolean(SUPABASE_CONFIG?.url) &&
  SUPABASE_CONFIG.url.startsWith('https://') &&
  !SUPABASE_CONFIG.url.includes('YOUR_PROJECT_ID');

export const supabase = isConfigured
  ? createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
      auth: {
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

const LOCAL_FALLBACK_KEY = 'sanket_shala_local_profile_v1';
const GUEST_TRIAL_KEY = 'sanket_guest_trial_start';

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function yesterdayISO() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

function sanitizeUsername(raw, fallbackEmail = '') {
  const base = (raw || fallbackEmail.split('@')[0] || 'sanket_learner')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/^_+|_+$/g, '');
  return base || 'sanket_learner';
}

function dedupeSignList(list = []) {
  const seen = new Set();
  const result = [];
  for (const item of Array.isArray(list) ? list : []) {
    const val = String(item || '').trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(val);
    }
  }
  return result;
}

export function getDefaultProfile(overrides = {}) {
  return {
    id: 'local-guest',
    full_name: 'Guest Learner',
    username: 'sanket_learner',
    email: 'guest@sanketshala.app',
    preferred_language: 'ISL',
    xp: 0,
    streak: 1,
    last_active_date: todayISO(),
    mastered_isl: [],
    completed_items: [],
    sentence_history: ['HELLO', 'FRIEND'],
    ...overrides,
    ...(APP_CONFIG?.defaultLanguage === 'ISL' ? { preferred_language: 'ISL' } : {})
  };
}

function normalizeProfile(raw = {}) {
  const numericXp = Number(raw.xp);
  const numericStreak = Number(raw.streak);
  return {
    ...getDefaultProfile(),
    ...raw,
    preferred_language: 'ISL',
    xp: Number.isFinite(numericXp) && numericXp >= 0 ? numericXp : 0,
    streak: Number.isFinite(numericStreak) && numericStreak >= 1 ? numericStreak : 1,
    last_active_date: raw.last_active_date || todayISO(),
    mastered_isl: dedupeSignList(raw.mastered_isl),
    completed_items: dedupeSignList(raw.completed_items),
    sentence_history: Array.isArray(raw.sentence_history) ? raw.sentence_history : ['HELLO', 'FRIEND']
  };
}

export async function getActiveProfile() {
  if (supabase) {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      localStorage.removeItem(GUEST_TRIAL_KEY);

      let { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (error && error.code === 'PGRST116') {
        const meta = session.user.user_metadata || {};
        const seedProfile = normalizeProfile({
          id: session.user.id,
          full_name: (meta.full_name || meta.name || '').trim() || 'Sanket Learner',
          username: sanitizeUsername(meta.username, session.user.email || ''),
          email: (session.user.email || '').trim().toLowerCase(),
          xp: 0,
          streak: 1,
          last_active_date: todayISO()
        });

        const upserted = await supabase
          .from('profiles')
          .upsert(seedProfile, { onConflict: 'id' })
          .select('*')
          .single();

        data = upserted.data || seedProfile;
        error = upserted.error;
      }

      if (!error && data) {
        const normalized = normalizeProfile(data);
        const updated = await updateDailyStreak(normalized, true);
        return { profile: updated, isCloud: true };
      }
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
    if (raw) {
      const normalized = normalizeProfile(JSON.parse(raw));
      return { profile: await updateDailyStreak(normalized, false), isCloud: false };
    }
  } catch (e) {}

  const fresh = getDefaultProfile();
  localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(fresh));
  return { profile: fresh, isCloud: false };
}

async function updateDailyStreak(profile, syncCloud = true) {
  const today = todayISO();
  const yesterday = yesterdayISO();
  let changed = false;

  if (profile.last_active_date === yesterday) {
    profile.streak = Number(profile.streak || 1) + 1;
    profile.last_active_date = today;
    changed = true;
  } else if (profile.last_active_date !== today) {
    profile.streak = 1;
    profile.last_active_date = today;
    changed = true;
  }

  if (changed) {
    await saveProfile(profile, syncCloud);
  }
  return profile;
}

export async function saveProfile(profile, syncCloud = true) {
  const normalizedProfile = normalizeProfile(profile);

  localStorage.setItem('sanket_shala_lang', 'ISL');
  localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(normalizedProfile));

  if (typeof window !== 'undefined') {
    const xpEl = document.getElementById('shellXpText');
    if (xpEl) xpEl.textContent = `${normalizedProfile.xp} XP`;
    window.dispatchEvent(
      new CustomEvent('sanket:profile-updated', { detail: { profile: normalizedProfile } })
    );
  }

  if (syncCloud && supabase && normalizedProfile.id && normalizedProfile.id !== 'local-guest') {
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: normalizedProfile.full_name,
        username: normalizedProfile.username,
        preferred_language: 'ISL',
        xp: normalizedProfile.xp,
        streak: normalizedProfile.streak,
        last_active_date: normalizedProfile.last_active_date,
        mastered_isl: normalizedProfile.mastered_isl,
        sentence_history: normalizedProfile.sentence_history,
        updated_at: new Date().toISOString()
      })
      .eq('id', normalizedProfile.id);

    if (error) {
      console.error('Supabase sync error:', error.message);
      return { ok: false, error };
    }
  }

  return { ok: true, profile: normalizedProfile };
}

export async function awardXpAndSave(
  profile,
  { points = 10, itemId = null, signLabel = null, syncCloud = true } = {}
) {
  const target = profile && typeof profile === 'object' ? profile : getDefaultProfile();
  const normalized = normalizeProfile(target);
  const reward = Math.max(0, Number(points) || 0);
  const cleanId = itemId ? String(itemId).trim() : '';
  const cleanSign = signLabel ? String(signLabel).trim() : cleanId;

  const idLower = cleanId.toLowerCase();
  const signLower = cleanSign.toLowerCase();

  const alreadyCompleted =
    (idLower && normalized.completed_items.some((x) => x.toLowerCase() === idLower)) ||
    (signLower && normalized.mastered_isl.some((x) => x.toLowerCase() === signLower));

  if (!alreadyCompleted) {
    if (cleanId) {
      normalized.completed_items = dedupeSignList([...normalized.completed_items, cleanId]);
    }
    if (cleanSign) {
      normalized.mastered_isl = dedupeSignList([...normalized.mastered_isl, cleanSign]);
    }
    normalized.xp = Number(normalized.xp || 0) + reward;
    normalized.last_active_date = todayISO();
  }

  Object.assign(target, normalized);
  const saved = await saveProfile(target, syncCloud);

  return {
    awarded: !alreadyCompleted && reward > 0,
    alreadyCompleted,
    xpAdded: alreadyCompleted ? 0 : reward,
    profile: target,
    savedOk: saved.ok
  };
}

export async function signInWithEmail(email, password) {
  if (!supabase) throw new Error('Supabase is not configured yet.');
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email || '').trim().toLowerCase(),
    password: String(password || '')
  });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(email, password, fullNameOrMeta = {}, username = '') {
  if (!supabase) throw new Error('Supabase is not configured yet.');
  const cleanEmail = String(email || '').trim().toLowerCase();

  const metadata =
    typeof fullNameOrMeta === 'object' && fullNameOrMeta !== null && !Array.isArray(fullNameOrMeta)
      ? {
          full_name: String(fullNameOrMeta.full_name || fullNameOrMeta.fullName || '').trim() || 'Sanket Learner',
          username: sanitizeUsername(fullNameOrMeta.username, cleanEmail)
        }
      : {
          full_name: String(fullNameOrMeta || '').trim() || 'Sanket Learner',
          username: sanitizeUsername(username, cleanEmail)
        };

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: String(password || ''),
    options: {
      data: metadata,
      emailRedirectTo: new URL('practice.html', window.location.href).href
    }
  });
  if (error) throw error;
  return data;
}

async function createNoncePair() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawNonce));
  const hashedNonce = Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
  return { rawNonce, hashedNonce };
}

export async function initBrandedGoogleSignIn({ containerEl, onSuccess, onError } = {}) {
  const clientId = String(APP_CONFIG?.googleClientId || '').trim();
  if (!supabase || !clientId || !containerEl || window.location.protocol === 'file:') return false;

  try {
    if (!window.google?.accounts?.id) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    const { rawNonce, hashedNonce } = await createNoncePair();
    window.google.accounts.id.initialize({
      client_id: clientId,
      nonce: hashedNonce,
      callback: async (response) => {
        try {
          if (!response?.credential) throw new Error('Google did not return an ID token.');
          const { data, error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: response.credential,
            nonce: rawNonce
          });
          if (error) throw error;
          if (typeof onSuccess === 'function') onSuccess(data);
        } catch (err) {
          if (typeof onError === 'function') onError(err);
        }
      }
    });
    const host = document.createElement('div');
    host.className = 'w-full flex justify-center';
    containerEl.insertAdjacentElement('afterend', host);
    containerEl.classList.add('hidden');
    window.google.accounts.id.renderButton(host, {
      theme: 'outline',
      size: 'large',
      width: Math.min(360, Math.max(240, host.clientWidth || 320)),
      text: 'continue_with',
      shape: 'pill'
    });
    return true;
  } catch {
    return false;
  }
}

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Supabase is not configured yet.');
  if (window.location.protocol === 'file:') {
    throw new Error('Google Sign-In requires http://localhost or an HTTPS live URL (not file://).');
  }

  const redirectTo = new URL('practice.html', window.location.href).href;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account'
      }
    }
  });

  if (error) throw error;
  if (data?.url) {
    window.location.assign(data.url);
  }
  return data;
}

export async function signOutUser() {
  if (supabase) await supabase.auth.signOut();
  localStorage.removeItem(LOCAL_FALLBACK_KEY);
  localStorage.removeItem(GUEST_TRIAL_KEY);
}