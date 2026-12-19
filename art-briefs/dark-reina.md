# Dark Reina — the reflection inside her mind (animation material)

Dark Reina is Reina herself, not a different silhouette. Preserve the source
ponytail, facial anatomy, hand grip, wrist arrow launcher, dress motif, scabbard,
footwear, weapon placements, exact phase timing and elemental mechanics.
Her corrupted identity uses obsidian violet and deep rose shadows with
rose-violet skin, stronger crimson flame, amethyst frost, orchid storm energy,
purple magnetic energy, dark stone with red-violet edges and a midnight
underwater air skin. No gore. The original hero remains untouched.

The art/material step is now joined by a standalone psychological boss duel.
The reflection has its own Reina-controlled instance, targeting the real Reina;
six phases share one reflection health pool. Both sides use native move
windows, movement, damage, guard and form mechanics.

## Coverage and source of truth

The material manifest in `dist/assets/dark-reina/manifest.json` inherits all
seven current Reina manifests plus every registered legacy asset and alias
in the six land forms. It includes body cels, local effects, world-effect
sheets, paged effects, and underwater projectile grids. It does not pretend
undrawn moves have been drawn: legacy poses remain at their original frame
counts. Enemy-owned paired sheets are not standalone Reina poses and are not
modified. Future Reina moves inherit the same Dark Reina material automatically.

The exporter `node tools/export-dark-reina.cjs <output-directory>` materializes
the same palette into PNGs without altering geometry or alpha. Validate every
generated form's manifest with `tools/check-sprite-sheet.py`. The main game
uses the original motion controller, so the variant does not add a second set of
hit windows, pivots, or physics values to maintain.

## Review

* `dist/index.html?level=dark-reina`: side-by-side in-game art review; choose
  any form and source animation, change facing, pause or scrub each cel.
* `dist/index.html?level=arena&darkReina=1`: use the existing full player
  controller with Dark Reina's appearance. The actor-local rendering layer is
  recolored; stage, enemies, HUD, and unrelated environmental effects are not.
* `dist/index.html?level=underwater&darkReina=1`: actual underwater cels and
  synchronized effects/arrow projectiles use the dark palette.
* `dist/index.html?level=mind-duel`: playable boss fight, available in the
  Developer level selector. Uses the standard keyboard and DualSense mappings;
  1–6 switch Reina's form when free to act (the existing Developer gem selector
  also works). R or Developer Reset retries the duel.
* The six phases are Regular → Fire → Ice → Storm → Magnetic → Earth. Reina has
  300 resolve, Dark Reina has 520 reflection; phase transitions restore up to
  44 resolve, isolate lingering attacks and play the authored gem animations.
  The opponent reacts to visible committed attacks after a delay, guards or
  dodges with cooldowns, uses different moves by spacing/form, and has a
  punishable pause after each completed attack. No added grabs or paired holds.
* The blue/rose mirror uses fixed, separately selected portraits of Reina's
  and Dark Reina's mental states, not copies of their live combat animations.
  Reina moves from composed through determined, strained or overwhelmed as
  resolve/corruption change, with a recovery deadband; Dark Reina progresses
  from confident through defiant, unsettled and faltering as reflection
  weakens. Victory shows reclaimed/subdued, and defeat shows
  overwhelmed/dominant. The portraits retain their regular-form identities and
  stay stationary while the progressive fracture branches, six-gem geometric
  frame and grid arena remain dynamic. Rising corruption fractures the mirror;
  victory gradually restores it. Both sides' local
  and world-space effects are painted per owner with the dark palette only on
  the reflection. The normal game's rendering is unchanged. Underwater is art
  only for now, since this duel is explicitly a dry arena.
* This standalone level is not yet connected to a campaign story trigger.
  The source art manifest uses material inheritance; it is audited against
  every canonical manifest, while exported dark PNGs can be checked directly.
