// js/ai-sign-session.js — Smooth Continuous-Stream Voice + ISL Sign Language AI Session Engine
import { LEARNING_TRACK, FULL_CURRICULUM, getSignVariant } from './curriculum-data.js';
import { renderSignVisual } from './hand-renderer.js';

const TRACK = Array.isArray(LEARNING_TRACK) && LEARNING_TRACK.length
  ? LEARNING_TRACK
  : Array.isArray(FULL_CURRICULUM)
    ? FULL_CURRICULUM
    : [];

export const VOICE_SAMPLE_PATHS = {
  female: './assets/Female%20audio%20sample.wav',
  male: './assets/Male%20voice%20sample.wav'
};

const FEMALE_NAME_REGEX =
  /\b(female|paru|aria|heera|neerja|veena|zira|samantha|moira|karen|tessa|fiona|jenny|natasha|sonia|hazel|susan)\b/i;
const MALE_NAME_REGEX =
  /\b(male|uday|aaryan|ravi|hemant|prabhat|rishi|daniel|david|mark|aaron|arthur|guy|christopher|ryan|thomas|george|james)\b/i;

const VOICE_PROFILES = {
  female: {
    preferredNames: ['Heera', 'Neerja', 'Veena', 'Zira', 'Samantha', 'Hazel', 'Susan', 'Jenny', 'Paru', 'Aria']
  },
  male: {
    preferredNames: ['Ravi', 'Hemant', 'Prabhat', 'Rishi', 'David', 'Mark', 'Daniel', 'George', 'James', 'Uday', 'Aaryan']
  }
};

let currentSampleAudio = null;
let activeUtterances = [];
let speakTimer = null;
let watchdogTimer = null;
let activeRunId = 0;
let lastStepSignature = '';
let lastStepTriggeredAt = 0;

function stripDemonstratingPrefix(text) {
  return String(text || '')
    .replace(/^(?:paru|uday|aria|aaryan)\s+is\s+demonstrating[^.:]*[.:]?\s*/i, '')
    .trim();
}

function clearTimers() {
  clearTimeout(speakTimer);
  clearTimeout(watchdogTimer);
  speakTimer = null;
  watchdogTimer = null;
}

function getAvailableVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices?.() || [];
}

function getEnglishVoices() {
  return getAvailableVoices().filter((v) =>
    String(v.lang || '').toLowerCase().startsWith('en')
  );
}

function pickVoiceForMentor(gender = 'female') {
  const englishVoices = getEnglishVoices();
  if (!englishVoices.length) return null;

  const localVoices = englishVoices.filter((v) => v.localService === true);
  const candidatePool = localVoices.length ? localVoices : englishVoices;

  const isMale = gender === 'male';
  const profile = VOICE_PROFILES[isMale ? 'male' : 'female'];

  for (const targetName of profile.preferredNames) {
    const match = candidatePool.find((v) =>
      v.name.toLowerCase().includes(targetName.toLowerCase())
    );
    if (match) return match;
  }

  const genderMatch = candidatePool.find((v) =>
    isMale ? MALE_NAME_REGEX.test(v.name) : FEMALE_NAME_REGEX.test(v.name)
  );
  if (genderMatch) return genderMatch;

  const nonOppositeVoices = candidatePool.filter((v) =>
    isMale ? !FEMALE_NAME_REGEX.test(v.name) : !MALE_NAME_REGEX.test(v.name)
  );
  const pool = nonOppositeVoices.length ? nonOppositeVoices : candidatePool;

  return (
    pool.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
    pool.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
    pool.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
    pool[0]
  );
}

export function stopAllMentorAudio() {
  activeRunId += 1;
  clearTimers();
  activeUtterances = [];

  if (currentSampleAudio) {
    try {
      currentSampleAudio.pause();
      currentSampleAudio.currentTime = 0;
    } catch {}
    currentSampleAudio = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending || window.speechSynthesis.paused) {
        window.speechSynthesis.cancel();
      }
    } catch {}
  }
}

if (typeof window !== 'undefined') {
  window.__sanketStopAllAudio = stopAllMentorAudio;
}

