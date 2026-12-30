import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SoundEngine } from "./audio.js?v=5.1";
import { PhysicsWorld } from "./physics.js?v=5.1";
import { FULL_TEXT_VERSES, RELIC_CATALOG, NARRATION_ZONES } from "./textData.js?v=5.1";
import { createPersonMesh, createBeautyMesh, createFishDragonLantern, createCarriageMesh, createHawkMesh, createTigerSilhouette, createTumbleweed, createPlaqueSprite, createSteleProp, createFrostLampProp } from "./npcs.js?v=5.1";

const sound = new SoundEngine();
const physics = new PhysicsWorld();
const gltfLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

const $ = (id) => document.getElementById(id);
const canvas = $("game-canvas"), loadingScreen = $("loading-screen"), loadingFill = $("loading-fill"), loadingStatus = $("loading-status");
const actTransition = $("act-transition"), transAct = $("trans-act"), transTitle = $("trans-title"), transQuote = $("trans-quote");
const titleScreen = $("title-screen"), startBtn = $("start-btn"), hud = $("hud");
const actSeal = $("act-seal"), actName = $("act-name"), actSub = $("act-sub"), compassDir = $("compass-dir"), objectiveText = $("objective-text");
const pillarOrderBar = $("pillar-order-bar"), po1 = $("po-1"), po2 = $("po-2"), po3 = $("po-3");
const textBtn = $("text-btn"), verseCountEl = $("verse-count"), relicBtn = $("relic-btn"), relicCountEl = $("relic-count");
const lanternBtn = $("lantern-btn"), dpadToggleBtn = $("dpad-toggle-btn"), audioBtn = $("audio-btn"), audioLabel = $("audio-label");
const pauseBtn = $("pause-btn"), pauseScreen = $("pause-screen"), pauseStats = $("pause-stats"), resumeBtn = $("resume-btn"), pauseRestartBtn = $("pause-restart-btn"), exitTitleBtn = $("exit-title-btn");
const textDrawer = $("text-drawer"), closeTextBtn = $("close-text-btn"), textList = $("text-list");
const relicDrawer = $("relic-drawer"), closeRelicBtn = $("close-relic-btn"), relicList = $("relic-list");
const readingModal = $("reading-modal"), readSeal = $("read-seal"), readTitle = $("read-title"), readSub = $("read-sub"), readText = $("read-text"), readExtra = $("read-extra"), readConfirmBtn = $("read-confirm-btn");
const portalConfirmModal = $("portal-confirm-modal"), portalMissingList = $("portal-missing-list"), portalStayBtn = $("portal-stay-btn"), portalGoBtn = $("portal-go-btn");
const reticle = $("reticle"), interactPrompt = $("interact-prompt"), interactText = $("interact-text");
const mobileControls = $("mobile-controls"), mobileInteractBtn = $("mobile-interact-btn"), mobileInteractLabel = $("mobile-interact-label");
const endingScreen = $("ending-screen"), statTime = $("stat-time"), statVerses = $("stat-verses"), statRelics = $("stat-relics"), replayRewindBtn = $("replay-rewind-btn"), roamBtn = $("roam-btn"), restartBtn = $("restart-btn");
const rewindVeil = $("rewind-veil"), rewindOverlay = $("rewind-overlay"), rewindEra = $("rewind-era"), rewindLine = $("rewind-line"), skipRewindBtn = $("skip-rewind-btn");

// Three.js Renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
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
} catch (err) { composer = null; }
let pmrem = null;
try { pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileEquirectangularShader(); } catch (err) { pmrem = null; }

const hemiLight = new THREE.HemisphereLight("#f4c290", "#2c1f16", 0.65); scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight("#ffae5e", 4.0);
sunLight.position.set(28, 18, -80); sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 6; sunLight.shadow.camera.far = 220;
sunLight.shadow.camera.left = -45; sunLight.shadow.camera.right = 45; sunLight.shadow.camera.top = 45; sunLight.shadow.camera.bottom = -45;
sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.03; scene.add(sunLight);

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

// Dual-Hand First-Person Viewmodel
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

// Game State
const ACT_META_UI = [
  { seal: "壹", label: "第一幕・全盛廣陵", title: "第一段：漕渠形勝・全盛廣陵", quote: "「當昔全盛之時，車掛轊，人駕肩，廛閈撲地，歌吹沸天。」" },
  { seal: "貳", label: "第二幕・當下蕪城", title: "第二段：澤葵依井・當下蕪城", quote: "「直視千里外，唯見起黃埃。凝思寂聽，心傷已摧。」" },
  { seal: "參", label: "第三幕・薰歇燼滅", title: "第三段：歌堂舞閣・薰歇燼滅", quote: "「藻扃黼帳，歌堂舞閣之基……皆薰歇燼滅，光沉響絕。」" },
  { seal: "肆", label: "第四幕・蕪城之歌", title: "第四段：抽琴命操・蕪城之歌", quote: "「邊風急兮城上寒，井逕滅兮丘隴殘。千齡兮萬代，共盡兮何言！」" }
];
const RUNE_ORDER = ["rune_right", "rune_left", "rune_center"];

const state = {
  mode: "loading", // loading | title | playing | reading | portal_check | paused | cinematic_rewind | ending
  meta: null, actIndex: 0, elapsed: 0,
  pos: new THREE.Vector3(0, 1.72, 5.5), yaw: 0, pitch: -0.02, headBob: 0, stepBoost: 0,
  lanternOn: false, dpadVisible: false,
  versesSeen: new Set(), relics: new Set(), npcsMet: new Set(), zonesTriggered: new Set(),
  act1Cauldrons: 0, act1Done: false,
  runeSeq: [], act2GateOpen: false, act2GateProg: 0,
  act3Darkened: false, act3DarkProgress: 0,
  act4LampLit: false, act4GuqinStep: 0, pendingNextAct: null,
  rewindRunId: 0
};

let actInteractables = [], actPortcullis = null, portcullisBaseY = 0, actPortalMesh = null;
let actBraziers = [], actDust = null, actLeaves = [], actAnimators = [], actRuneBeacon = null;
let act3SplendorItems = [], act3Lights = [], actPlaques = [], actWaves = [];
let handAnim = { reach: 0, holdTimer: 0, mode: "idle" };
let rewindCam = { active: false, fromPos: new THREE.Vector3(), toPos: new THREE.Vector3(), lookFrom: new THREE.Vector3(), lookTo: new THREE.Vector3(), elapsed: 0, dur: 5.0 };

// ============================================================================
// Manual-Dismiss Reading Modal (Requires explicit Space/Enter/E/Click to close!)
// ============================================================================
let afterReadCallback = null;

function openReading(seal, title, text, extra = "", sub = "鮑照《蕪城賦》原文", onDismiss = null) {
  if (state.mode === "ending") return;
  state.mode = "reading";
  keys.clear();
  touchMove.forward = touchMove.backward = touchMove.left = touchMove.right = false;
  document.exitPointerLock?.();
  readSeal.textContent = seal;
  readTitle.textContent = title;
  readSub.textContent = sub;
  readText.textContent = text;
  readExtra.textContent = extra;
  readExtra.style.display = extra ? "block" : "none";
  afterReadCallback = onDismiss;
  readingModal.classList.remove("hidden");
  interactPrompt.classList.add("hidden");
  mobileInteractBtn.classList.add("hidden");
}

function closeReading() {
  if (state.mode !== "reading") return;
  readingModal.classList.add("hidden");
  state.mode = "playing";
  const cb = afterReadCallback;
  afterReadCallback = null;
  if (cb) cb();
}

readConfirmBtn.addEventListener("click", closeReading);

function unlockVerse(id, showCard = false, cardTitle = null, extra = "") {
  const v = FULL_TEXT_VERSES.find((x) => x.id === id);
  if (!v) return;
  state.versesSeen.add(id);
  refreshDrawers();
  if (showCard) {
    openReading(["壹", "貳", "參", "肆"][v.p - 1], cardTitle || v.loc, v.text, extra);
  }
}

