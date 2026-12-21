# Riptide Shark – AI and balance

Source: Riptide Shark – AI and balance (GT, December 20, 2026). Concept: `art-briefs/riptide-shark/concept.png`.


## Who it is

The Riptide Shark is a deep-water predator: a hit-and-run hunter that circles, charges and bites as it passes, ambushes from offscreen once hurt, and can swallow Reina whole. Blood draws it, and her bleeding sends it into a frenzy.

|  |  |
| --- | --- |
| Type | Wildlife predator, underwater only |
| HP | 260 (lionfish 100, crimson piranha 36) |
| Look | Concept image `art-briefs/riptide-shark/concept.png`: storm-blue hide with glowing cyan vein lines, white belly, a crest of dark spiked scales along the back, amber eyes, scarred snout, jaws packed with teeth |
| Size | About 420 px long in game (Reina is 166 px tall) |
| Reina’s kit | Underwater she only has the Water suit: no elements. Bleeding can only be cured with the bandage moss pickup |
| Difficulty | A dangerous mid-to-late game threat; survivable by reading its tells, dodging out of its lines and striking its nose |

## Where it appears

The shark only swims where the water is deep enough to swim (Aqualis wading depth, under 178 px, stops it). It appears in two ways: placed in certain areas, and drawn by Reina’s blood.

**Placed**

- **Aqualis once flooded:** the city rooms after the dome shatters.
- **Trench Below:** Aqualis’s optional deep section.
- **A new underwater area:** still to be designed; reserve a `riptideShark` spawn entry for it.

**Drawn by blood**

- **When:** Reina is bleeding, is in swimmable water, and isn’t already fighting a shark.
- **Chance:** nothing for the first 180 frames of bleeding, then a 2% chance every 60 frames, guaranteed once she has been bleeding for 720 frames in total.
- **Warning:** the banner reads “Something smells blood…”, a low music sting plays, and its silhouette drifts through the murk for 120 frames before it closes in.
- **Arrives frenzied:** a shark drawn by blood starts in frenzy (see Frenzy).
- **Losing the scent:** if her bleeding stops (bandage moss) before the shark reaches her, it circles once at a distance and swims away.
- **Limits:** one shark at a time; never in boss rooms, shallow rooms or the airlock; a 1,800-frame cooldown after a blood-drawn shark leaves or dies.

## Movement and AI

Between attacks the shark circles Reina at 300–400 px, banking and turning, so it always looks like it’s sizing her up. Its silhouette and dorsal fin must stay readable against every background.

| State | What it does | Next |
| --- | --- | --- |
| Circle | Orbits Reina at 300–400 px, 2.6 px a frame (frenzy 3.5), changing direction every 3–5 seconds | An attack when the gap after its last attack has run out |
| Hit-and-run | Tell, charge, bite as it passes, glide on | Turn |
| Turn | Slows and swings round in a wide arc (40 frames) | Circle |
| Lurk | Offscreen after leaving for an ambush; a dark silhouette drifts through the murk | Ambush |
| Ambush | Returns from any edge, including above and below, and lunges at her | Turn |
| Death bite | Open-jawed approach; on contact, catches her | Escape window, or carries her off |
| Stunned | Rolls sideways, drifting, after a nose strike | Circle |
| Leave | Swims away (lost the scent, or after the death bite) | Gone |

**Choosing an attack** (checked from the top when the gap is over):

1. **Death bite:** cooldown (1,200 frames) over and Reina within 260 px; 15% chance, rising to 35% when she’s below 25% HP or stunned.
2. **Ambush:** shark below 50% HP and ambush cooldown (720 frames) over; 40% chance.
3. **Hit-and-run bite:** otherwise.

**Pacing:** 90–150 frames between attacks (frenzy 50–90). Never two death-bite attempts in a row.

## Attacks

Every attack has a readable tell. Damage is in Reina’s HP (out of 100); frames are at 60 per second. Frenzy adds 25% damage and 35% speed (see Frenzy).

| Attack | Tell / active / recovery (frames) | Damage | Bleeding chance | How Reina deals with it |
| --- | --- | --- | --- | --- |
| Hit-and-run bite (standard) | 36 / charge up to 70 / 40 | 14 | 1 in 6 | It curls its body back and flicks its tail (the tell), then charges in a straight line at 9 px a frame and snaps as it passes. It glides on past her, then turns. Swim up or down out of its line, or strike its nose as it arrives. |
| Ambush bite | Lurk 240–480 / warning 60 / lunge up to 50 / 50 | 28 | 1 in 3 | Only below 50% of its HP. It swims offscreen, lurks, then returns from any edge, including above and below, at 13 px a frame, and takes a powerful bite when close. Warning: 60 frames before the lunge, a bubble trail and an arrow at the screen edge show where it’s coming from, with a music sting. Dodge sideways to its path, or strike its nose as it arrives. |
| Death bite | 48 / approach up to 60 / — | Instant death (or escape) | Escape: always | Jaws open wide and its eyes roll back (the tell), then a slower approach at 6 px a frame. On contact it catches her in its mouth. See Death bite. Swim out of its path during the tell. |

