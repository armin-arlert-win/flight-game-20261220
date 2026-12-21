// Langit Fajar world: the seaplane, the archipelago it flies over, the rings,
// storm clouds, birds, boats, crates and the runway. One fixed-step simulation;
// rendering and input never touch these numbers directly.
import { BIRD, CLOUD, CRATE, FIELD, MISSIONS, PLANE, RING, STEP } from './config.js';
import { makeRandom, randFloat, randInt } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_BRIEF = 'brief';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_DONE = 'done';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_RING = 1;
export const EVENT_CRATE_HIT = 2;
export const EVENT_CRATE_MISS = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_LANDED = 32;
export const EVENT_MISSION = 64;

/** Altitude in metres shown on the HUD; the plane's y maps 0..FIELD.seaY to 900..0 m. */
export function altitudeOf(y) {
  return Math.max(0, Math.round(((FIELD.seaY - y) / FIELD.seaY) * 900));
}

/** Heading in degrees: mostly east (090) with a slow drift from the wind. */
export function headingOf(state) {
  return Math.round(90 + state.windDrift * 14 + Math.sin(state.time * 0.35) * 2);
}

function makeIsland(rng, x, kind) {
  const island = { x, kind, w: randInt(rng, 180, 420), h: randInt(rng, 40, 110), palms: [], peak: 0 };
  if (kind === 'volcano') {
    island.w = randInt(rng, 380, 520);
    island.h = randInt(rng, 150, 210);
    island.peak = island.w * 0.5;
  } else {
    const palms = randInt(rng, 2, 6);
    for (let i = 0; i < palms; i += 1) {
      island.palms.push({ dx: randFloat(rng, -island.w / 2 + 20, island.w / 2 - 20), h: randInt(rng, 22, 40) });
    }
  }
  return island;
}

function makeRing(rng, x, prevY) {
  const y = Math.max(120, Math.min(480, prevY + randInt(rng, -140, 140)));
  return { x, y, radius: RING.radius, passed: false, lit: false };
}

function makeCloud(rng, x) {
  return {
    x,
    y: randInt(rng, 70, 380),
    w: randInt(rng, CLOUD.minW, CLOUD.maxW),
    h: randInt(rng, 34, 60),
    storm: rng() < 0.3,
    drift: randFloat(rng, 4, 12),
    cool: 0,
  };
}

function makeBird(rng, x) {
  return { x, y: randInt(rng, 140, 460), flap: rng() * Math.PI * 2, hit: false };
}

function makeBoat(rng, x) {
  return { x, y: FIELD.seaY + 26, wake: 0, served: false, bob: rng() * Math.PI * 2 };
}

/**
 * Build one mission's world from a seed: islands, rings or boats, hazards and the
 * runway at the far end. The same seed always builds the same course.
 */
export function buildCourse(seed, missionIndex) {
  const rng = makeRandom(seed * 7919 + missionIndex * 104729 + 13);
  const mission = MISSIONS[missionIndex];
  const course = {
    missionIndex,
    mission,
    islands: [],
    rings: [],
    clouds: [],
    birds: [],
    boats: [],
    crates: [],
    runway: { x: mission.length + 260, y: FIELD.seaY - 8, w: 340 },
    distance: 0,
  };
  let x = 500;
  let prevY = 260;
  while (x < mission.length) {
    const kind = rng() < 0.16 ? 'volcano' : rng() < 0.5 ? 'island' : 'atoll';
    course.islands.push(makeIsland(rng, x, kind));
    x += randInt(rng, 420, 700);
  }
  if (mission.id === 'rings') {
    for (let i = 0; i < mission.rings; i += 1) {
      const ring = makeRing(rng, 700 + i * ((mission.length - 900) / mission.rings), prevY);
      prevY = ring.y;
      course.rings.push(ring);
    }
  }
  if (mission.id === 'rescue') {
    for (let i = 0; i < mission.crates; i += 1) {
      course.boats.push(makeBoat(rng, 900 + i * ((mission.length - 1100) / mission.crates)));
    }
  }
  for (let i = 0; i < 14; i += 1) course.clouds.push(makeCloud(rng, randInt(rng, 600, mission.length)));
  for (let i = 0; i < 9; i += 1) course.birds.push(makeBird(rng, randInt(rng, 900, mission.length)));
  return course;
}

/** A fresh run: plane on the runway apron, full fuel, no damage, mission 0. */
export function freshState(seed, missionIndex) {
  return {
    seed,
    missionIndex,
    course: buildCourse(seed, missionIndex),
    screen: SCREEN_TITLE,
    time: 0,
    distance: 0,
    speed: PLANE.cruiseSpeed,
    throttle: 0.55,
    pitch: 0,
    y: 300,
    vy: 0,
    fuel: 100,
    damage: 0,
    score: 0,
    ringsHit: 0,
    cratesHit: 0,
    cratesDropped: 0,
    lives: 3,
    windDrift: 0,
    shake: 0,
    landed: false,
    landedOk: false,
    overReason: '',
    message: '',
    messageTime: 0,
    best: 0,
    paused: false,
    mouseY: null,
    flash: 0,
  };
}