// ============================================================================
// Separate Drawers: Pure Original Text Drawer vs. 9-Relic Gallery Drawer
// ============================================================================
function refreshDrawers() {
  verseCountEl.textContent = `${state.versesSeen.size}/32`;
  relicCountEl.textContent = `${state.relics.size}/9`;

  // 1. Pure Original Text Drawer (原文全篇 — NO cluttered commentary!)
  textList.innerHTML = "";
  const paraNames = ["第一段・形勝與全盛廣陵", "第二段・當下蕪城荒景", "第三段・宮苑麗人與薰歇燼滅", "第四段・抽琴命操〈蕪城之歌〉"];
  for (let p = 1; p <= 4; p++) {
    const h = document.createElement("div"); h.className = "para-heading"; h.textContent = paraNames[p - 1];
    textList.appendChild(h);
    for (const v of FULL_TEXT_VERSES.filter((x) => x.p === p)) {
      const done = state.versesSeen.has(v.id);
      const card = document.createElement("div"); card.className = `verse-card${done ? " done" : ""}`;
      card.innerHTML = `<p class="verse-original">${done ? v.text : "〔尚未親覽此句原文〕"}</p><p class="verse-loc">${done ? `✓ 已收錄｜${v.loc}` : `📍 指引：${v.loc}`}</p>`;
      textList.appendChild(card);
    }
  }

  // 2. Completely Separate Relic Gallery Drawer (廣陵遺珍圖鑑)
  relicList.innerHTML = "";
  for (const r of RELIC_CATALOG) {
    const done = state.relics.has(r.id);
    const card = document.createElement("div"); card.className = `relic-card${done ? " done" : ""}`;
    card.innerHTML = `
      <span class="mini-seal big">${r.seal}</span>
      <div class="relic-info">
        <div class="relic-head">
          <span class="relic-name">${r.title}</span>
          <span class="relic-badge">${done ? "已尋獲" : "尚待尋訪"}</span>
        </div>
        <p class="relic-quote">「${r.quote}」</p>
        <p class="relic-loc">📍 ${r.loc}</p>
      </div>
    `;
    relicList.appendChild(card);
  }
}

// ============================================================================
// Pre-Portal Missing Items Check (Professor-Friendly Companion!)
// ============================================================================
function checkAndProceedPortal(nextAct) {
  const cur = state.actIndex;
  const missing = [];
  for (const r of RELIC_CATALOG.filter((x) => x.act === cur)) {
    if (!state.relics.has(r.id)) missing.push(`【遺珍】<strong>${r.title}</strong> — ${r.loc}`);
  }
  for (const it of actInteractables.filter((x) => x.kind === "npc" && !state.npcsMet.has(x.id))) {
    missing.push(`【人物】<strong>${it.title}</strong> — 仍在場中，可上前對話`);
  }
  for (const v of FULL_TEXT_VERSES.filter((x) => x.act === cur && !state.versesSeen.has(x.id))) {
    missing.push(`【原文】<strong>${v.loc}</strong> 尚未觸發`);
  }

  if (missing.length === 0) {
    openReading("全", "本幕覽盡", "此幕所有遺珍、人物與《蕪城賦》原文皆已完整收錄！", "即將步入下一幕。", "進度檢核", () => {
      loadAct(nextAct, true);
    });
  } else {
    state.pendingNextAct = nextAct;
    state.mode = "portal_check";
    document.exitPointerLock?.();
    portalMissingList.innerHTML = missing.map((m) => `<div class="missing-row">• ${m}</div>`).join("");
    portalConfirmModal.classList.remove("hidden");
  }
}

portalStayBtn.addEventListener("click", () => {
  portalConfirmModal.classList.add("hidden");
  state.mode = "playing";
  // Gently back player away from portal so they don't re-trigger immediately
  state.pos.z += 2.2;
});
portalGoBtn.addEventListener("click", () => {
  portalConfirmModal.classList.add("hidden");
  const next = state.pendingNextAct;
  state.pendingNextAct = null;
  if (next !== null) {
    loadAct(next, true).then(() => { state.mode = "playing"; });
  }
});

// ============================================================================
// Scene Props, Delicate Plaques & Qin Acoustic Ripples
// ============================================================================
function registerPlaque(sp, maxDist = 26) {
  actPlaques.push({ sp, maxDist });
  return sp;
}

function spawnQinWave(x, y, z) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.42, 40),
    new THREE.MeshBasicMaterial({ color: "#ffe099", transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.set(x, y, z);
  actGroup.add(ring);
  actWaves.push({ mesh: ring, age: 0, maxAge: 2.2 });
}

function buildAntique(kind, colorHex, plaqueText) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.72, roughness: 0.25, emissive: colorHex, emissiveIntensity: 0.3 });
  const geo = kind === "coin" ? new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16)
    : kind === "box" ? new THREE.BoxGeometry(0.34, 0.17, 0.26)
    : kind === "pin" ? new THREE.ConeGeometry(0.07, 0.46, 8)
    : kind === "flute" ? new THREE.CylinderGeometry(0.042, 0.042, 0.58, 10)
    : new THREE.OctahedronGeometry(0.22, 0);
  const mesh = new THREE.Mesh(geo, m);
  if (kind === "coin") mesh.rotation.x = Math.PI * 0.5;
  if (kind === "pin") mesh.rotation.z = 0.6;
  if (kind === "flute") mesh.rotation.z = 1.25;
  mesh.castShadow = true; g.add(mesh);
  const glint = new THREE.PointLight(colorHex, 1.4, 7.0, 1.8); glint.position.y = 0.25; g.add(glint);
  if (plaqueText) {
    const sp = registerPlaque(createPlaqueSprite(plaqueText, "#e2ba74", "#fbf0dc", "ink"), 24);
    sp.position.y = 0.92; g.add(sp);
  }
  actGroup.add(g); return g;
}

function addFlame(x, y, z, lit = true) {
  const pl = new THREE.PointLight("#ff923a", lit ? 5.2 : 0.0, 18, 1.55); pl.position.set(x, y + 0.4, z); actGroup.add(pl);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.position.set(x, y + 0.25, z); sp.scale.set(0.85, 1.18, 1); sp.visible = lit; actGroup.add(sp);
  actBraziers.push({ light: pl, flame: sp, lit, phase: Math.random() * 10 });
  return actBraziers.length - 1;
}

function addPortal(x, y, z, label, nextAct) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.15, 12, 32), new THREE.MeshBasicMaterial({ color: "#ffd980", transparent: true, opacity: 0.82 }));
  ring.position.set(x, y + 2.4, z); actGroup.add(ring);
  const glow = new THREE.PointLight("#ffcb6b", 4.0, 18, 1.5); glow.position.set(x, y + 2.4, z); actGroup.add(glow);
  const sp = registerPlaque(createPlaqueSprite(label, "#f2cf8c", "#fff7e6", "seal"), 46);
  sp.position.set(x, y + 4.75, z); sp.scale.set(2.35, 0.48, 1); actGroup.add(sp);
  actPortalMesh = ring;
  actInteractables.push({ id: "portal_next", kind: "portal", label, nextAct, pos: new THREE.Vector3(x, y, z), radius: 4.4, mesh: ring, baseY: y + 2.4, done: false });
}

function updatePillarOrderHUD() {
  if (state.actIndex !== 1 || state.act2GateOpen || state.mode === "cinematic_rewind") {
    pillarOrderBar.classList.add("hidden");
    if (actRuneBeacon) { actRuneBeacon.userData.forceHidden = true; actRuneBeacon.visible = false; }
    return;
  }
  pillarOrderBar.classList.remove("hidden");
  const step = state.runeSeq.length;
  [po1, po2, po3].forEach((el, idx) => {
    el.classList.toggle("done", idx < step);
    el.classList.toggle("active", idx === step);
  });
  if (actRuneBeacon) {
    const targetX = step === 0 ? 4.4 : step === 1 ? -4.4 : 0.0;
    actRuneBeacon.position.set(targetX, 3.45, -46.5);
    actRuneBeacon.userData.forceHidden = false;
    actRuneBeacon.visible = true;
  }
}

// ============================================================================
// Act III Real-Time Climax: 「薰歇燼滅，光沉響絕」 (Daylight Palace -> Dark Ash!)
// ============================================================================
function triggerAct3Blackout() {
  if (state.act3Darkened) return;
  state.act3Darkened = true;
  sound.triggerBlackoutMusic();
  state.lanternOn = true;
  lanternBtn.classList.add("active");

  // Switch sky immediately to eerie haunted dark dusk & plunge ambient lighting!
  texLoader.load("assets/sky_act4_moon.jpg?v=5.1", (t) => {
    t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    scene.background = t;
    if (pmrem) try { scene.environment = pmrem.fromEquirectangular(t).texture; } catch {}
  });

  // Extinguish warm palace lanterns, fish-dragon plays & dancing court beauties!
  for (const item of act3SplendorItems) { item.visible = false; if (item.userData) item.userData.forceHidden = true; }
  for (const l of act3Lights) l.intensity = 0.0;
  for (const b of actBraziers) { b.lit = false; b.flame.visible = false; b.light.intensity = 0; }

  // Reveal 妙姬玉簪 atop the cold northern tombstone + exit portal to Act IV!
  const pin = actInteractables.find((x) => x.id === "hairpin");
  if (pin) { pin.hidden = false; if (pin.mesh) pin.mesh.visible = true; }
  addPortal(0, 0, -54.0, "前往第四幕・蕪城之歌", 3);

  unlockVerse("v29", true, "薰歇燼滅・天色驟暗", "轉眼間歌堂燈火俱滅、麗人化作飛灰，唯餘冰冷孤塚與玉簪……");
  updateObjective();
}

