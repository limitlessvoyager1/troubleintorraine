# Reina status effects — AI instructions

Source: GT's status-effect rules, 25 December 2026. Code: `dist/reina-status.js`, `dist/marsh-bleeding.js` (bleeding) and `dist/flame-bird.js` (burning). Tests: `tests/reina-status.test.cjs`.

## The rules (already in the code)

| Status | Caused by | Effect | Ends |
|---|---|---|---|
| Poison | Frantic Frog's toxic puddles and mist (20% a hit), Hollow Scorpion, Lionfish spines, jungle spore bile, Poisonous Plant, Sulfur Flats vents | 1% of max health a second; Reina's attacks do half damage; never stacks (a new dose refreshes it) | Wears off after 6 s; switching to Fire form burns it off; healing, herbs and antidote herbs cure it. Fire form can't be poisoned |
| Venom | Venom Snake and Spitter, Venom Hunter, Detesta | 1% every half second (twice poison's rate); Reina's attacks do half damage and she takes double damage; never stacks. Detesta's venom also forces her back to Normal form (she can change form again) | Never wears off. Only a herb, a rest spot or an antidote herb cures it. Every form can be envenomed |
| Bleeding | Any slashing, biting, clawing, cutting, stabbing or thrusting hit, by chance (below) | 1% a tick, 2% a tick while she attacks; healing is halved | Wears off; switching to Fire (cauterizes) or Ice form seals it; bandage moss |
| Burning | Any enemy fire attack when she isn't in Fire or Ice form, by chance (below) | 1% every half second; now and then she pats the flames out, which cancels her move | Wears off after 3 s; rolling, water or switching to Fire or Ice form puts it out |
| Burning (enemies) | Reina's fire attacks on enemies that don't resist fire (10% a hit) | 1% of the enemy's health every half second for 3 s, and it can throw them off their move (never through an armoured attack, and not bosses) | Wears off |

- **Chance by attacker:** normal enemies 10%, elites and mini-bosses 35% (Earth Golem, Marsh Colossus, Emreldon, Gilded Wyvern, Stone Drake, Morwen, Oreman, Ice Golem, Riptide Shark, the Necromancer's constructs), bosses 50% (Chromashade, King Multromnus, Dark Reina, Jack Taylor, Frantic Frog, Altairis, Detesta, the Eliminator, the Necromancer). Abyssal Crowns are normal.
- **No re-infliction:** once a status ends, the enemy that caused it can't cause that status again for 15 seconds.
- **Floor:** no status takes Reina below 10% of her health.
- **Antidote herbs:** the mines grow them where venom is (Silkfall Galleries, the Bone Pits and Detesta's Silk Cathedral), just behind each entrance and at the far end of the cathedral. They regrow 15 seconds after they're picked.
- **Adding an enemy:** give its slashes, bites and stabs names the bleeding check recognises (`REINA_STATUS.cutting`), its fire attacks the `fire` element, and add its marker to `bossMarks` or `eliteMarks` in `dist/reina-status.js` if it's a boss, elite or mini-boss.

## Art needed

### Reina patting out flames (five forms)

When she's burning, Reina sometimes stops and pats the flames off her body. Fire and Ice form can't burn, so they never do this.

- **Forms:** normal, storm, magnetic and earth (not fire or ice).
- **Move:** `pat`, 12 drawings, in each form's `dist/assets/reina/<form>/manifest.json`, same cell, scale and foot line as her other moves. It plays over 36 frames.
- **Pose:** a startled flinch, then quick slaps at her arm, shoulder and thigh, a shake of the hand, and back to her stance on drawing 12. Flames on her body are drawn by the game, so don't paint fire into the sheet.
- **Until it's drawn**, the game holds a frame of her stagger instead (`dist/index.html`, the `burnPat` line in Reina's pose function picks `pat` as soon as it exists).

## Steps for the AI

1. Draw `pat` for the four forms and add it to each manifest. Check each with `python3 tools/check-sprite-sheet.py <manifest>`.
2. Check it in the game: set Reina alight with a Flame Bird or the Jack Taylor drone in Normal, Storm, Magnetic or Earth form, attack, and watch her pat the flames out.
3. Run `node --test tests/*.test.cjs` before committing.
