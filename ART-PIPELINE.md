# Art and animation pipeline

These rules apply to every character, monster, boss and creature added to Trouble in Torraine, and to new art for existing ones. Any AI or person making sprite art or wiring it into the game follows them. A brief for one creature (in `art-briefs/`) can add to these rules but not loosen them.

## 1. Frame counts

Every animated move gets **at least 12 drawings** (`tools/check-sprite-sheet.py` enforces it; mark short reactions `"short": true`). Loops (idle, walk, run, held struggle) get 12. Short reactions (hurt, flinch) get at least 6. Defeat gets 12.

Split an attack's 12 drawings by the move's timing, so the slowest part of the move gets the most drawings:

| Part of the move | Drawings | What they show |
| --- | --- | --- |
| Wind-up (tell) | 4–5 | Weight shifting back, then the clear anticipation pose the player reads as "it's coming" |
| Strike (active) | 3–4 | The fastest part: smears, the paw or weapon at full extension, the impact pose |
| Recovery | 3–4 | Follow-through, then settling back toward the idle pose |

The last recovery drawing must be close to idle drawing 0, so the move blends back into idle without a pop. Loops must be seamless: drawing 11 leads into drawing 0.

## 2. Sheet format

- **One PNG per move**, in a folder per creature: `dist/assets/<creature>/<move>.png`, for example `dist/assets/frost-bear/swipe.png`.
- **RGBA with a fully transparent background.** No backdrop, no ground, no shadow (the game draws the shadow).
- **A strict grid of identical cells**, read left to right then top to bottom, 6 columns per row. A 12-drawing move is 6 columns × 2 rows. No sheet may be wider or taller than 4096 px.
- **Facing right** in every drawing. The game mirrors it.
- **One scale for the whole creature.** A drawing of the creature standing still is the same size in every frame of every move. Never shrink a tall pose (rearing, leaping) to fit the cell; make the cell big enough instead. Never stretch a small pose to fill the cell.
- **Feet on one baseline.** Every grounded drawing has its lowest paw or foot on the same y in its cell, the creature's `baseline`. Only airborne drawings (leaps, being thrown) leave it, and they are listed as airborne in the manifest.
- **Body centred on one x.** The body's centre sits on the same x in every cell, `centerX`, except moves that travel inside the drawing (lunges), which are marked `shifts` in the manifest.
- **Stay inside the cell** with at least 4 px clear on every side. Nothing (fur, claws, ice spray, smears) crosses into a neighbouring cell. If an effect needs more room, make the cell bigger.
- **Keep effects light.** Swipe arcs and impact bursts may be drawn in, but large particle effects (snow bursts, shockwaves) go in a separate `<move>-fx.png` on the same grid, so they can be timed and faded by the game.
- **Resolution:** draw the idle pose about 1.3× the size it appears in game, so it stays sharp. The game's on-screen sizes are in the creature's constants (for example `drawHeight`), and Reina stands 166 px tall.

## 3. Manifest

Each creature folder has a `manifest.json` describing its sheets. The game reads frames from it, so no frame positions are ever measured by hand.

```json
{
  "creature": "frost-bear",
  "cell": [384, 384],
  "baseline": 368,
  "centerX": 192,
  "idleHeight": 200,
  "moves": {
    "idle":  {"file": "idle.png",  "frames": 12, "cols": 6, "loop": true},
    "swipe": {"file": "swipe.png", "frames": 12, "cols": 6, "tell": [0, 4], "active": [5, 7], "recover": [8, 11], "hit": 6},
    "slam":  {"file": "slam.png",  "frames": 12, "cols": 6, "airborne": []},
    "lunge": {"file": "lunge.png", "frames": 12, "cols": 6, "shifts": true}
  }
}
```

`tell`, `active` and `recover` are inclusive drawing ranges. `hit` is the drawing on which the attack connects. When paired drawings require a larger grid, a move can override `cell`, `baseline` and `centerX` while keeping the creature’s global `idleHeight` and scale.

## 4. Grabs, holds and throws: paired art

When a creature grabs, holds, bites, throws or rides Reina, **draw both of them together in the same frames** (paired art). Never leave Reina in an unrelated pose, such as a crouch or knockdown, while the creature "holds" her.

- Paired sheets go in the creature's folder as `<move>-<form>.png` (in the manifest, `"file": "<move>-{form}.png"`), one per Reina form: `normal`, `fire`, `ice`, `storm`, `magnetic`, `earth`. Each must match that form's outfit, colours and hair from Reina's current in-game sprites.
- The paired cell is big enough for both, and the creature stays at the same scale, baseline and centre as in its own sheets, so the cut from its normal sheet to the paired sheet is invisible.
- While the paired animation plays, the game hides Reina's normal sprite and draws the paired frame instead. The manifest entry marks it `"paired": true` and gives `reinaX`, Reina's centre x in the cell, so the game can place her hurtbox and her position when she is released.
- A hold that lasts until the player mashes free needs a **looping struggle section** (Reina kicking, pushing, wincing) and a separate **break-free** sequence, as well as the creature's attack beats (bites, squeezes).
- Keep it game-appropriate: impact, strain and struggle, but no blood, gore or wounds.

## 5. Wiring art into the game

1. Put the sheets and `manifest.json` in `dist/assets/<creature>/`, then run `python3 tools/check-sprite-sheet.py dist/assets/<creature>/manifest.json`. Fix every FAIL before going on. Add the creature to `tools/enemy-roster.json` (enemies only) and check it with `python3 tools/audit-enemy-art.py <id>`.
2. Load the manifest in the creature's module and pick frames by move and phase from the manifest's `tell`, `active` and `recover` ranges. Spread each phase's drawings across that phase's game frames; don't hold one drawing for a whole phase.
3. Draw each frame anchored at its `baseline` and `centerX`, at one scale for the whole creature, so the creature's paws stay on the trail and its size never changes between frames.
4. Keep the game's existing smoothing: a short cross-fade between drawings, and small squash, stretch and lean on top, pivoting at the feet.
5. Hit checks use contact distance (the creature's reach), never the distance a move starts from.
6. Add or update tests, run `node --test tests/*.test.cjs`, and check everything passes.

## 6. Checking the result

Judge animation only from the game itself: open `dist/index.html?level=<level>&checkpoint=<n>`, then record or screenshot it. A separate preview tool or scripted mock-up doesn't show what players see and can hide real problems. Check:

- paws or feet touch the ground in every grounded frame
- the creature is the same size in every move
- each attack visibly winds up, strikes and recovers
- hits only land when the creature actually reaches Reina
- grabs show both characters together, and Reina is released where the art leaves her

## 7. File safety

Edit large files (`dist/index.html` is about 1.1 MB) with targeted changes, never by rewriting them from tool output, which is often cut off. Before committing, run the tests; `tests/file-integrity.test.cjs` fails if a file was truncated. See the README for the optional pre-commit hook.
