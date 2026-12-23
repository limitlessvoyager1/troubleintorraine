# Stone Drake — AI instructions

Source: Claude Doc "Stone Drake — enemy brief" (https://claude.ai/artifact/HAc78CCoQMAnnjt39rHhJ5), 23 December 2026. Concept art: `art-briefs/stone-drake/concept.png`. Level: `art-briefs/skyscale-steppe.md`.

## Overview

The Stone Drake is a slow, heavily armoured four-legged drake of the dragon faction. Every attack it makes is unstoppable, so the fight is about reading its tells and waiting for its belly to show, not trading hits.

- **Look:** the concept art is `art-briefs/stone-drake/concept.png`. A broad, low-slung drake with dark slate scales, riveted iron-grey armour plates edged in bronze over its head, back, shoulders, flanks, legs and tail, a row of golden back spikes, two curved bone-white horns, amber eyes, a pale gold ridged belly and a spiked stone club on the end of its tail.
- **Size:** its shoulder is about level with the top of Reina’s head; nose to tail club is about three and a half times her height.
- **Role:** a regular enemy, met alone. Tune its health so a lone one takes 25 to 30 seconds to defeat in Normal form, and about 15 to 18 seconds in Storm form.
- **Faction:** dragon faction. It replaces the working name “Stonescale drake” in the Skyscale Steppe brief and in `tools/enemy-roster.json` (id `stone-drake`).
- **Where:**
  - Skyscale Steppe: Nesting Crags (area 5) and Ashrise Ridge (area 6), at the existing `stonescale-drake` markers. Move the area 5 marker from the pillar top down to the ground floor, so it has room to charge.
  - Volcano: Ashfall Approach and Embervein Passage, on solid ground away from the Caldera Brute and from lava.
  - It needs a flat run of at least 700 px; never place it on a narrow ledge or a pillar.
- **Elements:** Storm does ×1.5 damage and ignores its armour. Fire and earth do ×0.5 and show “RESIST”. Its Earthquake Stomp is earth element; its other attacks have no element.

## Armour and the belly

Its armour takes three quarters off every hit except Storm. The belly takes full damage, but it only shows in three openings.

| Where the hit lands | Damage | Shown |
| --- | --- | --- |
| Armour (any time the belly is hidden) | ×0.25 | Grey “CLANK” spark, no flinch |
| Belly (during an opening) | ×1 | Gold flash on the belly |
| A broken plate’s spot | ×1 | Normal hit spark |
| Any Storm hit, anywhere | ×1.5 | Lightning spark |

Fire and earth still get their ×0.5 on top of this: fire on armour does ×0.125.

### Belly openings

In a side view the belly faces the ground, so any melee hit or projectile that connects during an opening counts as a belly hit.

1. **Slipped on ice:** on its back after stepping on Ice form’s sheet (see Elements). The longest opening.
2. **Rearing:** the 30 frames it stands on its hind legs before Earthquake Stomp lands. Hitting it here means staying close to a stomp, so she has to get away or jump in time.
3. **Stunned:** after a Charge that ends in a rock, wall, outcrop or the screen edge, it rocks back onto its haunches, dazed, for 120 frames.

### Armour breaking

It has three plates Reina can break: **shoulder**, **flank** and **hip**. A hit on the armour goes to the plate nearest the sword: hits from in front land on the shoulder, hits from behind on the hip, and hits over the middle of its back (jumping attacks and projectiles) on the flank. The flank zone is the middle 180 px of the body.

- Each plate breaks after 60 damage counted *before* the armour cut (Storm counts ×1.5; fire and earth ×0.5).
- At half that, the plate shows cracks. When it breaks, it falls off with a clang and a bounce, and the scales underneath show.
- From then on, hits on that third take ×1 damage for the rest of the fight. Belly hits don’t count toward plates.
- A plate’s damage stays when it walks away or Reina leaves and comes back in the same visit to the area.

## Elements and the ice sheet

Storm is its weakness and Ice form’s sheet is its biggest opening; fire and earth barely scratch it.

| Reina’s form | Against the Stone Drake |
| --- | --- |
| Storm | ×1.5 anywhere, ignores the armour |
| Ice | Normal damage (armour applies); Unique lays an ice sheet |
| Normal, Magnetic | Normal damage (armour applies) |
| Fire, Earth | ×0.5 with “RESIST” (armour applies too) |
| Earth, defending | Takes ×0.5 from Earthquake Stomp and isn’t knocked down by it |

### Ice sheet (Ice form Unique)

- **Laying it:** Ice form’s Unique, used on flat ground within 600 px of a Stone Drake, spreads a sheet of ice 220 px wide in front of Reina. It forms over 12 frames.
- **Limits:** one sheet at a time; 480-frame cooldown; it lasts 360 frames (240 in the Volcano). It won’t form on lava, water, mud, slopes or bones that crumble.
- **Walking onto it:** when its front feet reach the sheet it slips: legs splay (20 frames), it crashes over onto its back, and lies there flailing for 150 frames (belly open), then rolls over and gets up slowly over 60 frames (belly open for the first 30).
- **Charging onto it:** it slides along the ice to the far edge before it goes over, and stays on its back for 180 frames.
- **Attacks stop:** an attack already under way when it slips is cancelled. This is the one thing that interrupts it.
- **It learns:** if Reina lays a second sheet within 600 frames of it getting up, it stops at the edge, rears and stomps the sheet to shatter it instead of stepping on it. It forgets after 600 frames without ice.
- **Other ways the sheet ends:** any Earthquake Stomp whose wave reaches it shatters it; fire hits on it melt it at once.
- **Reina on the sheet:** she doesn’t slip (she made it).

## Attacks

It has four attacks (Claw Slash has a lunging version), and none of them can be interrupted: Reina’s hits still do damage during them but never cancel, push or stagger it. It can’t be grabbed, thrown or knocked back. Damage is a share of Reina’s maximum health.

| Attack | Tell | Reach | Damage | Effect | How to avoid |
| --- | --- | --- | --- | --- | --- |
| Charge | Paws the ground and snorts, 36 frames | Runs up to 700 px | 0.14 | Knocks Reina down like a truck | Dodge through it (i-frames); can’t be guarded |
| Earthquake Stomp | Rears on its hind legs, 30 frames | Wave out to 480 px both ways | 0.10 near, 0.05 at the edge | Knocks down within 160 px; stumbles further out | Be in the air when the wave passes |
| Claw Slash | Raises a forefoot, 18 frames | Its front + 90 px | 0.09 | 40% chance of bleeding | Guard (half damage) or parry (no damage, no bleed); dodge |
| Lunge Slash | Crouches forward, 22 frames | Lunges 120 px, then slashes | 0.09 | Bleeding | Same as Claw Slash; back away further |
| Tail Slam | Turns with the tail raised, 24 frames | Reina down within 302 px | 0.06 × 4 | Pins her until it ends | Don’t get knocked down near it |

### Charge

- After the tell it runs straight at Reina’s position at about 480 px a second (about 1.5 seconds for its full 700 px), and keeps going in that line; it doesn’t steer.
- **Hit:** Reina is flung 260 px and lands knocked down. If it’s still near when she lands, Tail Slam is likely next.
- **Missed, clear ground:** it runs 250 px past her, skids for 40 frames and turns around slowly.
- **Missed into a rock, wall, outcrop or screen edge:** it crashes, rocks back onto its haunches and is stunned for 120 frames (a belly opening). Dust and small stones fall.
- Below 30% health the tell drops to 24 frames and it runs 15% faster.

### Earthquake Stomp

- It rears up (belly open), then slams a forefoot down. A ring of dust and cracks runs along the ground both ways at 9 px a frame, out to 480 px.
- The wave only hurts Reina if her feet are on the ground when it passes her. Damage falls from 0.10 at its feet to 0.05 at the edge.
- Within 160 px she’s knocked down; beyond that she stumbles for 20 frames.
- Guarding doesn’t stop the wave. Earth form takes ×0.5 and keeps her footing.
- Below 30% health a second, smaller wave follows 30 frames later (300 px, 0.05).

### Claw Slash and Lunge Slash

- **Claw Slash:** a wide forefoot swipe in front. 40% chance of bleeding (normal rate) when it lands unguarded.
- **Lunge Slash:** when Reina is just out of reach (close enough for a 120 px lunge to reach her) it lunges 120 px forward and slashes in one move. It always causes bleeding when it lands unguarded.
- Both are guarded and parried the normal way; a parry stops the bleeding.

### Tail Slam

- **When:** only while Reina is knocked down within 302 px of it (just past where she stands when it's in front of her), with at least 20 frames of her knockdown left. It turns (heavy, 24 frames) and raises the tail club.
- **The slam:** it brings the club down on her 4 times, 26 frames apart, 0.06 each (0.24 in all).
- **Reina pinned:** from the moment it starts, she stays on the ground, grimacing in pain and writhing. Her inputs are ignored, and it always finishes.
- **After:** she gets 90 frames of invulnerability while getting up, and it can’t Tail Slam again for 600 frames.
- **Art:** a pin, so it needs paired art: the drake slamming and Reina pinned and writhing, drawn together (see Art).

## AI and behaviour

It walks in slowly, punishes Reina for standing close or far, and always finishes her off with Tail Slam when she’s down.

### Movement and spacing

- **Walk:** slow and heavy, 48 px a second, about 60% of the Steppe Runner’s walk. It never runs except in Charge.
- **Body:** Reina can’t stand inside it. Push her out to just past its head and front legs, like the Steppe Runner’s `separate()`, and set `meleeBody` so her sword reaches it from there (see the Steppe Runner fix).
- **Turning:** 40 frames to turn around, and it can’t attack while turning. Getting behind it is a real way to avoid it, but the tail club still covers its back for Tail Slam.
- **Flinching:** never. Hits make sparks only.

### Decisions

It decides every 40 frames, with 50 frames of rest after each attack. Reactions are checked every frame first; otherwise it takes the first normal choice that applies.

**Reactions (every frame)**

1. Reina is knocked down within 302 px, Tail Slam is off cooldown and at least 20 frames of her knockdown remain → Tail Slam.
2. An ice sheet lies in its path and it has learned (see Elements) → stop at the edge and stomp it.

**Normal choices**

1. Reina is more than 420 px away and on its level → Charge (60%), otherwise walk closer.
2. Reina is just out of reach (close enough for a 120 px lunge to reach her) → Lunge Slash (50%), otherwise walk closer.
3. Reina is in reach and on the ground → Claw Slash (55%) or Earthquake Stomp (30%); if she has stayed in reach for over 2 seconds, Stomp goes to 50%.
4. Reina is in reach and in the air → Claw Slash.
5. Otherwise → walk towards her.

- **No repeats:** never the same attack three times in a row.
- **Charge only on open ground:** it won’t start a Charge that would run into lava, a drop or deep water; it walks instead.
- **Spawn protection:** while Reina is protected after a checkpoint, it only walks.

### Below 30% health

- Charge tell 24 frames instead of 36, and 15% faster.
- Earthquake Stomp sends a second, smaller wave.
- It decides every 32 frames instead of 40.

### Defeat

It sags, groans and rolls onto its side, armour plates loose. It stays on the ground for a moment and then fades out.

## Art needed

Every move needs 12 or more drawings at one scale, feet on one baseline, with a manifest, following `ART-PIPELINE.md`. Draw it facing right; the game mirrors it. The plates are drawn as separate layers so each can crack and come off.

| Art | Notes |
| --- | --- |
| Idle | Slow breathing, head sways, tail club rocks (12) |
| Walk | Heavy four-legged walk (12) |
| Turn | Turning around, 40 frames (12) |
| Charge tell | Pawing the ground, snorting dust (12) |
| Charge run | Head down, full gallop (12) |
| Skid | Sliding to a stop after a miss (12) |
| Crash and stun | Hitting a rock, rocking back onto its haunches dazed, belly showing (12 + 12 loop) |
| Rear and stomp | Rising on hind legs, belly showing; the slam (12) |
| Shockwave | Ground ring of dust and cracks travelling out (12) |
| Claw Slash | Forefoot swipe (12) |
| Lunge Slash | Crouch, lunge forward, swipe (12) |
| Tail Slam (paired) | The drake turning and slamming its club 4 times, with Reina pinned under it, grimacing and writhing, drawn together (12 per slam, 4 slams) |
| Slip and fall | Legs splaying on ice, crashing onto its back (12) |
| On its back | Flailing with the belly up (12 loop) |
| Getting up | Rolling over and rising slowly (12) |
| Armour plates | Shoulder, flank and hip plates: whole, cracked, and a broken plate falling and bouncing (12 per plate), plus the scales underneath each |
| Defeat | Sagging, rolling onto its side, fading (12) |
| Effects | Grey “CLANK” spark, gold belly flash, dust trail for Charge |
| Ice sheet | Forming (12), shimmering loop, shattering (12), melting (12) |
| Reina | Flung by Charge and landing knocked down (reuse her knockdown if it fits) |

## Steps for the AI

Do one step per session, check it in the game, and commit it before starting the next.

1. **Art:** draw the idle, walk, turn and defeat sheets with separate plate layers, write the manifest, and pass `python3 tools/check-sprite-sheet.py <manifest>`.
2. **The enemy:** add `dist/stone-drake.js` with a `STONE_DRAKE` table of constants and a `StoneDrake` class: health, walk, turning, body spacing with `meleeBody`, and the armour, belly and plate damage rules. Rename `stonescale-drake` to `stone-drake` in `tools/enemy-roster.json` and the level, and turn on the markers in Skyscale Steppe areas 5 and 6 (moving the area 5 marker to the ground) and in the Volcano’s Ashfall Approach and Embervein Passage.
3. **Attacks:** Charge (with crash and stun), Earthquake Stomp (with its wave), Claw Slash and Lunge Slash, each with its art sheets.
4. **Tail Slam:** the paired art and the pin, with Reina’s inputs locked until the last slam.
5. **Elements:** Storm and the fire and earth resist, using the existing element rule, and the ice sheet with slipping, the belly-up opening and the learning rule.
6. **Tuning:** check the times in Overview with a scripted fight, then play it at `dist/index.html?level=skyscale&checkpoint=<n>` and in the Volcano.

## Tests

Add `tests/stone-drake.test.cjs` and run `node --test tests/*.test.cjs` before every commit.

- Armour hits do ×0.25 and Storm hits ×1.5 anywhere; fire and earth show “RESIST”.
- Belly hits do full damage during each opening (slip, rear, stun) and armour damage outside them.
- A plate cracks at 30 and breaks at 60 damage before the cut, and its third then takes full damage.
- Reina’s hits never cancel, push or stagger any attack.
- A Charge into a rock or the screen edge stuns it for 120 frames; a clean miss only skids.
- The stomp wave misses Reina in the air and hits her on the ground; Earth form keeps her footing.
- Tail Slam starts only when she’s down nearby, lands 4 times, locks her inputs, always finishes, and gives 90 frames of invulnerability.
- Stepping on an ice sheet puts it on its back for 150 frames (180 from a Charge); a second sheet within 600 frames gets stomped instead.
- The sheet won’t form on lava, water, mud or slopes, and only one exists at a time.
- It never uses the same attack three times in a row, and it only walks during spawn protection.
- Reina can’t stand inside it, and her basic attack reaches it from the spacing distance.

## Decided

- A regular enemy, met alone, in Skyscale Steppe and the Volcano.
- Part of the dragon faction.
- Tail Slam always finishes; there’s no break-free.
- It’s stunned after a Charge that hits a rock, wall or the screen edge.
- Its shoulder, flank and hip plates can be broken.
