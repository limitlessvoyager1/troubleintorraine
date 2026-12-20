# Glade Moth — animation overhaul (19 December)
Sunny Glade, a cream-furred moth with bright orange eyes, long pink antennae,
purple legs, and deep green / cream eyespot wings. Original appearance retained.
The four approved legacy illustrations are source textures (hover0, hover1,
folded, ground). Art is right-facing with a common scale of 0.31/0.43; the
runtime mirrors to the left. Ground cels align at the foot baseline; aerial
cels use the same actor pivot while the existing flight physics control height.
All sheets are RGBA, six columns, no scenery/shadow, and motion-check enabled.
The reproducible art builder articulates wing hinges, legs, antennae and abdomen;
the grounded and folded textures are independently mesh posed.

| Sequence | Cels | Timing |
|---|---:|---|
| Hover, approach | 12 each | Wing sweeps, alternating limb motion |
| Spore Mist | 24 | 8 tell / 10 active / 6 recover; existing cloud at active onset |
| Body Slam | 24 | 8 tell / 8 active / 8 recover; existing lunge, extended whiff recovery |
| Fade Step | 24 | 8 tell / 8 vanish / 8 reappear; hidden interval not drawn |
| Hurt | 6 | Recoil |
| Stagger, freeze, thaw, falling, grounded, down, rise, defeat, shock | 12 each | Existing state clocks |

No modifications to attack damage, cooldowns, spacing, fade invulnerability,
poison, knockdown, height, wall collision, group coordination or affinities.
Existing cloud, attack cue, fade, shock, ice and death effects remain in the
renderer. If loading fails, the old four poses remain a functional fallback.
The shock overlay retains its legacy rig if an overlapping reaction takes priority.
