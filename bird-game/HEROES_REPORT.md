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

## Step 2: first three heroes (version 156)
**Built:** Bastille (golden eagle, tank), Redline (peregrine, damage) and Hush (barn owl, support), each with fitted plate armour and its own gun: overlapping wing plates, worn edges, seams, rivets, grime, team paint and lights. Guns recoil, spin, drop their magazine on reload and flash. Every ability and ultimate has its own effect and sound.

![Armour](report/hero2_armour.jpg)

Frame sequences (firing, reload, ability 1, ability 2, ultimate): [Bastille](report/hero2_frames_bastille.jpg), [Redline](report/hero2_frames_redline.jpg), [Hush](report/hero2_frames_hush.jpg). First version was rejected: wide bright rims and tube-like wing sleeves looked like plastic.

**Still weak:** the birds' body feathers are flatter than the armour on top of them, and the falcon's folded chest plate is plain.

## Step 3: computer players and Team knockout (version 156)
**Built:** 4 against 4 with computer players at Easy, Normal and Hard, first to 25 knockouts or 8 minutes; menu for mode, level and hero; result screen with play again.

![4v4](report/hero3_match.jpg)

**Tests:** 200 even matches gave 101 to 99, averages 22.0 to 21.9 and 21.6 to 22.1. Every match finished, 4 to 6 minutes long. Normal beat Easy 6 of 6 (25 to about 5), Hard beat Normal 8 of 8 (25 to about 6). Matches also run on the other three maps. Real clicks through menu, match, result, play again and back to free flight: no errors. Usual checks pass; all 4 maps load in Ultra, High and Lite.

**Frame time:** a 4v4 fight against free flight from the same camera: High 0.93x, Lite 0.89x and 1.21x in two runs. Free flight against version 154: Lite 0.93x; High 1.00x and 0.99x over 16 rounds (shorter runs read up to 1.15x, and a control of 154 against itself read 1.03x).

**Win rates:** all three heroes 50% by design here, since both teams have the same line-up. Real balance is step 9.

**Still weak:** whether the computer players feel human, and whether aiming feels good, needs a person.
