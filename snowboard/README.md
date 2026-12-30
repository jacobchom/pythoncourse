# Fall Line

A snowboarding game that runs in the browser (WebGL2, desktop GPU recommended).

Run it:

    python play.py

Two kinds of run:

- **Free ride**: four mountains, fall as often as you like.
- **One life**: Rush Hour, Widowmaker Woods, Crevasse Field and Blackout. Trees, rocks,
  fallen logs, ditches, holes, forced jumps and moving people. Any crash sends you back to
  the top. Crossed orange poles mark holes. The layouts are in `js/maps.js` ("sections").

| Action | Keys |
| --- | --- |
| Carve / spin in the air | A D |
| Tuck / front flip | W |
| Brake / back flip | S |
| Jump (hold, then release) | Space |
| Grabs: indy, melon, method, nose, tail | Q E F Z X |
| Camera: behind, first person, front | C, or 1 2 3 |
| Back on the piste (one life: start over) | R |
| Pause | Esc |

Gamepad and touch also work. If it runs slowly, lower Quality in Settings.

Tests (Node): `npm test`
