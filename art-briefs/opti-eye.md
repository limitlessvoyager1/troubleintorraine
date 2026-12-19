# Opti-Eye — Factory animation overhaul

Keep the graphite spherical shell, red optical core, silver rim, amber status light and underside exhaust from the existing three Opti-Eye sprites. Keep the original 68px in-game size, the flight mechanics and the damage/defense timings.

Draw right-facing centered RGBA cells with a mechanical iris shutter, moving underside exhaust grille, pivoting shell and distinct optical charge states. The drone is airborne; the simulation owns its flight altitude. Use a single scale.

* Idle and flight: twelve drawings each; pulse the status lamp and articulate the thruster, with directional pitching during flight.
* Red laser and amnesia beam: twelve drawings apiece, wind-up aperture and charge, illuminated active lens, then shutter recovery. Amnesia uses amber, laser red.
* Overhead sweep: climb telegraph, closed front shutter, underside beam-port deployment, active sweep and retract/settle (24 drawings).
* Shutter block and repair: closed shutter with a distinct compressed defensive stance or repair indicator cycle (18 drawings each).
* Hit, frozen and defeat: six or more drawings of actuator disruption, frost lock and failing power. Defeat stays centered as physics drops the drone.
* Keep the existing optical, column, repair, and amnesia gameplay effects and rules; no paired sprites are needed. Record the real Factory renderer against Reina in both directions.

Use `tools/build-opti-eye-sheets.cjs` to reproduce the new textures from the game's approved source textures.
