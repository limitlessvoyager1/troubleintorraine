# Axe Dwarf animation overhaul

Factions practice enemy; not restored to the Sunny Glade story roster. Preserve
the green/brown leather-and-metal armor, beard, single axe, body scale,
projectile art, all three attack definitions, movement, damage, reload times,
magnetic disarming, resistances, and AI.

The 20 original December 19 sprite sheets are identified by the `source` field
in the manifest. Repack their connected character silhouettes into fixed six
column sheets with `node tools/build-axe-dwarf-sheets.cjs <source-directory>`.
The source files remain in the owner's Library; the manifest and runtime assets
here are complete. Ignore the alternate opaque-background unarmed rising sheet;
use the transparent Empty-Handed Armored Dwarf sheet instead.

- Armed / empty-hand idle and walk.
- Triple Axe Slash: three contacts at the unchanged original hit windows.
- Leaping Axe Chop: track real simulated jump; contact on landing.
- Axe Throw: release empty-handed when the projectile appears; weapon retrieval
  before the existing reload timestamp; no duplicate held projectile.
- Magnetic resistance and disarm; armed/disarmed hit, tumble, grounded fall,
  rise, and defeat.
- Freeze/thaw and effect overlays use the same consistent character bank.
- The dedicated Kusabi magnetic pin/bounce drawings remain intact, because
  their torso/heel-contact coordinates are paired with Reina's specialized
  move. They are not the original nine legacy combat sprites.

Manifest checks: `python3 tools/check-sprite-sheet.py dist/assets/axe-dwarf/manifest.json`
Regression: `node --test tests/*.test.cjs`
Actual gameplay rendering: `node --expose-gc tools/record-axe-dwarf.cjs <output.mp4>`
