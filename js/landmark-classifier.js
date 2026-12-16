// js/landmark-classifier.js — ISL Classifier (Static + Motion Trajectories + Live Custom Trainer)
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

const CUSTOM_DATASET_KEY = 'sanket_shala_custom_isl_samples_v1';

export const ISL_DISPLAY_NAMES = {
  OPEN_PALM: 'HELLO',
  THANK_YOU: 'THANK YOU',
  PLEASE: 'PLEASE',
  SORRY: 'SORRY',
  CLOSED_FIST: 'YES / SORRY / A',
  THUMB_UP: 'GOOD / HELP / 10',
  POINT_UP: '1 / YOU / ME / WHERE',
  VICTORY_V: '2 / V / SEE / WATER',
  THREE_W: '3 / W',
  FOUR_UP: '4 / B',
  L_SHAPE: 'L / 8',
  OK_PINCH: 'OK / F / 9 / TEA',
  PINCH_NO: 'NO / 7 / 20',
  PINKY_UP: 'I / J / 6',
  C_SHAPE: 'C / O / 0 / DRINK',
  I_LOVE_YOU: 'I LOVE YOU / Y / PHONE',
  TWO_HAND_NAMASTE: 'NAMASTE / GREET',
  TWO_HAND_SCHOOL: 'SCHOOL / STUDY / BOOK',
  TWO_HAND_FAMILY: 'FAMILY',
  TWO_HAND_HELP: 'HELP / LEARN',
  TWO_HAND_POINT: 'BROTHER / SISTER / FRIEND',
  TWO_HAND_OPEN: 'WELCOME / NAMASTE',
  TWO_HAND_FIST: 'WORK',
  NONE: 'Show Hand in Frame',
  UNKNOWN: 'Adjust Handshape'
};

export const TWO_HAND_CONFIG = {
  namasteMaxPalmGap: 0.48,
  namasteMaxTipGap: 0.35,
  schoolMinPalmGap: 0.48,
  schoolMaxPalmGap: 1.45,
  schoolMaxTipGap: 1.65,
  familyMinPalmGap: 1.45,
  familyMaxPalmGap: 3.6,
  helpMaxPalmGap: 3.4
};

const wristTrail = [];

function dist2D(a, b) {
  if (!a || !b) return 0;
  return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));
}

function getPalmCenter(lm) {
  const pts = [0, 5, 9, 13, 17].map((i) => lm[i]).filter(Boolean);
  if (!pts.length) return { x: 0.5, y: 0.5 };
  const sum = pts.reduce((acc, p) => ({ x: acc.x + (p.x || 0), y: acc.y + (p.y || 0) }), { x: 0, y: 0 });
  return { x: sum.x / pts.length, y: sum.y / pts.length };
}

function normalizeHandsInput(input) {
  if (!input) return [];
  let raw = input;
  if (!Array.isArray(raw) && typeof raw === 'object') {
    raw = Array.isArray(raw.landmarks) ? raw.landmarks : Array.isArray(raw.multiHandLandmarks) ? raw.multiHandLandmarks : [];
  }
  if (!Array.isArray(raw) || !raw.length) return [];
  if (Array.isArray(raw[0])) {
    return raw.map((h) => (Array.isArray(h) ? h : h?.landmarks)).filter((h) => Array.isArray(h) && h.length >= 21).slice(0, 2);
  }
  return raw.length >= 21 && typeof raw[0] === 'object' ? [raw] : [];
}

function updateWristTrail(lm) {
  if (!lm || !lm[0] || !lm[9]) return;
  const scale = Math.max(dist2D(lm[0], lm[9]), 0.05);
  wristTrail.push({ x: lm[0].x, y: lm[0].y, scale });
  if (wristTrail.length > 15) wristTrail.shift();
}

function detectWaveMotion() {
  if (wristTrail.length < 5) return false;
  const xs = wristTrail.map((p) => p.x);
  return Math.max(...xs) - Math.min(...xs) > 0.04;
}

function detectForwardSweep() {
  if (wristTrail.length < 5) return false;
  const first = wristTrail[0];
  const last = wristTrail[wristTrail.length - 1];
  const movedDownOrCloser = (last.y - first.y > 0.035) || (last.scale - first.scale > 0.02);
  const startedUpper = first.y < 0.68;
  const lowSideDrift = Math.abs(last.x - first.x) < 0.09;
  return startedUpper && movedDownOrCloser && lowSideDrift;
}

