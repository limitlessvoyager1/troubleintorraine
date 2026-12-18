# Jack Taylor – boss AI and balance

Source: Jack Taylor – boss AI and balance (GT, December 18, 2026). Concept: `art-briefs/jack-taylor/concept.png`.


## Who he is

Jack Taylor is the Factory’s last boss: a human engineer who built the Factory and designed its robots, including the A-Type-900 assassin and the E-Type-1000 Eliminator. Beating him is where Reina learns she isn’t the only human in Torraine, and that he means the world harm. He escapes after the fight and returns later in the story.

|  |  |
| --- | --- |
| Type | Human boss, recurring villain |
| Where | Rear Loading Yard, outside behind the Factory (a new area between Dispatch Hangar and Skyrail Landing) |
| Look | Concept image `art-briefs/jack-taylor/concept.png`: tousled brown hair, amber visor glasses, black jacket with orange piping, dark tee, olive cargo pants with knee pads and thigh pouches, combat boots, armoured bracers with amber light strips; wrist computer on the left forearm |
| Weapons | A laser baton, an energy shield from his left bracer, and an armed drone he commands from his wrist computer |
| Fight | Hard but beatable: he blocks everything from the front, so Reina wins by reading his tells and making openings |
| After the fight | He kneels, then the drone lifts him away. He returns later |

## Arena: Rear Loading Yard

The fight takes place outside, behind the Factory, after Reina escapes through the Dispatch Hangar into daylight. Add it as a new Factory area between Dispatch Hangar and Skyrail Landing, so the route becomes Reactor Bay → Turbine Gallery → Dispatch Hangar → **Rear Loading Yard** → Skyrail Landing.

- **Look:** the Factory’s back wall and smokestacks behind, a freight rail siding, stacked crates and drums, floodlights on poles and a loading dock. Late-afternoon sky with smoke drifting.
- **Layout:** one flat screen of ground (`factoryGround()`), plus a raised loading dock on the right (about 180 px wide, 90 px high) that he can retreat onto in phase 2 and 3.
- **No hazards of its own:** the challenge is Jack and his drone. The crates and drums are scenery, not walls.
- **Entry:** Reina walks in from the left; the exit to Skyrail Landing stays locked until he’s defeated.
- **Checkpoint:** at the area’s entrance, so a loss restarts the fight, not the escape.

## Stats and phases

Jack has 900 HP, about 2.2× the A-Type-900 (415), because most of the fight is spent getting past his shield. Reina has 100 HP. All timings are at 60 frames per second.

| Phase | His HP | What changes |
| --- | --- | --- |
| 1 Engineer | 100–65% | One drone attack at a time. Baton when Reina is close. 120–150 frames between attacks. |
| 2 Overclock | 65–30% | Gaps drop to 90–120 frames. Adds the ground taser trap and the wrist laser counter. On entering, he calls in one Clockwork Guard. He may step onto the loading dock. Healing ray unlocks once he’s below 50%. |
| 3 Desperate | below 30% | The drone can attack while he swings the baton. Drone overdrive becomes available (once). Gaps stay at 90–120 frames. |

- **Phase change:** a short beat (40 frames) where he taps his wrist and the drone flashes; he’s shielded and takes no turn, so the change reads clearly.
- **Mercy rule:** while Reina is below 25% HP, add 20 frames to every gap between his attacks.
- **Tuning knobs:** keep HP, damage and gaps in one `JACK_TAYLOR` constants object so they can be tuned without touching the AI.

## Shield and openings

His shield blocks every attack that comes at him from the front, so Reina has to make openings. The shield is a glowing amber hex screen projected from his left bracer, up whenever he isn’t attacking, healing or staggered.

- **What it blocks:** all of Reina’s attacks from his front, in every form: sword, arrows, specials and elements. A blocked hit does no damage, shows a hex ripple and a spark, and pushes Reina back slightly.
- **Heat bar:** a small bar on the bracer fills with each blocked hit. After 8 blocked hits the shield overheats and shorts out for 180 frames, with sparks and a dimmed bracer. The heat drains by one hit every 90 frames when nothing hits it.

