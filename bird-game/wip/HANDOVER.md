# Handovers (agents stopped at the user's request; I continue alone, no more agents)
Branches bw2-a..i, worktrees $S/wt/<x>, tools $S/t<x>. Merge order: a (step 1), c (2), g (3), h (4), d (5), e (6), i (7), f (8). Then step 9.
## g (step 3) f7bdc58, includes step 1. WRITTEN, NEVER RUN. src/heroes_skill.js; SKL.on=false switches off.
LANES empty. Next: in $S/tg `ROUGH=g_rough2.json node g_tune.js island,desert,arctic,tropics`; fill LANES {n,p:[[x,z,y,r]]}: ravine, slot, both gorge rows from g_tune.out; g_tune2.out drop 4th number (height); cave lanes unfinished (radius ~4.5). Then g_lanes.js, fly2, bal with SKL on/off, onl, onw, ft. `python3 $S/tg/hand.py` in bird-game puts index.html hand edits back.
## h (step 4) 3f3cabd, step 1 merged. src/heroes_perks.js, 24 upgrades + entries for Snare/Squall. pkt.js 31/34 before merge, pko.js 12/14: referee counts 0 points for a guest's damage; Aftershock doesn't slow guest on own page (maybe spawn protection). Phone cards never seen. Balance not done. PK.at 1650/3900 estimated, PK.pace 1.
Next (in $S/th): pkt.js, pko.js, pkq.js, pks.js b port|land|desk; `run.sh heavy bash pkrun.sh full1 420 1000 knockout,control,escort at=0,0`, norm1 seed 500000, `python3 pkr.py out/<tag>.*`; set PK.at, PK.pace, twins within 3 points; final run >=480. Force: HM.PK.force=[{hero:[0,1]},{}].
## c (step 2) 3ba1191, step 1 merged. Run build-heroes.py after merging. Tools $S/tc (copies $S/handover_c).
1 same houses: done (Lite/High within 0.36 m); if plants/village/landforms change run `bash $S/tc/bk.sh` (re-bakes src/land_data.js).
2 creases: built; Ultra and Lite close-ups never looked at.
3 canyon speed NOT met: Lite 12-19% slower than 166, level with 167. Next: cheaper Lite landMat, fewer triangles in small Lite boulders.
4 blue side: map END, not colour. Knockout fix (not made): in HMODES.knockout `swap: HM.rnd()<0.5` before fillTeams, colour gates as Control, add swap to state()/load() with guest respawn. Escort cause unproven; draw first attacker by lot.
5 waits NOT met: only 20-28% fighting within 12 s of knockout (arctic 68), p90 17-22 s. fwdSpawn(u,base) in heroes_nav.js NOT hooked, NEVER run.
Next: cd $S/tc; bash q3.sh kf knockout,control 12 9500 fwd; python3 sdr.py 'sd_kf.*.txt'. If good: spawn: u=>fwdSpawn(u,baseSpawn(u)) in knockout+control, then the lot, then 3, then bk.sh.
Not run: landt.js, hi4.js, online, balance on final build.
## a (step 1) merged (c2ce05c). To run in $S/ta: near.js desert, near.js desert free; mvt.js; fly2.js; mvph.js (shots/mvp_*.png); les2.js. Phone checks unproven; Talon button slightly off screen and portrait stick over ZOOM/BRAKE (maybe old).
