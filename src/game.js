import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SoundEngine } from "./audio.js";

const sound = new SoundEngine();

// DOM Elements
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
const cluesBtn = document.getElementById("clues-btn");
const relicCountEl = document.getElementById("relic-count");
const dpadToggleBtn = document.getElementById("dpad-toggle-btn");
const audioBtn = document.getElementById("audio-btn");
const audioLabel = document.getElementById("audio-label");
const pauseBtn = document.getElementById("pause-btn");
const pauseScreen = document.getElementById("pause-screen");
const pauseStats = document.getElementById("pause-stats");
const resumeBtn = document.getElementById("resume-btn");
const pauseRestartBtn = document.getElementById("pause-restart-btn");
const exitTitleBtn = document.getElementById("exit-title-btn");
const cluesDrawer = document.getElementById("clues-drawer");
const closeCluesBtn = document.getElementById("close-clues-btn");
const cluesList = document.getElementById("clues-list");
const reticle = document.getElementById("reticle");
const interactPrompt = document.getElementById("interact-prompt");
const interactText = document.getElementById("interact-text");
const poemToast = document.getElementById("poem-toast");
const toastSeal = document.getElementById("toast-seal");
const toastTitle = document.getElementById("toast-title");
const toastQuote = document.getElementById("toast-quote");
const mobileControls = document.getElementById("mobile-controls");
const mobileInteractBtn = document.getElementById("mobile-interact-btn");
const mobileInteractLabel = document.getElementById("mobile-interact-label");
const holdRingFg = document.getElementById("hold-ring-fg");
const endingScreen = document.getElementById("ending-screen");
const statTime = document.getElementById("stat-time");
const statRelics = document.getElementById("stat-relics");
const statMechs = document.getElementById("stat-mechs");
const roamBtn = document.getElementById("roam-btn");
const restartBtn = document.getElementById("restart-btn");

// Renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#5a3e28");
scene.fog = new THREE.FogExp2("#7b5535", 0.0102);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.08, 280);
camera.rotation.order = "YXZ";
scene.add(camera); // Important so attached first-person hand renders!

// Post-processing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.24, 0.55, 0.88);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Lighting (殘陽黃埃：低角度夕陽、高反差長影)
const hemiLight = new THREE.HemisphereLight("#f4c290", "#2c1f16", 0.58);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight("#ffae5e", 4.5);
sunLight.position.set(28, 16, -88);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 6;
sunLight.shadow.camera.far = 220;
sunLight.shadow.camera.left = -42;
sunLight.shadow.camera.right = 42;
sunLight.shadow.camera.top = 42;
sunLight.shadow.camera.bottom = -42;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight("#8a7468", 0.32);
fillLight.position.set(-22, 14, 38);
scene.add(fillLight);

// ============================================================================
// First-Person Sculpted Sleeve & Hand Viewmodel (attached to camera)
// ============================================================================
const handRig = new THREE.Group();
handRig.position.set(0.32, -0.32, -0.52);
camera.add(handRig);

const sleeveMat = new THREE.MeshStandardMaterial({ color: "#2b2420", roughness: 0.88 });
const cuffMat = new THREE.MeshStandardMaterial({ color: "#8c3c2e", roughness: 0.72 });
const skinMat = new THREE.MeshStandardMaterial({ color: "#d6b090", roughness: 0.65 });

const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.36, 12), sleeveMat);
forearm.rotation.x = Math.PI * 0.44;
forearm.rotation.z = 0.16;
forearm.position.set(0.05, -0.04, 0.12);
handRig.add(forearm);

const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.05, 12), cuffMat);
cuff.rotation.x = Math.PI * 0.44;
cuff.rotation.z = 0.16;
cuff.position.set(0.025, 0.0, -0.03);
handRig.add(cuff);

const palmGroup = new THREE.Group();
palmGroup.position.set(0.0, 0.015, -0.08);
handRig.add(palmGroup);

const palm = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.032, 0.092), skinMat);
palmGroup.add(palm);

const fingers = [];
for (let i = 0; i < 4; i++) {
  const fGroup = new THREE.Group();
  fGroup.position.set(-0.027 + i * 0.018, 0.004, -0.045);
  const seg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.058), skinMat);
  seg.position.set(0, 0, -0.026);
  fGroup.add(seg);
  palmGroup.add(fGroup);
  fingers.push(fGroup);
}
const thumbGroup = new THREE.Group();
thumbGroup.position.set(-0.042, 0.0, -0.01);
thumbGroup.rotation.y = 0.55;
const thumbSeg = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.018, 0.052), skinMat);
thumbSeg.position.set(0, 0, -0.022);
thumbGroup.add(thumbSeg);
palmGroup.add(thumbGroup);

// Held relic preview slot inside the palm
const heldSlot = new THREE.Group();
heldSlot.position.set(0, 0.055, -0.055);
palmGroup.add(heldSlot);

let handAnim = { reach: 0, reachVel: 0, holdTimer: 0, mode: "idle" };

