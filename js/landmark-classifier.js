// js/landmark-classifier.js — ISL Classifier (128-Dim Scale-Invariant k-NN + Motion/Heuristic Fusion + Trainer Pipeline)
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

const CUSTOM_DATASET_KEY = 'sanket_shala_custom_isl_state_v5';
const LEGACY_DATASET_KEYS = [
  'sanket_shala_custom_isl_samples_v1',
  'sanket_shala_custom_isl_samples_v2',
  'sanket_shala_custom_isl_samples_v3',
  'sanket_shala_custom_isl_samples_v4'
];

export const ISL_DISPLAY_NAMES = {
  OPEN_PALM: 'HELLO / 5 / B',
  THANK_YOU: 'THANK YOU',
  PLEASE: 'PLEASE',
  SORRY: 'SORRY',
  CLOSED_FIST: 'S / YES',
  A_FIST: 'A',
  THUMB_UP: 'GOOD / 10',
  POINT_UP: '1 / D / ME',
  G_POINT: 'G / Q',
  X_HOOK: 'X',
  VICTORY_V: '2 / V / R',
  U_CLOSE: 'U / H',
  THREE_W: '3 / W',
  FOUR_UP: '4',
  L_SHAPE: 'L / 8',
  EIGHT_SIGN: '8',
  SIX_SIGN: '6',
  OK_PINCH: 'OK / F / 9',
  PINCH_NO: 'NO / 7',
  PINKY_UP: 'I / 6',
  C_SHAPE: 'C',
  O_CIRCLE: 'O / 0',
  Y_SHAPE: 'Y',
  I_LOVE_YOU: 'I LOVE YOU / CALL',
  EAT_FOOD: 'EAT / FOOD',
  DRINK_CUP: 'DRINK',
  HOW_ARE_YOU: 'HOW ARE YOU',
  TWO_HAND_NAMASTE: 'NAMASTE',
  TWO_HAND_SCHOOL: 'SCHOOL',
  TWO_HAND_FAMILY: 'FAMILY',
  TWO_HAND_HELP: 'HELP',
  TWO_HAND_FRIEND: 'FRIEND',
  TWO_HAND_HOME: 'HOME',
  TWO_HAND_POINT: 'FRIEND',
  TWO_HAND_OPEN: 'WELCOME',
  TWO_HAND_FIST: 'WORK',
  NONE: 'Show Hand in Frame',
  UNKNOWN: 'Adjust Handshape'
};

export const TWO_HAND_CONFIG = {
  namasteMaxPalmGap: 0.68,
  namasteMaxTipGap: 0.85,
  schoolMinPalmGap: 0.68,
  schoolMaxPalmGap: 1.65,
  schoolMaxTipGap: 1.85,
  familyMinPalmGap: 0.85,
  familyMaxPalmGap: 3.6,
  helpMaxPalmGap: 3.4
};

const tuning = {
  knnMaxDist: 1.95,
  confidenceThreshold: 0.78,
  smoothingWindow: 5
};

const wristTrail = [];
const recentPredictions = [];
let latchedDynamic = { key: null, ts: 0 };
let smoothedHandsState = { hands: [], ts: 0 };

export function setClassifierTuning(opts = {}) {
  if (typeof opts.knnMaxDist === 'number' && opts.knnMaxDist >= 0.8 && opts.knnMaxDist <= 6.0) {
    tuning.knnMaxDist = opts.knnMaxDist;
  }
  if (typeof opts.confidenceThreshold === 'number' && opts.confidenceThreshold >= 0.4 && opts.confidenceThreshold <= 0.95) {
    tuning.confidenceThreshold = opts.confidenceThreshold;
  }
}

export function getClassifierTuning() {
  return { ...tuning };
}

export function resetClassifierSmoothing() {
  wristTrail.length = 0;
  recentPredictions.length = 0;
  latchedDynamic = { key: null, ts: 0 };
  smoothedHandsState = { hands: [], ts: 0 };
}

// Velocity-adaptive EMA landmark smoother: eliminates skeleton tremor on steady poses without adding drag to fast signs
function smoothDetectedHands(hands, nowTs = Date.now()) {
  if (!Array.isArray(hands) || !hands.length) {
    smoothedHandsState = { hands: [], ts: 0 };
    return [];
  }
  const ordered = [...hands].sort((a, b) => (a[0]?.x || 0) - (b[0]?.x || 0));
  const prev = smoothedHandsState.hands;
  if (!prev.length || prev.length !== ordered.length || nowTs - smoothedHandsState.ts > 260) {
    const cloned = ordered.map((lm) => lm.map((p) => ({ x: p.x || 0, y: p.y || 0, z: p.z || 0 })));
    smoothedHandsState = { hands: cloned, ts: nowTs };
    return cloned;
  }

  // Note: If two synthetic/test calls reuse identical timestamps in tight loops without frame spacing, skip lag if wrist jump is huge (test transitions)
  let maxJump = 0;
  for (let h = 0; h < ordered.length; h++) {
    const d = dist2D(ordered[h][0], prev[h][0]);
    if (d > maxJump) maxJump = d;
  }
  if (maxJump > 0.28) {
    const cloned = ordered.map((lm) => lm.map((p) => ({ x: p.x || 0, y: p.y || 0, z: p.z || 0 })));
    smoothedHandsState = { hands: cloned, ts: nowTs };
    return cloned;
  }

  const alpha = Math.min(0.86, Math.max(0.42, 0.42 + maxJump * 5.2));
  const next = ordered.map((lm, h) => {
    const prevLm = prev[h];
    return lm.map((p, i) => {
      const pp = prevLm[i] || p;
      return {
        x: pp.x + alpha * ((p.x || 0) - pp.x),
        y: pp.y + alpha * ((p.y || 0) - pp.y),
        z: pp.z + alpha * ((p.z || 0) - pp.z)
      };
    });
  });
  smoothedHandsState = { hands: next, ts: nowTs };
  return next;
}

function dist2D(a, b) {
  if (!a || !b) return 0;
  return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));
}

function dist3D(a, b) {
  if (!a || !b) return 0;
  return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0), ((a.z || 0) - (b.z || 0)) * 0.75);
}

function getPalmCenter(lm) {
  const pts = [0, 5, 9, 13, 17].map((i) => lm[i]).filter(Boolean);
  if (!pts.length) return { x: 0.5, y: 0.5 };
  const sum = pts.reduce((acc, p) => ({ x: acc.x + (p.x || 0), y: acc.y + (p.y || 0) }), { x: 0, y: 0 });
  return { x: sum.x / pts.length, y: sum.y / pts.length };
}

