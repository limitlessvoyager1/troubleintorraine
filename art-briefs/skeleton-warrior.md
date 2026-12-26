# Skeleton Warrior and Necromancer — AI instructions

Source: Claude Doc "Skeleton Warrior and Necromancer — enemy brief" (https://claude.ai/artifact/Dgy4o9n15VAJK6TnvKsyN6), 25 December 2026. Concept art: `art-briefs/skeleton-warrior/concept.png`, `art-briefs/skeleton-warrior/necromancer-concept.png`.

## Overview

The Skeleton Warrior is a slow, rusty undead fighter with a sword and shield. Alone it’s easy to read and punish; in groups, or alongside other enemies, it boxes Reina in. When a Necromancer is nearby it keeps getting back up, so the fight turns into a question of reaching the Necromancer.

- **Name:** Skeleton Warrior. Roster id `skeleton-warrior`.
- **Look:** the concept art is `art-briefs/skeleton-warrior/concept.png`. A tan-boned skeleton in rusted, riveted iron: a dented round helmet, a torn breastplate with leather buckles and slash marks (ribs showing through the torn side), rusty pauldrons, bracers and greaves. A rusty short sword with a brass crossguard in one hand, a round wooden shield banded with rusted iron and a rusted boss in the other. A grinning skull with eye sockets that glow green under necromancer control and are empty and dark otherwise.
- **Where:** the Enchanted Forest and Moonveil River, not part of any faction. In the forest mainly the Whispering Graveyard (rising from the graves) and the Forsaken Witches’ Village, with a few scattered elsewhere; also summoned by the Necromancer, the Moonveil River boss.
- **Role:** a regular enemy. Tune its health so one skeleton takes about 12 to 15 seconds in Normal form; groups and revives are where the danger comes from.
- **Elements:**
  - **Storm and Earth** do ×1.5. Storm makes its bones rattle and jitter; Earth shakes loose bits of bone and rust.
  - **Fire** does ×0.5 and shows “RESIST”.
  - **Ice and Magnetic** do normal damage. Magnetic can lift it (see Magnetic lift).
  - Its attacks have no element.

## Attacks, shield and movement

Damage is a share of Reina’s maximum health.

| Move | Tell | Reach | Damage | Effect | How to deal with it | Opening after |
| --- | --- | --- | --- | --- | --- | --- |
| Quick Stab | Sword pulled back, 12 frames | 120 px | 0.05 | Small knockback | Guard, dodge or step back | 25 frames |
| Slash | Sword raised across the body, 18 frames | 150 px, high and low | 0.07 | Knockback | Guard or dodge | 35 frames |
| Lunging Stab | Lurches forward off one foot, 20 frames | Steps 120 px, then 120 px | 0.07 | Knockback | Dodge, or guard and punish the stumble | 45 frames (it overbalances) |
| Shield Shove | Shield drawn back, 14 frames | 100 px | 0.03 | Breaks Reina’s guard | Don’t guard in its face too long | 30 frames |

### Shield and rust

- **Blocking:** every physical hit from the front is blocked with a dull clank and a puff of rust, and does no damage.
- **Elements get through:** elemental attacks aren’t blocked by the shield. Storm and Earth punish it; Fire still does only half.
- **Overwhelmed:** four blocked hits within about 2 seconds (120 frames) buckle the rusty shield: its guard drops and it reels for 60 frames, wide open and taking full damage from the front. The count resets if 2 seconds pass without a block.
- **From behind:** hits land normally; it turns slowly (24 frames).

### Movement

- **Shambling:** a slow, lurching walk, about a third of Reina’s walking speed.
- **Stumbles:** now and then (about once every 5 to 8 seconds of walking) it stumbles and catches itself, a 30-frame opening.
- **Knockdowns:** heavy hits, launchers and throws knock it down like other regular enemies (fall, down, get up), unless its shield blocked the hit.

## Magnetic lift, crumbling and reviving

### Magnetic lift and slam

- Its rusty armour makes it a target for Magnetic Manipulation, like the other metal enemies: Reina lifts it off the ground (it flails, bones rattling), then slams it down.
- **Slam:** heavy damage (about a quarter of its health) and a knockdown.
- **Bursting apart:** if the slam would beat it, it bursts into a scattered pile of bones instead of the normal crumble.

### Crumbling

- At zero health it collapses into a pile of bones, its helmet, sword and shield on top. Its eyes go dark.
- With no Necromancer in the area, that’s the end of it: the pile fades after a few seconds.

### Reviving

- **When:** only in the Necromancer’s boss fight (Moonveil River). Without him, no revives.
- **How:** 15 seconds after it falls, the Necromancer raises it with a 90-frame hands-to-the-sky cast that Reina can disrupt (see \`art-briefs/necromancer.md\`); green wisps gather over the pile and the skeleton pulls itself back together (12 drawings), eyes glowing green, and fights on. Two fallen skeletons may be fused into a Bone Colossus instead.
- **Getting brittle:** it can be beaten three times. More cracks show after each revive, and it comes back with a little less health each time (100%, then 80%, then 60%). On its third defeat it crumbles to dust and can’t be revived.
- **Stopping a revive:** a heavy hit on the bone pile scatters the bones and restarts its 15 seconds, so Reina can keep one down while she deals with the others.
- **Killing the Necromancer:** no more revives. Any pile that’s mid-revive collapses, and every skeleton’s eyes go dark at once.

### Necromancer control

- **Green eyes:** the skeleton is under a Necromancer’s control and will revive.
- **Dark, empty sockets:** no Necromancer; it won’t come back. The player can tell at a glance.

## AI

### On its own

It decides every 40 frames, after shambling for 30 frames once it recovers:

1. Reina has been guarding within 100 px for more than 1 second → Shield Shove.
2. Reina is behind it → turn to face her.
3. Reina is within 120 px → Quick Stab (45%) or Slash (30%), otherwise hold its shield up.
4. Reina is 120 to 260 px away → Lunging Stab (35%), otherwise shamble toward her behind its shield.
5. Otherwise → shamble toward her.

- Never the same attack three times in a row; it never attacks two decisions in a row unless Reina is guarding.

### In groups

- **Taking turns:** at most two skeletons attack at once. The rest shamble around to flank her, so a group closes in from both sides.
- **Shield wall:** two skeletons side by side advance shields-first, together.
- **Revives:** a reviving pile counts as a skeleton that’s about to come back; the others keep pressure on Reina so she can’t easily scatter it.

### With other enemies

- They act as blockers: they hold their shields up and close the space around Reina while the other enemies attack, and only stab when she’s pinned or open.

### Fairness

- No attacks while Reina is down or within 30 frames of her getting up.
- While Reina is protected after a checkpoint, they only shamble.

## The Necromancer

The Necromancer now has his own brief: \`art-briefs/necromancer.md\` (the Moonveil River boss). The points below are kept for reference.

- **Name:** Necromancer. Roster id `necromancer`, listed as planned.
- **Look:** the concept art is `art-briefs/skeleton-warrior/necromancer-concept.png` (the skeleton in that picture isn’t part of the design). A tall figure in a heavy, deep-brown hooded robe edged in gold, its face hidden in shadow except for glowing green eyes; a black under-robe; a leather belt with a pouch and a small round green potion bottle; a long wooden staff topped with a gold ring holding a glowing green crystal. It raises skeletons by reaching out with clawed fingers that trail green wisps.
- **Where:** the boss of Moonveil River, not part of any faction.
- **Until its brief lands:** skeletons only revive when a Necromancer is in the area, so the revive system can be built and tested with a stand-in Necromancer in a test-only arena. Skeletons placed on their own in the Enchanted Forest and Moonveil River never revive.

## Art needed

Every move needs 12 or more drawings at one scale, feet on one baseline, with a manifest, following `ART-PIPELINE.md`. Draw it facing right. Draw the eyes as a separate glow layer (or two sets of sheets) so green and dark eyes come from the same drawings.

| Art | Notes |
| --- | --- |
| Idle and movement | Guard stance, shield up (12 loop); shambling walk (12 loop); stumble and catch (12); turn (12) |
| Attacks | Quick Stab, Slash, Lunging Stab (with its overbalance), Shield Shove (12 each) |
| Shield | Block with a puff of rust (12); shield buckling (12); reeling with the guard down (12 loop) |
| Reactions | Hurt (6), fall, down (12 loop), get up, frozen (12 loop), thaw (12 each) |
| Magnetic | Lifted and flailing (12 loop); slammed (12) |
| Defeat and revive | Crumble into a pile (12); bone pile (12 loop, faint green flicker when it will revive); scattered pile (12); reassemble with green wisps (12); crumble to dust (12) |
| Brittleness | Crack overlays for the second and third lives |
| Effects | Rust puffs, rattling bones for Storm, green revive wisps, eye glow |

## Steps for the AI

1. **Art:** idle, walk, turn, block, hurt and crumble sheets. Pass `python3 tools/check-sprite-sheet.py <manifest>`.
2. **The skeleton:** `dist/skeleton-warrior.js` with a `SKELETON_WARRIOR` table: health, shambling walk and stumbles, the shield and its rust overload, storm and earth weakness, fire resistance.
3. **Attacks:** Quick Stab, Slash, Lunging Stab and Shield Shove.
4. **Magnetic and knockdowns:** the magnetic lift and slam (and bursting apart), and the normal knockdown.
5. **Crumbling and reviving:** the bone pile, the three lives, scattering a pile, the eyes, and a stand-in Necromancer for the revive rules.
6. **Groups:** taking turns, flanking, the shield wall and blocking for other enemies.
7. **Roster and placing:** add `skeleton-warrior` to `tools/enemy-roster.json` and `necromancer` to its planned list. Place skeletons without a Necromancer in the Enchanted Forest; hold the revive encounters until the Necromancer exists.

## Tests

Add `tests/skeleton-warrior.test.cjs`, add its row to `tests/pose-art-coverage.test.cjs`, and run `node --test tests/*.test.cjs` before every commit.

- Storm and Earth do ×1.5; Fire does ×0.5 with “RESIST”; Ice and Magnetic do normal damage.
- Physical hits from the front are blocked; elemental hits get through; four blocks in 2 seconds drop its guard for 60 frames.
- Magnetism lifts it and the slam does heavy damage; a slam that beats it bursts it apart.
- With a Necromancer in the area it revives after 6 seconds at 100%, 80% and 60% health, and turns to dust on the third defeat; a heavy hit on the pile restarts the timer.
- Without a Necromancer, or once it’s killed, there are no revives, a pile mid-revive collapses, and the eyes are dark.
- At most two skeletons attack at once.
- No attacks on a downed Reina; only shambling during spawn protection.

## Decided

- Name Skeleton Warrior; Enchanted Forest only, no faction.
- Shield blocks physical hits; enough hits overwhelm it. Short sword with stabs and slashes. Slow and staggering.
- Weak to Storm and Earth; strong against Fire.
- Magnetism lifts and slams it. Crumbles when beaten; revives near a Necromancer, three times at most; killing the Necromancer stops revives; green eyes under control.
- The Necromancer from GT’s picture, moves to come.
- All suggestions kept: elements passing the shield, the four-hit overload, the Lunging Stab and Shield Shove, stumbles, the slam bursting it apart, less health per revive, scattering a pile, dark eyes without a Necromancer, taking turns, flanking, the shield wall and blocking for other enemies.