function triggerHandPickup(colorHex) {
  handAnim.mode = "pickup";
  handAnim.holdTimer = 1.35;
  while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]);
  const preview = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.048, 0),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.25 })
  );
  heldSlot.add(preview);
}

// ============================================================================
// Soft Flame Sprites, Dust Motes & Falling Autumn Poplar Leaves
// ============================================================================
function createSoftFlameTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 96;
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
  c.width = 32; c.height = 32;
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

const brazierLights = [];
const brazierPositions = [
  [-3.6, 1.54, -2.5], [3.6, 1.54, -2.5],
  [-3.6, 1.54, -16.5], [3.6, 1.54, -16.5],
  [-3.6, 1.54, -29], [3.6, 1.54, -29],
  [-3.6, 1.54, -47], [3.6, 1.54, -47],
  [-3.6, 1.54, -86], [3.6, 1.54, -86],
  [-4.2, 6.22, -124], [4.2, 6.22, -124]
];
const flameTex = createSoftFlameTexture();
for (const [bx, by, bz] of brazierPositions) {
  const pl = new THREE.PointLight("#ff8c3a", 4.8, 16, 1.65);
  pl.position.set(bx, by + 0.35, bz);
  scene.add(pl);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({
    map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  flame.position.set(bx, by + 0.14, bz);
  flame.scale.set(0.66, 0.92, 1);
  scene.add(flame);
  brazierLights.push({ light: pl, flame, phase: Math.random() * 10 });
}

const magLight = new THREE.PointLight("#5fd9f5", 0.7, 16, 1.5);
magLight.position.set(0, 3.4, -54);
scene.add(magLight);

// Yellow dust motes
const DUST_COUNT = 560;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST_COUNT * 3);
for (let i = 0; i < DUST_COUNT; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 48;
  dustPos[i * 3 + 1] = 0.3 + Math.random() * 12;
  dustPos[i * 3 + 2] = 10 - Math.random() * 145;
}
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dustParticles = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  map: createSoftDustTexture(), color: "#f0c888", size: 0.28, transparent: true, opacity: 0.52, depthWrite: false, blending: THREE.AdditiveBlending
}));
scene.add(dustParticles);

// Falling autumn poplar leaves (白楊早落)
const leafFallGeo = new THREE.PlaneGeometry(0.18, 0.24);
const leafFallMat = new THREE.MeshBasicMaterial({ color: "#b88a3e", side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
const fallingLeaves = [];
for (let i = 0; i < 42; i++) {
  const m = new THREE.Mesh(leafFallGeo, leafFallMat);
  m.position.set((Math.random() - 0.5) * 32, 1 + Math.random() * 11, -12 - Math.random() * 110);
  m.userData = { speed: 0.7 + Math.random() * 0.6, sway: Math.random() * 6.28 };
  scene.add(m);
  fallingLeaves.push(m);
}

// ============================================================================
// Zones, Game State, Relics & 4 Multi-Step Mechanisms
// ============================================================================
const ZONES = [
  { id: "gate", seal: "壹", name: "漕渠南關", zMin: -22, quote: "柂以漕渠，軸以崑崗，重江複關之澳。" },
  { id: "market", seal: "貳", name: "鹽銅舊市", zMin: -50, quote: "孳貨鹽田，鏟利銅山。才力雄富，士馬精妍。" },
  { id: "magnet", seal: "參", name: "磁石殘關", zMin: -66, quote: "製磁石以禦衝，糊頳壤以飛文。" },
  { id: "plaza", seal: "肆", name: "荒城枯林", zMin: -106, quote: "澤葵依井，荒葛罥塗……白楊早落，塞草前衰。" },
  { id: "summit", seal: "伍", name: "孤城高臺", zMin: -140, quote: "邊風急兮城上寒，井逕滅兮丘隴殘。" }
];

const RUNE_ORDER = ["rune_right", "rune_left", "rune_center"]; // 右 → 左 → 中

const state = {
  mode: "loading", // loading | title | playing | paused | ending
  elapsed: 0,
  yaw: 0,
  pitch: -0.02,
  pos: new THREE.Vector3(0, 1.72, 4.5),
  headBob: 0,
  relics: new Set(),
  runeSequence: [],
  gateOpen: false,
  gateProgress: 0,
  wellHold: 0,
  wellMirageActive: false,
  wellMirageTimer: 0,
  guqinStep: 0,
  endingTriggered: false,
  activeZone: null,
  dpadVisible: false
};

let ironPortcullis = null;
let portcullisBaseY = 0;

// Ornate golden mirage above the ancient well
const mirageGroup = new THREE.Group();
mirageGroup.position.set(0, 1.7, -86);
mirageGroup.visible = false;
const mirageMat = new THREE.MeshBasicMaterial({ color: "#ffd685", transparent: true, opacity: 0 });
for (const [mx, mz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 8), mirageMat);
  p.position.set(mx, 1.6, mz);
  mirageGroup.add(p);
}
const mRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.5, 4), mirageMat);
mRoof.position.set(0, 3.9, 0);
mRoof.rotation.y = Math.PI * 0.25;
mirageGroup.add(mRoof);
const mDancer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.38, 1.55, 10), mirageMat);
mDancer.position.set(0, 0.85, 0);
mirageGroup.add(mDancer);
scene.add(mirageGroup);

