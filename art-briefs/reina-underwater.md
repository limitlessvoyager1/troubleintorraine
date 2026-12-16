# Reina's underwater form – design and AI instructions

## Overview

When Reina dives into deep water she shifts into her **underwater form**. A thin, shimmering skin of air wraps her whole body and everything she holds, the way it does in the concept art (`art-briefs/reina-forms/underwater.png`). It isn't a hard bubble: it clings to her like a second skin and flows along her sword, her ponytail and her legs, so nothing ever cuts through it. When she swings, the skin stretches with the blade and ripples back. When she fires an arrow, the arrow leaves wrapped in its own little skin of air, which bursts into bubbles when it hits.

- **Entering and leaving.** She shifts as soon as her head goes under, with a short splash and the skin spreading over her from head to toe. When she surfaces or climbs onto land, the skin bursts into a spray of bubbles and she's back in the form she was in.
- **Her look.** The underwater outfit from the concept art: a dark, sleeveless bodysuit with cherry-blossom patterns, swim fins on her boots, the wrist launcher on her left forearm and the sword in her right hand. Her ponytail floats freely.
- **What's cancelled.** Elemental gems don't work underwater. An active gem's timer pauses while she's under and resumes when she surfaces, so diving never wastes a gem. She can't activate or fuse gems underwater, and her normal land moves are unavailable.
- **What she can do.** Only the moves in the next section: her combo, the water palm, arrow shots, dodges, Hurricane Spin and Aqua Twister.
- **How it feels.** She swims freely in all directions, but more slowly than the creatures that live there. Underwater sections are dangerous, and they're also where the best treasure is.

## Moves

The water slows everything she does, so each move has more windup and recovery than on land. Timings are in frames at 60 per second; damage is compared with her Normal form on land.

**Swimming controls:**

- **D-pad:** she swims slowly in the direction held, in any of eight directions, and drifts gently to a stop when it's released.
- **Tap jump:** a swim stroke, a strong kick of her fins that pushes her a short distance in the direction held (forward if none). Tapping repeatedly is the fastest way to travel.
- **Hold jump:** a surge. She draws her body in, then releases into a long, fast glide that carries her much farther than a stroke, about half the screen. It takes a moment to build up (about 20 frames) and she can't attack until the glide slows, so it's for crossing open water, not for escaping an attack. Near the surface, holding up and tapping jump climbs her out of the water.

| Input | Move | Timing | Damage | What it does |
| --- | --- | --- | --- | --- |
| Attack (tap up to 3 times) | **Combo** | Each slash about 50% slower than on land | 80% of the land combo | Three sword slashes. The last one pushes her forward a short way. |
| Hold attack, release | **Water palm** | Charge 30, strike 6, recover 20 | Low | Her open palm drives a burst of water into the enemy. It knocks enemies back about a third of the screen and briefly stuns them, giving her room. It's her main way out of being surrounded. |
| Shoot | **Arrow** | Aim 6, fire, recover 12 | Low | A mini arrow from the wrist launcher, wrapped in its own skin of air. It travels about half as far as on land and slows as it goes. |
| Hold shoot, release | **Powered arrow** | Charge 40, fire, recover 18 | Medium | A larger arrow that pierces one enemy and goes on to the next, leaving a trail of bubbles. |
| Dodge + direction | **Dart** | 14 frames, invulnerable for frames 2–10 | — | A quick kick of her fins in any of eight directions. |
| Dodge alone | **Sway** | 10 frames, invulnerable for frames 2–7 only | — | She twists in place and lets the attack pass by. The narrow window is the risk; the reward is that she recovers instantly and can strike straight back with the combo or the palm. |
| Special | **Hurricane Spin** | Windup 24, spin 60, slowdown 30 | High, many hits | She spins with the sword, pulling in enemies from every side and cutting them again and again. It hits everything near her, but she's open during the windup and the slowdown. |
| Forward + special | **Aqua Twister** | Windup 18, twister 40, recover 22 | Medium, several hits | She thrusts the sword forward and sends a horizontal whirl of water half the screen ahead. It hits every enemy in that line, holds them in place while it lasts, and breaks open cracked walls hiding secret passages. |

Both specials use special energy the same way her land specials do. Hurricane Spin is the stronger move for a crowd around her; Aqua Twister is for a line of enemies, for distance, and for opening secret passages.

## Balance

