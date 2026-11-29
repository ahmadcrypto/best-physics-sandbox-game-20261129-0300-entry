// Verlet point-mass physics, written from scratch for this game.
// Bodies are sets of particles tied by distance constraints: a box is four
// corner particles with six constraints (four edges, two diagonals), a ball or
// a wheel is one particle with a radius, a hinge is a zero-length constraint
// between two bodies. No library, no gravity engine borrowed from anywhere.

export function makeParticle(x, y, radius, invMass) {
  return { x, y, px: x, py: y, r: radius, invMass, fx: 0, fy: 0 };
}

export function makeConstraint(a, b, rest, stiffness = 1) {
  return { a, b, rest, stiffness };
}

export function distanceConstraint(p, q, rest, stiffness) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  const diff = (d - rest) / d;
  const w = p.invMass + q.invMass;
  if (w === 0) return;
  const k = stiffness * diff / w;
  p.x += dx * k * p.invMass;
  p.y += dy * k * p.invMass;
  q.x -= dx * k * q.invMass;
  q.y -= dy * k * q.invMass;
}

export class World {
  constructor(width, height, groundY, gravity) {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.gravity = gravity;
    this.bodies = [];
    this.windTime = 0;
    this.windDir = 1;
    this.windStrength = 0;
    this.quakeTime = 0;
    this.quakeElapsed = 0;
    this.time = 0;
    this.events = [];
    this.nextBodyId = 1;
  }

  addBody(body) {
    body.id = this.nextBodyId++;
    for (const p of body.particles) p.body = body;
    this.bodies.push(body);
    return body;
  }

  removeBody(body) {
    const i = this.bodies.indexOf(body);
    if (i >= 0) this.bodies.splice(i, 1);
  }

  allParticles() {
    const out = [];
    for (const b of this.bodies) for (const p of b.particles) out.push(p);
    return out;
  }

