// Langit Fajar — Rescue Run: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, seaY: 560, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The seaplane: screen position is fixed, the world scrolls past it. */
export const PLANE = {
  x: 380,
  y: 300,
  minSpeed: 42,
  maxSpeed: 118,
  cruiseSpeed: 78,
  climbRate: 95,
  sinkRate: 120,
  stallSpeed: 48,
  overspeed: 112,
  fuelDrain: 0.55,
  fuelPerRing: 16,
  maxDamage: 100,
};

export const MISSIONS = [
  {
    id: 'rings',
    name: 'Cincin Fajar',
    brief: 'Terbang melewati 8 cincin emas sebelum bahan bakar habis. Setiap cincin menambah bahan bakar.',
    rings: 8,
    length: 5200,
    target: 8,
  },
  {
    id: 'rescue',
    name: 'Titipan Harapan',
    brief: 'Jatuhkan 3 peti bantuan tepat di atas perahu nelayan. Terbang rendah dan pelan di atas penanda.',
    crates: 3,
    length: 5600,
    target: 3,
  },
  {
    id: 'landing',
    name: 'Pendaratan Badai',
    brief: 'Badai datang. Mendaratlah di landasan Bandara Fajar: pelan, datar, dan tepat di garis.',
    length: 6000,
    target: 1,
  },
];

export const RING = { radius: 46, points: 100, fuel: 16 };
export const CLOUD = { damage: 18, minW: 90, maxW: 170 };
export const BIRD = { damage: 12, speed: 26 };
export const CRATE = { points: 250, fallSpeed: 190 };

export const PALETTE = {
  skyTop: '#1b2a52',
  skyMid: '#7a5a8c',
  skyLow: '#ff9e5e',
  horizon: '#ffd9a0',
  sun: '#fff3c4',
  sunCore: '#fffbe8',
  seaDeep: '#123a5c',
  sea: '#1d6a8a',
  seaGlitter: '#ffd9a0',
  islandFar: '#4a3a6e',
  islandMid: '#2e4a3a',
  islandNear: '#1d3327',
  palm: '#2f7a4d',
  volcano: '#3a2a4e',
  smoke: '#cfc4d8',
  sand: '#e8d29a',
  runway: '#2b2f38',
  runwayLine: '#f5f0dc',
  planeBody: '#f4ead8',
  planeStripe: '#d94f30',
  planeWing: '#c94a2e',
  planeGlass: '#bfe8ff',
  ring: '#ffc93c',
  ringGlow: '#ffdf7e',
  cloud: '#f7e8f0',
  cloudShade: '#c9a8c4',
  hudPanel: 'rgba(10, 16, 28, 0.72)',
  hudEdge: '#ffb347',
  hudText: '#ffe9c4',
  hudGreen: '#7dffb0',
  hudAmber: '#ffc93c',
  hudRed: '#ff5a4e',
  text: '#fff6e8',
  muted: '#c9b8a8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'langit-fajar.best';
