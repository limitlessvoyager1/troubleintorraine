# Earth 6g – Iwa Tsumuji art review

The existing 30-frame `earth/combo.png` is preserved. `earth/charge.png` adds 12 distinct grounded cels, with the three-frame wind-up, spinning cuts, stomp and side kick from the Reina brief. All use one scale and the 432px baseline. The manifest describes the intended art hit cels (4, 6, 9, 11), rather than altering damage.

## Integration follow-up (not part of this art group)

The actual game loads the new Earth sheet automatically, but the generic stage-23 selector assumes a single combat window. `startEarthMove` supplies an empty windows array, and `updateEarthMove` uses hardcoded multi-phase timestamps. Actual engine review gave:

| Simulation age | Selected cel | Current gameplay beat |
| --- | --- | --- |
| 0 | 0 | Wind-up |
| 9 | 1 | Ring/first attack contact |
| 22 | 7 | Kick/crash feedback and launch |
| 27 | 6 | Ripple starts |
| 42 | 9 | Recovery |
| 52 | 11 | Near end |

The selector visits all 12 drawings but jumps backward after its synthetic first active window. Before publishing, wire a monotonic Earth-specific sequence to the existing attack beats: wind-up before age 9; the first cut at age 9; turning and second cut during the follow-through; stomp/chamber before the age-22 kick/crash; and a return to the idle pose through recovery. Preserve the existing attack contacts, travel, damage and ripple timings unless requested otherwise. Check mirrored gameplay at game speed. Future Earth attack sheets will also need explicit timing checks because the Earth move definitions do not provide normal combat windows.

Sprite checker PASS and `node --test tests/*.test.cjs`: 785 passed, 0 failed. No gameplay code changed in the art group.
