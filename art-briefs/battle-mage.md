# Battle Mage and Aether Hawk — AI instructions

Source: Claude Doc "Battle Mage and Aether Hawk — enemy brief" (https://claude.ai/artifact/8pohXz83oLoVGAvGmpwrsn), 24 December 2026. Concept art: `art-briefs/battle-mage/concept.png`. Faction: battle elves (not placed until the faction system exists). See also `art-briefs/battle-elf-warrior.md`.

## Overview

The Battle Mage is the battle elves’ spellcaster: fragile, but dangerous at range, protected by a barrier only Reina’s Normal form cracks easily. The Aether Hawk is a fast magical bird mount that is hard to catch.

- **Names:** both are placeholders. Roster ids `battle-mage` and `aether-hawk`.
- **Faction:** battle elves. Like the other faction enemies, both wait for the faction system and aren’t placed in a level yet.
- **Look:** the concept art is `art-briefs/battle-mage/concept.png`.
  - **Mage:** a dark-skinned elf woman with long white hair in a braid, pointed ears and a gold circlet, in green armour with gold leaf patterns, a red scarf and sash, a spellbook at her hip, and a gold staff topped by a thorned ring holding a crystal gem. Blue-white magic gathers in her free hand.
  - **Hawk:** a huge eagle-like bird with a white head, chest and belly, a hooked gold beak and glowing teal eyes, deep blue and green wings edged with gold crescent markings, long teal tail plumes ending in glowing diamond gems, gold talons, a gold crest piece on its brow, and a saddle and green harness with a teal gem on the breast.
- **Riders and mounts:** any battle elf (the Battle Elf Warrior, the Battle Mage, or the Battle Elf Archer who rode the Terror-dactyl) can be riding any battle-elf mount (the Bulwark Hippo, the Terror-dactyl or the Aether Hawk), chosen at random when the encounter starts. The mount always uses its own attacks; the rider attacks from its back with his or her own weapon (see The mage while mounted, and the warrior’s brief).
- **Mounts stay down:** a knocked-out mount never wakes up; the rider fights on alone.
- **Role:** a regular faction encounter: mount, then rider. Tune it so the whole encounter takes about 35 to 45 seconds; the mage on foot alone about 15 to 20.
- **Elements:**
  - **Hawk:** fire and earth do ×1.5.
  - **Mage:** no elemental strengths or weaknesses of her own; her barrier has its own rules (see The barrier). Her staff combo can carry any element.

## The mount: Aether Hawk

It flies fast around the whole screen and is hard to catch; its rider casting is what slows it down. Damage is a share of Reina’s maximum health.

| Attack | Tell | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- |
| Crescent Volley | Wings flare, crescents glow along them, 16 frames | 0.05 each | 3 teal crescents, in a fan or all aimed at Reina | Guard or dodge | None (it keeps flying) |
| Talon Strike | Screech, its shadow rushes in, 22 frames | 0.11 | A diving rake with its talons; knockback | Dodge, or be out of its path | 40 frames climbing slowly, low enough to hit |

### Flight

- It loops and swoops around the whole screen at about 340 px a second, cruising 220 to 280 px above the ground: out of reach of Reina’s standing attacks, within reach of well-timed jumping attacks.
- It never hovers still except when its rider casts (see The mage while mounted).
- Its shadow on the ground shows where it is and grows as it comes low.

### Fire and earth

- Fire and earth hits do ×1.5.
- A fire or earth hit while it’s slowed (rider casting, or climbing after a Talon Strike) staggers it for 30 frames, so a good hit can chain into more.

### Brought down

- At zero health it tumbles out of the sky and crashes, knocked out. It stays down for the rest of the encounter.
- Its rider leaps clear and lands 150 px away (see each rider’s brief).

## The mage while mounted

She casts from the mount’s back, on whichever mount she rides; every cast makes the mount slow down and come lower, and that’s Reina’s chance to hit it.

- **Casting slows the mount:** while she casts, the mount slows to a near hover (or a walk, on the Bulwark Hippo) for 60 to 90 frames. A flying mount drops to about 150 px, within reach of jumping attacks.
- **Sky Lightning:** she raises her staff; 3 glowing marks appear on the ground around Reina, and 30 frames later lightning strikes each one: 0.10 and a 30-frame stun. Moving off the marks avoids it. While Reina is stunned, the mount follows up with an attack only 20% of the time; otherwise nothing hits her until the stun ends. Cast time 90 frames.
- **Explosive Spheres:** she lobs 3 small magic spheres from her staff that burst where they land, with a 70 px blast: 0.06 each. They’re slower and easier to read than the hawk’s crescents. Cast time 60 frames.
- **Her own safety:** while mounted she has no barrier; the mount is the target, and hits on her pass to the mount.
- She casts about once every 4 seconds, alternating with the mount’s own attacks, never at the same moment as them.

## The mage on foot

On foot she keeps her distance and fights with spells; she has low health and weak defence, so her barrier and her blink are what keep her alive.

| Move | Tell | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- |
| Explosive Orbs | Staff thrust forward, gem glowing, 18 frames | 0.06 each | A burst of 3 orbs that explode on contact, 70 px blast | Dodge, or get out of the blasts | 30 frames |
| Elemental Staff Combo | Gem flashes its element’s colour, 14 frames | 0.05, 0.05, 0.08 | Three strikes; the element adds its effect | Guard or dodge | 35 frames |
| Lightning Wave | Staff swept low along the ground, 30 frames | 0.10 | A row of bolts marching across the screen | Dodge through as the row passes, or jump between bolts | 45 frames |
| Centre Strike | Staff raised to the sky, clouds gathering, 50 frames | 0.18 | A huge bolt in the middle of the screen that explodes | Get to either edge of the screen | 60 frames |
| Blink | Flickers, 8 frames | None | Teleports 300 px away from Reina | — | None |

### Elemental Staff Combo

- **Choosing the element:** never the element of Reina’s current form (Reina resists her own element). If Reina is in Normal form, the element is random.
- **The gem shows it:** the crystal on her staff glows the chosen element’s colour from the start of the tell to the end of the combo: red for fire, pale blue for ice, yellow for storm, brown-gold for earth, violet for magnetic.
- **Effects on a hit:** fire burns briefly; ice slows Reina for 2 seconds; storm stuns for 20 frames; earth knocks her down on the third strike; magnetic disables her sword for 1.5 seconds (as Chromashade’s magnetic attacks do).
- Each strike can be guarded (half damage, no effect) or parried.

### Lightning Wave

- Six bolts strike in a row across the screen, 90 px apart and 8 frames after each other, starting from her side. Each spot glows for 12 frames before its bolt lands.
- A dodge through the row as it passes avoids it; so does a jump timed between two bolts.

### Centre Strike

- A bolt the width of a third of the screen hits the middle and explodes. The outer thirds of the screen are safe.
- Its long tell is the warning: she only uses it when Reina is near the middle.

### Blink

- When Reina gets within 120 px and her barrier is down, she blinks 300 px away (never off-screen or into a hazard), at most once every 5 seconds. While the barrier is up she doesn’t blink: she relies on the barrier, so the fight becomes break the barrier, then corner her.
- If she’s cornered with the blink cooling down, she uses the staff combo.

### Defeat

Her staff’s gem cracks and dims; she sinks to her knees and fades out in a swirl of blue sparks. The knocked-out mount fades with her.

## The barrier

On foot she shields herself with a barrier that blocks elements well but breaks fast under Reina’s Normal form, so players have to switch back to Normal to crack it.

- **When:** she first raises it 7 seconds after she lands on foot (40-frame cast: she plants her staff and a dome flickers into place). After it breaks, it’s back 12 seconds later.
- **Invisible until struck:** it can’t be seen while up; every hit makes it shimmer into view for a moment, with cracks showing as it weakens.
- **Protection:**
  - Elemental attacks (Fire, Ice, Storm, Earth and Magnetic form) do 75% less damage to her while it’s up.
  - Normal-form attacks aren’t reduced: they hit her for full damage.
  - It gives limited armour: light hits don’t make her flinch.
- **Breaking it:** it has a strength of 100.

| Hit | Takes off |
| --- | --- |
| Normal-form hit | 17 (about 6 hits) |
| Elemental hit | 5 (about 20 hits) |

- **When it breaks:** it shatters with a flash; she staggers for 60 frames (an opening), and the 12-second cooldown starts.
- **Shown:** a faint ring of light at her feet while it’s up, so players can tell it’s there between hits.

## AI

### Mounted on the Aether Hawk

- The hawk decides every 40 frames: Crescent Volley (45%) when Reina is 250 px or more away, Talon Strike (40%) when she’s on the ground, otherwise keep looping.
- The rider casts about once every 4 seconds, between the hawk’s attacks: Sky Lightning (50%) or Explosive Spheres (50%). Each cast slows the mount (see The mage while mounted).
- Never the same attack three times in a row.

### On foot

She decides every 40 frames. Reactions come first:

**Reactions**

1. Reina is within 120 px, the barrier is down and the blink is ready → Blink away.
2. Reina is within 120 px and the blink can’t be used (cooling down, or the barrier is up) → Elemental Staff Combo.
3. 7 seconds on foot have passed (first time) or the cooldown is over, and the barrier is down → raise the barrier.

**Normal choices**

1. Reina is near the middle third of the screen → Centre Strike (25%).
2. Reina is on the ground and 200 px or more away → Lightning Wave (35%) or Explosive Orbs (40%).
3. Otherwise → step back toward 300 px.

- She keeps about 300 px from Reina whenever she can.
- Neither mount nor rider attacks while Reina is down or within 30 frames of her getting up; while Reina is protected after a checkpoint, they only move.

### Openings, at a glance

| Opening | Length |
| --- | --- |
| Hawk: rider casting | 60–90 frames, low |
| Hawk: after Talon Strike | 40 frames, low |
| Hawk: fire or earth stagger while slowed | 30 frames |
| Mage: after Explosive Orbs | 30 frames |
| Mage: after Staff Combo | 35 frames |
| Mage: after Lightning Wave | 45 frames |
| Mage: after Centre Strike | 60 frames |
| Mage: barrier shattered | 60 frames staggered |

## Art needed

Every move needs 12 or more drawings at one scale with a manifest, following `ART-PIPELINE.md`. Draw both facing right. Flying moves share one centre point. Each rider needs a mounted set for each mount; start with the mage on the hawk.

| Art | Notes |
| --- | --- |
| Hawk: fly and swoop | With rider (12 loop each) |
| Hawk: slowed hover | While the rider casts (12 loop) |
| Hawk: Crescent Volley and Talon Strike | (12 each); crescent projectile (12 loop) |
| Hawk: hit, stagger and crash | (12 each), knocked out (12 loop) |
| Mage mounted | Sky Lightning cast (12), Explosive Spheres cast (12), leap clear (12) |
| Mage on foot | Idle (12 loop), walk (12), Explosive Orbs (12), Staff Combo (12 per strike, gem in five colours), Lightning Wave (12), Centre Strike (12), Blink out and in (12 each), barrier cast (12), staggered (12), hit (12), defeat (12) |
| Effects | Sky Lightning marks and bolts, spheres and orbs with their blasts, lightning wave bolts, the centre bolt and explosion, the barrier shimmer, cracks and shatter, the ring at her feet |

## Steps for the AI

Both wait for the faction system: build and test them, but don’t place them in a level.

1. **Art:** the hawk’s fly, slowed hover and knocked-out sheets with the mage, and the mage’s on-foot idle, walk and hit sheets.
2. **The hawk:** `dist/aether-hawk.js` with an `AETHER_HAWK` table: flight, Crescent Volley, Talon Strike, fire and earth stagger, crash.
3. **Mounting:** a shared battle-elf mount system: any rider on any mount, chosen at random; the rider’s mounted attacks slow the mount; mounts stay knocked out.
4. **The mage on foot:** `dist/battle-mage.js` with a `BATTLE_MAGE` table: orbs, the Staff Combo with its element choice and gem colour, Lightning Wave, Centre Strike, Blink.
5. **The barrier:** timing from landing, 75% against elements, full Normal-form damage, strength and shatter, cooldown, shimmer and ring.
6. **Roster and tuning:** add `battle-mage` and `aether-hawk` to `tools/enemy-roster.json` as faction enemies, then check the encounter time with a scripted fight in a test-only arena.

## Tests

Add `tests/battle-mage.test.cjs` and run `node --test tests/*.test.cjs` before every commit.

- The hawk takes ×1.5 from fire and earth, and a fire or earth hit while it’s slowed staggers it for 30 frames.
- Every cast slows the mount for its cast time and brings a flying mount down to about 150 px.
- Any rider can be on any mount, and a knocked-out mount never wakes up.
- The Staff Combo never uses Reina’s current element, is random in Normal form, and the gem shows the chosen colour.
- The Lightning Wave’s bolts are 90 px and 8 frames apart, each marked 12 frames ahead; the Centre Strike leaves the outer thirds safe.
- She blinks only while her barrier is down, at most once every 5 seconds, never off-screen or into a hazard. After a Sky Lightning stun the mount follows up 20% of the time and otherwise holds off until the stun ends. The magnetic staff combo disables the sword for 1.5 seconds.
- The barrier first rises 7 seconds after she lands; it cuts elemental damage by 75% and Normal-form damage not at all; 6 Normal hits or 20 elemental hits break it; it staggers her for 60 frames and comes back after 12 seconds.
- Nobody attacks while Reina is down or just getting up.

## Decided

- Placeholder names; battle elves faction; waits for the faction system.
- Any battle elf can ride any battle-elf mount, attacking from it with their own weapon; mounts stay knocked out.
- The barrier counter starts when she lands; 75% reduction against everything except Normal-form attacks.
- Staff element: never Reina’s current element; random when Reina is in Normal form.
- Kept: the hawk’s fire and earth stagger, the blink, the barrier shatter stagger, and the magnetic sword-disable. Tuned after the difficulty review: a 20% follow-up chance on a stunned Reina, a 1.5-second sword disable, and no blinking while the barrier is up.
