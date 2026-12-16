// js/mocap-engine.js — Human Motion Capture Recorder & Keyframe Clip Player (Pose + 2 Hands + Face)
const MOCAP_STORAGE_KEY = 'sanket_shala_mocap_clips_v1';

let mocapClips = {};
try {
  const saved = localStorage.getItem(MOCAP_STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === 'object') mocapClips = parsed;
  }
} catch {
  mocapClips = {};
}

function persistMocapClips() {
  try {
    localStorage.setItem(MOCAP_STORAGE_KEY, JSON.stringify(mocapClips));
  } catch {}
}

function normalizeKey(idOrWord = '') {
  return String(idOrWord || '')
    .trim()
    .toUpperCase()
    .replace(/\s*\([^)]*\)/g, '');
}

function dist3(a, b) {
  if (!a || !b) return 0;
  return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0), (a.z || 0) - (b.z || 0));
}

function normVec3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpVec3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function computeFingerCurl(lm, mcp, pip, tip) {
  const wrist = lm[0];
  if (!wrist || !lm[mcp] || !lm[pip] || !lm[tip]) return 0.2;
  const v1 = [lm[pip].x - lm[mcp].x, lm[pip].y - lm[mcp].y, (lm[pip].z || 0) - (lm[mcp].z || 0)];
  const v2 = [lm[tip].x - lm[pip].x, lm[tip].y - lm[pip].y, (lm[tip].z || 0) - (lm[pip].z || 0)];
  const m1 = Math.hypot(...v1) || 1;
  const m2 = Math.hypot(...v2) || 1;
  const cosAngle = (v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]) / (m1 * m2);
  // cos=1 -> straight (curl=0), cos=-0.4 -> curled (curl=1)
  return Math.max(0, Math.min(1, (0.92 - cosAngle) / 1.25));
}

function extractHandMocap(lm, isRightAvatarHand, shoulderMid, shoulderSpan) {
  if (!Array.isArray(lm) || lm.length < 21) return null;
  const wrist = lm[0];

  // Camera selfie image is mirrored horizontally:
  // User's anatomical RIGHT hand appears on screen LEFT (smaller x) in unmirrored video -> avatar +X
  // Screen X -> character X = (shoulderMid.x - lm.x)
  // Screen Y -> character Y = (shoulderMid.y - lm.y)
  // Depth Z  -> character Z = (lm.z - shoulderMid.z) (negative = closer to camera = forward!)
  const scale = Math.max(0.18, shoulderSpan) * 1.15;
  const relWrist = [
    Math.max(-0.42, Math.min(0.42, ((shoulderMid.x - wrist.x) / scale) * 0.34)),
    Math.max(-0.5, Math.min(0.35, ((shoulderMid.y - wrist.y) / scale) * 0.34 + 0.02)),
    Math.max(-0.42, Math.min(0.08, ((wrist.z || 0) * 0.5) - 0.24))
  ];

  // Finger pointing vector: wrist (0) -> middle MCP (9)
  const dirRaw = [
    -(lm[9].x - wrist.x),
    -(lm[9].y - wrist.y),
    (lm[9].z || 0) - (wrist.z || 0)
  ];
  const fingerDir = normVec3(dirRaw);

  // Palm normal via index MCP (5) & pinky MCP (17)
  const vIdx = [-(lm[5].x - wrist.x), -(lm[5].y - wrist.y), (lm[5].z || 0) - (wrist.z || 0)];
  const vPnk = [-(lm[17].x - wrist.x), -(lm[17].y - wrist.y), (lm[17].z || 0) - (wrist.z || 0)];
  const rawNormal = isRightAvatarHand ? cross3(vIdx, vPnk) : cross3(vPnk, vIdx);
  const palmNormal = normVec3(rawNormal);

  const palmSize = Math.max(dist3(wrist, lm[9]), 0.04);
  const thumbCurl = Math.max(0, Math.min(1, 1.15 - dist3(lm[4], lm[17]) / (palmSize * 1.1)));
  const curls = [
    Number(thumbCurl.toFixed(3)),
    Number(computeFingerCurl(lm, 5, 6, 8).toFixed(3)),
    Number(computeFingerCurl(lm, 9, 10, 12).toFixed(3)),
    Number(computeFingerCurl(lm, 13, 14, 16).toFixed(3)),
    Number(computeFingerCurl(lm, 17, 18, 20).toFixed(3))
  ];

  return {
    wrist: relWrist.map((v) => Number(v.toFixed(4))),
    fingerDir: fingerDir.map((v) => Number(v.toFixed(4))),
    palmNormal: palmNormal.map((v) => Number(v.toFixed(4))),
    curls
  };
}