Underwater, the enemies are at home and Reina isn't. She should feel slightly outmatched, but never helpless.

**Her disadvantages:**

- She swims at about 60% of her land walking speed and turns slowly. Enemies swim up to twice as fast as she does.
- Every move has more windup and recovery than on land, and she drifts a little after each attack.
- No elemental powers, so no freezing, burning or shocking her way out of trouble.
- Arrows travel only half as far and slow down in the water.

**What levels the field:**

- **The water palm** clears space when enemies crowd her.
- **The sway** rewards good timing with an instant counterattack.
- **Hurricane Spin** turns the enemies' habit of swarming her against them.
- **Aqua Twister** holds a whole line of fast enemies in place, so she can catch up.

**Enemy guidance:**

- Water enemies circle her, dart in to bite or strike, and dart back out before she can recover. They attack from above and below, not just from the sides.
- Mix fast, fragile swarmers with a few slower, tougher enemies, so she has to choose between Hurricane Spin and Aqua Twister.
- Telegraph attacks clearly (a flash, a flick of the tail, a pause before charging), because her slower reactions leave less room for error.
- Ideas: piranha-like swarms, eels that strike from crevices, crabs and armoured fish that block arrows, jellyfish that drift slowly but sting on touch, and sea serpents as mini-bosses.

## Danger and reward

Much of what's been lost over the years has drifted down to the seabed, so underwater sections hold the best treasure in each level. The deeper and harder the area, the better the reward.

- **Treasure chests** in wrecks and ruins, some guarded, some locked behind secret passages that only Aqua Twister can open.
- **Lost relics** that tell more of Torraine's story, such as old shrine offerings or a knight's sunken armour.
- **Gem shards** and other rare upgrade materials, found only underwater.
- **Hidden grottos** behind cracked walls, with treasure and sometimes a way into a secret part of the level above.

To keep it dangerous:

- Underwater enemies hit a little harder than land enemies at the same stage of the game.
- The best treasure sits in the most exposed places, such as open sand with enemies circling overhead, or a narrow wreck with eels in the walls.
- Currents push her off course in some areas, and dark water hides what's waiting until she's close.

## Art instructions for the art AI

Read `AGENTS.md`, `ART-PIPELINE.md` and `art-briefs/reina.md` first; everything there applies here too (cells, scale, 12 drawings per move, the sword in her right hand, the wrist launcher on her left forearm, never a bow). Use `art-briefs/reina-forms/underwater.png` for her underwater look. Do one group per session, check it, commit it and stop.

**Where the files go:** `dist/assets/reina/underwater/`, with a `manifest.json` like the other forms. Cell 448×448, idle height 216, same scale as on land.

**What's different underwater:**

- **No floor.** She floats, so instead of a baseline every drawing is centred on her waist at the middle of the cell (224, 224). Set `"pivot": "center"` and `"grounded": false` in the manifest; the checker then checks the centre instead of the feet.
- **The air skin.** Draw it on every drawing: a thin, clear, slightly iridescent film around her body, hair, sword and fins, a few pixels outside her outline. It stretches along the blade when she swings, ripples where it bends, and sheds a few small bubbles on fast moves. Keep it subtle so it never hides her silhouette.
- **Hair and fins.** Her ponytail floats and trails behind her movement, slowly, like it's in water. Her fins flex on every kick.
- **Draw her facing right.** The game mirrors her for the left and rotates the dart for other directions.

**Sheets:**