function handSpan(lm) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const pt of lm) {
    if (!pt) continue;
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  return Math.max(Math.hypot(maxX - minX, maxY - minY), 0.04);
}

function normalizeHandsInput(input) {
  if (!input) return [];
  let raw = input;
  if (!Array.isArray(raw) && typeof raw === 'object') {
    raw = Array.isArray(raw.landmarks)
      ? raw.landmarks
      : Array.isArray(raw.multiHandLandmarks)
        ? raw.multiHandLandmarks
        : [];
  }
  if (!Array.isArray(raw) || !raw.length) return [];
  if (Array.isArray(raw[0])) {
    return raw
      .map((h) => (Array.isArray(h) ? h : h?.landmarks))
      .filter((h) => Array.isArray(h) && h.length >= 21)
      .slice(0, 2);
  }
  return raw.length >= 21 && typeof raw[0] === 'object' ? [raw] : [];
}

// Filters out ghost/duplicate second hands when a second hand is much smaller or nearly co-located
export function sanitizeDetectedHands(allHands, { preferSingleHand = false } = {}) {
  const rawHands = normalizeHandsInput(allHands);
  if (!rawHands.length) return [];

  const scored = rawHands.map((lm, idx) => ({
    lm,
    idx,
    scale: Math.max(dist2D(lm[0], lm[9]), 0.04),
    span: handSpan(lm),
    center: getPalmCenter(lm)
  }));

  scored.sort((a, b) => (b.span + b.scale) - (a.span + a.scale));
  const primary = scored[0];
  if (preferSingleHand || scored.length === 1) return [primary.lm];

  const secondary = scored[1];
  const centerGap = dist2D(primary.center, secondary.center);
  const wristGap = dist2D(primary.lm[0], secondary.lm[0]);
  const sizeRatio = (secondary.span + secondary.scale) / Math.max(primary.span + primary.scale, 0.05);

  const dupThresh = Math.min(0.018, primary.scale * 0.35);
  if (sizeRatio < 0.32 || (centerGap < dupThresh && wristGap < dupThresh)) {
    return [primary.lm];
  }

  return [primary.lm, secondary.lm];
}

function updateWristTrail(lm) {
  if (!lm || !lm[0] || !lm[9]) return;
  const palm = getPalmCenter(lm);
  const scale = Math.max(dist2D(lm[0], lm[9]), 0.05);
  wristTrail.push({
    x: palm.x * 0.65 + lm[0].x * 0.35,
    y: palm.y * 0.65 + lm[0].y * 0.35,
    scale
  });
  if (wristTrail.length > 16) wristTrail.shift();
}

function detectWaveMotion() {
  if (wristTrail.length < 6) return false;
  const xs = wristTrail.map((p) => p.x);
  if (Math.max(...xs) - Math.min(...xs) <= 0.075) return false;
  let dirChanges = 0;
  let lastDir = 0;
  for (let i = 1; i < wristTrail.length; i++) {
    const dx = wristTrail[i].x - wristTrail[i - 1].x;
    if (Math.abs(dx) < 0.006) continue;
    const dir = dx > 0 ? 1 : -1;
    if (lastDir && dir !== lastDir) dirChanges += 1;
    lastDir = dir;
  }
  return dirChanges >= 1;
}

function detectForwardSweep() {
  if (wristTrail.length < 6) return false;
  const first = wristTrail[0];
  const last = wristTrail[wristTrail.length - 1];
  const movedDownOrCloser = (last.y - first.y > 0.055) || (last.scale - first.scale > 0.035);
  const startedUpper = first.y < 0.66;
  const lowSideDrift = Math.abs(last.x - first.x) < 0.14;
  return startedUpper && movedDownOrCloser && lowSideDrift;
}

function detectCircularMotion() {
  if (wristTrail.length < 7) return false;
  const xs = wristTrail.map((p) => p.x);
  const ys = wristTrail.map((p) => p.y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const netMove = dist2D(wristTrail[0], wristTrail[wristTrail.length - 1]);
  return spanX > 0.042 && spanY > 0.036 && netMove < Math.max(spanX, spanY) * 0.85;
}

export function extractFeatureVector(allHands, options = {}) {
  const hands = sanitizeDetectedHands(allHands, options);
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

let bundledSamples = [];
let userState = { recorded: [], clearedLabels: [], customImported: null };
let customSamples = [];

try {
  for (const oldKey of LEGACY_DATASET_KEYS) localStorage.removeItem(oldKey);
  const saved = localStorage.getItem(CUSTOM_DATASET_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === 'object') {
      userState.recorded = Array.isArray(parsed.recorded) ? parsed.recorded : [];
      userState.clearedLabels = Array.isArray(parsed.clearedLabels) ? parsed.clearedLabels : [];
      userState.customImported = Array.isArray(parsed.customImported) ? parsed.customImported : null;
    }
  }
} catch {
  userState = { recorded: [], clearedLabels: [], customImported: null };
}

function rebuildActiveSamples() {
  const clearedSet = new Set((userState.clearedLabels || []).map((l) => String(l).toUpperCase().trim()));
  const base = Array.isArray(userState.customImported) ? userState.customImported : bundledSamples;
  const keptBase = base.filter(
    (s) => !clearedSet.has(String(s.label || '').toUpperCase().trim()) && !clearedSet.has(String(s.key || '').toUpperCase().trim())
  );
  customSamples = [...keptBase, ...(userState.recorded || [])];
}

function persistUserState() {
  try {
    // Only persist compact user recordings/clears (never write 1MB+ bundled dataset into synchronous localStorage)
    const payload = {
      recorded: userState.recorded,
      clearedLabels: userState.clearedLabels,
      customImported: userState.customImported && userState.customImported.length <= 250 ? userState.customImported : null
    };
    localStorage.setItem(CUSTOM_DATASET_KEY, JSON.stringify(payload));
  } catch {}
}

rebuildActiveSamples();

function sanitizeSampleList(items) {
  return (Array.isArray(items) ? items : [])
    .filter((s) => s && typeof s.label === 'string' && Array.isArray(s.vec) && s.vec.length === 128)
    .map((s) => ({
      label: String(s.label).toUpperCase().trim(),
      key: String(s.key || s.label).toUpperCase().trim(),
      handCount: typeof s.handCount === 'number' ? s.handCount : 1,
      vec: s.vec.map((n) => Number(n) || 0)
    }));
}

export function importDatasetJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.samples) ? parsed.samples : [];
  const valid = sanitizeSampleList(items);
  userState = { recorded: [], clearedLabels: [], customImported: valid };
  bundledSamples = valid;
  rebuildActiveSamples();
  persistUserState();
  return customSamples.length;
}

