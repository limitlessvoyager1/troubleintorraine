# Gilded Wyvern — AI instructions

Source: Claude Doc "Gilded Wyvern — enemy brief" (https://claude.ai/artifact/ExLaMrSwvXVW4FjCyoChLQ), 23 December 2026. Concept art: `art-briefs/gilded-wyvern/concept.png`. Level: `art-briefs/skyscale-steppe.md`.

## Overview

The Gilded Wyvern is a fast flying wyvern of the dragon faction that fights from the air with energy beams and homing orbs. It hits hard, but every attack ends in a recovery Reina can punish, and earth attacks knock it out of the sky.

- **Look:** the concept art is `art-briefs/gilded-wyvern/concept.png`. A long, lean wyvern with blue-black scales edged in gold, a golden ridged belly, golden spikes along its neck, back and tail, swept-back black horns, golden eyes, wide golden wing membranes on black arms with hooked thumb claws, two clawed hind legs and a long tail ending in a golden spiked fin. Its beam is bright golden-white.
- **Size:** body about one and a half times Reina’s height from chest to hip; wingspan about four times her height; nose to tail about four times her height.
- **Role:** a regular enemy, met alone. Tune its health so a lone one takes 20 to 25 seconds in Normal form and 12 to 15 seconds in Earth form.
- **Faction:** dragon faction. “Gilded Wyvern” is a working name. It takes the place of the “Ember wyvern” placeholder in the Skyscale Steppe brief and in `tools/enemy-roster.json` (id `gilded-wyvern`).
- **Where:** Skyscale Steppe at the existing `ember-wyvern` markers: Cloudshadow Flats (area 2), Steaming Fields (area 3) and Nesting Crags (area 5). In Nesting Crags it arrives after the Stone Drake is defeated, so Reina never fights both at once.
- **Elements:** earth does ×1.5 damage and fills its flight meter three times as fast (see Flight). Every other element does normal damage. Its attacks have no element, so no form resists them.

## Flight and the flight meter

It spends most of the fight out of Reina’s reach, so landing hits means catching its recoveries or bringing it down. A flight meter decides when it falls.

### Flying

- **Height:** it cruises 240 px above the ground, out of reach of her basic attack but within reach of jumping attacks. It drops to 150 px during air recoveries (see Attacks).
- **Distance:** it keeps 250 to 450 px to the side of Reina and repositions quickly (about 300 px a second) when she closes in, so chasing it on foot rarely works.
- **Bounds:** it stays inside the screen and never hovers directly over Reina.
- **Shadow:** its shadow on the ground follows it, and grows and darkens as it comes lower. In Cloudshadow Flats this is how its dives are read.

### Flight meter

- **Filling:** every hit on it while it’s airborne adds to a meter of 100.

| Hit | Adds |
| --- | --- |
| Any non-earth hit or projectile | 12 |
| Any earth hit or projectile | 30 |
| A hit during an air recovery | ×1.5 |
| Gale Turn (Storm form, Skyscale Steppe) | 40 |

- **Draining:** it drains 12 a second after 2 seconds without a hit, so hits have to come close together.
- **Knocked down:** at 100 it tumbles out of the sky and crashes to the ground. It lies stunned for 150 frames (180 if the last hit was earth), then gets up over 40 frames and takes off over 30 frames. It can be hit the whole time and takes full damage.
- **On the ground it fights:** after it gets up it may stay grounded for one attack before taking off (see AI).
- **Reset:** the meter empties when it takes off again.
- **Hidden:** the player never sees the meter: no bar, number, colour change or effect. The only sign of it is the wyvern falling. Each hit in the air still shows: it lurches back about 20 px, jerks its head and loses a wing beat (10 frames), the same for every hit whatever the meter holds, so the player knows the hit landed without learning how close it is to falling. The lurch doesn’t cancel an attack.

Without earth, Reina needs about eight quick hits to bring it down; with earth, about four.

## Attacks

Its attacks hit hard and are clearly told, and each one ends in a recovery that is the opening. Damage is a share of Reina’s maximum health. Reina’s hits don’t interrupt an attack once it has started, but they do fill the flight meter.

| Attack | Where | Tell | Damage | Effect | How to avoid | Recovery (opening) |
| --- | --- | --- | --- | --- | --- | --- |
| Sweep Beam | Air | Mouth glows, 40 frames | 0.12 | Knockback | Jump over the beam’s ground strike as it passes, or dodge through it | 60 frames hovering low (150 px), panting |
| Ground Beam | Ground | Rears its head, mouth glows, 36 frames | 0.16 | Knockback | Dodge through it or get behind it; too tall to crouch or jump | 70 frames, head down, smoke from its mouth |
| Body Clip | Air | Screeches and folds its wings, 24 frames | 0.14 | Knockdown | Dodge through it, or be out of its path | 40 frames climbing slowly, low enough to hit |
| Double Wing Slash | Ground or low hover | Spreads both wings, 18 frames | 0.09 + 0.09 | Second swipe 20 frames after the first; on the ground it steps 60 px forward with each | Guard or parry each swipe; back away | 45 frames, wings folding |
| Twin Homing Orbs | Air | Rears back, two orbs gather in its mouth, 30 frames | 0.13 | Knockdown near the centre; stagger at the edge | Leave the marked spot before they arrive | 50 frames hovering low |

### Sweep Beam

- From the air it aims its beam down at the ground on the far side of Reina from itself, then drags the strike point across the whole screen in 70 frames, passing through her position.
- Where the beam meets the ground it throws up a column of sparks 60 px wide and 120 px tall; that column is what hurts. The beam’s length in the sky doesn’t hurt.
- She avoids it by jumping as the column reaches her, or by dodging through it.
- It burns a glowing line into the ground that fades over a second (only for looks).

### Ground Beam

- Only while it’s on the ground. It plants its feet, rears its head, then fires straight ahead at chest height for 40 frames.
- The beam is 140 px tall, from the ground up, so it can’t be crouched under or jumped over. The tell is the time to dodge through it or get behind it.
- It doesn’t turn while firing.

### Body Clip

- It folds its wings and dives in a shallow arc that passes through Reina’s height at the spot she stood when it dived, then climbs back to cruising height on the far side.
- Its whole body is the hitbox on the way through. Hit: knockdown.
- Its shadow rushes in ahead of it, which is the warning in areas with cloud cover.
- On the climb-out it is slow and low for 40 frames: the opening.

### Double Wing Slash

- From the ground, or when it’s hovering low after a recovery and Reina is within 200 px, it swipes one wing, then the other 20 frames later. On the ground, it steps forward 60 px with each swipe (120 px in all), so backing off a short way isn’t enough; in a hover it stays in place.
- Each swipe can be guarded (half damage) or parried (no damage). A parry on the first swipe doesn’t cancel the second.

### Twin Homing Orbs

- It fires two energy orbs that curve out to either side and home in on the spot where Reina stood when it fired. They don’t follow her if she moves.
- A glowing ring on the ground marks that spot from the moment they’re fired.
- They explode on reaching the spot, on touching Reina, or on hitting the ground. Each blast has a 160 px radius: knockdown within 80 px of its centre, a 20-frame stagger beyond that.
- If the first orb knocks her down, the second orb’s blast passes over her while she’s down, so the most one volley can do is 0.13 and a knockdown. If the first only staggers her, the second can still hit.
- Her attacks can’t destroy the orbs.

## AI and behaviour

It circles out of reach, attacks, then hangs low and tired for a moment. Most of its time is in the air; it comes down only when knocked down or, now and then, to fire its Ground Beam.

### In the air

It decides every 50 frames, with 40 frames of repositioning after each recovery. It takes the first choice that applies:

1. Reina is within 200 px and it’s hovering low after a recovery → Double Wing Slash (50%), otherwise climb back up.
2. Reina is on the ground with clear ground on both sides of her → Sweep Beam (30%).
3. Reina is 300 px or more away → Twin Homing Orbs (30%) or Body Clip (30%).
4. Reina is closer than 300 px → Body Clip (40%), otherwise fly away to 350 px.
5. Every fourth decision with no landing in the last 10 seconds → land 300 px from her for a ground attack (Ground Beam or Double Wing Slash).
6. Otherwise → reposition.

- **No repeats:** never the same attack three times in a row.
- **Fleeing:** when Reina dashes or jumps toward it while it’s cruising, it climbs and slides away instead of attacking, unless it’s in a recovery.

### On the ground

After landing on purpose or getting up from a knockdown, it makes one choice, then takes off:

1. Reina is within 200 px → Double Wing Slash.
2. Reina is in front of it and 200 to 350 px away → Double Wing Slash, its forward steps carrying it to her (50%) or Ground Beam (50%).
3. Reina is in front of it and 350 to 700 px away → Ground Beam.
4. Otherwise → take off straight away.

Takeoff is 30 frames of beating wings, during which it can be hit at ground height.

### Openings, at a glance

| Opening | Length | How Reina reaches it |
| --- | --- | --- |
| Air recovery after Sweep Beam, Body Clip or Orbs | 40–60 frames | Jumping attacks at 150 px, projectiles |
| Ground Beam and Wing Slash recovery | 45–70 frames | Normal ground attacks |
| Knocked down | 150 (180 after earth) + 40 + 30 frames | Normal ground attacks, full damage |
| Takeoff | 30 frames | Normal ground attacks |

### Spawn protection and defeat

- While Reina is protected after a checkpoint, it only flies.
- **Defeat:** if it’s in the air, it tumbles out of the sky; it crashes, folds its wings over itself and fades out.

## Art needed

Every move needs 12 or more drawings at one scale with a manifest, following `ART-PIPELINE.md`. Draw it facing right; the game mirrors it. Flying moves share one centre point so it doesn’t jump between poses.

| Art | Notes |
| --- | --- |
| Fly | Cruising wing beats (12 loop); hit lurch in the air (12) |
| Glide and turn | Banking and turning around in the air (12) |
| Hover tired | Low, heavy wing beats, panting (12 loop) |
| Sweep Beam | Charge-up glow, firing down while sweeping (12 + 12 loop) |
| Ground Beam | Planting, rearing, firing straight ahead, head down with smoke (12 each) |
| Body Clip | Folding wings, diving, climbing out (12 each) |
| Double Wing Slash | Left wing swipe, right wing swipe (12 each), from ground and from a hover |
| Twin Homing Orbs | Rearing back and firing (12) |
| Land and take off | Landing (12), takeoff beats (12) |
| Knocked down | Tumbling, crashing, lying stunned (12 loop), getting up (12) |
| Defeat | Tumbling or slumping, folding its wings over itself, fading (12) |
| Effects | Beam (golden-white, start, loop and end); spark column where the beam meets the ground (12); burnt glowing line; orbs (12 loop) and their blast (12); the target ring; its ground shadow |

## Steps for the AI

Do one step per session, check it in the game, and commit it before starting the next.

1. **Art:** draw the fly, glide and turn, hover tired, land and take off, and defeat sheets, write the manifest, and pass `python3 tools/check-sprite-sheet.py <manifest>`.
2. **The enemy:** add `dist/gilded-wyvern.js` with a `GILDED_WYVERN` table of constants and a `GildedWyvern` class: flight height, spacing, repositioning, fleeing, its shadow, the flight meter and the knockdown. Rename `ember-wyvern` to `gilded-wyvern` in `tools/enemy-roster.json` and the level, and turn on the markers in Skyscale Steppe areas 2, 3 and 5 (in area 5, after the Stone Drake).
3. **Air attacks:** Sweep Beam, Body Clip and Twin Homing Orbs, with their art and effects.
4. **Ground attacks:** landing, Ground Beam, Double Wing Slash and takeoff.
5. **Elements and Gale Turn:** earth damage and meter, and Gale Turn’s meter bonus.
6. **Tuning:** check the times in Overview with a scripted fight, then play it at `dist/index.html?level=skyscale&checkpoint=<n>`.

## Tests

Add `tests/gilded-wyvern.test.cjs` and run `node --test tests/*.test.cjs` before every commit.

- It cruises at 240 px, out of reach of a standing basic attack and within reach of a jumping one.
- The meter fills 12 per hit, 30 per earth hit and ×1.5 during air recoveries, drains after 2 seconds, and knocks it down at 100.
- Knockdown lasts 150 frames (180 after earth), then 40 to get up and 30 to take off, all at full damage.
- The Sweep Beam’s spark column hurts only where it meets the ground; jumping or dodging avoids it.
- The Ground Beam can’t be crouched under or jumped over, and a dodge passes through it.
- The Body Clip aims at where she stood when it dived and knocks her down on contact.
- Wing Slash swipes twice, 20 frames apart, and each can be guarded or parried; on the ground it moves 60 px forward with each swipe, and in a hover it doesn’t move.
- The orbs home on her starting spot, explode with a 160 px blast, and knock down only within 80 px; the second blast misses her if the first knocked her down. Every hit in the air makes it lurch the same way, and nothing on screen shows the meter.
- Each attack is followed by its recovery for the listed frames.
- It never uses the same attack three times in a row, and it only flies during spawn protection.
- Earth does ×1.5; other elements do normal damage.

## Decided

- Its beams and orbs have no element.
- It’s weak to earth, and earth knocks it out of the air faster.
- It hits hard, with an opening after every attack.
- Its flight makes it hard to catch; non-earth hits can still bring it down, just more slowly.