/**
 * Converts a frame of MediaPipe Pose + Hands + Face blendshapes into an avatar-agnostic mocap keyframe.
 */
export function extractMocapFrame({
  t = 0,
  poseLandmarks = null,
  handLandmarks = [],
  handedness = [],
  faceBlendshapes = null
} = {}) {
  // Default torso anchor if poseLandmarks isn't available
  let shoulderMid = { x: 0.5, y: 0.55, z: 0 };
  let shoulderSpan = 0.28;
  let spine = [0.02, 0, 0];
  let head = [0, 0, 0];

  if (Array.isArray(poseLandmarks) && poseLandmarks.length >= 25) {
    const lSh = poseLandmarks[11];
    const rSh = poseLandmarks[12];
    const nose = poseLandmarks[0];
    const lEar = poseLandmarks[7];
    const rEar = poseLandmarks[8];

    if (lSh && rSh) {
      shoulderMid = {
        x: (lSh.x + rSh.x) * 0.5,
        y: (lSh.y + rSh.y) * 0.5,
        z: ((lSh.z || 0) + (rSh.z || 0)) * 0.5
      };
      shoulderSpan = Math.max(0.14, Math.hypot(lSh.x - rSh.x, lSh.y - rSh.y));
      const tiltRoll = Math.atan2(lSh.y - rSh.y, lSh.x - rSh.x);
      const yaw = Math.max(-0.25, Math.min(0.25, ((lSh.z || 0) - (rSh.z || 0)) * 1.2));
      spine = [
        0.02,
        Number(yaw.toFixed(4)),
        Number(Math.max(-0.18, Math.min(0.18, tiltRoll * 0.35)).toFixed(4))
      ];
    }

    if (nose && lEar && rEar) {
      const earMidY = (lEar.y + rEar.y) * 0.5;
      const earMidX = (lEar.x + rEar.x) * 0.5;
      const pitch = Math.max(-0.3, Math.min(0.35, (nose.y - earMidY) * 2.1));
      const yaw = Math.max(-0.35, Math.min(0.35, (earMidX - nose.x) * 2.2));
      const roll = Math.max(-0.25, Math.min(0.25, Math.atan2(lEar.y - rEar.y, lEar.x - rEar.x) * 0.6));
      head = [Number(pitch.toFixed(4)), Number(yaw.toFixed(4)), Number(roll.toFixed(4))];
    }
  }

  let rHandData = null;
  let lHandData = null;
  const hands = Array.isArray(handLandmarks) ? handLandmarks : [];

  hands.forEach((lm, i) => {
    if (!Array.isArray(lm) || lm.length < 21) return;
    const cat = String(handedness?.[i]?.[0]?.categoryName || '').toLowerCase();
    // In front selfie camera, MediaPipe's 'Left' corresponds to user's right hand on screen left
    const isRightAvatar = cat ? cat === 'left' || lm[0].x < shoulderMid.x : lm[0].x <= shoulderMid.x;
    if (isRightAvatar && !rHandData) {
      rHandData = extractHandMocap(lm, true, shoulderMid, shoulderSpan);
    } else if (!lHandData) {
      lHandData = extractHandMocap(lm, false, shoulderMid, shoulderSpan);
    }
  });

  // Extract facial blendshape weights if FaceLandmarker was active
  const face = { blinkL: 0, blinkR: 0, jawOpen: 0, smile: 0.12, browUp: 0 };
  if (Array.isArray(faceBlendshapes) && faceBlendshapes.length) {
    const map = {};
    faceBlendshapes.forEach((c) => {
      if (c?.categoryName) map[c.categoryName] = c.score || 0;
    });
    face.blinkL = Number((map.eyeBlinkLeft || 0).toFixed(3));
    face.blinkR = Number((map.eyeBlinkRight || 0).toFixed(3));
    face.jawOpen = Number((map.jawOpen || 0).toFixed(3));
    face.smile = Number((((map.mouthSmileLeft || 0) + (map.mouthSmileRight || 0)) * 0.5).toFixed(3));
    face.browUp = Number((map.browInnerUp || 0).toFixed(3));
  }

  return {
    t: Number(t.toFixed(3)),
    spine,
    head,
    rWrist: rHandData?.wrist || [0.21, -0.45, -0.07],
    rFingerDir: rHandData?.fingerDir || [-0.05, -0.96, -0.25],
    rPalmNormal: rHandData?.palmNormal || [-1, 0, 0],
    rCurls: rHandData?.curls || [0.3, 0.35, 0.35, 0.35, 0.35],
    lActive: Boolean(lHandData),
    lWrist: lHandData?.wrist || [-0.21, -0.45, -0.07],
    lFingerDir: lHandData?.fingerDir || [0.05, -0.96, -0.25],
    lPalmNormal: lHandData?.palmNormal || [1, 0, 0],
    lCurls: lHandData?.curls || [0.3, 0.35, 0.35, 0.35, 0.35],
    face
  };
}

