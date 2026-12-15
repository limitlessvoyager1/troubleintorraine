# Reina redraw – instructions for the art AI


## How to work

Redraw Reina in 6 stages and 27 groups, one group per session, so every move gets 12 drawings (6 for short reactions) without drawing all 1,434 at once. Each group is 36–60 drawings. Finish a group, check it, commit it and stop. The next group starts in a new session from these instructions.

These instructions sit on top of `ART-PIPELINE.md` in the troubleintorraine repository, which every sheet must follow. Read it and `AGENTS.md` before the first group.

### Rules for every group

1. **Only draw the group you were given.** Don't start the next group, and don't redraw anything outside the group.
2. **Keep her look.** Each form keeps its current outfit, colours, hair, sword and bow. Match her current sprites (see Setup) and the earlier groups you've committed, so she looks like the same person in every sheet.
3. **One scale, one baseline.** She is the same height in every grounded drawing of every move and every form, with her feet on the baseline. Leaps and falls are the only drawings that leave it, and they're listed as airborne in the manifest.
4. **Draw only Reina.** No backgrounds, no ground, no enemies. Large effects (fire trails, ice pillars, tornadoes, lightning) go in a separate `<move>-fx.png` on the same grid. Small sword trails and sparks may be drawn in.
5. **Don't touch game code.** The sheets are wired into the game in a separate step. Leave all existing sprites in place.

### Finishing a group

1. Run `python3 tools/check-sprite-sheet.py dist/assets/reina/<form>/manifest.json` for every form you touched, and fix every FAIL.
2. Run `node --test tests/*.test.cjs`; everything must pass.
3. Commit with the message given for the group, for example `Reina art 1a: Normal idle, walk, run, rest`.
4. Report what you drew, the checker result, and anything you couldn't match. Then stop.

## Setup

Each form gets its own folder, `dist/assets/reina/<form>/`, holding one PNG per move and a `manifest.json`. The forms are `normal`, `fire`, `ice`, `storm`, `magnetic` and `earth`.

### Sizes

