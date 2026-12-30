# Updraft

A 3D bird flight, hunting and light survival game in a single HTML file (Three.js, no build step).

Open `index.html` in a browser (it loads Three.js from a CDN, so it needs internet).

## Birds
Pick one on the start screen. Each has its own flight physics, model and diet.

| Bird | Glide | Flapping top | Stoop | Notes |
|---|---|---|---|---|
| Peregrine falcon | ~76 km/h | ~150 km/h | ~315 km/h | Fastest. Best at catching birds. |
| Golden eagle | ~69 km/h | ~115 km/h | ~250 km/h | Heavy and tough. Catches foxes too. Nothing hunts it. |
| Osprey | ~59 km/h | ~115 km/h | ~240 km/h | Fish are worth double. Can't catch birds. |
| Barn owl | ~42 km/h | ~80 km/h | ~160 km/h | Silent: prey and predators notice it late. Very agile. |

## Maps
Each map is 18 km across (five times the original area). Trees are grouped into tiles so only nearby ones are drawn.
- **Green isle:** farmland, forests, sea cliffs. Pigeons, mallards, rabbits, voles, adders, fish, red deer, sheep, grey seals. Golden eagles and foxes.
- **Red canyon:** terraced mesas, strong thermals, one river and an oasis. Doves, teal, jackrabbits, kangaroo rats, rattlesnakes, catfish, bighorn sheep, pronghorn, desert tortoises. Hawks and coyotes. Water is scarce.
- **Frozen fjords:** snowy peaks and deep fjords. Ptarmigan, eiders, arctic hares, lemmings, char, reindeer, musk oxen, ringed seals. Eagles, arctic foxes and polar bears. Cold.
- **Coral islands:** a volcano, jungle and turquoise reefs. Parakeets, whistling ducks, agoutis, anole lizards, boas, reef fish, capybaras, tapirs, sea turtles. Harpy eagles, ocelots and crocodiles.

