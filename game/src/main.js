// GRAVITARIA — Bengkel Runtuh. Boots the sandbox, runs the fixed-step loop,
// builds the deterministic ?shot= scenes the screenshots are taken from, and
// keeps the HUD honest. Interactive play has no shot parameter.
import {
  VIEW_W, VIEW_H, GROUND_Y, TIME_STEP, MAX_BODIES,
  GRAVITY_NORMAL, GRAVITY_LOW, WIND_SECONDS, WIND_STRENGTH, QUAKE_SECONDS,
} from './config.js';
import { World } from './physics.js';
import {
  createBox, createBall, createWheel, createPlank, createStaticBox,
  createCart, buildTower, linkHinge,
} from './parts.js';
import { TowerChallenge } from './challenge.js';
import {
  drawSky, drawGround, drawBody, drawGhost, drawWind, drawDust,
  drawChallengeLine, drawHeightRuler,
} from './render.js';
import { InputController } from './input.js';
import { SoundBank } from './sound.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot') || '';
const seed = Number(params.get('seed') || '1');

window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message || e.error)));

function mulberry32(a) {
  let s = a >>> 0;
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(seed);
const clouds = [
  { x: 120, y: 90, speed: 6 },
  { x: 520, y: 150, speed: 4 },
  { x: 900, y: 70, speed: 8 },
  { x: 300, y: 210, speed: 5 },
];

const world = new World(VIEW_W, VIEW_H, GROUND_Y, GRAVITY_NORMAL);
const challenge = new TowerChallenge();
const sound = new SoundBank();
const dust = [];
let paused = false;
let gravityMode = 0;
let windDir = 1;
let simTime = 0;

function setBodyVelocity(body, vx, vy) {
  for (const p of body.particles) {
    p.px = p.x - vx * TIME_STEP;
    p.py = p.y - vy * TIME_STEP;
  }
}

function stepWorld(n) {
  for (let i = 0; i < n; i++) {
    world.step(TIME_STEP);
    simTime += TIME_STEP;
    spinWheels();
  }
}

function spinWheels() {
  for (const b of world.bodies) {
    if (b.kind !== 'wheel') continue;
    const p = b.particles[0];
    b.spinAngle = (b.spinAngle || 0) + (p.x - p.px) / b.r;
  }
}

function spawnDust(x, y, count) {
  for (let i = 0; i < count; i++) {
    dust.push({
      x: x + (rand() - 0.5) * 36,
      y: y - rand() * 10,
      r: 3 + rand() * 5,
      life: 0.9,
    });
  }
}

function buildStarter() {
  buildTower(world, 420, GROUND_Y, 3);
  world.addBody(createBall(580, GROUND_Y - 30, 30));
  world.addBody(createPlank(700, GROUND_Y - 70, 150, 20, 0.35));
}

function buildBuiltScene() {
  buildTower(world, 430, GROUND_Y, 7);
  world.addBody(createBall(430, 314, 26));
  const cart = createCart(860, 616);
  world.addBody(cart.chassis);
  world.addBody(cart.wheelL);
  world.addBody(cart.wheelR);
  world.addBody(createPlank(1050, GROUND_Y - 10, 150, 20, 0));
}

function buildFlightScene() {
  // A ramp the cart launches from, and a landing pad to aim for.
  world.addBody(createStaticBox(255, 545, 280, 22, -0.55));
  world.addBody(createStaticBox(150, 622, 60, 54, 0));
  world.addBody(createStaticBox(980, GROUND_Y - 20, 220, 40, 0));
  const cart = createCart(390, 428);
  world.addBody(cart.chassis);
  world.addBody(cart.wheelL);
  world.addBody(cart.wheelR);
  setBodyVelocity(cart.chassis, 430, -270);
  setBodyVelocity(cart.wheelL, 430, -270);
  setBodyVelocity(cart.wheelR, 430, -270);
  world.addBody(createBall(700, 300, 26));
}

function spawnPart(kind, x, y, angle) {
  const dynamic = world.bodies.filter((b) => !b.static).length;
  if (dynamic >= MAX_BODIES) return null;
  let body = null;
  if (kind === 'box') body = createBox(x, y, 110, 44, angle);
  else if (kind === 'ball') body = createBall(x, y, 30);
  else if (kind === 'wheel') body = createWheel(x, y, 34);
  else if (kind === 'plank') body = createPlank(x, y, 150, 20, angle);
  if (!body) return null;
  world.addBody(body);
  sound.click();
  return body;
}

const input = new InputController(canvas, {
  world,
  sound,
  spawn: spawnPart,
  remove: (b) => { world.removeBody(b); sound.click(); },
  link: (a, b, x, y) => { if (linkHinge(a, b, x, y)) sound.click(); },
  wind: () => {
    world.blowWind(windDir, WIND_STRENGTH, WIND_SECONDS);
    windDir *= -1;
    sound.whoosh();
  },
  quake: () => { world.shake(QUAKE_SECONDS); sound.thud(0.8); },
  gravityCycle: () => {
    gravityMode = (gravityMode + 1) % 3;
    world.gravity = [GRAVITY_NORMAL, GRAVITY_LOW, 0][gravityMode];
    const label = ['Normal', 'Rendah', 'Nol'][gravityMode];
    document.getElementById('btn-gravity').textContent = `🌍 Gravitasi: ${label}`;
  },
  reset: () => {
    for (const b of [...world.bodies]) if (!b.static) world.removeBody(b);
    challenge.reset();
    buildStarter();
    stepWorld(60);
  },
  clear: () => {
    for (const b of [...world.bodies]) if (!b.static && b.playerBuilt) world.removeBody(b);
  },
  pauseToggle: () => {
    paused = !paused;
    document.getElementById('btn-pause').textContent = paused ? '▶ Lanjut' : '⏸ Jeda';
  },
});

function render() {
  ctx.save();
  if (world.quakeTime > 0) {
    ctx.translate((rand() - 0.5) * 7, (rand() - 0.5) * 5);
  }
  drawSky(ctx, simTime, clouds);
  drawGround(ctx);
  drawChallengeLine(ctx, challenge.standing, challenge.holdTime);
  for (const b of world.bodies) drawBody(ctx, b);
  drawDust(ctx, dust);
  drawWind(ctx, world.windTime, world.windDir, simTime);
  drawGhost(ctx, input.ghost());
  drawHeightRuler(ctx, challenge.bestHeightM);
  if (paused) {
    ctx.fillStyle = 'rgba(10, 16, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA — tekan Spasi untuk lanjut', VIEW_W / 2, VIEW_H / 2);
  }
  ctx.restore();
}

