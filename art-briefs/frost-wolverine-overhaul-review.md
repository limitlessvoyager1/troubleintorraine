# Frostspire Wolverine — animation integration review

Built from the existing 2026 Wolverine artwork in `dist/assets/frost-wolverine/`; no new PNGs were painted. The single manifest now describes all 17 sheets, including the six paired Reina forms. The old atlas fallback remains. The bear's animation and behavior are unchanged.

## Game changes
- Distance-driven 12-drawing stride, simulation-driven idle, bounded 14-tick backward hop, single hurt playback and full 44-tick defeat before fading.
- Frame ranges follow tell, active and recovery independently. Erupt has its full 16-tick visible tell; hamstring and rising claw strike on drawing 6; rake hits on 5, 7, 9 seven simulation ticks apart. Lunge and spring select drawing 6 upon confirmed contact. Airborne spring and rising claws register to their actual simulated altitude, rather than doubling the art's rise.
- Locked attack facing and slope-aware contact. Spring claws may hit Reina's upper body while descending. Horizontal reach is unchanged.
- Leg latch only captures on valid contact, then locks both actors into a paired sheet. The four physical bites are 20 ticks apart; attack/other button presses break free (10 presses, or 6 in Fire). Both release drawings play before normal control resumes. Blocking, dodging, distance, and interruption prevent or break the capture. Physical bite damage allows the Ice paired sheet to be used without removing Ice's protection against icy claw attacks.

## QA
- `python3 tools/check-sprite-sheet.py dist/assets/frost-wolverine/manifest.json`: PASS
- `python3 tools/audit-enemy-art.py frost-wolverine`: PASS (1/1)
- `node --test tests/*.test.cjs`: 933 passing
- `node --expose-gc tools/record-frost-wolverine.cjs <output.mp4>`: real game renderer, Cascade Path; walking, seven attack/miss sequences, hurt/defeat facing right and left, capture/escape/release in all six forms. The script checks all paired selections and both release drawings. The review clip is a silent 30 fps capture of the 60 Hz simulation.