export function safeSpeakMentor(
  text,
  gender = 'female',
  { rate = 1.0, onStart, onEnd } = {}
) {
  const cleanText = stripDemonstratingPrefix(text);
  if (!cleanText || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  const normalizedGender = gender === 'male' ? 'male' : 'female';

  stopAllMentorAudio();
  const runId = activeRunId;

  speakTimer = setTimeout(() => {
    if (runId !== activeRunId) return;
    try {
      const utter = new SpeechSynthesisUtterance(cleanText);
      activeUtterances = [utter];

      const voice = pickVoiceForMentor(normalizedGender);
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      } else {
        utter.lang = 'en-IN';
      }

      utter.pitch = 1.0;
      utter.rate = Math.max(0.6, Math.min(1.5, Number(rate) || 1.0));
      utter.volume = 1.0;

      let finished = false;
      const finishOnce = () => {
        if (finished || runId !== activeRunId) return;
        finished = true;
        clearTimers();
        activeUtterances = [];
        onEnd?.();
      };

      utter.onstart = () => {
        if (runId !== activeRunId) return;
        onStart?.();
      };
      utter.onend = finishOnce;
      utter.onerror = (ev) => {
        if (ev?.error === 'interrupted' || ev?.error === 'canceled') return;
        finishOnce();
      };

      if (synth.paused) synth.resume();
      synth.speak(utter);

      const maxMs = Math.max(8000, cleanText.length * 140 + 3000);
      watchdogTimer = setTimeout(() => {
        if (!finished && runId === activeRunId) {
          try { synth.cancel(); } catch {}
          finishOnce();
        }
      }, maxMs);
    } catch {
      onEnd?.();
    }
  }, 140);
}

export function speakStepsSlowly(
  steps = [],
  fallbackText = '',
  gender = 'female',
  { onStart, onStepStart, onComplete } = {}
) {
  const normalizeStep = (raw) =>
    stripDemonstratingPrefix(raw)
      .replace(/^step\s*\d+[.:]\s*/i, '')
      .trim();

  const queue = (Array.isArray(steps) ? steps : [])
    .map(normalizeStep)
    .filter(Boolean);

  if (!queue.length && fallbackText) {
    const cleanFallback = normalizeStep(fallbackText);
    if (cleanFallback) queue.push(cleanFallback);
  }
  if (!queue.length) {
    onComplete?.();
    return;
  }

  const signature = `${gender}::${queue.join('|')}`;
  const now = Date.now();
  if (signature === lastStepSignature && now - lastStepTriggeredAt < 450) {
    return;
  }
  lastStepSignature = signature;
  lastStepTriggeredAt = now;

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onComplete?.();
    return;
  }

  const synth = window.speechSynthesis;
  const normalizedGender = gender === 'male' ? 'male' : 'female';

  stopAllMentorAudio();
  const runId = activeRunId;

  speakTimer = setTimeout(() => {
    if (runId !== activeRunId) return;

    try {
      const voice = pickVoiceForMentor(normalizedGender);
      const lines = queue.map((stepText, idx) => `Step ${idx + 1}. ${stepText}`);
      const utterances = lines.map((line) => {
        const u = new SpeechSynthesisUtterance(line);
        if (voice) {
          u.voice = voice;
          u.lang = voice.lang;
        } else {
          u.lang = 'en-IN';
        }
        u.pitch = 1.0;
        u.rate = 1.0;
        u.volume = 1.0;
        return u;
      });

      activeUtterances = utterances;
      let completedAll = false;

      const finishAll = () => {
        if (completedAll || runId !== activeRunId) return;
        completedAll = true;
        clearTimers();
        activeUtterances = [];
        onComplete?.();
      };

      utterances.forEach((u, idx) => {
        u.onstart = () => {
          if (runId !== activeRunId) return;
          if (idx === 0) onStart?.();
          onStepStart?.(idx, lines[idx]);
        };

        u.onend = () => {
          if (runId !== activeRunId) return;
          if (idx === utterances.length - 1) {
            finishAll();
          }
        };

        u.onerror = (ev) => {
          if (ev?.error === 'interrupted' || ev?.error === 'canceled') return;
          if (idx === utterances.length - 1) {
            finishAll();
          }
        };
      });

      if (synth.paused) synth.resume();

      for (const u of utterances) {
        synth.speak(u);
      }

      const totalChars = lines.reduce((sum, l) => sum + l.length, 0);
      const totalWatchdogMs = Math.max(10000, totalChars * 140 + 4000);
      watchdogTimer = setTimeout(() => {
        if (!completedAll && runId === activeRunId) {
          try { synth.cancel(); } catch {}
          finishAll();
        }
      }, totalWatchdogMs);
    } catch {
      onComplete?.();
    }
  }, 150);
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  getAvailableVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    getAvailableVoices();
  };
}

