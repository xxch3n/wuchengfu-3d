import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SoundEngine } from "./audio.js";
import { PhysicsWorld } from "./physics.js";

const sound = new SoundEngine();
const physics = new PhysicsWorld();
const gltfLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

// DOM
const canvas = document.getElementById("game-canvas");
const loadingScreen = document.getElementById("loading-screen");
const loadingFill = document.getElementById("loading-fill");
const loadingStatus = document.getElementById("loading-status");
const actTransition = document.getElementById("act-transition");
const transAct = document.getElementById("trans-act");
const transTitle = document.getElementById("trans-title");
const transQuote = document.getElementById("trans-quote");
const titleScreen = document.getElementById("title-screen");
const startBtn = document.getElementById("start-btn");
const hud = document.getElementById("hud");
const actSeal = document.getElementById("act-seal");
const actName = document.getElementById("act-name");
const timerText = document.getElementById("timer-text");
const compassDir = document.getElementById("compass-dir");
const objectiveText = document.getElementById("objective-text");
const cluesBtn = document.getElementById("clues-btn");
const relicCountEl = document.getElementById("relic-count");
const lanternBtn = document.getElementById("lantern-btn");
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
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.12, 280);
camera.rotation.order = "YXZ";
scene.add(camera);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.55, 0.88));
composer.addPass(new OutputPass());

const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();

// Persistent Scene Lights
const hemiLight = new THREE.HemisphereLight("#f4c290", "#2c1f16", 0.65);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight("#ffae5e", 4.0);
sunLight.position.set(28, 18, -80);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 6;
sunLight.shadow.camera.far = 220;
sunLight.shadow.camera.left = -45;
sunLight.shadow.camera.right = 45;
sunLight.shadow.camera.top = 45;
sunLight.shadow.camera.bottom = -45;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);
const fillLight = new THREE.DirectionalLight("#8a7468", 0.3);
fillLight.position.set(-20, 14, 38);
scene.add(fillLight);

// Dynamic Act container (cleared cleanly when switching scenes)
const actGroup = new THREE.Group();
scene.add(actGroup);

// Textures helper
function createRadialTex(c0, c1, c2) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, c0); g.addColorStop(0.45, c1); g.addColorStop(1.0, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const flameTex = createRadialTex("rgba(255,248,210,1)", "rgba(255,155,55,0.7)", "rgba(200,50,10,0)");
const dustTex = createRadialTex("rgba(255,224,168,0.85)", "rgba(232,184,118,0.32)", "rgba(232,184,118,0)");
const wispTex = createRadialTex("rgba(180,255,230,0.95)", "rgba(75,210,175,0.45)", "rgba(40,140,120,0)");

// ============================================================================
// Dual-Hand First-Person Viewmodel (Right Hand + Left Bronze Lantern!)
// ============================================================================
const sleeveMat = new THREE.MeshStandardMaterial({ color: "#2a221d", roughness: 0.88 });
const cuffMat = new THREE.MeshStandardMaterial({ color: "#8c3c2e", roughness: 0.72 });
const skinMat = new THREE.MeshStandardMaterial({ color: "#d6b090", roughness: 0.65 });
const bronzeMat = new THREE.MeshStandardMaterial({ color: "#3d2f1d", metalness: 0.85, roughness: 0.36 });

// Right Hand
const handRig = new THREE.Group();
handRig.position.set(0.32, -0.32, -0.52);
camera.add(handRig);

const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.36, 12), sleeveMat);
rArm.rotation.x = Math.PI * 0.44; rArm.rotation.z = 0.16; rArm.position.set(0.05, -0.04, 0.12);
handRig.add(rArm);
const rCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.05, 12), cuffMat);
rCuff.rotation.x = Math.PI * 0.44; rCuff.rotation.z = 0.16; rCuff.position.set(0.025, 0.0, -0.03);
handRig.add(rCuff);
const palmGroup = new THREE.Group(); palmGroup.position.set(0, 0.015, -0.08); handRig.add(palmGroup);
palmGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.032, 0.092), skinMat));
const fingers = [];
for (let i = 0; i < 4; i++) {
  const fg = new THREE.Group(); fg.position.set(-0.027 + i * 0.018, 0.004, -0.045);
  const seg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.058), skinMat); seg.position.set(0, 0, -0.026);
  fg.add(seg); palmGroup.add(fg); fingers.push(fg);
}
const thumbGroup = new THREE.Group(); thumbGroup.position.set(-0.042, 0, -0.01); thumbGroup.rotation.y = 0.55;
const ts = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.018, 0.052), skinMat); ts.position.set(0, 0, -0.022);
thumbGroup.add(ts); palmGroup.add(thumbGroup);
const heldSlot = new THREE.Group(); heldSlot.position.set(0, 0.055, -0.055); palmGroup.add(heldSlot);

// Left Bronze Lantern (青銅提燈)
const lanternRig = new THREE.Group();
lanternRig.position.set(-0.34, -0.26, -0.54);
camera.add(lanternRig);
const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.078, 0.28, 10), sleeveMat);
lArm.rotation.x = Math.PI * 0.46; lArm.rotation.z = -0.14; lArm.position.set(-0.05, -0.04, 0.14);
lanternRig.add(lArm);
const lBody = new THREE.Group();
lanternRig.add(lBody);
const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.06, 6), bronzeMat); lCap.position.y = 0.075; lBody.add(lCap);
const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.08, 0.028, 6), bronzeMat); lBase.position.y = -0.075; lBody.add(lBase);
const lGlass = new THREE.Mesh(
  new THREE.CylinderGeometry(0.058, 0.058, 0.13, 6),
  new THREE.MeshBasicMaterial({ color: "#ffcf78", transparent: true, opacity: 0.72 })
);
lBody.add(lGlass);
const lFlame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
lFlame.scale.set(0.14, 0.18, 1);
lBody.add(lFlame);
const lanternLight = new THREE.PointLight("#ffab4c", 5.8, 18, 1.5);
lanternLight.position.set(0, 0.05, -0.1);
lanternRig.add(lanternLight);

