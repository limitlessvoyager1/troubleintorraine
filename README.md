# Trouble in Torraine

The playtest includes Sunny Glade, Corrupted Sunny Glade, Sunmirror Lake, Overgrown Ruins, Mirkmire Marsh, Treetops, Duskrise Cliffs, Volcano, Factory and Stormwild Jungle. Mirkmire Marsh includes the Carnivorous Plant and Poisonous Plant encounters.

## Run locally

Open `dist/index.html` in a browser with all of `dist/` available. For localhost playback, run `python3 -m http.server 8000`, then open `http://localhost:8000/dist/`.

Open `dist/?level=treetops&checkpoint=1` from the local server to start Treetops, or choose it from the developer panel. Checkpoint 3 starts the Terror-dactyl encounter in Crown Crossing.

Use the **Duskrise Cliffs** link from the playtest or open `dist/?level=duskrise` from the local server. The Mountain Ram patrols the first shelf in **The Ascent**. Oreman is the Summit mini-boss. Select **Oreman** under **Practice enemy** to test all forms, including Storm armor breaks and Magnetic ore returns. The Duskrise Kestrel hunts in **Windcut Traverse** (`dist/?level=duskrise&checkpoint=2`). For testing its elemental reactions with the full combat controls, select **Duskrise Kestrel** under **Practice enemy** in the developer panel.

The six-screen **Volcano** playtest starts at `dist/?level=volcano`. Select a screen in **Developer panel → Volcano checkpoint**, or append `&checkpoint=1` through `&checkpoint=6`. Checkpoint 5 is Embervein Passage, a level walkway through the lava-veined cave between Obsidian Hollow and Escape Vent. Press Up at a gem to change forms. In Ice Form, use Unique (E / R2) near a frost seam to cool a small foothold, or land a nearby Ice attack. The cooled rock stays until the screen resets. The **Caldera Brute** appears in Ashfall Approach and resists Fire damage. Ice deals 50% more damage to it. Fire Form ignores its lava pools and chest beam. Its physical attacks still hit. Reaching daylight in Escape Vent completes the level.

## Project files

- `dist/index.html` contains the game, stage data, and UI.
- `dist/assets/` holds bundled assets. The game also reads art and gameplay modules directly from `dist/`.
- `src/elemental-effects.js` contains the source renderer for elemental auras and effects.
- `tools/build-elemental-effects.cjs` updates the elemental renderer in the playable build.
- `tests/sunny-glade.test.cjs` covers gameplay. Run `node --test tests/*.test.cjs`.
- `ELEMENTAL-EFFECTS.md` documents the current visual requirements.
- `ART-PIPELINE.md` sets the rules for all character and creature art; `art-briefs/` holds per-creature briefs, including the staged Reina redraw (`art-briefs/reina.md`; `node tools/export-reina-reference.cjs` exports her current sprites for reference). Check a sprite sheet with `python3 tools/check-sprite-sheet.py <manifest>`, and see which enemies still need new art with `python3 tools/audit-enemy-art.py`.
- `AGENTS.md` and `CLAUDE.md` give AI tools the rules to read before changing the repo.

## Level checkpoints

Treetops and Duskrise Cliffs each have seven checkpoints. Use E or R2 in Storm Form outdoors in Duskrise Cliffs to launch Gale Slash.

### Factory

Use `dist/?level=factory&checkpoint=1` through `11` for Assembly Floor, Sorting Bay, Freight Lift Shaft, Maintenance Shop, Brassfall Foundry, Stamping Hall, Reactor Approach, Reactor Bay, Turbine Gallery, Dispatch Hangar and Skyrail Landing. Jump glowing vents and wait for the presses to retract. Defeating A-Type-900 gives you 18 seconds to reach Skyrail Landing. In Storm Form press R2 near a lift terminal, then board the lift for the upper exit. Walk underneath to take the lower route. Checkpoint 12 is Coolant Gallery, connecting Freight Lift Shaft to Brassfall Foundry. Checkpoint 13 is Transformer Vault, connecting Reactor Approach to Reactor Bay. The Factory uses `dist/factory-floor.js`, `dist/opti-eye.js` and `dist/factory-assassin.js`.

### Stormwild Jungle

Start at `dist/?level=jungle&checkpoint=1`. Change the checkpoint number to jump directly to an area.

| Checkpoint | Area | Route or mechanic |
| --- | --- | --- |
| 1 | Stormbreak Trail | Double jump onto the bridge for 12 or stay low for 2 |
| 2 | Snare Hollow | Lightning reveals enemies under the canopy |
| 3 | Thunder Rapids | Cross on rocks and watch for warnings before each wave |
| 4 | Sporefall Grove | Avoid the spores |
| 5 | Mudslide Run | Outrun the accelerating slide until it drains into the ravine |
| 6 | Emerald Hollow | Double jump onto the bridge for 13 or stay low for 7 |
| 7 | Sinking Basin | Escape quicksand or harden it with Earth |
| 8 | Gale Pass | Both paths from Emerald Hollow meet here |
| 9 | Twinveil Falls | Try Ice Hailfall against the snake |
| 10 | Tempest Gate | Watch for lightning strikes |
| 11 | Storm Crown | Final encounter |
| 12 | Cloudroot Span | Leads to Thunder Rapids |
| 13 | Sunbird Shrine | Leads to Gale Pass |