function getWordAliases(item) {
  const word = String(item?.word || '').trim().toUpperCase();
  const shortLabel = String(item?.shortLabel || '').trim().toUpperCase();
  const parts = word
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);
  return Array.from(new Set([word, shortLabel, ...parts].filter(Boolean)));
}

function findSignByKeyword(term) {
  const clean = String(term || '').trim().toUpperCase();
  if (!clean || !TRACK.length) return null;

  if (/^[A-Z]$/.test(clean)) {
    return TRACK.find((item) => item.id === `a_${clean.toLowerCase()}`) || null;
  }
  if (/^[0-9]+$/.test(clean)) {
    return TRACK.find((item) => item.id === `n_${clean}`) || null;
  }

  const exact = TRACK.find((item) => getWordAliases(item).includes(clean));
  if (exact) return exact;

  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const boundaryRe = new RegExp(`\\b${escaped}\\b`, 'i');
  const boundaryMatch = TRACK.find((item) => boundaryRe.test(String(item.word || '')));
  if (boundaryMatch) return boundaryMatch;

  return null;
}

const PHRASE_SYNONYMS = [
  { pattern: /\bgood\s+morning\b/i, keyword: 'GOOD MORNING' },
  { pattern: /\bgood\s+afternoon\b/i, keyword: 'GOOD AFTERNOON' },
  { pattern: /\bgood\s+night\b/i, keyword: 'GOOD NIGHT' },
  { pattern: /\bhow\s+are\s+you\b/i, keyword: 'HOW ARE YOU' },
  { pattern: /\bi\s+love\s+you\b/i, keyword: 'I LOVE YOU' },
  { pattern: /\bthank\s+you\b|\bthanks\b/i, keyword: 'THANK YOU' },
  { pattern: /\bexcuse\s+me\b/i, keyword: 'EXCUSE ME' },
  { pattern: /\bnamaste\b|\bpranam\b|\bgreetings?\b/i, keyword: 'NAMASTE' },
  { pattern: /\bhello\b|\bhi\b|\bhey\b/i, keyword: 'HELLO' },
  { pattern: /\bgoodbye\b|\bbye\b/i, keyword: 'GOODBYE' },
  { pattern: /\bplease\b/i, keyword: 'PLEASE' },
  { pattern: /\bsorry\b|\bapolog/i, keyword: 'SORRY' },
  { pattern: /\bwelcome\b/i, keyword: 'WELCOME' },
  { pattern: /\bfamily\b/i, keyword: 'FAMILY' },
  { pattern: /\bmother\b|\bmom\b/i, keyword: 'MOTHER' },
  { pattern: /\bfather\b|\bdad\b/i, keyword: 'FATHER' },
  { pattern: /\bbrother\b/i, keyword: 'BROTHER' },
  { pattern: /\bsister\b/i, keyword: 'SISTER' },
  { pattern: /\bteacher\b/i, keyword: 'TEACHER' },
  { pattern: /\bdoctor\b/i, keyword: 'DOCTOR' },
  { pattern: /\bfriend\b/i, keyword: 'FRIEND' },
  { pattern: /\bhelp\b/i, keyword: 'HELP' },
  { pattern: /\bunderstand\b/i, keyword: 'UNDERSTAND' },
  { pattern: /\blearn\b/i, keyword: 'LEARN' },
  { pattern: /\bschool\b|\bstudy\b/i, keyword: 'SCHOOL' },
  { pattern: /\bhome\b/i, keyword: 'HOME' },
  { pattern: /\bwork\b/i, keyword: 'WORK' },
  { pattern: /\bwater\b/i, keyword: 'WATER' },
  { pattern: /\btea\b|\bchai\b/i, keyword: 'TEA' },
  { pattern: /\bmilk\b/i, keyword: 'MILK' },
  { pattern: /\bsleep\b|\brest\b/i, keyword: 'SLEEP' },
  { pattern: /\bbook\b|\bread\b/i, keyword: 'BOOK' },
  { pattern: /\bphone\b|\bcall\b/i, keyword: 'PHONE' },
  { pattern: /\bmoney\b|\bpay\b/i, keyword: 'MONEY' },
  { pattern: /\beat\b|\bfood\b/i, keyword: 'EAT' },
  { pattern: /\bdrink\b/i, keyword: 'DRINK' },
  { pattern: /\bhappy\b/i, keyword: 'HAPPY' },
  { pattern: /\bsad\b/i, keyword: 'SAD' },
  { pattern: /\bsick\b|\bpain\b/i, keyword: 'SICK' },
  { pattern: /\bfinish\b|\bdone\b/i, keyword: 'FINISH' },
  { pattern: /\bstop\b|\bwait\b/i, keyword: 'STOP' },
  { pattern: /\btoday\b|\bnow\b/i, keyword: 'TODAY' },
  { pattern: /\btomorrow\b/i, keyword: 'TOMORROW' },
  { pattern: /\byesterday\b/i, keyword: 'YESTERDAY' },
  { pattern: /\bok\b|\bperfect\b/i, keyword: 'OK' },
  { pattern: /\bfine\b|\bwell\b/i, keyword: 'FINE' },
  { pattern: /\byes\b/i, keyword: 'YES' },
  { pattern: /\bno\b/i, keyword: 'NO' },
  { pattern: /\bgood\b/i, keyword: 'GOOD' }
];

