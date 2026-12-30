# Updraft (bird-game/)

Three.js bird simulator with a hero-shooter mode called Birdwatch. One page, no build server. Live at https://claude.ai/artifact/JbYtEGohpGEhDpSdkxfNjH (public). Released versions are logged in `bird-game/OVERNIGHT.md`.

## Save usage
- `bird-game/index.html` is 1.6 MB with very long lines. Never read it whole. `grep -n "^function name" index.html | cut -c1-200`, then `sed -n A,Bp | cut -c1-400`.
- Don't read the reports or `OVERNIGHT.md` in full (`tail -20 | cut -c1-300`). `README.md` has a section per system: grep its headings first.
- Work alone unless the user asks for agents. Look at one contact sheet (`tools/sheet.py`) instead of many screenshots.
- Batch related edits, then test once. Print only the last lines of test output.

## Where things are
- `src/*.js`, `src/heroes.css`, `src/heroes.html`, `src/theme.css`: edit here, then run `python3 scripts/build-heroes.py`, which writes them into `index.html` between markers. Never edit those blocks in `index.html`; the next build overwrites them.
- Everything else (flight, terrain, water, birds, weather, free-flight menus) is edited in `index.html` itself.
- Birdwatch: `heroes_sim` rules, `heroes_bots` computer players, `heroes_view` looks and sound, `heroes_ui` menus, `heroes_net` online, `heroes_fly` your flight, `heroes_perks` upgrades, `heroes_eggs`/`heroes_escort`/`heroes_modes` modes, `heroes_new` Snare and Squall, `heroes_team` pings and orders. The first line of each file says what it holds.
- `src/pilot.js` FPV flight and wallpaper recording.
- `src/land.js` landforms, `src/moves.js` abilities, `src/hunt.js` hunting, `src/trials.js` timed trials.
- `assets/src` Sculta models, built by `scripts/build-models.sh`.

## Testing (bird-game/tools)
Run `bash tools/setup.sh` once per container and `export NODE_PATH=$(npm root -g)`. There is no graphics card here: the browser draws at 1-3 fps, so frame rate and feel can't be judged. Say so instead of guessing.
- After any edit: `bash tools/syn.sh` (syntax, seconds).
- Smallest useful test: `node reg.js lite` (also med, surv, sw, hunt, phone), `node net.js`, `node keys.js`.
- After touching any shader: `node shaders.js [levels] [maps]`. A shader that fails to build draws nothing and gives no error, and Lite uses its own fallbacks.
- Before a release: `bash rel.sh <frozen copy inside tools/> <outfile>`; speed against an older copy: `relq.sh <new> <old> <outfile>`.
- Speed work: `node bench.js <map|all> <potato,lite,low,high> [match] [who]` (cost per frame), `load.js` (load time, run it alone), `maps5.js`, `maplong.js` (memory over map changes), `heapdiff.js` (what grew), `texleak.js`, `hot.js` (script time and throwaway memory), `objs.js` (biggest things drawn), `auto.js` (Auto quality and benchmark), `textour.js` (most textures held on a tour). Numbers: `tools/bench_v179.txt`, `bench_v185.txt`. Pictures before and after: `views.js`, `birds.js`, `vsheet.py`.
- Balance: `balq.sh <copy> <tag> <n> <seed>` then `python3 rates.py <tag>`. Aim for every hero at 47-53%.
- `GAME_DIR=<folder>` tests another copy. "vertexColors" warnings are harmless. At most 2-3 browsers at once.

## Rules
- Free flight and matches share the same flight physics and controls. Only Longshot hovers.
- Heroes, names and sounds are original; copy nothing from other games.
- Before publishing: freeze a copy, pass the release checks, wrap with `tools/wrap.py`, check the page for private details, then publish only `index.html` to the same artifact (keep its other files).
- Push only to the working branch. No pull request unless asked.
