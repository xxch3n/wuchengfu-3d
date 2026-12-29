import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SoundEngine } from "./audio.js?v=4.1";
import { PhysicsWorld } from "./physics.js?v=4.1";
import { FULL_TEXT_VERSES, NARRATION_ZONES } from "./textData.js?v=4.1";
import { createPersonMesh, createCarriageMesh, createHawkMesh, createTigerSilhouette, createTumbleweed } from "./npcs.js?v=4.1";

const sound = new SoundEngine();
const physics = new PhysicsWorld();
const gltfLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

// DOM
const $ = (id) => document.getElementById(id);
const canvas = $("game-canvas"), loadingScreen = $("loading-screen"), loadingFill = $("loading-fill"), loadingStatus = $("loading-status");
const actTransition = $("act-transition"), transAct = $("trans-act"), transTitle = $("trans-title"), transQuote = $("trans-quote");
const titleScreen = $("title-screen"), startBtn = $("start-btn"), hud = $("hud");
const actSeal = $("act-seal"), actName = $("act-name"), timerText = $("timer-text"), compassDir = $("compass-dir"), objectiveText = $("objective-text");
const textBtn = $("text-btn"), verseCountEl = $("verse-count"), relicBtn = $("relic-btn"), relicCountEl = $("relic-count");
const mirrorBtn = $("mirror-btn"), lanternBtn = $("lantern-btn"), dpadToggleBtn = $("dpad-toggle-btn"), audioBtn = $("audio-btn"), audioLabel = $("audio-label");
const pauseBtn = $("pause-btn"), pauseScreen = $("pause-screen"), pauseStats = $("pause-stats"), resumeBtn = $("resume-btn"), pauseRestartBtn = $("pause-restart-btn"), exitTitleBtn = $("exit-title-btn");
const textDrawer = $("text-drawer"), closeTextBtn = $("close-text-btn"), textList = $("text-list");
const subtitleBar = $("subtitle-bar"), subOriginal = $("sub-original"), subGloss = $("sub-gloss");
const reticle = $("reticle"), interactPrompt = $("interact-prompt"), interactText = $("interact-text");
const poemToast = $("poem-toast"), toastSeal = $("toast-seal"), toastTitle = $("toast-title"), toastQuote = $("toast-quote");
const mobileControls = $("mobile-controls"), mobileInteractBtn = $("mobile-interact-btn"), mobileInteractLabel = $("mobile-interact-label"), holdRingFg = $("hold-ring-fg");
const endingScreen = $("ending-screen"), statTime = $("stat-time"), statVerses = $("stat-verses"), statRelics = $("stat-relics"), roamBtn = $("roam-btn"), restartBtn = $("restart-btn");

// Three.js Setup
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

let composer = null;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.55, 0.88));
  composer.addPass(new OutputPass());
} catch (err) {
  console.warn("Post-processing unavailable, falling back to direct render:", err);
  composer = null;
}
let pmrem = null;
try {
  pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
} catch (err) {
  console.warn("PMREM unavailable:", err);
  pmrem = null;
}

const hemiLight = new THREE.HemisphereLight("#f4c290", "#2c1f16", 0.65); scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight("#ffae5e", 4.0);
sunLight.position.set(28, 18, -80); sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 6; sunLight.shadow.camera.far = 220;
sunLight.shadow.camera.left = -45; sunLight.shadow.camera.right = 45;
sunLight.shadow.camera.top = 45; sunLight.shadow.camera.bottom = -45;
sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

const actGroup = new THREE.Group(); scene.add(actGroup);

function radialTex(c0, c1, c2) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 64;
  const ctx = c.getContext("2d"); const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, c0); g.addColorStop(0.45, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const flameTex = radialTex("rgba(255,248,210,1)", "rgba(255,155,55,0.7)", "rgba(200,50,10,0)");
const dustTex = radialTex("rgba(255,224,168,0.85)", "rgba(232,184,118,0.32)", "rgba(232,184,118,0)");
const wispTex = radialTex("rgba(180,255,230,0.95)", "rgba(75,210,175,0.45)", "rgba(40,140,120,0)");

// Dual-Hand Viewmodel (Right Hand + Left Bronze Lantern)
const sleeveMat = new THREE.MeshStandardMaterial({ color: "#2a221d", roughness: 0.88 });
const cuffMat = new THREE.MeshStandardMaterial({ color: "#8c3c2e", roughness: 0.72 });
const skinMat = new THREE.MeshStandardMaterial({ color: "#d6b090", roughness: 0.65 });
const bronzeMat = new THREE.MeshStandardMaterial({ color: "#3d2f1d", metalness: 0.85, roughness: 0.36 });

const handRig = new THREE.Group(); handRig.position.set(0.32, -0.32, -0.52); camera.add(handRig);
const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.36, 12), sleeveMat);
rArm.rotation.x = Math.PI * 0.44; rArm.rotation.z = 0.16; rArm.position.set(0.05, -0.04, 0.12); handRig.add(rArm);
const rCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.05, 12), cuffMat);
rCuff.rotation.x = Math.PI * 0.44; rCuff.rotation.z = 0.16; rCuff.position.set(0.025, 0, -0.03); handRig.add(rCuff);
const palmGroup = new THREE.Group(); palmGroup.position.set(0, 0.015, -0.08); handRig.add(palmGroup);
palmGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.032, 0.092), skinMat));
const fingers = [];
for (let i = 0; i < 4; i++) {
  const fg = new THREE.Group(); fg.position.set(-0.027 + i * 0.018, 0.004, -0.045);
  const seg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.058), skinMat); seg.position.z = -0.026;
  fg.add(seg); palmGroup.add(fg); fingers.push(fg);
}
const heldSlot = new THREE.Group(); heldSlot.position.set(0, 0.055, -0.055); palmGroup.add(heldSlot);

const lanternRig = new THREE.Group(); lanternRig.position.set(-0.34, -0.26, -0.54); camera.add(lanternRig);
const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.078, 0.28, 10), sleeveMat);
lArm.rotation.x = Math.PI * 0.46; lArm.rotation.z = -0.14; lArm.position.set(-0.05, -0.04, 0.14); lanternRig.add(lArm);
const lBody = new THREE.Group(); lanternRig.add(lBody);
const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.06, 6), bronzeMat); lCap.position.y = 0.075; lBody.add(lCap);
const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.08, 0.028, 6), bronzeMat); lBase.position.y = -0.075; lBody.add(lBase);
lBody.add(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.13, 6), new THREE.MeshBasicMaterial({ color: "#ffcf78", transparent: true, opacity: 0.72 })));
const lFlame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
lFlame.scale.set(0.14, 0.18, 1); lBody.add(lFlame);
const lanternLight = new THREE.PointLight("#ffab4c", 5.8, 18, 1.5); lanternLight.position.set(0, 0.05, -0.1); lanternRig.add(lanternLight);

