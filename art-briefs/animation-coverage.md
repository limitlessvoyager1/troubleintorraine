# Animation coverage fixes — AI instructions

Source: Claude Doc "Animation coverage fixes — AI instructions" (https://claude.ai/artifact/AfP4id2fmpZBi4WDo3dXyW), 25 December 2026, from the animation audit of every enemy and Reina.

## Overview

An audit of every enemy and Reina’s six forms found states the game puts a character in that have no drawing of their own: the code shows another move’s art instead (a held hurt frame, a tint, a stun loop). Every sheet passes the art pipeline; these are missing sheets, not broken ones. This brief lists each gap, the art to add and the code to change.

### How to work

- Follow `CLAUDE.md` and `ART-PIPELINE.md`: 12 or more drawings per move (6 allowed only for short hurts and flinches), one scale, feet on one baseline, a manifest entry per sheet, checked with `python3 tools/check-sprite-sheet.py <manifest>`.
- Match each creature’s existing sheets exactly: same cell, baseline, centre, idle height and line. Add new sheets beside the old ones and new entries to the same manifest; never redraw approved moves unless this brief says so.
- Work one group (or one creature) per session and per branch. Tell GT which one you’re on.
- Edit big files with targeted replacements only, run `node --test tests/*.test.cjs` before every commit, and judge the result in the game itself.

### Reference sets to copy

- **Frozen and thaw:** the Troll (`dist/assets/troll/frozen.png`, `thaw.png`): frozen is a 12-drawing loop encased in ice with tiny shivers and frost crackle; thaw is 12 drawings of the ice cracking and falling away as it shakes free.
- **Knockdown:** the Troll’s `fall` (12: hit, topple, hit the ground), `down` (12 loop: lying, breathing, twitching) and `rise` (12: pushing up back to the guard stance). The shared knockdown clock is `knockdownMotion(t, f)` in `dist/index.html`; enemies with `down > frame` are knocked down.
- **A frozen state needs both:** the frozen loop while `frozenUntil > frame`, and the thaw for its last 12 to 20 frames (as the Troll does).

### Decisions made in this brief (open to change)

The audit left four questions open. This brief settles them as follows; GT can change any of them before work starts.

1. The Battle Elf Warrior can be knocked down, but only when his shield isn’t covering the hit.
2. The Stone Drake gets a short flinch when hit while its armour is open.
3. King Multromnus stays as he is (a set-piece boss), with a hit flash added if he has none.
4. Reina’s 6-drawing get-up is redrawn at 12 in all six forms.

## Group 1: frozen poses

Ice form can freeze these enemies, but they have no frozen art. Draw a `frozen` loop (12) and a `thaw` (12) for each, in the style of the Troll’s, then point the code at them.

| Creature | Today | Code to change | Art to add |
| --- | --- | --- | --- |
| Axe Dwarf | Holds hurt frame 2 (`dist/axe-dwarf-art.js`, the `frozenUntil` line near the top of the drawing function) | Frozen → `frozen` loop; last 18 frames → `thaw` | `frozen`, `thaw`, plus `unarmedFrozen` and `unarmedThaw` for when magnetism has taken his axe |
| Yellow Jacket | Holds hurt frame 3 (`dist/yellow-jacket-art.js`) | Same | `frozen` (wings locked mid-beat, hovering in ice), `thaw` |
| Clockwork Heavy | Holds hurt frame 2 (`dist/clockwork-heavy-art.js`) | Same | `frozen` (frost over the plates, gears stopped), `thaw`; match the Clockwork Guard’s frozen look |
| Venom Hunter | Normal pose tinted blue (`dist/venom-hunter.js`, the `frozenUntil` filter in its paint function) | Draw the frozen sheets instead of the tint; keep a light tint only if it matches the Troll | `frozen`, `thaw`; add both to `HUNTER_KEYS` |
| Cave Spider | No frozen pose (`dist/silk-weaver.js`) | Add a frozen branch to its drawing function | `frozen`, `thaw` |

- Keep each creature’s freeze length and rules as they are; only the drawing changes.
- Frozen enemies don’t flinch on hits; the ice cracks a little instead (an effect, not a new sheet).

## Group 2: knockdowns

These enemies can be knocked down by Reina’s heavy hits, launchers and throws, but have nothing to show for it. Each needs `fall` (12), `down` (12 loop) and `rise` (12), driven by the shared knockdown clock (`knockdownMotion`), like the Troll.

| Creature | Today | Code to change | Art to add |
| --- | --- | --- | --- |
| Venom Hunter | Plays its 6-drawing hurt, then slides along the floor in its idle pose (`dist/venom-hunter.js`, the `e.down` branch in its update and its drawing function) | While `down > frame`: fall → down → rise; stop the idle slide | `fall` (flipped onto its back, legs curling), `down` (legs twitching), `rise` (rolling back onto its legs) |
| Cave Spider | Same (`dist/silk-weaver.js`) | Same | `fall`, `down`, `rise`, as for the Venom Hunter but at its size |
| Frost Wolverine | Staggers, knockdowns and freezes all show its 6-drawing hurt (`dist/frost-critters.js`, the `frozenUntil \|\| stagger \|\| down` line in its drawing) | Split the three: stagger → `stagger`; down → fall/down/rise; frozen → frozen/thaw (it resists ice, so it’s frozen only rarely, but it still needs the pose) | `stagger` (12), `fall`, `down`, `rise`, `frozen`, `thaw` |
| Frost Bear | Knockdowns show its 6-drawing `stagger` (`dist/frost-critters.js`, the bear’s `stagger \|\| down` row; `tests/pose-art-coverage.test.cjs` shows it) | Down → fall/down/rise; stagger keeps its existing 6-drawing `stagger` | `fall` (the huge bear toppling, the ground shaking), `down`, `rise` |

- Knocked-down enemies can’t attack and can be hit by Reina’s ground attacks while down, as the Troll can now.
- No enemy here should attack while rising; the rise ends in its guard or idle stance.
- `tests/pose-art-coverage.test.cjs` lists these states as `pending`. When a sheet lands, move its state from `pending` to `expect` in that test (it fails until you do).

## Group 3: riders and Reina

### Terror-dactyl riders while mounted

- **Today:** when the mounted Terror-dactyl (with the Battle Elf Archer, or any battle elf, on its back) is frozen, knocked down or staggered in the air, it shows its flight flinch (`dist/terror-dactyl.js` and `dist/terror-dactyl-v2.js`, the `down || stagger || frozenUntil` line in the pose function).
- **Fix:** frozen → a mounted `frozen` loop and `thaw` (wings locked, rider frozen in the saddle; it drops slowly to the ground while frozen if the code already does, otherwise it hangs in place); knocked down in the air → a mounted `fall` from the air to the ground (12), then its existing on-ground knockdown art.
- **Art:** `frozen`, `thaw` and `airFall` for the mount with the rider in the saddle. If riders change (any battle elf can ride), draw them with the Battle Elf Archer, as the other mounted sheets are.

### Reina, Earth form: pinned

- **Today:** when Ringo-oni’s sap sticks Reina in place, Earth form shows a held frame of her stagger, because only the other five forms have `pinned` (`dist/index.html`, the `ringoStuck` line in Reina’s pose function).
- **Fix:** draw `pinned` for Earth form (`dist/assets/reina/earth/`), 12 drawings with the struggle loop on drawings 4 to 9, matching the other forms’ `pinned` (feet stuck in sap, pulling to get free). No code change needed: it already uses `pinned` when it exists.

### Reina’s get-up, all six forms

- **Today:** `getup` is 6 drawings in every form, marked short. A get-up isn’t a short reaction, so it should have 12.
- **Fix:** redraw `getup` at 12 drawings in all six forms (normal, fire, ice, storm, magnetic, earth), same timing, so the code needs no change. Check that the manifest’s frame count goes to 12 and that the get-up still lasts as long as before.

## Group 4: design gaps

### Battle Elf Warrior: knockdowns

- **Today:** Reina’s launchers, throws and heavy knockdowns only damage him; `BattleElfWarrior.hurt` in `dist/battle-elf-warrior.js` ignores launch and knockdown.
- **Decision (open to change):** his shield still stops everything from the front, but a heavy hit that gets past it (from behind, during an opening, while his shield arm is tired, or when disarmed and tired) knocks him down for about 60 frames: fall, down, rise, then back to guard.
- **Art:** `fall`, `down`, `rise` (12 each), armed and sword-less (`fallBare`, `downBare`, `riseBare`), matching his other sheets.
- **Tests:** a frontal launcher is still blocked; a launcher from behind knocks him down; he can’t attack while down or rising.

### Stone Drake: flinch when open

- **Today:** when its armour is open (stunned, crashed, reared or on its belly), hits only flash it (`dist/stone-drake.js`).
- **Decision (open to change):** a short `flinch` (6 drawings, marked short) plays when it’s hit during an opening. It’s a reaction only: it doesn’t extend or shorten the opening.
- **Art:** `flinch` (head jerking back, plates rattling), one per pose it can be open in if they differ a lot (standing, belly).

### Gilded Wyvern: wing layers

- **Today:** the six wing-layer sheets (`wingLeft`, `wingRight`, `wingFold` and their hover versions) aren’t named anywhere in `dist/gilded-wyvern.js`.
- **Fix:** find whether they’re used through a name pattern. If they are, nothing to do. If not, either wire them in where the brief says they belong or remove them from the manifest and the folder, and say which you did.

### King Multromnus

- **Decision:** stays as he is. He’s a set-piece built from single images moved in code, with only his defeat as a full sheet. If his parts don’t flash or recoil when hit, add a short white flash and a small recoil on the part that was hit (code only, no new art).

## Order of work

One step per session, each on its own branch, each checked and merged before the next.

1. **Group 1:** frozen and thaw for the Axe Dwarf, Yellow Jacket and Clockwork Heavy.
2. **Group 1:** frozen and thaw for the Venom Hunter and Cave Spider.
3. **Group 2:** knockdowns for the Venom Hunter and Cave Spider.
4. **Group 2:** the Frost Wolverine (stagger, knockdown, frozen) and the Frost Bear (knockdown).
5. **Group 3:** Reina’s Earth `pinned`, then her 12-drawing get-up in all six forms.
6. **Group 3:** the mounted Terror-dactyl’s frozen, thaw and air fall.
7. **Group 4:** the Battle Elf Warrior’s knockdown, the Stone Drake’s flinch, the wyvern wing layers and Multromnus’s hit flash.

## Tests

Add or extend each creature’s test file and run `node --test tests/*.test.cjs` before every commit.

- Each new state picks its new sheet: frozen → `frozen`, the end of a freeze → `thaw`, knocked down → `fall` then `down` then `rise`.
- No pose function returns a name missing from its manifest (check every state the creature can be in).
- Freeze lengths, knockdown lengths and damage are unchanged.
- The Battle Elf Warrior tests from Group 4.

## Checks

- `python3 tools/check-sprite-sheet.py <manifest>` passes for every changed manifest.
- `python3 tools/audit-enemy-art.py` still reports every enemy as meeting the art pipeline.
- In the game, freeze each Group 1 creature with Ice form and watch the freeze and thaw; knock each Group 2 creature down and watch the fall, down and rise; check that nothing slides along the floor in an idle pose.
- Flip between each new sheet and the creature’s idle: same size, same feet line, no jump.
