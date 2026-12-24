# Hero mode report

Everything here was measured in a test browser with no graphics card, at about 1 to 6 frames a second. Frame times are only good for comparing one build with another.

## Step 0: Ultra finishing touches (released, v154)
**Built:** bird, boat and tree shadows on water; mirror images of the bird and boats in Ultra; no more fine lines on open water; lighter morning shade; rougher far hills. Lite villages now sit where the other qualities put them.

**Tests:** all four maps load without errors in Ultra, High and Lite. Map switching, auto drop from Ultra, walking, hunting (9 of 10 rabbits), phone layout and four simulated online players pass.

| Frame time, ms, low over water | v153 High | v154 High | v153 Ultra | v154 Ultra |
|---|---|---|---|---|
| Frozen fjords | 1278 | 1335 (+4%) | 1738 | 1546 |
| Coral islands | 1252 | 1148 (-8%) | 1312 | 1509 |

These are three frames each in a noisy test, so differences under about 10% mean little.

**Pictures:** `report/hero0_water_movement.jpg` (moving camera over a fjord).

**Still weak:** the change to far hill outlines is hard to notice. Real speed on a real graphics card is unknown.

## Step 1: combat core and practice range (version 155)
**Built:** health, armour, recharging shields, ammo and reload, cooldowns, ultimate charge, weak-spot hits, damage falloff, knockback, knockouts, respawns, healing, assists, melee, spawn protection. Shots are stopped by ground, water, trees, rocks, houses, the church and raised shields. Match display (health, ammo, abilities, ultimate, hit markers, damage direction, knockout feed, scoreboard), third and first person view, new gun and ability sounds, and a practice range with standing, strafing and flying targets, a hurt friend to heal, hero switching and a no-cooldown option.

![Practice range](report/hero1_range.jpg)

**Tests:** 29 rule checks pass (each gun, shield, dome, every ability and ultimate, armour order, cover, reload, melee, respawn, 90 seconds of flying into things). Mouse and keyboard run: start, fly, shoot, change hero, pause, back to free flight, no errors. Usual checks pass. All 4 maps load in Ultra, High and Lite without errors.

**Free-flight speed against version 154:** Lite 0.92x and 0.94x. High 1.17x and 1.05x, but version 154 timed against itself read 1.12x and 0.95x, so no difference can be measured.

**Win rates:** not applicable yet.

**Still weak:** heroes have no armour or guns to look at yet (step 2). How aiming feels can only be judged by a person.