// ============================================================================
// Scene Loader (All 4 Acts)
// ============================================================================
function clearAct() {
  while (actGroup.children.length) actGroup.remove(actGroup.children[0]);
  actInteractables = []; actBraziers = []; actLeaves = []; actAnimators = [];
  act3SplendorItems = []; act3Lights = []; actPlaques = []; actWaves = [];
  actPortcullis = null; actPortalMesh = null; actDust = null; actRuneBeacon = null;
}

async function loadAct(idx, showTrans = true, opts = {}) {
  const rewindMode = Boolean(opts.rewindMode);
  const sMeta = state.meta.scenes[idx];
  state.actIndex = idx;
  if (showTrans && !rewindMode) {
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
    texLoader.load(`${sMeta.sky}?v=5.1`, (t) => {
      try {
        t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
        scene.background = t;
        if (pmrem) scene.environment = pmrem.fromEquirectangular(t).texture;
      } catch {}
      res();
    }, undefined, () => res());
  });

  await new Promise((res, rej) => {
    gltfLoader.load(`${sMeta.glb}?v=5.1`, (gltf) => {
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = !["CleanStone", "RuinedGround", "SnowGround", "PoplarLeaf", "WillowLeaf", "JadeLeaf", "CanalWater", "JadeWater", "DistantMountain"].includes(o.name);
          o.receiveShadow = true;
          if (o.material) {
            if (o.material.normalMap) o.material.normalScale?.set(1.75, 1.75);
            if (o.name === "VermilionBrick") { o.material.color?.setHex(0xb8a395); o.material.roughness = 0.9; }
            if (["PoplarLeaf", "WillowLeaf", "JadeLeaf"].includes(o.name)) {
              o.material.alphaTest = 0.35; o.material.transparent = true; o.material.side = THREE.DoubleSide; o.material.depthWrite = true;
            }
            if (o.name === "CanalWater" || o.name === "JadeWater") {
              o.material.transparent = true; o.material.opacity = 0.85; o.material.roughness = 0.1; o.material.metalness = 0.28;
            }
            o.material.needsUpdate = true;
          }
          if (o.name === "IronPortcullis") { actPortcullis = o; portcullisBaseY = o.position.y; }
        }
      });
      actGroup.add(gltf.scene); res();
    }, undefined, rej);
  });

  // Atmospheric particles
  const dGeo = new THREE.BufferGeometry(); const dPos = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) { dPos[i*3] = (Math.random()-0.5)*44; dPos[i*3+1] = 0.4+Math.random()*11; dPos[i*3+2] = 8-Math.random()*68; }
  dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  actDust = new THREE.Points(dGeo, new THREE.PointsMaterial({ map: dustTex, color: idx === 3 ? "#cfe0f5" : "#f0c888", size: idx === 3 ? 0.22 : 0.28, transparent: true, opacity: idx === 0 ? 0.28 : 0.56, depthWrite: false, blending: THREE.AdditiveBlending }));
  actGroup.add(actDust);

  if (idx === 0) {
    // 第一幕：4 座整齊對稱的【迎賓金鼎】（2x2 排列！）
    const cauldrons = [
      { pos: [-4.6, 1.48, -28], name: "西南・迎賓金鼎" },
      { pos: [4.6, 1.48, -28], name: "東南・迎賓金鼎" },
      { pos: [-4.6, 1.48, -46], name: "西北・迎賓金鼎" },
      { pos: [4.6, 1.48, -46], name: "東北・迎賓金鼎" }
    ];
    cauldrons.forEach((c, i) => {
      const litNow = rewindMode || state.act1Done;
      const bIdx = addFlame(c.pos[0], c.pos[1], c.pos[2], litNow);
      const plaque = registerPlaque(createPlaqueSprite(`待點燃・${c.name}`, "#e6ba70", "#fff4de", "seal"), 24);
      plaque.position.set(c.pos[0], 2.55, c.pos[2]);
      if (litNow) { plaque.userData.forceHidden = true; plaque.visible = false; }
      actGroup.add(plaque);
      actInteractables.push({ id: `cauldron_${i}`, kind: "cauldron", label: `點燃 ${c.name}`, bIndex: bIdx, plaque, pos: new THREE.Vector3(c.pos[0], 1, c.pos[2]), radius: 4.2, done: litNow });
    });

    // Citizens, Guards & Carriage
    [[-6.2, -31, "#3f6a73", 1], [6.2, -41, "#944234", -1], [-2.2, -44, "#c2994f", 1]].forEach(([x, z, col, dir], i) => {
      const p = createPersonMesh({ robe: col, sash: "#e8c47a" }); p.position.set(x, 0, z); actGroup.add(p);
      actAnimators.push((t) => { p.position.z = z + Math.sin(t * 0.45 + i) * 4.6 * dir; p.rotation.y = Math.cos(t * 0.45 + i) * dir > 0 ? 0 : Math.PI; p.userData.leftArm.rotation.x = Math.sin(t * 4) * 0.35; p.userData.rightArm.rotation.x = -Math.sin(t * 4) * 0.35; });
    });
    for (const gx of [-4.6, 4.6]) {
      const g = createPersonMesh({ robe: "#54322b", sash: "#d4a652", hat: "#292220" }); g.position.set(gx, 0, -54.2); actGroup.add(g);
    }
    const cart = createCarriageMesh(); cart.position.set(0, 0, -35); actGroup.add(cart);
    actAnimators.push((t) => { cart.position.z = -30 - ((t * 2.0) % 20); cart.userData.wheels.forEach((w) => (w.rotation.x = -t * 3.8)); });

    const merch = createPersonMesh({ robe: "#7a5330", sash: "#d9b066" }); merch.position.set(-8.2, 0, -34); merch.rotation.y = Math.PI * 0.5; actGroup.add(merch);
    const mp = registerPlaque(createPlaqueSprite("廣陵鹽商", "#e0b46b", "#fbf0dc", "ink"), 22); mp.position.set(-8.2, 2.38, -34); actGroup.add(mp);
    actInteractables.push({ id: "npc_merch", kind: "npc", label: "與「廣陵鹽商」對話", seal: "商", title: "廣陵鹽商", quote: "「孳貨鹽田，鏟利銅山。才力雄富，士馬精妍。」", extra: "鹽商指著兩側笑道：左側即為鹽田，右側金色高亭內則是銅山熔爐，客官別忘了四座對稱迎賓金鼎！", verseId: "v06", pos: merch.position.clone(), radius: 4.2, done: false });

    const r1 = buildAntique("crystal", "#d4ecf2", "遺珍・鹽田晶魄"); r1.position.set(-12.8, 1.15, -34);
    actInteractables.push({ id: "salt_jade", kind: "relic", label: "拾取 鹽田晶魄", color: "#d4ecf2", verseId: "v06", pos: r1.position.clone(), radius: 4.2, mesh: r1, baseY: 1.15, done: state.relics.has("salt_jade") });
    if (state.relics.has("salt_jade") || rewindMode) r1.visible = false;
    const r2 = buildAntique("coin", "#f0a94f", "遺珍・銅山赤金"); r2.position.set(12.8, 2.25, -34);
    actInteractables.push({ id: "copper_gold", kind: "relic", label: "拾取 銅山赤金", color: "#f0a94f", verseId: "v07", pos: r2.position.clone(), radius: 4.4, mesh: r2, baseY: 2.25, done: state.relics.has("copper_gold") });
    if (state.relics.has("copper_gold") || rewindMode) r2.visible = false;
    if (state.act1Done && !rewindMode) addPortal(0, 0, -56.5, "步入五百年後 → 第二幕", 1);
  } else if (idx === 1) {
    // 第二幕：當下蕪城 + 精緻【①右 ➔ ②左 ➔ ③中】石柱標牌與指引光標
    [[-3.8, -6], [3.8, -6], [-3.8, -22], [3.8, -22], [-3.8, -41], [3.8, -41]].forEach(([x, z]) => addFlame(x, 1.54, z, true));
    const elder = createPersonMesh({ robe: "#4a443c", sash: "#7a7060", hat: null, hair: "#d4cfc7" }); elder.position.set(4.6, 0, -10); elder.rotation.y = -Math.PI * 0.45; actGroup.add(elder);
    const ep = registerPlaque(createPlaqueSprite("廣陵遺老", "#e0b46b", "#fbf0dc", "ink"), 22); ep.position.set(4.6, 2.38, -10); actGroup.add(ep);
    actInteractables.push({ id: "npc_elder", kind: "npc", label: "與「廣陵遺老」對話", seal: "老", title: "廣陵遺老", quote: "「壇羅虺蜮，階鬥麏鼯。出入三代，五百餘載，竟瓜剖而豆分。」", extra: "遺老嘆道：欲開前方磁石鐵關，須先於左側殘牆後取得「磁石殘片」，再依【①右 ➔ ②左 ➔ ③中】順序引動三座石柱。", verseId: "v14", pos: elder.position.clone(), radius: 4.2, done: false });

    for (let i = 0; i < 2; i++) {
      const h = createHawkMesh(); actGroup.add(h);
      actAnimators.push((t) => { const a = t * 0.5 + i * 3.14; h.position.set(Math.cos(a) * 10, 9.5 + Math.sin(t + i) * 1.2, -28 + Math.sin(a) * 11); h.rotation.y = -a; h.userData.lw.rotation.z = Math.sin(t * 7 + i) * 0.28; h.userData.rw.rotation.z = -Math.sin(t * 7 + i) * 0.28; });
    }
    const tiger = createTigerSilhouette(); tiger.position.set(-13.8, 0, -20); tiger.rotation.y = 0.7; actGroup.add(tiger);
    for (let i = 0; i < 2; i++) {
      const tw = createTumbleweed(); actGroup.add(tw);
      actAnimators.push((t) => { const x = ((t * (2.6 + i * 0.7) + i * 16) % 32) - 16; tw.position.set(x, 0.34 + Math.abs(Math.sin(t * 4 + i)) * 0.25, -18 - i * 16); tw.rotation.z = -t * 4.5; });
    }

    const r1 = buildAntique("coin", "#d4a652", "遺珍・戰場虎符"); r1.position.set(12.2, 1.32, -26);
    actInteractables.push({ id: "tiger_tally", kind: "relic", label: "拾取 戰場虎符", color: "#d4a652", verseId: "v17", pos: r1.position.clone(), radius: 4.4, mesh: r1, baseY: 1.32, done: state.relics.has("tiger_tally") });
    if (state.relics.has("tiger_tally") || rewindMode) r1.visible = false;
    const r2 = buildAntique("crystal", "#55c8e0", "遺珍・磁石殘片"); r2.position.set(-13.2, 1.25, -38);
    actInteractables.push({ id: "magnet_shard", kind: "relic", label: "拾取 磁石殘片", color: "#55c8e0", verseId: "v21", pos: r2.position.clone(), radius: 4.4, mesh: r2, baseY: 1.25, done: state.relics.has("magnet_shard") });
    if (state.relics.has("magnet_shard") || rewindMode) r2.visible = false;

    const spStele = registerPlaque(createPlaqueSprite("廣陵殘碑", "#e0b46b", "#fbf0dc", "ink"), 22); spStele.position.set(-11.0, 3.0, -28); actGroup.add(spStele);
    actInteractables.push({ id: "clue_stele", kind: "clue", label: "閱讀 廣陵殘碑", seal: "碑", title: "廣陵殘碑", quote: "「崩榛塞路，崢嶸古馗。」", extra: "碑陰刻有磁石門解法：先【① 右石柱】 ➔ 次【② 左石柱】 ➔ 終【③ 中石柱】。", verseId: "v18", pos: new THREE.Vector3(-11.0, 1.2, -28), radius: 4.2, done: false });

    [
      { id: "rune_right", x: 4.4, label: "引動 ① 右石柱", plaque: "① 右石柱・先點" },
      { id: "rune_left", x: -4.4, label: "引動 ② 左石柱", plaque: "② 左石柱・次點" },
      { id: "rune_center", x: 0.0, label: "引動 ③ 中石柱", plaque: "③ 中石柱・末點" }
    ].forEach((ob) => {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: "#3d6a78", emissive: "#1c4a59", emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.25 }));
      orb.position.set(ob.x, 2.85, -46.5); actGroup.add(orb);
      const pl = registerPlaque(createPlaqueSprite(ob.plaque, "#8adcf2", "#e8fbff", "jade"), 34);
      pl.position.set(ob.x, 4.05, -46.5); pl.scale.set(1.95, 0.40, 1); actGroup.add(pl);
      actInteractables.push({ id: ob.id, kind: "rune", label: ob.label, pos: new THREE.Vector3(ob.x, 1.2, -46.5), radius: 3.8, mesh: orb, baseY: 2.85, done: false });
    });
    actRuneBeacon = registerPlaque(createPlaqueSprite("▼ 請點燃此柱", "#f2cf8c", "#fff7e6", "seal"), 40);
    actRuneBeacon.scale.set(1.75, 0.36, 1); actGroup.add(actRuneBeacon);
    updatePillarOrderHUD();

    if (state.act2GateOpen || rewindMode) {
      physics.disableTag("gate_portcullis");
      if (actPortcullis) actPortcullis.position.y = portcullisBaseY + 6.4;
      if (!rewindMode) addPortal(0, 0, -56.5, "步入宮苑 → 第三幕", 2);
    }
  } else if (idx === 2) {
    // 第三幕：先呈現「藻扃黼帳・歌堂舞閣・璇淵碧樹・弋林釣渚・魚龍爵馬・東都妙姬・南國麗人」金碧盛景！
    addFlame(-5.2, 1.48, -8.0, true); addFlame(5.2, 1.48, -8.0, true);
    const palaceLight1 = new THREE.PointLight("#ffcf82", 6.0, 26, 1.4); palaceLight1.position.set(-12.5, 4.2, -20); actGroup.add(palaceLight1); act3Lights.push(palaceLight1);
    const palaceLight2 = new THREE.PointLight("#70f0d6", 4.5, 22, 1.4); palaceLight2.position.set(0, 2.6, -22); actGroup.add(palaceLight2); act3Lights.push(palaceLight2);
    const palaceLight3 = new THREE.PointLight("#ffbe66", 5.5, 22, 1.4); palaceLight3.position.set(12.5, 4.0, -24); actGroup.add(palaceLight3); act3Lights.push(palaceLight3);

    for (let i = 0; i < 3; i++) {
      const fd = createFishDragonLantern();
      fd.position.set(10.5 + (i - 1) * 1.8, 2.2 + (i % 2) * 0.6, -8.5);
      actGroup.add(fd); act3SplendorItems.push(fd);
      actAnimators.push((t) => { fd.position.y = 2.2 + Math.sin(t * 2.2 + i * 2) * 0.35; fd.rotation.y = t * 0.9 + i; });
    }

    const beauty1 = createBeautyMesh({ silkColor: "#faf4e6", accentColor: "#bf3434", sashColor: "#e6b85c" });
    beauty1.position.set(-12.2, 0.72, -19.5); beauty1.rotation.y = Math.PI * 0.42;
    actGroup.add(beauty1); act3SplendorItems.push(beauty1);
    const bp1 = registerPlaque(createPlaqueSprite("東都妙姬", "#f0c878", "#fff5e0", "seal"), 24); bp1.position.set(-12.2, 3.1, -19.5); actGroup.add(bp1); act3SplendorItems.push(bp1);
    actAnimators.push((t) => {
      beauty1.userData.leftArm.rotation.z = Math.sin(t * 2.1) * 0.55 + 0.85;
      beauty1.userData.rightArm.rotation.z = -Math.sin(t * 2.1) * 0.55 - 0.85;
      beauty1.userData.pibo.rotation.z = Math.sin(t * 1.6) * 0.25;
    });
    actInteractables.push({ id: "npc_beauty1", kind: "npc", label: "聆聽 東都妙姬", seal: "姬", title: "東都妙姬（歌堂舞閣）", quote: "「東都妙姬，南國麗人，蕙心紈質，玉貌絳脣。」", extra: "白絹廣袖在金紅黼帳間翩躚起舞，吳蔡齊秦之聲繞梁不絕——然而再往北行至孤塚，萬千繁華皆將化為灰燼。", verseId: "v27", pos: beauty1.position.clone(), radius: 4.5, done: false });

    const beauty2 = createBeautyMesh({ silkColor: "#eff6f2", accentColor: "#2d7a74", sashColor: "#e8c474" });
    beauty2.position.set(11.6, 0.72, -23.5); beauty2.rotation.y = -Math.PI * 0.45;
    actGroup.add(beauty2); act3SplendorItems.push(beauty2);
    const bp2 = registerPlaque(createPlaqueSprite("南國麗人", "#98e2d8", "#f0fffd", "jade"), 24); bp2.position.set(11.6, 3.1, -23.5); actGroup.add(bp2); act3SplendorItems.push(bp2);
    actAnimators.push((t) => {
      beauty2.userData.leftArm.rotation.z = Math.cos(t * 1.9) * 0.45 + 0.72;
      beauty2.userData.rightArm.rotation.z = -Math.cos(t * 1.9) * 0.45 - 0.72;
    });
    actInteractables.push({ id: "npc_beauty2", kind: "npc", label: "聆聽 南國麗人", seal: "麗", title: "南國麗人（釣渚之館）", quote: "「豈憶同輿之愉樂，離宮之苦辛哉？」", extra: "她輕望璇淵碧水，柔聲嘆道：若向前走至北方幽石孤塚，這場盛世大夢便將『薰歇燼滅，光沉響絕』。", verseId: "v28", pos: beauty2.position.clone(), radius: 4.5, done: false });

    const r1 = buildAntique("pin", "#f0dca0", "遺珍・殘玉步搖"); r1.position.set(-10.5, 1.25, -22.5);
    actInteractables.push({ id: "step_jade", kind: "relic", label: "拾取 殘玉步搖", color: "#f0dca0", verseId: "v24", pos: r1.position.clone(), radius: 4.2, mesh: r1, baseY: 1.25, done: state.relics.has("step_jade") });
    if (state.relics.has("step_jade") || rewindMode) r1.visible = false;
    const r2 = buildAntique("box", "#e0a952", "遺珍・魚龍玉佩"); r2.position.set(13.2, 1.25, -26.5);
    actInteractables.push({ id: "fish_jade", kind: "relic", label: "拾取 魚龍玉佩", color: "#e0a952", verseId: "v26", pos: r2.position.clone(), radius: 4.2, mesh: r2, baseY: 1.25, done: state.relics.has("fish_jade") });
    if (state.relics.has("fish_jade") || rewindMode) r2.visible = false;

    const pin = buildAntique("pin", "#ffe2a0", "遺珍・妙姬玉簪"); pin.position.set(0, 1.35, -45.0); pin.visible = !rewindMode && state.act3Darkened && !state.relics.has("hairpin");
    actInteractables.push({ id: "hairpin", kind: "relic", label: "拾取 妙姬玉簪", color: "#ffe2a0", verseId: "v30", pos: pin.position.clone(), radius: 4.5, mesh: pin, baseY: 1.35, done: state.relics.has("hairpin"), hidden: !state.act3Darkened });
    const tombPlaque = registerPlaque(createPlaqueSprite("幽石孤塚・行近見證薰歇燼滅", "#e0b46b", "#fbf0dc", "ink"), 34);
    tombPlaque.position.set(0, 3.25, -45.0); tombPlaque.scale.set(2.35, 0.46, 1); actGroup.add(tombPlaque); act3SplendorItems.push(tombPlaque);
    if (state.act3Darkened && !rewindMode) {
      for (const item of act3SplendorItems) { item.visible = false; if (item.userData) item.userData.forceHidden = true; }
      for (const l of act3Lights) l.intensity = 0;
      addPortal(0, 0, -54.0, "前往第四幕・蕪城之歌", 3);
    }
  } else if (idx === 3) {
    // 第四幕：山腳丘隴殘碑 + 中段平臺中臺寒燈／鮑照題壁 + 登頂參軍鮑照／憑欄遠眺／孤城殘笛／斷弦古琴
    addFlame(-4.6, 7.0, -45.0, true); addFlame(4.6, 7.0, -45.0, true);

    const stele = createSteleProp(); stele.position.set(6.2, 0, -7.8); stele.rotation.y = -0.45; actGroup.add(stele);
    const spFoot = registerPlaque(createPlaqueSprite("丘隴殘碑", "#b8cde4", "#eef5fc", "ink"), 22);
    spFoot.position.set(6.2, 2.75, -7.8); actGroup.add(spFoot);
    actInteractables.push({ id: "act4_stele", kind: "clue", label: "細讀 丘隴殘碑", seal: "碑", title: "丘隴殘碑", quote: "「井逕滅兮丘隴殘。」", extra: "階前荒塚纍纍，昔日井陌通衢皆為寒草覆沒。請沿中央二十二級石階步步登臨寒月孤臺。", verseId: "v31", pos: new THREE.Vector3(6.2, 0.8, -7.8), radius: 4.2, done: false });

    const lamp = createFrostLampProp(); lamp.position.set(4.6, 2.7, -24.5); actGroup.add(lamp);
    const lampFlameIdx = addFlame(4.6, 3.85, -24.5, state.act4LampLit || rewindMode);
    const lampPlaque = registerPlaque(createPlaqueSprite("中臺寒燈", "#e6ba70", "#fff4de", "seal"), 24);
    lampPlaque.position.set(4.6, 4.55, -24.5);
    if (state.act4LampLit || rewindMode) { lampPlaque.userData.forceHidden = true; lampPlaque.visible = false; }
    actGroup.add(lampPlaque);
    actInteractables.push({ id: "act4_lamp", kind: "act4_lamp", label: "點燃 中臺寒燈", bIndex: lampFlameIdx, plaque: lampPlaque, pos: new THREE.Vector3(4.6, 2.7, -24.5), radius: 4.2, done: state.act4LampLit });

    const poet = createPersonMesh({ robe: "#2a3447", sash: "#c9b386", hat: "#1b202b", sleeves: true }); poet.position.set(-2.4, 5.46, -45.0); poet.rotation.y = Math.PI * 0.15; actGroup.add(poet);
    actAnimators.push((t) => {
      poet.userData.leftArm.rotation.z = 0.08 + Math.sin(t * 1.4) * 0.06;
      poet.userData.rightArm.rotation.z = -0.08 - Math.cos(t * 1.3) * 0.06;
    });
    const pp = registerPlaque(createPlaqueSprite("參軍鮑照", "#b8d2f2", "#eef5ff", "ink"), 26); pp.position.set(-2.4, 7.8, -45.0); actGroup.add(pp);
    actInteractables.push({ id: "npc_baozhao", kind: "npc", label: "拜見 參軍鮑照", seal: "鮑", title: "南朝宋參軍・鮑照", quote: "「抽琴命操，為蕪城之歌。」", extra: "鮑照臨風立於孤臺之上，望著白雪蒼茫的廣陵舊址，邀您先憑欄遠眺，再親撫身旁古琴四弦，奏畢千古哀歌。", verseId: "v31", pos: poet.position.clone(), radius: 4.4, done: false });

    const overlookGlow = new THREE.PointLight("#a8d0f5", 1.8, 9.0, 1.8); overlookGlow.position.set(7.8, 6.4, -46.5); actGroup.add(overlookGlow);
    const op = registerPlaque(createPlaqueSprite("登高憑欄・俯瞰廣陵", "#b8d2f2", "#eef5ff", "jade"), 24);
    op.position.set(7.8, 7.35, -46.5); op.scale.set(2.05, 0.42, 1); actGroup.add(op);
    actInteractables.push({ id: "act4_overlook", kind: "clue", label: "登高憑欄 遠眺廣陵", seal: "眺", title: "登高憑欄・俯仰古今", quote: "「直視千里外，唯見起黃埃。凝思寂聽，心傷已摧。」", extra: "自孤臺極目北望，朔風吹雪、百里荒蕪；誰能想見五百年前此處曾是「車掛轊、人駕肩」的江淮第一都會？", verseId: "v23", pos: new THREE.Vector3(7.8, 5.46, -46.5), radius: 4.2, done: false });

    const r1 = buildAntique("box", "#d4c39b", "遺珍・鮑照題壁"); r1.position.set(-4.6, 3.25, -24.5);
    actInteractables.push({ id: "poet_scroll", kind: "relic", label: "拾取 鮑照題壁", color: "#d4c39b", verseId: "v23", pos: r1.position.clone(), radius: 4.4, mesh: r1, baseY: 3.25, done: state.relics.has("poet_scroll") });
    if (state.relics.has("poet_scroll") || rewindMode) r1.visible = false;
    const r2 = buildAntique("flute", "#c9dce8", "遺珍・孤城殘笛"); r2.position.set(-8.6, 6.0, -45.0);
    actInteractables.push({ id: "flute", kind: "relic", label: "拾取 孤城殘笛", color: "#c9dce8", verseId: "v32", pos: r2.position.clone(), radius: 4.4, mesh: r2, baseY: 6.0, done: state.relics.has("flute") });
    if (state.relics.has("flute") || rewindMode) r2.visible = false;

    const qin = buildAntique("box", "#e0b46b", "終章・斷弦古琴"); qin.position.set(0, 6.68, -45.5); qin.scale.set(0.8, 0.55, 0.8);
    if (rewindMode) qin.visible = true;
    actInteractables.push({ id: "guqin", kind: "guqin", label: `撫奏 斷弦古琴 (${Math.min(4, state.act4GuqinStep+1)}/4)`, color: "#e0b46b", pos: new THREE.Vector3(0, 5.4, -45.5), radius: 4.5, mesh: qin, baseY: 6.68, done: state.act4GuqinStep >= 4 });
  }

  state.pos.set(sMeta.spawn[0], sMeta.spawn[1] + 1.72, sMeta.spawn[2]);
  state.yaw = sMeta.spawnYaw || 0; state.pitch = -0.02; physics.footY = sMeta.spawn[1];
  state.lanternOn = rewindMode ? false : Boolean(sMeta.lanternAuto);
  lanternBtn.classList.toggle("active", state.lanternOn);
  actSeal.textContent = ACT_META_UI[idx].seal; actName.textContent = ACT_META_UI[idx].label;
  sound.setActAmbience(idx);
  if (!rewindMode) { refreshDrawers(); updateObjective(); updatePillarOrderHUD(); }

  if (showTrans && !rewindMode) { sound.playActBell(); await new Promise((r) => setTimeout(r, 950)); actTransition.classList.add("hidden"); }
}

