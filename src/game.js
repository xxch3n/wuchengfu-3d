import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SoundEngine } from "./audio.js";

const sound = new SoundEngine();

// DOM
const canvas = document.getElementById("game-canvas");
const loadingScreen = document.getElementById("loading-screen");
const loadingFill = document.getElementById("loading-fill");
const loadingStatus = document.getElementById("loading-status");
const titleScreen = document.getElementById("title-screen");
const startBtn = document.getElementById("start-btn");
const hud = document.getElementById("hud");
const zoneSeal = document.getElementById("zone-seal");
const zoneName = document.getElementById("zone-name");
const zoneSub = document.getElementById("zone-sub");
const objectivePill = document.getElementById("objective-pill");
const relicCountEl = document.getElementById("relic-count");
const audioBtn = document.getElementById("audio-btn");
const audioLabel = document.getElementById("audio-label");
const dpadToggleBtn = document.getElementById("dpad-toggle-btn");
const reticle = document.getElementById("reticle");
const interactPrompt = document.getElementById("interact-prompt");
const interactText = document.getElementById("interact-text");
const poemToast = document.getElementById("poem-toast");
const toastSeal = document.getElementById("toast-seal");
const toastTitle = document.getElementById("toast-title");
const toastQuote = document.getElementById("toast-quote");
const mobileControls = document.getElementById("mobile-controls");
const mobileInteractBtn = document.getElementById("mobile-interact-btn");
const endingScreen = document.getElementById("ending-screen");
const statTime = document.getElementById("stat-time");
const statRelics = document.getElementById("stat-relics");
const statMechs = document.getElementById("stat-mechs");
const roamBtn = document.getElementById("roam-btn");
const restartBtn = document.getElementById("restart-btn");

// Three.js Renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#5a3e28");
scene.fog = new THREE.FogExp2("#7c5636", 0.0115);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.12, 260);
camera.rotation.order = "YXZ";

// Post-processing (gentle bloom for golden embers, relics & sunset horizon)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.26,
  0.55,
  0.88
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Lighting (殘陽黃埃：低角度暮色夕陽 + 高反差長影)
const hemiLight = new THREE.HemisphereLight("#f2be8a", "#2b1f16", 0.55);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight("#ffac5c", 4.4);
sunLight.position.set(24, 15, -78);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 190;
sunLight.shadow.camera.left = -36;
sunLight.shadow.camera.right = 36;
sunLight.shadow.camera.top = 36;
sunLight.shadow.camera.bottom = -36;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

// Subtle cool-warm twilight fill so shadowed masonry keeps fine normal detail
const fillLight = new THREE.DirectionalLight("#8a7368", 0.28);
fillLight.position.set(-20, 14, 35);
scene.add(fillLight);

