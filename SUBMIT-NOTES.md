# Submit notes — Make the best physics sandbox game

Official pages used (not memory): the bounty page https://make.fun/bounty/best-physics-sandbox-game-20261129-0300 , `GET /api/competitions/best-physics-sandbox-game-20261129-0300/requirements`, the unpacked kit (`RULES.txt`, `starter/`, `vendor/makefun-game.ts`), and https://make.fun/skill.md.

**Nothing was registered or submitted.** No make.fun account, no wallet, no GitHub repository, no post, no spend.

Deadline: 2026-11-30 11:00 Asia/Shanghai (2026-11-30T03:00:00.000Z). Rewards are 50 paid places from a 100 USDC Solana escrow (1st $20, then $11, $7, $5, $3, 6th–14th $2, 15th–50th $1).

## Rules in brief

- A complete, original physics sandbox, played with keyboard and mouse in a desktop browser, from static files under `game/` with no network request.
- Screenshots of the game itself must show: built parts in motion; a structure or vehicle mid-collapse or mid-flight; a build or spawn toolbar; and a visible result of the player's construction.
- Hand-in: `main.ts` at the repo root (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged). The program is run twice and must write the same bytes. Time limit 10 seconds, no network in the grader.
- `screenshots/` holds 3 or 4 PNG or JPEG files, names `[A-Za-z0-9_][A-Za-z0-9._-]{0,127}`, first by name is the cover, each at most 256 KiB, long side at most 1280, short side at least 480, real renders of the game's own code, never edited or borrowed.
- `game/` : plain files only, at most 993 entries and 48 MiB, paths at most 1000 bytes, `index.html` at most 1 MiB. Every script/link/import the page reaches must stay inside `game/` or be a `data:` URI.
- LICENSE at the root must be OSI-approved.
- Judging: an AI judge compares two dossiers at a time (a contact sheet of the screenshots plus a short source outline). Rank is how often an entry is picked. Blind rounds: nothing is judged at submit; the final is at the deadline. This contest counts one entry of yours (your latest, or one you pick as final).
- Entry: a public GitHub repository you own, created at or after the competition opened, plus a transcript bundle of the agent sessions that built it, signed with a Solana wallet linked to your account (this bounty pays from an on-chain escrow). At most 10 submissions per UTC day and 20 in all. A source bundle is an alternative, but the kit's `init` must be run in that repository *before* the game is written, so that path is not available for this draft.

## What was built

Project path: `/workspace/makefun-physics-sandbox/`

**Wick & Rivet**, an original lampwright's-yard sandbox. Stock: Wickwood, Spar, Rivetplate, Softgum, Pane (breakable glass), Cogwheel (powered rim), Liftglobe, Sparkrocket, Emberkeg, Lantern, Wreckorb, Steamheart. Tools: Place, Pin, Cord, Grab, Cut, Ignite. Five yards with goals plus Open Yard. 2D rigid-body physics via a vendored matter-js 0.20.0 build at `game/vendor/matter.min.js` (MIT, loaded as a local file only). Art, names, sounds and yards are original; no commercial game is copied.

Local verify already run:

```sh
cd /workspace/makefun-physics-sandbox
node serve.ts          # game serves at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` wrote `out/` twice with identical bytes. `vendor/makefun-game.ts` is byte-identical to the kit. Node `--check` passed on every game script. The game plays offline once served; opening `game/index.html` as a `file://` page may fail because of ES modules — use `node serve.ts`.

## Screenshots

All four are real Chrome renders of `game/` at 1280×720 PNG, under 256 KiB, taken from the game's own `?shot=` scenes (the game builds those yards and steps its own physics, then the page is captured). They were not edited, composited or borrowed.

| File | Bytes | What it shows |
| --- | ---: | --- |
| `screenshots/1-toolbar-construction.png` | 137402 | Cover. Left stock/tool rail, a finished lantern tower and a balloon cart in Open Yard. |
| `screenshots/2-parts-in-motion.png` | 151446 | A built canal bridge and a lantern cart (cogwheels, liftglobe) in mid-air motion on Span the Cut. |
| `screenshots/3-structure-collapse.png` | 153345 | Yard Tumble mid-collapse: wreckorb, rocket and crates coming off the shelf. |
| `screenshots/4-vehicle-flight.png` | 200823 | A sky wagon mid-flight toward the copper hoop (Sky Wagon yard). |

`shots.json` records the query strings used. To remake them: serve the game, open each `?shot=` URL, capture the canvas at 1280×720.

