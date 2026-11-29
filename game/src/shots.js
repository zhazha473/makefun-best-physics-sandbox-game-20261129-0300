// Staged screenshot scenes for SCRAPYARD SKYLINE (?shot=cover|bridge|flight|tower).
// One job: build a deterministic world from the real placement rules, step
// the real physics a fixed number of steps, and freeze — so every shot is
// a real render of the game's own code, reproducible from its seed.
import { STEP, GROUND_Y } from './config.js';
import { placePart } from './parts.js';
import { stepWorld, swingBall, gustWind } from './world.js';

function beam(world, x1, y1, x2, y2) {
  placePart(world.engine, 'girder', x1, y1, x2, y2);
}
function plank(world, x1, y1, x2, y2) {
  placePart(world.engine, 'plank', x1, y1, x2, y2);
}

// A braced tower of `levels` storeys in the tower zone. Triangles stand:
// each storey is a rectangle with both diagonals.
function buildTower(world, levels, baseX, topX, baseY) {
  const w0 = topX - baseX;
  let prevLeft = baseX, prevRight = topX, prevY = baseY;
  for (let i = 0; i < levels; i++) {
    const y = baseY - 84 * (i + 1);
    const inset = i * 10;
    const left = baseX + inset, right = topX - inset;
    beam(world, prevLeft, prevY, left, y);
    beam(world, prevRight, prevY, right, y);
    beam(world, left, y, right, y);
    beam(world, prevLeft, prevY, right, y);
    beam(world, prevRight, prevY, left, y);
    prevLeft = left; prevRight = right; prevY = y;
  }
  return prevY; // top height.
}

function stepN(world, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) stepWorld(world, STEP);
}

export function stageShot(name, world) {
  if (name === 'bridge') {
    // A raised, gently arched truss bridge across the 6 m gap, feet
    // bolted to the pinned ground anchors at 700 and 1000, with an arched
    // lower chord so the span reads as a bridge instead of a flat line
    // hugging the ground — and the two-wheel cart staged ON the deck at
    // mid-span, so the shot reads "cart crossing the bridge" at a glance.
    // (The old deck sat at y=663, 5 px above the ground, and the cart
    // never got past the left lip.) Deck joints every 40 px so the
    // wheels sit on joints, not on thin air between them.
    beam(world, 700, 668, 720, 612);
    beam(world, 720, 612, 760, 602);
    beam(world, 760, 602, 800, 594);
    beam(world, 800, 594, 840, 590);
    beam(world, 840, 590, 880, 590);
    beam(world, 880, 590, 920, 594);
    beam(world, 920, 594, 960, 602);
    beam(world, 960, 602, 1000, 612);
    beam(world, 1000, 612, 1000, 668);
    // Arched lower chord + diagonals: the truss belly under the deck.
    beam(world, 760, 602, 790, 650);
    beam(world, 800, 594, 790, 650);
    beam(world, 790, 650, 870, 658);
    beam(world, 840, 590, 870, 658);
    beam(world, 880, 590, 870, 658);
    beam(world, 870, 658, 950, 650);
    beam(world, 920, 594, 950, 650);
    beam(world, 960, 602, 950, 650);
    // Stay-diagonals: every deck joint gets a direct load path to a
    // pinned ground anchor, so the truss cannot sag through a long beam
    // chain and snap (the first version of this shot collapsed in 0.3 s).
    beam(world, 760, 602, 700, 668);
    beam(world, 800, 594, 700, 668);
    beam(world, 840, 590, 700, 668);
    beam(world, 880, 590, 1000, 668);
    beam(world, 920, 594, 1000, 668);
    beam(world, 960, 602, 1000, 668);
    // Cart on the deck at mid-span: wheels 70 px apart over the deck
    // joints (deck y 590, wheel radius 19 -> centres 571), plank across
    // the wheels, weight centred on top, thruster ahead of the cart
    // pointing right. (The first version put the thruster 14 px above a
    // wheel — inside the wheels' 19 px radius — and the overlap
    // catapulted it into the sky.)
    placePart(world.engine, 'wheel', 825, 571, 825, 571);
    placePart(world.engine, 'wheel', 895, 571, 895, 571);
    plank(world, 825, 557, 895, 557);
    placePart(world.engine, 'weight', 860, 536, 860, 536);
    placePart(world.engine, 'thruster', 925, 557, 955, 557);
    // Short settle only: long enough for the cart to sit on the deck,
    // short enough that the thruster cannot roll it off mid-span.
    stepN(world, 0.7);
    return { screen: 'play' };
  }
  if (name === 'flight') {
    // A light flying machine: a plank triangle, three balloons for lift,
    // a thruster pushing it right — caught mid-flight over the yard.
    // (No wheels: they are dead weight in the air.)
    // Staged high and central over the gap, with a short step: the old
    // staging started low at x 560-640 and 2.2 s of thrust carried it
    // down-right to the containers, small and half-hidden. Now it is
    // caught clearly airborne, mid-frame, flame showing.
    plank(world, 700, 360, 780, 360);
    plank(world, 700, 360, 740, 310);
    plank(world, 780, 360, 740, 310);
    placePart(world.engine, 'balloon', 710, 280, 710, 280);
    placePart(world.engine, 'balloon', 740, 268, 740, 268);
    placePart(world.engine, 'balloon', 770, 280, 770, 280);
    placePart(world.engine, 'thruster', 740, 360, 770, 360);
    stepN(world, 1.2);
    return { screen: 'play' };
  }
  if (name === 'tower') {
    buildTower(world, 6, 130, 350, GROUND_Y);
    // A flag of planks on top so the height reads at a glance.
    // (No free balloon: an untethered balloon rises to the ceiling in
    // ~1 s and is sliced by the top edge of the frame.)
    plank(world, 240, GROUND_Y - 504, 300, GROUND_Y - 520);
    stepN(world, 1.6);
    return { screen: 'play' };
  }
  // cover (default): a tall tower mid-collapse under the wrecking ball.
  buildTower(world, 5, 130, 350, GROUND_Y);
  plank(world, 350, GROUND_Y - 84, 430, GROUND_Y - 120);
  placePart(world.engine, 'weight', 420, GROUND_Y - 160, 420, GROUND_Y - 160);
  // (No free balloon: an untethered balloon rises to the ceiling and is
  // sliced by the top edge of the frame, over the SKYLINE meter.)
  stepN(world, 1.2);
  swingBall(world);
  stepN(world, 1.9);
  return { screen: 'play' };
}