export function saveMocapClip(signId, signWord, frames = []) {
  const valid = (Array.isArray(frames) ? frames : []).filter((f) => f && typeof f.t === 'number');
  if (valid.length < 3) return { ok: false, reason: 'Need at least 3 captured frames.' };

  const t0 = valid[0].t;
  const normalized = valid.map((f) => ({ ...f, t: Number((f.t - t0).toFixed(3)) }));
  const duration = Math.max(0.5, normalized[normalized.length - 1].t);

  const clip = {
    id: String(signId || '').trim(),
    word: normalizeKey(signWord || signId),
    duration: Number(duration.toFixed(3)),
    frames: normalized,
    recordedAt: new Date().toISOString()
  };

  if (clip.id) mocapClips[clip.id.toUpperCase()] = clip;
  if (clip.word) mocapClips[clip.word] = clip;
  persistMocapClips();
  return { ok: true, duration: clip.duration, frameCount: normalized.length };
}

export function getMocapClip(signIdOrWord) {
  const key = normalizeKey(signIdOrWord);
  if (!key) return null;
  return mocapClips[key] || null;
}

export function deleteMocapClip(signId, signWord = '') {
  const k1 = normalizeKey(signId);
  const k2 = normalizeKey(signWord);
  let deleted = false;
  if (k1 && mocapClips[k1]) { delete mocapClips[k1]; deleted = true; }
  if (k2 && mocapClips[k2]) { delete mocapClips[k2]; deleted = true; }
  if (deleted) persistMocapClips();
  return deleted;
}

export function getMocapStats() {
  const unique = new Map();
  for (const clip of Object.values(mocapClips)) {
    if (clip && clip.word && !unique.has(clip.word)) {
      unique.set(clip.word, {
        id: clip.id,
        word: clip.word,
        duration: clip.duration,
        frames: clip.frames?.length || 0
      });
    }
  }
  return {
    count: unique.size,
    clips: Array.from(unique.values())
  };
}