// State
const ACT_META_UI = [
  { seal: "壹", short: "全盛廣陵", title: "第一段：漕渠形勝・全盛廣陵", quote: "「當昔全盛之時，車掛轊，人駕肩，廛閈撲地，歌吹沸天。」" },
  { seal: "貳", short: "當下蕪城", title: "第二段：澤葵依井・當下蕪城", quote: "「直視千里外，唯見起黃埃。凝思寂聽，心傷已摧。」" },
  { seal: "參", short: "薰歇燼滅", title: "第三段：歌堂舞閣・薰歇燼滅", quote: "「東都妙姬，南國麗人……皆薰歇燼滅，光沉響絕。」" },
  { seal: "肆", short: "蕪城之歌", title: "第四段：抽琴命操・蕪城之歌", quote: "「邊風急兮城上寒，井逕滅兮丘隴殘。千齡兮萬代，共盡兮何言！」" }
];
const RUNE_ORDER = ["rune_right", "rune_left", "rune_center"];

const state = {
  mode: "loading", meta: null, actIndex: 0, elapsed: 0,
  pos: new THREE.Vector3(0, 1.72, 5.5), yaw: 0, pitch: -0.02, headBob: 0, stepBoost: 0,
  lanternOn: false, dpadVisible: false,
  versesSeen: new Set(), relics: new Set(),
  act1Braziers: 0, act1Done: false,
  runeSeq: [], act2GateOpen: false, act2GateProg: 0,
  act3MirrorTimer: 0, act3MirageDone: false,
  act4GuqinStep: 0
};

let actInteractables = [], actPortcullis = null, portcullisBaseY = 0, actPortalMesh = null;
let actBraziers = [], actDust = null, actLeaves = [], actWisps = [], actAnimators = [];
let actMirrorGroup = null, actMirrorMat = null;
let handAnim = { reach: 0, holdTimer: 0, mode: "idle" };
let subTimer = null, lastSubId = null, toastTimer = null;

function unlockVerse(id, showSub = true) {
  const v = FULL_TEXT_VERSES.find((x) => x.id === id);
  if (!v) return;
  if (!state.versesSeen.has(id)) {
    state.versesSeen.add(id);
    verseCountEl.textContent = `${state.versesSeen.size} / 32`;
  }
  if (showSub) {
    subOriginal.textContent = v.text;
    subGloss.textContent = v.gloss;
    subtitleBar.classList.add("visible");
    if (subTimer) clearTimeout(subTimer);
    subTimer = setTimeout(() => subtitleBar.classList.remove("visible"), 6200);
  }
}

function showToast(seal, title, quote, ms = 4800) {
  toastSeal.textContent = seal; toastTitle.textContent = title; toastQuote.textContent = quote;
  poemToast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => poemToast.classList.remove("visible"), ms);
}

function buildAntique(kind, colorHex) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.72, roughness: 0.26, emissive: colorHex, emissiveIntensity: 0.25 });
  const geo = kind === "coin" ? new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16)
    : kind === "box" ? new THREE.BoxGeometry(0.32, 0.16, 0.24)
    : kind === "pin" ? new THREE.ConeGeometry(0.065, 0.44, 8)
    : kind === "flute" ? new THREE.CylinderGeometry(0.04, 0.04, 0.56, 10)
    : new THREE.OctahedronGeometry(0.2, 0);
  const mesh = new THREE.Mesh(geo, m);
  if (kind === "coin") mesh.rotation.x = Math.PI * 0.5;
  if (kind === "pin") mesh.rotation.z = 0.6;
  if (kind === "flute") mesh.rotation.z = 1.25;
  mesh.castShadow = true; g.add(mesh);
  const glint = new THREE.PointLight(colorHex, 1.0, 5.2, 2.0); glint.position.y = 0.2; g.add(glint);
  actGroup.add(g); return g;
}

function addFlame(x, y, z, lit = true) {
  const pl = new THREE.PointLight("#ff8c3a", lit ? 4.8 : 0.0, 16, 1.6); pl.position.set(x, y + 0.35, z); actGroup.add(pl);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.position.set(x, y + 0.15, z); sp.scale.set(0.68, 0.94, 1); sp.visible = lit; actGroup.add(sp);
  actBraziers.push({ light: pl, flame: sp, lit, phase: Math.random() * 10 });
}

function addPortal(x, y, z, label) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.14, 12, 32), new THREE.MeshBasicMaterial({ color: "#ffd980", transparent: true, opacity: 0.78 }));
  ring.position.set(x, y + 2.35, z); actGroup.add(ring);
  const glow = new THREE.PointLight("#ffcb6b", 3.5, 16, 1.5); glow.position.set(x, y + 2.35, z); actGroup.add(glow);
  actPortalMesh = ring;
  actInteractables.push({ id: "portal_next", kind: "portal", label, pos: new THREE.Vector3(x, y, z), radius: 4.0, mesh: ring, baseY: y + 2.35, done: false });
}

function clearAct() {
  while (actGroup.children.length) actGroup.remove(actGroup.children[0]);
  actInteractables = []; actBraziers = []; actLeaves = []; actWisps = []; actAnimators = [];
  actPortcullis = null; actPortalMesh = null; actMirrorGroup = null; actDust = null; lastSubId = null;
}

