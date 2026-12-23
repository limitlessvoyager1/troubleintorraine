# Skyscale Steppe — level build instructions

Source: Claude Doc "Skyscale Steppe — level build instructions" (https://claude.ai/artifact/XZm3mckDggTw9Ar8RNebfx), 22 December 2026. Inspired by GT's reference photos of a high Andean plateau and a geothermal field (not stored in the repo).

## Overview

Skyscale Steppe is a high-altitude plateau between Duskrise Cliffs and the Volcano: the home of the dragon faction. It has six areas and a wide-open boss arena, and it runs from cool, windy grassland to hot, ashy ground at the foot of the volcano.

- **Order:** Duskrise Cliffs → Skyscale Steppe → Volcano. Finishing The Summit in Duskrise leads here; finishing The Roost leads to the Volcano.
- **The look:** a vast, high plateau. Tussock grass and low scrub under huge skies with streaming clouds; snow-dusted volcanic peaks on the horizon; then a geothermal field of pale, cracked ground, bubbling mud pits and columns of steam. Tans, ochres and sage greens against deep blue sky, warming to ash grey and ember orange near the end.
- **Time of day:** it carries on from Duskrise’s dusk. Areas 1–2 at sunset, 3–4 at night under stars and steam lit by vents, 5–6 before dawn, and The Roost at sunrise.
- **Dragons:** the dragon enemies are a faction, designed later. Until then the level uses placeholder spawn points (see Enemy placeholders).
- **The boss:** designed later. The Roost is built ready for it.

| # | Area | Feel | Main idea |
| --- | --- | --- | --- |
| 1 | Windswept Steppe | Open grassland, sunset | Wind gusts; first small drakes |
| 2 | Cloudshadow Flats | Wide flats under passing clouds | Dragon shadows warn of dives |
| 3 | Steaming Fields | Geothermal field at night | Geysers, steam, mud pits |
| 4 | Bone Hollow | Dragon graveyard | Ribs and spines as platforms; a mini-boss |
| 5 | Nesting Crags | Rock pillars topped with nests | Climbing; eggs and hatchlings |
| 6 | Ashrise Ridge | Ash slopes before dawn | Heat vents, grass turning to ash, the climb to the mesa |
| 7 | The Roost | Wide-open mesa top at sunrise | Boss arena (boss to come) |

## The areas

Each area is one screen wide (1,120 px) with a checkpoint at its entrance, travelling west to east unless noted.

### 1. Windswept Steppe

- **Look:** rolling grassland of tussock grass and low scrub, volcanoes on the horizon, clouds streaming overhead at sunset; cloud shadows slide across the ground.
- **Layout:** mostly flat ground with two low rises and a dry gully in the middle (a short drop and climb).
- **Systems:** wind gusts (introduced here, gentle) and dry grass that can catch fire.
- **Enemies:** a small pack of drakelings, then one steppe runner.
- **Purpose:** an easy, open first screen that sets the scale and teaches the wind.

### 2. Cloudshadow Flats

- **Look:** a wide, flat plain under a sky of big, fast clouds; scattered boulders and tussocks.
- **Layout:** flat, with three boulders to hide behind and one raised rock shelf.
- **Systems:** dragon shadows. A shadow crossing the ground marks where a flyer will dive; the boulders give cover.
- **Enemies:** two flying wyverns that dive along their shadows, plus drakelings on the ground.
- **Purpose:** teaches players to watch the ground for attacks from above.

### 3. Steaming Fields

- **Look:** a geothermal field at night: pale, cracked crust; bubbling grey mud pits; columns of steam lit from below by orange vents; distant mountains under stars.
- **Layout:** uneven ground of crust mounds and pits, with two higher ledges reached by riding a geyser.
- **Systems:** geysers on cycles (launchers and hazards), drifting steam that hides enemies and pickups, mud pits that slow Reina.
- **Enemies:** salamanders that hide in the mud pits; a wyvern overhead.
- **Purpose:** a timing area: read the geysers, use them, and stay out of the mud.

### 4. Bone Hollow

- **Look:** a sunken hollow holding the bones of ancient dragons: huge ribcages, a spine that arches across the screen, and a skull with a cave in its mouth; moonlight and drifting steam.
- **Layout:** the ribs and spine form a series of platforms at two heights; the skull’s mouth is a sheltered alcove with a pickup.
- **Systems:** some rib platforms are cracked and collapse after Reina stands on them (they return when she leaves the area).
- **Enemies:** a mini-boss here: the twin-headed drake, one head breathing fire and the other frost (to be designed with the faction).
- **Purpose:** the level’s midpoint fight and a vertical change of pace.

### 5. Nesting Crags

- **Look:** tall rock pillars topped with nests of woven branches and bones, eggs glowing faintly; pre-dawn sky.
- **Layout:** climbing between pillars on ledges, from the ground to the top, then across the tops to the exit.
- **Systems:** eggs. Breaking an egg sends hatchlings out and makes the nearest adult attack at once; leaving them alone keeps the adults wary but calmer. Wind is stronger up high.
- **Enemies:** nesting adults (a stonescale drake on a ledge, a wyvern circling) and hatchlings.
- **Purpose:** a climbing area with a choice: break eggs for pickups, or sneak past.

### 6. Ashrise Ridge

- **Look:** the grass gives way to grey ash and black rock; heat shimmer, cracked ground glowing orange, the volcano close and huge in the background as dawn breaks.
- **Layout:** a rising slope in three tiers, ending at the foot of the mesa’s path to The Roost.
- **Systems:** heat vents that flare on cycles, burning patches of the last dry grass, and falling ash that thickens toward the top.
- **Enemies:** a cloud serpent coiling in the smoke overhead, a stonescale drake and steppe runners.
- **Purpose:** the hardest regular area, and a bridge in look and heat to the Volcano.

## The Roost: the boss arena

The Roost is a wide, flat mesa top beneath the volcano at sunrise, built open on purpose so a large flying boss has room to circle, swoop and land.

- **Width:** two screens wide (2,240 px), with the camera following Reina and easing ahead so the boss stays in view. No other area in the level is wider.
- **Ground:** one continuous, flat floor across the whole width. No pits, no platforms, no walls in the middle.
- **Cover:** three low, breakable rock outcrops (knee to waist high) spaced along the floor, so the arena isn’t featureless. Each can be destroyed and rebuilds when the fight restarts.
- **Edges:** invisible walls at both ends while the fight is on; beyond them the mesa drops away to the plateau far below.
- **Sky:** open to the top of the screen, with sunrise behind the volcano. Nothing overhead should block a flyer.
- **Atmosphere:** wind streaming across the top, ash drifting from the volcano, and the plateau visible far below in the background.
- **Checkpoint:** entering The Roost is a checkpoint. A retry restores the outcrops and starts the fight fresh.
- **Until the boss exists:** The Roost is a calm, empty mesa with an exit at the east end leading to the Volcano, so the level can be played through.

## Level systems

Timings are frames at 60 per second.

### Wind gusts

- **The gust:** every 6 to 9 seconds a gust blows across the screen for 90 frames, from the west in areas 1–2 and from either side higher up. Grass flattens and dust streaks in its direction about 45 frames before it arrives.
- **Effect on Reina:** pushes her 1.5 px per frame with the wind; mid-air, a gust carries her farther. Earth form isn’t pushed.
- **Effect on enemies:** small drakes and hatchlings are pushed too; flyers drift with it.
- **Strength by area:** gentle in area 1, normal in 2 and 6, strongest on the pillar tops in area 5.

### Storm form: Gale Turn

In Storm form, Reina can catch a gust, strengthen it and turn it on her enemies.

- **How:** while a gust is blowing, press Storm form’s R2. She spins, gathers the gust into a roaring funnel of wind and lightning, and hurls it the way she faces, even against the wind.
- **The blast:** a wall of wind 140 px tall that travels 520 px. It does 12% of each enemy’s health, pushes ground enemies back 220 px, and knocks flyers out of the air; a downed flyer stays on the ground for 120 frames, open to attack.
- **Bonus:** it blows out grass fires and clears steam in its path.
- **Limits:** only during a gust, once per gust, and it uses Storm form’s normal R2 energy.
- **The cue:** when a gust starts while Reina is in Storm form, a swirling wind icon pulses beside her to show Gale Turn is ready.
- **Reuse:** build on the existing Duskrise ridge gust code where it fits.

### Cloud and dragon shadows

- **Clouds:** large cloud shadows slide across the ground in areas 1–2; they’re only for looks.
- **Dragon shadows:** a sharp-edged dark shadow, unlike the soft cloud shadows, crosses the ground 60 frames before a flyer dives along that line. Stepping out of the shadow’s path avoids the dive.

### Grass fires

- **Starting:** dragon fire, fire attacks (including Reina’s Fire form) and burning embers set dry grass alight.
- **Spreading:** fire spreads 40 px every 30 frames through connected grass, with the wind; it burns out after 300 frames, leaving ash that won’t burn again until the area reloads.
- **Damage:** 2% every 30 frames while Reina stands in flames. Fire form takes none.
- **Putting it out:** Ice-form attacks and Gale Turn put out the flames they touch.

### Geysers (Steaming Fields)

- **Cycle:** each geyser rumbles and bubbles for 60 frames, erupts for 45, then rests for 4 to 6 seconds; each has its own timing so they don’t all go at once.
- **Riding one:** standing on a geyser as it erupts launches Reina up to the ledge above it, without damage.
- **Scalding:** being beside the column (not on top) does 6% and knocks her back.
- **Enemies:** an eruption under an enemy launches and damages it too.

### Steam

- **Drifting clouds** of steam rise from vents and drift with the wind, partly hiding enemies and pickups behind them.
- **Never fully hidden:** enemy attack warnings always show through the steam.

### Mud pits

- **Slowing:** knee-deep mud slows Reina to 55% speed and lowers her jump, like the marsh’s knee-deep water.
- **Bubbles:** pits bubble before a salamander surfaces from one.
- **Frozen mud:** Ice form freezes a pit solid for 300 frames, so she can cross at full speed.

### Bone platforms (Bone Hollow)

- **Solid bones:** ribs and the spine are solid platforms.
- **Cracked bones:** marked with dark cracks. After 45 frames under Reina they crumble; they come back when she re-enters the area.

### Eggs (Nesting Crags)

- **Breaking one:** any attack breaks an egg. Two hatchlings climb out, and the nearest adult attacks at once.
- **Rewards:** some eggs hold a pickup, so breaking them is a risk worth taking.
- **Leaving them:** adults stay on their ledges and only attack when Reina comes close.

### Heat vents and falling ash (Ashrise Ridge)

- **Vents:** glowing cracks flare for 40 frames after a 30-frame warning glow, doing 8% to anything standing on them. Fire form takes half.
- **Falling ash:** thickens toward the top of the ridge; it’s only for looks and never hides attack warnings.

### Time of day

- **Areas 1–2:** sunset, long shadows.
- **Areas 3–4:** night, starlight and vent glow.
- **Areas 5–6:** before dawn, cold blue light turning pink.
- **The Roost:** sunrise behind the volcano.

## Enemy placeholders

The dragons will be designed later as a faction. For now, build each area with named spawn points, so the real enemies can drop in without moving anything. The names below are working names.

| Working name | Role | Element | Areas |
| --- | --- | --- | --- |
| Drakeling | Small hatchling that swarms, nips and glides short hops | Fire | 1, 2, 5 |
| Steppe runner | Wingless, raptor-like drake that charges and tail-whips | None | 1, 6 |
| Ember wyvern | Flyer that strafes fire along the ground and dives along its shadow | Fire | 2, 3, 5 |
| Fumarole salamander | Hides in mud pits and bursts out to spit scalding mud | Fire | 3 |
| Stonescale drake | Heavy armoured charger | Earth | 5, 6 |
| Cloud serpent | Long, wingless sky dragon that coils in clouds and calls lightning | Storm | 6 |
| Twin-headed drake (mini-boss) | One head breathes fire, the other frost | Fire and ice | 4 |
| The boss | Designed later | — | The Roost |

- **Spawn points:** add a `spawns` list to each area entry with the working name and position, for example `{kind:'ember-wyvern',x:780,y:260}`.
- **Until the faction exists:** leave spawn points empty (or use existing stand-ins only for testing), so the level can be walked through from start to finish.
- **Roster:** add each working name to `tools/enemy-roster.json` with `"where": "Skyscale Steppe"` and a note that it belongs to the dragon faction, to be designed.

## Art needed

| Art | Notes |
| --- | --- |
| Six area plates | One per area, matching the other levels’ plate size, in the look and time of day above |
| The Roost plate | Two screens wide; sunrise behind the volcano; the plateau far below |
| Parallax layers | Distant volcano range, cloud layer, and the plateau far below, to sell the height |
| Grass and fire | Tussock grass in 3 sizes that sways and flattens in gusts; burning (12 drawings) and burnt-to-ash versions |
| Geyser | Rumble (12), eruption column (12), rest |
| Steam and mud | Drifting steam clouds; a bubbling mud pit (12); a frozen mud pit |
| Bones | Rib, spine and skull pieces; cracked ribs crumbling (12) |
| Nests and eggs | Nest on a pillar; egg glowing (12) and breaking (12) |
| Heat vent | Warning glow and flare (12 each) |
| Gale Turn | Storm-form funnel gathering (12) and the travelling wind-and-lightning wall (12); Reina’s spin pose for Storm form (12) |
| Outcrops | The Roost’s three rock outcrops: whole and breaking (12) |

Animated art needs 12 or more drawings, following `ART-PIPELINE.md`.

## Steps for the AI

Build in this order, one step per session. Run `node --test tests/*.test.cjs` before every commit, and check each step in the game at `dist/index.html?level=skyscale&checkpoint=<n>`.

1. **Plates and the level shell:** a `dist/skyscale-steppe.js` level module with the six areas and The Roost, following the pattern of `dist/duskrise-cliffs.js`. Link The Summit’s exit to Skyscale Steppe and The Roost’s exit to the Volcano; add `skyscale` to the developer level list between Duskrise Cliffs and Volcano.
2. **Wind and Gale Turn:** gusts by area, their effect on Reina and enemies, and Storm form’s Gale Turn.
3. **Steppe systems:** cloud and dragon shadows, grass fires.
4. **Steaming Fields:** geysers, steam and mud pits.
5. **Bone Hollow and Nesting Crags:** bone platforms, nests and eggs, pillar climbing.
6. **Ashrise Ridge and The Roost:** heat vents, falling ash, the two-screen arena with its outcrops and walls.
7. **Spawn points and roster entries** for the placeholder enemies.

## Tests

Add `tests/skyscale-steppe.test.cjs` covering:

- [ ] The Summit leads to Skyscale Steppe, its seven areas are in order with a checkpoint each, and The Roost leads to the Volcano.
- [ ] The Roost is two screens wide with a flat floor, walls only at the ends, and three outcrops that rebuild on a retry.
- [ ] Gusts push Reina but not Earth form.
- [ ] Gale Turn works only in Storm form during a gust, once per gust: 12% damage, a 220 px push, and flyers grounded for 120 frames.
- [ ] Grass fire spreads with the wind, burns out after 300 frames, hurts everyone but Fire form, and is put out by Ice form and Gale Turn.
- [ ] Geysers launch Reina from on top without damage and scald her beside the column.
- [ ] Mud pits slow Reina to 55%; Ice form freezes one for 300 frames.
- [ ] Cracked bones crumble after 45 frames and return when she re-enters the area.
- [ ] Breaking an egg releases two hatchlings and sets off the nearest adult.
- [ ] Heat vents warn for 30 frames before flaring, and Fire form takes half.

## Still to design

- The dragon faction and its enemies (replacing the placeholders).
- The boss of The Roost.
