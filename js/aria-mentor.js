// js/aria-mentor.js — Paru & Uday Centered 3D ISL Coach (Studio PBR + Human Mocap + Procedural IK)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { safeSpeakMentor, stopAllMentorAudio } from './ai-sign-session.js';
import { createHandSVG } from './hand-renderer.js';
import { VrmSignAnimator } from './vrm-sign-animator.js';
import { setupStudioSceneAndLights, upgradeModelMaterialsForRealism } from './three-studio-lighting.js';
import { getMocapClip } from './mocap-engine.js';
import { APP_CONFIG } from './config.js';

const MOTION_STYLE_ID = 'sanket-mentor-sign-animations';

function ensureSignMotionStyles() {
  if (document.getElementById(MOTION_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = MOTION_STYLE_ID;
  style.textContent = `
    @keyframes sanketSignWave {
      0%, 100% { transform: rotate(0deg) translateX(0px); }
      25% { transform: rotate(-7deg) translateX(-4px); }
      75% { transform: rotate(7deg) translateX(4px); }
    }
    @keyframes sanketSignForward {
      0%, 100% { transform: scale(1) translateY(0px); }
      50% { transform: scale(1.08) translateY(-4px); }
    }
    @keyframes sanketSignCircle {
      0% { transform: translate(0px, -4px); }
      25% { transform: translate(4px, 0px); }
      50% { transform: translate(0px, 4px); }
      75% { transform: translate(-4px, 0px); }
      100% { transform: translate(0px, -4px); }
    }
    @keyframes sanketSignNod {
      0%, 100% { transform: translateY(0px) scale(1); }
      50% { transform: translateY(-6px) scale(1.03); }
    }
    @keyframes sanketSignHold {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.04); }
    }
    .sanket-anim-wave { animation: sanketSignWave var(--sanket-spd, 1.3s) ease-in-out infinite; }
    .sanket-anim-forward { animation: sanketSignForward var(--sanket-spd, 1.5s) ease-in-out infinite; }
    .sanket-anim-circle { animation: sanketSignCircle var(--sanket-spd, 1.7s) linear infinite; }
    .sanket-anim-nod { animation: sanketSignNod var(--sanket-spd, 1.3s) ease-in-out infinite; }
    .sanket-anim-hold { animation: sanketSignHold var(--sanket-spd, 2.0s) ease-in-out infinite; }
  `;
  document.head.appendChild(style);
}

export class AriaMentorController {
  constructor(options = {}) {
    this.mountSelector = options.mountSelector || '#ariaMentorPanel';
    this.onToast = typeof options.onToast === 'function' ? options.onToast : () => {};
    this.onUserSpoke = typeof options.onUserSpoke === 'function' ? options.onUserSpoke : null;
    this.femaleGlb = options.femaleGlb || APP_CONFIG?.mediaAssets?.femaleMentorGlb || './assets/paru.glb';
    this.maleGlb = options.maleGlb || APP_CONFIG?.mediaAssets?.maleMentorGlb || './assets/uday.glb';

    const savedGender = localStorage.getItem('sanket_shala_assistant_gender');
    this.gender = savedGender === 'male' ? 'male' : 'female';
    this.state = 'idle'; // 'idle' | 'listen' | 'talk' | 'demonstrate'
    this.playbackSpeed = 1.0;
    this.currentSign = { id: '', label: 'HELLO', poseConfig: null, lang: 'ISL', steps: [], hint: '' };

    this._container = null;
    this._scene = null;
    this._camera = null;
    this._renderer = null;
    this._controls = null;
    this._disposeStudioLights = null;
    this._clock = new THREE.Clock();
    this._rafId = null;
    this._resizeObserver = null;

    this._modelRoot = null;
    this._animator = new VrmSignAnimator();

    this._demoProgress = 0;
    this._demoDuration = 2.6;
    this._demoLoopsRemaining = 0;
    this._isSpeakingSteps = false;
    this._isDemoPlaying = false;
    this._activeStepIndex = 0;
    this._activeStepCount = 0;
    this._stepProgress = 0;
    this._stepTimers = [];

    this._cameraFraming = {
      coachPos: new THREE.Vector3(0, 1.40, 1.78),
      coachTarget: new THREE.Vector3(0, 1.40, 0),
      distance: 1.78,
      handZoomPos: new THREE.Vector3(0, 1.25, 1.15),
      handZoomTarget: new THREE.Vector3(0, 1.22, 0.15),
      handZoomDist: 1.15
    };
    this._handZoomMode = false;

    this._listenFallbackTimeout = null;
    this._loadToken = 0;
    this._recognition = null;
    this._isListeningMic = false;

    this._onResize = this._handleResize.bind(this);
  }

  getMentorName() {
    return this.gender === 'male' ? 'Uday' : 'Paru';
  }

  getActiveGlbUrl() {
    return this.gender === 'male' ? this.maleGlb : this.femaleGlb;
  }

  render() {
    ensureSignMotionStyles();
    const host = document.querySelector(this.mountSelector);
    if (!host) return;
    const name = this.getMentorName();

    host.innerHTML = `
      <div class="glass-card rounded-3xl p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="inline-block whitespace-nowrap text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded bg-[#3B185F] text-white" style="color:#FFFFFF !important;">3D ISL Coach</span>
            <h2 id="mentorCardTitle" class="text-base font-bold text-[#3B185F] mt-1">${name}</h2>
          </div>
          <div class="flex flex-wrap items-center justify-end gap-1.5">
            <button id="mentorZoomBtn" type="button" title="Toggle Close-Up Hand View"
              class="px-2.5 py-1.5 rounded-full bg-[#EDE4F5] hover:bg-[#E0D0EE] border border-[#3B185F]/25 text-[#3B185F] text-[11px] font-bold transition cursor-pointer flex items-center gap-1 whitespace-nowrap">
              <span>🔍</span><span id="mentorZoomLabel">Hand Zoom</span>
            </button>
            <button id="mentorListenBtn" type="button"
              class="px-3 py-1.5 rounded-full bg-[#EDE4F5] hover:bg-[#E0D0EE] border border-[#3B185F]/25 text-[#3B185F] text-xs font-bold transition cursor-pointer flex items-center gap-1">
              <span>👂</span><span id="mentorListenLabel">Listen</span>
            </button>
            <span id="mentorStateBadge" class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#F3EDF8] border border-[#3B185F]/20 text-[#3B185F] uppercase">${this.state}</span>
          </div>
        </div>

        <!-- 3D Coach Portrait (Stomach to Headroom) -->
        <div id="mentorStage" class="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden bg-gradient-to-b from-[#FAF7FC] via-[#F3EDF8] to-[#E6DAF2] border border-[#3B185F]/20 flex items-center justify-center">
          <div id="mentorThreeMount" class="w-full h-full"></div>

          <div id="mentorListenBanner" class="hidden absolute top-2.5 left-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-[#A12568] text-white text-[11px] font-semibold flex items-center justify-between shadow-md">
            <span id="mentorListenBannerText" style="color:#FFFFFF !important;">👂 ${name} is listening &amp; nodding... Speak now</span>
            <span class="w-2 h-2 rounded-full bg-white animate-ping"></span>
          </div>

          <div id="mentorCoachOverlay" class="absolute bottom-2.5 left-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-[#2A0E47]/85 backdrop-blur-md border border-white/15 flex items-center justify-between gap-2">
            <span id="mentorSignLabel" class="text-xs font-bold text-white truncate" style="color:#FFFFFF !important;">${this.currentSign.label}</span>
            <span id="mentorSignLang" class="text-[10px] font-semibold text-white/85 shrink-0" style="color:rgba(255,255,255,0.85) !important;">${this.currentSign.lang}</span>
          </div>
        </div>

        <!-- Dedicated Large Illustrated Sign Showcase -->
        <div id="mentorSignCard" class="rounded-2xl bg-white border-2 border-[#3B185F]/15 p-3.5 transition-all duration-300 shadow-sm">
          <div class="flex items-center justify-between gap-2 mb-2">
            <span id="mentorSignModeBadge" class="text-[10px] uppercase tracking-wider font-bold text-[#3B185F]">
              Target Sign Guide
            </span>
            <span id="mentorMotionPill" class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3EDF8] text-[#A12568]">
              Hold Steady
            </span>
          </div>

          <div class="w-full h-40 sm:h-44 rounded-xl bg-[#FAF7FC] border border-[#3B185F]/10 flex items-center justify-center overflow-hidden p-2">
            <div id="mentorSignVisual" class="w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center">
              ${createHandSVG(this.currentSign.poseConfig || {}, this.currentSign.label)}
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1">
            <span class="text-[11px] font-semibold text-[#645375] mr-1">Speed:</span>
            <button type="button" data-mentor-speed="0.5" class="mentor-spd-btn px-2 py-1 rounded-lg text-[11px] font-bold bg-[#EDE4F5] text-[#3B185F] cursor-pointer">0.5x</button>
            <button type="button" data-mentor-speed="1" class="mentor-spd-btn px-2 py-1 rounded-lg text-[11px] font-bold bg-[#3B185F] text-white cursor-pointer" style="color:#FFFFFF !important;">1x</button>
            <button type="button" data-mentor-speed="1.5" class="mentor-spd-btn px-2 py-1 rounded-lg text-[11px] font-bold bg-[#EDE4F5] text-[#3B185F] cursor-pointer">1.5x</button>
          </div>

          <button id="mentorReplayBtn" type="button"
            class="px-3 py-1.5 rounded-xl bg-[#EDE4F5] hover:bg-[#E0D0EE] border border-[#3B185F]/20 text-[#3B185F] text-[11px] font-bold transition cursor-pointer">
            ▶ Replay Sign
          </button>
        </div>

        <p id="mentorHintText" class="text-xs text-[#1F122B] leading-relaxed">
          Tap <strong>Listen</strong> to speak with ${name}, or press <strong>▶ Replay Sign</strong> to review the hand posture.
        </p>
      </div>
    `;

    this._container = host;
    this._bindControls(host);
    this._syncSignShowcaseVisual();
    this._initThree();
    this._loadGlbModel(this.getActiveGlbUrl());
  }

  _bindControls(host) {
    host.querySelectorAll('.mentor-spd-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playbackSpeed = parseFloat(btn.getAttribute('data-mentor-speed')) || 1.0;
        host.querySelectorAll('.mentor-spd-btn').forEach((b) => {
          const active = b === btn;
          b.className = active
            ? 'mentor-spd-btn px-2 py-1 rounded-lg text-[11px] font-bold bg-[#3B185F] text-white cursor-pointer'
            : 'mentor-spd-btn px-2 py-1 rounded-lg text-[11px] font-bold bg-[#EDE4F5] text-[#3B185F] cursor-pointer';
          b.style.color = active ? '#FFFFFF' : '#3B185F';
        });
        this._updateSignCardAnimation();
      });
    });

    host.querySelector('#mentorListenBtn')?.addEventListener('click', () => this.toggleListenMode());

    host.querySelector('#mentorZoomBtn')?.addEventListener('click', () => {
      this._handZoomMode = !this._handZoomMode;
      const lbl = host.querySelector('#mentorZoomLabel');
      const btn = host.querySelector('#mentorZoomBtn');
      if (lbl) {
        lbl.textContent = this._handZoomMode ? 'Full Coach' : 'Hand Zoom';
        lbl.style.setProperty('color', this._handZoomMode ? '#FFFFFF' : '#3B185F', 'important');
      }
      if (btn) {
        btn.className = this._handZoomMode
          ? 'px-2.5 py-1.5 rounded-full bg-[#3B185F] text-white text-[11px] font-bold transition cursor-pointer flex items-center gap-1 whitespace-nowrap shadow-sm'
          : 'px-2.5 py-1.5 rounded-full bg-[#EDE4F5] hover:bg-[#E0D0EE] border border-[#3B185F]/25 text-[#3B185F] text-[11px] font-bold transition cursor-pointer flex items-center gap-1 whitespace-nowrap';
        btn.style.color = this._handZoomMode ? '#FFFFFF' : '#3B185F';
      }
      if (lbl) lbl.style.color = this._handZoomMode ? '#FFFFFF' : '#3B185F';
      this._applyCameraFraming();
    });

    host.querySelector('#mentorReplayBtn')?.addEventListener('click', () => {
      this.demonstrate({
        id: this.currentSign.id,
        label: this.currentSign.label,
        poseConfig: this.currentSign.poseConfig,
        lang: this.currentSign.lang,
        steps: this.currentSign.steps,
        hint: this.currentSign.hint
      });
    });
  }

  _applyCameraFraming() {
    if (!this._camera || !this._controls) return;
    if (this._handZoomMode) {
      this._camera.position.copy(this._cameraFraming.handZoomPos);
      this._controls.target.copy(this._cameraFraming.handZoomTarget);
      this._controls.minDistance = this._cameraFraming.handZoomDist * 0.7;
      this._controls.maxDistance = this._cameraFraming.handZoomDist * 1.4;
      this._camera.lookAt(this._cameraFraming.handZoomTarget);
    } else {
      this._camera.position.copy(this._cameraFraming.coachPos);
      this._controls.target.copy(this._cameraFraming.coachTarget);
      this._controls.minDistance = this._cameraFraming.distance;
      this._controls.maxDistance = this._cameraFraming.distance;
      this._camera.lookAt(this._cameraFraming.coachTarget);
    }
    this._controls.update();
  }

  _syncSignShowcaseVisual() {
    const visualEl = this._container?.querySelector('#mentorSignVisual');
    const motionPill = this._container?.querySelector('#mentorMotionPill');
    if (visualEl) {
      visualEl.innerHTML = createHandSVG(this.currentSign.poseConfig || {}, this.currentSign.label);
    }
    if (motionPill) {
      const motion = String(this.currentSign.poseConfig?.motion || 'none').toLowerCase();
      motionPill.textContent =
        motion === 'wave' ? 'Motion: Wave' :
        motion === 'forward' ? 'Motion: Forward' :
        motion === 'circle' ? 'Motion: Circle' :
        motion === 'nod' ? 'Motion: Gentle Nod' :
        'Posture: Hold Steady';
    }
    this._updateSignCardAnimation();
  }

  _updateSignCardAnimation() {
    const card = this._container?.querySelector('#mentorSignCard');
    const visual = this._container?.querySelector('#mentorSignVisual');
    const badge = this._container?.querySelector('#mentorSignModeBadge');
    if (!visual) return;

    const animClasses = [
      'sanket-anim-wave',
      'sanket-anim-forward',
      'sanket-anim-circle',
      'sanket-anim-nod',
      'sanket-anim-hold'
    ];
    visual.classList.remove(...animClasses);

    const isActiveDemo = this._isDemoPlaying || this.state === 'demonstrate' || this.state === 'talk';
    const motion = String(this.currentSign.poseConfig?.motion || 'none').toLowerCase();
    const speedDuration = (1.5 / Math.max(0.5, this.playbackSpeed)).toFixed(2) + 's';
    visual.style.setProperty('--sanket-spd', speedDuration);

    if (isActiveDemo) {
      const cls =
        motion === 'wave' ? 'sanket-anim-wave' :
        motion === 'forward' ? 'sanket-anim-forward' :
        motion === 'circle' ? 'sanket-anim-circle' :
        motion === 'nod' ? 'sanket-anim-nod' :
        'sanket-anim-hold';
      visual.classList.add(cls);
      if (card) {
        card.classList.add('border-[#A12568]', 'ring-2', 'ring-[#A12568]/20');
        card.classList.remove('border-[#3B185F]/15');
      }
      if (badge) badge.textContent = `${this.getMentorName()} • ${this.currentSign.label}`;
    } else {
      if (card) {
        card.classList.remove('border-[#A12568]', 'ring-2', 'ring-[#A12568]/20');
        card.classList.add('border-[#3B185F]/15');
      }
      if (badge) badge.textContent = 'Target Sign Guide';
    }
  }

  _clearStepTimers() {
    this._stepTimers.forEach((id) => clearTimeout(id));
    this._stepTimers = [];
    this._isSpeakingSteps = false;
    this._activeStepIndex = 0;
    this._activeStepCount = 0;
  }

  speakStepsSlowly(steps = [], fallbackText = '') {
    this._clearStepTimers();
    this._isDemoPlaying = false;
    stopAllMentorAudio();

    const stripIntro = (val) =>
      String(val || '')
        .replace(/^(?:paru|uday|aria|aaryan)\s+is\s+demonstrating[^.:]*[.:]?\s*/i, '')
        .replace(/^step\s*\d+[.:]\s*/i, '')
        .trim();

    const queue = (Array.isArray(steps) ? steps : [])
      .map(stripIntro)
      .filter(Boolean);

    if (!queue.length && fallbackText) {
      const cleanFallback = stripIntro(fallbackText);
      if (cleanFallback) queue.push(cleanFallback);
    }
    if (!queue.length) return;

    this._isSpeakingSteps = true;
    this._isDemoPlaying = true;
    this._activeStepCount = queue.length;
    this._activeStepIndex = 0;
    this._stepProgress = 0;
    this._demoLoopsRemaining = Math.max(2, queue.length);

    const speakAt = (idx) => {
      if (idx >= queue.length) {
        this._isSpeakingSteps = false;
        this._isDemoPlaying = false;
        this._activeStepIndex = 0;
        this._activeStepCount = 0;
        this._demoLoopsRemaining = 0;
        this.setState('idle');
        return;
      }
      this._activeStepIndex = idx;
      this._stepProgress = 0;
      const line = `Step ${idx + 1}. ${queue[idx]}`;
      let advanced = false;
      let guardTimer = null;

      const goNext = () => {
        if (advanced) return;
        advanced = true;
        if (guardTimer) clearTimeout(guardTimer);
        const pauseTimer = setTimeout(() => speakAt(idx + 1), 350);
        this._stepTimers.push(pauseTimer);
      };

      safeSpeakMentor(line, this.gender, {
        styleLabel: 'SlowStep',
        rate: this.playbackSpeed === 0.5 ? 0.82 : this.playbackSpeed === 1.5 ? 1.18 : 0.94,
        onStart: () => {
          this._isDemoPlaying = true;
          this.setState('demonstrate');
        },
        onEnd: goNext
      });

      const safetyMs = Math.max(3600, line.length * 95);
      guardTimer = setTimeout(goNext, safetyMs);
      this._stepTimers.push(guardTimer);
    };

    speakAt(0);
  }

  toggleListenMode() {
    if (this._isListeningMic || this.state === 'listen') {
      this._stopListeningMic();
      this.setState('idle');
      return;
    }

    this._clearStepTimers();
    this._isDemoPlaying = false;
    stopAllMentorAudio();
    this.setState('listen');
    this._updateListenUI(true);

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      clearTimeout(this._listenFallbackTimeout);
      this._listenFallbackTimeout = setTimeout(() => {
        if (this.state === 'listen') this.setState('idle');
      }, 6000);
      return;
    }

    try {
      this._recognition = new SpeechRec();
      this._recognition.lang = 'en-IN';
      this._recognition.interimResults = false;
      this._recognition.maxAlternatives = 1;

      this._recognition.onstart = () => {
        this._isListeningMic = true;
        this._updateListenUI(true);
      };

      this._recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript.trim()) {
          this._handleSpokenInput(transcript.trim());
        }
      };

      this._recognition.onerror = () => {
        this._stopListeningMic();
        this.setState('idle');
      };

      this._recognition.onend = () => {
        this._stopListeningMic();
        if (this.state === 'listen') this.setState('idle');
      };

      this._recognition.start();
    } catch {
      clearTimeout(this._listenFallbackTimeout);
      this._listenFallbackTimeout = setTimeout(() => {
        if (this.state === 'listen') this.setState('idle');
      }, 6000);
    }
  }

  _stopListeningMic() {
    this._isListeningMic = false;
    clearTimeout(this._listenFallbackTimeout);
    this._updateListenUI(false);
    if (this._recognition) {
      try { this._recognition.stop(); } catch {}
      this._recognition = null;
    }
  }

  _updateListenUI(listening) {
    const btn = this._container?.querySelector('#mentorListenBtn');
    const lbl = this._container?.querySelector('#mentorListenLabel');
    const banner = this._container?.querySelector('#mentorListenBanner');
    if (btn) {
      btn.className = listening
        ? 'px-3 py-1.5 rounded-full bg-[#A12568] text-white text-xs font-bold transition cursor-pointer flex items-center gap-1 shadow-sm'
        : 'px-3 py-1.5 rounded-full bg-[#EDE4F5] hover:bg-[#E0D0EE] border border-[#3B185F]/25 text-[#3B185F] text-xs font-bold transition cursor-pointer flex items-center gap-1';
      btn.style.color = listening ? '#FFFFFF' : '#3B185F';
    }
    if (lbl) lbl.textContent = listening ? 'Listening...' : 'Listen';
    if (banner) banner.classList.toggle('hidden', !listening);
  }

  _handleSpokenInput(text) {
    const clean = text.toUpperCase();
    const detectedWord =
      clean.includes('THANK') ? 'THANK YOU' :
      clean.includes('NAMASTE') ? 'NAMASTE' :
      clean.includes('FAMILY') ? 'FAMILY' :
      clean.includes('HELP') ? 'HELP' :
      clean.includes('SORRY') ? 'SORRY' :
      clean.includes('PLEASE') ? 'PLEASE' :
      clean.includes('LOVE') ? 'I LOVE YOU' :
      clean.includes('GOOD') ? 'GOOD' :
      'HELLO';

    const poseMap = {
      'HELLO': { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', motion: 'wave' },
      'THANK YOU': { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'forward' },
      'NAMASTE': { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'nod', twoHand: true },
      'FAMILY': { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half', motion: 'circle', twoHand: true },
      'HELP': { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'nod', twoHand: true },
      'SORRY': { thumb: 'out', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'circle' },
      'PLEASE': { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'circle' },
      'I LOVE YOU': { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'up', motion: 'wave' },
      'GOOD': { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'forward' }
    };

    const steps = [
      'Hold your hand comfortably in front of your upper chest.',
      `Shape your fingers for ${detectedWord.toLowerCase()}.`,
      'Move smoothly and hold the posture steady.'
    ];

    this.demonstrate({
      label: detectedWord,
      poseConfig: poseMap[detectedWord] || poseMap['HELLO'],
      steps,
      lang: 'ISL'
    });

    if (this.onUserSpoke) this.onUserSpoke(text, detectedWord);
  }

  setGender(gender) {
    const next = gender === 'male' ? 'male' : 'female';
    if (this.gender === next && this._modelRoot) return;
    this.gender = next;
    localStorage.setItem('sanket_shala_assistant_gender', next);

    const name = this.getMentorName();
    const titleEl = this._container?.querySelector('#mentorCardTitle');
    if (titleEl) titleEl.textContent = name;
    const listenBannerText = this._container?.querySelector('#mentorListenBannerText');
    if (listenBannerText) listenBannerText.textContent = `👂 ${name} is listening & nodding... Speak now`;
    this._updateCaptionAndHint();
    this._updateSignCardAnimation();

    if (this._scene) {
      this._loadGlbModel(this.getActiveGlbUrl());
    }
  }

  setState(nextState) {
    this.state = nextState || 'idle';
    const badge = this._container?.querySelector('#mentorStateBadge');
    if (badge) badge.textContent = this.state;
    if (this.state !== 'listen') this._updateListenUI(false);
    this._updateSignCardAnimation();
  }

  setPose(label, poseConfig = null, lang = 'ISL', extra = {}) {
    const cleanLabel = String(label || 'Sign').toUpperCase();
    const nextId = extra?.id || this.currentSign.id || '';
    this.currentSign = {
      ...this.currentSign,
      id: nextId,
      label: cleanLabel,
      poseConfig,
      lang: lang || 'ISL',
      steps: Array.isArray(extra?.steps) ? extra.steps : this.currentSign.steps,
      hint: typeof extra?.hint === 'string' ? extra.hint : this.currentSign.hint
    };
    const clip = getMocapClip(nextId) || getMocapClip(cleanLabel);
    this._demoDuration = clip ? Math.max(1.6, clip.duration || 2.6) : 2.6;
    this._updateCaptionAndHint();
    this._syncSignShowcaseVisual();
  }

  demonstrate(signOrConfig) {
    if (!signOrConfig) return;
    const id = signOrConfig.id || '';
    const label = signOrConfig.label || signOrConfig.word || 'Sign';
    const poseConfig = signOrConfig.poseConfig || signOrConfig.pose || null;
    const lang = signOrConfig.lang || 'ISL';
    const steps = Array.isArray(signOrConfig.steps) ? signOrConfig.steps : [];
    const hint = signOrConfig.hint || signOrConfig.spokenText || '';

    this.currentSign = {
      id,
      label: String(label).toUpperCase(),
      poseConfig,
      lang,
      steps,
      hint
    };

    const clip = getMocapClip(id) || getMocapClip(this.currentSign.label);
    this._demoDuration = clip ? Math.max(1.6, clip.duration || 2.6) : 2.6;

    this._updateCaptionAndHint();
    this._syncSignShowcaseVisual();

    this._demoProgress = 0;
    this._isDemoPlaying = true;
    this._demoLoopsRemaining = 2;
    this.setState('demonstrate');

    if (signOrConfig.autoSpeakSteps !== false && !signOrConfig.silent) {
      const stepList = steps.length
        ? steps
        : hint
          ? [hint]
          : [];
      if (stepList.length) {
        this.speakStepsSlowly(stepList, '');
      }
    }
  }

  setAvatarImage() {}

  dispose() {
    window.removeEventListener('resize', this._onResize);
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    this._clearStepTimers();
    this._stopListeningMic();
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = null;

    if (this._modelRoot && this._scene) {
      this._scene.remove(this._modelRoot);
      this._disposeModelRoot(this._modelRoot);
    }
    this._modelRoot = null;
    this._animator = new VrmSignAnimator();

    if (this._disposeStudioLights) {
      this._disposeStudioLights();
      this._disposeStudioLights = null;
    }
    if (this._controls) {
      this._controls.dispose();
      this._controls = null;
    }
    if (this._renderer) {
      this._renderer.dispose();
      const canvas = this._renderer.domElement;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      this._renderer = null;
    }
    this._scene = null;
    this._camera = null;
  }

  _handleResize() {
    const mount = this._container?.querySelector('#mentorThreeMount');
    if (!mount || !this._renderer || !this._camera) return;
    const w = Math.max(200, mount.clientWidth || 320);
    const h = Math.max(200, mount.clientHeight || 260);
    this._camera.aspect = w / h;
    this._camera.updateProjectionMatrix();
    this._renderer.setSize(w, h);
  }

  _updateCaptionAndHint() {
    const lbl = this._container?.querySelector('#mentorSignLabel');
    const lng = this._container?.querySelector('#mentorSignLang');
    const hint = this._container?.querySelector('#mentorHintText');
    if (lbl) lbl.textContent = this.currentSign.label;
    if (lng) {
      const hasMocap = Boolean(getMocapClip(this.currentSign.id) || getMocapClip(this.currentSign.label));
      lng.textContent = hasMocap ? `${this.currentSign.lang} • Human Mocap` : this.currentSign.lang;
    }
    if (hint) {
      const desc = this.currentSign.hint || this.currentSign.poseConfig?.hint || `Follow the illustrated sign guide for ${this.currentSign.label} in ISL.`;
      hint.textContent = `${this.getMentorName()} • ${desc}`;
    }
  }

  _initThree() {
    const mount = this._container?.querySelector('#mentorThreeMount');
    if (!mount) return;
    this.dispose();

    const width = Math.max(200, mount.clientWidth || 320);
    const height = Math.max(200, mount.clientHeight || 260);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 50);
    camera.position.copy(this._cameraFraming.coachPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    this._disposeStudioLights = setupStudioSceneAndLights(renderer, scene);

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.target.copy(this._cameraFraming.coachTarget);
    controls.minDistance = this._cameraFraming.distance;
    controls.maxDistance = this._cameraFraming.distance;
    controls.minPolarAngle = Math.PI * 0.44;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.minAzimuthAngle = -0.35;
    controls.maxAzimuthAngle = 0.35;

    this._scene = scene;
    this._camera = camera;
    this._renderer = renderer;
    this._controls = controls;
    this._clock.start();
    window.addEventListener('resize', this._onResize);

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._handleResize());
      this._resizeObserver.observe(mount);
    }

    const animate = () => {
      this._rafId = requestAnimationFrame(animate);
      const delta = Math.min(this._clock.getDelta(), 0.05);
      const elapsed = this._clock.elapsedTime;

      if (this._isDemoPlaying) {
        if (this._isSpeakingSteps && this._activeStepCount > 1) {
          // Align animation phase directly to the spoken step (Step 1: setup, Step 2: peak hold, Step 3+: sweep)
          const frac = Math.min(1, this._activeStepIndex / Math.max(1, this._activeStepCount));
          const span = 1 / this._activeStepCount;
          this._stepProgress = Math.min(1, this._stepProgress + (delta * this.playbackSpeed) / 1.8);
          const targetT = Math.min(0.98, frac + span * (0.35 + 0.55 * Math.sin(this._stepProgress * Math.PI * 0.5)));
          this._demoProgress += (targetT - this._demoProgress) * Math.min(1, delta * 5.5);
        } else {
          this._demoProgress += (delta * this.playbackSpeed) / this._demoDuration;
          if (this._demoProgress >= 1.0) {
            this._demoProgress = this._demoProgress % 1.0;
            if (!this._isSpeakingSteps) {
              if (this._demoLoopsRemaining > 1) {
                this._demoLoopsRemaining -= 1;
              } else {
                this._demoProgress = 0;
                this._demoLoopsRemaining = 0;
                this._isDemoPlaying = false;
                if (this.state === 'demonstrate') this.setState('idle');
                else this._updateSignCardAnimation();
              }
            }
          }
        }
      }

      if (this._modelRoot && this._animator?.rig) {
        this._animator.updatePose({
          root: this._modelRoot,
          state: this.state,
          elapsed,
          delta,
          isDemoPlaying: this._isDemoPlaying,
          demoCycleT: this._demoProgress,
          signLabel: this.currentSign.label,
          signId: this.currentSign.id,
          poseConfig: this.currentSign.poseConfig
        });
      }

      if (this._controls) this._controls.update();
      if (this._renderer && this._scene && this._camera) {
        this._renderer.render(this._scene, this._camera);
      }
    };
    animate();
  }

  _disposeModelRoot(root) {
    if (!root) return;
    root.traverse((node) => {
      if (node.isMesh) {
        node.geometry?.dispose?.();
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => {
          m?.map?.dispose?.();
          m?.dispose?.();
        });
      }
    });
  }

  async _loadGlbModel(url) {
    if (!this._scene) return;
    const token = ++this._loadToken;

    const loader = new GLTFLoader();
    try {
      const gltf = await new Promise((resolve, reject) => {
        loader.load(url, resolve, undefined, reject);
      });

      if (!this._scene || token !== this._loadToken) {
        this._disposeModelRoot(gltf?.scene);
        return;
      }
      if (this._modelRoot) {
        this._scene.remove(this._modelRoot);
        this._disposeModelRoot(this._modelRoot);
      }

      const root = gltf.scene;
      upgradeModelMaterialsForRealism(root);
      this._orientAndNormalizeVRM(root);
      this._animator.calibrate(root);
      this._scene.add(root);
      this._modelRoot = root;
    } catch (err) {
      if (token !== this._loadToken) return;
      console.warn('GLB load warning:', url, err);
      this.onToast(`Could not load ${url}. Check that the file is in ./assets/.`, 'info');
    }
  }

  _orientAndNormalizeVRM(root) {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.setScalar(1);
    root.updateMatrixWorld(true);

    let headObj = null;
    let eyeObj = null;
    root.traverse((node) => {
      if (node.isSkinnedMesh) {
        node.frustumCulled = false;
      }
      const rawLower = (node.name || '').toLowerCase();
      const n = rawLower.replace(/^mixamorig:?/, '').replace(/_\d+$/, '');
      if (n === 'avatar_head' || n === 'head' || (n.includes('head') && !n.includes('normalized') && !n.includes('end') && !n.includes('mesh') && !n.includes('top'))) {
        headObj = node;
      }
      if (n === 'avatar_eyel' || n === 'lefteye' || (n.includes('eyel') && !n.includes('normalized') && !n.includes('end'))) {
        eyeObj = node;
      }
    });

    if (headObj && eyeObj) {
      const pHead = new THREE.Vector3();
      const pEye = new THREE.Vector3();
      headObj.getWorldPosition(pHead);
      eyeObj.getWorldPosition(pEye);
      if (pEye.z < pHead.z) {
        root.rotation.y = Math.PI;
        root.updateMatrixWorld(true);
      }
    }

    const box = new THREE.Box3().setFromObject(root, true);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 1.80 / maxDim;
    root.scale.setScalar(scale);

    root.position.x = -center.x * scale;
    root.position.y = -box.min.y * scale;
    root.position.z = -center.z * scale;
    root.updateMatrixWorld(true);

    // Recompute exact world bounding box so X=0 is dead-center across all layouts
    const normBox = new THREE.Box3().setFromObject(root, true);
    const normCenter = new THREE.Vector3();
    normBox.getCenter(normCenter);
    root.position.x -= normCenter.x;
    root.position.z -= normCenter.z;
    root.updateMatrixWorld(true);

    // Frame from stomach/waist (48% height) to +8% clear headroom above top of head/cap
    const finalBox = new THREE.Box3().setFromObject(root, true);
    const modelMinY = finalBox.isEmpty() ? 0 : finalBox.min.y;
    const modelMaxY = finalBox.isEmpty() ? 1.80 : finalBox.max.y;
    const totalHeight = Math.max(0.5, modelMaxY - modelMinY);

    const stomachY = modelMinY + totalHeight * 0.48;
    const topHeadroomY = modelMaxY + totalHeight * 0.08;
    const targetY = (stomachY + topHeadroomY) * 0.5;
    const visibleHeight = topHeadroomY - stomachY;

    const fovRad = THREE.MathUtils.degToRad(this._camera ? this._camera.fov : 34);
    const camDistance = visibleHeight / (2 * Math.tan(fovRad * 0.5));

    const handZoomCenterY = modelMinY + totalHeight * 0.745;
    this._cameraFraming.distance = camDistance;
    this._cameraFraming.coachTarget.set(0, targetY, 0);
    this._cameraFraming.coachPos.set(0, targetY, camDistance);
    this._cameraFraming.handZoomTarget.set(0, handZoomCenterY, 0.14);
    this._cameraFraming.handZoomDist = camDistance * 0.70;
    this._cameraFraming.handZoomPos.set(0, handZoomCenterY + 0.02, camDistance * 0.70);
    this._applyCameraFraming();
  }
}