async function loadAct(idx, showTrans = true) {
  const sMeta = state.meta.scenes[idx];
  state.actIndex = idx;
  if (showTrans) {
    const ui = ACT_META_UI[idx];
    transAct.textContent = ui.seal; transTitle.textContent = ui.title; transQuote.textContent = ui.quote;
    actTransition.classList.remove("hidden");
    await new Promise((r) => setTimeout(r, 420));
  }
  clearAct();
  physics.loadScene(sMeta);

  scene.fog = new THREE.FogExp2(sMeta.fogColor, sMeta.fogDensity);
  sunLight.color.set(sMeta.sunColor); sunLight.intensity = sMeta.sunIntensity;
  hemiLight.color.set(sMeta.hemiSky); hemiLight.groundColor.set(sMeta.hemiGround); hemiLight.intensity = sMeta.hemiIntensity;
  renderer.toneMappingExposure = sMeta.exposure;

  await new Promise((res) => {
    texLoader.load(`${sMeta.sky}?v=4.1`, (t) => {
      try {
        t.mapping = THREE.EquirectangularReflectionMapping;
        t.colorSpace = THREE.SRGBColorSpace;
        scene.background = t;
        if (pmrem) {
          scene.environment = pmrem.fromEquirectangular(t).texture;
        }
      } catch (err) {
        console.warn("Sky PMREM skipped:", err);
      }
      res();
    }, undefined, () => res());
  });

  await new Promise((res, rej) => {
    gltfLoader.load(`${sMeta.glb}?v=4.1`, (gltf) => {
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = !["CleanStone", "RuinedGround", "SnowGround", "PoplarLeaf", "WillowLeaf", "JadeLeaf", "CanalWater"].includes(o.name);
          o.receiveShadow = true;
          if (o.material) {
            if (o.material.normalMap) o.material.normalScale?.set(1.75, 1.75);
            if (o.name === "VermilionBrick") { o.material.color?.setHex(0xb8a395); o.material.roughness = 0.9; }
            if (["PoplarLeaf", "WillowLeaf", "JadeLeaf"].includes(o.name)) {
              o.material.alphaTest = 0.35; o.material.transparent = true; o.material.side = THREE.DoubleSide; o.material.depthWrite = true;
            }
            if (o.name === "CanalWater") { o.material.transparent = true; o.material.opacity = 0.84; o.material.roughness = 0.14; o.material.metalness = 0.25; }
            o.material.needsUpdate = true;
          }
          if (o.name === "IronPortcullis") { actPortcullis = o; portcullisBaseY = o.position.y; }
        }
      });
      actGroup.add(gltf.scene); res();
    }, undefined, rej);
  });

  // Particles
  const dGeo = new THREE.BufferGeometry(); const dPos = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) { dPos[i*3] = (Math.random()-0.5)*44; dPos[i*3+1] = 0.4+Math.random()*11; dPos[i*3+2] = 8-Math.random()*68; }
  dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  actDust = new THREE.Points(dGeo, new THREE.PointsMaterial({ map: dustTex, color: idx === 3 ? "#cfe0f5" : "#f0c888", size: idx === 3 ? 0.22 : 0.28, transparent: true, opacity: idx === 0 ? 0.3 : 0.56, depthWrite: false, blending: THREE.AdditiveBlending }));
  actGroup.add(actDust);

  mirrorBtn.classList.toggle("hidden", idx !== 2);

  // Act-specific Living NPCs, Creatures, Relics & Puzzles!
  if (idx === 0) {
    // 昔日廣陵：行人、馬車、守衛、舞姬、鹽田銅山
    addFlame(-3.8, 1.54, -5, true); addFlame(3.8, 1.54, -5, true);
    [[-3.8, 1.54, -28], [3.8, 1.54, -28], [3.8, 1.54, -48]].forEach(([x, y, z], i) => {
      addFlame(x, y, z, false);
      actInteractables.push({ id: `brazier_${i}`, kind: "brazier", label: `點燃 市井烽櫓 (${i+1}/3)`, bIndex: actBraziers.length - 1, pos: new THREE.Vector3(x, 1, z), radius: 3.4, done: false });
    });
    // Strolling citizens (人駕肩)
    [[-5.2, -31, "#3f6a73", 1], [5.2, -41, "#944234", -1], [-4.8, -46, "#c2994f", 1]].forEach(([x, z, col, dir], i) => {
      const p = createPersonMesh({ robe: col, sash: "#e8c47a" }); p.position.set(x, 0, z); actGroup.add(p);
      actAnimators.push((t) => { p.position.z = z + Math.sin(t * 0.45 + i) * 5.2 * dir; p.rotation.y = Math.cos(t * 0.45 + i) * dir > 0 ? 0 : Math.PI; p.userData.leftArm.rotation.x = Math.sin(t * 4) * 0.35; p.userData.rightArm.rotation.x = -Math.sin(t * 4) * 0.35; });
    });
    // Watchtower Guards (士馬精妍)
    for (const gx of [-4.6, 4.6]) {
      const g = createPersonMesh({ robe: "#54322b", sash: "#d4a652", hat: "#292220" }); g.position.set(gx, 0, -54.2); actGroup.add(g);
    }
    // Rolling Carriage (車掛轊)
    const cart = createCarriageMesh(); cart.position.set(-2.4, 0, -35); actGroup.add(cart);
    actAnimators.push((t) => { const z = -30 - ((t * 2.2) % 22); cart.position.z = z; cart.userData.wheels.forEach((w) => (w.rotation.x = -t * 3.8)); });
    // Merchant NPC greeting
    const merch = createPersonMesh({ robe: "#7a5330", sash: "#d9b066" }); merch.position.set(-7.6, 0, -34); merch.rotation.y = Math.PI * 0.5; actGroup.add(merch);
    actInteractables.push({ id: "npc_merch", kind: "npc", label: "詢問 鹽商老賈", seal: "商", title: "廣陵鹽商", quote: "「孳貨鹽田，鏟利銅山！客官且上右側銅亭一觀。」", verseId: "v06", pos: merch.position.clone(), radius: 3.4, done: false });

    const r1 = buildAntique("crystal", "#d4ecf2"); r1.position.set(-12.5, 1.15, -34);
    actInteractables.push({ id: "salt_jade", kind: "relic", label: "拾取 鹽田晶魄", color: "#d4ecf2", verseId: "v06", pos: r1.position.clone(), radius: 3.3, mesh: r1, baseY: 1.15, done: state.relics.has("salt_jade") });
    if (state.relics.has("salt_jade")) r1.visible = false;
    const r2 = buildAntique("coin", "#f0a94f"); r2.position.set(12.8, 2.25, -34);
    actInteractables.push({ id: "copper_gold", kind: "relic", label: "拾取 銅山赤金", color: "#f0a94f", verseId: "v07", pos: r2.position.clone(), radius: 3.6, mesh: r2, baseY: 2.25, done: state.relics.has("copper_gold") });
    if (state.relics.has("copper_gold")) r2.visible = false;
    if (state.act1Done) addPortal(0, 0, -56.5, "五百載轉瞬 → 第二段");
  } else if (idx === 1) {
    // 當下蕪城：遺老 NPC、飢鷹盤旋、伏虎剪影、孤蓬滾動、磁石三柱陣
    [[-3.8, -6], [3.8, -6], [-3.8, -22], [3.8, -22], [-3.8, -42], [3.8, -42]].forEach(([x, z]) => addFlame(x, 1.54, z, true));
    // White-haired Elder NPC (遺老)
    const elder = createPersonMesh({ robe: "#4a443c", sash: "#7a7060", hat: null, hair: "#d4cfc7" }); elder.position.set(4.6, 0, -10); elder.rotation.y = -Math.PI * 0.45; actGroup.add(elder);
    actInteractables.push({ id: "npc_elder", kind: "npc", label: "對話 廣陵遺老", seal: "老", title: "廣陵遺老", quote: "「五百餘載，瓜剖豆分……如今直視千里外，唯見起黃埃矣。」", verseId: "v13", pos: elder.position.clone(), radius: 3.6, done: false });
    // Circling hawks (飢鷹寒鴟)
    for (let i = 0; i < 2; i++) {
      const h = createHawkMesh(); actGroup.add(h);
      actAnimators.push((t) => { const a = t * 0.5 + i * 3.14; h.position.set(Math.cos(a) * 10, 9.5 + Math.sin(t + i) * 1.2, -28 + Math.sin(a) * 11); h.rotation.y = -a; h.userData.lw.rotation.z = Math.sin(t * 7 + i) * 0.28; h.userData.rw.rotation.z = -Math.sin(t * 7 + i) * 0.28; });
    }
    // Crouching Tiger silhouette in rubble (伏虣藏虎)
    const tiger = createTigerSilhouette(); tiger.position.set(-13.8, 0, -20); tiger.rotation.y = 0.7; actGroup.add(tiger);
    // Rolling tumbleweeds (孤蓬自振)
    for (let i = 0; i < 2; i++) {
      const tw = createTumbleweed(); actGroup.add(tw);
      actAnimators.push((t) => { const x = ((t * (2.6 + i * 0.7) + i * 16) % 32) - 16; tw.position.set(x, 0.34 + Math.abs(Math.sin(t * 4 + i)) * 0.25, -18 - i * 16); tw.rotation.z = -t * 4.5; });
    }
    const r1 = buildAntique("coin", "#d4a652"); r1.position.set(12.2, 1.32, -26);
    actInteractables.push({ id: "tiger_tally", kind: "relic", label: "拾取 戰場虎符", color: "#d4a652", verseId: "v18", pos: r1.position.clone(), radius: 3.6, mesh: r1, baseY: 1.32, done: state.relics.has("tiger_tally") });
    if (state.relics.has("tiger_tally")) r1.visible = false;
    const r2 = buildAntique("crystal", "#55c8e0"); r2.position.set(-13.2, 1.25, -38);
    actInteractables.push({ id: "magnet_shard", kind: "relic", label: "拾取 磁石殘片", color: "#55c8e0", verseId: "v11", pos: r2.position.clone(), radius: 3.4, mesh: r2, baseY: 1.25, done: state.relics.has("magnet_shard") });
    if (state.relics.has("magnet_shard")) r2.visible = false;
    actInteractables.push({ id: "clue_stele", kind: "clue", label: "閱讀 廣陵殘碑", seal: "碑", title: "廣陵殘碑", quote: "「欲啟磁石之關，當先右、次左、終中。」", verseId: "v23", pos: new THREE.Vector3(-11.0, 1.2, -28), radius: 3.5, done: false });
    [{ id: "rune_left", x: -4.0, label: "引動 左石柱" }, { id: "rune_center", x: 0.0, label: "引動 中石柱" }, { id: "rune_right", x: 4.0, label: "引動 右石柱" }].forEach((ob) => {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: "#3d6a78", emissive: "#1c4a59", emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.25 }));
      orb.position.set(ob.x, 2.6, -47.0); actGroup.add(orb);
      actInteractables.push({ id: ob.id, kind: "rune", label: ob.label, pos: new THREE.Vector3(ob.x, 1.2, -47.0), radius: 3.1, mesh: orb, baseY: 2.6, done: false });
    });
    if (state.act2GateOpen) { physics.disableTag("gate_portcullis"); if (actPortcullis) actPortcullis.position.y = portcullisBaseY + 6.4; addPortal(0, 0, -56.5, "步入宮苑 → 第三段"); }
  } else if (idx === 2) {
    // 第三段：薰歇燼滅・宮苑遺夢（「照古」鏡面喚回麗人舞影！）
    addFlame(-6.8, 1.54, -24, true); addFlame(6.8, 1.54, -24, true);
    for (let i = 0; i < 8; i++) {
      const w = new THREE.Sprite(new THREE.SpriteMaterial({ map: wispTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      w.position.set((Math.random()-0.5)*28, 1.2+Math.random()*2.5, -10-Math.random()*34); w.scale.set(0.65, 0.65, 1);
      w.userData = { bx: w.position.x, by: w.position.y, ph: Math.random()*6.28 }; actGroup.add(w); actWisps.push(w);
    }
    const lg = new THREE.PlaneGeometry(0.18, 0.24), lm = new THREE.MeshBasicMaterial({ color: "#b88a3e", side: THREE.DoubleSide });
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(lg, lm); m.position.set((Math.random()-0.5)*30, 1+Math.random()*10, -6-Math.random()*42);
      m.userData = { speed: 0.7+Math.random()*0.4 }; actGroup.add(m); actLeaves.push(m);
    }
    // 「照古」 Golden Revival Group: Dancers + Gilded Drapes!
    actMirrorGroup = new THREE.Group(); actMirrorGroup.position.set(0, 0.16, -24); actMirrorGroup.visible = false;
    actMirrorMat = new THREE.MeshBasicMaterial({ color: "#ffd885", transparent: true, opacity: 0.0 });
    const d1 = createPersonMesh({ robe: "#d96b52", sash: "#ffd885", hat: null, hair: "#1a1412", sleeves: true }); d1.position.set(-1.6, 0, 0); actMirrorGroup.add(d1);
    const d2 = createPersonMesh({ robe: "#4e948e", sash: "#ffd885", hat: null, hair: "#1a1412", sleeves: true }); d2.position.set(1.6, 0, 0); actMirrorGroup.add(d2);
    const canopy = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.6, 32), actMirrorMat); canopy.rotation.x = -Math.PI * 0.5; canopy.position.y = 4.6; actMirrorGroup.add(canopy);
    actGroup.add(actMirrorGroup);
    actAnimators.push((t) => {
      if (actMirrorGroup.visible) {
        actMirrorGroup.rotation.y = t * 0.35;
        d1.userData.leftArm.rotation.z = Math.sin(t * 2.5) * 0.65 + 0.9; d1.userData.rightArm.rotation.z = -Math.sin(t * 2.5) * 0.65 - 0.9;
        d2.userData.leftArm.rotation.z = Math.cos(t * 2.5) * 0.65 + 0.9; d2.userData.rightArm.rotation.z = -Math.cos(t * 2.5) * 0.65 - 0.9;
      }
    });
    // Beauty apparition NPC
    const lady = createPersonMesh({ robe: "#8f5460", sash: "#f0d49a", hat: null, hair: "#21181a", sleeves: true }); lady.position.set(-12.5, 0.64, -20.5); lady.rotation.y = Math.PI * 0.4; actGroup.add(lady);
    actInteractables.push({ id: "npc_lady", kind: "npc", label: "聆聽 南國麗人", seal: "麗", title: "南國麗人", quote: "「豈憶同輿之愉樂，離宮之苦辛哉？天道如何，吞恨者多！」", verseId: "v28", pos: lady.position.clone(), radius: 3.8, done: false });

    const r1 = buildAntique("pin", "#e3cfa3"); r1.position.set(-11.2, 1.05, -18.5);
    actInteractables.push({ id: "step_jade", kind: "relic", label: "拾取 殘玉步搖", color: "#e3cfa3", verseId: "v25", pos: r1.position.clone(), radius: 3.5, mesh: r1, baseY: 1.05, done: state.relics.has("step_jade") });
    if (state.relics.has("step_jade")) r1.visible = false;
    const r2 = buildAntique("box", "#a84638"); r2.position.set(12.8, 1.4, -32);
    actInteractables.push({ id: "lacquer_box", kind: "relic", label: "拾取 魚龍玉佩", color: "#a84638", verseId: "v27", pos: r2.position.clone(), radius: 3.5, mesh: r2, baseY: 1.4, done: state.relics.has("lacquer_box") });
    if (state.relics.has("lacquer_box")) r2.visible = false;
    const pin = buildAntique("pin", "#f0dca0"); pin.position.set(0, 1.15, -19.2); pin.visible = state.act3MirageDone && !state.relics.has("hairpin");
    actInteractables.push({ id: "hairpin", kind: "relic", label: "拾取 妙姬玉簪", color: "#f0dca0", verseId: "v29", pos: pin.position.clone(), radius: 3.6, mesh: pin, baseY: 1.15, done: state.relics.has("hairpin"), hidden: !state.act3MirageDone });
    if (state.act3MirageDone) addPortal(0, 0, -52.0, "登臨孤臺 → 第四段");
  } else if (idx === 3) {
    // 第四段：鮑照本人 + 22 級實體石階 + 斷弦古琴
    addFlame(-4.6, 7.0, -45.0, true); addFlame(4.6, 7.0, -45.0, true);
    const poet = createPersonMesh({ robe: "#2a3447", sash: "#c9b386", hat: "#1b202b" }); poet.position.set(-2.2, 5.46, -45.0); poet.rotation.y = Math.PI * 0.15; actGroup.add(poet);
    actInteractables.push({ id: "npc_baozhao", kind: "npc", label: "拜見 參軍鮑照", seal: "鮑", title: "鮑照（明遠）", quote: "「余登廣陵故城，凝思寂聽，乃抽琴命操，為蕪城之歌。」", verseId: "v31", pos: poet.position.clone(), radius: 3.8, done: false });
    const r1 = buildAntique("box", "#d4c39b"); r1.position.set(-4.6, 3.2, -24.5);
    actInteractables.push({ id: "poet_scroll", kind: "relic", label: "閱讀 鮑照題壁", color: "#d4c39b", verseId: "v24", pos: r1.position.clone(), radius: 3.6, mesh: r1, baseY: 3.2, done: state.relics.has("poet_scroll") });
    if (state.relics.has("poet_scroll")) r1.visible = false;
    const r2 = buildAntique("flute", "#c9dce8"); r2.position.set(-8.6, 6.0, -45.0);
    actInteractables.push({ id: "flute", kind: "relic", label: "拾取 孤城殘笛", color: "#c9dce8", verseId: "v32", pos: r2.position.clone(), radius: 3.6, mesh: r2, baseY: 6.0, done: state.relics.has("flute") });
    if (state.relics.has("flute")) r2.visible = false;
    const qin = buildAntique("box", "#e0b46b"); qin.position.set(0, 6.68, -45.5); qin.scale.set(0.8, 0.55, 0.8);
    actInteractables.push({ id: "guqin", kind: "guqin", label: `撫奏 斷弦古琴 (${Math.min(4, state.act4GuqinStep+1)}/4)`, color: "#e0b46b", pos: new THREE.Vector3(0, 5.4, -45.5), radius: 4.2, mesh: qin, baseY: 6.68, done: state.act4GuqinStep >= 4 });
  }

  state.pos.set(sMeta.spawn[0], sMeta.spawn[1] + 1.72, sMeta.spawn[2]);
  state.yaw = sMeta.spawnYaw || 0; state.pitch = -0.02; physics.footY = sMeta.spawn[1];
  state.lanternOn = Boolean(sMeta.lanternAuto); lanternBtn.classList.toggle("active", state.lanternOn);
  actSeal.textContent = ACT_META_UI[idx].seal; actName.textContent = ACT_META_UI[idx].short;
  sound.setActAmbience(idx); refreshTextDrawer(); updateObjective();

  if (showTrans) { sound.playActBell(); await new Promise((r) => setTimeout(r, 950)); actTransition.classList.add("hidden"); }
}

