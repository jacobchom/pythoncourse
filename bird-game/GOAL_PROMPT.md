/goal Turn the bird game into a hybrid of itself and an Overwatch-style team hero shooter, keeping today's quality or better. Build on the current game, don't restart. Follow bird-game/HEROES_DESIGN.md in full; it lists every hero, rule, mode and screen.

Work in this order, releasing after each step:
0) Finish the Ultra update already on the branch (bird and boat shadows on water, bird reflections, fixed water lines, lighter morning shade, rougher far hills): finish the checks and timings, then release it.
1) Combat core: health, armour, aiming, shots blocked by scenery, ammo, cooldowns, ultimates, knockouts, respawns, practice range.
2) First three heroes, one per role: eagle tank, falcon damage, owl support, with armour, guns, animations, effects and sounds.
3) Computer players at three difficulties, plus Team knockout, so a full 4v4 works alone.
4) Control mode and its arena on Green isle.
5) The other three heroes: harpy eagle tank, osprey damage, vulture support.
6) Arenas on the other three maps, and Escort mode.
7) Online matches with computer players filling gaps, tested with several simulated players, including the referee leaving.
8) All menus, hero select, match display, scoreboard, replays, tutorial, phone controls, saved progress.
9) Balance with at least 200 simulated matches: every hero wins 45-55% and no match gets stuck.
10) Final polish: fix the 5 weakest-looking and 5 weakest-feeling things.

Quality rules: Free flight and all its features must keep working. Heroes, guns and arenas must match the realism of the current birds and villages: take close-up screenshots, judge them harshly, and redo anything that looks like a toy. Check animations with frame sequences. All designs, names and sounds are original, nothing copied from Blizzard.

Release a step only when the usual checks pass, all 4 maps load without errors in Ultra, High and Lite, Free flight is no more than 5% slower than after step 0, and a full 4v4 fight is no more than 25% slower than Free flight in the same view. Then commit, push and update the existing artifact with all its supporting files. After two failed tries at something minor, log it in OVERNIGHT.md and move on. If the game breaks and can't be fixed, restore the last working version and stop.

I'm away and can't answer. I give permission for everything this goal needs: editing, adding and removing files in bird-game, installing free tools, running tests, committing and pushing to claude/nice-carson-z7zfz2, and updating the existing artifact. Make sensible choices instead of asking, and note them in OVERNIGHT.md. Don't spend money, share the game with anyone, or touch other projects.

Done when steps 0-10 are released or logged as blocked with the reason, and HEROES_REPORT.md shows for each step: what was built, screenshots, test results, frame times, win rates, and what is still weak, including anything only real players on a real computer can confirm.
