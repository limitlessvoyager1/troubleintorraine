# Caldera Brute — animation overhaul
Preserve its existing grounded, broad basalt creature: serrated black obsidian
crown, layered rock legs and enormous plated arms, orange cracks and molten
chest cavity. Source texture: approved caldera-idle/coil/raise/slap/leap/roll.webp.
The atlas is right-facing, with each cel registered on the same baseline and at
the original 166 px idle world height. No new attack, grab, hitbox, damage,
element rule, AI behavior, cooldown, movement, or projectile change.

- Molten pools: compress and build chest heat, three distinct recoil pulses
  timed to the glob launches, then settle.
- Lava beam: brace, chest brightens, recoil and sustain, then release.
- Arm bound: load the arms, shove off, reach with claws, tuck and extend the
  feet during the existing airborne path, plant and recover.
- Basalt roll: compact into a ball, spin during the existing jump and return
  roll, unfold and return to the idle shape. Spin is distance-indexed.
- Two-handed slap: pull both hands visibly overhead, slam forward, follow
  through, then regain the original grounded stance.
- Reactions: short hurt, stagger, freeze, thaw, knockdown, down hold, rise,
  defeat; do not interrupt gameplay except where the original engine already
  did. Existing frozen/flash and hazard effects remain separate.
- Brute never holds or grabs Reina; no paired sheet required.

Production source: tools/build-caldera-brute-sheets.cjs. Independently posed
raster cels from the original textured art include articulated plate/limb
cutouts, pose-specific mesh deformations and a registered spherical spin.
They are not newly hand-painted illustrations.