// Soft radial canvas textures for realistic flame sprites & bokeh dust motes
function createSoftFlameTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 96;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 62, 3, 32, 56, 30);
  g.addColorStop(0.0, "rgba(255, 248, 210, 1.0)");
  g.addColorStop(0.32, "rgba(255, 178, 72, 0.9)");
  g.addColorStop(0.68, "rgba(224, 78, 24, 0.36)");
  g.addColorStop(1.0, "rgba(180, 40, 10, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 96);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createSoftDustTexture() {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0.0, "rgba(255, 224, 168, 0.9)");
  g.addColorStop(0.5, "rgba(232, 184, 118, 0.35)");
  g.addColorStop(1.0, "rgba(232, 184, 118, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Brazier warm point lights + soft additive teardrop flame sprites (match Blender bowls)
const brazierLights = [];
const brazierPositions = [
  [-3.6, 1.56, -2.5], [3.6, 1.56, -2.5],
  [-3.6, 1.56, -16.5], [3.6, 1.56, -16.5],
  [-3.6, 1.56, -28], [3.6, 1.56, -28],
  [-3.6, 1.56, -45], [3.6, 1.56, -45],
  [-3.4, 1.56, -76], [3.4, 1.56, -76],
  [-3.8, 5.66, -107], [3.8, 5.66, -107]
];
const flameTex = createSoftFlameTexture();
for (const [bx, by, bz] of brazierPositions) {
  const pl = new THREE.PointLight("#ff8c3a", 5.2, 16, 1.65);
  pl.position.set(bx, by + 0.35, bz);
  scene.add(pl);
  const smat = new THREE.SpriteMaterial({
    map: flameTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const flame = new THREE.Sprite(smat);
  flame.position.set(bx, by + 0.14, bz);
  flame.scale.set(0.68, 0.96, 1);
  scene.add(flame);
  brazierLights.push({ light: pl, flame, phase: Math.random() * 10 });
}

// Lodestone cyan gate glow
const magLight = new THREE.PointLight("#5fd9f5", 1.1, 14, 1.5);
magLight.position.set(0, 3.2, -50.2);
scene.add(magLight);

// Floating atmospheric yellow dust motes (黃埃漫天 — 柔光圓點非方塊)
const DUST_COUNT = 580;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST_COUNT * 3);
for (let i = 0; i < DUST_COUNT; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 42;
  dustPos[i * 3 + 1] = 0.3 + Math.random() * 11;
  dustPos[i * 3 + 2] = 10 - Math.random() * 130;
}
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dustMat = new THREE.PointsMaterial({
  map: createSoftDustTexture(),
  color: "#f0c888",
  size: 0.28,
  transparent: true,
  opacity: 0.58,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const dustParticles = new THREE.Points(dustGeo, dustMat);
scene.add(dustParticles);

// Zones metadata
const ZONES = [
  { id: "gate", seal: "壹", name: "漕渠南關", zMin: -20, quote: "柂以漕渠，軸以崑崗，重江複關之澳。" },
  { id: "market", seal: "貳", name: "鹽銅舊市", zMin: -46, quote: "孳貨鹽田，鏟利銅山。才力雄富，士馬精妍。" },
  { id: "magnet", seal: "參", name: "磁石殘關", zMin: -60, quote: "製磁石以禦衝，糊頳壤以飛文。" },
  { id: "well", seal: "肆", name: "澤葵枯井", zMin: -92, quote: "澤葵依井，荒葛罥塗……白楊早落，塞草前衰。" },
  { id: "summit", seal: "伍", name: "孤城高臺", zMin: -130, quote: "邊風急兮城上寒，井逕滅兮丘隴殘。" }
];

// Game State
const state = {
  mode: "loading", // loading | title | playing | ending
  elapsed: 0,
  yaw: 0,
  pitch: -0.02,
  pos: new THREE.Vector3(0, 1.72, 4.5),
  headBob: 0,
  relics: new Set(),
  gateOpen: false,
  gateProgress: 0,
  wellMirageActive: false,
  wellMirageTimer: 0,
  endingTriggered: false,
  activeZone: null,
  dpadVisible: false
};

let ironPortcullis = null;
let portcullisBaseY = 0;

// Interactables (5 Relics + 2 Mechanisms + Finale Guqin)
const interactables = [];

function createRelicMesh(colorHex, emissiveHex, shape = "octa") {
  let geo;
  if (shape === "coin") geo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16);
  else if (shape === "crystal") geo = new THREE.OctahedronGeometry(0.28, 0);
  else if (shape === "pin") geo = new THREE.ConeGeometry(0.12, 0.65, 8);
  else geo = new THREE.DodecahedronGeometry(0.25, 0);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.75,
    metalness: 0.8,
    roughness: 0.22
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  if (shape === "coin") mesh.rotation.x = Math.PI * 0.5;
  const light = new THREE.PointLight(emissiveHex, 2.6, 8, 1.6);
  mesh.add(light);
  scene.add(mesh);
  return mesh;
}

// 幻影舞閣（澤葵古井觸發後短暫浮現：薰歇燼滅）
const mirageGroup = new THREE.Group();
mirageGroup.position.set(0, 1.6, -76);
mirageGroup.visible = false;
const mirageMat = new THREE.MeshBasicMaterial({
  color: "#ffd685",
  transparent: true,
  opacity: 0,
  wireframe: false
});
const mPillarGeo = new THREE.CylinderGeometry(0.12, 0.14, 3.2, 8);
for (const [mx, mz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
  const p = new THREE.Mesh(mPillarGeo, mirageMat);
  p.position.set(mx, 1.6, mz);
  mirageGroup.add(p);
}
const mRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.4, 4), mirageMat);
mRoof.position.set(0, 3.8, 0);
mRoof.rotation.y = Math.PI * 0.25;
mirageGroup.add(mRoof);
const mDancer = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.36, 1.5, 10), mirageMat);
mDancer.position.set(0, 0.85, 0);
mirageGroup.add(mDancer);
scene.add(mirageGroup);

function setupInteractables() {
  // Remove old meshes if restarting
  for (const it of interactables) {
    if (it.mesh) scene.remove(it.mesh);
  }
  interactables.length = 0;

  const r1 = createRelicMesh("#d9a84e", "#ff9b3d", "coin");
  r1.position.set(-6.5, 1.38, -13);
  interactables.push({
    id: "coin", kind: "relic", label: "拾取 銅山古幣",
    seal: "銅", title: "銅山古幣", quote: "鏟利銅山，才力雄富。",
    pos: new THREE.Vector3(-6.5, 1.2, -13), radius: 3.0, mesh: r1, baseY: 1.38, done: false
  });

  const r2 = createRelicMesh("#e8f2f5", "#9ad9f0", "crystal");
  r2.position.set(7.0, 1.35, -32);
  interactables.push({
    id: "salt", kind: "relic", label: "拾取 鹽田晶石",
    seal: "鹽", title: "鹽田晶石", quote: "孳貨鹽田，車掛轊，人駕肩。",
    pos: new THREE.Vector3(7.0, 1.2, -32), radius: 3.0, mesh: r2, baseY: 1.35, done: false
  });

  const r3 = createRelicMesh("#52c7db", "#2ed8ff", "crystal");
  r3.position.set(-5.5, 1.35, -42);
  interactables.push({
    id: "magnet_shard", kind: "relic", label: "拾取 磁石殘片",
    seal: "磁", title: "磁石殘片", quote: "製磁石以禦衝——持往前方磁石門。",
    pos: new THREE.Vector3(-5.5, 1.2, -42), radius: 3.0, mesh: r3, baseY: 1.35, done: false
  });

  // 機關一：磁石門
  const pedOrb = createRelicMesh("#2ea8c7", "#4fe3ff", "octa");
  pedOrb.position.set(0, 1.65, -49.5);
  interactables.push({
    id: "lodestone_mech", kind: "mech", label: "引動 磁石門",
    seal: "關", title: "磁石禦衝", quote: "磁力震盪，鐵閘轟然升起！",
    pos: new THREE.Vector3(0, 1.2, -49.5), radius: 3.4, mesh: pedOrb, baseY: 1.65, done: false
  });

  // 機關二：澤葵枯井
  const wellOrb = createRelicMesh("#f2ca6b", "#ffb940", "octa");
  wellOrb.position.set(0, 1.55, -76);
  wellOrb.scale.setScalar(0.65);
  interactables.push({
    id: "well_mech", kind: "mech", label: "拂埃 照澤葵井",
    seal: "夢", title: "薰歇燼滅", quote: "歌堂舞閣幻影浮現，旋即光沉響絕。",
    pos: new THREE.Vector3(0, 1.2, -76), radius: 3.8, mesh: wellOrb, baseY: 1.55, done: false
  });

  // Relic 4 (hidden until well mirage triggered)
  const r4 = createRelicMesh("#f0d8a8", "#ffd470", "pin");
  r4.position.set(0.9, 1.55, -74.3);
  r4.visible = false;
  interactables.push({
    id: "hairpin", kind: "relic", label: "拾取 妙姬玉簪",
    seal: "簪", title: "妙姬玉簪", quote: "東都妙姬，南國麗人，蕙心紈質。",
    pos: new THREE.Vector3(0.9, 1.2, -74.3), radius: 3.4, mesh: r4, baseY: 1.55, done: false, hidden: true
  });

  // Relic 5 / Finale: 斷弦古琴
  const r5 = createRelicMesh("#c8934c", "#ffcb6b", "coin");
  r5.position.set(0, 5.45, -107);
  interactables.push({
    id: "guqin", kind: "finale", label: "撫奏 斷弦古琴",
    seal: "歌", title: "蕪城之歌", quote: "邊風急兮城上寒，千齡兮萬代，共盡兮何言！",
    pos: new THREE.Vector3(0, 5.2, -107), radius: 3.6, mesh: r5, baseY: 5.45, done: false
  });
}

// Toast helper
let toastTimer = null;
function showToast(seal, title, quote, ms = 5200) {
  toastSeal.textContent = seal;
  toastTitle.textContent = title;
  toastQuote.textContent = quote;
  poemToast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => poemToast.classList.remove("visible"), ms);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function updateObjective() {
  if (!state.relics.has("magnet_shard") && !state.gateOpen) {
    objectivePill.textContent = "尋獲「磁石殘片」以開啟前方磁石城門";
  } else if (!state.gateOpen) {
    objectivePill.textContent = "前往磁石城門，按 E / 互動 升起鐵閘";
  } else if (!state.wellMirageActive && !state.relics.has("hairpin")) {
    objectivePill.textContent = "前往中央「澤葵古井」拂埃尋訪麗人遺簪";
  } else if (!state.relics.has("guqin")) {
    objectivePill.textContent = "登臨石階高臺，撫奏「斷弦古琴」迎向終章";
  } else {
    objectivePill.textContent = "五遺珍已成，自由漫步殘陽廣陵";
  }
}

function refreshRelicUI() {
  relicCountEl.textContent = `${state.relics.size} / 5`;
  updateObjective();
}

// Load Assets (Sky Panorama + Blender GLB)
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();

const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();

async function loadAssets() {
  loadingFill.style.width = "30%";
  loadingStatus.textContent = "載入殘陽黃埃天幕貼圖…";

  await new Promise((resolve) => {
    texLoader.load(
      "assets/sky_dusk.jpg",
      (tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        const envRT = pmrem.fromEquirectangular(tex);
        scene.environment = envRT.texture;
        scene.background = tex;
        resolve();
      },
      undefined,
      () => resolve()
    );
  });

  loadingFill.style.width = "60%";
  loadingStatus.textContent = "載入 Blender 建構之廣陵古城 (.glb)…";

  await new Promise((resolve, reject) => {
    gltfLoader.load(
      "assets/wucheng_ruins.glb",
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = obj.name !== "TerrainFloor";
            obj.receiveShadow = true;
            if (obj.material) {
              if (obj.material.normalMap) {
                obj.material.normalScale?.set(1.85, 1.85);
              }
              if (obj.name === "VermilionWalls") {
                // Desaturate slightly into authentic ancient weathered terracotta/dust
                obj.material.color?.setHex(0xb8a395);
                obj.material.roughness = 0.9;
              }
              if (obj.name === "TerrainFloor") {
                obj.material.color?.setHex(0xcabca8);
              }
              obj.material.needsUpdate = true;
            }
            if (obj.name === "IronPortcullis") {
              ironPortcullis = obj;
              portcullisBaseY = obj.position.y;
            }
          }
        });
        scene.add(root);
        resolve();
      },
      (xhr) => {
        if (xhr.total > 0) {
          loadingFill.style.width = `${60 + Math.round((xhr.loaded / xhr.total) * 35)}%`;
        }
      },
      (err) => {
        console.error("GLB Load Error:", err);
        loadingStatus.textContent = "模型載入失敗，請確認透過 啟動遊戲.bat 開啟";
        reject(err);
      }
    );
  });

  loadingFill.style.width = "100%";
  setupInteractables();
  refreshRelicUI();

  // Detect touch device to auto-show D-Pad when playing
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  state.dpadVisible = isTouch;

  setTimeout(() => {
    loadingScreen.classList.add("hidden");
    titleScreen.classList.remove("hidden");
    state.mode = "title";
  }, 350);
}

