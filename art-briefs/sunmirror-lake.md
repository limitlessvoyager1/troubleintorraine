# Sunny Glade — Sunmirror Lake

Three approved 16:9 compositions form one continuous, independently simulated freshwater route: Sunlit Shallows, Underwater Meadow and Sunken Ruins. The existing above-water Ice Stone crossing remains available. Down + Jump at the bank dives; swim in any direction, tap Jump for a stroke, hold Jump for 20 ticks and release for a surge. Up near either bank exits, and reaching the far bank unlocks the original onward route without freezing the lake.

- Developer starting screen: Sunmirror Lake — Dive, or `?level=lake-dive&checkpoint=1` (1–3).
- Existing U1–U11 swim/combat, sword state, effects, and paused gem timer are retained.
- Six schools (minnows and perch), carp, pike, turtles, eel, crayfish, freshwater snails and dragonflies swim/crawl/fly independently. Fish steer away from Reina; the nine species are passive ambient wildlife. Hostile fish combat and the destructible wall remain in the separate underwater practice pool.
- Each species has 12 original cyclic drawings in a transparent six-column/two-row atlas with a common scale and a centered or ground-aligned pivot. Nine manifests live at `dist/assets/lake-*/manifest.json`.
- Eight plant sprites create anchored current-driven grass, weeds, reeds, lily stems and floating pads. Refracted light shafts, moving caustics, surface highlights, rising bubbles and drifting particles are simulated rather than baked wildlife.
- Photo-free original painterly background plates have been cleaned of concept fish and layered with independently rendered fauna. Root and swim depth bounds are play-space guides; the large ruined arch is scenery, not a separate collision dungeon.
- Background panels overlap by 180 world pixels with a precomputed alpha blend. No art or game state is advanced during paint.
- Validation: `node --test tests/*.test.cjs`; `python tools/check-sprite-sheet.py dist/assets/lake-<species>/manifest.json` for all nine species.
