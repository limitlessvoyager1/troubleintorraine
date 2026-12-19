# Poison Spitter animation overhaul

Reference: existing spitter-rear, spitter-slither, spitter-strike, spitter-tell, spitter-finish and spitter-skill WebP art. The original dark blue/olive scales, chartreuse markings and open fanged mouth remain the design. The atlas uses a source-textured, articulated spine with a separate closing jaw and tail; the original six WebP files are retained as fallback.

## Sheets and registration
- 12 drawings in each of 12 sheets: idle, slither, rear, drop, bite, whip, spit, hurt, hurt-low, frozen, defeat, defeat-low (144).
- Right-facing; 416×248 RGBA cell; 6 columns; baseline 230, body axis 192, consistent 1.45× art/game scale. Grounded belly stays registered.
- Rise/drop transitions have 12 game ticks each; slither phase advances with travel distance and a slow time cycle. Idle uses a seamless coil/head sway. Hurt has separate upright and low variants; defeat collapses from the corresponding starting stance and fades over the existing death window. Ice freeze settles into a held low pose; the existing Ice defeat shatter effect remains.
- No paired sheet: none of the three attacks are a grab/hold.
- Mouth position is registered in game units relative to the actor for every drawing. The venom glow and the actual shot are registered to the drawn mouth.

## Attacks (60 Hz)
|Move|Tell|Active|Recovery|Art phases|Contact|
|---|---:|---:|---:|---|---|
|Bite|16|7|29|0–4 / 5–7 / 8–11|5, jaw closes|
|Tail whip|24|9|32|0–4 / 5–7 / 8–11|5, tail fully extended|
|Poison spit|37|6|32|0–4 / 5–7 / 8–11|5, projectile launches; damage on projectile collision|

The bite and whip hit check occurs on the first active tick aligned to cel 5; a missed/dodged strike no longer retries through recovery. Existing damage, cooldown, range, elemental and poison rules retained. The projectile retains its speed and physics. The Spitter uses the atlas in Mirkmire and Stormwild, including the jungle water renderer; Constrictor and Venom Snake remain on their own legacy render paths.

## Rebuild / verify
- `node tools/build-spitter-sheets.cjs`
- `python3 tools/check-sprite-sheet.py dist/assets/spitter/manifest.json`
- `python3 tools/audit-enemy-art.py spitter`
- `node --test tests/*.test.cjs`
- `node --expose-gc tools/record-spitter.cjs ../Poison-Spitter-Animation-Overhaul.mp4`
The capture calls the actual Mirkmire game renderer and 60 Hz simulation, sampled at 30 FPS. Both facings, full attacks, damage and transition cels are asserted. Freeze is seeded with real engine Ice damage events; regular hurt and defeat are triggered by Reina's actual combo.