function triggerMirrorOfPast() {
  if (state.actIndex !== 2 || state.mode !== "playing") return;
  sound.playMirageWell();
  state.act3MirrorTimer = 12.0;
  if (actMirrorGroup) actMirrorGroup.visible = true;
  if (!state.act3MirageDone) {
    state.act3MirageDone = true;
    const pin = actInteractables.find((x) => x.id === "hairpin");
    if (pin) { pin.hidden = false; pin.mesh.visible = true; }
    addPortal(0, 0, -52.0, "登臨孤臺 → 第四段");
  }
  unlockVerse("v27", true);
  showToast("照古", "追憶銅鏡", "昔日歌堂舞影重現，片刻後薰歇燼滅。", 5000);
  updateObjective();
}

function refreshTextDrawer() {
  verseCountEl.textContent = `${state.versesSeen.size} / 32`;
  relicCountEl.textContent = `${state.relics.size} / 9`;
  textList.innerHTML = "";
  for (const v of FULL_TEXT_VERSES) {
    const seen = state.versesSeen.has(v.id);
    const el = document.createElement("div");
    el.className = `clue-item${seen ? " done" : ""}`;
    el.innerHTML = `<div class="clue-head"><span>第${["一","二","三","四"][v.p-1]}段</span><span class="clue-status">${seen ? "已覽" : "待訪"}</span></div><p class="clue-text" style="color:${seen ? "#f8edd6" : "rgba(245,233,210,0.45)"}">${seen ? v.text : "「尚待於廣陵遺址中親覽此景。」"}</p>${seen ? `<p class="clue-text" style="margin-top:3px;opacity:0.75">${v.gloss}</p>` : ""}`;
    textList.appendChild(el);
  }
}

