# Birdwatch 2: moves, mechanics and upgrades

Starts from version 167. Gameplay first: reuse existing models, plants, materials and effects. No new graphics work beyond what a new
mechanic needs to be readable. All names, designs and sounds are original.

## 1. Stacking movement moves
**Rule:** a move holds several charges. Each use spends one. Charges refill one at a time, at the same speed as today's cooldown.
You are locked out only when all are gone. Show the charges as pips on the button, with a sound when one returns.
A respawn refills everything. A 0.35 s gap between uses stops one key press spending two.

| Move | Now (v167) | New |
|---|---|---|
| Falcon power burst (V) | 1 use, 7 s | 3 charges, 7 s each |
| Eagle heavy wingbeats (V): Bastille, Ironclaw, Patch | 1 use, 5 s | 3 charges, 5 s each |
| Osprey hover (V), the only bird that hovers | no time limit | stays unlimited, plus **hover dash**: tap a direction while hovering to dart 12 m; 3 charges, 5 s each |
| Barn owl silent glide (V) | no time limit | stays unlimited, plus **ghost swoop**: tap Space during a glide for a silent dart; 3 charges, 6 s each |
| Dodge roll (Q / E) | 1 use, about 2.4 s in matches | 2 charges in matches. Not 3: part of a roll cannot be hit |
| Redline Afterburner (1) | 1 use, 7 s | 2 charges, 7 s each |
| Hush Silent cloak (1) | lasts 4 s | lasts 8 s, same 15 s cooldown |

Hover was asked to last three times as long, but it has no limit in version 167, so a timer would make it worse. If any bird's hover is
ever given a limit, use three times the time at the same refill time.

Applies in Free flight and matches. Computer players must use charges sensibly: keep one for escaping.
Ironclaw and Patch share Bastille's wingbeats today. Give each a twist: Ironclaw's last beat lunges forward; Patch's lifts nearby teammates.

## 2. Moves that reward good flying
- **Slipstream:** flying close behind any bird gives up to 15% more speed.
- **Wind lanes:** visible streams through canyons, caves and arches that carry you along. 2 or 3 per map. Shots are not affected.
- **Ambush perch:** 2 s still on a rock, roof or arch hides your marker and adds 20% to the next hit. A small glint gives you away.
- **Dive momentum:** pulling out of a dive keeps the speed for 2 s, so a dive can become an escape.

## 3. In-match upgrades
Each hero has 2 tiers of 2 choices. Tier 1 opens at about 2 minutes of normal play, tier 2 at about 4.5, earned by damage, healing, blocking and
objective time. Pick with one key, no pause. Choices change how a hero plays (a third dash also reloads), not just numbers. Kept for that match.
Computer players choose too. Nothing can be bought.

## 4. New mode: Egg heist
Each team has a nest with 3 eggs, on a landform. Grab an egg in your talons, carry it home. Carriers are 15% slower, can't use guns, and drop the
egg when knocked out. A teammate touching a dropped egg returns it. First to 3, or most after 8 minutes. Computer players need attack, defend and
escort roles.

## 5. Two new heroes
Reuse the hawk and gull models.
- **Snare** (hawk, damage): net launcher that slows, a tripwire between two surfaces, ultimate cages an area for 4 s. Move: wall kick, 3 charges.
- **Squall** (gull, support): healing gusts that also push, a wind wall that bends shots, ultimate lifts the team and refills all move charges.
  Move: updraft hop, 3 charges.

## 6. Team play
- **Pings:** one key marks an enemy, a place or "help me", for teammates and computer players.
- **Orders:** attack, defend, group up. Computer teammates obey for 20 s.
- **Practice:** a movement course in the range that teaches charges, wind lanes and slipstream.

## 7. Free flight trials
Timed runs through the landforms, 3 per map, bronze to gold, with your own best run as a ghost bird. Best times are saved in the browser.

## 8. Left over from Birdwatch 1
1. Free flight facing Red canyon's new rock is about 8 to 12% slower than version 166; the limit was 5%.
2. Ravine walls have straight creases up close, because the ground grid is coarse there.
3. Lite and High place houses differently, so online players on different settings can see different cover.
4. The blue side won 53% of 1,440 matches. Find out why; aim for 48 to 52%.
5. Some knockout waits in Control are over 20 s; aim for 12 s for 9 in 10.
6. Never tested: two real people online, real frame rate, real players.

## How the agents work
One master agent plans, splits, merges, tests and releases. It writes little code itself.
- **Coder A, movement:** heroes_fly.js and the movement part of index.html.
- **Coder B, combat and modes:** heroes_sim.js, heroes_modes.js, heroes_escort.js, heroes_net.js.
- **Coder C, computer players and maps:** heroes_bots.js, heroes_nav.js, heroes_arena.js, land.js.
- **Reviewer:** reads every change, plays it in the test browser, tries to break it. Does not write features.
- The master owns heroes_ui.js, heroes_main.js, heroes_view.js and shared constants, or lends them to one coder at a time.

Rules: each coder has its own git worktree and branch. Coders edit src/ files only, apart from Coder A's part of index.html. Only the master runs the
build that writes src/ into index.html, merges, pushes and updates the artifact. Tasks are small, with a stated test. The master agrees shared names
and data before parallel work starts. The computer has 4 processors, so one heavy test runs at a time and timings run alone. If agents cost more time
than they save, use fewer.

## Limits
- Free flight at most 5% slower than version 167; a 4v4 fight at most 1.25x Free flight in the same view.
- Every hero wins 45 to 55% over at least 1,000 simulated Normal matches, per mode 43 to 57%. No stuck birds.
- Timings run in both page orders, because the second page reads about 15% slower.
