// SCRAPYARD SKYLINE — tuning numbers, palette and part catalogue.
// One job: every number the rest of the game reads, in one place.
export const VIEW = { width: 1280, height: 800 };
export const GROUND_Y = 668;
export const PX_PER_M = 30; // 30 pixels = 1 metre, for the trial meters.
export const GAP = { left: 780, right: 960, depth: 132 }; // the 6-metre gap to bridge.
export const TOWER_ZONE = { left: 60, right: 420 };
export const CART_START_X = 560;
export const GRAVITY = 1500; // px / s^2, chunky arcade weight.
export const STEP = 1 / 60;
export const SUBSTEPS = 3;
export const SNAP = 26; // px: snap a new joint onto a nearby existing joint.
export const MAX_POINTS = 900;
export const MAX_CONSTRAINTS = 1400;

export const PALETTE = {
  skyTop: '#2b3a55', skyMid: '#e8803a', skyLow: '#f7b267',
  sun: '#ffd98a', haze: '#f2a65a',
  ground: '#5d4632', groundTop: '#8a6a48', pit: '#241a12',
  containerTeal: '#2e7f86', containerRust: '#b4552a', containerOchre: '#c98a2e',
  girder: '#c96a2e', girderDark: '#8f3f16', girderHot: '#ff5a2a',
  plank: '#b98a4e', plankDark: '#7d5a2c',
  rope: '#d8c08a', wheel: '#2b2f36', wheelHub: '#d8d3c3',
  balloon: '#e8483f', balloonAlt: '#2e9db0', weight: '#3a3f47',
  thruster: '#4a4f58', flame: '#ffb03a', flameCore: '#fff3c4',
  ball: '#22242a', chain: '#6b7280',
  ink: '#1d1712', paper: '#f6ead2', hudBg: 'rgba(24,16,10,0.78)',
  meterGood: '#7fd069', meterWarn: '#ffb03a', meterBad: '#ff5a2a',
};

// The seven buildable parts. `verb` is what the part does in one word;
// `cost` is only flavour — everything in this yard is free salvage.
export const PARTS = [
  { id: 'girder', name: 'GIRDER', key: '1', verb: 'rigid beam', colour: '#c96a2e', hint: 'Drag to lay a steel beam. Triangles stand.' },
  { id: 'plank', name: 'PLANK', key: '2', verb: 'light beam', colour: '#b98a4e', hint: 'Drag to lay a wooden plank. Light, weaker.' },
  { id: 'wheel', name: 'WHEEL', key: '3', verb: 'rolls', colour: '#2b2f36', hint: 'Click to drop a wheel. It rolls — bolt a cart on it.' },
  { id: 'rope', name: 'ROPE', key: '4', verb: 'pulls only', colour: '#d8c08a', hint: 'Drag to string a rope. Holds pull, never push.' },
  { id: 'balloon', name: 'BALLOON', key: '5', verb: 'lifts', colour: '#e8483f', hint: 'Click to tie on a balloon. Rope + balloon = lift.' },
  { id: 'thruster', name: 'THRUSTER', key: '6', verb: 'pushes', colour: '#4a4f58', hint: 'Drag in the push direction. A rocket on a stick.' },
  { id: 'weight', name: 'WEIGHT', key: '7', verb: 'heavy ball', colour: '#3a3f47', hint: 'Click to drop a heavy scrap ball. Anchor or wreck.' },
];

export const TRIALS = [
  { id: 'skyline', name: 'SKYLINE', unit: 'm', desc: 'Tallest tower above the yard' },
  { id: 'span', name: 'SPAN', unit: 's', desc: 'Bridge the 6 m gap, hold 3 s' },
  { id: 'launch', name: 'LAUNCH', unit: 'm', desc: 'Cart distance from the start line' },
];

export const TOOLBAR_H = 92; // bottom strip height in px.
export const PLAY_H = VIEW.height - TOOLBAR_H; // mouse build area ends here.
