// Gobble Getaway — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Distances are in metres:
// 1 metre is 8 world pixels, and the turkey's world x is its distance travelled.

export const FIELD = { width: 1280, height: 720, groundY: 612 };
export const METRE = 8;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const TURKEY = {
  width: 58,
  height: 66,
  duckHeight: 36,
  runSpeed: 265,
  fastSpeed: 335,
  slowSpeed: 150,
  mudSpeed: 150,
  jumpSpeed: 880,
  flapSpeed: 640,
  gravity: 2100,
  screenX: 330,
  stumbleTime: 0.55,
  invulnerable: 2.0,
  hideTime: 2.2,
};

export const FARMER = {
  width: 64,
  height: 96,
  /** Gap in metres when the farmer first appears behind the turkey. */
  startGap: 24,
  /** Gap in metres the turkey is allowed to open before the farmer gives up the chase for a while. */
  safeGap: 42,
  /** Gap in metres at which the farmer is close enough to lunge. */
  lungeGap: 7,
  /** Speed relative to the turkey's run speed: he is a little slower, so a clean run pulls away. */
  speedOffset: -18,
  /** Extra closing speed while he lunges. */
  lungeSpeed: 170,
  lungeTime: 0.7,
  lungeCooldown: 6,
  /** How many metres the gap closes when the turkey stumbles or is hit. */
  stumbleClose: 6,
  hitClose: 8,
  /** How many metres the gap opens when the turkey grabs a golden feather. */
  featherOpen: 12,
  /** How long he searches (walks, looks around) after the turkey hides in hay. */
  searchTime: 2.4,
  /** How many metres he falls back when he gives up searching (the turkey slips away). */
  searchFallBack: 18,
};

export const LIVES = 3;

/** The three stages of the escape, in order, with their lengths in metres. */
export const STAGES = [
  { name: 'THE FARMYARD', sub: 'Dawn — slip past the fence', length: 620, sky: 'farmyard' },
  { name: 'THE BARN', sub: 'Midday — mind the pumpkins', length: 700, sky: 'barn' },
  { name: 'THE KITCHEN', sub: 'Dusk — past the oven, out the door', length: 780, sky: 'kitchen' },
];

export const SPAWN = {
  /** Seconds between obstacle spawns, by stage. Kept long enough that a jump
   *  (about 220 px) always lands clear of the next obstacle. */
  obstacleInterval: [1.5, 1.35, 1.25],
  obstacleJitter: 0.45,
  cornInterval: 2.2,
  cornJitter: 0.5,
  featherInterval: 16,
  knifeInterval: [0, 1.9, 1.35],
  knifeJitter: 0.6,
  /** Seconds between the farmer's thrown knives (stage 3 only). */
  throwInterval: 11,
};

export const KNIFE = {
  width: 14,
  height: 64,
  fallSpeed: 520,
  fallSpeedPerStage: 90,
  points: 0,
};

export const CORN = { size: 26, points: 10 };
export const FEATHER = { size: 30, points: 50 };

/** Points per metre run, and the bonus for finishing a stage. */
export const SCORE = { perMetre: 1, stageBonus: 150, escapeBonus: 500 };

/** Autumn palette: warm sky, straw, pumpkin orange, barn red, kitchen cream. */
export const PALETTE = {
  skyFarm: ['#f7b267', '#f4845f', '#e3646e'],
  skyBarn: ['#f4a259', '#e76f51', '#b5654a'],
  skyKitchen: ['#e9c46a', '#d98e4a', '#8d4b3a'],
  hillFar: '#7d6b4f',
  hillNear: '#5d7a45',
  ground: '#8a5a2b',
  dirt: '#a9713a',
  grass: '#6f9e4a',
  barnWood: '#a44a3f',
  barnRoof: '#7c352d',
  kitchenWall: '#e8d8b0',
  kitchenFloor: '#c9a06a',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e'],
  head: '#d9c7a7',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3d5a80',
  farmerHat: '#e8c468',
  farmerSkin: '#e8b48a',
  knife: '#d7dce3',
  knifeHandle: '#5b3a29',
  corn: '#f2c94c',
  cornHusk: '#5d8a3c',
  featherGold: '#f4d35e',
  hay: '#e3b505',
  pumpkin: '#e76f1a',
  oven: '#2b2b2b',
  fire: ['#ffd23f', '#ff7b00', '#e63b2e'],
  panel: 'rgba(20, 14, 10, 0.82)',
  panelEdge: '#f4d35e',
  text: '#fff8e7',
  muted: '#e8c98a',
  danger: '#e63b2e',
  good: '#7dc383',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-getaway.best';