export class World {
  constructor(seed, missionIndex) {
    this.state = freshState(seed, missionIndex);
  }

  reset(seed, missionIndex) {
    this.state = freshState(seed ?? this.state.seed, missionIndex ?? this.state.missionIndex);
  }

  nextMission() {
    const next = this.state.missionIndex + 1;
    const score = this.state.score;
    const best = this.state.best;
    this.state = freshState(this.state.seed, next);
    this.state.score = score;
    this.state.best = best;
    this.state.screen = SCREEN_BRIEF;
  }

  /** Set a short-lived banner message above the HUD. */
  say(state, text) {
    state.message = text;
    state.messageTime = 2.6;
  }

  /**
   * One fixed step. `steer` is -1 (climb), 0, 1 (descend) from keys or the
   * autopilot; `throttleDelta` is -1/0/1; `drop` releases a crate.
   * Returns an event bitmask.
   */
  step(dt, steer, throttleDelta, drop) {
    const s = this.state;
    if (s.screen !== SCREEN_PLAY) return EVENT_NONE;
    let events = EVENT_NONE;
    s.time += dt;
    if (s.messageTime > 0) s.messageTime -= dt;
    if (s.flash > 0) s.flash -= dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 2.2);

    // Throttle and speed: the plane answers at every speed, but stalls below
    // stall speed and shudders past overspeed.
    s.throttle = Math.max(0, Math.min(1, s.throttle + throttleDelta * dt * 0.55));
    const targetSpeed = PLANE.minSpeed + s.throttle * (PLANE.maxSpeed - PLANE.minSpeed);
    s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 0.9);
    if (s.mouseY !== null) {
      const want = (s.y - s.mouseY) / 140;
      s.pitch = Math.max(-1, Math.min(1, want));
    } else {
      s.pitch = Math.max(-1, Math.min(1, s.pitch - steer * dt * 2.4));
      if (steer === 0) s.pitch *= Math.max(0, 1 - dt * 1.4);
    }

    // Vertical motion: pitch climbs, gravity sinks a slow plane, wind gusts push.
    const lift = s.speed >= PLANE.stallSpeed ? 1 : Math.max(0.25, s.speed / PLANE.stallSpeed);
    s.vy = -s.pitch * PLANE.climbRate * lift + (1 - lift) * PLANE.sinkRate * 0.55;
    s.vy += Math.sin(s.time * 0.7) * 6;
    s.y += s.vy * dt;
    s.distance += s.speed * dt;
    s.windDrift = Math.sin(s.time * 0.11) * 0.8;

    // Fuel: throttle drinks it; rings are the only refill.
    s.fuel -= PLANE.fuelDrain * (0.35 + s.throttle) * dt;
    if (s.fuel <= 20 && s.fuel > 0 && Math.floor(s.time * 2) !== Math.floor((s.time - dt) * 2)) {
      // Low-fuel blink is drawn by the renderer; nothing to do here.
    }
    if (s.fuel <= 0) {
      s.fuel = 0;
      s.overReason = 'Bahan bakar habis — pesawat meluncur ke laut.';
      s.screen = SCREEN_OVER;
      return events | EVENT_OVER;
    }

    // Ceiling and sea: the sky is a ceiling, the sea is a crash.
    if (s.y < 46) {
      s.y = 46;
      s.vy = 0;
    }
    if (s.y >= FIELD.seaY - 14) {
      if (s.course.mission.id === 'landing' && s.distance >= s.course.runway.x - s.course.runway.w / 2) {
        return this.touchdown(s, events);
      }
      s.overReason = 'Pesawat menabrak laut.';
      s.screen = SCREEN_OVER;
      return events | EVENT_OVER;
    }

    // Rings: fly through the gold hoop to score and refuel.
    for (const ring of s.course.rings) {
      if (ring.passed) continue;
      const rx = ring.x - s.distance + PLANE.x;
      if (Math.abs(rx - PLANE.x) < 26 && Math.abs(ring.y - s.y) < ring.radius) {
        ring.passed = true;
        ring.lit = true;
        s.ringsHit += 1;
        s.score += RING.points;
        s.fuel = Math.min(100, s.fuel + RING.fuel);
        this.say(s, `Cincin ${s.ringsHit}/${s.course.mission.rings} — +${RING.points} poin, +bahan bakar`);
        events |= EVENT_RING;
        if (s.ringsHit >= s.course.mission.rings) {
          s.screen = SCREEN_DONE;
          events |= EVENT_MISSION;
        }
      } else if (rx < PLANE.x - 60 && !ring.passed) {
        ring.passed = true;
        this.say(s, 'Cincin terlewat — tetap terbang, bahan bakar menipis');
      }
    }

    // Storm clouds and birds: a hit costs damage and shakes the frame.
    // A storm cloud hits at most once every 1.5 s, so flying through one hurts
    // but a careful pilot can climb or dive out of it.
    for (const cloud of s.course.clouds) {
      if (cloud.cool > 0) cloud.cool -= dt;
      const cx = cloud.x - s.distance + PLANE.x;
      if (cloud.storm && cloud.cool <= 0 && Math.abs(cx - PLANE.x) < cloud.w / 2 + 26 && Math.abs(cloud.y - s.y) < cloud.h / 2 + 16) {
        cloud.cool = 1.5;
        s.damage += 10;
        s.shake = Math.min(1, s.shake + 0.6);
        this.say(s, 'Badai! Keluar dari awan hitam!');
        events |= EVENT_HIT;
      }
    }
    for (const bird of s.course.birds) {
      if (bird.hit) continue;
      const bx = bird.x - s.distance + PLANE.x;
      if (Math.abs(bx - PLANE.x) < 30 && Math.abs(bird.y - s.y) < 22) {
        bird.hit = true;
        s.damage += BIRD.damage;
        s.shake = 1;
        this.say(s, 'Burung menabrak sayap!');
        events |= EVENT_HIT;
      }
    }
    if (s.damage >= PLANE.maxDamage) {
      s.overReason = 'Pesawat rusak parah dan jatuh.';
      s.screen = SCREEN_OVER;
      return events | EVENT_OVER;
    }

    // Crates: drop one with Space; it falls onto the boat below.
    if (drop && s.course.mission.id === 'rescue' && s.cratesDropped < s.course.mission.crates) {
      s.course.crates.push({ x: s.distance, y: s.y + 18, vy: CRATE.fallSpeed, done: false });
      s.cratesDropped += 1;
      events |= EVENT_NONE;
    }
    for (const crate of s.course.crates) {
      if (crate.done) continue;
      crate.vy += 260 * dt;
      crate.y += crate.vy * dt;
      if (crate.y >= FIELD.seaY + 20) {
        crate.done = true;
        let hit = false;
        for (const boat of s.course.boats) {
          if (!boat.served && Math.abs(crate.x - boat.x) < 70) {
            boat.served = true;
            hit = true;
          }
        }
        if (hit) {
          s.cratesHit += 1;
          s.score += CRATE.points;
          this.say(s, `Bantuan mendarat tepat! +${CRATE.points} poin (${s.cratesHit}/${s.course.mission.crates})`);
          events |= EVENT_CRATE_HIT;
          if (s.cratesHit >= s.course.mission.crates) {
            s.screen = SCREEN_DONE;
            events |= EVENT_MISSION;
          }
        } else {
          this.say(s, 'Peti jatuh ke laut — coba lagi di perahu berikutnya');
          events |= EVENT_CRATE_MISS;
        }
      }
    }

    // Rescue mission ends at the runway too: fly home after the last drop.
    if (s.course.mission.id === 'rescue' && s.distance >= s.course.runway.x - 40) {
      if (s.cratesHit >= s.course.mission.crates) {
        s.screen = SCREEN_DONE;
        events |= EVENT_MISSION;
      } else {
        s.overReason = 'Kembali tanpa menyelesaikan semua bantuan.';
        s.screen = SCREEN_OVER;
        events |= EVENT_OVER;
      }
      return events;
    }
    // Ring mission: reaching the runway with rings left is a failed sortie.
    if (s.course.mission.id === 'rings' && s.distance >= s.course.runway.x - 40) {
      s.overReason = `Hanya ${s.ringsHit}/${s.course.mission.rings} cincin — misi gagal.`;
      s.screen = SCREEN_OVER;
      return events | EVENT_OVER;
    }
    return events;
  }

  /** Landing: speed and sink decide a smooth touchdown from a crash. */
  touchdown(s, events) {
    const sink = s.vy;
    const fast = s.speed > 96;
    if (sink > 55 || fast) {
      s.overReason = fast
        ? 'Terlalu cepat saat mendarat — pesawat tergelincir keluar landasan.'
        : 'Turun terlalu keras — roda patah di landasan.';
      s.screen = SCREEN_OVER;
      return events | EVENT_OVER;
    }
    s.landed = true;
    s.landedOk = true;
    const bonus = Math.max(0, Math.round(400 - sink * 4 - Math.abs(s.speed - 62) * 3));
    s.score += bonus;
    s.screen = SCREEN_DONE;
    this.say(s, `Mendarat mulus! Bonus pendaratan +${bonus}`);
    return events | EVENT_LANDED | EVENT_MISSION;
  }
}

export { STEP };
