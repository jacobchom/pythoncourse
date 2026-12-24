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

**Win rates:** not applicable, no matches yet.

**Still weak:** the change to far hill outlines is hard to notice. Real speed on a real graphics card is unknown.

## Step 1: combat core and practice range (version 155)
**Built:** health, armour, recharging shields, ammo and reload, cooldowns, ultimate charge, weak-spot hits, damage falloff, knockback, knockouts, respawns, healing, assists, melee, spawn protection. Shots are stopped by ground, water, trees, rocks, houses, the church and raised shields. Match display (health, ammo, abilities, ultimate, hit markers, damage direction, knockout feed, scoreboard), third and first person view, new gun and ability sounds, and a practice range with standing, strafing and flying targets, a hurt friend to heal, hero switching and a no-cooldown option.

![Practice range](report/hero1_range.jpg)

**Tests:** 29 rule checks pass (each gun, shield, dome, every ability and ultimate, armour order, cover, reload, melee, respawn, 90 seconds of flying into things). Mouse and keyboard run: start, fly, shoot, change hero, pause, back to free flight, no errors. Usual checks pass. All 4 maps load in Ultra, High and Lite without errors.

**Free-flight speed against version 154:** Lite 0.92x and 0.94x. High 1.17x and 1.05x, but version 154 timed against itself read 1.12x and 0.95x, so no difference can be measured.

**Win rates:** not applicable yet. **Fight frame time:** not measured, as there was no 4v4 fight before step 3.

**Still weak:** heroes have no armour or guns to look at yet (step 2). How aiming feels can only be judged by a person.

## Step 2: first three heroes (version 156)
**Built:** Bastille (golden eagle, tank), Redline (peregrine, damage) and Hush (barn owl, support), each with fitted plate armour and its own gun: overlapping wing plates, worn edges, seams, rivets, grime, team paint and lights. Guns recoil, spin, drop their magazine on reload and flash. Every ability and ultimate has its own effect and sound.

![Armour](report/hero2_armour.jpg)

Frame sequences (firing, reload, ability 1, ability 2, ultimate): [Bastille](report/hero2_frames_bastille.jpg), [Redline](report/hero2_frames_redline.jpg), [Hush](report/hero2_frames_hush.jpg). First version was rejected: wide bright rims and tube-like wing sleeves looked like plastic.

**Tests, frame time and win rates:** steps 2 and 3 were released together as version 156, so the results under step 3 cover this step too. It had no timing of its own.

**Still weak:** the birds' body feathers are flatter than the armour on top of them, and the falcon's folded chest plate is plain.

## Step 3: computer players and Team knockout (version 156)
**Built:** 4 against 4 with computer players at Easy, Normal and Hard, first to 25 knockouts or 8 minutes; menu for mode, level and hero; result screen with play again.

![4v4](report/hero3_match.jpg)

**Tests:** 200 even matches gave 101 to 99, averages 22.0 to 21.9 and 21.6 to 22.1. Every match finished, 4 to 6 minutes long. Normal beat Easy 6 of 6 (25 to about 5), Hard beat Normal 8 of 8 (25 to about 6). Matches also run on the other three maps. Real clicks through menu, match, result, play again and back to free flight: no errors. Usual checks pass; all 4 maps load in Ultra, High and Lite.

**Frame time:** a 4v4 fight against free flight from the same camera: High 0.93x, Lite 0.89x and 1.21x in two runs. Free flight against version 154: Lite 0.93x; High 1.00x and 0.99x over 16 rounds (shorter runs read up to 1.15x, and a control of 154 against itself read 1.03x).

**Win rates:** all three heroes 50% by design here, since both teams have the same line-up. Real balance is step 9.

**Still weak:** whether the computer players feel human, and whether aiming feels good, needs a person.

## Step 4: Control and the Green isle arena (version 157)
**Built:** best of three rounds, each at a different place (Church green, West court, East court). Holding the ground alone fills your percentage; both teams present means contested; overtime when the losing side is still there at 99%. Mirrored cover of mossy ashlar walls, arches and pillars, team banners at the bases, a beacon and a light line on the ground that take the owner's colour.

![Control](report/hero4_control.jpg)

