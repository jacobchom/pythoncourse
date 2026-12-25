# Birdwatch 2 report

One entry per released step: what was built, pictures, tests, speed, win rates, what the reviewer found and what is still weak.
Everything here was tested by scripts in a browser without a graphics card. **No person has played it on a real computer yet**, so fun, feel and real frame rate are unknown.

## Step 1: stacking moves (version 168)
**Built**
- Every bird's own move holds 3 charges that come back one at a time, at the old speed. It locks only when all are gone. A dodge roll has 2 in matches, Redline's Afterburner 2. Silent cloak lasts 8 s.
- Osprey (Longshot): hover stays unlimited. Tap a direction while hovering to dash 12 m.
- Barn owl (Hush): silent glide stays unlimited. Tap Space while gliding for a silent swoop.
- Ironclaw's third wingbeat lunges forward. Patch's lifts friends nearby.
- Charges show as dots on the move strip and on the phone buttons, with a sound when one returns.
- Computer players use charges and keep one back for escaping.

**Pictures:** `report/bw2_step1.jpg`

**Tests**
All 14 usual checks passed, and all four maps loaded in Ultra, High and Lite without errors. A slow-browser test reported two misses (a 9.9 m hover dash and a second dodge roll); stepped frame by frame, dashes measured 11.9 m in all four directions. The second-roll miss was not re-tested that way.

**Speed**
Against version 167 in the test browser, Lite: Green isle ground 0.99x and 0.80x, cliffs 0.98x and 0.88x; Red canyon ground 1.00x and 0.87x, cliffs 1.08x and 0.84x (the two numbers are the two page orders; whichever page opens second reads slower). A 4v4 fight takes 0.70-0.74x of Free flight's frame time in Lite and 0.96x in High.

**Win rates**
1,080 Normal matches before the review fixes: every hero won 46.0-54.5%, blue side 53%. 480 more on the released build: Bastille 55.5, Longshot 54.9, Hush 53.5, Patch 46.5, Redline 45.2, Ironclaw 44.7; blue side 52.3%. So Bastille and Ironclaw sit about half a point outside the 45-55% target on the released build, and Longshot won 59% of Control. Step 2 changes how every computer bird flies, so balance is measured again there.

**What the reviewer found, now fixed**
- A comment in the middle of a line switched off the dash's charge cost. It would have given endless dashes.
- Dashes were refused beside a tree or wall.
- The repair beam stored up damage while firing at nothing: after 8 s it took a tank from 500 to 0 in one hit.
- A player dropping out during Sound Barrier froze the match for everybody.
- A bird inside the Escort cart could not be shot.
- Dives and ultimates worked during the countdown, worth a head start of 35 to 190 m.
- After a referee change in Escort the wrong team could win.
- Changed pages could shove or revive any bird, or break a match with an odd hero name.
- A full ultimate survived a hero swap between rounds, and Night Watch stretched Afterburner from 2.2 to 5.5 s.
- On phones the talon button hung off the screen, and in portrait the stick covered ZOOM and BRAKE.

**Still weak**
- The dash and swoop have never been felt at real speed.
- A dive slam or talon hit out of Silent cloak does not end the cloak; only a shot does.
- Longshot's mines stay after a change of hero.

## Step 2: Birdwatch 1 leftovers, and matches that fly like Free flight (version 169)
**Built**
- **Flying (asked for by the player):** every bird in a match, computer birds included, now runs on the same flight physics as Free flight. Only the osprey (Longshot) can hover. Braking slows the others but never holds them still. The match-only quick turns and the "Hover" flying option are gone.
- Computer birds glide, bank, flap, brake into turns and circle their targets. Bodies face where they fly, not where they aim, online and in replays too.
- **Same houses:** Lite and High now have the same ground, houses, trees and cover round the village, within 0.36 m.
- **Ravine walls:** finer ground there, so the straight creases are gone.
- **Sides:** which team gets which end, and who attacks first in Escort, is now drawn by lot.
- **Waiting after a knockout:** birds come back closer to the fight.
- Capture zones, the cart zone and health pack pickup are larger, because birds now pass through instead of parking. Damage, range and healing were retuned for moving birds.

