# Reina Stage 7b — Storm, Magnetic, Earth sneeze

36 original, distinct poses (12 per form) generated with the built-in image-generation tool using each current idle cel as a visual reference. The prompt set requested a transparent 4 × 3 source grid with fixed scale, grounded boots, right-facing poses, the exact existing outfits, and the 0–3 tickle / 4–6 inhale / 7–8 sneeze / 9–11 recovery sequence. Storm retains its green/gold costume and electric sword with frizz and static; Earth has the existing rock helmet and sword with rattling fragments and dust; Magnetic retains the purple outfit with small iron filings. The prompt's follow-up removed only the hovering sword layer for Magnetic so the actual game continues to render, dip, and control the single levitating sword (including an outbound blade). No sword is gripped by Magnetic Reina.

The source art was packed into transparent 6 × 2 atlases at a single idle-calibrated scale per form, baseline 432, cell 448 × 448. Mouth anchors on the two active cels align the existing gameplay puff. The baked effects are subtle; the established runtime particles produce the larger bursts. Storm and Earth show a small static/rock anticipation tell in drawing 6. The existing wrist bracer is retained, and the established status durations remain 30 ticks for Storm and Magnetic, 26 ticks for Earth. Only the file-protocol fallback table needed expansion to register the new sheets.

Validation:
- Sprite checker: Storm, Magnetic, Earth all PASS.
- 13 focused tests across all six forms including actual Yellow Jacket pollen wall exposure for the three new forms.
- Full Node regression suite: 807 passed.
- Native game update/render recording in the Sunny Glade practice area: a scripted Yellow Jacket uses its real pollen wall move; Reina walks into the cloud, activates the normal status, and recovers. Both directions, 1× and 0.5× visual playback.
- Recording is silent and uses scripted input in the actual game, not manual controller input.

Files: `dist/assets/reina/{storm,magnetic,earth}/sneeze.png`, matching manifests, and offline fallback. This completes the sneeze family across all six forms. Next: group 7c (Fire activate / revert, 36 drawings).