**Rejected first:** the stone had barcode-like streaks close up and was darker than the church; idle banners were nearly black. All three redone.

**Tests:** 80 even matches: 43 to 37, average 2.6 rounds and 8.5 minutes, none unfinished. Usual checks pass; all 4 maps load in Ultra, High and Lite.

**Frame time:** 4v4 on Control against free flight: High 1.04x, Lite 1.04x. Free flight against version 154: Lite 0.90x and 0.92x. High cliff 0.96x and 1.00x; High ground 1.075x with the new build second and 1.064x with the old build second, so about 1.005x once the order effect is removed. Identical draw calls and triangles.

**Win rates:** per-hero rates were not measured in this step; both teams had even line-ups. See step 9.

**Still weak:** the grass runs unworn up to the foot of the ruins; computer players sometimes brush walls (about 1.6 short snags per match).

## Step 5: harpy eagle, osprey and vulture (version 158)
**Built:** Ironclaw (tank: twin flak guns, lock plates, chain talon, Rampage), Longshot (damage: chargeable rail rifle, Hover aim, Mark), Patch (support: healing beam, revive and field gear), each with its own armour, guns, animations, effects and sounds, and computer players that know how to use them.

![Armour](report/hero5_armour.jpg)

Frame sequences: [Ironclaw](report/hero5_frames_ironclaw.jpg), [Longshot](report/hero5_frames_longshot.jpg), [Patch](report/hero5_frames_patch.jpg). The Ironclaw sheet was taken before its lock plates and Rampage embers were added.

**Rejected first:** Ironclaw's defence and ultimate had no lasting look, so you could not tell they were on. Armour plates now slam shut with sparks, and Rampage leaves embers.

**Tests:** usual checks pass (rabbit hunt 9 of 10); all 4 maps load in Ultra, High and Lite. Hero rules test passes apart from one line, "shield blocks fire", which is a fault in how that test is set up.

**Win rates**, 120 matches of Team knockout with random line-ups after tuning: Bastille 50%, Hush 50%, Ironclaw 50%, Longshot 47%, Patch 50%, Redline 53% (each give or take 6 to 7 points). Before tuning Ironclaw won 75% and Bastille 19%. The other two modes are balanced in step 9.

**Frame time:** 4v4 on Control against free flight: High 0.92x, Lite 0.93x. Free flight against version 154: Coral islands High 0.92x and 1.01x, Red canyon Lite 0.98x and 1.00x.

**Still weak:** the bare parts of the wings look like stiff boards at the top of a beat, and Patch's head is very smooth close up.

## Step 6: arenas on every map, and Escort (version 159)
**Built:** Control and Team knockout arenas on all four maps, each in its own style: adobe with roof poles (Red canyon), log palisades and timber gates (Frozen fjords), vine-covered stone (Coral islands). Escort: attackers bring a lantern cart (a sledge in the fjords) about 300 m through the village by staying near it, past two gates that add 65 seconds, then the teams swap. The route is found over the real ground, around houses, trees and water. Attackers near the cart are roped to it.

![Arenas and Escort](report/hero6_arenas_escort.jpg)

**Rejected first:** the lantern was a flat glowing disc, the sledge's runner tips looked snapped, banners were flat bright blue. All redone.

**Bug found:** in Control's second and third rounds the banners and lamp of the active place went dark grey (live in versions 157 and 158). Fixed.

**Tests:** 240 matches over all four maps and all three modes: 50% to each side, none unfinished, average 6.8 minutes. Usual checks pass (rabbit hunt 10 of 10); all 4 maps load in Ultra, High and Lite.

**Frame time:** Escort fight against free flight: Red canyon High 1.00x, Green isle High 1.10x, fjords Lite 0.91x. It first read 1.26x, over the limit, because of a real light in the lantern; that light is gone. Free flight against version 154: Green isle High 1.01x and 1.05x, fjords Lite 1.02x and 0.99x. After removing the light, only the timings, one Escort match per map and the menu test were run again, not the whole set of checks.

**Win rates**, same 240 matches: Bastille 42%, Hush 40%, Ironclaw 58%, Longshot 54%, Patch 60%, Redline 46% (give or take 4). Not balanced yet: that is step 9.

