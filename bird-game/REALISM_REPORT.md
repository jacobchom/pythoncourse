# Realism pass 1: v135 to v142

Picture: `before-after-v135-v141.jpg`. Left three columns v135, right three v141, same spots, High.
Rows: Green isle, Frozen fjords, Red canyon, Coral islands.

| Area | Version | Fakest before | Now |
|---|---|---|---|
| 1 Photo textures | 136 | streaky cliffs, "giraffe" cracks, flat bark | CC0 scans on rock, earth, paths, turf, snow, bark (`assets/tex/SOURCES.md`) |
| 2 Trees | 137 | huge cartoon leaves, paper pines, near-black crowns | small forked leaf sprays, bottlebrush pines, light through crowns |
| 3 Ground and cliffs | 138 | melted-wax edges, corduroy sand, smeared rock | gritty edges, patchy ripples, deeper relief |
| 4 Birds and animals | 139 | plastic fish and snakes, toy rabbits, roof-tile underwings | scales, rayed fins, softer coats, uneven feather rows |
| 5 Lighting | 140 | crisp far mountains, black-green shade, flat pink sunset | blue air haze, lighter shade, golden sunset |
| 6 Water and weather | 141, 142 | cut-out hills in storms, blank Lite storm sky, no whitecaps | storms close in, storm clouds, whitecaps, settling snow, wet ground |

Not found as CC0: leaves (only MIT-licensed), lawn grass, loose sand. Those are still drawn by code.

## Frame time, new / v135 (1.00 = same speed), test browser without a graphics card
Measured on v142, old and new side by side, both page orders.

| Map | High ground | High cliff | Lite ground | Lite cliff |
|---|---|---|---|---|
| Green isle | 1.05 | 0.88 | 0.90 | 0.93 |
| Frozen fjords | 1.08 | 0.98 | 0.89 | 0.93 |
| Coral islands | 1.01 | 0.92 | 0.94 | 0.93 |
| Red canyon | 1.00 | 0.99 | 0.92 | 0.92 |

v135 against itself read 0.91-0.95 in Lite and 0.99-1.04 on High, so Lite means "about the same", not faster. The same view can read several percent differently from run to run.
Green isle, fjords and Coral islands in Lite were timed on v141; Lite's only change since then is how snow settles, which does nothing in clear weather.
Correction: v141 was over the 10% limit on High fjords ground (+10.7% in the longest run). An earlier copy of this report averaged that down to +8%. Fixed in v142.
Not measured: real devices, and frame time during storms.

## Still fake
1. From high up the change is modest: smooth green hills with hard outlines, evenly dotted plants.
2. Clouds are flat pictures.
3. Lite: smooth slopes and canyon walls close up, plain fur.
4. Leaf cards seen edge-on make thin streaks; trunk joins show close up.
5. No snow on roofs or rocks; trees and houses do not reflect in water.
6. Owl's face is flat; duck and parakeet colours are too strong.

All movement was judged from frame sequences, not at real speed. Snow settling, rain wetting, and duck and songbird wingbeats were checked for v142: snow used to arrive all at once and now spreads in patches.

# Realism pass 2: v143 and v144

| Area | Version | Fakest before | Now |
|---|---|---|---|
| 1 Photo textures | 143 | no new free photos reachable | same scans, better matched to the land |
| 2 Trees | 144 | whole boughs painted white, leaf streaks, straight black twigs | clumped snow, thinning sprays, crooked twigs |
| 3 Ground and cliffs | 143 | flat beige canyon floor, camouflage mesas, Lite triangles | dry washes with scrub, darker valleys, smooth Lite cliffs |
| 4 Birds and animals | 144 | flat owl face, neon duck and parakeet, glittery heads | bowl-shaped owl face with a ruff, natural colours |
| 5 Lighting and sky | 144 | brush-stroke high cloud | fine combed streaks |
| 6 Water and weather | 144 | bare roofs and rocks in a blizzard, hard foam, sharp glint in sandstorms | snow settles on everything, finer foam, faint glint |

## Frame time, v144 / v135

| Map | High ground | High cliff | Lite ground | Lite cliff |
|---|---|---|---|---|
| Green isle | 1.02 | 0.86 | 0.93 | 1.04 |
| Frozen fjords | 0.99 | 1.07 | 0.92 | 0.93 |
| Coral islands | 1.08 | 0.93 | 0.94 | 0.92 |
| Red canyon | 0.92 | 0.95 | 0.92 | 0.95 |