// ============================================================================
// Global State & Literary Catalog (10 Relics across 4 Acts)
// ============================================================================
const ACT_QUOTES = [
  { seal: "第一幕", name: "漕渠形勝・昔日廣陵", quote: "「柂以漕渠，軸以崑崗，重江複關之澳，四會五達之莊。」" },
  { seal: "第二幕", name: "崇墉鐵關・瓜剖豆分", quote: "「出入三代，五百餘載，竟瓜剖而豆分……製磁石以禦衝。」" },
  { seal: "第三幕", name: "荒城魅影・澤葵白楊", quote: "「澤葵依井，荒葛罥塗……東都妙姬，薰歇燼滅。」" },
  { seal: "第四幕", name: "邊風孤臺・蕪城之歌", quote: "「邊風急兮城上寒，井逕滅兮丘隴殘。千齡兮萬代，共盡兮何言！」" }
];

const RELIC_CATALOG = [
  { id: "salt_jade", seal: "鹽", title: "鹽田晶魄", act: 0, clue: "第一幕：跨過石橋，左側鹽田結晶池中央。", quote: "孳貨鹽田，車掛轊，人駕肩。" },
  { id: "copper_gold", seal: "銅", title: "銅山赤金", act: 0, clue: "第一幕：跨過石橋，右側熔銅高爐之側。", quote: "鏟利銅山，才力雄富。" },
  { id: "tiger_tally", seal: "虎", title: "戰場虎符", act: 1, clue: "第二幕：右側飛簷廢亭內。", quote: "才力雄富，士馬精妍。" },
  { id: "magnet_shard", seal: "磁", title: "磁石殘片", act: 1, clue: "第二幕：左側殘牆密室（先讀廣陵殘碑）。", quote: "製磁石以禦衝，糊頳壤以飛文。" },
  { id: "step_jade", seal: "玉", title: "殘玉步搖", act: 2, clue: "第三幕：左側倒塌舞閣石柱旁。", quote: "歌堂舞閣之基，昔日繁華盡化塵埃。" },
  { id: "lacquer_box", seal: "盒", title: "漆木錦盒", act: 2, clue: "第三幕：右側荒壇石龕上。", quote: "錦盒遺書：長按拂拭古井，方現麗人舊影。" },
  { id: "hairpin", seal: "簪", title: "妙姬玉簪", act: 2, clue: "第三幕：長按拂拭中央澤葵古井後現身。", quote: "東都妙姬，南國麗人，蕙心紈質。" },
  { id: "poet_scroll", seal: "壁", title: "鮑照題壁", act: 3, clue: "第四幕：石階中段平臺之側。", quote: "直視千里外，唯見起黃埃。" },
  { id: "flute", seal: "笛", title: "孤城殘笛", act: 3, clue: "第四幕：高臺左側殘垛旁。", quote: "邊風急兮城上寒。" },
  { id: "guqin", seal: "歌", title: "斷弦古琴", act: 3, clue: "第四幕：登臨孤臺，連撫四弦迎向終章。", quote: "千齡兮萬代，共盡兮何言！" }
];

const RUNE_ORDER = ["rune_right", "rune_left", "rune_center"];

const state = {
  mode: "loading",
  meta: null,
  actIndex: 0,
  elapsed: 0,
  pos: new THREE.Vector3(0, 1.72, 5.5),
  yaw: 0,
  pitch: -0.02,
  headBob: 0,
  stepBoost: 0,
  lanternOn: false,
  dpadVisible: false,
  relics: new Set(),
  // Act-specific mechanism states
  act1Braziers: 0,
  act1Done: false,
  runeSeq: [],
  act2GateOpen: false,
  act2GateProg: 0,
  act3Hold: 0,
  act3Mirage: false,
  act3MirageTimer: 0,
  act4GuqinStep: 0
};

let actInteractables = [];
let actPortcullis = null;
let portcullisBaseY = 0;
let actPortalMesh = null;
let actPortalZ = -58;
let actBraziers = [];
let actDust = null;
let actLeaves = [];
let actWisps = [];
let actMirage = null;
let actMirageMat = null;
let handAnim = { reach: 0, holdTimer: 0, mode: "idle" };

function triggerHandPickup(colorHex) {
  handAnim.mode = "pickup";
  handAnim.holdTimer = 1.3;
  while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]);
  heldSlot.add(new THREE.Mesh(
    new THREE.OctahedronGeometry(0.048, 0),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.25 })
  ));
}

function buildAntique(kind, colorHex) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.72, roughness: 0.26, emissive: colorHex, emissiveIntensity: 0.22 });
  let mesh;
  if (kind === "coin") { mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), m); mesh.rotation.x = Math.PI * 0.5; }
  else if (kind === "box") { mesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.24), m); }
  else if (kind === "pin") { mesh = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.44, 8), m); mesh.rotation.z = 0.6; }
  else if (kind === "flute") { mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.56, 10), m); mesh.rotation.z = 1.25; }
  else { mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), m); }
  mesh.castShadow = true;
  g.add(mesh);
  const glint = new THREE.PointLight(colorHex, 0.9, 5.0, 2.0);
  glint.position.y = 0.2;
  g.add(glint);
  actGroup.add(g);
  return g;
}

function addFlame(x, y, z, lit = true) {
  const pl = new THREE.PointLight("#ff8c3a", lit ? 4.8 : 0.0, 16, 1.6);
  pl.position.set(x, y + 0.35, z);
  actGroup.add(pl);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.position.set(x, y + 0.15, z);
  sp.scale.set(0.68, 0.94, 1);
  sp.visible = lit;
  actGroup.add(sp);
  actBraziers.push({ light: pl, flame: sp, lit, phase: Math.random() * 10 });
}

function addPortal(x, y, z, labelText) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.14, 12, 32),
    new THREE.MeshBasicMaterial({ color: "#ffd980", transparent: true, opacity: 0.72 })
  );
  ring.position.set(x, y + 2.4, z);
  actGroup.add(ring);
  const glow = new THREE.PointLight("#ffcb6b", 3.5, 16, 1.5);
  glow.position.set(x, y + 2.4, z);
  actGroup.add(glow);
  actPortalMesh = ring;
  actPortalZ = z;
  actInteractables.push({
    id: "portal_next", kind: "portal", label: labelText,
    pos: new THREE.Vector3(x, y, z), radius: 3.8, mesh: ring, baseY: y + 2.4, done: false
  });
}