**Still weak:** few carts get all the way (typically 50 to 80%), and equal distances are common, so many matches turn on the last metre. The lantern no longer lights the ground at sunset.

## Step 7: online matches (version 160)
**Built:** "Play online" joins a match on the same mode and map, or starts one at once with computer players that give up their seats as people arrive. A room word lets friends find each other. One player's page is the referee for computer players, objective, clock and seats; if it goes quiet or hides its tab, another page takes over from the last known state. If the connection drops, the match goes on alone with computer players.

![A teammate's dome, sent from another page](report/hero7_online.jpg)

**Tests, with a stand-in for the real connection** (delay, jitter and the real 4 KB message limit): five simulated players in separate pages, on Green isle (Team knockout, 60 ms), Frozen fjords (Escort, 200 ms) and Red canyon (Control, 120 ms). Each run: two join, two more join mid-match, the referee crashes, the next referee closes the tab, a newcomer arrives, the match ends, the next one starts.
- Pages agree on where a bird is to about 0.6 to 1.5 m (worst 7 m once settled). Who is alive always matched. Knockout counts differed once, for a few seconds after a referee crash, then matched.
- Hits, healing drone, shield, grapple, mark, push, dome, knockout credit and score: 19 checks, all pass. Forged shots and forged knockouts are ignored.
- Largest message 2.0 KB of 4 KB, none refused.

**Rejected first:** old referees left their computer players frozen, up to 300 m from where others saw them; people joining a running match got a computer player's hero instead of their own. Both fixed.

**Frame time:** Control fight against free flight, Green isle High 0.95x; Team knockout, Coral islands Lite 0.92x. Free flight against version 154: Coral islands High 0.99x and 1.02x, Red canyon Lite 1.00x and 1.00x. All 14 usual checks pass.

**Win rates:** unchanged by this step.

**Still weak, and only real players can confirm:** two real people have never played each other. The real connection's delay, its limits under eight players, and whether hits feel fair are unknown. There is no server, so a determined cheat can still claim up to about one knockout's worth of damage a second. Players must be able to open the page: it is private until its owner shares it.

## Step 8: menus, replays, lesson, phone, progress (version 161)
**Built:** a full-screen menu over the live arena with the real 3D hero hovering in it (drag to turn), hero pages with every weapon and ability explained, a replay of who knocked you out from their view, the best play at the end, a scoreboard with points earned, an 8-step lesson on the practice range, phone buttons, changeable keys, three team-colour sets (two meant for colour-blind players), hero levels with four extra armour colours each, a daily challenge, and saved progress.

![Hero page, arena change, best play, scoreboard](report/hero8_menus.jpg)
![Phone, upright](report/hero8_phone.jpg)

**Tests:** a real click-through of menu, match, knockout replay, hero change, end of match, best play, scoreboard and all 8 lesson steps; arena change inside the menu; pause, colours, back to Free flight; every phone button by touch, on its side and upright; keys, colours and progress survive a reload; online tests from step 7 rerun on Coral islands.

**Found and fixed:** changing colours or keys from the pause menu did nothing, because the game had grabbed the mouse back.

**Frame time:** Team knockout against free flight, Green isle High 1.11x; Escort, Frozen fjords Lite 0.95x. Free flight against version 154: Green isle High 1.00x and 0.97x; Coral islands Lite 1.03x and 1.03x (average of both test orders). 13 of 14 usual checks passed first time; the free-flight online test timed out while I was running other work beside it and passed when rerun alone.

**Win rates:** unchanged by this step.

**Still weak:** the replay follows the killer from behind, so a distant knockout can be hard to see. Nobody has used the phone buttons with real thumbs. Progress is saved in one browser only.

## Step 9: balance (version 162)
**How it was tested:** complete 4 against 4 matches between computer players, random line-ups with the same roles on both sides, across all 4 maps and all 3 modes. A hero counts only when one team has more of it than the other. The surviving test logs hold 11,280 matches, which may include some from earlier steps; the final numbers were confirmed on match-ups never used for tuning.

**Win rates on Normal, 900 fresh matches (plus or minus 2):**

| Hero | Overall | Team knockout | Control | Escort |
|---|---|---|---|---|
| Bastille | 50% | 47 / 62 | 50 / 44 | 52 / 46 |
| Ironclaw | 50% | 53 / 38 | 50 / 56 | 48 / 54 |
| Redline | 53% | 52 / 41 | 55 / 71 | 53 / 47 |
| Longshot | 47% | 48 / 59 | 45 / 29 | 47 / 53 |
| Hush | 48% | 59 / 46 | 50 / 44 | 40 / 37 |
| Patch | 52% | 41 / 54 | 50 / 56 | 60 / 63 |

Mode columns show the 600-match and the 300-match batch; single modes are much noisier (plus or minus 5 to 9). **No match got stuck**: all 900 ended on their own, 6.4 minutes on average.

**Other levels:** Hard 44 to 56% (540 matches), Easy 43 to 57% (636 matches). Slightly outside the target.

**What changed:** Hush's computer player hung back outside the cart's circle, so its team pushed one bird short and lost 96% of Escort matches against Patch; it now stays inside. Knockout fights gather in the village, not at sniping range: the average match fell from about 7 minutes to under 4. Hush's field now also makes enemies hit softer. Redline, Longshot and Patch are a little sturdier; Patch's drone and sweep heal less; Longshot loses power sooner with distance. Computer players' aim is evened out per hero on Easy and Hard.

**Frame time:** Control fight, Red canyon High 1.13x free flight; Team knockout, Green isle Lite 0.95x. Free flight, Red canyon High against version 154: 0.96x and 0.97x. All 14 usual checks pass.

![Knockout fight in the village, Hush at the cart, Hush's field on an enemy](report/hero9_balance.jpg)

The three things this step changed, taken afterwards in version 163: a Team knockout fight inside the village, Hush staying with the cart, and Hush's field catching an enemy Bastille.

**Still weak:** Patch was still the better support in Escort (fixed in version 164). These are computer players: real people aim, hide and team up differently, so the numbers will shift, and only real matches can show how.

## Step 10: final polish (version 163)
**The 5 weakest-looking things, fixed:**
1. Heroes hung their legs like a standing chicken in mid-air. They now fold back under the tail and swing forward for a claw strike or landing.
2. Patch had a smooth plastic head and a pure white beak: now wrinkled, darker on the crown, with a horn-coloured beak.
3. Redline's arm armour looked like striped springs over a blank wing: now a few calm plates, and barred feathers underneath. The free-flight falcon gets the same underwing.
4. Ruins stood on untouched lawn: the ground around them is now worn to bare earth.
5. The cart's lantern lit nothing: it now throws a soft pool of light on the ground (painted, not a real light, to stay fast).

**The 5 weakest-feeling things, fixed:**
1. The Escort cart almost never arrived. It is faster, speeds up after each gate, and gates add 70 seconds. The first attack of a match now goes all the way 27% of the time, and typically covers 90% of the route.
2. There was no aim help. Turning now slows a little beside a target; on touch it also leans gently towards it while firing. It can be switched off under Controls.
3. The knockout replay did not show who was hit. It now marks "You" and zooms in when you were far away.
4. Abilities came back silently. The button now pulses with a soft sound.
5. Matches ended without build-up. The closing moments are now called out: lead changes, five and one knockouts to go, last minute, last ten seconds.

![Before (top) and after (bottom)](report/hero10_before_after.jpg)
![Claw strike, then legs folded away](report/hero10_frames_strike.jpg)

**Also added, because the design asked for it:** eye control now works in hero matches. Look away from the middle and the view turns; look at a target and the crosshair settles on it and follows it. Firing and abilities stay on their buttons. With simulated jittery eyes, the crosshair settled within 0.03 radians and shots landed.

**Also fixed:** online, when the referee hid their tab, one late message sometimes delayed the handover from 1.5 to about 5 seconds. Seven handovers in a row now took 1.4 to 2.1 seconds.

**Win rates after these changes** (900 fresh matches on Normal, plus or minus 2; none stuck, 6.4 minutes on average):

| Hero | Overall | Team knockout | Control | Escort |
|---|---|---|---|---|
| Bastille | 53% | 54 | 56 | 49 |
| Ironclaw | 47% | 46 | 44 | 51 |
| Redline | 50% | 42 | 53 | 55 |
| Longshot | 50% | 58 | 47 | 45 |
| Hush | 46% | 57 | 43 | 39 |
| Patch | 54% | 43 | 57 | 61 |

Hard 47 to 53% (300 matches), Easy 47 to 53% (480 matches, on the same match-ups used to tune it).

**Tests:** all 14 usual checks pass on the released build. Click-through of match, replay, scoreboard and lesson; every phone button; aim help on, off, mouse and touch; five simulated players online on Frozen fjords.

**Frame time, measured on the released build itself:** Escort fight, Frozen fjords High 0.91x free flight; Control fight, Red canyon Lite 1.02x. Free flight against version 154: Frozen fjords High 0.96x over ground and 1.00x at the cliff (average of both test orders; single readings 0.95x to 1.04x), Green isle Lite 1.00x and 1.01x.

**Still weak:**
- In Escort, Hush won 39% against Patch's 61%. Fixed in version 164, below.
- Eye control in hero matches has only been tried with simulated, jittery eyes, never a real face.
- Up close the armour is still built from simple plates, and wings look stiff at the top of a beat.

## Balance in every mode (version 164)
**Why:** heroes were even overall, but not inside single modes: Hush won 39% of Escort matches and Longshot 58% of Team knockouts.

**What changed:** each hero's damage and healing is nudged a little per mode (4.5% at most, for example Hush plus 4% in Escort), and computer players on Hard aim more evenly.

**Win rates on Normal: 4,800 fresh matches, never used for tuning, none stuck, 6.0 minutes on average.** Single modes are plus or minus about 2.

| Hero | Overall | Team knockout | Control | Escort |
|---|---|---|---|---|
| Bastille | 52% | 53 | 52 | 50 |
| Ironclaw | 48% | 47 | 48 | 50 |
| Redline | 53% | 53 | 51 | 54 |
| Longshot | 47% | 47 | 49 | 46 |
| Hush | 51% | 49 | 52 | 52 |
| Patch | 49% | 51 | 48 | 48 |

**Every hero is within 45 to 55% overall and in every mode on Normal.** Easy: 48 to 52% overall, 45 to 55% in every mode (1,920 matches, just before the last tiny nudge). Hard: 45 to 55% overall (1,560 matches), but single modes run from 41 to 59%, with Redline ahead of Longshot in Escort.

**Tests:** all 14 usual checks pass. **Frame time:** Escort fight, Frozen fjords High 0.89x free flight; Control fight, Red canyon Lite 0.85x; free flight, Green isle Lite 0.99x and 1.00x of version 154. **Pictures:** none, only numbers changed.

**Still weak:** single modes on Hard, as above.

## Free flight's controls in matches (version 165)

**Built.** Your bird in a match now runs through the same physics step, keys and moves as Free flight: Space flaps, Shift or the right mouse button tucks, W A S D steer, Q and E roll, X brakes, V is the bird's own move, G is the bird's-eye view, Z zooms. It lands when slow, walks, and takes off by flapping. The harpy eagle and the vulture use the eagle's flight and heavy wingbeats. Fighting moved to the left mouse button (fire), 1 and 2 (abilities), 3 (ultimate), R (reload) and C (talon strike). Every key can be changed, and "Hover" under Controls brings the old flying back.

**Different from Free flight on purpose**, because an arena is 330 m across and not 18 km:

- The brake stops you in about a second and then holds a hover, where A and D slide sideways. With Free flight's brake the birds were still not hovering after 12 seconds.
- Turns are tighter: a U-turn at full speed takes about 3 seconds instead of 7.
- Shots miss you only during the first 0.4 seconds of a roll, and rolls have a longer pause between them.
- Hitting a wall pushes you off it instead of crashing you.

![Flap, roll, tuck and hover on two heroes](report/hero_flight.jpg)

**Tested** with real key presses: 41 of 41 checks (flap, look and key steering, tuck, both rolls, brake, hover and own move on all six heroes, landing, walking, take-off, zoom, shooting, three minutes of flying into the village on three heroes, leaving to Free flight). The lesson, menus, phone layout and simulated eye control also pass. All 14 usual checks pass, two simulated online players can fight, and joining and referee changes still work. **Frame time:** Control fight, Red canyon Lite 0.98x free flight; free flight, Green isle Lite 1.00x of version 154. Escort fight, Frozen fjords High 0.95x free flight.

**Weak.** A simple simulated pilot using this flight won 23% of 216 Normal matches, against 50% for the same bird flown as a computer player, and did about three quarters of the damage. Much of that is the pilot, which plays badly, but this way of flying is harder to fight with than hovering. Computer players still hover.

## Balance re-run, wingbeat and armour (version 166)

**Balance on version 165's build:** 2,520 Normal matches between computer players, 840 in each mode, on all four maps. None got stuck.

| Hero | All | Knockout | Control | Escort |
|---|---|---|---|---|
| Bastille | 50% | 53% | 48% | 50% |
| Ironclaw | 50% | 47% | 52% | 50% |
| Redline | 51% | 52% | 53% | 50% |
| Longshot | 49% | 48% | 47% | 50% |
| Hush | 52% | 53% | 54% | 50% |
| Patch | 48% | 47% | 46% | 50% |

Computer players still hover. They do not fly the way a person now does, so this says nothing about a person's own win rate.

**Wings:** the hand used to straighten before the arm reached the top of a beat, so the wing went up like a stiff board. It now stays folded and hanging until the top and is flung open on the way down. This is in Free flight too.

**Feathers:** the small feathers on the shoulder of every bird were painted in the wrong order, which hid their rounded tips and left a brick pattern. They now overlap properly.

**Armour:** the dashed, stitched-looking lines are gone. Plates are painted metal with fine scratches, worn edges and separate rivets.

![Before (left) and after (right); bottom row: two moments near the top of a beat, before then after](report/hero_wings_armour.jpg)

**Checks:** all 14 usual checks pass. A 4v4 fight took 0.87x (Lite, Green isle) and 1.03x (High, Red canyon) of Free flight's frame time. Free flight in Lite is 0.98x and 0.99x of step 0.

**Still weak:** armour plates are still simple shapes; the surface is better, the outline is not. The flown bird's 23% (above) needs a real person to judge.

## Steps 7 and 9 checked again on the live build (version 167)
**Balance,** simulated matches with computer players on all four maps:

| | Matches | Redline | Longshot | Bastille | Ironclaw | Patch | Hush | Range in single modes |
|---|---|---|---|---|---|---|---|---|
| Normal | 360 | 52.4% | 47.0% | 51.8% | 48.1% | 47.7% | 52.4% | 46 to 53% |
| Hard | 408 | 52.6% | 47.7% | 49.3% | 50.8% | 47.2% | 52.6% | 41 to 59% |

Every hero is within 45 to 55% overall on both. No match got stuck; the longest took 11.7 minutes. The Hard outliers are both in Team knockout: Hush 59%, Patch 41%.
Each of those rests on about 180 appearances, so a few points are chance, but Hush over Patch there is probably real.
These are computer players. They don't fly the way a person does, so this says nothing about a person's own win rate.

**Referee leaving,** four simulated players in separate pages, Team knockout on Green isle and Control on Coral islands, 60 ms delay:
- The referee's page crashes: another page takes over and the match goes on with the same score.
- The next referee closes the tab: a third page takes over. On Green isle it had not yet done so after 4 s; it had by the next look, about 6 s of play later.
- A newcomer then joins mid-match, the match ends, and the next one starts for everyone.
- Pages agreed on who was alive and on knockouts at every look after the handovers. Birds were at most 5.5 m apart during a handover, 3.2 m once settled. No errors.

## What only real players on a real computer can confirm
- Real frame rate, on any quality. Everything here was measured without a graphics card.
- Whether guns, hits, sounds and the aim help feel good. Simulated matches show it is fair and finishes, not that it is fun.
- Online play between real people: delay, fairness, and what happens with eight at once.
- Phone buttons under real thumbs.
- Win rates once people, not computer players, choose and aim.
