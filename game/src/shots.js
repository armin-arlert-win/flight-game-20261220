// The screenshot scenes behind ?shot=title|flight|rescue|landing. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const TITLE_SECONDS = 6;
const FLIGHT_SECONDS = 24;
const RESCUE_SECONDS = 30;
const LANDING_SECONDS = 92;

/**
 * Steer toward a target altitude: climb when below it, dive when above it,
 * level when close. Throttle stays high enough to avoid a stall.
 */
function autopilot(state, targetY) {
  const steer = state.y > targetY + 14 ? -1 : state.y < targetY - 14 ? 1 : 0;
  const throttle = state.speed < 66 ? 1 : state.speed > 92 ? -1 : 0;
  return { steer, throttle };
}

/** Where the autopilot wants to be: the next ring, the next boat, or the runway glide. */
function targetAltitude(state) {
  const mission = state.course.mission;
  if (mission.id === 'rings') {
    for (const ring of state.course.rings) {
      const rx = ring.x - state.distance + 380;
      if (!ring.passed && rx > 200) return ring.y;
    }
    return 280;
  }
  if (mission.id === 'rescue') {
    for (const boat of state.course.boats) {
      const bx = boat.x - state.distance + 380;
      if (!boat.served && bx > 100) return 430;
    }
    return 300;
  }
  // Landing: hold 320 until the runway, then ride the glide path down to the sea.
  const runway = state.course.runway;
  const distToRunway = runway.x - state.distance;
  if (distToRunway > 900) return 320;
  return 300 + ((900 - distToRunway) / 900) * 268;
}

/** Drop a crate only when a boat is almost straight below the plane. */
function shouldDrop(state) {
  if (state.course.mission.id !== 'rescue') return false;
  for (const boat of state.course.boats) {
    const bx = boat.x - state.distance + 380;
    if (!boat.served && Math.abs(bx - 380) < 26 && state.y > 380) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * title: the title card over a live dawn sky. flight: mid-ring-run, HUD lit.
 * rescue: low over a boat, a crate falling. landing: the touchdown moment.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'title') {
    world.reset(1, 0);
    world.state.screen = SCREEN_PLAY;
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, 0, 0, false);
    }
    // Park the seaplane high and clear of the title card so it stays in frame.
    world.state.y = 128;
    world.state.pitch = 0;
    world.state.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  if (name === 'flight') {
    world.reset(1, 0);
    world.state.screen = SCREEN_PLAY;
    for (let i = 0; i < FLIGHT_SECONDS / STEP; i += 1) {
      const s = world.state;
      const { steer, throttle } = autopilot(s, targetAltitude(s));
      const events = world.step(STEP, steer, throttle, false);
      if (events & EVENT_OVER) break;
    }
    return SCREEN_PLAY;
  }
  if (name === 'rescue') {
    world.reset(2, 1);
    world.state.screen = SCREEN_PLAY;
    for (let i = 0; i < RESCUE_SECONDS / STEP; i += 1) {
      const s = world.state;
      const { steer, throttle } = autopilot(s, targetAltitude(s));
      const events = world.step(STEP, steer, throttle, shouldDrop(s));
      if (events & EVENT_OVER) break;
      if (s.course.crates.some((c) => !c.done)) break;
    }
    return SCREEN_PLAY;
  }
  // landing
  world.reset(3, 2);
  world.state.screen = SCREEN_PLAY;
  for (let i = 0; i < LANDING_SECONDS / STEP; i += 1) {
    const s = world.state;
    const { steer, throttle } = autopilot(s, targetAltitude(s));
    const events = world.step(STEP, steer, throttle, false);
    if (events & EVENT_OVER) break;
    if (s.screen === SCREEN_DONE) break;
  }
  return world.state.screen === SCREEN_DONE ? SCREEN_DONE : SCREEN_PLAY;
}
