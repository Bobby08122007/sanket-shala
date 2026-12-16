// js/sanket-assistant.js — Conversational ISL Mentor (Paru & Uday) + Smooth Voice & Front-Facing 3D Stage
import * as THREE from 'three';
import { ThreeMentorStage } from './three-mentor-stage.js';
import { APP_CONFIG } from './config.js';

const STORAGE_KEY_GENDER = 'sanket_shala_assistant_gender';
const STORAGE_KEY_FEEDBACK = 'sanket_shala_user_feedback';
const STORAGE_KEY_USER_NAME = 'sanket_shala_chat_user_name';

const MENTORS = {
  female: {
    id: 'female',
    name: 'Paru',
    role: 'Female ISL Sign Mentor',
    modelSrc: APP_CONFIG?.mediaAssets?.femaleMentorGlb || './assets/aria.glb',
    voicePitch: 1.0,
    voiceRate: 1.0,
    voiceRegex: /\b(heera|neerja|veena|zira|samantha|hazel|susan|jenny|paru|aria)\b/i,
    greeting:
      "Hi! I'm Paru, your Sanket Shala mentor. Chat with me about ISL signs, how the website works, or share how your learning experience is going!"
  },
  male: {
    id: 'male',
    name: 'Uday',
    role: 'Male ISL Sign Mentor',
    modelSrc: APP_CONFIG?.mediaAssets?.maleMentorGlb || './assets/aaryan.glb',
    voicePitch: 1.0,
    voiceRate: 1.0,
    voiceRegex: /\b(ravi|hemant|prabhat|rishi|david|mark|daniel|george|james|uday|aaryan)\b/i,
    greeting:
      "Hey there! I'm Uday, your Sanket Shala mentor. Ask me anything about ISL signs, website features, or tell me about your practice experience!"
  }
};

const SIGN_GUIDES = {
  hello: {
    title: 'HELLO (ISL)',
    steps: [
      'Raise your open palm with fingers spread near your temple or shoulder.',
      'Wave your hand smoothly side to side with a warm expression.',
      'Keep your hand centered and steady inside the camera frame.'
    ]
  },
  namaste: {
    title: 'NAMASTE / GREETINGS (ISL)',
    steps: [
      'Bring both open palms together neatly in front of your chest.',
      'Keep fingers pointing upward and give a gentle, respectful nod.'
    ]
  },
  goodbye: {
    title: 'GOODBYE (ISL)',
    steps: [
      'Hold your open hand outward at shoulder height.',
      'Fold your fingers gently downward and back up in a farewell wave.'
    ]
  },
  please: {
    title: 'PLEASE (ISL)',
    steps: [
      'Place your flat open palm gently over the center of your chest.',
      'Move your palm in a smooth, polite circular motion.'
    ]
  },
  'thank you': {
    title: 'THANK YOU (ISL)',
    steps: [
      'Touch your flat fingertips lightly near your chin.',
      'Move your hand smoothly forward toward the person you are thanking.'
    ]
  },
  sorry: {
    title: 'SORRY (ISL)',
    steps: [
      'Form a closed fist with your dominant hand.',
      'Rub it gently in a circular motion over your chest.'
    ]
  },
  'i love you': {
    title: 'I LOVE YOU (ISL)',
    steps: [
      'Extend your thumb, index finger, and pinky finger straight out.',
      'Keep your middle and ring fingers folded neatly into your palm.'
    ]
  },
  good: {
    title: 'GOOD (ISL)',
    steps: [
      'Hold a clean thumbs-up gesture in front of your chest.',
      'Move it slightly forward with a positive expression.'
    ]
  },
  welcome: {
    title: 'WELCOME (ISL)',
    steps: [
      'Hold an open flat hand with fingers together.',
      'Sweep your palm smoothly inward toward yourself in an inviting gesture.'
    ]
  },
  'good morning': {
    title: 'GOOD MORNING (ISL)',
    steps: [
      'Show the GOOD thumbs-up gesture first.',
      'Follow it by raising an open palm upward like the rising morning sun.'
    ]
  },
  'good night': {
    title: 'GOOD NIGHT (ISL)',
    steps: [
      'Show the GOOD thumbs-up gesture first.',
      'Follow it by lowering your curved hand gently downward to represent night.'
    ]
  },
  'how are you': {
    title: 'HOW ARE YOU (ISL)',
    steps: [
      'Hold curved hands in front of your chest and roll them forward.',
      'Finish by pointing your index finger politely toward the other person.'
    ]
  },
  'me/i': {
    title: 'Me/I (ISL)',
    steps: [
      'Extend your index finger and curl the remaining fingers.',
      'Point your index finger cleanly toward the center of your own chest.'
    ]
  },
  you: {
    title: 'YOU (ISL)',
    steps: [
      'Extend your index finger forward at chest height.',
      'Point directly toward the person you are addressing.'
    ]
  },
  friend: {
    title: 'FRIEND (ISL)',
    steps: [
      'Bring both index fingers up near chest height.',
      'Hook or tap them together gently in front of you.'
    ]
  },
  help: {
    title: 'HELP (ISL)',
    steps: [
      'Place a thumbs-up fist resting on top of your flat open palm.',
      'Lift both hands upward together smoothly.'
    ]
  },
  water: {
    title: 'WATER (ISL)',
    steps: [
      'Cup your hand lightly as if holding a small glass of water.',
      'Tilt it gently toward your mouth.'
    ]
  },
  ok: {
    title: 'OK / PERFECT (ISL)',
    steps: [
      'Touch your thumb and index fingertip together to form a clean circle.',
      'Keep your middle, ring, and pinky fingers extended upward.'
    ]
  },
  eat: {
    title: 'EAT / FOOD (ISL)',
    steps: [
      'Bunch all five fingertips together neatly.',
      'Bring them gently toward your mouth twice.'
    ]
  },
  drink: {
    title: 'DRINK (ISL)',
    steps: [
      'Curve your hand into a C-shape as if holding a cup.',
      'Tilt it smoothly upward toward your mouth.'
    ]
  },
  learn: {
    title: 'LEARN (ISL)',
    steps: [
      'Hold one flat open palm facing upward like an open book.',
      'Pinch your other hand’s fingertips off the palm and lift upward toward your forehead.'
    ]
  },
  understand: {
    title: 'UNDERSTAND (ISL)',
    steps: [
      'Hold a closed fist near your forehead or temple.',
      'Flick your index finger straight upward as if a light bulb turned on.'
    ]
  },
  mother: {
    title: 'MOTHER (ISL)',
    steps: [
      'Spread all five fingers of your open hand wide.',
      'Tap your open thumb gently near your chin twice.'
    ]
  },
  father: {
    title: 'FATHER (ISL)',
    steps: [
      'Spread all five fingers of your open hand wide.',
      'Tap your open thumb gently near your forehead twice.'
    ]
  },
  family: {
    title: 'FAMILY (ISL)',
    steps: [
      'Form an F-handshape (thumb and index tips touching) on both hands.',
      'Sweep both hands outward in a circle until they meet in front of you.'
    ]
  },
  home: {
    title: 'HOME (ISL)',
    steps: [
      'Angle both flat open palms together at the fingertips like a pitched roof.',
      'Hold the roof shape steady in front of you.'
    ]
  },
  school: {
    title: 'SCHOOL / STUDY (ISL)',
    steps: [
      'Hold both flat open palms facing each other in front of your chest.',
      'Bring them together gently twice.'
    ]
  },
  work: {
    title: 'WORK (ISL)',
    steps: [
      'Form closed fists with both hands.',
      'Tap the base of your dominant fist gently on top of your other wrist twice.'
    ]
  },
  what: {
    title: 'WHAT (ISL)',
    steps: [
      'Hold both open palms facing upward.',
      'Give a gentle side-to-side questioning shrug with your hands.'
    ]
  },
  where: {
    title: 'WHERE (ISL)',
    steps: [
      'Raise your index finger upright.',
      'Wag it smoothly side to side with a questioning expression.'
    ]
  },
  when: {
    title: 'WHEN (ISL)',
    steps: [
      'Hold one index finger upright.',
      'Circle your other index finger around it and tap the tip.'
    ]
  },
  why: {
    title: 'WHY (ISL)',
    steps: [
      'Touch your forehead lightly with your fingertips.',
      'Draw your hand forward into a Y-shape.'
    ]
  },
  today: {
    title: 'TODAY / NOW (ISL)',
    steps: [
      'Hold both open palms facing upward in front of you.',
      'Drop both hands slightly downward together cleanly.'
    ]
  },
  tomorrow: {
    title: 'TOMORROW (ISL)',
    steps: [
      'Place your thumb tip near your cheek.',
      'Arc your hand smoothly forward to show the day ahead.'
    ]
  },
  stop: {
    title: 'STOP / WAIT (ISL)',
    steps: [
      'Hold your flat open palm facing firmly forward.',
      'Keep your fingers together and hold steady.'
    ]
  },
  happy: {
    title: 'HAPPY (ISL)',
    steps: [
      'Place your flat open palm over your chest.',
      'Brush it upward repeatedly with a bright, happy expression.'
    ]
  },
  fine: {
    title: 'FINE / WELL (ISL)',
    steps: [
      'Spread all five fingers of your open hand.',
      'Tap your thumb tip lightly against the center of your chest.'
    ]
  }
};