## Death bite

Once caught in its jaws, Reina gets an escape window that is full above 25% HP and shrinks the lower her health falls below 25%. Missing it is instant death.

- **Caught:** the shark closes its jaws on her middle and holds her (paired art, Reina in its mouth). The banner shows **STRIKE ITS EYE!** with a press counter.
- **Escaping:** 8 attack presses within the window. Each press shows her striking its eye or gills, and the shark flinches.
- **Window:**

| Reina’s HP when caught | Escape window |
| --- | --- |
| Above 25% | 90 frames |
| 25% or below | 90 × (HP ÷ 25) frames, at least 12 |

- **Example:** at 20 HP the window is 72 frames, at 10 HP 36 frames, at 3 HP 12 frames.
- **Escaped:** the shark spits her out and recoils (stunned for 40 frames). She takes 10 damage and always starts bleeding, which sends the shark into a frenzy.
- **Not escaped:** it bites down hard (instant death), turns and carries her offscreen in its jaws in 70 frames, leaving a cloud of bubbles and a red haze. Then the usual game-over and checkpoint.
- **Never cheap:** the death bite can’t start while she’s already in a hit reaction from another bite, and it’s never the first attack of an encounter.

## Bleeding

The shark uses the game’s existing bleeding status (`dist/marsh-bleeding.js`): 480 frames, losing 1% HP every 60 frames, never below 10%. Its bites roll for bleeding like this:

| Cause | Chance to start bleeding |
| --- | --- |
| Hit-and-run bite | 1 in 6 |
| Ambush bite | 1 in 3 |
| Escaping the death bite | Always |

- **Already bleeding:** a bleeding hit refreshes the 480 frames, as it does for the Colossus.
- **The cure:** underwater, Reina has no elements, so bandage moss is the only cure. Place moss pickups in every shark area (at least one per screen) and let them respawn 900 frames after use.
- **Events:** listen with `onReinaBleed` for `OnReinaBleedStart` (starts a frenzy, or draws a shark) and `OnReinaBleedEnd` (begins calming a frenzy, or makes an approaching blood-drawn shark lose the scent).

## Frenzy

The shark frenzies when Reina starts bleeding during the fight, and a shark drawn by blood arrives frenzied. While frenzied, its attacks can’t be interrupted except by a hit to its nose.

|  | Normal | Frenzy |
| --- | --- | --- |
| Speed (circling, charges, lunges) | as listed | +35% |
| Damage | as listed | +25% (hit-and-run 18, ambush 35) |
| Gap between attacks | 90–150 frames | 50–90 frames |
| Paths | Smooth arcs | Erratic: sudden zigzags while circling |
| Armour during attacks | None | Hits during a tell, charge, lunge or approach don’t interrupt it; they still do damage. A hit on the nose still stuns it |
| Nose strike stun | 120 frames | 160 frames (reckless) |

- **Look:** red tint in the eyes and cyan veins, a body tremor, and a cloudy red wake behind it.
- **Calming:** the frenzy ends 300 frames after her bleeding stops (bandage moss). If she starts bleeding again in that time, it stays frenzied.
- **Death bite:** a frenzied shark is no likelier to try it, so frenzy raises the pressure without stacking instant deaths.

## Fighting it in the Water suit

Reina’s best weapon is the nose strike: hitting its snout as it arrives stuns it and opens it up. Everything else is reading its tells and keeping out of its lines.

- **The nose:** the front 50 px of its head. A Water suit attack that lands there while it’s charging, lunging or approaching stuns it for 120 frames (160 in frenzy): it rolls sideways, drifting, belly showing.
- **Stunned:** takes 50% extra damage. The ideal moment to deal damage.
- **Body hits:** normal damage anywhere else. Out of frenzy, a body hit during its tell interrupts the attack; in frenzy it doesn’t (armour).
- **Dodging:** charges and lunges are straight lines, so moving up or down out of the line avoids them. The death-bite tell is the longest (48 frames), so swim clear of its path when its jaws gape.
- **Retreat:** the shark can’t follow her into wading-depth water (under 178 px). Reaching shallow water ends its pursuit for now; it circles at the edge, then swims away after 300 frames.
- **Healing:** bandage moss stops bleeding and calms a frenzy 300 frames later.

## Defeat and leaving

At 0 HP the shark thrashes for 40 frames, then drifts upward belly-up, fading into the dark over 120 frames. It drops nothing; it’s wildlife.

