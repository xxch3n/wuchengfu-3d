/**
 * High-Craft 3D Characters, Court Beauties (東都妙姬・南國麗人), Fish-Dragon Lanterns & Creatures (v5.0)
 */
import * as THREE from "three";

export function createPersonMesh({ robe = "#3a4d5c", sash = "#c89b4b", skin = "#dbb896", hat = "#1e1a18", hair = null, sleeves = false } = {}) {
  const g = new THREE.Group();
  const rMat = new THREE.MeshStandardMaterial({ color: robe, roughness: 0.78 });
  const sMat = new THREE.MeshStandardMaterial({ color: sash, roughness: 0.55 });
  const skMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.62 });

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.31, 1.06, 12), rMat);
  skirt.position.y = 0.53; skirt.castShadow = true; g.add(skirt);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.17, 0.52, 12), rMat);
  torso.position.y = 1.24; torso.castShadow = true; g.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.198, 0.08, 12), sMat);
  belt.position.y = 1.02; g.add(belt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skMat);
  head.position.y = 1.66; head.castShadow = true; g.add(head);

  if (hat) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.155, 0.12, 10), new THREE.MeshStandardMaterial({ color: hat, roughness: 0.78 }));
    cap.position.y = 1.80; g.add(cap);
  }
  if (hair) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), new THREE.MeshStandardMaterial({ color: hair, roughness: 0.85 }));
    bun.position.set(0, 1.78, -0.06); g.add(bun);
  }
  const leftArm = new THREE.Group(); leftArm.position.set(-0.24, 1.44, 0);
  const rightArm = new THREE.Group(); rightArm.position.set(0.24, 1.44, 0);
  const armW = sleeves ? 0.12 : 0.065;
  const armL = sleeves ? 0.72 : 0.44;
  const la = new THREE.Mesh(new THREE.CylinderGeometry(0.055, armW, armL, 8), rMat); la.position.y = -armL * 0.45; leftArm.add(la);
  const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.055, armW, armL, 8), rMat); ra.position.y = -armL * 0.45; rightArm.add(ra);
  g.add(leftArm); g.add(rightArm);
  g.userData = { leftArm, rightArm, torso };
  return g;
}

/**
 * 「東都妙姬，南國麗人，蕙心紈質，玉貌絳脣」
 * High-craft court beauty with painted porcelain face (玉貌), crimson lips (絳脣),
 * fine white silk court gown (紈質), embroidered sash, high Six-Dynasties cloud chignon + gold hairpin,
 * and long translucent flowing dance ribbons!
 */
