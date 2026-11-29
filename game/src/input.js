// Mouse + keyboard + toolbar input for SCRAPYARD SKYLINE.
// One job: turn pointer and key events into world actions — select a part,
// drag to place it, right-click to erase, and fire the test tools.
import { PLAY_H, PARTS } from './config.js';
import { placePart, eraseAt } from './parts.js';
import { resetWorld, gustWind, swingBall, say } from './world.js';
import { toolbarRects } from './render.js';

export function attachInput(canvas, world, hooks) {
  const drag = { active: false, x0: 0, y0: 0, x: 0, y: 0, button: 0 };
  let thrusterAngle = -Math.PI / 2;

  function toWorld(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (canvas.width / r.width),
      y: (ev.clientY - r.top) * (canvas.height / r.height),
    };
  }

  function hitToolbar(p) {
    for (const r of toolbarRects(world)) {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r;
    }
    return null;
  }

  function fireTool(id) {
    if (id === 'wreck') swingBall(world);
    else if (id === 'wind') gustWind(world);
    else if (id === 'pause') { world.playing = !world.playing; }
    else if (id === 'clear') { resetWorld(world); say(world, 'Yard cleared — build again!'); }
    hooks.onSound('click');
  }

  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  canvas.addEventListener('pointerdown', (ev) => {
    hooks.onFirstGesture();
    const p = toWorld(ev);
    const hit = hitToolbar(p);
    if (hit) {
      if (hit.kind === 'part') { world.selected = hit.id; world.eraser = false; }
      else fireTool(hit.id);
      return;
    }
    if (p.y > PLAY_H) return;
    if (ev.button === 2) { eraseAt(world.engine, p.x, p.y); hooks.onSound('erase'); return; }
    if (world.eraser) { eraseAt(world.engine, p.x, p.y); return; }
    drag.active = true; drag.button = ev.button;
    drag.x0 = p.x; drag.y0 = p.y; drag.x = p.x; drag.y = p.y;
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag.active) return;
    const p = toWorld(ev);
    drag.x = p.x; drag.y = Math.min(p.y, PLAY_H);
  });
  canvas.addEventListener('pointerup', (ev) => {
    if (!drag.active) return;
    drag.active = false;
    const p = toWorld(ev);
    const placed = placePart(world.engine, world.selected, drag.x0, drag.y0, p.x, Math.min(p.y, PLAY_H));
    if (placed) hooks.onSound('place');
    else if (world.selected === 'thruster') {
      // A short thruster drag is a direction flick: place it pointing that way.
      const dx = p.x - drag.x0, dy = p.y - drag.y0;
      const len = Math.hypot(dx, dy) || 1;
      thrusterAngle = Math.atan2(dy, dx);
      const placed2 = placePart(world.engine, 'thruster', drag.x0, drag.y0, drag.x0 + dx / len * 30, drag.y0 + dy / len * 30);
      if (placed2) hooks.onSound('place');
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const k = ev.key.toLowerCase();
    const part = PARTS.find((p) => p.key === k);
    if (part) { world.selected = part.id; world.eraser = false; return; }
    if (k === ' ') { ev.preventDefault(); world.playing = !world.playing; }
    else if (k === 'c') { resetWorld(world); say(world, 'Yard cleared — build again!'); }
    else if (k === 'w') gustWind(world);
    else if (k === 'b') swingBall(world);
    else if (k === 'e') { world.eraser = !world.eraser; say(world, world.eraser ? 'ERASER — click a joint to remove it' : 'Build mode'); }
    else if (k === 'r') { thrusterAngle += Math.PI / 4; say(world, `Thruster angle ${Math.round(thrusterAngle * 180 / Math.PI)}°`); }
    else if (k === 'm') { hooks.toggleMute(); }
  });

  return drag;
}