// Subtle antique relic mesh builder (NO huge glowing beacon spheres!)
function buildAntiqueMesh(kind, colorHex) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex, metalness: 0.72, roughness: 0.28, emissive: colorHex, emissiveIntensity: 0.18
  });
  let core;
  if (kind === "coin") {
    core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), mat);
    core.rotation.x = Math.PI * 0.5;
  } else if (kind === "crystal") {
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), mat);
  } else if (kind === "box") {
    core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.24), mat);
  } else if (kind === "pin") {
    core = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.44, 8), mat);
    core.rotation.z = 0.65;
  } else {
    core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), mat);
  }
  core.castShadow = true;
  group.add(core);
  // Very subtle short-range metallic glint only noticeable up close
  const glint = new THREE.PointLight(colorHex, 0.75, 4.2, 2.0);
  glint.position.set(0, 0.15, 0);
  group.add(glint);
  scene.add(group);
  return group;
}

const interactables = [];

function setupInteractables() {
  for (const it of interactables) {
    if (it.mesh) scene.remove(it.mesh);
  }
  interactables.length = 0;

  // 7 Subtle Relics tucked inside side courtyards, behind walls, and ruins
  const addRelic = (id, title, seal, quote, clue, x, y, z, shape, color) => {
    const m = buildAntiqueMesh(shape, color);
    m.position.set(x, y, z);
    interactables.push({
      id, kind: "relic", label: `拾取 ${title}`, seal, title, quote, clue,
      color, pos: new THREE.Vector3(x, y, z), radius: 2.8, mesh: m, baseY: y, done: false
    });
  };

  addRelic("coin", "銅山古幣", "銅", "鏟利銅山，才力雄富。", "南關左側殘牆之後，青銅殘鼎之側。", -12.2, 1.05, -14.5, "coin", "#c89b4b");
  addRelic("salt", "鹽田晶石", "鹽", "孳貨鹽田，車掛轊，人駕肩。", "舊市右側飛簷廢亭陰影中。", 11.4, 1.12, -33.0, "crystal", "#cfe4eb");
  addRelic("magnet_shard", "磁石殘片", "磁", "製磁石以禦衝——持往磁石門三柱陣。", "舊市左側斷牆密室，須繞過殘碑尋得。", -12.8, 1.12, -43.5, "crystal", "#55b8cf");
  addRelic("step_jade", "殘玉步搖", "玉", "歌堂舞閣之基，昔日繁華盡化塵埃。", "古林左側倒塌舞閣石柱旁。", -12.6, 0.92, -78.0, "pin", "#d9c9a3");
  addRelic("lacquer_box", "漆木殘盒", "盒", "內書提示：澤葵古井須長按拂拭方現舊影。", "古林右側荒壇殘鼎後之石龕。", 12.8, 1.56, -92.0, "box", "#a84638");

  const pinMesh = buildAntiqueMesh("pin", "#e8d29c");
  pinMesh.position.set(1.1, 1.25, -84.6);
  pinMesh.visible = false;
  interactables.push({
    id: "hairpin", kind: "relic", label: "拾取 妙姬玉簪", seal: "簪",
    title: "妙姬玉簪", quote: "東都妙姬，南國麗人，蕙心紈質。", clue: "長按拂拭中央澤葵古井，幻影消散時浮現。",
    color: "#e8d29c", pos: new THREE.Vector3(1.1, 1.1, -84.6), radius: 3.1, mesh: pinMesh, baseY: 1.25, done: false, hidden: true
  });

  // Mechanism 1: 3 Lodestone Rune Obelisks (Order: 右 → 左 → 中)
  const obelisks = [
    { id: "rune_left", x: -3.8, label: "引動 左石柱" },
    { id: "rune_center", x: 0.0, label: "引動 中石柱" },
    { id: "rune_right", x: 3.8, label: "引動 右石柱" }
  ];
  for (const ob of obelisks) {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color: "#3d6a78", emissive: "#1c4a59", emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.25 })
    );
    orb.position.set(ob.x, 2.55, -51.5);
    scene.add(orb);
    interactables.push({
      id: ob.id, kind: "rune", label: ob.label,
      pos: new THREE.Vector3(ob.x, 1.2, -51.5), radius: 2.9, mesh: orb, baseY: 2.55, done: false
    });
  }

  // Clue stele for Magnet Gate order (right -> left -> center)
  const steleOrb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: "#c9b386", transparent: true, opacity: 0.5 }));
  steleOrb.position.set(-10.8, 2.2, -35.5);
  scene.add(steleOrb);
  interactables.push({
    id: "clue_stele", kind: "clue", label: "閱讀 廣陵殘碑",
    seal: "碑", title: "廣陵殘碑", quote: "「欲啟磁石之關，當先右、次左、終中。」",
    pos: new THREE.Vector3(-10.8, 1.2, -35.5), radius: 3.0, mesh: steleOrb, baseY: 2.2, done: false
  });

  // Mechanism 2: Ancient Well Hold-to-Brush (澤葵古井)
  const wellGlow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.12, 24), new THREE.MeshBasicMaterial({ color: "#d9b066", transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
  wellGlow.rotation.x = -Math.PI * 0.5;
  wellGlow.position.set(0, 1.26, -86);
  scene.add(wellGlow);
  interactables.push({
    id: "well_mech", kind: "hold", label: "長按拂埃 照澤葵井",
    seal: "夢", title: "薰歇燼滅", quote: "藻扃黼帳浮現片刻，旋即光沉響絕。",
    pos: new THREE.Vector3(0, 1.2, -86), radius: 3.7, mesh: wellGlow, baseY: 1.26, done: false
  });

  // Mechanism 4 / Relic 7 Finale: 斷弦古琴 (4 plucks)
  const qinMesh = buildAntiqueMesh("box", "#b88a4a");
  qinMesh.position.set(0, 5.88, -124);
  qinMesh.scale.set(0.75, 0.55, 0.75);
  interactables.push({
    id: "guqin", kind: "guqin", label: "撫奏 斷弦古琴 (1/4)",
    seal: "歌", title: "斷弦古琴", quote: "邊風急兮城上寒，千齡兮萬代，共盡兮何言！", clue: "登臨高臺，連撫四弦迎向終章。",
    color: "#d9ab62", pos: new THREE.Vector3(0, 5.2, -124), radius: 3.8, mesh: qinMesh, baseY: 5.88, done: false
  });
}

function getSolvedMechs() {
  return (state.gateOpen ? 1 : 0) + (state.wellMirageActive ? 1 : 0) + (state.relics.has("lacquer_box") ? 1 : 0) + (state.guqinStep >= 4 ? 1 : 0);
}

// UI Helpers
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

function refreshCluesUI() {
  relicCountEl.textContent = `${state.relics.size} / 7`;
  cluesList.innerHTML = "";
  const list = interactables.filter((it) => it.kind === "relic" || it.kind === "guqin");
  for (const it of list) {
    const done = state.relics.has(it.id);
    const el = document.createElement("div");
    el.className = `clue-item${done ? " done" : ""}`;
    el.innerHTML = `
      <div class="clue-head">
        <span>${done ? it.title : `${it.seal}・未尋得`}</span>
        <span class="clue-status">${done ? "已得" : "待尋"}</span>
      </div>
      <p class="clue-text">${done ? it.quote : `線索：${it.clue}`}</p>
    `;
    cluesList.appendChild(el);
  }
  updateObjective();
}

function updateObjective() {
  if (!state.relics.has("magnet_shard") && !state.gateOpen) {
    objectivePill.textContent = "尋訪「磁石殘片」與「廣陵殘碑」以開啟磁石關";
  } else if (!state.gateOpen) {
    objectivePill.textContent = `依序引動三石柱開啟鐵閘（已亮 ${state.runeSequence.length}/3）`;
  } else if (!state.wellMirageActive) {
    objectivePill.textContent = "探索古林兩側遺跡，並長按拂拭「澤葵古井」";
  } else if (state.guqinStep < 4) {
    objectivePill.textContent = `登臨高臺撫奏「斷弦古琴」（${state.guqinStep}/4）`;
  } else {
    objectivePill.textContent = "七遺珍已覽，自由漫步殘陽廣陵";
  }
}

// Assets Load
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();

async function loadAssets() {
  loadingFill.style.width = "28%";
  await new Promise((resolve) => {
    texLoader.load("assets/sky_dusk.jpg", (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      scene.environment = pmrem.fromEquirectangular(tex).texture;
      scene.background = tex;
      resolve();
    }, undefined, () => resolve());
  });

  loadingFill.style.width = "55%";
  loadingStatus.textContent = "載入 Blender 高精古城與樹葉貼圖 (.glb)…";
  await new Promise((resolve, reject) => {
    gltfLoader.load("assets/wucheng_ruins.glb", (gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = obj.name !== "TerrainFloor" && obj.name !== "PoplarLeaves";
          obj.receiveShadow = true;
          if (obj.material) {
            if (obj.material.normalMap) obj.material.normalScale?.set(1.85, 1.85);
            if (obj.name === "VermilionWalls") {
              obj.material.color?.setHex(0xb8a395);
              obj.material.roughness = 0.9;
            }
            if (obj.name === "PoplarLeaves") {
              obj.material.alphaTest = 0.35;
              obj.material.transparent = true;
              obj.material.side = THREE.DoubleSide;
              obj.material.depthWrite = true;
            }
            obj.material.needsUpdate = true;
          }
          if (obj.name === "IronPortcullis") {
            ironPortcullis = obj;
            portcullisBaseY = obj.position.y;
          }
        }
      });
      scene.add(gltf.scene);
      resolve();
    }, (xhr) => {
      if (xhr.total > 0) loadingFill.style.width = `${55 + Math.round((xhr.loaded / xhr.total) * 42)}%`;
    }, (err) => reject(err));
  });

  loadingFill.style.width = "100%";
  setupInteractables();
  refreshCluesUI();

  // Auto-show large touch controls on phones AND iPads (incl. iPadOS desktop UA)
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  state.dpadVisible = isTouch;

  setTimeout(() => {
    loadingScreen.classList.add("hidden");
    titleScreen.classList.remove("hidden");
    state.mode = "title";
  }, 300);
}