export function createBeautyMesh({ silkColor = "#f5efe2", accentColor = "#b83b36", sashColor = "#d9ad5b" } = {}) {
  const g = new THREE.Group();

  // Painted porcelain face canvas texture (玉貌絳脣 + 遠山黛眉 + 明眸!)
  const fc = document.createElement("canvas"); fc.width = 128; fc.height = 128;
  const ctx = fc.getContext("2d");
  ctx.fillStyle = "#f4e1d2"; ctx.fillRect(0, 0, 128, 128);
  // Subtle rosy cheeks
  ctx.fillStyle = "rgba(220,120,115,0.22)";
  ctx.beginPath(); ctx.arc(44, 70, 12, 0, Math.PI * 2); ctx.arc(84, 70, 12, 0, Math.PI * 2); ctx.fill();
  // Dark eyebrows & eyes
  ctx.strokeStyle = "#221818"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(46, 56, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.beginPath(); ctx.arc(82, 56, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.fillStyle = "#1b1414";
  ctx.beginPath(); ctx.ellipse(47, 60, 4.2, 2.6, 0, 0, Math.PI * 2); ctx.ellipse(81, 60, 4.2, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  // Distinct vermilion-red lips (絳脣!)
  ctx.fillStyle = "#b8242a";
  ctx.beginPath(); ctx.ellipse(64, 82, 7.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d9383e";
  ctx.beginPath(); ctx.ellipse(64, 80.5, 5.2, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  // Forehead Huadian (六朝花鈿)
  ctx.fillStyle = "#c92e32";
  ctx.beginPath(); ctx.arc(64, 42, 2.8, 0, Math.PI * 2); ctx.fill();

  const faceTex = new THREE.CanvasTexture(fc); faceTex.colorSpace = THREE.SRGBColorSpace;
  const silkMat = new THREE.MeshStandardMaterial({ color: silkColor, roughness: 0.42, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.48 });
  const sashMat = new THREE.MeshStandardMaterial({ color: sashColor, roughness: 0.35, metalness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: "#191314", roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#f0c868", metalness: 0.88, roughness: 0.2 });

  // Flowing pleated white-silk court skirt (紈質)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.38, 1.08, 16), silkMat);
  skirt.position.y = 0.54; skirt.castShadow = true; g.add(skirt);
  // Crimson hem trim
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.39, 0.14, 16), accentMat);
  hem.position.y = 0.08; g.add(hem);
  // Ruqun bodice (襦裙上衣)
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.145, 0.48, 14), accentMat);
  bodice.position.y = 1.24; bodice.castShadow = true; g.add(bodice);
  const waistRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.1, 14), sashMat);
  waistRibbon.position.y = 1.06; g.add(waistRibbon);
  // Hanging jade pendant sash
  const streamer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.02), sashMat);
  streamer.position.set(0, 0.68, 0.22); g.add(streamer);

  // Porcelain head oriented with painted face facing +Z
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.142, 18, 16), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.52 }));
  head.position.y = 1.66; head.rotation.y = -Math.PI * 0.5; head.castShadow = true; g.add(head);

  // High Six-Dynasties cloud chignon hair (高髻 + 金步搖玉簪)
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12), hairMat);
  hairBack.position.set(0, 1.69, -0.04); g.add(hairBack);
  const topKnot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
  topKnot.position.set(0, 1.85, -0.02); g.add(topKnot);
  const hairpin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8), goldMat);
  hairpin.rotation.z = 1.25; hairpin.position.set(0, 1.86, -0.02); g.add(hairpin);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), goldMat);
  pearl.position.set(0.16, 1.91, -0.02); g.add(pearl);

  // Long graceful silken dance sleeves (廣袖翩躚)
  const leftArm = new THREE.Group(); leftArm.position.set(-0.22, 1.42, 0);
  const rightArm = new THREE.Group(); rightArm.position.set(0.22, 1.42, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.14, 0.78, 10), silkMat); lSleeve.position.y = -0.36; leftArm.add(lSleeve);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.14, 0.78, 10), silkMat); rSleeve.position.y = -0.36; rightArm.add(rSleeve);
  g.add(leftArm); g.add(rightArm);

  // Floating Pibo silk shawl (披帛)
  const pibo = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.028, 8, 24, Math.PI * 1.4),
    new THREE.MeshStandardMaterial({ color: silkColor, transparent: true, opacity: 0.78, emissive: "#ffdcb0", emissiveIntensity: 0.18 })
  );
  pibo.position.set(0, 1.28, -0.08); pibo.rotation.x = 0.5; g.add(pibo);

  g.userData = { leftArm, rightArm, pibo };
  return g;
}

/** Floating illuminated Fish-Dragon lantern ornament (魚龍爵馬之玩) */
export function createFishDragonLantern() {
  const g = new THREE.Group();
  const goldGlow = new THREE.MeshStandardMaterial({ color: "#ffd26a", emissive: "#ff9b30", emissiveIntensity: 0.85, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), goldGlow);
  body.scale.set(0.55, 0.65, 1.5); g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 4), goldGlow);
  tail.rotation.x = -Math.PI * 0.5; tail.position.z = -0.78; g.add(tail);
  const finL = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.25), new THREE.MeshBasicMaterial({ color: "#ffe196", side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
  finL.position.set(-0.34, 0, 0.05); finL.rotation.y = 0.4; g.add(finL);
  const finR = finL.clone(); finR.position.x = 0.34; finR.rotation.y = -0.4; g.add(finR);
  return g;
}

export function createCarriageMesh() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#4a2c1e", roughness: 0.72 });
  const canopy = new THREE.MeshStandardMaterial({ color: "#8c2c24", roughness: 0.62 });
  const gold = new THREE.MeshStandardMaterial({ color: "#c99b49", metalness: 0.78, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 2.2), wood); body.position.y = 1.05; body.castShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.55, 4), canopy); roof.position.y = 1.98; roof.rotation.y = Math.PI * 0.25; g.add(roof);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 2.3), gold); rim.position.y = 1.56; g.add(rim);
  const wheels = [];
  for (const sx of [-0.82, 0.82]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 16), wood);
    w.rotation.z = Math.PI * 0.5; w.position.set(sx, 0.56, 0); w.castShadow = true; g.add(w); wheels.push(w);
  }
  g.userData = { wheels };
  return g;
}