- **Placed sharks** stay gone until the area reloads from a checkpoint.
- **Blood-drawn sharks** start the 1,800-frame cooldown when they die or swim away.
- **Swimming away** (lost the scent, or Reina reached shallow water): it turns, accelerates and leaves through the nearest edge; it can return later by the normal rules.

## Art needed

The shark needs new sheets that follow `ART-PIPELINE.md`: 12 or more drawings per move, one scale, a manifest, transparent background, facing right. Folder `dist/assets/riptide-shark/`, cell 896 × 448, body centre x = 448, follow the concept image.

| Sheet | Drawings | What it shows |
| --- | --- | --- |
| `swim.png` | 12, loop | Cruising: tail sweeping, fins adjusting, gill slits pulsing cyan |
| `turn.png` | 12 | Swinging round in a wide arc |
| `charge.png` | 12 | Tell (body curls back, tail flick), then a straight charge |
| `bite-pass.png` | 12 | Snapping as it passes, jaws closing, then gliding on |
| `ambush.png` | 12 | Bursting in at full speed, jaws opening, powerful bite |
| `gape.png` | 12 | Death-bite tell: jaws open wide, eyes rolling back, slow approach |
| `stunned.png` | 12, loop | Rolled on its side, drifting, belly showing |
| `hurt.png` | 6, short | Hit reaction |
| `defeat.png` | 12 | Thrashing, then drifting upward belly-up |

**Paired art** (both drawn together, per `ART-PIPELINE.md`): Reina is always in the Water suit underwater, so each needs only one version.

| Sheet | Drawings | What it shows |
| --- | --- | --- |
| `deathbite-hold.png` | 12, loop | Reina held in its jaws around her middle, struggling and striking its eye |
| `deathbite-escape.png` | 12 | It spits her out and recoils |
| `deathbite-kill.png` | 12 | It bites down, turns and swims away with her |

The frenzy tint, red wake, bubbles, warning arrow and blood haze are drawn by the game.

## Steps for the AI

Build the shark in three steps, one per session, committing and stopping after each. Follow `AGENTS.md` (or `CLAUDE.md`), `ART-PIPELINE.md` and this doc; edit `dist/index.html` and other large files with targeted replacements only.

1. **Art** (`Riptide Shark art: sheets`): draw every sheet in Art needed into `dist/assets/riptide-shark/`, including the three paired death-bite sheets, write `manifest.json` (with `tell`, `active`, `recover` and `hit` drawings), run `python3 tools/check-sprite-sheet.py dist/assets/riptide-shark/manifest.json` and fix every FAIL. Follow `art-briefs/riptide-shark/concept.png`.
2. **The shark** (`Riptide Shark: AI, frenzy and blood spawns`):
   - Write `dist/riptide-shark.js` with a `RIPTIDE_SHARK` constants object (every number in this doc), make, update and paint functions, using `dist/crimson-piranha.js` and `dist/lionfish.js` as models for an underwater enemy.
   - Hook it into Aqualis’s underwater enemies (`updateEnemies` in `dist/aqualis-city.js`): placed sharks in the flooded city rooms and Trench Below, and a spawn entry for the future underwater area.
   - Blood spawns and frenzy: listen with `onReinaBleed` (`dist/marsh-bleeding.js`), and roll the bleeding chances with `startReinaBleed`.
   - Death bite: escape presses use the attack button; on failure, use the game’s normal defeat and checkpoint flow.
   - Add bandage moss pickups to every shark area.
   - Load the file in `dist/index.html`, add the shark to `tools/enemy-roster.json`, and run `python3 tools/audit-enemy-art.py riptide-shark`.
3. **Tests** (`Riptide Shark: tests`): add `tests/riptide-shark.test.cjs` and run `node --test tests/*.test.cjs`; everything must pass.

**Tests to add**

- [ ] It never enters water shallower than 178 px, and gives up when Reina reaches it
- [ ] Bleeding chances: hit-and-run 1 in 6, ambush 1 in 3, death-bite escape always (seeded random)
- [ ] Ambush only below 50% HP; it returns from any edge, including above and below, with a 60-frame warning
- [ ] Death bite escape window: 90 frames above 25% HP, 90 × HP ÷ 25 (at least 12) at 25% or below; 8 presses escape; failure kills her
- [ ] Bleeding mid-fight starts a frenzy (+35% speed, +25% damage, shorter gaps); it ends 300 frames after the moss cure
- [ ] Frenzy armour: body hits don’t interrupt its attacks; a nose hit still stuns it (160 frames)
- [ ] Bleeding outside a fight draws one frenzied shark within 720 frames; curing first makes it leave; cooldown 1,800 frames

**Check in the game**

Play Trench Below and a flooded city room. Record a fight and check that every tell reads clearly, the ambush warning shows where it’s coming from, the death-bite pair lines up with Reina in its jaws, and the frenzy is clearly visible.
