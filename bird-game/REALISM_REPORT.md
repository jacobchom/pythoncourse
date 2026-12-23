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


# Realism pass 3: v145

| Area | Looked fake before | Now |
|---|---|---|
| 1 Photo textures | no new free photos reachable (blocked) | generated ground colour broken into dry and lush patches from the air |
| 2 Trees | Lite snow pines white in tiers, blue-green pines | broken snow, natural greens |
| 3 Ground and cliffs | near-black shaded grass, camouflage sand edges | lighter shade, sand thins out over red soil |
| 4 Birds and animals | even orange coats, one-brown eagle wings, yellow duck bill | grizzled coats, dark flight feathers, duller colours |
| 5 Lighting and sky | over-blue noon sky, heavy repeated streaks | softer blue, sparser streaks |
| 6 Water and weather | bare reflections, glint in sandstorms | woods mirrored on High, no glint |

## Frame time, v145 / v135

| Map | High ground | High cliff | High from the air | High low over water | Lite ground | Lite cliff | Lite from the air | Lite low over water |
|---|---|---|---|---|---|---|---|---|
| Green isle | 1.02 | 0.91 | 0.92 | 1.00 | 0.91 | 0.98 | 1.01 | 0.94 |
| Frozen fjords | 0.96 | 1.01 | 0.90 | 1.01 | 0.95 | 0.95 | 0.93 | 0.92 |
| Coral islands | 1.06 | 0.91 | 0.92 | 0.98 | 0.94 | 0.92 | 0.98 | 0.89 |
| Red canyon | 0.91 | 0.96 | 0.81 | 0.97 | 0.94 | 0.95 | 1.00 | 0.95 |

No graphics card, several percent of noise, storms not timed. The ground and cliff columns were timed just before the final speed-up of the water shader.

## Still fake after pass 3
1. From high up: smooth hills, flat hard-edged snow patches.
2. Clouds are flat pictures.
3. Houses do not reflect in water; Lite has no reflections of land at all.
4. Lite: blotchy mesa tops, one bare grey slope in the fjords.
5. Noon shade on Green isle grass is still dark.
