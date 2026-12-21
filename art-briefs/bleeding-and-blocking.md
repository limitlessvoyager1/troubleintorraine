# Bleeding and blocking – design and AI instructions

Source: Bleeding and blocking – design and AI instructions (GT, December 20, 2026).


## Summary

Bleeding becomes a full status that weakens Reina and draws predators, curable with Ice, bandage moss or Fire cauterizing. Blocking moves to holding L1, with its own guard energy meter, guard breaks, parries, unblockable attacks and a block pose for every form.

- **Bleeding today:** `dist/marsh-bleeding.js` drains 1% HP every 60 frames for 480 frames (never below 10%), cured by Ice or bandage moss. Only the Marsh Colossus causes it.
- **Blocking today:** holding L2 (or C) cuts hits from the front to 35% damage and slows her walk, drawn as a faint arc. There’s no meter, parry or block art. L1 currently repeats Special (Triangle).
- **Bleeding adds:** severity levels, a blood trail, exertion, halved healing, a weaker guard, lightheadedness at low health, broken stealth, Fire cauterizing, and deadly mosquitoes drawn to it in the marsh and jungle.
- **Blocking adds:** hold L1 to block; blocked hits do half damage and drain a guard energy meter; an empty meter breaks her guard and stuns her; tapping L1 just before a hit parries it; some attacks can’t be blocked; no blocking underwater (dodging still works).

## Bleeding

Bleeding has two levels, light and heavy, and while it lasts it weakens Reina in several ways besides the slow drain. All of these apply on land and underwater unless noted.

| Level | How it starts | Drain | Lasts |
| --- | --- | --- | --- |
| Light | Any bleeding hit | 1% HP every 60 frames | 480 frames, refreshed by another bleeding hit |
| Heavy | A bleeding hit while already bleeding | 1% HP every 30 frames | 480 frames, refreshed by another bleeding hit |

Neither level drains her below 10% HP; the drain alone never kills her.

**Effects while bleeding (both levels)**

- **Blood trail:** a drop of blood falls every 20 frames where she stands. Blood-drawn predators follow the trail even without line of sight. The trail stays for 600 frames, so the scent lingers 10 seconds after she’s cured.
- **Exertion:** running, heavy attacks and specials double the drain while she does them. Walking and standing still don’t.
- **Healing halved:** health pickups and healing restore half as much while she bleeds, because the wound keeps reopening. Cure first, then heal.
- **Weaker guard:** blocking drains the guard energy meter 50% faster.
- **Lightheaded:** below 25% HP, the screen edges darken and pulse with a heartbeat sound, and her dodge recovers 6 frames slower.
- **Stealth broken:** enemies that haven’t noticed her notice her from twice as far away.

**Heavy bleeding only**

- **Every predator hears it:** blood-drawn threats in the area are guaranteed to come, without waiting.
- **Look:** a darker, steadier blood trail and a red edge on her health bar.

**HUD**

The existing bleeding icon shows a single drop for light and a double drop for heavy, with the time left.

## Cures

Each cure lowers bleeding by one level: heavy becomes light, light stops. Curing heavy bleeding completely takes two.

| Cure | Where | How | Cost |
| --- | --- | --- | --- |
| Ice | Land, Ice form | The existing Ice seal | None |
| Bandage moss | Land and underwater | Pick up a moss patch | Respawns 900 frames after use |
| Fire cauterizing | Land, Fire form | Hold Down + Special for 30 frames: she presses her burning hand to the wound, with a hiss, a flash and smoke | 5% HP per level cured; 120-frame cooldown; can’t be used while she’s being hit |

- **Underwater:** only the Water suit is available, so bandage moss is the only cure there.
- **After the last level is cured:** the drain and the effects stop at once, but the blood trail and its scent stay for 600 frames.
- **Riptide Shark:** its bleeding hits use these levels too, so a bleeding hit while she’s already bleeding makes it heavy. Its frenzy calms 300 frames after the last level is cured.

## Blood-drawn threats on land: deadly mosquitoes

In the Mirkmire Marsh and the Stormwild Jungle, a bleeding Reina draws swarms of deadly mosquitoes. More blood-drawn land enemies will be added later and use the same rules.