// Input handling
const keys = new Set();
const touchMove = { forward: false, backward: false, left: false, right: false };

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === "e" && state.mode === "playing") {
    tryInteract();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

// Mouse look (Pointer lock on desktop click + drag fallback)
let isLookDragging = false;
let lastLookX = 0;
let lastLookY = 0;

canvas.addEventListener("click", () => {
  if (state.mode !== "playing") return;
  if (!state.dpadVisible && document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.();
  }
});

document.addEventListener("mousemove", (e) => {
  if (state.mode !== "playing") return;
  if (document.pointerLockElement === canvas) {
    state.yaw -= e.movementX * 0.0022;
    state.pitch = Math.max(-1.05, Math.min(1.05, state.pitch - e.movementY * 0.0022));
  } else if (isLookDragging) {
    state.yaw -= (e.clientX - lastLookX) * 0.004;
    state.pitch = Math.max(-1.05, Math.min(1.05, state.pitch - (e.clientY - lastLookY) * 0.004));
    lastLookX = e.clientX;
    lastLookY = e.clientY;
  }
});

canvas.addEventListener("mousedown", (e) => {
  if (state.mode !== "playing") return;
  isLookDragging = true;
  lastLookX = e.clientX;
  lastLookY = e.clientY;
});
window.addEventListener("mouseup", () => (isLookDragging = false));

// Touch look on right half of screen
let lookTouchId = null;
let touchX = 0;
let touchY = 0;
canvas.addEventListener("touchstart", (e) => {
  if (state.mode !== "playing") return;
  for (const t of e.changedTouches) {
    if (t.clientX > window.innerWidth * 0.32 && lookTouchId === null) {
      lookTouchId = t.identifier;
      touchX = t.clientX;
      touchY = t.clientY;
    }
  }
}, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (state.mode !== "playing" || lookTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      state.yaw -= (t.clientX - touchX) * 0.0052;
      state.pitch = Math.max(-1.0, Math.min(1.0, state.pitch - (t.clientY - touchY) * 0.0045));
      touchX = t.clientX;
      touchY = t.clientY;
    }
  }
}, { passive: true });
canvas.addEventListener("touchend", (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) lookTouchId = null;
  }
});