| Opening | How Reina makes it | How long |
| --- | --- | --- |
| Recovery | Wait out one of his attacks; he’s unshielded during its recovery | about 42 frames |
| Overheat | Land 8 hits on the shield | 180 frames |
| Behind him | Dodge-roll past him; the shield only covers his front, and he takes 30 frames to turn | until he turns |
| Missile throwback | Catch his homing missiles with Magnetic form and throw them back: breaks the shield and staggers him | 150 frames |
| Drone down | Knock the drone out of the air (see Drone); his shield runs at half power, overheating after 4 hits | 360 frames |
| Healing | His shield is down while the healing ray runs | until the ray ends |

- **No damage through the shield:** chip damage isn’t allowed; openings are the only way to hurt him.
- **Readability:** the shield must always show clearly whether it’s up (bright hex screen), overheated (sparks, flicker) or down (bracer dark).

## The drone

The drone is his weapon platform: olive and black, with a glowing amber lens, side fins and an under-slung twin cannon, matching the concept image. It hovers over his shoulder (about 80 px behind and 150 px above him) and bobs gently.

- **It only acts on his command:** every drone attack starts with Jack’s wrist tell (see Attacks). It never attacks on its own.
- **Shielded from elements:** fire, ice, storm, magnetic and earth attacks ripple off a faint shell around it and do nothing. Magnetic form can’t grab it.
- **Plain attacks knock it down:** sword hits and arrows (with no element) damage it. It has 60 HP.
- **Knocked down:** at 0 HP it sparks, drops to the ground and lies there for 360 frames. While it’s down he can’t use any drone attack, and his shield runs at half power. Then it lifts off with full HP.
- **Where it is when it attacks:** it moves to a firing spot first (flame: level with Reina’s chest, 200 px from her; missiles and lasers: above him; healing: directly over his head), so it can be reached by a jump or an arrow during most attacks.
- **Never in the way:** it doesn’t block Reina’s movement, and touching it doesn’t hurt her.

## Attacks

Every drone attack starts with the same tell: Jack raises his left forearm, presses a button on his wrist computer, it beeps, and its screen flashes the attack’s colour. The tell lasts at least 30 frames, so players learn to read his wrist. Damage is in Reina’s HP (out of 100); frames are at 60 per second.

| Attack | From phase | Tell colour | Tell / active / recovery (frames) | Damage | How Reina deals with it |
| --- | --- | --- | --- | --- | --- |
| Drone flamethrower | 1 | Orange | 36 / 120 / 42 | 3 every 10 frames, up to 15, plus burning | A long flame aimed at her that sweeps 60 px up and down. Jump or roll out of it, or knock the drone down. Ice form takes half. Based on Nightshade’s flame. |
| Homing missiles | 1 | Red | 34 / 2 missiles / 42 | 10 each | Two missiles turn slowly toward her (max 3° a frame), live 240 frames. Outrun or dodge them, cut them down with the sword, or catch them with Magnetic form (R2 / E) and throw them back at him. |
| Drone lasers | 1 | Cyan | 32 / reticle 48 / barrage 30 / 42 | 16 as one hit | A reticle locks onto where Reina stands, then the whole barrage lands there. If one bolt hits, they all do, as a single 16-damage hit. Moving out of the reticle avoids it completely. |
| Healing ray | Below 50% HP | Green | 30 / up to 150 / 30 | Heals him | See Healing ray. |
| Laser baton combo | 1 | (no wrist tell) | 18 / 3 hits / 40 | 6, 6, 10 | Three swings of a glowing energy baton when she’s within 150 px. Based on Nightshade’s four-stage combo and baton strikes, cut to three hits. Block or dodge; his recovery is an opening. |
| Laser baton rush strike | 1 | (no wrist tell) | 22 / 14 / 44 | 12 + knockback | A lunge of 260 px ending in a two-handed overhead strike, used from 200–400 px. Based on Nightshade’s running arc kick and downward baton strike. Jump or roll through it; the long recovery is an opening. |
| Ground taser trap | 2 | Yellow | 30 / 180 / 30 | 8 + electrocution stun (40 frames) | He tosses two prongs that electrify a 220 px strip of ground. Jump over or stay out of it. Storm form is immune. Based on Nightshade’s dual ground tasers. |
| Wrist laser counter | 2 | (red flash on the wrist) | 8 / 6 / 34 | 8 + knockback | If Reina lands 4 hits on his shield within 60 frames, he answers with a fast wrist-laser shot. Stops shield-mashing. Based on Nightshade’s wrist laser counter. |
| EMP pulse | 2 | White | 40 / 12 / 40 | 4, cancels Storm or Magnetic form | Used when she’s been in Storm or Magnetic form for 8 seconds or more. A white ring expands from his wrist (400 px). Hit by it, she turns back to Normal form for 300 frames. Jump over the ring or stay outside its reach. |
| Drone overdrive | 3 (once) | Flashing cyan | 50 / 3 barrages / then drone down | 16 per barrage | The drone circles the arena and fires the laser barrage three times in a row, a reticle each time. Then it overheats and stays down for 480 frames, his big opening to be finished. |
| Robot reinforcement | 2 (on entry) | Blue | 40 / — / 30 | — | He presses his wrist and one Clockwork Guard drops in from the loading dock. Never more than one guard at a time. |

