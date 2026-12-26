# Necromancer — AI instructions

Source: Claude Doc "Necromancer — Moonveil boss brief" (https://claude.ai/artifact/5yzus7uM362DVGNMtwE85s), 25 December 2026. Concept art: `art-briefs/skeleton-warrior/necromancer-concept.png` and `art-briefs/necromancer/`.

## Overview

Veldumar the Necromancer is the boss of Moonveil River. He floats out of reach, fights through the skeletons and were-demons he summons, raises them again when they fall, and fuses fallen pairs into bigger constructs. Reina wins by interrupting his raises, breaking his constructs (each one badly hurts him) and catching him when he comes in close.

### The cast

| Character | What it is | Concept art |
| --- | --- | --- |
| Necromancer | The boss, named Veldumar | `art-briefs/skeleton-warrior/necromancer-concept.png` |
| Skeleton Warrior | His summoned soldier; also a regular enemy (`art-briefs/skeleton-warrior.md`) | `art-briefs/skeleton-warrior/concept.png` |
| Were-Demon | His summoned beast; also a regular enemy | `art-briefs/necromancer/were-demon.png` |
| Bone Colossus | Fusion of two fallen skeletons | `art-briefs/necromancer/bone-colossus.png` |
| Dread Werewolf | Fusion of two fallen were-demons | `art-briefs/necromancer/dread-werewolf.png` |
| Bone Fiend | Fusion of a fallen skeleton and a fallen were-demon | `art-briefs/necromancer/bone-fiend-standing.png`, `bone-fiend-prowling.png` |

The three construct names are placeholders; rename them any time.

### Where

- **Necromancer:** the boss arena of Moonveil River (Moonveil has no boss yet).
- **Skeleton Warrior and Were-Demon:** also regular enemies on their own, without the Necromancer, in Moonveil River and the Enchanted Forest. On their own they never revive or fuse.
- **Constructs:** only in the Necromancer’s fight.
- None of them belong to a faction.

### Role

- A full boss fight of about 3 to 4 minutes in Normal form, in three phases (see AI).
- The Necromancer himself is fragile up close but hard to reach; most of the damage he takes comes from Reina catching him after a sneak attack or a failed raise, and from his constructs being destroyed.

## The Necromancer

### Elements

- **Normal form** does normal damage.
- **Every element** (Fire, Ice, Storm, Magnetic, Earth) does ×0.5 and shows “RESIST”. Ice can’t freeze him and Magnetic can’t lift him (no metal worth pulling).
- His attacks have no element; the ghost wave causes Fear (see Fear).

### Movement

- **Floating:** he drifts around the arena about head-height above the ground, never touching it, and glides away when Reina comes close.
- **Evading:** when Reina gets within about 200 px, he glides to the far side of the screen or rises out of jump reach (suggested: at most once every 2 seconds, so Reina can catch him with a dash).
- **Fading** (suggested): when cornered, he fades into green mist and reappears elsewhere in the arena (a 30-frame tell: the mist gathers before he vanishes), at most once every 8 seconds.
- **Low when he casts:** he sinks low and holds still while he summons, raises or fuses. Those are the main moments he can be hit.

### Attacks

Damage is a share of Reina’s maximum health.

| Attack | Tell | Reach | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- | --- |
| Grave Beams | Both hands raised, green light gathering, 30 frames | The full width of the screen, at chest height | 0.08 | Knockback | Crouch under them, or dodge | 40 frames |
| Wailing Wave | Staff raised, a moan, 36 frames | A wavy row of ghosts and ghouls across the whole screen | 0.06 | Fear | Jump through a gap in the wave or dodge; can’t be crouched when he casts it near the ground | 45 frames |
| Life Drain | Staff pointed at Reina, a green thread reaching out, 24 frames | 400 px, a beam that locks on | 0.02 every 10 frames, plus energy | Heals him by what it takes; drains her form energy | Break line of sight, dodge, or hit him | 40 frames |
| Sneak Attack | He fades and reappears beside or behind Reina, 20 frames | Close | 0.07 | Knockback | Dodge when the mist gathers near you | 50 frames, low and close: the best opening |

### Grave Beams

- Green beams from both hands sweep the length of the screen at chest height. Reina crouches under them.
- Suggested: in phase 3 he sometimes fires a second, lower beam right after the first, so Reina has to stand back up and jump.

### Wailing Wave

- A wavy line of shrieking ghosts and ghouls rolls across the whole screen. When he casts it near ground level it can’t be crouched under: Reina has to jump through a gap or dodge.
- A hit causes Fear (see Fear).

### Life Drain

- A green beam locks onto Reina and siphons her health and her form energy, healing him by the health it takes, for up to 2 seconds.
- It breaks if Reina dodges out of it, puts something between them, or hits him (any hit).
- Suggested: it can’t heal him above 75% of his health in phase 1, or above his phase threshold later, so a long drain doesn’t undo a phase.

### Sneak Attacks

- He uses them only while his minions or constructs are on screen and Reina is busy with them: he fades, reappears beside or behind her, and strikes with his staff or clawed hand.
- Afterwards he stays low and close for 50 frames before gliding away, the safest moment to punish him.

## Summons, revives and fusions

### Summoning

- He calls up Skeleton Warriors and Were-Demons from the ground in green light (a 40-frame cast, low and still).
- Suggested limits: at most three minions on screen at once, two at a time per cast; skeletons in phase 1, were-demons added in phase 2.

### Reviving

- A beaten skeleton or were-demon collapses where it fell (skeletons into a bone pile, were-demons into a smoking heap).
- **15 seconds** later he raises it: he lifts both hands to the sky, wreathed in green energy, for **90 frames**, and the fallen minion gets back up at the end.
- **Disrupting it:** a hit that lands during those 90 frames breaks the cast. Suggested: one heavy hit or three light hits, Reina has to be quick but it’s possible. A broken raise fails: that minion stays down for good, and he reels for 60 frames.
- Skeletons keep their three lives (100%, 80%, 60% health), as in the Skeleton Warrior brief.
- Suggested: scattering a bone pile with a heavy hit restarts its 15 seconds, as in the Skeleton Warrior brief.

### Fusing

When two minions are down at the same time, he may fuse them instead of raising them, using the same hands-to-the-sky cast but longer (120 frames) and with the two piles dragged together in a green whirl. It can be disrupted the same way, and a broken fusion leaves both minions down for good.

| Down at once | He forms |
| --- | --- |
| Two Skeleton Warriors | Bone Colossus |
| Two Were-Demons | Dread Werewolf |
| One of each | Bone Fiend |

- Suggested: only one construct at a time; with three or more down, he fuses one pair and raises the rest.
- **Destroying a construct:** it crumbles to dust and never returns, the Necromancer takes heavy damage (suggested: 20% of his maximum health, enough to end a phase), and **that construct can’t be formed again this fight**.
- Once all three constructs have been destroyed he can only raise and summon.

## Fear status on Reina

A new status on Reina, caused by the Wailing Wave. Other enemies can use it later.

- **Look:** she turns pale blue and trembles, with a faint chill shimmer around her.
- **Effects while afraid:**
  - Her attacks do half damage.
  - Now and then she ignores a command and trembles in place instead (suggested: about one input in four, never two in a row, and never a dodge pressed while an attack is coming at her, so it doesn’t feel unfair).
- **Length:** 4 seconds the first time.
- **Snapping out:** she shakes herself out of it with a short snap-out animation. If the same enemy frightens her again within 20 seconds, it wears off faster each time: 4 s, then 3 s, then 2 s, never less than 1.5 s.
- Suggested: tapping buttons doesn’t shorten it; the shrinking length is the counter.
- **Art (all six forms):** a fearful tremble loop (12) with the blue tint, and a snap-out (12) where she shakes it off and squares up. The tint is a colour effect over the art; the trembling body needs its own drawings.
- **Code:** a `fear` status on Reina with `until`, `source` and `count`, shown on the HUD like her other statuses, cleared on a checkpoint.

## Constructs

All three are big, fight only in the Necromancer’s arena, crumble to dust when beaten and never come back. Health is given against a Skeleton Warrior’s.

### Bone Colossus (two skeletons)

- **Look:** `bone-colossus.png`. A hulking skeleton of thick, fused bones, the rusted helmets and armour pieces of the skeletons it was made from, a glowing green core in its open ribcage, and green eyes. No sword or shield: it wields a long bone sharpened to a point.
- **Health:** three times a Skeleton Warrior’s. **Elements:** Storm and Earth ×1.5, Fire ×0.5, as for skeletons.

| Attack | Tell | Reach | Damage | Effect | Opening after |
| --- | --- | --- | --- | --- | --- |
| Bone Fury | Bone raised, a roar, 20 frames | 200 px | 0.04 × 4 swipes | The last swipe knocks back | 50 frames |
| Long Stab | Bone drawn back level, 24 frames | 340 px | 0.10 | Knockback | 45 frames |
| Bone Throw | Rips a bone from its own body, 26 frames | Across the screen, arcing | 0.07 each, 2 to 3 bones | Knockback | 40 frames |

- It walks slowly but doesn’t stumble. Suggested: hits don’t make it flinch during the Bone Fury.

### Dread Werewolf (two were-demons)

- **Look:** `dread-werewolf.png`. A huge dark-grey werewolf on all fours, shaggy black-and-grey fur, a ridge of black spines along its back, black curved horns, black claws, green eyes and green breath smoking from its jaws.
- **Health:** about three times a Were-Demon’s. **Elements:** Fire ×1.5; everything else normal.

| Attack | Tell | Reach | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- | --- |
| Rushing Claws | Low crouch, claws dug in, 18 frames | Rushes 400 px, two swipes | 0.06 × 2 | Knockback | Guard or dodge | 45 frames |
| Bite | Jaws open wide, 14 frames | 140 px | 0.10 | Knockback | Guard or dodge | 35 frames |
| Pounce and Maul | Haunches lowered, a growl, 28 frames | A leap up to 380 px | 0.06 on landing, then 0.04 × 4 while she’s pinned | Pins Reina and mauls her | Can’t be guarded; dodge | 60 frames |

- **Sneak attacks:** it circles, sizing Reina up, and launches at her when she’s open (in a recovery, landing, guarding the wrong way, or busy with another enemy). Near the edge of the screen it can slip off screen and come back in with a Rushing Claws or a Pounce from that side (an audible growl gives it away).
- **Maul:** paired art, Reina pinned under it; she can mash to get free a little sooner.

### Bone Fiend (a skeleton and a were-demon)

- **Look:** `bone-fiend-standing.png` and `bone-fiend-prowling.png`. A black-furred beast with bone limbs, a bone wolf skull, black horns, a spined back, an open ribcage around a swirling green core, and green energy wrapped around its joints. It fights standing upright and on all fours, switching between them.
- **Health:** the highest of the three: about four times a Skeleton Warrior’s. **Elements:** Fire, Storm and Earth ×1.5; Ice and Magnetic normal.

| Stance | Attack | Tell | Damage | Effect | Opening after |
| --- | --- | --- | --- | --- | --- |
| Standing | Claw combo | 16 frames | 0.05 × 3 | Knockback on the last | 40 frames |
| Standing | Core Blast | Core flares, 26 frames | 0.09 | A green bolt across the screen | 40 frames |
| All fours | Rushing claws | 18 frames | 0.06 × 2 | Knockback | 45 frames |
| All fours | Bite | 14 frames | 0.10 | Knockback | 35 frames |
| All fours | Pounce and Maul | 28 frames | As the Dread Werewolf’s | Unblockable, dodge | 60 frames |

- **Switching stance:** 20 frames, a brief opening. It drops to all fours to close distance and stands to blast or claw up close.
- **Sneak attacks:** as the Dread Werewolf, including slipping off screen.

## The Were-Demon

A fast, aggressive demon beast, a regular enemy in Moonveil River and the Enchanted Forest, and the Necromancer’s second kind of summon.

- **Name:** Were-Demon. Roster id `were-demon`.
- **Look:** the concept art is `art-briefs/necromancer/were-demon.png`. An upright demon werewolf, a little taller than Reina: shaggy dark-grey fur over a lean, muscular body, a wolf’s head with long black curved horns, glowing green eyes trailing green smoke, a gaping jaw with long fangs and a green glow in its throat, a ridge of black spines down its back, a big bushy tail, long arms ending in black hooked claws, clawed digitigrade feet, and faint green veins in its forearms. It’s the two-legged, regular-sized cousin of the Dread Werewolf.
- **Health:** about the same as a Skeleton Warrior’s, but much faster and more dangerous on its own.
- **Elements** (suggested): Fire ×1.5, like the Dread Werewolf it fuses into; everything else normal.
- **On its own:** it never revives; under the Necromancer it revives after 15 seconds like the skeletons (no three-life limit; suggested).

| Attack | Tell | Reach | Damage | Effect | How to avoid | Opening after |
| --- | --- | --- | --- | --- | --- | --- |
| Rushing Slash | Crouches low, claws back, 16 frames | Rushes the whole width of the screen | 0.08 | Knockback | Jump over or dodge through | 45 frames, skidding at the far side |
| Arc Roll | Coils up, 18 frames | Spins and leaps forward in an arc, about 300 px | 0.07 | Knocks Reina out of the air too | Dodge, or stay on the ground under its arc’s peak | 40 frames |
| Neck Bite | Lunges with jaws open, 14 frames | 110 px | 0.04 grab, then 0.03 × 3 | Grabs her and bites her neck | Dodge; she can mash free sooner | 50 frames |

- **Neck Bite:** a grab, so it needs paired art (both characters drawn together) for each of Reina’s six forms.
- **AI** (suggested): it keeps its distance at mid range and darts in; Rushing Slash when she’s far, Arc Roll when she jumps or is on a ledge above, Neck Bite when she’s close and not guarding; after an attack it backs off.
- With other enemies it harasses from the side. Groups take turns like the skeletons: at most two attack at once.

## AI

### Phases (suggested)

| Phase | His health | What changes |
| --- | --- | --- |
| 1 | 100% to 66% | Summons skeletons only; Grave Beams and Life Drain; raises fallen skeletons; fuses only into the Bone Colossus |
| 2 | 66% to 33% | Adds were-demons and the Wailing Wave; can form the Dread Werewolf and the Bone Fiend; sneak attacks more often |
| 3 | Below 33% | Casts faster (tells 20% shorter, raises and fusions still 90 and 120 frames); double Grave Beams; tries to fuse whenever two are down |

- Entering a new phase, he rises up high, laughs, and summons a fresh pair of minions; a short breather for Reina.

### His decisions

He decides every 50 frames while gliding around the arena. He takes the first choice that applies:

1. A minion has been down for 15 seconds → raise it, or fuse if two are down and a construct he can still form fits.
2. Fewer than two minions on screen and no construct → summon.
3. Reina is within 200 px → glide away (or fade if cornered).
4. Minions are on screen and Reina is busy with one → Sneak Attack (40%), otherwise go on.
5. Reina is on his level and in front of him → Grave Beams (35%) or, from phase 2, Wailing Wave (25%).
6. Reina is within 400 px and in line of sight → Life Drain (30%).
7. Otherwise → drift to the side of the arena away from Reina.

- Never the same attack three times in a row.
- Suggested: no Wailing Wave while Reina is already afraid, and no Life Drain while she’s pinned or grabbed, so the effects don’t stack unfairly.

### Minions in his fight

- Minions use their own AI, with the group rule that at most two attack at once.
- They give Reina room while he’s casting a raise or fusion near them (suggested), so interrupting him is hard but possible, not blocked by a wall of shields.
- Constructs fight alongside any remaining minions; while a construct is out, he summons less (one minion at a time).

### Fairness

- Nothing attacks Reina while she’s down or within 30 frames of her getting up, except the designed Pounce and Maul.
- After a checkpoint, the fight restarts at the current phase with his health at that phase’s top.

### Defeat

- He drops to the ground for the first time, his staff’s crystal cracks, and the green light drains out of him and every minion and construct at once; they all crumble to dust. He collapses into his empty robe, which settles on the ground.

## Art needed

Every move needs 12 or more drawings at one scale, feet (or float height) on one baseline, with a manifest, following `ART-PIPELINE.md`. Draw facing right. Grabs and holds need paired art for each of Reina’s six forms.

| Character | Art |
| --- | --- |
| Necromancer | Floating idle (12 loop), glide (12), fade out and in (12 each), summon, raise (hands to the sky, 12 loop), fuse, Grave Beams, Wailing Wave, Life Drain, sneak strike, hurt (6), reel after a broken cast (12), defeat (12) |
| Bone Colossus | Idle, walk, Bone Fury, Long Stab, Bone Throw, hurt (6), forming (12), crumble to dust (12) |
| Dread Werewolf | Idle, prowl, circle, Rushing Claws, Bite, Pounce, Maul (paired, six forms), slipping off screen and back in, hurt (6), forming, crumble to dust |
| Bone Fiend | Both stances: idle and move; stance switch; claw combo, Core Blast, rushing claws, Bite, Pounce, Maul (paired, six forms); hurt (6) in each stance; forming; crumble to dust |
| Were-Demon | Idle, run, Rushing Slash, Arc Roll, Neck Bite (paired, six forms), hurt, fall, down, rise, frozen, thaw, defeat, heap and raised-again |
| Reina (six forms) | Fear tremble (12 loop), snap-out (12) |
| Effects | Grave Beams, ghost-and-ghoul wave, Life Drain thread, green summon and raise light, fusion whirl, fade mist |

## Steps for the AI

One step per session, each on its own branch.

1. **Fear status:** Reina’s `fear` status, its HUD icon, the half damage, the dropped inputs and shrinking length, with her tremble and snap-out art in all six forms.
2. **The Necromancer’s art and movement:** float, glide, evade and fade, in a test-only arena.
3. **His attacks:** Grave Beams, Wailing Wave, Life Drain, sneak attacks.
4. **Summons and revives:** summoning skeletons, the 15-second raise with the 90-frame interruptible cast; update the Skeleton Warrior’s revive rules to match.
5. **Bone Colossus** and fusing.
6. **Were-Demon**, then the **Dread Werewolf** and the **Bone Fiend**.
7. **Phases, the boss arena and placing:** the three phases, his defeat, placing him as the Moonveil River boss, and placing skeletons and were-demons in Moonveil River and the Enchanted Forest. Add every new enemy to `tools/enemy-roster.json` and `tests/pose-art-coverage.test.cjs`.

## Tests

Add `tests/necromancer.test.cjs` (and one per construct and the Were-Demon); run `node --test tests/*.test.cjs` before every commit.

- Normal form does full damage to him; every element does half with “RESIST”.
- Grave Beams miss a crouching Reina; a Wailing Wave cast near the ground hits a crouching Reina and causes Fear.
- Fear halves her damage, sometimes drops a command but never a dodge against an incoming attack, and wears off faster each time the same enemy reapplies it.
- Life Drain heals him by what it takes, drains her energy, and breaks on a dodge or a hit.
- A fallen minion is raised 15 seconds later; a hit during the 90-frame cast breaks it and keeps that minion down.
- Two fallen skeletons fuse into a Bone Colossus, two were-demons into a Dread Werewolf, one of each into a Bone Fiend; a destroyed construct damages him heavily and can’t be formed again.
- The Pounce can’t be guarded; the Dread Werewolf can leave the screen and come back with an attack.
- Skeletons and were-demons on their own never revive or fuse.

## Decided

- The Necromancer, Veldumar, is the boss of Moonveil River; floats and evades; Normal does full damage, every element half.
- Summons skeletons and were-demons; raises them 15 seconds after they fall, with a hands-to-the-sky cast Reina can disrupt.
- Fuses two skeletons into a Bone Colossus, two were-demons into a Dread Werewolf, one of each into a Bone Fiend, with the attacks, health and weaknesses GT gave; each construct crumbles to dust when beaten, badly hurts him and isn’t formed again.
- Grave Beams (crouchable), Wailing Wave (not crouchable near the ground, causes Fear), Life Drain (health and energy), sneak attacks while help is on screen.
- Fear: blue tint and trembling, ignored commands, half damage, wears off, faster when reapplied by the same enemy.
- The Were-Demon: Rushing Slash, Arc Roll, Neck Bite; a regular enemy in Moonveil River and the Enchanted Forest, like the Skeleton Warrior.
- Suggested and open to change: construct names, his fade, evade and heal limits, the disrupt rule (one heavy or three light hits), phases, summon limits, one construct at a time, 20% damage per destroyed construct, the Fear input rule and lengths, the Were-Demon’s fire weakness, and all the numbers.