export function exportDatasetJSON() {
  return JSON.stringify(customSamples);
}

export async function seedDatasetFromUrl(url = './assets/isl-dataset.json', { overwrite = false } = {}) {
  if (overwrite) {
    userState = { recorded: [], clearedLabels: [], customImported: null };
    persistUserState();
  }
  if (!overwrite && bundledSamples.length > 0) {
    rebuildActiveSamples();
    return customSamples.length;
  }
  try {
    const res = await fetch(url, { cache: 'default' });
    if (!res.ok) return customSamples.length;
    const parsed = await res.json();
    const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.samples) ? parsed.samples : [];
    bundledSamples = sanitizeSampleList(items);
    rebuildActiveSamples();
    return customSamples.length;
  } catch {
    return customSamples.length;
  }
}

export function recordSample(allHands, { label, key = null, handCount = null, preferSingleHand = false } = {}) {
  const hands = sanitizeDetectedHands(allHands, { preferSingleHand });
  if (!hands.length) return { ok: false, reason: 'No hand detected in frame.' };
  const cleanLabel = String(label || '').toUpperCase().trim();
  if (!cleanLabel) return { ok: false, reason: 'Missing sign label.' };

  const actualHands = typeof handCount === 'number' ? handCount : hands.length;
  const vec = extractFeatureVector(hands, { preferSingleHand: actualHands === 1 });
  if (!Array.isArray(vec) || vec.length !== 128) {
    return { ok: false, reason: 'Invalid landmark vector.' };
  }

  const entry = {
    label: cleanLabel,
    key: String(key || cleanLabel).toUpperCase().trim(),
    handCount: hands.length,
    vec: vec.map((v) => Number(v.toFixed(4)))
  };
  userState.recorded.push(entry);
  rebuildActiveSamples();
  persistUserState();
  return { ok: true, handCount: hands.length, total: customSamples.length };
}

export function getDatasetStats() {
  const byLabel = {};
  for (const s of customSamples) {
    const lbl = String(s.label || 'UNKNOWN').toUpperCase().trim();
    if (!byLabel[lbl]) byLabel[lbl] = { label: lbl, key: s.key || lbl, count: 0, h1: 0, h2: 0 };
    byLabel[lbl].count += 1;
    if (s.handCount === 2) byLabel[lbl].h2 += 1;
    else byLabel[lbl].h1 += 1;
  }
  return {
    total: customSamples.length,
    byLabel,
    labels: Object.values(byLabel).sort((a, b) => b.count - a.count)
  };
}

export function clearSamplesForLabel(labelOrKey) {
  const target = String(labelOrKey || '').toUpperCase().trim();
  if (!target) return 0;
  const before = customSamples.length;
  userState.recorded = (userState.recorded || []).filter(
    (s) => String(s.label || '').toUpperCase().trim() !== target && String(s.key || '').toUpperCase().trim() !== target
  );
  if (!userState.clearedLabels.includes(target)) {
    userState.clearedLabels.push(target);
  }
  rebuildActiveSamples();
  persistUserState();
  return Math.max(0, before - customSamples.length);
}

export function clearAllCustomSamples() {
  const count = customSamples.length;
  bundledSamples = [];
  userState = { recorded: [], clearedLabels: ['__ALL__'], customImported: [] };
  rebuildActiveSamples();
  persistUserState();
  return count;
}

function euclideanDist(a, b) {
  let sumSq = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const d = a[i] - b[i];
    sumSq += d * d;
  }
  return Math.sqrt(sumSq);
}

function mirrorSingleHandVec(vec) {
  const out = vec.slice();
  for (let i = 0; i < 63; i += 3) out[i] = -out[i];
  return out;
}

function classifyWithTrainedKNN(hands) {
  if (!customSamples.length || !hands.length) return null;

  const query = extractFeatureVector(hands);
  const mirroredQuery =
    hands.length === 1
      ? mirrorSingleHandVec(query)
      : extractFeatureVector(hands.map((lm) => lm.map((p) => ({ ...p, x: 1 - (p.x || 0) }))));

  const sameHandCount = customSamples.filter((s) => s.handCount === hands.length);
  const pool = sameHandCount.length >= 2 ? sameHandCount : customSamples;

  const scored = pool
    .map((s) => ({
      label: s.label,
      key: s.key,
      handCount: s.handCount,
      dist: Math.min(euclideanDist(query, s.vec), euclideanDist(mirroredQuery, s.vec))
    }))
    .sort((a, b) => a.dist - b.dist);

  const k = Math.min(5, scored.length);
  const topK = scored.slice(0, k);
  const maxDist = hands.length === 2 ? Math.max(tuning.knnMaxDist, 2.45) : tuning.knnMaxDist;
  if (!topK.length || topK[0].dist > maxDist) {
    return {
      matched: false,
      nearestDist: topK[0]?.dist ?? Infinity,
      topCandidates: topK.slice(0, 3)
    };
  }

  const votes = {};
  const votesByKey = {};
  const keysByLabel = {};
  topK.forEach((item) => {
    const weight = 1 / Math.max(0.12, item.dist * item.dist);
    votes[item.label] = (votes[item.label] || 0) + weight;
    votesByKey[item.key] = (votesByKey[item.key] || 0) + weight;
    if (!keysByLabel[item.label]) keysByLabel[item.label] = item.key;
  });

  const sortedVotes = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  const sortedKeyVotes = Object.entries(votesByKey).sort((a, b) => b[1] - a[1]);
  const totalWeight = sortedVotes.reduce((sum, [, w]) => sum + w, 0) || 1;
  const bestLabel = sortedVotes[0][0];
  const bestKey = sortedKeyVotes[0][0];
  const labelRatio = sortedVotes[0][1] / totalWeight;
  const keyRatio = sortedKeyVotes[0][1] / totalWeight;

  // If individual synonymous labels split votes (e.g. '2' vs 'V' or 'F' vs '9'), allow unanimous/strong shared posture key
  const useKeyWin = labelRatio < 0.56 && keyRatio >= 0.68;
  const voteRatio = useKeyWin ? keyRatio : labelRatio;
  if (labelRatio < 0.56 && !useKeyWin) {
    return {
      matched: false,
      nearestDist: Number(topK[0].dist.toFixed(3)),
      topCandidates: sortedVotes.slice(0, 3).map(([lbl, w]) => ({
        label: lbl,
        share: Math.round((w / totalWeight) * 100)
      }))
    };
  }

  const winningKey = useKeyWin ? bestKey : (keysByLabel[bestLabel] || topK[0].key || bestLabel);
  const bestItem = topK.find((s) => (useKeyWin ? s.key === winningKey : s.label === bestLabel)) || topK[0];

  const normD = bestItem.dist / maxDist;
  const distScore = Math.max(0.25, Math.min(0.99, 1 - normD * normD * 0.58));
  const confidence = Math.max(0.35, Math.min(0.99, distScore * 0.74 + voteRatio * 0.26));

  return {
    matched: true,
    key: winningKey,
    displayLabel: useKeyWin ? (ISL_DISPLAY_NAMES[winningKey] || bestLabel) : bestLabel,
    confidence: Number(confidence.toFixed(2)),
    nearestDist: Number(bestItem.dist.toFixed(3)),
    topCandidates: sortedVotes.slice(0, 3).map(([lbl, w]) => ({
      label: lbl,
      share: Math.round((w / totalWeight) * 100)
    })),
    source: 'trained-dataset'
  };
}