**Pictures:** `report/bw2_step2_birds.jpg` (each hero's computer bird, six frames in a row), `report/bw2_step2_walls.jpg` (ravine walls, 168 left and 169 right of each pair)

**Tests**
- All 14 usual checks passed, and all four maps loaded in Ultra, High and Lite without errors.
- Same start, same inputs, 60 runs: a match bird and a Free flight bird end within 1 m of each other, except one owl dive at 4.6 m.
- Brake, brake with flap, and brake with flap and nose up: no bird but the osprey ever hangs still.
- Four simulated players online: the same bird is 0.33 m apart on different pages (median, 3.7 m at worst), and no scores disagreed.

**Speed**
Against version 167, Lite: Green isle ground 1.01x and 0.81x, cliffs 1.04x and 0.88x; Red canyon ground 1.04x and 0.86x, cliffs 1.06x and 0.88x (two page orders). A 4v4 fight takes 0.74-0.76x of Free flight's frame time in Lite, 0.81x in High.

**Win rates**
Main run, 1,080 Normal matches: every hero 45.8-53.4%, blue side 50.8%, nobody stuck. After a last tweak, 720 more: Bastille 48.2, Ironclaw 51.7, Redline 45.3, Longshot 54.3, Hush 52.5, Patch 46.8; blue 48.7%.
Waits: 87-92% of birds are fighting again within 12 s of a knockout, against 20-28% before (480 matches). The slowest tenth wait 11-13 s.

**What the reviewer tried**
Looked for birds stuck, hanging, underground, in rock or outside the arena in 24 full matches on four maps (2.2 million bird steps): one bird hung for a moment, none got stuck, none went underground or outside. 264 runs of three moves in a row at walls, caves and the edge in Red canyon: none ended in rock.

**Still weak**
- Red canyon in Lite is no slower than 167, but still slower than 166. Logged as not met after several tries.
- In single modes a few heroes miss the 43-57% band: Patch 41 and Redline 43 in Control, Redline 41 and Longshot 58 in Escort. Step 9 returns to this.
- Matches are longer: Knockout about 5.8 minutes, up from 4.8.
- Hitting a wall still pushes you off instead of crashing you, unlike Free flight. That is on purpose, because arenas are tight.
- Whether fighting is fun without hovering is something only real players can say.

## Step 3: Flying skill (version 170)
**Built** (all of it works in Free flight and in matches, except ambush, which is for matches)
- **Wind lanes:** two on every map, one along the open ravine and one through the cave. Ravine wind carries you at about 45 m/s with no flapping. Cave wind is slower, about 29 m/s, because the bends are tight, and it leans you into each bend. Turn away or brake to leave.
- **Slipstream:** fly close behind any bird to be pulled along.
- **Dive speed:** after a dive of a second or more, levelling out keeps most of the speed for 2 seconds.
- **Ambush perches:** sit still for 2 seconds on something raised and the enemy loses your marker until close range. The first shot from there hits a third harder.
- White streaks show the wind, and a short label says what is happening.

**Pictures:** `report/bw2_step3.jpg`

**Tests**
- All 14 usual checks passed, and all four maps loaded in Ultra, High and Lite without errors.
- Every hero was sent through every lane, both ways, on two lines, with nobody steering: all 192 runs got through. In 10 of them (Frozen fjords cave, uphill) the bird touched down gently at the steep mouth after riding the whole way.
- Leaving a lane takes about 0.1 s with the brake and 1-5 s by turning.
- Level from the same dive, 1.8 s later: falcon 32 m/s with the skill, 28 without; owl 24 and 17. Diving and climbing over and over gains no height, so it is not free energy.
- Perching: hidden after 2 s, lost at once on being hit, bonus gone a second after leaving. Same on three maps.
- Three simulated players online for two matches: same positions and scores on every page.

**Speed**
Against version 169, Lite: Green isle ground 0.94x and 0.80x, cliffs 0.97x and 0.88x; Red canyon ground 0.98x and 0.84x, cliffs 1.08x and 0.84x (two page orders; averages are all under 1.0x). A 4v4 fight takes 0.87x of Free flight's frame time in Lite on Green isle and 1.17x in High. Limit 1.25x.

**Win rates**
600 Normal matches on this build: Bastille 48.5, Ironclaw 51.5, Redline 48.3, Longshot 51.9, Hush 52.0, Patch 48.2. Blue side 49.6%. In single modes every hero is within 44.9-55.7%.

**What the reviewer tried**
- Riding caves hands off. The first version threw birds into walls and turned them round at every sharp bend, so cave wind was slowed and made to look ahead.
- Two birds feeding each other's slipstream for ever: speed settles near normal flapping speed.
- 36 full matches on four maps: nobody stuck, underground for more than an instant, or outside.

**Still weak**
- Computer birds rarely finish an ambush. They choose a perch, but the fight usually moves before they land. Two tries; logged.
- Computer birds seldom ride the lanes, because few of their trips run that way.
- The caves are dark, and the wind there can feel like being steered. Only real players can say if it is fun.

## Players' first feedback (version 171)
Friends said: hard to see shots and hits, shots look like "a black area surrounded by a white glow", area attacks too small, and the first-person bird is janky.

**Built**
- **The black blobs were a bug.** The effect rings, shield hits and tracers raised negative numbers to a power, which some graphics cards draw as black pixels that then spread through the glow. All fixed, and one broken pixel can no longer spread. My test browser never showed it, so only a real graphics card can confirm the fix.
- **Shots:** each gun has its own colour and shape, 2 to 4 times thicker, and now covers what is behind it, so it shows against snow and sky. Bigger muzzle flashes.
- **Hits:** damage numbers beside the bird you hit, a bigger hit marker, sparks and feathers on the target, a louder hit sound, "Blocked" on shields, and a reload ring at the crosshair.
- **Area moves reach further (metres):** cannon blast 3.4 to 5.6, Dive slam 9 to 13, Drift mine 7 to 11, Hush field 9.5 to 14, Repair drone 11 to 16, Clean sweep 11 to 16, Iron Sky 13 to 17, Night Watch 24 to 32, Second Wind 28 to 36, Sound Barrier 6.5 to 9. The effects are drawn to the same sizes.
- **First person, both games:** the camera rides just over the back of the bird's neck, like a camera strapped to an eagle. You see the real head, wings and guns. The old view faked the wings by moving them, which made them jump in and out.

![Shots before and after](report/v171_shots.jpg)
![First person before and after](report/v171_first_person.jpg)

**Tests:** 14 usual checks passed, four maps load in Ultra, High and Lite, no page errors. Kill replay from first person checked frame by frame.
**Speed against version 170 (Lite, lower is faster):** Green isle 0.94 ground, 0.97 cliff; Red canyon 0.91 ground, 0.94 cliff (average of both orders). Fight against Free flight: 0.81 and 0.85 Lite, 0.98 High.
**Balance, 720 Normal matches:** heroes 47.8 to 52.1% overall, 44.4 to 56.1% by mode. Sides 339 to 380.
**Still weak:** nobody has confirmed the black-blob fix on a real graphics card. In first person your wings cover the bottom fifth of the screen.

## Step 4: in-match upgrades (version 172)
**Built:** every hero chooses one of two upgrades, twice a match. You earn them by damage, healing, blocking and playing the objective, and pick with 4 or 5 (both can be changed), the hero screen, or a tap on phones. Computer players pick too. The practice range lets you try and swap every one.

![Choosing an upgrade in a match, and the hero screen](report/v172_upgrades.jpg)

**Tests:** 34 rule checks, online between two pages, and the practice range with changed keys: 0 failed. 14 usual checks passed, four maps in Ultra, High and Lite.
**Speed against version 171 (Lite, average of both orders):** ground 0.89 and 0.90, cliff 0.91 and 0.99. Fight against Free flight: 1.05 and 0.79 Lite, 0.92 High.
**Balance, 720 Normal matches:** heroes 46.7 to 53.1% overall, 45.2 to 54.4% by mode. Sides 360 to 360.
**When they open (middle match):** first at about 2:05 to 2:15, second at about 4:30. About one bird in four never gets its second before the match ends.
**What the break-it pass found and I fixed:** damage heroes got theirs a minute late; Ironclaw's Barbed plates and Longshot's Cold blood were clearly better than their twins; Bastille's Stored force and Hush's Omen were a little strong.
**Still weak:** twins are within about 3 to 6 points of each other in simulation, which is near the noise. Computer players choose at random, so only people can show which ones feel like the obvious pick.

## Step 5: Egg heist (version 173)
**Built:** a new mode. Each team has a nest with three eggs. Touch the other nest to take one, carry it home, and the first team to bring three home wins. Carriers are a little slower and can be knocked out of the sky; a dropped egg can be picked up by either side or goes home by itself. Every map has its own pair of nests, and which team gets which end is drawn by lot. Computer birds steal, chase, guard and escort.

![Egg heist](report/v173_eggs.jpg)

**Tests:** 14 usual checks passed, four maps in Ultra, High and Lite. Online with four simulated players, the referee page crashing, a player leaving, a late joiner and a rematch: no page errors, no disagreement about who was alive.
**Speed against version 172 (Lite, average of both orders):** ground 0.91 and 0.91, cliff 0.93 and 0.92. Fight against Free flight: 0.87 and 0.75 Lite.
**Balance, 300 Normal matches:** heroes 47 to 52%, all matches finished. Middle length about 5 to 7 minutes, first egg stolen after about 30 seconds.
**What the break-it pass found and I fixed:** one end won more often on the Green isle and Coral islands (nests moved, ends drawn by lot); the nest and egg shapes were missing from the merged page, which broke drawing; a comment had switched off the code that makes nests solid.
**Still weak:** about 1 match in 20 is a draw. The control bar covers the nest a little when you hover right over it. Phone play was checked for layout only by the usual phone check, not in this mode.

## Step 6: two new heroes, Snare and Squall (version 174)
**Built:** eight heroes now, all original.
- **Snare** (hawk, damage): a three-bolt crossbow, a net that stops moves, a tripwire stretched between two walls, and a cage as its ultimate. Its own move is a wall kick.
- **Squall** (gull, support): gusts that heal friends and hurt enemies, a tailwind that speeds the team up, a wind wall that stops shots, and an updraft as its ultimate that lifts friends and refills their moves.
- Both have two pairs of upgrades, sounds, effects, menu cards and computer pilots, and work online.

![Snare above, Squall below](report/v174_heroes.jpg)

**Tests:** 45 rule checks for the two heroes, 34 for upgrades: 0 failed (one old expectation was changed, because the card's own sum gives 27.4). 14 usual checks passed; four maps load in Ultra, High and Lite.
**Online:** three simulated players, with the referee crashing, leaving and a late join: same match on every page. Under heavy load a few messages were refused while the referee changed.
**Speed against version 173 (Lite, average of both orders):** Green isle 0.98 ground, 1.00 cliff; Red canyon 0.94 ground, 0.96 cliff. Fight against Free flight: 0.97 and 0.77 Lite, 0.81 High.
**Balance, two rounds of 512 Normal matches:** nearly every hero was within 42 to 57% in every mode; single results outside that did not repeat.
**What the break-it pass found and I fixed:** matches crashed when either new bird flew, because it had no wing data of its own; the updraft filled the screen from inside; several new weapons reached too short online.
**Still weak:** computer birds get stronger correction numbers than people do, so a person's Redline or Squall may feel weaker than the computer's.

## Step 7: team play (version 175)
**Built**
- **Pings:** tap T to mark what you are looking at (an enemy, a place, a teammate). Hold T for a ring of four: attack, defend, group up, help. Marks show in the world, on the match map and in a short log, with a sound. Phones get a ping button.
- **Orders:** computer teammates obey attack, defend, group up and help. Each one flies there and keeps the order for 20 seconds after it arrives.
- **Movement course in the practice range:** a timed loop of gates that uses stacking moves, a wind lane and a slipstream, with your best time kept for each hero.

![Marks, ring and phone layout](report/v175_team.jpg)

**Tests:** 29 team rule checks on each of the four maps, 45 for Snare and Squall, 34 for upgrades: 0 failed. Keys, mouse and phone layouts checked. Online with three simulated players: marks reach every page, only the caller's own team obeys, and 300 forged marks in a row led to one being accepted. 14 usual checks passed, and four maps load in Ultra, High and Lite with no page errors.
**Speed against version 174 (Lite, average of both orders):** Green isle 0.90 ground, 0.96 cliff; Red canyon 0.92 ground, 0.97 cliff. Fight against Free flight: 0.87 and 0.80 Lite, 0.98 High.
**Balance, 1,120 Normal matches:** heroes 47.7 to 52.8% overall, 44.4 to 56.0% in every mode. Sides 553 to 543, the rest draws.
**What the break-it pass found and I fixed**
- **Computer birds circled their goal for ever at full speed**, in every mode, because their turning circle was wider than the goal. They now brake into the turn, so they hold points and reach orders in about 15 to 18 seconds. This changed who wins, so every hero was balanced again.
- Orders ran out while the teammate was still flying there.
- The message line covered the moves bar, the phone map covered the health readout, and on Coral islands the course's wind lane ran too close to rock.
**Still weak:** computer teammates obey marks but never make their own. Nobody has tried the ping ring at real speed.

## Step 8: Free flight trials, and the players' list of six (version 176)
**Built: trials**
- **12 timed courses,** three on each map, with gold, silver and bronze times set separately for each of the four birds.
- **A ghost of your best run** flies the course with you, with splits at every gate. A missed gate costs 8 seconds. R restarts, L leaves. Best times are kept on your device.

![Trials on a desk and a phone](report/v176_trials.jpg)

**Built: the players' list**
- **Four different birds.** Falcon: fastest, wide turns. Eagle: glides furthest and rides rising air 1.5 times better. Osprey: climbs hardest. Owl: slowest and turns tightest. Eagle and osprey used to be nearly the same.

| Bird | Top level speed | Half turn | Glide | Dive |
|---|---|---|---|---|
| Falcon | 41.5 m/s | 7.7 s | 8.1 to 1 | 73 m/s |
| Eagle | 32.1 m/s | 7.2 s | 12.8 to 1 | not measured |
| Osprey | 31.2 m/s | 4.0 s | 8.2 to 1 | not measured |
| Owl | 22.1 m/s | 2.7 s | 7.9 to 1 | 28 m/s |

- **Wingbeat:** a beat starts by lifting the wings and finishes its stroke before gliding. It is harder and faster when slow or climbing, and eases at cruise.
- **Hunting:** animals freeze when they notice you, then bolt; from behind they notice later. A catch struggles in the talons, then goes limp. It weighs you down, and you keep it until you eat it, take it to the nest for full points, or drop it (T). Let go early and low, it runs off alive. Bonuses for ambush, a fast stoop and catches in a row. Neighbours scatter.
- **Small animals:** rabbits and voles sit up to look round, ducks dabble and stretch.
- **Abilities:** every ability has its own sound, and all eight big moves their own burst. Pressing one that is still coming back shakes the button and says how long is left. Health packs and supplies are now nests of berries.
- **Menus and flight display:** a new start screen with the start buttons always in view, a drawing of each bird's wing shape and of each place, one colour and type style for Free flight and Birdwatch, and a pause menu that fits one screen.

![Menus](report/v176_menus.jpg)
![Carrying a catch](report/v176_hunt.jpg)
![Abilities and pickups](report/v176_abilities.jpg)

**Tests:** trials 36 checks on each map; hunting 119 across four maps and birds; every ability of the first six heroes 26, Snare and Squall 45, upgrades 34: 0 failed. All 12 courses flown clean by all four birds. 37 of 40 straight dives at rabbits caught; the other three hit trees. 14 usual checks passed, and four maps load in Ultra, High and Lite with no page errors.
**Speed against version 175 (Lite, average of both orders):** Green isle 0.89 ground, 0.98 cliff; Red canyon 0.92 ground, 0.94 cliff. Fight against Free flight: 0.92 and 0.81 Lite, 0.99 High.
**Balance, 1,128 Normal matches on the new flight:** heroes 48.6 to 51.6% overall, 43.2 to 56.8% in every mode. Sides 534 to 556, the rest draws.
**What the break-it pass found and I fixed**
- Two trials ran into rock that had moved; one ended in a gate the eagle could not make.
- The flight display vanished if a match started without passing the menu.
- The place name covered a trial's countdown. On upright phones the timer sat on the survival bars.
- The falcon's agility bars did not match how it turns.
**Still weak:** nobody has felt the new weights and wingbeat at real speed. Computer birds rarely chase each other through the lanes. The sounds have been built and run, but not listened to.

## Step 9: balance, and the five weakest-feeling things (version 177)
**Balance, 1,120 Normal matches (70 of each mode on each map), all finished**

| | Bastille | Ironclaw | Redline | Longshot | Hush | Patch | Snare | Squall |
|---|---|---|---|---|---|---|---|---|
| All | 50.6 | 49.4 | 49.4 | 48.7 | 49.0 | 50.4 | 51.9 | 50.6 |
| Knockout | 50.5 | 49.4 | 50.0 | 48.1 | 44.4 | 53.7 | 52.0 | 52.1 |
| Control | 49.1 | 50.9 | 50.8 | 44.4 | 51.3 | 49.7 | 54.9 | 49.0 |
| Escort | 51.5 | 48.3 | 49.9 | 52.3 | 52.9 | 46.3 | 47.7 | 50.5 |
| Egg heist | 51.2 | 48.8 | 46.7 | 50.1 | 47.3 | 51.9 | 53.2 | 50.8 |

Win rate in %. Limits: 45 to 55 overall, 43 to 57 in a mode. Sides: 539 to 551, the rest draws. Average length in minutes: Knockout 4.1, Control 6.6, Escort 5.7, Egg heist 6.4.

**The five weakest-feeling things, fixed**
1. **Silent teammates.** Computer teammates now call out: "Behind you!" with a mark on the attacker, "I have an egg. Cover me", "Hurt. Falling back", and when a big move is ready. One call every 5 seconds at most.
2. **Being nearly down.** A heartbeat that quickens, and a green cross showing the way to the nearest health nest.
3. **A knockout taught you nothing.** The screen now says which hero got you, how much health it had left, and one tip against it.
4. **Knockouts in a row went unnoticed.** Two, three and four within 7 seconds of each other are called out with a rising sound.
5. **The long flight in Egg heist.** The opening flight is 28% faster. It helped less than I hoped: half the birds are in a fight within 5.4 seconds on Green isle and 11.2 on Coral islands (6.0 and 12.4 before).

![Low health, a teammate's warning, the knockout screen](report/v177_feel.jpg)

**Tests:** all five checked on a desk and in a small window, 0 failed. Online with four simulated players on two maps: the same bird is at most 0.37 m apart between pages, nothing dropped or refused. 14 usual checks passed, and four maps load in Ultra, High and Lite with no page errors.
**Speed against version 176 (Lite, average of both orders):** Green isle 0.89 ground, 0.99 cliff; Red canyon 0.93 ground, 0.98 cliff. Fight against Free flight: 1.03 and 0.84 Lite, 0.98 High.
**What the break-it pass found and I fixed**
- The knockout tip box was as wide as the screen allowed instead of fitting its words.
- In a small window the round map covered the health readout.
**Still weak**
- On Coral islands Egg heist, one bird in ten waits 23 seconds or more for its first fight, mostly those guarding the nest.
- Online, a page only calls out what it can work out itself, so two players may hear different calls from the same teammate.
- Computer birds still rarely chase through wind lanes or finish an ambush.

**Who did the checking:** separate reviewers tested the early builds and step 1. Jacob then asked for no more agents, so from step 4 on the same Claude that built each step also tried to break it. That is weaker than a fresh pair of eyes.

## Only real players can confirm
- The frame rate on real machines. All speed figures here compare builds in a test browser without a graphics card.
- Whether fights feel good at full speed, and whether hits, sounds and the new wingbeat read well.
- Real online play over real connections. The tests used simulated players on one machine.
- Whether 45 to 55% holds for people. The balance is measured with computer birds.
