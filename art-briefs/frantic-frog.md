# Frantic Frog, the Toxic Maw — Mirkmire Marsh boss: AI and arena

Source: Claude Doc "Frantic Frog, the Toxic Maw — Mirkmire Marsh boss: AI and arena" (https://claude.ai/artifact/LTGjirkHkVce66dNik8Mwd), 22 December 2026. Concept art: `art-briefs/frantic-frog/concept.png`. Arena build: `art-briefs/toxic-hollow.md`.

## Overview

The Frantic Frog, “the Toxic Maw”, is Mirkmire Marsh’s boss: an ordinary frog corrupted into a giant poison dart frog. It fights in an arena that is part slowing marsh, part solid ground. It is weak to ice and strong against earth, and turns frantic below 25% health.

- **Origin:** the sorceress Noctrya corrupts an ordinary frog with her staff, it swells into the monster, and she vanishes. For now she is a hooded sorceress: a dark cloak and deep hood that hide her face, and a staff tipped with purple light. She casts the corruption in a burst of purple light, then fades away.
- **Look:** the concept art is `art-briefs/frantic-frog/concept.png`. Glossy black skin with bright yellow bands on the head and back, cobalt-blue legs with black spots, a glowing yellow-green throat sac, amber eyes, and green toxic fumes rising from its back.
- **Size:** about three times Reina’s height at the shoulder when crouched; its body fills about a third of the screen width.
- **Health:** 2,400, tuned so a fight in Normal form lasts about 3 minutes.

### Where it fights

- **A new last area, Toxic Hollow,** after Colossus Basin. The concept art’s glowing rune stones and lily pads set the scene.
- **The Marsh Colossus** is an elite enemy, not a boss. It appears twice, spaced well apart: in Drowned Cypress (the marsh’s 2nd area) and in Colossus Basin (the 7th). They are the only marsh areas with a deep trench for its ambush.

## The arena: Toxic Hollow

The arena is split between solid ground and marsh. The marsh slows Reina but not the frog, so players want to stay out of it. Ice form can freeze it.

| Zone | Position (of 1,120 px) | For Reina | For the frog |
| --- | --- | --- | --- |
| West bank | x 0 to 360 | Solid ground, full speed | Normal |
| The marsh | x 360 to 800 | Knee-deep: 55% speed, with ankle-deep (75%) edges (the existing `wading` depth) | Full speed; can dive (see Lurk) |
| East bank | x 800 to 1,120 | Solid ground, full speed | Normal |

- **Stepping stones:** three mossy rune stones stand in the marsh at x 450, 580 and 710, low enough to jump onto. Standing on one is solid ground. Crushing Leap and Belly Slide break them; each grows back after 600 frames.
- **Lily pads:** two large pads float between the stones. They hold Reina for 90 frames, then sink for 120.
- **Toxic puddles:** Glob Spit leaves puddles. On the banks they stay put for 360 frames; on the marsh they drift slowly with the water.
- **Dragonflies:** a few dragonflies drift over the arena, as in the concept art. They matter in phase 2 (see Fly Snack).

### Freezing the marsh (Ice form)

- **How:** any Ice-form attack that hits the marsh water, and Ice form’s R2, freeze a patch of marsh 260 px wide, but only while Reina is out of the marsh herself: on a bank, a stepping stone, a lily pad, an ice patch, or in the air. Ice attacks made while she stands in the marsh don’t freeze it, so they can’t trap the frog.
- **The patch:** solid ice for 480 frames; Reina moves at full speed on it. It shows cracks for the last 90 frames, then breaks back into marsh.
- **Limit:** at most two frozen patches at once; a third replaces the oldest.
- **Trapping the frog:** if the frog is in the marsh where a patch freezes, its legs are frozen in. It can’t move or leap for 180 frames (120 in phase 2), and takes the normal ice weakness bonus. Its tongue and spit still work.
- **Belly Slide on ice:** sliding onto a frozen patch, the frog skids 50% farther and stops only at the patch’s edge or a wall. If it hits a wall, it is stunned for 60 frames.
- **Puddles on ice:** a toxic puddle on a frozen patch freezes harmlessly and disappears.

## Phase 1: Normal State

Damage is a share of Reina’s maximum health; timings are frames at 60 per second.

| Attack | Warning | What it does | Damage | Block (L1) | Parry |
| --- | --- | --- | --- | --- | --- |
| Tongue Lash | Throat bulges, mouth cracks open, 24 frames | A wide sweep up to 420 px. The tip grabs Reina if it reaches her (see Grabbed); the rest of the sweep stuns her for 40 frames. Pulls her off platforms | 6% | Half damage, no stun; the tip’s grab can’t be blocked | Snaps the tongue back; the frog is stunned 60 frames |
| Crushing Leap | Deep crouch, legs tremble, 30 frames | Leaps high and comes down where Reina was. A glowing shadow follows her, then stops 24 frames before landing. Knocks her out of the air if she is airborne within 140 px. Breaks stones and lily pads near the landing | 18% at the landing; the shockwave 8% | Half at the landing; the shockwave can’t be blocked (jump it) | No |
| Glob Spit | Cheeks puff, green drool, 20 frames | Three toxic globs in a spread arc, each leaving a puddle (1.5% every 30 frames while standing in it) | 6% each | Half damage | Sends the glob back at the frog (5% of its health) |
| Belly Slide | Drops flat, rear legs kick, 16 frames | Its fastest move. Charges across the arena at 14 px per frame, breaking stones and obstacles; stops at a wall | 12% and a knockback | Breaks the guard (guard-break stun) | No; dodge through it or jump over it |
| Lurk | Only from the marsh: sinks, then a line of bubbles moves toward Reina, 45 frames | Bursts up beneath Reina if she is in the marsh; leaves the marsh otherwise | 10% and a launch | Half damage | No |

- **The shockwave:** a ring of mud and water that runs along the ground 400 px each way from the landing. Jumping over it avoids it.
- **Lurk** punishes standing in the marsh and makes the frozen patches and stepping stones worth using.

## Phase 2: Frantic State (below 25% health)

Below 25% health the frog goes frantic: faster, harder-hitting, poisonous, wrapped in toxic mist, and stringing attacks together.

- **The change:** it rears up and screeches, its yellow bands flush orange, and green mist pours from its skin. It can’t be hit for the 40 frames this takes.
- **50% faster:** every attack’s warning and recovery are a third shorter. No warning drops below 14 frames, so each stays readable.
- **More powerful:** all its damage ×1.3.
- **Poison:** every hit has a 25% chance to poison Reina (see Poisoned).
- **Toxic mist:** a cloud around its body, 200 px from its centre, does 1% every 30 frames while Reina is inside it. It doesn’t poison by itself. A fire hit on the frog burns the cloud away; it returns after 10 seconds.
- **Unpredictable:** it chains 2 or 3 attacks with only 15 frames between them, picked at random from the combos in AI decision logic. After a chain it always pauses at least 40 frames.

### Screeching Croak (phase 2 only)

- **Warning:** its throat sac swells and glows brighter for 40 frames. This warning isn’t shortened by the frantic speed-up.
- **The croak:** a ring of sound out to 360 px. It does 4% and stuns Reina for 90 frames (1.5 seconds).
- **Counterplay:** be farther than 360 px away, or dodge through the ring. Blocking stops the stun but drains half the guard meter.
- **Follow-up:** 70% of the time it follows with a Crushing Leap at her. The leap’s shadow stops 10 frames after the stun ends, so a quick dodge can still escape.

### Fly Snack (phase 2 only)

- **What:** it snaps a dragonfly out of the air with its tongue and heals 3% of its health.
- **Limits:** at most 3 times per fight, and once every 15 seconds.
- **Counterplay:** arrows pop the dragonflies, so Reina can deny it.

## Status effects

### Poisoned (new)

The game has no Poisoned status yet; the frog adds it, and other poisonous enemies can use it later.

- **Effect:** 1.5% of Reina’s health every 60 frames for 360 frames (9% in all).
- **Stacking:** being poisoned again restarts the timer; it never stacks.
- **Never knocks her out:** poison stops at 1 HP.
- **Cures:** the timer running out, or any healing pickup.
- **The look:** a green tint on Reina, small green bubbles rising off her, and a skull-drop icon beside the health bar. It can run alongside Bleeding.

### Stunned

- **From:** the Tongue Lash sweep (40 frames) and the Screeching Croak (90 frames).
- **While stunned:** she can’t move, attack, jump, dodge or block. Stars circle her head.
- **Afterwards:** she can’t be stunned again for 60 frames.

### Grabbed (Tongue Lash tip)

- **The grab:** the tongue wraps her and reels her to the frog’s mouth over 20 frames, dragging her off any platform.
- **Breaking free:** each press of attack or jump takes 8 frames off a 90-frame hold. A sword hit on the tongue counts as 3 presses.
- **If she doesn’t escape:** a chomp for 10% and she is spat out, knocked down.
- **Art:** this is paired art (frog and Reina drawn together), for all six of her forms.

## Elements and Reina’s forms

The frog is weak to ice and strong against earth. Every form has a role in the fight.

| Form | Damage to the frog | What else it does here |
| --- | --- | --- |
| Ice | ×1.5 | Freezes the marsh into solid patches and traps the frog in them (see Freezing the marsh) |
| Earth | ×0.5 | Its strength: the frog’s slime-slick hide shrugs off stone and impact. Belly Slide pushes Earth form only half as far |
| Fire | ×1.0 | Fire attacks burn away toxic puddles they touch. In phase 2, a fire hit on the frog burns away its whole toxic cloud; the mist returns after 600 frames (10 seconds) |
| Storm | ×1.0 | A storm hit while the frog stands in marsh water arcs through the water and makes it flinch for 30 frames. Reina isn’t shocked |
| Magnetic | ×1.0 | The floating sword reaches the frog from the banks without stepping into the marsh |
| Normal | ×1.0 | Fastest arrows, for popping dragonflies and parrying globs |

- **Frozen bonus:** while its legs are frozen in a patch, it takes the ×1.5 from ice attacks and ×1.2 from everything else.
- **Its own attacks:** it has no element of its own; poison isn’t an element, so no form resists it.

## AI decision logic

In phase 1 the frog waits 90 frames between attacks (60 in phase 2). When it is free, it takes the first of these that applies.

1. **Below 25% and still in phase 1:** the frantic change.
2. **Legs frozen:** Tongue Lash if Reina is within 420 px, otherwise Glob Spit.
3. **Phase 2 and a dragonfly within 400 px:** Fly Snack, if its limits allow.
4. **Both of them in the marsh:** Lurk, at most once every 480 frames.
5. **Reina in the air, on a stone or on a lily pad:** Crushing Leap (at most once every 300 frames), otherwise Tongue Lash to pull her down.
6. **Phase 2:** start a combo on a 50% chance.
7. **Reina more than 420 px away:** Glob Spit 60%, Belly Slide 40% (only with a clear run at her).
8. **Reina 200 to 420 px away:** Tongue Lash 50%, Glob Spit 30%, Belly Slide 20%.
9. **Reina within 200 px:** Belly Slide 40%, Tongue Lash 30%, or a hop backward 30%.
10. **Otherwise:** hop toward the marsh, which is its home ground.

- **Variety:** never the same attack three times running.
- **Hops:** short frog hops of 120 to 200 px, used to reposition; they don’t damage.

### Phase 2 combos

| Combo | Sequence |
| --- | --- |
| Deafening drop | Screeching Croak, then Crushing Leap (the 70% follow-up) |
| Spit and slide | Glob Spit, then Belly Slide through the puddles |
| Reel and crush | Tongue Lash, then Crushing Leap where she lands |
| Double drop | Crushing Leap, then a second, lower Crushing Leap |
| Slide and spit | Belly Slide, then Glob Spit back across the arena |

### Windows to punish it

Its warnings can’t be interrupted by ordinary hits, so these are Reina’s openings:

| What happens | Opening |
| --- | --- |
| A Crushing Leap lands | 40 frames stuck in the mud (30 in phase 2) |
| A Tongue Lash is parried | Stunned 60 frames |
| A Belly Slide hits a wall on ice | Stunned 60 frames |
| Its legs are frozen in a patch | 180 frames (120 in phase 2) |
| A reflected glob hits it | Flinches 20 frames |

## Balance targets

- **Length:** about 3 minutes in Normal form, about 2 in Ice form, and about 4 in Earth form. Tune its health to the Normal-form target.
- **Phase 2 lasts** about 30 to 45 seconds: short, but intense.
- **No guaranteed hits:** every attack, including the croak and the follow-up leap, can be avoided.

## Art needed

All art follows `ART-PIPELINE.md`: 12 or more drawings per move, one scale, its feet on one baseline, and a `manifest.json` in `dist/assets/frantic-frog/`. Check with `python3 tools/check-sprite-sheet.py dist/assets/frantic-frog/manifest.json`. Add it to `tools/enemy-roster.json` (Mirkmire Marsh, Toxic Hollow, boss).

| Move | Drawings | Notes |
| --- | --- | --- |
| Idle | 12, looping | Throat sac pulses and glows; fumes drift off its back |
| Hop | 12 | Short repositioning hop |
| Tongue Lash | 12 | Plus a separate tongue sheet that stretches to any length |
| Crushing Leap | 12 + 12 + 12 | Crouch, airborne, landing |
| Glob Spit | 12 | Cheeks puff, three globs |
| Belly Slide | 12 + 12 + 12 | Drop flat, sliding loop, stop |
| Lurk | 12 + 12 | Sinks into the marsh, bursts up |
| Screeching Croak | 14 + 12 | Sac inflates, sound blast |
| Fly Snack | 12 | Tongue snaps upward |
| Legs frozen | 12, looping | Straining against the ice |
| Hit, stunned | 12 each |  |
| Frantic change | 16 | Rears up and screeches; bands flush orange |
| Defeat | 16 | The corruption drains away and it shrinks back into an ordinary little frog, which hops off |

- **Frantic colours:** a mask for the yellow bands, so the game can flush them orange in phase 2 without a second set of drawings.
- **Paired grab:** the tongue wrapped around Reina, 12 drawings held plus 12 escaping, for each of her six forms.
- **Effects:** the shockwave ring, globs and puddles, the toxic mist, the croak ring, frozen marsh patches with cracks, and Reina’s poisoned tint.
- **The arena:** a Toxic Hollow background, three rune stepping stones (whole and broken) and two lily pads.
- **The intro:** Noctrya as a hooded sorceress with a purple-lit staff, until her full design exists.

## Steps for the AI

Build in this order, one step per session. Run `node --test tests/*.test.cjs` before every commit, and check each step in the game at Toxic Hollow (`dist/index.html?level=marsh` with the new area’s checkpoint).

1. **Art:** everything in Art needed, with the manifest and roster entry.
2. **The arena:** add Toxic Hollow after Colossus Basin in `dist/mirkmire-marsh-v2.js`, with the two banks, the knee-deep marsh, the stepping stones and lily pads.
3. **The frog, phase 1:** create `dist/frantic-frog.js` with a frozen `FRANTIC_FROG` table holding every number in this brief, the intro, phase 1 attacks, hops, and the Grabbed and Stunned statuses. Add its script tag to `dist/index.html` with a targeted replacement.
4. **Poisoned:** add the shared Poisoned status, so other enemies can use it later.
5. **Freezing the marsh:** Ice-form patches, trapping the frog, Belly Slide skids and frozen puddles.
6. **Phase 2:** the frantic change, speed and damage, poison chance, toxic mist, combos, Screeching Croak and Fly Snack.
7. **Elements and balance:** the form matchups, then play the fight in every form against the balance targets.

## Tests

Add `tests/frantic-frog.test.cjs` covering:

- [ ] The marsh slows Reina to the existing knee-deep footing (55%); the banks, stones and frozen patches don’t. The arena’s full build is in art-briefs/toxic-hollow.md.
- [ ] Crushing Leap and Belly Slide break stepping stones, which grow back after 600 frames.
- [ ] Ice form freezes a 260 px patch for 480 frames, at most two at once; a frog inside is trapped for 180 frames (120 in phase 2); nothing freezes while Reina stands in the marsh.
- [ ] Ice does ×1.5 damage and earth ×0.5; frozen, it takes ×1.2 from other forms.
- [ ] Crushing Leap knocks Reina out of the air within 140 px; its shockwave can be jumped.
- [ ] Glob puddles do 1.5% every 30 frames, last 360 frames on the banks, and vanish on ice; a parried glob hurts the frog.
- [ ] The grab lasts 90 frames, mashing shortens it, and it ends in a 10% chomp.
- [ ] Phase 2 starts below 25%: attacks 50% faster with no warning under 14 frames, damage ×1.3, a 25% poison chance per hit, and mist damage within 200 px; a fire hit clears the mist for 600 frames, and fire burns away puddles.
- [ ] Poisoned does 1.5% every 60 frames for 360 frames, never stacks, stops at 1 HP, and a healing pickup cures it.
- [ ] Screeching Croak stuns for 90 frames within 360 px; blocking prevents the stun; the follow-up leap can still be dodged.
- [ ] Fly Snack heals 3%, at most 3 times and once every 15 seconds.

## Still to decide

- **Noctrya:** her full design, which will replace the hooded-sorceress placeholder.

Decided: the area keeps the name Toxic Hollow, and the Marsh Colossus appears in Drowned Cypress and Colossus Basin.