// ============================================================================
// Scene Loader (Switches all 4 Blender GLBs + Skyboxes + Colliders cleanly!)
// ============================================================================
function clearActGroup() {
  while (actGroup.children.length) {
    const ch = actGroup.children[0];
    actGroup.remove(ch);
  }
  actInteractables = [];
  actBraziers = [];
  actLeaves = [];
  actWisps = [];
  actPortcullis = null;
  actPortalMesh = null;
  actMirage = null;
  actDust = null;
}

async function loadAct(index, showInterstitial = true) {
  const sMeta = state.meta.scenes[index];
  state.actIndex = index;

  if (showInterstitial) {
    const q = ACT_QUOTES[index];
    transAct.textContent = q.seal;
    transTitle.textContent = q.name;
    transQuote.textContent = q.quote;
    actTransition.classList.remove("hidden");
    await new Promise((r) => setTimeout(r, 420));
  }

  clearActGroup();
  physics.loadScene(sMeta);

  // Environment Lighting & Fog
  scene.fog = new THREE.FogExp2(sMeta.fogColor, sMeta.fogDensity);
  sunLight.color.set(sMeta.sunColor);
  sunLight.intensity = sMeta.sunIntensity;
  hemiLight.color.set(sMeta.hemiSky);
  hemiLight.groundColor.set(sMeta.hemiGround);
  hemiLight.intensity = sMeta.hemiIntensity;
  renderer.toneMappingExposure = sMeta.exposure;

  // Skybox panorama
  await new Promise((resolve) => {
    texLoader.load(sMeta.sky, (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      scene.environment = pmrem.fromEquirectangular(tex).texture;
      scene.background = tex;
      resolve();
    }, undefined, () => resolve());
  });

  // Load Blender GLB
  await new Promise((resolve, reject) => {
    gltfLoader.load(sMeta.glb, (gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = !["TerrainFloor", "CleanStone", "RuinedGround", "SnowGround", "PoplarLeaf", "WillowLeaf", "CanalWater"].includes(obj.name);
          obj.receiveShadow = true;
          if (obj.material) {
            if (obj.material.normalMap) obj.material.normalScale?.set(1.75, 1.75);
            if (obj.name === "VermilionBrick") { obj.material.color?.setHex(0xb8a395); obj.material.roughness = 0.9; }
            if (obj.name === "PoplarLeaf" || obj.name === "WillowLeaf") {
              obj.material.alphaTest = 0.35;
              obj.material.transparent = true;
              obj.material.side = THREE.DoubleSide;
              obj.material.depthWrite = true;
            }
            if (obj.name === "CanalWater") {
              obj.material.transparent = true;
              obj.material.opacity = 0.84;
              obj.material.roughness = 0.14;
              obj.material.metalness = 0.25;
            }
            obj.material.needsUpdate = true;
          }
          if (obj.name === "IronPortcullis") {
            actPortcullis = obj;
            portcullisBaseY = obj.position.y;
          }
        }
      });
      actGroup.add(gltf.scene);
      resolve();
    }, undefined, reject);
  });

  // Dust / Ash / Snow Particles
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(460 * 3);
  for (let i = 0; i < 460; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 44;
    dPos[i * 3 + 1] = 0.4 + Math.random() * 11;
    dPos[i * 3 + 2] = 8 - Math.random() * 68;
  }
  dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  actDust = new THREE.Points(dGeo, new THREE.PointsMaterial({
    map: dustTex, color: index === 3 ? "#cfe0f5" : "#f0c888", size: index === 3 ? 0.22 : 0.28,
    transparent: true, opacity: index === 0 ? 0.35 : 0.58, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  actGroup.add(actDust);

  // Act-Specific Props, Relics & Mechanisms
  if (index === 0) {
    // 第一幕：昔日廣陵
    addFlame(-3.8, 1.54, -5, true); addFlame(3.8, 1.54, -5, true);
    const b1 = [-3.8, 1.54, -28], b2 = [3.8, 1.54, -28], b3 = [0, 1.6, -48];
    const litCoords = [b1, b2, [3.8, 1.54, -48]];
    litCoords.forEach(([x, y, z], i) => {
      addFlame(x, y, z, false);
      actInteractables.push({
        id: `brazier_${i}`, kind: "brazier", label: `點燃 市井烽櫓 (${i + 1}/3)`,
        bIndex: actBraziers.length - 1, pos: new THREE.Vector3(x, 1.0, z), radius: 3.4, done: false
      });
    });
    const r1 = buildAntique("crystal", "#d4ecf2"); r1.position.set(-12.5, 1.15, -34);
    actInteractables.push({ id: "salt_jade", kind: "relic", label: "拾取 鹽田晶魄", color: "#d4ecf2", pos: r1.position.clone(), radius: 3.2, mesh: r1, baseY: 1.15, done: state.relics.has("salt_jade") });
    if (state.relics.has("salt_jade")) r1.visible = false;
    const r2 = buildAntique("coin", "#f0a94f"); r2.position.set(12.8, 2.25, -34);
    actInteractables.push({ id: "copper_gold", kind: "relic", label: "拾取 銅山赤金", color: "#f0a94f", pos: r2.position.clone(), radius: 3.4, mesh: r2, baseY: 2.25, done: state.relics.has("copper_gold") });
    if (state.relics.has("copper_gold")) r2.visible = false;
    if (state.act1Done) addPortal(0, 0, -56.5, "步入五百年後 → 第二幕");
  } else if (index === 1) {
    // 第二幕：磁石鐵關
    [[-3.8, -6], [3.8, -6], [-3.8, -22], [3.8, -22], [-3.8, -42], [3.8, -42]].forEach(([x, z]) => addFlame(x, 1.54, z, true));
    const r1 = buildAntique("coin", "#d4a652"); r1.position.set(12.2, 1.25, -26);
    actInteractables.push({ id: "tiger_tally", kind: "relic", label: "拾取 戰場虎符", color: "#d4a652", pos: r1.position.clone(), radius: 3.4, mesh: r1, baseY: 1.25, done: state.relics.has("tiger_tally") });
    if (state.relics.has("tiger_tally")) r1.visible = false;
    const r2 = buildAntique("crystal", "#55c8e0"); r2.position.set(-13.2, 1.25, -38);
    actInteractables.push({ id: "magnet_shard", kind: "relic", label: "拾取 磁石殘片", color: "#55c8e0", pos: r2.position.clone(), radius: 3.2, mesh: r2, baseY: 1.25, done: state.relics.has("magnet_shard") });
    if (state.relics.has("magnet_shard")) r2.visible = false;
    const clueOrb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: "#c9b386", transparent: true, opacity: 0.55 }));
    clueOrb.position.set(-11.0, 2.25, -28); actGroup.add(clueOrb);
    actInteractables.push({ id: "clue_stele", kind: "clue", label: "閱讀 廣陵殘碑", seal: "碑", title: "廣陵殘碑", quote: "「欲啟磁石之關，當先右、次左、終中。」", pos: new THREE.Vector3(-11.0, 1.2, -28), radius: 3.4, done: false });
    [{ id: "rune_left", x: -4.0, label: "引動 左石柱" }, { id: "rune_center", x: 0.0, label: "引動 中石柱" }, { id: "rune_right", x: 4.0, label: "引動 右石柱" }].forEach((ob) => {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: "#3d6a78", emissive: "#1c4a59", emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.25 }));
      orb.position.set(ob.x, 2.6, -47.0); actGroup.add(orb);
      actInteractables.push({ id: ob.id, kind: "rune", label: ob.label, pos: new THREE.Vector3(ob.x, 1.2, -47.0), radius: 3.1, mesh: orb, baseY: 2.6, done: false });
    });
    if (state.act2GateOpen) { physics.disableTag("gate_portcullis"); if (actPortcullis) actPortcullis.position.y = portcullisBaseY + 6.4; addPortal(0, 0, -56.5, "穿越鐵關 → 第三幕"); }
  } else if (index === 2) {
    // 第三幕：荒城魅影・澤葵白楊
    addFlame(-3.8, 1.54, -24, true); addFlame(3.8, 1.54, -24, true);
    // Floating spirit foxfire wisps (木魅山鬼)
    for (let i = 0; i < 10; i++) {
      const w = new THREE.Sprite(new THREE.SpriteMaterial({ map: wispTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      w.position.set((Math.random() - 0.5) * 28, 1.2 + Math.random() * 2.5, -10 - Math.random() * 34);
      w.scale.set(0.65, 0.65, 1);
      w.userData = { baseX: w.position.x, baseY: w.position.y, phase: Math.random() * 6.28 };
      actGroup.add(w); actWisps.push(w);
    }
    // Falling autumn poplar leaves
    const lg = new THREE.PlaneGeometry(0.18, 0.24), lm = new THREE.MeshBasicMaterial({ color: "#b88a3e", side: THREE.DoubleSide });
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(lg, lm);
      m.position.set((Math.random() - 0.5) * 32, 1 + Math.random() * 10, -6 - Math.random() * 44);
      m.userData = { speed: 0.7 + Math.random() * 0.5, sway: Math.random() * 6 };
      actGroup.add(m); actLeaves.push(m);
    }
    // Golden mirage pavilion above the well
    actMirage = new THREE.Group(); actMirage.position.set(0, 1.6, -24); actMirage.visible = false;
    actMirageMat = new THREE.MeshBasicMaterial({ color: "#ffd685", transparent: true, opacity: 0 });
    for (const [mx, mz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8), actMirageMat); p.position.set(mx, 1.6, mz); actMirage.add(p);
    }
    const mr = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.5, 4), actMirageMat); mr.position.y = 3.9; mr.rotation.y = Math.PI * 0.25; actMirage.add(mr);
    const md = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.36, 1.55, 10), actMirageMat); md.position.y = 0.85; actMirage.add(md);
    actGroup.add(actMirage);

    const r1 = buildAntique("pin", "#e3cfa3"); r1.position.set(-12.5, 1.05, -20);
    actInteractables.push({ id: "step_jade", kind: "relic", label: "拾取 殘玉步搖", color: "#e3cfa3", pos: r1.position.clone(), radius: 3.2, mesh: r1, baseY: 1.05, done: state.relics.has("step_jade") });
    if (state.relics.has("step_jade")) r1.visible = false;
    const r2 = buildAntique("box", "#a84638"); r2.position.set(12.8, 1.72, -32);
    actInteractables.push({ id: "lacquer_box", kind: "relic", label: "拾取 漆木錦盒", color: "#a84638", pos: r2.position.clone(), radius: 3.2, mesh: r2, baseY: 1.72, done: state.relics.has("lacquer_box") });
    if (state.relics.has("lacquer_box")) r2.visible = false;
    const wellRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.18, 24), new THREE.MeshBasicMaterial({ color: "#e6b865", transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    wellRing.rotation.x = -Math.PI * 0.5; wellRing.position.set(0, 1.32, -24); actGroup.add(wellRing);
    actInteractables.push({ id: "well_mech", kind: "hold", label: "長按拂埃 照澤葵井", seal: "夢", title: "薰歇燼滅", quote: "藻扃黼帳浮現片刻，旋即光沉響絕。", pos: new THREE.Vector3(0, 1.2, -24), radius: 3.8, mesh: wellRing, baseY: 1.32, done: state.act3Mirage });
    const pin = buildAntique("pin", "#f0dca0"); pin.position.set(1.2, 1.35, -22.2); pin.visible = state.act3Mirage && !state.relics.has("hairpin");
    actInteractables.push({ id: "hairpin", kind: "relic", label: "拾取 妙姬玉簪", color: "#f0dca0", pos: pin.position.clone(), radius: 3.2, mesh: pin, baseY: 1.35, done: state.relics.has("hairpin"), hidden: !state.act3Mirage });
    if (state.act3Mirage) addPortal(0, 0, -52.0, "登臨孤臺 → 第四幕");
  } else if (index === 3) {
    // 第四幕：邊風孤臺・蕪城之歌
    addFlame(-4.6, 7.0, -45.0, true); addFlame(4.6, 7.0, -45.0, true);
    const r1 = buildAntique("box", "#d4c39b"); r1.position.set(-4.6, 3.25, -24.5);
    actInteractables.push({ id: "poet_scroll", kind: "relic", label: "閱讀 鮑照題壁", color: "#d4c39b", pos: r1.position.clone(), radius: 3.4, mesh: r1, baseY: 3.25, done: state.relics.has("poet_scroll") });
    if (state.relics.has("poet_scroll")) r1.visible = false;
    const r2 = buildAntique("flute", "#c9dce8"); r2.position.set(-9.0, 6.05, -45.0);
    actInteractables.push({ id: "flute", kind: "relic", label: "拾取 孤城殘笛", color: "#c9dce8", pos: r2.position.clone(), radius: 3.4, mesh: r2, baseY: 6.05, done: state.relics.has("flute") });
    if (state.relics.has("flute")) r2.visible = false;
    const qin = buildAntique("box", "#e0b46b"); qin.position.set(0, 6.68, -45.5); qin.scale.set(0.8, 0.55, 0.8);
    actInteractables.push({ id: "guqin", kind: "guqin", label: `撫奏 斷弦古琴 (${Math.min(4, state.act4GuqinStep + 1)}/4)`, color: "#e0b46b", pos: new THREE.Vector3(0, 5.4, -45.5), radius: 4.0, mesh: qin, baseY: 6.68, done: state.act4GuqinStep >= 4 });
  }

  // Spawn & Lantern state
  state.pos.set(sMeta.spawn[0], sMeta.spawn[1] + 1.72, sMeta.spawn[2]);
  state.yaw = sMeta.spawnYaw || 0;
  state.pitch = -0.02;
  physics.footY = sMeta.spawn[1];
  state.lanternOn = Boolean(sMeta.lanternAuto);
  lanternBtn.classList.toggle("active", state.lanternOn);

  actSeal.textContent = ["壹", "貳", "參", "肆"][index];
  actName.textContent = sMeta.title.split("・")[0];
  sound.setActAmbience(index);
  refreshCluesUI();
  updateObjective();

  if (showInterstitial) {
    sound.playActBell();
    await new Promise((r) => setTimeout(r, 950));
    actTransition.classList.add("hidden");
  }
}