function detectCircularMotion() {
  if (wristTrail.length < 8) return false;
  const xs = wristTrail.map((p) => p.x);
  const ys = wristTrail.map((p) => p.y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const netMove = dist2D(wristTrail[0], wristTrail[wristTrail.length - 1]);
  return spanX > 0.03 && spanY > 0.03 && netMove < Math.max(spanX, spanY) * 0.85;
}

// 128-dim scale-invariant feature vector (63 per hand + 2 inter-hand spatial features)
export function extractFeatureVector(allHands) {
  const hands = normalizeHandsInput(allHands);
  const zero = new Array(63).fill(0);
  if (!hands.length) return [...zero, ...zero, 1.0, 1.0];

  const sorted = [...hands].sort((a, b) => a[0].x - b[0].x);
  const normHand = (lm) => {
    const wrist = lm[0];
    const scale = Math.max(dist2D(wrist, lm[9]), 0.05);
    const out = [];
    for (let i = 0; i < 21; i++) {
      out.push((lm[i].x - wrist.x) / scale);
      out.push((lm[i].y - wrist.y) / scale);
      out.push(((lm[i].z || 0) - (wrist.z || 0)) / scale);
    }
    return out;
  };

  const h1 = normHand(sorted[0]);
  const h2 = sorted[1] ? normHand(sorted[1]) : zero;
  let palmGap = 1.0;
  let tipGap = 1.0;
  if (sorted.length >= 2) {
    const avgScale = Math.max((dist2D(sorted[0][0], sorted[0][9]) + dist2D(sorted[1][0], sorted[1][9])) / 2, 0.05);
    palmGap = dist2D(getPalmCenter(sorted[0]), getPalmCenter(sorted[1])) / avgScale;
    tipGap = dist2D(sorted[0][8], sorted[1][8]) / avgScale;
  }
  return [...h1, ...h2, palmGap, tipGap];
}

/* ============================================================================
 * IN-BROWSER CUSTOM ISL MODEL TRAINER (k-NN with LocalStorage + JSON Seed)
 * ============================================================================ */
let customSamples = [];
try {
  const saved = localStorage.getItem(CUSTOM_DATASET_KEY);
  if (saved) customSamples = JSON.parse(saved);
} catch {}

function persistCustomSamples() {
  try {
    localStorage.setItem(CUSTOM_DATASET_KEY, JSON.stringify(customSamples));
  } catch {}
}

export function getCustomSampleCount(label = null) {
  if (!label) return customSamples.length;
  const target = String(label).toUpperCase().trim();
  return customSamples.filter((s) => s.label === target).length;
}

export function recordCustomSignSample(label, allHands, classifierKey = null) {
  const hands = normalizeHandsInput(allHands);
  if (!hands.length) return false;
  const vec = extractFeatureVector(hands);
  customSamples.push({
    label: String(label).toUpperCase().trim(),
    key: classifierKey || String(label).toUpperCase().trim(),
    handCount: hands.length,
    vec
  });
  persistCustomSamples();
  return true;
}

export function clearCustomSignSamples() {
  customSamples = [];
  try { localStorage.removeItem(CUSTOM_DATASET_KEY); } catch {}
}

export function exportCustomDatasetJSON() {
  const blob = new Blob([JSON.stringify(customSamples, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'isl_custom_trained_dataset.json';
  a.click();
  URL.revokeObjectURL(url);
}

export function importDatasetJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.samples) ? parsed.samples : [];
  const valid = items.filter(
    (s) => s && typeof s.label === 'string' && Array.isArray(s.vec) && s.vec.length === 128 && typeof s.handCount === 'number'
  );
  customSamples = valid;
  persistCustomSamples();
  return customSamples.length;
}

export async function seedDatasetFromUrl(url = './assets/isl-dataset.json', { overwrite = false } = {}) {
  if (!overwrite && customSamples.length > 0) {
    return customSamples.length;
  }
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return customSamples.length;
    const text = await res.text();
    return importDatasetJSON(text);
  } catch {
    return customSamples.length;
  }
}

function classifyWithCustomKNN(allHands) {
  if (customSamples.length < 3) return null;
  const hands = normalizeHandsInput(allHands);
  if (!hands.length) return null;

  const query = extractFeatureVector(hands);
  const scored = customSamples
    .filter((s) => s.handCount === hands.length)
    .map((s) => {
      let sumSq = 0;
      for (let i = 0; i < query.length; i++) {
        const d = query[i] - s.vec[i];
        sumSq += d * d;
      }
      return { label: s.label, key: s.key, dist: Math.sqrt(sumSq) };
    })
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 5);

  if (!scored.length || scored[0].dist > 2.45) return null;

  const votes = {};
  scored.forEach((item) => {
    const w = 1 / Math.max(0.15, item.dist);
    votes[item.label] = (votes[item.label] || 0) + w;
  });

  const bestLabel = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  const bestMatch = scored.find((s) => s.label === bestLabel);
  const confidence = Math.max(0.78, Math.min(0.99, 1 - bestMatch.dist / 3.2));

  return {
    key: bestMatch.key,
    displayLabel: bestLabel,
    confidence: Number(confidence.toFixed(2)),
    source: 'custom-trained'
  };
}

