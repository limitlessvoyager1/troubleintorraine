# Emreldon — AI instructions

Source: Claude Doc "Emreldon — enemy brief" (https://claude.ai/artifact/QZ6QZMSLkeKqXd9TXBz548), 23 December 2026. Concept art: `art-briefs/emreldon/concept.png`. Level: `art-briefs/skyscale-steppe.md`.

## Overview

Emreldon is the dragon faction’s duelist: a winged, upright dragon that fights Reina up close and at her own height with its wings, its hands and the wind. The other dragons are beaten by dodging; Emreldon is beaten by outplaying it.

- **Look:** the concept art is `art-briefs/emreldon/concept.png`. A tall, lean, upright dragon with an athlete’s build: emerald-green scales edged in silver, a pale silver chest and belly, two swept-back silver horns and a silver crest, clawed hands with silver talons, digitigrade legs, huge teal wings with glowing membranes and silver claws at the wrists, and a long tail ending in a silver fin.
- **Size:** about one and a half times Reina’s height standing; wingspan about four times her height.
- **How it differs from the other dragons:**

| Dragon | Job | What Reina has to do |
| --- | --- | --- |
| Steppe Runner | Pack hunter: speed and bites | Keep track of several attackers |
| Stone Drake | Tank: armour, unstoppable attacks | Wait for the belly openings |
| Gilded Wyvern | Air artillery: beams and orbs from out of reach | Dodge from range, then knock it down |
| Emreldon | Duelist: hands, wings, counters and wind, always within reach | Read its stances and stop mashing |

- **Tells:** stances and body language, not glowing mouths, so it reads differently from the beam dragons at a glance.
- **Role:** a regular enemy, met alone or with a few drakelings. Tune its health so one takes 18 to 22 seconds in Normal form and 12 to 14 seconds in Earth form.
- **Faction:** dragon faction. Roster id `emreldon`.
- **Where:** one at a time, scattered through Skyscale Steppe: Windswept Steppe (area 1), Steaming Fields (area 3), Bone Hollow (area 4, before the mini-boss, using the ribs as ledges) and Ashrise Ridge (area 6). Add an `emreldon` spawn point to each.
- **Elements:**
  - Wind. Its attacks have no damage element, but its gusts push and pull.
  - **Earth** does ×1.5, breaks its Counter Stance and knocks it out of a hover (see Attacks). Earth form is also too heavy for its Shoulder Grab to lift and is pushed and pulled half as far by its winds.
  - **Storm** (suggested): ×0.5 with “RESIST”, since it rides the same winds.
  - Every other element does normal damage.

## Movement

It uses its wings to move, not to escape: it stays at Reina’s height and within her reach, and makes her work to pin it down.

- **Hover-step:** it drifts 20 to 40 px off the ground with slow wing beats, at about Reina’s walking speed. Her ground attacks reach it normally.
- **Footsies:** it likes 250 to 350 px from Reina, stepping in and out of that range rather than standing still.
- **Wing Hop** (suggested): a 40-frame hop up and over Reina to land 200 px on her other side, used when she’s backed it toward an edge or after its Counter Stance drops. No damage; it just switches sides.
- **Earth grounds it:** an earth hit while it’s hovering knocks it down onto its feet, staggered for 50 frames and unable to hover for 3 seconds. After the stagger it keeps fighting on foot at 60% speed; a second earth hit while it’s grounded only makes it flinch. Hit reactions: every landed hit flashes it white and jolts it; when it isn’t attacking it also flinches (14 frames, pushed back 16 px and tilted away). After eight flinches in 4 seconds, while its Counter Stance is cooling down and it isn’t grounded, it bursts free with a Wind Vortex blast, so it can’t be pinned in hit stun forever.
- **Riding the Steppe winds** (suggested): when one of the level’s wind gusts is blowing, it moves 30% faster with the wind and 30% slower against it, and its Gale Dash goes 50% further with the wind behind it. Reina’s Gale Turn (Storm form) can turn the gust against it.
- **Never hits her while she’s down:** while Reina is knocked down and for 30 frames after she gets up, it backs off to 300 px and doesn’t start an attack.
- **Bounds:** it stays inside the screen; in Bone Hollow it can stand on the rib ledges.

## Attacks

It has five attacks, each with a clear stance as its tell and an opening after. Damage is a share of Reina’s maximum health. Unlike the Stone Drake, a hit on it during the tell of the Wing Combo or Gale Dash staggers it and cancels the attack; Shoulder Grab and Wind Vortex can’t be interrupted.

| Attack | Tell | Reach | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- | --- |
| Wing Combo | Draws both wings back, 16 frames | 170 px | 0.06, 0.06, then 0.10 | Last hit knocks her back | Guard or parry each hit; watch the varied rhythm | 35 frames, wings folding |
| Shoulder Grab | Crouches low, hands open, wings flared, 20 frames | Lunges 220 px | 0.16 | Lifted, thrown down, knocked down | Dodge or jump; can’t be guarded | 40 frames after landing |
| Counter Stance | Wings crossed in front, still, eyes glinting | Its front | 0.12 riposte | Catches her melee hit and strikes back | Don’t hit it: wait, or use earth | 30 frames after the stance drops |
| Gale Dash | Leans forward, wind gathering behind it, 14 frames | Rushes 420 px | 0.08, then 0.10 follow-up | Shoves her back; Claw Rush if she’s close | Dodge through it, or guard | 30 frames skidding if it misses |
| Wind Vortex | Wings spread wide, air swirling to its chest, 24 frames | 500 px | None or 0.04 | Pulls her in, or blasts her away | Walk or dodge against the pull; brace for the blast | 40 frames, wings drooping |

### Wing Combo

- Up to three wing strikes: left wing, right wing, then both wings swept together. The first two do 0.06, the last 0.10 with a knockback of 120 px.
- **Varied rhythm:** it picks one of three strings, so Reina can’t guard on timing alone:
  1. Three hits, 14 frames apart.
  2. Two hits, then stops (it may follow with a Shoulder Grab on a guarding Reina).
  3. Two hits, a 20-frame pause, then the third.
- Each hit can be guarded (half damage) or parried (no damage). A parry on any hit ends the string and staggers it for 30 frames.
- Below 30% health it always does all three.

### Shoulder Grab

- It lunges low and fast (220 px in 16 frames) with its hands out. If it reaches her, it clutches her shoulders, beats its wings and flies straight up 260 px over 40 frames, then hurls her down: 0.16, a bounce and a knockdown.
- It can’t be guarded, so it’s its answer to a Reina who blocks everything. A dodge or a jump during the lunge avoids it.
- Once she’s caught it always finishes; her inputs are ignored until she hits the ground.
- **Earth form is too heavy:** it grips her, strains, and can’t lift her. It lets go and staggers for 60 frames, a big opening.
- It lands 80 px from where she fell and stays still for 40 frames before moving.
- **Art:** paired art: Emreldon holding Reina by the shoulders and rising, then the throw (see Art).

### Counter Stance

- It crosses its wings in front of its body and holds still for up to 90 frames.
- **If Reina hits it with a melee attack:** it catches the blow (no damage, a ringing spark), then ripostes at once with a wing slash: 0.12 and a knockback. This can’t be guarded, because she’s mid-attack.
- **Beating it:**
  - Wait: when the stance drops, it’s open for 30 frames.
  - Earth: an earth hit breaks the stance, takes ×1.5 damage and staggers it for 60 frames.
  - Projectiles bounce off its wings harmlessly and don’t trigger the riposte.
- It only uses the stance after Reina has landed three or more hits within 2 seconds (it reads mashing), at most once every 6 seconds.

### Gale Dash

- It leans forward, wind gathers behind it, and it rides the burst forward 420 px in 28 frames, faster than Reina can run.
- Hitting her on the way: 0.08 and a shove of 80 px. If it ends within 160 px of her, it follows with a Claw Rush: two fast claw swipes, 0.05 each (0.10 in all), guardable.
- A dodge passes through it. If the dash misses, it skids for 30 frames: the opening.
- It’s also how it closes distance when Reina hangs back.

### Wind Vortex

- It spreads its wings, then either pulls or blasts for 60 frames, chosen by what it wants next:
  - **Pull:** air rushes toward it, dragging Reina toward it at 3 px a frame. She can walk against it slowly or dodge out. When she arrives within 170 px, it moves straight into a Wing Combo or a Shoulder Grab.
  - **Blast:** a burst of wind knocks her away 300 px, with 0.04 damage. It uses this when she’s crowding it, and aims her toward hazards when there are any (steam vents, burning grass, a drop).
- Earth form is pulled and pushed half as far.
- Leaves of grass and dust stream along the wind, so the direction is easy to read.

## AI and behaviour

It fights by reading Reina: it answers mashing with the Counter Stance, guarding with the Shoulder Grab, and hanging back with the Gale Dash or the Pull.

### Decisions

It decides every 36 frames, with 30 frames of footsies after each opening ends. Reactions are checked every frame first; otherwise it takes the first normal choice that applies.

**Reactions (every frame)**

1. Reina is down, or got up less than 30 frames ago → back off to 300 px; no attack.
2. Reina has landed three or more hits within 2 seconds and the stance is off cooldown → Counter Stance.
3. Reina has guarded two of its hits in a row and is within 220 px → Shoulder Grab.

**Normal choices**

1. Reina is more than 400 px away → Gale Dash (50%) or Wind Vortex, pull (30%); otherwise step closer.
2. Reina is 170 to 400 px away → Gale Dash (35%), Shoulder Grab (25%) or step in for a Wing Combo (25%).
3. Reina is within 170 px → Wing Combo (45%), Shoulder Grab (25%) or Wind Vortex, blast (15%); a blast goes to 40% when there’s a hazard behind her.
4. It’s backed within 150 px of an edge or a wall → Wing Hop over her.
5. Otherwise → footsies.

- **No repeats:** never the same attack three times in a row.
- **Spawn protection:** while Reina is protected after a checkpoint, it only does footsies.
- **Several in one area:** only one Emreldon is ever active at a time; the next one lands from the sky when the last is defeated.

### Below 30% health

- Wing Combo always does all three hits.
- Gale Dash always follows with the Claw Rush if it ends near her.
- It decides every 28 frames instead of 36.

### Openings, at a glance

| Opening | Length |
| --- | --- |
| After Wing Combo | 35 frames |
| After a parried Wing Combo hit | 30 frames staggered |
| After Shoulder Grab | 40 frames after landing |
| Shoulder Grab on Earth form | 60 frames staggered |
| Counter Stance dropping | 30 frames |
| Counter Stance broken by earth | 60 frames staggered |
| Gale Dash missing | 30 frames skidding |
| After Wind Vortex | 40 frames |
| Knocked out of a hover by earth | 50 frames staggered |

### Defeat

It drops to one knee, its wings sag and fold around it, and it fades out in a swirl of leaves.

## Art needed

Every move needs 12 or more drawings at one scale, feet on one baseline (hover poses keep the baseline and lift the body), with a manifest, following `ART-PIPELINE.md`. Draw it facing right; the game mirrors it. The concept shows it from the front, so draw a side view that keeps its build, colours and wing shape.

| Art | Notes |
| --- | --- |
| Hover-step | Slow wing beats, drifting forward and back (12 loop each way) |
| Wing Hop | Up, over and landing (12) |
| Hit and stagger | Flinch (12), staggered (12 loop), knocked out of a hover (12) |
| Wing Combo | Left wing, right wing, both wings together (12 each) |
| Shoulder Grab (paired) | Crouch and lunge (12); Emreldon holding Reina by the shoulders and rising (12); the throw down (12), drawn together with Reina; the strain and let-go against Earth form (12) |
| Counter Stance | Crossing the wings (12), holding (12 loop), catching a blow (12), riposte (12), dropping the stance (12) |
| Gale Dash | Lean and gather (12), dash (12 loop), skid (12), Claw Rush (12) |
| Wind Vortex | Wings spreading (12), pull loop (12), blast (12), drooping after (12) |
| Defeat | Dropping to one knee, wings folding, fading (12) |
| Effects | Wind lines and streaming grass and dust for the dash and the vortex (12 loop each way); the ringing spark when it catches a blow; leaves swirling on defeat |
| Reina | Thrown down from the grab and bouncing (part of the paired art); pulled by the vortex (lean against the wind, 12 loop) |

## Steps for the AI

Do one step per session, check it in the game, and commit it before starting the next.

1. **Art:** draw the side-view hover-step, Wing Hop, hit and stagger, and defeat sheets, write the manifest, and pass `python3 tools/check-sprite-sheet.py <manifest>`.
2. **The enemy:** add `dist/emreldon.js` with an `EMRELDON` table of constants and an `Emreldon` class: hovering, footsies, Wing Hop, staying off a downed Reina, earth grounding, and the spawn points in Skyscale Steppe areas 1, 3, 4 and 6 (one active at a time). Add `emreldon` to `tools/enemy-roster.json`.
3. **Wing Combo and Gale Dash:** with the three strings, the Claw Rush follow-up and their art.
4. **Counter Stance:** the mashing read, the catch and riposte, earth breaking it and projectiles bouncing off.
5. **Shoulder Grab:** the paired art, the lift and throw, and Earth form being too heavy.
6. **Wind Vortex and the Steppe winds:** pull and blast, aiming her at hazards, Earth form halving them, and riding the level’s gusts.
7. **Tuning:** check the times in Overview with a scripted fight, then play it at `dist/index.html?level=skyscale&checkpoint=<n>`.

## Tests

Add `tests/emreldon.test.cjs` and run `node --test tests/*.test.cjs` before every commit.

- Its hover keeps it within reach of Reina’s ground attacks.
- Earth does ×1.5, Storm ×0.5 with “RESIST”, others normal; an earth hit knocks it out of a hover and stops it hovering for 3 seconds.
- The Wing Combo’s three strings have the listed timings, each hit can be guarded or parried, and a parry ends the string.
- A hit during the Wing Combo or Gale Dash tell cancels it; Shoulder Grab and Wind Vortex carry on.
- The Shoulder Grab can’t be guarded, a dodge or jump avoids it, it always finishes once she’s caught, and it can’t lift Earth form.
- The Counter Stance starts only after three hits within 2 seconds, at most once every 6 seconds; a melee hit into it does no damage and draws the riposte; earth breaks it; projectiles bounce off.
- The Gale Dash covers 420 px in 28 frames, shoves on contact, follows with the Claw Rush only within 160 px, and skids for 30 frames on a miss.
- The Pull drags her at 3 px a frame and the Blast pushes her 300 px; Earth form gets half of each.
- It never starts an attack while she’s down or within 30 frames of her getting up.
- Only one Emreldon is active at a time, it never uses the same attack three times in a row, and it only does footsies during spawn protection.

## Decided

- Named Emreldon; a wind dragon, weak to earth.
- A few of them are scattered through Skyscale Steppe.
- Attacks: Wing Combo, Shoulder Grab (lift and throw), Counter Stance, Gale Dash with a close follow-up, and Wind Vortex that pulls or blasts.
- Suggested and open to change: the Storm resist, the Wing Hop, riding the Steppe winds, Earth form being too heavy to lift, the varied Wing Combo rhythm, the guard-breaking Shoulder Grab, and backing off a downed Reina.