function updateObjective() {
  if (state.actIndex === 0) objectiveText.textContent = state.act1Done ? "四鼎齊明！前往北門金色光環 → 第二幕" : `過石橋點燃四座對稱迎賓金鼎（${state.act1Cauldrons}/4）並尋左右兩處遺珍`;
  else if (state.actIndex === 1) objectiveText.textContent = state.act2GateOpen ? "鐵閘已開！穿過磁石城門 → 第三幕" : (state.relics.has("magnet_shard") ? "依上方【①右 ➔ ②左 ➔ ③中】順序點亮三座石柱" : "先與遺老對話，再繞至左側殘牆後拾取「磁石殘片」");
  else if (state.actIndex === 2) objectiveText.textContent = state.act3Darkened ? "拾取孤塚上的「妙姬玉簪」，前往北門 → 第四幕" : "欣賞歌堂舞閣、璇淵碧樹與兩位麗人，最後向北行至幽石孤塚";
  else objectiveText.textContent = state.act4GuqinStep < 4 ? `讀殘碑、燃中臺寒燈，登頂拜見鮑照並連撫古琴四弦（${state.act4GuqinStep}/4）` : "四幕全篇已覽，自由漫步廣陵古今";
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

  if (it.kind === "portal") { checkAndProceedPortal(it.nextAct); return; }
  if (it.kind === "npc" || it.kind === "clue") {
    state.npcsMet.add(it.id); sound.playActBell();
    if (it.verseId) state.versesSeen.add(it.verseId);
    refreshDrawers();
    openReading(it.seal, it.title, it.quote, it.extra || "");
    return;
  }
  if (it.kind === "cauldron") {
    it.done = true;
    const b = actBraziers[it.bIndex]; if (b) { b.lit = true; b.flame.visible = true; b.light.intensity = 5.4; }
    if (it.plaque) { it.plaque.userData.forceHidden = true; it.plaque.visible = false; }
    state.act1Cauldrons += 1; handAnim.mode = "reach"; handAnim.holdTimer = 0.5; sound.playBrazierIgnite();
    if (state.act1Cauldrons >= 4 && !state.act1Done) {
      state.act1Done = true;
      addPortal(0, 0, -56.5, "步入五百年後 → 第二幕", 1);
      state.versesSeen.add("v09"); state.versesSeen.add("v10"); state.versesSeen.add("v11"); state.versesSeen.add("v12");
      refreshDrawers();
      openReading("盛", "四方金鼎齊明", "是以板築雉堞之殷，井幹烽櫓之勤……觀基扃之固護，將萬祀而一君。出入三代，五百餘載，竟瓜剖而豆分。", "北門金色時空之境已開啟！請走向北方城門前往第二幕。");
    } else {
      openReading("鼎", `已點燃迎賓金鼎（${state.act1Cauldrons} / 4）`, "廛閈撲地，歌吹沸天。", `尚餘 ${4 - state.act1Cauldrons} 座對稱金鼎等待點燃。`);
    }
    updateObjective(); return;
  }
  if (it.kind === "rune") {
    if (!state.relics.has("magnet_shard")) {
      openReading("磁", "尚未取得「磁石殘片」", "製磁石以禦衝，糊頳壤以飛文。", "提示：請先向左後方移動，繞過「左側殘牆」即可在牆後石臺拾取【磁石殘片】！");
      return;
    }
    const exp = RUNE_ORDER[state.runeSeq.length]; handAnim.mode = "reach"; handAnim.holdTimer = 0.5;
    if (it.id === exp) {
      it.done = true; it.mesh.material.color.set("#7ef0ff"); it.mesh.material.emissive.set("#3ce2ff"); it.mesh.material.emissiveIntensity = 1.8;
      state.runeSeq.push(it.id); sound.playRuneChime(state.runeSeq.length - 1);
      updatePillarOrderHUD();
      if (state.runeSeq.length === 3) {
        state.act2GateOpen = true; physics.disableTag("gate_portcullis");
        addPortal(0, 0, -56.5, "步入宮苑 → 第三幕", 2);
        sound.playLodestoneGate();
        unlockVerse("v23", true, "磁石禦衝・鐵閘洞開", "三柱共鳴，玄鐵閘門轟然升起！請穿過前方城門步入第三幕。");
      } else {
        const nextName = state.runeSeq.length === 1 ? "【② 左石柱】" : "【③ 中石柱】";
        openReading("符", `石柱引動成功（${state.runeSeq.length} / 3）`, "製磁石以禦衝。", `接著請前往點燃 ${nextName}（紅色箭頭標示處）。`);
      }
    } else {
      state.runeSeq = [];
      actInteractables.filter((x) => x.kind === "rune").forEach((r) => { r.done = false; r.mesh.material.color.set("#3d6a78"); r.mesh.material.emissive.set("#1c4a59"); r.mesh.material.emissiveIntensity = 0.6; });
      sound.playRuneWrong(); updatePillarOrderHUD();
      openReading("誤", "點燃順序錯誤，已為您重置", "請依正確順序點燃三座石柱：", "① 先點【右石柱】 ➔ ② 次點【左石柱】 ➔ ③ 最後點【中石柱】");
    }
    updateObjective(); return;
  }
  if (it.kind === "relic") {
    it.done = true; if (it.mesh) it.mesh.visible = false; state.relics.add(it.id);
    const cat = RELIC_CATALOG.find((x) => x.id === it.id);
    if (it.verseId) state.versesSeen.add(it.verseId);
    handAnim.mode = "pickup"; handAnim.holdTimer = 1.25;
    while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]);
    heldSlot.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), new THREE.MeshStandardMaterial({ color: it.color || "#ffd885", emissive: it.color || "#ffd885", emissiveIntensity: 0.45 })));
    sound.playRelicPickup(); refreshDrawers();
    openReading(cat.seal, `拾獲遺珍・${cat.title}`, cat.quote, "已收錄至右上角「遺珍圖鑑」。");
    updateObjective(); return;
  }
  if (it.kind === "act4_lamp") {
    it.done = true; state.act4LampLit = true;
    const b = actBraziers[it.bIndex]; if (b) { b.lit = true; b.flame.visible = true; b.light.intensity = 5.2; }
    if (it.plaque) { it.plaque.userData.forceHidden = true; it.plaque.visible = false; }
    handAnim.mode = "reach"; handAnim.holdTimer = 0.55; sound.playBrazierIgnite();
    openReading("燈", "中臺寒燈已燃", "邊風急兮城上寒。", "孤燈於半階雪風中搖曳生明，照見通往山頂孤臺的最後十一級石階。");
    return;
  }
  if (it.kind === "guqin") {
    const lines = ["邊風急兮城上寒，", "井逕滅兮丘隴殘。", "千齡兮萬代，", "共盡兮何言！"];
    handAnim.mode = "reach"; handAnim.holdTimer = 0.65; sound.playGuqinString(state.act4GuqinStep);
    spawnQinWave(0, 6.45, -45.5);
    const curStep = state.act4GuqinStep;
    state.act4GuqinStep += 1; it.label = `撫奏 斷弦古琴 (${Math.min(4, state.act4GuqinStep+1)}/4)`; updateObjective();
    if (state.act4GuqinStep >= 4) {
      it.done = true; if (it.mesh) it.mesh.visible = false; state.versesSeen.add("v32"); refreshDrawers();
      openReading("歌", "〈蕪城之歌〉末弦絕響", "邊風急兮城上寒，井逕滅兮丘隴殘。千齡兮萬代，共盡兮何言！", "四弦既絕，鏡頭將隨餘韻自寒月孤臺緩緩退回五百年前之全盛廣陵……", "《蕪城賦》終章", () => {
        startEndingRewind();
      });
    } else {
      openReading("歌", `撫弦 ${curStep + 1} / 4`, lines[curStep], "清越琴聲化作金波盪開，請再次互動撫奏下一根琴弦。");
    }
  }
}