function segmentCosine(a, b, c) {
  if (!a || !b || !c) return 0;
  const v1x = (b.x || 0) - (a.x || 0);
  const v1y = (b.y || 0) - (a.y || 0);
  const v1z = ((b.z || 0) - (a.z || 0)) * 0.65;
  const v2x = (c.x || 0) - (b.x || 0);
  const v2y = (c.y || 0) - (b.y || 0);
  const v2z = ((c.z || 0) - (b.z || 0)) * 0.65;
  const mag1 = Math.hypot(v1x, v1y, v1z);
  const mag2 = Math.hypot(v2x, v2y, v2z);
  if (mag1 < 1e-5 || mag2 < 1e-5) return 0;
  return (v1x * v2x + v1y * v2y + v1z * v2z) / (mag1 * mag2);
}

function getFingerStates(lm) {
  const wrist = lm[0];
  const palmCenter = getPalmCenter(lm);
  const palmSize = Math.max(dist3D(wrist, lm[9]), 0.05);

  const isExtended = (tipIdx, pipIdx, mcpIdx) => {
    const tipDist = dist3D(wrist, lm[tipIdx]);
    const pipDist = dist3D(wrist, lm[pipIdx]);
    const mcpDist = dist3D(wrist, lm[mcpIdx]);
    const straightCos = segmentCosine(lm[mcpIdx], lm[pipIdx], lm[tipIdx]);
    return (
      tipDist > pipDist * 1.04 &&
      tipDist > mcpDist * 1.14 &&
      straightCos > 0.54
    );
  };

  const isCurled = (tipIdx, pipIdx, mcpIdx) => {
    if (isExtended(tipIdx, pipIdx, mcpIdx)) return false;
    const tipDist = dist3D(wrist, lm[tipIdx]);
    const pipDist = dist3D(wrist, lm[pipIdx]);
    const mcpDist = dist3D(wrist, lm[mcpIdx]);
    const straightCos = segmentCosine(lm[mcpIdx], lm[pipIdx], lm[tipIdx]);
    return tipDist < palmSize * 0.9 && ((tipDist <= pipDist * 0.78 && tipDist < mcpDist * 1.05) || straightCos < -0.25);
  };

  const isHalfBent = (tipIdx, pipIdx, mcpIdx) => {
    if (isExtended(tipIdx, pipIdx, mcpIdx)) return false;
    const tipDist = dist3D(wrist, lm[tipIdx]);
    const pipDist = dist3D(wrist, lm[pipIdx]);
    const straightCos = segmentCosine(lm[mcpIdx], lm[pipIdx], lm[tipIdx]);
    return straightCos > -0.1 && tipDist > pipDist * 0.78;
  };

  const isCArc = (tipIdx, pipIdx, mcpIdx) => {
    const tipDist = dist3D(wrist, lm[tipIdx]);
    const mcpDist = dist3D(wrist, lm[mcpIdx]);
    const straightCos = segmentCosine(lm[mcpIdx], lm[pipIdx], lm[tipIdx]);
    return (
      straightCos >= -0.35 &&
      straightCos <= 0.74 &&
      tipDist > mcpDist * 0.92 &&
      dist2D(lm[tipIdx], palmCenter) > palmSize * 0.42
    );
  };

  const indexDx = (lm[8].x || 0) - (lm[5].x || 0);
  const indexDy = (lm[8].y || 0) - (lm[5].y || 0);
  const horizIndex =
    segmentCosine(lm[5], lm[6], lm[8]) > 0.52 &&
    dist2D(wrist, lm[8]) > dist2D(wrist, lm[5]) * 1.1 &&
    Math.abs(indexDx) > Math.abs(indexDy) * 1.05;

  const indexUp = isExtended(8, 6, 5) || horizIndex;
  const middleUp = isExtended(12, 10, 9);
  const ringUp = isExtended(16, 14, 13);
  const pinkyUp = isExtended(20, 18, 17);
  const curled = {
    index: !indexUp && isCurled(8, 6, 5),
    middle: isCurled(12, 10, 9),
    ring: isCurled(16, 14, 13),
    pinky: isCurled(20, 18, 17)
  };
  const half = {
    index: !indexUp && isHalfBent(8, 6, 5),
    middle: isHalfBent(12, 10, 9),
    ring: isHalfBent(16, 14, 13),
    pinky: isHalfBent(20, 18, 17)
  };
  const cArcCount = [
    isCArc(8, 6, 5),
    isCArc(12, 10, 9),
    isCArc(16, 14, 13),
    isCArc(20, 18, 17)
  ].filter(Boolean).length;
  const halfCount = [half.index, half.middle, half.ring, half.pinky].filter(Boolean).length;
  const thumbOut = dist3D(lm[4], lm[17]) / palmSize > 0.68 && dist3D(lm[4], lm[5]) / palmSize > 0.34;
  const thumbAcross = !thumbOut && dist2D(lm[4], lm[9]) / palmSize < 0.62;
  const thumbUp =
    dist3D(wrist, lm[4]) > dist3D(wrist, lm[2]) * 1.12 &&
    lm[4].y < lm[3].y - 0.018 &&
    lm[4].y < lm[5].y - 0.008;
  const pinchThumbIndex = dist3D(lm[4], lm[8]) / palmSize < 0.32;
  const pinchThumbMiddle = dist3D(lm[4], lm[12]) / palmSize < 0.32;
  const indexMiddleGap = dist2D(lm[8], lm[12]) / palmSize;

  return {
    indexUp,
    middleUp,
    ringUp,
    pinkyUp,
    horizIndex,
    curled,
    half,
    halfCount,
    cArcCount,
    thumbOut,
    thumbAcross,
    thumbUp,
    pinchThumbIndex,
    pinchThumbMiddle,
    indexMiddleGap,
    indexDx,
    indexDy,
    palmSize
  };
}