// Mobile D-pad hold bindings
document.querySelectorAll(".dpad-btn").forEach((btn) => {
  const dir = btn.dataset.dir;
  const down = (e) => {
    e.preventDefault();
    touchMove[dir] = true;
    btn.classList.add("active");
    sound.init();
  };
  const up = (e) => {
    e.preventDefault();
    touchMove[dir] = false;
    btn.classList.remove("active");
  };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
});

// Terrain height & collisions
function getGroundHeight(z) {
  if (z >= -92) return 0;
  if (z <= -101) return 4.08;
  return ((Math.abs(z) - 92) / 9.0) * 4.08;
}

function clampPosition(p) {
  // Corridor width limits matching Blender walls
  let halfW = 10.6;
  if (p.z < -60 && p.z > -92) halfW = 12.2;
  if (p.z <= -92 && p.z > -101) halfW = 4.2;
  if (p.z <= -101) halfW = 9.0;
  p.x = Math.max(-halfW, Math.min(halfW, p.x));
  p.z = Math.max(-112.2, Math.min(6.2, p.z));

  // South Gate piers at Z = -6.5 (opening X in -2.7..2.7)
  if (Math.abs(p.z + 6.5) < 2.5 && Math.abs(p.x) > 2.65) {
    p.z = p.z > -6.5 ? -4.0 : -9.0;
  }

  // Lodestone Gate wall at Z = -52
  if (Math.abs(p.z + 52.0) < 2.6) {
    if (!state.gateOpen || Math.abs(p.x) > 2.45) {
      p.z = p.z > -52.0 ? -49.4 : -54.6;
    }
  }

  // Ancient Well center collision
  const dwx = p.x;
  const dwz = p.z + 76.0;
  const dWell = Math.hypot(dwx, dwz);
  if (dWell < 2.05) {
    p.x = (dwx / (dWell || 1)) * 2.05;
    p.z = -76.0 + (dwz / (dWell || 1)) * 2.05;
  }
}