**When they come**

- **Light bleeding:** no swarm for the first 120 frames, then a 3% chance every 60 frames, guaranteed by 600 frames.
- **Heavy bleeding:** a swarm comes at once.
- **Warning:** a rising whine and a dark smudge drifting in from the edge of the screen for 90 frames.
- **Losing the scent:** if she’s cured before the swarm reaches her, it drifts along her blood trail for a while (the trail lasts 600 frames), then disperses.
- **Limits:** one swarm at a time; never in boss rooms; 1,200-frame cooldown after a swarm is scattered or disperses.

**The swarm**

|  |  |
| --- | --- |
| Size | A cloud of 20–30 mosquitoes about 120 px across, drawn by the game as flickering dots with a few large ones in front |
| Movement | Drifts after her at walking speed, swirling; slips through gaps and over water |
| Attack | While it touches her: 1 HP every 20 frames (3 a second), and a 1-in-4 chance each second of refreshing her bleeding |
| HP | 30; sword and arrow hits kill a few mosquitoes at a time (3 damage each) |
| Scattering | Any Fire or Storm attack that touches it scatters it at once; a Storm aura or Fire aura keeps it from landing on her |
| Elsewhere | Ice slows it to half speed; Earth and Magnetic have no special effect |
| Look | A shimmering dark cloud with a thin high whine that grows louder as it closes in; a red sheen while it feeds |

The swarm counts as one enemy for the game’s limits and doesn’t block other enemies.

## Blocking

Holding L1 raises Reina’s guard: hits from the front do half damage and drain her guard energy meter instead, and an empty meter breaks her guard and stuns her.

**Controls**

- **Block:** hold L1 (controller button 4). Keyboard: hold C, as now.
- **L1 no longer repeats Special:** Triangle stays Special.
- **L2 is freed:** it no longer guards, ready for another use later.

**While blocking**

- **Damage:** hits from the front do 50% damage, with half the pushback and no knockdown or launch (unblockable attacks excepted).
- **From behind:** hits from behind aren’t blocked.
- **Movement:** she walks at 45% speed (as now) and can turn. No attacking, jumping or running while blocking.
- **Getting out:** releasing L1 lowers the guard in 4 frames; a dodge cancels it at once.
- **Ground only:** she can’t block in the air.

**Guard energy meter**

|  | Value |
| --- | --- |
| Capacity | 100 |
| Holding the guard | −3 per second |
| Blocking a hit | −1.5 × the hit’s full damage (at least 6) |
| While bleeding | All guard costs ×1.5 |
| Refill | +30 per second, starting 40 frames after she stops blocking |

- **Example:** a 14-damage Riptide bite costs 21 guard energy (and 7 HP); a 28-damage ambush costs 42.
- **HUD:** a new GUARD bar under her health bar, the same width as the form meter. It flashes below 25% and cracks when it breaks.

**Guard break**

- **When:** a blocked hit drains the meter to 0.
- **What happens:** the guard shatters with a crack and a burst of fragments, and Reina staggers, stunned for 60 frames, unable to block, attack or dodge. Hits during the stun do full damage.
- **After:** the meter starts refilling from 40 when the stun ends.

## Parry

Pressing L1 in the 8 frames before a hit lands parries it: Reina takes no damage, the attacker is thrown off balance, and her next hit lands harder.

- **Timing:** the press (not the hold) must come within 8 frames before the hit’s contact frame. Holding L1 earlier is an ordinary block.
- **Effect on her:** no damage, no guard energy spent, and +10 guard energy back.
- **Effect on the attacker:** staggered and open for 45 frames (bosses 25). Her first hit in that window does +50% damage.
- **Projectiles:** a parried projectile is knocked aside harmlessly. It doesn’t stagger whoever fired it.
- **No mashing:** a press that doesn’t parry anything leaves 20 frames in which another press can’t parry (holding still blocks).
- **Can’t parry:** unblockable attacks (see below).

**Visual and sound cue**

