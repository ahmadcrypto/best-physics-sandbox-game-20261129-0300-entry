# GRAVITARIA — Bengkel Runtuh

[![Make the best physics sandbox game](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ahmadcrypto/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ahmadcrypto/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A 2D gravity sandbox. Spawn wooden blocks, rubber balls, wheels and metal planks, pin them together with hinges, and build towers and little carts — then test them: blow wind, shake the ground, or turn gravity down to zero and watch the whole thing drift.

The goal beyond free play: stack your parts past the red 4-metre line and hold them there for 5 seconds. A standing tower pays +500 points; the height meter keeps your best.

An entry for the make.fun bounty "Make the best physics sandbox game" ($100, top 50 share), which closes Monday 1 December 2026 at 10:00 WIB.

## How to play

Serve `game/` with any static server, then open `index.html` in a desktop browser:

```sh
python3 -m http.server --directory game 8080
```

Then open http://localhost:8080 in a browser.

- **✋ Tangan (0):** drag any body around.
- **🟫 Balok (1), 🔴 Bola (2), ⚙️ Roda (3), ▬ Papan (4):** click to place; **R** rotates the ghost preview.
- **🔗 Engsel (5):** click two bodies — the second pins to the first, so a wheel can be mounted on a chassis and spin.
- **🧽 Hapus (6):** click a body to remove it.
- **💨 Tiup Angin (W):** a gust pushes everything sideways. **🌋 Uji Runtuh (E):** an earthquake shakes the ground — a fragile tower collapses. **🌍 Gravitasi (G):** cycles Normal → Rendah → Nol.
- **Spasi** pauses · **H** shows the help card.

## How it is built

Plain static files under `game/`, no build step, no network requests: the page, its styles and its ES modules are all local. The art is drawn on canvas and the sound is procedural Web Audio — nothing borrowed. The physics is a small Verlet engine written for this game: bodies are particles tied by distance constraints, so a box is four corners held rigid and a hinge is a zero-length pin.

- `game/src/config.js` — every tuning number: sizes, gravity, timings.
- `game/src/physics.js` — the Verlet engine: particles, constraints, collisions.
- `game/src/parts.js` — what can be built: boxes, balls, wheels, planks, hinges, carts, towers.
- `game/src/challenge.js` — the tower challenge: height, hold timer, score.
- `game/src/render.js` — everything the eye sees, drawn on canvas.
- `game/src/input.js` — mouse, keyboard and the toolbar.
- `game/src/sound.js` — thuds, clicks, wind and the standing-tower chime.
- `game/src/main.js` — boots the sandbox, runs the fixed-step loop, builds the deterministic `?shot=` scenes.

Screenshots are real renders of the game in a browser: `?shot=start` (first parts in motion), `?shot=built` (tower and cart, toolbar visible), `?shot=collapse` (the tower mid-collapse after the quake) and `?shot=flight` (the cart mid-flight off the ramp).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
