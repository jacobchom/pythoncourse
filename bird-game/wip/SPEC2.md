# Detailed spec for steps 3 to 8 (master's decisions; the design doc gives the numbers)

## Files
New source files keep coders apart. build order after heroes_modes.js: heroes_skill.js, heroes_perks.js, heroes_eggs.js, heroes_new.js, heroes_team.js; trials.js sits in `<moves>`' neighbour block `<trials>` (Free flight).
Hooks into existing files must be single short calls.

## Step 3, src/heroes_skill.js (Coder A; bots by C)
- `slip(u)` 0..1: another living bird (either team) 3 to 16 m ahead of u, within 25 degrees of u's velocity, both over 10 m/s. Builds over 0.4 s, up to +15% speed for all units. Thin wind lines at the wingtips, a soft rush sound.
- Wind lanes: `LANES[map]` = polylines (4 to 10 points, radius about 7 m) placed by landform, 2 or 3 per map, inside the arena, through a canyon, cave or arch, both ways fair to the teams (cross the middle or run mirrored). Inside: pulled gently to the centre and carried along at up to 34 m/s in the direction the bird is moving (two-way lanes). Leaving is always easy: steering out beats the pull. Shots unaffected. Drawn as slow moving streaks, one draw call per map, visible from 150 m, off in Lite beyond 80 m. Works in Free flight too.
- Ambush perch: `u.amb` true after 2 s perched and still without firing or being hit; enemies lose the name and health marker and the map dot; next hit within 1 s of leaving does +20% (one shot or 0.5 s of an automatic gun). A glint every 2 s, visible to enemies. Bots don't see an ambusher beyond 45 m.
- Dive momentum: after 1 s or more of diving at over 28 m/s, pulling out keeps speed for 2 s (drag and arena brake reduced), unless you brake.

## Step 4, src/heroes_perks.js (Coder B; UI by A)
- `PERKS[hero] = [[a, b], [c, d]]`, each `{ id, name, text, on(u)?, mod? }`. `u.pk = [-1, -1]`, `u.pxp`. Tier thresholds tuned so average players reach them at about 2:00 and 4:30.
- Rules read a perk with `hasP(u, 'id')`. Perks change play: e.g. third dash also reloads. No perk may be worth more than about 3 points of win rate over its twin.
- Choosing: key N opens nothing: two cards slide in above the ability bar when a tier opens; the keys 4 and 5 pick. Phones tap the card. Never blocks play. Unchosen stays available. Bots choose at once, random weighted.
- Kept through respawn, lost at match end; changing hero gives the new hero the same tiers to choose again.
- Online: `u.pk` travels in the owner's unit message; validated to 0/1/-1.

## Step 5, src/heroes_eggs.js (Coder B; bots by C; nest models and HUD by A)
- `HMODES.eggs`. Nests on or by a landform about 230 to 300 m from the middle on each side, even for both teams (same height and cover within reason). Reuse the woven nest and eggs from the game (buildNest parts), scaled up.
- 3 eggs per nest. Touch (3.5 m) an enemy nest egg for 0.6 s to take it. Carrier: guns off, talon strike and movement moves allowed, -15% speed, visible marker to all. Drop on knockout or by key (talon strike key held). Dropped egg: own team touch returns it, enemy touch picks it up, returns itself after 15 s. Score by reaching your own nest with it; the stolen egg appears in your nest and can be stolen back? No: scored eggs are locked. First to 3, or most at 8:00; a tie gives next score wins, 90 s, then draw.
- Referee page owns eggs; state in mode.state()/load().
- The nest's owners can't stand on it to block: guard rule wears down anyone sitting on their own nest for over 6 s? No, instead takes 0.6 s regardless.

## Step 6, src/heroes_new.js (Coder B rules, A model, armour and sounds, C bots)
- Snare: kind 'hawk', damage, about 225 health. Gun: net carbine, burst of 3 bolts, 13 damage each, mid range. a1 Net shot: slows 45% for 2 s and stops moves for 1 s, 9 s. a2 Tripwire: between two surfaces up to 14 m apart, first enemy through takes 45 and is marked and slowed, one out at a time, 10 s. Ultimate Lockdown: a cage of wire, radius 12, 4 s: enemies inside can't leave or use moves; shots pass; breakable at 350 damage. Move wall kick: near a surface (6 m), 14 m/s push off it plus along the aim; in open air a weaker flick. 3 charges, 5 s.
- Squall: kind 'gull', support, about 200 health. Gun: gust caster, healing puffs for allies / 20 damage for enemies, small push. a1 Tailwind: cone that heals 45 and speeds allies, pushes enemies, 8 s. a2 Wind wall: 7 m wide, 4 s, bends projectiles aside (ordinary hits pass at half damage), 12 s. Ultimate Updraft: lifts the team in 18 m, heals 40 a second for 5 s, refills every move charge. Move updraft hop: 12 m up, quick, 3 charges, 5 s.
- HEROES order: append at the end (online messages use the index). HWAVE = 3.
- Computer teams: roles stay 1 tank, 1 support, 2 damage at minimum.

## Step 7, src/heroes_team.js (Coder A; orders and pings in bots by C; online by B)
- Ping key T: tap = context (enemy under crosshair within 5 degrees marks them 5 s; else a place, 8 s; aimed at a hurt friend or yourself low = "help me"). Orders: hold T for a ring of 4: attack, defend, group up, help me. Phones: a ping button, hold for the ring. Rate limit 1 a second, 3 in 6 s. Text only from the fixed list, no free text.
- Computer teammates obey an order for 20 s, say so with a short line, never at the cost of getting stuck.
- Practice range: movement course of gates teaching charges, a lane and a slipstream target, timed.

## Step 8, src/trials.js (Coder C)
- 3 trials per map in Free flight, started from the pause menu or by flying through the start gate near the village. Gates through landforms. Bronze, silver, gold from simulated flights scaled for a person. Ghost: position sampled 10 a second, best run per trial in localStorage, compact (under 40 KB total), falls back quietly when storage is full or blocked. Off when other players are online? No: allowed, it is only yours.
- Flap boost and Speed scale must be off for a counted run.