function getFingerStates(lm) {
  const wrist = lm[0];
  const palmSize = Math.max(dist2D(wrist, lm[9]), 0.05);

  const isExtended = (tipIdx, pipIdx, mcpIdx) => {
    const tipDist = dist2D(wrist, lm[tipIdx]);
    const pipDist = dist2D(wrist, lm[pipIdx]);
    const mcpDist = dist2D(wrist, lm[mcpIdx]);
    return tipDist > pipDist * 1.04 && tipDist > mcpDist * 1.1 && lm[tipIdx].y < lm[pipIdx].y + 0.025;
  };

  const indexUp = isExtended(8, 6, 5);
  const middleUp = isExtended(12, 10, 9);
  const ringUp = isExtended(16, 14, 13);
  const pinkyUp = isExtended(20, 18, 17);
  const thumbOut = dist2D(lm[4], lm[17]) / palmSize > 0.62 || dist2D(lm[4], lm[5]) / palmSize > 0.35;
  const thumbUp = dist2D(wrist, lm[4]) > dist2D(wrist, lm[2]) * 1.12 && lm[4].y < lm[3].y - 0.015 && lm[4].y < lm[5].y;
  const pinchThumbIndex = dist2D(lm[4], lm[8]) / palmSize < 0.3;

  return { indexUp, middleUp, ringUp, pinkyUp, thumbOut, thumbUp, pinchThumbIndex, palmSize };
}

function classifySingleHand(landmarks, mediaPipeGesture = null) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) return { key: 'NONE', confidence: 0 };

  updateWristTrail(landmarks);
  const f = getFingerStates(landmarks);

  if (f.pinchThumbIndex && f.middleUp && f.ringUp && f.pinkyUp) return { key: 'OK_PINCH', confidence: 0.93 };
  if (f.pinchThumbIndex && !f.ringUp && !f.pinkyUp) return { key: 'PINCH_NO', confidence: 0.89 };
  if (f.thumbOut && f.indexUp && !f.middleUp && !f.ringUp && f.pinkyUp) return { key: 'I_LOVE_YOU', confidence: 0.92 };
  if (f.thumbOut && f.indexUp && !f.middleUp && !f.ringUp && !f.pinkyUp) return { key: 'L_SHAPE', confidence: 0.91 };
  if (f.indexUp && !f.middleUp && !f.ringUp && !f.pinkyUp && !f.thumbOut) return { key: 'POINT_UP', confidence: 0.9 };
  if (!f.indexUp && !f.middleUp && !f.ringUp && f.pinkyUp && !f.thumbOut) return { key: 'PINKY_UP', confidence: 0.9 };
  if (f.indexUp && f.middleUp && f.ringUp && !f.pinkyUp) return { key: 'THREE_W', confidence: 0.88 };

  if (f.indexUp && f.middleUp && f.ringUp && f.pinkyUp) {
    if (detectWaveMotion()) return { key: 'OPEN_PALM', confidence: 0.96, isWaving: true };
    if (detectCircularMotion()) return { key: 'PLEASE', confidence: 0.91 };
    if (detectForwardSweep()) return { key: 'THANK_YOU', confidence: 0.93 };
    if (f.thumbOut) return { key: 'OPEN_PALM', confidence: 0.92 };
    return { key: 'FOUR_UP', confidence: 0.89 };
  }

  if (f.indexUp && f.middleUp && !f.ringUp && !f.pinkyUp) return { key: 'VICTORY_V', confidence: 0.89 };
  if (!f.indexUp && !f.middleUp && !f.ringUp && !f.pinkyUp && f.thumbUp) return { key: 'THUMB_UP', confidence: 0.89 };

  if (!f.indexUp && !f.middleUp && !f.ringUp && !f.pinkyUp && !f.thumbUp) {
    if (detectCircularMotion()) return { key: 'SORRY', confidence: 0.9 };
    return { key: 'CLOSED_FIST', confidence: 0.87 };
  }

  const avgTipDist = (dist2D(landmarks[8], landmarks[4]) + dist2D(landmarks[12], landmarks[4])) / (2 * f.palmSize);
  if (avgTipDist > 0.45 && avgTipDist < 1.15) return { key: 'C_SHAPE', confidence: 0.83 };

  if (mediaPipeGesture && mediaPipeGesture.score >= 0.72) {
    const map = { Open_Palm: 'OPEN_PALM', Closed_Fist: 'CLOSED_FIST', Thumb_Up: 'THUMB_UP', Pointing_Up: 'POINT_UP', Victory: 'VICTORY_V', ILoveYou: 'I_LOVE_YOU' };
    if (map[mediaPipeGesture.categoryName]) return { key: map[mediaPipeGesture.categoryName], confidence: mediaPipeGesture.score };
  }
  return { key: 'UNKNOWN', confidence: 0.4 };
}