// Interaction lookup & trigger
let nearestInteract = null;

function findNearestInteractable() {
  let best = null;
  let bestDist = Infinity;
  for (const it of interactables) {
    if (it.done || it.hidden) continue;
    const d = Math.hypot(state.pos.x - it.pos.x, state.pos.z - it.pos.z);
    if (d <= it.radius && d < bestDist) {
      best = it;
      bestDist = d;
    }
  }
  return best;
}

function tryInteract() {
  const it = findNearestInteractable();
  if (!it) return;
  sound.init();

  if (it.id === "lodestone_mech") {
    if (!state.relics.has("magnet_shard")) {
      showToast("門", "磁石城門", "尚缺「磁石殘片」，請先於舊市左側石臺尋獲。");
      return;
    }
    it.done = true;
    if (it.mesh) it.mesh.visible = false;
    state.gateOpen = true;
    sound.playLodestoneGate();
    showToast(it.seal, it.title, it.quote);
    updateObjective();
    return;
  }

  if (it.id === "well_mech") {
    it.done = true;
    if (it.mesh) it.mesh.visible = false;
    state.wellMirageActive = true;
    state.wellMirageTimer = 9.0;
    mirageGroup.visible = true;
    const pin = interactables.find((x) => x.id === "hairpin");
    if (pin) {
      pin.hidden = false;
      pin.mesh.visible = true;
    }
    sound.playMirageWell();
    showToast(it.seal, it.title, it.quote);
    updateObjective();
    return;
  }

  if (it.kind === "relic") {
    it.done = true;
    if (it.mesh) it.mesh.visible = false;
    state.relics.add(it.id);
    sound.playRelicPickup();
    showToast(it.seal, it.title, it.quote);
    refreshRelicUI();
    return;
  }

  if (it.kind === "finale") {
    it.done = true;
    if (it.mesh) it.mesh.visible = false;
    state.relics.add(it.id);
    refreshRelicUI();
    triggerEnding();
  }
}

