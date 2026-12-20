# Clockwork Heavy — full animation atlas
Factory and Heavy practice variants. Recovered the nine original December 19
drawings sheets, right-facing brass/iron armor, blue-green core and gold trim.
Each sheet is repacked to 12 distinct transparent drawings (6×2); identical
world scale, grounded stance anchors. The walk source's pale matte was removed
by connected-component masking. Normalization is per source sheet, not per pose.
Play from simulation frame and distance, not synthetic transforms or timing changes.

| Move | Drawings | Simulation mapping |
|---|---:|---|
| idle | 12 | 6 ticks per drawing |
| walk | 12 | 10 world px per drawing |
| charge | 12 | windup 0–3, thrust cycle 4–7, stop/recovery 8–11 |
| missiles | 12 | pod deployment 0–3, launches 4/6 at ticks 30/42, closure 8–11 |
| flurry | 12 | tell 0–3, alternating fists 4/6 exactly at six existing contacts, recovery 8–11 |
| hammer | 12 | windup 0–3, swing 4, impact 5 at tick 37, shock 6–7, recovery 8–11 |
| hurt | 12 | impact then reset; does not override super-armored attacks |
| stun | 12 | stagger recovery, including charge crash and magnetic missile return |
| shutdown | 12 | existing 60-tick shutdown and debris drop |

Retain the original projectiles, crater, exhaust, pod tell, ice shell,
jammed/berserk/stun indicators, armor, weaknesses, cooldowns, and death logic.
No modifications to combat state or player reactions. Missing atlas falls back
to the original six drawings until it loads. Both directions mirror one atlas.
