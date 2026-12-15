// js/onnx-sequence-engine.js — Safe sequence engine helper for practice.html
const frameBuffer = [];
const MAX_FRAMES = 30;

export async function initOnnxSequenceEngine() {
  return { ready: true, mode: 'landmark-fallback' };
}

export async function pushFrameAndPredict(landmarks) {
  if (Array.isArray(landmarks) && landmarks.length > 0) {
    frameBuffer.push(landmarks);
    if (frameBuffer.length > MAX_FRAMES) {
      frameBuffer.shift();
    }
  }
  return null;
}

export function resetSequenceBuffer() {
  frameBuffer.length = 0;
}