Same method and same limits as pass 1: no graphics card, several percent of noise, storms not timed.

## Still fake after pass 2
1. From high up: smooth hills with hard outlines.
2. Clouds are flat pictures.
3. Trees and houses do not reflect in water (blocked: drawing the scene twice would break the speed limit).
4. Lite: distant snow pines are white in tiers, some pines are blue-green.
5. Trunk joins and dark twigs right in front of the camera.

The leaf thinning was not checked in motion; the snow was.


# Realism pass 3: v145 and v146

Before (v144, left of each pair) and after (v146, right) from the same fixed spots on all 4 maps: `report/pass3_high.jpg` and `report/pass3_lite.jpg`. Rows: ground close up, trees, cliff, animal, sunset, shore, storm. Columns: Green isle, Frozen fjords, Red canyon, Coral islands.

The honest summary: side by side, most pairs differ only a little. The clearest gains are Lite's tree colours, tree reflections on High, softer noon skies and the animals' coats.

These fixed-spot shots were taken after the first release (v145), as an audit. They showed that v145's extra shade light washed out snow, flattened dark rock and spoiled sunsets on High; v146 fixes that.

## The three fakest things per area, and what happened

**1. Photo textures**
1. Leaves have no photo: **blocked**, the main CC0 sites are unreachable and 12 npm searches found nothing usable.
2. Lawn grass has no photo: **blocked**, same reason. Generated ground colour improved from the air instead.
3. Loose sand has no photo: **blocked**, same reason.

**2. Trees**
1. Lite's far snow pines were white in tiers: now broken snow.
2. Lite's pines were blue-green: now natural greens.
3. Leaves might flicker as they thin out edge-on: no popping in the frames checked.

**3. Ground and cliffs**
1. Near-black shaded grass on High: slightly lighter, still dark.
2. Canyon sand edge looked like camouflage: now a soft edge.
3. One-colour ground from the air: now dry and lush patches with scrub.

**4. Birds and animals**
1. Even orange fox and deer coats: now grizzled.
2. Eagle and osprey wings all one brown: now dark flight feathers.
3. Yellow duck bill: now olive.

**5. Lighting**
1. Over-blue noon sky: now softer.
2. Repeated high-cloud streaks: now sparser.
3. Dark noon shade: only a little better.

**6. Water and weather**
1. Woods missing from reflections: now mirrored on High.
2. Sun glint on water in sandstorms: gone.
3. Houses missing from reflections: **blocked**, needs the scene drawn twice.

## Movement, checked with frame sequences
- Trees: 8 small camera steps round a hedge, 4 round a pine: no popping.
- Animals, 8 frames each: rabbit, red deer, reindeer, arctic fox and flying mallard cycle cleanly. The red fox and pigeon were shot again on the released build in High and Lite (`report/pass3_movement.jpg`): the fox runs through a full stride and the pigeon through full wingbeats. The first try showed neither because of faults in the test script, not the game.
- Weather: blizzard snow and a Lite storm sky build up gradually over 8 frames. Water: reflections shift with the waves over 6 frames.
- Ground, all 4 maps, High and Lite (`report/pass3_glide_high.jpg`, `pass3_glide_lite.jpg`, rows 1-8): the camera glides 6 small steps just above the ground and 6 steps higher up. Patches, scrub and rock stay fixed to the land, with no popping or shimmer seen in stills.
- Lighting, same files, rows 9-12: 6 sunset frames with the world running. The light is steady; clouds barely move in that time. The sun does not travel in this game, so the four times of day were switched live instead (`report/pass3_times_of_day.jpg`): sky, land and haze change together on every map.

## Frame time, new / v135 (1.00 = same speed)

| Map | High ground | High cliff | High from the air | High low over water | Lite ground | Lite cliff | Lite from the air | Lite low over water |
|---|---|---|---|---|---|---|---|---|
| Green isle | 1.03 | 0.90 | 0.92 | 1.00 | 0.92 | 0.98 | 1.01 | 0.94 |
| Frozen fjords | 0.95 | 1.00 | 0.90 | 1.01 | 0.95 | 0.96 | 0.93 | 0.92 |
| Coral islands | 1.03 | 0.92 | 0.92 | 0.98 | 0.94 | 0.93 | 0.98 | 0.89 |
| Red canyon | 0.86 | 0.97 | 0.81 | 0.97 | 0.94 | 0.93 | 1.00 | 0.95 |