// ============================================================================
// UI Helpers
// ============================================================================
let toastTimer = null;
function showToast(seal, title, quote, ms = 5000) {
  toastSeal.textContent = seal; toastTitle.textContent = title; toastQuote.textContent = quote;
  poemToast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => poemToast.classList.remove("visible"), ms);
}

function formatTime(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

function getSolvedMechs() {
  return (state.act1Done ? 1 : 0) + (state.act2GateOpen ? 1 : 0) + (state.act3Mirage ? 1 : 0) + (state.act4GuqinStep >= 4 ? 1 : 0);
}

function refreshCluesUI() {
  relicCountEl.textContent = `${state.relics.size} / 10`;
  cluesList.innerHTML = "";
  for (const r of RELIC_CATALOG) {
    const done = state.relics.has(r.id);
    const el = document.createElement("div");
    el.className = `clue-item${done ? " done" : ""}`;
    el.innerHTML = `<div class="clue-head"><span>${done ? r.title : `${r.seal}・未尋得`}</span><span class="clue-status">${done ? "已收錄" : `第${["一", "二", "三", "四"][r.act]}幕`}</span></div><p class="clue-text">${done ? r.quote : r.clue}</p>`;
    cluesList.appendChild(el);
  }
}

function updateObjective() {
  if (state.actIndex === 0) objectiveText.textContent = state.act1Done ? "穿過前方金色時空門 → 第二幕" : `點燃市井烽櫓 (${state.act1Braziers}/3) 並探索鹽田銅山`;
  else if (state.actIndex === 1) objectiveText.textContent = state.act2GateOpen ? "穿過磁石城門 → 第三幕" : (state.relics.has("magnet_shard") ? `依銘文引動三石柱 (${state.runeSeq.length}/3)` : "尋「磁石殘片」與「廣陵殘碑」");
  else if (state.actIndex === 2) objectiveText.textContent = state.act3Mirage ? "拾取玉簪，前往北門 → 第四幕" : "探索舞閣荒壇，並長按拂拭「澤葵古井」";
  else objectiveText.textContent = state.act4GuqinStep < 4 ? `踏石階登高臺，撫奏古琴 (${state.act4GuqinStep}/4)` : "四幕已盡，自由漫步寒月孤臺";
}

// ============================================================================
// Controls (WASD, Mouse, Touch Drag, Enlarged Tablet D-Pad, Lantern, Pause)
// ============================================================================
const keys = new Set();
const touchMove = { forward: false, backward: false, left: false, right: false };
let isHoldingInteract = false;

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "escape" && (state.mode === "playing" || state.mode === "paused")) { togglePause(); return; }
  if (k === "f" && state.mode === "playing") { state.lanternOn = !state.lanternOn; lanternBtn.classList.toggle("active", state.lanternOn); return; }
  keys.add(k);
  if (k === "e" && state.mode === "playing") { isHoldingInteract = true; tryInteractTap(); }
});
window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase(); keys.delete(k);
  if (k === "e") isHoldingInteract = false;
});

