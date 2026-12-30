# Overnight log (graphics loop)
One item at a time: change, test, commit, publish. Bugs I couldn't fix in two tries are listed under "Open issues".

## Done
- v61 Trees: tall narrow poplar added on the island; oak crowns now range from narrow to wide, so forests mix more silhouettes.
- v60 Efficiency: bloom/post render target uses 2x MSAA on touch and high-DPI screens (4x elsewhere).
- v59 Efficiency: shader warm-up step at the end of loading (renderer.compile with hidden objects shown), so first-use compile hitches move into the loading screen. Load time unchanged here; the real effect needs a real GPU to judge.
- v58 Terrain: blue sky fill on slopes facing away from the sun (they were near-black at sunset).
- v57 Herd animals (deer, sheep, capybara...): one longer body ellipsoid with chest and haunch tucked inside, so the boxy seams are gone. (Fox and rabbit looked fine in close-ups; the models critic's 'snowman' note holds for the herd, not the fox.) Also corrected: the rendering critic's 'Lite gets no speed effects' is wrong, Lite already has the wider field of view and speed lines; only the blur is off.
- v56 Efficiency: auto graphics quality can now step back up after a dip (needs 25 s under 12.5 ms/frame, locks if it drops again within 40 s). Terrain blends into haze near the world edge and far water melts into fog.
- v55 Lite: forests thinned to 65%, boulders to 50%, no ferns. Island Lite went from about 2.0M to 1.3M triangles per frame, desert Lite about 1.0M (counted by my own script, in the frustum; real fps still unmeasured).
- v54 Falcon: wing blotching and softer feather-row lines, cream cheek and softer head (less panda); shadow map snapped to whole texels so shadow edges stop crawling; rock lookups hoisted out of the divergent branch.
- v53 Mountains: procedural rock (block tones, broken cracks, wandering strata that fade with distance, grain only up close) and a ragged snow line on the island (480 m) and fjords (230 m). Lite gets a plain height-based snow tint.
- v52 Clouds: cumulus sprites redrawn from a noise density field with sun-side lighting and ragged edges (320 px tiles, 192 in Lite).
## Open issues
- Desert map edge: terrain fades to haze but the sea beyond the edge still reads as a dark band with a hard horizon line (two attempts: terrain edge fade, far-water haze mix; neither removed it). Cosmetic, only visible near the world edge. Look at how water is drawn past the terrain edge (`outside` height in desertHeight) next.


## v62 Grass cover on all four maps
- Three grass rings (near/mid/far, up to 400 m on High, 240 m on Medium) instead of one 64 m patch. Each ring has its own tuft model (4-blade, 3-blade, 3-triangle) and grows in over its outer edge, so nothing pops.
- Length classes: lawn, meadow and tall grass in patches from low-frequency noise. Tropics grass is 1.35x longer, desert 0.6x, arctic 0.5x.
- Desert and arctic get sparse dry tufts on sand and tundra (colour-based density, `B.grass`).
- Speed: each ring is split into 8 sectors with their own bounding spheres (camera culls the ones behind you), unused cells exit the vertex shader before any texture or noise work, terrain height is sampled once, rings hide above 130/260/450 m. Bird downwash bends near blades.
- Lite and quality level 2 still have no grass. Real frame rate is unmeasured; the new rings add ~88k instances on High.
- v63: grass sector culling spheres are now fitted to the terrain under each sector (centre and corners) instead of +130 m padding. In-frustum grass triangles on the island at 8 m: 730k -> 509k (my own counter, `t111.js`). Total in-frustum there is ~6.9M (terrain 2.6M), so terrain is still the main cost.
- Efficiency findings (no code change): the terrain is already cut into 8x8 tiles that are frustum-culled, and my earlier "terrain 2.6M triangles" figure was a bug in my counter (it recomputed each tile's bounding sphere from the whole vertex buffer). Real in-frustum numbers on the island at 8 m: terrain ~1.07M, grass ~0.51M, instanced trees/plants ~3.7M of ~5.4M total, in 343 draw calls. Trees and plants are the biggest cost, not terrain.
- Tried 600 m tree tiles instead of 1200 m: instanced triangles -20% but draw calls 343 -> 658, so reverted (draw calls cost more than triangles on weak GPUs). Tried hi-LOD distance 700 -> 480: no change in this view, reverted.
- Idea not done: per-type view distance for small plants (ferns already 480 m) and an even cheaper mid-distance tree model.

## v64 Per-tree level of detail
- Found why the earlier tree LOD barely worked: the near/far swap was decided per 1200 m tile using distance minus the tile radius (~850 m), so almost every tile near you drew every tree at full detail plus leaf cards. Now each tree sits in its own distance band: leaf cards under 240 m, full model under 700 m (320 Lite), cheap model beyond. Ferns: full fronds under 140 m, a 6-frond rosette to 480 m. The bands are re-sorted when the camera has moved 45 m; tiles wholly beyond a band are skipped.
- Island, 8 m up: instanced triangles in view 3.71M -> 2.65M, total 5.36M -> 4.30M, draw calls 343 -> 349 (my counter, no GPU). All maps and Lite load clean; survival passes.
- Risk: a band edge can pop a tree between models when it re-sorts (up to 45 m late).

## v65 Far trees and ferns
- Third tree model for trees beyond 1800 m (900 m in Lite): one blob or one cone (36-60 vertices), per tree like the other bands.
- Ferns were the largest single cost (about 9k in view at 204-612 triangles each, 1.8M triangles): now a lighter 5-frond rosette from 100 m, gone beyond 260 m (60 / 140 m in Lite).
- Island, 8 m up (my counter, no GPU): instanced triangles in view 3.71M -> 1.52M; total 5.36M -> 3.13M; draw calls ~394. All maps and Lite load clean.
- Risk: distant ferns vanish at 260 m; the ground texture and grass carry the colour there.

## v66 Terrain level of detail
- Each of the 64 ground tiles keeps three index lists in one buffer (every vertex, every 2nd, every 4th) and a draw range picks one by distance: full under 2000 m, half 2000-5000 m, quarter beyond (Lite 1300 / 3200 m).
- Cracks: a 70 m skirt hangs under every tile edge (extra vertices copied from the edge, wound to face outward), at the same stride as the tile, so a coarse tile next to a fine one shows ground in the gap. Checked on island and fjords horizon views: no sky holes.
- Island, 8 m up (my counter, no GPU): terrain triangles in view 1.03M -> 0.23M; total 3.13M -> 2.33M (from 5.36M at the start of the efficiency work). All maps and Lite load clean; survival passes.
- Risk: far mountain silhouettes get slightly faceted; the cut-over distances are guesses, not measured on a GPU.

## v67 Lighter ferns
- Far fern rosette cut to 4 fronds of one segment (about 24 triangles), visible 100-200 m (Lite 60-110 m). Island, 8 m up (my counter): total triangles in view 2.33M -> 1.94M, down from 5.36M before the efficiency work. All maps and Lite load clean.

## v68 Grass in Lite mode
- Lite (Chromebooks, weak devices) now draws grass: a near ring to 45 m (1.6 m spacing) and a mid ring 30-110 m (3.2 m spacing), no far ring. Island loads in about 4.7 s in Lite (was about 3.7-4.2 s); desert and tropics clean. Level 2 ("Fast") still has no grass. Cost on a real Chromebook is unmeasured; the Grass switch in the pause menu turns it off.

## v69 Desert edge fixed
- The dark-sea band beyond the desert edge was the sea plane showing past the map edge (desert land continues at +40 m). A flat ring in the scene fog colour now sits just under the land height from the map edge outward, so the edge fades into haze at noon and sunset. The earlier two failed attempts (terrain fade, water haze mix) are left in; they are harmless. Closes the open issue.

## v70 Fewer matrix updates per frame
- The scene has ~13,000 objects and three.js recomputes every one's matrix every frame, including animals hidden beyond their view distance (~100 animals x 70-110 parts). Now: the world group, terrain tiles, water, tree tiles and buildings are flagged as not moving (`fixed()`), and animals skip the update entirely while hidden (`lazy()`).
- Measured per `scene.updateMatrixWorld()` call on the island: 2.49 ms -> 1.09 ms on this machine (a faster CPU than a Chromebook, so the real saving there should be larger). Catch, survival and multiplayer tests pass; all maps and Lite load clean.
- Risk: anything moved later inside the world group without being an animal or flagged static still works (only the group itself and the flagged meshes are static). A new static mesh added to the world should go through `fixed()`.

## v71 Render resolution cap on sharp screens
- High quality used to render at the screen's full pixel ratio up to 2 (a Retina laptop draws 4 pixels per CSS pixel). Capped at 1.5, which is 56% of the pixels at ratio 2 and the same as before at ratio 1-1.5. The auto quality still steps down from there. Untested on a real high-DPI screen (my test browser is ratio 1).
- v71 check: on an emulated 2x screen (640x360 CSS px) the canvas is now 960 px wide (pixel ratio 1.5) instead of 1280. Verified in `t118.js`.

## v72 Sand ripples
- High-quality terrain shader: flat, sand-coloured ground gets soft wind ripples (fading out by ~260 m) and large dune swells (fading by ~1500 m). Only affects desert-like ground (and beaches); grass, rock and snow are untouched. Lite is unchanged. Cost is a few ALU ops behind a branch on sandy pixels only.

## v73 Tree shadow pass trimmed
- The sun's shadow box only reaches ~130 m, but every tree tile near you was drawn into the shadow map in full (hi trees to 700 m, plus the far models). Far models no longer cast shadows at all; a tile's full-detail trees only cast while that tile has a tree within 200 m of you. Close-range shadows look the same (forest check). Shadow-pass cost not measurable here (no GPU).

## v74 Dusk
- New time of day "Dusk" (menu: Time of day). Sun just above the horizon and dim, deep blue sky with a warm band at the horizon, dimmer pinkish clouds, hemisphere and fog tinted blue-violet. House windows glow warm (the glass material gets an emissive that follows the time of day), the lighthouse beam is at full strength, and the sunset ambience plays. All four maps render and load; survival passes; the menu button saves the setting.
- Risk: it is dark. Ground detail and prey are hard to see, and the sky has no stars.
- v75: stars at dusk. 700 points on a large sphere that follows the camera, faded in over about a second when the time of day has `glow` (dusk) and off otherwise. Checked looking up from the desert. No cost outside dusk (the object is hidden).
- v76: a moon at dusk: a pale disc with craters and a soft halo, opposite the sun, fading in with the stars (same hidden-otherwise object). Checked from the desert looking up; it sits behind the clouds. The halo is a texture, so no cost beyond one sprite.

## v77 Village lamps at dusk
One `Points` object (one draw call) puts a warm glow beside every village house, fading in and out with the stars (dusk only). Checked on the island and desert at dusk; map loads and survival pass. Not measured on a real GPU.

## v78 Gentler auto quality (render resolution first)
When frames are slow in Auto, the game now lowers the render resolution in small steps (down to 70%) before it drops a graphics level (shadows, grass, glow), and raises it back after 25 s of easy frames. In the slow test browser it stepped 100% → 70% → level change → 85% of the next level, with no errors. The thresholds (27 ms down, 12.5 ms up) are still my guesses, not measured on a real GPU.

Efficiency findings (checked, no change needed): bloom already runs at quarter resolution (a critic said full), and animals total about 7,400 meshes but only nearby ones are drawn (the others are hidden and skip matrix work), so merging animal parts is a small win for a big refactor.

## v79 Sunset windows
House windows now glow faintly at sunset (45% of the dusk strength) via a per-time-of-day `win` value. Loads fine on the island and desert; the glow is subtle and I couldn't see it clearly from 40 m up.

## v80 Fuller desert
The red canyon had very few plants for its size. Cacti doubled (1800) and shrubs went from 1800 to 6500, in clumps, with shrubs about 1.9x larger. Loads in about 9 s on High; Lite loads. Still sparse near the start village, which suits a desert. Triangle cost not re-counted; plants use the same distance bands as trees.

## v81 Cheap far shrubs and cacti (efficiency fix for v80)
Measured: the v80 desert plants raised the triangles in view from 3.15M to 4.90M. Shrubs and cacti had no far model, so every one was drawn in full at any distance. They now have a cheap model (two blobs / a 4-sided stick) beyond 240 m (90 m in Lite). Desert triangles in view are now 2.70M, below the pre-v80 3.15M, and the screenshots look the same. Lesson: re-count triangles after adding plants, not after.

## v82 Cheap far palms (tropics 6.3M -> 3.3M triangles in view)
Palms had no far model, so ~1,200 full palms (2,580 vertices each) were drawn at any distance: 3.16M triangles. Beyond 700 m (320 m in Lite) they are now a thin trunk and a flat crown blob. Found by counting triangles per instanced mesh on all four maps (island 3.1M, desert 2.7M, arctic 1.9M, tropics now 3.3M, all High, at 70 m up). Not looked at close in a palm-heavy view; only the screenshot overview.

## Lite check after v82 (triangles in view, 70 m up)
Island 0.50M, desert 0.63M, arctic 0.38M, tropics 0.66M (v55 had the island at 1.3M and desert at 1.0M). Terrain is now 55-60% of each. Far palms checked in a coastal screenshot: they read as small dark crowns, which looks fine at that distance. Triangle counts only; real fps unmeasured.

## v83 Drifting cloud shadows
Soft cloud shadows (two-octave noise, 55% darkening on terrain, 40% on grass) now drift across the ground with the wind, on High and Medium only (off in Lite and Low; fade out in overcast and at sunset). Seen as soft blotches from 650 m up on the island; no shader errors on the four maps. Shadow patterns don't match the visible sprite clouds above (they are a separate noise layer), so the two don't line up. Cost: a few texture-free noise lookups per terrain pixel and per grass vertex; not timed.

## Medium tier check
Phone layout (touch emulation, 800x450) on the island at 4 m up renders the Medium grass rings and cloud-shadowed ground with no errors; sparser tufts than High but full cover. This closes the "Medium grass never rendered" item. Still software-rendered, no real fps.

## v84 Nearer coarse terrain on phones and lowered quality
On Medium/Low (phones, or after auto-quality lowers itself) the ground switches to half and quarter detail at 1400/3600 m instead of 2000/5000 m, since fewer pixels are drawn. Measured on a phone-sized view of the island at 8 m up: terrain triangles 248k -> 224k (-10%); bigger gains from higher up. Nothing visual changed in the screenshots I took.

Checked after v84: phone-size view from 700 m up over the island (Medium tier, LOD cut-overs 1400/3600 m) shows smooth mountains and ground, no blockiness or cracks. That closes the v84 risk.

## v85 Drifting pollen, seeds and dust near the camera
150 tiny soft points (one draw call) drift in a 120 m box around the camera with the wind, giving a sense of moving through air at low speed. Warm white on the green maps, tan in the desert, bigger and white in the arctic. Off in Lite, Low, storms, rain and at dusk. Very subtle in a screenshot; no errors on four maps, Lite or survival. Cost: one draw call and 150 position updates per frame.

## v86 F cycles to a details readout (so real numbers can come back from a device)
Pressing F now cycles: frame rate, then details (fps, average and worst ms, draw calls, triangles including the shadow and post passes, quality level and render-resolution %), then hidden. `renderer.info` is now reset once per frame so the post pipeline's several renders are all counted. Test browser reads "483 calls, 2.0M tris, High 100%" on the island. This is the way to get a real device's numbers without guessing.

## v87 Fewer shadow draw calls from animals
Measured the sun shadow pass by toggling it: it cost 86 draw calls on the island and 278 in the tropics (about 0.3-0.4M triangles). Most were tiny animal parts (ears, eyes, toes), each casting its own shadow. Now only the six biggest parts of each animal cast (anything under 12% of the biggest part's volume doesn't). Tropics shadow pass: 278 -> 128 calls; island 86 -> 76. Maps load, survival passes. Animal shadows still draw from their main body parts; I didn't look at a close-up of a herd's shadow. Also exposed `renderer` and `sun` on the debug object.

## v88 Pull-out strike on ground prey, and a claw slash in the replay (user request)
- Catching ground prey (rabbit, fox, mouse, snake) at 14 m/s or faster no longer puts the falcon on the ground. Its velocity snaps to a shallow climb (+11 degrees) and eases to +29 degrees over 0.5 s, with all its speed kept, and the body turns to match. Slower grabs still land. Tested in the sim with no kill replay: a 60 degree dive at 46 m/s caught a rabbit, kept 46 m/s, never dropped under 3.2 m above ground and was 65 m up six seconds later; a 20 degree dive at 30 m/s did the same (1.6 m min clearance).
- The kill replay records the pull-out like everything else, and now adds a slash: three curved bright strokes sweep out along the strike line over 0.1 s of replay time and fade by 0.5 s (additive, off after the replay). Seen in replay screenshots as bright streaks; I haven't watched it at real speed.
- Risks: the velocity change is instant by design, which is a visible snap; the pull-out ignores trees and cliffs in front of it; the slash is about 3.4 m long and sits close to the replay camera, so it can look large against small prey.
- Also in this publish (v87): only the six biggest animal parts cast shadows (tropics sun-shadow pass 278 -> 128 draw calls).

## v88 Load test on L (headroom finder)
User's M1 MacBook Air reported 17 ms, High 100%: that is one 60 Hz frame, so the screen is the cap and headroom is unknown. Pressing L now draws the scene 2 to 6 times per frame (shadows included); the highest multiple that still holds 60 fps is the real headroom. Shown in the fps badge as "load xN". L cycles back to off. Tested only that it runs and the label shows; the numbers mean nothing in the software-rendered test browser.

## v88 (cont.) Steering report: "turning isn't working"
Could not reproduce. Simulated turning works in both mouse and key modes (2 s of full roll turns the bird 33-61 degrees), and readInput/updateAbilities/axes are byte-identical to v76. The only steering-related change since is the v87 ground-strike pull-out, which overrides your direction for 0.5 s after a fast ground catch. It now releases as soon as you steer (roll over 0.35 or pitch over 0.5 after the first 0.15 s). Still need from the user: which control mode, which view, and whether it happens always or only after a catch.

## v89 One debug panel (user request)
All test numbers and overlays are in one panel, toggled with the backtick key (`) or the "Debug panel" button in the pause menu. It shows fps, ms, worst ms, draw calls, triangles, quality tier and render scale, geometry/texture counts; bird position, altitude, speed, heading, boost; prey alive and drawn, terrain tiles by detail level, tree tiles by band; map, time, weather, players, cloud shadow, kill-replay state. Buttons: Hitboxes (catch spheres as checkCatch uses them, collider cylinders for trees/roofs/rocks/nest, the next ring's hit radius) and the load test (x1 to x6). F is back to a plain fps badge on/off; the L key and the F details mode are gone. Opening the panel releases the mouse pointer (mouse steering locks it); click the game to steer again. Tested with real clicks: toggles and load test work, overlays draw, maps and survival pass. Not shown on phones in any special layout.

## v90–v91: realism overhaul, all made in code
- **v90:** sculpted single-skin animals and birds, feather-by-feather wings, grown trees and plants, eroded mountains, ray-marched relit clouds, weathered building surfaces.
- **v91:** the home nest is woven sticks with a grass lining and three small eggs on a layered rock stack. Boulders have broken faces and sit in the ground. The church has leaded windows, buttresses, pinnacles and an arched door. The ground no longer shows giant "blades" (the turf texture was being stretched over 61 m). Roofs no longer speckle at a distance.
- **Fixed:** when an online player left, the bird shapes shared with your own bird were thrown away and re-uploaded.
- **Checked:** Lite on all maps, map switching, crash then respawn, and online join, hit and leave with simulated players. Real frame rate and real two-person online play are still unmeasured.
- **v92 water and shores:** the sea is a moving surface with eight real wave lengths, wind ripples and gust patches. Hills and mountains reflect in lakes and fjords (High and Medium; the ray is walked across the height map, trees and buildings are not reflected). Surf rolls in and breaks up at the beach. Beaches, wet sand and snow patches are drawn per pixel, in Lite too. Your bird and ducks ride the waves.
- **v93 land:** trees now stand in real woods (conifer stands, broadleaf stands, jungle) with open land between, over a darker woodland floor. Far trees no longer have dark outlines or a flat slab in the crown. Pines and firs have full branches. Desert houses have upper rooms, ladders, shades, yards, clay ovens and pots. Storm seas checked: big swell and whitecaps.

## v94: sky, haze and light
- New sky shader with its own colours for each time of day: warm glow low around the sun, a rosy band opposite it at sunset, a horizon that meets the haze.
- Clouds and high cirrus take their colour from the time of day. Dusk clouds are no longer bright pink.
- Bug fixed: the haze on land was stuck on the noon blue at every hour and in every weather, because the fog kept a copy of the colour.
- Lite: brighter ground (it was missing sky light). Far trees everywhere no longer look grey or pale.
- Far fewer white streaks in the air at cruising speed; they still build up in a dive.

## v95: owl face, storm water, Lite houses
- Barn owl: a real heart-shaped face dish with fine feathers fanning from each eye, a ridge to the beak and a golden ruff.
- Storm water: land reflections no longer break into green lines on the wave tops.
- Lite: houses and churches get the same wall and roof surfaces as High (stone, plaster, boards, tiles, thatch).

## v96: wings
- Feather tips are rounded instead of cut to points, and the arm feathers overlap into a nearly even back edge.
- Softer, uneven barring; the brick-like pattern on the front of the wing is gone. Markings are fainter from below (barn owl nearly white).
- Eagle: warmer, paler front of the wing. Covert rows no longer cut through the wing surface.

## v97: high clouds, eagle wing, dusk
- High wispy clouds are drawn from noise (High and Medium): crisp combed fibres instead of a stretched picture. Lite keeps the picture.
- Bug fixed: on the eagle, hawk, harpy and vulture the wing split open at the wrist during a flap. New inner hand feathers fill the fan.
- Dusk is brighter, to keep hunting playable.

## v98: rock
- `cragTexture()`: broken rock baked once at load (slope, height, cracks) and used on all cliffs at 236 m, 57 m, 13 m and 3 m sizes, with exact lighting. Replaces the pixel-difference bumps that looked blocky.
- Red canyon cliffs have proper coloured beds. Ledges hold grass on the green maps and snow in the high mountains.
- Lite uses one size of the same picture, colour only.
- Cost in the software test browser, filling the view with cliffs: about 20-30% more per frame than v97 (first version was 150% more).

## v99: clouds
- Nine cloud shapes plus mirrored copies (was four), bent so they no longer read as balls, with softer edges and more varied sizes.
- Background clouds are spread evenly instead of dropped at random, so they no longer bunch up.
- The old high cloud deck now appears only when weather builds. In clear skies it drew untinted white scraps at sunset and cost drawing time.

## v100: mountain shape
- Steep high ground is broken into slabs, notches and stepped beds in the height grid itself (`crags()`), so outlines, shadows, collisions and ridge lift all agree. Red canyon is unchanged.
- Fixed: thin ridges running diagonally across the grid showed as a row of even teeth.
- Coral islands cliffs are paler basalt with hanging moss instead of flat dark brown.
- Nest towers only stand where the whole foot is on level ground.

## v101: plumage
- Eagle and osprey are lighter and warmer, and all wings now pick up sky and ground light (`SKY_F`), so they no longer go black in shade.
- Wing coverts: four rows of smaller rounded feathers with pale worn fringes, uneven ages (dark new, bleached old). Replaces the roof-tile look.
- Eagle has its own underwing: brown lining, grey flight feathers.

## v102: villages
- Gabled houses get a real two-slope roof with overhangs and verge boards over plaster or board gable walls (`dressGable`); before, the roof was a solid painted wedge. Attic windows, stone chimneys with pots, firewood, lean-tos, back yards with sheds.
- Island: cornerstones, stone door frame, stone yard walls. Fjords: white corner boards, porches, picket fences. Coral islands: raised veranda with rail and steps, stake fences.
- Church: stone gable ends with coping, a cross and an east window. Footings are coursed stone at true scale. Island plaster is less blotchy.
- House details use their own random sequence (`mulberry32(9001 + n)`), so they do not move trees or animals. Drawing from the shared `rand` did, and made the rabbit test miss.
- Cost: about 6% more triangles and roughly 10% more frame time looking at the island village (software renderer, noisy). Lite gets the new roofs only.

## v103: lanes, gardens, village trees
- `buildGrounds`: every house finds the easiest walk to the church (round buildings, along slopes, joining existing paths), plus up to three roads out. Drawn on one 704 m picture (`VP`) that the ground and the grass shaders both read, so grass thins on the path.
- Vegetable beds with ridges and plants in yards; yards only where the ground behind the house is near level; 14 to 34 garden trees per village on their own random sequence.

## v103 release: landing, walking, take-off, wingbeats, eye control
- **Ground** (`groundStep`): any touch below `vLand()` is a landing with a short run-out; faster skids; much faster crashes. W walks, Shift runs, paddles on water. Take-off needs held flapping (`SPEC.launch` seconds). `bird.flare` brakes by itself when low and slow.
- **Wings** (`wingBase`, `poseWings`): per-species beat rate, slow downstroke, wrist folds on the upstroke, twist and tip bend. `FOLD` sets the closed wing.
- **Eye control** (`gaze*`, `eye*`): MediaPipe face tracker in a worker (JS from jsDelivr, model and wasm in `assets/eye/` as base64 text). 12-dot fit plus a head-turn stage (`eyeFit`), one-euro filter, `gazeSteer` writes the same `aim` the mouse uses. Needs the `camera` capability; allowing it reloads the page.
- Tests with a simulated gaze: 90° turn about 4 s, 8/10 rabbits, 1 crash in 42 wandering flights. Never tested with a real person's eyes.

## v104: clouds, blowing leaves, chimney smoke
- **Clouds:** live billow detail added in the cloud material as a cloud gets bigger on screen, ragged edges, grey bases, and warm sides and bellies when the sun is low (`uSunHi`). Clouds not sitting on a thermal drift with the wind and wrap round the map.
- **Leaves** (`buildLeaves`, `updateLeaves`): up to 420 (60 in Lite) shaken off trees within 60 m of the camera; they flutter, land, hop in gusts and settle. Colours per map. They use `Math.random`, not the shared `rand`.
- **Smoke** (`buildSmoke`): about half the chimneys, animated in the vertex shader, leans with `WIND`. Not on the desert map (no chimneys) or in Lite.
- Test hook: `__updraft.leafRun(seconds)`.

## v105: farmland, gusts, softer shade
- **Farmland** (Green isle only): `layFarm` picks a crop for each cell of a warped 130 x 85 m grid between 235 and 980 m of the village, on flat unwooded ground. The choice sits in a 24 x 24 texture read by the ground and grass shaders through `farm()` in `FARM_GLSL`; `farmCell` is the same maths on the CPU and must stay in step with it. Wheat, young crop, plough, stubble, hay, rape, with rows and tractor lines.
- **Field edges** (`buildFarmEdges`): hedgerows (new plant `hedge`), dry stone walls (`drystone` look) or a grass strip, each with a gateway, broken where a road passes. Not in Lite. Trees and boulders that land in a field are shrunk to nothing, not removed, so the random sequence is unchanged.
- **Gusts:** `grassU.uGust` carries the wind offset; pale waves run over the grass and bend it.
- **Shade:** more skylight on ground and grass, so woodland floors and shaded slopes are no longer near black.
- Cost over the fields: about 0 to 15% more frame time in the software renderer (noisy).

## v106: storms, blowing sand and snow, tumbleweeds
- **Overcast and storm sky:** the cloud deck turns into heavy lumped rain cloud as `over` rises (`uSt`); fair-weather puffs fade out under it (`clear` in `updateCloudFade`).
- **Rain veils** (`rainVeil`): nine distant slanted curtains, not in Lite. **Lightning** (`strike`): a forked channel to the ground plus a glow in the cloud; thunder delay now follows its distance.
- **Sea in bad weather:** no land mirror when rough (it showed as bright dashes), greyer shallows, finer foam, more whitecaps.
- **Ground wind:** streaks of sand (desert) or snow run downwind in the ground shader (`BLOW_U`). **Tumbleweeds** (`buildWeeds`): 16 round the camera on the desert map, 6 in Lite.
- `reg.js hunt` may print `carry: false` for the bird: prey is eaten after 5 s, about when the test looks.

## v107: a real evening
- **Dusk palette:** clouds were glowing red and the grass stayed daytime green. Lower, bluer sky light (`SKYL_U`), colours drain (`EVE_U`), water and foam darken.
- **Lamplight on the ground:** soft pools by the windows and the church door, painted into the blue channel of the village map (`VP`). High, Medium and Lite.
- The old 13 m glow puffs that cut through walls are now small lanterns by the doors.
- Trees get a little blue sky light at dusk instead of going black. Morning, noon and sunset are unchanged.

## v108: boats, washing lines, better tails
- **Boats** (`buildLife`, `updateLife`): sailing boats that circle and heel, fishing and rowing boats at anchor that swing into the wind. They ride the same waves as the sea. Up to 22 per map (8 in Lite), nearest water to the village first. No collision: you can fly through them.
- **Washing lines** beside about half the houses where the ground is level (not on the fjords); the cloth blows with the wind.
- **Birds:** tail coverts above and below, so the tail flows out of the body instead of sitting on a stalk. Osprey back and wings lightened.

## v109: stony paths, boat wakes, lighter shade under trees
- **Paths** up close were blurry blotches; within 45 m they are now earth with two sizes of pressed-in stones. High and Medium only.
- **Wakes** behind the sailing boats: curved foam trails that follow the waves.
- **Trees** get open-sky light in the shade at every time of day (`uSkyF`), so woods are no longer near black at sunset.
- Speed: single runs of `vcost.js` vary by up to 40%. Compare the fastest of three. v107, v108 and v109 all come to about 1090 ms.

## v110: woodland floor, sparkling snow
- **Woodland floor** (`layWoodFloor`, `WOOD_U`): a map of how much canopy hangs over the ground. Under dense trees: fallen leaves, moss, thinner grass, deeper shade. High and Medium; Lite only gets the thinner grass.
- **Snow sparkle:** crystals within 60 m glint toward the sun and wink as you move. Off at dusk.
- Speed against v109: same within about 1% (fastest of three, `fcost.js` and `vcost.js`).

## v111: Red canyon ground
- **Sand:** hand-width wind ripples on drifts, cracked clay pans, loose stones, slow colour changes across the flats. High and Medium.
- **Sagebrush** (`buildScrub`) within about 1.7 km of the town, with its own random sequence so animals and trees don't move. Lite gets fewer.
- **Paths** in the canyon are brown earth, not grey gravel.
- **Walls:** rain streaks on plaster and stone are fine and faint instead of dark curtains (all quality levels).
- Speed, canyon village view against v110: about 3% slower (952 vs 924 ms, fastest of three).

## v112: uneven, layered skies
- **Layout** (`arrangeSky`): drifting clouds line up in streets along the wind with clear sky between, sizes vary far more, and small scraps float round some of the big ones.
- **Towers:** seven large cloud heaps beyond the map edge, hazy with distance.
- **Dusk clouds** are moonlit grey-pink instead of deep red.
- All maps and all quality levels. Speed against v111: about 1% slower at most (Coral islands village view, fastest of three).

## v113: Lite mode villages and canyon
- **Lite houses** now have chimneys, corner posts, attic windows, porches or verandas, lean-tos and yards, in about 30 boxes each. Lite adobe houses get upper rooms, door shades and yard walls.
- **Lite canyon:** banded cliffs and rippled sand. Garden soil is brown with rows instead of near black.
- Adds 3,000 to 12,000 triangles per frame. Speed against v112: no measurable change on the fjords or canyon (runs vary by 25%).
- Side effect: some trees and animals stand in different places in Lite than before.

## v114: leaves on the wind, boulders that belong
- **Leaves:** more of them (620, was 420; Lite 90, was 60) from trees up to 75 m away. On the Green isle and Coral islands, leaves and petals also blow across open ground. Every 10 to 25 seconds a small whirlwind (`swirl`) spins loose leaves into a column near where you're looking.
- **Boulders** (`CAP_U`): moss on the Green isle and Coral islands, snow on the fjords, rock beds in the canyon. Darker at the foot. The pink, egg-like look at sunset is gone.
- Speed against v113: no slowdown (1422 vs 1572 ms, fastest of three; the gain is probably noise).
- Dropped: Green isle boats nearer the village, because the coast is too far away; big tropical leaves, which only look large with the camera inside a tree.

## v115: waterfalls
- `buildFalls` / `falls`: streams trace their own way down steep hollows. 12 on the Frozen fjords and 9 on the Coral islands reach the water; 6 on the Green isle land inland and fade out among boulders. None in the Red canyon.
- Moving strands and foam in the shader, drifting spray at the foot (shares `SMOKE_U`), boulders piled at the base. Own random sequence, so trees and animals stay put.
- Speed against v114 on the fjords: 1605 vs 1640 ms fastest of three, about 27 more draws in the whole run. No measurable cost.
- Known: at dusk the water picks up the pink sky. No sound. Falls aren't solid and don't push the bird.

## v116: better fox, coyote, arctic fox and rabbit
- Foxes and coyotes: long, full brush instead of a stub, white tip only at the end, no lumpy rings along the back.
- Rabbit: smaller, softer eye ring and a slightly smaller brown eye.
- All checks passed. No speed comparison run: same number of parts, only shapes and colours changed.

## v117: map edges, open sea, waterfalls at dusk
- **Red canyon:** the haze beyond the map was a plane with a round hole over a square map, so it covered the corners as a flat grey "lake". It's now a square frame.
- **Open sea:** swell fades by how much water a pixel covers (`gz`), so there are no more rings near the horizon. Far off, it bends and comes in patches (`wp`, `patchy`) instead of repeating.
- **Outlying islands:** the fade into haze near the edge now depends on distance on the three sea maps, so they no longer turn into white blobs. The ground material has a cache key per map because its shader text now differs.
- **Waterfalls:** neutral, slightly cool colour at sunset and dusk instead of pink.
- Speed over open sea against v116: 917 vs 913 ms, fastest of three. No change.

## v118: canyon horizon, Lite fields
- **Red canyon:** three ranges of hazy mesas (`far3`) stand beyond the map, so the land no longer ends in a flat grey band. Scenery only; 13.6 to 20 km out, past where the bird can fly.
- **Lite fields (Green isle):** drawn in the ground shader from the same field map as High: sharp edges, crop rows, tractor lines and a dark painted strip for the hedge. They used to be blurred smudges in the vertex colours. No real hedges or walls in Lite.
- Trap for later: in the Lite ground shader `vCC` is multiplied in after the map step, so anything painted there must reset `vCC` to white.
- Speed: Lite village 85 vs 83 ms. Canyon village first looked 11% slower on fastest of three; five more runs each gave 1280 vs 1324 ms, so noise.

## v119: church in Lite, calmer walls, dusk on buildings
- **Lite church:** gets the full `dressChurch` (windows, buttresses, pinnacles, arched door). About 3,000 triangles.
- **Walls:** worn patches in plaster and adobe are rarer and fainter; stonework has large-scale variation so it doesn't go flat at a distance.
- **Dusk:** building materials now read `EVE_U` and lose colour like the ground does; walls facing the sunset were salmon pink.
- Speed: first four Lite runs looked 20% slower; six interleaved runs gave 122 vs 125 ms fastest and 141 vs 153 median, so noise. High 1360 vs 1450 ms.
- Always interleave and swap the order when timing: this machine drifts by 20% or more.

## v120: angular mountain rock
- **Crag picture:** `cragTexture` planes now fall away with a straight-edged distance instead of a round one, so rock breaks into slabs, not cobbles. All maps, all modes.
- **Lite:** a second, 247 m crag scale plus light/dark by which way each face leans; no more woolly turf pattern on rock; snow no longer smears over sheer faces.
- **High:** rock faces that lean up are lighter and overhangs darker (`vCC` by `rkG.y`), which reads at a distance and in shade.
- **Canyon:** river green no longer climbs cliffs (`paintDesert` checks slope).
- **Speed:** High unchanged (950 vs 913 ms fastest, 959 vs 1000 median). Lite is about 5-10% slower with a mountain filling the view (78 vs 74, 85 vs 79 ms fastest).
- `textureGrad` inside branches made Lite twice as slow in the test browser. Use plain lookups there.

## v121: beaches, lake edges, Lite hillsides
- **Beaches (all sea maps, all modes):** ground points no longer carry sand (`BEDH`), so no more pale triangles inland; the shader draws the strand by height. In Lite, steep shores get a narrower beach instead of none.
- **Lite lakes:** the sea was one 60 km square whose depth was so coarse it drew over beaches up to 2 m above it, depending on camera position. Now 60x60 pieces (7,200 triangles).
- **Lite grass:** heath and grazed-turf patches in the ground colours, tussock contrast from the already loaded texture.
- **Shore foam:** lace fades to a thin line with distance (`fl`), it was speckle once finer than a pixel.
- Speed in Lite: island 72 vs 74 ms, tropics 112 vs 106 ms fastest of five; no clear change.

## v122: Lite has real woods
- `buildCanopy()` (Lite; Green isle and Coral islands): a bumpy roof of tree crowns laid over every wood, seen from afar. It opens crown by crown between 280 m and 110 m.
- `updateStand()`: under the opened roof stand real trees, always the same ones at the same spots, created only within 320 m of the camera. They are solid, like every other tree. Thinner when adaptive resolution is already low.
- `clearGlades()`: 34 m clearings around rabbits, foxes and mice. Without them the scripted rabbit dives dropped from about 9/10 to 6-7/10; with them 8/10.
- Cost in the test browser (Lite, no graphics card, noisy): low inside a wood about 50% slower per frame, over a wood 0-10% slower, seen from 400 m slightly faster.

## v123: Lite's ground up close
- `pathTexture()`: gravel, stones and trodden earth baked once into a tile; Lite village paths use it, with worn pale middles and dark ragged verges. Desert paths are visible again, and desert sand has grit within 90 m.
- Lite turf tile is 512 px with straighter, denser blades (the old one looked like worms up close).
- All quality levels: bare earth under every house and porch, so grass no longer grows through the floors.
- Cost in the test browser (Lite): villages 0-5%, bare desert rock up to about 15% slower.

## v124: shadows in Lite's villages
- `villageShade()`: Lite has no shadow maps, but the sun stands still for each time of day, so house, church and tree shadows are painted into the village map's blue channel by day (it holds lamplight at dusk). Each corner is marched down to the ground, so shadows follow slopes. Repainted when the time of day changes (0.1-0.2 s in the test browser). Grass blades read it too.
- Village map is 1024 px in Lite as well (crisper path edges).
- Lite church stone: large blocks stay visible further away. Desert cliffs get dark streaks running down them.
- Yard walls, sheds, the lighthouse, and anything more than 352 m from the village centre still have no shadow in Lite.

## v125: shadows across Lite's countryside
- `buildTreeShadows()` / `updateTreeShadows()`: trees, cactuses and boulders within 330 m get a soft shadow draped over the ground (one mesh, 3x3 patches, rebuilt every 12 m of movement, about 0.3 ms). Skipped where a mountain already shades the ground, inside the painted village map, and at dusk.
- Your own bird casts one too, moved every frame.
- Cactuses: ribs in Lite, pale spine lines and a corky foot everywhere.

## v126: crisp hillsides
- High/Medium: each ground point now carries how much bare rock (`aRock.x`), its shading (`.y`) and drifted snow (`.z`). The shader turns those into ragged per-pixel edges instead of 30 m smears, on all four maps.
- Lite: the 24 nearest animals cast soft shadows (same mesh as the trees').

## v127: melting snow, heather, and crisp hillsides in Lite
- `aRock` = rock, shading, snow, heather per ground point, now in Lite too; `rockUniforms()` holds the colours. Lowland snow patches in the fjords are drawn per pixel (no blue halo); heather grows in cushions.
- `terrainMix` keeps those weights for `buildGrass()`, so no grass grows through snow and the water still reflects it. Tree shadows on the fjords' snow are blue in Lite.

## v128: better trees
- Lite: trees within 80 m (40 m in the moving woods) use a middle model (`lod` 0.5): all tiers of boughs on pines, twice the leaf sprays on broadleaves.
- Everywhere: leaves are far less glossy (sunlit crowns were beige), and snow on spruces lies along the bough with needles showing at the edges and green undersides. Narrower shadows under firs in Lite.

## v129: Lite is faster; rounder jungle
- Measured by hiding one thing at a time (`ab.js` in the scratchpad): the ground was about half of a Lite frame. It now fetches the rock, path and turf pictures only where they show, picking mip levels by hand (`fp`). 12-20% faster frames in the test browser, same picture.
- Boulders in shade are grey like the cliffs instead of navy (all quality levels).
- Lite boulders take their noise from a 64x64 picture (`speckTexture`) instead of computing it.
- Lite canopy: side views now come in eight directions and are scaled for the slope, so crowns on hillsides are round instead of feather-shaped.

## v130: windows on every wall
- `dressGable`: framed, shuttered windows in the front and back gable ends (own random sequence, so nothing else moves). Lite also gets shutters on the long sides.
- Coral islands boards: worn paint now follows each plank instead of rusty blobs.

## v131: a greener, planted Coral islands
- Grass palette was about half as bright as the other maps' (dark flat emerald); now warmer and lighter with visible clearings. Cliff moss keeps the old dark green (`PAL.tropics.moss`).
- `growBanana` / `growBloom`: banana clumps and hibiscus in three colours, placed by `buildScrub()` with its own random sequence; thickest round the village and along the jungle's edge. `soft: true` specs are never obstacles and vanish at 900 m (High), 550 m (Medium), 260 m (Lite).
- Lite village speed is level with v130 in the test browser. Medium was not timed.

## v132: Red canyon's town
- `dressChurch(dome)`: limewashed mission church with painted foot, tower cornices and pilasters, arched windows and belfry with a bell, carved doorway, buttresses, scrolled gables.
- `dressAdobe`: painted window frames and doors, timber lintels, windows front and back, colour bands, corner buttresses (`Q`, its own random sequence). High/Medium also get roof spouts and chilli strings. Pots stand on a mud bench instead of floating.
- Village view in the test browser: Lite about 5% slower than v131, High about 5-8% slower (one run). Buttresses are not solid.

## v133: Red canyon's market square
- `buildSquare()`: well, five striped stalls, carts, four pole corrals and strings of paper flags that flutter (`flags` shader, `uv.y` = how free that corner is). Own random sequence; none of it is solid.
- `growAgave` / `growPear`: solid-coloured plants (uv -2), placed by `buildScrub()` away from the square.
- Desert paths are packed red earth, so they show in High.
- Village view in the test browser: Lite level with v132, High about 5-15% slower (+14% triangles). Distant pears are simplified; soft plants use full models only within 50 m (High), 35 m (Medium), 28 m (Lite).

## v134: a centre for every village
- `buildSquare()` now covers all four maps. Green isle: market cross, stalls, well, carts, benches, pennants. Fjords: fish-drying racks, upturned boats, sledges, barrels. Coral islands: bandstand, thatched stalls, canoes, flags. Trodden ground under the stalls is painted into the village map.
- `thatch` material now has the straw shader (hay, brush roofs).
- Village view level with v133 in Lite on all three maps, and in High on the island (one pair of runs).

## v135: more kinds of cloud
- `cloudAtlas` is 4x4 (16 kinds; tile + 16 = mirrored): many-headed heaps (`heads`, billows stacked so they stay joined) and torn wisps (`uSoft`) are new. `arrangeSky()` turns nine clouds per map into great clouds 1-2 km across. Bases are greyer.
- Frame time level with v134 facing a great cloud (Lite and High). Loading in the software renderer: Lite +1.3 s, High +5.5 s (atlas ray-march).

## WIP after v135 (NOT released, NOT tested in the game): trees
- Smaller painted leaves, more skylight and sun through leaves, greener inside / yellower outside, sprays shaded by tilt, less red pine bark. Syntax check only. Live version is still v135; last good commit is the one before this.

## Goal: 6 areas of realism (baseline: version 135)

### v136: area 1, photo textures (released)
- Fakest before: (1) smooth, streaky cliffs close up, (2) "giraffe" cracks and coffee-bean stones on the canyon floor, (3) flat brown bark.
- Now: CC0 scans (see assets/tex/SOURCES.md) on cliffs, boulders, bare earth, paths, turf, snow, oak and pine bark. One 3-layer texture per map, cross-faded between a near and a far size. Falls back to the drawn textures if the files don't load (tested by removing them).
- Not photos: leaves (only MIT-licensed ones found), lawn grass and loose sand (none found).
- Frame time against v135 (software renderer, fastest of runs): High island ground +0-4%, cliff level; Lite +2-9%.
- Rabbit test 7-9 of 10; v135 run alongside gave 8 and 8, so it is noise.
- Cliffs in shade are still very dark: area 5.

### v137: area 2, trees (released)
- Fakest before: (1) big cartoon leaves in solid sheets, (2) pine boughs like flat paper with hard white slabs of snow, (3) near-black crowns and red trunks at sunset.
- Now: leaf sprays that fork, with gaps; leaf size about 11 cm on a 14 m tree (was 17-20); pine boughs are bottlebrush twigs that droop, snow lies in broken patches; crowns get far more sky light in the evening and more sun through them; photo bark from v136.
- Frame time against v135: High island and tropics level; Lite 0-10% slower on ground views (tropics worst), cliffs level.
- Wind checked with a 6-frame sequence. Still fake: leaf cards seen edge-on make thin straight streaks; trunk joins are visible when the camera is right against the bark.

### v138: area 3, ground and cliffs (released)
- Fakest before: (1) snow, turf and sand edges like melted wax blobs, (2) sand ripples as one sheet of corduroy, (3) smeared, low-contrast rock close up (canyon worst; Lite slopes stretched).
- Now: edges crumble into grit within 70 m; ripples come in wandering patches; canyon scan has twice the contrast and crag relief is deeper; Lite slopes that face up are mapped from above.
- Frame time against v135 (fastest-of-5 medians, High): Coral islands ground about +1% (one run of four +13%), fjords ground level and cliff about +5%, desert and island level. Lite level on island, desert and arctic; Lite tropics not re-timed.
- Correction: v136 and v137 were probably 10-15% slower than v135 on High Coral islands ground, over the limit. Only seen when all maps were timed repeatedly. Fixed here by not looking up painted detail where the scans cover it.
- Unexplained: one Lite map-switch check reported Green isle after asking for Red canyon; three other runs were right. Possibly a switch asked for while the first load was still finishing.
- Still fake: Lite canyon walls smear close up; hill outlines are smooth and angular; shaded grass is very dark (area 5).

### v139: area 4, birds and animals (released)
- Fakest before: (1) fish, lizard and snakes like smooth plastic, (2) toy rabbits and mice (hard colour seam, button eyes, tail in bits in Lite), (3) raptor underwings like rows of roof tiles.
- Now: scales drawn in the coat shader (`S.den` 2000+/3000+), rayed fins (`Sculpt.fin`), ringed eyes (`iris`), whiskers on the close-up model (`whisk`), softer rabbit colours, one-piece mouse tail, three uneven rows of underwing coverts, painted feathers on small birds' wings.
- Movement: 8-frame runs of rabbit, fox and deer and a 4-phase owl wingbeat show no jumps. Small birds' flapping was not captured (the test skipped them); their animation code is unchanged.
- Frame time against v135: Lite level on all maps (Coral islands ground +2%; cliff view +11% in one set of runs, level in a second set of v138); High Coral islands ground +9%, desert +1%, cliffs level.
- Correction: v138 was about 10% slower than v135 on High Coral islands ground, not +1%. This version skips noise lookups where they cannot show.
- Still fake: owl's face is flat, white arctic animals look blue in shade (area 5), duck and parakeet colours are very saturated, Lite fur is plain.

### v140: area 5, lighting (released)
- Fakest before: (1) no depth in the air: mountains kilometres off stayed dark and crisp, (2) shade went black-green and shaded snow went blue, (3) sunset sky one flat pink, with a hot orange blob by the sun in Lite.
- Now: haze scatters blue first, so far hills pale in steps (`fogParts`); more and less-blue sky light in shade; sunset runs orange, pale gold, blue, with a stronger, slightly higher sun.
- Bug fixed: in Lite, haze was added after tone mapping with raw colours, so far hills never matched the horizon. The two haze colours are now developed once per frame (`develop`, FOGD, FOGE).
- Bug fixed: at dusk trees glowed yellow-green (my mistake in v137, live until now).
- Explained: the "map switch reports Green isle" oddity was the test reading the name before the new map started building. `buildWorld(done)` takes a callback and returns nothing; the tests now wait for it. The game disables the map buttons while building.
- Movement: 8-frame sunset flights in Lite and High show no jumps in light or haze.
- Frame time against v135 (medians of fastest): Lite level on Green isle, Coral islands; an earlier build of this version was up to +15% there and was fixed. Fjords +7% and desert level were measured on that earlier, slower build. High Coral islands ground +8%, desert about +5%, island level (one run). High fjords not timed for this version.
- Still fake: Lite close-up slopes are smooth; hills keep hard outlines; noon shade on forest floors is still plain.

### v141: area 6, water and weather (released)
- Fakest before: (1) in sandstorms and blizzards hills and clouds were flat cut-outs against a clear or dark sky, (2) Lite's storm sky was one blank sheet, (3) a storm sea had almost no whitecaps and a blizzard left the ground green and brown.
- Now: thick air closes the sky as well as the land (`skyShade` shader, `wx.p.thick`); Lite has moving storm cloud; whitecaps are short bars along the crests with faint wind streaks and wider surf; snow settles on the ground in patches that join up, and rain darkens it (`WET_U`); water about 16% less saturated.
- Bug fixed: sun glints showed on the sea under full cloud.
- Movement: 6 storm-sea frames show the crests moving on without jumps. Snow settling and rain wetting were only seen at their end state.
- Checks: all pass, 4 maps load clean in High and Lite. Rabbits 7/10 (8/10 last time; hunting code untouched).
- New timing tool `ab2.sh`: old and new side by side in one browser, both page orders, because separate runs swing by 15% or more. Same-build control: Lite 0.91-0.95, High desert 0.99 ground / 1.04 cliff.
- New / v135, ground and cliff. Lite (before the last shader trims, which only touch High): fjords 0.89/0.93, Green isle 0.90/0.93, Coral islands 0.94/0.93; Lite desert has no side-by-side figure, separate runs +5%/+7%. High: Green isle 1.00/0.97, fjords 1.08/1.09 (two runs averaged: 1.05 and 1.11, 1.12 and 1.07), Coral islands 1.04/0.99 and desert 1.08/1.08 (both before the trims).
- The trims: crag lookups skipped on slopes where their weight is zero; fjord edge noise skipped away from snow edges. Green isle ground went from 1.11 to 1.00.
- Not measured: frame time during storms. The whitecaps and Lite storm sky cost extra only then.
- Still fake: snow does not settle on roofs or rocks; trees and houses do not reflect in water; a sandstorm leaves a sharp sun glint on rivers; close foam is hard-edged.

### v142: speed and snow fixes after pass 1 (released)
- Correction: v141 was over the limit on High fjords ground (+10.7% in the longest run); I had averaged it down to +8%.
- Turf pictures are now looked up only where turf shows, with the mip level worked out by hand. A first try with gradients fixed the fjords but made Coral islands ground +18%.
- New / v135 on this build, High ground and cliff: Green isle 1.05/0.88, fjords 1.08/0.98, Coral islands 1.01/0.92, desert 1.00/0.99. Lite desert 0.92/0.92 (control 0.91-0.95).
- Movement: snow did nothing for 25 s and then covered flat ground at once; it now spreads in patches (High over about 30 s, Lite about 15 s). Rain darkening is gradual. Duck and songbird wingbeats show no jumps.
- Checks pass, 4 maps clean. Rabbits 7/10 and 8/10 in two runs.

## Realism pass 2 (from v142)
### v143: areas 1 and 3, ground (released)
- No new free photos: pass 1's search already covered the sites this session can reach, so area 1 was spent on how the existing scans and colours sit on the land.
- Fakest three before: canyon flats like blurred beige paint, sand on the red mesas like camouflage, Lite cliffs in flat triangles.
- Rain run-off is now worked out while the map loads (`buildFlow`) and tints the ground: dry washes with scrub in the canyon, darker damp valleys elsewhere. Desert shrubs moved to the wash banks. No per-frame cost.
- Lite's ground shader uses the smooth surface direction, so cliffs no longer show triangles.
- New / v135: Lite 0.91-0.98 on all maps (control 0.91-0.95), High desert 0.92/0.99. High on the other maps not re-timed: their shader did not change. Load times unchanged.
- Still weak: Lite's scrub is greener than High's; Lite jungle cliffs are a bit soft; valley tint is faint in the fjords.

### v144: areas 2, 4, 5 and 6 (released together to save test time)
- Trees, fakest before: whole pine boughs painted white, leaf cards drawing long streaks edge-on, straight black twigs. Now: clumped snow on more boughs, edge-on sprays thin out, crooked twigs. Close trunk joins and dark twigs right in front of the camera remain.
- Birds: barn owl has a shaded bowl face with a ragged ruff; mallard, pigeon and parakeet colours toned to life, head glitter reduced. First owl try made the dish so deep the skull showed through; made shallower. Lite fur was checked again and is fine: the pass 1 note calling it plain was too harsh.
- Sky: high cloud is fine combed streaks at lower strength, not brush strokes (High only).
- Weather: snow settles on roofs, rocks, props and trees as well as the ground; rain darkens roofs and rocks; finer lace in close foam; sun glint fades in thick air.
- Movement: 8 blizzard frames 6 s apart show snow spreading in patches on ground and roofs together. A tree orbit was shot but had no tree close to the camera, so the edge-on thinning was not checked in motion.
- Checks: all pass, 4 maps clean in High and Lite. Rabbits 8/10.
- New / v135, ground and cliff. High: Green isle 1.02/0.86, fjords 0.99/1.07, Coral islands 1.08/0.93, desert 0.92/0.95. Lite: 0.93/1.04, 0.92/0.93, 0.94/0.92, 0.92/0.95.
- Not done: reflections of trees and houses in water (needs the scene drawn a second time, too slow for the 10% limit); true volumetric clouds (same reason).
- Still weak: a faint sun glint remains in sandstorms; some Lite pines are blue-green, and distant Lite snow pines are solid white in tiers.

## Realism pass 3 (from v144)
### v145: all six areas (released together to save test time)
- 1 Textures: no usable new free photos (see assets/tex/SOURCES.md). Blocked; the generated colouring was improved instead: open ground seen from the air has drier and lusher patches, and on High specks of scrub.
- 2 Trees: far Lite snow pines have broken snow instead of white tiers; Lite pines and leaves are no longer blue-green. First tint turned the fjord pines brown, so it is off there. Leaf thinning checked in 8 small camera steps round a hedge and 4 round a pine: no popping seen in the stills.
- 3 Ground: shaded grass and ground get more sky light by day; canyon sand thins over red soil instead of ending in camouflage scraps.
- 4 Animals: grizzled coats on fox and deer, duller fox, grey pigeon, olive mallard bill, dark flight feathers against paler coverts on eagle and osprey. Only colours changed, so movement was not shot again.
- 5 Sky: noon blue less saturated, high cloud sparser and softer.
- 6 Water: woods now reflect on High (tree heights stored with the water depth). First version made low water views 12-18% slower than v135; now 0.98-1.01. No sun glint in sandstorms. Houses still do not reflect.
- Checks pass, 4 maps clean in High and Lite. Rabbits 8/10 in both runs; in the second run one bird crashed after its catch (one case, cause not looked into).
- Still weak: noon shade on Green isle grass is dark; hard flat snow edges from the air; a bare grey slope in the Lite fjords; Lite mesa tops still blotchy.
- Not measured: storm frame times.

### v146: audit of v145
- Shot all six areas from the same fixed spots on 4 maps in High and Lite, v144 against v145 (`report/pass3_*.jpg` holds v144 against v146). It caught a mistake: the extra shade light washed out snow, flattened volcano and canyon rock and spoiled sunsets on High. Now it reaches grass only, and only with the sun high.
- Coral islands ground on High read 1.096 of v135; skipping far-ground work where it does not show brought it to 1.03 (control 1.00).
- Storms timed for the first time: 0.90-1.06 of v135 on all maps.
- Failed twice, moved on: near-black grass under trees in Lite on the Coral islands.
- Movement sequences done for trees, animals, weather and water; red fox and pigeon reshot on the released build after fixing the test script, both fine. Ground and cliff timings rerun on the released build: 0.86-1.03.
- Checks pass, 4 maps clean in High and Lite. Rabbits 8/10, no crash after a catch in either run, so the v145 one looks like chance.

### v147: kill replay for bird's-eye view
- Bug: the replay started without leaving the bird's-eye drawing mode, so the outside shots had no falcon in them.
- Now two shots: through the falcon's eyes in slow motion (gaze on the prey, talons, hit, catch held), then the same strike from close outside. Chase-view replay keeps its shots; the wing trails that ran ahead of the bird are hidden in both.
- Checked frame by frame on a pigeon and a rabbit, High and Lite. Not checked: fish, ducks, mice, snakes; motion at real speed. A carried rabbit looks big on the falcon from close up.
- Ground glide, sunset and time-of-day sequences added to the realism report.

### v148: aiming at prey
- Asked for: weaker auto-aim, and about a second of holding the pointer in the diamond before it locks. Homing 1.6 -> 0.7 rad/s, stick help halved, and nothing happens without a lock. Steering away for a third of a second lets go.

### v149: Ultra setting and 3D clouds (Ultra steps 1 and 2)
- Ultra is off by default. It drops to High with a message when frames average over 34 ms after 8 s.
- Clouds: puffs paint footprint, base and height into a 2048 map; a half-size pass marches through 3D noise, lights it from the sun and steadies it over frames.
- Lesson: never scale noise coordinates by something that varies across the cloud. It smeared the billows into curtains.
- High and Lite read up to 8% slower in single timing runs, but High issues the same draw calls and shader programs as v147 and v147 against itself drifts by several percent too.

### v150: distant hills (Ultra step 3)
- Ribs and gullies for the whole map are worked out once on the graphics card (4096 x 4096, about 85 MB) when Ultra is switched on. Ground light, colour and snow follow them beyond about 30 to 260 m. The shape of the ground, collisions and outlines have not changed.
- Woods get a painted roof of crowns under the far trees. No trees were added.
- The extra ground code is only compiled in Ultra.

### v151: light (Ultra step 4)
- One half-size pass over the finished picture adds corner shading, coloured light thrown into shade, short contact shadows and the shadows of the real clouds overhead. A second adds sun shafts.
- Trees and houses now cast shadows about 1 km out, from a second shadow map redrawn when you have moved about 130 m. That redraw may cause a small hitch. It was not timed.
- three.js copies the leaf cut-off from the visible material onto the shadow one, so far trees cast nothing until it was lowered during that draw.

### v152: water (Ultra step 5)
- Water now mirrors houses, trees, boats and cliffs by tracing the reflected ray through the finished picture. Anything off screen can't be mirrored, so the old hill and treetop reflection stays underneath.
- Far sand showed up as pale dots, because single ripples were finer than the half-size pass. Ripples now calm down with distance.
- High timings on Coral islands jumped between runs (cliff 1.06, 1.07, 0.97; ground 0.97, 0.99, 1.11). High draws the same calls and triangles and never runs this code, and it is level with v151, so this is put down to noise.

### v153: striped clouds fixed (Ultra)
- The rays' random starting offset was shorter than the long stride used in clear air, so rows of pixels met a cloud in step and drew bands. The offset now covers the stride, and a ray steps back when it first hits a cloud.
- Worst view timed (Coral islands, storm, looking up): 1.72 and 1.82 times High, against 1.60 and 1.61 before the fix.
- `shots/` holds seven posed stills taken in Ultra at 2560x1440.

### v154: Ultra finishing touches, and Lite villages in the right place (hero goal, step 0)
- Bird, boats and trees cast shadows on water (Ultra, High, Medium). In bird's-eye view your bird casts a shadow again. The bird and nearby boats have a true mirror image in Ultra.
- Fine lines on Ultra water came from wave facets shading each other; open water no longer gets corner shading. Morning shade is lighter. Far hill outlines carry the ribs and gullies.
- Found while checking: Lite chose different village sites from the other qualities on three maps (Green isle over 2 km away), so Lite and High players online did not share the same places. Lite now uses the same sites.
- Test trap: a fixed-height camera flown into a hill shows torn land hanging in the sky. That is the inside of the hill, not a fault; pick the spot with terrainH in the same page and quality.
- All checks pass: four maps in Ultra, High and Lite, switching, auto drop, walking, hunting, phone, simulated online.

## Hero mode, step 1 (version 155)
- **Flight in hero mode is its own simple model, not the free-flight aerodynamics.** You fly where you look, let go to hover, dives build speed and climbs cost it. Real gliding cannot stop to aim, so a shooter on top of it was not playable. Free flight is untouched.
- Hero birds are drawn 1.5 to 2 times life size so they can be seen and hit.
- Source lives in `src/heroes_*`; `python3 scripts/build-heroes.py` puts it into `index.html`.
- Timing noise on High in the test browser is large: version 154 timed against itself read 1.12x on one view.

## Hero mode, steps 2 and 3 (version 156, released together)
- Released as one version: the armour could only be judged properly in a real fight, and that needed the computer players.
- **Unfair side found and fixed:** the first team won only 28% of 120 even matches, because its shots landed after the other team had moved. Each step now runs in phases (think, move, shoot) in alternating order. Result: 101 of 200.
- Enemies in plain view get a small arrow and a faint coloured rim; without them they vanished against the hills.
- Computer players see only what is in clear line of sight and forget you after 5 seconds.

## Hero mode, step 4 (version 157)
- The arena uses ruined walls, arches and pillars in the village's own coursed stone, so nothing new-looking stands beside the church.
- **Timing test corrected:** the side-by-side test charges whichever build opens second about 6% on the ground view. Swapping the order showed it: the old build then read 1.06x slower. True difference about 0.5%. From now on both orders are run when a reading is above 1.05.

## Hero mode, step 5 (version 158)
- Tuning: Bastille cannon 56 (splash 36) and barrier 800; Ironclaw 300 health; Longshot 34 to 130 per shot; Patch 250 health; Redline 7.4 a bullet; Hush heals 27.
- `balrun.sh` plays random line-ups in even matches and can try new numbers without editing the game. Used again in step 9.

## Hero mode, step 6 (version 159)
- The islands use the same cart as the other maps, not a boat on a trolley: a boat uphill through a village looked silly on paper and the wagon already fits.
- The cart's lantern has no real light: one light made every surface on screen dearer and an Escort fight 26% slower than free flight.

## Hero mode, step 7 (version 160)
- All hero traffic goes through each player's shared state, with a short log of numbered moments repeated for 1.5 seconds, because the connection only lets editors send one-off messages.
- The shooter's page decides what a shot hits; the target's page applies the damage, with limits on amount, rate and range.
- Online matches are always 4 against 4. Room names hold the mode and map, so people on different maps never meet.

## Hero mode, step 8 (version 161)
- Armour colours are looks only and open by playing. Nothing is sold and no hero is locked.
- Progress lives in the browser, because the page has no accounts of its own.

## Hero mode, step 9 (version 162)
- Balance target (45 to 55%) is met on Normal over all modes together. Single modes and the other two levels are close but not all inside it.

## Hero mode, step 10 (version 163)
- Not fixed after two tries: in Escort, Hush loses to Patch 39 to 61. Tried limiting Patch's drone to two birds, and keeping Hush's computer player at the cart. Over all modes both are inside the target.
- The lantern's light is a painted glow, because a real light made fights about a quarter slower.
- Aim help is on by default and can be switched off.
- Eye control in hero matches: eyes aim, buttons fire. Winks do nothing there, so a blink never wastes an ability.
- Version 164: per-mode damage and healing nudges (HTUNE) make every hero 46 to 54% in every mode on Normal. This closes the logged Hush in Escort problem.

## Version 165: Free flight's controls in hero matches
- Asked for by the player. Decisions: the player flies with the real physics, computer players keep the simpler movement; "Hover" stays as an option; keys are saved under a new name, so changed hero keys go back to the new defaults once.
- Stronger brake, tighter turns and a faster hover in matches only (`HFL.brk`, `HFL.turn`, `HFL.hov` in `src/heroes_fly.js`). Free flight itself is unchanged.
- Open: how hard it feels against Normal computer players needs a real person.
- Eye control: a wink now dodges in matches too (it no longer does nothing), and raised eyebrows can flap.

## Version 166: closing the last gaps of the hero goal
- Balance re-run on the version 165 build: 2,520 matches, every hero 46 to 54% in every mode, none stuck.
- Wingbeat, shoulder feathers and armour surface fixed. The armour's plain outlines are left as they are: they read as armour at play distance, and more geometry on eight birds costs frame time.
- Blocked: the 23% win rate of a flown bird. The simulated pilot is too crude to tune against; tuning to it could make the game too easy for a person.
- The hero shooter is now called Birdwatch in the menus. The next goal is in BIRDWATCH_GOAL.md and BIRDWATCH_DESIGN.md.

## Version 167: Birdwatch landforms and bigger arenas
- Steps 1 to 7 released together: the arenas depend on the landforms, and one tested build was safer than seven.
- Bases 400 m out instead of 430, and 230 m on Frozen fjords: farther out, one team started on a mountain.
- Over the limit and logged after three tries: Free flight facing Red canyon's new rock is about 8 to 12% slower than 166. Tried: a coarse far model, a cheaper surface, a separate Lite surface with fewer boulders.
- Not fixed: flat creases on ravine walls (needs a finer ground grid); Lite and High have different house layouts, which matters online.
- Timing note: always run both page orders (FLIP=1); the page opened second reads about 15% slower.

## Version 168: Birdwatch 2, step 1 (stacking moves)
- Released with two heroes half a point outside the balance target on the last 480 matches, because the next version replaces how computer birds fly and has to be balanced again anyway.
- Agents stopped at the player's request; one worker from here on, who also does the reviewer's job.

## Version 169: Birdwatch 2, step 2, and Free flight physics for every bird
- The player asked for match flying to be a copy of Free flight, with hovering only for the osprey. Computer birds now run the real `physicsStep`; the old hover model remains only for practice targets.
- Not met: Red canyon speed in Lite against 166. Logged under the two-tries rule.
- Two heroes miss the single-mode balance band by 2 points after two tries; left for step 9.
- One page error in 1,080 simulated matches came from the test: a leftover frame drew a match that has no on-screen display.

## Version 170: Birdwatch 2, step 3, flying skill
- Cave wind lanes run at 29 m/s, not 46: no bird could make the bends faster without hitting rock.
- Computer birds rarely complete an ambush after two tries (they gave up when they fired on the way in; fixed, but fights still move first). Left as it is.
- Hush, Patch, Longshot and Redline numbers nudged; every hero now 48-52% over 600 matches.

## 25 December: friends' feedback
- Jacob asked for uploads at 08:00 London time, then every 2 hours. Builds that pass their checks wait for the next slot.
- Order chosen: fighting feedback and first person (171), then Birdwatch 2 steps 4 to 9, with the friends' longer list (flight feel, hunting, animals, menus) worked in between.
- First person now rides over the neck instead of sitting inside the head: from inside, real wings can't be seen, and the old view had to fake them.
- Step 4 (upgrades) passed as version 172.
- Step 5 (Egg heist) passed as version 173. Eggs are taken on touch (0.3 s within 4.5 m), because most birds can no longer hover over a nest.
- Step 6 (Snare and Squall) passed as version 174. Balance numbers per hero and mode now apply fully to computer birds only; a person's bird is held within 0.92 to 1.1 of its card, so abilities do what they say. Redline's correction is capped at 1.6.
- Step 7 (team play) passed as version 175. An order lasts 20 s from when that teammate arrives (45 s at most in all), not a flat 20 s, because on the big arenas a flat 20 s ran out in the air.
- Computer birds used to circle a goal inside their turning circle for ever. They now brake into the turn, in every mode, and every hero was balanced again.
- Step 8 (trials) and the friends' longer list passed together as version 176, because the trial medals depend on how each bird now flies.
- The falcon is fastest and the owl turns tightest on purpose, so no bird is best at everything.
- Step 9 is version 177. The five weakest things were chosen by me from measurements and from playing through the screens, not from players.
- Computer teammates' call-outs do not change balance runs: they are only made for a person.
- The wip folder is gone: everything in it is finished and in the game.
- Version 177 went live at 08:00 on 25 December 2026, so all nine steps are released. The 2-hour uploads are turned off because nothing is left to upload.

### v178: loose feathers look like feathers. v179: eye control rebuilt
- Bench (synthetic face, real tracker, 4 faces): typical miss 6.4% -> 2.5% of the screen with the head still, 11.0% -> 8.2% with the head moving.
- Simulated flights: straight-ahead drift 33 -> 3 degrees in 14 s; looking down with heavy lids misread 85% -> 0%; hunting crashes 6 of 30 -> 3 of 30, catches 16 -> 18; wandering 20 runs, no crash.
- Not better: glances still pull the bird about 10 degrees over 14 s (was 13), landing by eye worked in 3 of 6 tries. Never tried with a real person's eyes.

### v180 and v181: much easier to run (all 8 steps of the performance goal)
Ten biggest costs on v179 (Green isle High, by draw calls, triangles, textures, memory or load time):
1. 600 textures: every reed of grass, animal and village part kept its own small pictures. 2. 300 MB of script memory: copies of meshes and textures already on the graphics card. 3. Plants: 204 calls, 242k triangles, one call per kind per square. 4. Birds and animals drawn as dozens of loose balls and boxes each (over 200 calls). 5. Ground and landforms: 497k triangles, never simplified far away. 6. Village parts drawn one by one. 7. Shadows drawn from the full models. 8. Clouds sculpted at load on the page (longest stall 13 s). 9. Shaders built one at a time, each waited for. 10. Skinned birds at full detail at any distance (144k triangles).

| | calls v179 | v181 | triangles v179 | v181 | textures v179 | v181 | MB v179 | v181 | ready s v179 | v181 |
|---|---|---|---|---|---|---|---|---|---|---|
| Green isle Lite | 506 | 196 | 423k | 377k | 612 | 54 | 130 | 79 | 14.4 | 9.8 |
| Frozen fjords Lite | 350 | 161 | 355k | 274k | 559 | 57 | 122 | 73 | 11.9 | 8.1 |
| Red canyon Lite | 413 | 191 | 539k | 319k | 562 | 55 | 131 | 76 | 12.9 | 8.8 |
| Coral islands Lite | 364 | 197 | 408k | 355k | 74 | 67 | 130 | 80 | 12.5 | 8.5 |
| Green isle High | 762 | 344 | 2.31M | 1.59M | 617 | 59 | 335 | 151 | 36.8 | 19.1 |
| Frozen fjords High | 560 | 288 | 1.81M | 1.27M | 566 | 69 | 313 | 141 | 34.3 | 18.6 |
| Red canyon High | 604 | 317 | 2.33M | 1.32M | 561 | 46 | 327 | 140 | 39.6 | 19.9 |
| Coral islands High | 623 | 311 | 3.15M | 1.71M | 63 | 57 | 327 | 147 | 36.9 | 20.3 |

- Potato: 119/146k, 95/113k, 108/114k, 107/122k calls/triangles. In a match 184-207 calls and 241-263k: over the free-flight limit.
- Map changes, Lite: 80, 80, 90, 95, 98, 91, 97 MB. High: 155, 153, 165, 170, 191, 174, 185. Rises on the first round, then levels off.
- Memory is measured after a forced clean-up; the goal text's v179 figures (167/364 MB) were read without one, so this table uses v179 measured the same way.
- Choices: steps 1-8 went out together as v180, not one by one, because each touched the same drawing code. v181 only shortens Lite shaders. Auto carries on in mid-flight from High, Medium, Fast or Ultra, and reloads to test the device only from Lite or Potato.
- Tried and dropped: drawing early while the map builds (no faster), a cheaper highlight formula (no faster).
- High and Ultra pictures compared with v179 on 4 maps, noon and sunset: no visible difference.
- Not proven: real frame rates, and the speed test's limits (only run on a computer without a graphics card). Ultra reached 103 textures after switching levels six times.

### v182 and v183: the last two limits
- Textures: v181 could still pass 100 on Ultra (103 after level changes, 110 in a crowded spot on Coral islands). Cause: every animal on screen has a tiny pose texture. Animals with a single joint are now plain meshes. Most seen on Ultra over a tour of each map: 91, 77, 86, 93; 40-spot tours of Red canyon and Coral islands: 90, 86. After six level changes: 85.
- Potato on Green isle had crept to 151k triangles: shutters, chimneys and other village parts under 2.2 m are left out, and background birds stop at 450 m. Now 140k.
- Fast, v179 to v183 (calls, triangles, MB): Green isle 569/1.30M/333 to 236/1.00M/150; Frozen fjords 399/1.03M/312 to 207/0.76M/140; Red canyon 437/1.54M/325 to 226/0.83M/138; Coral islands 435/1.40M/326 to 210/0.93M/145.
- Full numbers: tools/bench_v183.txt (Lite, Fast and High lines from v182, matches from v181; only Potato changed after). New checks: textour.js, ultex.js, reprog.js.

### v184: changing map again and again
- Twelve map changes in a row (tools/maplong.js), MB on Green isle at the start and after each round of four: Lite 73, 84, 84, 85; High 136, 157, 160, 160. Before: Lite 75, 93, 94, 95; High 148, 183, 183, 184. Textures on High: 54, 54, 54 (before: 58, 62, 66).
- Three attempts: (1) things not yet seen are sent to the graphics card in the hidden first frame, so their copies go at once: 23 MB less on High; (2) the same for meshes without an index list: no change; (3) the old map's animals are released: about 2 MB less.
- Real leak fixed: the drifting pollen's picture was kept at every map change on High.
- Still true: the first trip round the maps adds 11 MB on Lite and 21 MB on High. It does not repeat. Most of it looks like the models of the other maps' birds, kept because you can play as them.
- Load time against v179, one browser at a time: Lite -33, -33, -35, -31% (Coral islands from six runs each; two runs gave -29.9%); High -50, -48, -46, -50%.

### v185: memory over map changes, final benchmark
- Bird kinds nobody in the world is wearing are dropped once a new map stands, and rebuilt if picked. This was the last thing piling up.
- Sixteen map changes, MB on Green isle at the start and after each round of four: Lite 73, 79, 81, 81, 81; High 136, 145, 149, 148, 149. Textures steady (Lite 50-51, High 54). A snapshot comparison shows the small rise still left is mostly the browser's compiled code.
- Pictures against v179: High and Ultra, 4 maps, noon and sunset, 64 pairs. Largest average difference 1.71 of 255. The most different ones were also checked by eye: same.
- One final benchmark of every map and level on this build: tools/bench_v185.txt. All targets met. Closest calls: Frozen fjords High triangles -30.3%, Coral islands Lite load -30.3%.
- Eye control files (8.8 MB) checked with tools/eyefiles.js on v185: 0 asked for after loading and flying, 0 with the eye panel open, and they load only once "Turn on camera" is pressed.

### Not released yet: lighter Birdwatch matches (live version is still v185)
- Each bird's armour and weapon are now one skinned piece (heroes_gear.js sewGear/fitGear), with a simpler copy far away. Match on Green isle: Potato 200 to 139 draw calls, Lite 273 to 214. Potato triangles went from 244k to 261k and are not explained yet; pose textures add about 7.
- All 8 heroes looked the same as v185 on High (tools/gearshot.js).
- Left to do: check reloads, lock plates, cloak and the far copy on Potato, find the extra triangles, run the release checks, publish.

### v186: Potato graphics level is now called Luca
- Only the name on screen changed; the code and saved settings still say `potato`. Built from v185, so the lighter-match change above is still not live.

### Not released: work in progress towards Ultra Unreal
Free flight has no floating islands, arches or caves any more (Birdwatch keeps them); tested on all four maps. `src/film.js` (HDR sky, noise-made surface maps, motion blur, colour grade, High passes) loads and runs on Green isle at High with no shader errors, but its maps are not connected to any material, its pictures have not been compared and no release checks were run. The plan is in ULTRA_UNREAL.md and the prompt in ULTRA_GOAL.txt.

### v187 (Ultra: the world answers the bird)
- New on Ultra: gusts from the wings, clouds that open and close, prey that hangs from the talons, plus the ten light and surface effects.
- Live bug fixed on every level: carried prey was invisible (since v182), and shapes shared by several animals were left empty after loading (`sendAll` restored them in the wrong order), so pigeons and ducks lost their wings.
- Merged Birdwatch armour taken out: it adds triangles on Luca. Kept in `wip/gear_merge.patch`.

### v188 (Ultra: a living world, light, lens and sound), live
- New: `alive.js`, `notice.js`, `lens.js`, `sound.js`. All seven sections of ULTRA_UNREAL.md are built; nothing had to be logged as failed.
- All ten release checks passed (first written here as 22, which counted repeats). Whole-frame cost against v186 (table since replaced by tools/bench_v189.txt): Ultra 1.09 to 1.16 (1.15 at dawn with mist), High 1.00 to 1.02 (one reading of 1.069 on Green isle, 0.999 when repeated with more rounds), Lite 0.92 to 0.98, Luca 1.01 to 1.03. No textures pile up over map changes.
- Fixed while filming: runoff aliased into ladder lines on steep banks; mist dithered into dots over water; breath looked like cotton balls.
- Still looks fake: caught pigeon's body is stiff; caught rabbit laid on the ground looks hunched; snake skin lumpy; eagle's outer wing looks crumpled at the top of a slow upstroke and wing edges look sawtoothed close up; runoff barely shows on Red canyon's cliffs; far puddles have blocky edges; breath can't be seen against snow.
- Not proven: real fps on Ultra, and how any of the new sounds actually sound (levels were only measured).

### v189 (Ultra: second filming pass), live
Each line: what round one showed as fakest, then what round two showed after the fix.
- 0 Landing (arctic, tropics; then arctic, desert, tropics): body sank into the ground, eagle too orange at sunset, straight-cut snow puff. Fixed the sinking (`keepFeetUp`, drawn body only). Still fake: orange eagle at sunset, a small bird vanishes in tall grass.
- 1 Air (desert, island; then the same): body sank at take-off, orange leaves off a green tree, dust too even. Fixed the first; leaves now mostly match the tree. Still fake: even dust, odd orange leaf.
- 2 Cloud (island, arctic; then arctic, tropics): blocky holes in thin cloud over peaks, bird tiny against the hole, faint swirl. Fixed the blocks (faint traces remain when enlarged). Still fake: soft swirl.
- 3 Carrying (island, desert; then island, tropics): caught bird lay flat and stiff, wings did not trail, rabbit bulky. Birds now hang head down with trailing wings. Still fake: rabbit hunched when laid down, lumpy snake skin.
- 4 Bird (tropics, desert; then arctic): shaken water came off as big flakes and starbursts, sawtooth wing edges, crumpled outer wing. Drops are now fine. Still fake: both wing faults.
- 5 Animals (earlier rounds in v188; then arctic, desert, island): birds were too small and camouflaged, fixed in v188. Still fake: evenly spaced prints, rabbits filmed in a row.
- 6 Lens (v188 rounds; then desert twice, island): heat shimmer moved less than a pixel. Now stronger, with a faint mirage. Still fake: puddles read as grey patches, weak runoff on Red canyon, breath unseen on snow.
- 7 Sound: levels only, nobody has listened. Read twice, not changed: leaves 0.073 at a tree, sand 0.041 low over desert, echo 0.71 in a canyon, ear wind only above cloud.
- All ten release checks exit 0, plus the Ultra run and the four High map loads. (The logs print some results more than once; v188's "22 checks" was these same ten, counted with repeats.) Cost against v186 (tools/bench_v189.txt, more rounds than v188): Ultra 1.10 to 1.27, High 0.98 to 1.02, Lite 0.94 to 0.98, Luca 0.99 to 1.04.

### v190 (Lite and Luca repaired), live
- **Bug, live from v187 to v189:** on Lite and Luca the grass, tree and fur shaders failed to build (`uAB` was not declared in the fallback of `AIR_GLSL`), so those levels drew no grass. No test noticed. It showed up as Lite being 6% "cheaper" than v186. The v187-v189 Lite and Luca cost figures above are therefore wrong.
- `tools/shaders.js` now builds every shader on all six levels and four maps, and `rel.sh` runs it. `tools/pixels.js` compares Lite pictures between builds: v190 differs from v186 no more than v186 differs from itself.
- Section 7, two rounds (Green isle tree, Red canyon). Round one: the stall rumble (up to 0.30) drowned the leaves (0.11 or less) and throbbed at a fixed rate. Now 0.03 to 0.06, uneven, following the wingbeat; echo builds 0.28 to 0.86 between the walls. Still fake: gliding over water sounds flat and steady. Nobody has listened.
- Orange leaves no longer come off green trees on Green isle.
- Cost against v186 (tools/bench_v190.txt): Ultra 1.11 to 1.16, High 0.97 to 1.02, Lite 0.99 to 1.01, Luca 0.99 to 1.01.

### v191 (Ultra: sections 0 and 7 reviewed properly), live
- Section 0, round one (Frozen fjord and Coral islands water, 7 frames each; close-ups on Green isle and Red canyon). Fakest: clouds mirrored in the water were hard white scraps; grass up close was flat green card and filled the lens; sunset dust was red. Round two: mirrored clouds are smeared soft, blades have a rib, veins and sun through them and never fill the lens, dust is dust-coloured. Then the eagle glowed blood red at sunset: the grade's contrast now works on brightness, so browns stay brown. Still fake: the eagle's chest is too smooth, flattened desert grass turns to thin sticks, a lens drop reads as a black ring on dark water.
- Section 7, recorded from the game and looked at (`tools/listen.js`, `listen.py`). Round one: the canyon and sand sounds centred near 12 kHz (static) and sand varied only 2% (a machine). Round two: everything centres at 3.5 to 4.9 kHz, comes in uneven gusts, nothing clips (peak 0.48), wingbeats show as soft low thumps. Still fake: it is all shaped noise, no recordings. No person has listened.
- Building that noise first took about 200 ms, a stutter at take-off; now about 20 ms.
- All release checks pass, every shader builds on all six levels. High (2 maps) and Lite (4 maps) pictures match v186 as closely as v186 matches itself.
- Cost against v186 (tools/bench_v191.txt): Ultra 1.11 to 1.26, High 1.00 to 1.03, Lite 0.97 to 1.03, Luca 0.96 to 1.00.

### v192 (Ultra: sections 2 to 6 filmed twice each on the same build), live
- Section 2, clouds (Green isle, Coral islands). Round one: the hole a bird leaves was a faint smudge. Round two: it opens dark, then the wind drags it into a curved streak. Still fake: soft edge, and it shows about a second late.
- Section 3, carried prey (Green isle, Red canyon, Coral islands, Frozen fjord). Round one: snake twisted and lumpy, rabbit sat up beside the eagle. Round two: the snake hangs in a loop between both feet and its skin bends without twisting; the rabbit lies on its side on the real ground. Still fake: a carried parrot's body is stiff.
- Section 4, the bird (Red canyon, Green isle, Frozen fjord, Coral islands). Round one: saw-toothed wing edge, hand folding shut, thumb feathers standing up like a tuft. Round two: feathers overlap into a clean line, the wrist flexes without folding, thumb feathers lie flat. Still fake: smooth chest, ragged tips on a folded eagle wing.
- Section 5, animals (Green isle, Frozen fjord). Round one: white hares and brown eagles glowed orange at sunset. Round two: cream hare, brown eagle, white snow. Still fake: tracks evenly spaced, distant flock is plain black shapes.
- Section 6, weather and camera (Green isle, Red canyon). Round one: puddles were white jagged patches, rain a few thick scratches, cliffs dry, lens drops black rings. Round two: fine rain at five depths with a veil in the distance, dim soft puddles, water down the rock, drops soft. Still fake: cliff water looks a little painted, puddles hard to notice in long grass.
- Release checks pass, all shaders build on all six levels. Cost against v186 (tools/bench_v192.txt): Ultra 1.12 to 1.17, High 0.99 to 1.03, Lite 0.99 to 1.00, Luca 0.98 to 1.02. Three first readings were over 1.05 and came back in line with more rounds.

### v193 (Ultra: section 1 filmed twice on the same build), live
- Section 1, wings move air (Green isle tree, Red canyon take-off, Frozen fjord snow, Coral islands palm close-up; 6 frames each). Round one, fakest: pink petals like cut paper falling off a palm; a broad tree that hardly moved as the eagle passed; dust as an even haze. Round two: leaves are leaf-sized and leaf-coloured, near branches lift and swing back twice as far, sand and snow roll out as an uneven ring with a clear patch under the bird. Still fake: the trunk never moves, dust clumps are soft-edged.
- With v191 (sections 0 and 7) and v192 (sections 2 to 6), every section has now had two filmed rounds on a current build.
- Release checks pass, all shaders build on all six levels. Cost against v186 (tools/bench_v193.txt): Ultra 1.07 to 1.11, High 1.00 to 1.02, Lite 1.00 to 1.02, Luca 0.99 to 1.01. Two High first readings were over 1.05 and came back in line with more rounds.

### v194 and v195 (FPV flight, wallpaper loops), live
- FPV flight setting (J): stick sets turn rates, no levelling or help. Checked: normal flight gives the same path as v193; full rolls, loops, inverted flight, stalls and yaw in simulation; keys and mouse in the browser; works in Knockout and leaves computer birds alone.
- Wallpaper recorder (K): 3 to 30 s, end blended into the start, MP4 in Chromium. Seam 3.1 to 3.3 against 13.8 to 14.6 between unrelated frames. Page now declares `downloads`; people on the public link cannot save (platform rule), so they are told to use Full screen.
- v194 passed all release checks; v195 changes two messages only (recorder test re-run). Untested: real save on claude.ai, feel, a gamepad, touch.

### v196 (FPV obeys physics, normal camera back), live
- FPV turning now has momentum, comes only from airflow, and is limited by lift: slow flight goes soft, hard pulls stall, a vertical climb ends in a tail slide, upside down it falls. Without flapping it never gained energy against the air in 168 random half seconds (tools/fpvsim.js).
- J no longer changes the camera. Views: chase (level, through a whole loop at most 9 degrees a frame in the test browser), bird's eye, and Rolling (the old FPV camera). G steps through them.
- Fixed: the Ultra camera lean was still acting in FPV, because the v194 fix had gone into a generated block. All release checks pass. Feel, gamepad and touch untested.

### v197 (wallpaper is now a film of the flight), live
- K no longer records the screen. It notes the flight, then replays it from outside with cinematic cameras (six kinds of shot, a new one about every 4 seconds, slow motion around a catch) and records that. The end fades into the start. Filming takes as long as the flight and can be cancelled.
- Checked by looking at frames of the saved files: Green isle and Red canyon on Lite, Green isle on Ultra, falcon and eagle, plus an owl walking. Last frame against first 1.8 to 2.4, unrelated frames 48 to 66. Cancelling puts the bird and scene back exactly.
- All release checks pass. Weak spots: a tower or roof can still cross the shot in the village, and the wide shot shows a small bird. Untested: real speed, a real save on claude.ai, a hidden tab during filming, phones, other players in the shot.