interactPrompt.addEventListener("click", tryInteract);
mobileInteractBtn.addEventListener("click", tryInteract);

function triggerEnding() {
  state.mode = "ending";
  state.endingTriggered = true;
  document.exitPointerLock?.();
  sound.playGuqinFinale();
  const mechs = (state.gateOpen ? 1 : 0) + (state.wellMirageActive ? 1 : 0);
  statTime.textContent = formatTime(state.elapsed);
  statRelics.textContent = `${state.relics.size} / 5`;
  statMechs.textContent = `${mechs} / 2`;
  reticle.classList.add("hidden");
  interactPrompt.classList.add("hidden");
  mobileControls.classList.add("hidden");
  showToast("歌", "蕪城之歌", "千齡兮萬代，共盡兮何言！", 5000);
  setTimeout(() => {
    endingScreen.classList.remove("hidden");
  }, 1500);
}

// Start / Reset / Toggles
startBtn.addEventListener("click", () => {
  sound.init();
  sound.playZoneBell();
  titleScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  state.mode = "playing";
  state.pos.set(0, 1.72, 4.5);
  state.yaw = 0;
  state.pitch = -0.02;
  showToast("壹", "漕渠南關", "沿殘陽大道向前，尋訪廣陵五遺珍。", 5200);
});

audioBtn.addEventListener("click", () => {
  const next = !sound.enabled;
  sound.setEnabled(next);
  audioLabel.textContent = next ? "音" : "靜";
});

dpadToggleBtn.addEventListener("click", () => {
  state.dpadVisible = !state.dpadVisible;
  mobileControls.classList.toggle("hidden", !state.dpadVisible || state.mode !== "playing");
});

roamBtn.addEventListener("click", () => {
  endingScreen.classList.add("hidden");
  reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  state.mode = "playing";
});

restartBtn.addEventListener("click", () => {
  endingScreen.classList.add("hidden");
  state.elapsed = 0;
  state.relics.clear();
  state.gateOpen = false;
  state.gateProgress = 0;
  state.wellMirageActive = false;
  state.wellMirageTimer = 0;
  mirageGroup.visible = false;
  if (ironPortcullis) ironPortcullis.position.y = portcullisBaseY;
  state.pos.set(0, 1.72, 4.5);
  state.yaw = 0;
  state.pitch = -0.02;
  state.activeZone = null;
  setupInteractables();
  refreshRelicUI();
  reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  state.mode = "playing";
  sound.playZoneBell();
});