let isLookDragging = false, lastX = 0, lastY = 0;
canvas.addEventListener("click", () => { if (state.mode === "playing" && !state.dpadVisible && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
document.addEventListener("mousemove", (e) => {
  if (state.mode !== "playing") return;
  if (document.pointerLockElement === canvas) { state.yaw -= e.movementX * 0.0022; state.pitch = Math.max(-1.05, Math.min(1.05, state.pitch - e.movementY * 0.0022)); }
  else if (isLookDragging) { state.yaw -= (e.clientX - lastX) * 0.004; state.pitch = Math.max(-1.05, Math.min(1.05, state.pitch - (e.clientY - lastY) * 0.004)); lastX = e.clientX; lastY = e.clientY; }
});
canvas.addEventListener("mousedown", (e) => { if (state.mode === "playing") { isLookDragging = true; lastX = e.clientX; lastY = e.clientY; } });
window.addEventListener("mouseup", () => (isLookDragging = false));

let lookTouchId = null, tX = 0, tY = 0;
canvas.addEventListener("touchstart", (e) => {
  if (state.mode !== "playing") return;
  for (const t of e.changedTouches) if (t.clientX > window.innerWidth * 0.34 && lookTouchId === null) { lookTouchId = t.identifier; tX = t.clientX; tY = t.clientY; }
}, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (state.mode !== "playing" || lookTouchId === null) return;
  for (const t of e.changedTouches) if (t.identifier === lookTouchId) { state.yaw -= (t.clientX - tX) * 0.0052; state.pitch = Math.max(-1.0, Math.min(1.0, state.pitch - (t.clientY - tY) * 0.0045)); tX = t.clientX; tY = t.clientY; }
}, { passive: true });
canvas.addEventListener("touchend", (e) => { for (const t of e.changedTouches) if (t.identifier === lookTouchId) lookTouchId = null; });

document.querySelectorAll(".dpad-btn").forEach((btn) => {
  const dir = btn.dataset.dir;
  const down = (e) => { e.preventDefault(); touchMove[dir] = true; btn.classList.add("active"); sound.init(); };
  const up = (e) => { e.preventDefault(); touchMove[dir] = false; btn.classList.remove("active"); };
  btn.addEventListener("pointerdown", down); btn.addEventListener("pointerup", up); btn.addEventListener("pointerleave", up); btn.addEventListener("pointercancel", up);
});
mobileInteractBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); isHoldingInteract = true; tryInteractTap(); });
["pointerup", "pointerleave", "pointercancel"].forEach((ev) => mobileInteractBtn.addEventListener(ev, () => (isHoldingInteract = false)));
interactPrompt.addEventListener("click", tryInteractTap);

