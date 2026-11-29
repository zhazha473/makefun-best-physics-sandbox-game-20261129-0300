// World state for SCRAPYARD SKYLINE: trials, the wrecking ball crane,
// wind gusts, dust/debris particles, and the procedural sound hooks.
// One job: everything that is true about the yard beyond the raw engine.
import {
  GROUND_Y, GAP, PX_PER_M, CART_START_X, STEP, SUBSTEPS, TOWER_ZONE,
} from './config.js';
import { createEngine, stepEngine, addPoint, addConstraint } from './physics.js';
import { groundAnchors } from './parts.js';
import { makeRng } from './random.js';

export function createWorld(seed = 1) {
  const world = {
    seed,
    rng: makeRng(seed),
    engine: createEngine(),
    time: 0,
    playing: true,
    selected: 'girder',
    eraser: false,
    muted: false,
    // Trial meters (live) and bests (this session).
    skyline: 0, skylineBest: 0,
    spanHold: 0, spanDone: false, spanBest: 0,
    launch: 0, launchBest: 0,
    // Wrecking-ball crane: pivot high on the right, ball on a rope.
    crane: { pivotX: 470, pivotY: 64, ball: null, rope: null, swinging: false },
    windGust: 0, // seconds of gust left.
    particles: [], // {x,y,vx,vy,life,maxLife,size,colour,kind}
    flashes: [], // {x,y,life} impact rings.
    broken: 0, // beams snapped so far — the demolition count.
    message: '',
    messageT: 0,
    events: [], // {kind:'break'|'hit'|'trial', x, y, hard} drained by main.js for sound.
  };
  groundAnchors(world.engine);
  buildCrane(world);
  seedDust(world);
  return world;
}

function buildCrane(world) {
  const { engine, crane } = world;
  const pivot = addPoint(engine, crane.pivotX, crane.pivotY, { pinned: true, kind: 'anchor' });
  const ball = addPoint(engine, crane.pivotX, crane.pivotY + 240, {
    radius: 32, mass: 14, kind: 'wreckball',
  });
  const rope = addConstraint(engine, pivot, ball, 'rope', 0.9);
  crane.pivot = pivot; crane.ball = ball; crane.rope = rope;
}

function seedDust(world) {
  for (let i = 0; i < 46; i++) {
    world.particles.push({
      x: world.rng.range(0, 1280), y: world.rng.range(420, 660),
      vx: world.rng.range(-6, 6), vy: world.rng.range(-3, 2),
      life: world.rng.range(2, 9), maxLife: 9, size: world.rng.range(1, 3),
      colour: '#e8b06a', kind: 'dust',
    });
  }
}

export function resetWorld(world) {
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.keys(world).forEach((k) => delete world[k]);
  Object.assign(world, fresh);
}

export function spawnDebris(world, x, y, n, colour) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y,
      vx: world.rng.range(-90, 90), vy: world.rng.range(-140, -20),
      life: world.rng.range(0.5, 1.4), maxLife: 1.4,
      size: world.rng.range(2, 5), colour: colour || '#c96a2e', kind: 'debris',
    });
  }
}

export function spawnFlame(world, x, y, dx, dy) {
  world.particles.push({
    x, y, vx: dx * 60 + world.rng.range(-14, 14), vy: dy * 60 + world.rng.range(-14, 14),
    life: 0.28, maxLife: 0.28, size: world.rng.range(4, 8), colour: '#ffb03a', kind: 'flame',
  });
}

export function say(world, text) {
  world.message = text; world.messageT = 3.2;
}

export function gustWind(world) {
  world.windGust = 2.6;
  world.engine.windTarget = world.rng.pick([-1, 1]) * world.rng.range(260, 420);
  say(world, 'WIND GUST — hold on to your tower!');
}

export function swingBall(world) {
  const ball = world.crane.ball;
  if (!ball) return;
  // Shove the ball sideways so the crane starts swinging hard — toward
  // the tower zone, so it can actually hit what the player built.
  ball.px += 95;
  world.crane.swinging = true;
  say(world, 'WRECKING BALL — swing!');
}

// --- trials ---------------------------------------------------------------

function measureSkyline(world) {
  // Only joints that are actually built into a beam and nearly at rest
  // count — a flung fragment or a balloon-tugged joint must not fake height.
  const beamed = new Set();
  for (const c of world.engine.constraints) {
    if (!c.dead && c.type === 'beam') { beamed.add(c.a); beamed.add(c.b); }
  }
  let top = GROUND_Y;
  for (const p of world.engine.points) {
    if (p.dead || p.pinned || p.kind === 'anchor' || p.kind === 'balloon') continue;
    if (!beamed.has(p)) continue;
    const speed = Math.hypot(p.x - p.px, p.y - p.py);
    if (speed > 4) continue;
    if (p.x < TOWER_ZONE.left || p.x > TOWER_ZONE.right) continue;
    if (p.y < top) top = p.y;
  }
  const metres = Math.max(0, (GROUND_Y - top) / PX_PER_M);
  world.skyline = metres;
  if (metres > world.skylineBest) {
    world.skylineBest = metres;
    if (metres > 4) world.events.push({ kind: 'trial', x: 240, y: top, hard: false });
  }
}

