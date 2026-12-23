# Realism pass 1: v135 to v141

Picture: `before-after-v135-v141.jpg`. Left three columns v135, right three v141, same spots, High.
Rows: Green isle, Frozen fjords, Red canyon, Coral islands.

| Area | Version | Fakest before | Now |
|---|---|---|---|
| 1 Photo textures | 136 | streaky cliffs, "giraffe" cracks, flat bark | CC0 scans on rock, earth, paths, turf, snow, bark (`assets/tex/SOURCES.md`) |
| 2 Trees | 137 | huge cartoon leaves, paper pines, near-black crowns | small forked leaf sprays, bottlebrush pines, light through crowns |
| 3 Ground and cliffs | 138 | melted-wax edges, corduroy sand, smeared rock | gritty edges, patchy ripples, deeper relief |
| 4 Birds and animals | 139 | plastic fish and snakes, toy rabbits, roof-tile underwings | scales, rayed fins, softer coats, uneven feather rows |
| 5 Lighting | 140 | crisp far mountains, black-green shade, flat pink sunset | blue air haze, lighter shade, golden sunset |
| 6 Water and weather | 141 | cut-out hills in storms, blank Lite storm sky, no whitecaps | storms close in, storm clouds, whitecaps, settling snow, wet ground |

Not found as CC0: leaves (only MIT-licensed), lawn grass, loose sand. Those are still drawn by code.

## Frame time, new / v135 (1.00 = same speed), test browser without a graphics card
| Map | High ground | High cliff | Lite ground | Lite cliff |
|---|---|---|---|---|
| Green isle | 1.00 | 0.97 | 0.90 | 0.93 |
| Frozen fjords | 1.08 | 1.09 | 0.89 | 0.93 |
| Coral islands | 1.04 | 0.99 | 0.94 | 0.93 |
| Red canyon | 1.08 | 1.08 | 1.05* | 1.07* |

The method is off by several percent: v135 against itself read 0.91-0.95 in Lite and 0.99-1.04 on High, so Lite means "about the same", not faster.
Coral islands and Red canyon on High were timed just before the last speed-up. * Red canyon in Lite comes from separate runs, a noisier method.
Not measured: real devices, and frame time during storms.

## Still fake
1. From high up the change is modest: smooth green hills with hard outlines, evenly dotted plants.
2. Clouds are flat pictures.
3. Lite: smooth slopes and canyon walls close up, plain fur.
4. Leaf cards seen edge-on make thin streaks; trunk joins show close up.
5. No snow on roofs or rocks; trees and houses do not reflect in water.
6. Owl's face is flat; duck and parakeet colours are too strong.

All movement was judged from frame sequences, not at real speed. Snow settling, rain wetting and small birds' flapping were not checked in motion.
