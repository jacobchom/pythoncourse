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