| Setting | Value |
| --- | --- |
| Cell | 448 × 448 px |
| Baseline (feet) | y = 432 |
| Body centre | x = 224 |
| Standing height in the art | 216 px (she's 166 px in game) |
| Grid | 6 columns per row; 12 drawings = 2 rows, so a sheet is 2688 × 896 |
| Facing | Right, in every drawing |

All six forms use these numbers, so the game can switch forms mid-move without a jump in size or position.

### File names

Use the game's move names, so the sheets line up with the code:

- Movement: `idle.png`, `walk.png`, `run.png`, `jump.png`
- Attacks: `combo.png`, `charge.png`, `slash.png`, `drop.png`, `dodge.png`, `dragon.png`, `hyper.png`, `spin.png`, `flying.png`, `shot.png`, `power.png`
- Reactions: `hurt-torso.png`, `hurt-leg.png`, `stagger.png`, `knockdown.png`, `getup.png`, `pinned.png`

### Manifest

Add each move to the form's manifest as you draw it, in the format `ART-PIPELINE.md` section 3 gives, with `"creature": "reina-<form>"` and the sizes above. Also:

- give attacks their `tell`, `active`, `recover` and `hit` drawings, from the breakdowns in this doc
- mark 6-drawing reactions `"short": true`
- list airborne drawings (jumps, leaps, falls, knockdown flight) in `airborne`
- for combos, add `"hits"`: one `[first, last]` drawing range per hit, in order
- mark the loops (idle, walk, run, and any held loop in an attack) `"loop": true`, or give a `"loop": [first, last]` range inside a move

### Reference images

Run `node tools/export-reina-reference.cjs` once. It copies every current Reina sprite into `art-reference/reina/<form>/`, named by move (for example `walk0.webp` and `combo2.webp`). Use them for each form's outfit, colours and proportions, and to see the poses the game uses today. That folder is only for reference: don't commit it.

## Stage 1: idle, walk and run

Stage 1 is six groups, one per form, each with three 12-drawing loops and a 24-drawing rest animation (60 drawings). These are on screen constantly, so they come first. Do Normal first and use it as the model for the other five.

| Group | Form | Commit message |
| --- | --- | --- |
| 1a | Normal | `Reina art 1a: Normal idle, walk, run, rest` |
| 1b | Fire | `Reina art 1b: Fire idle, walk, run, rest` |
| 1c | Ice | `Reina art 1c: Ice idle, walk, run, rest` |
| 1d | Storm | `Reina art 1d: Storm idle, walk, run, rest` |
| 1e | Magnetic | `Reina art 1e: Magnetic idle, walk, run, rest` |
| 1f | Earth | `Reina art 1f: Earth idle, walk, run, rest` |

### The drawings

| File | Drawings | Breakdown |
| --- | --- | --- |
| `idle.png` | 12, loop | 0–5 breathing in, shoulders rising, hair and sash drifting; 6–11 breathing out, sword tip settling. Drawing 11 must lead smoothly back into 0. |
| `walk.png` | 12, loop | 0 right foot contact, 1–2 down and passing, 3–5 up and reaching, 6 left foot contact, 7–8 down and passing, 9–11 up and reaching. Arms and sword swing against the legs. |
| `run.png` | 12, loop | 0 and 6 contacts, 1 and 7 down, 2 and 8 push-off, 3–4 and 9–10 airborne with both feet off the ground, 5 and 11 reaching. Leaning forward, hair streaming. |

For walk and run, feet touch the baseline on every contact drawing. Mark the airborne run drawings (3, 4, 9, 10) in `airborne`.

### Each form's touch

The body movement is the same in every form; only these details change, mostly in idle:

- **Normal:** a few cherry petals drifting past in idle.
- **Fire:** embers rising off the blade; heat shimmer in idle.
- **Ice:** frost breath on the exhale (idle 7–9); a faint rime trail on the run.
- **Storm:** static flickering over the blade; hair lifting slightly.
- **Magnetic:** small metal filings orbiting the hand.
- **Earth:** a heavier, planted stance; small dust puffs at each walk and run contact.

### Rest animation

When Reina stands still for 3 seconds, she plays her form's rest animation (`rest.png`, 24 drawings, about 2 seconds), then returns to idle; it repeats about every 6 seconds while she stays still. Any input cuts it off at once, so it never delays a move.

Every rest animation has the same shape:

- **0–5, settle in:** leaving the idle stance. Drawing 0 matches idle drawing 0.
- **6–17, the action:** the form's moment, below.
- **18–23, return:** back into the idle stance. Drawing 23 leads into idle drawing 0.

Keep her feet on the baseline and the sword in her right hand throughout, except where a form's action says otherwise. Small props and effects (the petal, flames, frost, sparks, filings, the pebble) go in `rest-fx.png` on the same grid.

| Form | Rest animation | Drawings 6–17 |
| --- | --- | --- |
| Normal | Falling petal | A cherry petal drifts down (her eyes follow it in 0–5); she tilts the blade flat and it lands there (6–9); she lifts the blade to study it with a small smile and blows it away (10–15); she twirls the sword once in her hand (16–17). |
| Fire | Flame juggle | She snaps her free hand and a small flame sparks to life (6–7); she tosses the fireball from hand to hand twice, keeping the sword in her right hand between catches (8–15); she catches it and closes her fist, and it goes out in a puff of smoke (16–17). |
| Ice | Frost breath | She raises the blade near her face and breathes slowly along it, rime spreading (6–11); she taps the blade with a knuckle and frost flakes off and drifts down (12–15); she rubs her cold free hand on her sash (16–17). |
| Storm | Static | Static lifts her hair and small sparks crawl along it (6–9); she frowns and pats it down (10–13); a spark snaps at her fingertip, she flinches, shakes her hand and blows on it (14–17). |
| Magnetic | Floating blade | She lets go and the sword hovers above her open palm, turning slowly while metal filings orbit it (6–15); she flicks two fingers and the sword drops back into her grip (16–17). |
| Earth | Pebble | A pebble rises from the ground into her free hand (6–7); she rolls it across her knuckles (8–12); she tosses it up, catches it and crushes it to dust (13–16); she dusts off her hand (17). |

In the manifest, mark `rest.png` with `"tell": [0, 5]`, `"active": [6, 17]` and `"recover": [18, 23]`, so the game knows where each part starts.

## Stage 2: jumps

Group 2 is one 12-drawing jump for each of the five forms that lack one (60 drawings). Normal form's jump already has 12 drawings, in the `aerial` sprites; copy its timing and arc, and add a `jump.png` for Normal only if you're redrawing it to the new cell size.

| Group | Forms | Commit message |
| --- | --- | --- |
| 2 | Fire, Ice, Storm, Magnetic, Earth | `Reina art 2: jumps for Fire, Ice, Storm, Magnetic, Earth (12 each)` |

| File | Drawings | Breakdown |
| --- | --- | --- |
| `jump.png` | 12 | 0–1 crouching, 2 take-off, 3–5 rising with knees tucking, 6–7 apex, 8–9 falling with legs extending, 10 landing contact, 11 absorbing back toward idle. Airborne: 3–9. |

The jump must be the same height and shape in every form. Earth can look heavier (a deeper crouch at 0–1 and a harder landing at 10), but its feet leave and return to the baseline on the same drawings.

## Stage 3: Normal form's last attacks

Group 3 finishes Normal form, whose other six attacks already have 12 drawings: five attacks, 12 drawings each (60 drawings).

| Group | Form | Commit message |
| --- | --- | --- |
| 3 | Normal | `Reina art 3: Normal Rakka, Oka Geri, Cartwheel, Arrows, Charged Arrows (12 each)` |

| File | Move | Breakdown | Tell / active / recover | Hit |
| --- | --- | --- | --- | --- |
| `slash.png` | Rakka (downward slash, in the air) | 0–3 rising, sword raised overhead; 4–7 diving cut downward; 8–9 landing impact; 10–11 rising back to idle. Airborne 0–7. | 0–3 / 4–9 / 10–11 | 6 |
| `drop.png` | Ōka Geri (drop kick) | 0–3 tucking and leaning forward; 4–7 extended kick travelling; 8–9 impact; 10–11 landing and recovering. Airborne 0–7. | 0–3 / 4–9 / 10–11 | 6 |
| `dodge.png` | Cartwheel | 0–1 planting a hand; 2–9 a full rotation; 10–11 landing facing forward. Airborne 3–8. | 0–1 / 2–9 / 10–11 | — |
| `shot.png` | Arrows | 0–3 drawing the bow and nocking; 4–5 full draw; 6–7 release with the string snapping forward; 8–11 follow-through, lowering the bow. | 0–5 / 6–7 / 8–11 | 6 |
| `power.png` | Charged Arrows | 0–2 drawing; 3–5 charging loop with energy building (repeats while the button is held); 6–7 release; 8–9 recoil; 10–11 recovering. Loop 3–5. | 0–5 / 6–7 / 8–11 | 6 |

The shot and power breakdowns are the model for every form's arrows in Stages 5 and 6.

## Stage 4: reactions

Stage 4 is six groups, one per form, each with six reactions: four short ones of 6 drawings and two of 12 (48 drawings per form). Draw Normal first and keep the other forms' reactions the same in timing and silhouette.

| Group | Form | Commit message |
| --- | --- | --- |
| 4a | Normal | `Reina art 4a: Normal reactions` |
| 4b | Fire | `Reina art 4b: Fire reactions` |
| 4c | Ice | `Reina art 4c: Ice reactions` |
| 4d | Storm | `Reina art 4d: Storm reactions` |
| 4e | Magnetic | `Reina art 4e: Magnetic reactions` |
| 4f | Earth | `Reina art 4f: Earth reactions` |

| File | Drawings | Breakdown |
| --- | --- | --- |
| `hurt-torso.png` | 6, short | 0–1 recoiling from a hit to the body; 2–3 doubled over; 4–5 straightening up. |
| `hurt-leg.png` | 6, short | 0–1 leg buckling; 2–3 dropping toward one knee; 4–5 pushing back up. |
| `stagger.png` | 6, short | 0–1 rocked back; 2–3 stumbling with arms out for balance; 4–5 regaining her footing. |
| `knockdown.png` | 12 | 0–3 knocked off her feet, flying back; 4–5 hitting the ground; 6–7 bouncing; 8–11 lying still (the game holds 11 until she gets up). Airborne 0–3 and 6–7. |
| `getup.png` | 6, short | 0–1 pushing up on her hands; 2–3 a knee under her; 4–5 rising back to idle. Drawing 0 matches `knockdown` drawing 11. |
| `pinned.png` | 12 | Pinned by the Mountain Ram: 0–3 slammed onto her back; 4–9 struggling underneath, pushing at the horns (loop); 10–11 rolling free and starting to rise. Loop 4–9. Draw only Reina: the ram is drawn by the game. |

In the lying drawings (knockdown 8–11, pinned 0–9) her back rests on the baseline; that counts as grounded.

Reactions don't include her poses while an enemy holds her (the bear's maul, the Constrictor's wrap and so on). Those are drawn with each enemy as paired art.

## Stage 5: Fire and Ice attacks

Stage 5 is four groups of four or five attacks each. Fire's Enbu and Engetsu, and Ice's Hyōka and Ryūhyō, already have 12 or more drawings, so they're not redrawn here. Arrows follow the Stage 3 breakdown, with each form's element on the arrow and the bow.

| Group | Moves | Drawings | Commit message |
| --- | --- | --- | --- |
| 5a | Fire: Hanabi, Karyū, Rakuen, Hōō Zan, Kagerō | 60 | `Reina art 5a: Fire charge, flying, slash, drop, dodge` |
| 5b | Fire: Sōen, Kasha, Flame Arrows, Charged Flame Arrows | 48 | `Reina art 5b: Fire dragon, spin, shot, power` |
| 5c | Ice: Hyōketsu Zuki, Shimobashira, Nadare and its kip-up, Usugōri | 54 | `Reina art 5c: Ice charge, slash, drop, dodge` |
| 5d | Ice: Hyōheki, Fubuki, Icicle Burst, Ice Arrows, Power Ice Arrows | 60 | `Reina art 5d: Ice dragon, hyper, spin, shot, power` |

### Fire

| File | Move | Breakdown | Tell / active / recover | Hit |
| --- | --- | --- | --- | --- |
| `charge.png` | Hanabi (firework throw) | 0–4 gathering a fire bomb in the hand, with 2–4 looping while charging; 5–7 winding up and throwing; 8–11 follow-through. Bomb in `charge-fx.png`. | 0–4 / 5–7 / 8–11 | 7 |
| `flying.png` | Karyū (dash and uppercut) | 0–3 dragging the burning blade along the ground; 4–7 rising uppercut; 8–11 airborne recovery. Airborne 5–10. Ground flames in `flying-fx.png`. | 0–3 / 4–7 / 8–11 | 2 (drag), 5 (uppercut) |
| `slash.png` | Rakuen (air) | 0–3 lifting into the air; 4–7 flaming downward cut; 8–9 landing burst; 10–11 recovering. Airborne 0–7. | 0–3 / 4–9 / 10–11 | 6 |
| `drop.png` | Hōō Zan (phoenix dive) | 0–3 rising with fiery wings; 4–7 diving strike; 8–9 impact; 10–11 recovering. Airborne 0–7. Wings in `drop-fx.png`. | 0–3 / 4–9 / 10–11 | 6 |
| `dodge.png` | Kagerō (parry counter) | 0–2 guard stance; 3–5 parry flash; 6–9 slipping through like heat haze and cutting back; 10–11 recovering. | 0–2 / 3–9 / 10–11 | 7 |
| `dragon.png` | Sōen | 0–3 drawing the sword; 4–7 flames wrapping around her as she rises; 8–9 burst; 10–11 landing. Airborne 4–9. Flames in `dragon-fx.png`. | 0–3 / 4–9 / 10–11 | 8 |
| `spin.png` | Kasha (fire wheel) | 0–3 tucking in the air; 4–8 spinning dive inside a wheel of fire; 9–11 landing. Airborne 0–8. Wheel in `spin-fx.png`. | 0–3 / 4–8 / 9–11 | 5 |
| `shot.png`, `power.png` | Flame Arrows, Charged Flame Arrows | Stage 3 breakdown; flames on the arrowhead and the bowstring. | As Stage 3 | 6 |

### Ice

| File | Move | Breakdown | Tell / active / recover | Hit |
| --- | --- | --- | --- | --- |
| `charge.png` | Hyōketsu Zuki (ice thrust) | 0–4 drawing back as frost gathers on the blade; 5–7 thrust with an ice spike extending; 8–11 recovering. | 0–4 / 5–7 / 8–11 | 6 |
| `slash.png` | Shimobashira | 0–3 flipping upward; 4–7 driving the sword into the ground; 8–9 ice pillars rising; 10–11 recovering. Airborne 0–5. Pillars in `slash-fx.png`. | 0–3 / 4–9 / 10–11 | 7 |
| `drop.png` | Nadare (avalanche) | 0–3 diving; 4–7 sliding impact; 8–11 coming to rest on the ground. Airborne 0–3. | 0–3 / 4–7 / 8–11 | 5 |
| `drop-kip.png` | Nadare kip-up | 6, short: springing from her back to her feet. | — | — |
| `dodge.png` | Usugōri (thin-ice glide) | 0–2 crouching; 3–8 gliding on the ice (loop); 9–11 braking. Loop 3–8. Ice trail in `dodge-fx.png`. | 0–2 / 3–8 / 9–11 | — |
| `dragon.png` | Hyōheki (ice wall) | 0–3 planting the sword; 4–8 the wall growing; 9–11 bracing behind it. Wall in `dragon-fx.png`. | 0–3 / 4–8 / 9–11 | — |
| `hyper.png` | Fubuki (blizzard) | 0–2 raising the sword; 3–9 spinning in the blizzard (loop); 10–11 finish pose. Loop 3–9. Blizzard in `hyper-fx.png`. | 0–2 / 3–9 / 10–11 | 4 |
| `spin.png` | Icicle Burst | 0–3 aerial spin; 4–7 icicles bursting outward; 8–11 landing. Airborne 0–7. Icicles in `spin-fx.png`. | 0–3 / 4–7 / 8–11 | 5 |
| `shot.png`, `power.png` | Ice Arrows, Power Ice Arrows | Stage 3 breakdown; frost on the arrowhead and the bow. | As Stage 3 | 6 |

## Stage 6: Storm, Magnetic and Earth attacks

Stage 6 is nine groups, three per form, because none of these forms' attacks reach 12 drawings yet. Each combo gets 6 drawings per hit (2 wind-up, 2 strike, 2 recovery), listed in the manifest's `hits`; give each hit its own pose so the chain reads clearly.

| Group | Moves | Drawings | Commit message |
| --- | --- | --- | --- |
| 6a | Storm: Shippū Jinrai, Tatsumaki | 48 | `Reina art 6a: Storm combo, charge` |
| 6b | Storm: Raikō Rensa, Raigeki, Fūrai Renzan, Denkō Sekka | 48 | `Reina art 6b: Storm flying, slash, drop, dodge` |
| 6c | Storm: Raijin Kōrin, Ōtatsumaki, Tenrai, Kazaya, Raishi | 60 | `Reina art 6c: Storm dragon, hyper, spin, shot, power` |
| 6d | Magnetic: Kugutsu Sanren, Kurogane Arashi, Hikiyose, Kusabi Otoshi | 54 | `Reina art 6d: Magnetic combo, charge, flying, slash` |
| 6e | Magnetic: Tettsui, Hanpatsu, Jirai Sanrin, Magnetic Boomerang | 48 | `Reina art 6e: Magnetic drop, dodge, dragon, hyper` |
| 6f | Magnetic: Denji Arashi, Jishin, Michibiki | 36 | `Reina art 6f: Magnetic spin, shot, power` |
| 6g | Earth: Daichi Gōken, Iwa Tsumuji | 42 | `Reina art 6g: Earth combo, charge` |
| 6h | Earth: Gankai Otoshi, Iwa Geri, Ganpa Zan, Sekichū Kiri | 48 | `Reina art 6h: Earth slash, drop, flying, dragon` |
| 6i | Earth: Iwakudaki, Inseki Otoshi, Ganpeki, Tsubute, Ganshi | 60 | `Reina art 6i: Earth hyper, spin, dodge, shot, power` |

### Storm

| File | Move | Breakdown | Tell / active / recover | Hit |
| --- | --- | --- | --- | --- |
| `combo.png` | Shippū Jinrai (6 hits) | 36 drawings: Hayate 0–5, Kamaitachi 6–11, Inazuma 12–17, Senpū 18–23, Shiden 24–29, Ikazuchi 30–35. Each hit: 2 wind-up, 2 strike, 2 recovery; wind cuts early, lightning late. | Per hit | 3rd drawing of each hit |
| `charge.png` | Tatsumaki (tornado) | 0–2 wind-up; 3–8 spinning inside the tornado (loop); 9–11 stopping. Tornado in `charge-fx.png`. | 0–2 / 3–8 / 9–11 | 4 |
| `flying.png` | Raikō Rensa (lightning chain) | 0–3 gathering lightning in her hand; 4–7 throwing it; 8–11 follow-through as the chain jumps. | 0–3 / 4–7 / 8–11 | 5 |
| `slash.png` | Raigeki | 0–3 rising with the sword crackling; 4–7 lightning cut downward; 8–11 landing. Airborne 0–7. | 0–3 / 4–7 / 8–11 | 5 |
| `drop.png` | Fūrai Renzan (wind-thunder kicks) | 0–2 diving; 3–8 a chain of three kicks (two drawings each); 9–11 flipping back away. Airborne 0–11. | 0–2 / 3–8 / 9–11 | 4, 6, 8 |
| `dodge.png` | Denkō Sekka (flash step) | 0–2 crouching; 3–8 blur dash with afterimages; 9–11 stopping. Mark `shifts`. | 0–2 / 3–8 / 9–11 | — |
| `dragon.png` | Raijin Kōrin | 0–3 leaping; 4–7 overhead strike as lightning falls; 8–11 landing. Airborne 1–7. Bolt in `dragon-fx.png`. | 0–3 / 4–7 / 8–11 | 6 |
| `hyper.png` | Ōtatsumaki (great tornado) | 0–3 raising the sword; 4–7 releasing the tornado; 8–11 holding the pose and recovering. Tornado in `hyper-fx.png`. | 0–3 / 4–7 / 8–11 | 5 |
| `spin.png` | Tenrai | 0–1 rising; 2–3 tucking; 4–6 aiming (loop); 7–8 falling; 9–10 landing; 11 kneeling. Airborne 0–8. | 0–6 / 7–8 / 9–11 | 7 |
| `shot.png`, `power.png` | Kazaya, Raishi | Stage 3 breakdown; wind on Kazaya's arrows, lightning on Raishi. | As Stage 3 | 6 |

### Magnetic

| File | Move | Breakdown | Tell / active / recover | Hit |
| --- | --- | --- | --- | --- |
| `combo.png` | Kugutsu Sanren (3 hits) | 18 drawings, 0–5, 6–11 and 12–17. Each hit: reaching out, pulling the enemy on magnetic strings, striking. | Per hit | 3rd drawing of each hit |
| `charge.png` | Kurogane Arashi (iron storm) | 0–3 raising both hands as metal gathers; 4–8 the iron storm swirling (loop); 9–11 releasing. Metal in `charge-fx.png`. | 0–3 / 4–8 / 9–11 | 9 |
| `flying.png` | Hikiyose (pull) | 0–2 extending a hand; 3–6 pulling the enemy in; 7–9 knee strike; 10–11 recovering. | 0–2 / 3–9 / 10–11 | 8 |
| `slash.png` | Kusabi Otoshi (wedge drop) | 0–3 chambering the heel; 4–6 heel drop; 7–9 planting the wedge; 10–11 recoil. Airborne 0–5. | 0–3 / 4–9 / 10–11 | 6 |
| `drop.png` | Tettsui (iron hammer dive) | 0–3 winding up in the air; 4–7 diving; 8–9 impact; 10–11 recovering. Airborne 0–7. | 0–3 / 4–9 / 10–11 | 8 |
| `dodge.png` | Hanpatsu (repel) | 0–2 drawing back; 3–5 palm out; 6–8 crossed-arm repel burst; 9–11 recovering. | 0–2 / 3–8 / 9–11 | — |
| `dragon.png` | Jirai Sanrin (mines) | 0–2 wind-up; 3–5 gathering metal; 6–8 forming the mines; 9–11 lobbing them. Mines in `dragon-fx.png`. | 0–8 / 9–10 / 11 | — |
| `hyper.png` | Magnetic Boomerang | 0–3 wind-up; 4–6 throwing the sword; 7–9 guiding it back with an open hand (no sword); 10–11 catching it. | 0–3 / 4–9 / 10–11 | — |
| `spin.png` | Denji Arashi | 0–3 curling up; 4–8 spinning as a magnetic star (loop); 9–11 unfolding and landing. Airborne 0–8. | 0–3 / 4–8 / 9–11 | 6 |
| `shot.png` | Jishin | Stage 3 breakdown, magnetic sparks on the arrows. | As Stage 3 | 6 |
| `power.png` | Michibiki | Stage 3 breakdown, with the poses it uses today: bracing, aiming up, aiming down, recoil. | As Stage 3 | 6 |

### Earth

Earth's moves currently borrow from one pool of single poses. Draw each move as its own sheet now, but keep Earth's heavy, grounded style: deep stances, big weight shifts, rock and dust kicked up.

| File | Move | Breakdown | Tell / active / recover | Hit |
| --- | --- | --- | --- | --- |
| `combo.png` | Daichi Gōken (5 hits) | 30 drawings: Ishikiri 0–5, Iwagaeshi 6–11, Tsuchiage 12–17, Ganrin 18–23, Jiwari 24–29. Each hit: 2 wind-up, 2 strike, 2 recovery. | Per hit | 3rd drawing of each hit |
| `charge.png` | Iwa Tsumuji | 0–2 drawing back; 3–7 spinning rock cuts; 8–9 stomping; 10–11 side kick. | 0–2 / 3–11 / — | 4, 6, 9, 11 |
| `slash.png` | Gankai Otoshi | 0–3 raising the sword overhead; 4–7 rock-splitting downward cleave; 8–9 impact; 10–11 recovering. Airborne 1–5. | 0–3 / 4–9 / 10–11 | 7 |
| `drop.png` | Iwa Geri | 0–2 jumping; 3–7 diving kick; 8–9 skidding drag; 10–11 recovering. Airborne 1–7. | 0–2 / 3–9 / 10–11 | 6 |
| `flying.png` | Ganpa Zan | 0–2 drawing; 3–5 running in; 6–8 cut; 9–11 dragging to a stop. Mark `shifts`. | 0–5 / 6–8 / 9–11 | 7 |
| `dragon.png` | Sekichū Kiri (rock pillar) | 0–1 stomping; 2–4 drawing; 5–7 raising the pillar; 8–9 overhead cut; 10–11 landing cleave. Pillar in `dragon-fx.png`. | 0–4 / 5–9 / 10–11 | 6, 9 |
| `hyper.png` | Iwakudaki | 0–2 bracing; 3–8 thrusting and charging forward (loop); 9–11 recovering. Mark `shifts`. | 0–2 / 3–8 / 9–11 | 5 |
| `spin.png` | Inseki Otoshi (meteor drop) | 0–2 jumping; 3–7 meteor dive; 8–9 cleaving impact; 10–11 dragging and recovering. Airborne 1–7. | 0–2 / 3–9 / 10–11 | 8 |
| `dodge.png` | Ganpeki (rock wall) | 0–2 bracing; 3–8 sliding behind the wall; 9–11 recovering. Wall in `dodge-fx.png`. | 0–2 / 3–8 / 9–11 | — |
| `shot.png` | Tsubute | Stage 3 timing, throwing stones instead of drawing a bow. | As Stage 3 | 6 |
| `power.png` | Ganshi | Stage 3 timing, with the launcher and recoil poses it uses today. | As Stage 3 | 6 |

## Prompts to start each group

Start each session with this prompt, changing only the group ID (1a, 1b, … 6i). These instructions are also saved in the repository as `art-briefs/reina.md`, so the AI can read them there.

```
Read AGENTS.md, ART-PIPELINE.md and art-briefs/reina.md in the troubleintorraine
repo. Do group 1a only. Draw every sheet the group lists into
dist/assets/reina/<form>/, update that form's manifest.json, run
python3 tools/check-sprite-sheet.py on it and fix every FAIL, run the tests, then
commit with the group's commit message and stop. Report what you drew and the
checker result.
```

### Order and progress

| Stage | Groups | Drawings | Done |
| --- | --- | --- | --- |
| 1 Idle, walk, run, rest | 1a–1f | 360 |  |
| 2 Jumps | 2 | 60 |  |
| 3 Normal's last attacks | 3 | 60 |  |
| 4 Reactions | 4a–4f | 288 |  |
| 5 Fire and Ice attacks | 5a–5d | 222 |  |
| 6 Storm, Magnetic and Earth attacks | 6a–6i | 444 |  |
| **Total** | **27** | **1,434** |  |

- **After group 1a,** check the Normal sheets before going on: Normal is the model for every other form, so problems are cheapest to fix there.
- **After each stage,** the new sheets can be wired into the game and checked in play before the next stage starts. That's a separate code step, not part of the art groups.
- **Skipping ahead:** groups within a stage don't depend on each other, but Stage 1's Normal group (1a) and Stage 4's Normal group (4a) should come before the other forms in their stage.
