# Poisonous Plant animation overhaul

Reference: original `marsh-plant-poisonousIdle.webp` and `marsh-plant-poisonousBite.webp`. Preserve purple thorns, blue-green leaves, gnarled roots, rows of pale teeth and toxic green sap. The new source-textured rig articulates jaws, leafy stalk and rear tendril, plus the extended twin thorn vines. The roots stay on a fixed ground pivot. Legacy artwork remains for failure fallback; Carnivorous Plant is not changed.

## Art and registration

- 117 individual plant drawings: idle, snap, spew, snare (12 each); three-swipe attack (21); pull, snare-release, hurt and defeat (12 each).
- 72 paired drawings: 12 `snare-pull-{form}.png` for each of normal, fire, ice, storm, magnetic, earth. Companion `snare-reina-{form}.png` sheets contain the exact same bound heroine component; the runtime uses it with the corresponding plant pull cel and a dynamically sized thorn vine, rather than scaling either character. The full pair plates show the reference separation of 194 game pixels. Each form's per-drawing torso wrap registration is in the manifest. Feet are registered and the blade in Magnetic is rendered separately, away from the plant.
- 261 registered drawing cells across 21 PNG sheets (117 plant, 72 paired, 72 corresponding component drawings). All sheets use 640×300 cells, 6 columns, baseline 280, centerX 180, scale 1/1.45. Maximum texture width 3840; no crop/resize between poses.
- Plant mouth coordinates are recorded per drawing in world units, relative to root pivot. Poison charge and spray visually launch from the articulated mouth. Existing large spray particles are rendered separately from body art.

## Timing (60 Hz)

| Move | Tell | Active | Recovery | Art |
| --- | ---: | ---: | ---: | --- |
| Swipe | 23 | 5 ×3 (pulses at 0/12/24) | 36 | 0–4 tell, 5–16 (four per pulse), 17–20 recovery; contacts 5/9/13 |
| Snap | 17 | 6 | 31 | 0–4 / 5–7 / 8–11, hit 5 |
| Spew | 39 | 22 | 46 | 0–4 / 5–7 / 8–11; growing spray starts 5 |
| Snare | 32 | 6 | 47 | 0–4 / 5–7 / 8–11; hit 5 if unguarded |
| Snare pull | On actual snare hit | 25 ticks | 47 | 12 paired struggle drawings, bite at end, dedicated twelve-cel release |

Toxic melee checks now occur at the first full-reach drawing of each attack/pulse; a miss cannot land on a retracted vine. Damage, poison, range, guard, dodge, cooldown, the real smooth pull to 72 pixels, and resistance rules remain. The normal heroine sprite is hidden only while the registered form's paired component is ready; hit/defeat during a pull immediately releases the player and restores normal rendering. A plant hit during its own attack keeps that attack's silhouette (flash feedback); outside an attack it flinches. Defeat wilt stays anchored and fades late.

## Verification

- `node tools/build-poisonous-plant-sheets.cjs`
- `python3 tools/check-sprite-sheet.py dist/assets/poisonous-plant/manifest.json`
- `python3 tools/audit-enemy-art.py poisonous-plant`
- `node --test tests/*.test.cjs`
- `node --expose-gc tools/record-poisonous-plant.cjs ../Poisonous-Plant-Animation-Overhaul.mp4`
The recorder runs the real Mirkmire gameplay renderer at 60 Hz, 30 FPS capture. Attack fixtures use normal game attack starts; actual player combo delivers the hurt and defeat. The six snare fixtures vary starting distance and facing, and assert all 12 paired cels and release.