// ============================================================================
// Cinematic Ending Rewind: Act IV ➔ Act III (Splendor) ➔ Act II ➔ Act I (Dawn)
// ============================================================================
function showEndingCard() {
  rewindCam.active = false;
  rewindVeil.classList.add("hidden");
  rewindOverlay.classList.add("hidden");
  state.mode = "ending";
  document.exitPointerLock?.();
  statTime.textContent = `${String(Math.floor(state.elapsed/60)).padStart(2,"0")}:${String(Math.floor(state.elapsed%60)).padStart(2,"0")}`;
  statVerses.textContent = `${state.versesSeen.size} / 32`;
  statRelics.textContent = `${state.relics.size} / 9`;
  hud.classList.add("hidden");
  reticle.classList.add("hidden");
  interactPrompt.classList.add("hidden");
  mobileControls.classList.add("hidden");
  endingScreen.classList.remove("hidden");
}

function skipRewind() {
  state.rewindRunId += 1;
  showEndingCard();
}

async function startEndingRewind() {
  const runId = ++state.rewindRunId;
  state.mode = "cinematic_rewind";
  keys.clear();
  touchMove.forward = touchMove.backward = touchMove.left = touchMove.right = false;
  document.exitPointerLock?.();
  endingScreen.classList.add("hidden");
  hud.classList.add("hidden");
  reticle.classList.add("hidden");
  interactPrompt.classList.add("hidden");
  mobileControls.classList.add("hidden");
  pillarOrderBar.classList.add("hidden");
  rewindOverlay.classList.remove("hidden");

  const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));
  const stages = [
    {
      act: 3, era: "肆・蕪城之歌", line: "「邊風急兮城上寒，井逕滅兮丘隴殘……」",
      from: [0, 7.2, -43.5], to: [0, 5.2, -4.5], lookFrom: [0, 6.2, -48], lookTo: [0, 5.0, -44], dur: 5.2
    },
    {
      act: 2, era: "參・歌堂舞閣", line: "「藻扃黼帳，歌堂舞閣……東都妙姬，南國麗人……」",
      from: [0, 3.6, -37.0], to: [0, 4.4, 4.5], lookFrom: [0, 2.4, -26], lookTo: [0, 2.6, -22], dur: 5.4
    },
    {
      act: 1, era: "貳・當下蕪城", line: "「澤葵依井，荒葛罥塗……五百餘載，竟瓜剖而豆分……」",
      from: [0, 4.0, -47.0], to: [0, 4.6, 4.5], lookFrom: [0, 2.6, -36], lookTo: [0, 2.8, -30], dur: 5.0
    },
    {
      act: 0, era: "壹・全盛廣陵", line: "「當昔全盛之時，車掛轊，人駕肩，廛閈撲地，歌吹沸天。」",
      line2: "「千齡兮萬代，共盡兮何言！」",
      from: [0, 3.8, -42.0], to: [0, 4.8, 7.2], lookFrom: [0, 2.6, -38], lookTo: [0, 2.6, -34], dur: 6.4
    }
  ];

  for (let i = 0; i < stages.length; i++) {
    if (state.rewindRunId !== runId) return;
    const st = stages[i];
    if (i > 0 || state.actIndex !== st.act) {
      rewindVeil.classList.remove("hidden");
      await waitMs(620);
      if (state.rewindRunId !== runId) return;
      await loadAct(st.act, false, { rewindMode: true });
      if (state.rewindRunId !== runId) return;
      sound.playRewindHarmonic(st.act);
    } else {
      sound.playRewindHarmonic(st.act);
    }
    rewindEra.textContent = st.era;
    rewindLine.textContent = st.line;
    rewindCam.fromPos.set(...st.from);
    rewindCam.toPos.set(...st.to);
    rewindCam.lookFrom.set(...st.lookFrom);
    rewindCam.lookTo.set(...st.lookTo);
    rewindCam.elapsed = 0;
    rewindCam.dur = st.dur;
    rewindCam.active = true;
    camera.position.copy(rewindCam.fromPos);
    camera.lookAt(rewindCam.lookFrom);

    rewindVeil.classList.add("hidden");
    if (st.line2) {
      await waitMs(Math.round(st.dur * 540));
      if (state.rewindRunId !== runId) return;
      rewindLine.style.opacity = "0";
      await waitMs(420);
      if (state.rewindRunId !== runId) return;
      rewindLine.textContent = st.line2;
      rewindLine.style.opacity = "1";
      await waitMs(Math.round(st.dur * 460));
    } else {
      await waitMs(Math.round(st.dur * 1000));
    }
  }

  if (state.rewindRunId !== runId) return;
  showEndingCard();
}

