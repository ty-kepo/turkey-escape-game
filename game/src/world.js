// The world: the turkey, the farmer, the three stages, and everything that spawns
// in them — obstacles, corn, feathers, falling and thrown knives, the oven. One
// fixed step advances it all and reports what happened as event flags, so the loop
// and the screenshot autopilot share the same rules.
import {
  CORN,
  FARMER,
  FEATHER,
  FIELD,
  KNIFE,
  LIVES,
  METRE,
  SCORE,
  SPAWN,
  STAGES,
  TURKEY,
} from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';

export const EVENT_STUMBLE = 1;
export const EVENT_HURT = 2;
export const EVENT_CORN = 4;
export const EVENT_FEATHER = 8;
export const EVENT_STAGE = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_CAUGHT = 64;
export const EVENT_HIDE = 128;
export const EVENT_OVER = EVENT_ESCAPED | EVENT_CAUGHT;

const STAGE_ENDS = (() => {
  let total = 0;
  return STAGES.map((stage) => {
    total += stage.length;
    return total;
  });
})();
export const TOTAL_DISTANCE = STAGE_ENDS[STAGE_ENDS.length - 1];

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer();
  const state = {
    turkey,
    farmer,
    stage: 0,
    stageTime: 0,
    score: 0,
    corn: 0,
    lives: LIVES,
    time: 0,
    escaped: false,
    caught: false,
    obstacles: [],
    knives: [],
    corns: [],
    feathers: [],
    haystacks: [],
    ovenFire: 0,
    fireOn: false,
    ovenTimer: 1.6,
    timers: { obstacle: 0.8, corn: 0.5, feather: 9, knife: 2.5, throw: 8 },
    throwWindup: 0,
    banner: '',
    bannerTime: 0,
  };

  function stageAt(distance) {
    for (let i = 0; i < STAGE_ENDS.length; i += 1) {
      if (distance < STAGE_ENDS[i]) return i;
    }
    return STAGES.length - 1;
  }

  function spawnAhead() {
    return turkey.state.x + FIELD.width + 120;
  }

  function spawnObstacle() {
    const stage = state.stage;
    const x = spawnAhead();
    const roll = random();
    let kind;
    if (stage === 0) kind = roll < 0.34 ? 'hay' : roll < 0.62 ? 'fence' : roll < 0.82 ? 'mud' : 'crate';
    else if (stage === 1) kind = roll < 0.26 ? 'hay' : roll < 0.48 ? 'fence' : roll < 0.66 ? 'pumpkin' : roll < 0.84 ? 'mud' : 'crate';
    else kind = roll < 0.3 ? 'oven' : roll < 0.52 ? 'fence' : roll < 0.72 ? 'pumpkin' : roll < 0.88 ? 'hay' : 'crate';
    const base = { kind, x, passed: false, hit: false };
    if (kind === 'hay') return { ...base, y: FIELD.groundY - 62, w: 92, h: 62 };
    if (kind === 'fence') return { ...base, y: FIELD.groundY - 84, w: 26, h: 84 };
    if (kind === 'crate') return { ...base, y: FIELD.groundY - 70, w: 64, h: 70 };
    if (kind === 'mud') return { ...base, y: FIELD.groundY - 12, w: 130, h: 12 };
    if (kind === 'pumpkin') return { ...base, y: FIELD.groundY - 46, w: 52, h: 46, vx: -70 };
    return { ...base, y: FIELD.groundY - 104, w: 100, h: 104, fire: 0 };
  }

  function spawnCornArc() {
    const x = spawnAhead();
    const low = random() < 0.5;
    const n = 3 + Math.floor(random() * 3);
    for (let i = 0; i < n; i += 1) {
      const y = low
        ? FIELD.groundY - 46 - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 70
        : FIELD.groundY - 150 - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 40;
      state.corns.push({ x: x + i * 46, y, taken: false, spin: random() * 6 });
    }
  }

  function spawnFeather() {
    state.feathers.push({
      x: spawnAhead(),
      y: FIELD.groundY - 150 - random() * 80,
      taken: false,
      spin: 0,
    });
  }

  function spawnKnife() {
    const x = turkey.state.x + 260 + random() * 500;
    state.knives.push({
      kind: 'fall',
      x,
      y: -80,
      vy: KNIFE.fallSpeed + state.stage * KNIFE.fallSpeedPerStage,
      w: KNIFE.width,
      h: KNIFE.height,
      stuck: 0,
      spin: 0,
    });
  }

  function spawnHaystack() {
    state.haystacks.push({ x: spawnAhead(), w: 170, h: 96 });
  }

  function hurtTurkey() {
    if (turkey.isInvulnerable() || state.caught || state.escaped) return 0;
    state.lives -= 1;
    turkey.hurt();
    farmer.closeIn(FARMER.hitClose);
    if (state.lives <= 0) {
      state.caught = true;
      return EVENT_HURT | EVENT_CAUGHT;
    }
    return EVENT_HURT;
  }

  function reset() {
    turkey.reset();
    farmer.reset();
    state.stage = 0;
    state.stageTime = 0;
    state.score = 0;
    state.corn = 0;
    state.lives = LIVES;
    state.time = 0;
    state.escaped = false;
    state.caught = false;
    state.obstacles = [];
    state.knives = [];
    state.corns = [];
    state.feathers = [];
    state.haystacks = [];
    state.ovenFire = 0;
    state.fireOn = false;
    state.ovenTimer = 1.6;
    state.lastDistance = 0;
    state.jumpSound = null;
    state.timers = { obstacle: 0.8, corn: 0.5, feather: 9, knife: 2.5, throw: 8 };
    state.throwWindup = 0;
    state.banner = STAGES[0].name;
    state.bannerTime = 2.4;
    // A few opening props so the first screen is never empty.
    state.haystacks.push({ x: 700, w: 170, h: 96 });
    spawnCornArc();
  }

  function step(dt, direction, ducking, jumpRequested) {
    if (state.escaped || state.caught) return 0;
    let events = 0;
    state.time += dt;
    state.stageTime += dt;
    if (state.bannerTime > 0) state.bannerTime -= dt;

    // Jump / flap: the result is kept for the caller so it can play the sound.
    state.jumpSound = null;
    if (jumpRequested) {
      state.jumpSound = turkey.jump();
    }

    // Hiding: ducking inside a haystack.
    const box = turkey.box();
    let hiding = false;
    for (const hay of state.haystacks) {
      const hayBox = { x: hay.x, y: FIELD.groundY - hay.h, w: hay.w, h: hay.h };
      if (ducking && overlaps(box, hayBox)) {
        hiding = true;
        break;
      }
    }
    if (hiding && !turkey.state.hiding) events |= EVENT_HIDE;
    turkey.setHiding(hiding);

    // Mud slows the turkey.
    let inMud = false;
    for (const ob of state.obstacles) {
      if (ob.kind === 'mud' && overlaps(box, { x: ob.x, y: ob.y, w: ob.w, h: ob.h })) inMud = true;
    }
    turkey.setInMud(inMud);

    // Move the turkey (not while hiding) and the farmer.
    // The farmer chases at the turkey's real speed, so slowing down lets him close in.
    const turkeySpeed = hiding ? 0 : turkey.speed(direction);
    if (!hiding) turkey.step(direction, ducking, dt);
    farmer.step(turkeySpeed, hiding, dt);

    // Farmer caught the turkey.
    if (farmer.caught() && !turkey.isInvulnerable()) {
      state.lives -= 1;
      turkey.hurt();
      farmer.fallBack(18);
      if (state.lives <= 0) {
        state.caught = true;
        events |= EVENT_HURT | EVENT_CAUGHT;
      } else {
        events |= EVENT_HURT;
      }
    }

    // Score from distance.
    state.score += (turkey.distance() - (state.lastDistance || 0)) * SCORE.perMetre;
    state.lastDistance = turkey.distance();

    // Stage progression.
    const stage = stageAt(turkey.distance());
    if (stage !== state.stage) {
      state.stage = stage;
      state.stageTime = 0;
      state.score += SCORE.stageBonus;
      state.banner = STAGES[stage].name;
      state.bannerTime = 2.4;
      events |= EVENT_STAGE;
    }

    // Escape: reached the end of the last stage.
    if (turkey.distance() >= TOTAL_DISTANCE) {
      state.escaped = true;
      state.score += SCORE.escapeBonus;
      return events | EVENT_ESCAPED;
    }

    // --- Spawning (ahead of the turkey, by distance). ---
    const t = state.timers;
    t.obstacle -= dt;
    if (t.obstacle <= 0) {
      state.obstacles.push(spawnObstacle());
      t.obstacle = SPAWN.obstacleInterval[state.stage] + random() * SPAWN.obstacleJitter;
      if (random() < 0.3) spawnHaystack();
    }
    t.corn -= dt;
    if (t.corn <= 0) {
      spawnCornArc();
      t.corn = SPAWN.cornInterval + random() * SPAWN.cornJitter;
    }
    t.feather -= dt;
    if (t.feather <= 0) {
      spawnFeather();
      t.feather = SPAWN.featherInterval;
    }
    if (state.stage >= 1) {
      t.knife -= dt;
      if (t.knife <= 0) {
        spawnKnife();
        t.knife = SPAWN.knifeInterval[state.stage] + random() * SPAWN.knifeJitter;
      }
    }
    // Stage 3: the farmer hurls a knife at the turkey.
    if (state.stage === 2) {
      if (state.throwWindup > 0) {
        state.throwWindup -= dt;
        if (state.throwWindup <= 0) {
          const fx = farmer.screenX(TURKEY.screenX) + turkey.state.x - TURKEY.screenX;
          state.knives.push({
            kind: 'thrown',
            x: fx + 70,
            y: FIELD.groundY - 150,
            vx: 520,
            vy: -60,
            w: KNIFE.width,
            h: KNIFE.height,
            stuck: 0,
            spin: 0,
          });
          t.throw = SPAWN.throwInterval;
        }
      } else {
        t.throw -= dt;
        if (t.throw <= 0) state.throwWindup = 0.5;
      }
    }

    // --- Oven fire cycles (stage 3 ovens): fire bursts for 0.8 s, then rests 1.6 s. ---
    state.ovenTimer -= dt;
    if (state.ovenTimer <= 0) {
      state.fireOn = !state.fireOn;
      state.ovenTimer = state.fireOn ? 0.8 : 1.6;
    }

    // --- Move and collide. ---
    const tbox = turkey.box();
    // Pumpkins roll toward the turkey.
    for (const ob of state.obstacles) {
      if (ob.kind === 'pumpkin') ob.x += ob.vx * dt;
    }
    // Obstacles: stumble on contact (except mud, which only slows).
    for (const ob of state.obstacles) {
      if (ob.hit || ob.passed) continue;
      const obBox = { x: ob.x, y: ob.y, w: ob.w, h: ob.h };
      if (ob.kind === 'mud') continue;
      if (overlaps(tbox, obBox)) {
        ob.hit = true;
        turkey.stumble();
        farmer.closeIn(FARMER.stumbleClose);
        events |= EVENT_STUMBLE;
      } else if (ob.x + ob.w < turkey.state.x) {
        ob.passed = true;
      }
    }
    // Oven fire: touching the flames while above the oven hurts.
    if (state.fireOn) {
      for (const ob of state.obstacles) {
        if (ob.kind !== 'oven' || ob.hit) continue;
        const flame = { x: ob.x + 10, y: ob.y - 60, w: ob.w - 20, h: 60 };
        if (overlaps(tbox, flame)) {
          ob.hit = true;
          events |= hurtTurkey();
        }
      }
    }
    // Knives.
    for (const k of state.knives) {
      if (k.kind === 'fall') {
        if (k.stuck > 0) {
          k.stuck -= dt;
          continue;
        }
        k.y += k.vy * dt;
        k.spin += dt * 9;
        if (k.y + k.h >= FIELD.groundY) {
          k.y = FIELD.groundY - k.h;
          k.stuck = 1.2;
        }
      } else {
        k.x += k.vx * dt;
        k.vy += 900 * dt;
        k.y += k.vy * dt;
        k.spin += dt * 12;
        if (k.y + k.h >= FIELD.groundY) {
          k.y = FIELD.groundY - k.h;
          k.stuck = 1.0;
          k.kind = 'fall';
        }
      }
      if (k.stuck <= 0 && overlaps(tbox, { x: k.x, y: k.y, w: k.w, h: k.h })) {
        k.stuck = 1.2;
        events |= hurtTurkey();
      }
    }
    // Corn and feathers.
    for (const c of state.corns) {
      if (!c.taken && overlaps(tbox, { x: c.x - 13, y: c.y - 13, w: 26, h: 26 })) {
        c.taken = true;
        state.corn += 1;
        state.score += CORN.points;
        events |= EVENT_CORN;
      }
    }
    for (const f of state.feathers) {
      if (!f.taken && overlaps(tbox, { x: f.x - 15, y: f.y - 15, w: 30, h: 30 })) {
        f.taken = true;
        state.score += FEATHER.points;
        farmer.fallBack(FARMER.featherOpen);
        events |= EVENT_FEATHER;
      }
    }

    // --- Cleanup behind the camera. ---
    const behind = turkey.state.x - 300;
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > behind);
    state.knives = state.knives.filter((k) => k.x + k.w > behind && k.stuck > -1);
    state.corns = state.corns.filter((c) => !c.taken && c.x > behind);
    state.feathers = state.feathers.filter((f) => !f.taken && f.x > behind);
    state.haystacks = state.haystacks.filter((h) => h.x + h.w > behind);

    return events;
  }

  reset();
  return { state, step, reset, stageAt };
}
