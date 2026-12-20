# Glade Troll — animation-overhaul recovery brief

Status: reconstruction includes 168 cels in 14 sheets. The two attack sheets were recovered; other animation cels were reconstructed from the existing approved in-game Troll artwork. This is not a byte-for-byte recovery of the former work branch. The December 19 review reported 144 drawings across twelve sheets and 848 passing tests, but its local `work/troll-animation` branch was not published. The current main revision still uses the legacy `ASSETS.troll` pose bank and `trollKey`.

## Reference and continuity

- Use the approved olive-green, burly forest troll: brown shoulder armor, rough hide loincloth, long mossy hair, tusks, one wooden club held in its established hand.
- Recover the original December 19 `Troll club swing sprite sheet.png` and `Forest troll triple club bash sprites.png`, both 1448 × 1086, each with twelve right-facing drawings. The original raster files are retained under troll-source/. The builder clears stray chroma-key specks, aligns the body pivot and baseline, and registers all 24 original drawings in six-column sheets.
- The saved `Troll-Animation-Overhaul.mp4` shows the previous review. Compare the reconstructed result directly against it and the current in-game actor. Do not replace the character with a redesigned troll.
- Keep faction holdback and the existing practice option, corruption behavior, all special elemental and movement reactions, AI decisions, damage, cooldowns and hit windows unchanged.

## Existing combat timing (simulation frames, inclusive)

| Move | Length | Contact windows |
| --- | ---: | --- |
| One-handed Club Swing | 52 | 22–26 |
| Triple Downward Bash | 113 | 24–28, 53–57, 81–86 |
| Running Belly Buster | 53 | 21–32 |

Belly Buster moves from frame 13 through 32, so its anticipation must be visible before the charge and not delay the existing contact window. Triple Bash should visibly lift and drop the club independently for each contact.

## Integration and acceptance

The reconstruction includes idle, twelve-cel alternating walk and charge, recovered club swing and triple bash, eighteen-cel belly attack, six-cel hit, stagger, fall, supine knockdown, get-up, freeze, thaw and defeat. The renderer keeps facing direction and does not add a new turn mechanic. Match prior review; use the ART-PIPELINE.md minimums, scale, baseline, transparent bounds and manifest rules. Preserve the old pose fallback until all full atlases are available. The other source sheets from the previous review could not be recovered, so these are newly reconstructed cels rather than exact original files.

Integrate with the actual `paintEnemy` renderer; preserve its elemental overlays, support and airborne positioning. Check attack contacts and timing in both directions, all reactions, walk/charge grounding and faction spawning. Run the checker, roster audit and full regression suite. Record the real game in both directions and deliver for review before any new publication.