// Inputs
const keys = new Set(), touchMove = { forward: false, backward: false, left: false, right: false };
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (state.mode === "cinematic_rewind") {
    if (k === "escape" || k === " ") { e.preventDefault(); skipRewind(); }
    return;
  }
  if (state.mode === "reading") {
    if (e.repeat) return;
    if (k === " " || k === "enter" || k === "e" || k === "escape") { e.preventDefault(); closeReading(); }
    return;
  }
  if (k === "escape") {
    if (!textDrawer.classList.contains("hidden")) { textDrawer.classList.add("hidden"); return; }
    if (!relicDrawer.classList.contains("hidden")) { relicDrawer.classList.add("hidden"); return; }
    if (state.mode === "playing" || state.mode === "paused") { togglePause(); return; }
  }
  if (k === "f" && state.mode === "playing") { state.lanternOn = !state.lanternOn; lanternBtn.classList.toggle("active", state.lanternOn); return; }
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
  titleScreen.classList.add("hidden"); pauseScreen.classList.add("hidden"); endingScreen.classList.add("hidden"); textDrawer.classList.add("hidden"); relicDrawer.classList.add("hidden");
  hud.classList.remove("hidden"); reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  await loadAct(idx, true); state.mode = "playing";
}

startBtn.addEventListener("click", () => enterAct(0));
document.querySelectorAll(".chap-chip").forEach((b) => b.addEventListener("click", () => enterAct(Number(b.dataset.act))));
pauseBtn.addEventListener("click", togglePause); resumeBtn.addEventListener("click", togglePause);
pauseRestartBtn.addEventListener("click", () => enterAct(state.actIndex));
exitTitleBtn.addEventListener("click", () => { state.mode = "title"; pauseScreen.classList.add("hidden"); hud.classList.add("hidden"); reticle.classList.add("hidden"); mobileControls.classList.add("hidden"); readingModal.classList.add("hidden"); titleScreen.classList.remove("hidden"); });
skipRewindBtn.addEventListener("click", skipRewind);
replayRewindBtn.addEventListener("click", () => startEndingRewind());
roamBtn.addEventListener("click", () => {
  endingScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  reticle.classList.remove("hidden");
  if (state.dpadVisible) mobileControls.classList.remove("hidden");
  state.mode = "playing";
  updateObjective();
});
restartBtn.addEventListener("click", () => { state.elapsed = 0; state.relics.clear(); state.versesSeen.clear(); state.npcsMet.clear(); state.zonesTriggered.clear(); state.act1Cauldrons = 0; state.act1Done = false; state.runeSeq = []; state.act2GateOpen = false; state.act2GateProg = 0; state.act3Darkened = false; state.act3DarkProgress = 0; state.act4LampLit = false; state.act4GuqinStep = 0; enterAct(0); });
lanternBtn.addEventListener("click", () => { state.lanternOn = !state.lanternOn; lanternBtn.classList.toggle("active", state.lanternOn); });
dpadToggleBtn.addEventListener("click", () => { state.dpadVisible = !state.dpadVisible; mobileControls.classList.toggle("hidden", !state.dpadVisible || state.mode !== "playing"); });
audioBtn.addEventListener("click", () => { const n = !sound.enabled; sound.setEnabled(n); audioLabel.textContent = n ? "音" : "靜"; });