// Input & Controls
const keys = new Set();
const touchMove = { forward: false, backward: false, left: false, right: false };
let isHoldingInteract = false;

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "escape" && (state.mode === "playing" || state.mode === "paused")) {
    togglePause();
    return;
  }
  keys.add(k);
  if (k === "e" && state.mode === "playing") {
    isHoldingInteract = true;
    tryInteractTap();
  }
});
window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === "e") isHoldingInteract = false;
});

let isLookDragging = false;
let lastLookX = 0, lastLookY = 0;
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
  isLookDragging = true; lastLookX = e.clientX; lastLookY = e.clientY;
});
window.addEventListener("mouseup", () => (isLookDragging = false));

let lookTouchId = null, touchX = 0, touchY = 0;
canvas.addEventListener("touchstart", (e) => {
  if (state.mode !== "playing") return;
  for (const t of e.changedTouches) {
    if (t.clientX > window.innerWidth * 0.34 && lookTouchId === null) {
      lookTouchId = t.identifier; touchX = t.clientX; touchY = t.clientY;
    }
  }
}, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (state.mode !== "playing" || lookTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      state.yaw -= (t.clientX - touchX) * 0.0052;
      state.pitch = Math.max(-1.0, Math.min(1.0, state.pitch - (t.clientY - touchY) * 0.0045));
      touchX = t.clientX; touchY = t.clientY;
    }
  }
}, { passive: true });
canvas.addEventListener("touchend", (e) => {
  for (const t of e.changedTouches) if (t.identifier === lookTouchId) lookTouchId = null;
});

