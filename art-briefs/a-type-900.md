# A-Type-900 AssassInator — Reactor Bay animation overhaul

Preserve the approved Factory robot's segmented dark steel armor, cyan blade, rotary cannon, silhouette, 208 px standing size and white/yellow/red reactor immunity mechanics. The legacy source models in `dist/assets/assassin-*.webp` remain for fallback. Draw and register right-facing articulated cels at a shared physical scale; each frame records the actual reactor center so the game can illuminate it with the live immunity color.

## Moves and timing (60 Hz, neutral)
| Move | Tell | Active | Recovery |
|---|---:|---:|---:|
| Dash slash |25|17|25|
| Thrust |25|9|22|
| Rotary slash |30|32|29|
| Energy spray |28|24|25|
| Shotgun |32|7|34|
| Fireball |18|8|25|
| Ice beam |40|17|34|
| Twin-prong taser |31|20|39|
| Magnetic bomb |31|9|39|
| Seismic punch |24|42|46|

Yellow mode accelerates the existing physical attack timings (1.32x); all cels are selected against the actual move timings, not neutral timings. Seismic impact cel is reserved for the touchdown beat. Shotgun/energy spray use the approved cannon texture with moving recoil carriage; beam and projectile effects remain in the engine and retain their collision behavior. Taser immobilizes through electricity, not a physical hold, so no paired cel is required.

Idle, crossing mechanical walk, six-frame hurt, stagger, grounded collapse, getup, ice lock, reactor adaptation and power-down/defeat are separately registered. Ground contact aligns to the common baseline; actual jumps and knock-up height are supplied by game physics. Do not alter HP, contact distances, immunity durations or damage.
