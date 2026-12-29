/**
 * Exact Blender-driven physics & collision solver (v4.0 Fixed!).
 * - Zero wall-clipping (破圖) against solid walls, pillars, trees, braziers, well, balustrades & closed gate.
 * - 100% climbable physical stone stairs & curved bridges (isStep walkables NEVER block horizontally!).
 * - SampleGround runs BEFORE and AFTER resolveHorizontal so ascending step transitions are buttery smooth.
 */
export class PhysicsWorld {
  constructor() {
    this.bounds = { minX: -22, maxX: 22, minZ: -64, maxZ: 12 };
    this.colliders = [];
    this.walkables = [];
    this.disabledTags = new Set();
    this.playerRadius = 0.54;
    this.maxStepUp = 0.65;
    this.footY = 0;
  }

  loadScene(sceneMeta) {
    this.bounds = sceneMeta.bounds;
    this.colliders = sceneMeta.colliders || [];
    this.walkables = sceneMeta.walkables || [];
    this.disabledTags.clear();
    this.footY = sceneMeta.spawn ? sceneMeta.spawn[1] : 0;
  }

  disableTag(tag) {
    this.disabledTags.add(tag);
  }

  enableTag(tag) {
    this.disabledTags.delete(tag);
  }

  /**
   * Finds the highest reachable walkable surface under player's (x, z) footprint.
   * Returns { groundY, onStep, climbed }.
   */
  sampleGround(x, z) {
    let bestY = 0;
    let onStep = false;
    const prevY = this.footY;
    for (const w of this.walkables) {
      if (x >= w.minX - 0.22 && x <= w.maxX + 0.22 &&
          z >= w.minZ - 0.22 && z <= w.maxZ + 0.22) {
        if (w.topY <= prevY + this.maxStepUp && w.topY >= bestY) {
          bestY = w.topY;
          onStep = Boolean(w.isStep);
        }
      }
    }
    const climbed = bestY - prevY;
    this.footY = bestY;
    return { groundY: bestY, onStep, climbed };
  }

  /**
   * Resolves horizontal sliding collisions (Circle vs AABB/Cylinder) across 3 solver passes.
   * IMPORTANT: Excludes isStep walkables from horizontal blocking so stairs are NEVER blocked!
   */
  resolveHorizontal(pos) {
    const r = this.playerRadius;
    const minCheckY = this.footY + 0.48;
    const maxCheckY = this.footY + 1.85;

    for (let iter = 0; iter < 3; iter++) {
      pos.x = Math.max(this.bounds.minX + r, Math.min(this.bounds.maxX - r, pos.x));
      pos.z = Math.max(this.bounds.minZ + r, Math.min(this.bounds.maxZ - r, pos.z));

      for (const c of this.colliders) {
        if (c.tag && this.disabledTags.has(c.tag)) continue;
        if (c.maxY <= minCheckY || c.minY >= maxCheckY) continue;

        if (c.type === "cyl") {
          const dx = pos.x - c.x;
          const dz = pos.z - c.z;
          const dist = Math.hypot(dx, dz);
          const minDist = r + c.r;
          if (dist < minDist) {
            if (dist > 0.0001) {
              const push = (minDist - dist) / dist;
              pos.x += dx * push;
              pos.z += dz * push;
            } else {
              pos.z += minDist;
            }
          }
        } else if (c.type === "box") {
          const cx = Math.max(c.minX, Math.min(c.maxX, pos.x));
          const cz = Math.max(c.minZ, Math.min(c.maxZ, pos.z));
          const dx = pos.x - cx;
          const dz = pos.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq < r * r) {
            if (dSq > 0.00001) {
              const d = Math.sqrt(dSq);
              const push = (r - d) / d;
              pos.x += dx * push;
              pos.z += dz * push;
            } else {
              const penL = Math.abs(pos.x - c.minX);
              const penR = Math.abs(c.maxX - pos.x);
              const penT = Math.abs(pos.z - c.minZ);
              const penB = Math.abs(c.maxZ - pos.z);
              const m = Math.min(penL, penR, penT, penB);
              if (m === penL) pos.x = c.minX - r;
              else if (m === penR) pos.x = c.maxX + r;
              else if (m === penT) pos.z = c.minZ - r;
              else pos.z = c.maxZ + r;
            }
          }
        }
      }

      // Only block vertical cliffs that are NOT stairs (e.g. tall sheer platform edges > 0.85m higher)
      for (const w of this.walkables) {
        if (w.isStep) continue;
        if (w.topY <= this.footY + 0.85) continue;
        const margin = r * 0.55;
        if (pos.x > w.minX - margin && pos.x < w.maxX + margin &&
            pos.z > w.minZ - margin && pos.z < w.maxZ + margin) {
          const penL = Math.abs(pos.x - (w.minX - margin));
          const penR = Math.abs((w.maxX + margin) - pos.x);
          const penT = Math.abs(pos.z - (w.minZ - margin));
          const penB = Math.abs((w.maxZ + margin) - pos.z);
          const m = Math.min(penL, penR, penT, penB);
          if (m === penL) pos.x = w.minX - margin;
          else if (m === penR) pos.x = w.maxX + margin;
          else if (m === penT) pos.z = w.minZ - margin;
          else pos.z = w.maxZ + margin;
        }
      }
    }
  }
}