document.querySelectorAll(".dpad-btn").forEach((btn) => {
  const dir = btn.dataset.dir;
  const down = (e) => { e.preventDefault(); touchMove[dir] = true; btn.classList.add("active"); sound.init(); };
  const up = (e) => { e.preventDefault(); touchMove[dir] = false; btn.classList.remove("active"); };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
});

mobileInteractBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  isHoldingInteract = true;
  tryInteractTap();
});
mobileInteractBtn.addEventListener("pointerup", () => (isHoldingInteract = false));
mobileInteractBtn.addEventListener("pointerleave", () => (isHoldingInteract = false));
mobileInteractBtn.addEventListener("pointercancel", () => (isHoldingInteract = false));
interactPrompt.addEventListener("click", tryInteractTap);

// Collisions & Height
function getGroundHeight(z) {
  if (z >= -106) return 0;
  if (z <= -117) return 4.65;
  return ((Math.abs(z) - 106) / 11.0) * 4.65;
}

function clampPosition(p) {
  let halfW = 14.8;
  if (p.z < -22 && p.z >= -50) halfW = 15.8;
  if (p.z < -62 && p.z >= -106) halfW = 16.8;
  if (p.z < -106 && p.z > -117) halfW = 4.6;
  if (p.z <= -117) halfW = 10.2;
  p.x = Math.max(-halfW, Math.min(halfW, p.x));
  p.z = Math.max(-129.4, Math.min(6.2, p.z));

  // South Gate piers at Z = -6.5
  if (Math.abs(p.z + 6.5) < 2.5 && Math.abs(p.x) > 2.7) {
    p.z = p.z > -6.5 ? -4.0 : -9.0;
  }
  // Lodestone Gate at Z = -56
  if (Math.abs(p.z + 56.0) < 2.7) {
    if (!state.gateOpen || Math.abs(p.x) > 2.55) {
      p.z = p.z > -56.0 ? -53.3 : -58.7;
    }
  }
  // Ancient Well at (0, -86)
  const dwx = p.x, dwz = p.z + 86.0;
  const dw = Math.hypot(dwx, dwz);
  if (dw < 2.2) {
    p.x = (dwx / (dw || 1)) * 2.2;
    p.z = -86.0 + (dwz / (dw || 1)) * 2.2;
  }
}

// Interactions
function findNearest() {
  let best = null, bd = Infinity;
  for (const it of interactables) {
    if (it.done || it.hidden) continue;
    const d = Math.hypot(state.pos.x - it.pos.x, state.pos.z - it.pos.z);
    if (d <= it.radius && d < bd) { best = it; bd = d; }
  }
  return best;
}

