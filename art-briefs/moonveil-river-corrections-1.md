# Moonveil River – corrections from the gameplay video

> Groups 1 and 2 of this list were worked on in commits 48a8b9e and ba0d5bf; the second video's list (`moonveil-river-corrections-2.md`) reviews what's left.

## Overview

This covers the “Moonveil River Fixed Gameplay” video (58 seconds), which plays through all 13 sections: Lantern Ferry Landing, Silver Reed Shallows, Mirror Pools, Weeping Willow Bend, Bamboo Forest, Moonbow Falls, Drowned Shrine, The Silent Depths (underwater), Rapids Run, Glowcap Undercroft, Moonlit Riverside, Moonlit Bridge and the boss arena.

**Already working well:**

- Every section has its own look and lighting, so the level doesn’t feel repetitive.
- The section titles and the hints at the bottom of the screen are clear.
- The elemental puzzles are in place: Fire burns the reeds, Ice makes steps at the falls, Magnetic raises the bell, and the tide meter works in the shrine.
- Willow swinging works in every form.
- Reina stays on the ground line in most sections.

The corrections below are grouped by area, with the section and time in the video for each, and a priority order at the end.

## Reina

| Problem | Where | Fix |
| --- | --- | --- |
| She’s about 30% bigger than everywhere else | Lantern Ferry Landing (0:00–0:02) | Use the same sprite scale in every section. She measures about 155–170 pixels tall in a 630-pixel frame in the other sections and about 210 on the dock. If the dock is meant to feel closer, scale the background, never her. |
| She goes partly off the left edge of the screen | Weeping Willow Bend (about 0:33 and 0:44) | Keep her whole body on screen: clamp her position to the screen edges, or let the camera follow her left as well as right. |
| Her feet float a little above the stepping stone | Mirror Pools (0:05) | Put her feet on the stone’s top surface. Check every stepping stone and foothold has its ground line at its drawn top. |
| She’s drawn in front of the bridge railing | Moonlit Bridge (0:26) | She walks on the deck behind the near railing, so draw the near railing in front of her legs (or move her down onto the deck line). |
| She stands still and upright on the moving raft | Rapids Run, Glowcap Undercroft (0:19–0:22) | Give her a balanced stance on the raft (knees bent, arms out a little) and let her sway with the raft’s bob and tilt. |
| She’s tiny and almost black | The Silent Depths (0:16–0:18) | Light her with the lantern and a soft ambient glow so her outline reads, and use the same 29-pixel-head underwater scale as Sunmirror Lake. |

## Enemies

| Problem | Where | Fix |
| --- | --- | --- |
| The spirits are faint, see-through smudges that are hard to see at all | Silver Reed Shallows (Fire Spirit), Bamboo Forest (Earth Spirit), boss arena (Hollow and Ice Spirits) | Draw each spirit as a solid, readable figure following `ART-PIPELINE.md` (12 drawings per move, a manifest, the same scale rules). Keep a soft glow around a clear silhouette, at least 70% opaque, so they read against busy backgrounds. |
| “A spirit leaps aboard” shows nothing | Rapids Run, Glowcap Undercroft (0:20–0:22) | Show the spirit actually landing on the raft (a jump with a splash), then fighting on it. |
| Floating name labels (“Fire Spirit”, “Earth Spirit”) look like debug text | Several sections | Remove the labels from ordinary enemies; keep a name and health bar only for mini-bosses and the boss. |
| No attacks or reactions are visible | All sections | Give each spirit clear attack warnings, hit reactions and a defeat animation, and record them in the next video. |
| The boss arena is a placeholder (“ready for its future boss”) | Boss arena (0:28) | Pick the boss (the Moon Koi, the River Mother or the Heron King) and replace the placeholder text and spirits. |
| The planned river enemies are missing | Whole level | Add the enemies from the Moonveil design, such as kappa in the shallows, moon moths, will-o’-wisps, corrupted herons, water striders and shadow foxes, each to the art pipeline and listed in `tools/enemy-roster.json`. |

## The level, section by section

