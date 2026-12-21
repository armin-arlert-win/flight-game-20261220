// Langit Fajar — Rescue Run: boot, the fixed-step loop, and the screen machine.
// A ?shot=title|flight|rescue|landing query stages one deterministic scene for
// screenshots; without it the game opens on the title screen.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_CRATE_HIT,
  EVENT_HIT,
  EVENT_LANDED,
  EVENT_OVER,
  EVENT_RING,
  SCREEN_BRIEF,
  SCREEN_DONE,
  SCREEN_OVER,
  SCREEN_PAUSE,
  SCREEN_PLAY,
  SCREEN_TITLE,
  World,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '1');
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 1;

const world = new World(seed, 0);
const input = new Input(canvas);
const sound = new SoundBank();
let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  best = 0;
}
world.state.best = best;

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    world.state.best = best;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode: the score still shows this session.
    }
  }
}

function announce(text) {
  if (status) status.textContent = text;
}

/** Enter the play screen for the current mission, from title or briefing. */
function startMission() {
  sound.unlock();
  world.state.screen = SCREEN_PLAY;
  screen = SCREEN_PLAY;
  announce(`Misi ${world.state.course.mission.name}: ${world.state.course.mission.brief}`);
}

function advance() {
  if (world.state.missionIndex >= 2) {
    world.reset(seed, 0);
    world.state.best = best;
    world.state.screen = SCREEN_TITLE;
    screen = SCREEN_TITLE;
    return;
  }
  world.nextMission();
  screen = SCREEN_BRIEF;
  announce(`Misi berikutnya: ${world.state.course.mission.name}`);
}

function retry() {
  const missionIndex = world.state.missionIndex;
  world.reset(seed, missionIndex);
  world.state.best = best;
  world.state.screen = SCREEN_BRIEF;
  screen = SCREEN_BRIEF;
}

function frame() {
  const state = world.state;
  if (screen === SCREEN_TITLE && input.confirmPressed()) {
    state.screen = SCREEN_BRIEF;
    screen = SCREEN_BRIEF;
    sound.unlock();
  } else if (screen === SCREEN_BRIEF && input.confirmPressed()) {
    startMission();
  } else if (screen === SCREEN_DONE && input.confirmPressed()) {
    saveBest();
    advance();
  } else if (screen === SCREEN_OVER && input.confirmPressed()) {
    saveBest();
    retry();
  } else if (screen === SCREEN_PLAY) {
    if (input.pausePressed()) {
      state.screen = SCREEN_PAUSE;
      screen = SCREEN_PAUSE;
    } else {
      state.mouseY = input.mouseDown ? input.mouseY : null;
      const events = world.step(STEP, input.steer(), input.throttleDelta(), input.dropPressed());
      if (events & EVENT_RING) sound.ring();
      if (events & EVENT_CRATE_HIT) sound.crateHit();
      if (events & EVENT_HIT) sound.thud();
      if (events & EVENT_LANDED) sound.crateHit();
      if (events & EVENT_OVER) {
        saveBest();
        screen = SCREEN_OVER;
        sound.alarm();
        announce(`Misi gagal: ${state.overReason}`);
      } else if (state.screen === SCREEN_DONE) {
        saveBest();
        screen = SCREEN_DONE;
        announce(`Misi selesai! Skor ${state.score}`);
      }
    }
  } else if (screen === SCREEN_PAUSE && input.pausePressed()) {
    state.screen = SCREEN_PLAY;
    screen = SCREEN_PLAY;
  }
  if (input.mutePressed()) sound.toggleMute();
  sound.update(state.throttle, state.speed, screen === SCREEN_PLAY);
  input.endFrame();
  drawFrame(ctx, state);
}

/** The backing store is always the 1280x720 field; CSS scales it to the window. */
function resize() {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

window.addEventListener('resize', resize);
resize();

// Screenshot staging: ?shot= stages the scene, then the frame draws once.
const shot = params.get('shot');
if (shot) {
  screen = stageShot(shot, world);
  world.state.screen = screen;
  drawFrame(ctx, world.state);
} else {
  const loop = () => {
    frame();
    window.requestAnimationFrame(loop);
  };
  window.requestAnimationFrame(loop);
}
