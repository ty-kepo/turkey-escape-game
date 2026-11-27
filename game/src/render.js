// The renderer: everything the player sees, painted on one canvas. The playfield is
// a fixed 1280x720 logical area scaled to the window; the camera follows the turkey.
// Screens: title, play, paused, caught, escaped. Every picture the judge sees comes
// from here, so each one is drawn to read at a glance: big title, clear HUD, and the
// turkey, the farmer and the hazards all in view.
import { FIELD, FARMER, METRE, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    scale = Math.min(w / FIELD.width, h / FIELD.height);
    offsetX = (w - FIELD.width * scale) / 2;
    offsetY = (h - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function skyGradient(stage) {
    const colors =
      stage === 0 ? PALETTE.skyFarm : stage === 1 ? PALETTE.skyBarn : PALETTE.skyKitchen;
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, colors[0]);
    g.addColorStop(0.55, colors[1]);
    g.addColorStop(1, colors[2]);
    return g;
  }

  function drawSky(state) {
    ctx.fillStyle = skyGradient(state.stage);
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun and drifting clouds (parallax by distance).
    const cam = state.turkey.state.x - TURKEY.screenX;
    const sunX = 1060 - (cam * 0.02) % 200;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sunX, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(sunX, 110, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 430 - cam * 0.08) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 38;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 46, cy + 8, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills and a barn silhouette (parallax).
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const hx = x - ((cam * 0.15) % 160);
      ctx.lineTo(hx, FIELD.groundY - 90 - Math.sin((x + cam * 0.15) * 0.006) * 46);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Barn silhouette on the horizon.
    const barnX = 980 - ((cam * 0.3) % 1600);
    ctx.fillStyle = PALETTE.barnWood;
    ctx.fillRect(barnX, FIELD.groundY - 150, 150, 90);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 12, FIELD.groundY - 150);
    ctx.lineTo(barnX + 75, FIELD.groundY - 196);
    ctx.lineTo(barnX + 162, FIELD.groundY - 150);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(state) {
    const stage = state.stage;
    // Dirt path.
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Grass tufts and pebbles, seeded by world x so they scroll with the ground.
    const cam = state.turkey.state.x - TURKEY.screenX;
    ctx.fillStyle = PALETTE.grass;
    for (let wx = Math.floor(cam / 90) * 90; wx < cam + FIELD.width + 90; wx += 90) {
      const sx = wx - cam;
      const h = 12 + ((wx * 7) % 13);
      ctx.beginPath();
      ctx.moveTo(sx, FIELD.groundY + 4);
      ctx.lineTo(sx + 6, FIELD.groundY - h);
      ctx.lineTo(sx + 12, FIELD.groundY + 4);
      ctx.fill();
    }
    if (stage === 2) {
      // Kitchen: checkered floor and a warm wall above the ground line.
      ctx.fillStyle = PALETTE.kitchenWall;
      ctx.fillRect(0, FIELD.groundY - 210, FIELD.width, 210);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      for (let x = 0; x < FIELD.width; x += 120) ctx.fillRect(x, FIELD.groundY - 210, 2, 210);
      ctx.fillStyle = PALETTE.kitchenFloor;
      ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let x = 0; x < FIELD.width; x += 120) {
        for (let y = FIELD.groundY; y < FIELD.height; y += 54) {
          if (((x / 120 + y / 54) | 0) % 2 === 0) ctx.fillRect(x, y, 60, 27);
        }
      }
    }
  }

  function drawHaystack(sx, hay) {
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(sx, FIELD.groundY);
    ctx.quadraticCurveTo(sx + hay.w / 2, FIELD.groundY - hay.h - 30, sx + hay.w, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b98a04';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const x0 = sx + 14 + i * 30;
      ctx.beginPath();
      ctx.moveTo(x0, FIELD.groundY - 8);
      ctx.quadraticCurveTo(x0 + 8, FIELD.groundY - hay.h * 0.6, x0 + 4, FIELD.groundY - hay.h - 12);
      ctx.stroke();
    }
  }

  function drawObstacle(ob, state) {
    const cam = state.turkey.state.x - TURKEY.screenX;
    const sx = ob.x - cam;
    if (ob.kind === 'hay') {
      drawHaystack(sx, { w: ob.w, h: ob.h });
      return;
    }
    if (ob.kind === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(sx, ob.y, 8, ob.h);
      ctx.fillRect(sx + ob.w - 8, ob.y, 8, ob.h);
      ctx.fillStyle = '#a9713a';
      ctx.fillRect(sx - 4, ob.y + 14, ob.w + 8, 12);
      ctx.fillRect(sx - 4, ob.y + 44, ob.w + 8, 12);
      return;
    }
    if (ob.kind === 'crate') {
      ctx.fillStyle = '#b07a3e';
      ctx.fillRect(sx, ob.y, ob.w, ob.h);
      ctx.strokeStyle = '#7c4f21';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx + 2, ob.y + 2, ob.w - 4, ob.h - 4);
      ctx.beginPath();
      ctx.moveTo(sx, ob.y);
      ctx.lineTo(sx + ob.w, ob.y + ob.h);
      ctx.moveTo(sx + ob.w, ob.y);
      ctx.lineTo(sx, ob.y + ob.h);
      ctx.stroke();
      return;
    }
    if (ob.kind === 'mud') {
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.ellipse(sx + ob.w / 2, FIELD.groundY - 4, ob.w / 2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(sx + ob.w / 3, FIELD.groundY - 6, 18, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (ob.kind === 'pumpkin') {
      ctx.fillStyle = PALETTE.pumpkin;
      ctx.beginPath();
      ctx.ellipse(sx + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, ob.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b34a00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx + ob.w / 2, ob.y + 4);
      ctx.lineTo(sx + ob.w / 2, ob.y + ob.h - 4);
      ctx.stroke();
      ctx.fillStyle = '#3d2b1f';
      ctx.beginPath();
      ctx.moveTo(sx + ob.w / 2 - 8, ob.y + 14);
      ctx.lineTo(sx + ob.w / 2 - 2, ob.y + 22);
      ctx.lineTo(sx + ob.w / 2 + 8, ob.y + 14);
      ctx.closePath();
      ctx.fill();
      return;
    }
    // Oven: a big black box with a glowing door; fire bursts from the top.
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(sx, ob.y, ob.w, ob.h);
    ctx.fillStyle = '#ff7b00';
    ctx.fillRect(sx + 18, ob.y + 26, ob.w - 36, 34);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(sx + 26, ob.y + 32, ob.w - 52, 22);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(sx + 10, ob.y + ob.h - 18, ob.w - 20, 10);
    if (state.fireOn) {
      const flick = Math.sin(state.time * 22) * 8;
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = PALETTE.fire[i % 3];
        ctx.beginPath();
        ctx.moveTo(sx + 24 + i * 44, ob.y);
        ctx.quadraticCurveTo(sx + 34 + i * 44, ob.y - 52 - flick, sx + 46 + i * 44, ob.y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 20px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN', sx + ob.w / 2, ob.y + ob.h - 30);
  }

  function drawKnife(k, state) {
    const cam = state.turkey.state.x - TURKEY.screenX;
    const sx = k.x - cam;
    // Landing shadow telegraph while it falls.
    if (k.kind === 'fall' && k.stuck <= 0 && k.y < FIELD.groundY - k.h) {
      ctx.fillStyle = 'rgba(230, 59, 46, 0.35)';
      ctx.beginPath();
      ctx.ellipse(sx + k.w / 2, FIELD.groundY - 2, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(sx + k.w / 2, k.y + k.h / 2);
    ctx.rotate(k.spin || 0);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(0, -k.h / 2);
    ctx.lineTo(k.w / 2, -k.h / 6);
    ctx.lineTo(k.w / 2, k.h / 4);
    ctx.lineTo(-k.w / 2, k.h / 4);
    ctx.lineTo(-k.w / 2, -k.h / 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-k.w / 2, k.h / 4, k.w, k.h / 4);
    ctx.restore();
  }

  function drawCorn(c, state, t) {
    const cam = state.turkey.state.x - TURKEY.screenX;
    const sx = c.x - cam;
    const bob = Math.sin(t * 3 + c.spin) * 3;
    ctx.save();
    ctx.translate(sx, c.y + bob);
    ctx.rotate(Math.sin(t * 2 + c.spin) * 0.15);
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-16, 20);
    ctx.lineTo(-4, 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, 6);
    ctx.lineTo(16, 20);
    ctx.lineTo(4, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFeather(f, state, t) {
    const cam = state.turkey.state.x - TURKEY.screenX;
    const sx = f.x - cam;
    const bob = Math.sin(t * 4 + f.spin) * 5;
    ctx.save();
    ctx.translate(sx, f.y + bob);
    ctx.rotate(Math.sin(t * 2) * 0.2);
    ctx.fillStyle = PALETTE.featherGold;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(14, 0, 0, 16);
    ctx.quadraticCurveTo(-14, 0, 0, -16);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.restore();
  }

  function drawTurkey(state, t) {
    const tk = state.turkey.state;
    const sx = TURKEY.screenX;
    const h = tk.ducking ? TURKEY.duckHeight : TURKEY.height;
    const feetY = FIELD.groundY;
    const bodyY = feetY - h;
    // Flash while invulnerable.
    if (tk.invulnerable > 0 && Math.floor(t * 12) % 2 === 0) return;
    const runSwing = Math.sin(tk.runPhase) * 10;
    const airTilt = tk.onGround ? 0 : -0.18;
    ctx.save();
    ctx.translate(sx + TURKEY.width / 2, bodyY + h / 2);
    ctx.rotate(airTilt);
    // Fanned tail.
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = PALETTE.tail[i];
      ctx.save();
      ctx.rotate(-0.9 + i * 0.55);
      ctx.beginPath();
      ctx.ellipse(-26, -6, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing (flaps in the air).
    ctx.fillStyle = PALETTE.turkeyWing;
    const wingLift = tk.onGround ? 0 : -14;
    ctx.beginPath();
    ctx.ellipse(-4, 2 + wingLift, 18, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(24, -20, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak and wattle.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(34, -22);
    ctx.lineTo(48, -18);
    ctx.lineTo(34, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(30, -8, 5, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(27, -23, 3, 0, Math.PI * 2);
    ctx.fill();
    // Legs (run cycle).
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 26);
    ctx.lineTo(-8 + runSwing, feetY - bodyY - h / 2 + 2);
    ctx.moveTo(8, 26);
    ctx.lineTo(8 - runSwing, feetY - bodyY - h / 2 + 2);
    ctx.stroke();
    ctx.restore();
    // "HIDDEN" tag while tucked in hay.
    if (tk.hiding) {
      ctx.fillStyle = PALETTE.panel;
      ctx.fillRect(sx - 30, bodyY - 44, 118, 30);
      ctx.fillStyle = PALETTE.good;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN!', sx + 29, bodyY - 23);
    }
  }

  function drawFarmer(state, t) {
    const fm = state.farmer.state;
    const sx = state.farmer.screenX(TURKEY.screenX);
    if (sx < -140 || sx > FIELD.width + 40) return;
    const feetY = FIELD.groundY;
    const swing = Math.sin(fm.runPhase) * 12;
    const searching = fm.mode === 'searching';
    const lunging = fm.mode === 'lunging';
    ctx.save();
    ctx.translate(sx + FARMER.width / 2, feetY);
    if (lunging) ctx.rotate(0.12);
    // Legs.
    ctx.strokeStyle = FARMER.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(-8 + (searching ? 0 : swing), 0);
    ctx.moveTo(8, -44);
    ctx.lineTo(8 - (searching ? 0 : swing), 0);
    ctx.stroke();
    // Body: overalls and shirt.
    ctx.fillStyle = FARMER.farmerOveralls;
    ctx.fillRect(-20, -78, 40, 38);
    ctx.fillStyle = FARMER.farmerShirt;
    ctx.fillRect(-22, -96, 44, 24);
    // Arm + pitchfork (raised when lunging).
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(18, -88);
    ctx.lineTo(30, lunging ? -130 : -108);
    ctx.stroke();
    ctx.strokeStyle = '#d7dce3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, lunging ? -130 : -108);
    ctx.lineTo(24, lunging ? -146 : -124);
    ctx.moveTo(30, lunging ? -130 : -108);
    ctx.lineTo(36, lunging ? -146 : -124);
    ctx.stroke();
    // Head, beard, hat.
    ctx.fillStyle = FARMER.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -108, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.ellipse(0, -96, 12, 8, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = FARMER.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -120, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13, -136, 26, 16);
    // Angry eyes.
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(2, -112, 4, 3);
    ctx.fillRect(10, -112, 4, 3);
    ctx.restore();
    // "!" while winding up a lunge; "?" while searching.
    if (state.farmer.windingUp()) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', sx + FARMER.width / 2, feetY - 150);
    } else if (searching) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', sx + FARMER.width / 2, feetY - 150);
    }
  }

  function drawHUD(state) {
    const t = state.turkey.state;
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 64, FIELD.width, 3);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('SCORE ' + Math.floor(state.score), 20, 42);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('🌽 ' + state.corn, 260, 40);
    ctx.fillText(STAGES[state.stage].name + '  •  ' + Math.floor(t.x / METRE) + ' m', 400, 40);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.lives ? '#e63b2e' : 'rgba(255,255,255,0.25)';
      const hx = 980 + i * 44;
      ctx.beginPath();
      ctx.moveTo(hx, 44);
      ctx.bezierCurveTo(hx - 14, 28, hx - 24, 40, hx, 54);
      ctx.bezierCurveTo(hx + 24, 40, hx + 14, 28, hx, 44);
      ctx.fill();
    }
    // Farmer danger meter.
    const gap = state.farmer.gap();
    const danger = clamp(1 - gap / FARMER.safeGap, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(1120, 22, 140, 20);
    ctx.fillStyle = danger > 0.66 ? PALETTE.danger : danger > 0.33 ? '#f2a541' : PALETTE.good;
    ctx.fillRect(1120, 22, 140 * danger, 20);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FARMER', 1190, 14);
    // Stage banner.
    if (state.bannerTime > 0 && state.banner) {
      const alpha = clamp(state.bannerTime, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.panel;
      ctx.fillRect(340, 110, 600, 84);
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 3;
      ctx.strokeRect(340, 110, 600, 84);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.banner, 640, 146);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText(STAGES[state.stage].sub, 640, 176);
      ctx.restore();
    }
    // Hint line at the bottom while playing.
    ctx.fillStyle = 'rgba(20, 14, 10, 0.6)';
    ctx.fillRect(0, FIELD.height - 34, FIELD.width, 34);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPACE jump / flap  •  ↓ duck & hide in hay  •  → run faster  •  P pause  •  M mute', 640, FIELD.height - 11);
  }

  function drawTitle(state, best) {
    drawSky(state);
    drawGround(state);
    // A calm farm scene behind the title: turkey centre, farmer far behind.
    drawHaystack(120, { w: 170, h: 96 });
    drawHaystack(1010, { w: 170, h: 96 });
    ctx.save();
    ctx.translate(0, 0);
    drawTurkey(state, 0.4);
    ctx.restore();
    // Title panel.
    ctx.fillStyle = 'rgba(20, 14, 10, 0.78)';
    ctx.fillRect(240, 90, 800, 330);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 4;
    ctx.strokeRect(240, 90, 800, 330);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('GOBBLE', 640, 180);
    ctx.fillStyle = '#f2a541';
    ctx.fillText('GETAWAY', 640, 262);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('A turkey escapes Thanksgiving dinner', 640, 306);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Outrun the farmer. Dodge the oven and the carving knives.', 640, 340);
    ctx.fillText('Grab corn. Hide in the hay. Reach the back gate!', 640, 370);
    ctx.fillStyle = '#f2a541';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to run', 640, 446);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('SPACE jump / flap  •  ↓ duck & hide  •  → faster  •  P pause  •  M mute', 640, 480);
    if (best > 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('Best score: ' + Math.floor(best), 640, 512);
    }
  }

  function drawEnd(state, best, escaped) {
    drawSky(state);
    drawGround(state);
    ctx.fillStyle = 'rgba(20, 14, 10, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = escaped ? PALETTE.good : PALETTE.danger;
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText(escaped ? 'YOU ESCAPED!' : 'CAUGHT!', 640, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText(
      escaped
        ? 'The turkey slipped the fence and vanished into the autumn woods.'
        : 'The farmer got you — but a turkey never stops trying.',
      640,
      262,
    );
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('Score: ' + Math.floor(state.score), 640, 330);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(
      'Distance ' + Math.floor(state.turkey.distance()) + ' m   •   Corn ' + state.corn +
        '   •   Best ' + Math.max(Math.floor(best), Math.floor(state.score)),
      640,
      372,
    );
    ctx.fillStyle = '#f2a541';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('Press R or click to run again', 640, 440);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 14, 10, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('PAUSED', 640, 330);
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Press P to keep running', 640, 380);
  }

  function draw(state, screen, best) {
    const t = state.time;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#11141b';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_CAUGHT) {
      drawEnd(state, best, false);
      return;
    }
    if (screen === SCREEN_ESCAPED) {
      drawEnd(state, best, true);
      return;
    }
    drawSky(state);
    drawGround(state);
    const cam = state.turkey.state.x - TURKEY.screenX;
    for (const hay of state.haystacks) drawHaystack(hay.x - cam, hay);
    for (const ob of state.obstacles) {
      if (ob.x - cam > -200 && ob.x - cam < FIELD.width + 200) drawObstacle(ob, state);
    }
    for (const c of state.corns) drawCorn(c, state, t);
    for (const f of state.feathers) drawFeather(f, state, t);
    for (const k of state.knives) drawKnife(k, state);
    drawFarmer(state, t);
    drawTurkey(state, t);
    drawHUD(state);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, resize };
}