const SIGN_KEYS = Object.keys(SIGN_GUIDES);

const ISL_FACTS = [
  'Indian Sign Language (ISL) uses two-handed fingerspelling for letters A–Z, unlike American Sign Language (ASL) which uses one hand!',
  'In ISL, facial expressions, eyebrow movement, and head nods are part of grammar—for example, raising eyebrows helps mark a yes/no question.',
  'ISL has its own visual sentence structure (often Topic–Comment order), which is why learning whole signs alongside letters builds real fluency fast.'
];

const QUICK_PROMPTS = [
  'How do I sign HELLO?',
  'How does Sanket Shala work?',
  'Tell me an ISL fun fact',
  'Share my experience'
];

let nameObserverStarted = false;
let activeChatUtterance = null;
let chatSpeakTimer = null;

function formatStepLines(steps = []) {
  return (Array.isArray(steps) ? steps : [])
    .map((s) =>
      String(s || '')
        .replace(/^(?:paru|uday|aria|aaryan)\s+is\s+demonstrating[^.:]*[.:]?\s*/i, '')
        .replace(/^step\s*\d+[.:]\s*/i, '')
        .trim()
    )
    .filter(Boolean)
    .map((s, i) => `Step ${i + 1}. ${s}`);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSavedGender() {
  const saved = localStorage.getItem(STORAGE_KEY_GENDER);
  return saved === 'male' || saved === 'female' ? saved : 'female';
}

function getSavedUserName() {
  try {
    return localStorage.getItem(STORAGE_KEY_USER_NAME) || '';
  } catch {
    return '';
  }
}

function setSavedUserName(name) {
  try {
    localStorage.setItem(STORAGE_KEY_USER_NAME, name);
  } catch {}
}

function saveFeedbackEntry(text) {
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_FEEDBACK) || '[]');
    const list = Array.isArray(existing) ? existing : [];
    list.push({ text: String(text || '').trim(), timestamp: new Date().toISOString() });
    if (list.length > 30) list.shift();
    localStorage.setItem(STORAGE_KEY_FEEDBACK, JSON.stringify(list));
  } catch {}
}

function replaceMentorNamesInTree(rootNode) {
  if (!rootNode) return;
  const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT, null);
  let node;
  while ((node = walker.nextNode())) {
    const parentTag = node.parentElement?.tagName;
    if (parentTag === 'SCRIPT' || parentTag === 'STYLE') continue;
    const val = node.nodeValue;
    if (!val || (!/\bAria\b/.test(val) && !/\bAaryan\b/.test(val))) continue;
    node.nodeValue = val
      .replace(/\bAria\b/g, 'Paru')
      .replace(/\bAaryan\b/g, 'Uday');
  }
}

