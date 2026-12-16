// js/three-studio-lighting.js — Realistic Studio PBR Environment & Unlit-to-Lit Material Upgrade
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function setupStudioSceneAndLights(renderer, scene) {
  if (!renderer || !scene) return () => {};

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let envTarget = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const room = new RoomEnvironment();
    envTarget = pmrem.fromScene(room, 0.04);
    scene.environment = envTarget.texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.55;
    room.dispose();
    pmrem.dispose();
  } catch {
    // Fallback gracefully on restricted WebGL contexts
  }

  const hemiLight = new THREE.HemisphereLight(0xfff9f5, 0x3b185f, 0.85);
  hemiLight.position.set(0, 3, 1.5);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff6ed, 1.65);
  keyLight.position.set(1.25, 2.35, 2.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 8;
  keyLight.shadow.camera.left = -1.2;
  keyLight.shadow.camera.right = 1.2;
  keyLight.shadow.camera.top = 1.4;
  keyLight.shadow.camera.bottom = -1.0;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xeef6ff, 0.72);
  fillLight.position.set(-1.35, 1.35, 2.1);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xf3e8ff, 0.68);
  rimLight.position.set(-0.6, 1.8, -2.2);
  scene.add(rimLight);

  return () => {
    if (envTarget) {
      envTarget.dispose();
      envTarget = null;
    }
    scene.environment = null;
  };
}

export function upgradeModelMaterialsForRealism(root) {
  if (!root) return;

  root.traverse((node) => {
    if (!node.isMesh) return;
    const meshName = String(node.name || '').toLowerCase();
    const isTransparentMesh = meshName.includes('transparent') || meshName.includes('hair');

    node.castShadow = !isTransparentMesh;
    node.receiveShadow = !isTransparentMesh;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    const upgraded = mats.map((mat) => {
      if (!mat) return mat;

      const matName = String(mat.name || meshName).toLowerCase();
      const isHeadOrSkin = matName.includes('head') || matName.includes('skin') || matName.includes('body');
      const isCloth = matName.includes('cloth') || matName.includes('shirt') || matName.includes('pant');

      if (mat.isMeshBasicMaterial) {
        const std = new THREE.MeshStandardMaterial({
          name: mat.name,
          color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
          map: mat.map || null,
          alphaMap: mat.alphaMap || null,
          alphaTest: mat.alphaTest || 0,
          transparent: Boolean(mat.transparent),
          opacity: typeof mat.opacity === 'number' ? mat.opacity : 1,
          side: mat.side ?? THREE.FrontSide,
          depthWrite: mat.depthWrite !== false,
          roughness: isHeadOrSkin ? 0.72 : isCloth ? 0.86 : 0.55,
          metalness: 0.02,
          envMapIntensity: 0.45
        });
        if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
        mat.dispose();
        return std;
      }

      if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
        if (isHeadOrSkin && mat.roughness > 0.85) mat.roughness = 0.72;
        if (isCloth && mat.roughness < 0.75) mat.roughness = 0.85;
        mat.envMapIntensity = 0.48;
        mat.needsUpdate = true;
      }
      return mat;
    });

    node.material = Array.isArray(node.material) ? upgraded : upgraded[0];
  });
}
