# Moonveil River — preview checkpoint

Base: 44b0a7549bbe71498f8ec7b1a36e8eca47e31d10. Moonveil implementation and review; V9 underwater art is intentionally excluded. The approved nighttime concept boards define the art direction. Thirteen clean 1120 × 630 background plates, six independently composited prop textures, and animated lighting/particles render behind and in front of actual game sprites.

## Connected route
1. Lantern Ferry Landing — lanterns sway and extinguish progressively on approach; boats bob; dormant spirits awaken.
2. Silver Reed Shallows — shallow water impedes travel; enemies show glinting eyes. Fire burns nearby reed patches and Storm electrifies the water, damages spirits and reveals hiding enemies.
3. Mirror Pools — still stars and water, player reflection, platforms whose visibility is limited to reflections; reflected enemies precede their emergence.
4. Weeping Willow Bend — press Up near a branch, swing with horizontal input, release by jumping; branches intercept hostile projectiles.
5. Bamboo Forest — leaf-covered forest floor, exposed rhizomes, pebbles and moss, drifting leaves and flowing water.
6. Moonbow Falls — ledges slow movement when wet; Ice adds traversable frozen footholds.
7. Drowned Shrine — tide rises/falls periodically, changing the actual platform geometry; Magnetic raises successive bells/gate and Earth raises stones.
8. The Silent Depths — actual underwater combat and Piranha AI, scrolling dark aquatic passage with lantern beam attached to Reina's existing swim sprite; surface only at the far end.
9. Rapids Run — scrolling log raft, timed rocks/logs, health damage and spirits boarding in arcs.
10. Glowcap Undercroft — raft continues through a nearly black cave with glowing fungi and particles.
11. Moonlit Riverside — raft landing and luminous foliage/fruit.
12. Moonlit Bridge — climb and cross to the clearing.
13. Boss arena — existing guardian spirits as a challenge; distinct boss intentionally reserved for design approval.

## Controls and review
Use the existing game controls. Move with arrows/A,D or left stick/D-pad; jump Space/Circle; unique form action E/R2; Willow grab and underwater surface with Up. Normal stage movement and each environmental change uses the real game movement/action/collision systems.
Launch from the existing developer level picker or `?level=moonveil&checkpoint=1` (checkpoint 1–13). Choose Fire/Storm, Ice, Magnetic/Earth in the developer panel to inspect alternate paths.

`node --test tests/*.test.cjs` — all 618 tests passed; 13 new tests cover transitions, actions, enemies, hazards, and the entire 13-checkpoint route with AI idle. Independent live-AI tests verify ambush behavior. `node tools/review-moonveil.cjs ../moonveil-review --record` renders actual game tick/paint functions and shipped assets via @napi-rs/canvas, sampling the 60 Hz simulation at 30 fps. It is a scripted checkpoint tour, not a human-controlled browser playtest. Run it if the native Canvas dependency is available. Browser-interactive play and controller input still need human review.

Static art plates provide scenery; moving props, light, ambient particles, water effects and collision geometry are separate runtime layers. The lantern uses a directional overlay rather than a new underwater animation atlas; the willow uses dedicated 12-frame grab and 12-frame looping swing sheets for all six forms, with authored fist anchors tracking the moving branch. Release returns to the existing jump animation. Ground collision follows several art-matched bank contours and exact current atlas foot contact. Existing V8 swim sheets and Piranha assets remain unchanged. No new bespoke spirits or boss sprite sheets are introduced.

## Follow-up visual review
The current public base is 44b0a7549bbe71498f8ec7b1a36e8eca47e31d10. The game and renderer load its current six-form manifests and atlases, including the new willow sheets. All six sprite manifests passed the sprite checker. The updated scripted recording covers thirteen screens and all six forms facing both ways (12 grab/swing/release clips). Mirror Pools deliberately show transparent reflected footholds; a subtle contact ripple marks the support point.

## December 17 video corrections — Group 1 only

The Silent Depths now renders its cavern panorama with a feathered join, a dim blue ambient light, a compact light pool around Reina and a brighter directional lantern cone. The shared UnderwaterPool renderer and 29-pixel-head underwater atlas remain unchanged. All Moonveil checkpoints use the same REINA / HP / form / special HUD; The Silent Depths is explicitly 8 / 13 with a dive progress meter.

Willow Bend pans the scene when necessary in both directions using the actual transformed sprite-cell bounds, with an 80-pixel minimum horizontal margin. Branches, collision, enemies and Reina retain their native world coordinates and scale. Background overscan uses edge foliage; HUD coordinates remain screen-fixed.

Moonveil's fire, ice, storm, earth and hollow spirits have dedicated transparent 12-cel hover manifests, with a constant 132-pixel render reference, readable opaque cores, soft glow and a one-tick blend. Their original gameplay, attacks and telegraphs are preserved. Other levels still use their current spirit art. Attack/reaction/defeat redesigns, new monsters and the boss remain Group 5.

Regression: all 621 Node tests passed; the five Moonveil spirit manifests and roster audit passed. The actual game tick/paint capture (`node tools/review-moonveil.cjs ../moonveil-group1-review --record --group1`) includes all 13 checkpoints, 12 form/facing swings, right-edge swing tests, underwater facing both ways and all five spirit variants. The script asserts the 80-pixel willow margin. This is staged game-engine footage at normal simulation speed, not a separate artwork mockup or interactive browser/controller review. Groups 2–5 were not addressed in this pass.