| Section | Problem | Fix |
| --- | --- | --- |
| Silver Reed Shallows | “Reeds burned, path open” appears, but the reeds stay white and standing. | Burn them visibly: flames running along them, then blackened stubs and drifting smoke, with the cleared path obvious. |
| Mirror Pools | The moon in the sky is hidden behind the section title panel, and the water shows two moon reflections. | Move the sky moon clear of the HUD and keep one reflection, directly below it. |
| Weeping Willow Bend | The grab vines are flat, straight, pale-green bars, and two straight vertical sticks hang on the right like placeholders. | Draw real vines: textured, hanging in a gentle curve, swaying, and bending with her weight as she swings. Replace or remove the straight sticks. |
| Moonbow Falls | “Falls frozen, new steps” appears, but the water keeps flowing; the step slabs float in front of the falls; the moonbow is a bright full-colour daytime rainbow. | Freeze the falls where the steps form (ice spreading down, the flow stopping, icicles), attach the steps to the rock face, and make the moonbow faint and silvery-white with only a hint of colour. |
| Drowned Shrine | The “bronze bell raised” object reads as a stone bench sitting on two bells. | Show a single bronze bell rising out of the water on its chain, wrapped in Magnetic’s purple glow, and settling where she can stand on it. |
| The Silent Depths | The screen is completely black apart from the lantern cone, and the cone lights nothing. | Draw the underwater environment (rocks, weeds, sunken shrine pieces, fish) and let the cone reveal it, with a faint blue ambient light so the player always sees a little. |
| Rapids Run | The raft sits on top of the rocks above the waterline and doesn’t move. | Put the raft in the water, moving with the current: bobbing, tilting and spraying, with the rocks and falling trees coming toward it. |
| Glowcap Undercroft | The raft rests on the bank path instead of in the water. | Run it along a water channel through the cave. |
| Moonlit Bridge | A loose stone slab floats beside the stairs at the left end. | Remove it or anchor it to the stairs. |

## Effects, camera and HUD

| Problem | Where | Fix |
| --- | --- | --- |
| The fireflies are flat pink and teal ovals scattered over everything, in every section, including underground and in front of foreground objects | All sections | Draw them as small, soft glowing points (warm yellow-green), blinking and drifting, behind the foreground layer. Use them outdoors at night; give caves their own effects (spores, drips, glowing motes). |
| The underwater section has a different HUD: no REINA panel, “HP 100 · Special 100” as text, and no section number | The Silent Depths | Use the same HUD as the rest of the level (name, health bar, form, special meter) and number it 8 / 13, between Drowned Shrine and Rapids Run. |
| The section title panel covers the moon | Mirror Pools, boss arena | Keep important scenery (the moon, the path ahead) clear of the HUD panels, or make the title panel fade out a few seconds after a section starts. |
| The camera lets her leave the screen on the left | Weeping Willow Bend | Make the camera follow her both ways within a section, with a margin so she’s never closer than about 80 pixels to an edge. |

## Priority order and instructions for the AI

Do these in order, one group per session:

1. **Broken or unreadable:** the black Silent Depths, the different underwater HUD and numbering, Reina leaving the screen, and the faint spirits.
2. **Things that contradict the hint text:** reeds that don’t burn, falls that don’t freeze, the unclear bell, and the raft sitting on rocks or the bank.
3. **Reina’s placement:** one scale everywhere, feet on the stepping stones, the bridge railing in front of her, and her balance on the raft.
4. **Polish:** fireflies, the moon behind the HUD and the double reflection, the moonbow’s colour, the willow vines, and the stray bridge slab.
5. **Content still to come:** the planned river enemies, spirit attacks and reactions, and the boss.

Prompt for the AI:

```
Read AGENTS.md, ART-PIPELINE.md and art-briefs/moonveil-river-corrections-1.md. Work through
group <1-5> only. For each item, fix it in the game (edit dist/index.html and other large
files with targeted replacements only), add a test where the behaviour can be tested, and
run node --test tests/*.test.cjs. Then record Moonveil River from the game itself, showing
every section you changed, and compare it with the last video before committing and pushing.
```
