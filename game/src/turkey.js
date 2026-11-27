// The turkey: its run, jump and flap, duck and hide, stumble and brief invincibility.
// The turkey always runs forward; the player steers speed, jumps, flaps once in the
// air, and ducks — ducking inside a haystack hides it from the farmer.
import { FIELD, METRE, STEP, TURKEY } from './config.js';

export function createTurkey() {
  // World x in pixels; distance in metres is x / METRE.
  const state = {
    x: 0,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    onGround: true,
    flapsLeft: 1,
    ducking: false,
    hiding: false,
    stumble: 0,
    invulnerable: 0,
    inMud: false,
    runPhase: 0,
    facing: 1,
  };

  function speed(direction) {
    if (state.stumble > 0) return TURKEY.slowSpeed;
    if (state.inMud) return TURKEY.mudSpeed;
    if (direction > 0) return TURKEY.fastSpeed;
    if (direction < 0) return TURKEY.slowSpeed;
    return TURKEY.runSpeed;
  }

  return {
    state,
    /** The turkey's horizontal speed (px/s) for a steering direction. */
    speed(direction) {
      return speed(direction);
    },
    /** The turkey's distance in metres. */
    distance() {
      return state.x / METRE;
    },
    height() {
      return state.ducking ? TURKEY.duckHeight : TURKEY.height;
    },
    /** AABB of the turkey in world coordinates, for collision checks.
     *  Uses the turkey's real y, so jumping over an obstacle clears it. */
    box() {
      const h = this.height();
      return { x: state.x, y: state.y, w: TURKEY.width, h };
    },
    /** Screen x of the turkey (the camera keeps it here). */
    screenX() {
      return TURKEY.screenX;
    },
    reset() {
      state.x = 0;
      state.y = FIELD.groundY - TURKEY.height;
      state.vy = 0;
      state.onGround = true;
      state.flapsLeft = 1;
      state.ducking = false;
      state.hiding = false;
      state.stumble = 0;
      state.invulnerable = 0;
      state.inMud = false;
      state.runPhase = 0;
    },
    jump() {
      if (state.onGround) {
        state.vy = -TURKEY.jumpSpeed;
        state.onGround = false;
        return 'jump';
      }
      if (state.flapsLeft > 0) {
        state.flapsLeft -= 1;
        state.vy = -TURKEY.flapSpeed;
        return 'flap';
      }
      return null;
    },
    /** True while the turkey is flashing after a hit. */
    isInvulnerable() {
      return state.invulnerable > 0;
    },
    stumble() {
      state.stumble = TURKEY.stumbleTime;
    },
    hurt() {
      state.invulnerable = TURKEY.invulnerable;
    },
    setHiding(hiding) {
      state.hiding = hiding;
    },
    setInMud(inMud) {
      state.inMud = inMud;
    },
    step(direction, ducking, dt) {
      state.ducking = ducking && state.onGround;
      state.x += speed(direction) * dt;
      state.runPhase += (speed(direction) / TURKEY.runSpeed) * dt * 11;
      // Gravity and landing.
      state.vy += TURKEY.gravity * dt;
      state.y += state.vy * dt;
      const floor = FIELD.groundY - this.height();
      if (state.y >= floor) {
        state.y = floor;
        state.vy = 0;
        if (!state.onGround) state.flapsLeft = 1;
        state.onGround = true;
      } else {
        state.onGround = false;
      }
      if (state.stumble > 0) state.stumble -= dt;
      if (state.invulnerable > 0) state.invulnerable -= dt;
    },
  };
}

export { STEP };
