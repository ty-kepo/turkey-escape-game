// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the obstacle ahead, duck under a thrown knife, slow down for a
// falling one, hide in hay when the farmer is close), so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { FIELD, METRE, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 26;
const KITCHEN_LIMIT_SECONDS = 240;
const END_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 60;

/** How far ahead, in pixels, the autopilot jumps an obstacle. */
const JUMP_RANGE = 120;
const OVEN_JUMP_RANGE = 110;
/** How far ahead, in pixels, the autopilot flaps to clear a wide obstacle. */
const FLAP_RANGE = 200;

/** Steer one step: jump the obstacle ahead, duck a thrown knife, slow for a falling
 *  knife, hide in hay when the farmer is close. Returns {direction, ducking, jump}. */
function autopilot(world) {
  const s = world.state;
  const tk = s.turkey;
  const tx = tk.state.x;
  let direction = 0;
  let ducking = false;
  let jump = false;

  // Thrown knife at head height, closing in: duck under it and do not jump into it.
  let knifeIncoming = false;
  for (const k of s.knives) {
    if (k.kind === 'thrown' && k.x > tx && k.x < tx + 360 && k.y > FIELD.groundY - 150) {
      ducking = true;
      knifeIncoming = true;
    }
  }
  // Falling knife about to land where we will be: slow down or speed past.
  // The prediction uses the turkey's real speed for the direction we will take.
  for (const k of s.knives) {
    if (k.kind !== 'fall' || k.stuck > 0) continue;
    const timeToLand = Math.max(0, (FIELD.groundY - k.y) / Math.max(1, k.vy));
    const turkeyAtLand = tx + tk.speed(direction) * timeToLand;
    if (Math.abs(k.x - turkeyAtLand) < 80) {
      if (k.x > tx + 40) direction = -1;
      else direction = 1;
    }
  }
  // Nearest jumpable obstacle ahead.
  let nearest = null;
  for (const ob of s.obstacles) {
    if (ob.kind === 'mud' || ob.passed || ob.hit) continue;
    if (ob.x >= tx - 10 && ob.x < tx + 340) {
      if (!nearest || ob.x < nearest.x) nearest = ob;
    }
  }
  if (nearest && !knifeIncoming) {
    const dist = nearest.x - tx;
    const range = nearest.kind === 'oven' ? OVEN_JUMP_RANGE : JUMP_RANGE;
    const onGround = tk.state.onGround;
    // A flap is only worth it near the top of the jump, where it adds height;
    // flapping straight after take-off would cut the jump short.
    const flapNow = !onGround && tk.state.flapsLeft > 0 && tk.state.vy > -150 && dist < FLAP_RANGE;
    if (nearest.kind === 'oven') {
      // A burning oven is never jumped: the flames hurt. Wait it out, and only jump
      // while the fire stays off for the whole jump (the timer says how long it lasts).
      if (s.fireOn || s.ovenTimer < 0.9) direction = -1;
      else if (onGround && dist < range) jump = true;
      else if (flapNow) jump = true;
    } else if ((onGround && dist < range) || flapNow) {
      jump = true;
    }
  }
  // Farmer very close and a haystack ahead: run to it and duck inside to hide.
  if (s.farmer.gap() < 8) {
    for (const hay of s.haystacks) {
      if (hay.x > tx && hay.x < tx + 280) {
        direction = 1;
        if (tx + TURKEY.width > hay.x && tx < hay.x + hay.w) ducking = true;
        break;
      }
    }
  }
  // Farmer close and no hay: run fast to pull away.
  if (s.farmer.gap() < 10 && direction === 0) direction = 1;
  return { direction, ducking, jump };
}

function runSteps(world, seconds, horizon) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const steer = autopilot(world);
    const events = world.step(STEP, steer.direction, steer.ducking, steer.jump);
    if (events & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runSteps(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    // Play until the kitchen stage, then a few more seconds so ovens and knives show.
    for (let i = 0; i < KITCHEN_LIMIT_SECONDS / STEP; i += 1) {
      const steer = autopilot(world);
      const events = world.step(STEP, steer.direction, steer.ducking, steer.jump);
      if (events & EVENT_OVER) break;
      if (world.state.stage === 2 && world.state.stageTime > 4) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: play the whole escape; a good run ends free, a hurried one ends caught.
  runSteps(world, END_LIMIT_SECONDS);
  if (world.state.escaped) return { screen: SCREEN_ESCAPED, best: world.state.score };
  if (world.state.caught) return { screen: SCREEN_CAUGHT, best: world.state.score };
  return { screen: world.state.stage >= 2 ? SCREEN_ESCAPED : SCREEN_PLAY, best: world.state.score };
}

export { METRE, SAMPLE };
