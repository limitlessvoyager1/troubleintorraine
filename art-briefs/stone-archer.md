# Courtyard Stone Archer — animation overhaul

The two moss-covered stone elf archers in Warriors’ Courtyard are invulnerable,
stationary mechanisms atop the original plinths, not roaming combatants.
Retain the original design, scale (74 game pixels including plinth), placement,
pressure-plate rules, and bow/arrow model. Do not add health, movement,
attack choices, stagger, defeat, or paired moves.

## Art

Four original 12-drawing sheets are registered into transparent 6×2 atlases:
sentinel, arrow preparation/draw, first release and reload, and second release
and recovery. Use the transparent recovery source, not its duplicate matte
version. The draw source is reordered to read as reaching for an arrow,
nocking, and drawing. The original plinth is cropped from the legacy sprite;
only that plinth is re-used once the manifest is loaded. The entire original
sprite is a loading/error fallback. Forehand anchors follow the bow grip;
rear-hand x anchors follow the string and nocked arrow. The existing
procedural arrow and bow retain their materials. Mirror everything about the
same origin for the left-facing trap.

The art selector reads the same clock that controls the actual trap:
18 ticks of warning, first release at age 0, second release at age 14,
recover until age 36; cooldown and pressure-plate rearming unchanged.
The animation does not emit projectiles. The simulation retains the original
muzzle (from ±56, pedestal +62), speed 17, 36-tick projectile life, shared
volley hit set, and 4% damage. Holding Down avoids both arrows.

## Reproduce and check

- `node tools/build-stone-archer-sheets.cjs /path/to/original-sheets`
- `python tools/check-sprite-sheet.py dist/assets/stone-archer/manifest.json`
- `python tools/audit-enemy-art.py stone-archer`
- `node --test tests/*.test.cjs`
- `node --expose-gc tools/record-stone-archer.cjs review.mp4`

Review recorder uses actual game code and native Canvas at 60 Hz. It clears
other enemies solely in the recording fixture and crops sections of the
actual game canvas for closer inspection; neither simulation speed nor
pressure-plate behavior is altered.
