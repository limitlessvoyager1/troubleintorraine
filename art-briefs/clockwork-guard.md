# Clockwork Guard — Factory animation overhaul

Retain the approved bronze/gunmetal automaton with one cyan optical sensor, mechanical joints, gear chest, forearm saw and separate piston fist. The on-screen standing height remains CLOCKWORK_VISUAL_HEIGHT. Grounded, right-facing atlas cells, mirrored by the game; walking uses actual distance and reverse playback for retreat.

- Standby and walk: 12 cels each, independently articulated thigh, shin, foot, elbow and wrist. Feet cross during locomotion; body retains its fixed scale.
- Ground Saw: 20-tick tell, 6 active ticks and 16-tick recovery. Lower the saw arm, spool it up and release; preserve independent ground saw collision, jam and shared spacing.
- Eye Laser: 12-tick optical charge, 21 active ticks (three pulses separated by 10 ticks), 14-tick recovery. Distinct low and elevated aim; exact eye attachment per drawing. Keep all existing projectile and aim rules.
- Piston Punch: 24-tick cock-back, six active ticks, 18-tick recovery. Unfold the free fist for the strike and brace the legs; the other arm keeps its mounted saw. Reprogrammed punch has the existing 13-tick tell, one active tick and 15-tick recovery.
- Steam Hop: six anticipation ticks and 14 airborne ticks, using the real simulation trajectory, tuck and extend the legs at takeoff and landing.
- Reactions: stagger, aerial knockdown, downed and get-up, freeze, magnetic suspension and powered-down defeat. Preserve status and defeat rules and the original fallback art. Keep overlapping mixed attacks by prioritizing the currently firing action while both independent cues remain visible.