function updateObjective() {
  if (state.actIndex === 0) objectiveText.textContent = state.act1Done ? "穿過北門時空之境 → 第二段" : `點燃市井烽櫓 (${state.act1Braziers}/3) 並訪鹽商銅亭`;
  else if (state.actIndex === 1) objectiveText.textContent = state.act2GateOpen ? "穿過磁石鐵關 → 第三段" : (state.relics.has("magnet_shard") ? `依殘碑引動三石柱 (${state.runeSeq.length}/3)` : "訪遺老、讀殘碑並尋磁石殘片");
  else if (state.actIndex === 2) objectiveText.textContent = state.act3MirageDone ? "拾取妙姬玉簪，前往北門 → 第四段" : "按「照古」(Q) 喚回昔日舞影";
  else objectiveText.textContent = state.act4GuqinStep < 4 ? `登 22 級石階見鮑照，撫奏古琴 (${state.act4GuqinStep}/4)` : "全篇終章，自由漫步寒月孤臺";
}

function findNearest() {
  let best = null, bd = Infinity;
  for (const it of actInteractables) {
    if (it.done || it.hidden) continue;
    const d = Math.hypot(state.pos.x - it.pos.x, state.pos.z - it.pos.z);
    if (d <= it.radius && d < bd) { best = it; bd = d; }
  }
  return best;
}

