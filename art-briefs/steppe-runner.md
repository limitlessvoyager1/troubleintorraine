# Steppe Runner (raptor drake) — AI instructions

Source: Claude Doc "Steppe Runner (raptor drake) — AI instructions" (https://claude.ai/artifact/NDWpJgMCZK32NTqAgJKztM), 22 December 2026. Concept art: `art-briefs/steppe-runner/concept.png`. Level: `art-briefs/skyscale-steppe.md`.

## Overview

The Steppe Runner is a fast, wingless raptor-drake of the dragon faction. It hunts up close, punishes mistakes, and calls a packmate when a fight turns. It is weak to ice and strong against earth. “Steppe Runner” is its working name from the Skyscale Steppe brief.

- **Look:** the concept art is `art-briefs/steppe-runner/concept.png`. A lean, two-legged raptor with dark teal scales banded in black, a cream underside, a crest of red feather-scales behind swept-back black horns, amber eyes, armoured plates on its shoulders, long hooked foot claws and a long whip-like tail.
- **Size:** about Reina’s height at the hip-crest, nose to tail about two and a half times her height.
- **Role:** a regular enemy, alone or in pairs. Tune its health so a lone one takes about 15 to 20 seconds to defeat in Normal form.
- **Where:** Skyscale Steppe, in Windswept Steppe (area 1) and Ashrise Ridge (area 6), per the level brief. It can appear elsewhere later with the dragon faction.
- **Elements:** ice does ×1.5 damage; earth does ×0.5. Its attacks have no element.

## Movement and spacing

The drake is fast, wants to be close, and is patient once it gets there. Timings are frames at 60 per second; distances are from its centre to Reina’s.

| Distance | What it does |
| --- | --- |
| Over 360 px | Sprints to close the gap at 1.3 times Reina’s run speed, with short bounding strides |
| 140 to 360 px | Its Leaping Maul range: stalks, and leaps when it sees an opening |
| 60 to 140 px | Its Bite Snap and Tail Whip range: stalks and strikes |
| Under 60 px | Too close: hops back 80 px or tail-whips |

- **Weak at a distance:** it has no ranged attack. While sprinting it can’t attack, and an arrow hit makes it stumble for 12 frames, so players who keep it at range are rewarded.
- **Always closing:** whenever Reina is over 360 px away, it sprints toward her; it never stands back.

### Turning and retaliating

- **Instant turn:** if Reina gets behind it (dodging through, jumping over, or being knocked past), it turns to face her within 2 frames.
- **Retaliation:** right after turning, it attacks at once: Tail Whip if she is within 140 px, otherwise Bite Snap, with its warning cut to 8 frames. This happens at most once every 90 frames.

### Stalking and waiting for openings

Once within 360 px it often stalks: it circles at the edge of its range, low and bobbing, tail lashing, and watches.

- **Whiff punish:** if Reina’s attack misses while she is within its reach, it strikes during her recovery with a shortened warning (10 frames).
- **Interrupt:** if Reina starts a slow or charged attack within its reach, it snaps or whips to interrupt her before the attack lands.
- **Patience limit:** it stalks for at most 2.5 seconds, then attacks anyway.
- **Feint (suggestion):** sometimes it fakes the start of a Leaping Maul (a short crouch, 12 frames) and then holds, to draw out a dodge it can punish.
- **Backing off (suggestion):** after Reina lands 3 hits on it within 90 frames, it hops back 120 px out of her combo.

## Attacks

Damage is a share of Reina’s maximum health.

| Attack | Warning | What it does | Damage | Block (L1) | Parry |
| --- | --- | --- | --- | --- | --- |
| Bite Snap | Head draws back, jaws open, 14 frames | A quick bite up to 140 px | 6% | Half damage | Staggers it for 40 frames |
| Double Bite | No new warning | A second snap 10 frames after the first: 40% of the time, or 70% if the first landed | 6% | Half damage | Staggers it for 40 frames |
| Leaping Maul | Crouches, tail stiffens, hisses, 18 frames | Leaps from 140 to 360 px onto where Reina stood when the crouch ended. A hit knocks her flat and starts the maul (see Mauled) | 4% on landing, then the maul | Can’t block | No |
| Tail Whip | Quick half-turn, 10 frames | A fast sweep up to 160 px, in front and behind | 7% and a knockdown | Half damage, no knockdown | No; jump over it |
| Call for Backup | Looks up, throat swells, crest flares, 50 frames | A screeching call that brings a second drake in from behind Reina | — | — | — |

### Baiting the Leaping Maul

- **It commits:** the landing spot is fixed when the crouch ends, so dodging or stepping away at that moment makes it land on empty ground.
- **Punishment:** a missed maul leaves it skidding and off balance for 45 frames, the best opening in the fight.
- **Players can draw it out** by standing at mid-range (140 to 360 px) and dodging as it crouches.

### Call for Backup

- **When:** only if the drake or Reina is at 25% health or less. When it is free to act, it calls on a 20% chance if one of them is that low, and 45% if both are.
- **Interrupting:** any hit during the 50-frame call cancels it and staggers the drake for 30 frames.
- **The backup:** one more Steppe Runner sprints in from the screen edge behind Reina, at full health.
- **Limits:** each drake calls at most once, a backup never calls, and there are never more than two drakes in one fight from calls.

### Hiss (suggestion)

- **A short threat display** (20 frames, crest raised, jaws wide) after it lands a hit or Reina misses a lot. It does nothing, but shows its confidence and gives a brief window to attack.

## Mauled and Bleeding

### Mauled

- **The pin:** the drake lands on Reina and knocks her flat on her back, pinning her with its foot claws.
- **The maul:** it bites down three times, once every 30 frames, for 4% each. The hold lasts up to 100 frames.
- **Breaking free:** each press of attack or jump takes 8 frames off the hold. Breaking free throws the drake off; it lands stumbling for 20 frames.
- **Afterwards:** Reina gets up with 30 frames in which she can’t be mauled again.
- **Art:** this is paired art (drake and Reina drawn together), for all six of her forms, following `ART-PIPELINE.md`.

### Bleeding (high rate)

The maul uses the existing Bleeding status (`startReinaBleed` in `dist/marsh-bleeding.js`), more often than other enemies.

| How the maul ends | Chance of Bleeding |
| --- | --- |
| All three bites land | 75% |
| She breaks free after one or two bites | 40% |
| She breaks free before the first bite | None |

- **Faster drain:** the drake’s Bleeding drains twice the normal rate. Add a rate option to `startReinaBleed` if it doesn’t have one.
- **Cures as usual:** the existing cures still work, including Fire form cauterising the wound.

## Pack coordination

When two drakes fight Reina together (a called backup or a placed pair), they hunt as a team: one in front, one flanking behind, taking turns so she is pressed from both sides but never hit by both at once.

- **Roles:** the drake closer to Reina’s front is the lead; the other is the flanker and moves to her other side, 140 to 300 px behind her.
- **Taking turns:** only one drake may start an attack at a time. When one finishes, the other may attack 20 frames later, so the pressure switches sides.
- **Team plays:**
  - **Pincer:** the lead bites from the front, and as Reina recovers the flanker starts a Leaping Maul from behind.
  - **Bait and strike:** the lead feints a maul to draw a dodge; the flanker strikes where she dodges to.
  - **Drive:** the flanker tail-whips her toward the lead.
- **Fairness:**
  - While Reina is mauled, knocked down or getting up, the other drake waits and doesn’t attack.
  - The two never start a Leaping Maul within 60 frames of each other.
  - Before the flanker attacks from behind, it gives a short screech, and an arrow at the screen edge shows it if it is off screen.
- **Losing the partner:** if one drake falls, the other hisses and fights alone, as described above.

## AI decision logic

The drake checks three reactions every frame, and makes a normal choice whenever it is free (not attacking, staggered or mauling) and at least 40 frames have passed since its last attack.

### Reactions (checked every frame)

1. **Reina gets behind it:** turn within 2 frames and retaliate (Tail Whip within 140 px, otherwise Bite Snap), at most once every 90 frames.
2. **Reina’s attack misses within its reach:** punish during her recovery: Bite Snap within 140 px, Leaping Maul from 140 to 360 px.
3. **Reina starts a slow or charged attack within its reach:** interrupt with Bite Snap or Tail Whip.

### Normal choices (first that applies)

1. **Call for Backup** if its conditions and chance are met (see Attacks).
2. **In a pack without the turn to attack:** stalk.
3. **Over 360 px away:** sprint to close.
4. **140 to 360 px:** stalk; every 30 frames, if Reina is open (idle, facing away, landing from a jump, or using an item), Leaping Maul on a 40% chance, or a feint on 15%.
5. **60 to 140 px:** Bite Snap 50%, Tail Whip 25%, keep stalking 25%.
6. **Under 60 px:** Tail Whip 50%, hop back 50%.
7. **Stalked for 2.5 seconds:** attack by distance, as above, without the chance rolls.

- **Variety:** never the same attack three times in a row.

## Form matchups

| Form | Damage to it | Notes |
| --- | --- | --- |
| Ice | ×1.5 | Its weakness. Suggestion: an ice hit slows it by 30% for 90 frames, blunting its speed advantage |
| Earth | ×0.5 | Its strength: scales shrug off stone |
| Fire | ×1.0 | Cauterises the maul’s Bleeding |
| Storm | ×1.0 | Fast enough to punish a missed maul; Gale Turn pushes it back to range |
| Magnetic | ×1.0 | The floating sword hits it while it stalks at range |
| Normal | ×1.0 | Arrows make it stumble while it sprints |

## Balance targets

- **One drake:** about 15 to 20 seconds in Normal form for a skilled player.
- **A pair:** about 35 to 45 seconds, and noticeably harder.
- **The maul** is its big threat (about 16% plus Bleeding); every maul can be avoided by dodging as it crouches.

## Art needed

All art follows `ART-PIPELINE.md`: 12 or more drawings per move, one scale, its feet on one baseline, and a `manifest.json` in `dist/assets/steppe-runner/`. Check with `python3 tools/check-sprite-sheet.py dist/assets/steppe-runner/manifest.json`. Add it to `tools/enemy-roster.json` (Skyscale Steppe, dragon faction).

| Move | Drawings | Notes |
| --- | --- | --- |
| Idle | 12, looping | Weight shifting, head twitching, tail swaying |
| Stalk | 12, looping | Low and bobbing, crest half-raised |
| Sprint | 12, looping | Long bounding strides, tail straight out |
| Turn | 12 | A snap half-turn, also used before retaliating |
| Bite Snap | 12 | Plus a 12-drawing second snap for Double Bite |
| Leaping Maul | 12 + 12 + 12 | Crouch, leap, landing; plus a 12-drawing skid for a miss |
| Mauling | 12 + 12, paired | Pinning and biting Reina, and being thrown off; for each of her six forms |
| Tail Whip | 12 | Fast spin, tail sweeping front to back |
| Call for Backup | 14 | Looks up, throat swelling, crest flared, screeching |
| Hiss | 12 | Crest raised, jaws wide |
| Hop back | 12 |  |
| Hit, stagger, stumble | 12 each |  |
| Defeat | 14 | Collapses onto its side |

## Steps for the AI

Build in this order, one step per session. Run `node --test tests/*.test.cjs` before every commit, and check each step in the game.

1. **Art:** everything in Art needed, with the manifest and roster entry.
2. **The drake alone:** create `dist/steppe-runner.js` with a frozen `STEPPE_RUNNER` table holding every number in this brief, movement and spacing, instant turning, the attacks, and the reactions.
3. **Mauled and Bleeding:** the pin, mashing, the paired art, and the high-rate Bleeding.
4. **Call for Backup and the pack:** the call and its interrupt, the backup’s entrance, turn-taking and team plays.
5. **Placement:** put it in Skyscale Steppe’s Windswept Steppe and Ashrise Ridge spawn points, then tune against the balance targets.

## Tests

Add `tests/steppe-runner.test.cjs` covering:

- [ ] Ice does ×1.5 and earth ×0.5.
- [ ] Over 360 px it sprints toward Reina; an arrow makes it stumble for 12 frames.
- [ ] Getting behind it makes it turn within 2 frames and retaliate, at most once every 90 frames.
- [ ] A missed attack within its reach is punished, and a charged attack within its reach is interrupted.
- [ ] Double Bite follows 40% of the time, or 70% after a hit.
- [ ] Leaping Maul lands where Reina stood when the crouch ended; dodging then makes it miss and skid for 45 frames.
- [ ] The maul bites three times for 4% each over at most 100 frames; mashing shortens it; Bleeding chances are 75%, 40% and none, at double the normal drain.
- [ ] Tail Whip knocks Reina down; blocking stops the knockdown.
- [ ] Call for Backup only happens at 25% health or less (20% or 45% chance), a hit cancels it, each drake calls once, and a backup never calls.
- [ ] In a pair, only one drake attacks at a time, neither attacks while Reina is down, and they never leap within 60 frames of each other.

## Suggestions to keep or drop

- The maul feint, backing off after 3 hits, the Hiss, and ice slowing it.
