# Battle Elf Warrior sword-less redraw — AI instructions

Source: Claude Doc "Battle Elf Warrior sword-less redraw — art brief" (https://claude.ai/artifact/SYk4BDMdzLAUEwCa4yCcZd), 25 December 2026. Main brief: `art-briefs/battle-elf-warrior.md`.

## Overview

Reina’s magnetism can rip the Battle Elf Warrior’s sword away for the rest of the fight; after that he fights with his shield alone. His sword-less sheets were made by a script that cut the sword out of the armed drawings (`tools/build-battle-elf-bare.py`). They work, but some frames still show bits of the gold hilt in his fist, his sword hand is posed as if still gripping, and the defeat kneel was patched where the planted sword stood. This brief replaces them with proper drawings.

- **What changes:** the eight `<move>-bare.png` sheets in `dist/assets/battle-elf-warrior/`. Nothing else.
- **What stays:** the file names, the manifest entry names (`guardBare`, `walkBare` and so on), frame counts, grid, cell, baseline, centre and timing. The code picks the sheets by those names, so no code changes are needed.
- **Look:** exactly the warrior in the armed sheets and `art-briefs/battle-elf-warrior/concept.png` (dark-skinned elf, long white hair and braids, gold circlet, green leaf-pattern armour edged in gold, ragged red scarf, green kite shield with the golden branch and red gem), with no sword, scabbard or hilt anywhere.
- **The empty hand:** his sword hand is a clenched fist or an open hand braced for balance, never a grip around nothing. In the Shield Bash it helps push the shield; in the guard it hangs ready at his side or rests behind the shield’s edge.
- **Mood:** he’s lost his weapon but not his nerve: tighter, more braced behind the shield than the armed version, not panicked.
- **Not redrawn:** the struggle while Reina pulls the sword still uses the armed hit sheet (the sword is still in his hand then), and Counter and Sword Swipe have no sword-less version (the Shield Counter uses the bash sheet).

## Sheets to redraw

Each sheet is 12 drawings in a 6 × 2 grid of 512 × 384 cells (3072 × 768 px), drawn facing right. Match the matching armed sheet’s poses and timing drawing for drawing, so the cut between armed and disarmed is seamless; only the sword hand and anything the sword covered change.

| Manifest name | File | Loop | What to draw |
| --- | --- | --- | --- |
| `guardBare` | `guard-bare.png` | Yes | Guard stance behind the shield, breathing; empty hand clenched at his side |
| `walkBare` | `walk-bare.png` | Yes | Advancing behind the shield; free arm swinging slightly for balance |
| `blockBare` | `block-bare.png` | No | Shield takes a hit and he braces, free hand pressed to the shield’s back edge |
| `bashBare` | `bash-bare.png` | No | Shield Bash and Shield Counter: tell drawings 0–4 (shield drawn back, free hand on it), the shove on 5–7 (contact on 6), recovery 8–11 |
| `turnBare` | `turn-bare.png` | No | Turning to face the other way, shield leading |
| `tiredBare` | `tired-bare.png` | No | Shield arm drooping, free hand on his knee or thigh, catching his breath |
| `hitBare` | `hit-bare.png` | No | Flinch from a hit; the first drawings also follow the sword being torn away (empty hand jerked forward, then recoiling) |
| `defeatBare` | `defeat-bare.png` | No | Drops to one knee with nothing to lean on: free hand braced on the ground, shield lowered, then he fades |

## Rules

Follow `CLAUDE.md` and `ART-PIPELINE.md`.

- **Same scale:** standing still he’s the same size as in the armed sheets (manifest `idleHeight` 207 px).
- **Same baseline:** feet on y = 368 in every cell, centred on x = 256. None of these moves is airborne.
- **Same palette and line** as the armed drawings; transparent background.
- **No sword anywhere:** no blade, hilt, crossguard, pommel or scabbard, and no gap or patch where one used to be.

## Steps for the AI

1. Draw the eight sheets above and save them over the existing `<move>-bare.png` files in `dist/assets/battle-elf-warrior/`.
2. Leave `manifest.json` as it is (the `<move>Bare` entries already point at these files with the right frame data).
3. Retire the script: delete `tools/build-battle-elf-bare.py` so it can’t overwrite the new drawings, and remove its “Art” line from the Magnetic disarm section of `art-briefs/battle-elf-warrior.md`, replacing it with a note that the disarmed sheets are hand-drawn.
4. Check the sheets: `python3 tools/check-sprite-sheet.py dist/assets/battle-elf-warrior/manifest.json`.
5. Run `node --test tests/*.test.cjs`; everything must pass.
6. Look at it in the game, in the Battle Elf test arena: pull his sword away in Magnetic form and watch the cut from the armed hit to the disarmed sheets, then his guard, walk, block, Shield Bash, turn, tired and defeat.

## Checks

- Flipping between each armed sheet and its sword-less sheet, only the sword hand changes; the body, shield, head and feet don’t jump.
- No leftover gold or steel pixels where the sword was.
- The defeat kneel looks natural without a sword to lean on.
- The audit still reports every enemy as meeting the art pipeline: `python3 tools/audit-enemy-art.py`.