function tryInteract() {
  if (state.mode !== "playing") return;
  const it = findNearest(); if (!it) return;
  sound.init();
  if (it.kind === "portal") { loadAct(state.actIndex + 1, true); return; }
  if (it.kind === "npc" || it.kind === "clue") {
    sound.playActBell();
    if (it.verseId) unlockVerse(it.verseId, true);
    showToast(it.seal, it.title, it.quote, 5600);
    return;
  }
  if (it.kind === "brazier") {
    it.done = true; const b = actBraziers[it.bIndex]; if (b) { b.lit = true; b.flame.visible = true; b.light.intensity = 5.0; }
    state.act1Braziers += 1; handAnim.mode = "reach"; handAnim.holdTimer = 0.45; sound.playBrazierIgnite();
    if (state.act1Braziers >= 3 && !state.act1Done) {
      state.act1Done = true; addPortal(0, 0, -56.5, "五百載轉瞬 → 第二段");
      unlockVerse("v12", true); showToast("盛", "歌吹沸天", "三座烽櫓齊明！北門時空之境已啟。");
    } else showToast("火", "點燃烽櫓", `已點亮 ${state.act1Braziers} / 3 座。`, 2400);
    updateObjective(); return;
  }
  if (it.kind === "rune") {
    if (!state.relics.has("magnet_shard")) { showToast("磁", "磁石三柱陣", "尚缺「磁石殘片」，請先於左側殘牆密室尋獲。"); return; }
    const exp = RUNE_ORDER[state.runeSeq.length]; handAnim.mode = "reach"; handAnim.holdTimer = 0.45;
    if (it.id === exp) {
      it.done = true; it.mesh.material.color.set("#7ef0ff"); it.mesh.material.emissive.set("#3ce2ff"); it.mesh.material.emissiveIntensity = 1.6;
      state.runeSeq.push(it.id); sound.playRuneChime(state.runeSeq.length - 1);
      if (state.runeSeq.length === 3) {
        state.act2GateOpen = true; physics.disableTag("gate_portcullis"); addPortal(0, 0, -56.5, "步入宮苑 → 第三段");
        sound.playLodestoneGate(); showToast("關", "磁石禦衝", "三柱共鳴，玄鐵閘門轟然升起！");
      } else showToast("符", "磁力共鳴", `已引動 ${state.runeSeq.length} / 3 石柱。`, 2200);
    } else {
      state.runeSeq = [];
      actInteractables.filter((x) => x.kind === "rune").forEach((r) => { r.done = false; r.mesh.material.color.set("#3d6a78"); r.mesh.material.emissive.set("#1c4a59"); r.mesh.material.emissiveIntensity = 0.5; });
      sound.playRuneWrong(); showToast("誤", "順序錯亂", "殘碑銘曰：先右、次左、終中。", 3400);
    }
    updateObjective(); return;
  }
  if (it.kind === "relic") {
    it.done = true; if (it.mesh) it.mesh.visible = false; state.relics.add(it.id);
    if (it.verseId) unlockVerse(it.verseId, true);
    handAnim.mode = "pickup"; handAnim.holdTimer = 1.25;
    while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]);
    heldSlot.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), new THREE.MeshStandardMaterial({ color: it.color || "#ffd885", emissive: it.color || "#ffd885", emissiveIntensity: 0.45 })));
    sound.playRelicPickup(); refreshTextDrawer(); return;
  }
  if (it.kind === "guqin") {
    const lines = ["邊風急兮城上寒，", "井逕滅兮丘隴殘。", "千齡兮萬代，", "共盡兮何言！"];
    handAnim.mode = "reach"; handAnim.holdTimer = 0.65; sound.playGuqinString(state.act4GuqinStep);
    showToast("歌", `撫弦 ${state.act4GuqinStep+1}/4`, lines[state.act4GuqinStep], 4200);
    state.act4GuqinStep += 1; it.label = `撫奏 斷弦古琴 (${Math.min(4, state.act4GuqinStep+1)}/4)`; updateObjective();
    if (state.act4GuqinStep >= 4) {
      it.done = true; if (it.mesh) it.mesh.visible = false; state.relics.add("guqin"); unlockVerse("v32", true); refreshTextDrawer();
      state.mode = "ending"; document.exitPointerLock?.();
      statTime.textContent = `${String(Math.floor(state.elapsed/60)).padStart(2,"0")}:${String(Math.floor(state.elapsed%60)).padStart(2,"0")}`;
      statVerses.textContent = `${state.versesSeen.size} / 32`; statRelics.textContent = `${state.relics.size} / 9`;
      reticle.classList.add("hidden"); interactPrompt.classList.add("hidden"); mobileControls.classList.add("hidden");
      setTimeout(() => endingScreen.classList.remove("hidden"), 1500);
    }
  }
}

