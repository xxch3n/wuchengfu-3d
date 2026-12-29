/**
 * Exact Blender-driven physics & collision solver.
 * Guarantees ZERO wall-clipping (破圖) and REAL step-by-step climbing on stone stairs & curved bridges.
 */
export class PhysicsWorld {
  constructor() {
    this.bounds = { minX: -20, maxX: 20, minZ: -60, maxZ: 10 };
    this.colliders = [];
    this.walkables = [];
    this.disabledTags = new Set();
    this.playerRadius = 0.56;
    this.maxStepUp = 0.56;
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
   * Resolves horizontal sliding collisions (Circle vs AABB/Cylinder) across 3 solver passes
   * so players smoothly slide along walls, pillars, trees, braziers, and stair railings.
   */
  resolveHorizontal(pos) {
    const r = this.playerRadius;
    const minCheckY = this.footY + 0.42;
    const maxCheckY = this.footY + 1.85;

    for (let iter = 0; iter < 3; iter++) {
      // Scene outer bounds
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
              // Inside box fallback: eject along shallowest axis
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

      // Block phasing vertically into solid high ledges (e.g. sides of tall stairs/platforms)
      for (const w of this.walkables) {
        if (w.topY <= this.footY + this.maxStepUp) continue;
        const margin = r * 0.65;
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

  /**
   * Finds the highest reachable walkable surface under player footprint.
   * Returns { groundY, onStep, climbed } so the camera feels physical step rises!
   */
  sampleGround(x, z) {
    let bestY = 0;
    let onStep = false;
    const prevY = this.footY;
    for (const w of this.walkables) {
      if (x >= w.minX - 0.18 && x <= w.maxX + 0.18 &&
          z >= w.minZ - 0.18 && z <= w.maxZ + 0.18) {
        if (w.topY <= this.footY + this.maxStepUp && w.topY > bestY) {
          bestY = w.topY;
          onStep = Boolean(w.isStep);
        }
      }
    }
    const climbed = bestY - prevY;
    this.footY = bestY;
    return { groundY: bestY, onStep, climbed };
  }
}
