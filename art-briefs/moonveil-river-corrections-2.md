# Moonveil River – fixes from the second gameplay video

## Overview

This covers the second Moonveil River gameplay video (67 seconds), recorded after the Group 1 and Group 2 corrections. Times below are positions in that video.

**Fixed since the last video:** the raft now sits in the water in Rapids Run and Glowcap Undercroft, the falls visibly freeze, the moonbow is silvery, the willow vines are natural, the spirits are solid and readable, the HUD has a special bar, and the Heron King boss is in.

**Still to fix**, in the sections below:

1. She switches to her old artwork when she’s hit, knocked down, jumps or attacks.
2. Her walk staggers because of how the walk sheet is drawn and timed.
3. On the raft her arm keeps pumping up and down.
4. A handful of other issues: blinking at section starts, the bridge railing, enemies overlapping her, damage numbers and HUD placement.

## Old artwork during some moves

Only her idle, walk, run and rest have been redrawn so far (Stage 1 of `art-briefs/reina.md`). Every other move still uses her original sprites, with bright blue hair, a lighter outfit and a different face, so she visibly changes into another character for a moment.

| Time | Section | Move that switches to old art |
| --- | --- | --- |
| 0:03 | Mirror Pools | Jump |
| 0:11 | Rapids Run | Getting hit by the spirit on the raft |
| 0:26 | Mirror Pools | Sword attack (the slash with the white arc) |
| 0:38–0:40 | Boss arena | Getting hit by the Heron King, and jumping |
| 0:53 | Bamboo Forest | Knocked down and getting up, in Storm form but drawn as her old Normal form |

**The real fix: redraw these moves next.** Move the groups in `art-briefs/reina.md` that hold her jump, fall and landing, her basic sword combo, and the Stage 4 reactions (`hurt-torso`, `hurt-leg`, `stagger`, `knockdown`, `getup`) to the front of the queue, for all six forms, before any other art.

**Until then, make the switch less jarring:**

1. **Each form uses its own sprite.** The Bamboo Forest knockdown shows the Normal form while she’s in Storm form. Make every move use the current form’s sheet; fall back to Normal only when that form has nothing at all.
2. **Match the old sprites to her new look.** Recolour the old sprites’ hair from bright blue to the dark navy of the Stage 1 art, and darken the outfit to match, so the difference is smaller until they’re redrawn. This is a temporary filter in the loader, not a change to the art files.
3. **Keep a list.** Add a script (or extend `tools/export-reina-reference.cjs`) that lists, for each form, which pose keys still use old art, and print it in the README, so everyone can see what’s left.

## Her walk staggers

The stagger is in the walk sheet itself (`dist/assets/reina/<form>/walk.png`). A walk is two steps, so the feet should reach out (the “contact” pose) twice per loop, evenly spaced. In the current sheet the contact poses come at drawings 0, 4, 7 and 10–11, and drawings 10, 11 and 0 are almost the same wide stance. So she plants her feet three drawings in a row at the end of every loop, and the steps in between are uneven. Her left arm also stays stretched forward the whole time instead of swinging.

**Redraw the walk (all six forms) as an even two-step cycle:**

| Drawings | Pose |
| --- | --- |
| 0 | Contact: near (right) leg forward, heel down; far leg behind, toes down. |
| 1–2 | Down: weight onto the front leg, knee bending, body at its lowest. |
| 3 | Passing: back leg swings forward past the standing leg, foot lifted; body rising. |
| 4–5 | Up and reach: body at its highest, the swinging leg reaching forward. |
| 6 | Contact: far (left) leg forward, heel down; near leg behind. The mirror of drawing 0. |
| 7–8 | Down, as 1–2 on the other leg. |
| 9 | Passing, as 3 on the other leg. |
| 10–11 | Up and reach, leading back into drawing 0. |

- Each foot clearly passes in front of the other once per loop; no two neighbouring drawings share the same stance.
- Shade the far leg a little darker so it’s always clear which leg is which.
- Her body rises and falls by no more than 4 pixels, lowest at the down poses and highest at the up poses.
- Her arms swing opposite her legs: the sword arm forward when the far leg is forward, the launcher arm when the near leg is. Keep the sword in her right hand and the launcher on her left forearm.
- Make an onion-skin sheet and play the loop at game speed before committing.

