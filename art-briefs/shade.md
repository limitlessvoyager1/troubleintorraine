# Shade · Moonveil River

The Shade replaces the opening spirit at Weeping Willow Bend and the first boarder in Glowcap Undercroft. It has 240 HP and a Fire weakness. Wildlife remains scenery.

## Combat

The Shade reads distance, guard, its own health, the last move and Reina's status. It favors grabs against guards and when wounded. It can close long gaps by shifting, or fire a traveling cloud from range. Timings are in SHADE_MOVES at 60 simulation ticks per second.

| Move | Base behavior |
| --- | --- |
| Soul Rending Claws | 12 damage, 4 HP recovered per unguarded hit. A 30% chance of three slashes with knockback on the third. |
| Shadow Blight | Expanding wave for 16 damage with a 12-second curse. HP capacity falls by 25%, energy capacity by 30% rounded down to whole units, attack damage by 25% and horizontal travel by 20%. Reina takes 25% more damage and flashes black. Refreshing the timer never stacks penalties. |
| Soul Leech | Jump or dodge the reach. Blocking fails. Six pulses over three seconds take 30 base HP and 40% of full energy, restoring up to 24 HP to the Shade. Tap attack eight times to break free before the throw. |
| Dark Energy Shot | Aimed cloud dealing 18 damage on contact. |
| Shadow Shift | 18 ticks of warning, 28 ticks of invulnerable movement near Reina, 22 ticks of recovery. |

Normal, Earth and Magnetic share a special readiness meter in Moonveil. Below 65 units, power, dragon, hyper and spin are unavailable until recharge. Fire, Ice and Storm use their existing meters. Temporary capacity loss is restored separately from actual damage and energy expenditure.

## Review

Run from the game root with the existing review dependencies installed.

    node --test tests/*.test.cjs
    python tools/check-sprite-sheet.py dist/assets/shade/manifest.json
    python tools/audit-enemy-art.py shade
    node tools/review-moonveil.cjs ../shade-review --shade --record
    ffmpeg -framerate 30 -i ../shade-review/frames/frame-%05d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p -movflags +faststart ../Moonveil-Shade-Gameplay.mp4

The review uses the game's tick and paint functions. The opening duels stage each move for repeatability. Storm takes the entire hold, then five other forms escape. The final raft encounter uses live AI.
