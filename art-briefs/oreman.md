# Oreman — Duskrise Summit

Preserve the original ore-encrusted stone character and armored behavior. Use the existing approved `oreman-idle.webp` and `oreman-ore.webp` textures, articulate the rock plates at their seams, and match the existing 199px standalone height (the cliffs renderer applies its existing 0.69 scale). Right-facing atlas, mirrored by the engine. Keep every existing movement, hitbox, affinity, ore availability, hazard and cooldown.

- 12-frame idle and weighted, crossing-leg walk cycle driven by actual traveled distance.
- Mad Stomp: 34-tick crouch; three 39-tick leaps, each touchdown/debris trigger at beat 36; 35-tick recovery. Engine supplies the actual leap height; drawings show flex, tuck, extension and landing.
- Two-handed bash: 33-tick high wind-up, hammer both fists into the ground on active tick zero, 17-tick strike, 32-tick recovery. Waves remain independent effects in both directions.
- Ore throw: 19-tick load/aim with stone gripped in the hand, release at active tick zero; 12-tick follow-through and 26-tick recovery. The visible held ore is not a grab on Reina.
- Shoulder ram: 30-tick crouched tell, 25-tick driving stride, 30-tick stop. Retain physical contact check and movement speed.
- Armor break: distinct buckle, vulnerable one-knee loop and rise within the existing 210-tick Storm vulnerability. Armored impact flash/flinch, ordinary hurt, freeze, Magnetic suspension, defeat.
- Preserve the original projectile and independent debris art, align the visual effects to the simulation and maintain fallback to legacy assets while loading.
