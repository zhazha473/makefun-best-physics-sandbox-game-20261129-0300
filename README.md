# SCRAPYARD SKYLINE: bolt a tower, bridge the gap, launch the cart — 7 parts, 3 trials, 1 wrecking ball

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zhazha473/makefun-best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zhazha473/makefun-best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

You are the yard boss of a scrapyard at golden hour. Bolt girders and planks
into towers, span the 6-metre gap with a bridge, strap balloons and thrusters
to a cart and launch it — then swing the yard's wrecking ball at everything
you built and see what still stands. The physics is a verlet engine written
from scratch for this game: beams that bend and snap under stress, ropes that
only pull, balloons that lift, thrusters that push, and a wind that gusts
sideways when you least want it.

## How to play

Serve `game/` and open it in a desktop browser:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Pick a part in the bottom toolbar (click, or press `1`–`7`), then drag on the
yard to place it. Joints snap onto nearby joints, so beams bolt together.

| Part | Key | What it does |
| --- | --- | --- |
| Girder | `1` | Rigid steel beam. Triangles stand. |
| Plank | `2` | Light wooden beam, weaker than steel. |
| Wheel | `3` | Rolls. Two wheels + a plank = a cart. |
| Rope | `4` | Holds pull, never push. Sags and swings. |
| Balloon | `5` | Lifts. Rope + balloon = a flying machine. |
| Thruster | `6` | Pushes in the direction you drag. |
| Weight | `7` | Heavy scrap ball. Anchor — or wrecking tool. |

Test tools in the toolbar: **Wreck** swings the crane's 2-tonne ball,
**Wind** fires a sideways gust, **Pause** freezes the sim, **Clear** empties
the yard.

Controls:

| Key | Action |
| --- | --- |
| `1`–`7` | Pick a part |
| Mouse drag | Place the selected part (drag sets length/angle) |
| Right-click / `E` | Eraser — click a joint to remove it |
| `Space` | Pause / resume |
| `W` | Wind gust |
| `B` | Swing the wrecking ball |
| `C` | Clear the yard |
| `R` | Rotate the thruster angle |
| `M` | Mute |

## The three trials

- **SKYLINE** — tallest tower above the yard, in metres. The ruler on the
  left of the tower zone marks every 2 m.
- **SPAN** — bridge the 6-metre gap and hold it for 3 seconds.
- **LAUNCH** — cart distance from the start line, in metres.

Each trial shows its live value and its best this session at the top of the
screen. Beams glow orange, then red, as they strain — a red beam is about
to snap.

## Layout

```text
main.ts                  entry program: copies game/ + screenshots/ to /output, writes dossier.json
shots.json               the four staged screenshot queries
vendor/makefun-game.ts   the kit's dossier library, unchanged
game/
  index.html             page shell (canvas + module entry)
  src/
    config.js            tuning numbers, golden-hour palette, part catalogue
    random.js            seeded RNG (mulberry32) for reproducible scenes
    physics.js           verlet engine: points, constraints, collisions, breaks
    parts.js             part placement, joint snapping, erasing
    world.js             state, trials, wrecking-ball crane, wind, particles
    render.js            yard, bodies, stress colouring, meters, toolbar
    input.js             mouse/keyboard + toolbar
    shots.js             deterministic ?shot= staging for the screenshots
    audio.js             procedural WebAudio clanks and thuds
    main.js              loop, shot mode, sound wiring
screenshots/             four real renders of the game running in a browser
```

All art and sound are drawn and synthesized in code — no external assets,
no network requests. The game runs entirely offline from its own files.

## License

MIT — see [LICENSE](LICENSE).