function resetRunesVisual() {
  for (const id of ["rune_left", "rune_center", "rune_right"]) {
    const it = interactables.find((x) => x.id === id);
    if (it) {
      it.done = false;
      it.mesh.material.color.set("#3d6a78");
      it.mesh.material.emissive.set("#1c4a59");
      it.mesh.material.emissiveIntensity = 0.5;
    }
  }
}

function tryInteractTap() {
  if (state.mode !== "playing") return;
  const it = findNearest();
  if (!it) return;
  sound.init();

  if (it.kind === "clue") {
    showToast(it.seal, it.title, it.quote, 6200);
    sound.playZoneBell();
    return;
  }

  if (it.kind === "rune") {
    if (!state.relics.has("magnet_shard")) {
      showToast("磁", "磁石三柱陣", "尚缺「磁石殘片」，請先於舊市左側殘牆內尋獲。");
      return;
    }
    const expected = RUNE_ORDER[state.runeSequence.length];
    handAnim.mode = "reach";
    handAnim.holdTimer = 0.5;
    if (it.id === expected) {
      it.done = true;
      it.mesh.material.color.set("#7ef0ff");
      it.mesh.material.emissive.set("#3ce2ff");
      it.mesh.material.emissiveIntensity = 1.6;
      state.runeSequence.push(it.id);
      sound.playRuneChime(state.runeSequence.length - 1);
      if (state.runeSequence.length === 3) {
        state.gateOpen = true;
        sound.playLodestoneGate();
        showToast("關", "磁石禦衝", "三柱共鳴，玄鐵閘門轟然升起！");
      } else {
        showToast("符", "磁力共鳴", `已引動 ${state.runeSequence.length} / 3 石柱。`, 2400);
      }
      updateObjective();
    } else {
      state.runeSequence = [];
      resetRunesVisual();
      sound.playRuneWrong();
      showToast("誤", "順序錯亂", "殘碑銘曰：先右、次左、終中。", 3600);
      updateObjective();
    }
    return;
  }

  if (it.kind === "relic") {
    it.done = true;
    it.mesh.visible = false;
    state.relics.add(it.id);
    triggerHandPickup(it.color);
    sound.playRelicPickup();
    showToast(it.seal, it.title, it.quote, 5600);
    refreshCluesUI();
    return;
  }

  if (it.kind === "guqin") {
    const lines = ["邊風急兮城上寒，", "井逕滅兮丘隴殘。", "千齡兮萬代，", "共盡兮何言！"];
    handAnim.mode = "reach";
    handAnim.holdTimer = 0.65;
    sound.playGuqinString(state.guqinStep);
    showToast("歌", `撫弦 ${state.guqinStep + 1}/4`, lines[state.guqinStep], 4200);
    state.guqinStep += 1;
    it.label = `撫奏 斷弦古琴 (${Math.min(4, state.guqinStep + 1)}/4)`;
    updateObjective();
    if (state.guqinStep >= 4) {
      it.done = true;
      it.mesh.visible = false;
      state.relics.add(it.id);
      refreshCluesUI();
      triggerEnding();
    }
  }
}

function triggerEnding() {
  state.mode = "ending";
  state.endingTriggered = true;
  document.exitPointerLock?.();
  statTime.textContent = formatTime(state.elapsed);
  statRelics.textContent = `${state.relics.size} / 7`;
  statMechs.textContent = `${getSolvedMechs()} / 4`;
  reticle.classList.add("hidden");
  interactPrompt.classList.add("hidden");
  mobileControls.classList.add("hidden");
  cluesDrawer.classList.add("hidden");
  setTimeout(() => endingScreen.classList.remove("hidden"), 1500);
}

// Pause / Exit Menu
function togglePause() {
  if (state.mode === "playing") {
    state.mode = "paused";
    document.exitPointerLock?.();
    pauseStats.textContent = `已尋獲遺珍 ${state.relics.size} / 7　｜　機關 ${getSolvedMechs()} / 4`;
    pauseScreen.classList.remove("hidden");
    reticle.classList.add("hidden");
    mobileControls.classList.add("hidden");
  } else if (state.mode === "paused") {
    state.mode = "playing";
    pauseScreen.classList.add("hidden");
    reticle.classList.remove("hidden");
    if (state.dpadVisible) mobileControls.classList.remove("hidden");
  }
}