// SEPARATE DRAWERS!
textBtn.addEventListener("click", () => {
  relicDrawer.classList.add("hidden");
  refreshDrawers();
  const willOpen = textDrawer.classList.contains("hidden");
  textDrawer.classList.toggle("hidden");
  if (willOpen) document.exitPointerLock?.();
});
closeTextBtn.addEventListener("click", () => textDrawer.classList.add("hidden"));
relicBtn.addEventListener("click", () => {
  textDrawer.classList.add("hidden");
  refreshDrawers();
  const willOpen = relicDrawer.classList.contains("hidden");
  relicDrawer.classList.toggle("hidden");
  if (willOpen) document.exitPointerLock?.();
});
closeRelicBtn.addEventListener("click", () => relicDrawer.classList.add("hidden"));

window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); if (composer) composer.setSize(window.innerWidth, window.innerHeight); });

async function boot() {
  loadingFill.style.width = "20%";
  const res = await fetch("assets/scenes_meta.json?v=5.1", { cache: "no-store" });
  if (!res.ok) throw new Error(`scenes_meta.json HTTP ${res.status}`);
  state.meta = await res.json();
  state.dpadVisible = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  loadingFill.style.width = "55%";
  await loadAct(0, false);
  loadingFill.style.width = "100%";
  setTimeout(() => { loadingScreen.classList.add("hidden"); titleScreen.classList.remove("hidden"); state.mode = "title"; setTimeout(() => { loadingScreen.style.display = "none"; }, 600); }, 250);
}

