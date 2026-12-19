# Flame Bird (Enchō) — Volcano animation overhaul

Use the existing flame bird concept and source texture at `dist/flame-bird.webp` as the model: fiery russet plumage, gold flame edges, recognizable raptor head and claws. Preserve its existing 230px reference wingspan, health, affinities, combat movement, damage, and special effects. Use a centered floating pivot so the creature's art follows simulation altitude.

Draw its wings, body, tail fan and feet together in each right-facing cel. Both wings should fold and extend independently, with a counter-moving tail and talons. No background or baked shadow. Keep the painted ground fire and flame-jet effects separate from the bird sheets. Bake twelve independently timed fire-wing projectile drawings from the existing wing texture to avoid re-generating the effect each time it fires.

* Idle hover, travelling flight and low glide: twelve looping cels each.
* Hiyoku and charged Hiyoku: twelve wind-up, release and recovery drawings each. Charged Hiyoku gathers its wings longer, then sweeps them sharply.
* Haneya: eighteen drawings: aim, three individual releases (three active cels per volley), recover. Synchronize each feather to the release.
* Hifuri: twenty-four drawings: climb/prepare, twelve sustained flyover cels, extinguish and recover.
* Dive and climb: twelve drawings each, matching the post-strike swoop's simulated height.
* Hurt, grounded knockdown, frozen, rise and defeat: dedicated cels. Anchor grounded bodies to their registered lowest visible points. Do not snap a falling or frozen airborne bird to the floor before physics lands it.
* Preserve legacy fallback visuals on load failure. Test actual attacks and capture the game at normal speed in both directions.

Build from approved textures using `node tools/build-flame-bird-sheets.cjs`.
