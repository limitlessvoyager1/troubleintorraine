# Brief: bring every existing enemy up to the art pipeline

Every enemy made so far needs new art so that **every move has at least 12 drawings** (6 for short reactions), and every grab or hold has **paired art** with Reina, one sheet per form. Follow `ART-PIPELINE.md` for all sheet rules. `tools/enemy-roster.json` lists all 28 enemies with the art each uses today.

## Progress check

```
python3 tools/audit-enemy-art.py           # every enemy
python3 tools/audit-enemy-art.py troll     # one enemy
```

It runs every sheet check and confirms each grab or hold has paired art. The job is finished when it prints `28 of 28 enemies meet the art pipeline.` If you add an enemy to the game, add it to the roster too.

## Working on one enemy

Do one enemy at a time, start to finish, and commit it on its own.

1. **List its moves from its code**, not only from its current art. Open the module named in the roster and find every state or attack that shows on screen: idle, walking, each attack, any guard, hurt, stagger, knockdown and getting up, defeat, and anything special (burrowing, flying, rearing, transforming). Each one gets its own sheet. Current art names are a starting point; many enemies use one drawing for several states, and each of those states still needs its own sheet.
2. **Write down each attack's timing** (wind-up, active and recovery frames) from the code, and split its 12 drawings across those parts as `ART-PIPELINE.md` section 1 describes.
3. **Find its grabs and holds.** The roster's `paired` list names the known ones: Venom Snake trip, Constrictor wrap, Marsh Colossus pin and death roll, Carnivorous Plant hold, Wolverine latch and Polar Bear maul. If the code shows any other moment where the enemy holds, carries, pins, swallows or rides Reina, add it to the roster and draw it paired too.
4. **Keep its look and size.** Use its current art as the model reference: same design, colours and proportions. Set its cell, baseline and idle height so it appears in game at the same size it does now (its module or `dist/index.html` gives the on-screen size). Draw it about 1.3× that size in the art.
5. **Draw the sheets** into `dist/assets/<id>/`, using the roster `id` as the folder name, and write its `manifest.json`.
6. **Run** `python3 tools/check-sprite-sheet.py dist/assets/<id>/manifest.json` and fix every FAIL. Then run `python3 tools/audit-enemy-art.py <id>` until it passes.
7. **Leave the old art and code in place.** Don't delete legacy files or change game code in the art commit. The new sheets are wired into the game in a separate step, and the legacy art goes only after that.
8. **Commit** with a message like `New art: Troll (12 drawings per move)`, after `node --test tests/*.test.cjs` passes.

## Order

Do the grabs and holds first, because they're the most visible problems: Reina shows an unrelated pose while being held.

1. Polar Bear and Wolverine (already briefed in `art-briefs/frost-critters.md`)
2. Constrictor, Marsh Colossus, Carnivorous Plant, Venom Snake
3. Enemies met most often: Axe Dwarf, Troll, Clockwork Guard, Clockwork Heavy, Spitter Snake, Poisonous Plant, Mountain Ram, Glade Moth, Volt Beetle, Yellow Jacket, Spirits, Stone Archer
4. Flyers: Duskrise Kestrel, Flame Bird, Terror-dactyl and rider
5. Mini-bosses and bosses: Ringo Oni, Statue Guardian, Oreman, Caldera Brute, Opti-Eye, A-Type-900, Ice Golem

## Notes by enemy

- **Statue Guardian:** it fights armed, without its shield and fully unarmed. Each of those three loadouts needs its own sheets for every move it can do in that state.
- **Terror-dactyl and rider:** the dactyl and its rider are drawn together while mounted. The rider also fights alone on foot after being dismounted, with and without the bow, so those are separate sets.
- **Spirits:** five spirits share one behaviour. Each element gets its own sheets, built on the same drawings so they move alike.
- **Flame Bird:** its wing is drawn as a separate layer today. Keep wing and body together in each drawing, and give the flap cycle 12 drawings.
- **Oreman:** its walk already has 8 drawings; bring it to 12 to match.
- **Ice Golem:** the vortex is an effect, so it goes in a `-fx.png` sheet rather than the golem's own sheets.
- **Stone Archer:** it's a statue that fires from a pedestal. It still needs a 12-drawing draw-and-release, hurt and crumble.

## Scope

This brief covers enemies only. Reina currently has 4 drawings per move in each of her six forms. Bringing her to 12 is a separate, much larger job, so it isn't included here.