function resetGame(toTitle = false) {
  state.elapsed = 0;
  state.relics.clear();
  state.runeSequence = [];
  state.gateOpen = false;
  state.gateProgress = 0;
  state.wellHold = 0;
  state.wellMirageActive = false;
  state.wellMirageTimer = 0;
  state.guqinStep = 0;
  state.activeZone = null;
  mirageGroup.visible = false;
  if (ironPortcullis) ironPortcullis.position.y = portcullisBaseY;
  state.pos.set(0, 1.72, 4.5);
  state.yaw = 0;
  state.pitch = -0.02;
  holdRingFg.style.strokeDashoffset = "289";
  setupInteractables();
  refreshCluesUI();
  pauseScreen.classList.add("hidden");
  endingScreen.classList.add("hidden");
  cluesDrawer.classList.add("hidden");

  if (toTitle) {
    state.mode = "title";
    hud.classList.add("hidden");
    reticle.classList.add("hidden");
    mobileControls.classList.add("hidden");
    interactPrompt.classList.add("hidden");
    titleScreen.classList.remove("hidden");
  } else {
    state.mode = "playing";
    hud.classList.remove("hidden");
    reticle.classList.remove("hidden");
    if (state.dpadVisible) mobileControls.classList.remove("hidden");
    sound.playZoneBell();
  }
}

startBtn.addEventListener("click", () => {
  sound.init();
  sound.playZoneBell();
  titleScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  state.mode = "playing";
  state.pos.set(0, 1.72, 4.5);
  state.yaw = 0; state.pitch = -0.02;
  showToast("壹", "漕渠南關", "細尋兩側殘牆廢院，集齊廣陵七遺珍。", 5200);
});

pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", togglePause);
pauseRestartBtn.addEventListener("click", () => resetGame(false));
exitTitleBtn.addEventListener("click", () => resetGame(true));
roamBtn.addEventListener("click", () => {
  endingScreen.classList.add("hidden");
  reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  state.mode = "playing";
});
restartBtn.addEventListener("click", () => resetGame(false));

