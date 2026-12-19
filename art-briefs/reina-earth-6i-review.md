# Earth 6i – final five attack art review

60 distinct drawings: Iwakudaki (`hyper`), Inseki Otoshi (`spin`), Ganpeki (`dodge`), Tsubute (`shot`), and Ganshi (`power`). Each has twelve 448×448 cells with the fixed 432px baseline and 224px horizontal pivot; the meteor drop has airborne cels 1–7. The charging thrust marks `shifts` and loop 3–8. The charged shot marks loop 3–5. Both launcher attacks retain the sword in the right hand and the stone launcher on the left forearm. The manifest's `muzzleReview` entries are manually estimated per-frame attachment points, not yet consumed by the engine; confirm them against the final renderer, especially cels 6–7.

The separated 12-frame `dodge-fx.png` is a progressive reveal of the approved stone wall art. Like the previous pillar's `worldFx` entry, it must be rendered as a world effect rather than an overlay occupying the hero cell. The actual dodge currently uses rock-skin protection; the wall sheet has not been wired into its game-side phase logic. Do not silently add an extra collision barrier or change damage rules during the art pass.

## Actual game review and integration follow-up

Played all five moves in both directions using the actual Glade game loop, Mine Entrance, new atlases, and game renderer. All loaded and played. Current generic Stage 23 timing is incomplete for Earth; the following issues are reproduced in the recorded frame-selection log.

| Move | Actual selected drawings | Timing observations |
| --- | --- | --- |
| Hyper | 11 of 12 | Confirm at age 8 (cel 2, still bracing); thrust cel 5 first appears at age 15. Recovery state starts age 65 but generic recovery drawing appears at age 52 and never reaches cel 11. Select the draw/charge/confirm/recovery from the actual phase, preserving travel and hit behavior. |
| Spin | 11 of 12 | Landed age 11 (cel 1, jumping), yet the generic selector continues airborne cels through age 32. Impact cel 8 arrives at age 33. Drive the meteor dive and its impact from actual height/landing, prevent double visual lift, and complete recovery. |
| Dodge | 9 of 12 | Skipped cels 4, 6, 8 during 16-tick action. The existing rock-skin protection remains but the world wall does not render from the atlas. Match wall art and sliding to the existing protective phase. |
| Shot | 11 of 12 | Fires at age 4 while cel 4 is aiming; release cel 6 appears at age 5. Legacy muzzle origin is approximately 45 game pixels farther forward and 2 lower than the new art's estimated attachment point on the firing tick, symmetric when facing left/right. |
| Power | 10 of 12 | Fires at age 5 while cel 3 is charging; release cel 6 appears at age 8. Legacy muzzle is approximately 51 game pixels farther forward and 7 higher than the new art's estimated attachment point. Select release/recoil on the actual firing event and transform the marked position through the actual atlas placement. |

The full Earth art checker and the separate world-wall checker passed. Full regression suite: **785 passed, 0 failed**. No gameplay logic changed; this completes the Stage 6i asset-only work, not the Earth integration pass. Prior 6g and 6h review notes describe the other required Earth timing repairs. Do not publish these art changes to the live game until the combined timing/attachment integration has been checked at runtime.