// Interactions
function findNearest() {
  let best = null, bd = Infinity;
  for (const it of actInteractables) {
    if (it.done || it.hidden) continue;
    const d = Math.hypot(state.pos.x - it.pos.x, state.pos.z - it.pos.z);
    if (d <= it.radius && d < bd) { best = it; bd = d; }
  }
  return best;
}

function tryInteractTap() {
  if (state.mode !== "playing") return;
  const it = findNearest();
  if (!it) return;
  sound.init();

  if (it.kind === "portal") {
    loadAct(state.actIndex + 1, true);
    return;
  }
  if (it.kind === "brazier") {
    it.done = true;
    const b = actBraziers[it.bIndex];
    if (b) { b.lit = true; b.flame.visible = true; b.light.intensity = 5.0; }
    state.act1Braziers += 1;
    handAnim.mode = "reach"; handAnim.holdTimer = 0.5;
    sound.playBrazierIgnite();
    if (state.act1Braziers >= 3 && !state.act1Done) {
      state.act1Done = true;
      addPortal(0, 0, -56.5, "步入五百年後 → 第二幕");
      showToast("盛", "歌吹沸天", "三座烽櫓齊明！北門時空之境已啟。");
    } else showToast("火", "點燃烽櫓", `已點亮 ${state.act1Braziers} / 3 座。`, 2400);
    updateObjective(); return;
  }
  if (it.kind === "clue") {
    sound.playActBell(); showToast(it.seal, it.title, it.quote, 6000); return;
  }
  if (it.kind === "rune") {
    if (!state.relics.has("magnet_shard")) { showToast("磁", "磁石三柱陣", "尚缺「磁石殘片」，請先於左側殘牆內尋獲。"); return; }
    const exp = RUNE_ORDER[state.runeSeq.length];
    handAnim.mode = "reach"; handAnim.holdTimer = 0.45;
    if (it.id === exp) {
      it.done = true; it.mesh.material.color.set("#7ef0ff"); it.mesh.material.emissive.set("#3ce2ff"); it.mesh.material.emissiveIntensity = 1.6;
      state.runeSeq.push(it.id); sound.playRuneChime(state.runeSeq.length - 1);
      if (state.runeSeq.length === 3) {
        state.act2GateOpen = true;
        physics.disableTag("gate_portcullis");
        addPortal(0, 0, -56.5, "穿越鐵關 → 第三幕");
        sound.playLodestoneGate();
        showToast("關", "磁石禦衝", "三柱共鳴，玄鐵閘門升起！");
      } else showToast("符", "磁力共鳴", `已引動 ${state.runeSeq.length} / 3 石柱。`, 2200);
      updateObjective();
    } else {
      state.runeSeq = [];
      actInteractables.filter((x) => x.kind === "rune").forEach((r) => { r.done = false; r.mesh.material.color.set("#3d6a78"); r.mesh.material.emissive.set("#1c4a59"); r.mesh.material.emissiveIntensity = 0.5; });
      sound.playRuneWrong(); showToast("誤", "順序錯亂", "殘碑銘曰：先右、次左、終中。", 3400); updateObjective();
    }
    return;
  }
  if (it.kind === "relic") {
    it.done = true; if (it.mesh) it.mesh.visible = false;
    state.relics.add(it.id);
    const cat = RELIC_CATALOG.find((x) => x.id === it.id);
    triggerHandPickup(it.color || "#ffd885");
    sound.playRelicPickup();
    showToast(cat.seal, cat.title, cat.quote, 5200);
    refreshCluesUI(); return;
  }
  if (it.kind === "guqin") {
    const lines = ["邊風急兮城上寒，", "井逕滅兮丘隴殘。", "千齡兮萬代，", "共盡兮何言！"];
    handAnim.mode = "reach"; handAnim.holdTimer = 0.65;
    sound.playGuqinString(state.act4GuqinStep);
    showToast("歌", `撫弦 ${state.act4GuqinStep + 1}/4`, lines[state.act4GuqinStep], 4200);
    state.act4GuqinStep += 1;
    it.label = `撫奏 斷弦古琴 (${Math.min(4, state.act4GuqinStep + 1)}/4)`;
    updateObjective();
    if (state.act4GuqinStep >= 4) {
      it.done = true; if (it.mesh) it.mesh.visible = false;
      state.relics.add("guqin"); refreshCluesUI();
      state.mode = "ending"; document.exitPointerLock?.();
      statTime.textContent = formatTime(state.elapsed);
      statRelics.textContent = `${state.relics.size} / 10`;
      statMechs.textContent = `${getSolvedMechs()} / 4`;
      reticle.classList.add("hidden"); interactPrompt.classList.add("hidden"); mobileControls.classList.add("hidden");
      setTimeout(() => endingScreen.classList.remove("hidden"), 1500);
    }
  }
}

