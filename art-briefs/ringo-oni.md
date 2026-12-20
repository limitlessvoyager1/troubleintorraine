# Ringo Oni — Sunny Glade animation overhaul

Keep the existing golden-green apple canopy, glowing eyes, root claws and bark
texture from `dist/ringo-idle.webp`. This is the same encounter, not a redesign.
The creature has four independently articulated root legs, two branch arms,
and a separate crown. Its standing scale remains 255 game pixels.

- Idle: living crown and branch motion, grounded root claws.
- Walk and turn: alternating root placement, planted supports and weight transfer.
- Branch Thrash: anticipation, two alternating branch strike cycles (five actual
  hits), and recovery. Existing 24/60/30-frame phases retained.
- Fruit Bomb: pluck, draw back, release and recover; the optional second fruit
  reloads and follows the same release cel. Fuse and trajectory are unchanged.
- Sap: gather sap, spit and settle; the mouth anchor registers the existing shot.
- Branch Spear: draw back, extend, hold and retract. The long dynamic branch
  uses the moving hand anchor and the existing simulated spear tip.
- Short hit, stagger, upright daze, held daze, get-up, freeze, burning and defeat.

The manifest holds per-cel near/far hands, near claw tip, mouth and crown.
No paired hold is needed: the sap immobilizes Reina through the existing ground
puddle, not through physical contact with the tree. Validate sheet rules, the
existing attack timings, both facings and the actual Sunny Glade renderer.
