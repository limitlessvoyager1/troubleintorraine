# Brief: wolverine and polar bear, version 2 art

Redraw both Frostspire creatures with 12 drawings per move, and add paired art for the bear's head maul and the wolverine's leg latch. Follow `ART-PIPELINE.md` for every rule not repeated here. Keep each creature's current look exactly: use the existing sheets (`dist/assets/frost-wolverine-atlas.png`, `dist/assets/frost-bear-atlas.png`) as the model reference.

## Deliverables

- `dist/assets/frost-wolverine/` and `dist/assets/frost-bear/`: one PNG per move listed below, plus `manifest.json` for each.
- `python3 tools/check-sprite-sheet.py` passes for both manifests.
- Leave the old atlas files in place until the new art is wired in.

## Sizes

| | Cell | Baseline y | centerX | Idle height in the art | Drawn in game |
| --- | --- | --- | --- | --- | --- |
| Wolverine | 288 × 256 | 240 | 144 | 120 px | 75 px |
| Polar bear | 384 × 384 | 368 | 192 | 200 px | 150 px |
| Bear maul (paired) | 640 × 512 | 496 | 224 (bear) | 200 px (bear) | — |
| Wolverine latch (paired) | 448 × 320 | 304 | 144 (wolverine) | 120 px (wolverine) | — |

Reina in paired art is drawn at the same scale as the creature: about 221 px tall standing in the bear's maul cells and about 266 px in the wolverine's latch cells. She stands 166 px in game.

## Game timing

Drawings are spread over these game frames (60 per second). The ranges below say which drawings belong to each part.

| Move | Wind-up | Strike | Recovery |
| --- | --- | --- | --- |
| Wolverine lunge | 10 | up to 14, dashing | 18 |
| Wolverine rake flurry | 8 | 3 swipes, 7 apart | 22 |
| Wolverine hamstring | 12 | 6 | 20 |
| Wolverine rising claw | 9 | 7, airborne | 26 |
| Wolverine ledge spring | 14 | 10, airborne | 24 |
| Wolverine erupt | 16 (mound shakes) | 8 | 30 |
| Bear heavy swipe | 26 | 8 | 34 |
| Bear double claw | 22 | 2 swipes, 16 apart | 36 |
| Bear rearing slam | 34 | 10 | 44 |
| Bear charge | 30 | up to 70, running | 40 |
| Bear grab | 18 | 8 | 50 on a miss |

## Wolverine moves (12 drawings unless noted)

| File | Drawings |
| --- | --- |
| `idle.png` | Loop: low crouch, breathing, head tracking, hackles twitching |
| `walk.png` | Loop: a full prowling stride, both pairs of legs, low to the ground |
| `erupt.png` | 0–3 snow mound bulging and cracking, 4–7 bursting out claws first (airborne), 8–11 landing and snarling |
| `lunge.png` (`shifts`) | 0–3 coiling back on its haunches, 4–7 stretched dash with one claw leading, 8–11 skidding stop back to crouch |
| `rake.png` | 0–3 rearing onto its hind legs, 4–9 three alternating claw swipes (two drawings each), 10–11 dropping back to all fours |
| `hamstring.png` | 0–4 dropping flat, 5–7 low sweeping swipe along the ground, 8–11 recovering |
| `rising.png` (airborne 4–8) | 0–3 crouch, 4–8 springing upward with both claws raking up, 9–11 landing |
| `spring.png` (airborne 4–9) | 0–3 bunching against a rock, 4–9 arcing leap, claws forward, 10–11 landing |
| `hop.png`, 6 drawings (airborne 1–4) | A quick backward hop, still facing right |
| `hurt.png`, 6 drawings | Knocked back, snarling, recovering |
| `defeat.png` | Collapsing onto its side and going still |
| `latch-<form>.png` × 6, paired | 0–2 lunging onto Reina's leg, 3–9 loop: jaws clamped on her calf, head shaking, Reina staggering and trying to kick free, 10–11 letting go and dropping back |

## Polar bear moves (12 drawings unless noted)

