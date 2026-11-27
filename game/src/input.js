// Keyboard and pointer input. Held keys give a steering direction and a duck state;
// one-shot presses (start, restart, jump, pause, mute) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and never
// counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
// Space is both jump and confirm: on the title and end screens it starts the game,
// in play it jumps. Enter and R confirm only.
const CONFIRM = new Set(['Space', 'Enter', 'KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let down = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (DOWN.has(event.code)) down = true;
    else {
      // One-shot presses, checked separately: a key can be both (Space jumps and confirms).
      let handled = false;
      if (JUMP.has(event.code) && !event.repeat) { actions |= ACTION_JUMP; handled = true; }
      if (CONFIRM.has(event.code) && !event.repeat) { actions |= ACTION_CONFIRM; handled = true; }
      if (PAUSE.has(event.code) && !event.repeat) { actions |= ACTION_PAUSE; handled = true; }
      if (MUTE.has(event.code) && !event.repeat) { actions |= ACTION_MUTE; handled = true; }
      if (!handled) return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    down = false;
  });
  // A click is a confirm (start / restart), never a jump: jumping is the Space key.
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** True while the duck key is held. */
    ducking() {
      return down;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