export function exportMocapPackJSON() {
  const unique = [];
  const seen = new Set();
  for (const clip of Object.values(mocapClips)) {
    if (clip && !seen.has(clip.word)) {
      seen.add(clip.word);
      unique.push(clip);
    }
  }
  return JSON.stringify({ version: 1, clips: unique }, null, 2);
}

export function importMocapPackJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.clips) ? parsed.clips : [];
  let added = 0;
  for (const clip of list) {
    if (clip && Array.isArray(clip.frames) && clip.frames.length >= 2) {
      const kId = normalizeKey(clip.id);
      const kWord = normalizeKey(clip.word || clip.id);
      if (kId) mocapClips[kId] = clip;
      if (kWord) mocapClips[kWord] = clip;
      added += 1;
    }
  }
  persistMocapClips();
  return added;
}

export async function seedMocapPackFromUrl(url = './assets/mocap-pack.json') {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return 0;
    return importMocapPackJSON(await res.text());
  } catch {
    return 0;
  }
}

export function sampleMocapClip(signIdOrWord, cycleT = 0) {
  const clip = getMocapClip(signIdOrWord);
  if (!clip || !Array.isArray(clip.frames) || clip.frames.length < 2) return null;

  const frames = clip.frames;
  const dur = Math.max(0.4, clip.duration || frames[frames.length - 1].t || 1);
  const targetT = Math.max(0, Math.min(1, cycleT)) * dur;

  let i0 = 0;
  for (let i = 0; i < frames.length - 1; i++) {
    if (frames[i + 1].t >= targetT) {
      i0 = i;
      break;
    }
    i0 = i;
  }
  const f0 = frames[i0];
  const f1 = frames[Math.min(frames.length - 1, i0 + 1)];
  const span = Math.max(1e-4, f1.t - f0.t);
  const alpha = Math.max(0, Math.min(1, (targetT - f0.t) / span));

  const curls0 = f0.rCurls || [0.3, 0.3, 0.3, 0.3, 0.3];
  const curls1 = f1.rCurls || curls0;
  const lCurls0 = f0.lCurls || [0.3, 0.3, 0.3, 0.3, 0.3];
  const lCurls1 = f1.lCurls || lCurls0;

  return {
    isMocap: true,
    spine: lerpVec3(f0.spine || [0.02, 0, 0], f1.spine || [0.02, 0, 0], alpha),
    head: lerpVec3(f0.head || [0, 0, 0], f1.head || [0, 0, 0], alpha),
    rWrist: lerpVec3(f0.rWrist, f1.rWrist, alpha),
    rFingerDir: normVec3(lerpVec3(f0.rFingerDir, f1.rFingerDir, alpha)),
    rPalmNormal: normVec3(lerpVec3(f0.rPalmNormal, f1.rPalmNormal, alpha)),
    rCurls: curls0.map((v, idx) => lerp(v, curls1[idx] ?? v, alpha)),
    lActive: Boolean(f0.lActive || f1.lActive),
    lWrist: lerpVec3(f0.lWrist, f1.lWrist, alpha),
    lFingerDir: normVec3(lerpVec3(f0.lFingerDir, f1.lFingerDir, alpha)),
    lPalmNormal: normVec3(lerpVec3(f0.lPalmNormal, f1.lPalmNormal, alpha)),
    lCurls: lCurls0.map((v, idx) => lerp(v, lCurls1[idx] ?? v, alpha)),
    face: {
      blinkL: lerp(f0.face?.blinkL || 0, f1.face?.blinkL || 0, alpha),
      blinkR: lerp(f0.face?.blinkR || 0, f1.face?.blinkR || 0, alpha),
      jawOpen: lerp(f0.face?.jawOpen || 0, f1.face?.jawOpen || 0, alpha),
      smile: lerp(f0.face?.smile || 0.12, f1.face?.smile || 0.12, alpha),
      browUp: lerp(f0.face?.browUp || 0, f1.face?.browUp || 0, alpha)
    }
  };
}