function extractSignsFromPrompt(rawText) {
  const lower = String(rawText || '').toLowerCase();
  const hits = [];

  for (const { pattern, keyword } of PHRASE_SYNONYMS) {
    const match = pattern.exec(lower);
    if (match) {
      if (keyword === 'GOOD' && /\bgood\s+(morning|afternoon|night)\b|\bgoodbye\b/i.test(lower)) {
        continue;
      }
      const sign = findSignByKeyword(keyword);
      if (sign && !hits.some((h) => h.sign.id === sign.id)) {
        hits.push({ index: match.index, sign });
      }
    }
  }

  hits.sort((a, b) => a.index - b.index);
  return hits.map((h) => h.sign).slice(0, 4);
}

export function analyzeUserSpeechStyle(text) {
  const raw = String(text || '').trim();
  const lower = raw.toLowerCase();

  const isQuestion =
    raw.includes('?') ||
    /\b(how|what|where|when|why|can you|could you|do you)\b/.test(lower);
  const isWarmOrPolite =
    raw.includes('!') ||
    /\b(please|thank|thanks|namaste|hello|hi|good morning|happy)\b/.test(lower);
  const needsSupport =
    /\b(help|stuck|confused|hard|difficult|don't understand|dont understand|lost)\b/.test(
      lower
    );

  let styleLabel = 'Conversational';
  if (needsSupport) styleLabel = 'Needs Guidance';
  else if (isQuestion) styleLabel = 'Curious / Question';
  else if (isWarmOrPolite) styleLabel = 'Warm / Polite';

  return { raw, lower, isQuestion, isWarmOrPolite, needsSupport, styleLabel };
}

export function generateSignDialogueReply(userText, langOrOptions = 'ISL') {
  const opts =
    typeof langOrOptions === 'object' && langOrOptions !== null
      ? langOrOptions
      : { lang: langOrOptions || 'ISL', mentorName: '' };
  const lang = opts.lang || 'ISL';
  const mentorName = String(opts.mentorName || '').trim();
  const mentorPrefix = mentorName ? `${mentorName}: ` : '';
  const activeLang = 'ISL';
  const style = analyzeUserSpeechStyle(userText);
  const { raw, lower, isQuestion, isWarmOrPolite, needsSupport } = style;

  if (!raw) {
    const fallback = findSignByKeyword('HELLO') || TRACK[0];
    const spokenText = `${mentorPrefix}Say or type a greeting, question, or word so we can practice together.`;
    return {
      styleLabel: style.styleLabel,
      spokenText,
      replyText: spokenText,
      signs: fallback ? [getSignVariant(fallback, lang || activeLang)] : []
    };
  }

  let matchedSigns = extractSignsFromPrompt(raw);

  if (!matchedSigns.length) {
    const tokens = lower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    for (const tok of tokens) {
      const found = findSignByKeyword(tok);
      if (found && !matchedSigns.some((m) => m.id === found.id)) {
        matchedSigns.push(found);
      }
      if (matchedSigns.length >= 3) break;
    }
  }

  if (matchedSigns.length) {
    const labels = matchedSigns.map((s) => s.word).join(', ');
    let spokenText = '';
    if (needsSupport) {
      spokenText = `${mentorPrefix}No pressure at all—we can take this one step at a time. Watch the ISL signs for ${labels}.`;
    } else if (isQuestion) {
      spokenText = `${mentorPrefix}Here is how to sign ${labels} in ${activeLang}. Hold each handshape steady and follow the steps.`;
    } else if (isWarmOrPolite) {
      spokenText = `${mentorPrefix}Here are the ${activeLang} signs for ${labels}. Tap any card to practice it!`;
    } else {
      spokenText = `${mentorPrefix}Here is the ${activeLang} sign sequence for ${labels}.`;
    }

    return {
      styleLabel: style.styleLabel,
      spokenText,
      replyText: spokenText,
      signs: matchedSigns.map((s) => getSignVariant(s, lang || activeLang))
    };
  }

  const tonePrefix = isWarmOrPolite
    ? 'I like the warmth in how you said that!'
    : isQuestion
      ? 'Good question.'
      : 'Got it.';
  const spokenText = `${mentorPrefix}${tonePrefix} You said "${raw}". Try signing Understand or Learn next, or pick any word from the curriculum.`;
  const resolvedSigns = ['UNDERSTAND', 'LEARN']
    .map((kw) => findSignByKeyword(kw))
    .filter(Boolean)
    .map((s) => getSignVariant(s, lang || activeLang));

  const fallbackSign = TRACK.length ? [getSignVariant(TRACK[0], activeLang)] : [];

  return {
    styleLabel: style.styleLabel,
    spokenText,
    replyText: spokenText,
    signs: resolvedSigns.length ? resolvedSigns : fallbackSign
  };
}

