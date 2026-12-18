# Altairis – redraw the tornado hold art

## What’s wrong

All 30 of Reina’s tornado hold sheets have the old tornado drawn into them: a cone of stacked light-blue rings around her, with grey dots. The game now draws a realistic tornado around her in code, so the baked-in rings clash with it and must be removed.

| Move | Sheet files (one per form) | Used when |
| --- | --- | --- |
| Lift | `tornado-lift-{form}.png` | The grab tornado catches her, first 20 frames |
| Spin | `tornado-spin-{form}.png` | She’s held and spun, until she breaks free or is slammed |
| Slam side | `tornado-slam-side-{form}.png` | She’s thrown into the side of the screen |
| Slam ground | `tornado-slam-ground-{form}.png` | She’s slammed into the ground |
| Break | `tornado-break-{form}.png` | She mashes free |

`{form}` is normal, fire, ice, storm, magnetic and earth. The files are in `dist/assets/altairis/`.

The rings are the only reason these drawings need redoing. Reina’s poses can stay, apart from the motion fixes in the next section.

## How to redraw them

Redraw each sheet with Reina alone on a transparent background: no rings, no dots, no tornado of any kind. Keep the sheet layout and scale exactly as now.

**Keep the same:**

- 12 drawings per sheet, 6 columns by 2 rows, each cell 672 × 480 px.
- The same scale as her other Altairis drawings, her centre at x = 336 (the manifest’s `reinaX`), and the same baseline.
- Her outfit, colours and sword for each form, as in `art-briefs/reina-forms/`. The sword stays in her right hand (in Magnetic form it floats under her control).

**Remove completely:**

- The light-blue stacked rings and the grey dots around them.
- Any glow, haze or shadow left behind where the rings were. Check by placing a frame over a dark and a light background; nothing but Reina should show.

**Improve the motion while redrawing.** The current drawings barely move her. The code now draws the tornado, so the drawings only need to show what happens to her body:

| Move | What Reina should do across the 12 drawings |
| --- | --- |
| Lift | Wind catches her: knees buckle, hair and clothes whip upward, then her feet leave the ground and her arms flail. |
| Spin | Turned around by the wind: a full turn across the 12 drawings (front, side, back, side), tumbling partly sideways, hair streaming in the direction of the spin, struggling. |
| Slam side | Flung sideways, back hitting an invisible wall, a wince of pain, then sliding down. |
| Slam ground | Driven down, landing hard on her back, a bounce, a grimace. |
| Break | Slashing outward with her sword, wind scattering off her, landing on her feet in a ready pose. |

Use her pain expressions from Stage 4 of `art-briefs/reina.md` for the slams.

## Checks before committing

1. Redraw one form first (normal), check it in the game, then do the other five.
2. Run `python3 tools/check-sprite-sheet.py dist/assets/altairis/manifest.json`. It must pass, including the motion check.
3. Add a test to `tests/altairis.test.cjs` that fails if any of the 30 sheets still has the ring colour: count pixels close to the ring blue (about RGB 150, 200, 240) outside Reina’s body area, and expect almost none.
4. Play it at `dist/index.html?level=altairis&checkpoint=3`. Let a grab tornado catch Reina in each form and check:
   - only the game’s own tornado shows around her, with no rings;
   - she lifts, spins, and is slammed or breaks free with clear motion;
   - her drawings don’t jump in position between lift, spin and the ending.
5. Check the ending: the game’s tornado now fades out over the slam or break (already done in code), so the redrawn slam and break drawings should read clearly as the wind clears.
6. Run `node --test tests/*.test.cjs`, push a branch, and give GT a playtest link. Don’t merge into main until GT approves.
