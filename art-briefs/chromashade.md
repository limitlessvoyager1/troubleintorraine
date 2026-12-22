# Chromashade — Stormwild Jungle boss: AI and balance

Source: Claude Doc "Chromashade — Stormwild Jungle boss: AI and balance" (https://claude.ai/artifact/QcXQLvU2PxgkyoANhXJVDa), 22 December 2026. Portraits: `art-briefs/chromashade/`. Arena: Twinveil Hollow in `dist/stormwild-jungle.js`.

## Overview

Chromashade is the Stormwild Jungle’s boss: an armoured chameleon whose mood changes how he fights, who hides in the foliage, and who copies Reina’s moves and turns them on her. He is a late-game boss: challenging, but always beatable by reading him.

- **Where:** Twinveil Hollow, the jungle’s last area, after the Storm Crown. Two giant trees (x 266 and 854) each have three climbable branches that alternate sides, two bands of bushes sit along the ground (x 125–383 and 737–995), waterfalls rush behind, and a downpour brings lightning every 8 to 12 seconds. The area is `Twinveil Hollow` in `dist/stormwild-jungle.js`, with its trees in `CHROMASHADE_TREES`.
- **Look:** a long, low chameleon with a crested head, a spiral tail, leather straps and bracers, and a ragged purple scarf. The six mood portraits (normal, happy, sad, angry, fearful, psychotic) and five element portraits (fire, ice, storm, earth, magnetic) are in `art-briefs/chromashade/`.
- **Colour is his mood:** his skin and stripes take the colours of the matching portrait, so players can read his mood at a glance. A copied element changes his look to that element’s portrait.

### The three ideas that make the fight

1. **Moods:** each mood changes how often he attacks, how hard he hits and how much damage he takes.
2. **Invisibility:** he vanishes into the foliage. If Reina doesn’t find and hit him in time, he ambushes her.
3. **Mimic:** he copies a move, item or elemental form he sees her use, and stores it to use later. He also heals when he sees her heal.

## Moods

Chromashade starts the fight Normal. His mood sets how often he attacks, how hard he hits and how much damage he takes. Timings are frames at 60 per second.

| Mood | Colours | Time between attacks | Damage dealt | Damage taken | Behaviour |
| --- | --- | --- | --- | --- | --- |
| Normal | Green and teal, purple stripes | 100 frames | ×1.0 | ×1.0 | Balanced |
| Happy | Yellow, green stripes | 100 frames | ×1.0 | ×1.0 | Taunts; uses a copied move 50% more often |
| Sad | Blue | Doesn’t attack | — | ×1.5 | Slumps and sulks; see Sad’s gamble |
| Fearful | Pale mint and white | 150 frames | ×0.6 | ×0.5 | Backs away, dodges, and goes invisible twice as often |
| Angry | Red and orange | 70 frames | ×1.3 | ×0.75 | His attacks can’t be interrupted |
| Psychotic | Magenta and purple | 45 frames | ×1.3 | ×1.0 | Frantic; attacks can be interrupted; shorter ambush timer |

**Mood sets his stats.** Time between attacks, damage dealt and damage taken always come from his mood. A copied element changes what his attacks do and his elemental matchups, never these numbers.

### How moods change

- **Over time:** without a trigger, his mood changes every 15 to 20 seconds, to a random mood other than the current one.
- **Below half health:** Psychotic is twice as likely when his mood changes.
- **Short tempers:** Angry and Psychotic last at most 10 seconds, then he turns Sad or Normal, which gives Reina a breather.
- **The change itself:** a 30-frame colour ripple from head to tail, a short voice line and a sound for each mood. He can’t attack during the ripple.

### Sad’s gamble

Sad is Reina’s best chance to deal damage, but it carries a risk.

- **Hitting him while Sad:** he takes 1.5 times the damage, but the first hit turns him Angry (60%) or Psychotic (40%) right away.
- **Leaving him alone while Sad:** after 4 seconds without being hit he turns Happy (60%) or Fearful (40%).
- **The choice:** a big hit now and a dangerous mood after, or patience and an easier mood. A strong opening move (a charged attack or a finisher) is the best way to spend his Sad mood.

## Attacks

Damage is a share of Reina’s maximum health before his mood multiplier.

| Attack | Warning | Damage | Range | Block (L1) | Parry |
| --- | --- | --- | --- | --- | --- |
| Claw Swipe | Rears back, claws glint, 20 frames | 8% | Close, up to 120 px | Half damage | Staggers him for 40 frames |
| Tongue Lash | Throat puffs, eyes lock on, 24 frames | 5%, then pulls Reina into claw range | Up to 360 px, any angle (also down from a branch) | Half damage, no pull | Snaps the tongue back and stuns him for 60 frames |
| Drop Pounce | From a branch: crouches and wiggles, 28 frames; a shadow marks where he will land | 10% and a knockdown | Straight down or diagonally, from a branch above Reina | Half damage, no knockdown | Throws him off and stuns him for 60 frames on landing |
| Copied move | That move’s own warning, tinted his mood colour | 80% of Reina’s damage for that move | As Reina’s | As Reina’s move normally allows | As Reina’s move normally allows |
| Ambush Strike | See Invisibility | 22% | Tracks her anywhere | Can’t block | Can’t parry |

- **Claw Swipe in a bad mood:** Angry and Psychotic Chromashade follows a Claw Swipe with a second one 12 frames later.
- **Tongue Lash follow-up:** when it pulls Reina in, he follows with a Claw Swipe if he isn’t Fearful.
- **Interrupting:** hitting him during a warning cancels his attack, except while Angry.

## Invisibility and Ambush Strike

Chromashade hides among the bushes and branches. Reina has a few seconds to find him and hit him; if she doesn’t, he ambushes her.

- **Going invisible:** he fades over 20 frames and slips into a bush, a trunk’s base or the leaves at a branch. He goes invisible about every 20 seconds, twice as often while Fearful, and never while Sad or Angry.
- **Hiding spots:** the two ground bushes, the base of each tree, and the leafy spot near the trunk on each of the six branches (the `hides` list of `CHROMASHADE_TREES`).
- **Moving while hidden:** he creeps between hiding spots on the ground and up and down the trunks. Every spot he passes rustles and sheds leaves; on a trunk, bark flakes fall.
- **Lightning:** each lightning flash shows his outline for 30 frames.
- **Storm form:** Reina’s lightning attacks show him for 120 frames.
- **Finding him:** any hit on him while he is hidden knocks him out of hiding, staggered for 60 frames, and cancels the ambush. Arrows count. If he was on a branch, he falls to the ground.
- **While hidden:** he can’t copy moves (see Mimic).

### Ambush Strike

- **The timer:** 360 frames after he vanishes (240 while Psychotic).
- **Warning:** the rustling grows louder over the last 2 seconds, and a red eye glints 60 frames before he strikes.
- **The strike:** he leaps out of his hiding spot with a double slash that tracks Reina and always connects. It can’t be dodged, blocked or parried.
- **Damage:** 22% of Reina’s maximum health, not changed by his mood. It is the fight’s only guaranteed hit, and finding him always prevents it.
- **Afterwards:** he lands visible, keeps his current mood, and can’t go invisible again for 600 frames.

* **From a branch:** a hidden Chromashade on a branch ambushes by leaping down at Reina, with the same double slash.

## Climbing

Chromashade climbs the two trees and fights from the branches, both visible and invisible.

- **Climbing:** he climbs a trunk at 3 px per frame and runs along a branch at his crawl speed. He can drop from any branch to the ground, or leap from a branch tip across to the other tree’s matching branch only when the gap is under 300 px.
- **Why he climbs:** to get above Reina for a Drop Pounce, to Tongue Lash down at her, to escape while Fearful, or to reach a branch hiding spot.
- **Staying up:** visible, he stays on the branches at most 8 seconds, then pounces, drops or goes invisible. Invisible, the normal ambush timer applies.
- **Reaching him:** jumping attacks, arrows, Storm form’s lightning, and climbing the branches herself. Any hit that staggers or stuns him on a branch knocks him to the ground, where he is knocked down for 60 frames.
- **Moods:** Fearful climbs most (half his free time up the trees). Happy and Psychotic climb sometimes. Angry stays on the ground and charges. Sad sulks at the base of a tree.
- **Never above Reina’s head while she’s down:** he doesn’t Drop Pounce while she is knocked down or getting up.

## Mimic

Mimic is always on during the fight. Chromashade copies one move, item or elemental form that he sees Reina use, stores it, and uses it against her when he chooses.

### When he can copy

- **He has to see it:** Reina within 500 px, and him facing her or within 200 px of her.
- **He can’t copy while:** invisible, stunned, knocked down, or in a mood-change ripple.
- **One at a time:** while a copied move is stored and unused, he can’t copy another.
- **After using one:** he waits 120 frames before he can copy again.

| Copied | Not copied |
| --- | --- |
| Special moves and finishers | Basic combo hits |
| R2 abilities | Jumps, dodges, blocks and parries |
| Charged arrow pairs | Single tapped arrows |
| Items (the list grows as items are added) | Fusion attacks |
| Elemental forms | Normal form |

### Using a copied move

- **Damage:** 80% of what the move does for Reina, before his mood multiplier.
- **When:** the AI uses it when it suits the move, for example a ranged move at range or a close move up close. Happy Chromashade uses it 50% more often.
- **Time limit:** if it is still stored after 20 seconds, he uses it at the next chance.
- **The copy cue:** when he copies, a chime plays and the spiral of his tail lights up in the move’s colour, with the move’s icon at its centre. The glow stays until he uses it, so players always know what he is holding.

### Copying an elemental form

If he sees Reina in an elemental form, he can take that element for 12 seconds. He takes on that element’s portrait look, his attacks gain its properties, and he takes on its elemental matchups. The element fills his copy slot until it ends. **His mood still sets his stats:** the element never changes his attack speed, damage or defence.

| Element | His attacks gain | Weak to (×1.25 damage) |
| --- | --- | --- |
| Fire | Hits leave a 3-second burn of 2% per second | Ice |
| Ice | Hits slow Reina by 40% for 90 frames; Claw Swipe freezes her for 45 frames on a 20% chance | Fire |
| Storm | Each hit sends a small shock 120 px onward to anything else nearby | Earth |
| Earth | Claw Swipe and Drop Pounce knock Reina down; he can’t go invisible (too heavy) | Storm |
| Magnetic | Tongue Lash reaches 50% farther; hits drag Reina 60 px toward him; hits can Disarm her (see Disarmed) | None |

- **His own element:** he takes half damage from attacks of the element he has copied.
- **Reina’s answer:** switching to the opposed element punishes him for as long as the copy lasts.

### Disarmed (magnetic hits)

While Chromashade has the magnetic element, his hits can magnetise Reina’s sword into its scabbard, so she can’t attack for a while.

- **When:** a Claw Swipe, Tongue Lash, Drop Pounce or copied move from magnetic Chromashade that hits her. Not if she is in Magnetic form herself.
- **Chance:** 50% per hit.
- **Length:** 180 frames. It can’t be applied again until 300 frames after it ends.
- **While Disarmed:** she can only move and evade: walk, jump, dodge and climb. Every attack is disabled, including arrows, specials, R2 abilities and fusions. Blocking is disabled too.
- **Ending it early:** switching to Magnetic form frees her sword at once.
- **The cue:** the sword snaps into its scabbard with a violet spark and stays wrapped in crackling violet lines. A crossed-sword icon sits beside the health bar.

### Healing Mimic

- **When:** he sees Reina heal, by the same seeing rules as copying.
- **How much:** the same share of his own maximum health that she healed of hers.
- **Limits:** at most once every 20 seconds and 3 times per fight. It doesn’t use his copy slot.
- **The cue:** a green shimmer runs down his body and he licks his lips.
- **Reina’s answer:** heal while he is invisible, stunned or knocked down, or out of his sight.

## AI decision logic

Whenever he is free (not attacking, stunned, knocked down or rippling), and his mood’s time between attacks has passed, he takes the first of these that applies.

1. **Mood change due:** play the ripple and change mood.
2. **Sad:** sulk at the base of the nearer tree, drifting slowly away from Reina. Nothing else.
3. **Hidden and the ambush timer has run out:** Ambush Strike (leaping down if he is on a branch).
4. **Hidden:** creep toward a hiding spot near Reina, on the ground or up a tree.
5. **A copied element is stored:** take it on, unless Reina is in the form that beats it; in that case wait, up to the 20-second limit.
6. **A copied move is stored and suits the distance:** use it.
7. **On a branch above Reina, within 150 px sideways:** Drop Pounce.
8. **On a branch, Reina 120 to 360 px away:** Tongue Lash down at her.
9. **On a branch for 8 seconds:** drop down, or go invisible if ready.
10. **Invisibility is ready:** go invisible on a 30% chance (60% while Fearful). Never while Sad or Angry, or with the earth element.
11. **Climb:** head up the nearer tree on his mood’s chance (Fearful 50%, Happy and Psychotic 25%, Normal 15%, Angry never).
12. **Reina within 120 px:** Claw Swipe.
13. **Reina 120 to 360 px away:** Tongue Lash.
14. **Otherwise:** close in (Fearful: keep 300 to 450 px away, preferably up a tree).

### Stuns and knockdowns

These are Reina’s windows: while he is stunned or knocked down he can’t copy or heal-mimic.

| What Reina does | Result |
| --- | --- |
| Parries a Tongue Lash | Stunned 60 frames |
| Interrupts a Psychotic attack | Stunned 90 frames |
| Hits his head with a charged arrow pair | Stunned 90 frames |
| Finds him while hidden | Staggered 60 frames |
| Lands a finisher | Knocked down 90 frames (not while Angry) |

## Balance targets

- **Length:** about 3 minutes for a skilled player in Normal form, up to 5 for a struggling one. Tune his health to this.
- **Below half health:** Psychotic is twice as likely when his mood changes.
- **Below a quarter:** his ambush timer is 60 frames shorter.
- **One guaranteed hit:** only Ambush Strike can’t be avoided, and finding him always prevents it.
- **No pile-ups:** he never starts an attack while Reina is knocked down or getting up, and never uses a copied move within 60 frames of an Ambush Strike.
- **Varied play is rewarded:** basic combos are never copied, so players who mix basic combos, dodges and well-timed specials give him less to steal.

## Art needed

All art follows `ART-PIPELINE.md`: 12 or more drawings per move, one scale, one baseline (his feet), and a `manifest.json` in `dist/assets/chromashade/`. Check with `python3 tools/check-sprite-sheet.py dist/assets/chromashade/manifest.json`. Add him to `tools/enemy-roster.json` (Stormwild Jungle, boss).

- **Scale:** nose to tail tip about twice Reina’s standing height; his back about at her waist.
- **Mood colours without six times the drawings:** draw the body in his Normal colours, with a separate mask for his stripes and one for his skin. The game recolours them to each mood’s colours, matching the portraits.
- **Element looks:** the element portraits are more than a colour change (flames, ice crystals, crackling storm light, rock plates, metal scales with floating blades). Draw one overlay sheet per element that matches each body move, plus the game’s element glow.
- **Faces:** draw his head as its own layer, with one sheet of expressions per mood (normal, happy, sad, fearful, angry, psychotic), placed on the body’s head anchor.
- **The tail spiral:** its own layer, so it can glow in a copied move’s colour with the move’s icon at its centre.

| Move | Drawings | Notes |
| --- | --- | --- |
| Idle | 12, looping | Eyes swivel independently; tail coils and uncoils |
| Crawl | 12, looping | Low, swaying chameleon walk |
| Climb trunk, up and down | 12 + 12, looping | Body vertical, claws gripping bark, tail wrapped round the trunk |
| Branch crawl and perch | 12 + 12, looping | Along the top of a branch; perched with tail hooked under it |
| Leap between trees, drop to the ground | 12 + 12 | Lands in a crouch |
| Claw Swipe | 12 | Tell 1–4, hit 5–7 |
| Double swipe | 16 | Angry and Psychotic only |
| Tongue Lash | 12 | Plus a separate sheet for the tongue, so it can stretch to any length and angle |
| Drop Pounce | 14 | Crouch and wiggle on the branch, then a claws-first dive |
| Copied move | 12 | A general throwing or casting pose; Reina’s effect art goes on top, tinted |
| Fade out and in | 12 + 12 | Blends into the leaves or bark from the tail forward |
| Ambush Strike | 16 | Leaps from hiding into a double slash; a second version leaping down from a branch |
| Sad sulk | 12, looping | Slumped, head low, tail limp |
| Fearful back-away | 12, looping | Crouched, eyes wide |
| Happy taunt | 12 | Tail flick and grin |
| Hit, stunned, knocked down and getting up | 12 each | Stars or sparks drawn by the game |
| Knocked off a branch | 12 | Tumbles and lands on his back |
| Defeat | 14 | Colours drain to grey from head to tail |

- **Reina:** a Disarmed overlay for her scabbard (violet lines). No new poses.

* **Effects drawn by the game:** the mood ripple, element tints, rustling and falling leaves, the lightning outline and the red eye glint.

## Steps for the AI

Build in this order, one step per session. Run `node --test tests/*.test.cjs` before every commit, and check each step in the game at Twinveil Hollow (`dist/index.html?level=jungle`, the last area).

1. **Art:** the sheets, masks, mood heads, element overlays and tail layer in Art needed, with the manifest and roster entry (Stormwild Jungle, Twinveil Hollow, boss).
2. **Module and moods:** create `dist/chromashade.js` with a frozen `CHROMASHADE` table holding every number in this brief, the mood system, recolouring, Claw Swipe and Tongue Lash. Add its script tag to `dist/index.html` with a targeted replacement, and place him in Twinveil Hollow as its boss.
3. **Climbing:** climbing the two trees in `CHROMASHADE_TREES`, branch movement, leaps, drops, Drop Pounce, Tongue Lash from a branch, and being knocked off.
4. **Invisibility and Ambush Strike:** the hiding spots (ground, trunk bases and branches), rustling, lightning and Storm form reveals, the timer and the strike.
5. **Mimic:** the seeing rules, the copy slot and the list of what can be copied (`CHROMASHADE.copyable`, so new items can be added later), the tail cue, elemental forms with their properties and looks, Disarmed, and Healing Mimic hooked into `healReina`.
6. **Balance pass:** play the fight in every form and tune his health toward 3 minutes for a skilled player.

## Tests

Add `tests/chromashade.test.cjs` covering:

- [ ] Each mood’s time between attacks, damage dealt and damage taken match the Moods table, with and without each copied element.
- [ ] Hitting him while Sad turns him Angry or Psychotic; 4 seconds untouched turns him Happy or Fearful.
- [ ] Angry and Psychotic end within 10 seconds; Psychotic is twice as likely below half health.
- [ ] Angry attacks can’t be interrupted; other moods’ attacks can.
- [ ] He climbs both trees, stays visible on a branch at most 8 seconds, and a stagger or stun on a branch knocks him to the ground.
- [ ] Drop Pounce only starts from a branch above Reina, and never while she is knocked down or getting up.
- [ ] A hit while he is hidden cancels the ambush; otherwise Ambush Strike lands after 360 frames (240 while Psychotic) for 22% and can’t be dodged, blocked or parried.
- [ ] He never copies while invisible, stunned, knocked down or rippling, or while a copy is stored.
- [ ] Basic combo hits, jumps, dodges, single arrows, fusions and Normal form are never copied.
- [ ] A copied move does 80% of Reina’s damage and is used within 20 seconds.
- [ ] A copied element lasts 12 seconds, gives its properties, and makes him take ×1.25 from the opposed element and half from his own.
- [ ] Magnetic hits Disarm Reina for 180 frames on a 50% chance, never while she is in Magnetic form; switching to Magnetic ends it; it can’t reapply for 300 frames.
- [ ] While Disarmed, every attack, arrows and blocking are disabled, but moving, jumping and dodging work.
- [ ] Healing Mimic heals the same share as Reina, at most every 20 seconds and 3 times per fight, and never while he can’t see her.

## Still to decide

- Which items he can copy, as items are added to the game.