export function createHawkMesh() {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: "#1c1917", roughness: 0.85, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 6), dark); body.rotation.x = Math.PI * 0.5; g.add(body);
  const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.28), dark); lw.position.set(-0.5, 0.02, 0); lw.rotation.x = -Math.PI * 0.5; g.add(lw);
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.28), dark); rw.position.set(0.5, 0.02, 0); rw.rotation.x = -Math.PI * 0.5; g.add(rw);
  g.userData = { lw, rw }; return g;
}

export function createTigerSilhouette() {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: "#2b2016", roughness: 0.92 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.58, 1.55), fur); body.position.y = 0.48; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.48), fur); head.position.set(0, 0.64, 0.92); g.add(head);
  const eyeMat = new THREE.MeshBasicMaterial({ color: "#ffbd59" });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat); e1.position.set(-0.12, 0.72, 1.16); g.add(e1);
  const e2 = e1.clone(); e2.position.x = 0.12; g.add(e2); return g;
}

export function createTumbleweed() {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshStandardMaterial({ color: "#6e5a3d", wireframe: true, roughness: 0.95 }));
  m.position.y = 0.34; return m;
}

/** Refined Classical Chinese Double-Border Ink Plaque Sprite (Delicate, Crisp, Museum-Grade!) */
export function createPlaqueSprite(text, accent = "#d9b06c", textColor = "#f7ebd4", tint = "ink") {
  const c = document.createElement("canvas");
  c.width = 640; c.height = 128;
  const ctx = c.getContext("2d");

  const padX = 24, padY = 20, w = 592, h = 88, r = 8;
  const grad = ctx.createLinearGradient(0, padY, 0, padY + h);
  if (tint === "seal") {
    grad.addColorStop(0, "rgba(116, 28, 28, 0.84)");
    grad.addColorStop(1, "rgba(68, 16, 16, 0.86)");
  } else if (tint === "jade") {
    grad.addColorStop(0, "rgba(16, 36, 40, 0.82)");
    grad.addColorStop(1, "rgba(10, 22, 26, 0.86)");
  } else {
    grad.addColorStop(0, "rgba(22, 16, 12, 0.80)");
    grad.addColorStop(1, "rgba(12, 9, 7, 0.84)");
  }

  const drawRounded = (x, y, rw, rh, rad) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, rw, rh, rad);
    else ctx.rect(x, y, rw, rh);
  };

  // Translucent lacquer tablet
  drawRounded(padX, padY, w, h, r);
  ctx.fillStyle = grad;
  ctx.fill();

  // Outer fine gold hairline
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Inner subtle filigree frame
  drawRounded(padX + 6, padY + 6, w - 12, h - 12, Math.max(2, r - 3));
  ctx.strokeStyle = "rgba(235, 200, 138, 0.30)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Left & right miniature classic diamond ornaments
  ctx.fillStyle = accent;
  for (const dx of [padX + 22, padX + w - 22]) {
    ctx.beginPath();
    ctx.moveTo(dx, 64 - 5); ctx.lineTo(dx + 5, 64); ctx.lineTo(dx, 64 + 5); ctx.lineTo(dx - 5, 64);
    ctx.closePath(); ctx.fill();
  }

  // Refined classical serif typography (clean, airy, never oversized!)
  ctx.fillStyle = textColor;
  ctx.font = '600 30px "Noto Serif TC", "PMingLiU", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 320, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.92, depthTest: false }));
  sp.scale.set(1.78, 0.36, 1);
  sp.renderOrder = 999;
  return sp;
}

/** Weathered Frontier Stone Stele for Act IV (丘隴殘碑) */
export function createSteleProp() {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: "#52555a", roughness: 0.92 });
  const frost = new THREE.MeshStandardMaterial({ color: "#b6c4d4", roughness: 0.78 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.75), stone);
  base.position.y = 0.18; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.85, 0.28), stone);
  slab.position.y = 1.25; slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.22, 0.38), frost);
  cap.position.y = 2.24; g.add(cap);
  return g;
}

/** Frosted Bronze Beacon Lamp for Act IV Mid-Stair Landing (中臺寒燈) */
export function createFrostLampProp() {
  const g = new THREE.Group();
  const bronze = new THREE.MeshStandardMaterial({ color: "#3d362c", metalness: 0.78, roughness: 0.42 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.22, 8), bronze);
  base.position.y = 0.11; base.castShadow = true; g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.88, 10), bronze);
  stem.position.y = 0.62; stem.castShadow = true; g.add(stem);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.16, 0.28, 12), bronze);
  bowl.position.y = 1.12; bowl.castShadow = true; g.add(bowl);
  return g;
}