1. **Hit-stop:** the game freezes for 6 frames at contact, so the moment registers.
2. **Flash:** a bright white-gold four-point star at the contact point, with a ring that expands to 90 px and fades in 18 frames.
3. **The attacker:** flashes white for 4 frames and reels back.
4. **Text:** **PARRY!** pops up above her in gold for 40 frames.
5. **Sound:** a sharp ringing clang, louder than a block.
6. **Form colour:** the star and ring take her form’s colour — gold (Normal), orange embers (Fire), pale blue shards (Ice), yellow sparks (Storm), pink arcs (Magnetic), stone chips (Earth).

An ordinary block gets a smaller, duller spark and a thud, so the two are easy to tell apart.

## Unblockable attacks and underwater

Some attacks go straight through a guard, and every one of them shows a red warning at the start of its tell, so the player knows to dodge instead.

**The warning**

- A red glint flashes on the attacker (a short red outline around it and a red spark at the striking part) on the first frame of the tell, with a low warning tone.
- Mark unblockable attacks in their data with `unblockable:true`, so the cue and the rules come from one place.

**What’s unblockable**

| Kind | Examples already in the game |
| --- | --- |
| Grabs and holds | Marsh Colossus Maul Pin and Death Roll, Constrictor squeeze, Wolverine and Mountain Ram pins, Shade holds, Venom Snake grip |
| Ground waves and slams | Shockwaves along the ground (jump them), Earth-style slams from bosses |
| Area effects | Poison and gas clouds, the Eliminator’s cancel wave and grenade flash, Jack Taylor’s EMP pulse |
| Lifts and pulls | Altairis’s tornado lift and maelstrom pull |
| Hazards | Steam vents, fire geysers, falling rocks and other level traps |
| Status damage | The bleeding drain, venom and poison ticks, mosquito feeding |

- **Can’t be parried:** pressing L1 at the right moment does nothing against these.
- **Blocking anyway:** she takes the full effect, and the hit drains no guard energy.
- **Existing exceptions:** the guard code already lets shade drains and snake grips through (`source.shadeDrain`, `source.snakeGrip`); fold these into `unblockable`.

**Underwater**

Blocking is unavailable underwater (the Water suit can’t guard): L1 does nothing there and the GUARD bar is hidden. Dodging works as normal, so dodging is how she avoids the Riptide Shark, piranhas and lionfish.

## Blocking poses for each form

Each form blocks in its own way, so the guard also shows which form she’s in. Every pose keeps her standing height, feet on the baseline, and the sword in her right hand (floating beside her in Magnetic).

| Form | Guard pose |
| --- | --- |
| Normal | Sword held across her body, blade angled up, left hand braced against the flat of the blade; balanced stance |
| Fire | Burning blade braced in front, a ring of flame flaring around the guard; low, aggressive stance |
| Ice | Sword up with a plate of ice forming over her left forearm like a small shield; feet planted wide |
| Storm | Blade crackling, held diagonally, on the balls of her feet; light, ready-to-move stance |
| Magnetic | Left palm raised; the floating sword swings round in front of her and spins slowly as a barrier |
| Earth | Stone forming over both forearms, crossed in front of her face; deep, rooted stance |

**Optional form perks** (one small flavour per form; skip any you don’t want)

| Form | Perk |
| --- | --- |
| Normal | Parry window 2 frames longer (10) |
| Fire | A parry singes the attacker (3 damage) |
| Ice | A parry chills the attacker (20% slower for 90 frames) |
| Storm | A parry shocks the attacker, adding 10 frames to its stagger |
| Magnetic | A parry pushes the attacker back 80 px |
| Earth | Guard energy costs 25% less |

## Art needed

Reina needs five new sheets in every form, plus one for Fire’s cauterizing, drawn as a new Stage 9 of `art-briefs/reina.md` and following `ART-PIPELINE.md` and that brief: same cell (448 × 448, baseline y = 432, centre x = 224), same scale, same look per form.

| Sheet | Drawings | What it shows |
| --- | --- | --- |
| `block-start.png` | 6, short | Raising the guard from idle |
| `block.png` | 12, loop | Holding the guard (the form’s pose in the table above), breathing, small shifts |
| `block-hit.png` | 6, short | Taking a blocked hit: braced, pushed back slightly |
| `parry.png` | 12 | A sharp deflecting sweep, then a ready stance |
| `guard-break.png` | 12 | Guard knocked wide open, staggering, dazed, recovering |
| `cauterize.png` (Fire only) | 12 | Pressing her burning left hand to the wound, wincing, smoke rising |