// Pause & Buttons
function togglePause() {
  if (state.mode === "playing") {
    state.mode = "paused"; document.exitPointerLock?.();
    pauseStats.textContent = `已尋獲遺珍 ${state.relics.size} / 10　｜　機關 ${getSolvedMechs()} / 4`;
    pauseScreen.classList.remove("hidden"); reticle.classList.add("hidden"); mobileControls.classList.add("hidden");
  } else if (state.mode === "paused") {
    state.mode = "playing"; pauseScreen.classList.add("hidden"); reticle.classList.remove("hidden");
    if (state.dpadVisible) mobileControls.classList.remove("hidden");
  }
}

async function enterAct(idx) {
  sound.init();
  titleScreen.classList.add("hidden"); pauseScreen.classList.add("hidden"); endingScreen.classList.add("hidden"); cluesDrawer.classList.add("hidden");
  hud.classList.remove("hidden"); reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  await loadAct(idx, true);
  state.mode = "playing";
}

startBtn.addEventListener("click", () => enterAct(0));
document.querySelectorAll(".chap-chip").forEach((b) => b.addEventListener("click", () => enterAct(Number(b.dataset.act))));
pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", togglePause);
pauseRestartBtn.addEventListener("click", () => enterAct(state.actIndex));
exitTitleBtn.addEventListener("click", () => {
  state.mode = "title"; pauseScreen.classList.add("hidden"); hud.classList.add("hidden"); reticle.classList.add("hidden"); mobileControls.classList.add("hidden"); interactPrompt.classList.add("hidden"); titleScreen.classList.remove("hidden");
});
roamBtn.addEventListener("click", () => { endingScreen.classList.add("hidden"); reticle.classList.remove("hidden"); if (state.dpadVisible) mobileControls.classList.remove("hidden"); state.mode = "playing"; });
restartBtn.addEventListener("click", () => { state.elapsed = 0; state.relics.clear(); state.act1Braziers = 0; state.act1Done = false; state.runeSeq = []; state.act2GateOpen = false; state.act2GateProg = 0; state.act3Mirage = false; state.act4GuqinStep = 0; enterAct(0); });
lanternBtn.addEventListener("click", () => { state.lanternOn = !state.lanternOn; lanternBtn.classList.toggle("active", state.lanternOn); });
dpadToggleBtn.addEventListener("click", () => { state.dpadVisible = !state.dpadVisible; mobileControls.classList.toggle("hidden", !state.dpadVisible || state.mode !== "playing"); });
audioBtn.addEventListener("click", () => { const n = !sound.enabled; sound.setEnabled(n); audioLabel.textContent = n ? "音" : "靜"; });
cluesBtn.addEventListener("click", () => { refreshCluesUI(); cluesDrawer.classList.toggle("hidden"); });
closeCluesBtn.addEventListener("click", () => cluesDrawer.classList.add("hidden"));
window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); composer.setSize(window.innerWidth, window.innerHeight); });

// Main Boot
async function boot() {
  loadingFill.style.width = "25%";
  const res = await fetch("assets/scenes_meta.json");
  state.meta = await res.json();
  loadingFill.style.width = "55%";
  state.dpadVisible = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  await loadAct(0, false);
  loadingFill.style.width = "100%";
  setTimeout(() => { loadingScreen.classList.add("hidden"); titleScreen.classList.remove("hidden"); state.mode = "title"; }, 250);
}