Ducks paddle on water and burst into the air when you come close. Mice and lizards dart about and vanish into cover
(the barn owl's favourite, worth double). Snakes are a good meal for eagles but bite if you land next to one.
Grazing herds, seals, turtles and tortoises are too big to take; herds bolt and seals flop into the sea when you buzz them.
Polar bears charge a bird sitting on open ground. Crocodiles lurk in warm shallows and lunge at birds drinking or skimming low.

## Online fights
When the game is opened as a shared Claude artifact, everyone who has it open on the same map shares the sky. You see the
other birds with their name and health. Strike someone by flying into them faster than they are going: the harder the hit,
the more damage, and heavier birds hit harder. Knock someone out to score a KO. Your nest is a safe zone. Prey, weather and
predators are still your own; the weather is shared (the first player on the map sets it). Other players also show as blue dots on the minimap. Turn it off with Online: Solo in the pause menu. Hold **Tab** for a scoreboard (knockouts and deaths). Other players' birds show their roll, brake, hover and full body animation, and players who go quiet for 12 s are dropped. It needs people who can open the artifact (signed in, with access) and I could only test it with two local windows.

## Predators (can be turned off)
- **Raptors** circle high. If one notices you, it screeches and stoops at you (red screen edges and a red marker).
  Escape by flapping hard, stooping and keeping your speed, or hiding in a tree or at your nest.
- **Foxes, coyotes, ocelots** stalk and pounce if you sit on open ground. Perches, water and your nest are safe.

## Weather
Changes every couple of minutes: clear, overcast, rain, thunderstorms with lightning, snow and blizzards, heat haze and sandstorms,
depending on the map. Bad weather adds gusts, weakens thermals, thickens fog and chills you. Can be set to always clear.

## Feeling fast
Radial motion blur and colour fringing at high speed, world-space dust and rain streaks that stretch with your real speed,
speed lines, a wider field of view (more when low and fast), camera tuck-in and buffeting, wingtip vapour trails,
spray and dust when skimming the surface, and whooshes when you pass close to trees or the ground.

## Lite mode (old laptops, Chromebooks)
Chosen automatically on ChromeOS and on devices with 2 GB of memory or 2 cores or fewer, or pick **Lite** under Graphics in the
pause menu (the page reloads). It uses half the ground detail, no shadows, grass, bloom, glare or antialiasing, simpler
materials, a lower render resolution that adapts to your frame rate, and shorter detail distances for trees and rocks.
The ground is cut into tiles so off-screen ground isn't drawn. I could not measure real Chromebook frame rates.

## Feathers
Wing, tail and body feathers are drawn individually: asymmetric vanes with a tapering shaft, hundreds of combed barbs, splits, frayed darker tips, bars on falcons and owls, rows of covert feathers on the arm, and overlapping contour feathers on the body. Tail and wingtip feathers are real meshes with a raised shaft and curved vanes. Detail is halved in Lite.

## Bird animation
Birds hold their head steady and track prey in flight; on the ground they look around, preen, stretch and flick the tail,
and walk with a head bob. They crouch before takeoff, drop their legs to land, extend talons on a strike and curl them when
carrying prey. The tail fans and steers, eagle primaries spread and bend, and eyes blink. A sun glare with lens ghosts shows when you look toward the sun (not in Lite).

## Graphics
Height-based fog with warm haze toward the sun, bloom and a light colour grade (High quality), swaying grass near
the ground and trees that move in the wind, a less repetitive ground texture with bump detail, and clouds lit on
their sun side. Graphics quality lowers itself automatically if frames get slow; Low turns grass, bloom and shadows off. Grass and Glow can also be switched off on their own in the pause menu.
Bird wings and bodies have painted feathers; trees sway in the wind and so do their shadows; meadows have flowers.
Water reflects the sky with sun glitter, shows the sandy bottom in the shallows, rolls foam onto sea shores (lakes stay calm)
and grows whitecaps in storms. Cloud shadows drift across the land, and cliffs are textured from the side with rock layers. Clouds are heaped cumulus with lit tops and flat grey bases, under a high layer of wind-combed cirrus.
At high speed the screen edges darken (tunnel vision).
Trees have soft, leafy crowns with branches (pines have drooping branch tiers), houses have windows, doors and tiled roofs with eaves,
the church is stone with arched windows, and high mountain crests are rounded so they don't break into thin fins.
Up close, crowns get leaf clusters and pines get needle tufts. Distant forest tiles switch to simpler trees, which cuts the
island's visible tree triangles from about 25 million to about 5 million.
Animals have a fur shader (darker back, paler belly, fine grain, soft lit edges) and proper anatomy: thighs and shoulders,
slim lower legs, muzzles, rump patches, the fox's black socks and white chest, and a long-necked polar bear.
Birds have smooth, arched wings instead of flat boards, smaller heads with a brow ridge and real-sized eyes, soft plumage
shading, a dark-faced golden eagle with a golden nape, and a barn owl with a tawny-rimmed face.

## Sound
Wind rises with airspeed, with a high whistle and wing flutter in a fast dive. Surf rumbles near the coast, birds sing
over living land (most in the tropics, least in the desert and arctic), and crickets come out at sunset. Rain, thunder,
flaps, catches and close passes have their own sounds.

## Controls
- **Mouse aim (default):** move the mouse and the bird flies toward the white circle.
  Hold **Space** to flap (let go to glide), **right click / Shift** to tuck and dive.
- **Keys:** W/S nose up/down, A/D bank and turn (auto-levels), Space flap, Shift tuck, N fly home to the nest, F hide or show the frame rate (top-right corner), M sound on/off. Keys override the mouse.
- **Touch:** stick to steer, FLAP and TUCK buttons. Gamepads work too.
- Esc (or the II button) pauses and opens settings: steering, help level, survival, predators, weather, time of day, graphics, sound.

## Physics
Lift and drag from angle of attack (with stall), induced drag, wing area that shrinks when tucked, g-limited pull-outs,
flapping thrust, wind with gusts and shear, thermals and ridge lift. Easy mode adds strike homing in the last 70 m,
a bigger catch radius, auto-flare and gentler landings.

## Kill replay
When the peregrine falcon catches anything (bird, duck, rabbit, fish and so on) in a dive (100 km/h or faster), a short slow-motion cinematic replay of the strike plays, then the game cuts back and you keep flying. Any key skips it. It repeats at most once every 20 s, is off while other players are online, and can be switched off in the pause menu (Kill replay).

## Moves, zoom and speed scale
- **Q / E** dodge roll (about 1 s cooldown): a 13 m/s sidestep that makes you untouchable while it lasts. It dodges predator strikes, other players' rams, and gets you out of a tree line.
- **G** bird's-eye view: look out of the bird's face. The camera sits between its eyes and turns exactly with its body, so you see the bank, pitch and rolls it does. You see your own beak at the bottom of the view, and your wingtips at the lower corners (they are drawn a little forward of where they really are, otherwise they sit behind your eyes and never show); flaps and banks move them. The head is held fixed to the body in this view so the beak never drifts. Your shadow is not drawn in this view. Press G again (or use View in the pause menu) to go back to the chase camera.
- **X** brake: also makes banked turns much harder (wings bite the air), so it is your tight-turn and precision-landing tool.
- **X** (hold) air brake: wings flare wide and you slow fast.
- **V** the bird's own move:
  - Peregrine falcon: **power burst**, a short tucked rocket of speed (3 charges, each back after 7 s).
  - Golden eagle: **heavy wingbeats**, three huge beats that climb hard (3 charges, each back after 5 s).
  - Osprey: **hover** (hold), stops dead and holds height. W/S rise or sink, Space creeps forward, A/D turn on the spot. **Hover dash:** tap a direction (or flick the stick) to dart 12 m (3 charges, 5 s each).
  - Barn owl: **silent glide** (hold), prey and predators notice you much later and flapping and wind go quiet. **Ghost swoop:** tap Space (or FLAP) to dart where you aim, still silent (3 charges, 6 s each).
- **Z** zoom: an eye-view scope. The mouse wheel sets ×1.6 to ×12 while zoomed.
- **Speed scale** (pause menu, or **[** and **]** in flight): the world rushes past ×1 to ×2000 times faster than the bird's physics. Off while other players are online. Collisions are checked in short steps, so trees are not skipped, but at the highest settings small things can still be missed.
- At high speed you get wider view, tinted speed lines, stronger blur, a roar and rising whine, shock rings, a vapour cone near Mach 1 and a sonic boom each time your speed doubles past the speed of sound. The speed readout shows km/h and Mach.
- On phones: ROLL, BRAKE, SKILL and ZOOM buttons sit beside FLAP and TUCK.

## Flap boost
Hold flap and you keep getting faster: the longer you flap, the bigger the speed multiplier grows (it doubles every 4 s on Normal, 2 s on Fast, 1 s on Insane, up to ×2000). It shows next to your speed as ×N. Gliding bleeds it off slowly, braking (X) bleeds it fast, and landing or crashing resets it. It stacks with the fixed Speed scale. It is **off by default**: turn it on under Flap boost in the pause menu. It switches off while other players are online.

## Models and the build pipeline (Sculta)
Hard-surface models are authored as text in `assets/src/*.sculta` and built into `assets/models/*.glb` with
[Sculta](https://github.com/wrong-nebula/sculta) (a pure-Rust modeling engine, run through npm): `scripts/build-models.sh`
(or `scripts/build-models.sh house_gable` for one). The built `.glb` files are committed, so the game needs no build step.
Today: gabled and adobe houses (recessed windows, frames, doors, chimneys, roof beams), a stone church and a domed one, and the
striped lighthouse. The game recolours materials by name (`wall`, `roof`, ...) per map and falls back to the old procedural shapes
if a model fails to load. Adding a model: write `assets/src/<name>.sculta`, run the script, add the name to the `loading models`
step in `index.html`, and place it with `instModel(MODELS.<name>, {materialName: colour})`. Publishing the page needs `assets/models/*.glb` as supporting files.

## Terrain, grass and sky (rendering pass)
- **Terrain shadow mask:** the sun is ray-marched across the height grid into a 576² texture (288² in Lite), so hills shade the valleys and the ground, grass and snow all darken in their shadow. It recomputes when the time of day changes.
- **Ground materials:** one tileable detail atlas (R grass clumps, G pebbly soil, B cracked rock). The terrain shader picks the material from the vertex colour and slope, uses triplanar rock on steep sides, and adds large-scale colour variation. Lite uses a two-sample version.
- **Grass:** tufts are three curved blades each, with darker roots, sun backlight and the terrain shadow.
- **Cloud deck:** a high layer of domain-warped clouds with self-shadowing and a silver lining, drawn on a sky dome. It is off in Lite and at quality level 2 and above.
- **Not measured:** real frame rate. The test browser has no GPU.

## Trees and plants
- **Bark:** woody parts get furrows and scabs from a stretched 3D noise (birch gets grey scabbing on pale bark). It fades out beyond about 180 m.
- **Leaves:** leaf cards use a pointed leaf shape with a midrib instead of ovals.
- **New plants:** birch (island), ferns (island and tropics forest floors, shown within 480 m, 220 m in Lite, no shadows) and palms with arched, serrated fronds.
- **Variety:** every tree leans a few degrees off vertical.

## Performance work (versions 62-76)
Measured with my own counters in a software-rendered test browser (no GPU), so these are triangle and call counts, not frame rates. Press **F** in the game to see the real fps.
- **Grass:** three rings (near / mid / far, to 400 m on High, 240 m on Medium, a two-ring version on Lite). Tufts grow in over a ring's outer edge. Each ring is cut into 8 sectors with their own culling spheres fitted to the terrain, so the camera skips the ones behind you. Unused cells exit the vertex shader before any texture or noise work. Rings hide above 130 / 260 / 450 m.
- **Trees and plants:** every tree has its own distance band (leaf cards under 240 m, full model under 700 m, cheap model beyond, a blob or cone beyond 1800 m; ferns full under 100 m and gone past 200 m). Bands are re-sorted when the camera moves 45 m.
- **Terrain:** the 64 ground tiles each keep full, half and quarter detail index lists in one buffer; far tiles use the shorter ones, with skirts under every edge so no cracks show.
- **Shadows:** far tree models never cast; a tile's full trees cast only while a tree in it is within 200 m.
- **CPU:** static meshes and the world group no longer recompute matrices every frame; hidden animals skip theirs.
- **Screen:** High renders at most 1.5x pixel ratio. Auto quality steps down on slow frames and back up after 25 s of easy ones.
- On the island at 8 m up the triangle count in view went from about 5.4M to about 1.9M. Triangles in view are not frame rate.

## Time of day
Morning, Noon, Sunset and **Dusk** (dim blue world, lit windows, stars and a moon; menu: Time of day).

## Desert
Sand gets wind ripples and dune swells in the terrain shader; past the map edge the land fades into haze.

## Flying with your eyes
Pause menu, Steering: Eyes (or "Fly with your eyes" on the start screen). Needs a webcam; video never leaves the computer.
- **Tracker:** MediaPipe in a worker gives landmarks. `eyeEngine` turns them into geometry in centimetres (iris against eye corners, head position and direction) plus an 18x12 grey picture of each eye. `eyeFit` is a ridge regression over both, solved through the samples.
- **Calibration (about 40 s):** 12 dots, a head turn, then a moving dot. The delay between dot and eyes is measured from the data. Each dot is scored by a fit that never saw it. "Quick check" (5 dots) bends a saved calibration to a new seat. Live hints say what to fix (light, distance).
- **Steering (`gazeSteer`):** only a held look steers (`gazeFix`), averaged in world space. While flying nearly straight the leftover sideways error is learned away. Look up to flap, steeply down to tuck, stare at prey to lock on, wink to dodge.
- **Safety:** looks ahead for ground, trees, roofs (and arches and floating islands in Birdwatch) and takes the nearest opening.
- **Head steering:** "Steer with my head instead" needs one second of set-up and is steadier.
- Tests: `tools/eye/README.txt`.

## Speed and graphics levels
- Levels: Ultra, High, Fast (`low`), Lite and Luca (called `potato` in the code and saved settings). Lite and Potato are built differently from the start (`LITE`, `POTATO` near the top of `index.html`), so switching to or from them reloads the page. `POTATO` also sets `LITE`.
- Auto runs `speedTest()` once and keeps its pick in `updraft.auto`. `monitorQuality` steps down fast and up slowly; a step up that fails is not tried again. Lite and Potato are changed at the next visit, never in mid-flight. A level picked by hand never moves.
- The speed test's limits are estimates. They have only been run on a computer without a graphics card.
- Plants: `PF`, `pfFill` and `updateTreeLod` draw every nearby plant of a kind together and only those in view. Potato draws all far trees in one go (`PF.one`).
- Birds are sewn into three skinned meshes (`sewBird`). Village parts are joined by `mergeStatic`; Potato paints them into one mesh per plot.
- Meshes and textures give up their copy in memory once they are on the graphics card (`upOnly`, `upOnlyTex`), so don't read them back later.
- Cloud pictures are baked: run `scripts/bake-clouds.js` after changing `scripts/clouds-march.js`.
- Map building runs in 24 ms slices (`inSlices`); build steps may be generators.
- The Debug panel has a 30-second benchmark with a Copy button.

## Ultra: a world that answers the bird
Only on the Ultra graphics level (`qual.ultra`); every other level is untouched. The design and what is ticked off is in `ULTRA_UNREAL.md`.
- `src/film.js`: sky as an HDR light source, surface normal and roughness maps made from noise, light through fur, snow and leaves, motion blur, colour grade.
- `src/air.js`: one shared air field. Each downstroke sends a gust (`airPulse`) that plants, dust, snow, leaves and water all read, in shaders (`airBend`) and in script (`airAt`). It also keeps the wake that cuts holes in clouds.
- `src/grip.js`: carried prey hangs from the talons. Every joint is a spring pulled by gravity, turns, wingbeats and airspeed; the body bends over the grip; snakes are ropes; the bird sinks, swings its legs and beats harder with the load.
- `src/alive.js`: the bird itself. Steady head, blinking, wetness and shaking dry, feathers that ruffle and bend, a different character per species.
- `src/notice.js`: small flocks that flush in a wave, butterflies, tracks in sand and snow, fish shapes under clear water. Looks only: nothing here can be hit or caught, and it never uses the seeded `rand()`.
- `src/lens.js`: one pass in the final picture (`#define LENS`) for puddles, runoff, dawn mist, heat shimmer, slow focus and exposure and drops on the glass, plus the sprung camera (`lensCam`) and breath in the cold.
- `src/sound.js`: wingbeats, leaves, grass, sand, water, wind in the ears, flocks and canyon echo, each driven by the same numbers as its picture.
- Film it: `bash tools/film3.sh out.png 4 "name map tod scene frames dt bird"`; scenes are in `tools/strips.js`.

## FPV flight and wallpaper recording (`src/pilot.js`)
- **FPV flight** (setting `flight`, J in free flight): nothing levels the bird, guards it from stalling or helps it strike. The body has momentum (`FPV.wp/wr/wy`), only airflow turns it, and the nose is pulled toward the way it is going, so turns are limited by lift, slow flight goes soft and hard pulls stall. Views are the player's choice: chase (level, `fpvLook`), bird's eye, or `roll` (fixed to the bird); G steps through them. It branches off inside `physicsStep` (`fpvTurn`), so air, weight, wings and moves are the same, and computer birds never use it (`fpvOn` is false while `HFL.bot`). Mouse and arrows pitch and roll, A/D yaw, W flap, S brake; gamepad in drone mode 2. In matches the move keys pitch and roll and the mouse only aims.
- **Wallpaper** (K, or the pause menu): while you fly, `recFrame` only notes the bird, its pose, nearby animals and other players (3 to 30 s). On stop, `flmPlan` picks a shot about every 4 seconds from `FLM_SHOTS` (track, front, wing, crane, flyby, wide), scoring each for blocked views, sunlight and variety, and slows the film around a catch. `filmFrame` then replays the flight in real time from those cameras, records it (up to 1920 wide, no menus or markers) and fades the opening over the end, so the last frame is the first. `filmRestore` puts everything back. MP4 where the browser can, otherwise WebM. Saving uses the page's `downloads` capability; a page cannot set a desktop wallpaper itself.
- Test: `node recfly.js <out dir>` (keys, mouse, recording, film and a stand-in save); `node filmtest.js <out.mp4> <quality> <map> <seconds> [bird]` films a set flight and lists the shots.
