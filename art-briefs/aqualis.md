# Aqualis: first visit (review)
Design decisions confirmed by GT: Aqualis, inhabited and guarded, sleek coral sled with glowing runes. This is the first visit, not the future submerged city or giant eel boss.

The 14 main checkpoints and optional Trench Below are implemented in `dist/aqualis-city.js` and exposed as Aqualis in the developer level picker. Open `dist/index.html?level=aqualis&checkpoint=1` (1–14 for the main route, 15 for the optional trench). The optional path leads back to Cavern Shore.

- Move, jump, attack and swim with the game's normal controls.
- R2 / E boards and disembarks the sled at docks, interacts with the tablet, valves, mirrors and shore shortcuts. Left/right steers the sled between three current lanes, forward boosts, back brakes. Jump hops gaps and attack opens the rune gate. Missing a hazard is recoverable.
- Existing Reina land and underwater animations, existing aquatic enemies and ambient animal atlases are reused. City plates and coral sled, ledges, mirror and background resident silhouettes are original raster art for Aqualis.
- Fish and smaller eel hazards, piranhas and lionfish use existing visuals; the large eel is a first-visit visual stand-in only. The inhabitants/guards are environmental characters, not new combat enemies. Their race, AI, quest dialogue and the full boss are not specified or implemented.
- Watercraft appears in Canal Streets and Tidal Aqueduct. The optional pearl and side-lane cache are prototype level-local rewards; persistent inventory/quest systems and the campaign connection remain future work.
- Checkpoint rooms have dynamic overlays and interactive mechanisms. The route is playable, but placements, difficulty, traversal length, background inhabitants and effect art remain reviewable before publishing. Recorded clips are silent, checkpoint-based native-canvas captures of the actual game at 20 fps, with its logic stepping at 60 Hz.

Verification: `node --test tests/*.test.cjs` (777 passing, including 10 new Aqualis tests); `node --max-old-space-size=4096 tools/review-aqualis.cjs 0 14 aqualis-review` with @napi-rs/canvas and ffmpeg available. Recording executes the existing game tick/actions and render code using native canvas. It produces MP4 clips and a route report with each section's completion and events.
