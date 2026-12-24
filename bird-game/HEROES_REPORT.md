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

**Still weak:** the change to far hill outlines is hard to notice. Real speed on a real graphics card is unknown.