## Healing ray

Once Jack is below 50% HP, he tries the healing ray every so often: when Reina is far away, and sometimes right after he’s knocked her down. The drone hovers above his head and bathes him in a column of green-white light.

- **Heal rate:** 1% of his max HP (9 HP) every 5 frames, up to 30% (270 HP) per ray, so a full ray takes 150 frames.
- **When he tries it:** only below 50% HP, only when the cooldown has run out, and only when one of these is true:
  - Reina is more than 380 px away (he tries it on 60% of decision checks when this is true), or
  - Reina has just been knocked down and is still on the ground (40% chance).
- **What ends it:** any hit on Jack from a melee attack, a special or an element ends the ray at once, and that hit lands, because his shield is down while he heals. Knocking the drone down also ends it.
- **Immune to arrows:** arrows (any form) fizzle out in the light column. They neither damage him nor end the ray. Reina has to close the distance.
- **Cooldown:** 900 frames after a full ray, 480 frames after a ray that was ended early.
- **No cap on attempts:** he keeps trying as long as the rules above allow; the cooldown and the need for distance are the limits.
- **Readability:** his HP bar shows the healing as a bright green segment growing, and the light column has a soft hum, so players know to rush him.

## AI decisions

Jack picks his next move when the gap after his last attack has run out, checking these rules from the top; the first that applies wins.

1. **Staggered, overheated or turning:** no new move; he recovers first.
2. **Phase change due:** play the phase beat (and the Clockwork Guard call on entering phase 2).
3. **Shield being mashed** (phase 2+): 4 shield hits within 60 frames → wrist laser counter.
4. **EMP** (phase 2+): Reina has been in Storm or Magnetic form for 8 seconds or more, she’s within 400 px, and EMP’s cooldown (600 frames) is over → EMP pulse.
5. **Healing ray:** below 50% HP, cooldown over, drone up, and Reina more than 380 px away (60%) or knocked down (40%) → healing ray.
6. **Drone overdrive** (phase 3, once): drone up and Reina more than 200 px away → overdrive.
7. **Close (under 150 px):** laser baton combo (70%) or step back and use a drone attack (30%).
8. **Mid-range (150–400 px):** rush strike (35%), flamethrower (25%), lasers (25%), taser trap in phase 2+ (15%).
9. **Far (over 400 px):** homing missiles (40%), lasers (35%), walk in to mid-range (25%).

**Pacing and fairness**

- **Gaps:** after each move he waits the phase’s gap (120–150 frames in phase 1, 90–120 after), shielded, walking to keep 200–350 px from Reina.
- **No repeats:** never the same drone attack three times in a row; pick another if so.
- **One drone attack at a time:** the drone finishes one attack before the next. Only in phase 3 can a drone attack overlap a baton attack.
- **Drone down:** skip every drone rule while it’s down; he uses the baton and walks after her instead.
- **Loading dock:** in phase 2 and 3, when Reina has hit him twice in a row, he may jump up onto the dock (25%) and fire from there; he drops back down after his next attack.
- **Guard reinforcement:** while the Clockwork Guard is alive, add 30 frames to his gaps, so the two together are hard but readable.