function measureSpan(world) {
  // A bridge counts when a chain of live constraints near deck height
  // connects the left lip to the right lip (a single beam rarely spans
  // the whole gap — a deck is several beams bolted together). Ground
  // anchors alone never count: the chain must run through built parts.
  // (Anchors are nodes in the chain — a deck bolted to them counts — but
  // anchors have no constraints between them, so they cannot connect
  // the two lips by themselves.)
  const nearDeck = (p) => !p.dead && p.y < GROUND_Y + 40;
  const adj = new Map();
  for (const c of world.engine.constraints) {
    if (c.dead) continue;
    if (!nearDeck(c.a) || !nearDeck(c.b)) continue;
    if (!adj.has(c.a)) adj.set(c.a, []);
    if (!adj.has(c.b)) adj.set(c.b, []);
    adj.get(c.a).push(c.b); adj.get(c.b).push(c.a);
  }
  const seen = new Set();
  const queue = [];
  for (const p of adj.keys()) if (p.x <= GAP.left + 8) { seen.add(p); queue.push(p); }
  let left = queue.length > 0, right = false;
  while (queue.length > 0) {
    const p = queue.pop();
    if (p.x >= GAP.right - 8) right = true;
    for (const n of adj.get(p) || []) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  }
  if (left && right) {
    world.spanHold += STEP;
    if (world.spanHold >= 3 && !world.spanDone) {
      world.spanDone = true;
      world.spanBest = 3;
      say(world, 'SPAN HELD 3 s — the bridge stands!');
      world.events.push({ kind: 'trial', x: 870, y: GROUND_Y - 40, hard: false });
    }
  } else {
    world.spanHold = Math.max(0, world.spanHold - STEP * 2);
  }
}

function measureLaunch(world) {
  let far = CART_START_X;
  for (const p of world.engine.points) {
    if (p.dead || p.kind !== 'wheel') continue;
    if (p.x > far) far = p.x;
  }
  const metres = Math.max(0, (far - CART_START_X) / PX_PER_M);
  world.launch = metres;
  if (metres > world.launchBest) world.launchBest = metres;
}

// One world step: engine substeps, trials, particles, wind decay.
export function stepWorld(world, dt) {
  world.time += dt;
  if (world.playing) {
    for (let s = 0; s < SUBSTEPS; s++) stepEngine(world.engine, dt / SUBSTEPS, true, world.time);
    for (const b of world.engine.breaks) {
      world.broken += 1;
      spawnDebris(world, b.x, b.y, 10, '#d8d3c3');
      world.events.push({ kind: 'break', x: b.x, y: b.y, hard: true });
    }
    for (const h of world.engine.collisions) {
      world.flashes.push({ x: h.x, y: h.y, life: 0.35 });
      if (h.hard) world.events.push({ kind: 'hit', x: h.x, y: h.y, hard: true });
    }
    // Thruster flames while the sim runs.
    for (const p of world.engine.points) {
      if (!p.dead && p.kind === 'thruster' && p.thrust > 0) {
        spawnFlame(world, p.x - p.thrustX * 14, p.y - p.thrustY * 14, -p.thrustX, -p.thrustY);
      }
    }
    measureSkyline(world);
    measureSpan(world);
    measureLaunch(world);
  }
  if (world.windGust > 0) {
    world.windGust -= dt;
    if (world.windGust <= 0) world.engine.windTarget = 0;
  }
  if (world.messageT > 0) world.messageT -= dt;
  // Particles drift and fade; dust respawns so the yard always breathes.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.kind === 'debris') pt.vy += 420 * dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
  if (world.particles.filter((p) => p.kind === 'dust').length < 30) {
    world.particles.push({
      x: world.rng.range(0, 1280), y: world.rng.range(420, 660),
      vx: world.rng.range(-6, 6), vy: world.rng.range(-3, 2),
      life: 6, maxLife: 9, size: world.rng.range(1, 3), colour: '#e8b06a', kind: 'dust',
    });
  }
  for (let i = world.flashes.length - 1; i >= 0; i--) {
    world.flashes[i].life -= dt;
    if (world.flashes[i].life <= 0) world.flashes.splice(i, 1);
  }
}