| Group | Form | Commit message |
| --- | --- | --- |
| 9a | Normal | `Reina art 9a: Normal block, parry, guard break` |
| 9b | Fire | `Reina art 9b: Fire block, parry, guard break, cauterize` |
| 9c | Ice | `Reina art 9c: Ice block, parry, guard break` |
| 9d | Storm | `Reina art 9d: Storm block, parry, guard break` |
| 9e | Magnetic | `Reina art 9e: Magnetic block, parry, guard break` |
| 9f | Earth | `Reina art 9f: Earth block, parry, guard break` |

The mosquito swarm, blood trail, parry flash, guard-break burst, red unblockable glint and lightheaded vignette are drawn by the game, so they need no sheets.

## Steps for the AI

Build this in four parts, one per session, committing and stopping after each. Follow `AGENTS.md` (or `CLAUDE.md`), `ART-PIPELINE.md`, `art-briefs/reina.md` and this doc; edit `dist/index.html` and other large files with targeted replacements only. Put every number in a constants object (`REINA_BLEED`, `REINA_GUARD`, `REINA_PARRY`, `BLOOD_MOSQUITO`) so they can be tuned.

1. **Bleeding** (`Bleeding: levels, trail, exertion, cures and effects`): extend `dist/marsh-bleeding.js` with the two levels, blood trail, exertion, halved healing, weaker guard, lightheaded vignette, broken stealth, and Fire cauterizing (Down + Special in Fire form, which is currently unused). Keep `startReinaBleed`, `stopReinaBleed` and the bleed events working for the Colossus and the coming Riptide Shark.
2. **Mosquitoes** (`Blood mosquitoes: marsh and jungle`): add the swarm in a new `dist/blood-mosquitoes.js`, spawned by the rules above in the Marsh and the Jungle, drawn by the game. Add it to `tools/enemy-roster.json`.
3. **Blocking** (`Blocking: L1 guard, meter, parry, unblockables`): move the guard to L1 (button 4) and keep C on the keyboard; remove L1’s Special duplicate and free L2; change blocked damage from 35% to 50%; add the guard energy meter and HUD bar, guard break, parry with its cue, the `unblockable` flag and red glint (mark every attack in the What’s unblockable table), and no blocking underwater. Until a form’s Stage 9 art exists, use its idle with the current arc so blocking still works.
4. **Block art for each form** (groups 9a–9f in Art needed): one form per session; check each sheet with `python3 tools/check-sprite-sheet.py dist/assets/reina/<form>/manifest.json` and fix every FAIL, then switch that form’s guard to the new sheets.

Run `node --test tests/*.test.cjs` after each part; everything must pass.

**Tests to add**

- [ ] A bleeding hit while bleeding makes it heavy; each cure lowers it one level; Fire cauterizing costs 5% HP per level
- [ ] Exertion doubles the drain; healing is halved while bleeding; the drain never goes below 10% HP
- [ ] The blood trail and its scent last 600 frames after the cure
- [ ] Mosquitoes only come in the Marsh and Jungle, by the timing rules; Fire or Storm scatters them
- [ ] L1 (button 4) blocks and L1 no longer triggers Special; C still blocks
- [ ] Blocked front hits do 50% damage and cost 1.5× their damage in guard energy (×1.5 again while bleeding); hits from behind aren’t blocked
- [ ] An empty meter breaks the guard: 60-frame stun, full damage, refill from 40 afterwards
- [ ] A press within 8 frames before contact parries: no damage, +10 energy, attacker staggered 45 frames (bosses 25), +50% on her next hit; a missed press locks parrying for 20 frames
- [ ] Unblockable attacks ignore blocks and parries and cost no guard energy
- [ ] Blocking does nothing underwater; dodging still works

**Check in the game**

Record Reina blocking and parrying in each form against a few enemies, a guard break, an unblockable attack, Fire cauterizing, and bleeding in the marsh until mosquitoes arrive. Check that the parry flash is unmistakable, the red glint shows on every unblockable attack, and her feet stay on the baseline in every block pose.
