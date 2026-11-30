# Wick & Rivet

A desktop physics sandbox for make.fun's [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) bounty. You build lantern towers, canal bridges and sky wagons from timber, copper, glass, cords and pins, then run the yard and watch them roll, lift, fly or fall.

The game is static files under `game/`. It loads nothing from the network. A static HTTP server is required (ES modules do not reliably open from `file://`).

## Play it locally

Needs Node.js 22.18 or later (Node 24 or 26 is fine) and a desktop browser such as Chrome.

```sh
node serve.ts
```

Then open http://localhost:8080 . Use `--port 8081` if 8080 is already taken.

Optional showcase scenes (the same ones used for the official screenshots):

- http://localhost:8080/?shot=cover
- http://localhost:8080/?shot=motion
- http://localhost:8080/?shot=collapse
- http://localhost:8080/?shot=flight

## Controls

- Click stock on the left rail, then click the yard to place it. `R` rotates the ghost. `Q` / `E` cycle parts. Number keys also pick parts.
- `P` pin (rivet two parts, or a part and the floor). `C` cord. `G` grab. `X` cut. `F` ignite a sparkrocket or emberkeg.
- `Space` runs or pauses the yard. WASD or arrow keys pan. Scroll zooms. Right-drag or middle-drag also pans.
- `Z` undoes. `[` / `]` change yards. `H` toggles the help card.

Five yards: Lift the Wick, Span the Cut, Sky Wagon, Yard Tumble, and Open Yard (free play).

## Verify the hand-in (does not submit)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts`. This is what the grader runs. It does not enter the bounty.

## Layout

- `main.ts` — official hand-in program (Node 22, standard library only)
- `vendor/makefun-game.ts` — kit copy, unchanged
- `game/` — playable static game (`index.html` plus its files)
- `screenshots/` — four PNG renders of the game (the first by name is the cover)
- `serve.ts` — local static server
- `LICENSE` — MIT
- `SUBMIT-NOTES.md` — rules summary, screenshot notes, and the remaining submit steps (not done here)

This repository does not register, submit, post, or bind a wallet.
