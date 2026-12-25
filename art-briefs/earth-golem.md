# Earth Golem — AI instructions

Source: Claude Doc "Earth Golem — enemy brief" (https://claude.ai/artifact/DugrCCkg5fFN3grg9Eq9m7), 24 December 2026. Concept art: `art-briefs/earth-golem/concept.png`. Faction: Stoneborne (not placed until the faction system exists).

## Overview

The Earth Golem is a Stoneborne heavy hitter: a walking hill of stone with a sledgehammer. Its attacks can’t be interrupted and hit hard, but every one ends in a slow recovery, so the fight is about dodging the big swing and punishing the recovery.

- **Name:** “Earth Golem” for now. Roster id `earth-golem`.
- **Faction:** Stoneborne, with the Axe Dwarf and the Troll. Like the other faction enemies, it waits for the faction system and isn’t placed in a level yet.
- **Look:** the concept art is `art-briefs/earth-golem/concept.png`. A massive golem of cracked grey stone blocks, moss, ferns and roots growing over its shoulders and a crown of stone pillars, glowing amber eyes in a blocky head, a glowing amber crystal core in its chest with amber light seeping through the cracks, huge stone fists, and a stone sledgehammer bound in riveted iron bands on a wooden haft.
- **Size:** about twice Reina’s height; its hammer head is as big as she is.
- **Not the Ice Golem:** Frostspire’s Ice Golem is a different enemy; this one is earth and uses a weapon.
- **Role:** an elite Stoneborne enemy, met alone or leading a few Axe Dwarves and Trolls. It has an elite health bar with its name. Tune its health so one takes about 40 to 50 seconds in Normal form and about 30 seconds in Storm form.
- **Elements:**
  - **Storm (wind)** does ×1.5.
  - **Fire and earth** do ×0.5 and show “RESIST”.
  - **Ice** does normal damage; Ice form’s Unique slows it (see Ice, magnetism and its core).
  - **Magnetic** does normal damage; magnetic attacks can freeze it briefly.
  - Its attacks have no element.

## Attacks

Four attacks, all armoured: Reina’s hits during them do damage but never interrupt, push or stagger it. Each one ends in a slow recovery that is the opening. Damage is a share of Reina’s maximum health.

| Attack | Tell | Reach | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- | --- |
| Sledgehammer Smash | Hammer drawn back and up overhead, 30 frames | 60 to 230 px in front | 0.16 | Reina is flattened | Dodge, or be outside its reach; can’t be guarded | 70 frames, hammer stuck in the ground |
| Sledgehammer Swing | Hammer lowered behind it, 26 frames | 300 px in front, from the ground to high above it | 0.12 | Launched up and back | Guard (half damage, no launch) or dodge | 55 frames |
| Running Crash | Stamps twice and leans forward, 28 frames | Runs up to 500 px, then a belly flop | 0.06 run, 0.22 crash | The run knocks her down; the crash flattens her | Dodge the run; get clear of the landing spot | 90 frames getting up off its belly |
| 1-2-3 Combo | Fists raised, 16 frames | 170 px in front | 0.05, 0.05, then 0.10 | The cross knocks her back | Guard all three; the cross breaks a guard | 45 frames |

### Sledgehammer Smash

- It lifts the hammer back and up over its head, then brings it down on the ground in front of it, cracking the stones.
- **Flattened:** if it lands on her, Reina is squashed flat for 60 frames (she pops back up, dizzy), unable to move or act.
- **Hammer stuck** (suggested): the hammer sticks in the ground for 70 frames while it wrenches it free, the biggest opening in the fight.
- Below 30% health the smash also throws up a short shockwave 120 px either side that trips Reina if she’s on the ground (0.04, no knockdown) (suggested).

### Sledgehammer Swing

- A long rising swing from low behind it to high in front, covering the ground in front of it and the air above and ahead of it. It’s its answer to Reina jumping at it.
- A hit launches her up and back about 260 px.

### Running Crash

- It runs at her (6 px a frame), then jumps and lands belly-first to crush her under its weight.
- **The run:** if it runs into her, she’s knocked down where she stands, and the belly flop lands on her too (0.06 + 0.22). This is the one time it follows up on a downed Reina.
- **The crash alone:** 0.22 and flattened if she’s under the landing spot. A shadow on the ground marks where it will land.
- After landing it lies on its belly and pushes itself up slowly: 90 frames open.

### 1-2-3 Combo

- Two quick jabs and a heavy cross with its stone fists, each 12 frames apart.
- The jabs can be guarded; the cross breaks a guard (suggested), so guarding all three isn’t completely safe.

## Ice, magnetism and its core

Ice and magnetism don’t hurt it more, but they buy Reina time; its glowing core rewards well-placed hits.

### Ice: slowed

- Ice form’s Unique slows it to 60% speed for 2 seconds: its walk, its tells and its attacks all play slower, so its tells are easier to read and its recoveries last longer.
- It can be slowed again once the slow has worn off for 4 seconds, so it can’t be kept slowed forever.

### Magnetism: frozen

- A magnetic attack pulls on the iron bands of its hammer and locks it in place for 45 frames: it can’t move or attack, and an attack already under way pauses and then carries on.
- At most once every 8 seconds, so it can’t be locked down.
- Iron bands glow violet while it’s frozen.

### Crystal core (suggested)

- The amber crystal in its chest is its weak spot, but it’s only exposed while it raises the hammer for the Sledgehammer Smash and while it pushes itself up after the Running Crash.
- Hits from the front during those moments do ×1.5 (on top of any element) and flash the core. They still don’t interrupt the attack.

### Hit reactions

- Every hit flashes it and knocks loose a few chips of stone, so Reina can see each hit land.
- Outside its attacks it flinches only from heavy hits (a finisher, a charged attack), for 14 frames; light hits never stagger it.

## AI

It walks in slowly and picks the attack that fits Reina’s distance: fists up close, the smash just beyond them, the swing against a jumping Reina, and the Running Crash when she’s far away.

### Decisions

It decides every 45 frames, with 30 frames of slow walking after each recovery. It takes the first choice that applies:

1. Reina is in the air in front of it within 300 px → Sledgehammer Swing.
2. Reina is within 170 px → 1-2-3 Combo (50%) or Sledgehammer Smash (30%).
3. Reina is 170 to 300 px away → Sledgehammer Smash (45%) or Sledgehammer Swing (35%).
4. Reina is more than 350 px away and on its level → Running Crash (50%), otherwise walk toward her.
5. Otherwise → walk toward her.

- **Walking:** slow and heavy, about half Reina’s walking speed; each step thuds and shakes a little dust loose. It turns around in 30 frames.
- **No repeats:** never the same attack three times in a row.
- **With Stoneborne allies** (suggested): when it leads Axe Dwarves or Trolls, it lets them press Reina and uses the Running Crash or Swing to punish her when she’s busy with them.

### Below 30% health

- Cracks across its body glow brighter and its core pulses.
- Its decisions come every 36 frames instead of 45, and the smash adds its small shockwave (see Attacks).
- Recoveries stay as long as ever, so its openings are still there.

### Openings, at a glance

| Opening | Length |
| --- | --- |
| Sledgehammer Smash: hammer stuck | 70 frames |
| Sledgehammer Swing | 55 frames |
| Running Crash: getting up | 90 frames |
| 1-2-3 Combo | 45 frames |
| Frozen by magnetism | 45 frames |

### Fairness

- It never starts an attack while Reina is down or within 30 frames of her getting up, except the Running Crash’s own belly flop after the run knocks her down.
- While Reina is protected after a checkpoint, it only walks.

### Defeat

Its core cracks and goes dark; it sinks to one knee, leans on its hammer, and crumbles into a heap of mossy stones that fade.

## Art needed

Every move needs 12 or more drawings at one scale, feet on one baseline, with a manifest, following `ART-PIPELINE.md`. Draw it facing right; the game mirrors it.

| Art | Notes |
| --- | --- |
| Idle and walk | Heavy breathing, core pulsing (12 loop); heavy walk (12 loop); turn (12) |
| Sledgehammer Smash | Lift back and overhead, smash, hammer stuck, wrench free (12 each) |
| Sledgehammer Swing | Lower behind, rising swing, follow-through (12 each) |
| Running Crash | Stamp and lean, run (12 loop), jump, belly flop, push up (12 each) |
| 1-2-3 Combo | Jab, jab, cross (12 each) |
| Slowed and frozen | The same moves play slower when slowed; iron bands glowing violet when frozen (12 loop) |
| Hit and flinch | Stone chips flying (12), heavy-hit flinch (12) |
| Defeat | Core going dark, kneeling, crumbling (12) |
| Reina | Flattened and popping back up dizzy (12 + 12) |
| Effects | Cracking ground under the smash, shockwave, landing shadow, dust from footsteps, core flash |

## Steps for the AI

It waits for the faction system: build and test it, but don’t place it in a level.

1. **Art:** idle, walk, turn, hit and defeat sheets. Pass `python3 tools/check-sprite-sheet.py <manifest>`.
2. **The enemy:** `dist/earth-golem.js` with an `EARTH_GOLEM` table and an `EarthGolem` class: health and elite bar, walk, armour during attacks, hit reactions, storm weakness and fire and earth resist.
3. **Attacks:** Sledgehammer Smash (with flattening and the stuck hammer), Sledgehammer Swing, Running Crash (run, belly flop, getting up) and the 1-2-3 Combo.
4. **Ice, magnetism and the core:** Ice form’s Unique slowing it, the magnetic freeze, and the core weak spot.
5. **Roster and tuning:** add `earth-golem` to `tools/enemy-roster.json` with `"faction": true` and `"factionName": "Stoneborne"`, then check the fight time with a scripted fight in a test-only arena.

## Tests

Add `tests/earth-golem.test.cjs` and run `node --test tests/*.test.cjs` before every commit.

- Storm does ×1.5; fire and earth do ×0.5 with “RESIST”; ice and magnetic do normal damage.
- None of its attacks can be interrupted by Reina’s hits, and each is followed by its listed recovery.
- The Smash can’t be guarded and flattens Reina for 60 frames; the hammer stays stuck for 70.
- The Swing hits a jumping Reina above and in front of it; a guarded Swing doesn’t launch her.
- A Running Crash run that knocks Reina down is followed by the belly flop; otherwise the landing only hits her under it.
- The 1-2-3 Combo’s jabs can be guarded and the cross breaks a guard.
- Ice form’s Unique slows it to 60% for 2 seconds, with a 4-second gap before it can be slowed again; magnetism freezes it for 45 frames, at most once every 8 seconds.
- Core hits during the smash wind-up and the crash get-up do ×1.5.
- It never attacks a downed Reina except the Running Crash’s own follow-up, and only walks during spawn protection.

## Decided

- Stoneborne faction, elite class; waits for the faction system.
- Weak to wind (storm); strong against fire and earth; its attacks are armoured and can’t be interrupted.
- Attacks: Sledgehammer Smash, Sledgehammer Swing, Running Crash and the 1-2-3 Combo, as described.
- Ice form’s Unique slows it; magnetism freezes it briefly; every attack has a slow recovery.
- Suggested and open to change: the stuck hammer, the smash shockwave below 30% health, the guard-breaking cross, the crystal core weak spot, heavy-hit-only flinches, the 4-second and 8-second limits on slow and freeze, leading Stoneborne allies, and all the numbers.
