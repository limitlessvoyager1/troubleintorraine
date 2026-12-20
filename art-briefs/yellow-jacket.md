# Yellow Jacket animation-overhaul recovery

Recover the ten original December 19 transparent drawings from the owner's Library.
Maintain the approved black-and-gold wasp, stinger, translucent wings and current
simulation; the December 10 AI specification remains the design reference.

- Flight and evasive flight cycles; Strafe Sting (16f tell, 18f travel, 14f recover).
- Stinger Flurry: five existing strikes, each six ticks apart; tell and recovery.
- Pollen Drop: actual overhead positioning, telegraph, release and recovery.
- Pollen Wall: existing release and persistent cloud, unchanged sneeze behavior.
- Flinch, airborne fall, grounded collapse, rise and defeat. Freeze locks a
  consistent current-art pose and uses the existing ice effect, thaw uses rise.
- Use one shared atlas in Sunny Glade and Stormwild Jungle, preserving the swarm
  decision rules, cooldowns, damage, flight altitude, pollen and Reina reactions.
- Body-centered pivot for all airborne art; the rendered lowest point is kept
  above the simulated surface during ground collapse. No wing-size normalization.
- Original pollen clouds and sting effects still come from the game, not the
  source sheets' disconnected decorative particles. Keep load-failure fallback.

Repack using `node tools/build-yellow-jacket-sheets.cjs <source-directory>`.
Exact original Library filenames are stored in the manifest. All ten sheets use
the recovered right-facing original drawings. Source recovery did not recover
the earlier unpublished code; the runtime integration was reconstructed against
the current main tree.

`python3 tools/check-sprite-sheet.py dist/assets/yellow-jacket/manifest.json`
`python3 tools/audit-enemy-art.py yellow-jacket volt-beetle`
`node --test tests/*.test.cjs`
`node --expose-gc tools/record-yellow-jacket.cjs <output.mp4>`