export async function playVoiceSample(
  preferMale = false,
  styleLabel = 'Conversational',
  { onStart, onEnd } = {}
) {
  if (typeof window === 'undefined') {
    onEnd?.();
    return false;
  }
  const src = preferMale ? VOICE_SAMPLE_PATHS.male : VOICE_SAMPLE_PATHS.female;
  if (!src) {
    onEnd?.();
    return false;
  }

  stopAllMentorAudio();

  try {
    const audio = new Audio(src);
    audio.playbackRate = 1.0;

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (currentSampleAudio === audio) currentSampleAudio = null;
      onEnd?.();
    };

    audio.onplay = () => onStart?.();
    audio.onended = finishOnce;
    audio.onerror = finishOnce;

    currentSampleAudio = audio;
    await audio.play();
    return true;
  } catch {
    if (currentSampleAudio) currentSampleAudio = null;
    onEnd?.();
    return false;
  }
}

export function speakReply(
  text,
  preferMale = false,
  styleLabel = 'Conversational',
  { playSample = false, onStart, onEnd } = {}
) {
  const gender = preferMale ? 'male' : 'female';

  if (playSample) {
    playVoiceSample(preferMale, styleLabel, { onStart, onEnd });
    return;
  }

  safeSpeakMentor(text, gender, { onStart, onEnd });
}

export function renderSignSequenceCards(containerEl, signs = [], activeIdx = 0, onSelect = null) {
  if (!containerEl) return;
  if (!Array.isArray(signs) || !signs.length) {
    containerEl.innerHTML = '';
    return;
  }

  containerEl.innerHTML = signs
    .map((sign, idx) => {
      const isCurrent = idx === activeIdx;
      return `
        <button
          type="button"
          data-gloss-idx="${idx}"
          class="gloss-step-btn min-w-0 text-left rounded-2xl p-3 border transition cursor-pointer touch-manipulation ${
            isCurrent
              ? 'bg-[#EDE4F5] border-[#3B185F] ring-2 ring-[#A12568]/35 text-[#3B185F]'
              : 'bg-[#FAF7FC] border-[#3B185F]/20 text-[#1F122B] hover:border-[#A12568]'
          }"
        >
          <div class="w-16 h-16 mx-auto rounded-xl bg-white border border-[#3B185F]/20 p-1 overflow-hidden flex items-center justify-center mb-2">
            ${renderSignVisual(sign)}
          </div>
          <div class="text-xs font-bold text-center text-[#3B185F] truncate">${sign.word}</div>
          <div class="text-[10px] text-[#645375] text-center truncate mt-0.5">${sign.classifierKey || ''}</div>
        </button>
      `;
    })
    .join('');

  if (typeof onSelect === 'function') {
    containerEl.querySelectorAll('.gloss-step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-gloss-idx'), 10);
        if (!Number.isNaN(idx)) onSelect(idx);
      });
    });
  }
}