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

### Reina legacy sprite inventory

Run `node tools/reina-legacy.cjs` to list the old keys still available to the renderer. This includes aliases and fallbacks for missing sheets. A key in this list does not imply the old drawing is the primary pose. The six current sets take precedence for normal movement, raft balance, first jumps, sword combos and standard reactions. The legacy palette adjustment runs on decoded images only.

<details><summary>Legacy pose keys by form</summary>

- **normal** (167) `aerial0`, `aerial1`, `aerial10`, `aerial11`, `aerial2`, `aerial3`, `aerial4`, `aerial5`, `aerial6`, `aerial7`, `aerial8`, `aerial9`, `charge0`, `charge1`, `charge2`, `charge3`, `combo0`, `combo1`, `combo2`, `combo3`, `comboDown`, `dodge0`, `dodge1`, `dodge2`, `dodge3`, `down`, `dragon0`, `dragon1`, `dragon2`, `dragon3`, `drop0`, `drop1`, `drop2`, `drop3`, `flying0`, `flying1`, `flying2`, `flying3`, `hana0`, `hana1`, `hana10`, `hana11`, `hana12`, `hana13`, `hana14`, `hana15`, `hana16`, `hana17`, `hana18`, `hana19`, `hana2`, `hana20`, `hana21`, `hana22`, `hana23`, `hana3`, `hana4`, `hana5`, `hana6`, `hana7`, `hana8`, `hana9`, `hien0`, `hien1`, `hien10`, `hien11`, `hien2`, `hien3`, `hien4`, `hien5`, `hien6`, `hien7`, `hien8`, `hien9`, `hurtLeg0`, `hurtLeg1`, `hurtLeg2`, `hurtTorso0`, `hurtTorso1`, `hurtTorso2`, `hyakka0`, `hyakka1`, `hyakka10`, `hyakka11`, `hyakka2`, `hyakka3`, `hyakka4`, `hyakka5`, `hyakka6`, `hyakka7`, `hyakka8`, `hyakka9`, `hyper0`, `hyper1`, `hyper2`, `hyper3`, `idle`, `jump0`, `jump1`, `jump2`, `jump3`, `knockAir`, `knockGround`, `power0`, `power1`, `power2`, `power3`, `ramSupine`, `recover`, `run0`, `run1`, `run2`, `run3`, `sakura0`, `sakura1`, `sakura10`, `sakura11`, `sakura2`, `sakura3`, `sakura4`, `sakura5`, `sakura6`, `sakura7`, `sakura8`, `sakura9`, `shidare0`, `shidare1`, `shidare10`, `shidare11`, `shidare2`, `shidare3`, `shidare4`, `shidare5`, `shidare6`, `shidare7`, `shidare8`, `shidare9`, `shot0`, `shot1`, `shot2`, `shot3`, `slash0`, `slash1`, `slash2`, `slash3`, `snakeTripGround`, `spin0`, `spin1`, `spin2`, `spin3`, `stagger`, `tenku0`, `tenku1`, `tenku10`, `tenku11`, `tenku2`, `tenku3`, `tenku4`, `tenku5`, `tenku6`, `tenku7`, `tenku8`, `tenku9`, `walk0`, `walk1`, `walk2`, `walk3`
- **fire** (141) `charge0`, `charge1`, `charge2`, `charge3`, `combo0`, `combo1`, `combo2`, `combo3`, `dodge0`, `dodge1`, `dodge2`, `dodge3`, `down`, `dragon0`, `dragon1`, `dragon2`, `dragon3`, `drop0`, `drop1`, `drop2`, `drop3`, `enbu0`, `enbu1`, `enbu10`, `enbu11`, `enbu12`, `enbu13`, `enbu14`, `enbu15`, `enbu2`, `enbu3`, `enbu4`, `enbu5`, `enbu6`, `enbu7`, `enbu8`, `enbu9`, `engetsu0`, `engetsu1`, `engetsu10`, `engetsu11`, `engetsu2`, `engetsu3`, `engetsu4`, `engetsu5`, `engetsu6`, `engetsu7`, `engetsu8`, `engetsu9`, `fireAir0`, `fireAir1`, `fireAir2`, `fireAir5`, `fireAir7`, `fireDash0`, `fireDash1`, `fireDash2`, `fireDash3`, `fireDash4`, `fireDash5`, `fireDash6`, `flying0`, `flying1`, `flying2`, `flying3`, `hanabi0`, `hanabi1`, `hanabi2`, `hanabi3`, `hanabi4`, `hanabi5`, `hanabi6`, `hanabi7`, `houou0`, `houou1`, `houou2`, `houou3`, `hurtLeg0`, `hurtLeg1`, `hurtLeg2`, `hurtTorso0`, `hurtTorso1`, `hurtTorso2`, `hyper0`, `hyper1`, `hyper2`, `hyper3`, `idle`, `jump0`, `jump1`, `jump2`, `jump3`, `kagero0`, `kagero1`, `kagero2`, `karyu0`, `karyu1`, `karyu10`, `karyu2`, `karyu3`, `karyu4`, `karyu5`, `karyu6`, `karyu7`, `karyu8`, `karyu9`, `kasha0`, `kasha1`, `kasha2`, `kasha3`, `kasha4`, `kasha5`, `parry`, `power0`, `power1`, `power2`, `power3`, `run0`, `run1`, `run2`, `run3`, `shot0`, `shot1`, `shot2`, `shot3`, `slash0`, `slash1`, `slash2`, `slash3`, `soen0`, `soen1`, `soen2`, `soen3`, `spin0`, `spin1`, `spin2`, `spin3`, `walk0`, `walk1`, `walk2`, `walk3`
- **ice** (135) `charge0`, `charge1`, `charge2`, `charge3`, `combo0`, `combo1`, `combo2`, `combo3`, `dodge0`, `dodge1`, `dodge2`, `dodge3`, `down`, `dragon0`, `dragon1`, `dragon2`, `dragon3`, `drop0`, `drop1`, `drop2`, `drop3`, `flying0`, `flying1`, `flying2`, `flying3`, `fubuki0`, `fubuki1`, `fubuki2`, `fubuki3`, `fubuki4`, `fubuki5`, `hurtLeg0`, `hurtLeg1`, `hurtLeg2`, `hurtTorso0`, `hurtTorso1`, `hurtTorso2`, `hyochu0`, `hyochu1`, `hyochu2`, `hyochu3`, `hyoheki0`, `hyoheki1`, `hyoheki2`, `hyoheki3`, `hyoheki4`, `hyoheki5`, `hyoheki6`, `hyoheki7`, `hyoheki8`, `hyoka0`, `hyoka1`, `hyoka10`, `hyoka11`, `hyoka12`, `hyoka13`, `hyoka14`, `hyoka2`, `hyoka3`, `hyoka4`, `hyoka5`, `hyoka6`, `hyoka7`, `hyoka8`, `hyoka9`, `hyper0`, `hyper1`, `hyper2`, `hyper3`, `icicleBurst`, `idle`, `jump0`, `jump1`, `jump2`, `jump3`, `nadare0`, `nadare1`, `nadare2`, `nadare3`, `nadareKip0`, `nadareKip1`, `nadareKip2`, `nadareKip3`, `nadareKip4`, `nadareKip5`, `power0`, `power1`, `power2`, `power3`, `run0`, `run1`, `run2`, `run3`, `ryu0`, `ryu1`, `ryu10`, `ryu11`, `ryu2`, `ryu3`, `ryu4`, `ryu5`, `ryu6`, `ryu7`, `ryu8`, `ryu9`, `shimo0`, `shimo1`, `shimo2`, `shimo3`, `shot0`, `shot1`, `shot2`, `shot3`, `slash0`, `slash1`, `slash2`, `slash3`, `spin0`, `spin1`, `spin2`, `spin3`, `usugori0`, `usugori1`, `usugori2`, `usugori3`, `usugori4`, `usugori5`, `usugori6`, `usugori7`, `usugori8`, `walk0`, `walk1`, `walk2`, `walk3`, `wallColumn`
- **storm** (86) `charge0`, `charge1`, `charge2`, `charge3`, `combo0`, `combo1`, `combo2`, `combo3`, `dodge0`, `dodge1`, `dodge2`, `dodge3`, `down`, `dragon0`, `dragon1`, `dragon2`, `dragon3`, `drop0`, `drop1`, `drop2`, `drop3`, `flying0`, `flying1`, `flying2`, `flying3`, `furaiBackup`, `furaiKick`, `hana14`, `hana15`, `hana19`, `hana20`, `hana21`, `hana22`, `hana23`, `hana9`, `hurtLeg0`, `hurtLeg1`, `hurtLeg2`, `hurtTorso0`, `hurtTorso1`, `hurtTorso2`, `hyper0`, `hyper1`, `hyper2`, `hyper3`, `idle`, `jump0`, `jump1`, `jump2`, `jump3`, `power0`, `power1`, `power2`, `power3`, `raikoGather`, `raikoThrow`, `run0`, `run1`, `run2`, `run3`, `shot0`, `shot1`, `shot2`, `shot3`, `slash0`, `slash1`, `slash2`, `slash3`, `spin0`, `spin1`, `spin2`, `spin3`, `tenraiAim0`, `tenraiAim1`, `tenraiAim2`, `tenraiAim6`, `tenraiAim7`, `tenraiFall`, `tenraiKneel`, `tenraiLand`, `tenraiRise`, `tenraiTuck`, `walk0`, `walk1`, `walk2`, `walk3`
- **magnetic** (91) `charge0`, `charge1`, `charge2`, `charge3`, `combo0`, `combo1`, `combo2`, `combo3`, `comboPoint`, `denjiCurl0`, `denjiCurl1`, `denjiStar0`, `denjiStar1`, `dodge0`, `dodge1`, `dodge2`, `dodge3`, `down`, `dragon0`, `dragon1`, `dragon2`, `dragon3`, `drop0`, `drop1`, `drop2`, `drop3`, `hanpatsuCross`, `hanpatsuDraw`, `hanpatsuPalm`, `hanpatsuRepel`, `hikiKnee0`, `hikiKnee1`, `hikiPull`, `hikiWall`, `hurtLeg0`, `hurtLeg1`, `hurtLeg2`, `hurtTorso0`, `hurtTorso1`, `hurtTorso2`, `hyper0`, `hyper1`, `hyper2`, `hyper3`, `idle`, `jiraiForm`, `jiraiGather`, `jiraiLob`, `jiraiWind`, `jump0`, `jump1`, `jump2`, `jump3`, `kusabiChamber`, `kusabiHeel`, `kusabiPlant`, `kusabiRecoil`, `magRise`, `michiBrace`, `michiDown`, `michiRecoil`, `michiUp`, `power0`, `power1`, `power2`, `power3`, `run0`, `run1`, `run2`, `run3`, `shot0`, `shot1`, `shot2`, `shot3`, `slash0`, `slash1`, `slash2`, `slash3`, `spin0`, `spin1`, `spin2`, `spin3`, `tettsuiDive`, `tettsuiDive2`, `tettsuiImpact`, `tettsuiWind`, `walk0`, `walk1`, `walk2`, `walk3`, `weapon`
- **earth** (89) `charge0`, `charge1`, `charge2`, `charge3`, `combo0`, `combo1`, `combo2`, `combo3`, `dodge0`, `dodge1`, `dodge2`, `dodge3`, `down`, `dragon0`, `dragon1`, `dragon2`, `dragon3`, `drop0`, `drop1`, `drop2`, `drop3`, `earthBrace`, `earthCleave`, `earthCut`, `earthDown`, `earthDrag`, `earthDraw`, `earthIdle`, `earthJump`, `earthLauncher`, `earthMeteor`, `earthOverhead`, `earthRaise`, `earthRecoil`, `earthRun0`, `earthRun1`, `earthRun2`, `earthShoulder`, `earthSideKick`, `earthSpin`, `earthStomp`, `earthThrust`, `earthWalk0`, `earthWalk1`, `earthWalk2`, `flying0`, `flying1`, `flying2`, `flying3`, `hurtLeg0`, `hurtLeg1`, `hurtLeg2`, `hurtTorso0`, `hurtTorso1`, `hurtTorso2`, `hyper0`, `hyper1`, `hyper2`, `hyper3`, `idle`, `jump0`, `jump1`, `jump2`, `jump3`, `power0`, `power1`, `power2`, `power3`, `ramSupine`, `run0`, `run1`, `run2`, `run3`, `shot0`, `shot1`, `shot2`, `shot3`, `slash0`, `slash1`, `slash2`, `slash3`, `spin0`, `spin1`, `spin2`, `spin3`, `walk0`, `walk1`, `walk2`, `walk3`

</details>
