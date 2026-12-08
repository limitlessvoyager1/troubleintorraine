# Sunny Glade elemental effects

Use the approved gameplay footage when changing the elemental visuals.

| Form | Reference | What to keep |
| --- | --- | --- |
| Fire | [Fire Form Flame Flow](https://chatgpt.com/library?file_id=libfile_fde3_f-90939f0b56ec8191ad89adad640aca54_883c12a6af488191be4a998f74e329db&account_id=personal) | Gold-orange flames stay close to the moving silhouette and rise into wisps and embers. Keep the brighter fire around her weapon and limbs, larger flames on charged fletches, and the blue variation during Infernal Mode. |
| Ice | [Ice Form Revision Preview](https://chatgpt.com/library?file_id=libfile_fde3_f-1986441a015481919294fb947fe00d47_883c12a6af488191be4a998f74e329db&account_id=personal) | Frost and crystal facets stay attached to each sprite pose, covering her hair, outfit, limbs, and sandals. Keep lighter coverage on her face. Soft mist crosses her feet and drifts away as she moves. |
| Storm | [Storm Form Move Evidence](https://chatgpt.com/library?file_id=libfile_fde3_f-a97827bd74e48191ba53aed2343ab9ee_883c12a6af488191be4a998f74e329db&account_id=personal) | Green eddies and rising ribbons move around Reina and her blade. Use branching golden lightning with thin white cores, timed along the ribbons and around her body. |
| Magnetic | [Magnetic Energy Review](https://chatgpt.com/library?file_id=libfile_fde3_f-872759f9644c8191a4642e9625ee1df2_883c12a6af488191be4a998f74e329db&account_id=personal) | Open violet arcs radiate from Reina’s body, with bright pulses streaming into the sword. The sword hovers point-down above and slightly in front of her. |

Edit the aura and tornado drawing in `src/elemental-effects.js`. The playtest draws the back layer, Reina’s sprite and its attached glow or frost, then the front layer. Keep elemental reactions on enemies in their current combat path.

Run `node tools/build-elemental-effects.cjs` to update the standalone `dist/index.html`, then `node --test tests/*.test.cjs`. The tests compare the published renderer with its source and verify the effect placement on each layer. When reviewing an asset or level update, compare idle, run, jump, both facings, and the combo against the clips above.
