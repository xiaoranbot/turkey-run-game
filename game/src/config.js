// Gobble Dash tuning: every number that shapes how the escape feels.
// One place for speeds, distances, lives and stage flavour, so balancing
// never means hunting through gameplay code.

export const GAME_TITLE = 'GOBBLE DASH';
export const GAME_SUBTITLE = "A Turkey's Thanksgiving Escape";
export const TURKEY_NAME = 'Giblet';
export const FARMER_NAME = 'Farmer Gus';

// The whole escape, in metres. Stage gates sit at 500 and 1000.
export const ESCAPE_DISTANCE = 1500;
export const STAGE_GATES = [0, 500, 1000];

export const STAGES = [
  {
    id: 'farmyard',
    name: 'The Farmyard',
    banner: 'STAGE 1 — THE FARMYARD',
    hint: 'Jump the fences, slide under the washing line!',
    skyTop: '#f7b733',
    skyMid: '#fc4a1a',
    skyBot: '#7a2e0e',
    sunColor: '#ffe9a8',
    ground: '#8a5a2b',
    groundTop: '#a9713a',
    grass: '#c98a2e',
    accent: '#e07840',
    obstacles: ['fence', 'haybale', 'pumpkin', 'washingline'],
    collectible: 'corn',
    musicRoot: 220.0,
    musicTempo: 132,
  },
  {
    id: 'cornfield',
    name: 'The Cornfield',
    banner: 'STAGE 2 — THE CORNFIELD',
    hint: 'Dodge the scarecrow, mind the rolling pumpkins!',
    skyTop: '#e88f2a',
    skyMid: '#b8451f',
    skyBot: '#4a1e10',
    sunColor: '#ffd27a',
    ground: '#6e4420',
    groundTop: '#8a5a2b',
    grass: '#b57a24',
    accent: '#d9a441',
    obstacles: ['scarecrow', 'pumpkin', 'cornstalk', 'haybale'],
    collectible: 'corn',
    musicRoot: 196.0,
    musicTempo: 144,
  },
  {
    id: 'kitchen',
    name: 'The Kitchen',
    banner: 'STAGE 3 — THE KITCHEN',
    hint: 'The oven is hot, the knife is sharp — run, Giblet, run!',
    skyTop: '#5a2a1a',
    skyMid: '#8a3a1e',
    skyBot: '#2a140c',
    sunColor: '#ffb347',
    ground: '#4a2c1c',
    groundTop: '#6b4530',
    grass: '#9c6b3f',
    accent: '#e05545',
    obstacles: ['oven', 'knife', 'pot', 'rollingpin'],
    collectible: 'corn',
    musicRoot: 174.61,
    musicTempo: 156,
  },
];

export const TUNING = {
  // Player physics
  gravity: 2600,
  jumpVelocity: 950,
  doubleJumpVelocity: 820,
  slideTime: 0.55,
  runBobHz: 11,
  // Speeds in px/s at the turkey's scale; world scrolls in metres.
  baseSpeed: 300,
  maxSpeed: 560,
  speedPerMetre: 0.09,
  speedNudge: 60,
  // The farmer, in metres behind the turkey.
  farmerStartBehind: 120,
  farmerCatchDistance: 0,
  farmerGainOnStumble: 26,
  farmerGainPerSecond: 1.2,
  farmerPushbackPerCorn: 2,
  farmerLungeRange: 18,
  farmerStumbleTime: 1.4,
  // Health and scoring
  maxLives: 3,
  invincibleTime: 1.6,
  cornScore: 10,
  goldenCornScore: 50,
  nearMissScore: 15,
  stageBonus: 250,
  escapeBonus: 1000,
  // Spawning
  firstObstacleAt: 90,
  minGapPx: 300,
  maxGapPx: 620,
  collectibleChance: 0.55,
  goldenCornChance: 0.12,
  hideDuration: 2.2,
};

// How far (px) the turkey sits from the left edge, as a share of width.
export const TURKEY_X_SHARE = 0.26;
// Pixels per metre of scrolling, for the distance readout.
export const PX_PER_METRE = 9;

// HUD copy shown on the title and end screens.
export const STORY_LINES = [
  'Thanksgiving morning. Farmer Gus sharpens his carving knife,',
  'the oven roars, and the dinner table waits for one guest:',
  'YOU. Run, Giblet — from the farmyard, through the',
  'cornfield, past the kitchen — to the forest gate, 1500 m away.',
];

export const CONTROLS_LINES = [
  'SPACE / UP / CLICK — jump (twice for a double jump)',
  'DOWN — slide under low danger, or hide in a haystack',
  'LEFT / RIGHT — ease off / push the pace',
  'P — pause      M — mute',
];
