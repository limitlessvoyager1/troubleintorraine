# Earth 6h – separate attack art review

Four 12-frame sheets for Gankai Otoshi (`slash`), Iwa Geri (`drop`), Ganpa Zan (`flying`) and Sekichū Kiri (`dragon`). They use the existing Earth form design (helmet, ponytail, mossy stone armour, sword), 448×448 cells, fixed per-sheet scale calibrated to the 216px idle height, 432px baseline, and 224px body anchor. The aerial sheets indicate the brief's airborne ranges. Sword grips were inspected in numbered close-up reviews. The blade tip is slightly lower than the boot soles in the deepest downward-cleave poses (within a few art pixels of the baseline); check the in-game feet as part of the frame-timing pass.

The 12-frame `dragon-fx.png` is a progressive reveal of the **existing approved world pillar** texture, not a second pillar design. It is intentionally referred to by `worldFx` rather than the hero-overlay `fx` key: actual engine review confirmed that treating the pillar as a hero overlay hid Reina and rendered two columns. The existing world pillar still draws normally; the new separated sheet is available for future world-effect integration. The checker validated this sheet with a temporary ordinary `fx` manifest and then validated the final character manifest. Do not layer this asset over Reina.

## Integration follow-up

Actual game code ran each move in the Mine Entrance, both facings, on the new atlas (no mocked renderer or pose injection). All four load; the engine's generic Stage 23 selector is not aligned with the Earth-specific attack logic:

| Move | Actual selected drawings | Timing observations |
| --- | --- | --- |
| Slash | 11 of 12 | Landing at age 14 under the overhead tuck (cel 3), cleave impact cel 7 at age 23, ready cel 11 not reached. Bind cleave and recovery to the actual landing; use the manifest's airborne list instead of the old generic slash arc. |
| Drop | 12 | Dive cels arrive late relative to the engine's variable height/landing. Select the plunge from movement phase and the skid from actual landing. |
| Flying | 12 | Strike cel 7 appears at age 17, near the existing age-16 slash. Preserve this attack's travel and contact timing. Verify planted boots on slopes. |
| Dragon | 12 | Actual pillar starts at age 6, uppercut at 12 and hero begins descent at 22; generic selection does not reach pillar-raise cel 5 until age 23. Align to these existing events and then to landing. Keep the existing pillar world renderer separate. |

The existing charge timing issue is in `reina-earth-charge-review.md`. The next integration step needs an Earth-specific frame selector and actual gameplay checks before merging/publishing. No gameplay code changed in this art group, and no existing sprites were removed.

Sprite checker PASS for the world-effect review and final Earth manifest. Full tests: 785 passed, 0 failed.