function classifySingleHand(landmarks, mediaPipeGesture = null) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) return { key: 'NONE', confidence: 0 };

  updateWristTrail(landmarks);
  const f = getFingerStates(landmarks);
  const nowTs = Date.now();
  const extCount = [f.indexUp, f.middleUp, f.ringUp, f.pinkyUp].filter(Boolean).length;

  if (f.pinchThumbIndex && f.middleUp && f.ringUp && f.pinkyUp) return { key: 'OK_PINCH', confidence: 0.93 };
  if (f.indexUp && !f.middleUp && f.curled.ring && f.curled.pinky && f.pinchThumbMiddle) {
    return { key: 'POINT_UP', confidence: 0.9 };
  }
  if (!f.indexUp && (f.pinchThumbIndex || f.pinchThumbMiddle) && f.curled.ring && f.curled.pinky && !f.thumbOut) {
    return { key: 'PINCH_NO', confidence: 0.89 };
  }
  if (f.thumbOut && f.indexUp && f.curled.middle && f.curled.ring && f.pinkyUp) {
    return { key: 'I_LOVE_YOU', confidence: 0.92 };
  }
  if (f.thumbOut && f.curled.index && f.curled.middle && f.curled.ring && f.pinkyUp) {
    return { key: 'Y_SHAPE', confidence: 0.9 };
  }
  if (f.thumbOut && f.indexUp && f.curled.middle && f.curled.ring && f.curled.pinky) {
    return { key: 'L_SHAPE', confidence: 0.91 };
  }
  if (f.indexUp && f.curled.middle && f.curled.ring && f.curled.pinky) {
    if (f.horizIndex || Math.abs(f.indexDx) > Math.abs(f.indexDy) * 1.05) {
      return { key: 'G_POINT', confidence: 0.88 };
    }
    if (!f.thumbOut) return { key: 'POINT_UP', confidence: 0.9 };
  }
  if (
    f.half.index &&
    !f.indexUp &&
    f.curled.middle &&
    f.curled.ring &&
    f.curled.pinky &&
    !f.thumbOut &&
    dist3D(landmarks[0], landmarks[8]) > dist3D(landmarks[0], landmarks[12]) * 1.22
  ) {
    return { key: 'X_HOOK', confidence: 0.86 };
  }
  if (f.curled.index && f.curled.middle && f.curled.ring && f.pinkyUp && !f.thumbOut) {
    return { key: 'PINKY_UP', confidence: 0.9 };
  }
  if ((f.indexUp && f.middleUp && f.ringUp && !f.pinkyUp) || (f.thumbOut && f.indexUp && f.middleUp && f.curled.ring && f.curled.pinky)) {
    return { key: 'THREE_W', confidence: 0.88 };
  }

  if (extCount >= 3) {
    if (detectWaveMotion() && extCount === 4) {
      latchedDynamic = { key: 'OPEN_PALM', ts: nowTs };
      return { key: 'OPEN_PALM', confidence: 0.96, isDynamic: true };
    }
    if (detectCircularMotion()) {
      latchedDynamic = { key: 'PLEASE', ts: nowTs };
      return { key: 'PLEASE', confidence: 0.91, isDynamic: true };
    }
    if (detectForwardSweep()) {
      latchedDynamic = { key: 'THANK_YOU', ts: nowTs };
      return { key: 'THANK_YOU', confidence: 0.93, isDynamic: true };
    }
    if (nowTs - latchedDynamic.ts < 1550 && (latchedDynamic.key === 'THANK_YOU' || latchedDynamic.key === 'PLEASE')) {
      return { key: latchedDynamic.key, confidence: 0.92, isDynamic: true };
    }
    if (extCount === 4) {
      if (f.thumbOut) return { key: 'OPEN_PALM', confidence: 0.92 };
      return { key: 'FOUR_UP', confidence: 0.89 };
    }
  }

  if (f.indexUp && f.middleUp && f.curled.ring && f.curled.pinky) {
    if (f.indexMiddleGap < 0.24) return { key: 'U_CLOSE', confidence: 0.89 };
    return { key: 'VICTORY_V', confidence: 0.89 };
  }
  if (f.curled.index && f.curled.middle && f.curled.ring && f.curled.pinky && f.thumbUp) {
    return { key: 'THUMB_UP', confidence: 0.9 };
  }

  if (extCount === 0 && !f.thumbUp && detectCircularMotion()) {
    latchedDynamic = { key: 'SORRY', ts: nowTs };
    return { key: 'SORRY', confidence: 0.9, isDynamic: true };
  }
  if (extCount === 0 && !f.thumbUp && nowTs - latchedDynamic.ts < 1550 && latchedDynamic.key === 'SORRY') {
    return { key: 'SORRY', confidence: 0.9, isDynamic: true };
  }

  if (f.curled.index && f.curled.middle && f.curled.ring && f.curled.pinky && !f.thumbUp) {
    if (!f.thumbAcross && dist2D(landmarks[4], landmarks[6]) > f.palmSize * 0.28) {
      return { key: 'A_FIST', confidence: 0.88 };
    }
    return { key: 'CLOSED_FIST', confidence: 0.88 };
  }

  const avgTipDist = (dist2D(landmarks[8], landmarks[4]) + dist2D(landmarks[12], landmarks[4])) / (2 * f.palmSize);
  const thumbIndexGap = dist2D(landmarks[8], landmarks[4]) / f.palmSize;
  const ringPinchGap = dist2D(landmarks[16], landmarks[4]) / f.palmSize;
  const arcReach = dist2D(landmarks[8], landmarks[0]) / f.palmSize;
  if (
    extCount === 0 &&
    arcReach > 0.72 &&
    (avgTipDist <= 0.42 || thumbIndexGap <= 0.36) &&
    (f.curled.ring || f.curled.pinky || ringPinchGap < 0.48)
  ) {
    return { key: 'O_CIRCLE', confidence: 0.87 };
  }
  if (
    extCount === 0 &&
    avgTipDist > 0.36 &&
    avgTipDist < 1.02 &&
    thumbIndexGap > 0.35 &&
    dist2D(landmarks[4], landmarks[17]) > f.palmSize * 0.45 &&
    f.cArcCount >= 3
  ) {
    return { key: 'C_SHAPE', confidence: 0.85 };
  }

  if (mediaPipeGesture && mediaPipeGesture.score >= 0.85 && f.halfCount <= 1) {
    const map = {
      Open_Palm: f.indexUp && f.middleUp && f.ringUp ? 'OPEN_PALM' : null,
      Closed_Fist: f.curled.index && f.curled.middle && f.curled.ring ? 'CLOSED_FIST' : null,
      Thumb_Up: f.thumbUp && f.curled.index && f.curled.middle ? 'THUMB_UP' : null,
      Pointing_Up: f.indexUp && f.curled.middle && f.curled.ring ? 'POINT_UP' : null,
      Victory: f.indexUp && f.middleUp && f.curled.ring ? 'VICTORY_V' : null,
      ILoveYou: f.thumbOut && f.indexUp && f.pinkyUp ? 'I_LOVE_YOU' : null
    };
    const mapped = map[mediaPipeGesture.categoryName];
    if (mapped) {
      return { key: mapped, confidence: mediaPipeGesture.score };
    }
  }
  return { key: 'UNKNOWN', confidence: 0.35 };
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

  if ((h1.key === 'THANK_YOU' || h2.key === 'THANK_YOU') && (isFlatOrOpenHand(h1) || isFlatOrOpenHand(h2))) {
    return { key: 'THANK_YOU', confidence: Math.max(avgConf, 0.92), isDynamic: true, spatial };
  }
  if (isFlatOrOpenHand(h1) && isFlatOrOpenHand(h2) && normalizedPalmGap < C.namasteMaxPalmGap && fingerTipGap < C.namasteMaxTipGap) {
    return { key: 'TWO_HAND_NAMASTE', confidence: Math.max(avgConf, 0.93), spatial };
  }
  if (isFlatOrOpenHand(h1) && isFlatOrOpenHand(h2) && normalizedPalmGap >= C.schoolMinPalmGap && normalizedPalmGap < C.schoolMaxPalmGap) {
    return { key: 'TWO_HAND_SCHOOL', confidence: Math.max(avgConf, 0.9), spatial };
  }
  if (
    ['C_SHAPE', 'O_CIRCLE', 'OK_PINCH'].includes(h1.key) &&
    ['C_SHAPE', 'O_CIRCLE', 'OK_PINCH'].includes(h2.key) &&
    normalizedPalmGap >= C.familyMinPalmGap &&
    normalizedPalmGap <= C.familyMaxPalmGap
  ) {
    return { key: 'TWO_HAND_FAMILY', confidence: Math.max(avgConf, 0.89), spatial };
  }
  if (keys.has('THUMB_UP') && (keys.has('OPEN_PALM') || keys.has('FOUR_UP'))) {
    return { key: 'TWO_HAND_HELP', confidence: Math.max(avgConf, 0.91), spatial };
  }
  if (['POINT_UP', 'X_HOOK', 'G_POINT'].includes(h1.key) && ['POINT_UP', 'X_HOOK', 'G_POINT'].includes(h2.key)) {
    return { key: 'TWO_HAND_POINT', confidence: Math.max(avgConf, 0.9), spatial };
  }
  if (isFlatOrOpenHand(h1) && isFlatOrOpenHand(h2)) {
    return { key: 'TWO_HAND_OPEN', confidence: Math.max(avgConf, 0.9), spatial };
  }
  if ((h1.key === 'CLOSED_FIST' || h1.key === 'A_FIST') && (h2.key === 'CLOSED_FIST' || h2.key === 'A_FIST')) {
    return { key: 'TWO_HAND_FIST', confidence: Math.max(avgConf, 0.88), spatial };
  }

  return { key: 'UNKNOWN', confidence: 0.4, spatial };
}

