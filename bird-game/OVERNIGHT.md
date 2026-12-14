# Overnight log (graphics loop)
One item at a time: change, test, commit, publish. Bugs I couldn't fix in two tries are listed under "Open issues".

## Done
- v61 Trees: tall narrow poplar added on the island; oak crowns now range from narrow to wide, so forests mix more silhouettes.
- v60 Efficiency: bloom/post render target uses 2x MSAA on touch and high-DPI screens (4x elsewhere).
- v59 Efficiency: shader warm-up step at the end of loading (renderer.compile with hidden objects shown), so first-use compile hitches move into the loading screen. Load time unchanged here; the real effect needs a real GPU to judge.
- v58 Terrain: blue sky fill on slopes facing away from the sun (they were near-black at sunset).
- v57 Herd animals (deer, sheep, capybara...): one longer body ellipsoid with chest and haunch tucked inside, so the boxy seams are gone. (Fox and rabbit looked fine in close-ups; the models critic's 'snowman' note holds for the herd, not the fox.) Also corrected: the rendering critic's 'Lite gets no speed effects' is wrong, Lite already has the wider field of view and speed lines; only the blur is off.
- v56 Efficiency: auto graphics quality can now step back up after a dip (needs 25 s under 12.5 ms/frame, locks if it drops again within 40 s). Terrain blends into haze near the world edge and far water melts into fog.
- v55 Lite: forests thinned to 65%, boulders to 50%, no ferns. Island Lite went from about 2.0M to 1.3M triangles per frame, desert Lite about 1.0M (counted by my own script, in the frustum; real fps still unmeasured).
- v54 Falcon: wing blotching and softer feather-row lines, cream cheek and softer head (less panda); shadow map snapped to whole texels so shadow edges stop crawling; rock lookups hoisted out of the divergent branch.
- v53 Mountains: procedural rock (block tones, broken cracks, wandering strata that fade with distance, grain only up close) and a ragged snow line on the island (480 m) and fjords (230 m). Lite gets a plain height-based snow tint.
- v52 Clouds: cumulus sprites redrawn from a noise density field with sun-side lighting and ragged edges (320 px tiles, 192 in Lite).
## Open issues
- Desert map edge: terrain fades to haze but the sea beyond the edge still reads as a dark band with a hard horizon line (two attempts: terrain edge fade, far-water haze mix; neither removed it). Cosmetic, only visible near the world edge. Look at how water is drawn past the terrain edge (`outside` height in desertHeight) next.

