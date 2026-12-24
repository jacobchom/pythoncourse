# Birdwatch: bigger battlegrounds

"Birdwatch" is the name of the hero shooter. This file is the plan for new landforms and larger arenas. Rules for heroes,
weapons and modes stay in HEROES_DESIGN.md.

## Aim
A match should range over roughly 1,200 m of varied ground instead of 560 m around one village. The village stays the
middle. Landforms give reasons to leave it: cover, height, short cuts, ambush spots and health.

## Landforms on each map
| Map | Landforms |
|---|---|
| Green isle | A wooded limestone ravine with a stream and two natural arches over it; a sea-cave style tunnel through a hill; three floating islands with turf, trees and hanging roots |
| Red canyon | A slot canyon with overhangs; a row of big sandstone arches; a cave through a mesa; balanced rocks and floating mesa slabs |
| Frozen fjords | An ice-walled crevasse; ice arches; a blue ice cave; floating rock and ice shards with snow caps |
| Coral islands | A jungle gorge with a waterfall; a lava tube; sea stacks and a sea arch; floating islands with palms and vines |

- Heights are carved into the ground where the shape is a valley (ravines). Arches, caves, overhangs and floating islands
  are separate rock models standing in or over the ground.
- Trees, ferns, grass tufts, rocks and materials are the ones already in the game.
- Everything solid blocks birds and shots, can be landed on, and can be flown under or through. Openings are at least 14 m
  wide, so the largest bird fits with its wings out.
- The landforms are in Free flight too: same place, same collisions.
- Existing villages, nests, rings and animals stay where they are.

## Making matches use the space
- Arena radius about 600 m (now 280-300), ceiling 220 m. Bases about 430 m from the middle.
- Knockout: health packs and a timed "supply drop" move between landforms, so the fight moves.
- Control: the three zones become three different places: the village, the ravine or arches, and a floating island.
- Escort: a longer route that runs past or through a landform.
- Coming back: a launch boost out of the base, so a respawn reaches the fight in under 12 s.
- Computer players plan a path through openings, use landforms as cover, and never get stuck in a cave.
- The match map and markers show the landforms and the edge of the arena.

## Must stay true
- Free flight no more than 5% slower than version 166; a full 4v4 fight no more than 25% slower than Free flight in the
  same view.
- Balance: every hero wins 45-55% overall over at least 1,000 matches on the new arenas, and no match gets stuck.
- Match length stays between 4 and 10 minutes.
- Close-up pictures of each landform must hold up beside the present cliffs and villages.