Storms, timed for the first time (storm, blizzard or sandstorm):

| Map | High village | High shore | Lite village | Lite shore |
|---|---|---|---|---|
| Green isle | 1.06 | 0.97 | 0.95 | 0.98 |
| Frozen fjords | 0.97 | 0.90 | 0.96 | 0.96 |
| Coral islands | 1.02 | 0.91 | 0.95 | 0.91 |
| Red canyon | 0.95 | 1.00 | 0.95 | 1.02 |

No graphics card, so several percent of noise. The same build against itself read 1.00. All ground and cliff columns, High and Lite, were timed on the released v146 build. The from-the-air and low-over-water columns are from v145, and storms are from v146 just before its last small edit, which only skips work.

## Still fake after pass 3
1. From high up: smooth hills, flat hard-edged snow patches.
2. Clouds are flat pictures.
3. Houses do not reflect in water; Lite has no reflections of land at all.
4. Near-black grass under trees in Lite on the Coral islands (two tries, little change). Noon shade on Green isle grass is still dark on High.
5. Lite: blotchy mesa tops, one bare grey slope in the fjords.

# Ultra pass
A new opt-in setting. Frame times compare whole frames, Ultra against High, in a test browser with no graphics card. Speed on a real graphics card is not known.

## Step 1: Ultra setting (v149)
Three fakest things it exists to fix: flat picture clouds, bare smooth far hills, and flat light with no contact shadows. The setting itself changes nothing you can see; steps 2 to 5 do.
Checked: off by default, loads on all 4 maps, switches to and from every other setting, resizes, works in bird's-eye view, and drops to High by itself when frames are slow.

## Step 2: 3D clouds (v149)
Three fakest things before:
1. Clouds were flat pictures that turned to face you and faded to mist as you got close.
2. From above they were cut-outs with no depth.
3. The sun lit every cloud the same way, so a cloud in front of the sunset was as bright as one behind you.

All three fixed: `report/ultra_clouds.jpg` (each pair: High before, Ultra after; Green isle, Frozen fjords, Red canyon, Coral islands).
Movement: `report/ultra_clouds_movement.jpg`, 12 frames between pictures, flying at a cloud and gliding under a storm. No ghost trails, flicker or popping. An earlier version showed fine stripes and smeared edges while turning; most of that is gone.

| Ultra / High | Wide view | Looking up | Low | From 900 m |
|---|---|---|---|---|
| Green isle | 1.06 | 1.22 | 1.16 | 1.25 |
| Coral islands | 1.20 | 1.31 | 1.01 | 0.96 |
| Coral islands, storm | 1.47 | 1.46 | 1.18 | 1.36 |
| Frozen fjords, blizzard | 1.22 | 1.04 | 1.03 | 1.04 |

Red canyon (1.06 to 1.41) and clear Frozen fjords (0.98 to 1.15) were timed just before the last change to the cloud shapes.

High and Lite against v147: Lite 0.90 to 0.94. High on Coral islands 1.03 ground, 0.98 cliff. High on Green isle varied between runs: ground 0.90, 1.08, 1.03; cliff 1.05, 1.04, 1.08. A direct comparison showed the same draw calls and shaders, and triangles within 0.04%, so this is put down to noise.

Still fake: far clouds can look like popcorn, faint stripes on some mid-distance clouds, and cloud shadows on the ground do not match the clouds above.

## Step 3: distant hills (v150)
Three fakest things before:
1. Slopes were smooth as cloth: no gullies, no ribs.
2. Snow lay in flat white sheets with cut-paper edges, whatever the slope was doing.
3. Far woods were dots on a lawn, and canyon walls met the sand with no fallen rock.

After: `report/ultra_hills.jpg` (each pair: before, after; one map per row). Gullies run downhill and branch, snow fills them and leaves the ribs bare, woods close into a canopy, rubble lies under the canyon walls. Clearest from the air. The low Green isle view and the close canyon view change least.
Movement: `report/ultra_hills_movement.jpg`, low glides on Green isle and Coral islands. No popping or shimmer seen in the frames. The point where the canopy fades in (300 to 750 m) was not filmed up close.