| Group | Sheet | Drawings | What to draw |
| --- | --- | --- | --- |
| U1 | `tread.png` | 12 | Her idle: floating upright in the water with the sword held in her right hand, bobbing gently with slow fin kicks, her free left arm sculling to keep her steady and her ponytail drifting. Every other move starts from and returns to this pose. |
| U1 | `swim.png` | 12 | Swimming forward, horizontal like the concept art, one full kick cycle. |
| U1 | `enter.png` and `exit.png` | 12 each | The air skin spreading over her from head to toe as she dives in; and bursting into bubbles as she surfaces. |
| U1 | stroke.png and surge.png | 12 each | Stroke (tap jump): one strong fin kick, body stretching forward. Surge (hold jump): 0–5 drawing her body in, a loop she holds while charging; 6–7 the release with a burst of bubbles from her fins; 8–11 the long glide, arms forward and hair streaming. |
| U2 | `combo.png` | 36 | Three slashes, 12 drawings each, with the skin stretching along the blade. |
| U2 | `palm.png` | 12 | 0–5 drawing back and gathering water in her open left palm, 6–7 the thrust with a burst of water, 8–11 recovering. |
| U3 | `shot.png` and `power.png` | 12 each | Raising her left forearm and firing the launcher; the arrow leaves in its own air skin. For the powered shot, 3–5 is a loop with water swirling at her wrist. |
| U3 | `dart.png` | 12 | A fast kick forward, body stretched out. |
| U3 | `sway.png` | 6 | Twisting her body aside, then back. |
| U4 | `spin.png` | 36 | 0–7 windup (pulling the sword back, coiling), 8–23 the spin as a loop seen from the side with water swirling around her, 24–35 slowing down and settling back into treading. |
| U4 | `twister.png` | 24 | 0–7 drawing back, 8–11 the thrust, 12–23 holding the thrust and recovering. Draw the whirl of water itself in `twister-fx.png` (12 drawings, a horizontal spiral half the screen wide, in its own 896×448 cells). |
| U5 | `hurt.png` | 6 | Struck and knocked back, grimacing, bubbles bursting from the skin. |
| U5 | `knockback.png` | 12 | Tumbling backward through the water and recovering, still wincing. |

That's 5 groups: 240 drawings of Reina plus 12 of the twister effect. Commit each group as `Reina underwater art U1: …` and so on.

## Game instructions for the coding AI

Read `AGENTS.md` first. Work on a branch, edit `dist/index.html` only with targeted replacements, and run `node --test tests/*.test.cjs` before every commit. Build the game side first; it should work with placeholder art (her current sprites, rotated and tinted blue) until the underwater sheets exist, then switch to them automatically.

1. **Water zones.** Let a level mark areas as deep water (`water:{x0,x1,surface,floor}`). When Reina's head goes below the surface she enters the underwater form; when it comes back above, she leaves it. Levels with no water zones are unaffected.
2. **Swimming.** The d-pad moves her in eight directions with momentum: speed about 60% of her land walk, slow acceleration and a gentle drift when no direction is held. No gravity. Tapping jump is a stroke, an impulse in the held direction (forward if none); holding jump charges a surge for about 20 frames and releases into a long glide of about half the screen, during which she can't attack until it slows. Put the stroke and surge strengths in the UNDERWATER constants. Holding up and tapping jump at the surface climbs her out.
3. **Gems.** On entering, pause the active gem's timer and switch to the underwater moveset; on leaving, resume it. Block gem activation and fusions underwater.
4. **Moves.** Add the eight moves from the Moves section, with the timings there as constants in one `UNDERWATER` object so they're easy to tune. The Water palm knocks enemies back and stuns them briefly; the sway has the narrow invulnerability window; Hurricane Spin pulls enemies within range toward her before hitting; Aqua Twister holds enemies in its path and breaks walls marked `cracked`.
5. **Arrows.** Underwater arrows travel half as far and slow down; the powered arrow pierces one enemy.
6. **Enemy speed.** Give water enemies a `swim` speed up to twice hers, and let them approach from above and below.
7. **Art hook.** When `dist/assets/reina/underwater/manifest.json` exists, load it like the Stage 1 atlases and use its sheets, centred on the cell middle (the `pivot: center` setting) instead of a baseline. Update `tools/check-sprite-sheet.py` to accept `pivot: center` and check the centre instead of the feet.
8. **Tests.** Add tests for entering and leaving the water, the gem timer pausing and resuming, blocked gems underwater, each move's timing and invulnerability, the palm's knockback, the twister breaking cracked walls, and arrows' shorter range.
9. **Check in the game.** Build a small test pool in an existing level (behind a `?level=` test entry) with a few enemies and a cracked wall, and play it to check the feel. Don't judge it from a separate preview.

## Decisions and open questions

Decisions made here (change any of them):

- The air skin is unlimited, so there's no air meter. The danger comes from the enemies, not from running out of air.
- An active gem's timer pauses underwater instead of running down.
- Damage and timing numbers are starting points to tune in play.

Still open:

- Can she take hits from below when she's resting on the seabed, or can she stand on the bottom?
- Does the skin come from a story source (a gift from a water spirit, for example), or is it simply part of her power?
- Should some deep areas still need an air meter, for example very deep trenches, as a later challenge?
