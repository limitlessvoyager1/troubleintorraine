# Scorpion monster – AI and behaviours

## At a glance

The **Hollow Scorpion** is a single enemy that does all four things: it burrows and ambushes from below, grabs and squeezes with its pincers, strikes from range with its tail, and shrugs off damage behind its armoured back. It’s a mid-tier enemy for the Arachnid Hollow, roughly as tough as the polar bear, and it should feel like a puzzle as much as a fight.

- **The puzzle:** hitting its armoured back from the front does almost nothing. Reina has to get behind it, or flip it onto its back, to deal real damage.
- **The rhythm:** it keeps its distance with the tail, closes in to grab, and vanishes underground when she gets the upper hand.
- **The tells:** every attack has a clear warning (a rumble, a raised tail, opening pincers), so the player can learn it.
- **Affinities:** weak to Ice, resistant to Earth, and unaffected by Magnetic pulls.

It follows `ART-PIPELINE.md`: 12 or more drawings per move, one scale, feet on the floor line, a manifest, and paired art for the grab. Add it to `tools/enemy-roster.json` as `hollow-scorpion`.

## Stats and the armour rule

| Stat | Value | Notes |
| --- | --- | --- |
| Health | About 1.5× the polar bear | Tune in play. |
| Walking speed | About 70% of Reina’s walk | Slow on the surface, so it relies on burrowing to reposition. |
| Burrowed speed | About 1.5× Reina’s run | Fast underground, shown only by a moving ridge of sand. |
| Size | About 1.3× Reina’s length, half her height | Low and wide, at the same scale as everything else. |
| Poise | High from the front | Front hits don’t make it flinch. |

**The armour rule.** Its back shell covers its front and top. Where Reina’s hit lands decides the damage:

- **From the front or on top of the shell:** 10% damage, a metallic clang and sparks, and no flinch. The player learns quickly that this is the wrong angle.
- **From behind** (Reina on the tail side of its body): full damage, and it flinches on the third hit in a row.
- **Flipped onto its back:** double damage to its soft underside, for about 3 seconds while its legs flail, then it rolls back over with a short burst of sand that pushes her away.

**How Reina flips it:**

- Any launching attack (one that knocks enemies upward) landed while it’s **dazed**.
- It becomes dazed for about 1.5 seconds when its tail strike misses and the stinger sticks in the ground, when she escapes its grab, or when it’s hit right as it surfaces from a burrow.
- Ice is its weakness: while it’s chilled by an Ice attack, any launching hit flips it, dazed or not.

## The four attacks

Timings are in frames at 60 per second. Every attack has a warning the player can learn, and a window afterwards where the scorpion is open.

### 1. Burrow ambush

- **When:** Reina is behind it, it has taken three hits in a row, she’s far away, or about 8 seconds have passed since the last burrow. At most once every 6 seconds.
- **Dig (30):** it spins and digs in, throwing sand. It can’t be hit underground.
- **Travel (60–120):** a ridge of moving sand tracks toward her, then stops following her 30 frames before it surfaces, so she can react.
- **Warning (40):** the ground cracks and spurts sand at the spot, with a low rumble and a light screen shake.
- **Erupt (12):** it bursts up pincers first. Medium damage, and it launches her upward.
- **Opening:** if she dodges, it surfaces dazed for about 1.5 seconds. A hit as it surfaces also dazes it.

### 2. Pincer grab and squeeze

- **When:** she’s within about 90 pixels in front of it. Not again within 5 seconds, and never while she’s knocked down.
- **Warning (24):** both pincers open wide and clack together.
- **Lunge (10):** it snaps forward. A miss leaves it open for 40 frames.
- **The hold (paired art):** it lifts her in one pincer and squeezes, a small amount of damage every 30 frames. The player mashes attack to escape: about 12 presses, plus 2 more for each squeeze, with a meter on screen.
- **The sting:** if she’s still held after 2 seconds, the tail arches over and stings her for heavy damage and poison, then it throws her down.
- **Escape:** she twists free and kicks off its face, and it’s dazed for 1.5 seconds, the best moment to flip it.

