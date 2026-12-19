# Reina Stage 7a — Normal, Fire, Ice sneeze

Completed the 12 distinct drawn cels for each form. The grounded 448 × 448 atlas cells use the existing idle-height calibration and baseline 432 (one scale per form). The art retains a right-hand sword and left-hand sneeze gesture. The active cels include subtle baked pollen/glints (Normal), smoke (Fire) and frost (Ice); the existing animated status particles supply the larger visible elemental burst. Fire's crest also has a faint smoke tell.

The brief anticipated automatic sheet loading; the actual Stage 1 atlas loader excluded sneeze, and the renderer always applied the borrowed-pose distortion. Added the native aliases, file-protocol manifest fallback, and cropped mouth anchor; disabled the procedural head shift for the drawn sequence. The status/interrupt/immunity timings, fire pollen clearing, and existing fallback for the three not-yet-drawn forms remain unchanged.

Validation:
- Sprite checker: Normal, Fire, Ice all PASS.
- Six new integration tests: manifest/fallback consistency and all 12 cels, grounded feet, both facings, mouth-aligned puff, ending and immunity.
- Full Node regression suite: 800 passed.
- Recorded the actual game's update/paint loop with a deterministic test-room status trigger (not manual controller input), both directions and both 1× and 0.5× visual playback.
- Recording is silent; it demonstrates visual/game-state behavior, not audio.

Next: group 7b (Storm, Magnetic, Earth sneeze).
