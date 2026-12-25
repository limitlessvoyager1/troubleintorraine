# Battle Elf Warrior and Bulwark Hippo — AI instructions

Source: Claude Doc "Battle Elf Warrior and Bulwark Hippo — enemy brief" (https://claude.ai/artifact/MGRpRsBArhXHvNupptFgM2), 24 December 2026. Concept art: `art-briefs/battle-elf-warrior/concept.png`. Faction: battle elves (not placed until the faction system exists). See also `art-briefs/battle-mage.md`.

## Overview

The Battle Elf Warrior rides into the fight on a mount; when the mount is knocked out he leaps down and fights on foot behind his shield. The Bulwark Hippo is his new mount: a horned, armoured hippo that charges and bucks.

- **Names:** both are placeholders until you name them. Roster ids `battle-elf-warrior` and `bulwark-hippo`.
- **Faction:** battle elves. Like the other faction enemies, both wait for the faction system and aren’t placed in any level yet.
- **Look:** the concept art is `art-briefs/battle-elf-warrior/concept.png`.
  - **Warrior:** a dark-skinned elf with long white hair in a high ponytail and braids, pointed ears and a gold circlet, in green leaf-pattern armour edged in gold over dark leather, a ragged red scarf, a green kite shield with a golden branch emblem and a red gem, and a gold-hilted longsword.
  - **Mount:** a broad grey-violet hippo with a single curved ivory horn on its snout, big tusks, small ears and amber eyes, plated hide, a leather harness with gold buckles, a saddle and a green-and-gold saddle cloth.
- **The rider is shared:** any battle elf (this warrior, the Battle Mage, or the Battle Elf Archer) can be riding any battle-elf mount (the Bulwark Hippo, the Terror-dactyl or the Aether Hawk), chosen at random when the encounter starts. The mount uses its own attacks; the rider attacks from its back with his or her own weapon. On foot he fights the same way whatever he rode in on. The Terror-dactyl’s existing rider is a different battle elf: the Battle Elf Archer (placeholder name), a female elf with a bow and a sword who keeps her own moves (`dist/terror-dactyl.js`).
- **Role:** a regular faction enemy fought as one encounter: mount first, then the warrior. Tune it so the whole encounter takes about 35 to 45 seconds: about 20 for the mount and 15 to 25 for the warrior.
- **Elements:** none. Every form does normal damage to both the mount and the warrior, and their attacks have no element.

## The mount: Bulwark Hippo

Its Charge hits hard but is easy to see coming; its Horn Buck is fast but only works up close. Damage is a share of Reina’s maximum health.

| Attack | Tell | Range | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- | --- |
| Charge | Head down, snorts, paws the ground, 30 frames | Runs across the screen | 0.14 | Sent flying across the screen, knocked down | Dodge through, or be out of its line | Skids for 50 frames if it misses |
| Horn Buck | Quick head toss, 10 frames | Within 218 px in front | 0.10 | Launched into the air | Guard (pushed back, not launched), or keep your distance | 35 frames |
| Air Buck | Catches her on the way down | Close, while she’s airborne | 0.08 | Knocked down | Dodge in the air, or drift away | 40 frames |

### Charge

- It runs at 8 px a frame in a straight line, as far as the screen edge or 250 px past her, and doesn’t steer.
- A hit flings Reina 450 px along its path and knocks her down. It can’t be guarded.
- A miss: it stays open for 50 frames but turns after 6 frames with Reina behind it.

### Horn Buck and Air Buck

- **Horn Buck:** only when Reina is within 218 px in front of it. A fast head toss launches her about 180 px into the air.
- **Guarding:** a guarded buck pushes her back 80 px with half damage but doesn’t launch her, so there’s no follow-up.
- **Air Buck:** while she’s in the air from the buck and within 238 px, it bucks her once more for extra damage and knocks her down. Only one follow-up, never a juggle.

### Knocked out

- At zero health it bellows and slumps onto its belly, knocked out with its eyes closed, as in the concept art. It stays where it fell.
- **Waking up:** never: a knocked-out battle-elf mount stays down for the rest of the encounter, and the rider fights on alone.
- If the warrior is defeated first, the mount stays down and fades out with him.

## The rider while mounted

While he rides, the warrior protects himself and covers the mount from above, so Reina has to fight the mount.

- **Shield:** hits and projectiles aimed at the rider from the front are blocked by his shield with a spark and do nothing. Reina’s ground attacks hit the mount; jumping attacks from in front hit the shield.
- **Anti-air swipe:** if Reina jumps over the mount or attacks from above, he swipes at her with his sword: 0.07 and knockback, tell 12 frames, at most once every 2 seconds.
- **From behind:** a jumping attack from behind reaches the rider and knocks him off balance for 30 frames, but doesn’t hurt him; the mount is still the target.
- **Dismount:** when the mount is knocked out, he leaps clear in a high jump and lands 150 px away, facing Reina (as in the concept art). He can be hit as soon as he lands.

## The warrior on foot

He’s a defensive fighter: his shield stops everything from the front and he answers with his sword, so Reina has to get behind him, tire his shield arm, or catch his recoveries.

| Move | Tell | Damage | Effect | How to deal with it | Opening after |
| --- | --- | --- | --- | --- | --- |
| Shield guard and counter | Always up when facing her | 0.08 counter | Blocks a frontal hit, then slashes back at once | Get behind him, or guard the counter | 30 frames if she guards the counter |
| Shield Bash | Plants his feet, shield drawn back, 14 frames | 0.06 | Short shove that breaks Reina’s guard | Dodge or step back | 35 frames if it misses |
| Sword Swipe | Steps in, sword raised, 16 frames | 0.09 | A stepping slash reaching 200 px | Guard, dodge or keep out of range | 35 frames |

### Shield guard and counter

- Every hit and projectile from the front is blocked with a spark and does no damage.
- Right after blocking a melee hit, he counter-slashes with a 6-frame tell: 0.08. It can be guarded; a guarded counter leaves him open for 30 frames.
- He turns after 10 frames with Reina behind him. Rear hits land normally and do not restart the turn timer. He can turn while tired without restoring his guard. A committed swing keeps its direction through contact.

### Guard fatigue

- Five blocked hits within 3 seconds tire his shield arm: it drops for 60 frames, and he takes full damage from the front with no counter.
- His arm recovers if 3 seconds pass without a block.

### Shield Bash and Sword Swipe

- **Shield Bash:** a short shove at close range that breaks Reina’s guard, so she can’t just guard against his counters. It’s his answer to a guarding Reina.
- **Sword Swipe:** a stepping slash when she hangs back at mid-range.

### Magnetic disarm

- **Rip it away:** in Magnetic form, Reina's Magnetic Manipulation can lock onto his sword while he's on foot. After a 16-frame struggle the sword leaves his hand for the rest of the fight, and he staggers, open for 40 frames.
- **Fire it back:** when she lets go, the sword flies back at him point first at high speed (56 px a frame) for 30 damage. His shield can't stop his own sword, even from the front.
- **Shield only:** disarmed, he still guards from the front and gets tired the same way, but he never swipes. His counter becomes a Shield Counter (0.07, 8-frame tell, breaks no guard), and up close he bashes more often (45%). At mid-range he walks in.
- **Art:** the disarmed sheets (`<move>-bare.png`, `<move>Bare` in the manifest) are built from the approved drawings with the sword removed by `tools/build-battle-elf-bare.py`. Rerun it if the armed sheets are redrawn.

### Defeat

He drops to one knee, plants his sword, and fades out; the knocked-out mount fades with him.

## AI

The mount fights at range with its Charge and up close with its Buck; on foot, the warrior waits behind his shield and punishes Reina for attacking him head-on or for guarding too long.

### Mounted

The mount has 210 HP and the warrior has 165 HP. Keep Reina 202 px from the mount center when standing, with a 156 px melee allowance for her sword. The mount decides every 20 frames while walking and rests 12 frames after each opening.

1. Reina is within 218 px in front → Horn Buck (90%), otherwise back away.
2. Reina is 300 px or more away and on its level → Charge (80%), otherwise walk closer.
3. Otherwise → close in for a Buck. After two Bucks, it can start a Charge from closer range with the usual 30-frame warning.

- The rider’s anti-air swipe is a reaction and doesn’t use the mount’s turn.
- Never the same mount attack three times in a row.

### On foot

The warrior decides every 36 frames. Reactions come first:

**Reactions**

1. A melee hit lands on his shield → counter-slash.
2. Reina is guarding within 120 px for more than 1 second → Shield Bash.
3. Reina is behind him → turn to face her (10 frames).

**Normal choices**

1. Reina is 120 to 220 px away → Sword Swipe (40%), otherwise hold his guard and step toward her.
2. Reina is within 120 px → Shield Bash (30%), otherwise hold his guard.
3. Reina is further away → advance behind his shield at walking pace.

- He mostly waits: he never attacks two decisions in a row unless Reina is guarding.

### Openings, at a glance

| Opening | Length |
| --- | --- |
| Mount: missed Charge | 50 frames |
| Mount: after Horn Buck | 35 frames |
| Mount: after Air Buck | 40 frames |
| Rider: hit from behind while mounted | 30 frames off balance |
| Warrior: guarded counter-slash | 30 frames |
| Warrior: guard fatigue | 60 frames |
| Warrior: missed Shield Bash or Sword Swipe | 35 frames |
| Rider landing after the dismount | Hittable as soon as he lands |

### Fairness

- Neither attacks while Reina is down or within 30 frames of her getting up.
- While Reina is protected after a checkpoint, they only walk.

## Art needed

Every move needs 12 or more drawings at one scale, feet on one baseline, with a manifest, following `ART-PIPELINE.md`. Draw both facing right. The mounted art shows the warrior in the saddle on the hippo; the warrior’s on-foot sheets are shared with the Terror-dactyl’s rider.

| Art | Notes |
| --- | --- |
| Mount: idle and walk | With the rider (12 each) |
| Mount: Charge | Head down and pawing (12), running (12 loop), skid and turn (12) |
| Mount: Horn Buck and Air Buck | (12 each) |
| Mount: hit and knocked out | Flinch (12), slumping (12), knocked out (12 loop) |
| Rider on the mount | Shield block (12), anti-air swipe (12), off balance (12), the leap clear (12); one set per mount he can ride |
| Warrior on foot | Guard stance (12 loop), walk behind the shield (12), block (12), counter-slash (12), Shield Bash (12), Sword Swipe (12), shield arm tired (12), turn (12), hit (12), defeat (12) |
| Effects | Shield spark; Charge dust trail; hoof clods (as in the concept) |

## Steps for the AI

Both wait for the faction system: build and test them, but don’t place them in a level.

1. **Art:** the mount’s idle, walk and knocked-out sheets with the rider, and the warrior’s guard stance, walk and block sheets. Pass `python3 tools/check-sprite-sheet.py <manifest>`.
2. **The mount:** `dist/bulwark-hippo.js` with a `BULWARK_HIPPO` table and the Charge, Horn Buck, Air Buck and knock-out (it stays down).
3. **The rider:** shield, anti-air swipe, off balance and dismount, on any battle-elf mount (shared mount system with the Battle Mage).
4. **The warrior on foot:** `dist/battle-elf-warrior.js` with a `BATTLE_ELF_WARRIOR` table: shield guard and counter, guard fatigue, Shield Bash, Sword Swipe.
5. **Roster:** add `battle-elf-warrior` and `bulwark-hippo` to `tools/enemy-roster.json` as faction enemies (battle elves), not placed.
6. **Tuning:** a test-only arena, then check the encounter times with a scripted fight.

## Tests

Add `tests/battle-elves.test.cjs` and run `node --test tests/*.test.cjs` before every commit.

- Every form does normal damage to both; neither has an elemental strength or weakness.
- The Charge can’t be guarded, flings her 450 px on a hit, and leaves a 50-frame opening on a miss.
- The Horn Buck only starts within 218 px; a guarded buck pushes her back without launching her; the Air Buck follows at most once.
- While mounted, frontal hits on the rider are blocked, the anti-air swipe answers jumps over the mount, and a jump attack from behind puts him off balance.
- When the mount is knocked out, the warrior dismounts; the mount never wakes up again.
- On foot, frontal hits are blocked and countered; hits from behind land; five blocks in 3 seconds drop his guard for 60 frames.
- The Shield Bash breaks Reina’s guard; the Sword Swipe reaches 200 px.
- Neither attacks while she’s down or just getting up.

## Decided

- Placeholder names until named; battle elves faction; no elements.
- Any battle elf can ride any battle-elf mount, attacking from it with their own weapon; the warrior fights the same on foot whatever he rode in on. Mounts stay knocked out.
- Waits for the faction system before being placed.
- Magnetism can rip his sword away and fire it back; disarmed, he fights with the shield alone.
- All suggestions kept: guarding the first buck, the rider’s anti-air swipe, guard fatigue and the guard-breaking Shield Bash.
