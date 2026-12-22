# Toxic Hollow — Frantic Frog arena: build instructions

Source: Claude Doc "Toxic Hollow — Frantic Frog arena: build instructions" (https://claude.ai/artifact/JRXkVNP7FHXL9gvz9QGewG), 22 December 2026. The boss: `art-briefs/frantic-frog.md`. Look: `art-briefs/frantic-frog/concept.png`.

## Overview

Toxic Hollow is Mirkmire Marsh’s new 8th and last area, after Colossus Basin: a locked, single-screen boss arena for the Frantic Frog, split into two solid banks with a slowing marsh between them. The frog itself is in `art-briefs/frantic-frog.md`; this brief covers the arena it fights in.

- **Where it goes in the code:** a new last entry in `MARSH_AREAS` in `dist/mirkmire-marsh-v2.js`, named `'Toxic Hollow'`, with `arena:true` and `boss:'frantic-frog'`, and a matching 8th entry in `MARSH_PLATFORMS` in `dist/marsh-platforms.js`.
- **Reuse what the marsh has:** `marshPool` for the water, the existing `wading` footing for slowing Reina, `marshPlatform` for stones and lily pads, the Ice Stone (`iceGem`) and the healing herbs.
- **Colossus Basin changes role:** it becomes an ordinary area with an elite Marsh Colossus (see the Colossus brief), and its exit now leads on to Toxic Hollow instead of ending the level.
- **Screen:** one fixed screen, 1,120 px wide, with no scrolling, like Colossus Basin.

## Layout

Positions are in area pixels, 0 to 1,120 from west to east. Reina enters on the west bank; the frog waits on the east bank.

| Piece | Position | Details |
| --- | --- | --- |
| Arena walls | x 40 and x 1,080 | Invisible walls while the fight is on |
| West bank | x 40 to 360 | Solid ground. Reina enters at x 72 |
| Ice Stone | x 137, west bank | `iceGem:137`, as in Colossus Basin: press Up to take Ice form |
| Marsh edge | x 360 to 400 | `marshPool(360,400,'shallow','hollow')`: ankle-deep |
| The marsh | x 400 to 760 | `marshPool(400,760,'wading','hollow')`: knee-deep |
| Marsh edge | x 760 to 800 | `marshPool(760,800,'shallow','hollow')`: ankle-deep |
| East bank | x 800 to 1,080 | Solid ground. The frog starts at x 930, facing west |
| Rune stones | Centred on x 450, 580 and 710 | Each 80 px wide, 22 px above the water; breakable (see Arena systems) |
| Lily pads | Centred on x 515 and 645 | Each 110 px wide, at the waterline; they sink after 90 frames under Reina |
| Healing herbs | x 112 (west bank) and x 1,010 (east bank) | One on each bank; each grows back 45 seconds after it is picked |
| Bandage moss | x 157 and x 928 | As in Colossus Basin, for Bleeding |

- **Footing speeds:** use the marsh’s existing values in `MIRE_FOOTING`: ankle-deep 75% and knee-deep 55% of Reina’s speed.
- **The frog in the water:** no slowdown for the frog anywhere.
- **Healing herbs cure Poisoned** as well as healing, so each bank has one.

## The intro

The first time Reina enters, a short scene shows Noctrya creating the frog. It lasts about 7 seconds and can be skipped by pressing any button.

1. **Reina walks in** to x 200 and stops; the walls appear and the music fades.
2. **Noctrya appears** on the east bank in a swirl of purple mist: a hooded sorceress in a dark cloak, face hidden, her staff tipped with purple light.
3. **A small, ordinary poison dart frog** hops onto a rune stone at x 710.
4. **She points her staff** at it; a beam of purple light hits it (40 frames).
5. **The frog swells** over 90 frames into the Frantic Frog, cracking the stone under it, while green fumes rise.
6. **Noctrya fades away** into mist with a low laugh.
7. **A title card:** “Frantic Frog — The Toxic Maw”, then the fight begins with the frog on the east bank.

- **Retries:** after the first viewing, a retry skips straight to step 7.
- **Reina can’t act** during the scene and can’t be hurt; the frog can’t act until the title card ends.
- **The cracked stone** grows back before the fight starts.

## Arena systems

Timings are frames at 60 per second.

### The marsh

- **Slowing Reina:** the existing marsh footing does this; nothing new is needed.
- **The frog:** ignores footing; it moves, hops and slides at full speed in the water.

### Rune stones

- **Solid:** standing on one is solid ground, at full speed.
- **Breaking:** a Crushing Leap landing within 120 px, or a Belly Slide passing through, breaks a stone. It splits and sinks; anyone on it drops into the marsh.
- **Growing back:** 600 frames later it rises again with its runes glowing, over 40 frames.

### Lily pads

- **Under Reina:** they hold for 90 frames, sink for 120, then float back up (`sinkAfter`, as the Driftwood Crossing logs use).
- **Shockwaves:** a Crushing Leap shockwave sinks every lily pad at once.

### Toxic puddles

- **Stored as:** a list on the area, each puddle with its position, radius (50 px), surface (bank, marsh or ice) and end time.
- **On a bank:** stays put for 360 frames.
- **On the marsh:** drifts 0.3 px per frame toward the middle of the marsh, for 360 frames.
- **Damage:** 1.5% of Reina’s health every 30 frames while her feet are inside it. Being in the air doesn’t count.
- **Limit:** at most 6 puddles; a new one removes the oldest.

### Freezing patches

The marsh already freezes whole channels for 120 frames, and only lets Reina freeze it when she isn’t standing in the water (`marshIceFooting`). Toxic Hollow keeps that rule but freezes patches instead.

- **Config:** add `icePatch:{width:260,life:480,max:2,crack:90}` to the area, and have `freezeMarshWater` make a patch when the area has it.
- **A patch:** 260 px wide, centred where the ice attack hit the water and kept inside x 360 to 800. Solid for 480 frames; cracks show for the last 90.
- **Limit:** two patches at once; a third replaces the oldest.
- **Checks:** `marshFrozen` answers by position inside a patch, so Reina gets full speed and solid footing on it.
- **Trapping the frog:** if the frog is inside a patch when it forms, it is trapped, as the frog brief says. Puddles inside a patch freeze and vanish.
- **Belly Slide:** uses the patch’s edges for the skid.

### Fire and storm

- **Fire on puddles:** a fire attack touching a puddle burns it away in a puff of steam.
- **Fire on the mist:** in phase 2, a fire hit on the frog clears its toxic cloud for 600 frames.
- **Storm in the water:** a storm hit on the frog while it stands in unfrozen marsh water sends an arc across the water and makes it flinch for 30 frames, at most once every 120 frames. Reina is never shocked by it.

### Dragonflies

- **Four** drift over the arena at heights of 180 to 260 px.
- **Popping:** any hit or arrow pops one; a new one flies in every 20 seconds, up to four.
- **Use:** only the frog’s phase 2 Fly Snack uses them.

### Phase 2 changes to the arena

- The water tints greener and a low fog layer thickens over it.
- The rune stones’ glow turns from teal to Noctrya’s purple.
- The light shafts dim. None of this changes the footing.

## Arena rules

- **Locked in:** the walls at x 40 and 1,080 hold from the intro until the frog is defeated.
- **Only the frog:** no other enemies spawn here. Marsh mosquitoes and blood-drawn enemies stay out, even if Reina is Bleeding.
- **Checkpoint:** entering Toxic Hollow is a checkpoint. If Reina falls, she restarts at x 72 with full health, and the frog restarts at full health in phase 1.
- **What resets on a retry:** stones, lily pads, puddles, ice patches, herbs, dragonflies and the phase 2 arena look.
- **The boss bar:** “Frantic Frog — The Toxic Maw” along the top, with a tick at 25% marking the frantic phase.

### Defeat and exit

1. **The frog collapses** and the corruption drains out of it as purple mist (16 frames of defeat art).
2. **It shrinks back** into a small ordinary frog, which blinks and hops into the marsh.
3. **The arena clears:** the fog lifts, the stones’ glow returns to teal, and the water clears.
4. **The walls drop** and an exit arrow appears at the east edge, leading out of Mirkmire Marsh.

- **Afterwards:** revisiting Toxic Hollow shows the calm, cleared arena with no boss.

## Look and readability

The arena should look like the frog’s concept art: a dim, overgrown hollow of twisted mangroves with hanging moss, shafts of light, and old rune stones half sunk in still, dark water with lily pads and water lilies.

- **Banks vs marsh at a glance:** the banks are lit, mossy earth and stone; the marsh is darker, reflective water with a visible waterline. A player should never wonder whether a spot is solid.
- **Stones and pads:** the rune stones’ teal glow marks them as safe footing; a pad about to sink tilts and shows bubbles for its last 30 frames.
- **Puddles:** bright toxic green with a pulsing outline, so they read on dark water and brown earth alike.
- **Ice patches:** pale blue-white with a hard edge; cracks spread over the last 90 frames.
- **Telegraphs on top:** the frog’s shadow marker, croak ring and puddles draw above the water and fog layers.
- **Fog:** the phase 2 fog stays low (below Reina’s knees) and never hides puddles, markers or the frog.
- **Layers, back to front:** sky and canopy, distant mangroves and ruins, the water surface, the banks, stones and pads, the actors, the foreground reeds and lilies (kept to the bottom edge, never over the play area).

## Art needed

| Art | Size or drawings | Notes |
| --- | --- | --- |
| Background plate | `dist/mirkmire-8.webp`, 1,254 × 627 like the other marsh plates | Calm version |
| Phase 2 overlay | Same size | Greener water tint, purple stone glow, dimmer light |
| Rune stone | Whole, breaking (12), broken, regrowing (12) | Teal runes; a purple-runes version for phase 2 |
| Lily pad | Floating, tilting, sinking (12) | Can reuse `marsh-prop-lily.webp` scaled up |
| Toxic puddle | 12, looping | Bubbling with a pulsing outline |
| Ice patch | Forming (12), solid, cracking (12) | Tiles to any width |
| Fog layer | Looping strip | Low and thin |
| Dragonfly | 12, looping | Plus a 12-drawing pop |
| Noctrya | Appear, cast, fade (12 each) | Hooded sorceress with a purple-lit staff |
| Small frog | Hop (12), swell (16 drawings over 90 frames) | Used in the intro, and reversed in the defeat |

The frog’s own art is in `art-briefs/frantic-frog.md`.

## Steps for the AI

Build in this order, one step per session. Run `node --test tests/*.test.cjs` before every commit, and check each step in the game at `dist/index.html?level=marsh&checkpoint=8`.

1. **Art:** everything in Art needed.
2. **The area:** add Toxic Hollow to `MARSH_AREAS` and `MARSH_PLATFORMS` with the layout, walls, Ice Stone, herbs and bandage moss, and make Colossus Basin lead into it.
3. **Stones, pads and puddles:** breaking and regrowing stones, sinking pads, the puddle list with drift and damage.
4. **Freezing patches:** the `icePatch` mode for `freezeMarshWater` and `marshFrozen`, keeping the existing “not while standing in water” rule.
5. **The intro, rules and defeat:** Noctrya’s scene, skipping on retries, the checkpoint and resets, the defeat and exit.
6. **Fire, storm, dragonflies and the phase 2 look**, once the frog exists.

## Tests

Add `tests/toxic-hollow.test.cjs` covering:

- [ ] Toxic Hollow is the 8th marsh area, follows Colossus Basin, and locks its walls until the frog is defeated.
- [ ] Ankle-deep and knee-deep footing slow Reina to 75% and 55%; banks, stones and ice patches don’t.
- [ ] Stones break from a nearby leap landing or a slide and grow back after 600 frames; lily pads sink after 90 frames under Reina.
- [ ] Puddles last 360 frames, drift only on the marsh, do 1.5% every 30 frames to grounded feet, and cap at six.
- [ ] Ice patches are 260 px, last 480 frames, cap at two, and never form while Reina stands in the water.
- [ ] Fire burns away puddles; healing herbs cure Poisoned and grow back after 45 seconds.
- [ ] A retry resets the arena and skips the intro; defeat clears the arena and opens the exit.