audioBtn.addEventListener("click", () => {
  const next = !sound.enabled;
  sound.setEnabled(next);
  audioLabel.textContent = next ? "音" : "靜";
});
dpadToggleBtn.addEventListener("click", () => {
  state.dpadVisible = !state.dpadVisible;
  mobileControls.classList.toggle("hidden", !state.dpadVisible || state.mode !== "playing");
});
cluesBtn.addEventListener("click", () => {
  refreshCluesUI();
  cluesDrawer.classList.toggle("hidden");
});
closeCluesBtn.addEventListener("click", () => cluesDrawer.classList.add("hidden"));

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

  // Flicker braziers
  for (const b of brazierLights) {
    const f = 1 + Math.sin(time * 9.5 + b.phase) * 0.14 + Math.sin(time * 18 + b.phase) * 0.07;
    b.light.intensity = 4.8 * f;
    b.flame.scale.set(0.62 + (f - 1) * 0.35, 0.88 * f, 1);
  }

  // Float dust & falling autumn poplar leaves
  const dp = dustGeo.attributes.position.array;
  for (let i = 0; i < DUST_COUNT; i++) {
    dp[i * 3] -= dt * 0.65;
    dp[i * 3 + 1] += Math.sin(time + i) * dt * 0.12;
    if (dp[i * 3] < -24) dp[i * 3] = 24;
  }
  dustGeo.attributes.position.needsUpdate = true;

  for (const lf of fallingLeaves) {
    lf.position.y -= dt * lf.userData.speed;
    lf.position.x -= dt * (0.45 + Math.sin(time + lf.userData.sway) * 0.35);
    lf.rotation.x += dt * 1.1;
    lf.rotation.y += dt * 0.8;
    if (lf.position.y < 0.2) {
      lf.position.y = 10 + Math.random() * 4;
      lf.position.x = (Math.random() - 0.5) * 32;
    }
  }

  // Gently rotate relics
  for (const it of interactables) {
    if (it.mesh && it.mesh.visible && (it.kind === "relic" || it.kind === "rune" || it.kind === "guqin")) {
      it.mesh.rotation.y += dt * (it.kind === "rune" ? 1.8 : 0.9);
      it.mesh.position.y = it.baseY + Math.sin(time * 2.2 + it.pos.z) * 0.06;
    }
  }

  // Animate Lodestone Portcullis
  if (state.gateOpen && state.gateProgress < 1) {
    state.gateProgress = Math.min(1, state.gateProgress + dt * 0.42);
    if (ironPortcullis) ironPortcullis.position.y = portcullisBaseY + state.gateProgress * 6.4;
    magLight.intensity = 2.8 + Math.sin(time * 12) * 0.8;
  }

  // Well mirage fade
  if (state.wellMirageTimer > 0) {
    state.wellMirageTimer = Math.max(0, state.wellMirageTimer - dt);
    mirageGroup.rotation.y += dt * 0.32;
    const a = state.wellMirageTimer < 2.2 ? state.wellMirageTimer / 2.2 : Math.min(1, (10.0 - state.wellMirageTimer) * 1.1);
    mirageMat.opacity = a * 0.45;
    if (state.wellMirageTimer <= 0) mirageGroup.visible = false;
  }

  // First-person hand viewmodel animation
  handRig.visible = state.mode === "playing";
  if (state.mode === "playing") {
    let targetReach = 0;
    let targetY = -0.32;
    let curl = 0.25;
    if (handAnim.holdTimer > 0) {
      handAnim.holdTimer -= dt;
      if (handAnim.mode === "pickup") {
        targetReach = 0.14;
        targetY = -0.22;
        curl = 0.95;
        heldSlot.rotation.y += dt * 2.4;
      } else {
        targetReach = 0.22;
        targetY = -0.25;
        curl = 0.72;
      }
      if (handAnim.holdTimer <= 0) {
        while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]);
      }
    }
    handAnim.reach += (targetReach - handAnim.reach) * Math.min(1, dt * 10);
    handRig.position.y += (targetY - handRig.position.y) * Math.min(1, dt * 9);
    handRig.position.z = -0.52 - handAnim.reach;
    fingers.forEach((f) => { f.rotation.x += (-curl - f.rotation.x) * Math.min(1, dt * 12); });
    thumbGroup.rotation.x += (-curl * 0.5 - thumbGroup.rotation.x) * Math.min(1, dt * 12);
  }

  // Camera & Movement
  if (state.mode === "title" || state.mode === "loading") {
    camera.position.set(Math.sin(time * 0.16) * 4.2, 3.4 + Math.sin(time * 0.24) * 0.35, 3.8 - Math.sin(time * 0.11) * 4.5);
    camera.lookAt(0, 3.3, -56);
  } else if (state.mode === "ending") {
    camera.position.lerp(new THREE.Vector3(0, 6.8, -120), dt * 0.75);
    camera.lookAt(0, 5.5, -155);
  } else if (state.mode === "playing") {
    state.elapsed += dt;
    zoneSub.textContent = formatTime(state.elapsed);

    let fwd = 0, strafe = 0;
    if (keys.has("w") || keys.has("arrowup") || touchMove.forward) fwd += 1;
    if (keys.has("s") || keys.has("arrowdown") || touchMove.backward) fwd -= 1;
    if (keys.has("d") || keys.has("arrowright") || touchMove.right) strafe += 1;
    if (keys.has("a") || keys.has("arrowleft") || touchMove.left) strafe -= 1;

    const moving = fwd !== 0 || strafe !== 0;
    if (moving) {
      const speed = keys.has("shift") ? 7.8 : 5.4;
      const len = Math.hypot(fwd, strafe);
      fwd /= len; strafe /= len;
      const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
      state.pos.x += (-sin * fwd + cos * strafe) * speed * dt;
      state.pos.z += (-cos * fwd - sin * strafe) * speed * dt;
      clampPosition(state.pos);
      state.headBob += dt * 9.5;
      if (handAnim.holdTimer <= 0) {
        handRig.position.x = 0.32 + Math.cos(state.headBob * 0.5) * 0.015;
      }
    }

    const groundY = getGroundHeight(state.pos.z);
    const bobOffset = moving ? Math.sin(state.headBob) * 0.055 : 0;
    state.pos.y += (groundY + 1.72 + bobOffset - state.pos.y) * Math.min(1, dt * 12);
    camera.position.copy(state.pos);
    camera.rotation.set(state.pitch, state.yaw, 0);
    sound.updateFootstep(dt, moving);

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

    // Hold-to-Brush Ancient Well logic
    const near = findNearest();
    if (near && near.kind === "hold" && isHoldingInteract && !near.done) {
      state.wellHold = Math.min(1.6, state.wellHold + dt);
      handAnim.mode = "reach";
      handAnim.holdTimer = 0.15;
      const pct = state.wellHold / 1.6;
      holdRingFg.style.strokeDashoffset = String(289 * (1 - pct));
      if (state.wellHold >= 1.6) {
        near.done = true;
        near.mesh.visible = false;
        state.wellMirageActive = true;
        state.wellMirageTimer = 10.0;
        mirageGroup.visible = true;
        const pin = interactables.find((x) => x.id === "hairpin");
        if (pin) { pin.hidden = false; pin.mesh.visible = true; }
        sound.playMirageWell();
        showToast(near.seal, near.title, near.quote, 6200);
        holdRingFg.style.strokeDashoffset = "289";
        updateObjective();
      }
    } else if (state.wellHold > 0) {
      state.wellHold = Math.max(0, state.wellHold - dt * 1.4);
      holdRingFg.style.strokeDashoffset = String(289 * (1 - state.wellHold / 1.6));
    }

    if (near) {
      interactText.textContent = near.label;
      interactPrompt.classList.remove("hidden");
      mobileInteractLabel.textContent = near.kind === "hold" ? "長按" : near.kind === "relic" ? "拾取" : "互動";
      mobileInteractBtn.classList.remove("hidden");
    } else {
      interactPrompt.classList.add("hidden");
      mobileInteractBtn.classList.add("hidden");
    }
  }

  composer.render();
}

loadAssets().catch((err) => {
  console.error(err);
  loadingStatus.textContent = "載入失敗，請重新整理網頁";
});
requestAnimationFrame(animate);