// Animation Loop
let lastT = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const time = now * 0.001;

  for (const b of actBraziers) {
    if (!b.lit) continue;
    const f = 1 + Math.sin(time * 9.5 + b.phase) * 0.14;
    b.light.intensity = 4.8 * f; b.flame.scale.set(0.64, 0.9 * f, 1);
  }
  if (actDust) {
    const arr = actDust.geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] -= dt * 0.55;
      if (state.actIndex === 3) arr[i + 1] -= dt * 0.65;
      if (arr[i] < -22) arr[i] = 22;
      if (arr[i + 1] < 0.2) arr[i + 1] = 10.5;
    }
    actDust.geometry.attributes.position.needsUpdate = true;
  }
  for (const w of actWisps) {
    w.position.x = w.userData.baseX + Math.sin(time * 1.2 + w.userData.phase) * 1.8;
    w.position.y = w.userData.baseY + Math.cos(time * 1.6 + w.userData.phase) * 0.55;
  }
  for (const lf of actLeaves) {
    lf.position.y -= dt * lf.userData.speed; lf.rotation.x += dt; lf.rotation.y += dt * 0.7;
    if (lf.position.y < 0.2) lf.position.y = 10;
  }
  for (const it of actInteractables) {
    if (it.mesh && it.mesh.visible && ["relic", "rune", "guqin"].includes(it.kind)) {
      it.mesh.rotation.y += dt * 1.1;
      it.mesh.position.y = it.baseY + Math.sin(time * 2.3 + it.pos.z) * 0.05;
    }
  }
  if (actPortalMesh) actPortalMesh.rotation.z += dt * 0.9;
  if (state.act2GateOpen && actPortcullis && state.act2GateProg < 1) {
    state.act2GateProg = Math.min(1, state.act2GateProg + dt * 0.45);
    actPortcullis.position.y = portcullisBaseY + state.act2GateProg * 6.4;
  }
  if (actMirage && state.act3MirageTimer > 0) {
    state.act3MirageTimer = Math.max(0, state.act3MirageTimer - dt);
    actMirage.rotation.y += dt * 0.3;
    actMirageMat.opacity = Math.min(0.46, state.act3MirageTimer < 2.2 ? state.act3MirageTimer / 4.8 : 0.46);
    if (state.act3MirageTimer <= 0) actMirage.visible = false;
  }

  // Dual-Hand Viewmodel
  handRig.visible = state.mode === "playing";
  lanternRig.visible = state.mode === "playing" && state.lanternOn;
  if (state.lanternOn) {
    const lf = 1 + Math.sin(time * 11) * 0.12;
    lanternLight.intensity = 5.8 * lf;
    lBody.rotation.z = Math.sin(time * 2.4) * 0.06;
  }
  if (state.mode === "playing") {
    let targetReach = handAnim.holdTimer > 0 ? (handAnim.mode === "pickup" ? 0.14 : 0.22) : 0;
    let curl = handAnim.holdTimer > 0 ? (handAnim.mode === "pickup" ? 0.95 : 0.72) : 0.25;
    if (handAnim.holdTimer > 0) {
      handAnim.holdTimer -= dt;
      if (handAnim.mode === "pickup") heldSlot.rotation.y += dt * 2.4;
      if (handAnim.holdTimer <= 0) while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]);
    }
    handAnim.reach += (targetReach - handAnim.reach) * Math.min(1, dt * 10);
    handRig.position.z = -0.52 - handAnim.reach;
    fingers.forEach((f) => (f.rotation.x += (-curl - f.rotation.x) * Math.min(1, dt * 12)));
  }

  // Camera Modes & REAL Collision/Stair Physics
  if (state.mode === "title" || state.mode === "loading") {
    camera.position.set(Math.sin(time * 0.15) * 4.2, 3.8 + Math.sin(time * 0.22) * 0.4, 4.5 - Math.sin(time * 0.1) * 3.8);
    camera.lookAt(0, 2.5, -36);
  } else if (state.mode === "ending") {
    camera.position.lerp(new THREE.Vector3(0, 7.6, -41.5), dt * 0.7);
    camera.lookAt(0, 6.2, -80);
  } else if (state.mode === "playing") {
    state.elapsed += dt;
    timerText.textContent = formatTime(state.elapsed);

    // Compass bearing
    const deg = (((-state.yaw * 180) / Math.PI) % 360 + 360) % 360;
    compassDir.textContent = deg < 45 || deg >= 315 ? "北" : deg < 135 ? "東" : deg < 225 ? "南" : "西";

    let fwd = 0, strafe = 0;
    if (keys.has("w") || keys.has("arrowup") || touchMove.forward) fwd += 1;
    if (keys.has("s") || keys.has("arrowdown") || touchMove.backward) fwd -= 1;
    if (keys.has("d") || keys.has("arrowright") || touchMove.right) strafe += 1;
    if (keys.has("a") || keys.has("arrowleft") || touchMove.left) strafe -= 1;
    const moving = fwd !== 0 || strafe !== 0;

    if (moving) {
      const speed = keys.has("shift") ? 7.8 : 5.4;
      const len = Math.hypot(fwd, strafe); fwd /= len; strafe /= len;
      const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
      state.pos.x += (-sin * fwd + cos * strafe) * speed * dt;
      state.pos.z += (-cos * fwd - sin * strafe) * speed * dt;
      // REAL Blender-geometry collision solver (zero wall-clipping / 破圖!)
      physics.resolveHorizontal(state.pos);
      state.headBob += dt * 9.5;
      handRig.position.x = 0.32 + Math.cos(state.headBob * 0.5) * 0.015;
    }

    // REAL physical stair & arched bridge height solver!
    const g = physics.sampleGround(state.pos.x, state.pos.z);
    if (g.climbed > 0.08) state.stepBoost = 0.075;
    state.stepBoost = Math.max(0, state.stepBoost - dt * 0.45);
    const bob = moving ? Math.sin(state.headBob) * (g.onStep ? 0.075 : 0.05) : 0;
    const targetEyeY = g.groundY + 1.72 + bob + state.stepBoost;
    state.pos.y += (targetEyeY - state.pos.y) * Math.min(1, dt * 13);

    camera.position.copy(state.pos);
    camera.rotation.set(state.pitch, state.yaw, 0);
    sound.updateFootstep(dt, moving, g.onStep);

    // Hold-to-brush Ancient Well (Act III)
    const near = findNearest();
    if (near && near.kind === "hold" && isHoldingInteract && !near.done) {
      state.act3Hold = Math.min(1.6, state.act3Hold + dt);
      handAnim.mode = "reach"; handAnim.holdTimer = 0.15;
      holdRingFg.style.strokeDashoffset = String(289 * (1 - state.act3Hold / 1.6));
      if (state.act3Hold >= 1.6) {
        near.done = true; near.mesh.visible = false;
        state.act3Mirage = true; state.act3MirageTimer = 11.0;
        if (actMirage) actMirage.visible = true;
        const pin = actInteractables.find((x) => x.id === "hairpin");
        if (pin) { pin.hidden = false; pin.mesh.visible = true; }
        addPortal(0, 0, -52.0, "登臨孤臺 → 第四幕");
        sound.playMirageWell();
        showToast(near.seal, near.title, near.quote, 6000);
        holdRingFg.style.strokeDashoffset = "289";
        updateObjective();
      }
    } else if (state.act3Hold > 0) {
      state.act3Hold = Math.max(0, state.act3Hold - dt * 1.3);
      holdRingFg.style.strokeDashoffset = String(289 * (1 - state.act3Hold / 1.6));
    }

    if (near) {
      interactText.textContent = near.label; interactPrompt.classList.remove("hidden");
      mobileInteractLabel.textContent = near.kind === "hold" ? "長按" : near.kind === "relic" ? "拾取" : near.kind === "portal" ? "進入" : "互動";
      mobileInteractBtn.classList.remove("hidden");
    } else { interactPrompt.classList.add("hidden"); mobileInteractBtn.classList.add("hidden"); }
  }

  composer.render();
}

boot().catch((e) => { console.error(e); loadingStatus.textContent = "載入失敗，請重新整理網頁"; });
requestAnimationFrame(animate);