// Resize
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Main Loop
let lastT = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const time = now * 0.001;

  // Flicker braziers (soft sprite flames)
  for (const b of brazierLights) {
    const f = 1 + Math.sin(time * 9.5 + b.phase) * 0.14 + Math.sin(time * 18 + b.phase) * 0.07;
    b.light.intensity = 5.2 * f;
    b.flame.scale.set(0.64 + (f - 1) * 0.4, 0.92 * f, 1);
  }

  // Float dust particles
  const dp = dustGeo.attributes.position.array;
  for (let i = 0; i < DUST_COUNT; i++) {
    dp[i * 3] -= dt * 0.65;
    dp[i * 3 + 1] += Math.sin(time + i) * dt * 0.12;
    if (dp[i * 3] < -22) dp[i * 3] = 22;
  }
  dustGeo.attributes.position.needsUpdate = true;

  // Rotate & bob relics
  for (const it of interactables) {
    if (it.mesh && it.mesh.visible) {
      it.mesh.rotation.y += dt * 1.4;
      it.mesh.position.y = it.baseY + Math.sin(time * 2.5 + it.pos.z) * 0.12;
    }
  }

  // Animate Lodestone Portcullis rising
  if (state.gateOpen && state.gateProgress < 1) {
    state.gateProgress = Math.min(1, state.gateProgress + dt * 0.45);
    if (ironPortcullis) {
      ironPortcullis.position.y = portcullisBaseY + state.gateProgress * 6.2;
    }
    magLight.intensity = 2.8 + Math.sin(time * 12) * 0.8;
  }

  // Animate Well Mirage (薰歇燼滅)
  if (state.wellMirageTimer > 0) {
    state.wellMirageTimer = Math.max(0, state.wellMirageTimer - dt);
    mirageGroup.rotation.y += dt * 0.35;
    const alpha = state.wellMirageTimer < 2.2 ? state.wellMirageTimer / 2.2 : Math.min(1, (9.0 - state.wellMirageTimer) * 1.2);
    mirageMat.opacity = alpha * 0.42;
    if (state.wellMirageTimer <= 0) mirageGroup.visible = false;
  }

  // Camera modes
  if (state.mode === "title" || state.mode === "loading") {
    // Cinematic sweeping shot over the dusk avenue
    camera.position.set(Math.sin(time * 0.18) * 3.8, 3.2 + Math.sin(time * 0.25) * 0.35, 3.5 - Math.sin(time * 0.12) * 4.0);
    camera.lookAt(0, 3.2, -52);
  } else if (state.mode === "ending") {
    camera.position.lerp(new THREE.Vector3(0, 6.4, -104), dt * 0.8);
    camera.lookAt(0, 5.2, -135);
  } else if (state.mode === "playing") {
    state.elapsed += dt;
    zoneSub.textContent = formatTime(state.elapsed);

    // Move vector from WASD / Arrows / Mobile D-Pad
    let fwd = 0;
    let strafe = 0;
    if (keys.has("w") || keys.has("arrowup") || touchMove.forward) fwd += 1;
    if (keys.has("s") || keys.has("arrowdown") || touchMove.backward) fwd -= 1;
    if (keys.has("d") || keys.has("arrowright") || touchMove.right) strafe += 1;
    if (keys.has("a") || keys.has("arrowleft") || touchMove.left) strafe -= 1;

    const moving = fwd !== 0 || strafe !== 0;
    if (moving) {
      const speed = keys.has("shift") ? 7.6 : 5.2;
      const len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;
      const sin = Math.sin(state.yaw);
      const cos = Math.cos(state.yaw);
      state.pos.x += (-sin * fwd + cos * strafe) * speed * dt;
      state.pos.z += (-cos * fwd - sin * strafe) * speed * dt;
      clampPosition(state.pos);
      state.headBob += dt * 9.5;
    }

    const groundY = getGroundHeight(state.pos.z);
    const bobOffset = moving ? Math.sin(state.headBob) * 0.055 : 0;
    state.pos.y += (groundY + 1.72 + bobOffset - state.pos.y) * Math.min(1, dt * 12);

    camera.position.copy(state.pos);
    camera.rotation.set(state.pitch, state.yaw, 0);
    sound.updateFootstep(dt, moving);

    // Zone transition
    const zObj = ZONES.find((z) => state.pos.z >= z.zMin) || ZONES[ZONES.length - 1];
    if (zObj.id !== state.activeZone) {
      state.activeZone = zObj.id;
      zoneSeal.textContent = zObj.seal;
      zoneName.textContent = zObj.name;
      if (state.elapsed > 1.5) {
        sound.playZoneBell();
        showToast(zObj.seal, zObj.name, zObj.quote);
      }
    }

    // Interact prompt
    nearestInteract = findNearestInteractable();
    if (nearestInteract) {
      interactText.textContent = nearestInteract.label;
      interactPrompt.classList.remove("hidden");
      mobileInteractBtn.textContent = nearestInteract.kind === "relic" ? "拾取" : "互動";
      mobileInteractBtn.classList.remove("hidden");
    } else {
      interactPrompt.classList.add("hidden");
      mobileInteractBtn.classList.add("hidden");
    }
  }

  composer.render();
}

loadAssets().catch(() => {});
requestAnimationFrame(animate);
