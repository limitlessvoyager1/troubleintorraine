# Detesta, the Arachnid Queen — AI instructions

Source: Claude Doc "Detesta, the Arachnid Queen — boss brief" (https://claude.ai/artifact/Fa96kPNPT48xfZiDxMGNqQ), 23 December 2026. Concept art: `art-briefs/detesta/concept.png`. Level: Abandoned Mines, `dist/abandoned-mines.js`.

## Overview

Detesta, the Arachnid Queen, is the boss of the Abandoned Mines: a spider-scorpion queen who pins, poisons and cocoons Reina, and whose venom strips away her elemental forms. The fight is about avoiding her grabs and webs, and using ice and fire against her silk.

- **Look:** the concept art is `art-briefs/detesta/concept.png`. The upper body of a pale, grey-violet woman with long white hair, yellow eyes, a ring of red spider eyes on her brow and a spiked black-and-gold crown with spider legs, four arms in black-and-crimson armour with clawed hands drawing silk, set on a huge spider body: eight long armoured legs, two great crimson-edged pincers, a bulbous abdomen with a red hourglass, and a segmented scorpion tail ending in a dripping green venom stinger.
- **Size:** her body stands about twice Reina’s height; her legs span about half the screen. She’s the largest enemy in the mines.
- **Role:** the mines’ boss. She replaces the placeholder “Silk Queen” in The Silk Cathedral (`silk-queen` in `dist/abandoned-mines.js`), whose room is already the boss room.
- **Arena:** The Silk Cathedral, one screen wide, with two climbable walls and a vaulted ceiling she can cross (see Climbing). Egg sacs hang in the corners; strands of old silk hang from the ceiling.
- **Health:** tune it so the fight takes about 2 to 2.5 minutes in Normal form and about 1.5 minutes using Ice form well. The health bar keeps the room’s existing boss bar, renamed DETESTA.
- **Elements:** ice does ×1.5; earth does ×0.5 (like every spider). Fire burns her webs, and Ice form’s Unique freezes them (see Elements). Her venom cancels Reina’s elemental forms, and she goes for it more often when Reina is in Fire or Ice form.

## Venom and other statuses

Her venom is her signature: far worse than the mines’ ordinary poisons, and it takes Reina out of her elemental form.

### Queen’s Venom

- **Given by:** Venom Bite, Grab and Stab, and the Venom Bite that ends Cocoon Execution.
- **Drain:** 1.5% of Reina’s maximum health every second for 10 seconds (15% in all), about three times the rate of the mines’ snake and scorpion poisons.
- **Weakened:** her attack power and movement speed drop by 30% while it lasts.
- **Forms:** it ends her current elemental form at once and returns her to Normal. She can’t change form again until the venom wears off (suggested, so the cancel actually matters).
- **Stacking:** a new dose resets the 10 seconds; it doesn’t stack the drain.
- **Floor** (suggested): the drain alone can’t take her below 10 health, so she always gets a last chance to act.
- **Shown:** a sickly green tint on Reina, green bubbles rising from her, and a VENOM countdown under her health bar (the mines’ existing status label, in green).

### Wrapped (Web Shoot)

- Wrapped in silk from the shoulders down for 120 frames: she can’t move, attack or guard, and takes full damage.
- Pressing buttons breaks her out faster: each press takes 6 frames off (suggested).
- Fire form burns free in 30 frames.

### Cocooned (Cocoon Execution)

- Wound into a cocoon and hung from the ceiling for the whole execution. It can’t be broken out of; it always finishes (see Web Trap and Cocoon Execution).

### Corroded (Acid Spray)

- Reina takes 25% more damage for 8 seconds. Her armour hisses and smokes while it lasts.
- It doesn’t stack; a new spray resets the 8 seconds.

## Climbing

She can leave the floor, run up either wall and hang from the ceiling, so her attacks can come from any angle.

- **Climbing:** she scuttles up a wall in 40 frames and along the ceiling at her walking speed. She can hang upside down anywhere on the ceiling or flat against a wall.
- **From a wall or the ceiling** she only uses the Leaping Slash and Web Shoot, aimed along the line from her to Reina. Everything else needs her on the floor.
- **Leaping Slash from above:** a diving slash along that line, landing where Reina stood when she jumped.
- **Web Shoot from above:** a diagonal shot down at Reina.
- **Warnings:** dust and threads of silk fall from where she clings, and her shadow on the floor grows as she gets ready to drop.
- **Knocked down** (suggested): an ice hit while she’s on a wall or the ceiling makes her lose her grip. She falls, lands on her back and flails for 90 frames, open to full damage.
- **How often:** in phase 1 she climbs about once every 20 seconds; in phase 2 about once every 12 (see AI).

## Attacks

Six regular attacks, each with a clear tell and an opening after it. Damage is a share of Reina’s maximum health. Her hits are boss hits: Reina’s attacks never cancel them.

| Attack | Tell | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- |
| Claw Pincers | Raises both pincers, 18 frames | 0.05 × 3, then 0.07 | Four snaps; the fourth knocks her back | Guard each snap; the fourth breaks a guard | 40 frames |
| Leaping Slash | Crouches low, legs bunched, 24 frames | 0.12 | Both pincers in a cross; knockback | Dodge or guard | 45 frames after landing |
| Web Shoot | Rears up, spinnerets glow, 22 frames | None | Wrapped for 120 frames | Dodge; can’t be guarded | 30 frames |
| Venom Bite | Hisses, fangs bared, 20 frames | 0.08 rush, then 0.18 bite | Rush knocks her down; pinned and bitten; Queen’s Venom | Dodge or guard the rush; a guarded rush stops the bite | 50 frames |
| Grab and Stab | Front legs spread, tail arches high, 26 frames | 0.30 | Held by the ankles and stabbed; Queen’s Venom | Dodge or jump; can’t be guarded | 60 frames |
| Acid Spray | Tail swings forward, stinger drips, 24 frames | 0.08 | Pushed back 260 px; Corroded | Dodge through or get out of its cone | 40 frames |

### Claw Pincers

- Four snaps 16 frames apart, stepping forward 30 px each, so backing away slowly doesn’t escape them.
- The first three can be guarded; the fourth is heavier and breaks a guard (suggested).

### Leaping Slash

- From the floor it covers up to 450 px; from a wall or the ceiling it’s a diving slash along the line to Reina (see Climbing).
- She lands where Reina stood when she leapt, slashing with both pincers.

### Web Shoot

- A ball of silk flies at Reina at 9 px a frame. It can’t be guarded, only dodged.
- If it hits, she’s wrapped (see Venom and other statuses). Detesta follows up straight away with Claw Pincers if Reina is close, or a Venom Bite if she isn’t.
- Fire attacks burn the silk ball out of the air (suggested).

### Venom Bite

- She rushes forward 360 px. If the rush hits, Reina is knocked down and Detesta pins her under her body.
- While she’s pinned, Reina grimaces and struggles, and Detesta delivers a slow, painful bite: 0.18 and Queen’s Venom.
- The rush can be guarded or dodged. A guarded rush takes 0.04 and no pin.
- **Art:** paired art: Detesta pinning Reina and biting (see Art).

### Grab and Stab

- She lunges with her front legs, catches Reina by the ankles and lifts her upside down, then drives her scorpion tail into her chest.
- It does more damage than the Venom Bite (0.30 against 0.26), plus Queen’s Venom. Once caught, it always finishes.
- It can’t be guarded; a dodge or a jump during the lunge avoids it.
- **Art:** paired art: Detesta holding Reina by the ankles and stabbing (see Art).

### Acid Spray

- She swings her tail forward and sprays a cone of green acid 300 px long. It damages Reina, pushes her back 260 px and Corrodes her.
- The acid leaves a hissing puddle for 3 seconds that does 0.01 a second to anyone standing in it (suggested).

## Web Trap and Cocoon Execution

Two special attacks reshape the room with silk. Web Trap tests whether Reina can fight without touching a strand; Cocoon Execution is her super attack.

### Web Trap

1. **Strands:** she fires 6 to 8 strands of web in random directions, each running wall to wall, floor to ceiling or corner to corner. At least one clear path across the floor always remains, with gaps wide enough to fight in.
2. **She leaves:** she climbs up and out through the ceiling.
3. **Reinforcements:** 3 or 4 enemies from the mines drop from the egg sacs to fight Reina: cave spiders and a hollow scorpion (the level’s own enemies).
4. **Touching a strand:** the strand vibrates and twangs, and 40 frames later Detesta drops back in with a power slash along that strand: 0.20 damage. It can’t be guarded or dodged. All strands then fall away, and any enemies still alive stay to fight beside her.
5. **Clearing the wave untouched:** if Reina defeats every reinforcement without touching a strand, the strands fall away and Detesta drops back in normally. She lands dazed for 90 frames, an opening (suggested reward).

- Fire burns a strand away safely with no vibration. A strand frozen by Ice form’s Unique becomes brittle: touching it shatters it silently (see Elements).
- Projectiles pass through strands without touching them; only Reina’s body counts.
- At most once every 40 seconds, and never twice in a row.

### Cocoon Execution (super attack)

Her most dangerous attack, available once she has lost 60% of her health.

1. **Shriek:** she rears up and shrieks for 40 frames: the screen darkens and the egg sacs tremble. That’s the warning.
2. **Silk sweep:** she sprays webs over most of the screen in a fan. Small gaps are left (one near each wall and one in the middle that moves each time), and a dodge through the fan’s edge also escapes.
3. **Caught:** if the webs touch Reina, she’s wound into a cocoon and hauled up to hang from the ceiling.
4. **Barrage:** Detesta leaps up and rakes the cocoon with a furious barrage of claw slashes: 8 slashes of 0.03 (0.24 in all).
5. **Finish:** she drops to the floor with the cocoon and ends with a guaranteed Venom Bite: 0.18 and Queen’s Venom. In all, about 0.42 and the venom.
6. **Missed:** if Reina isn’t caught, the webs on the floor and walls stay as hazards that wrap her if she touches them, and dissolve after 7 seconds untouched. Detesta is winded for 60 frames after the shriek and spray (suggested opening).

- **Cooldown:** 30 seconds after the first use, and 6 seconds shorter after each use, down to a minimum of 12 seconds, so the fight grows more urgent.
- Fire burns the webs, and Ice form’s Unique freezes them brittle, as for the other webs.
- Once caught, the execution always finishes.

## Elements

Ice is her weakness and the best answer to her webs; fire is the other answer to her webs; and her venom fights back by cancelling Reina’s forms.

| Reina’s form | Against Detesta |
| --- | --- |
| Ice | ×1.5 damage; an ice hit knocks her off a wall or the ceiling; Unique freezes webs brittle |
| Fire | Normal damage; fire attacks burn webs and silk balls; Fire form burns out of a wrap in 30 frames |
| Earth | ×0.5 with “RESIST” (every spider resists earth) |
| Normal, Storm, Magnetic | Normal damage |

### Fire against webs

- Any fire attack that touches a web strand, a silk ball or a Cocoon Execution web burns it away. Burning strands give no vibration.
- Reina wrapped in Fire form burns free in 30 frames instead of 120.

### Ice against webs

- Ice form’s Unique freezes every web within 300 px of Reina: they turn white and brittle, and break with a crack when touched or hit, without vibrating or wrapping her.
- Frozen strands shatter on their own after 5 seconds.

### Venom against forms

- Queen’s Venom ends Reina’s current form and blocks changing form until it wears off.
- When Reina is in Fire or Ice form, Detesta doubles the chance of her venom attacks (Venom Bite and Grab and Stab) to cancel the form.
- Her other attacks have no element, so no form resists them.

## AI and phases

She fights in two phases. Phase 2 starts when she has lost 60% of her health, unlocking Cocoon Execution and making her climb more.

### Phase 1 (100% to 40% health)

She decides every 40 frames on the floor, with 30 frames of stalking after each opening. Reactions come first; otherwise she takes the first choice that applies.

**Reactions**

1. Reina is wrapped → Claw Pincers if she’s within 200 px, otherwise Venom Bite.
2. Reina is in Fire or Ice form and venom is off its 8-second cooldown → Venom Bite (60%) or Grab and Stab (40%), at double the usual chance.

**Normal choices**

1. Web Trap is ready (40 seconds since the last) and no reinforcements are alive → Web Trap (20%).
2. Reina is within 220 px → Claw Pincers (40%), Grab and Stab (20%), Acid Spray (20%) or Venom Bite (20%).
3. Reina is 220 to 450 px away → Leaping Slash (35%), Venom Bite (25%), Web Shoot (25%) or Acid Spray (15%).
4. Reina is further away → Web Shoot (40%), climb (20%), or stalk closer.

- **Climbing:** on a wall or the ceiling she decides every 50 frames between Leaping Slash (55%) and Web Shoot (45%), then drops or dives back down.
- **No repeats:** never the same attack three times in a row.
- **Venom cooldown:** at most one venom attack every 8 seconds, so the venom never chains.

### Phase 2 (below 40% health)

- **Unlocks Cocoon Execution:** the first one comes as soon as she enters phase 2 (after her current attack), then on its shrinking cooldown (30, 24, 18, 12 seconds...).
- She climbs about once every 12 seconds instead of 20.
- She decides every 32 frames instead of 40.
- Her shriek on entering phase 2 knocks Reina back 200 px but does no damage (suggested), so it reads clearly as a phase change.

### Openings, at a glance

| Opening | Length |
| --- | --- |
| After Claw Pincers | 40 frames |
| After Leaping Slash | 45 frames |
| After Web Shoot | 30 frames |
| After Venom Bite | 50 frames |
| After Grab and Stab | 60 frames |
| After Acid Spray | 40 frames |
| Knocked off a wall or ceiling by ice | 90 frames on her back |
| Back from Web Trap untouched | 90 frames dazed |
| Cocoon Execution missed | 60 frames winded |

### Fairness

- She never starts an attack while Reina is down or within 30 frames of her getting up, except the Venom Bite’s own pin.
- While Reina is protected after a checkpoint, she only stalks.

### Defeat

She screams, her legs buckle and fold under her, the crown slips, and she collapses into a heap of silk that dissolves. The egg sacs crumble and the remaining spiderlings scatter into the walls.

## Art needed

Every move needs 12 or more drawings at one scale, feet on one baseline, with a manifest, following `ART-PIPELINE.md`. Draw her facing right; the game mirrors her. The concept is from the front, so draw a side view that keeps her look; wall and ceiling poses are the same drawings turned 90° or 180° where that works, with their own sheets where it doesn’t.

| Art | Notes |
| --- | --- |
| Idle and stalk | Breathing, arms drawing silk, legs shifting (12 loop); walking (12 loop) |
| Climb | Up a wall (12), along the ceiling (12 loop), dropping down (12) |
| Claw Pincers | Four snaps (12 per snap) |
| Leaping Slash | Crouch, leap, cross-slash landing (12 each), plus the dive from a wall or ceiling |
| Web Shoot | Rearing and firing (12); the silk ball in flight (12 loop) |
| Venom Bite (paired) | The rush (12); Detesta pinning Reina and biting, with Reina grimacing and struggling, drawn together (12 + 12) |
| Grab and Stab (paired) | The lunge (12); Detesta holding Reina upside down by the ankles and stabbing her with the tail, drawn together (12 + 12) |
| Acid Spray | Tail swing and spray (12); the acid cone (12) and puddle (12 loop) |
| Web Trap | Firing strands (12); strands (still, vibrating, burning, frozen, shattering, 12 each); leaving through the ceiling (12); the power-slash return (12) |
| Cocoon Execution (paired) | Shriek (12); silk spray (12); Reina wound into a cocoon and hauled up (12); the claw barrage on the hanging cocoon (12 loop); the drop and finishing bite (12) |
| Hit and phase change | Flinch (12), knocked off a wall onto her back (12 + 12 loop), the phase 2 shriek (12) |
| Defeat | Buckling, collapsing, dissolving into silk (12) |
| Reina | Wrapped in silk (12 loop) and breaking out (12); envenomed tint and bubbles; corroded smoke |

## Steps for the AI

Do one step per session, check it in the game, and commit it before starting the next.

1. **Art:** draw the side-view idle, stalk, climb, hit and defeat sheets, write the manifest, and pass `python3 tools/check-sprite-sheet.py <manifest>`.
2. **The boss:** add `dist/detesta.js` with a `DETESTA` table of constants and a `Detesta` class: health, stalking, climbing the walls and ceiling, the phases and the boss bar. Replace `silk-queen` in The Silk Cathedral with `detesta` in `dist/abandoned-mines.js` and `tools/enemy-roster.json`.
3. **Statuses:** Queen’s Venom (drain, weakening, form cancel and lock, floor), Wrapped, Corroded, and their on-screen signs.
4. **Floor attacks:** Claw Pincers, Leaping Slash (floor and from above), Web Shoot and Acid Spray.
5. **Paired attacks:** Venom Bite and Grab and Stab, with their paired art.
6. **Web Trap:** strands, leaving, reinforcements from the egg sacs, vibration and the power-slash return, and the untouched return.
7. **Cocoon Execution:** shriek, silk sweep, cocoon, barrage, finishing bite, missed webs dissolving after 7 seconds, and the shrinking cooldown.
8. **Elements:** ice weakness and knock-down, fire burning webs and wraps, Ice form’s Unique freezing webs, and the venom bias against Fire and Ice form.
9. **Tuning:** check the times in Overview with a scripted fight, then play it at `dist/index.html?level=mines&checkpoint=<n>` (the Silk Cathedral’s checkpoint).

## Tests

Add `tests/detesta.test.cjs` and run `node --test tests/*.test.cjs` before every commit.

- Queen’s Venom drains 1.5% a second for 10 seconds, can’t take her below 10 health, cuts attack and speed by 30%, ends her form and blocks a new one until it wears off; a second dose resets the time without stacking.
- Claw Pincers snaps four times; the first three can be guarded and the fourth breaks a guard.
- Web Shoot can’t be guarded, a dodge avoids it, it wraps her for 120 frames, presses shorten it, and Fire form burns free in 30.
- A guarded Venom Bite rush takes 0.04 and doesn’t pin; a hit pins her and the bite gives venom.
- Grab and Stab can’t be guarded, always finishes once caught, and does more than the Venom Bite.
- Acid Spray pushes 260 px and Corrodes her for 8 seconds (+25% damage taken).
- Web Trap always leaves a clear path; touching a strand brings the unblockable, undodgeable slash; clearing the wave untouched brings her back dazed; fire and frozen strands never vibrate.
- Cocoon Execution starts only below 40% health, always finishes once caught, and its cooldown goes 30, 24, 18, 12 and stays at 12; missed webs dissolve after 7 seconds untouched.
- Ice does ×1.5, earth ×0.5, and ice knocks her off a wall or the ceiling; venom attacks are twice as likely in Fire or Ice form, at most once every 8 seconds.
- She never attacks Reina while she’s down or just getting up, never uses the same attack three times in a row, and only stalks during spawn protection.

## Decided

- Detesta, the Arachnid Queen: the boss of the mines, weak to ice.
- Attacks: Claw Pincers, Leaping Slash, Web Shoot, Venom Bite, Grab and Stab, Acid Spray, Web Trap and Cocoon Execution, as described.
- Venom: faster drain, 30% less attack and speed, and it cancels elemental forms.
- Fire burns webs; Ice form’s Unique freezes them brittle.
- She climbs walls and the ceiling and attacks from any angle with Leaping Slash and Web Shoot.
- All suggestions are kept (the items marked suggested above are decided): the Silk Cathedral as her room, the form lock and health floor on the venom, mashing out of a wrap, the guard-breaking fourth snap, the acid puddle, fire burning silk balls, the ice knock-down from walls, the dazed return after an untouched Web Trap, the winded opening after a missed Cocoon Execution, the venom cooldown, the phase 2 shriek, and the specific numbers.