**Game timing:** the game advances one walk drawing every 8 pixels she travels (96 pixels per loop). Measure how far her front foot moves from drawing 0 to drawing 6 in the new art, at game scale, and set the distance per drawing to one sixth of that, so her feet don’t slide. Start the loop at drawing 0 when she sets off, don’t jump back to drawing 0 when she turns around mid-step, and when she stops, finish to the next contact pose before going to idle. Do the same check for `run`.

## Her arm pumps up and down on the raft

In Rapids Run (0:10–0:12 and 0:58–1:07) she stands on the raft with one arm stretched forward, and it keeps rising and falling like she’s waving, in every form.

**Likely cause:** the raft has no stance of its own, so she plays her ordinary standing animation, and after 3 seconds without input or a nearby enemy, the game starts her rest animation (`reinaRestPose` in `dist/index.html`). That loops on the raft for as long as she stands there. Check which pose key is drawn while she rides the raft to confirm.

**Fix:**

1. **No rest animation on the raft.** Treat riding the raft (and any moving platform) as busy, so the rest animation never starts there.
2. **A raft stance.** Add a `raft` sheet for each form, 12 drawings: knees bent, feet apart, arms out a little for balance, sword held low in her right hand, the launcher on her left forearm. A slow, small sway, with her arms only adjusting a few pixels, never waving.
3. **Lean with the raft.** Tilt the stance with the raft’s angle (`moonRaftDeck` already gives the tilt) and shift her weight to the low side, so she rides the waves instead of floating above them.
4. Until the `raft` sheets exist, use her first idle drawing, held, tilted with the raft.

Keep the stance across the raft sections: Rapids Run, Glowcap Undercroft and the landing at Moonlit Riverside.

## Other issues

| Time | Section | Problem | Fix |
| --- | --- | --- | --- |
| 0:00–0:01, 0:10 | Lantern Ferry Landing, Rapids Run | She blinks almost invisible every few frames at the start of a section. | If this is the protection after a section starts, show it as a soft glow or a light flicker that keeps her at least 60% visible; if it isn’t meant to happen, remove it. |
| 0:15–0:17 | Moonlit Bridge | She still walks along the top of the near railing. | Put her feet on the bridge deck and draw the near railing in front of her legs. |
| 0:37–0:46 | Boss arena | The Heron King stands inside her, the two bodies overlapping. The willow moth spirit and the raft spirit do the same. | Keep a minimum gap between her body and every enemy’s body (push them apart when they overlap), and give the Heron King attacks that reach her from that distance (beak strikes, wing gusts, the moonbeam). |
| Throughout | All sections | Damage numbers mix styles (“21”, “-12”, “10”) and sit on top of her head. | Use one style: damage she deals in white or gold over the enemy, damage she takes in red with a minus over her, rising and fading in about half a second. |
| 0:50 | Bamboo Forest | “IMMUNE” replaces the hint text at the bottom of the screen. | Show it as a short label over the enemy, and leave the hint bar for hints. |
| 0:24–0:27 | Mirror Pools | A teal water swirl stays at her left hand while she stands still. | If it’s a charge effect, show it only while she’s charging; otherwise remove it. |
| Throughout | Several sections | The section title panel moves between the centre and the right of the screen. | Keep it in one place in every section; put the boss’s health bar in its own fixed spot. |
| — | The Silent Depths | Not in this video. | Include it in the next recording to check the earlier underwater fixes. |

## Order of work and the prompt for the AI

One group per session:

1. **Game fixes (no new art):** no rest animation on the raft and the held, tilted stance in the meantime; each form using its own sprites; the temporary hair and outfit recolour of the old sprites; the walk and run timing; the blinking; the bridge railing; enemies kept apart from her; damage numbers, “IMMUNE” and the title panel; the stuck swirl.
2. **Walk and run redraw**, all six forms, as the even two-step cycle above.
3. **The `raft` stance**, all six forms.
4. **The old-art moves:** jump, fall and landing; her basic sword combo; and the Stage 4 reactions, from `art-briefs/reina.md`, all six forms.

Prompt for the AI (change the group number each session):

```
Read AGENTS.md, ART-PIPELINE.md, art-briefs/reina.md and art-briefs/moonveil-river-corrections-2.md. Do group <1-4> only. Edit dist/index.html and other
large files with targeted replacements only, follow the art pipeline for any drawing, add
tests for game behaviour, and run node --test tests/*.test.cjs. Then record Moonveil River
from the game itself, including the walk, the raft sections, a hit and a knockdown in
every form, and The Silent Depths, and compare it with this video before committing and
pushing.
```