  bodyAt(x, y, maxDist = 40) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.bodies) {
      if (b.static) continue;
      for (const p of b.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = b; }
      }
    }
    return best;
  }

  particleAt(x, y, maxDist = 36) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.bodies) {
      if (b.static) continue;
      for (const p of b.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = p; }
      }
    }
    return best;
  }

  blowWind(dir, strength, seconds) {
    this.windDir = dir;
    this.windStrength = strength;
    this.windTime = seconds;
  }

  shake(seconds) {
    this.quakeTime = seconds;
    this.quakeElapsed = 0;
  }

  step(dt) {
    this.time += dt;
    if (this.windTime > 0) this.windTime -= dt;
    if (this.quakeTime > 0) {
      this.quakeTime -= dt;
      this.quakeElapsed += dt;
    }
    // A quake shakes the GROUND, not the air: the ground slides sideways and
    // drags whatever touches it, so a tower's base moves while its top lags.
    // (A uniform acceleration on every particle does nothing to a rigid body.)
    this.quakeGroundV = this.quakeTime > 0
      ? Math.cos(this.quakeElapsed * 34) * 4.5 + Math.cos(this.quakeElapsed * 61) * 3.0
      : 0;
    const windAx = this.windTime > 0 ? this.windDir * this.windStrength : 0;

    for (const p of this.allParticles()) {
      if (p.invMass === 0) continue;
      const vx = (p.x - p.px) * 0.999;
      const vy = (p.y - p.py) * 0.999;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + (p.fx + windAx) * dt * dt;
      p.y += vy + (p.fy + this.gravity) * dt * dt;
      p.fx = 0;
      p.fy = 0;
    }

    // Contacts are solved inside the same iteration as the shape constraints:
    // a collision push on one particle is spread through the whole rigid body
    // by the next constraint pass, instead of being pulled back into
    // penetration. Six rounds is enough for a stack to settle in one step.
    for (let i = 0; i < 6; i++) {
      for (const b of this.bodies) {
        for (const c of b.constraints) distanceConstraint(c.a, c.b, c.rest, c.stiffness);
      }
      for (const b of this.bodies) {
        for (const c of b.links || []) distanceConstraint(c.a, c.b, c.rest, c.stiffness);
      }
      this.collide();
    }
  }

  // A particle against one box (or plank): a circle against a rigid quad.
  // The exit face follows the particle's PREVIOUS position, so a particle
  // that sank past the middle still leaves through the face it entered by.
  // The push translates the particle's whole body: moving one particle alone
  // only deforms the body, and the constraint solver then pulls it straight
  // back into penetration instead of lifting the box.
  collideParticleWithBox(p, box) {
    if (p.invMass === 0) return;
    const pts = box.particles;
    if (pts.length < 4) return;
    const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
    const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
    let ux = pts[1].x - pts[0].x;
    let uy = pts[1].y - pts[0].y;
    const ulen = Math.hypot(ux, uy) || 1;
    ux /= ulen;
    uy /= ulen;
    const vx = -uy;
    const vy = ux;
    const hw = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) / 2;
    const hh = Math.hypot(pts[3].x - pts[0].x, pts[3].y - pts[0].y) / 2;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const lx = dx * ux + dy * uy;
    const ly = dx * vx + dy * vy;
    const ax = Math.abs(lx);
    const ay = Math.abs(ly);
    if (ax > hw + p.r || ay > hh + p.r) return;
    const lxp = (p.px - cx) * ux + (p.py - cy) * uy;
    const lyp = (p.px - cx) * vx + (p.py - cy) * vy;
    let nx;
    let ny;
    let depth;
    if (ax <= hw) {
      const s = lyp >= 0 ? 1 : -1;
      nx = vx * s;
      ny = vy * s;
      depth = hh + p.r - ay;
    } else if (ay <= hh) {
      const s = lxp >= 0 ? 1 : -1;
      nx = ux * s;
      ny = uy * s;
      depth = hw + p.r - ax;
    } else {
      const qx = cx + ux * (lxp >= 0 ? hw : -hw) + vx * (lyp >= 0 ? hh : -hh);
      const qy = cy + uy * (lxp >= 0 ? hw : -hw) + vy * (lyp >= 0 ? hh : -hh);
      const ex = p.x - qx;
      const ey = p.y - qy;
      const d = Math.hypot(ex, ey) || 0.0001;
      if (d >= p.r) return;
      nx = ex / d;
      ny = ey / d;
      depth = p.r - d;
    }
    const bodyPts = (p.body && p.body.particles) || [p];
    for (const q of bodyPts) {
      q.x += nx * depth;
      q.y += ny * depth;
      q.px += nx * depth;
      q.py += ny * depth;
    }
    // Body mean velocity: kill the approaching normal part, damp the
    // tangential part (friction). A positional push must not become velocity.
    let mvx = 0;
    let mvy = 0;
    for (const q of bodyPts) { mvx += q.x - q.px; mvy += q.y - q.py; }
    mvx /= bodyPts.length;
    mvy /= bodyPts.length;
    const rvn = mvx * nx + mvy * ny;
    if (rvn < 0) {
      for (const q of bodyPts) { q.px += nx * rvn; q.py += ny * rvn; }
      mvx -= nx * rvn;
      mvy -= ny * rvn;
    }
    const tx = -ny;
    const ty = nx;
    const vt = mvx * tx + mvy * ty;
    for (const q of bodyPts) { q.px += tx * vt * 0.25; q.py += ty * vt * 0.25; }
  }

  collide() {
    const parts = this.allParticles();
    for (const p of parts) {
      if (p.invMass === 0) continue;
      // Ground: rest, with friction that bleeds horizontal speed.
      if (p.y + p.r > this.groundY) {
        const impact = p.y - p.py;
        p.y = this.groundY - p.r;
        if (impact > 6) this.events.push({ type: 'thud', x: p.x, y: p.y, strength: Math.min(1, impact / 26) });
        // Keep only 30% of the downward speed as a bounce; the rest is lost
        // so resting contacts do not turn into trampolines.
        if (impact > 0) p.py = p.y + impact * 0.3;
        // Ground friction, plus the quake: a shaking ground drags the
        // particle's horizontal speed toward the ground's own speed.
        const vx = p.x - p.px;
        p.px = p.x - vx * 0.82 - (this.quakeGroundV || 0) * 0.18;
      }
      if (p.x - p.r < 0) { p.x = p.r; }
      if (p.x + p.r > this.width) { p.x = this.width - p.r; }
      if (p.y - p.r < 0) { p.y = p.r; }
    }
    // Particle against particle: push apart by inverse mass. Particles of
    // the same body never collide: their distances are held by constraints.
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      for (let j = i + 1; j < parts.length; j++) {
        const b = parts[j];
        if (a.body === b.body) continue;
        if (a.mid && b.mid) continue;
        if (a.invMass === 0 && b.invMass === 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        const w = a.invMass + b.invMass;
        if (w === 0) continue;
        // Pre-push velocities: a positional push must not become velocity.
        let avx = a.x - a.px;
        let avy = a.y - a.py;
        let bvx = b.x - b.px;
        let bvy = b.y - b.py;
        const ka = push * (a.invMass / w);
        const kb = push * (b.invMass / w);
        a.x -= dx * ka;
        a.y -= dy * ka;
        b.x += dx * kb;
        b.y += dy * kb;
        const nx = dx / d;
        const ny = dy / d;
        // Kill the approaching normal velocity (inelastic).
        const rvn = (avx - bvx) * nx + (avy - bvy) * ny;
        if (rvn < 0) {
          const jn = -rvn;
          avx += nx * jn * (a.invMass / w);
          avy += ny * jn * (a.invMass / w);
          bvx -= nx * jn * (b.invMass / w);
          bvy -= ny * jn * (b.invMass / w);
        }
        // Friction: bleed off the tangential part of the relative velocity so
        // stacked boxes grip instead of sliding off each other on point contact.
        const tx = -ny;
        const ty = nx;
        const vt = (avx - bvx) * tx + (avy - bvy) * ty;
        const jt = -vt * 0.35;
        avx += tx * jt * (a.invMass / w);
        avy += ty * jt * (a.invMass / w);
        bvx -= tx * jt * (b.invMass / w);
        bvy -= ty * jt * (b.invMass / w);
        a.px = a.x - avx;
        a.py = a.y - avy;
        b.px = b.x - bvx;
        b.py = b.y - bvy;
      }
    }
    // Particles against box and plank faces, both ways round.
    for (let i = 0; i < this.bodies.length; i++) {
      const box = this.bodies[i];
      if (box.kind !== 'box' && box.kind !== 'plank') continue;
      for (let j = 0; j < this.bodies.length; j++) {
        if (i === j) continue;
        const other = this.bodies[j];
        if (other.static && box.static) continue;
        if (box.linked && box.linked.has(other)) continue;
        for (const p of other.particles) this.collideParticleWithBox(p, box);
      }
    }
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