In Ice Form, face an enemy in open rain and press E or R2. Reina raises her sword, projects freezing mist and calls down four volleys of hail. Hailfall costs 15 Ice energy and recharges in six seconds. See `dist/stormwild-jungle.js` for the level and weather logic.

### Sunny Glade

Start at `dist/?level=entry`, `?level=arena`, `?level=lake` or `?level=falls`. The developer panel also lists all four starting screens. Select **Corrupted Sunny Glade** in the developer level dropdown, or open `dist/?level=corrupted-glade` for its crimson, blighted variant. Sunveil Falls starts with Sunmirror Lake already frozen for backtracking.

At Sunmirror Lake, use E or R2 to collect the Ice Stone. Stand on the shore marker and use the same button to freeze the water. Cross the ice and keep moving right for Sunveil Falls. Press Up at the stone arch to enter Overgrown Ruins. The original Up shortcut on the far bank still works.

The environmental renderer in `dist/sunny-glade.js` holds each background still. Separate foliage, sunlight, cloud, spray and water layers use the game clock. Run the local server described above for sky masking in browsers that restrict local file access.

### Mirkmire Marsh

Open `dist/?level=marsh&checkpoint=1` through `7` or choose a checkpoint in the developer panel. The route runs through Sedgebank Approach, Drowned Cypress, Lantern Reach, Sulfur Flats, Mangrove Narrows, Driftwood Crossing and Colossus Basin. The boss checkpoint has moved from 3 to 7.

Jump onto the drifting lilies from above. They sink after 1.5 seconds underfoot. The logs at Driftwood Crossing sink after about 0.87 seconds. Both return after a short delay. Wading remains available. At Sulfur Flats, yellow bubbles and a hiss warn of a vent. Wait for the green plume to clear or jump over it. A healing herb near the exit treats poison.

Mirkmire uses a common waterline with ankle, knee and waist depth. Normal walking and running ease to 75%, 55% and 35% of dry speed respectively over eight ticks. Storm and Earth have their own movement modifiers. Slippery ice and dry platforms remain distinct.

#### Magnetic Works

Maintenance Shop leads to Sentinel Repair Bay (checkpoint 14), then Induction Shaft (15). Use Up at a violet stone for Magnetic Form. Tap R2 near the dormant Heavy to link for eight seconds. Steer with left/right and use Attack to punch, or let it pursue nearby guards. Another R2, a damaging hit, or losing the form ends control. After three seconds the machine can be linked again. Outside sentinel range, hold R2 to pull a head, cog or fist and release to throw.

At the shaft, press R2 on the near bank to summon the carrier. Board it, tap R2 and steer right to dock at the Foundry exit. R2 stops manual control. Down on the near bank takes the Coolant Gallery detour without a power requirement.

### Frostspire Mountain

Open `dist/?level=frost&checkpoint=1` through `15` or select Frostspire Mountain in the level controls. Follow the sloped trail right. Use Up near an elemental stone to change forms. Use R2 (E on keyboard) in Fire Form near the ice in rooms 3, 5, 9 and 12. Walk over exposed chests for up to 35 HP. Press Up near a thawed archway and walk through Jadefall Grotto from room 5 to 8 or Moonshard Hollow from room 12 to 14. Staying on the trail visits all 15 rooms.

Ice R2 works outdoors. It calls a blizzard with a ten-second cooldown. Enemies slow for five seconds after thawing. At the temple, evade the Ice Golem’s slide and body splash. Move between black shadows to avoid falling icicles. Take Fire at the left edge and use R2 to melt bombs or strike the exposed core. Repeated core hits stagger the golem. Fire against its armor triggers rage. Ice heals it.

### Snowpeak Shrine
After defeating the Ice Golem, press Up at the summit doors. To start directly in the four-screen arena, open `dist/?level=frost&checkpoint=18`. Press Up in the center to awaken the Rebirth altar. This release includes the sanctuary and its repeatable ritual, without an interior boss fight.

## Protecting against truncated files

`tests/file-integrity.test.cjs` fails if any game file contains text left by a cut-off
tool output ("tokens truncated", "bytes omitted" and similar), if `dist/index.html` drops
below about 0.9 MB, or if any script stops parsing. It runs with the normal suite
(`node --test tests/*.test.cjs`).

To block such commits before they happen, turn on the pre-commit hook once per clone:

    git config core.hooksPath .githooks
