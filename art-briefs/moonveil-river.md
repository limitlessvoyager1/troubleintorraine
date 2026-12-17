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
8. The Silent Depths — quiet, scrolling dark aquatic passage with lantern beam attached to Reina's existing swim sprite; surface only at the far end.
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

## December 17 video corrections — Group 2 only

- Silver Reed Shallows: the near bank is a clean background plate; the interactable reed clusters are rendered independently. Each nearby Fire invocation ignites the stalks in sequence, visibly reduces them to blackened stubs, and leaves drifting smoke/embers. The reed movement penalty is removed when that patch finishes burning (62 simulation ticks); unaffected patches retain their penalty. Storm is unchanged.
- Moonbow Falls: an aligned frozen-cascade plate spreads down the rock face in 88 ticks. Liquid filaments cease in the frozen region, and the ice footholds become solid only after the freeze front reaches them. The ice and rock ledges connect down to the foreground terrace. The existing moonbow color is retained for Group 4.
- Drowned Shrine: Magnetic raises a single bronze bell at a time on an animated chain, with violet field and water splashes. The crown becomes solid after its 60-tick rise and remains above high water; the gate and second bell raise on subsequent invocations. The actual double jump reaches the bell crown; Earth and tidal routes remain available.
- Rapids Run and Glowcap Undercroft: continuous open-channel art replaces the dry foreground bank on both moving raft passages. Raft translation, bob, and pitch update the actual deck collision; Reina keeps her ordinary form sprites and can walk/jump on the tilting deck. Flowing water, wake, spray, incoming rocks and logs remain dynamic, with the current weaker in the cave. Group 3 balance-specific poses and Group 5 enemy changes are not part of this correction.

Background variants are in `dist/assets/moonveil-river/{reeds-channel,falls-frozen,rapids-channel,undercroft-channel}.webp` at 1120 × 630, made using the built-in image generator as edits of existing level plates (clean near-bank reeds, aligned ice-covered cascades, and uninterrupted water channels). A new transparent irregular wet river boulder at `dist/assets/moonveil-river/river-boulder.webp` replaces the rectangular land-rock prop; river debris renders behind the deck. The reeds use the game's painted flame effects. Runtime animations and collision use the real game clock. Existing character/creature manifests and sprites were not changed.

Tests: `node --test tests/*.test.cjs` — 626 passed. The focused 21-test Moonveil suite additionally verifies burn completion, freeze-front collision, a real double jump onto the bell, tide clearance, both tilted raft surfaces and new plates. Record with `node tools/review-moonveil.cjs ../moonveil-group2-review --group2 --record`: staged checkpoints using real Glade tick/paint, normal-speed simulation and native Canvas with actual game assets; not a separately reconstructed animation or a human browser/controller run. No GitHub publication until gameplay footage has been reviewed.

Artwork edit prompts (built-in ImageGen; original plates retained):
- Frozen Falls: freeze the exact landscape's aligned waterfalls into pale blue crystalline cascades with downward icicles and ice sheathing rock ledges; retain geometry, moonlit sky, existing rainbow, trees and banks; no characters or floating slabs.
- Silver Reeds: remove only large pale reeds from near and middle foreground shallows, keeping the far-bank reeds, moon, mountains, original framing and continuous wet traversable bank for runtime reeds.
- Rapids: replace only the lower bank and large foreground rocks with an uninterrupted deep turbulent river, silvery foam, water extending to bottom and both edges; retain the original far bank, night forest and painting style.
- Undercroft: replace only the dry path/island rocks with a continuous dark reflective water channel to the bottom and both edges; retain distant glowing mushrooms, ceiling, blue moonbeams and bioluminescence.
- River boulder: a single irregular wet rounded slate-gray basalt boulder with soft moss and cool silver-blue moonlight, transparent background, whole organic silhouette, no water/shadows/ground or rectangular platform.

### Willow follow-up — Group 2 review

The previous recording showed Normal Reina briefly reverting to the old general-purpose jump artwork upon letting go of a willow. Elemental forms also skipped their ordinary aura renderer while attached. The existing 12-cel grab and swing sheets for all six current forms remain unchanged. Release starts at the exact last held cel, with its matching mirrored grip-derived foot anchor and tilt, then reverses the matching grab cels on the actual ballistic arc. This intentionally reuses existing current-form drawings instead of a newly drawn release atlas. The pose returns directly to the current locomotion art on landing; valid new actions and damage reactions can interrupt the release. The native size, branch geometry, and camera margin are preserved. Each form's usual aura continues during the swing and release, including Infernal Fire tint and Earth armor effects. Magnetic's blade is already present in its willow art. Grab waits for that form's willow atlas rather than silently switching to legacy art on load.

Regression: all 629 Node tests passed and all six current-form manifests pass the sprite checker. Use `node tools/review-moonveil.cjs ../willow-fix-playtest --willow-fix --record` to capture all six forms, facing both ways, with real game tick/paint and scripted inputs at normal simulation speed. Twelve clips each traverse all 12 held drawings and start release on the exact held cel, then land successfully. The recording measured a minimum camera margin of 132.75 pixels. This is an engine-rendered playtest, not a separate illustration or manual controller/browser recording. Group 2 and the willow fix remain unpublished pending review.