export function matchesTargetGesture(cls, targetSign) {
  if (!targetSign || !cls || cls.key === 'NONE' || cls.key === 'UNKNOWN') return false;
  const targetWord = String(targetSign.word || '').toUpperCase().trim();
  const targetShort = String(targetSign.shortLabel || '').toUpperCase().trim();
  const targetId = String(targetSign.id || '').toUpperCase().trim();
  const targetKey = String(targetSign.classifierKey || '').trim();
  const clsLabel = String(cls.displayLabel || '').toUpperCase().trim();

  if (targetKey.startsWith('TWO_HAND_') && typeof cls.handCount === 'number' && cls.handCount < 2) {
    return false;
  }

  return (
    clsLabel === targetWord ||
    (targetShort && clsLabel === targetShort) ||
    (targetId && clsLabel === targetId) ||
    (targetKey && (cls.key === targetKey || clsLabel === targetKey)) ||
    (Array.isArray(targetSign.aliases) && targetSign.aliases.includes(cls.key)) ||
    (targetSign.id === 'w_hello' && cls.key === 'OPEN_PALM')
  );
}

export function getCoachingFeedback(cls, targetSign) {
  if (!cls || cls.handCount === 0) return 'Place your hand clearly inside the camera frame.';
  if (!targetSign) return `Detected: ${cls.displayLabel}`;

  if (matchesTargetGesture(cls, targetSign)) {
    return `Great! Holding "${targetSign.word}" — keep steady!`;
  }
  const targetKey = targetSign.classifierKey || '';
  if (targetKey.startsWith('TWO_HAND_') && cls.handCount < 2) {
    return `Use BOTH hands for "${targetSign.word}".`;
  }
  if (cls.key === 'UNKNOWN') {
    return `Adjust your fingers slightly to match "${targetSign.word}".`;
  }
  return `Detected "${cls.displayLabel}". Hold "${targetSign.word}" steady in frame.`;
}

