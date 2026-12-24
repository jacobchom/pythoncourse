/goal Build Birdwatch 2: new moves, mechanics and upgrades for the bird game. Build on version 167, don't restart. Follow bird-game/BIRDWATCH2_DESIGN.md in full; it has every number, rule and limit. Gameplay comes first: reuse existing models and effects, and don't spend time on better graphics, but don't make anything look worse.

Use several agents, as the design describes. You are the master agent: plan, split the work, tell the others what to do, review, merge, test and release. Run up to 3 coding agents and 1 reviewer, each coder in its own git worktree. Only you build, push and update the artifact. Git is already installed. Use fewer agents if they slow things down.

Work in this order, releasing after each step:
1) Stacking moves. Each bird's own movement move holds up to 3 charges that refill one at a time at today's speed, and locks only when all are gone. Hover and silent glide stay unlimited and gain a 3-charge dash. Show charges on screen; computer players use them well.
2) Leftovers from Birdwatch 1: Red canyon speed, creased ravine walls, the same houses on Lite and High, the blue side's advantage, long waits after a knockout.
3) Flying skill: slipstream, wind lanes through canyons and caves, ambush perches, dive momentum.
4) In-match upgrades: two tiers of two choices for every hero.
5) New mode, Egg heist: steal eggs from the enemy nest and carry them home.
6) Two new heroes, Snare and Squall, using the hawk and gull models.
7) Team play: pings, orders for computer teammates, a movement course in the practice range.
8) Free flight trials: timed runs with medals and a ghost of your best run.
9) Balance everything over at least 1,000 simulated matches, then fix the 5 weakest-feeling things.

Release a step only when the usual checks pass, all 4 maps load without errors in Ultra, High and Lite, controls work on keyboard and phone, simulated online play works, and the design's speed and balance limits are met. The reviewer must try to break each step first. Then commit, push and update the existing artifact, keeping its supporting files. After two failed tries at something minor, log it in OVERNIGHT.md and move on. If the game breaks and can't be fixed, restore the last working version and stop.

I'm away and can't answer. I give permission for everything this goal needs inside bird-game: starting agents, editing, adding and removing files, installing free tools, running tests, committing and pushing to claude/nice-carson-z7zfz2, and updating the existing artifact. Make sensible choices and note them in OVERNIGHT.md. Don't spend money, share the game with anyone, or touch other projects.

Done when steps 1-9 are released or logged as blocked with the reason, and BIRDWATCH2_REPORT.md shows for each step what was built, pictures, test results, frame times, win rates, what the reviewer found and what is still weak, including anything only real players can confirm.