### Willow follow-up — apex stability and Normal matte

The leg-drawing index previously advanced on a three-tick timer even when the branch angle was pinned at its mechanical stop. It now advances by actual angular distance (all twelve drawings over a complete swing arc), with a gentle end-stop brake. Holding either extreme freezes the exact drawing, position and rotation; reversal continues the drawn sequence as the branch moves. The input/launch velocity used for release, hand anchor, form atlas, scale and previous release/landing rules remain intact.

Normal's willow grab and swing sheets also have a pale translucent studio matte, particularly around hair, arms and between the legs. On first use of each Normal willow cel, the renderer caches a decontaminated copy, selectively reducing pale neutral partial-alpha pixels and retaining opaque detail, colored edges and silver edges near opaque highlight cores. No original sprite sheet is overwritten. Normal does not invoke the aura renderer in these poses; Fire, Ice, Storm, Magnetic and Earth retain their effects. This is a localized render cleanup, not a character redesign.

Verification: 631 Node tests pass; all six source sprite manifests pass. `node tools/review-moonveil.cjs ../willow-apex-playtest --willow-apex --record` drives each current form in both directions, holding the apex for 30 ticks with identical grip/body pose and testing the full arc in reverse before release. Gameplay capture uses the actual game engine and assets at normal simulation speed with scripted inputs, not manual browser/controller play. Pending approval before publishing Group 2.

### Willow follow-up — natural pendulum return

The apex-stability review above introduced a stable pose but retained the mechanical stop. The next visual review requested that gravity carry Reina back the other way without needing any opposite input. A damped pendulum with velocity-Verlet integration now supplies continuous angle and angular velocity. Left/right input pumps energy only when moving in that direction near the bottom; a finite energy ceiling keeps the arc within 1.05 radians. At either high turning point the restoring acceleration takes her inward immediately, regardless of key/stick direction. The initial grab gives enough tangential momentum for a natural passive swing. A light damping allows neutral-input swings to continue naturally; pumping sustains a broad arc. The old four-second forced drop is removed. Jump/dodge release or actual damage still ends the hold. Release uses the pendulum's current angular momentum, and drawing changes remain governed by actual angular travel. No new artwork, no Normal aura, and no changes to the other sections or combat assets.

Regression: all 632 Node tests passed. The dedicated regression checks each of the six forms in both facings, with both neutral input and outward input held (24 configurations), through at least seven alternating peaks and beyond the previous forced-release time. It also checks immediate inward motion at the exact former limit, the exact held release drawing, momentum, and continuous drawing indices. Record with `node tools/review-moonveil.cjs ../willow-pendulum-playtest --willow-pendulum --record`: actual game tick/paint capture at normal simulation speed, first with the same direction held then with no input, followed by release and landing; not a manual browser/controller session. Pending approval before GitHub publication of Group 2.

## Corrections Groups 3–5 — review build

- Ground contact: current-form standing atlases keep the standard standing scale. Mirror-only props now meet their physical top (with a small contact-edge correction). The old bridge slabs are replaced by a continuous painted-stair/deck contour, with a foreground mask of the actual railing. Raft support still uses the moving tilted plane; a braced current-form cycle is selected on the deck.
- Night polish: outdoor warm drifting points behind actors, cave-only spores and drips, one moon reflection, right-aligned title HUD clear of moon, desaturated silver moonbow on both versions of the waterfall, curved tapered branches with the real pendulum tip and foliage.
- Current scope: only Fire, Ice, Storm, Earth and Hollow spirits are opponents. The arena has three guardian spirits. The Heron King and the other creature concepts are deferred. No underwater enemies in The Silent Depths. The Sunmirror Lake roster is unchanged.
- Spirit-only review: body separation on land and on the deck, short damage or immunity feedback above targets, reduced entry flicker, and a fixed title position. Keep the braced balance cel steady with the raft tilt until the new balance sheets are drawn.
- Record the checkpoint tour and staged spirit moves with node tools/review-moonveil.cjs ../moonveil-spirit-only --remaining --record.

## Corrections lists

- `moonveil-river-corrections-1.md`: corrections from the first gameplay video (December 17), in five groups.
- `moonveil-river-corrections-2.md`: fixes from the second gameplay video (December 17): old artwork on some moves, the staggered walk, her arm on the raft and other issues, in four groups. Work through this list next, one group per session.

### December 17 follow-up

The second review covers all four groups. Moonveil uses spirits for combat. Other creatures remain scenery and boss-specific requests are deferred. Use `node tools/review-moonveil.cjs ../capture --second-review --record` for the checkpoint tour and `--jump-check --record` for single and rotating double jumps in all six forms. Standard jumps and double jumps share the current form's sheet. Normal uses one scale correction throughout the jump to match its idle height.
