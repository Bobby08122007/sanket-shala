// js/vrm-sign-animator.js — Analytical 2-Bone IK + Human Mocap Playback + Multi-Rig Support
import * as THREE from 'three';
import { sampleMocapClip } from './mocap-engine.js';

const FINGER_KEYS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _bx = new THREE.Vector3();
const _by = new THREE.Vector3();
const _bz = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _qParentWorld = new THREE.Quaternion();
const _qRootWorld = new THREE.Quaternion();
const _qDesiredRoot = new THREE.Quaternion();

function composeEulerZYX(x = 0, y = 0, z = 0) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'ZYX'));
}

function resolveSignId(label = '', pose = {}) {
  const raw = String(label || pose.label || pose.word || '')
    .toUpperCase()
    .trim();
  return raw
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/^ISL\s*[•\-:|]\s*/i, '')
    .replace(/^(?:LETTER|NUMBER|SIGN)\s+/i, '')
    .trim();
}

// Default finger handshape lookup when called by sign name without explicit poseConfig
const DEFAULT_POSE_BY_SIGN = {
  A: { thumb: 'out', index: 'down', middle: 'down', ring: 'down', pinky: 'down' },
  B: { thumb: 'across', index: 'up', middle: 'up', ring: 'up', pinky: 'up' },
  C: { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' },
  D: { thumb: 'pinch', index: 'up', middle: 'half', ring: 'half', pinky: 'half' },
  E: { thumb: 'across', index: 'half', middle: 'half', ring: 'half', pinky: 'half' },
  F: { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread' },
  G: { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'down' },
  H: { thumb: 'across', index: 'up', middle: 'up', ring: 'down', pinky: 'down' },
  I: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'up' },
  J: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'up' },
  K: { thumb: 'up', index: 'up', middle: 'spread', ring: 'down', pinky: 'down' },
  L: { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'down' },
  M: { thumb: 'across', index: 'half', middle: 'half', ring: 'half', pinky: 'down' },
  N: { thumb: 'across', index: 'half', middle: 'half', ring: 'down', pinky: 'down' },
  O: { thumb: 'pinch', index: 'half', middle: 'half', ring: 'half', pinky: 'half' },
  P: { thumb: 'up', index: 'up', middle: 'spread', ring: 'down', pinky: 'down' },
  Q: { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'down' },
  R: { thumb: 'across', index: 'up', middle: 'up', ring: 'down', pinky: 'down', crossed: true },
  S: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' },
  T: { thumb: 'up', index: 'half', middle: 'down', ring: 'down', pinky: 'down' },
  U: { thumb: 'across', index: 'up', middle: 'up', ring: 'down', pinky: 'down' },
  V: { thumb: 'across', index: 'spread', middle: 'spread', ring: 'down', pinky: 'down' },
  W: { thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'down' },
  X: { thumb: 'across', index: 'half', middle: 'down', ring: 'down', pinky: 'down' },
  Y: { thumb: 'out', index: 'down', middle: 'down', ring: 'down', pinky: 'up' },
  Z: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' },
  '0': { thumb: 'pinch', index: 'half', middle: 'half', ring: 'half', pinky: 'half' },
  '1': { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' },
  '2': { thumb: 'across', index: 'spread', middle: 'spread', ring: 'down', pinky: 'down' },
  '3': { thumb: 'out', index: 'up', middle: 'up', ring: 'down', pinky: 'down' },
  '4': { thumb: 'across', index: 'up', middle: 'up', ring: 'up', pinky: 'up' },
  '5': { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' },
  '6': { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'up' },
  '7': { thumb: 'pinch', index: 'half', middle: 'half', ring: 'down', pinky: 'down' },
  '8': { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'down' },
  '9': { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread' },
  '10': { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down' },
  HELLO: { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' },
  'THANK YOU': { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' },
  NAMASTE: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', twoHand: true },
  SORRY: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' },
  PLEASE: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' },
  YES: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' },
  NO: { thumb: 'pinch', index: 'half', middle: 'half', ring: 'down', pinky: 'down' },
  GOOD: { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down' },
  'I LOVE YOU': { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'up' },
  OK: { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread' },
  HELP: { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', twoHand: true },
  FAMILY: { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread', twoHand: true }
};

function getFingerTargetsFromCurls(curls = [0.2, 0.2, 0.2, 0.2, 0.2], isLeft = false) {
  const mirror = isLeft ? -1 : 1;
  const c = (idx) => Math.max(0, Math.min(1, Number(curls[idx] ?? 0.2)));
  const tc = c(0);
  const seg = (val) => [
    { x: 0, y: 0, z: -(0.04 + val * 1.25) * mirror },
    { x: 0, y: 0, z: -(0.04 + val * 1.35) * mirror },
    { x: 0, y: 0, z: -(0.03 + val * 1.0) * mirror }
  ];
  return {
    Thumb: [
      { x: 0, y: (-0.28 + tc * 0.8) * mirror, z: (-0.18 + tc * 0.68) * mirror },
      { x: 0, y: 0, z: (0.04 + tc * 0.68) * mirror },
      { x: 0, y: 0, z: (0.03 + tc * 0.48) * mirror }
    ],
    Index: seg(c(1)),
    Middle: seg(c(2)),
    Ring: seg(c(3)),
    Pinky: seg(c(4))
  };
}

function getFingerTargetSpec(pose = {}, isLeft = false) {
  const p = pose || {};
  const tState = p.thumb || 'out';
  const iState = p.index || 'up';
  const mState = p.middle || 'up';
  const rState = p.ring || 'up';
  const kState = p.pinky || 'up';
  const crossed = Boolean(p.crossed);

  const curlFor = (st, bias = 0) => {
    if (st === 'down') return [1.26 + bias, 1.38 + bias, 0.98 + bias * 0.6];
    if (st === 'half') return [0.46 + bias * 0.5, 0.64 + bias * 0.5, 0.48 + bias * 0.4];
    if (st === 'pinch') return [0.62 + bias * 0.25, 0.80 + bias * 0.25, 0.56 + bias * 0.2];
    return [0.04, 0.04, 0.02];
  };

  const spreadFor = (st, baseSpread) => {
    if (st === 'spread') return baseSpread * 1.35;
    if (st === 'up') return baseSpread * 0.22;
    return 0;
  };

  // opp = diagonal inward opposition across palm, y = radial abduction, z = flexion
  let thumb = { opp: 0.08, y: -0.22, z1: -0.10, z2: 0.08, z3: 0.05 };
  if (tState === 'up') {
    thumb = { opp: -0.05, y: -0.34, z1: -0.28, z2: 0.04, z3: 0.03 };
  } else if (tState === 'out') {
    thumb = { opp: 0.04, y: -0.34, z1: -0.14, z2: 0.07, z3: 0.05 };
  } else if (tState === 'across' || tState === 'in') {
    thumb = { opp: 0.66, y: 0.36, z1: 0.48, z2: 0.62, z3: 0.44 };
  } else if (tState === 'pinch') {
    thumb = { opp: 0.62, y: 0.22, z1: 0.38, z2: 0.42, z3: 0.30 };
  } else if (tState === 'down') {
    thumb = { opp: 0.54, y: 0.26, z1: 0.46, z2: 0.56, z3: 0.38 };
  }

  let indexSpread = spreadFor(iState, 0.16);
  let middleSpread = spreadFor(mState, 0.03);
  let indexCrossTilt = 0;
  let middleCrossTilt = 0;
  if (crossed) {
    indexSpread = -0.15;
    middleSpread = 0.15;
    indexCrossTilt = 0.14;
    middleCrossTilt = -0.10;
  }

  const mirror = isLeft ? -1 : 1;

  return {
    Thumb: [
      { x: thumb.opp, y: thumb.y * mirror, z: thumb.z1 * mirror },
      { x: thumb.opp * 0.25, y: 0, z: thumb.z2 * mirror },
      { x: 0, y: 0, z: thumb.z3 * mirror }
    ],
    Index: curlFor(iState, 0).map((c, idx) => ({
      x: idx === 0 ? indexCrossTilt * mirror : 0,
      y: idx === 0 ? indexSpread * mirror : 0,
      z: -c * mirror
    })),
    Middle: curlFor(mState, 0.03).map((c, idx) => ({
      x: idx === 0 ? middleCrossTilt * mirror : 0,
      y: idx === 0 ? middleSpread * mirror : 0,
      z: -c * mirror
    })),
    Ring: curlFor(rState, 0.06).map((c, idx) => ({
      x: 0,
      y: idx === 0 ? spreadFor(rState, -0.09) * mirror : 0,
      z: -c * mirror
    })),
    Pinky: curlFor(kState, 0.09).map((c, idx) => ({
      x: 0,
      y: idx === 0 ? spreadFor(kState, -0.18) * mirror : 0,
      z: -c * mirror
    }))
  };
}

/**
 * Full 105-sign choreography in character-local torso space:
 *  X: +Right / -Left (from character's perspective; +X is viewer's left)
 *  Y: +Up / -Down (0 = shoulder height, -0.16 = chest, +0.10 = chin, +0.24 = forehead)
 *  Z: -Forward (toward viewer!) / +Back
 */
function getSignChoreography(label, poseConfig = null, t = 0) {
  const key = resolveSignId(label, poseConfig || {});
  const pose = poseConfig || DEFAULT_POSE_BY_SIGN[key] || { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
  const motion = String(pose.motion || 'none').toLowerCase();

  const s1 = Math.sin(t * Math.PI * 2);
  const c1 = Math.cos(t * Math.PI * 2);
  const s2 = Math.sin(t * Math.PI * 4);
  const sweep01 = 0.5 - 0.5 * c1; // smooth 0 -> 1 -> 0

  // Default signing pose: right hand raised comfortably in front of upper-right chest facing viewer
  let rWrist = [0.16, -0.06, -0.28];
  let rFingerDir = [0, 1, 0];
  let rPalmNormal = [0, 0, -1];
  let rPose = pose;

  let lActive = false;
  let lWrist = [-0.22, -0.34, -0.06];
  let lFingerDir = [0, -1, 0];
  let lPalmNormal = [1, 0, 0];
  let lPose = { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' };

  let spinePitch = 0.02;
  let headPitch = 0;
  let headYaw = 0;
  let headRoll = 0;

  // ==================== STAGE 3: GREETINGS & POLITENESS ====================
  if (key === 'HELLO' || key === 'HI') {
    rWrist = [0.22 + s2 * 0.04, 0.14, -0.22];
    rFingerDir = [s2 * 0.25, 0.96, -0.12];
    rPalmNormal = [0, 0, -1];
    headYaw = s1 * 0.05;
  } else if (key === 'GOODBYE' || key === 'BYE') {
    const fold = 0.5 + 0.5 * s2;
    rWrist = [0.22, 0.04, -0.26];
    rFingerDir = [0, 0.95, -0.25 * fold];
    rPalmNormal = [0, 0, -1];
    rPose = fold > 0.65
      ? { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }
      : { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
  } else if (key.includes('NAMASTE') || key === 'GREET' || key === 'GREETINGS') {
    rWrist = [0.028, -0.14, -0.25];
    rFingerDir = [0, 0.94, -0.34];
    rPalmNormal = [-1, 0, 0];
    rPose = { thumb: 'up', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    lActive = true;
    lWrist = [-0.028, -0.14, -0.25];
    lFingerDir = [0, 0.94, -0.34];
    lPalmNormal = [1, 0, 0];
    lPose = { thumb: 'up', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    const bow = Math.max(0, s1) * 0.14;
    spinePitch = 0.04 + bow * 0.45;
    headPitch = 0.05 + bow;
  } else if (key === 'PLEASE') {
    rWrist = [0.04 + s1 * 0.045, -0.15 + c1 * 0.04, -0.275];
    rFingerDir = [-0.82, 0.48, -0.24];
    rPalmNormal = [-0.15, -0.1, 0.98]; // palm facing chest with safe clearance
  } else if (key === 'THANK YOU' || key === 'THANKS') {
    rWrist = [0.03 + sweep01 * 0.04, 0.08 - sweep01 * 0.14, -0.24 - sweep01 * 0.17];
    rFingerDir = [-0.25, 0.72, -0.64 * sweep01 + 0.25 * (1 - sweep01)];
    rPalmNormal = [0, -0.25, 0.95]; // palm facing chin then forward/up
    headPitch = 0.06 * sweep01;
  } else if (key === 'SORRY') {
    rWrist = [0.04 + s1 * 0.045, -0.15 + c1 * 0.04, -0.28];
    rFingerDir = [-0.78, 0.5, -0.32];
    rPalmNormal = [-0.2, -0.1, 0.97];
    rPose = { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' };
  } else if (key === 'EXCUSE ME') {
    lActive = true;
    lWrist = [-0.03, -0.18, -0.26];
    lFingerDir = [0.7, 0.1, -0.7];
    lPalmNormal = [0, 1, 0]; // left palm facing up
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    rWrist = [-0.01 + sweep01 * 0.05, -0.14, -0.25 - sweep01 * 0.07];
    rFingerDir = [-0.4, -0.2, -0.9];
    rPalmNormal = [0, -1, 0];
  } else if (key === 'YES') {
    rWrist = [0.16, -0.05 + s2 * 0.03, -0.27];
    rFingerDir = [0, 0.75 + s2 * 0.25, -0.65];
    rPalmNormal = [0, 0, -1];
    headPitch = s2 * 0.09;
  } else if (key === 'NO') {
    const pinchClose = s2 > 0;
    rWrist = [0.16, -0.04, -0.28];
    rFingerDir = [0, 0.92, -0.38];
    rPalmNormal = [0, 0, -1];
    rPose = pinchClose
      ? { thumb: 'pinch', index: 'pinch', middle: 'pinch', ring: 'down', pinky: 'down' }
      : { thumb: 'out', index: 'half', middle: 'half', ring: 'down', pinky: 'down' };
    headYaw = s1 * 0.12;
  } else if (key === 'I LOVE YOU' || key === 'LOVE') {
    rWrist = [0.18 + s1 * 0.03, -0.02, -0.28];
    rFingerDir = [s1 * 0.12, 0.98, 0];
    rPalmNormal = [0, 0, -1];
  } else if (key === 'GOOD') {
    rWrist = [0.14, -0.08 - sweep01 * 0.04, -0.25 - sweep01 * 0.1];
    rFingerDir = [-0.75, 0.35, -0.55];
    rPalmNormal = [-0.8, 0, 0.5];
  } else if (key === 'WELCOME') {
    rWrist = [0.18 - sweep01 * 0.12, -0.14, -0.32 + sweep01 * 0.12];
    rFingerDir = [-0.6, 0.2, -0.75];
    rPalmNormal = [0, 1, 0];
  } else if (key === 'GOOD MORNING') {
    // Phase 1: GOOD, Phase 2: rising sun palm
    if (t < 0.45) {
      rWrist = [0.14, -0.1, -0.27];
      rFingerDir = [-0.75, 0.35, -0.55];
      rPalmNormal = [-0.8, 0, 0.5];
      rPose = { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down' };
    } else {
      const lift = (t - 0.45) / 0.55;
      rWrist = [0.14, -0.12 + lift * 0.22, -0.26];
      rFingerDir = [0, 0.9, -0.4];
      rPalmNormal = [0, 0, -1];
      rPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    }
  } else if (key === 'GOOD AFTERNOON') {
    rWrist = [0.16, 0.0, -0.29];
    rFingerDir = [0, 0.65, -0.75];
    rPalmNormal = [0, -0.5, -0.85];
  } else if (key === 'GOOD NIGHT') {
    const drop = sweep01 * 0.12;
    rWrist = [0.12, -0.08 - drop, -0.26];
    rFingerDir = [-0.4, -0.5 - sweep01 * 0.3, -0.7];
    rPalmNormal = [0, -1, 0];
  } else if (key === 'HOW ARE YOU') {
    lActive = true;
    rWrist = [0.1, -0.12, -0.27 - sweep01 * 0.08];
    rFingerDir = [0, 0.5 + sweep01 * 0.4, -0.85];
    rPalmNormal = [0, 0.4, -0.9];
    lWrist = [-0.1, -0.12, -0.27];
    lFingerDir = [0, 0.6, -0.8];
    lPalmNormal = [0, 0.6, -0.8];
    lPose = { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' };
  } else if (key.includes('FINE') || key === 'WELL') {
    rWrist = [0.05, -0.14, -0.26 - sweep01 * 0.04];
    rFingerDir = [-0.4, 0.88, -0.18];
    rPalmNormal = [-0.9, 0, 0.3];

  // ==================== STAGE 4: FAMILY, PEOPLE & DAILY LIFE ====================
  } else if (key === 'ME / I' || key === 'ME' || key === 'I') {
    rWrist = [0.07, -0.15, -0.27];
    rFingerDir = [-0.82, 0.18, 0.42]; // pointing inward toward center of chest with safe clearance
    rPalmNormal = [0, -0.7, 0.7];
  } else if (key === 'YOU') {
    rWrist = [0.12, -0.1, -0.28 - sweep01 * 0.08];
    rFingerDir = [0, 0.15, -0.98]; // pointing straight forward at viewer
    rPalmNormal = [-1, 0, 0];
  } else if (key === 'MOTHER') {
    rWrist = [0.09, 0.06, -0.24 + s2 * 0.02];
    rFingerDir = [0, 0.92, -0.38];
    rPalmNormal = [-0.9, 0, -0.3];
  } else if (key === 'FATHER') {
    rWrist = [0.09, 0.21, -0.24 + s2 * 0.02];
    rFingerDir = [0, 0.95, -0.3];
    rPalmNormal = [-0.9, 0, -0.3];
  } else if (key === 'BROTHER' || key === 'SISTER') {
    const startY = key === 'BROTHER' ? 0.2 : 0.07;
    if (t < 0.38) {
      rWrist = [0.06, startY, -0.24];
      rFingerDir = [-0.35, 0.85, 0.25];
      rPalmNormal = [-0.8, 0, -0.5];
    } else {
      lActive = true;
      const gapX = key === 'SISTER' ? 0.044 : 0.032;
      rWrist = [gapX, -0.13, -0.27];
      rFingerDir = key === 'SISTER' ? [0, 0.94, -0.28] : [-0.2, 0.88, -0.38];
      rPalmNormal = [0, 0, -1];
      lWrist = [-gapX, -0.13, -0.27];
      lFingerDir = key === 'SISTER' ? [0, 0.94, -0.28] : [0.2, 0.88, -0.38];
      lPalmNormal = [0, 0, -1];
      lPose = { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' };
    }
  } else if (key === 'FAMILY') {
    lActive = true;
    const angle = sweep01 * Math.PI;
    const spreadX = 0.05 + Math.sin(angle) * 0.14;
    const reachZ = -0.24 - (1 - Math.cos(angle)) * 0.06;
    rWrist = [spreadX, -0.14, reachZ];
    rFingerDir = [0, 0.85, -0.5];
    rPalmNormal = [-Math.cos(angle * 0.5), 0, -Math.sin(angle * 0.5)];
    lWrist = [-spreadX, -0.14, reachZ];
    lFingerDir = [0, 0.85, -0.5];
    lPalmNormal = [Math.cos(angle * 0.5), 0, -Math.sin(angle * 0.5)];
    lPose = rPose;
  } else if (key === 'FRIEND') {
    lActive = true;
    const gap = 0.045 - sweep01 * 0.02;
    rWrist = [gap, -0.14, -0.28];
    rFingerDir = [-0.5, 0.8, -0.3];
    rPalmNormal = [0, 0, 1];
    lWrist = [-gap, -0.14, -0.28];
    lFingerDir = [0.5, 0.8, -0.3];
    lPalmNormal = [0, 0, -1];
    lPose = { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' };
  } else if (key === 'TEACHER') {
    lActive = true;
    rWrist = [0.14, 0.12 - sweep01 * 0.22, -0.25 - sweep01 * 0.05];
    rFingerDir = [0, 0.85, -0.5];
    rPalmNormal = [-1, 0, 0];
    lWrist = [-0.14, 0.12 - sweep01 * 0.22, -0.25 - sweep01 * 0.05];
    lFingerDir = [0, 0.85, -0.5];
    lPalmNormal = [1, 0, 0];
    lPose = rPose;
  } else if (key === 'DOCTOR' || key === 'TIME / CLOCK' || key === 'TIME' || key === 'CLOCK') {
    lActive = true;
    lWrist = [-0.04, -0.18, -0.27];
    lFingerDir = [0.7, 0.2, -0.68];
    lPalmNormal = key === 'DOCTOR' ? [0, 1, 0] : [0, -1, 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    rWrist = [0.02, -0.12 + Math.abs(s2) * 0.04, -0.26];
    rFingerDir = [-0.6, -0.75, -0.25];
    rPalmNormal = [0, -1, 0];
  } else if (key === 'HOME') {
    lActive = true;
    rWrist = [0.08, -0.02, -0.26];
    rFingerDir = [-0.65, 0.75, 0];
    rPalmNormal = [-0.75, -0.65, 0];
    lWrist = [-0.08, -0.02, -0.26];
    lFingerDir = [0.65, 0.75, 0];
    lPalmNormal = [0.75, -0.65, 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
  } else if (key.includes('SCHOOL') || key === 'STUDY') {
    lActive = true;
    const clapGap = 0.025 + Math.abs(s2) * 0.07;
    rWrist = [clapGap, -0.14, -0.27];
    rFingerDir = [0, 0.88, -0.45];
    rPalmNormal = [-1, 0, 0];
    lWrist = [-clapGap, -0.14, -0.27];
    lFingerDir = [0, 0.88, -0.45];
    lPalmNormal = [1, 0, 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
  } else if (key === 'WORK') {
    lActive = true;
    rWrist = [0.03, -0.11 + Math.abs(s2) * 0.05, -0.27];
    rFingerDir = [-0.7, 0.2, -0.68];
    rPalmNormal = [0, -1, 0];
    lWrist = [-0.04, -0.18, -0.27];
    lFingerDir = [0.7, 0.2, -0.68];
    lPalmNormal = [0, -1, 0];
    lPose = { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' };
  } else if (key.includes('EAT') || key === 'FOOD') {
    rWrist = [0.05, 0.08 + Math.abs(s2) * 0.03, -0.21];
    rFingerDir = [-0.35, 0.65, 0.65];
    rPalmNormal = [0, -0.4, 0.9];
    rPose = { thumb: 'pinch', index: 'pinch', middle: 'pinch', ring: 'pinch', pinky: 'pinch' };
  } else if (key === 'DRINK' || key === 'WATER' || key.includes('TEA') || key === 'CHAI') {
    const tilt = Math.max(0, s1) * 0.45;
    rWrist = [0.08, 0.05 + tilt * 0.04, -0.22];
    rFingerDir = [-0.5, 0.7 - tilt * 0.4, 0.4];
    rPalmNormal = [-0.85, 0.3, 0.35];
  } else if (key === 'MILK') {
    const sq = s2 > 0;
    rWrist = [0.12, -0.14, -0.27];
    rFingerDir = [0, 0.9, -0.4];
    rPalmNormal = [-0.7, 0, -0.7];
    rPose = sq
      ? { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' }
      : { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' };
  } else if (key.includes('SLEEP') || key === 'REST') {
    rWrist = [0.1, 0.11, -0.18];
    rFingerDir = [-0.3, 0.92, -0.2];
    rPalmNormal = [-0.95, 0, -0.25];
    headRoll = 0.16;
    headPitch = 0.06;
  } else if (key.includes('BOOK') || key === 'READ') {
    lActive = true;
    const open = sweep01 * 0.65;
    rWrist = [0.04 + open * 0.06, -0.15, -0.27];
    rFingerDir = [0, 0.35, -0.94];
    rPalmNormal = [-Math.cos(open), Math.sin(open), 0];
    lWrist = [-0.04 - open * 0.06, -0.15, -0.27];
    lFingerDir = [0, 0.35, -0.94];
    lPalmNormal = [Math.cos(open), Math.sin(open), 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
  } else if (key.includes('PHONE') || key === 'CALL') {
    rWrist = [0.14, 0.14, -0.16];
    rFingerDir = [-0.35, 0.85, 0.35];
    rPalmNormal = [-0.9, -0.2, 0.3];
    headRoll = 0.08;
  } else if (key.includes('MONEY') || key === 'PAY') {
    lActive = true;
    lWrist = [-0.04, -0.18, -0.27];
    lFingerDir = [0.6, 0.1, -0.8];
    lPalmNormal = [0, 1, 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    rWrist = [0.02, -0.13 + Math.abs(s2) * 0.03, -0.26];
    rFingerDir = [-0.5, 0.4, -0.7];
    rPalmNormal = [0, 1, 0];
  } else if (key === 'HELP') {
    lActive = true;
    const lift = sweep01 * 0.09;
    lWrist = [-0.02, -0.2 + lift, -0.27];
    lFingerDir = [0.6, 0.15, -0.78];
    lPalmNormal = [0, 1, 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    rWrist = [0.01, -0.14 + lift, -0.26];
    rFingerDir = [-0.7, 0.25, -0.65];
    rPalmNormal = [-0.8, 0, 0.5];
  } else if (key.includes('OK') || key === 'PERFECT') {
    rWrist = [0.15, -0.05, -0.28];
    rFingerDir = [0, 0.98, 0];
    rPalmNormal = [0, 0, -1];

  // ==================== STAGE 5: QUESTIONS, TIME & ACTIONS ====================
  } else if (key === 'WHAT' || key === 'HOW') {
    lActive = true;
    const shrug = s2 * 0.035;
    rWrist = [0.16 + shrug, -0.14, -0.27];
    rFingerDir = [0.35, 0.2, -0.92];
    rPalmNormal = [0, 1, 0];
    lWrist = [-0.16 - shrug, -0.14, -0.27];
    lFingerDir = [-0.35, 0.2, -0.92];
    lPalmNormal = [0, 1, 0];
    lPose = rPose;
    headYaw = s1 * 0.08;
  } else if (key === 'WHERE') {
    rWrist = [0.16 + s2 * 0.04, 0.0, -0.28];
    rFingerDir = [s2 * 0.28, 0.96, 0];
    rPalmNormal = [0, 0, -1];
  } else if (key === 'WHEN') {
    lActive = true;
    lWrist = [-0.04, -0.14, -0.28];
    lFingerDir = [0, 0.98, 0];
    lPalmNormal = [1, 0, 0];
    lPose = { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' };
    rWrist = [-0.02 + s1 * 0.05, -0.12 + c1 * 0.04, -0.27];
    rFingerDir = [-0.6, 0.75, -0.25];
    rPalmNormal = [0, 0, -1];
  } else if (key === 'WHY') {
    rWrist = [0.06 + sweep01 * 0.08, 0.2 - sweep01 * 0.08, -0.2 - sweep01 * 0.1];
    rFingerDir = [-0.3, 0.85, 0.4];
    rPalmNormal = [0, 0, 1];
  } else if (key === 'WHO') {
    rWrist = [0.06 + s1 * 0.025, 0.08 + c1 * 0.025, -0.22];
    rFingerDir = [-0.4, 0.85, 0.3];
    rPalmNormal = [0, 0, 1];
  } else if (key.includes('TODAY') || key === 'NOW') {
    lActive = true;
    const drop = Math.abs(s2) * 0.05;
    rWrist = [0.12, -0.16 - drop, -0.27];
    rFingerDir = [0, 0.15, -0.98];
    rPalmNormal = [0, 1, 0];
    lWrist = [-0.12, -0.16 - drop, -0.27];
    lFingerDir = [0, 0.15, -0.98];
    lPalmNormal = [0, 1, 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
  } else if (key === 'TOMORROW') {
    rWrist = [0.1, 0.06, -0.2 - sweep01 * 0.12];
    rFingerDir = [0, 0.65 - sweep01 * 0.4, -0.75];
    rPalmNormal = [-1, 0, 0];
  } else if (key === 'YESTERDAY') {
    rWrist = [0.12, 0.08 + sweep01 * 0.06, -0.22 + sweep01 * 0.1];
    rFingerDir = [-0.3, 0.75, 0.55];
    rPalmNormal = [-1, 0, 0];
  } else if (key === 'COME') {
    rWrist = [0.14, -0.08, -0.32 + sweep01 * 0.12];
    rFingerDir = [-0.3, 0.7 + sweep01 * 0.2, 0.5 * sweep01 - 0.5 * (1 - sweep01)];
    rPalmNormal = [0, 0, 1];
  } else if (key === 'GO') {
    rWrist = [0.14, -0.08, -0.22 - sweep01 * 0.14];
    rFingerDir = [0, 0.25, -0.96];
    rPalmNormal = [-1, 0, 0];
  } else if (key.includes('STOP') || key === 'WAIT') {
    rWrist = [0.16, -0.04, -0.32];
    rFingerDir = [0, 0.98, 0];
    rPalmNormal = [0, 0, -1];
  } else if (key === 'LEARN') {
    lActive = true;
    lWrist = [-0.05, -0.2, -0.27];
    lFingerDir = [0.7, 0.1, -0.7];
    lPalmNormal = [0, 1, 0];
    lPose = { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' };
    rWrist = [0.02 + sweep01 * 0.06, -0.14 + sweep01 * 0.34, -0.25 + sweep01 * 0.05];
    rFingerDir = [-0.3, 0.8, 0.5];
    rPalmNormal = [0, -1, 0];
  } else if (key === 'UNDERSTAND') {
    const flick = t > 0.38;
    rWrist = [0.12, 0.2, -0.21];
    rFingerDir = [0, 0.96, -0.25];
    rPalmNormal = [0, 0, 1];
    rPose = flick
      ? { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' }
      : { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' };
  } else if (key.includes('SIGN') || key === 'LANGUAGE') {
    lActive = true;
    rWrist = [0.08, -0.14 + s1 * 0.04, -0.27 + c1 * 0.04];
    rFingerDir = [-0.5, 0.5, -0.7];
    rPalmNormal = [-0.8, 0, 0.5];
    lWrist = [-0.08, -0.14 - s1 * 0.04, -0.27 - c1 * 0.04];
    lFingerDir = [0.5, 0.5, -0.7];
    lPalmNormal = [0.8, 0, 0.5];
    lPose = { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' };
  } else if (key.includes('LISTEN') || key === 'HEAR') {
    rWrist = [0.15, 0.17, -0.14];
    rFingerDir = [-0.2, 0.92, -0.32];
    rPalmNormal = [-0.85, 0, -0.45];
    headYaw = -0.1;
  } else if (key.includes('SEE') || key === 'LOOK') {
    rWrist = [0.08, 0.14, -0.2 - sweep01 * 0.12];
    rFingerDir = [0, 0.2, -0.98];
    rPalmNormal = [0, -1, 0];
  } else if (key === 'GIVE') {
    rWrist = [0.1, -0.14, -0.2 - sweep01 * 0.14];
    rFingerDir = [0, 0.15, -0.98];
    rPalmNormal = [0, 1, 0];
  } else if (key === 'TAKE') {
    const grab = t > 0.45;
    rWrist = [0.12, -0.1, -0.34 + sweep01 * 0.14];
    rFingerDir = [0, 0.25, -0.96];
    rPalmNormal = [0, -1, 0];
    rPose = grab
      ? { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' }
      : { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' };
  } else if (key === 'HAPPY') {
    rWrist = [0.05, -0.16 + Math.abs(s2) * 0.06, -0.27];
    rFingerDir = [-0.6, 0.78, -0.15];
    rPalmNormal = [0, 0, 1];
  } else if (key === 'SAD') {
    lActive = true;
    const down = sweep01 * 0.12;
    rWrist = [0.08, 0.12 - down, -0.25];
    rFingerDir = [0, 0.95, 0.15];
    rPalmNormal = [0, 0, 1];
    lWrist = [-0.08, 0.12 - down, -0.25];
    lFingerDir = [0, 0.95, 0.15];
    lPalmNormal = [0, 0, 1];
    lPose = rPose;
    headPitch = 0.1;
  } else if (key.includes('SICK') || key === 'PAIN') {
    lActive = true;
    const jab = Math.abs(s2) * 0.03;
    rWrist = [0.06 - jab, -0.12, -0.27];
    rFingerDir = [-0.95, 0.25, 0];
    rPalmNormal = [0, 0, 1];
    lWrist = [-0.06 + jab, -0.12, -0.27];
    lFingerDir = [0.95, 0.25, 0];
    lPalmNormal = [0, 0, 1];
    lPose = { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' };
  } else if (key.includes('FINISH') || key === 'DONE') {
    lActive = true;
    const flick = sweep01 * 0.1;
    rWrist = [0.1 + flick, -0.1, -0.27];
    rFingerDir = [flick * 2, 0.95, -0.25];
    rPalmNormal = [-flick * 2, 0, -0.95];
    lWrist = [-0.1 - flick, -0.1, -0.27];
    lFingerDir = [-flick * 2, 0.95, -0.25];
    lPalmNormal = [flick * 2, 0, -0.95];
    lPose = rPose;

  // ==================== STAGE 1 & 2: ALPHABETS A–Z & NUMBERS 0–100 ====================
  } else if (key === 'C' || key === 'O' || key === '0') {
    // Angle slightly sideways so viewer clearly sees the C / O profile
    rWrist = [0.16, -0.04, -0.28];
    rFingerDir = [0, 0.96, -0.25];
    rPalmNormal = [-0.82, 0, -0.57];
  } else if (key === 'G' || key === 'H') {
    // Horizontal sideways pointing
    rWrist = [0.16, -0.05, -0.28];
    rFingerDir = [-0.96, 0.22, -0.12];
    rPalmNormal = [0, 0, 1];
  } else if (key === 'P' || key === 'Q') {
    // Downward-pointing
    rWrist = [0.16, -0.02, -0.28];
    rFingerDir = [-0.2, -0.82, -0.52];
    rPalmNormal = [-0.85, 0.2, -0.45];
  } else if (key === 'J') {
    // Pinky scoop J-trace
    rWrist = [0.18 - sweep01 * 0.06, 0.02 - Math.sin(sweep01 * Math.PI) * 0.08, -0.28];
    rFingerDir = [-0.25 * sweep01, 0.92, -0.25];
    rPalmNormal = [0, 0, -1];
  } else if (key === 'Z') {
    // Trace crisp Z in the air with index
    let zx = 0, zy = 0;
    if (t < 0.33) {
      const p = t / 0.33;
      zx = -0.06 + p * 0.12; zy = 0.06;
    } else if (t < 0.66) {
      const p = (t - 0.33) / 0.33;
      zx = 0.06 - p * 0.12; zy = 0.06 - p * 0.12;
    } else {
      const p = (t - 0.66) / 0.34;
      zx = -0.06 + p * 0.12; zy = -0.06;
    }
    rWrist = [0.16 + zx, -0.02 + zy, -0.3];
    rFingerDir = [0, 0.7, -0.7];
    rPalmNormal = [0, -0.5, -0.85];
  } else if (key === '10') {
    rWrist = [0.16, -0.03, -0.28];
    rFingerDir = [-0.75, 0.45, -0.45];
    rPalmNormal = [-0.7 + s2 * 0.35, 0, 0.6];
  } else if (key === '20') {
    const tap = s2 > 0;
    rWrist = [0.16, -0.04, -0.28];
    rFingerDir = [0, 0.96, 0];
    rPalmNormal = [-0.5, 0, -0.85];
    rPose = tap
      ? { thumb: 'pinch', index: 'pinch', middle: 'down', ring: 'down', pinky: 'down' }
      : { thumb: 'out', index: 'half', middle: 'down', ring: 'down', pinky: 'down' };
  } else if (key === '50') {
    const isZero = t > 0.5;
    rWrist = [0.16, -0.04, -0.28];
    rFingerDir = [0, 0.96, -0.2];
    rPalmNormal = isZero ? [-0.8, 0, -0.55] : [0, 0, -1];
    rPose = isZero
      ? { thumb: 'pinch', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }
      : { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' };
  } else if (key === '100') {
    const isC = t > 0.45;
    rWrist = [0.16 + (isC ? 0.05 : 0), -0.04, -0.28];
    rFingerDir = [0, 0.96, -0.2];
    rPalmNormal = isC ? [-0.82, 0, -0.57] : [0, 0, -1];
    rPose = isC
      ? { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }
      : { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' };
  } else {
    // Anatomically tailored wrist & palm angles for remaining letters (A–Z) and numbers (0–9)
    rWrist = [0.16, -0.04, -0.28];
    rFingerDir = [0, 0.97, -0.18];
    rPalmNormal = [0, 0, -1];

    if (key === 'M' || key === 'N') {
      rWrist = [0.16, -0.02, -0.29];
      rFingerDir = [0, 0.82, -0.56];
      rPalmNormal = [-0.22, -0.45, -0.86];
    } else if (key === 'T' || key === 'A' || key === 'D' || key === 'X') {
      rPalmNormal = [-0.52, 0, -0.85];
    } else if (key === 'K') {
      rFingerDir = [-0.12, 0.96, -0.24];
      rPalmNormal = [-0.36, 0.14, -0.92];
    } else if (key === 'I' || key === 'Y' || key === '6' || key === '8') {
      rPalmNormal = [-0.28, 0, -0.96];
    } else if (key === '7' || key === '9') {
      rPalmNormal = [-0.66, 0, -0.75];
    }

    if (motion === 'wave') {
      rWrist[0] += s2 * 0.035;
      rFingerDir = [s2 * 0.22, 0.96, 0];
    } else if (motion === 'forward') {
      rWrist[2] -= sweep01 * 0.09;
    } else if (motion === 'circle') {
      rWrist[0] += s1 * 0.035;
      rWrist[1] += c1 * 0.035;
    } else if (motion === 'nod') {
      rFingerDir = [0, 0.8 + s2 * 0.18, -0.55];
    } else {
      rWrist[1] += s1 * 0.012;
    }
  }

  return {
    spinePitch,
    headPitch,
    headYaw,
    headRoll,
    rWrist,
    rFingerDir,
    rPalmNormal,
    rPose,
    lActive,
    lWrist,
    lFingerDir,
    lPalmNormal,
    lPose
  };
}

export class VrmSignAnimator {
  constructor() {
    this.rig = null;
    this.restQuats = {};
    this.targetQuats = {};
    this.morphMeshes = [];
    this.blinkTimer = 0;
    this.nextBlinkAt = 2.4;
    this.upperLenR = 0.24;
    this.foreLenR = 0.24;
    this.upperLenL = 0.24;
    this.foreLenL = 0.24;
    this.shoulderOffR = new THREE.Vector3(0.14, 1.42, 0);
    this.shoulderOffL = new THREE.Vector3(-0.14, 1.42, 0);
    this.rightAxisSign = 1;
    this.forwardAxisSign = -1;
    this.chestFrontZ = 0.15;
    this.axisProfile = null;
    this.fingerAxes = new Map();
  }

  _measureTorsoClearance(root, invRoot) {
    const centerY = (this.shoulderOffR.y + this.shoulderOffL.y) * 0.5 || 1.38;
    const bandMinY = centerY - 0.36;
    const bandMaxY = centerY + 0.06;
    const fSign = this.forwardAxisSign || 1;
    let maxFwd = 0.14;
    const v = new THREE.Vector3();
    const toRoot = new THREE.Matrix4();

    root.traverse((node) => {
      if (!node.isMesh || !node.geometry?.attributes?.position) return;
      const posAttr = node.geometry.attributes.position;
      toRoot.multiplyMatrices(invRoot, node.matrixWorld);
      const step = posAttr.count > 4000 ? 4 : 1;
      for (let i = 0; i < posAttr.count; i += step) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(toRoot);
        if (Math.abs(v.x) < 0.22 && v.y >= bandMinY && v.y <= bandMaxY) {
          const depth = v.z * fSign;
          if (depth > maxFwd && depth < 0.32) maxFwd = depth;
        }
      }
    });
    return maxFwd;
  }

  _buildHandRestBasis(handFwd, palmBack) {
    const bx = handFwd.clone().normalize();
    const by = palmBack.clone().normalize();
    if (Math.abs(bx.dot(by)) > 0.96) {
      by.set(0, 1, 0);
      if (Math.abs(bx.dot(by)) > 0.96) by.set(0, 0, 1);
    }
    const bz = new THREE.Vector3().crossVectors(bx, by).normalize();
    const orthoBy = new THREE.Vector3().crossVectors(bz, bx).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, orthoBy, bz));
  }

  _getBoneRootQuat(root, bone) {
    if (!bone || !root) return new THREE.Quaternion();
    const qBone = new THREE.Quaternion();
    const qRoot = new THREE.Quaternion();
    bone.getWorldQuaternion(qBone);
    root.getWorldQuaternion(qRoot);
    return qRoot.invert().multiply(qBone);
  }

  calibrate(root) {
    this.restQuats = {};
    this.targetQuats = {};
    this.morphMeshes = [];
    this.fingerAxes = new Map();

    const rig = {
      spine: null,
      chest: null,
      neck: null,
      head: null,
      lEye: null,
      rEye: null,
      lShoulder: null,
      lArm: null,
      lForeArm: null,
      lHand: null,
      rShoulder: null,
      rArm: null,
      rForeArm: null,
      rHand: null,
      lFingers: {},
      rFingers: {}
    };

    FINGER_KEYS.forEach((f) => {
      rig.lFingers[f] = [null, null, null];
      rig.rFingers[f] = [null, null, null];
    });

    const skinnedBones = new Map();
    root.traverse((node) => {
      if (node.isSkinnedMesh) {
        node.frustumCulled = false;
        if (node.morphTargetDictionary && node.morphTargetInfluences) {
          this.morphMeshes.push(node);
        }
        if (node.skeleton?.bones) {
          node.skeleton.bones.forEach((b) => skinnedBones.set(b.uuid, b));
        }
      }
      if (node.isBone || String(node.name || '').startsWith('Avatar_')) {
        skinnedBones.set(node.uuid, node);
      }
    });

    let headBoneObj = null;
    let leftEyeObj = null;

    Array.from(skinnedBones.values()).forEach((bone) => {
      const rawLower = String(bone.name || '').toLowerCase();
      if (rawLower.includes('normalized_') || rawLower.includes('loc_') || rawLower.includes('_end')) return;
      const n = rawLower.replace(/^mixamorig:?/, '').replace(/_\d+$/, '');

      this.restQuats[bone.uuid] = bone.quaternion.clone();
      this.targetQuats[bone.uuid] = bone.quaternion.clone();

      if (n === 'lefteye' || n === 'avatar_eyel') { leftEyeObj = bone; rig.lEye = bone; }
      else if (n === 'righteye' || n === 'avatar_eyer') { rig.rEye = bone; }

      if (n === 'avatar_spine1' || n === 'spine1') rig.spine = bone;
      else if (n === 'avatar_spine2' || n === 'spine2' || n === 'chest' || n === 'upperchest') rig.chest = bone;
      else if (n === 'avatar_neck' || n === 'neck') rig.neck = bone;
      else if (n === 'avatar_head' || n === 'head') { rig.head = bone; headBoneObj = bone; }
      else if (n.includes('right') || n.endsWith('_r')) {
        if (n === 'avatar_rightshoulder' || n === 'rightshoulder' || n.includes('clavicle')) rig.rShoulder = bone;
        else if (n === 'avatar_rightarm' || n === 'rightarm' || n === 'rightupperarm' || n === 'arm_r') rig.rArm = bone;
        else if (n === 'avatar_rightforearm' || n === 'rightforearm' || n === 'rightlowerarm') rig.rForeArm = bone;
        else if (n === 'avatar_righthand' || n === 'righthand' || n === 'rightwrist' || n === 'hand_r') rig.rHand = bone;
        else {
          for (const fk of FINGER_KEYS) {
            const fl = fk.toLowerCase();
            if (n.includes(`hand${fl}1`) || n.includes(`${fl}_01`) || n.includes(`${fl}proximal`)) rig.rFingers[fk][0] = bone;
            else if (n.includes(`hand${fl}2`) || n.includes(`${fl}_02`) || n.includes(`${fl}intermediate`)) rig.rFingers[fk][1] = bone;
            else if (n.includes(`hand${fl}3`) || n.includes(`${fl}_03`) || n.includes(`${fl}distal`)) rig.rFingers[fk][2] = bone;
          }
        }
      } else if (n.includes('left') || n.endsWith('_l')) {
        if (n === 'avatar_leftshoulder' || n === 'leftshoulder' || n.includes('clavicle')) rig.lShoulder = bone;
        else if (n === 'avatar_leftarm' || n === 'leftarm' || n === 'leftupperarm' || n === 'arm_l') rig.lArm = bone;
        else if (n === 'avatar_leftforearm' || n === 'leftforearm' || n === 'leftlowerarm') rig.lForeArm = bone;
        else if (n === 'avatar_lefthand' || n === 'lefthand' || n === 'leftwrist' || n === 'hand_l') rig.lHand = bone;
        else {
          for (const fk of FINGER_KEYS) {
            const fl = fk.toLowerCase();
            if (n.includes(`hand${fl}1`) || n.includes(`${fl}_01`) || n.includes(`${fl}proximal`)) rig.lFingers[fk][0] = bone;
            else if (n.includes(`hand${fl}2`) || n.includes(`${fl}_02`) || n.includes(`${fl}intermediate`)) rig.lFingers[fk][1] = bone;
            else if (n.includes(`hand${fl}3`) || n.includes(`${fl}_03`) || n.includes(`${fl}distal`)) rig.lFingers[fk][2] = bone;
          }
        }
      }
    });

    // Measure actual arm lengths, rest bone orientations, and anatomical palm axes in root-local space
    root.updateMatrixWorld(true);
    const invRoot = root.matrixWorld.clone().invert();
    const toRootPos = (obj) => {
      const v = new THREE.Vector3();
      if (!obj) return v;
      obj.getWorldPosition(v).applyMatrix4(invRoot);
      return v;
    };

    const calibrateSide = (shoulderBone, armBone, foreBone, handBone, fingersMap, isLeft) => {
      const signX = isLeft ? -1 : 1;
      const pS = toRootPos(armBone);
      const pE = toRootPos(foreBone);
      const pW = toRootPos(handBone);
      const upperLen = armBone && foreBone ? Math.max(0.15, pS.distanceTo(pE)) : 0.24;
      const foreLen = foreBone && handBone ? Math.max(0.15, pE.distanceTo(pW)) : 0.24;

      const armRestDirRoot = armBone && foreBone && pE.distanceToSquared(pS) > 1e-6
        ? pE.clone().sub(pS).normalize()
        : new THREE.Vector3(signX, 0, 0);
      const foreRestDirRoot = foreBone && handBone && pW.distanceToSquared(pE) > 1e-6
        ? pW.clone().sub(pE).normalize()
        : armRestDirRoot.clone();

      // Detect true anatomical forward & palm-back vectors from hand knuckle layout at rest
      let handFwdRestRoot = foreRestDirRoot.clone();
      let palmBackRestRoot = new THREE.Vector3(0, 1, 0);
      const pMid1 = fingersMap?.Middle?.[0] ? toRootPos(fingersMap.Middle[0]) : null;
      const pIdx1 = fingersMap?.Index?.[0] ? toRootPos(fingersMap.Index[0]) : null;
      const pPnk1 = fingersMap?.Pinky?.[0] ? toRootPos(fingersMap.Pinky[0]) : null;

      if (handBone && pMid1 && pMid1.distanceToSquared(pW) > 1e-6) {
        handFwdRestRoot = pMid1.clone().sub(pW).normalize();
      }
      if (handBone && pIdx1 && pPnk1) {
        const vIdx = pIdx1.clone().sub(pW);
        const vPnk = pPnk1.clone().sub(pW);
        const palmNormalRaw = isLeft ? new THREE.Vector3().crossVectors(vPnk, vIdx) : new THREE.Vector3().crossVectors(vIdx, vPnk);
        if (palmNormalRaw.lengthSq() > 1e-8) {
          palmBackRestRoot = palmNormalRaw.normalize().negate();
        }
      }

      const qArmRestRoot = this._getBoneRootQuat(root, armBone);
      const qForeRestRoot = this._getBoneRootQuat(root, foreBone);
      const qHandRestRoot = this._getBoneRootQuat(root, handBone);
      const qHandRestBasis = this._buildHandRestBasis(handFwdRestRoot, palmBackRestRoot);

      // Calibrate each finger bone's true local curl axis & spread axis from rest geometry
      const palmNormalRestRoot = palmBackRestRoot.clone().negate();
      FINGER_KEYS.forEach((fk) => {
        const joints = fingersMap?.[fk] || [];
        for (let i = 0; i < 3; i++) {
          const jb = joints[i];
          if (!jb) continue;
          const pJ = toRootPos(jb);
          const childTarget = joints[i + 1] || jb.children?.[0];
          const pC = childTarget ? toRootPos(childTarget) : null;
          const dirRoot = pC && pC.distanceToSquared(pJ) > 1e-7 ? pC.clone().sub(pJ).normalize() : handFwdRestRoot.clone();

          const qJRootInv = this._getBoneRootQuat(root, jb).invert();
          const dirLocal = dirRoot.clone().applyQuaternion(qJRootInv).normalize();
          const palmLocal = palmNormalRestRoot.clone().applyQuaternion(qJRootInv).normalize();
          const curlAxisLocal = new THREE.Vector3().crossVectors(dirLocal, palmLocal);
          if (curlAxisLocal.lengthSq() < 1e-5) curlAxisLocal.set(0, 0, isLeft ? 1 : -1);
          curlAxisLocal.normalize();
          const spreadLocal = palmLocal.clone().normalize();
          // Anatomical thumb saddle/opposition axis angled ~45° inward across the palm
          const opposeAxisLocal = curlAxisLocal.clone().addScaledVector(spreadLocal, isLeft ? -0.78 : 0.78).normalize();
          this.fingerAxes.set(jb.uuid, {
            isThumb: fk === 'Thumb',
            curlAxis: curlAxisLocal,
            spreadAxis: spreadLocal,
            opposeAxis: opposeAxisLocal,
            dirAxis: dirLocal
          });
        }
      });

      const qShoulderRestRoot = this._getBoneRootQuat(root, shoulderBone);
      const qChestRestRoot = this._getBoneRootQuat(root, rig.chest);
      const qHeadRestRoot = this._getBoneRootQuat(root, rig.head);
      const qLEyeRestRoot = this._getBoneRootQuat(root, rig.lEye);
      const qREyeRestRoot = this._getBoneRootQuat(root, rig.rEye);

      return {
        shoulderPos: pS,
        upperLen,
        foreLen,
        armRestDirRoot,
        foreRestDirRoot,
        palmBackRestRoot,
        qShoulderRestRoot,
        qChestRestRoot,
        qHeadRestRoot,
        qLEyeRestRoot,
        qREyeRestRoot,
        qArmRestRoot,
        qForeRestRoot,
        qHandRestRoot,
        qHandRestBasis
      };
    };

    const rightProf = calibrateSide(rig.rShoulder, rig.rArm, rig.rForeArm, rig.rHand, rig.rFingers, false);
    const leftProf = calibrateSide(rig.lShoulder, rig.lArm, rig.lForeArm, rig.lHand, rig.lFingers, true);

    this.shoulderOffR.copy(rightProf.shoulderPos);
    this.upperLenR = rightProf.upperLen;
    this.foreLenR = rightProf.foreLen;
    this.shoulderOffL.copy(leftProf.shoulderPos);
    this.upperLenL = leftProf.upperLen;
    this.foreLenL = leftProf.foreLen;

    this.rightAxisSign = rightProf.shoulderPos.x < 0 ? -1 : 1;
    if (leftEyeObj && headBoneObj) {
      const pEye = toRootPos(leftEyeObj);
      const pHead = toRootPos(headBoneObj);
      this.forwardAxisSign = pEye.z >= pHead.z ? 1 : -1;
    } else {
      this.forwardAxisSign = this.rightAxisSign < 0 ? 1 : -1;
    }

    this.axisProfile = { right: rightProf, left: leftProf };
    this.chestFrontZ = this._measureTorsoClearance(root, invRoot);

    this.rig = rig;
    return rig;
  }

  _setRootRelativeEuler(root, bone, restRootQuat, pitch = 0, yaw = 0, roll = 0) {
    if (!bone || !restRootQuat || !root) return;
    const pSign = this.forwardAxisSign > 0 ? 1 : -1;
    const rSign = this.forwardAxisSign > 0 ? -1 : 1;
    const qOffsetRoot = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(pitch * pSign, yaw, roll * rSign, 'YXZ')
    );
    const desiredInRoot = qOffsetRoot.multiply(restRootQuat);
    this._setBoneQuatInRoot(root, bone, desiredInRoot, null);
  }

  _setBoneEuler(bone, x = 0, y = 0, z = 0) {
    if (!bone || !this.restQuats[bone.uuid]) return;
    this.targetQuats[bone.uuid] = this.restQuats[bone.uuid].clone().multiply(composeEulerZYX(x, y, z));
  }

  // Computes a bone's local target quaternion given a desired root-space orientation quaternion
  _setBoneQuatInRoot(root, bone, desiredInRoot, parentDesiredInRoot = null) {
    if (!bone || !bone.parent || !root) return null;
    let parentInRoot;
    if (parentDesiredInRoot) {
      parentInRoot = parentDesiredInRoot.clone();
    } else {
      bone.parent.getWorldQuaternion(_qParentWorld);
      root.getWorldQuaternion(_qRootWorld);
      parentInRoot = _qRootWorld.clone().invert().multiply(_qParentWorld);
    }
    this.targetQuats[bone.uuid] = parentInRoot.invert().multiply(desiredInRoot);
    return desiredInRoot.clone();
  }

  // Zero-twist 2-bone analytical IK + gentle clavicle follow + clamped forearm pronation
  _solveArmIK({
    root,
    shoulderBone,
    armBone,
    foreBone,
    handBone,
    shoulderPos,
    upperLen,
    foreLen,
    wristRelTorso,
    fingerDir,
    palmNormal,
    isLeft
  }) {
    if (!armBone || !foreBone || !handBone) return;
    const signX = isLeft ? -1 : 1;
    const rSign = this.rightAxisSign;
    const fSign = -this.forwardAxisSign;
    const xDirRoot = signX * rSign;
    const armScale = (upperLen + foreLen) / 0.48;

    const centerY = (this.shoulderOffR.y + this.shoulderOffL.y) * 0.5;
    const target = _v1.set(
      wristRelTorso[0] * rSign * armScale,
      centerY + wristRelTorso[1] * armScale,
      shoulderPos.z + wristRelTorso[2] * fSign * armScale
    );

    // Prevent wrist and fingers from clipping into the torso/chest mesh
    if (Math.abs(target.x) < 0.22 && target.y >= centerY - 0.38 && target.y <= centerY + 0.08) {
      const minFrontZ = Math.max(0.14, this.chestFrontZ || 0.15) + 0.085;
      const fwd = this.forwardAxisSign || 1;
      if (target.z * fwd < minFrontZ) {
        target.z = minFrontZ * fwd;
      }
    }

    const toTarget = _v2.copy(target).sub(shoulderPos);
    const minReach = Math.abs(upperLen - foreLen) + 0.04;
    const maxReach = (upperLen + foreLen) * 0.96;
    const d = Math.max(minReach, Math.min(maxReach, toTarget.length()));
    if (toTarget.lengthSq() < 1e-6) toTarget.set(xDirRoot * 0.12, -1, -0.15 * fSign);
    toTarget.normalize();

    const cosAlpha = Math.max(-1, Math.min(1, (upperLen * upperLen + d * d - foreLen * foreLen) / (2 * upperLen * d)));
    const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

    const isRaisedFront = target.y > centerY - 0.28 && (target.z - shoulderPos.z) * fSign < -0.12;
    const pole = isRaisedFront
      ? _v3.set(xDirRoot * 0.95, -0.65, -0.12 * fSign).normalize()
      : _v3.set(xDirRoot * 0.95, -0.75, 0.05 * fSign).normalize();
    const bendDir = pole.clone().addScaledVector(toTarget, -pole.dot(toTarget));
    if (bendDir.lengthSq() < 1e-5) bendDir.set(xDirRoot, -1, 0);
    bendDir.normalize();

    const elbowPos = shoulderPos
      .clone()
      .addScaledVector(toTarget, upperLen * cosAlpha)
      .addScaledVector(bendDir, upperLen * sinAlpha);

    const upperDir = elbowPos.clone().sub(shoulderPos).normalize();
    const foreDir = target.clone().sub(elbowPos).normalize();

    const sideProf = isLeft ? this.axisProfile?.left : this.axisProfile?.right;
    let qShoulderRoot = null;
    if (shoulderBone && sideProf?.qShoulderRestRoot) {
      const elev = Math.max(-0.02, Math.min(0.15, (upperDir.y + 0.45) * 0.13));
      const protract = Math.max(-0.03, Math.min(0.11, -(upperDir.z * fSign) * 0.09));
      const qClavRoot = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0, xDirRoot * protract, xDirRoot * elev, 'YXZ')
      );
      const desiredShoulder = qClavRoot.multiply(sideProf.qShoulderRestRoot);
      qShoulderRoot = this._setBoneQuatInRoot(root, shoulderBone, desiredShoulder, null);
    }

    const armRestDir = sideProf?.armRestDirRoot || new THREE.Vector3(xDirRoot, 0, 0);
    const qArmBase = sideProf?.qArmRestRoot ? sideProf.qArmRestRoot.clone() : new THREE.Quaternion();
    const qArmSwing = new THREE.Quaternion().setFromUnitVectors(armRestDir, upperDir);
    const qArmRoot = qArmSwing.multiply(qArmBase);

    const crossChest = Math.max(0, -upperDir.x * xDirRoot) * 0.2;
    if (crossChest > 0.01) {
      const qRoll = new THREE.Quaternion().setFromAxisAngle(upperDir, xDirRoot * crossChest);
      qArmRoot.premultiply(qRoll);
    }
    this._setBoneQuatInRoot(root, armBone, qArmRoot, qShoulderRoot);

    const foreRestDir = sideProf?.foreRestDirRoot || armRestDir;
    const qForeRest = sideProf?.qForeRestRoot ? sideProf.qForeRestRoot.clone() : new THREE.Quaternion();
    const qForeAlign = new THREE.Quaternion().setFromUnitVectors(foreRestDir, foreDir);
    const qForeBase = qForeAlign.multiply(qForeRest);

    const pNorm = new THREE.Vector3(palmNormal[0] * rSign, palmNormal[1], palmNormal[2] * fSign).normalize();
    const palmBack = pNorm.clone().negate();

    const restPalmBack = sideProf?.palmBackRestRoot || new THREE.Vector3(0, 1, 0);
    const curForeBack = restPalmBack.clone().applyQuaternion(qForeBase.clone().multiply(qForeRest.clone().invert()));
    const desiredPerp = palmBack.clone().addScaledVector(foreDir, -palmBack.dot(foreDir));
    const curPerp = curForeBack.clone().addScaledVector(foreDir, -curForeBack.dot(foreDir));
    let qForeRoot = qForeBase.clone();
    if (desiredPerp.lengthSq() > 1e-4 && curPerp.lengthSq() > 1e-4) {
      desiredPerp.normalize();
      curPerp.normalize();
      const dot = Math.max(-1, Math.min(1, curPerp.dot(desiredPerp)));
      const cross = new THREE.Vector3().crossVectors(curPerp, desiredPerp);
      let twistAngle = Math.atan2(cross.dot(foreDir), dot);
      twistAngle = Math.max(-1.22, Math.min(1.22, twistAngle));
      const qTwist = new THREE.Quaternion().setFromAxisAngle(foreDir, twistAngle);
      qForeRoot.premultiply(qTwist);
    }
    this._setBoneQuatInRoot(root, foreBone, qForeRoot, qArmRoot);

    const fDir = new THREE.Vector3(fingerDir[0] * rSign, fingerDir[1], fingerDir[2] * fSign).normalize();
    const qTargetBasis = this._buildHandRestBasis(fDir, palmBack);
    const qHandRestBasisInv = sideProf?.qHandRestBasis ? sideProf.qHandRestBasis.clone().invert() : new THREE.Quaternion();
    const qHandRestRoot = sideProf?.qHandRestRoot ? sideProf.qHandRestRoot.clone() : new THREE.Quaternion();
    _qDesiredRoot.copy(qTargetBasis).multiply(qHandRestBasisInv).multiply(qHandRestRoot);
    this._setBoneQuatInRoot(root, handBone, _qDesiredRoot, qForeRoot);
  }

  _applyFingerRig(fingerMap, fingerSpecs, isLeft = false) {
    if (!fingerMap || !fingerSpecs) return;
    const mirror = isLeft ? -1 : 1;
    for (const fk of FINGER_KEYS) {
      const joints = fingerMap[fk] || [];
      const specs = fingerSpecs[fk] || [];
      for (let i = 0; i < 3; i++) {
        const bone = joints[i];
        const sp = specs[i];
        if (!bone || !sp || !this.restQuats[bone.uuid]) continue;

        const axes = this.fingerAxes.get(bone.uuid);
        if (axes) {
          // Convert curl, spread, and thumb opposition scalars into calibrated anatomical axes
          const curlRad = -(sp.z || 0) * mirror;
          const spreadRad = (sp.y || 0) * mirror;
          const opposeRad = sp.x || 0;
          if (axes.isThumb) {
            const qOppose = new THREE.Quaternion().setFromAxisAngle(axes.opposeAxis || axes.curlAxis, opposeRad);
            const qCurl = new THREE.Quaternion().setFromAxisAngle(axes.curlAxis, curlRad);
            const qSpread = new THREE.Quaternion().setFromAxisAngle(axes.spreadAxis, spreadRad);
            this.targetQuats[bone.uuid] = this.restQuats[bone.uuid].clone().multiply(qOppose).multiply(qSpread).multiply(qCurl);
          } else {
            const qTilt = opposeRad ? new THREE.Quaternion().setFromAxisAngle(axes.dirAxis || axes.spreadAxis, opposeRad * mirror) : null;
            const qCurl = new THREE.Quaternion().setFromAxisAngle(axes.curlAxis, curlRad);
            const qSpread = new THREE.Quaternion().setFromAxisAngle(axes.spreadAxis, spreadRad);
            const combined = this.restQuats[bone.uuid].clone().multiply(qSpread).multiply(qCurl);
            if (qTilt) combined.multiply(qTilt);
            this.targetQuats[bone.uuid] = combined;
          }
        } else {
          this._setBoneEuler(bone, sp.x || 0, sp.y || 0, sp.z || 0);
        }
      }
    }
  }

  updateFacialExpressions(state, elapsed, delta, mocapFace = null) {
    if (!this.morphMeshes.length) return;

    this.blinkTimer += delta;
    let blinkWeight = 0;
    if (this.blinkTimer >= this.nextBlinkAt) {
      const t = (this.blinkTimer - this.nextBlinkAt) / 0.16;
      if (t <= 1.0) blinkWeight = Math.sin(t * Math.PI);
      else {
        this.blinkTimer = 0;
        this.nextBlinkAt = 2.4 + Math.random() * 2.4;
      }
    }

    const isTalking = state === 'talk' || state === 'demonstrate' || state === 'teach';
    const blinkL = mocapFace ? Math.max(blinkWeight, mocapFace.blinkL || 0) : blinkWeight;
    const blinkR = mocapFace ? Math.max(blinkWeight, mocapFace.blinkR || 0) : blinkWeight;
    const mouthA = mocapFace
      ? Math.max(mocapFace.jawOpen || 0, isTalking ? Math.max(0, Math.sin(elapsed * 11.5)) * 0.28 : 0)
      : isTalking ? Math.max(0, Math.sin(elapsed * 11.5)) * 0.36 : 0;
    const mouthO = isTalking ? Math.max(0, Math.cos(elapsed * 7.8)) * 0.22 : 0;
    const smile = mocapFace ? (mocapFace.smile ?? 0.2) : (state === 'listen' || state === 'demonstrate' || state === 'teach' ? 0.25 : 0.1);
    const browUp = mocapFace?.browUp || 0;

    this.morphMeshes.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      // VRM morph targets (aaryan.glb)
      if (dict.Head_BlinkL !== undefined) inf[dict.Head_BlinkL] = blinkL;
      if (dict.Head_BlinkR !== undefined) inf[dict.Head_BlinkR] = blinkR;
      if (dict.Head_A !== undefined) inf[dict.Head_A] = mouthA;
      if (dict.Head_O !== undefined) inf[dict.Head_O] = mouthO;
      if (dict.Head_Geo_Fun !== undefined) inf[dict.Head_Geo_Fun] = smile;
      // Ready Player Me / ARKit / Oculus morph targets
      if (dict.eyeBlinkLeft !== undefined) inf[dict.eyeBlinkLeft] = blinkL;
      if (dict.eyeBlinkRight !== undefined) inf[dict.eyeBlinkRight] = blinkR;
      if (dict.jawOpen !== undefined) inf[dict.jawOpen] = mouthA;
      if (dict.mouthOpen !== undefined) inf[dict.mouthOpen] = mouthA;
      if (dict.viseme_aa !== undefined) inf[dict.viseme_aa] = mouthA;
      if (dict.mouthSmileLeft !== undefined) inf[dict.mouthSmileLeft] = smile;
      if (dict.mouthSmileRight !== undefined) inf[dict.mouthSmileRight] = smile;
      if (dict.browInnerUp !== undefined) inf[dict.browInnerUp] = browUp;
    });
  }

  updatePose({
    root,
    state = 'idle',
    elapsed = 0,
    delta = 0.016,
    isDemoPlaying = false,
    demoCycleT = 0,
    signLabel = 'HELLO',
    signId = '',
    poseConfig = null
  }) {
    if (!root || !this.rig) return;

    const r = this.rig;
    const breath = Math.sin(elapsed * 1.9) * 0.014;
    const isSigning = isDemoPlaying || state === 'demonstrate' || state === 'teach';
    const mocap = isSigning ? (sampleMocapClip(signId, demoCycleT) || sampleMocapClip(signLabel, demoCycleT)) : null;

    this.updateFacialExpressions(state, elapsed, delta, mocap?.face || null);

    const chestRest = this.axisProfile?.right?.qChestRestRoot;
    const headRest = this.axisProfile?.right?.qHeadRestRoot;
    const lEyeRest = this.axisProfile?.right?.qLEyeRestRoot;
    const rEyeRest = this.axisProfile?.right?.qREyeRestRoot;
    const idleShiftYaw = Math.sin(elapsed * 0.72) * 0.022;
    const idleShiftRoll = Math.sin(elapsed * 0.54) * 0.014;
    let gazeYaw = Math.sin(elapsed * 0.9) * 0.028;
    let gazePitch = Math.sin(elapsed * 1.4) * 0.018;

    if (isSigning && mocap) {
      if (r.chest) this._setRootRelativeEuler(root, r.chest, chestRest, breath + (mocap.spine[0] || 0), mocap.spine[1] || 0, mocap.spine[2] || 0);
      if (r.head) {
        this._setRootRelativeEuler(root, r.head, headRest, mocap.head[0] || 0, mocap.head[1] || 0, mocap.head[2] || 0);
      }
      gazeYaw += (mocap.rWrist?.[0] || 0) * 0.14;
      gazePitch += (mocap.rWrist?.[1] || 0) * 0.12;

      this._solveArmIK({
        root,
        shoulderBone: r.rShoulder,
        armBone: r.rArm,
        foreBone: r.rForeArm,
        handBone: r.rHand,
        shoulderPos: this.shoulderOffR,
        upperLen: this.upperLenR,
        foreLen: this.foreLenR,
        wristRelTorso: mocap.rWrist,
        fingerDir: mocap.rFingerDir,
        palmNormal: mocap.rPalmNormal,
        isLeft: false
      });
      this._applyFingerRig(r.rFingers, getFingerTargetsFromCurls(mocap.rCurls, false), false);

      if (mocap.lActive) {
        this._solveArmIK({
          root,
          shoulderBone: r.lShoulder,
          armBone: r.lArm,
          foreBone: r.lForeArm,
          handBone: r.lHand,
          shoulderPos: this.shoulderOffL,
          upperLen: this.upperLenL,
          foreLen: this.foreLenL,
          wristRelTorso: mocap.lWrist,
          fingerDir: mocap.lFingerDir,
          palmNormal: mocap.lPalmNormal,
          isLeft: true
        });
        this._applyFingerRig(r.lFingers, getFingerTargetsFromCurls(mocap.lCurls, true), true);
      } else {
        this._solveArmIK({
          root,
          shoulderBone: r.lShoulder,
          armBone: r.lArm,
          foreBone: r.lForeArm,
          handBone: r.lHand,
          shoulderPos: this.shoulderOffL,
          upperLen: this.upperLenL,
          foreLen: this.foreLenL,
          wristRelTorso: [-0.21, -0.45 + breath * 0.2, -0.07],
          fingerDir: [0.05, -0.96, -0.25],
          palmNormal: [1, 0, 0],
          isLeft: true
        });
        this._applyFingerRig(r.lFingers, getFingerTargetSpec({ thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, true), true);
      }
    } else if (isSigning) {
      const ch = getSignChoreography(signLabel, poseConfig, demoCycleT);

      if (r.chest) this._setRootRelativeEuler(root, r.chest, chestRest, breath + ch.spinePitch, idleShiftYaw * 0.5, idleShiftRoll * 0.5);
      if (r.head) {
        this._setRootRelativeEuler(
          root,
          r.head,
          headRest,
          ch.headPitch + Math.sin(elapsed * 3.6) * 0.02,
          ch.headYaw + Math.sin(elapsed * 1.9) * 0.025,
          ch.headRoll + Math.sin(elapsed * 1.5) * 0.015
        );
      }
      gazeYaw += (ch.rWrist?.[0] || 0) * 0.16;
      gazePitch += (ch.rWrist?.[1] || 0) * 0.12;

      this._solveArmIK({
        root,
        shoulderBone: r.rShoulder,
        armBone: r.rArm,
        foreBone: r.rForeArm,
        handBone: r.rHand,
        shoulderPos: this.shoulderOffR,
        upperLen: this.upperLenR,
        foreLen: this.foreLenR,
        wristRelTorso: ch.rWrist,
        fingerDir: ch.rFingerDir,
        palmNormal: ch.rPalmNormal,
        isLeft: false
      });
      this._applyFingerRig(r.rFingers, getFingerTargetSpec(ch.rPose, false), false);

      if (ch.lActive) {
        this._solveArmIK({
          root,
          shoulderBone: r.lShoulder,
          armBone: r.lArm,
          foreBone: r.lForeArm,
          handBone: r.lHand,
          shoulderPos: this.shoulderOffL,
          upperLen: this.upperLenL,
          foreLen: this.foreLenL,
          wristRelTorso: ch.lWrist,
          fingerDir: ch.lFingerDir,
          palmNormal: ch.lPalmNormal,
          isLeft: true
        });
        this._applyFingerRig(r.lFingers, getFingerTargetSpec(ch.lPose, true), true);
      } else {
        this._solveArmIK({
          root,
          shoulderBone: r.lShoulder,
          armBone: r.lArm,
          foreBone: r.lForeArm,
          handBone: r.lHand,
          shoulderPos: this.shoulderOffL,
          upperLen: this.upperLenL,
          foreLen: this.foreLenL,
          wristRelTorso: [-0.21, -0.45 + breath * 0.2, -0.07],
          fingerDir: [0.05, -0.96, -0.25],
          palmNormal: [1, 0, 0],
          isLeft: true
        });
        this._applyFingerRig(r.lFingers, getFingerTargetSpec({ thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, true), true);
      }
    } else if (state === 'talk') {
      const g1 = Math.sin(elapsed * 3.1) * 0.04;
      const g2 = Math.cos(elapsed * 2.4) * 0.035;
      if (r.chest) this._setRootRelativeEuler(root, r.chest, chestRest, breath + 0.02, Math.sin(elapsed * 1.6) * 0.025, 0);
      if (r.head) {
        this._setRootRelativeEuler(root, r.head, headRest, Math.sin(elapsed * 4.4) * 0.04, Math.sin(elapsed * 2.1) * 0.055, Math.sin(elapsed * 1.7) * 0.02);
      }

      this._solveArmIK({
        root,
        shoulderBone: r.rShoulder,
        armBone: r.rArm,
        foreBone: r.rForeArm,
        handBone: r.rHand,
        shoulderPos: this.shoulderOffR,
        upperLen: this.upperLenR,
        foreLen: this.foreLenR,
        wristRelTorso: [0.18 + g1, -0.18 + g2, -0.22],
        fingerDir: [-0.25, 0.55, -0.78],
        palmNormal: [-0.5, 0.7, -0.4],
        isLeft: false
      });
      this._applyFingerRig(r.rFingers, getFingerTargetSpec({ thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, false), false);

      this._solveArmIK({
        root,
        shoulderBone: r.lShoulder,
        armBone: r.lArm,
        foreBone: r.lForeArm,
        handBone: r.lHand,
        shoulderPos: this.shoulderOffL,
        upperLen: this.upperLenL,
        foreLen: this.foreLenL,
        wristRelTorso: [-0.21, -0.43 - g2, -0.11],
        fingerDir: [0.15, -0.6, -0.75],
        palmNormal: [0.85, 0.2, -0.4],
        isLeft: true
      });
      this._applyFingerRig(r.lFingers, getFingerTargetSpec({ thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, true), true);
    } else {
      const isListen = state === 'listen';
      if (r.chest) this._setRootRelativeEuler(root, r.chest, chestRest, breath + (isListen ? 0.04 : 0.01), idleShiftYaw, idleShiftRoll);
      if (r.head) {
        const pitch = isListen
          ? 0.04 + Math.max(0, Math.sin(elapsed * 4.2)) * 0.1
          : Math.sin(elapsed * 1.1) * 0.018;
        const yaw = isListen ? 0.035 : Math.sin(elapsed * 0.75) * 0.035;
        const roll = isListen ? 0.05 : Math.sin(elapsed * 0.55) * 0.015;
        this._setRootRelativeEuler(root, r.head, headRest, pitch, yaw, roll);
      }
      if (isListen) { gazeYaw *= 0.4; gazePitch = 0.02; }

      const sway = Math.sin(elapsed * 1.3) * 0.012;
      this._solveArmIK({
        root,
        shoulderBone: r.rShoulder,
        armBone: r.rArm,
        foreBone: r.rForeArm,
        handBone: r.rHand,
        shoulderPos: this.shoulderOffR,
        upperLen: this.upperLenR,
        foreLen: this.foreLenR,
        wristRelTorso: [0.21 + idleShiftRoll * 0.25, -0.45 + sway, -0.07],
        fingerDir: [-0.05, -0.96, -0.25],
        palmNormal: [-1, 0, 0],
        isLeft: false
      });
      this._applyFingerRig(r.rFingers, getFingerTargetSpec({ thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, false), false);

      this._solveArmIK({
        root,
        shoulderBone: r.lShoulder,
        armBone: r.lArm,
        foreBone: r.lForeArm,
        handBone: r.lHand,
        shoulderPos: this.shoulderOffL,
        upperLen: this.upperLenL,
        foreLen: this.foreLenL,
        wristRelTorso: [-0.21 + idleShiftRoll * 0.25, -0.45 - sway, -0.07],
        fingerDir: [0.05, -0.96, -0.25],
        palmNormal: [1, 0, 0],
        isLeft: true
      });
      this._applyFingerRig(r.lFingers, getFingerTargetSpec({ thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, true), true);
    }

    // Animate eye bones for natural learner eye contact & micro-glances (even on morph-free GLBs)
    const clampedEyeYaw = Math.max(-0.08, Math.min(0.08, gazeYaw));
    const clampedEyePitch = Math.max(-0.05, Math.min(0.05, gazePitch));
    if (r.lEye && lEyeRest) this._setRootRelativeEuler(root, r.lEye, lEyeRest, clampedEyePitch, clampedEyeYaw, 0);
    if (r.rEye && rEyeRest) this._setRootRelativeEuler(root, r.rEye, rEyeRest, clampedEyePitch, clampedEyeYaw, 0);

    const alpha = 1 - Math.exp(-11.5 * Math.min(delta, 0.05));
    root.traverse((node) => {
      if (this.targetQuats[node.uuid]) {
        node.quaternion.slerp(this.targetQuats[node.uuid], alpha);
      }
    });
  }
}
