// js/three-mentor-stage.js — Three.js GLB 3D Mentor Stage (with Procedural VRM Sign Animator + Fallback)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { VrmSignAnimator } from './vrm-sign-animator.js';
import { setupStudioSceneAndLights, upgradeModelMaterialsForRealism } from './three-studio-lighting.js';

const STATE_CONFIG = {
  listen: {
    bobAmp: 0.015,
    bobSpeed: 2.1,
    yawAmp: 0.04,
    scaleMul: 1.0,
    rimColor: 0x34d399,
    rimIntensity: 1.25,
    animKeywords: ['idle', 'listen', 'breathe', 'stand']
  },
  talk: {
    bobAmp: 0.022,
    bobSpeed: 6.2,
    yawAmp: 0.075,
    scaleMul: 1.015,
    rimColor: 0x38bdf8,
    rimIntensity: 1.75,
    animKeywords: ['talk', 'speak', 'chat', 'greeting']
  },
  teach: {
    bobAmp: 0.028,
    bobSpeed: 3.4,
    yawAmp: 0.11,
    scaleMul: 1.025,
    rimColor: 0xfbbf24,
    rimIntensity: 1.6,
    animKeywords: ['teach', 'sign', 'wave', 'demo', 'action', 'explain']
  }
};

export class ThreeMentorStage {
  constructor(containerEl, { onFallback = null } = {}) {
    this.containerEl = containerEl;
    this.onFallback = typeof onFallback === 'function' ? onFallback : null;

    this.state = 'listen';
    this.modelSrc = '';
    this.disposed = false;
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Interactive pointer & tap state
    this.pointerTarget = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };
    this.pokeImpulse = { yaw: 0, pitch: 0 };

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.rootGroup = null;
    this.activeModel = null;
    this.baseModelScale = 1;
    this.rimLight = null;

    // Animation & VRM procedural skeletal animator
    this.mixer = null;
    this.actions = [];
    this.activeAction = null;
    this.mouthMorphs = [];
    this.animator = new VrmSignAnimator();
    this.activeSignLabel = 'HELLO';
    this.activePoseConfig = { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', motion: 'wave' };
    this.teachTimer = 0;
    this._disposeStudioLights = null;

    // Loaders
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onResize = this._handleResize.bind(this);
    this._animate = this._animate.bind(this);
  }