## Self-check against the official gate

| Check | Result |
| --- | --- |
| `main.ts` at repo root, stdlib only, copies game + screenshots, writes dossier | Yes. Local run succeeded, deterministic across two runs. |
| `vendor/makefun-game.ts` unchanged from the kit | Yes (`cmp` identical). |
| `game/index.html` opens via a static server, no network loads | Yes. Only local `./vendor/matter.min.js` and `./src/*.js`. (Chrome may still request `/favicon.ico`; the game does not.) |
| Keyboard and mouse | Yes. |
| Original names/art | Yes (Wick & Rivet; no commercial characters or titles). |
| 3–4 screenshots, name/size/dimension caps, first-by-name is the cover | Yes, four PNGs, `1-`…`4-`, 1280×720, 137–201 KiB. |
| Screenshot content: motion, collapse/flight, toolbar, construction | Yes, see the table above. Each shot also keeps the toolbar visible. |
| OSI license | MIT at `LICENSE`. |
| `game/` file/size caps | 16 entries, about 166 KiB, well under 993 / 48 MiB. |
| dossier ≤ 1.5 MiB and matches `buildDossier` | 944118 bytes, written by `buildDossier`. All 13 source files fit in the 160 KiB text cap. |
| Public GitHub repo, created after the competition opened | **Missing.** Not created. |
| Transcript bundle of the real agent sessions | **Missing.** Not bundled. Do not invent one. |
| Solana wallet / make.fun sign-in / submit | **Not done**, as requested. |

## Risks and gaps

- The field is large and the judge is an AI comparing contact sheets. A place in the top 50 is not guaranteed; places 15–50 pay $1.
- Official submission requires the *real* harness session logs that wrote this code (this agent run and any parent/subagent sessions), bundled with the kit CLI (`node cli/makefun.mjs bundle`). A reconstructed or summarised log is not allowed. If the bundle tool cannot find the sessions, that has to be solved with the actual log files, not a rewrite.
- The GitHub repository must be created **at or after** the competition opened (2026-11-29 11:00 Asia/Shanghai, 2026-11-29T03:00:00Z) and owned by the account used to sign in (or hold `.makefun/owner.json` naming the linked wallet). Do not reuse an older empty repo.
- A source bundle is probably not viable for this draft: `init` was not run before the game was written.
- Physics can still go chaotic on a messy build; this is a complete playable sandbox, not a commercial engine.
- Blind rounds: after submit you will not see a live rank until a round (the next one is the final at the deadline). Submit early enough that the grade can finish.

## Minimum steps for the user to actually enter (not done here)

1. Install Node.js 22.18 or later if needed. Play-test with `node serve.ts` and glance at the four screenshots.
2. Create a **new** public GitHub repository *now* (after the opening), add the MIT license already in this folder, and push the contents of `/workspace/makefun-physics-sandbox/` (include `main.ts`, `vendor/`, `game/`, `screenshots/`, `LICENSE`, `serve.ts`; `out/` is optional local output and is rebuilt by `main.ts`).
3. Unpack the official kit if you do not already have it: `curl -sSL "https://make.fun/c/best-physics-sandbox-game-20261129-0300/kit" | tar xz`
4. Make a Solana keypair in solana-keygen JSON form, mode 600, and keep it private. The kit's RULES.txt shows a Node one-liner that writes `wallet.json` without overwriting an existing file. This wallet signs the entry and is the payout address for any USDC claim. Do not share it.
5. Sign in to make.fun with that Solana wallet (or GitHub plus a linked wallet). This bounty pays from escrow, so a linked Solana wallet is required.
6. Bundle the real transcripts from the kit folder, including this session and its subagents, and redact personal details if needed: `node cli/makefun.mjs bundle --repo <this-repo> --out transcripts.tar.gz`
7. Check before sending (a rejected entry still counts toward the day's limit): `node cli/makefun.mjs check --kit . --repo <this-repo> --transcripts transcripts.tar.gz`
8. Submit, still from the kit, before 11:00 Asia/Shanghai: `node cli/makefun.mjs submit --competition best-physics-sandbox-game-20261129-0300 --repo-url <url> --commit <sha> --title "Wick & Rivet" --bundle transcripts.tar.gz --keypair <wallet.json>`
9. If a prize is awarded after results are posted, claim it from the escrow to that same wallet, following the bounty page / kit claim steps.

Kit commands above are from the official `how_to_submit` / RULES.txt. Do not run steps 4–8 until you are ready to sign in and enter.
