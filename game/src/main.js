// Game loop + UI wiring for SCRAPYARD SKYLINE.
// One job: run the frame loop, drive the staged ?shot= scenes, and turn
// world events into sound through the sound bank.
import { VIEW, STEP } from './config.js';
import { createWorld, stepWorld, say } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { createSoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const sound = createSoundBank();

// --- boot -----------------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;
let worldRef = createWorld(seed);
const world = worldRef;
const playSound = (kind) => sound.play(kind);

function resize() {
  // clientWidth/Height exclude any scrollbar, so the canvas can never be
  // sized wider than the viewport it is drawn in. Scale is the min of the
  // two axes, so the 1280x800 world is always letterboxed to fit exactly
  // inside the window instead of overflowing it.
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const scale = Math.min(vw / VIEW.width, vh / VIEW.height);
  canvas.width = VIEW.width; canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

const drag = attachInput(canvas, world, {
  onFirstGesture: () => sound.unlock(),
  onSound: (kind) => playSound(kind),
  toggleMute: () => { world.muted = sound.toggleMute(); say(world, world.muted ? 'Sound off' : 'Sound on'); },
});

// --- staged screenshot mode: one deterministic frame, then freeze --------
if (shotName) {
  const staged = stageShot(shotName, world);
  document.title = `SCRAPYARD SKYLINE — shot ${shotName}`;
  status.textContent = `Screenshot scene ${shotName}: tower ${world.skylineBest.toFixed(1)} m, bridge hold ${world.spanHold.toFixed(1)} s, cart ${world.launchBest.toFixed(1)} m.`;
  render(ctx, world, drag);
  // No loop: the frame is frozen exactly as staged.
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      stepWorld(world, STEP);
      acc -= STEP;
    }
    // Drain world events into sound.
    for (const ev of world.events.splice(0)) playSound(ev.kind);
    render(ctx, world, drag);
    status.textContent = `Tower ${world.skylineBest.toFixed(1)} metres, bridge held ${world.spanHold.toFixed(1)} seconds, cart ${world.launchBest.toFixed(1)} metres. ${world.playing ? 'Running' : 'Paused'}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Debug handle for play-testing from the console.
window.__scrapyard = { world, stepWorld, STEP };