## Forms and elements

Jack is human, so every form hurts him normally once Reina is past his shield. Only his drone is shielded from elements.

| Reina’s form | Against Jack | Against the drone | Notes |
| --- | --- | --- | --- |
| Normal | Normal damage | Damages it | Sword and arrows can knock the drone down |
| Fire | Normal damage | No effect |  |
| Ice | Normal damage | No effect | Takes half damage from the flamethrower |
| Storm | Normal damage | No effect | Immune to the taser trap. His EMP cancels Storm form |
| Magnetic | Normal damage | No effect, can’t grab it | Can catch his homing missiles and throw them back. His EMP cancels Magnetic form |
| Earth | Normal damage | No effect |  |

- **Arrows:** a plain (Normal form) arrow damages the drone; elemental arrows ripple off it. No arrow hurts Jack while the healing ray runs.
- **EMP and form cancels:** while cancelled, Reina can’t switch back to Storm or Magnetic for 300 frames; other forms are still available.

## Intro, defeat and escape

The fight opens with Jack revealing himself and closes with the drone carrying him away, so he can return later.

**Intro (about 6 seconds, skippable)**

1. Reina walks into the yard. The drone drops down in front of her, lens glowing, and backs off.
2. Jack steps out from behind the crates, surprised: another human, here.
3. In a few short lines he reveals he built the Factory and its robots, and hints that he has plans for the world that Reina won’t like.
4. He extends the laser baton, the shield snaps on, and the fight starts.

**Defeat**

1. At 0 HP his shield fizzles out and he drops to one knee, panting, baton dimming (kneel held for 90 frames).
2. He taps his wrist. The drone flies over him and lowers a grip (the clamp under its body in the concept image).
3. He grabs it and is lifted up and away over the Factory wall (120 frames), with a parting line that he isn’t finished.
4. The exit to Skyrail Landing unlocks.

- **Safe exit:** he can’t be hit after the kneel starts, and the drone can’t be shot down during the escape.
- **Dialogue:** text lines in the banner area, like other story beats; the exact words are GT’s to write.

## Art needed

Jack and his drone need new sprite sheets that follow `ART-PIPELINE.md` (12 or more drawings per move, one scale, feet on one baseline, a manifest, transparent background, facing right). Nightshade’s Urban Fracture sprites are a reference for move timing only: her body and outfit are different, so none of her drawings are reused.

**Jack** — `dist/assets/jack-taylor/`, cell 448 × 448, baseline y = 432, centre x = 224, standing height 232 px in the art (178 px in game, a head taller than Reina’s 166).

| Sheet | Drawings | What it shows |
| --- | --- | --- |
| `idle.png` | 12, loop | Shield up on the left bracer, baton held low, breathing, glancing at the wrist screen |
| `walk.png` | 12, loop | Measured walk with the shield up |
| `wrist.png` | 12 | Raises the left forearm, presses the wrist computer, screen flashes, lowers it (the tell for every drone attack, EMP and reinforcement) |
| `baton-combo.png` | 12 | Three laser baton swings: 4 wind-up, 4 strikes, 4 recovery |
| `baton-rush.png` | 12 | Lunge into a two-handed overhead strike; marked `shifts` |
| `taser.png` | 12 | Tosses the two taser prongs |
| `wrist-laser.png` | 12 | Snap aim and shot from the right wrist |
| `block.png` | 6, short | Shield takes a hit and he braces |
| `shield-break.png` | 12 | Shield shorts out, he staggers back |
| `heal.png` | 12, loop | Arms slightly out, head tipped back in the light |
| `hurt.png` | 6, short | Hit reaction |
| `knockdown.png` | 12 | Falls and gets up |
| `jump.png` | 12 | Jumps up onto and down from the loading dock; airborne drawings listed |
| `kneel.png` | 12 | Drops to one knee, panting (defeat) |
| `escape.png` | 12 | Reaches up, grabs the drone’s grip and is lifted; airborne drawings listed |