### 3. Tail strike

- **When:** she’s about 200–450 pixels in front of it.
- **Warning (30):** the tail coils back high over its body and the stinger glows green.
- **Strike (8):** the tail lashes forward over its head, reaching about a third of the screen. Medium damage, a short stagger and poison: a green tint and small damage every second for 4 seconds.
- **Follow-up:** up to two strikes in a row, then it closes in for a grab or burrows.
- **Opening:** a strike that misses and hits the ground sticks for 50 frames and leaves it dazed, open from every side.
- **Variant:** at longer range it can spit a glob of venom instead (warning 24, a slow arcing shot).

### 4. Armour guard

- **Turning:** it always tries to face her, but turning around takes 20 frames, so a quick dodge or jump past it gets her behind.
- **Shell up:** after two hits to its front, it hunkers down with its pincers over its face, taking no damage from the front for 60 frames.
- **Counter:** then it snaps both pincers forward (12), short range and quick, to punish her for staying in front.
- **Behind:** if she stays behind it for more than a second, it either turns around or burrows away (half the time each).

## The decision loop

![Hollow Scorpion decision loop](hollow-scorpion-loop.png)

| From | When | To |
| --- | --- | --- |
| Stalk, facing her | she's 200–450 px away | Tail strike |
| Stalk, facing her | she's within 90 px | Grab and squeeze |
| Stalk, facing her | she's behind, 3 hits in a row, she's far, or 8 s since the last burrow | Burrow, then surface under her |
| Stalk, facing her | 2 hits to its front | Shell up, then counter-snap |
| Tail strike | it misses and the stinger sticks | Dazed, 1.5 s |
| Grab and squeeze | it misses, or she escapes | Dazed, 1.5 s |
| Surface under her | she hits it as it surfaces | Dazed, 1.5 s |
| Dazed | a launching hit (or any launching hit while chilled by Ice) | Flipped, 3 s |
| Flipped | 3 s pass | rolls back over to Stalk |
| Any attack | its recovery ends | Stalk |

It spends most of its time stalking with its front to Reina, picking an attack by distance. After each attack’s recovery it goes back to stalking; every miss, escape or hit as it surfaces leaves it dazed, and a launching hit while it’s dazed flips it.

## Elemental affinities and Reina’s forms

It’s a creature of warm, dry sand: Ice is its weakness, Earth barely hurts it, and its shell isn’t magnetic. Damage multipliers apply on top of the armour rule.

| Form | Affinity | Damage | What else happens |
| --- | --- | --- | --- |
| Ice | **Weak** | ×1.5 | Front hits do 25% instead of 10%. Ice hits chill it for 3 seconds: it turns, walks and digs at half speed, and any launching hit flips it. An Ice attack on the sand above it while it’s burrowed freezes the ground, so it surfaces early and dazed. |
| Earth | **Resistant** | ×0.5 | Rising rock doesn’t flip it, and Earth hits never daze it. Earth form can still feel it coming underground: the warning before it surfaces lasts 70 frames instead of 40. |
| Magnetic | **Unaffected** | ×1 | Magnetic pulls, pushes and holds don’t move or pin it. Magnetic attacks still deal normal damage under the armour rule, and Magnetic can hurl metal from the hollow at it (mine carts, rail pieces, old tools), aimed at its back or underside. |
| Fire | Neutral | ×1 | Burning doesn’t stop the tail’s poison. |
| Storm | Neutral | ×1 | Front hits stun it for half a second, but Storm attacks are close range, right in pincer reach. |
| Normal | Neutral | ×1 | The quickest at dodging past it to reach its back. |

## Art and game instructions for the AI

### Art

Follow `ART-PIPELINE.md`: 12 or more drawings per move, one scale, its legs on the floor line, a manifest at `dist/assets/enemies/hollow-scorpion/manifest.json`, and a matching effects sheet where a move has sand, venom or sparks. Draw it facing right.