// Input Listeners
const keys = new Set(), touchMove = { forward: false, backward: false, left: false, right: false };
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "escape" && (state.mode === "playing" || state.mode === "paused")) { togglePause(); return; }
  if (k === "f" && state.mode === "playing") { state.lanternOn = !state.lanternOn; lanternBtn.classList.toggle("active", state.lanternOn); return; }
  if (k === "q" && state.mode === "playing") { triggerMirrorOfPast(); return; }
  keys.add(k); if (k === "e") tryInteract();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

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
canvas.addEventListener("touchstart", (e) => { if (state.mode === "playing") for (const t of e.changedTouches) if (t.clientX > window.innerWidth * 0.34 && lookTouchId === null) { lookTouchId = t.identifier; tX = t.clientX; tY = t.clientY; } }, { passive: true });
canvas.addEventListener("touchmove", (e) => { if (state.mode === "playing" && lookTouchId !== null) for (const t of e.changedTouches) if (t.identifier === lookTouchId) { state.yaw -= (t.clientX - tX) * 0.0052; state.pitch = Math.max(-1.0, Math.min(1.0, state.pitch - (t.clientY - tY) * 0.0045)); tX = t.clientX; tY = t.clientY; } }, { passive: true });
canvas.addEventListener("touchend", (e) => { for (const t of e.changedTouches) if (t.identifier === lookTouchId) lookTouchId = null; });

document.querySelectorAll(".dpad-btn").forEach((btn) => {
  const dir = btn.dataset.dir;
  btn.addEventListener("pointerdown", (e) => { e.preventDefault(); touchMove[dir] = true; btn.classList.add("active"); sound.init(); });
  ["pointerup","pointerleave","pointercancel"].forEach((ev) => btn.addEventListener(ev, () => { touchMove[dir] = false; btn.classList.remove("active"); }));
});
mobileInteractBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); tryInteract(); });
interactPrompt.addEventListener("click", tryInteract);
mirrorBtn.addEventListener("click", triggerMirrorOfPast);

function togglePause() {
  if (state.mode === "playing") {
    state.mode = "paused"; document.exitPointerLock?.();
    pauseStats.textContent = `原文 ${state.versesSeen.size} / 32　｜　遺珍 ${state.relics.size} / 9`;
    pauseScreen.classList.remove("hidden"); reticle.classList.add("hidden"); mobileControls.classList.add("hidden");
  } else if (state.mode === "paused") {
    state.mode = "playing"; pauseScreen.classList.add("hidden"); reticle.classList.remove("hidden");
    if (state.dpadVisible) mobileControls.classList.remove("hidden");
  }
}

async function enterAct(idx) {
  sound.init();
  titleScreen.classList.add("hidden"); pauseScreen.classList.add("hidden"); endingScreen.classList.add("hidden"); textDrawer.classList.add("hidden");
  hud.classList.remove("hidden"); reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  await loadAct(idx, true); state.mode = "playing";
}

startBtn.addEventListener("click", () => enterAct(0));
document.querySelectorAll(".chap-chip").forEach((b) => b.addEventListener("click", () => enterAct(Number(b.dataset.act))));
pauseBtn.addEventListener("click", togglePause); resumeBtn.addEventListener("click", togglePause);
pauseRestartBtn.addEventListener("click", () => enterAct(state.actIndex));
exitTitleBtn.addEventListener("click", () => { state.mode = "title"; pauseScreen.classList.add("hidden"); hud.classList.add("hidden"); reticle.classList.add("hidden"); mobileControls.classList.add("hidden"); subtitleBar.classList.remove("visible"); titleScreen.classList.remove("hidden"); });
roamBtn.addEventListener("click", () => { endingScreen.classList.add("hidden"); reticle.classList.remove("hidden"); if (state.dpadVisible) mobileControls.classList.remove("hidden"); state.mode = "playing"; });
restartBtn.addEventListener("click", () => { state.elapsed = 0; state.relics.clear(); state.versesSeen.clear(); state.act1Braziers = 0; state.act1Done = false; state.runeSeq = []; state.act2GateOpen = false; state.act2GateProg = 0; state.act3MirageDone = false; state.act4GuqinStep = 0; enterAct(0); });
lanternBtn.addEventListener("click", () => { state.lanternOn = !state.lanternOn; lanternBtn.classList.toggle("active", state.lanternOn); });
dpadToggleBtn.addEventListener("click", () => { state.dpadVisible = !state.dpadVisible; mobileControls.classList.toggle("hidden", !state.dpadVisible || state.mode !== "playing"); });
audioBtn.addEventListener("click", () => { const n = !sound.enabled; sound.setEnabled(n); audioLabel.textContent = n ? "音" : "靜"; });
textBtn.addEventListener("click", () => { refreshTextDrawer(); textDrawer.classList.toggle("hidden"); });
relicBtn.addEventListener("click", () => { refreshTextDrawer(); textDrawer.classList.toggle("hidden"); });
closeTextBtn.addEventListener("click", () => textDrawer.classList.add("hidden"));
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
});

async function boot() {
  loadingFill.style.width = "20%";
  loadingStatus.textContent = "讀取場景配置中…";
  const res = await fetch("assets/scenes_meta.json?v=4.1", { cache: "no-store" });
  if (!res.ok) throw new Error(`scenes_meta.json HTTP ${res.status}`);
  state.meta = await res.json();
  state.dpadVisible = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  loadingFill.style.width = "55%";
  loadingStatus.textContent = "載入第一段廣陵古城模型…";
  await loadAct(0, false);
  loadingFill.style.width = "100%";
  setTimeout(() => { loadingScreen.classList.add("hidden"); titleScreen.classList.remove("hidden"); state.mode = "title"; }, 250);
}

