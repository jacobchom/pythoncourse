# Hero mode: full design

A team hero shooter with armed, armoured birds, built into the existing game. Working title: **Updraft: Talon Squad**.
Original birds, names, weapons and art only. Overwatch is the reference for the *type* of game; none of its characters, names, logos, sounds, maps or recognisable ability designs are used.

## How this type of game works
Two teams fight over an objective, not just for kills. Each player picks a hero with a role: **tanks** take damage and make space, **damage** heroes get kills, **supports** heal and help. Every hero has a weapon, two or three abilities on cooldowns, a passive, and an **ultimate** that charges by doing damage, healing and holding the objective. When you are knocked out you come back after a few seconds and may switch hero.

## What stays
Free flight (hunting, survival, nest, rings, weather, eye control, kill replay, all settings and quality levels) stays as its own choice on the start screen and must keep working. Hero mode reuses the flight physics, maps, birds, animation, camera, sound, online code and Ultra/High/Medium/Lite.

## Heroes (first six, two per role)
| Hero | Bird | Role | Weapon | Abilities | Ultimate |
|---|---|---|---|---|---|
| Bastille | Golden eagle | Tank | Twin shoulder cannons: slow, heavy, splash | Feather-steel shield ahead of the wings; ground-shaking dive slam | Iron Sky: a dome that blocks shots for the team |
| Ironclaw | Harpy eagle | Tank | Short-range scatter guns | Grapple talon that drags an enemy in; armour plating for a few seconds | Rampage: faster, harder to stop, knocks enemies away |
| Redline | Peregrine falcon | Damage | Rapid wing guns, best at speed | Afterburner; stoop strike whose damage grows with dive speed | Sound Barrier: a supersonic pass that hits all in its line |
| Longshot | Osprey | Damage | Long rifle under the body, charged shot | Hover-aim (existing hover plus zoom); proximity mine | Marked: shows enemies through cover and speeds up the rifle |
| Hush | Barn owl | Support | Healing darts for friends, sting darts for enemies | Silent cloak; sleep-free slow field | Night Watch: heals and speeds up the whole team |
| Patch | Vulture | Support | Repair beam that locks to a friend | Repair drone left at a spot; cleansing burst | Second Wind: brings back fallen teammates nearby |

Each hero: its own armour and gun model on the existing bird rig, idle/fire/reload/ability/ultimate animations, muzzle flash, tracers, impacts, sounds, icon, health and tuning in one data table, and two or three colour schemes.

## Combat rules
Health, armour (reduces small hits), shields that recharge, headshot-style weak spot, damage falloff, ammo and reload, cooldowns, ultimate charge, healing, assists, knockback, short spawn protection. Hits need clear line of sight: terrain, trees, rocks and buildings block shots. Aim assist is light on mouse, stronger on touch and eye control. Flying birds may hover and slow down enough to aim; landing on roofs and ledges gives steadier aim.

## Modes
1. **Control:** hold a zone to fill your percentage; best of three.
2. **Escort:** attackers move a payload (a cart, boat or sledge to suit the map) by staying near it; teams then swap.
3. **Team knockout:** first to a score; the simple mode for quick games.
4. **Practice range:** targets, moving dummies, no cooldown option, every hero.

## Arenas
One on each map, about 500-700 m across, around the existing village, fjord, canyon and bay, so all current scenery is used. Each needs cover, high and low routes, two safe spawn rooms, health pickups, clear lighting for the objective, and a soft boundary. Added pieces are built in the same materials and quality as the villages.

## Computer players
Bots fill every empty place (4 against 4), so the mode is complete alone. Three difficulty levels. They fly with the same physics, play the objective, use cover, retreat to heal, focus targets, use abilities sensibly, miss like people, and never see through walls.

## Online
Uses the page's existing `room` connection, one room per match. One player's browser is the referee for bots, objective, score and clock, and another takes over if they leave. Shots are sent as events; each player's own browser applies damage to itself, with sanity limits on rate, range and size. Players are smoothed and predicted. Bots leave as people join. If the connection is missing, the match runs offline with bots. Limits are written down honestly: no dedicated server means no real cheat protection.

## Screens
Start screen choice between Free flight and Hero mode; mode, map, team size, difficulty; hero select with role, turning 3D model and ability cards; in-match display (health, ammo, cooldowns, ultimate, objective, team strip, knockout feed, hit markers, damage direction, off-screen teammates); scoreboard; knocked-out screen with a short replay and respawn timer; result screen with best play; key rebinding; colour-blind team colours; phone buttons for every action; short tutorial.

## Progress (saved in the browser)
Hero levels, match record, daily challenge, unlockable colours. No money of any kind.
