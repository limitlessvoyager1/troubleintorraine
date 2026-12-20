# Constrictor — animation overhaul

Mirkmire Marsh and Stormwild Jungle. Preserve the existing russet-and-black diamond scales, creamy belly, heavy build, narrow eye and visible fangs. Texture source: the six approved constrictor WebP poses. Use grounded, right-facing frames with a single atlas scale. Render-only; no changes to the existing AI, difficulty, damage, collision reach, hold timing, or element rules.

- Grounded slither, rise, breathing reared stance, and uncoil.
- Bite: compression tell, forward jaw strike, draw back.
- Body Slam: tall coil winding up, low forward body impact, recover.
- Constrict: compressed tell, reach, and missed grab recovery. On contact, render paired cels for the six land forms; the back coil, Reina and foreground loop share a registered cell. Capture, recurring squeeze, and natural release. Use the current form; Ice is immune and breaks the hold immediately, so Ice paired art is a completeness/fallback asset rather than a normal combat hold.
- Raised/low hit, freeze, thaw, collapse and defeat. Retain the existing cold tint, ice shatter and marsh immersion.

The attack phase indices follow the manifest; simulation times still come from the original snake moves. The paired pivot maps to Reina's existing locked position; no actor or hurtbox relocation. Body Slam and Bite hitboxes remain their existing dimensions. Legacy art remains as a missing-atlas fallback. All sheets are reproducible with tools/build-constrictor-sheets.cjs.
