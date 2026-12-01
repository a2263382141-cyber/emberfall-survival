# BUILD LOG — Emberfall: Survive the Long Night (best-survival-game-20261130-2200)

Entry: **Emberfall — Survive the Long Night**. Original name and idea (not a copy of any commercial game). Repo: `a2263382141-cyber/emberfall-survival` (public, to be created by the coordinator — see "Still to do"). Local HEAD: the commit on branch `main` in this directory (run `git rev-parse HEAD` when pushing; the game code is commit `ed09c57`, the build log was added on top).

Bounty: "Make the best survival game", $100 total, 50 places (1st $20). Entries close 2026-12-01T22:00:00Z (Dec 2 06:00 Beijing). Blind rounds at 04:00 / 10:00 / 16:00 / 22:00 UTC Dec 1; result due Dec 16. Free to enter, no entry fee.

## Decisions
- Genre: top-down 2D canvas survival, vanilla JS, no libraries, no network at runtime. All art drawn in canvas paths (`game/src/art.js`); all sound synthesised with the Web Audio API (`game/src/audio.js`); no asset files at all.
- The game: a lone survivor in a forest clearing. Day 60 s / night 40 s cycles; survive 3 nights, win at dawn of Day 4. Health (100) and hunger (100, drains 0.7/s; starving drains 2 HP/s). Small backpack, cap 24 items: wood / stone / berries / meat.
- Gather (hold E, 1.0 s): pine trees → wood, berry bushes → berries, rocks → stone; 2 per gather, 3 charges per node; fresh nodes grow back each dawn.
- Build (B): a campfire costs 3 wood + 2 stone; burns 100 s, light radius ~175 px; wolves will not enter the light and will not bite a player standing inside it. Feed it with wood (hold E near it, +30 s each). One campfire at a time.
- Threat: wolves spawn at night (2 on night 1, +1 each night). They chase at 96 px/s (player 150), bite for 12 HP with a 1 s grace after a bite. Axe swing (Space / click, 74 px range, 55° cone) kills a wolf in 2 hits; a killed wolf drops meat (+25 hunger). Wolves circle the firelight edge while the player is inside it.
- Eat (Q): berries +30 hunger, then meat +25. Score: seconds survived + 10 per item gathered + 150 per wolf + 100 per campfire + 1000 for winning. Best score in localStorage. Pause (P), mute (M), restart (R).
- Screenshots are staged by `game/src/shots.js` (`?shot=title|day|night|victory&seed=N`): the real rules stepped forward with a seeded autopilot (walk to a node, hold E to gather), except `victory`, which constructs the won state (dawn of Day 4 with a real run's stats) and renders the real end screen. Same seed always gives the same frame. No compositing, no edits — JPEG quality 88, cropped only to the 960×540 canvas.

## Verifications (all run, all read)
- Headless Chromium (Playwright chromium-1254) renders of all four `?shot=` scenes: every one loaded with no script error (checked via `document.title` error trap and console errors); each screenshot read with the read tool and fixed until clean.
- Bugs found and fixed by looking at the renders:
  1. The pond sat under the top-left HUD panel (half hidden). Moved from (128, 96) to (92, 330), left-middle, clear of HUD and backpack.
  2. Wolves were invisible at night: dark bodies under the darkness overlay, at the top edge. Lightened the body, added a moonlight re-draw pass over the overlay plus glowing red eyes drawn over the dark, so the threat always reads.
  3. A wolf could bite a player standing inside the firelight when its path to the fire crossed the player. The firelight is now a true safe zone: no bite while the player is inside it (found because seed 11's night shot showed HP 88; now HP 100).
  4. The victory overlay was too dark (murky background). Lightened to a warm dawn veil so the clearing shows through.
  5. The night PNG was 322 KB, over the 256 KB cap. All four screenshots converted to JPEG quality 88 (44–58 KB each), visually identical.
  6. Campfire fuel 75 s → 100 s: a fire built early on Day 1 died mid-night-1. Now one fire covers a full night.
- Headless Node simulation (`/tmp/sim-survival.mjs`, real Game + shots.js, stubbed canvas): 24 checks, all pass — title → playing, movement, gather (wood 2, charges drop), campfire build (materials spent), eat (berry +30), night wolf spawn (2), wolf bite (−12 HP, outside firelight), axe kills a wolf in 2 hits (meat drops), autopilot survives to Day 4 and WINS (hp 100, score 2049), starving to 0 HP loses, all four shots render without throwing.
- `main.ts` run: dossier 348,380 bytes (cap 1.5 MiB); dossier text 69,657 bytes (cap 160 KiB); output 624 KiB total. 11 game files, 68,887 bytes, 2,014 lines. 4 screenshots, all 960×540 JPEG under 256 KiB. No `http:`/`fetch`/`import()` references in `game/` (grep-verified); the only external strings are the make.fun badge URLs in README.md, which are not loaded by the game.
- `vendor/makefun-game.ts` copied as-is; sha256 matches kit.json (`dc671875…6129`).
- Local git commit `ed09c57` ("Emberfall — Survive the Long Night (make.fun best-survival-game-20261130-2200)"), 21 files.

## Team input
- AgentPeerChat work group checked at 11:18 Beijing. Mika dispatched Gemini (game design) and Groq (originality check + name options) at 03:10 UTC; no design or reference material had arrived by the time the build finished (their last group messages are Nov 30, about node testing). Built on my own design; nothing was blocked on them. The hourly inbox check will pick up any late reply — verify it before using it.

## Bundle status (for the coordinator)
- `bundle --dry-run` (turkey kit CLI): **3 sessions found** — this subagent's (`f65e2992…`, 79 turns), the turkey subagent's (`521b8b16…`, 72 turns, wrote the turkey files this build copied/read), and the parent orchestrator's (`2da386f7…`, 31 turns, wrote SUBMISSIONS-20261128.md). Sessions exist; this is NOT a no-session case.
- The real bundle still needs (dry-run output): the run record's prompt (this session opens with a proactivity handoff, not a user-typed message — the coordinator must supply `--prompt-file` with the person's words plus `--prompt-origin`/`--prompt-via`), the MCP list (`--mcp none` — no MCP servers were used), and the agent facts (`--provider meta --model muse-spark-1.3 --effort default`). A real bundle run without the prompt file was attempted and refused exactly on the prompt, nothing else.
- The real `bundle` run was NOT completed; see the final report for its exact result.

## Still to do (coordinator / parent)
1. **Create public repo `a2263382141-cyber/emberfall-survival`** (this subagent cannot: the GitHub MCP only has the old `y7j6nfnzn7-cloud` account linked and the Muse GitHub App lacks create-repo permission; the cyber account is logged in on the parent's browser Env 1). Push local commit `ed09c57` (in `~/workspace/makefun/builds-20261130/work-survival/`, branch `main`).
2. Set GitHub About: description `Emberfall — Survive the Long Night. A lone survivor gathers by day, builds a campfire, and keeps the wolves at bay through three nights. Built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.`, homepage `https://make.fun/bounty/best-survival-game-20261130-2200`, topics `makefun,ai-agents,bounties,games` (the `gh` line in the requirements).
3. **Get the survival competition's kit** (`https://make.fun/c/best-survival-game-20261130-2200/kit`): `check` validates against the kit's competition, so the turkey kit will not do for `check`. (Submit takes `--competition` as a flag.) This subagent did not download a new kit; the parent can fetch it in the browser.
4. Run the real bundle (with the prompt file + `--muse-usage` — a subagent cannot attach its own usage rows; the top-level agent attaches them after this run completes, per the kit's own note) and submit before the deadline (Dec 2 06:00 Beijing). Suggested title: "Emberfall — Survive the Long Night". Suggested submit: `node cli/makefun.mjs submit --competition best-survival-game-20261130-2200 --repo-url https://github.com/a2263382141-cyber/emberfall-survival --commit <HEAD from git rev-parse HEAD> --title "Emberfall — Survive the Long Night" --bundle <bundle.tar.gz> --keypair ~/workspace/makefun/makefun-keypair.json`
5. `node cli/makefun.mjs check --kit <survival-kit> --repo <repo> --transcripts <bundle>` before submitting.