let lastT = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; const t = now * 0.001;

  for (const b of actBraziers) if (b.lit) { const f = 1 + Math.sin(t * 9.5 + b.phase) * 0.14; b.light.intensity = 5.2 * f; b.flame.scale.set(0.82, 1.15 * f, 1); }
  for (const fn of actAnimators) fn(t);
  for (const it of actInteractables) if (it.mesh && it.mesh.visible && ["relic","rune","guqin"].includes(it.kind)) { it.mesh.rotation.y += dt * 1.1; it.mesh.position.y = it.baseY + Math.sin(t * 2.3 + it.pos.z) * 0.05; }
  if (actPortalMesh) actPortalMesh.rotation.z += dt * 0.9;
  if (actRuneBeacon && actRuneBeacon.visible) actRuneBeacon.position.y = 3.55 + Math.sin(t * 4.5) * 0.22;
  if (state.act2GateOpen && actPortcullis && state.act2GateProg < 1) { state.act2GateProg = Math.min(1, state.act2GateProg + dt * 0.45); actPortcullis.position.y = portcullisBaseY + state.act2GateProg * 6.4; }

  // Smooth Act III real-time darkening transition (天黑・薰歇燼滅!)
  if (state.actIndex === 2 && state.act3Darkened && state.act3DarkProgress < 1) {
    state.act3DarkProgress = Math.min(1, state.act3DarkProgress + dt * 0.55);
    const k = state.act3DarkProgress;
    sunLight.intensity = 3.4 * (1 - k * 0.88);
    hemiLight.intensity = 0.80 * (1 - k * 0.65);
    scene.fog.color.lerp(new THREE.Color("#14171f"), dt * 2.2);
    scene.fog.density = 0.0072 + k * 0.011;
    if (actDust) { actDust.material.color.set("#b5bcc7"); actDust.material.opacity = 0.72; }
  }

  // Subtle atmospheric dust / falling ash / winter snow particle motion
  if (actDust) {
    const posAttr = actDust.geometry.attributes.position;
    const fall = state.actIndex === 3 || (state.actIndex === 2 && state.act3Darkened);
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i) + Math.sin(t * 0.6 + i) * dt * (fall ? 0.35 : 0.14);
      let y = posAttr.getY(i) + (fall ? -dt * 0.95 : Math.sin(t * 0.8 + i) * dt * 0.18);
      if (y < 0.25) y = 11.2;
      if (y > 11.6) y = 0.4;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
  }

  // First-person right hand reach & relic pickup animation
  if (handAnim.holdTimer > 0) {
    handAnim.holdTimer = Math.max(0, handAnim.holdTimer - dt);
    handAnim.reach = Math.min(1, handAnim.reach + dt * 6.5);
    if (handAnim.holdTimer <= 0) {
      handAnim.mode = "idle";
      while (heldSlot.children.length) heldSlot.remove(heldSlot.children[0]);
    }
  } else {
    handAnim.reach = Math.max(0, handAnim.reach - dt * 5.0);
  }
  const rAmt = handAnim.reach;
  handRig.position.y = -0.32 + rAmt * 0.08 + Math.sin(t * 1.6) * 0.004;
  handRig.position.z = -0.52 - rAmt * 0.16;
  palmGroup.rotation.x = rAmt * (handAnim.mode === "pickup" ? 0.35 : -0.25);
  fingers.forEach((fg) => { fg.rotation.x = rAmt * (handAnim.mode === "pickup" ? 0.72 : 0.32); });

  // Expanding golden Guqin soundwave ripples (Act IV)
  for (let i = actWaves.length - 1; i >= 0; i--) {
    const w = actWaves[i]; w.age += dt;
    const p = w.age / w.maxAge;
    if (p >= 1) { actGroup.remove(w.mesh); actWaves.splice(i, 1); }
    else { const sc = 1 + p * 18; w.mesh.scale.set(sc, sc, 1); w.mesh.material.opacity = (1 - p) * 0.78; }
  }

  // Smart visibility & proximity fade for delicate 3D plaques (hidden on Title & Rewind!)
  const hideAllPlaques = state.mode === "title" || state.mode === "loading" || state.mode === "cinematic_rewind" || state.mode === "ending";
  for (const item of actPlaques) {
    const sp = item.sp;
    if (hideAllPlaques || sp.userData.forceHidden || !sp.parent || !sp.parent.visible) {
      sp.visible = false; continue;
    }
    const wp = sp.getWorldPosition(new THREE.Vector3());
    const d = Math.hypot(camera.position.x - wp.x, camera.position.z - wp.z);
    if (d > item.maxDist) { sp.visible = false; }
    else {
      sp.visible = true;
      const fadeStart = item.maxDist * 0.58;
      sp.material.opacity = d <= fadeStart ? 0.90 : Math.max(0.08, 0.90 * (1 - (d - fadeStart) / (item.maxDist - fadeStart)));
    }
  }

  handRig.visible = state.mode === "playing" || state.mode === "reading";
  lanternRig.visible = (state.mode === "playing" || state.mode === "reading") && state.lanternOn;
  if (state.lanternOn) { lanternLight.intensity = 5.8 * (1 + Math.sin(t * 11) * 0.1); lBody.rotation.z = Math.sin(t * 2.4) * 0.06; }

  if (state.mode === "title" || state.mode === "loading") {
    camera.position.set(Math.sin(t * 0.15) * 4.2, 3.8 + Math.sin(t * 0.22) * 0.4, 4.5 - Math.sin(t * 0.1) * 3.8);
    camera.lookAt(0, 2.5, -36);
  } else if (state.mode === "cinematic_rewind" && rewindCam.active) {
    rewindCam.elapsed = Math.min(rewindCam.dur, rewindCam.elapsed + dt);
    const u = rewindCam.elapsed / rewindCam.dur;
    const ease = u * u * (3 - 2 * u);
    camera.position.lerpVectors(rewindCam.fromPos, rewindCam.toPos, ease);
    const lookPt = new THREE.Vector3().lerpVectors(rewindCam.lookFrom, rewindCam.lookTo, ease);
    camera.lookAt(lookPt);
  } else if (state.mode === "ending") {
    camera.position.lerp(new THREE.Vector3(Math.sin(t * 0.14) * 2.8, 4.8, 7.2), dt * 0.6);
    camera.lookAt(0, 2.6, -34);
  } else if (state.mode === "playing") {
    state.elapsed += dt;
    actSub.textContent = `計時 ${String(Math.floor(state.elapsed/60)).padStart(2,"0")}:${String(Math.floor(state.elapsed%60)).padStart(2,"0")}`;
    const deg = (((-state.yaw * 180) / Math.PI) % 360 + 360) % 360;
    compassDir.textContent = deg < 45 || deg >= 315 ? "向北" : deg < 135 ? "向東" : deg < 225 ? "向南" : "向西";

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

    // Act III Northern End Real-Time Blackout Trigger (幽石孤塚 -> 薰歇燼滅!)
    if (state.actIndex === 2 && !state.act3Darkened && state.pos.z <= -37.5) {
      triggerAct3Blackout();
    } else {
      // Non-triggered spatial narration zones (each opens manual-dismiss Reading Card ONCE!)
      const nz = NARRATION_ZONES.find((z) => z.act === state.actIndex && state.pos.z >= z.zMin && state.pos.z <= z.zMax && !state.zonesTriggered.has(`${z.act}_${z.verseId}`));
      if (nz) {
        state.zonesTriggered.add(`${nz.act}_${nz.verseId}`);
        unlockVerse(nz.verseId, true, nz.title);
      }
    }

    const near = findNearest();
    if (near && state.mode === "playing") {
      interactText.textContent = near.label; interactPrompt.classList.remove("hidden");
      mobileInteractLabel.textContent = near.kind === "relic" ? "拾取" : near.kind === "portal" ? "進入" : near.kind === "npc" ? "對話" : "互動";
      mobileInteractBtn.classList.remove("hidden");
    } else { interactPrompt.classList.add("hidden"); mobileInteractBtn.classList.add("hidden"); }
  }

  if (composer) {
    try { composer.render(); } catch { composer = null; renderer.render(scene, camera); }
  } else { renderer.render(scene, camera); }
}

window.addEventListener("error", (ev) => { if (state.mode === "loading") loadingStatus.textContent = "載入失敗：" + (ev.message || "未知錯誤"); });
boot().catch((e) => { console.error(e); loadingStatus.textContent = "載入失敗：" + (e?.message || "請重新整理"); });
requestAnimationFrame(animate);