let lastT = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; const t = now * 0.001;

  for (const b of actBraziers) if (b.lit) { const f = 1 + Math.sin(t * 9.5 + b.phase) * 0.14; b.light.intensity = 4.8 * f; b.flame.scale.set(0.64, 0.9 * f, 1); }
  for (const fn of actAnimators) fn(t);
  for (const w of actWisps) { w.position.x = w.userData.bx + Math.sin(t * 1.2 + w.userData.ph) * 1.8; w.position.y = w.userData.by + Math.cos(t * 1.6 + w.userData.ph) * 0.55; }
  for (const lf of actLeaves) { lf.position.y -= dt * lf.userData.speed; lf.rotation.x += dt; if (lf.position.y < 0.2) lf.position.y = 10; }
  for (const it of actInteractables) if (it.mesh && it.mesh.visible && ["relic","rune","guqin"].includes(it.kind)) { it.mesh.rotation.y += dt * 1.1; it.mesh.position.y = it.baseY + Math.sin(t * 2.3 + it.pos.z) * 0.05; }
  if (actPortalMesh) actPortalMesh.rotation.z += dt * 0.9;
  if (state.act2GateOpen && actPortcullis && state.act2GateProg < 1) { state.act2GateProg = Math.min(1, state.act2GateProg + dt * 0.45); actPortcullis.position.y = portcullisBaseY + state.act2GateProg * 6.4; }
  if (state.act3MirrorTimer > 0 && actMirrorGroup) {
    state.act3MirrorTimer = Math.max(0, state.act3MirrorTimer - dt);
    actMirrorMat.opacity = Math.min(0.6, state.act3MirrorTimer < 2.2 ? state.act3MirrorTimer / 3.8 : 0.6);
    if (state.act3MirrorTimer <= 0) actMirrorGroup.visible = false;
  }

  handRig.visible = state.mode === "playing";
  lanternRig.visible = state.mode === "playing" && state.lanternOn;
  if (state.lanternOn) { lanternLight.intensity = 5.8 * (1 + Math.sin(t * 11) * 0.1); lBody.rotation.z = Math.sin(t * 2.4) * 0.06; }
  if (state.mode === "playing") {
    let reach = handAnim.holdTimer > 0 ? (handAnim.mode === "pickup" ? 0.14 : 0.22) : 0;
    let curl = handAnim.holdTimer > 0 ? (handAnim.mode === "pickup" ? 0.95 : 0.72) : 0.25;
    if (handAnim.holdTimer > 0) { handAnim.holdTimer -= dt; if (handAnim.mode === "pickup") heldSlot.rotation.y += dt * 2.4; if (handAnim.holdTimer <= 0) while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]); }
    handAnim.reach += (reach - handAnim.reach) * Math.min(1, dt * 10);
    handRig.position.z = -0.52 - handAnim.reach;
    fingers.forEach((f) => (f.rotation.x += (-curl - f.rotation.x) * Math.min(1, dt * 12)));
  }

  if (state.mode === "title" || state.mode === "loading") {
    camera.position.set(Math.sin(t * 0.15) * 4.2, 3.8 + Math.sin(t * 0.22) * 0.4, 4.5 - Math.sin(t * 0.1) * 3.8);
    camera.lookAt(0, 2.5, -36);
  } else if (state.mode === "ending") {
    camera.position.lerp(new THREE.Vector3(0, 7.6, -41.5), dt * 0.7); camera.lookAt(0, 6.2, -80);
  } else if (state.mode === "playing") {
    state.elapsed += dt;
    timerText.textContent = `${String(Math.floor(state.elapsed/60)).padStart(2,"0")}:${String(Math.floor(state.elapsed%60)).padStart(2,"0")}`;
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
      // FIX: sample ground BEFORE and AFTER horizontal collision so stairs NEVER block!
      physics.sampleGround(state.pos.x, state.pos.z);
      physics.resolveHorizontal(state.pos);
      state.headBob += dt * 9.5;
      handRig.position.x = 0.32 + Math.cos(state.headBob * 0.5) * 0.015;
    }

    const g = physics.sampleGround(state.pos.x, state.pos.z);
    if (g.climbed > 0.08) state.stepBoost = 0.075;
    state.stepBoost = Math.max(0, state.stepBoost - dt * 0.45);
    const bob = moving ? Math.sin(state.headBob) * (g.onStep ? 0.075 : 0.05) : 0;
    state.pos.y += (g.groundY + 1.72 + bob + state.stepBoost - state.pos.y) * Math.min(1, dt * 13);
    camera.position.copy(state.pos); camera.rotation.set(state.pitch, state.yaw, 0);
    sound.updateFootstep(dt, moving, g.onStep);

    // Non-triggered spatial narration subtitles!
    const nz = NARRATION_ZONES.find((z) => z.act === state.actIndex && state.pos.z >= z.zMin && state.pos.z <= z.zMax);
    if (nz && nz.verseId !== lastSubId) {
      lastSubId = nz.verseId;
      unlockVerse(nz.verseId, true);
    }

    const near = findNearest();
    if (near) {
      interactText.textContent = near.label; interactPrompt.classList.remove("hidden");
      mobileInteractLabel.textContent = near.kind === "relic" ? "拾取" : near.kind === "portal" ? "進入" : near.kind === "npc" ? "對話" : "互動";
      mobileInteractBtn.classList.remove("hidden");
    } else { interactPrompt.classList.add("hidden"); mobileInteractBtn.classList.add("hidden"); }
  }

  if (composer) {
    try {
      composer.render();
    } catch (err) {
      console.warn("Composer render failed, falling back:", err);
      composer = null;
      renderer.render(scene, camera);
    }
  } else {
    renderer.render(scene, camera);
  }
}

window.addEventListener("error", (ev) => {
  if (state.mode === "loading") {
    loadingStatus.textContent = "載入失敗：" + (ev.message || "未知錯誤");
  }
});
window.addEventListener("unhandledrejection", (ev) => {
  if (state.mode === "loading") {
    loadingStatus.textContent = "載入失敗：" + (ev.reason?.message || ev.reason || "未知錯誤");
  }
});

boot().catch((e) => { console.error(e); loadingStatus.textContent = "載入失敗：" + (e?.message || "請重新整理網頁"); });
requestAnimationFrame(animate);