function syncMentorNamesAcrossPage() {
  if (typeof document === 'undefined' || !document.body) return;
  replaceMentorNamesInTree(document.body);

  if (!nameObserverStarted && typeof MutationObserver !== 'undefined') {
    nameObserverStarted = true;
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((added) => {
          if (added.nodeType === Node.TEXT_NODE) {
            const val = added.nodeValue;
            if (val && (/\bAria\b/.test(val) || /\bAaryan\b/.test(val))) {
              added.nodeValue = val.replace(/\bAria\b/g, 'Paru').replace(/\bAaryan\b/g, 'Uday');
            }
          } else if (added.nodeType === Node.ELEMENT_NODE) {
            replaceMentorNamesInTree(added);
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

function renderFallbackAvatar(gender, sizeClass = 'w-10 h-10') {
  if (gender === 'male') {
    return `
      <svg viewBox="0 0 100 100" class="${sizeClass} rounded-xl bg-[#2A0E47] border border-[#A12568]/50 p-1 shrink-0" aria-hidden="true">
        <circle cx="50" cy="38" r="18" fill="#FDBA74" />
        <path d="M 32 34 C 33 18, 67 18, 68 34 C 62 25, 38 25, 32 34 Z" fill="#1F122B" />
        <circle cx="43" cy="39" r="2.6" fill="#0F172A" />
        <circle cx="57" cy="39" r="2.6" fill="#0F172A" />
        <path d="M 43 48 Q 50 54 57 48" fill="none" stroke="#0F172A" stroke-width="2.4" stroke-linecap="round" />
        <path d="M 22 92 C 25 71, 38 65, 50 65 C 62 65, 75 71, 78 92 Z" fill="#1E1B24" stroke="#A12568" stroke-width="1.8" />
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 100 100" class="${sizeClass} rounded-xl bg-[#2A0E47] border border-[#A12568]/50 p-1 shrink-0" aria-hidden="true">
      <path d="M 27 46 C 27 22, 73 22, 73 46 L 76 68 L 24 68 Z" fill="#3B185F" />
      <circle cx="50" cy="43" r="17" fill="#FDE68A" />
      <circle cx="43.5" cy="43" r="2.6" fill="#0F172A" />
      <circle cx="56.5" cy="43" r="2.6" fill="#0F172A" />
      <path d="M 43.5 51 Q 50 57 56.5 51" fill="none" stroke="#9F1239" stroke-width="2.4" stroke-linecap="round" />
      <path d="M 22 92 C 25 71, 38 65, 50 65 C 62 65, 75 71, 78 92 Z" fill="#6D28D9" stroke="#F3EDF8" stroke-width="1.8" />
    </svg>
  `;
}

function renderAvatar(gender, sizeClass = 'w-10 h-10') {
  return renderFallbackAvatar(gender, sizeClass);
}

/**
 * Hooks into Three.js scene.onBeforeRender so the loaded GLB mentor always
 * turns to face the user's camera, lowers T-pose arms, and frames from the
 * stomach up with clear headroom above the head/cap.
 */
function attachFrontFacingHook(stageInstance) {
  if (!stageInstance || typeof stageInstance !== 'object') return false;

  let scene = null;
  let camera = null;
  let controls = null;

  for (const val of Object.values(stageInstance)) {
    if (!val || typeof val !== 'object') continue;
    if (val.isScene) scene = val;
    else if (val.isCamera) camera = val;
    else if (val.target && typeof val.update === 'function') controls = val;
  }

  if (!scene) return false;
  if (scene.userData.__sanketFrontHookAttached) return true;
  scene.userData.__sanketFrontHookAttached = true;

  scene.onBeforeRender = () => {
    let pivot = scene.children.find((c) => c.name === '__sanketFrontPivot');
    const looseModels = scene.children.filter(
      (c) => !c.isLight && !c.isCamera && c.name !== '__sanketFrontPivot'
    );

    if (looseModels.length > 0) {
      if (!pivot) {
        pivot = new THREE.Group();
        pivot.name = '__sanketFrontPivot';
        scene.add(pivot);
      } else {
        while (pivot.children.length > 0) {
          pivot.remove(pivot.children[0]);
        }
      }
      const latestModel = looseModels[looseModels.length - 1];
      pivot.add(latestModel);
      pivot.rotation.set(0, 0, 0);
      pivot.userData.framed = false;
      pivot.userData.flipped = false;
    }

    if (!pivot || pivot.children.length === 0) return;

    let hasMesh = false;
    let headObj = null;
    let eyeObj = null;
    let lArm = null;
    let rArm = null;
    let lForeArm = null;
    let rForeArm = null;

    pivot.traverse((node) => {
      if (node.isMesh || node.isSkinnedMesh) {
        hasMesh = true;
        node.frustumCulled = false;
      }
      const n = String(node.name || '').toLowerCase();
      if (
        !headObj &&
        (n === 'avatar_head' ||
          (n.includes('head') && !n.includes('normalized') && !n.includes('end') && !n.includes('mesh')))
      ) {
        headObj = node;
      }
      if (
        !eyeObj &&
        (n === 'avatar_eyel' || (n.includes('eyel') && !n.includes('normalized') && !n.includes('end')))
      ) {
        eyeObj = node;
      }
      if (!n.includes('normalized_')) {
        if (!lArm && (n.endsWith('leftarm') || n.includes('upperarm_l') || n === 'left_upper_arm')) lArm = node;
        if (!rArm && (n.endsWith('rightarm') || n.includes('upperarm_r') || n === 'right_upper_arm')) rArm = node;
        if (!lForeArm && (n.includes('leftforearm') || n.includes('lowerarm_l'))) lForeArm = node;
        if (!rForeArm && (n.includes('rightforearm') || n.includes('lowerarm_r'))) rForeArm = node;
      }
    });

    if (!hasMesh) return;

    const currentHeadId = headObj ? headObj.uuid : 'none';
    if (pivot.userData.lastHeadId !== currentHeadId) {
      pivot.userData.lastHeadId = currentHeadId;
      pivot.userData.framed = false;
      pivot.userData.flipped = false;
    }

    pivot.updateMatrixWorld(true);

    // Ensure the avatar's face always points toward the user's camera
    if (headObj && eyeObj && camera) {
      const pHead = new THREE.Vector3();
      const pEye = new THREE.Vector3();
      const pCam = new THREE.Vector3();
      headObj.getWorldPosition(pHead);
      eyeObj.getWorldPosition(pEye);
      camera.getWorldPosition(pCam);

      const faceDir = pEye.clone().sub(pHead);
      faceDir.y = 0;
      const toCamDir = pCam.clone().sub(pHead);
      toCamDir.y = 0;

      if (faceDir.lengthSq() > 1e-8 && toCamDir.lengthSq() > 1e-8 && faceDir.dot(toCamDir) < 0) {
        pivot.rotation.y += Math.PI;
        pivot.updateMatrixWorld(true);
      }
    } else if (!pivot.userData.flipped) {
      pivot.rotation.y = Math.PI;
      pivot.userData.flipped = true;
      pivot.updateMatrixWorld(true);
    }

    // Relax horizontal T-pose arms into a natural friendly posture
    if (lArm && Math.abs(lArm.rotation.z) < 0.35) {
      lArm.rotation.z = 1.15;
      lArm.rotation.x = 0.12;
    }
    if (rArm && Math.abs(rArm.rotation.z) < 0.35) {
      rArm.rotation.z = -1.15;
      rArm.rotation.x = 0.12;
    }
    if (lForeArm && Math.abs(lForeArm.rotation.y) < 0.2) {
      lForeArm.rotation.y = -0.2;
    }
    if (rForeArm && Math.abs(rForeArm.rotation.y) < 0.2) {
      rForeArm.rotation.y = 0.2;
    }

    // Frame centered from stomach/waist up with clear headroom above head/cap
    if (camera && !pivot.userData.framed) {
      pivot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(pivot, true);
      if (!box.isEmpty()) {
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        if (size.y > 0.1) {
          let focusX = center.x;
          if (headObj) {
            const pHead = new THREE.Vector3();
            headObj.getWorldPosition(pHead);
            focusX = pHead.x;
          }

          const stomachY = box.min.y + size.y * 0.46;
          const topHeadroomY = box.max.y + size.y * 0.09;
          const targetY = (stomachY + topHeadroomY) * 0.5;
          const visibleHeight = topHeadroomY - stomachY;
          const fovRad = THREE.MathUtils.degToRad(camera.fov || 35);
          const dist = visibleHeight / (2 * Math.tan(fovRad * 0.5));

          camera.position.set(focusX, targetY, center.z + dist);
          camera.lookAt(focusX, targetY, center.z);
          if (controls) {
            controls.target.set(focusX, targetY, center.z);
            controls.enableZoom = false;
            controls.enablePan = false;
            controls.minDistance = dist;
            controls.maxDistance = dist;
            controls.update();
          }
          pivot.userData.framed = true;
        }
      }
    }
  };

  return true;
}

const SIGN_ALIASES = [
  { pattern: /\bgood\s+morning\b/i, key: 'good morning' },
  { pattern: /\bgood\s+night\b/i, key: 'good night' },
  { pattern: /\bhow\s+are\s+you\b/i, key: 'how are you' },
  { pattern: /\bi\s+love\s+you\b/i, key: 'i love you' },
  { pattern: /\bthank\s+you\b|\bthanks\b/i, key: 'thank you' },
  { pattern: /\bnamaste\b|\bpranam\b|\bgreetings?\b/i, key: 'namaste' },
  { pattern: /\bhello\b|\bhi\b|\bhey\b/i, key: 'hello' },
  { pattern: /\bgoodbye\b|\bbye\b/i, key: 'goodbye' },
  { pattern: /\bplease\b/i, key: 'please' },
  { pattern: /\bsorry\b|\bapolog/i, key: 'sorry' },
  { pattern: /\bwelcome\b/i, key: 'welcome' },
  { pattern: /\bme\s*\/\s*i\b|\bi\s*\/\s*me\b/i, key: 'me/i' },
  { pattern: /\bfriend\b/i, key: 'friend' },
  { pattern: /\bhelp\b/i, key: 'help' },
  { pattern: /\bwater\b/i, key: 'water' },
  { pattern: /\bokay\b|\bperfect\b/i, key: 'ok' },
  { pattern: /\beat\b|\bfood\b/i, key: 'eat' },
  { pattern: /\bdrink\b/i, key: 'drink' },
  { pattern: /\blearn\b/i, key: 'learn' },
  { pattern: /\bunderstand\b/i, key: 'understand' },
  { pattern: /\bmother\b|\bmom\b/i, key: 'mother' },
  { pattern: /\bfather\b|\bdad\b/i, key: 'father' },
  { pattern: /\bfamily\b/i, key: 'family' },
  { pattern: /\bhome\b/i, key: 'home' },
  { pattern: /\bschool\b|\bstudy\b/i, key: 'school' },
  { pattern: /\bwork\b/i, key: 'work' },
  { pattern: /\btoday\b|\bnow\b/i, key: 'today' },
  { pattern: /\btomorrow\b/i, key: 'tomorrow' },
  { pattern: /\bstop\b|\bwait\b/i, key: 'stop' },
  { pattern: /\bhappy\b/i, key: 'happy' },
  { pattern: /\bfine\b|\bwell\b/i, key: 'fine' }
];

function findExplicitSignRequest(lower) {
  const isAskingHowToSign =
    /\b(how\s+(?:do\s+i|to|can\s+i)\s+sign|sign\s+for|show\s+me\s+(?:how\s+to\s+sign\s+)?|teach\s+me\s+|gesture\s+for|posture\s+for)\b/.test(
      lower
    ) || lower.trim().startsWith('sign ');

  for (const { pattern, key } of SIGN_ALIASES) {
    if (pattern.test(lower)) {
      const isSocialOnly = ['hello', 'thank you', 'how are you', 'goodbye', 'good morning', 'good night', 'sorry', 'welcome', 'fine', 'happy'].includes(key);
      if (isSocialOnly && !isAskingHowToSign) {
        return null;
      }
      return key;
    }
  }

  if (isAskingHowToSign) {
    if (/\bgood\b/.test(lower)) return 'good';
    if (/\byou\b/.test(lower)) return 'you';
    if (/\bwhat\b/.test(lower)) return 'what';
    if (/\bwhere\b/.test(lower)) return 'where';
    if (/\bwhen\b/.test(lower)) return 'when';
    if (/\bwhy\b/.test(lower)) return 'why';
  }

  return null;
}

function createConversationalEngine() {
  const state = {
    userName: getSavedUserName(),
    lastTopic: 'greeting',
    lastSignIdx: 0,
    factIdx: 0,
    turns: 0
  };

  function greetUser(mentorName) {
    return state.userName ? `${mentorName} here, ${state.userName}!` : `${mentorName}`;
  }

  return function buildReply(prompt, mentorName) {
    const clean = (prompt || '').trim();
    const lower = clean.toLowerCase();
    state.turns += 1;

    if (!clean) {
      return {
        text: `I'm right here! Tell me what's on your mind, ask how to sign an ISL word, or share how your practice is going.`,
        spoken: `${mentorName} is ready whenever you are.`
      };
    }

    const nameMatch = clean.match(/\b(?:my name is|call me|i am|i'm)\s+([A-Za-z]{2,20})\b/i);
    if (nameMatch) {
      const candidate = nameMatch[1];
      const notAName = /^(new|stuck|tired|happy|sad|good|fine|learning|practicing|excited|nervous|confused|here|back|ready|done|great)$/i;
      if (!notAName.test(candidate)) {
        state.userName = candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
        setSavedUserName(state.userName);
        state.lastTopic = 'intro';
        return {
          text: `Nice to meet you, ${state.userName}! I'm ${mentorName}. Whether you want to learn ISL signs step by step, test your handshapes on camera, or just chat about your progress, I'm here to help. What would you like to try first?`,
          spoken: `Nice to meet you, ${state.userName}! I am ${mentorName}. What would you like to practice today?`
        };
      }
    }

    if (/^(yes|yeah|yep|yup|sure|ok|okay|please|tell me more|more|next|another|another one|continue|go on|let's go|lets go)[!.?]*$/i.test(lower)) {
      if (state.lastTopic === 'fact') {
        const fact = ISL_FACTS[state.factIdx % ISL_FACTS.length];
        state.factIdx += 1;
        return {
          text: `Here's another cool ISL insight:\n• ${fact}\n\nWant another fun fact, or should we practice a sign together?`,
          spoken: fact
        };
      }

      const nextKey = SIGN_KEYS[state.lastSignIdx % SIGN_KEYS.length];
      state.lastSignIdx += 1;
      state.lastTopic = 'sign';
      const g = SIGN_GUIDES[nextKey];
      const stepLines = formatStepLines(g.steps);
      return {
        text: [`${g.title}:`, ...stepLines, '\nSay "next" anytime for another sign!'].join('\n'),
        spoken: stepLines.join(' '),
        isSignGuide: true
      };
    }

    const explicitSignKey = findExplicitSignRequest(lower);
    if (explicitSignKey) {
      const g = SIGN_GUIDES[explicitSignKey];
      state.lastTopic = 'sign';
      state.lastSignIdx = (SIGN_KEYS.indexOf(explicitSignKey) + 1) % SIGN_KEYS.length;
      const stepLines = formatStepLines(g.steps);
      return {
        text: [`${g.title}:`, ...stepLines, '\nWant to try another sign after this?'].join('\n'),
        spoken: stepLines.join(' '),
        isSignGuide: true
      };
    }

    const alphaMatch = lower.match(/\b(?:letter|alphabet)\s+([a-z])\b/);
    if (alphaMatch) {
      const ch = alphaMatch[1].toUpperCase();
      state.lastTopic = 'sign';
      const stepLines = [
        `Step 1. Open Practice Studio and select "Letter ${ch}" under Stage 1.`,
        'Step 2. Match the finger posture shown in the diagram and hold steady inside the camera frame for 1.2 seconds.'
      ];
      return {
        text: [`ISL Alphabet "${ch}":`, ...stepLines].join('\n'),
        spoken: stepLines.join(' '),
        isSignGuide: true
      };
    }

    const numMatch = lower.match(/\b(?:number|digit)\s+([0-9])\b/);
    if (numMatch) {
      const num = numMatch[1];
      state.lastTopic = 'sign';
      const stepLines = [
        `Step 1. Choose "Number ${num}" under Stage 2 in Practice Studio.`,
        'Step 2. Keep your fingers clearly separated in front of your chest so all 21 landmarks track accurately.'
      ];
      return {
        text: [`ISL Number "${num}":`, ...stepLines].join('\n'),
        spoken: stepLines.join(' '),
        isSignGuide: true
      };
    }

    if (/\bhow\s+are\s+you\b|\bhow's\s+it\s+going\b|\bhows\s+it\s+going\b|\bwhat's\s+up\b|\bwhats\s+up\b/.test(lower)) {
      state.lastTopic = 'chat';
      const nameTag = state.userName ? ` ${state.userName}` : '';
      return {
        text: `I'm doing wonderful,${nameTag}! Ready to help you master Indian Sign Language today. How are you feeling—ready to learn a new sign, test the webcam, or just explore the site?`,
        spoken: `I am doing wonderful${nameTag}! Ready to help you practice Indian Sign Language. How are you doing today?`
      };
    }

    if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hii+|heyy+)(?:\s+(?:paru|uday|there|friend|mentor))?[!.?]*$/i.test(lower)) {
      state.lastTopic = 'greeting';
      const nameTag = state.userName ? `, ${state.userName}` : '';
      return {
        text: `Hey${nameTag}! Great to see you here. I'm ${mentorName}. Would you like to learn how to sign HELLO or NAMASTE in ISL, or explore what Sanket Shala can do?`,
        spoken: `Hey${nameTag}! Great to see you. I am ${mentorName}. What would you like to explore today?`
      };
    }

    if (/\b(thank\s+you|thanks|thx|ty)\b/.test(lower)) {
      state.lastTopic = 'chat';
      return {
        text: `You're very welcome${state.userName ? `, ${state.userName}` : ''}! Happy to help anytime. (Bonus tip: to sign THANK YOU in ISL, touch your flat fingertips near your chin and move your hand smoothly forward!)`,
        spoken: `You are very welcome! Let me know whenever you want to practice another sign.`
      };
    }

    if (/\b(bye|goodbye|see you|good night|goodnight|tata)\b/.test(lower)) {
      state.lastTopic = 'chat';
      return {
        text: `Take care${state.userName ? `, ${state.userName}` : ''}! Your progress and streak are waiting whenever you come back.`,
        spoken: `Take care! Come back anytime to keep your ISL streak going.`
      };
    }

    if (/\b(fact|trivia|interesting|why isl|about isl|history|indian sign language)\b/.test(lower)) {
      const fact = ISL_FACTS[state.factIdx % ISL_FACTS.length];
      state.factIdx += 1;
      state.lastTopic = 'fact';
      return {
        text: `Did you know?\n• ${fact}\n\nSay "more" if you'd like another ISL fact!`,
        spoken: fact
      };
    }

    if (
      /\b(love|awesome|amazing|great|nice|cool|fantastic|helpful|enjoy|enjoying|fun|best|good app|good website|beautiful|clean|impressive|like this|liked it)\b/.test(
        lower
      )
    ) {
      saveFeedbackEntry(clean);
      state.lastTopic = 'experience';
      return {
        text: [
          `That means so much—thank you for sharing your experience${state.userName ? `, ${state.userName}` : ''}!`,
          `• What has been your favorite part of Sanket Shala so far: practicing with ${mentorName}'s 3D coaching, testing signs on the Landmark Camera, or chatting in the Voice & Sign AI tab?`
        ].join('\n'),
        spoken: `Thank you so much for sharing your experience! I am thrilled that you are enjoying Sanket Shala.`
      };
    }

    if (/\b(experience|feedback|review|suggest|suggestion|feature|improve|opinion)\b/.test(lower)) {
      saveFeedbackEntry(clean);
      state.lastTopic = 'experience';
      return {
        text: [
          `I've saved your feedback—thank you for helping make Sanket Shala even better!`,
          `• Tell me any new ISL words, categories, or features you'd love to see added, or try recording your own custom sign samples in Practice Studio.`
        ].join('\n'),
        spoken: 'Thank you for sharing your feedback! Tell me what you would love to practice or see added next.'
      };
    }

    if (/\b(hard|difficult|stuck|confused|nervous|beginner|new|cant|can't|struggling|tired|error|not working|issue|problem)\b/.test(lower)) {
      state.lastTopic = 'support';
      return {
        text: [
          `Take a deep breath—${greetUser(mentorName)} got you! Every fluent signer started with their very first handshape:`,
          `Step 1. Use Interactive Trainer mode first to see the finger placement clearly.`,
          `Step 2. When using Landmark Camera, face a bright light and hold your hand steady for 1.2 seconds.`,
          `Step 3. If a sign isn't registering for your camera angle, click "Record 15 Samples" to train the detector specifically to your hand!`
        ].join('\n'),
        spoken: 'Step 1. Use Interactive Trainer mode first to see the finger placement clearly. Step 2. Face a bright light and hold your hand steady for one point two seconds.'
      };
    }

    if (/\b(website|sanket shala|how does this work|about|curriculum|stages|features|tabs|pages)\b/.test(lower)) {
      state.lastTopic = 'website';
      return {
        text: [
          `Sanket Shala is your interactive Indian Sign Language learning studio:`,
          `• Practice Studio: Learn Stage 1 (A–Z), Stage 2 (0–9), and Stages 3–4 (Daily Words) with diagrams, 3D coaching from Paru & Uday, and live 21-point two-hand tracking.`,
          `• Voice & Sign AI Tab: Speak or type everyday sentences and get instant ISL sign sequences.`,
          `• Progress & Sync: Sign in with Google to save your XP and daily streak across devices!`
        ].join('\n'),
        spoken: 'Sanket Shala combines step-by-step ISL lessons, 3D coaching by Paru and Uday, and real-time webcam tracking.'
      };
    }

    if (/\b(camera|webcam|landmark|mediapipe|knn|k-nn|record|sample|detect|tracking|privacy)\b/.test(lower)) {
      state.lastTopic = 'camera';
      return {
        text: [
          `Here is how the Landmark Camera works:`,
          `• Private & Local: MediaPipe tracks 21 points per hand directly in your browser—your video is never uploaded anywhere.`,
          `• Hold & Earn: Match the target sign and hold steady for 1.2 seconds to earn XP.`,
          `• Custom Training: Click "Record 15 Samples" to personalize any sign and "Export JSON" to save your dataset.`
        ].join('\n'),
        spoken: 'The Landmark Camera runs privately in your browser, tracking 21 points per hand. Hold a sign steady for one point two seconds to earn XP.'
      };
    }

    if (/\b(xp|streak|progress|trial|guest|15|login|sign in|google|account|sync|save)\b/.test(lower)) {
      state.lastTopic = 'account';
      return {
        text: [
          `Your Progress & Account Options:`,
          `• 15-Min Free Guest Trial: Practice right away without creating an account.`,
          `• Google Sign-In: Connect your Google account on the Sign In page to save XP, streaks, and mastered signs in the cloud.`,
          `• XP Rewards: Mastering a new sign awards +15 to +35 XP, and practicing mastered signs gives +5 bonus XP!`
        ].join('\n'),
        spoken: 'Start immediately with the 15-minute guest trial, or sign in with Google to sync your XP and streaks in the cloud.'
      };
    }

    if (/\b(who are you|your name|paru|uday|mentor|voice|switch)\b/.test(lower)) {
      state.lastTopic = 'mentor';
      return {
        text: `I'm ${mentorName}, your ISL mentor! You can switch between Paru and Uday anytime using the toggle above, or turn Voice On in the top bar so I can read replies aloud to you.`,
        spoken: `I am ${mentorName}, your ISL mentor. You can switch between Paru and Uday anytime.`
      };
    }

    state.lastTopic = 'chat';
    return {
      text: `I hear you${state.userName ? `, ${state.userName}` : ''}! As your ISL mentor, I can teach you how to sign any word or letter (like "How do I sign FAMILY?"), explain how the camera or XP system works, share an ISL fun fact, or listen to your feedback on the site. What sounds best right now?`,
      spoken: `I am listening! Ask me how to sign any ISL word, how the website works, or share how your practice is going.`
    };
  };
}

/**
 * Strongly prefers offline local OS voices (localService === true) so speech
 * never stutters or drops due to network streaming.
 */
function pickEnglishVoice(voiceRegex) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const englishVoices = (window.speechSynthesis.getVoices?.() || []).filter((v) =>
    String(v.lang || '').toLowerCase().startsWith('en')
  );
  if (!englishVoices.length) return null;

  const localVoices = englishVoices.filter((v) => v.localService === true);
  const pool = localVoices.length ? localVoices : englishVoices;

  return (
    pool.find((v) => voiceRegex?.test(v.name)) ||
    pool.find((v) => String(v.lang || '').toLowerCase().startsWith('en-in')) ||
    pool[0]
  );
}

function stopChatSpeech() {
  clearTimeout(chatSpeakTimer);
  chatSpeakTimer = null;
  activeChatUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending || window.speechSynthesis.paused) {
        window.speechSynthesis.cancel();
      }
    } catch {}
  }
}

export function mountSiteAssistant(options = {}) {
  syncMentorNamesAcrossPage();

  if (document.getElementById('sanketSiteAssistant')) return;

  let currentGender = getSavedGender();
  let voiceEnabled = false;
  let motionState = 'listen';
  let assistantThreeStage = null;
  const isSmallScreen = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
  let use3DStage = typeof options.enable3D === 'boolean' ? options.enable3D : !isSmallScreen;
  let teachTimer = null;
  let hookTimer = null;
  const generateReply = createConversationalEngine();

  const container = document.createElement('div');
  container.id = 'sanketSiteAssistant';
  container.className = 'fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col items-end pointer-events-none';

  container.innerHTML = `
    <div id="ssAiWindow"
      class="hidden pointer-events-auto mb-3 w-full sm:w-[390px] max-h-[82vh] rounded-3xl bg-white border border-[#3B185F]/25 shadow-2xl shadow-[#3B185F]/20 flex flex-col overflow-hidden">
      <div class="p-3.5 bg-gradient-to-r from-[#2A0E47] via-[#3B185F] to-[#A12568] text-white flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <div id="ssHeaderAvatar"></div>
          <div class="min-w-0">
            <div id="ssHeaderName" class="text-sm font-bold text-white truncate"></div>
            <div id="ssHeaderRole" class="text-[11px] text-white/80 truncate"></div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button id="ssVoiceBtn" type="button"
            class="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white transition cursor-pointer">
            Voice Off
          </button>
          <button id="ssCloseBtn" type="button" aria-label="Close Assistant"
            class="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer">
            ✕
          </button>
        </div>
      </div>

      <div class="px-3.5 py-2 bg-[#FAF7FC] border-b border-[#3B185F]/15 flex items-center justify-between gap-2">
        <span class="text-[11px] font-semibold text-[#645375]">Mentor:</span>
        <div class="inline-flex rounded-xl bg-[#EDE4F5] p-1 border border-[#3B185F]/15">
          <button id="ssSelectFemale" type="button"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer">
            Paru
          </button>
          <button id="ssSelectMale" type="button"
            class="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer">
            Uday
          </button>
        </div>
      </div>

      <div id="ssStageWrap" class="px-3.5 pt-2.5 ${use3DStage ? '' : 'hidden'}">
        <div id="ss3DStage" class="w-full h-48 rounded-2xl bg-[#F3EDF8] border border-[#3B185F]/20 overflow-hidden"></div>
      </div>

      <div class="px-3.5 pt-2.5 pb-1 flex flex-wrap gap-1.5 bg-white">
        ${QUICK_PROMPTS.map(
          (p) =>
            `<button type="button" data-ss-quick="${escapeHtml(p)}"
              class="ss-quick text-[11px] px-2.5 py-1 rounded-full bg-[#EDE4F5] hover:bg-[#E0D0EE] border border-[#3B185F]/20 text-[#3B185F] font-medium transition cursor-pointer">
              ${escapeHtml(p)}
            </button>`
        ).join('')}
      </div>

      <div id="ssMessages" class="flex-1 p-3.5 space-y-2.5 overflow-y-auto text-xs leading-relaxed bg-white"></div>

      <form id="ssForm" class="p-3 bg-[#FAF7FC] border-t border-[#3B185F]/15 flex items-end gap-2">
        <textarea id="ssInput" rows="1" placeholder="Chat with your mentor or ask about ISL..."
          class="flex-1 resize-none px-3 py-2 rounded-xl bg-white border border-[#3B185F]/25 text-xs text-[#111111] placeholder-[#645375] focus:outline-none focus:border-[#A12568] max-h-24"></textarea>
        <button type="submit"
          class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#3B185F] to-[#A12568] hover:opacity-95 text-white font-bold text-xs transition cursor-pointer shrink-0">
          Send
        </button>
      </form>
    </div>

    <button id="ssAiLauncher" type="button"
      class="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#2A0E47] via-[#3B185F] to-[#A12568] hover:opacity-95 border border-white/25 shadow-xl shadow-[#3B185F]/30 transition cursor-pointer">
      <span id="ssLauncherAvatar"></span>
      <span class="text-left">
        <span id="ssLauncherTitle" class="block text-xs font-bold text-white"></span>
        <span class="block text-[11px] text-white/85">ISL Mentor &amp; Site Guide</span>
      </span>
    </button>
  `;

  document.body.appendChild(container);

  const launcher = document.getElementById('ssAiLauncher');
  const win = document.getElementById('ssAiWindow');
  const closeBtn = document.getElementById('ssCloseBtn');
  const voiceBtn = document.getElementById('ssVoiceBtn');
  const femaleBtn = document.getElementById('ssSelectFemale');
  const maleBtn = document.getElementById('ssSelectMale');
  const stageWrapEl = document.getElementById('ssStageWrap');
  const threeStageEl = document.getElementById('ss3DStage');
  const launcherAvatar = document.getElementById('ssLauncherAvatar');
  const launcherTitle = document.getElementById('ssLauncherTitle');
  const headerAvatar = document.getElementById('ssHeaderAvatar');
  const headerName = document.getElementById('ssHeaderName');
  const headerRole = document.getElementById('ssHeaderRole');
  const messagesEl = document.getElementById('ssMessages');
  const form = document.getElementById('ssForm');
  const input = document.getElementById('ssInput');

  function ensureFrontHookAttached() {
    clearTimeout(hookTimer);
    if (!attachFrontFacingHook(assistantThreeStage) && !win.classList.contains('hidden')) {
      hookTimer = setTimeout(ensureFrontHookAttached, 80);
    }
  }

  function setAssistantMotionState(nextState = 'listen') {
    motionState = ['listen', 'talk', 'teach'].includes(nextState) ? nextState : 'listen';
    assistantThreeStage?.setState?.(motionState);
  }

  function syncAssistant3DStage() {
    if (!threeStageEl || !use3DStage || win.classList.contains('hidden')) return;
    stageWrapEl?.classList.remove('hidden');
    const mentor = MENTORS[currentGender] || MENTORS.female;
    const modelSrc = mentor.modelSrc || '';

    try {
      if (!assistantThreeStage) {
        assistantThreeStage = new ThreeMentorStage(threeStageEl, {
          onFallback: () => {
            use3DStage = false;
            threeStageEl.innerHTML = `<div class="w-full h-full flex items-center justify-center p-2">${renderAvatar(currentGender, 'w-24 h-24')}</div>`;
          }
        });
        const mounted = assistantThreeStage.mount({ modelSrc });
        if (!mounted) {
          use3DStage = false;
          stageWrapEl?.classList.add('hidden');
          return;
        }
        assistantThreeStage.setState?.(motionState);
      } else {
        assistantThreeStage.setAsset?.({ modelSrc });
        assistantThreeStage.setState?.(motionState);
      }
      ensureFrontHookAttached();
    } catch {
      use3DStage = false;
      stageWrapEl?.classList.add('hidden');
    }
  }

  function teardownAssistant3DStage() {
    clearTimeout(teachTimer);
    clearTimeout(hookTimer);
    stopChatSpeech();
    if (assistantThreeStage) {
      assistantThreeStage.dispose?.();
      assistantThreeStage = null;
    }
  }

  function appendMessage(text, isUser) {
    const el = document.createElement('div');
    el.className = isUser
      ? 'ml-auto max-w-[85%] p-2.5 rounded-2xl rounded-tr-sm bg-gradient-to-r from-[#3B185F] to-[#A12568] text-white font-medium whitespace-pre-line'
      : 'mr-auto max-w-[90%] p-2.5 rounded-2xl rounded-tl-sm bg-[#F3EDF8] border border-[#3B185F]/15 text-[#1F122B] whitespace-pre-line';
    el.textContent = text;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function speak(text, isSignGuide = false) {
    const cleanText = String(text || '')
      .replace(/^(?:paru|uday|aria|aaryan)\s+is\s+demonstrating[^.:]*[.:]?\s*/i, '')
      .trim();
    if (!cleanText) return;
    const mentor = MENTORS[currentGender] || MENTORS.female;

    if (!voiceEnabled || !('speechSynthesis' in window)) {
      if (isSignGuide) {
        setAssistantMotionState('teach');
        clearTimeout(teachTimer);
        teachTimer = setTimeout(() => setAssistantMotionState('listen'), 1800);
      }
      return;
    }

    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending || synth.paused;
    stopChatSpeech();

    chatSpeakTimer = setTimeout(() => {
      try {
        const utter = new SpeechSynthesisUtterance(cleanText);
        activeChatUtterance = utter;

        const voice = pickEnglishVoice(mentor.voiceRegex);
        if (voice) {
          utter.voice = voice;
          utter.lang = voice.lang;
        } else {
          utter.lang = 'en-IN';
        }

        // Native 1.0 pitch & rate prevents CPU resampling crackles while 3D renders
        utter.pitch = 1.0;
        utter.rate = 1.0;
        utter.volume = 1.0;

        utter.onstart = () => setAssistantMotionState('talk');
        utter.onend = () => {
          if (activeChatUtterance === utter) activeChatUtterance = null;
          if (isSignGuide) {
            setAssistantMotionState('teach');
            clearTimeout(teachTimer);
            teachTimer = setTimeout(() => setAssistantMotionState('listen'), 1600);
          } else {
            setAssistantMotionState('listen');
          }
        };
        utter.onerror = (ev) => {
          if (ev?.error === 'interrupted' || ev?.error === 'canceled') return;
          if (activeChatUtterance === utter) activeChatUtterance = null;
          setAssistantMotionState('listen');
        };

        if (synth.paused) synth.resume();
        synth.speak(utter);
      } catch {
        activeChatUtterance = null;
        setAssistantMotionState('listen');
      }
    }, wasBusy ? 120 : 20);
  }

  function refreshFromStorage(announceSwitch = false) {
    currentGender = getSavedGender();
    const mentor = MENTORS[currentGender] || MENTORS.female;
    const avatarMarkup = renderAvatar(currentGender, 'w-10 h-10');
    launcherAvatar.innerHTML = avatarMarkup;
    headerAvatar.innerHTML = avatarMarkup;
    launcherTitle.textContent = `Ask ${mentor.name}`;
    headerName.textContent = mentor.name;
    headerRole.textContent = mentor.role;

    const activeCls = 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#3B185F] text-white transition cursor-pointer';
    const inactiveCls = 'px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#3B185F] hover:bg-white/60 transition cursor-pointer';
    femaleBtn.className = currentGender === 'female' ? activeCls : inactiveCls;
    maleBtn.className = currentGender === 'male' ? activeCls : inactiveCls;

    syncAssistant3DStage();
    syncMentorNamesAcrossPage();

    if (announceSwitch) {
      appendMessage(`Switched to ${mentor.name}. ${mentor.greeting}`, false);
    }
  }

  function selectGender(gender) {
    const normalized = gender === 'male' ? 'male' : 'female';
    stopChatSpeech();
    if (normalized === currentGender) {
      refreshFromStorage(false);
      return;
    }
    localStorage.setItem(STORAGE_KEY_GENDER, normalized);
    refreshFromStorage(true);
    window.dispatchEvent(new CustomEvent('sanket:assistant-changed', { detail: { gender: normalized } }));
  }

  function setOpen(open) {
    if (open) {
      win.classList.remove('hidden');
      syncAssistant3DStage();
      setTimeout(() => input.focus(), 30);
    } else {
      win.classList.add('hidden');
      teardownAssistant3DStage();
    }
  }

  function sendMessage(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return;
    const mentor = MENTORS[currentGender] || MENTORS.female;

    appendMessage(trimmed, true);
    input.value = '';
    input.style.height = 'auto';

    const reply = generateReply(trimmed, mentor.name);
    if (reply.isSignGuide) {
      const matchedKey = findExplicitSignRequest(trimmed.toLowerCase());
      if (matchedKey) assistantThreeStage?.setSign?.(matchedKey);
      assistantThreeStage?.interactWithUser?.();
      setAssistantMotionState('teach');
    }

    appendMessage(reply.text, false);
    speak(reply.spoken, Boolean(reply.isSignGuide));
  }

  appendMessage(MENTORS[currentGender].greeting, false);
  refreshFromStorage(false);

  launcher.addEventListener('click', () => setOpen(win.classList.contains('hidden')));
  closeBtn.addEventListener('click', () => setOpen(false));
  femaleBtn.addEventListener('click', () => selectGender('female'));
  maleBtn.addEventListener('click', () => selectGender('male'));

  window.addEventListener('storage', () => refreshFromStorage(false));
  window.addEventListener('sanket:assistant-changed', () => refreshFromStorage(false));
  window.addEventListener('beforeunload', () => teardownAssistant3DStage());

  voiceBtn.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    voiceBtn.textContent = voiceEnabled ? 'Voice On' : 'Voice Off';
    if (!voiceEnabled) {
      stopChatSpeech();
      setAssistantMotionState('listen');
    }
  });

  container.querySelectorAll('.ss-quick').forEach((btn) => {
    btn.addEventListener('click', () => {
      setOpen(true);
      sendMessage(btn.getAttribute('data-ss-quick'));
    });
  });

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 96)}px`;
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input.value);
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => mountSiteAssistant());
} else {
  mountSiteAssistant();
}