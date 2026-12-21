// Langit Fajar renderer: one dawn sky, one sea, one archipelago, one seaplane —
// every frame drawn in canvas 2D from the world state, in a single flat style.
// The HUD is drawn as lit glass instruments: altitude and speed tapes, a compass,
// an artificial horizon, fuel and damage gauges.
import { FIELD, FONT, PALETTE, PLANE } from './config.js';
import {
  SCREEN_BRIEF,
  SCREEN_DONE,
  SCREEN_OVER,
  SCREEN_PAUSE,
  SCREEN_PLAY,
  SCREEN_TITLE,
  altitudeOf,
  headingOf,
} from './world.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 600} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** Dawn sky: indigo top, violet middle, orange band at the horizon, low sun. */
export function drawSky(ctx, w, h, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.seaY);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.45, PALETTE.skyMid);
  g.addColorStop(0.8, PALETTE.skyLow);
  g.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, FIELD.seaY + 2);
  const sunX = w * 0.72;
  const sunY = FIELD.seaY - 150 + Math.sin(time * 0.05) * 4;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 243, 196, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 190, 110, 0.45)');
  glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sun;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Faint stars still out in the upper sky.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 26; i += 1) {
    const sx = (i * 173 + 41) % w;
    const sy = (i * 97 + 13) % 150;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 28;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
}

