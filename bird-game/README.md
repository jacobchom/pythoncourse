# Updraft

A 3D bird flight, hunting and light survival game in a single HTML file (Three.js, no build step).

Open `index.html` in a browser (it loads Three.js from a CDN, so it needs internet).

## Birds
Pick one on the start screen. Each has its own flight physics, model and diet.

| Bird | Glide | Flapping top | Stoop | Notes |
|---|---|---|---|---|
| Peregrine falcon | ~76 km/h | ~150 km/h | ~315 km/h | Fastest. Best at catching birds. |
| Golden eagle | ~69 km/h | ~115 km/h | ~250 km/h | Heavy and tough. Catches foxes too. Nothing hunts it. |
| Osprey | ~59 km/h | ~115 km/h | ~240 km/h | Fish are worth double. Can't catch birds. |
| Barn owl | ~42 km/h | ~80 km/h | ~160 km/h | Silent: prey and predators notice it late. Very agile. |

## Maps
Each map is 14 km across (about three times the area it used to be), with more forests, thermals and animals to match.
- **Green isle:** farmland, forests, sea cliffs. Pigeons, mallards, rabbits, voles, fish, red deer. Golden eagles and foxes.
- **Red canyon:** terraced mesas, strong thermals, one river and an oasis. Doves, teal, jackrabbits, kangaroo rats, catfish, bighorn sheep. Hawks and coyotes. Water is scarce.
- **Frozen fjords:** snowy peaks and deep fjords. Ptarmigan, eiders, arctic hares, lemmings, char, reindeer. Eagles and arctic foxes. Cold.
- **Coral islands:** a volcano, jungle and turquoise reefs. Parakeets, whistling ducks, agoutis, anole lizards, reef fish, capybaras. Harpy eagles and ocelots.

Ducks paddle on water and burst into the air when you come close. Mice and lizards dart about and vanish into cover
(the barn owl's favourite, worth double). Deer, sheep, reindeer and capybaras are too big to take but bolt when you buzz them.

Switching maps on the start screen rebuilds the world in place.

## Survival (Relaxed by default, can be Off or Hard)
- **Food:** catch prey. Empties in about 9 minutes from full.
- **Water:** skim low over water (fills in a few seconds), float on it, eat snow in the arctic.
- **Warmth:** drops in rain, snow, storms, the arctic and at high altitude. Perch in a tree or rest at your nest.
- **Energy:** flapping tires you, gliding and rising air rest you. Flapping never stops; when you're spent it is just weaker.
- **Health:** heals slowly when fed, watered and warm, fast at your nest. Drops slowly while a meter is empty, and when predators hit you. At zero you respawn at the nest.
- **Home nest:** a rock stack near the village (white house on the minimap, `N` to fly home).

## Online fights
When the game is opened as a shared Claude artifact, everyone who has it open on the same map shares the sky. You see the
other birds with their name and health. Strike someone by flying into them faster than they are going: the harder the hit,
the more damage, and heavier birds hit harder. Knock someone out to score a KO. Your nest is a safe zone. Prey, weather and
predators are still your own. Turn it off with Online: Solo in the pause menu.

## Predators (can be turned off)
- **Raptors** circle high. If one notices you, it screeches and stoops at you (red screen edges and a red marker).
  Escape by flapping hard, stooping and keeping your speed, or hiding in a tree or at your nest.
- **Foxes, coyotes, ocelots** stalk and pounce if you sit on open ground. Perches, water and your nest are safe.

## Weather
Changes every couple of minutes: clear, overcast, rain, thunderstorms with lightning, snow and blizzards, heat haze and sandstorms,
depending on the map. Bad weather adds gusts, weakens thermals, thickens fog and chills you. Can be set to always clear.

## Feeling fast
Radial motion blur and colour fringing at high speed, world-space dust and rain streaks that stretch with your real speed,
speed lines, a wider field of view (more when low and fast), camera tuck-in and buffeting, wingtip vapour trails,
spray and dust when skimming the surface, and whooshes when you pass close to trees or the ground.

## Graphics
Height-based fog with warm haze toward the sun, bloom and a light colour grade (High quality), swaying grass near
the ground and trees that move in the wind, a less repetitive ground texture with bump detail, and clouds lit on
their sun side. Graphics quality lowers itself automatically if frames get slow; Low turns grass, bloom and shadows off.

## Controls
- **Mouse aim (default):** move the mouse and the bird flies toward the white circle.
  Hold **Space** to flap (let go to glide), **right click / Shift** to tuck and dive.
- **Keys:** W/S nose up/down, A/D bank and turn (auto-levels), Space flap, Shift tuck, N fly home to the nest. Keys override the mouse.
- **Touch:** stick to steer, FLAP and TUCK buttons. Gamepads work too.
- Esc (or the II button) pauses and opens settings: steering, help level, survival, predators, weather, time of day, graphics, sound.

## Physics
Lift and drag from angle of attack (with stall), induced drag, wing area that shrinks when tucked, g-limited pull-outs,
flapping thrust, wind with gusts and shear, thermals and ridge lift. Easy mode adds strike homing in the last 70 m,
a bigger catch radius, auto-flare and gentler landings.
