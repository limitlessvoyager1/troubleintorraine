# Earth combat integration — stages 6g–6i

This completes the game-side follow-up from the charge, 6h and 6i art reviews. It connects the new Earth art to the real Earth state machines without changing the existing attack lengths, damage, enemy contact rules, cooldowns, movement, gem costs, hitstop or guard protection. The projectile origin is intentionally changed to the correct wrist. No new physical wall is created by Ganpeki; its slide-evade and stationary stone-skin behavior remain unchanged.

## Result

| Attack | Runtime integration |
| --- | --- |
| Daichi Gōken | All five existing six-cel steps preserve their actual contact windows. |
| Iwa Tsumuji | Cut cel 4 at age 9; kick cel 11 at age 22; retraction through the chamber and planted stance instead of the former generic loop. |
| Gankai Otoshi | Downward swing on the aerial swipe, cleaving impact cel 7 on the actual landing, then recovery to ready. |
| Iwa Geri | Extended dive/contact cel 6 when a kick connects, followed by retraction, skid on actual landing, and recovery. |
| Ganpa Zan | Slash cel 7 at age 16, followed by drag and ready. |
| Sekichū Kiri | Raise cel 5 at pillar spawn (age 6), attack cel 6 at uppercut (age 12), descent at age 22, landing cleave cel 9, then ready. The world pillar atlas is clipped to the existing collider height, rather than drawn over the hero. Its natural, uneven crest can leave a boot just above the irregular stone edge in wide poses. |
| Iwakudaki | Thrust cel 5 on contact and every repeated thrust beat; loop only in the charge/thrust phase and recover through cels 9–11. The whiff path also recovers. |
| Inseki Otoshi | Dive cels during descent, impact cel 8 on the actual ground crash, then recover to cel 11. |
| Ganpeki | When stepping, the wall rises during the existing evade window; when bracing, it persists through the existing stone-skin period. The world wall erodes after the protective phase. |
| Tsubute | Release cel 6 at age 4; use the cropped atlas wrist point, actual hero placement, facing, and scale for the projectile and muzzle effect. |
| Ganshi | Held charge plays cels 0–2 followed by a loop of 3–5; actual release cel 6 at age 5, followed by recoil and recovery. Both projectiles and the charge-ready cue use the same rendered wrist point. |

The Earth aerial manifest specifies the actual drawn arc per cel. The loader removes that offset so physics supplies height once. Other forms keep their existing arc data and selection rules. The file-protocol fallback includes the new Earth attack metadata, matching the HTTP manifest.

Short wind-ups and very early aerial contacts may skip intermediate drawings instead of extending existing combat timing. The charged-shot prep stays aimed on release once the player has already held the launcher. The defensive wall and pillar remain separate world-space renders; they do not obscure the character via the hero overlay system.

## Verification

- Earth character and both separated world effect sprite checks: PASS.
- 794 regression tests passed (including nine new end-to-end Earth integration unit tests).
- 22 actual engine encounter recordings: all eleven move families in both facings, including five combo hits, hold-to-charge, slide guard and stationary guard. Recording uses the original Glade state machine, real art loader and renderer, with deterministic idle-AI troll/high-HP developer-test setup. The capture samples game visual frames at 30 fps including hitstop; it is a scripted playtest, not a manual controller session.
- Tested variable-height aerial impact/recovery, confirmed and missed rush, launcher mirroring and exact on-release origin, and the original physical protection and traversal rules.
- Reproduce the recording using `node tools/record-earth-integration.cjs <output-directory>` with optional `@napi-rs/canvas` and `ffmpeg` installed. It creates a review JSON, event stills, and MP4 in the output directory's parent.

The review branch is local, with no change to GitHub main or public Pages yet. Review the recording before publishing.
