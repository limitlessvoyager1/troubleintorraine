# Carnivorous Plant animation overhaul

Reference: the approved `marsh-plant-carnivorousIdle.webp` and `marsh-plant-carnivorousBite.webp`. Retain the green/brown root web, plant-like serrated leaves, long curved rear tendril, rows of ivory teeth and thorny vines. The source-preserving articulated mesh uses the original open-jaw painted texture at one constant scale with separate jaw-hinge, stalk, rear-tendril and collapse deformations. No new creature design; legacy drawings remain available as fallback. The poisonous plant is unchanged in behavior and appearance.

## Art registration

- 105 solo cels: rooted idle (12), triple vine swipe (21), snap, snare, pull, release, hurt and defeat (12 each).
- 72 paired pull/bite cels (12 per land form) plus 72 matching Reina component cels: normal, fire, ice, storm, magnetic and earth. Total 249 cels in 20 RGBA PNG sheets. One 640×300 cell; 6 columns, baseline 280, centerX 180, scale 1/1.45. Source root scale and ground pivot stay constant. The paired proof frames show the character separation changing from 194 game px to 72 px; per-cell `reinaXs` records this reference separation. Actual game rendering registers both actors at their live positions, using the corresponding body and heroine layers with elastic tethered vines and per-cel torso grip offsets. No independent heroine sprite when the pair is ready. Magnetic sword remains an independently floating weapon.
- The loader validates texture grid size and crops padded sheets into tight registered cells, loading paired form components on demand. During an unavailable atlas/component load, existing legacy rendering remains functional.

## Game timing (60 Hz)

| Move | Tell | Active | Recovery |
| --- | ---: | ---: | ---: |
| Swipe | 23 | 3×5 ticks, pulse origins 0/12/24 | 36 |
| Snap | 17 | 6 | 31 |
| Snare | 32 | 6 | 47 |
| Pull/bite | On actual unguarded snare contact | 25 ticks; bite at release | 47 |
| Hurt | On damage outside a committed attack/hold interruption | 18 | — |
| Defeat | Rooted collapse/wilt | 42 | — |

The first two swipe pulses stretch two active cels over five ticks, then retract across the seven-tick gap; the third has four fully extended active cels. Snap and snare remain extended for every existing legal contact tick. Existing damage, non-toxic behavior, AI decisions, cooldowns, guard, dodge, interruption, terrain, contact windows and fixed-tick pull to 72 px are preserved. The hero is released on the original tick regardless of animation readiness. No new mash mechanic. A successful pull plays a dedicated post-release body recovery, unless hurt/defeated or an existing attack starts. The hold is cut immediately by damage, with subsequent flinch art. Game water/terrain clipping remains authoritative.

## Verification

- `node tools/build-carnivorous-plant-sheets.cjs`
- `python3 tools/check-sprite-sheet.py dist/assets/carnivorous-plant/manifest.json`
- `python3 tools/audit-enemy-art.py carnivorous-plant`
- `node --test tests/*.test.cjs`
- `node --expose-gc tools/record-carnivorous-plant.cjs ../Carnivorous-Plant-Final-Review.mp4`

Recorder uses actual Sedgebank Approach game simulation and renderer at 60 Hz, exporting at 30 FPS (Node VM/native Canvas). Both normal-facing directions, every paired form, damage interruption and out-of-range misses. No native browser, mobile, physical PS5 controller or Stormwild Jungle manual playtest.
