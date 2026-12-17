# Crimson Piranha
Design reference: [exaggerated teeth concept](crimson-piranha.webp). Bronze-black scales, crimson fins, enormous pale serrated teeth; 146px swimming length. Five distinct 12-drawing transparent atlases, center pivot, same apparent scale, no ground line.

## Behavior
Four hostile predators in the deeper Sunmirror Lake meadow and ruins, separate from the nine ambient species. The peaceful developer idle-AI tour spawns none. Patrol within home region, pursue within 300px, retreat if Reina leaves that range. Only one fish within 400px may initiate a bite sequence while another is attacking.

- **Swimming Snap:** 16 tick jaw-opening tell (0–3), 16 tick fast forward lunge (4–7; max 11.2 px/tick, committed direction, fixed stopping distance), damage 13 on drawing 7; 28 tick retreat recovery (8–11).
- **Multi Bite:** 12 tick anticipation (0–1), three six-tick open / six-tick close cycles (2–7), damage 5 per closure (3,5,7), 24 tick retreat recovery (8–11). A brief kick readjusts at the start of each beat.
- Both attacks are instantaneous jaw strikes, not grabs, pins, or holds: do not latch onto Reina or lock her controls beyond the existing underwater hurt reaction. Mouth-local contact, normal dodge invulnerability, knockback and knockout, interruptible by Reina's underwater attacks. No damage on open jaw or recovery. Bubbles on movement use existing simulation effects.
- Hurt: 12 unique drawings, 36 tick minimum, respects underlying stun and knockback. Defeat: roll belly-up, float slightly and fade.
