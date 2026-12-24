# Birdwatch report: version 167

Steps 1 to 7 of BIRDWATCH_GOAL.md are released together as one version, because the arenas are built on the landforms.
Everything was measured in a test browser without a graphics card. Nobody has played it on a real computer yet.

## Steps 1 to 4: landforms on every map
- **Green isle:** a ravine with a stream, two rock arches, a cave with a skylight, four floating islands.
- **Red canyon:** a slot canyon with two bridges, three big arches, a cave, six balanced rocks, three floating slabs.
- **Frozen fjords:** a crevasse, three ice arches, a blue ice cave, floating rocks with snow and icicles.
- **Coral islands:** a jungle gorge with a tall waterfall, a lava tube, a sea arch with stacks, four floating islands.
- All of it is in Free flight too. It blocks birds and shots, and can be landed on, walked on and flown through.
- Trees, ferns, boulders and rock photos are the ones the game already had.
- Villages and nests stand exactly where they did in version 166 (38 of 38 houses on each map, High and Lite).

Pictures: `report/bw_before_after.jpg` (left 166, right 167), `report/bw_landforms.jpg`, `report/bw_lite.jpg`.
Solidity test: 50/50, 100/102, 59/60 and 79/82 checks. The misses are birds resting on a thin lip or paddling on the sea.

## Step 5: bigger matches
- Arena radius 600 m (was 280 to 300), ceiling 220 m.
- **Bases** are 400 m from the village, 230 m on Frozen fjords, where farther out one base would sit on a mountain. The plan said 430 m.
- **Knockout:** a supply drop falls at a new place about every 50 s. Holding it gives 2 points, healing and ultimate charge.
- **Control:** two of the three zones are now landforms (cave, canyon, arch or floating island). Teams change ends.
- **Escort:** routes are 410 to 600 m (were about 310 m).
- **Tail wind:** carries birds from their base back to the fight. Half are fighting again within about 10 s of being knocked out.
- **Map:** a round map at the top left shows land, landforms, bases, the goal, teammates, and enemies who fire or come near.

Pictures: `report/bw_matches.jpg`.

## Step 6: computer players
- They plan a route through caves, arches and canyons when they can't fly straight to the goal.
- No stuck birds in 12 matches watched on the final build, nor in about 60 on earlier builds.

## Step 7: balance
Balance run, 1,080 matches on Normal, on the build before the last visual and village-placement fixes; then 360 on the final build.

| | Redline | Longshot | Bastille | Ironclaw | Patch | Hush |
|---|---|---|---|---|---|---|
| 1,080 matches | 51% | 49% | 49% | 51% | 48% | 52% |
| 360 on the final build | 52% | 47% | 52% | 48% | 48% | 52% |

- Typical length: Knockout 4 min, Control 6 min, Escort 8 min; 80% fall between about 3 and 11.5 min. The plan was 4 to 10.
- Changed: Hush's darts do 24 damage and heal 32 (were 22 and 30). Patch has 255 health (was 270).

**Weak things found and fixed:** the tail wind ran out early for the team with the longer trip (one zone went 79% to one side); no
match map; no waterfall in the gorge; a floating rock almost touching the ground; villages had moved; Lite drew High's rock surface.

## Speed
| | Result | Limit |
|---|---|---|
| 4v4 fight against Free flight, Lite | 0.67 to 0.87x | 1.25x |
| 4v4 fight against Free flight, High | 0.78x | 1.25x |
| Free flight against 166, usual views, Lite | 0.96 to 1.12x | 1.05x |
| Free flight against 166, close to the landforms, Lite | 0.95 to 1.12x | 1.05x |
| Free flight against 166, usual views, High | 0.99 to 1.08x | 1.05x |

**Over the limit:** some views. The clearest is Red canyon facing the new rock, about 8 to 12% slower after three rounds of fixes.
The timing is noisy: the page opened second reads about 15% slower, so close-up figures average both orders. The usual views were timed
in one order only. High was timed before the last changes.

## Checks
All 14 release checks pass on the final build. The flight-control test (no failures) ran on the build before the last fixes.

## Still weak
1. Real frame rate and fun are unknown.
2. Ravine walls are flat with straight creases up close, because the ground grid is coarse there.
3. Blue won 53% of the last 1,440 matches. The cause isn't known.
4. The balance test uses computer players only.
5. Lite and High place houses differently (as before), so two people online on different settings can see different cover.
