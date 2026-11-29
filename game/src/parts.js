// Parts: every thing the player can build with. Boxes and planks are four
// corner particles held rigid by edge and diagonal constraints; balls and
// wheels are single particles with a radius; a hinge pins two bodies together
// at their nearest corners so wheels can spin on a chassis.
import { makeParticle, makeConstraint } from './physics.js';

function cornerParticles(cx, cy, w, h, angle, invMassEach) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const pts = [];
  // Four corners, then a mid particle on the top and bottom edges: face to
  // face contact is sampled at three points per edge, so a box stacked with
  // a small offset is supported symmetrically instead of on one corner.
  for (const [lx, ly] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [0, -h / 2], [0, h / 2]]) {
    pts.push(makeParticle(cx + lx * c - ly * s, cy + lx * s + ly * c, 3, invMassEach));
  }
  pts[4].mid = true;
  pts[5].mid = true;
  return pts;
}

function rigidConstraints(pts) {
  const out = [];
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [0, 4], [4, 1], [3, 5], [5, 2], [4, 5]];
  for (const [a, b] of pairs) {
    out.push(makeConstraint(pts[a], pts[b], Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y), 1));
  }
  return out;
}

export function createBox(cx, cy, w, h, angle = 0, opts = {}) {
  const mass = (w * h * 0.0012) || 1;
  const inv = 6 / mass;
  const particles = cornerParticles(cx, cy, w, h, angle, inv);
  return {
    kind: 'box', material: opts.material || 'wood', w, h, angle,
    particles, constraints: rigidConstraints(particles), links: [],
    static: false, playerBuilt: opts.playerBuilt !== false, spin: 0,
  };
}

export function createPlank(cx, cy, w, h, angle = 0, opts = {}) {
  const body = createBox(cx, cy, w, h, angle, opts);
  body.kind = 'plank';
  body.material = opts.material || 'metal';
  return body;
}

export function createStaticBox(cx, cy, w, h, angle = 0) {
  const particles = cornerParticles(cx, cy, w, h, angle, 0);
  return {
    kind: 'box', material: 'stone', w, h, angle,
    particles, constraints: rigidConstraints(particles), links: [],
    static: true, playerBuilt: false, spin: 0,
  };
}

export function createBall(cx, cy, r, opts = {}) {
  const mass = Math.PI * r * r * 0.0012;
  return {
    kind: 'ball', material: opts.material || 'rubber', r,
    particles: [makeParticle(cx, cy, r, 1 / mass)], constraints: [], links: [],
    static: false, playerBuilt: opts.playerBuilt !== false, spin: 0,
  };
}

export function createWheel(cx, cy, r) {
  const mass = Math.PI * r * r * 0.0016;
  return {
    kind: 'wheel', material: 'wheel', r,
    particles: [makeParticle(cx, cy, r, 1 / mass)], constraints: [], links: [],
    static: false, playerBuilt: true, spin: 0, spinAngle: 0,
  };
}

export function nearestParticle(body, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of body.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Bodies joined by a hinge are one assembly: their box faces must not push
// each other apart at the pin point (a cart wheel tucks under its chassis).
export function markLinked(bodyA, bodyB) {
  bodyA.linked = bodyA.linked || new Set();
  bodyB.linked = bodyB.linked || new Set();
  bodyA.linked.add(bodyB);
  bodyB.linked.add(bodyA);
}

// Pin two bodies together at the corners nearest the given point.
export function linkHinge(bodyA, bodyB, x, y) {
  const pa = nearestParticle(bodyA, x, y);
  const pb = nearestParticle(bodyB, x, y);
  if (!pa || !pb || pa === pb) return null;
  const link = makeConstraint(pa, pb, 8, 1);
  bodyA.links.push(link);
  markLinked(bodyA, bodyB);
  bodyA.hinges = bodyA.hinges || [];
  bodyA.hinges.push({ x: pa.x, y: pa.y, other: bodyB.id });
  bodyB.hinges = bodyB.hinges || [];
  bodyB.hinges.push({ x: pb.x, y: pb.y, other: bodyA.id });
  return link;
}

// A drivable little cart: a wooden chassis on two wheels, pinned at the axles.
export function createCart(cx, cy) {
  const chassis = createBox(cx, cy - 26, 150, 30, 0, { material: 'wood' });
  const wheelL = createWheel(cx - 48, cy + 6, 26);
  const wheelR = createWheel(cx + 48, cy + 6, 26);
  const linkL = makeConstraint(chassis.particles[3], wheelL.particles[0], 32, 1);
  const linkR = makeConstraint(chassis.particles[2], wheelR.particles[0], 32, 1);
  chassis.links.push(linkL, linkR);
  markLinked(chassis, wheelL);
  markLinked(chassis, wheelR);
  return { chassis, wheelL, wheelR };
}

// A tower of stacked boxes, built the way a player would stack them.
export function buildTower(world, baseX, groundY, floors, boxW = 110, boxH = 44) {
  const bodies = [];
  for (let f = 0; f < floors; f++) {
    const y = groundY - boxH / 2 - f * boxH;
    const offset = f % 2 === 0 ? 0 : 14;
    const b = createBox(baseX + offset, y, boxW, boxH, 0, { playerBuilt: true });
    world.addBody(b);
    bodies.push(b);
  }
  return bodies;
}