  mount({ modelSrc = '' } = {}) {
    if (!this.containerEl || this.disposed) return false;
    this.modelSrc = modelSrc;

    try {
      const width = Math.max(180, this.containerEl.clientWidth || 260);
      const height = Math.max(180, this.containerEl.clientHeight || 224);

      this.scene = new THREE.Scene();
      this.scene.userData.__sanketFrontHookAttached = true;

      this.camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
      this.camera.position.set(0, 0.12, 2.75);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height);
      this._disposeStudioLights = setupStudioSceneAndLights(this.renderer, this.scene);

      this.containerEl.innerHTML = '';
      this.containerEl.appendChild(this.renderer.domElement);

      this.rootGroup = new THREE.Group();
      this.scene.add(this.rootGroup);

      this.setAsset({ modelSrc: this.modelSrc });
      this.setState(this.state);

      this.containerEl.addEventListener('pointermove', this._onPointerMove);
      this.containerEl.addEventListener('pointerleave', this._onPointerLeave);
      this.containerEl.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('resize', this._onResize);

      this._animate();
      return true;
    } catch {
      this.onFallback?.();
      return false;
    }
  }

  _clearActiveModel() {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    this.actions = [];
    this.activeAction = null;
    this.mouthMorphs = [];

    if (this.activeModel && this.rootGroup) {
      this.rootGroup.remove(this.activeModel);
      this.activeModel.traverse((node) => {
        if (node.isMesh) {
          node.geometry?.dispose();
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach((m) => {
            m?.map?.dispose();
            m?.dispose();
          });
        }
      });
      this.activeModel = null;
    }
  }

  setAsset({ modelSrc = '' } = {}) {
    this.modelSrc = modelSrc;

    if (!this.rootGroup) return;

    if (!this.modelSrc) {
      this.onFallback?.();
      return;
    }

    this.gltfLoader.load(
      this.modelSrc,
      (gltf) => {
        if (this.disposed || !this.rootGroup) return;
        this._clearActiveModel();

        const model = gltf.scene;
        upgradeModelMaterialsForRealism(model);
        model.position.set(0, 0, 0);
        model.rotation.set(0, 0, 0);
        model.scale.setScalar(1);
        model.updateMatrixWorld(true);

        // Orient avatar front-facing (+Z toward camera) using head/eye check
        let headObj = null;
        let eyeObj = null;
        model.traverse((node) => {
          if (node.isSkinnedMesh) node.frustumCulled = false;
          const n = (node.name || '').toLowerCase().replace(/^mixamorig:?/, '').replace(/_\d+$/, '');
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
            model.rotation.y = Math.PI;
            model.updateMatrixWorld(true);
          }
        }

        // Normalize scale & frame stomach-to-headroom cleanly
        const box = new THREE.Box3().setFromObject(model, true);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const fitScale = 1.72 / maxDim;
        model.scale.setScalar(fitScale);
        model.position.set(
          -center.x * fitScale,
          -box.min.y * fitScale,
          -center.z * fitScale
        );
        model.updateMatrixWorld(true);

        const finalBox = new THREE.Box3().setFromObject(model, true);
        const finalCenter = new THREE.Vector3();
        finalBox.getCenter(finalCenter);
        model.position.x -= finalCenter.x;
        model.position.z -= finalCenter.z;
        model.updateMatrixWorld(true);

        if (this.camera && !finalBox.isEmpty()) {
          const totalH = Math.max(0.5, finalBox.max.y - finalBox.min.y);
          const stomachY = finalBox.min.y + totalH * 0.48;
          const topHeadY = finalBox.max.y + totalH * 0.08;
          const targetY = (stomachY + topHeadY) * 0.5;
          const visH = topHeadY - stomachY;
          const fovRad = THREE.MathUtils.degToRad(this.camera.fov || 32);
          const camDist = visH / (2 * Math.tan(fovRad * 0.5));
          this.camera.position.set(0, targetY, camDist);
          this.camera.lookAt(0, targetY, 0);
        }

        this.animator.calibrate(model);

        // Only use embedded clips if rig calibration found no humanoid arm bones
        if (!this.animator?.rig?.rArm && Array.isArray(gltf.animations) && gltf.animations.length > 0) {
          this.mixer = new THREE.AnimationMixer(model);
          this.actions = gltf.animations.map((clip) => ({
            name: clip.name.toLowerCase(),
            action: this.mixer.clipAction(clip)
          }));
        }

        this.baseModelScale = 1;
        this.activeModel = model;
        this.rootGroup.add(model);
        this._playClipForState(this.state);
      },
      undefined,
      () => {
        // If GLB fails to load, delegate cleanly to SVG/UI fallback
        this._clearActiveModel();
        this.onFallback?.();
      }
    );
  }

  _playClipForState(state) {
    if (!this.actions.length) return;
    const cfg = STATE_CONFIG[state] || STATE_CONFIG.listen;

    const matched =
      this.actions.find((a) => cfg.animKeywords.some((kw) => a.name.includes(kw))) ||
      this.actions[0];

    if (!matched || matched.action === this.activeAction) return;

    matched.action.reset().fadeIn(0.25).play();
    if (this.activeAction) {
      this.activeAction.fadeOut(0.25);
    }
    this.activeAction = matched.action;
  }

  setSign(label = 'HELLO', poseConfig = null) {
    this.activeSignLabel = String(label || 'HELLO').toUpperCase();
    if (poseConfig) this.activePoseConfig = poseConfig;
    this.teachTimer = 0;
  }

  setState(nextState = 'listen') {
    const valid = ['listen', 'talk', 'teach'];
    this.state = valid.includes(nextState) ? nextState : 'listen';
    const cfg = STATE_CONFIG[this.state] || STATE_CONFIG.listen;

    if (this.rimLight) {
      this.rimLight.color.setHex(cfg.rimColor);
      this.rimLight.intensity = cfg.rimIntensity;
    }

    this._playClipForState(this.state);
  }

  interactWithUser() {
    this.pokeImpulse.yaw = (Math.random() > 0.5 ? 1 : -1) * 0.18;
    this.pokeImpulse.pitch = -0.08;
  }

  _handlePointerMove(e) {
    const rect = this.containerEl?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    this.pointerTarget.x = Math.max(-1, Math.min(1, nx));
    this.pointerTarget.y = Math.max(-1, Math.min(1, ny));
  }

  _handlePointerLeave() {
    this.pointerTarget.x = 0;
    this.pointerTarget.y = 0;
  }

  _handlePointerDown() {
    this.interactWithUser();
  }

  _handleResize() {
    if (!this.containerEl || !this.renderer || !this.camera || this.disposed) return;
    const width = Math.max(180, this.containerEl.clientWidth || 260);
    const height = Math.max(180, this.containerEl.clientHeight || 224);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  _animate() {
    if (this.disposed || !this.renderer || !this.scene || !this.camera) return;
    this.rafId = requestAnimationFrame(this._animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += delta;
    if (this.mixer) this.mixer.update(delta);

    const cfg = STATE_CONFIG[this.state] || STATE_CONFIG.listen;

    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * 0.08;
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * 0.08;

    this.pokeImpulse.yaw *= 0.9;
    this.pokeImpulse.pitch *= 0.9;

    if (this.activeModel && this.animator?.rig && !this.actions.length) {
      this.teachTimer = (this.teachTimer + delta * 0.45) % 1.0;
      this.animator.updatePose({
        root: this.activeModel,
        state: this.state,
        elapsed: this.elapsed,
        delta,
        isDemoPlaying: this.state === 'teach',
        demoCycleT: this.teachTimer,
        signLabel: this.activeSignLabel,
        poseConfig: this.activePoseConfig
      });
    }

    if (this.rootGroup) {
      const bobY = Math.sin(this.elapsed * cfg.bobSpeed) * (cfg.bobAmp * 0.4);
      const stateYaw = Math.sin(this.elapsed * (cfg.bobSpeed * 0.6)) * (cfg.yawAmp * 0.5);

      this.rootGroup.position.y = bobY;
      this.rootGroup.rotation.y = this.pointerSmooth.x * 0.25 + stateYaw + this.pokeImpulse.yaw;
      this.rootGroup.rotation.x = this.pointerSmooth.y * 0.1 + this.pokeImpulse.pitch;
      this.rootGroup.rotation.z = -this.pointerSmooth.x * 0.02;

      const s = this.rootGroup.scale.x;
      const nextS = s + (cfg.scaleMul - s) * 0.1;
      this.rootGroup.scale.setScalar(nextS);
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);

    this.containerEl?.removeEventListener('pointermove', this._onPointerMove);
    this.containerEl?.removeEventListener('pointerleave', this._onPointerLeave);
    this.containerEl?.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('resize', this._onResize);

    this._clearActiveModel();
    this._disposeStudioLights?.();
    this._disposeStudioLights = null;
    this.dracoLoader?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
  }
}