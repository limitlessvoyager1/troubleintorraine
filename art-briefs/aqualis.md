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

## Double-length route update
Each of the 14 main checkpoints and the optional trench now consists of **two sequential, full-width gameplay screens**. Each screen starts at x=115 and uses the existing x=1040 exit threshold, for 1,850 horizontal units of nominal travel per named section (formerly 925); the movement speed is unchanged. The original 15 plates are retained. The second screens are new original, independently composed 1120×630 WebP plates in `dist/assets/aqualis/*-2.webp`. They are not mirrored, tiled, upscaled copies, or recolors of the first plates. The same section number stays active until its second screen is completed. Screen 2 is directly accessible with `?level=aqualis&checkpoint=1&part=2` for debugging; the existing checkpoint picker defaults to screen 1. Health and gem form persist through the internal screen transition. Defeat restores the current screen.

| Section | Extension |
|---|---|
| Airlock Gate | Receiving Hall, dry promenade after the chamber drains |
| Market Terraces | Fountain Court, staggered new terrace ledges |
| Canal Streets | Arcade Junction, moved dock, different current lanes and obstacles |
| Kelp Gardens | Kelp Nursery, three new grasping-kelp patches |
| Tidal Aqueduct | Shell Viaduct, new jumps, current wall and mid-channel dock |
| The Archive | Memory Vault, new tablet and ledges |
| The Undercity | Pressure Chambers, new pump locations and piston |
| The Pipeline | Fractured Conduit, three different steam vents |
| Cavern Approach | Crystal Fault, new predator starting positions |
| Cavern Shore | Falls Grotto, different pool shortcut (Trench entry stays in screen 1) |
| Glasswalk Tunnel | Observation Gallery, different glass crack origins and new catwalks |
| Flooded District | Sunken Courtyard, new flood valves and rooftop layout |
| Coral Palace | Audience Chamber, independent mirror pair |
| Dome Crown | Crown Pinnacle, new high catwalk |
| Trench Below | Abyssal Sanctum, pearl moved to second screen so the optional route also doubles |

Art production: four original 2×2 raster environment atlases created with the built-in image generator, specifying independent 16:9 panel compositions, no gutters, text, characters or UI; Aqualis's carved pale limestone, aged brass, coral, nacre, glass dome, teal caustics and gold lanterns; each panel uses the extension scene architecture named above (new scenery, not a crop/recolor of any shipped plate). Quadrants were separately cropped, resized to the game's viewport and encoded as WebP. The new district plate is designed to work under the dynamic water overlay.

Verification: 785 tests pass, including the full two-screen input-driven route for all 15 checkpoints, uniqueness of all 30 background asset hashes, preserved movement speed/health/form and independently solved second-room puzzles. Native canvas recorder is now driven by `tools/aqualis-review-input.cjs` and verifies both screens per clip.

Concurrent main-branch playthrough fixes (7a0f211) were merged, preserving shallow-water wading, fish separation, solid resident groups, glass-occluded eel, rooted kelp, distinct vent and canal visuals, and readable labels. Each second screen uses its own plate-derived glass mask and relocated residents.
