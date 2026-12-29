/**
 * 3D Characters & Living Creatures for 鮑照《蕪城賦》 v4.0
 * - Act 1: Strolling Six-Dynasties citizens (人駕肩), armored guards (士馬精妍), rolling carriage (車掛轊), pavilion dancer (歌吹沸天)
 * - Act 2: White-haired Guangling Elder NPC (遺老), circling dark hawks (飢鷹寒鴟), crouching tiger silhouette (伏虣藏虎), rolling tumbleweeds (孤蓬自振)
 * - Act 3: Animated silken-sleeved dancers (東都妙姬・南國麗人) revealed by 「照古」 mirror!
 * - Act 4: Cloaked scholar Poet 鮑照 himself standing on the moonlit summit watchtower!
 */
import * as THREE from "three";

export function createPersonMesh({ robe = "#3a4d5c", sash = "#c89b4b", skin = "#dbb896", hat = "#1e1a18", hair = null, sleeves = false } = {}) {
  const g = new THREE.Group();
  const rMat = new THREE.MeshStandardMaterial({ color: robe, roughness: 0.82 });
  const sMat = new THREE.MeshStandardMaterial({ color: sash, roughness: 0.6 });
  const skMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.65 });

  // Flowing skirt/robe
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 1.05, 10), rMat);
  skirt.position.y = 0.525; skirt.castShadow = true; g.add(skirt);
  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.17, 0.52, 10), rMat);
  torso.position.y = 1.24; torso.castShadow = true; g.add(torso);
  // Waist sash
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.08, 10), sMat);
  belt.position.y = 1.02; g.add(belt);
  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skMat);
  head.position.y = 1.66; head.castShadow = true; g.add(head);
  // Scholar cap or hair bun
  if (hat) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.155, 0.12, 8), new THREE.MeshStandardMaterial({ color: hat, roughness: 0.78 }));
    cap.position.y = 1.80; g.add(cap);
  }
  if (hair) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: hair, roughness: 0.9 }));
    bun.position.set(0, 1.78, -0.06); g.add(bun);
  }
  // Flowing arms / long dance sleeves (廣袖翩躚)
  const leftArm = new THREE.Group(); leftArm.position.set(-0.24, 1.44, 0);
  const rightArm = new THREE.Group(); rightArm.position.set(0.24, 1.44, 0);
  const armW = sleeves ? 0.11 : 0.065;
  const armL = sleeves ? 0.68 : 0.44;
  const la = new THREE.Mesh(new THREE.CylinderGeometry(0.055, armW, armL, 8), rMat); la.position.y = -armL * 0.45; leftArm.add(la);
  const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.055, armW, armL, 8), rMat); ra.position.y = -armL * 0.45; rightArm.add(ra);
  g.add(leftArm); g.add(rightArm);
  g.userData = { leftArm, rightArm, torso };
  return g;
}

export function createCarriageMesh() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#4a2c1e", roughness: 0.72 });
  const canopy = new THREE.MeshStandardMaterial({ color: "#8c2c24", roughness: 0.62 });
  const gold = new THREE.MeshStandardMaterial({ color: "#c99b49", metalness: 0.78, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 2.2), wood);
  body.position.y = 1.05; body.castShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.55, 4), canopy);
  roof.position.y = 1.98; roof.rotation.y = Math.PI * 0.25; g.add(roof);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 2.3), gold);
  rim.position.y = 1.56; g.add(rim);

  const wheels = [];
  for (const sx of [-0.82, 0.82]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 16), wood);
    w.rotation.z = Math.PI * 0.5;
    w.position.set(sx, 0.56, 0);
    w.castShadow = true;
    g.add(w);
    wheels.push(w);
  }
  g.userData = { wheels };
  return g;
}

export function createHawkMesh() {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: "#1c1917", roughness: 0.85, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 6), dark);
  body.rotation.x = Math.PI * 0.5; g.add(body);
  const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.28), dark); lw.position.set(-0.5, 0.02, 0); lw.rotation.x = -Math.PI * 0.5; g.add(lw);
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.28), dark); rw.position.set(0.5, 0.02, 0); rw.rotation.x = -Math.PI * 0.5; g.add(rw);
  g.userData = { lw, rw };
  return g;
}

export function createTigerSilhouette() {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: "#2b2016", roughness: 0.92 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.58, 1.55), fur); body.position.y = 0.48; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.48), fur); head.position.set(0, 0.64, 0.92); g.add(head);
  const eyeMat = new THREE.MeshBasicMaterial({ color: "#ffbd59" });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat); e1.position.set(-0.12, 0.72, 1.16); g.add(e1);
  const e2 = e1.clone(); e2.position.x = 0.12; g.add(e2);
  return g;
}

export function createTumbleweed() {
  const m = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.32, 1),
    new THREE.MeshStandardMaterial({ color: "#6e5a3d", wireframe: true, roughness: 0.95 })
  );
  m.position.y = 0.34;
  return m;
}