**Drone** — `dist/assets/jack-drone/`, its own manifest, about 150 px wide in game.

| Sheet | Drawings | What it shows |
| --- | --- | --- |
| `hover.png` | 12, loop | Hovering, fins adjusting, lens pulsing |
| `fire.png` | 12 | Cannon recoil for missiles and lasers |
| `flame.png` | 12 | Nozzle open for the flamethrower |
| `heal.png` | 12, loop | Lens open, beaming down |
| `down.png` | 12 | Sparks, falls, lies on the ground, then lifts off |
| `carry.png` | 12, loop | Grip lowered, lifting (for the escape) |

The flame, missiles, laser bolts, reticle, taser field, EMP ring, healing light and shield are drawn by the game, like other effects, so they can be timed and faded.

## Steps for the AI

Build Jack in four steps, one per session, committing and stopping after each. Follow `AGENTS.md` (or `CLAUDE.md`), `ART-PIPELINE.md` and this doc. Edit `dist/index.html` and other large files with targeted replacements only.

1. **Art — Jack** (`Jack Taylor art 1: sheets`): draw every Jack sheet in Art needed into `dist/assets/jack-taylor/`, write its `manifest.json` (with `tell`, `active`, `recover` and `hit` drawings, `airborne` for jumps and the escape), run `python3 tools/check-sprite-sheet.py dist/assets/jack-taylor/manifest.json` and fix every FAIL. Follow the concept image in `art-briefs/jack-taylor/concept.png`.
2. **Art — drone** (`Jack Taylor art 2: drone`): the same for `dist/assets/jack-drone/`.
3. **Arena and boss** (`Jack Taylor: Rear Loading Yard boss`):
   - Add the Rear Loading Yard to `FACTORY_AREA` in `dist/factory-floor.js` between Dispatch Hangar and Skyrail Landing, with a background plate `assets/factory-yard.webp` (draw it: the Factory’s back wall, smokestacks, rail siding, crates, floodlights, loading dock) and a `jackBoss:true` flag. Keep the area indices of existing rooms that other code relies on working (check uses of `next`, `lower` and area numbers).
   - Write the boss in a new `dist/jack-taylor.js`: constants object `JACK_TAYLOR`, spawn, update (AI decisions, shield, drone, attacks, healing ray, phases), paint (Jack, drone, effects) and HUD (HP bar with the healing segment, shield heat bar). Use `dist/hunter-machine.js` (the Eliminator) as the model for structure, and `eliminatorCancel` for the EMP’s form cancel. Use the Magnetic R2 / E handling in `dist/factory-assassin.js` (`magneticInput`) as the model for catching the missiles.
   - Load it in `dist/index.html`, add Jack to `tools/enemy-roster.json` as the Factory’s last boss, and run `python3 tools/audit-enemy-art.py jack-taylor`.
4. **Tests and tuning** (`Jack Taylor: tests`): add `tests/jack-taylor.test.cjs` and run `node --test tests/*.test.cjs`; everything must pass.

**Tests to add**

- [ ] The shield blocks front hits in every form and lets back hits through
- [ ] 8 blocked hits overheat the shield for 180 frames (4 while the drone is down)
- [ ] Recovery after each of his attacks leaves him unshielded
- [ ] A missile caught and thrown back with Magnetic form breaks the shield and staggers him for 150 frames
- [ ] Elemental hits do nothing to the drone; plain hits knock it down for 360 frames and block drone attacks meanwhile
- [ ] The laser barrage lands as one 16-damage hit or not at all
- [ ] The healing ray only starts below 50% HP, heals 9 HP every 5 frames up to 270, ignores arrows, and ends on any other hit
- [ ] The EMP cancels Storm and Magnetic forms and doesn’t affect other forms
- [ ] Phases change at 65% and 30%; overdrive happens at most once
- [ ] Defeat plays the kneel, then the drone carries him off and the exit unlocks

**Check in the game**

Open the Factory from the developer level picker and play the Rear Loading Yard. Record the fight and check that his feet stay on the ground, every wrist tell is readable, the shield clearly shows up, overheated and down, the drone never overlaps the HUD, and a full fight takes about 3–5 minutes for a player who reads his tells.