| Group | Sheets | What to draw |
| --- | --- | --- |
| S1 | `idle`, `walk`, `turn` | Idle: tail swaying, pincers twitching. Walk: eight legs in a clean alternating ripple. Turn: 12 drawings swinging round to face the other way. |
| S2 | `dig`, `surface`, `ridge` (effect) | Dig: spinning down into the sand. Surface: bursting up pincers first. Ridge: the moving bulge of sand it leaves underground, as a looping effect. |
| S3 | `grab-warn`, `lunge`, `grab-miss` | Pincers opening and clacking, the snap forward, and the stumble after a miss. |
| S4 | Paired hold, per Reina form (`{form}`): `hold-lift`, `hold-squeeze`, `hold-sting`, `hold-throw`, `hold-escape` | Both characters drawn together: Reina lifted in one pincer and grimacing, the squeeze loop, the tail stinging her, the throw, and her twisting free and kicking off its face. |
| S5 | `tail-warn`, `tail-strike`, `tail-stuck`, `spit`, venom effects | The tail coiling with the glowing stinger, the lash, the stinger stuck in the ground and pulling free, the venom spit and its projectile. |
| S6 | `shell-up`, `counter`, `hit-front`, `hit-back` | Hunkering behind its pincers, the snap counter, a hit glancing off the shell (sparks, no flinch), and a real flinch from behind. |
| S7 | `flip`, `flipped`, `right-itself`, `dazed`, `defeat` | Knocked onto its back, legs flailing on its back as a loop, rolling over with a burst of sand, dazed and wobbling, and its defeat. |

### Game

Work on a branch and edit `dist/index.html` only with targeted replacements.

1. **Its own module.** Write the scorpion in `dist/hollow-scorpion.js`, with every timing and number from this doc in one `HOLLOW_SCORPION` object, and add it to `tools/enemy-roster.json`.
2. **The armour rule.** Work out the side a hit lands on from Reina’s position against its facing: 10% from the front, full damage from behind, double when flipped. Then apply its affinities: Ice ×1.5 with the chill, Earth ×0.5 with no flip or daze, Fire, Storm and Normal ×1, and Magnetic ×1 with pulls, pushes and holds having no effect on it.
3. **States.** Build the decision loop above as a state machine. Every attack has its warning, a recovery and a cooldown, and the dazed state links them.
4. **The grab.** Add a paired hold like the polar bear’s (`beginBearHold`, `frostBearInput`): block her other input, count presses on screen, escape on the count, and keep her safe from other enemies while held.
5. **Poison.** Add a poison status to Reina: a green tint and small damage each second for 4 seconds, not stacking.
6. **Burrowing.** Can’t be hit while underground; draws the ridge effect; stops tracking 30 frames before surfacing, with the cracks and rumble.
7. **Tests.** The armour rule from each side, flipped damage, each attack’s warning and recovery times, burrow tracking stopping before the warning, the grab escape count, the sting at 2 seconds, poison not stacking, the Ice weakness and chill, the Earth resistance (no flip from rising rock), Magnetic pulls leaving it in place, thrown metal hitting it, and no grab while she’s knocked down.
8. **Check in the game.** Put it in an Arachnid Hollow test room (a `?level=` entry), play every attack in every form, and record it from the game before committing.

### Prompts for the AI

Game first, with placeholder art, then one art group per session:

```
Read AGENTS.md, ART-PIPELINE.md and art-briefs/hollow-scorpion.md. Build the Hollow
Scorpion's game side from the "Game" steps: its own module, the armour rule, its
affinities (weak to Ice, resistant to Earth, unaffected by Magnetic pulls), the decision
loop, the grab, poison and burrowing, using simple placeholder art. Add the tests, run
node --test tests/*.test.cjs, play every attack in every form in the test room and record
it from the game before committing and pushing.
```

```
Read AGENTS.md, ART-PIPELINE.md and art-briefs/hollow-scorpion.md. Draw art group S<1-7>
only for the Hollow Scorpion, update its manifest, run python3 tools/check-sprite-sheet.py
on it and the tests, check it in the test room, then commit and stop.
```