| Ultra / High | Wide view | Looking up | Low | From 900 m |
|---|---|---|---|---|
| Green isle | 1.32 | 1.18 | 1.05 | 1.11 |
| Coral islands | 1.14 | 1.83 | 1.19 | 1.36 |
| Frozen fjords | 1.33 | 1.06 | 0.92 | 1.14 |
| Red canyon | 1.36 | 1.30 | 0.91 | 1.44 |

One round each, so expect about 10% of noise.
High against v147: Coral islands 0.98 ground, 0.99 cliff. Frozen fjords 1.01 ground, and 1.06 then 0.87 cliff on a repeat (average 0.96). Lite: 0.92 to 0.95 on Green isle and Frozen fjords. High on the other two maps was not timed again; its ground code gains one constant.

Still fake: hill outlines are still smooth because only the light changed, big fjord cliffs near you look the same as before, and some low snow patches still have hard edges.

## Step 4: light (v151)
Three fakest things before:
1. Nothing beyond about 130 m cast a shadow, so houses and trees floated on the grass.
2. Dark patches on the ground drifted about with no cloud above them to match.
3. Looking toward the sun, hills were flat cut-outs with no glow or beams in the air.

After: `report/ultra_light.jpg` (each pair: before, after; two views per map). Clearest in the side-lit villages on Green isle and the fjords, and at sunset in Red canyon. The canyon village changes little because it sits in the shade of a cliff. The mountainside on Coral islands, seen toward the sun, also changes little. My first two tries were too faint to pass.
The side-lit village view was added during this step, because in the older fixed views the sun is behind the camera and shadows hide behind what casts them.
Movement: `report/ultra_light_movement.jpg`, low glides on Green isle and Red canyon. No grain, smearing or popping seen. The thin pale streaks in the canyon frames are the game's speed lines and are in v150 too.

| Ultra / High | Wide view | Looking up | Low | From 900 m |
|---|---|---|---|---|
| Green isle | 1.33 | 1.13 | 1.38 | 1.33 |
| Coral islands | 1.09 | 1.42 | 1.08 | 1.29 |
| Frozen fjords | 1.34 | 1.54 | 1.22 | 1.26 |
| Red canyon | 1.30 | 0.89 | 1.18 | 1.00 |

One round each, camera still, so the far shadow redraw is not included.
Green isle against v147: High 0.92 ground, 1.01 cliff. Lite 0.89 and 0.92. The other maps were not timed again in High and Lite, since this step only adds passes that run in Ultra.

Still fake: far shadows are soft blobs, bounced light only comes from what is on screen, and hills still cast a blurry map-wide shadow. Some shade on Green isle in the morning is very dark.

## Step 5: water (v152)
Three fakest things before:
1. Boats, lighthouses and houses had no reflection at all.
2. Hills and woods reflected as one flat dark shape with no colour or detail.
3. Canyon water was plain dark green under bright red cliffs.

After: `report/ultra_water.jpg` (each pair: before, after; Green isle, Frozen fjords, Red canyon, Coral islands). The difference is obvious on every map and strongest in the fjords and the canyon. It is weakest from high up and for the boat far out on open sea. In a storm the reflections fade to a faint streak. No village house stands right at the water in these views, so the building shown is the lighthouse; houses use the same code.
Movement: `report/ultra_water_movement.jpg`, a low glide toward the Green isle shore. Reflections stay attached. No grain, smearing or popping seen in the frames.

| Ultra / High | Low over water | 60 m over water |
|---|---|---|
| Green isle | 1.35 | 1.23 |
| Coral islands | 1.40 | 1.16 |
| Frozen fjords | 1.14 | 1.25 |
| Red canyon | 1.28 | 1.42 |

Coral islands and Frozen fjords were timed just before the last ripple tuning, which adds no work.
Against v147: Lite 0.92 on Coral islands and 0.90 to 0.91 on Frozen fjords. High on Frozen fjords 1.00 ground, 1.01 cliff; Red canyon 0.99 and 1.00. High on Coral islands varied: cliff 1.06, 1.07, 0.97 (average 1.03), ground 0.97, 0.99, 1.11 (average 1.02). High never runs this code and is level with v151, so this is put down to noise.

Still fake: a reflection is cut off where the real thing leaves the screen, the lighthouse top is missing from its reflection in some views, the older dark hill shape can show beneath the new one with a hard edge, and clouds are not mirrored in detail.