function isFlatOrOpenHand(h) {
  return h.key === 'OPEN_PALM' || h.key === 'FOUR_UP' || h.key === 'THANK_YOU' || h.key === 'PLEASE';
}

function classifyTwoHands(lm1, lm2, h1, h2) {
  const palmDist = dist2D(getPalmCenter(lm1), getPalmCenter(lm2));
  const avgPalmSize = Math.max((dist2D(lm1[0], lm1[9]) + dist2D(lm2[0], lm2[9])) / 2, 0.05);
  const normalizedPalmGap = Number((palmDist / avgPalmSize).toFixed(2));
  const fingerTipGap = Number((dist2D(lm1[12], lm2[12]) / avgPalmSize).toFixed(2));
  const spatial = { normalizedPalmGap, fingerTipGap };
  const keys = new Set([h1.key, h2.key]);
  const avgConf = Number((((h1.confidence || 0.75) + (h2.confidence || 0.75)) / 2).toFixed(2));
  const C = TWO_HAND_CONFIG;

  if (isFlatOrOpenHand(h1) && isFlatOrOpenHand(h2) && normalizedPalmGap < C.namasteMaxPalmGap && fingerTipGap < C.namasteMaxTipGap) {
    return { key: 'TWO_HAND_NAMASTE', confidence: Math.max(avgConf, 0.93), spatial };
  }
  if (isFlatOrOpenHand(h1) && isFlatOrOpenHand(h2) && normalizedPalmGap >= C.schoolMinPalmGap && normalizedPalmGap < C.schoolMaxPalmGap) {
    return { key: 'TWO_HAND_SCHOOL', confidence: Math.max(avgConf, 0.9), spatial };
  }
  if (['C_SHAPE', 'L_SHAPE', 'CLOSED_FIST', 'OPEN_PALM', 'FOUR_UP'].includes(h1.key) && ['C_SHAPE', 'L_SHAPE', 'CLOSED_FIST', 'OPEN_PALM', 'FOUR_UP'].includes(h2.key) && normalizedPalmGap >= C.familyMinPalmGap && normalizedPalmGap <= C.familyMaxPalmGap) {
    return { key: 'TWO_HAND_FAMILY', confidence: Math.max(avgConf, 0.89), spatial };
  }
  if (keys.has('THUMB_UP') && (keys.has('OPEN_PALM') || keys.has('FOUR_UP'))) return { key: 'TWO_HAND_HELP', confidence: Math.max(avgConf, 0.91), spatial };
  if (h1.key === 'POINT_UP' && h2.key === 'POINT_UP') return { key: 'TWO_HAND_POINT', confidence: Math.max(avgConf, 0.9), spatial };
  if (isFlatOrOpenHand(h1) && isFlatOrOpenHand(h2)) return { key: 'TWO_HAND_OPEN', confidence: Math.max(avgConf, 0.9), spatial };
  if (h1.key === 'CLOSED_FIST' && h2.key === 'CLOSED_FIST') return { key: 'TWO_HAND_FIST', confidence: Math.max(avgConf, 0.88), spatial };

  return { key: `TWO_HAND_${h1.key}_${h2.key}`, confidence: avgConf, spatial };
}