/** Soft dawn clouds drifting slowly across the sky. */
export function drawClouds(ctx, state, w) {
  for (const cloud of state.course.clouds) {
    const cx = cloud.x - state.distance * 0.55 + PLANE.x - 400;
    const wrapped = ((cx % (w + 400)) + w + 400) % (w + 400) - 200;
    const cy = cloud.y + Math.sin(state.time * 0.3 + cloud.x) * 4;
    ctx.fillStyle = cloud.storm ? '#5a4a6e' : PALETTE.cloud;
    ctx.globalAlpha = cloud.storm ? 0.92 : 0.9;
    ctx.beginPath();
    ctx.ellipse(wrapped, cy, cloud.w / 2, cloud.h / 2, 0, 0, Math.PI * 2);
    ctx.ellipse(wrapped - cloud.w * 0.28, cy + 8, cloud.w / 3, cloud.h / 2.6, 0, 0, Math.PI * 2);
    ctx.ellipse(wrapped + cloud.w * 0.3, cy + 6, cloud.w / 3.2, cloud.h / 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (cloud.storm) {
      ctx.fillStyle = 'rgba(255, 220, 120, 0.8)';
      const flick = Math.sin(state.time * 6 + cloud.x) > 0.86;
      if (flick) {
        ctx.beginPath();
        ctx.moveTo(wrapped - 8, cy + 6);
        ctx.lineTo(wrapped + 2, cy + 26);
        ctx.lineTo(wrapped - 2, cy + 26);
        ctx.lineTo(wrapped + 8, cy + 46);
        ctx.stroke();
      }
    }
  }
}

/** The sea: deep blue with a glittering sun path and moving wave lines. */
export function drawSea(ctx, state, w) {
  const g = ctx.createLinearGradient(0, FIELD.seaY, 0, FIELD.height);
  g.addColorStop(0, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, FIELD.seaY, w, FIELD.height - FIELD.seaY);
  // Sun glitter on the water.
  ctx.fillStyle = PALETTE.seaGlitter;
  for (let i = 0; i < 40; i += 1) {
    const gx = w * 0.72 + Math.sin(i * 2.7 + state.time * 0.8) * (30 + i * 6);
    const gy = FIELD.seaY + 8 + ((i * 53) % (FIELD.height - FIELD.seaY - 14));
    ctx.globalAlpha = 0.12 + ((i * 13) % 10) / 60;
    ctx.fillRect(gx, gy, 14 + (i % 3) * 10, 2);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 3; row += 1) {
    const y = FIELD.seaY + 22 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y + Math.sin(x * 0.02 + state.time * 1.4 + row * 2) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

/** Far mountains, mid islands and the near shoreline, all in one dawn style. */
export function drawIslands(ctx, state, w) {
  // Far volcano ridge, slow parallax.
  ctx.fillStyle = PALETTE.islandFar;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.seaY);
  for (let x = 0; x <= w; x += 40) {
    const px = x - (state.distance * 0.12) % 320;
    const peak = 120 + Math.sin((x + Math.floor(state.distance * 0.12 / 320) * 320) * 0.008) * 60;
    ctx.lineTo(x, FIELD.seaY - Math.max(30, peak * 0.5));
  }
  ctx.lineTo(w, FIELD.seaY);
  ctx.closePath();
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;

  for (const island of state.course.islands) {
    const ix = island.x - state.distance + PLANE.x;
    if (ix < -island.w || ix > w + island.w) continue;
    const baseY = FIELD.seaY + 4;
    if (island.kind === 'volcano') {
      ctx.fillStyle = PALETTE.volcano;
      ctx.beginPath();
      ctx.moveTo(ix - island.w / 2, baseY);
      ctx.lineTo(ix - island.w * 0.08, baseY - island.h);
      ctx.lineTo(ix + island.w * 0.08, baseY - island.h);
      ctx.lineTo(ix + island.w / 2, baseY);
      ctx.closePath();
      ctx.fill();
      // Crater smoke.
      ctx.fillStyle = PALETTE.smoke;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(ix + Math.sin(state.time * 0.5) * 8, baseY - island.h - 14, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.sand;
      ctx.beginPath();
      ctx.ellipse(ix, baseY, island.w / 2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = island.kind === 'atoll' ? PALETTE.islandMid : PALETTE.islandNear;
      ctx.beginPath();
      ctx.ellipse(ix, baseY, island.w / 2, island.h * 0.32, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = PALETTE.sand;
      ctx.beginPath();
      ctx.ellipse(ix, baseY, island.w / 2, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const palm of island.palms) {
        const px = ix + palm.dx;
        const py = baseY - island.h * 0.28;
        ctx.strokeStyle = '#5a3a22';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + 4, py - palm.h * 0.6, px + 8, py - palm.h);
        ctx.stroke();
        ctx.fillStyle = PALETTE.palm;
        for (let f = 0; f < 5; f += 1) {
          const a = -Math.PI * 0.15 - f * 0.5;
          ctx.beginPath();
          ctx.ellipse(px + 8 + Math.cos(a) * 12, py - palm.h + Math.sin(a) * 6, 12, 4, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

/** The runway on its long island at the end of every course. */
export function drawRunway(ctx, state, w) {
  const r = state.course.runway;
  const rx = r.x - state.distance + PLANE.x;
  if (rx < -r.w || rx > w + r.w) return;
  const y = r.y;
  ctx.fillStyle = PALETTE.islandNear;
  ctx.beginPath();
  ctx.ellipse(rx, FIELD.seaY + 4, r.w / 2 + 40, 12, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = PALETTE.runway;
  roundRect(ctx, rx - r.w / 2, y - 6, r.w, 14, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.runwayLine;
  for (let i = 0; i < 7; i += 1) {
    ctx.fillRect(rx - r.w / 2 + 24 + i * 44, y - 1, 22, 3);
  }
  // Edge lights, lit amber.
  for (let i = 0; i <= 8; i += 1) {
    const lx = rx - r.w / 2 + (i * r.w) / 8;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(lx, y - 10, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lx, y + 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'BANDARA FAJAR', rx, y - 30, 13, PALETTE.hudText, 'center', 700);
}

/** Golden rings the pilot flies through. */
export function drawRings(ctx, state) {
  for (const ring of state.course.rings) {
    const rx = ring.x - state.distance + PLANE.x;
    if (rx < -80 || rx > FIELD.width + 80) continue;
    ctx.save();
    ctx.translate(rx, ring.y);
    ctx.shadowColor = PALETTE.ringGlow;
    ctx.shadowBlur = ring.lit ? 26 : 14;
    ctx.strokeStyle = ring.lit ? PALETTE.hudGreen : PALETTE.ring;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.radius, ring.radius * 1.15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.radius - 6, ring.radius * 1.15 - 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Boats waiting for supply crates, and the crates falling toward them. */
export function drawBoats(ctx, state) {
  for (const boat of state.course.boats) {
    const bx = boat.x - state.distance + PLANE.x;
    if (bx < -80 || bx > FIELD.width + 80) continue;
    const bob = Math.sin(state.time * 1.6 + boat.bob) * 3;
    const by = boat.y + bob;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 8, 46, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = boat.served ? '#7dffb0' : '#e8d29a';
    ctx.beginPath();
    ctx.moveTo(bx - 26, by);
    ctx.lineTo(bx + 26, by);
    ctx.lineTo(bx + 18, by + 10);
    ctx.lineTo(bx - 18, by + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, by - 26);
    ctx.stroke();
    ctx.fillStyle = boat.served ? '#7dffb0' : '#ff5a4e';
    ctx.beginPath();
    ctx.moveTo(bx, by - 26);
    ctx.lineTo(bx + 16, by - 20);
    ctx.lineTo(bx, by - 14);
    ctx.closePath();
    ctx.fill();
    if (!boat.served) {
      ctx.strokeStyle = 'rgba(255, 201, 60, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(bx, by - 60, 34, 46, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const crate of state.course.crates) {
    if (crate.done) continue;
    const cx = crate.x - state.distance + PLANE.x;
    ctx.fillStyle = '#c98a3a';
    ctx.fillRect(cx - 9, crate.y - 9, 18, 18);
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 9, crate.y - 9, 18, 18);
    ctx.beginPath();
    ctx.moveTo(cx - 9, crate.y - 9);
    ctx.lineTo(cx + 9, crate.y + 9);
    ctx.moveTo(cx + 9, crate.y - 9);
    ctx.lineTo(cx - 9, crate.y + 9);
    ctx.stroke();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath();
    ctx.ellipse(cx, crate.y - 16, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Birds crossing the flight path. */
export function drawBirds(ctx, state) {
  ctx.strokeStyle = '#20242e';
  ctx.lineWidth = 2.5;
  for (const bird of state.course.birds) {
    if (bird.hit) continue;
    const bx = bird.x - state.distance + PLANE.x;
    if (bx < -40 || bx > FIELD.width + 40) continue;
    const flap = Math.sin(state.time * 9 + bird.flap) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 10, bird.y);
    ctx.quadraticCurveTo(bx - 4, bird.y - 6 - flap, bx, bird.y);
    ctx.quadraticCurveTo(bx + 4, bird.y - 6 - flap, bx + 10, bird.y);
    ctx.stroke();
  }
}

/** The seaplane itself: fuselage, wing, floats and a spinning prop, banked by pitch. */
export function drawPlane(ctx, state) {
  const x = PLANE.x;
  const y = state.y;
  const bank = clamp(-state.pitch * 0.35, -0.4, 0.4) + Math.sin(state.time * 1.1) * 0.012;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank);
  ctx.scale(1.28, 1.28);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 8, (Math.random() - 0.5) * state.shake * 8);
  }
  // Shadow on the water when low.
  const alt = FIELD.seaY - y;
  if (alt < 260) {
    ctx.save();
    ctx.translate(0, FIELD.seaY - y + 6);
    ctx.globalAlpha = clamp(0.3 - alt / 900, 0.05, 0.3);
    ctx.fillStyle = '#06283e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Floats.
  ctx.fillStyle = '#8a5a2e';
  roundRect(ctx, -34, 16, 62, 8, 4);
  ctx.fill();
  roundRect(ctx, -30, 16, 8, 14, 3);
  ctx.fill();
  roundRect(ctx, 22, 16, 8, 14, 3);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(26, -16);
  ctx.lineTo(34, -12);
  ctx.lineTo(6, 2);
  ctx.closePath();
  ctx.fill();
  // Fuselage.
  const body = ctx.createLinearGradient(0, -14, 0, 12);
  body.addColorStop(0, '#fff8ea');
  body.addColorStop(0.55, PALETTE.planeBody);
  body.addColorStop(1, '#cbb693');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-52, 2);
  ctx.quadraticCurveTo(-52, -10, -30, -12);
  ctx.lineTo(18, -12);
  ctx.quadraticCurveTo(44, -10, 52, 0);
  ctx.quadraticCurveTo(44, 8, 18, 10);
  ctx.lineTo(-30, 10);
  ctx.quadraticCurveTo(-52, 10, -52, 2);
  ctx.closePath();
  ctx.fill();
  // Stripe and tail.
  ctx.fillStyle = PALETTE.planeStripe;
  ctx.fillRect(-30, -4, 74, 5);
  ctx.beginPath();
  ctx.moveTo(-52, -2);
  ctx.lineTo(-64, -26);
  ctx.lineTo(-54, -26);
  ctx.lineTo(-44, -4);
  ctx.closePath();
  ctx.fill();
  // Cockpit glass, lit.
  ctx.fillStyle = PALETTE.planeGlass;
  ctx.beginPath();
  ctx.moveTo(6, -11);
  ctx.quadraticCurveTo(22, -11, 30, -4);
  ctx.lineTo(22, -1);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(10, -10);
  ctx.lineTo(18, -10);
  ctx.lineTo(14, -3);
  ctx.lineTo(8, -3);
  ctx.closePath();
  ctx.fill();
  // Prop blur.
  const spin = state.time * 40;
  ctx.strokeStyle = 'rgba(240,240,240,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(54, -1, 4, 16 + Math.sin(spin) * 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath();
  ctx.arc(54, -1, 4, 0, Math.PI * 2);
  ctx.fill();
  // Navigation lights.
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.arc(-52, 4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7dffb0';
  ctx.beginPath();
  ctx.arc(26, -15, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The lit instrument panel: altitude tape, speed tape, compass, horizon, gauges. */
export function drawHud(ctx, state) {
  const alt = altitudeOf(state.y);
  const spd = Math.round(state.speed * 2.4);
  const hdg = headingOf(state);
  // Top-left: altitude and speed tapes.
  panel(ctx, 18, 16, 150, 92);
  text(ctx, 'ALT', 30, 34, 11, PALETTE.muted, 'left', 700);
  text(ctx, `${alt}`, 30, 58, 26, PALETTE.hudText, 'left', 700);
  text(ctx, 'm', 108, 58, 13, PALETTE.muted, 'left', 600);
  text(ctx, 'V/S', 30, 86, 11, PALETTE.muted, 'left', 700);
  const vs = Math.round(-state.vy * 3.2);
  text(ctx, `${vs >= 0 ? '+' : ''}${vs} m/s`, 62, 86, 12, vs > 12 || vs < -12 ? PALETTE.hudRed : PALETTE.hudGreen, 'left', 600);
  panel(ctx, 178, 16, 150, 92);
  text(ctx, 'SPD', 190, 34, 11, PALETTE.muted, 'left', 700);
  text(ctx, `${spd}`, 190, 58, 26, state.speed > PLANE.overspeed ? PALETTE.hudRed : PALETTE.hudText, 'left', 700);
  text(ctx, 'km/h', 268, 58, 13, PALETTE.muted, 'left', 600);
  text(ctx, 'THR', 190, 86, 11, PALETTE.muted, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(226, 80, 90, 8);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.fillRect(226, 80, 90 * state.throttle, 8);
  // Top-right: compass.
  panel(ctx, FIELD.width - 268, 16, 250, 92);
  text(ctx, 'HDG', FIELD.width - 256, 34, 11, PALETTE.muted, 'left', 700);
  text(ctx, `${String(hdg).padStart(3, '0')}°`, FIELD.width - 256, 58, 26, PALETTE.hudText, 'left', 700);
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(FIELD.width - 140, 30);
  ctx.lineTo(FIELD.width - 140, 96);
  ctx.stroke();
  for (let d = -40; d <= 40; d += 10) {
    const hx = FIELD.width - 140 + d * 2.4;
    const val = ((hdg + d + 360) % 360);
    text(ctx, `${val}`, hx, 92, 9, PALETTE.muted, 'center', 600);
  }
  // Bottom-left: artificial horizon + fuel + damage.
  panel(ctx, 18, FIELD.height - 118, 220, 100);
  const cx = 68;
  const cy = FIELD.height - 68;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#2a4a7a';
  ctx.fillRect(cx - 34, cy - 34, 68, 34 + clamp(state.pitch * 22, -22, 22));
  ctx.fillStyle = '#c98a3a';
  ctx.fillRect(cx - 34, cy + clamp(state.pitch * 22, -22, 22), 68, 34);
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy + clamp(state.pitch * 22, -22, 22));
  ctx.lineTo(cx + 34, cy + clamp(state.pitch * 22, -22, 22));
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.fillRect(cx - 14, cy - 2, 28, 3);
  text(ctx, 'FUEL', 118, FIELD.height - 100, 11, PALETTE.muted, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(118, FIELD.height - 88, 104, 10);
  ctx.fillStyle = state.fuel < 20 ? PALETTE.hudRed : PALETTE.hudGreen;
  ctx.fillRect(118, FIELD.height - 88, 104 * (state.fuel / 100), 10);
  text(ctx, `${Math.round(state.fuel)}%`, 226, FIELD.height - 83, 11, PALETTE.hudText, 'left', 600);
  text(ctx, 'DMG', 118, FIELD.height - 62, 11, PALETTE.muted, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(118, FIELD.height - 50, 104, 10);
  ctx.fillStyle = state.damage > 60 ? PALETTE.hudRed : PALETTE.hudAmber;
  ctx.fillRect(118, FIELD.height - 50, 104 * (state.damage / 100), 10);
  text(ctx, `${Math.round(state.damage)}%`, 226, FIELD.height - 45, 11, PALETTE.hudText, 'left', 600);
  // Bottom-right: mission objective and score.
  panel(ctx, FIELD.width - 268, FIELD.height - 118, 250, 100);
  const mission = state.course.mission;
  text(ctx, mission.name.toUpperCase(), FIELD.width - 256, FIELD.height - 100, 12, PALETTE.hudAmber, 'left', 700);
  let objective = '';
  if (mission.id === 'rings') objective = `Cincin ${state.ringsHit}/${mission.rings}`;
  if (mission.id === 'rescue') objective = `Bantuan ${state.cratesHit}/${mission.crates}  •  Peti ${state.cratesDropped}/${mission.crates}`;
  if (mission.id === 'landing') objective = state.landed ? 'Mendarat!' : 'Menuju landasan…';
  text(ctx, objective, FIELD.width - 256, FIELD.height - 74, 13, PALETTE.hudText, 'left', 600);
  text(ctx, 'SKOR', FIELD.width - 256, FIELD.height - 48, 11, PALETTE.muted, 'left', 700);
  text(ctx, `${state.score}`, FIELD.width - 200, FIELD.height - 48, 15, PALETTE.hudText, 'left', 700);
  const remain = Math.max(0, state.course.runway.x - state.distance);
  text(ctx, `${Math.round(remain / 100) / 10} km ke landasan`, FIELD.width - 256, FIELD.height - 26, 11, PALETTE.muted, 'left', 600);
  // Stall / overspeed warnings.
  if (state.speed < PLANE.stallSpeed) {
    text(ctx, '⚠ STALL — TAMBAH THROTTLE', FIELD.width / 2, 130, 18, PALETTE.hudRed, 'center', 800);
  } else if (state.speed > PLANE.overspeed) {
    text(ctx, '⚠ OVERSPEED', FIELD.width / 2, 130, 18, PALETTE.hudRed, 'center', 800);
  }
  if (state.fuel < 20 && state.fuel > 0) {
    const blink = Math.sin(state.time * 8) > 0;
    if (blink) text(ctx, '⚠ BAHAN BAKAR RENDAH', FIELD.width / 2, 156, 16, PALETTE.hudRed, 'center', 800);
  }
  // Banner message.
  if (state.messageTime > 0 && state.message) {
    ctx.globalAlpha = clamp(state.messageTime, 0, 1);
    text(ctx, state.message, FIELD.width / 2, FIELD.height - 140, 17, PALETTE.hudText, 'center', 700);
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, title, lines, hint, accent) {
  ctx.fillStyle = 'rgba(8, 12, 24, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 330, 150, 660, 380);
  ctx.fillStyle = accent || PALETTE.hudAmber;
  ctx.fillRect(FIELD.width / 2 - 330, 150, 660, 4);
  text(ctx, title, FIELD.width / 2, 205, 34, PALETTE.hudText, 'center', 800);
  let y = 258;
  for (const line of lines) {
    text(ctx, line, FIELD.width / 2, y, 16, PALETTE.text, 'center', 500);
    y += 30;
  }
  if (hint) text(ctx, hint, FIELD.width / 2, 490, 14, PALETTE.muted, 'center', 600);
}

export function drawTitle(ctx, state) {
  overlay(ctx, 'LANGIT FAJAR', [
    'Rescue Run — pesawat amfibi di atas Kepulauan Fajar',
    'Tiga misi: cincin emas, bantuan untuk nelayan, dan pendaratan badai.',
    '',
    'MISI 1 — CINCIN FAJAR',
    '',
    '↑ / ↓  naik-turun      ← / →  throttle      Spasi  jatuhkan peti',
    'Mouse: tahan dan arahkan      P  jeda      M  suara',
  ], 'Tekan Enter atau klik untuk terbang  •  Skor terbaik: ' + state.best, PALETTE.hudAmber);
}

export function drawBrief(ctx, state) {
  const mission = state.course.mission;
  overlay(ctx, mission.name.toUpperCase(), [
    mission.brief,
    '',
    mission.id === 'rings' ? 'Terbang melewati cincin emas untuk mengisi bahan bakar.' : '',
    mission.id === 'rescue' ? 'Tekan Spasi tepat di atas penanda merah untuk menjatuhkan peti.' : '',
    mission.id === 'landing' ? 'Turun perlahan di atas landasan. Kecepatan di bawah 230 km/h, turun pelan.' : '',
  ].filter((l) => l !== ''), 'Tekan Enter untuk mulai misi', PALETTE.hudAmber);
}

export function drawPause(ctx, state) {
  overlay(ctx, 'JEDA', ['Istirahat sejenak, pilot.', `Skor ${state.score}  •  Bahan bakar ${Math.round(state.fuel)}%`], 'Tekan P untuk lanjut', PALETTE.hudEdge);
}

export function drawDone(ctx, state) {
  const mission = state.course.mission;
  const last = state.missionIndex >= 2;
  overlay(ctx, last ? 'KAMPANYE SELESAI!' : 'MISI SELESAI!', [
    `${mission.name} — selesai dengan skor ${state.score}.`,
    last ? 'Semua nelayan selamat. Kepulauan Fajar berterima kasih, Kapten.' : 'Landasan berikutnya sudah menunggu.',
    '',
    `Bahan bakar tersisa ${Math.round(state.fuel)}%  •  Kerusakan ${Math.round(state.damage)}%`,
  ], last ? 'Tekan Enter untuk terbang lagi dari misi 1' : 'Tekan Enter untuk misi berikutnya', PALETTE.hudGreen);
}

export function drawOver(ctx, state) {
  overlay(ctx, 'MISI GAGAL', [
    state.overReason || 'Pesawat jatuh.',
    '',
    `Skor ${state.score}  •  Jarak ${Math.round(state.distance / 100) / 10} km`,
    state.best > 0 ? `Skor terbaik: ${state.best}` : '',
  ].filter((l) => l !== ''), 'Tekan Enter untuk mencoba lagi', PALETTE.hudRed);
}

/** Draw one frame for the current screen. */
export function drawFrame(ctx, state) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, FIELD.width, FIELD.height, state.time);
  drawClouds(ctx, state, FIELD.width);
  drawIslands(ctx, state, FIELD.width);
  drawSea(ctx, state, FIELD.width);
  drawRunway(ctx, state, FIELD.width);
  drawRings(ctx, state);
  drawBoats(ctx, state);
  drawBirds(ctx, state);
  drawPlane(ctx, state);
  if (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSE) drawHud(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_BRIEF) drawBrief(ctx, state);
  if (state.screen === SCREEN_PAUSE) drawPause(ctx, state);
  if (state.screen === SCREEN_DONE) drawDone(ctx, state);
  if (state.screen === SCREEN_OVER) drawOver(ctx, state);
}