function updateHud() {
  const parts = world.bodies.filter((b) => !b.static).length;
  document.getElementById('stat-parts').textContent = String(parts);
  document.getElementById('stat-height').textContent = `${challenge.bestHeightM.toFixed(1)} m`;
  document.getElementById('stat-score').textContent = String(challenge.score);
  document.getElementById('challenge-status').textContent = challenge.standing
    ? '★ Menara berdiri! +500'
    : challenge.holdTime > 0
      ? `Menahan… ${challenge.holdTime.toFixed(1)} / 5 dtk`
      : 'Bangun menara sampai garis merah, tahan 5 detik';
}

function handleEvents() {
  for (const e of world.drainEvents()) {
    if (e.type === 'thud') {
      if (e.strength > 0.35) spawnDust(e.x, e.y, 4);
      sound.thud(e.strength);
    }
  }
  if (challenge.celebrated) {
    challenge.celebrated = false;
    sound.chime();
    spawnDust(430, TARGET_Y, 26);
  }
}

function updateDust(dt) {
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i];
    d.life -= dt * 1.1;
    d.y -= 14 * dt;
    d.r += 6 * dt;
    if (d.life <= 0) dust.splice(i, 1);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (paused) { render(); return; }
  const dt = TIME_STEP;
  input.applyGrab();
  world.step(dt);
  simTime += dt;
  spinWheels();
  challenge.update(world, dt);
  handleEvents();
  updateDust(dt);
  render();
  if (now - (frame.lastHud || 0) > 200) {
    frame.lastHud = now;
    updateHud();
  }
}

function runShotScene() {
  if (shot === 'start') {
    buildStarter();
    stepWorld(120);
  } else if (shot === 'built') {
    buildBuiltScene();
    stepWorld(200);
  } else if (shot === 'collapse') {
    buildBuiltScene();
    stepWorld(150);
    world.shake(QUAKE_SECONDS);
    stepWorld(110);
    spawnDust(430, GROUND_Y - 40, 26);
    spawnDust(560, GROUND_Y - 40, 14);
  } else if (shot === 'flight') {
    buildFlightScene();
    stepWorld(35);
  } else {
    buildStarter();
    stepWorld(60);
  }
  challenge.update(world, 0);
  render();
  updateHud();
  window.__shotReady = true;
}

function runSelfTest() {
  const result = { errors: window.__errors.slice(), bodies: 0, stepped: false, hud: false };
  try {
    spawnPart('box', 500, 400, 0);
    spawnPart('ball', 640, 300, 0);
    spawnPart('wheel', 760, 300, 0);
    world.blowWind(1, WIND_STRENGTH, 1);
    world.shake(0.5);
    stepWorld(150);
    challenge.update(world, 0);
    updateHud();
    result.bodies = world.bodies.length;
    result.stepped = world.time > 2;
    result.hud = document.getElementById('stat-parts').textContent !== '';
    render();
  } catch (err) {
    result.errors.push(String(err && err.message || err));
  }
  const el = document.getElementById('selftest');
  if (el) el.textContent = JSON.stringify(result);
  document.title = `SELFTEST:${JSON.stringify(result)}`;
  window.__selftest = result;
}

// Debug hook: read-only state for play-tests, same pattern as other entries.
window.__gravitaria = { world, challenge, input, spawn: spawnPart, version: 1 };

if (shot) {
  runShotScene();
} else {
  buildStarter();
  stepWorld(60);
  updateHud();
  requestAnimationFrame(frame);
}

if (params.get('selftest') === '1') runSelfTest();