export function getCoachingFeedback(cls, targetSign) {
  if (!cls || cls.handCount === 0) return 'Place your hand clearly inside the camera frame.';
  if (!targetSign) return `Detected: ${cls.displayLabel}`;

  const targetKey = targetSign.classifierKey || '';
  const isTwoHandTarget = targetKey.startsWith('TWO_HAND_');
  const isMatch =
    cls.key === targetKey ||
    (Array.isArray(targetSign.aliases) && targetSign.aliases.includes(cls.key)) ||
    (targetSign.id === 'w_hello' && (cls.key === 'OPEN_PALM' || cls.key === 'FOUR_UP')) ||
    cls.displayLabel === String(targetSign.word || '').toUpperCase();

  if (isMatch) return `Great! Holding "${targetSign.word}" — keep steady!`;
  if (isTwoHandTarget && cls.handCount < 2) return `Use BOTH hands for "${targetSign.word}".`;
  if (targetKey === 'THANK_YOU') return 'Place flat fingertips near your chin and sweep forward toward the camera.';
  if (targetKey === 'OPEN_PALM') return 'Spread all 5 fingers open facing the camera and wave gently.';
  if (targetKey === 'THUMB_UP') return 'Curl all 4 fingers and point your thumb straight up.';
  if (targetKey === 'CLOSED_FIST') return 'Close all fingers into a firm fist.';
  return `Detected "${cls.displayLabel}". Adjust handshape for "${targetSign.word}".`;
}

export function classifyLandmarks(landmarksOrHands, mediaPipeGesture = null, targetSign = null) {
  const hands = normalizeHandsInput(landmarksOrHands);
  if (!hands.length) {
    wristTrail.length = 0;
    return { key: 'NONE', displayLabel: ISL_DISPLAY_NAMES.NONE, confidence: 0, handCount: 0, hands: [], coachTip: 'Show your hand in frame.' };
  }

  const customHit = classifyWithCustomKNN(hands);
  if (customHit && customHit.confidence >= 0.78) {
    const out = { ...customHit, handCount: hands.length, hands: [] };
    out.coachTip = getCoachingFeedback(out, targetSign);
    return out;
  }

  const handResults = hands.map((lm, idx) => ({
    index: idx,
    ...classifySingleHand(lm, idx === 0 ? mediaPipeGesture : null)
  }));

  let result;
  if (handResults.length === 1) {
    result = { ...handResults[0], handCount: 1, hands: handResults };
  } else {
    result = { ...classifyTwoHands(hands[0], hands[1], handResults[0], handResults[1]), handCount: 2, hands: handResults };
  }

  const matchesTarget =
    targetSign &&
    (result.key === targetSign.classifierKey ||
      (targetSign.id === 'w_hello' && (result.key === 'OPEN_PALM' || result.key === 'FOUR_UP')) ||
      (Array.isArray(targetSign.aliases) && targetSign.aliases.includes(result.key)));

  result.displayLabel = matchesTarget
    ? targetSign.word
    : (ISL_DISPLAY_NAMES[result.key] || result.key.replace(/^TWO_HAND_/, '').replace(/_/g, ' '));

  result.coachTip = getCoachingFeedback(result, targetSign);
  return result;
}

export function drawHandSkeleton(ctx, landmarksOrHands, width, height) {
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  const hands = normalizeHandsInput(landmarksOrHands);
  if (!hands.length) return;

  const palette = [
    { stroke: '#F472B6', glow: '#A12568', dot: '#FFFFFF' },
    { stroke: '#C084FC', glow: '#3B185F', dot: '#FAF7FC' }
  ];

  hands.forEach((landmarks, hIdx) => {
    const style = palette[hIdx % palette.length];
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = style.stroke;
    ctx.shadowColor = style.glow;
    ctx.shadowBlur = 10;

    for (const [a, b] of HAND_CONNECTIONS) {
      const p1 = landmarks[a];
      const p2 = landmarks[b];
      if (!p1 || !p2) continue;
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    landmarks.forEach((pt, idx) => {
      if (!pt) return;
      ctx.beginPath();
      ctx.arc(pt.x * width, pt.y * height, idx === 0 ? 6 : 4.2, 0, 2 * Math.PI);
      ctx.fillStyle = idx % 4 === 0 ? style.dot : style.stroke;
      ctx.fill();
    });
    ctx.restore();
  });
}