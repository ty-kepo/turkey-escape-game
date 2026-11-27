// The farmer: he chases the turkey, lunges when he gets close, and searches when the
// turkey hides. His gap (metres behind the turkey) is the game's tension: the turkey
// pulls away by running clean, and every stumble or hit lets him close in.
import { FARMER, METRE, TURKEY } from './config.js';

export const FARMER_SEARCHING = 'searching';
export const FARMER_CHASING = 'chasing';
export const FARMER_LUNGING = 'lunging';

export function createFarmer() {
  const state = {
    gap: FARMER.startGap,
    mode: FARMER_CHASING,
    modeTime: 0,
    lungeCooldown: 3,
    searchTime: 0,
    runPhase: 0,
    lungeWindup: 0,
  };

  return {
    state,
    /** Gap in metres behind the turkey. */
    gap() {
      return state.gap;
    },
    mode() {
      return state.mode;
    },
    /** Screen x of the farmer, from the turkey's screen x and the gap. */
    screenX(turkeyScreenX) {
      return turkeyScreenX - state.gap * METRE - FARMER.width;
    },
    reset() {
      state.gap = FARMER.startGap;
      state.mode = FARMER_CHASING;
      state.modeTime = 0;
      state.lungeCooldown = 3;
      state.searchTime = 0;
      state.runPhase = 0;
      state.lungeWindup = 0;
    },
    /** The turkey stumbled or was hit: the farmer closes in. */
    closeIn(metres) {
      state.gap = Math.max(0, state.gap - metres);
    },
    /** The turkey grabbed a golden feather: the farmer falls back. */
    fallBack(metres) {
      state.gap = Math.min(FARMER.safeGap, state.gap + metres);
    },
    /** The turkey hid in hay: the farmer stops to search. */
    startSearch() {
      if (state.mode !== FARMER_SEARCHING) {
        state.mode = FARMER_SEARCHING;
        state.searchTime = FARMER.searchTime;
        state.modeTime = 0;
      }
    },
    /** True while the farmer is about to lunge (wind-up shown as "!"). */
    windingUp() {
      return state.mode === FARMER_LUNGING && state.lungeWindup > 0;
    },
    /** Has the farmer caught the turkey this step? */
    caught() {
      return state.gap <= 0;
    },
    step(turkeySpeed, turkeyHiding, dt) {
      state.modeTime += dt;
      state.runPhase += dt * 11;
      if (state.lungeCooldown > 0) state.lungeCooldown -= dt;

      if (state.mode === FARMER_SEARCHING) {
        // He walks and looks around; the gap barely moves.
        state.searchTime -= dt;
        if (state.searchTime <= 0) {
          // He gives up: he falls back, and the turkey slips away.
          this.fallBack(FARMER.searchFallBack);
          state.mode = FARMER_CHASING;
          state.modeTime = 0;
        }
        return;
      }

      if (turkeyHiding) {
        this.startSearch();
        return;
      }

      // Chase: he runs a little slower than the turkey, so a clean run pulls away.
      const farmerSpeed = turkeySpeed + FARMER.speedOffset;
      let closing = (turkeySpeed - farmerSpeed) / METRE; // metres per second the gap opens
      if (state.mode === FARMER_LUNGING) {
        closing -= FARMER.lungeSpeed / METRE;
        if (state.lungeWindup > 0) {
          state.lungeWindup -= dt;
        } else if (state.modeTime > FARMER.lungeTime) {
          state.mode = FARMER_CHASING;
          state.modeTime = 0;
          state.lungeCooldown = FARMER.lungeCooldown;
        }
      } else if (state.gap <= FARMER.lungeGap && state.lungeCooldown <= 0) {
        // Close enough to lunge: a short wind-up, then a burst.
        state.mode = FARMER_LUNGING;
        state.modeTime = 0;
        state.lungeWindup = 0.35;
      }
      // The gap opens while the turkey outruns him, and closes while he lunges.
      state.gap = Math.min(FARMER.safeGap, Math.max(0, state.gap + closing * dt));
    },
  };
}

export { TURKEY };
