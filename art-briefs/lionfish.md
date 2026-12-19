# Lionfish — dedicated combat atlases

Preserve the original copper/teal armored lionfish concept, large spines and 232 px nominal swimming length. Use a center pivot at one scale, no ground line, transparent RGBA. The original art faces left; the new atlases face right and are mirrored in the game. Frames are rigged from the existing concept (not redrawn from scratch); a deterministic offline builder independently articulates the caudal fin, dorsal spines, pectoral fan and jaw. No mesh construction or pose caching happens in the game renderer. The source cutout is retained only as a fallback.

| Move | Drawings | Gameplay timing (60 Hz) |
| --- | ---: | --- |
| Swim | 12 | Distance-scaled stroke rate plus slow fin motion while hovering |
| Water jet | 12 | 32 tick tell (0–3), 18 tick jet (4–7), 37 tick recovery (8–11) |
| Suction | 16 | 42 tick winding up (0–3), 75 tick open-jaw pulse (loop 4–11), 49 tick recovery (12–15) |
| Bite | 12 | 20 tick jaw opening (0–4), 10 tick lunge (5–8; closes on drawing 7 at active tick 4), 38 tick recovery (9–11) |
| Hurt | 12 | Fin recoil and settle over 28 ticks; hold final cel during longer stun |
| Defeat | 12 | Roll about the long axis belly-up over 60 ticks; sink slightly and fade from tick 65 to 95 |

There are 76 drawings across six sheets. The 384 px nominal art length is registered to the existing 232 px in-game scale and all use the same 512 × 440 cell and center pivot. The water jet and suction streamlines remain separate game effects anchored to the rotating mouth, rather than painted into the body sheet. Suction is a pull into the existing spine clearance envelope, not a paired grab; poison, damage, attack ranges and recovery durations stay unchanged. The bite's previous repeated contact checks are replaced by one check on the actual jaw-close tick; a miss or dodge on that tick does not receive a late hit.

## Review

- Build: `node tools/build-lionfish-sheets.cjs`
- Sheet checker: `python3 tools/check-sprite-sheet.py dist/assets/lionfish/manifest.json` — PASS, including distinct aligned silhouettes.
- Art roster audit: `python3 tools/audit-enemy-art.py lionfish` — PASS.
- Full test suite: `node --test tests/*.test.cjs` — 937 passing.
- `node --expose-gc tools/record-lionfish.cjs <output.mp4>` stages both facings on the actual Sunken Ruins game renderer. The clip includes actual jet, suction/poison, bite, underwater arrow impacts and belly-up defeat. Each attack and hurt/defeat sequence is checked for full cel coverage.
