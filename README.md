# 🏮 LANTERN DEPTHS

A seeded maze-descent game for the make.fun bounty
[Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200).
Plain HTML canvas + ES modules, no libraries, no network — it runs fully offline.

## How to play

Descend through **five procedurally generated mazes** (15×11 up to 31×19), each
seeded so a seed always builds the same depths, each with its own palette.
Reach the glowing green **EXIT** in every level. From level 2 the exit gate is
**locked**: detour to the brass **key** first, then come back. Your whole run
is **timed** and every **step is counted**.

Every level has a **par** — the optimal start → key → exit route under the
one-way rules, in steps and seconds — shown live in the side panel with your
current star pace. Finish near par for **★★★**, solidly for ★★, escape at all
for ★; the victory screen grades your total out of 15 stars (S/A/B/C), and
beating par steps pays a bonus. Wrong turns cost time, steps, and stars.

Depth that changes your route, level by level:

- **Turnstiles** ➜ (level 2+) — teal one-way gates on corridor edges. They can
  force a longer loop, but generation validates that every cell can still
  reach the exit, so they never soft-lock you.
- **Torches** 🔥 (level 2+) — a detour that permanently widens your lantern's
  reveal radius for the level (+50 score), filling the minimap faster.
- **Wisps** 👻 patrol from level 2, grow faster each level, and from level 3
  **hunt**: get within their route distance and they path straight at you
  (red, with a "!"). Touch one and you return to the lantern post with a
  **+10 second** penalty and −150 score.
- **Gems** ◆ are optional score (+100 each); the key is +250, clearing a level
  pays 500 plus speed and par bonuses.
- **Chalk trail** — white dots mark where you have actually walked.
- **Fog-of-war minimap** — the map only fills in where your lantern has been.
- **Compass pulse** — 3 charges per level; a gold arrow and dashed sight-line
  point to the key (or to the exit once you hold the key).
- **Sprint** drains stamina. Movement has a 2-deep input queue (tap a turn
  early) and instant mid-cell reverse.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move (smooth, cell to cell; opposite = instant reverse) |
| Shift | Sprint (stamina) |
| Space, or click the maze | Compass pulse |
| Click buttons | Pulse / pause / restart / sound |
| P or Esc | Pause |
| R | Restart run (new seed) |
| M | Mute |
| Enter | Confirm (start / descend / play again) |

Sound is procedural WebAudio (steps, gems, torch, key, gate, wisp, victory) —
no audio files. Add `?seed=7` to the URL for a reproducible run, or
`?shot=play|title|deep|victory&seed=7` for the staged screenshot scenes.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Requires Node 22+ for `serve.ts` / `main.ts`; the game itself is static files
in `game/` (`index.html` + `src/*.js`) and needs only a browser.

## Layout

- `game/src/config.js` — level table (themes, twists), palette, tuning
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/maze.js` — recursive-backtracker generation, braiding, directed
  BFS (one-way turnstiles), key/gem/torch placement, par computation
- `game/src/world.js` — state and rules (movement queue/reverse, hunting
  wisps, fog, torches, par + stars, scoring)
- `game/src/render.js` — themed board floors/walls/chalk, layer composition
- `game/src/sprites.js` — gems, torches, key, exit, turnstiles, wisps, player
- `game/src/hud.js` — header chips, side panel (par pace), buttons, overlays
- `game/src/minimap.js` — fog-of-war minimap
- `game/src/effects.js` — score popups/sparks, pulse arrow, lantern vignette
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — procedural WebAudio synth
- `game/src/shots.js` — deterministic screenshot staging via real walks
- `game/src/main.js` — boot and game loop
- `main.ts` — make.fun entrypoint (copies `game/` + `screenshots/`, writes `dossier.json`)
