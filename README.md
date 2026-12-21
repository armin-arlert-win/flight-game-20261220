# Langit Fajar — Rescue Run

[![Make the best flight game](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261220-1200/armin-arlert-win/flight-game-20261220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261220-1200/armin-arlert-win/flight-game-20261220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A dawn seaplane rescue game over the Kepulauan Fajar archipelago, built for the
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200)
bounty on [make.fun](https://make.fun).

Fly the amphibious plane *Fajar* through three missions at sunrise:

1. **Cincin Fajar** — thread 8 golden rings before the fuel runs out; every ring
   refuels the plane.
2. **Titipan Harapan** — drop 3 supply crates onto the fishing boats below
   (press Space right over the marker).
3. **Pendaratan Badai** — land on the runway at Bandara Fajar in a crosswind:
   slow, flat, and on the line.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network request, no build step.

- **↑ / ↓** climb and dive, **← / →** throttle down and up
- **Space** drop a supply crate, **P** pause, **M** mute
- **Mouse**: hold and point where the plane should go

Watch the fuel and the damage gauges: storm clouds and birds hurt, and a stall
or an overspeed landing ends the sortie. The HUD shows altitude, speed,
vertical speed, heading, throttle, fuel, damage, and the mission objective.

## Layout

- `game/` — the playable game as static files (`index.html` plus `src/`)
- `game/src/config.js` — tuning numbers and palette
- `game/src/world.js` — the simulation: physics, missions, hazards, scoring
- `game/src/render.js` — the dawn sky, sea, islands, plane, and lit HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised engine, wind, and chimes (WebAudio, no files)
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the fixed-step loop
- `screenshots/` — 4 real renders of the game's own code
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
