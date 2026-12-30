# Ultra Unreal: the design

The aim: someone watching over the player's shoulder should ask "is that real footage?" The bird must feel like a real animal pushing real air, in a world that answers it. Today most of the world ignores the bird. That is the biggest fake, so fixing it comes first.

Everything here is for the **Ultra** graphics level. High, Medium, Fast, Lite and Luca keep looking and costing what they do in v186.

## How to judge every item
- Look at reference first: write down in one or two lines what really happens (what moves first, how fast, how far, how it settles), then build that. Movement needs a cause, a delay, an overshoot and a settle. Nothing starts or stops instantly, and no two copies move in step.
- Effects follow from real quantities already in the game: airspeed, wingbeat phase and strength, height above ground, wind, wetness, load. A hard landing and a soft one must look different without being two separate animations.
- Judge from strips of 6 to 8 frames in time order at normal play distance, plus one close-up. A still cannot prove movement.
- After each item, look at the strip as a wildlife camera operator would, name the three fakest things in it, fix the worst one, and look again. Do this at least twice per item.
- Subtle beats loud. If an effect is noticed before the bird is, turn it down.

## 0. Finish what is half built  [x] all ten in Ultra; merged armour taken out again (wip/gear_merge.patch)
In the tree but not released: free flight without floating islands, arches and caves (done, tested), merged Birdwatch armour (see OVERNIGHT.md for what is unchecked), and `src/film.js`.
- [x] `src/film.js` holds the HDR sky, normal and roughness maps made from noise, motion blur and colour grade. It also has High-only passes. Move what is useful to Ultra and take the rest out of the other levels.
- [x] The normal and roughness maps are made but no material uses them yet: ground, rock, bark, walls, roofs. The light that sinks into fur, skin and snow is written but not connected either.
- [x] Planar reflection should show hills, houses, trees and clouds, not only the bird and boats.
- [x] All ten must be visibly working in Ultra: procedural noise, normal maps, roughness maps, ambient occlusion, HDR sky, planar reflection, subsurface scattering, volumetric light, motion blur, colour grade.

## 1. Air you can see: the wings move the world  [x] built (src/air.js, filmed on all four maps)
One shared "air" field that follows the bird. Each downstroke pushes a pulse down and back, strongest on takeoff, landing and hovering, fading with height (about one to two wingspans for small stuff, more for an eagle than a falcon). Each wingtip leaves a pair of swirls. A fast pass leaves a trailing gust. Everything below reads this one field, so it all agrees.
- [x] **Branches and leaves:** twigs near the bird bend away and spring back, leaves flutter and flash their pale undersides, a few loose ones tear off and spiral down. Landing on a branch makes it dip under the bird's weight and bounce; takeoff makes it kick up.
- [x] **Grass and reeds:** a ring flattens and ripples outward on each beat; a low fast pass draws a parting line that closes behind.
- [x] **Sand and dust:** each beat lifts a low skirt of sand that rolls outward, hangs in the sun and drifts with the wind. Beats leave a faint print that fades.
- [x] **Snow:** powder lifts and sparkles; snow drops off a branch that is shaken.
- [x] **Water:** rings and shivering ripples under a hover, a V behind a low pass, a line of drops from a dipped wingtip or talon.
- [x] **Everything else light:** smoke, mist, petals, seeds, embers and rain bend round the bird.

## 2. Clouds you can touch  [x] built (wake, curls, white inside, muffled sound, glory; beads come with wet feathers in 4, mist parting in 6)
- [x] Flying through a cloud carves a hole along the path that swirls and slowly fills in. Wingtips curl the edges. A fast dive punches a clean tunnel.
- [x] Inside: light goes soft and white, sound is muffled, beads form on the feathers, and the view opens suddenly on the way out.
- [x] Skimming the top throws up wisps and shows the bird's shadow with a pale rainbow ring round it when the sun is behind.
- [x] Low mist and valley fog part the same way.

## 3. Prey carried the way it really is  [x] built (src/grip.js, filmed on all four maps)
- [x] Held where talons really grip: fish head first along the body, rabbit and vole across the back, birds by the chest or back, snakes behind the head with the tail trailing.
- [x] Weight and joints: spine, neck, legs, ears, tail or wings hang and swing from the grip, lag in turns, stream back at speed and settle when slow. Limp prey is limp. Live prey struggles in bursts, tires, then goes still.
- [x] No part passes through the bird. The toes close round the body, not through it.
- [x] The bird shows the load: deeper, slower beats, a dip after the grab, legs swinging under it, feet tucked back once it is flying steadily.
- [x] Fur and feathers ruffle in the airflow; fish are wet, shine and drip.
- [x] Eating on the ground: wings half spread over the catch, head down to tear, looking up between bites.

## 4. A living bird  [x] built (src/alive.js)
- [x] Wings: the wrist leads, feathers separate on the downstroke and close on the upstroke, tips bend up under load, coverts lift at slow speed just before a stall, the thumb feathers open on landing.
- [x] Head stays level and steady while the body rolls, with small quick turns towards sound and movement. The third eyelid sweeps across, pupils react to light.
- [x] Body feathers ripple with airspeed, puff up in cold, slick down in a dive. Wet feathers darken and clump; the bird shakes itself dry with a spray of drops.
- [x] Each species moves like itself: falcon quick and stiff, eagle slow with spread fingers, owl deep and silent, osprey with bent wrists.
- [x] Landing: body upright, wings braking, legs reaching, a small hop to balance. On the ground: preening, stretching, shifting weight.

## 5. A world that notices you  [x] built (src/notice.js)
- [x] Small birds flush and flocks turn like one body; rabbits freeze, then bolt; deer lift their heads; insects go quiet, then start again.
- [x] Animals leave tracks in sand and snow, and so does the bird. Tracks fade with wind.
- [x] Fallen leaves, seeds and insects drift in the light. Fish shapes turn under clear water.

## 6. Light, weather and lens  [x] built (src/lens.js)
- [x] Sunbeams through leaves and gaps in cloud, dust glowing in them, light glowing through ears, thin feathers, leaves and wave tops.
- [x] Heat shimmer over hot sand, cold mist over water at dawn, breath in the cold.
- [x] Rain that wets surfaces, runs down rock, pools, then dries unevenly. Lightning lights the inside of the cloud.
- [x] A camera with weight: it breathes, leans into turns, lags in a dive and shakes with airflow, not at random. Focus and exposure shift like a real lens, slowly. Drops on the lens after rain or a splash, never enough to block the view.

## 7. Sound that matches  [x] built (src/sound.js)
- [x] Each wingbeat, gust, leaf rustle, sand hiss, cloud muffle and catch gets a sound tied to the same quantities as its picture. Wind changes with airspeed and head angle. Sound echoes in canyons.

## Hard limits
- Flight physics, controls, hit areas, balance and online play do not change. In Birdwatch these effects are for looks only and never hide a target, a shot or a warning.
- Ultra only. Other levels: same pictures as v186, and no more than 5% extra cost in `bench.js`.
- Ultra may cost at most 1.6 times v186 Ultra per frame on this machine, and it must keep its automatic step down to High. Real frame rate cannot be measured here: say so, never guess.
- No new texture or memory growth over map changes. Everything original. No downloads that need payment or permission.
