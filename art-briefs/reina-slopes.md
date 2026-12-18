# Reina on slopes – instructions for the art AI

Reina's idle, walk and run are drawn on flat ground. On slopes the game already bends her legs so both feet touch the ground. These sheets add drawn slope poses on top of that: leaning into a climb, and bracing as she walks or runs downhill.

These instructions sit on top of `ART-PIPELINE.md` and `art-briefs/reina.md` in the troubleintorraine repository. Follow every rule in both: the same look per form, one scale, the sword grip, and the wrist launcher. Read both, plus `AGENTS.md`, before the first group.

## Where slopes are

Slopes appear in most of Abandoned Mines (Rootway is the steepest at about 30°, then Crystal Veins at about 28°), nearly every Frostspire room (up to about 12°), parts of the Volcano (Ashfall Approach, Obsidian Hollow, Escape Vent) and the Treetops branches (Canopy Approach, Trunk Ascent, Crown Crossing). Open `dist/index.html?level=mines&checkpoint=2` to see Rootway.

## The drawings

Each form gets six 12-drawing loops (72 drawings per form). Facing right, as always; the game mirrors them.

- **Uphill:** the ground rises to the right, the direction she faces.
- **Downhill:** the ground falls away to the right.

| File | Drawings | What they show |
| --- | --- | --- |
| `idle-up.png` | 12, loop | Standing facing uphill. Front (right) foot higher than the back foot, front knee bent, back leg straight. Weight slightly forward, hips level, shoulders upright. Same breathing timing as `idle.png`. |
| `idle-down.png` | 12, loop | Standing facing downhill. Front foot lower, back knee bent, front leg straight. Weight held back over the back foot, shoulders upright. Same breathing timing as `idle.png`. |
| `walk-up.png` | 12, loop | Climbing. Leaning forward from the hips about 10°, shorter steps than `walk.png`, knees lifting higher, pushing off the back toes. The front foot lands flat on the slope. Contacts on 0 and 6, like `walk.png`. |
| `walk-down.png` | 12, loop | Walking down. Torso upright or leaning back slightly, knees soft, shorter steps, landing heel first and braking. The free arm is out a little for balance. Contacts on 0 and 6. |
| `run-up.png` | 12, loop | Running uphill. Strong forward lean of about 20°, driving knees, short strides with no long float. Hair streaming back. Contacts on 0 and 6. Only list drawings in `airborne` if both feet are clearly off the slope. |
| `run-down.png` | 12, loop | Running downhill. Lean back slightly, long reaching strides with the heel landing first, arms out for balance, hair bouncing. Contacts on 0 and 6. Mark the airborne drawings. |

The sword stays in her right hand (floating beside her in Magnetic), and the left-forearm launcher is in every drawing. The last drawing of each loop must lead smoothly into drawing 0.

## The slope in the cell

Draw every sheet on a **20° slope**, the middle of the slopes in the game. The game tilts each pose a little further for steeper ground and eases it back toward flat for gentler ground.

- Same cell as the rest of Reina: 448 × 448, body centre x = 224, standing height 216 px.
- The slope line passes through **(224, 400)** at 20°: 32 px above the usual baseline, so the lower foot still fits in the cell. For uphill sheets it rises to the right: y = 440 at x = 114, y = 400 at x = 224, y = 360 at x = 334. For downhill sheets it falls to the right: y = 360 at x = 114, y = 440 at x = 334.
- Every foot on the ground in every drawing sits on that line: the back foot lower and the front foot higher when climbing, the other way round going down. Soles lie flat along the slope, not on a flat floor. No part of her (sword tip, hair, sash) dips below the line.
- Don't draw the slope line, ground or a shadow. The background stays transparent, as always.
- Her size never changes: in a standing pose, the top of her head is 216 px above the line at her body centre (y = 184).

## Manifest

Add the moves to the form's `dist/assets/reina/<form>/manifest.json` in the format `ART-PIPELINE.md` section 3 gives, marked as loops, plus the slope they're drawn on:

```json
"walk-up":   {"file": "walk-up.png",   "frames": 12, "cols": 6, "loop": true, "slope": 20,  "slopeAnchor": 400},
"walk-down": {"file": "walk-down.png", "frames": 12, "cols": 6, "loop": true, "slope": -20, "slopeAnchor": 400}
```

`slope` is in degrees: positive means the ground rises to the right (uphill), negative means it falls to the right (downhill). `slopeAnchor` is the line's y at the body centre. Run sheets also list their `airborne` drawings.

`tools/check-sprite-sheet.py` checks slope sheets against this line rather than the flat baseline. Every grounded drawing must touch the line within 6 px, with nothing below it.

## Groups

There's one group per form, 72 drawings each. Do a form only after its Stage 1 group in `art-briefs/reina.md` (1a–1f) is committed, so the slope poses match her new idle, walk and run. Do Normal first, and check it in the game before the other forms.

| Group | Form | Commit message |
| --- | --- | --- |
| 8a | Normal | `Reina art 8a: Normal slope idle, walk, run` |
| 8b | Fire | `Reina art 8b: Fire slope idle, walk, run` |
| 8c | Ice | `Reina art 8c: Ice slope idle, walk, run` |
| 8d | Storm | `Reina art 8d: Storm slope idle, walk, run` |
| 8e | Magnetic | `Reina art 8e: Magnetic slope idle, walk, run` |
| 8f | Earth | `Reina art 8f: Earth slope idle, walk, run` |

Total: 6 groups, 432 drawings.

### Finishing a group

1. Make a review sheet: each drawing with the 20° line through (224, 400) drawn over it. Check that both grounded feet sit on the line, and fix any that float or sink. (The checker catches the lowest foot; the review sheet catches the other one.)
2. Run `python3 tools/check-sprite-sheet.py dist/assets/reina/<form>/manifest.json` and fix every FAIL.
3. Run `node --test tests/*.test.cjs`; everything must pass.
4. Commit with the group's message, report what you drew and the checker result, then stop.

Don't touch game code. Wiring the slope sheets in is a separate step: the game will use them on slopes of about 8° or more, adjust them to the actual angle, and keep the leg bending for attacks and other moves.

## Prompt to start each group

Change only the group ID (8a, 8b, … 8f):

```
Read AGENTS.md, ART-PIPELINE.md, art-briefs/reina.md and art-briefs/reina-slopes.md
in the troubleintorraine repo. Do group 8a only. Draw the six slope sheets into
dist/assets/reina/<form>/ on the 20° slope the brief describes, add them to that
form's manifest.json, check every foot against the slope line, run
python3 tools/check-sprite-sheet.py on the manifest and fix every FAIL, run the
tests, then commit with the group's commit message and stop. Report what you drew
and the checker result.
```
