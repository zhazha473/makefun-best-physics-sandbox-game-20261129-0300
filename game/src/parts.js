// The buildable part catalogue of SCRAPYARD SKYLINE.
// One job: turn a mouse drag (or a staged-scene call) into engine points
// and constraints for each of the 7 parts, with joint snapping so beams
// bolt onto each other, plus erasing.
import { SNAP, GROUND_Y } from './config.js';
import { addPoint, addConstraint, nearestPoint, removePoint } from './physics.js';

function snapOrNew(engine, x, y) {
  const near = nearestPoint(engine, x, y, SNAP);
  if (near) return near;
  return addPoint(engine, x, y);
}

// Place one part. (x1,y1) is where the drag started, (x2,y2) where it ended.
// Returns the points it created, or null when nothing was placed.
export function placePart(engine, id, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  switch (id) {
    case 'girder': {
      if (len < 18) return null;
      const a = snapOrNew(engine, x1, y1);
      const b = snapOrNew(engine, x2, y2);
      const c = addConstraint(engine, a, b, 'beam', 0.28);
      return c ? [a, b] : null;
    }
    case 'plank': {
      if (len < 18) return null;
      const a = snapOrNew(engine, x1, y1);
      const b = snapOrNew(engine, x2, y2);
      const c = addConstraint(engine, a, b, 'beam', 0.16);
      if (c) { c.plank = true; }
      return c ? [a, b] : null;
    }
    case 'wheel': {
      const p = addPoint(engine, x1, y1, { radius: 19, mass: 1.4, kind: 'wheel', group: 'cart' });
      return p ? [p] : null;
    }
    case 'rope': {
      if (len < 18) return null;
      const a = snapOrNew(engine, x1, y1);
      const b = snapOrNew(engine, x2, y2);
      // A rope is a chain of short links so it can sag and swing.
      const links = Math.max(2, Math.min(8, Math.round(len / 34)));
      let prev = a; const made = [a];
      for (let i = 1; i < links; i++) {
        const t = i / links;
        const mid = addPoint(engine, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { mass: 0.25, kind: 'rope' });
        addConstraint(engine, prev, mid, 'rope', 0.5);
        prev = mid; made.push(mid);
      }
      addConstraint(engine, prev, b, 'rope', 0.5);
      made.push(b);
      return made;
    }
    case 'balloon': {
      const p = addPoint(engine, x1, y1, { radius: 24, mass: 0.5, kind: 'balloon', lift: 2200, group: 'flyer' });
      // Tie the balloon to whatever joint is underneath it, if any.
      const anchor = nearestPoint(engine, x1, y1 + 44, SNAP + 14);
      if (anchor && anchor !== p) addConstraint(engine, p, anchor, 'rope', 0.4);
      return p ? [p] : null;
    }
    case 'thruster': {
      if (len < 10) return null;
      const dx = (x2 - x1) / len, dy = (y2 - y1) / len;
      const p = addPoint(engine, x1, y1, {
        radius: 11, mass: 1.1, kind: 'thruster',
        thrust: 2600, thrustX: dx, thrustY: dy, group: 'flyer',
      });
      const anchor = nearestPoint(engine, x1 - dx * 26, y1 - dy * 26, SNAP + 10);
      if (anchor && anchor !== p) addConstraint(engine, p, anchor, 'beam', 0.3);
      return p ? [p] : null;
    }
    case 'weight': {
      const p = addPoint(engine, x1, y1, { radius: 21, mass: 6, kind: 'weight' });
      return p ? [p] : null;
    }
    default:
      return null;
  }
}

// Erase the nearest joint / circle / constraint around (x, y).
export function eraseAt(engine, x, y) {
  const p = nearestPoint(engine, x, y, 34);
  if (p) { removePoint(engine, p); return true; }
  let best = null, bestD = 30;
  for (const c of engine.constraints) {
    if (c.dead) continue;
    const mx = (c.a.x + c.b.x) / 2, my = (c.a.y + c.b.y) / 2;
    const d = Math.hypot(mx - x, my - y);
    if (d < bestD) { bestD = d; best = c; }
  }
  if (best) { best.dead = true; return true; }
  return false;
}

// The yard's permanent furniture: ground anchors the player bolts onto.
// Returns the anchor points along the ground line (excluding the gap).
export function groundAnchors(engine) {
  const anchors = [];
  for (let x = 40; x <= 1240; x += 60) {
    if (x > 740 && x < 1000) continue; // nothing to bolt onto over the gap.
    const p = addPoint(engine, x, GROUND_Y, { pinned: true, kind: 'anchor' });
    anchors.push(p);
  }
  return anchors;
}
