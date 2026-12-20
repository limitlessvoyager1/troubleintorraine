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
* Six resolve checkpoints retain the original shared 520 reflection HP and
  300 Reina resolve (up to 44 restored per checkpoint), without resetting
  actors, clearing shots/effects or forcing forms. Dark Reina opens Regular.
  Health bands (>75%, >40%, >15%, final 15%) change aggression and minimum
  form-switch cooldown (15/13/11/10 simulation seconds). The AI observes
  visible guarding, committed moves after nine frames, range, movement and
  airtime. Decaying style scores favor Fire against defensive play, Ice
  against rushing, Storm against mobility, Magnetic against ranged play and
  Earth against heavy specials; balanced play favors Regular. Alternative
  choices and every third eligible mirror-rivalry opportunity prevent a
  perfect rock-paper-scissors counter. A 36-frame vulnerable tell precedes
  native transformation cels. A substantial hit/stagger can interrupt the
  tell; an elemental-to-elemental switch uses native revert then activate.
  No switching while attacking, charging, captured, airborne or maintaining
  persistent native specials.
* All 11 native land move slots per form are in the weighted arsenal, with
  native held charges, real jump plans for three aerial specials, per-tap
  combos, dodge/guard, Engetsu links, ice shield creation and bash, Jirai
  summon/three lob releases, and Magnetic launcher guidance. Distance,
  form-specific preference, visible threats, recent use/success and boss
  health weight the choices. Existing timers, energy, eligibility, hit
  windows and punishable recovery remain authoritative. The AI adds longer
  pauses after misses, especially during desperation. R2 interactions that
  require level props, outdoor wind, water or machinery are not invented in
  the empty mind arena; underwater remains inherited art only.
* The split blue/rose mirror holds enlarged, face-centered normal-form
  portraits, facing each other even when the fighters cross over. Each
  side has independently accumulated actual HP loss, progressive facial
  expression and mirror fractures/shadowed chips (no gore). Damage persists
  through resolve recovery and clears on retry. Victory/loss select the
  ending expressions without erasing the accumulated fractures. The central
  fissure and ground corruption are independent encounter atmosphere. The
  reflection's local/world-space effects use Dark Reina's material layer;
  the regular game renderer is unchanged.
* Run `node --test tests/dark-reina-boss.test.cjs` for all 66 native input
  slots, follow-ups, cooldowns, damage independence and actual complete
  encounters. `node --expose-gc tools/record-dark-reina-duel.cjs output.mp4`
  records a native game-speed fight using a scripted QA player that varies
  visible tactics. It does not set boss HP, moves or forms. A single fight
  need not exhibit every possible move or form; selection is adaptive.
* This standalone level is not yet connected to a campaign story trigger.
  The source art manifest uses material inheritance; it is audited against
  every canonical manifest, while exported dark PNGs can be checked directly.
