// The verlet physics engine of SCRAPYARD SKYLINE, written from scratch.
// One job: integrate points, solve distance constraints, collide circles
// with the ground/walls/each other, and break joints that are over-stressed.
// No vendored engine: every line here is the game's own.
//
// A point is a verlet particle: { x, y, px, py, mass, invMass, radius,
// pinned, kind, lift, thrustX, thrustY, thrust, group }.
//   radius 0 = a joint (girder end, rope end). radius > 0 = a circle
//   (wheel, weight-ball, balloon, wrecking ball) that collides.
// A constraint is { a, b, rest, type, breakAt, strain, dead } where
//   type 'beam' pushes and pulls (girder/plank), 'rope' only pulls and
//   goes slack, 'spring' pulls weakly with give.
import { GRAVITY, GROUND_Y, GAP, VIEW, MAX_POINTS, MAX_CONSTRAINTS } from './config.js';

export function createEngine() {
  return {
    points: [], constraints: [], wind: 0, windTarget: 0,
    breaks: [], // {x, y, t} — fresh breaks, for sound + particles.
    collisions: [], // {x, y, hard} — fresh hard hits, for sound.
  };
}

export function addPoint(engine, x, y, opts = {}) {
  if (engine.points.length >= MAX_POINTS) return null;
  const p = {
    x, y, px: x, py: y,
    mass: opts.mass ?? 1,
    invMass: opts.pinned ? 0 : 1 / (opts.mass ?? 1),
    radius: opts.radius ?? 0,
    pinned: !!opts.pinned,
    kind: opts.kind ?? 'joint',
    lift: opts.lift ?? 0, // upward accel px/s^2 (balloons)
    thrust: opts.thrust ?? 0, // force px/s^2 while playing
    thrustX: opts.thrustX ?? 0, thrustY: opts.thrustY ?? 0,
    group: opts.group ?? '',
    dead: false,
  };
  engine.points.push(p);
  return p;
}

export function addConstraint(engine, a, b, type = 'beam', breakAt = 0.35) {
  if (!a || !b || a === b) return null;
  if (engine.constraints.length >= MAX_CONSTRAINTS) return null;
  const rest = Math.hypot(b.x - a.x, b.y - a.y);
  if (rest < 4) return null;
  const c = { a, b, rest, type, breakAt, strain: 0, dead: false };
  engine.constraints.push(c);
  return c;
}

export function removePoint(engine, p) {
  p.dead = true;
  for (const c of engine.constraints) if (c.a === p || c.b === p) c.dead = true;
}

function collideGround(p) {
  // Joints (radius 0) still rest on the deck with a small effective radius,
  // or a bridge's free ends would fall straight through the ground.
  const r = p.radius > 0 ? p.radius : 5;
  const floor = GROUND_Y;
  const inGap = p.x > GAP.left && p.x < GAP.right;
  const floorY = inGap ? floor + GAP.depth : floor;
  if (p.y + r > floorY) {
    const hit = Math.abs(p.y - p.py);
    p.y = floorY - r;
    p.px = p.x + (p.x - p.px) * 0.4; // ground friction on the bounce.
    if (hit > 7 && p.radius > 0) return { x: p.x, y: floorY, hard: hit > 14 };
    return null;
  }
  return null;
}

function collideWalls(p) {
  if (p.x - p.radius < 0) { p.x = p.radius; }
  if (p.x + p.radius > VIEW.width) { p.x = VIEW.width - p.radius; }
  if (p.y - p.radius < 0) { p.y = p.radius; }
}

// One fixed step of the whole simulation.
export function stepEngine(engine, dt, playing, time) {
  engine.breaks.length = 0;
  engine.collisions.length = 0;
  const pts = engine.points;
  const g = GRAVITY * dt * dt;
  // Wind eases toward its target so gusts swell and die instead of snapping.
  engine.wind += (engine.windTarget - engine.wind) * Math.min(1, dt * 2.2);
  const windAcc = engine.wind * dt * dt;

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.dead || p.pinned) continue;
    const vx = (p.x - p.px) * 0.985; // air drag, keeps chaos fair.
    const vy = (p.y - p.py) * 0.985;
    p.px = p.x; p.py = p.y;
    p.x += vx + windAcc * (p.radius > 0 ? 1.6 : 0.7);
    p.y += vy + g * p.mass * 0.55;
    if (p.lift > 0) p.y -= p.lift * dt * dt;
    if (playing && p.thrust > 0) {
      p.x += p.thrustX * p.thrust * dt * dt;
      p.y += p.thrustY * p.thrust * dt * dt;
    }
  }

  // Constraint relaxation, several passes so towers hold their shape.
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < engine.constraints.length; i++) {
      const c = engine.constraints[i];
      if (c.dead) continue;
      const a = c.a, b = c.b;
      let dx = b.x - a.x, dy = b.y - a.y;
      let dist = Math.hypot(dx, dy);
      if (dist === 0) continue;
      const strain = (dist - c.rest) / c.rest;
      c.strain = strain;
      if (c.type === 'rope' && strain <= 0) continue; // slack rope does nothing.
      if (Math.abs(strain) > c.breakAt) {
        c.dead = true;
        engine.breaks.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t: time });
        continue;
      }
      const diff = (dist - c.rest) / dist;
      const w = a.invMass + b.invMass;
      if (w === 0) continue;
      const k = c.type === 'spring' ? 0.35 : 0.5;
      const offX = dx * diff * k, offY = dy * diff * k;
      a.x += offX * (a.invMass / w); a.y += offY * (a.invMass / w);
      b.x -= offX * (b.invMass / w); b.y -= offY * (b.invMass / w);
    }
  }

  // Circle-vs-circle collisions (wheels, balls, balloons bump each other —
  // and a heavy ball smashes into beam joints, which count as small
  // 5 px circles here, so the wrecking ball can actually wreck a tower).
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    if (a.dead) continue;
    for (let j = i + 1; j < pts.length; j++) {
      const b = pts[j];
      if (b.dead) continue;
      if (a.radius <= 0 && b.radius <= 0) continue; // joints never push joints.
      const ra = a.radius > 0 ? a.radius : 5;
      const rb = b.radius > 0 ? b.radius : 5;
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = ra + rb;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / d * 0.5;
      const w = a.invMass + b.invMass;
      if (w === 0) continue;
      a.x -= dx * push * (a.invMass / w) * 2; a.y -= dy * push * (a.invMass / w) * 2;
      b.x += dx * push * (b.invMass / w) * 2; b.y += dy * push * (b.invMass / w) * 2;
    }
  }

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.dead || p.pinned) continue;
    collideWalls(p);
    const hit = collideGround(p);
    if (hit) engine.collisions.push(hit);
  }

  // Sweep the dead out so structures genuinely fall apart.
  if (engine.points.some((p) => p.dead)) engine.points = engine.points.filter((p) => !p.dead);
  if (engine.constraints.some((c) => c.dead)) engine.constraints = engine.constraints.filter((c) => !c.dead);
}

// Nearest live point within `radius` px of (x, y), or null.
export function nearestPoint(engine, x, y, radius = 30) {
  let best = null, bestD = radius;
  for (const p of engine.points) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