function applyTemporalSmoothing(result) {
  if (result?.isDynamic) {
    recentPredictions.push({
      key: result.key,
      displayLabel: result.displayLabel,
      confidence: result.confidence,
      source: result.source
    });
    if (recentPredictions.length > tuning.smoothingWindow) recentPredictions.shift();
    return result;
  }
  recentPredictions.push({
    key: result.key,
    displayLabel: result.displayLabel,
    confidence: result.confidence,
    source: result.source
  });
  if (recentPredictions.length > tuning.smoothingWindow) recentPredictions.shift();
  if (recentPredictions.length < 2) return result;

  const counts = {};
  for (const item of recentPredictions) {
    counts[item.key] = (counts[item.key] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!top || top[0] === result.key) return result;

  // Only override instantaneous frame if majority of recent frames agree strongly
  if (top[1] >= Math.ceil(recentPredictions.length * 0.65)) {
    const match = [...recentPredictions].reverse().find((p) => p.key === top[0]);
    if (match) {
      return {
        ...result,
        key: match.key,
        displayLabel: match.displayLabel,
        confidence: Math.max(result.confidence, match.confidence)
      };
    }
  }
  return result;
}

let tfModel = null;
let tfLabels = [];
let tfModelLoadPromise = null;

export async function loadNeuralClassifier(
  modelUrl = './models/tfjs_model/model.json',
  labelsUrl = './models/labels.json'
) {
  if (tfModel && tfLabels.length) return true;
  if (tfModelLoadPromise) return tfModelLoadPromise;
  tfModelLoadPromise = (async () => {
    try {
      if (typeof window === 'undefined') return false;
      // Wait cleanly if deferred tf.min.js is still initializing
      for (let i = 0; i < 30 && !window.tf?.loadLayersModel; i++) {
        await new Promise((r) => setTimeout(r, 100));
      }
      if (!window.tf?.loadLayersModel) {
        try {
          const tfMod = await import('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/+esm');
          if (tfMod?.loadLayersModel) window.tf = tfMod;
        } catch {}
      }
      if (!window.tf?.loadLayersModel) {
        tfModelLoadPromise = null;
        return false;
      }
      // Run tiny 0.18MB 128-dim MLP on CPU backend (<0.5ms/frame) to prevent WebGL shader compilation freeze & Three.js GPU contention
      try {
        if (typeof window.tf.setBackend === 'function') {
          await window.tf.setBackend('cpu');
          await window.tf.ready();
        }
      } catch {}
      const [model, labelsRes] = await Promise.all([
        window.tf.loadLayersModel(modelUrl),
        fetch(labelsUrl, { cache: 'default' })
      ]);
      if (!labelsRes.ok) {
        tfModelLoadPromise = null;
        return false;
      }
      const parsed = await labelsRes.json();
      if (!Array.isArray(parsed) || !parsed.length) {
        tfModelLoadPromise = null;
        return false;
      }
      tfModel = model;
      tfLabels = parsed;
      // Pre-warm TF.js shaders upfront so first webcam frame has zero stutter
      try {
        window.tf.tidy(() => {
          const warmup = tfModel.predict(window.tf.zeros([1, 128]));
          warmup.dataSync();
        });
      } catch {}
      return true;
    } catch (err) {
      console.warn('TF.js classifier load deferred/failed:', err);
      tfModelLoadPromise = null;
      return false;
    }
  })();
  return tfModelLoadPromise;
}

export function isNeuralClassifierReady() {
  return Boolean(tfModel && tfLabels.length);
}

export function getNeuralModelInfo() {
  return {
    ready: isNeuralClassifierReady(),
    classCount: tfLabels.length
  };
}

function classifyWithTFJS(hands) {
  if (!tfModel || !tfLabels.length || typeof window === 'undefined' || !window.tf) return null;
  if (!Array.isArray(hands) || !hands.length) return null;

  const query = extractFeatureVector(hands);
  const mirroredQuery =
    hands.length === 1
      ? mirrorSingleHandVec(query)
      : extractFeatureVector(hands.map((lm) => lm.map((p) => ({ ...p, x: 1 - (p.x || 0) }))));

  try {
    const [p1, p2] = window.tf.tidy(() => {
      const batch = window.tf.tensor2d([query, mirroredQuery], [2, 128]);
      const out = tfModel.predict(batch);
      const flat = Array.from(out.dataSync());
      const n = tfLabels.length;
      return [flat.slice(0, n), flat.slice(n, n * 2)];
    });

    const probs = p1.map((v, i) => Math.max(v, p2[i] || 0));
    let bestIdx = 0;
    let bestProb = -1;
    let noneProb = 0;

    for (let i = 0; i < tfLabels.length; i++) {
      const meta = tfLabels[i];
      const lbl = String(meta?.label || '').toLowerCase();
      const prob = probs[i] || 0;
      if (lbl === 'none') {
        noneProb = prob;
        continue;
      }
      // Enforce hand-count consistency on 2H signs
      if (meta?.handCount === 2 && hands.length < 2) continue;
      if (prob > bestProb) {
        bestProb = prob;
        bestIdx = i;
      }
    }

    if (noneProb >= 0.72 && noneProb >= bestProb) {
      return { matched: false, isNone: true, confidence: Number(noneProb.toFixed(2)), source: 'tfjs-none' };
    }

    const bestMeta = tfLabels[bestIdx];
    if (!bestMeta || bestProb < 0.74) {
      return { matched: false, isNone: false, confidence: Number(Math.max(0, bestProb).toFixed(2)), source: 'tfjs-low' };
    }

    return {
      matched: true,
      isNone: false,
      key: String(bestMeta.key || bestMeta.label).toUpperCase().trim(),
      displayLabel: String(bestMeta.label || '').toUpperCase().trim(),
      confidence: Number(bestProb.toFixed(2)),
      source: 'tfjs-mlp'
    };
  } catch {
    return null;
  }
}

export function classifyLandmarks(landmarksOrHands, mediaPipeGesture = null, targetSign = null) {
  // Always sanitize without dropping genuine second hands so dual-hand tracking works on every sign
  const rawHands = sanitizeDetectedHands(landmarksOrHands, { preferSingleHand: false });
  if (!rawHands.length) {
    resetClassifierSmoothing();
    return {
      key: 'NONE',
      displayLabel: ISL_DISPLAY_NAMES.NONE,
      confidence: 0,
      handCount: 0,
      hands: [],
      smoothedHands: [],
      nearestDist: null,
      topCandidates: [],
      source: 'none',
      coachTip: 'Show your hand in frame.'
    };
  }
  const hands = smoothDetectedHands(rawHands);

  // Run heuristic + motion classifier on all visible hands
  const handResults = hands.map((lm, idx) => ({
    index: idx,
    ...classifySingleHand(lm, idx === 0 ? mediaPipeGesture : null)
  }));

  const twoHandHeuristic =
    handResults.length >= 2
      ? { ...classifyTwoHands(hands[0], hands[1], handResults[0], handResults[1]), handCount: 2, hands: handResults, source: 'heuristic-2h' }
      : null;

  const targetIsTwoHand = Boolean(
    targetSign && String(targetSign.classifierKey || '').startsWith('TWO_HAND_')
  );

  // For single-hand targets when 2 hands are visible, also check if either individual hand matches target
  let heuristicResult =
    handResults.length === 1
      ? { ...handResults[0], handCount: 1, hands: handResults, source: 'heuristic' }
      : twoHandHeuristic;

  if (!targetIsTwoHand && handResults.length >= 2 && targetSign) {
    const singleMatch = handResults.find((hr) => matchesTargetGesture(hr, targetSign));
    if (singleMatch) {
      heuristicResult = { ...singleMatch, handCount: 2, hands: handResults, source: 'heuristic-dual' };
    }
  }

  // Run TensorFlow.js MLP neural classifier alongside 128-dim k-NN
  const tfPred = classifyWithTFJS(hands);

  let knn = classifyWithTrainedKNN(hands);
  if (!targetIsTwoHand && hands.length >= 2 && targetSign && (!knn || !knn.matched || !matchesTargetGesture(knn, targetSign))) {
    const knn1 = classifyWithTrainedKNN([hands[0]]);
    if (knn1 && knn1.matched && matchesTargetGesture(knn1, targetSign)) {
      knn = knn1;
    }
  }

  const targetWord = String(targetSign?.word || '').toUpperCase().trim();
  const targetId = String(targetSign?.id || '').toUpperCase().trim();

  let chosen = heuristicResult;

  if (knn && knn.matched) {
    const knnMatchesTargetExact =
      targetSign &&
      (knn.displayLabel === targetWord || knn.key === targetId || knn.key === targetWord);

    const isDynamicMotionHit =
      heuristicResult.isDynamic &&
      ['THANK_YOU', 'PLEASE', 'SORRY'].includes(heuristicResult.key) &&
      !knnMatchesTargetExact;

    const isDistinctTwoHandHeuristic =
      hands.length === 2 &&
      ['TWO_HAND_NAMASTE', 'TWO_HAND_SCHOOL', 'TWO_HAND_HELP', 'TWO_HAND_POINT', 'TWO_HAND_OPEN', 'TWO_HAND_FIST'].includes(heuristicResult.key) &&
      !knnMatchesTargetExact &&
      knn.key !== heuristicResult.key &&
      knn.nearestDist > 1.45;

    const singleHandTargetMatchWins =
      !targetIsTwoHand &&
      targetSign &&
      matchesTargetGesture(heuristicResult, targetSign) &&
      !matchesTargetGesture(knn, targetSign);

    if (knnMatchesTargetExact || (!isDynamicMotionHit && !isDistinctTwoHandHeuristic && !singleHandTargetMatchWins)) {
      chosen = {
        ...knn,
        handCount: hands.length,
        hands: handResults,
        heuristicKey: heuristicResult.key
      };
    }
  } else if (knn) {
    chosen.nearestDist = knn.nearestDist;
    chosen.topCandidates = knn.topCandidates || [];
  }

  // Neural MLP fusion: promotes confident neural matches on resting/angled frames and suppresses 'none' false positives
  if (tfPred?.isNone && heuristicResult.key === 'UNKNOWN' && (!knn?.matched || (knn.nearestDist ?? 99) > 1.05)) {
    chosen = {
      key: 'UNKNOWN',
      displayLabel: ISL_DISPLAY_NAMES.UNKNOWN,
      confidence: 0.3,
      handCount: hands.length,
      hands: handResults,
      source: 'tfjs-none'
    };
  } else if (tfPred?.matched && !chosen.isDynamic) {
    const tfMatchesTarget = targetSign && matchesTargetGesture({ ...tfPred, handCount: hands.length }, targetSign);
    if (
      chosen.key === 'UNKNOWN' ||
      (tfMatchesTarget && !matchesTargetGesture(chosen, targetSign) && tfPred.confidence >= 0.8) ||
      (tfPred.confidence >= 0.88 && (!knn?.matched || (knn.nearestDist ?? 99) > 1.2))
    ) {
      chosen = {
        ...tfPred,
        handCount: hands.length,
        hands: handResults,
        heuristicKey: heuristicResult.key,
        nearestDist: knn?.nearestDist ?? null,
        topCandidates: knn?.topCandidates || []
      };
    } else if (tfPred.key === chosen.key) {
      chosen.confidence = Number(Math.max(chosen.confidence || 0, Math.min(0.99, (chosen.confidence + tfPred.confidence) / 2 + 0.04)).toFixed(2));
    }
  }

  // Format human-friendly display label
  if (matchesTargetGesture(chosen, targetSign)) {
    chosen.displayLabel = targetWord || ISL_DISPLAY_NAMES[chosen.key] || chosen.displayLabel;
  } else {
    chosen.displayLabel =
      ISL_DISPLAY_NAMES[chosen.key] ||
      ISL_DISPLAY_NAMES[chosen.displayLabel] ||
      String(chosen.displayLabel || chosen.key || 'SIGN').replace(/^TWO_HAND_/, '').replace(/_/g, ' ');
  }

  chosen = applyTemporalSmoothing(chosen);
  chosen.smoothedHands = hands;
  chosen.coachTip = getCoachingFeedback(chosen, targetSign);
  return chosen;
}

export function drawHandSkeleton(ctx, landmarksOrHands, width, height, options = {}) {
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  const hands = sanitizeDetectedHands(landmarksOrHands, options);
  if (!hands.length) return;

  const isMatched = Boolean(options.matched);
  const scaleFactor = Math.max(0.85, Math.min(1.5, width / 640));

  const palette = isMatched
    ? [
        { stroke: '#34D399', glow: '#059669', dot: '#FFFFFF' },
        { stroke: '#A7F3D0', glow: '#10B981', dot: '#FFFFFF' }
      ]
    : [
        { stroke: '#F472B6', glow: '#A12568', dot: '#FFFFFF' },
        { stroke: '#C084FC', glow: '#3B185F', dot: '#FAF7FC' }
      ];

  hands.forEach((landmarks, hIdx) => {
    const style = palette[hIdx % palette.length];
    ctx.save();
    ctx.lineWidth = 3 * scaleFactor;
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
      ctx.arc(pt.x * width, pt.y * height, (idx === 0 ? 6.2 : 4.2) * scaleFactor, 0, 2 * Math.PI);
      ctx.fillStyle = idx % 4 === 0 ? style.dot : style.stroke;
      ctx.fill();
    });
    ctx.restore();
  });
}
