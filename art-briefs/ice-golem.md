# Ice Golem — Temple of the First Frost

Keep the current massive blue-ice construct model, the live legacy height (about 294 px), ice absorption, fire weakness, enrage multiplier, attack timing, tracking, and knockdown rules. Use `dist/assets/construct.png` (the actual in-game reference), not the older gold-armored concept. Extract and articulate the existing ice blocks and create the missing cels. A core opens via two sliding crystal slabs and each cel stores its chest and eye anchors for the elemental effects and red enraged eyes.

## Move timing (nominal 60 Hz, hot mode multiplies most phase clocks by 1.35)
- Glacial ray: 58-tick tell, damaging ray from 58–83, closes by 94, recovery.
- Ice bomb: release at 33, chest closes at 62, recovery after 66. The physical projectile and timed shatter remain the live game effect.
- Glacial charge: crouch/tell until 32, sliding charge through 94 or the wall; separate skid/recovery phase.
- Body splash: 36-tick wind-up, airborne tracked dive until impact at 82. Actual landing is registered on the active impact cel; perspective foreshortening in the dive and prone cels keeps the body flattened against the ice, rather than a full-height sideways sprite. The hit/miss prone recovery window is unchanged: hit 42, miss 117, followed by 33 to rise. Impact dust and ice fragments are on a separate transparent effect grid; cracks, icicles and Reina's existing recoil/supine response still use game logic. This is an impact, not a grab; the two actors separate.
- Knee: buckle, vulnerable knee, stand again over 119.
- Roar: arms up, enrage, settle over 55; live red-eye glow follows the registered eyes in all poses.
- Idle, walking, ordinary hurt, ice absorption, prone tremor, grounded impact, recoil recovery and melting/shutdown defeat.

All sheets face right at one scale, share a grounded baseline, and use engine lift for airborne motion. No change in hitboxes, HP, elemental multipliers, or stage progression. Keep legacy art as an atomic fallback.