| File | Drawings |
| --- | --- |
| `idle.png` | Loop: heavy breathing, head swaying, weight shifting |
| `walk.png` | Loop: a full lumbering stride, shoulders rolling |
| `huff.png` | Loop: head low, huffing frost breath, pawing the ground (the territory warning) |
| `growl.png` | 0–3 rearing up, 4–11 loop: standing on hind legs, roaring, frost breath |
| `swipe.png` | 0–4 rearing back and drawing a paw behind it, 5–7 the paw sweeping through with an ice arc, 8–11 following through and settling |
| `double.png` | 0–3 wind-up, 4–5 left paw, 6–7 right paw, 8–11 recovery |
| `slam.png` | 0–4 rising onto its hind legs, 5–6 standing tall, both paws raised, 7–8 crashing down, 9–11 recovering on all fours (impact burst in `slam-fx.png`) |
| `charge-start.png`, 6 drawings | Scraping the snow, head lowering |
| `charge-run.png` | Loop: a full galloping stride, head down |
| `charge-stop.png`, 6 drawings | Skidding to a stop, snow spraying (spray in `charge-stop-fx.png`) |
| `grab-miss.png`, 6 drawings | Lunging with arms open, closing on nothing, stumbling forward |
| `stagger.png`, 6 drawings | Rocked back by a heavy hit |
| `stun.png` | Loop: dazed after hitting a wall, head lolling |
| `pant.png` | Loop: exhausted after a rage, sides heaving |
| `sleep.png` | Loop: curled up asleep, slow breathing |
| `defeat.png` | Slumping onto its side |

## The head maul (paired art)

`maul-<form>.png`, one sheet per Reina form (`normal`, `fire`, `ice`, `storm`, `magnetic`, `earth`). There are 24 drawings: 6 columns × 4 rows of 640 × 512 cells. The bear is on the left facing right; Reina is in front of it. Manifest entry: `"paired": true`, `"reinaX": 430`.

| Drawings | What happens |
| --- | --- |
| 0–3 (grab) | The bear lunges and wraps both forelegs around Reina, then hoists her off the ground against its chest. |
| 4–15 (hold loop) | The bear holds her up in one foreleg, her head between its jaws. Bites land on drawings 6 and 12: the jaws clamp and the bear shakes its head. Between bites Reina struggles: kicking, pushing at its snout with both hands, wincing, her sword arm flailing. Drawing 15 leads back into 4. |
| 16–19 (break free) | Reina shoves the snout away and kicks off its chest, drops, and lands crouched facing the bear while it rears back. |
| 20–23 (throw) | The bear swings her and lets go; she flies to the right, still inside the cell. The game hands over to her knockdown after drawing 23. |

Game timing: bites happen 40 game frames apart, up to 4 bites. The player breaks free with 18 button presses (10 in Fire Form). Without breaking free, the bear throws her after the 4th bite.

Each form's sheet uses that form's outfit, colours and hair, matching Reina's current in-game sprites. No blood or wounds: show the bite as jaws clamping and her straining.

## Manifest notes

- Bear `slam` and `growl`: the bear stands on its hind legs, so its feet stay on the baseline (not airborne).
- Bear `maul` and wolverine `latch`: the creature's feet stay on the baseline in every drawing, so these sheets need no airborne list even when Reina is lifted.
- Wolverine `lunge`: mark `shifts`, since the body moves forward inside the cell.
- Name the paired moves `maul` (bear) and `latch` (wolverine) with `"file": "maul-{form}.png"` and `"file": "latch-{form}.png"`, so `tools/audit-enemy-art.py` finds all six sheets. Mark the 6-drawing moves `"short": true`.
- Give each attack its `tell`, `active`, `recover` and `hit` drawings, using the splits above.

### Polar Bear integration review
The existing bear artwork is retained, with the heavy swipe's translucent background removed and its paw baseline corrected. The regular and six paired maul sheets share one manifest; the maul entry overrides the grid and registration. The actual second double-claw contact is drawing 7; the slam contacts on drawing 8. The 16-tick capture and exit sections display all four of their drawings at simulation speed; bite damage coincides with drawings 6 and 12. If there is not enough trail space for the paired hurtbox, the bear performs the missed grab instead of clipping Reina beyond the boundary. Walking and galloping advance with distance, and stops use the actual collision frame. Claw hit reach is tightened to match the drawn paws and ice arcs; the separate slam shockwave retains its wider ground reach.
