# Reina's underwater form – design and AI instructions

## Overview

When Reina dives into deep water she shifts into her **underwater form**: the look in the concept art (`art-briefs/reina-forms/underwater-approved.webp`), a dark, sleeveless bodysuit with cherry-blossom patterns, swim fins on her boots, the wrist launcher on her left forearm, and a scabbard on her left hip that holds the sword while she swims.

A thin, shimmering skin of air wraps her whole body and everything she holds. It isn't a hard bubble: it clings to her like a second skin and flows along her sword, her ponytail and her legs, so nothing ever cuts through it. When she swings, the skin stretches along the blade and ripples back. Each arrow leaves wrapped in its own little skin of air.

- **Entering and leaving.** She shifts as soon as her head goes under, with a splash and the skin spreading over her from head to toe. When she surfaces or climbs onto land, the skin bursts into a spray of bubbles and she's back in the form she was in.
- **What's cancelled.** Elemental gems don't work underwater. An active gem's timer pauses while she's under and resumes when she surfaces, so diving never wastes a gem. She can't activate or fuse gems underwater, and her land moves are unavailable.
- **What she can do.** Only the moves in the next section.
- **How it should look.** Every move has its own water effects (wakes, swirls, bursts of bubbles, splashes and light), so even with a smaller moveset she looks powerful.
- **How it should feel.** The water pushes back. She's slower than the creatures that live there, and her sword visibly fights the water, so the player has to plan each attack. Underwater sections are dangerous, and they're also where the best treasure is.

## Moves

### Swimming

- **D-pad:** she swims at about her land walking speed (2.0 px per frame) in any of eight directions, bends through climbs or dives, brakes through reversals, and drifts gently to a stop when input is released.
- **Tap jump:** a swim stroke, a strong kick of her fins that adds 7.0 px per frame of impulse across the pull and kick in the direction held (forward if none). Tapping repeatedly is the fastest way to travel.
- **Hold jump:** a surge. She draws her body in, then releases into a long, fast glide of about half the screen. It takes about 20 frames to build up and she can't attack until the glide slows, so it's for crossing open water, not for escaping an attack.
- **At the surface:** holding up and tapping jump climbs her out of the water.
- **Idle:** with nothing pressed she floats upright, unarmed, with the sword in its scabbard and both arms sculling gently. Idle and ready loop over 96 frames (1.6 seconds). Right after a sword move she floats in a ready pose with the sword in hand instead; after about 3 seconds without attacking, she puts it away and returns to her normal idle.

### Sword sheathed while swimming

She swims with both arms, so the sword goes into the scabbard on her left hip whenever she's swimming, and comes out only to attack.

- **Sheathed** while she swims with the d-pad, strokes, surges, dives in and surfaces. Both arms are free: they pull through the water on each kick and reach forward in the surge.
- **Drawing to attack.** When a sword move is pressed with the sword sheathed, she draws it as part of the move's windup (a quick 6-frame draw with a flash of light along the blade), then the attack plays. That makes the first swing a little slower, which fits the water's resistance: the player is better off drawing before an enemy closes in.
- **Sheathing.** After a sword move she keeps the sword out. She slides it back into the scabbard in 6 frames as soon as she starts swimming again (d-pad held, a stroke or a surge), or after about 3 seconds of idle.
- **Moves that don't need the sword.** The water palm uses her left hand and arrows use the launcher, so neither draws the sword. With the sword sheathed, both work at once.
- **Dodges and getting hurt.** These play in whichever state she's in, so each has a sheathed version.
- **Idle.** Her normal idle is unarmed: floating upright, the sword in its scabbard, both arms free. Right after a sword move she holds a ready idle with the sword out; if she doesn't attack again within about 3 seconds, she sheathes it and goes back to her normal idle.

### Water resistance

The water fights her sword, and the player should see it and plan for it:

- **Slow windups.** She has to drag the blade back through the water before every sword move, so each one starts later than on land. Her body leans into the swing and her free arm and fins brace against the water.
- **Visible drag.** The blade pushes a wake of water ahead of it and sheds a stream of bubbles off its edge; the air skin bulges where the blade presses against the water.
- **No early cancels.** Once a sword move starts, it plays out; she can't cancel it into a dodge until its recovery begins. Committing to a swing at the wrong moment gets her hit.
- **Momentum.** Heavy swings carry her forward a little, and she drifts back slightly as she recovers, so spacing matters.
- The water palm and arrows don't use the blade, so they're quicker. They're her tools for when there's no time to swing.

### Move list

Timings are in frames at 60 per second; damage is compared with her Normal form on land.

| Input | Move | Timing | Damage | What it does | Effects |
| --- | --- | --- | --- | --- | --- |
| Attack (tap up to 3 times) | **Combo** | Each slash about 50% slower than on land | 80% of the land combo | Three heavy slashes. The last pushes her forward a short way. | Each slash leaves a curved wake of churned water and a ribbon of bubbles along the blade's path, with a bright glint along the edge on contact. |
| Forward, forward + attack | **Rising Current** | Windup 16, slice 8, recover 24 | Medium-high | A one-handed rising slice: she swings the blade from low to high in a big arc, launching the enemy upward and stunning it briefly. Good for breaking up an enemy darting in at her. | A spiralling column of water erupts upward along the arc, trailing glittering bubbles and a flash of light at the top of the swing. |
| Hold attack, release | **Water palm** | Charge 24, strike 6, recover 18 | Low | Her open left palm drives a burst of water into the enemy, knocking it back about a third of the screen and stunning it briefly, so she has room. | While charging, water spirals into her palm and glows. On the strike, a flash and a big splash: a ring-shaped shockwave, a spray of droplets and foam bursting outward, and the enemy pushed away in a trail of bubbles. |
| Shoot | **Arrow** | Aim 6, fire, recover 12 | Low | A mini arrow from the wrist launcher. It travels about half as far as on land and slows as it goes. | The arrow flies inside its own small skin of air, leaving a thin line of bubbles. On a hit, the skin bursts into a puff of bubbles. |
| Hold shoot, release | **Powered arrow** | Charge 40, fire, recover 18 | Medium | A larger arrow that pierces one enemy and goes on to the next. | Water swirls and glows at her wrist while charging. The arrow streaks off in a bigger skin of air with a thick, spiralling trail of bubbles, and bursts with a flash and a ring of bubbles on each hit. |
| Dodge + direction | **Dart** | 14 frames, invulnerable for frames 2–10 | — | A quick kick of her fins in any of eight directions. | A burst of bubbles from her fins and a short wake behind her. |
| Dodge alone | **Sway** | 10 frames, invulnerable for frames 2–7 | — | She twists aside and lets the attack pass. The narrow window is the risk; the reward is that she recovers instantly and can strike straight back. | A swirl of water and a ripple through the air skin where the attack passes. |
| Special | **Hurricane Spin** | Windup 24, spin 60, slowdown 30 | High, many hits | She spins with the sword, pulling in enemies from every side and cutting them again and again like a blender. Strong, but she's open during the windup and the slowdown. | A whirlpool forms around her: rings of rushing water, a funnel of bubbles, sweeping streaks of light from the blade and enemies dragged in along the spiral. It fades as she slows. |
| Forward + special | **Aqua Twister** | Windup 18, twister 40, recover 22 | Medium, several hits | She thrusts the sword forward and sends a horizontal whirl of water half the screen ahead, hitting every enemy in that line, holding them in place while it lasts, and breaking open cracked walls hiding secret passages. | A tight, spinning tunnel of water with glowing edges and churning bubbles, a shockwave at her blade's tip, and debris and bubbles bursting from any wall it breaks. |

Both specials use special energy the same way her land specials do. Hurricane Spin is for a crowd around her; Aqua Twister is for a line of enemies, for distance and for secret passages.

### Getting hurt and knocked out

- **Hit:** she grimaces in pain and is knocked back through the water, with a burst of bubbles from the air skin where she was struck.
- **Knocked out:** she goes limp and rolls onto her back or her front (onto her back when hit from the front, onto her front when hit from behind). She drifts slowly with her arms and hair floating, her face showing she's hurt, the sword loose in her hand and a few last bubbles rising. The air skin flickers and dims as the screen fades to black, and she starts again at the last checkpoint.

## Balance

Underwater, the enemies are at home and Reina isn't. She should feel slightly outmatched, but never helpless.

**Her disadvantages:**

- She swims at about her land walking speed (2.0 px per frame) and turns slowly. Hostile water creatures keep their relative advantage (base speed about 3.97 px per frame).
- Every sword move fights the water: slower windups, no early cancels, and a little drift after each swing.
- No elemental powers, so no freezing, burning or shocking her way out of trouble.
- Arrows travel only half as far and slow down in the water.

**What levels the field:**

- **The water palm** clears space when enemies crowd her, and it's quicker than any sword move.
- **Rising Current** knocks a darting enemy out of its attack and leaves it stunned.
- **The sway** rewards good timing with an instant counterattack.
- **Hurricane Spin** turns the enemies' habit of swarming her against them.
- **Aqua Twister** holds a whole line of fast enemies in place, so she can catch up.

**Enemy guidance:**

- Water enemies circle her, dart in to strike and dart back out before she can recover. They attack from above and below, not just from the sides.
- Mix fast, fragile swarmers with a few slower, tougher enemies, so she has to choose between Hurricane Spin and Aqua Twister.
- Telegraph attacks clearly (a flash, a flick of the tail, a pause before charging), because her slow swings leave less room for error. The player should be able to start a swing early enough to meet an attack.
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
- Being knocked out sends her back to the last checkpoint. Place checkpoints just before underwater sections, so a knockout costs the dive, not half the level.

## Art instructions for the art AI

Read `AGENTS.md`, `ART-PIPELINE.md` and `art-briefs/reina.md` first; everything there applies here too (cells, scale, 12 drawings per move, the sword in her right hand, the wrist launcher on her left forearm, never a bow). Use `art-briefs/reina-forms/underwater-approved.webp` for her underwater look. Do one group per session, check it, commit it and stop.

**Where the files go:** `dist/assets/reina/underwater/`, with a `manifest.json` like the other forms. Cell 448×448, same scale as on land: her head is 29 pixels tall in every drawing, and upright she measures 216 pixels from crown to ankle, fins below that.

**Drawing her underwater:**

- **No floor.** She floats, so instead of a baseline every drawing is centred on her waist at the middle of the cell (224, 224). Set `"pivot": "center"` and `"grounded": false` in the manifest.
- **The air skin follows her shape in every drawing.** It's a thin, clear, slightly iridescent film that hugs her outline at an even gap of about 4–6 pixels at sprite size, drawn in her own sheet (not the effects sheet) so it always lines up with her. Keep it subtle so it never hides her silhouette. Check every drawing against these points:
  - **It's redrawn for each pose.** It takes the shape of her pose in that drawing, not a shape copied from the idle or the concept art, and never a round bubble or a blob around her.
  - **It wraps each part separately.** Each arm, leg, fin and strand of her ponytail has its own skin, and the gaps between her arms, legs and body stay open, with water showing through them.
  - **It wraps what she carries.** The scabbard, the launcher and, when the sword is out, the whole blade, guard and grip in her hand. When the sword is sheathed, only the hilt sticking out of the scabbard is wrapped.
  - **It moves with her.** From one drawing to the next it keeps the same gap and follows every bend, kick and turn. On fast moves (the stroke, the surge, the dart, every swing) it may trail a little behind the moving limb or blade for one or two drawings and stretch thin, then catch up; it never stays where her body was.
  - **It reacts to the water.** It stretches along the blade during a swing, bulges and ripples where the blade or her palm pushes into the water, and wraps the spinning blade and her turning body during Hurricane Spin.
  - **It reacts to hits.** It dents inward where she's struck, then bursts into bubbles at that spot. When she's knocked out it flickers and dims, but still follows her limp shape.
  - **It never cuts or breaks** where the sword or arrows pass, except for the bursts when she's hit and when she surfaces.

  Before committing any group, play each move's drawings in order and check that the skin follows her the whole way, with no drawing where it lags, keeps an old shape or swallows her limbs.
- **Water resistance.** Show the effort in every sword move: a long pull back before the swing, her body leaning into it, her free arm and fins bracing, and the blade slowed at the start of the arc and fastest in the middle. Space the drawings so the windup reads as heavy.
- **Hair and fins.** Her ponytail floats and trails behind her movement, slowly. Her fins flex on every kick.
- **Faces.** Determined in attacks, a grimace on hits, and limp and hurt when knocked out.
- **Facing right.** The game mirrors her for the left and rotates the dart for other directions.
- **Her grip on the sword.** Follow the grip rule under "Fixing the sword grip" below in every drawing where she holds the sword.
- **The scabbard.** On her left hip in every underwater drawing, like the dark scabbard at her waist in the concept art: black lacquer matching the hilt, gold fittings matching the guard and a pink cord wound in diamonds. It's strapped to her belt angled back and down, lying flat against her thigh so it never gets in the way of her kicks, and it's inside the air skin. When the sword is sheathed, only the hilt and guard show above its mouth; when the sword is out, the scabbard is empty. Because the drawings face right, her left hip is the far side, away from the viewer: see "Fix: the scabbard is on the wrong hip" below for exactly how it shows.

**Effects:** every sheet has a matching effects sheet (`<name>-fx.png`) with the same number of drawings, drawn on top of her in the game. That keeps her drawings clean and lets the effects glow and spread. Make them look powerful: layers of churning water, wakes, spirals, bursts of bubbles of different sizes, foam, light streaks and glints, in blues, teals and white, with the brightest flash on the drawing where the hit lands. An effects sheet can use bigger cells than hers when an effect spreads far (set `fxCell` for that move in the manifest), keeping her centre at the same spot. The Effects column of the move list says what each move's effects should show.

**Sheets:**

| Group | Sheets | Drawings (her + effects) | What to draw |
| --- | --- | --- | --- |
| U1 | `idle`, `swim` | 24 + 24 | Idle, her normal pose (unarmed, sword in its scabbard): floating upright, bobbing gently with slow fin kicks, both arms sculling and her ponytail drifting; effects: a few rising bubbles. Swim (sword sheathed): horizontal like the concept art, one full kick cycle, both arms pulling through the water; effects: a soft wake and bubbles from her fins and hands. |
| U2 | `stroke`, `surge` | 24 + 24 | Stroke (sword sheathed): one strong fin kick with both arms sweeping back, body stretching forward; effects: a burst of bubbles behind her. Surge (sword sheathed): 0–5 drawing her body in (a loop held while charging), 6–7 the release, 8–11 the long glide with arms forward and hair streaming; effects: water gathering around her, then a big burst and a long trailing wake. |
| U3 | `enter`, `exit` | 24 + 24 | Enter and exit with the sword sheathed. Enter: the air skin spreading over her from head to toe as she dives in; effects: a splash and a rush of bubbles. Exit: the skin bursting as she surfaces; effects: a spray of bubbles and droplets. |
| U4 | `combo` | 36 + 36 | Three heavy slashes of 12 drawings each, with the long windups and the skin stretching along the blade; effects: a curved wake and bubble ribbon along each slash and a glint on contact. |
| U5 | `rising`, `palm` | 24 + 24 | Rising Current: 0–5 dropping the blade low and pulling back, 6–7 the one-handed rising slice, 8–11 holding high and recovering; effects (tall cells, 448×896): a spiralling column of water erupting along the arc with a flash at the top. Palm: 0–5 drawing back with water gathering in her open left palm, 6–7 the thrust, 8–11 recovering; effects (wide cells, 896×448): a glowing spiral in her palm, then a flash, a ring-shaped shockwave and a big spray of droplets and foam. |
| U6 | `shot`, `power`, arrows | 24 + 24, plus 18 | Shot and powered shot: raising her left forearm and firing the launcher, a small recoil; for the powered shot, 3–5 is a loop with water swirling and glowing at her wrist. Arrows, in their own sheets: `arrow.png` (6, the mini arrow in its skin of air with a thin bubble trail, looping), `arrow-power.png` (6, the bigger arrow with a spiralling bubble trail, looping) and `arrow-hit.png` (6, the skin bursting into bubbles with a flash and a ring). |
| U7 | `dart`, `sway` | 18 + 18 | Dart (12): a fast fin kick forward, body stretched out; effects: a burst of bubbles and a short wake. Sway (6): twisting aside and back; effects: a swirl of water and a ripple through the skin. |
| U8 | `spin` | 36 + 36 | 0–7 windup (pulling the sword back, coiling against the water), 8–23 the spin as a loop, 24–35 slowing down and settling into the ready idle; effects (896×896 cells): a whirlpool of rushing rings, a funnel of bubbles and streaks of light from the blade, growing in the windup and fading in the slowdown. |
| U9 | `twister` | 24 + 24 | 0–7 drawing back, 8–11 the thrust, 12–23 holding it and recovering; effects (896×448 cells): a spinning tunnel of water half the screen long with glowing edges, churning bubbles and a shockwave at the blade's tip. |
| U10 | `hurt`, `knockback`, `ko-back`, `ko-front` | 42 + 42 | Hurt (6): struck, grimacing; effects: bubbles bursting from the skin. Knockback (12): tumbling backward and recovering, still wincing. Knocked out (12 each): going limp and rolling onto her back (`ko-back`) or her front (`ko-front`), then drifting with arms and hair floating, the sword loose in her hand and her face showing she's hurt; effects: a few last bubbles rising and the skin flickering and dimming. |
| U11 | draw, sheathe, and the sheathed versions: ready, dart-sheathed, sway-sheathed, hurt-sheathed, knockback-sheathed, ko-back-sheathed, ko-front-sheathed | 84 + 84 | Draw (6): her right hand going to the hilt at her left hip and pulling the sword out into her ready grip; effects: a flash of light running along the blade and a swirl of bubbles. Sheathe (6): sliding the sword back into the scabbard as her arms return to swimming; effects: a small puff of bubbles at the scabbard's mouth. Ready (12): her idle right after an attack, floating upright with the sword held at the ready in her right hand and her left arm sculling; effects: a few rising bubbles. The sheathed versions match the sword-out sheets drawing for drawing (dart 12, sway 6, hurt 6, knockback 12, each knockout 12), with the sword in the scabbard and both hands empty. |

That's 11 groups and 738 drawings: 360 of Reina, 360 of effects and 18 of arrows. If U1–U3 were already drawn with the sword in her hand, redraw them with it sheathed. Commit each group as `Reina underwater art U1: …` and so on.

### Fixing the sword grip

Some underwater drawings show her hand as a clenched fist pasted on top of the hilt: the knuckles face the viewer, no fingers wrap around the grip, and the hilt seems to run straight through the back of her hand. The hand is also paler than her arm, and a gold ring has appeared at the top of the hilt. Fix every drawing like this.

**How she should hold it:**

- **One-handed, fingers wrapped around the grip.** Her four fingers curl around the grip from one side and her thumb wraps around from the other, resting over her index and middle fingers. The grip disappears into her closed hand.
- **Where the grip enters and leaves her hand.** The grip comes out between her thumb and index finger, next to the guard, and out again below her little finger, where a short end of the black-and-pink wrapped grip shows. It never runs across the back of her hand or her knuckles.
- **Her hand sits just below the guard,** her index finger close to it. It doesn't slide up and down the grip from drawing to drawing.
- **The wrist and the blade line up.** The back of her hand faces the same way as the outside of her forearm, and her knuckles run roughly along the blade's edge. When the blade tilts, her wrist bends with it; the hand doesn't stay facing the viewer while the sword turns.
- **Her own hand.** The same skin tone and lighting as her arm, joined to her wrist below the bracer, and the same size as her other hand.
- **The sword as in the concept art.** A black grip wrapped with pink diamonds, a round gold guard and a plain end. No ring or loop at the top of the hilt, and the same length in every drawing.

**How to fix it:**

1. Check every underwater sheet she holds the sword in. For each sheet, make a zoomed review sheet of her sword hand in all of its drawings, numbered, and look at each one.
2. List each drawing that breaks any point above, with the sheet and drawing number.
3. Redraw only her hand, the grip and the guard in those drawings. Keep her body, the blade's angle and position, the air skin and the timing as they are.
4. Check all the drawings of the move together: her hand should stay in the same place on the grip, the grip the same length, and the hand turning smoothly with the blade.
5. Run `python3 tools/check-sprite-sheet.py` on the manifest and make the zoomed review sheets again to confirm the fix. Commit as `Reina underwater art: fix sword grip (<sheets>)` and list the fixed drawings in the commit message.

After this fix, check her grip the same way before committing any new group.

## Fixes from the Sunmirror Lake swim video

The swim recorded in Sunmirror Lake (Sunlit Shallows, Underwater Meadow, Sunken Ruins) isn’t smooth, and she doesn’t swim like a swimmer. Fix the art first, then the timing. Do it in two sessions: art in the first, game code in the second.

### What’s wrong

- **She flies instead of swimming.** In `swim.png` one arm stays stretched forward like a flying superhero while the other swings back and forth like a wing. Her arms never pull through the water together.
- **Her legs run.** Her knees bend one at a time, like running or pedalling, instead of kicking from the hips with the fins together.
- **Her body jumps between drawings.** Her angle changes by up to about 25° from one drawing to the next (nose up, then level, then up again), her size and head height shift, and the scabbard swings to different angles. Played in a loop it flickers.
- **The cycle is far too fast.** The game plays the 12 swim drawings at 2 frames each, so a full cycle lasts 0.4 seconds whatever her speed. She flutters instead of gliding.
- **The surge pops.** She jumps from swimming into a tight cannonball curl, then straight into a stretched glide with nothing in between. The glide drawings have a dark outline, no air skin and a different drawing style from the rest, and the burst of water floats apart from her fins.
- **Swim and idle snap.** She flips from horizontal to upright (and back) in a single frame when she stops or starts swimming, and on diving in she goes from upright straight to horizontal.
- **The air skin is a thick white outline** in the swim drawings, like a sticker, thicker in some drawings than others, and in places it fills the gap between her legs.

### The swim stroke to draw

Use a breaststroke pull with a dolphin kick: both arms pull together and both legs kick together, so it reads clearly from the side and suits the fins. Keep her body level (no more than 3–4° of change across the cycle), the same size in every drawing, her waist on the centre point and the scabbard flat against her left thigh. Her ponytail trails one or two drawings behind her body.

| Drawings | What happens |
| --- | --- |
| 0–1 | Glide: body straight and level, both arms stretched forward together with hands close, legs together and fins pointed back. |
| 2–4 | Pull: both arms sweep outward and back in a wide arc to beside her chest, palms pushing against the water; her chest lifts slightly. |
| 5–6 | Finish: hands sweep in under her chest toward her hips; she surges forward; her knees start to bend, both together. |
| 7–8 | Recover: hands slide forward close under her chest; knees bend and both fins rise together. |
| 9–10 | Kick: both legs whip back together from the hips, fins flicking, as her arms shoot forward. |
| 11 | Streamline, leading straight back into drawing 0. |

**Stroke (tap jump):** one stronger version of the same cycle in 12 drawings, starting from drawing 0’s glide and ending in it, with a bigger pull and kick.

**Surge (hold jump):** no cannonball. 0–5, the charge loop: she coils while staying mostly level, drawing her arms back to her chest and bending her knees, with water gathering around her. 6–7, the release: a big double kick as her arms thrust forward. 8–11, the glide: a long, tight streamline easing into swim drawing 0. Draw the glide in the same style as every other sheet, with the air skin, and draw the burst of water coming off her fins.

**New transitions:** `swim-to-idle` and `idle-to-swim`, 6 drawings each, turning her between level and upright through the in-between angles. Make `enter` end on swim drawing 0 (or idle drawing 0 when she’s not moving), not on an upright land pose.

**Air skin:** a thin, translucent film at an even 4–6 pixel gap, the same width in every drawing, with water showing between her arms, legs and body.

**Checks before committing:** make an onion-skin sheet for each move (every drawing laid over the one before at the same centre point) and confirm her body stays level, the same size and smoothly spaced. Then play each sheet in a loop at game speed and look for any drawing that jumps.

### Game fixes (reina-underwater.js)

1. **Swim speed drives the cycle.** Step the swim drawings by distance travelled, not by the clock: one full cycle for about every 100 pixels she moves, and never faster than 4 frames per drawing. When she slows to a stop, finish the current stroke into the glide before going to idle.
2. **Pulse her speed with the stroke.** Push her forward during the pull and the kick (drawings 2–6 and 9–10) and let her coast during the glide and recovery, so the movement matches the drawings. Keep the same average speed as now.
3. **Turn smoothly.** Ease her body angle toward her swimming direction a little each frame (about 15% of the remaining turn, up to 35° up or down) instead of snapping, and flip left and right with a short turn rather than an instant mirror.
4. **Use the transitions.** Play `swim-to-idle` and `idle-to-swim` when she stops and starts; start a stroke or surge from the glide drawing so it doesn’t reset mid-cycle; after the surge glide, continue at swim drawing 0.
5. **Remove the extra bob.** The painter adds a sine bob (`Math.sin(t*.1)*2`) to every pose. Keep it for the idle and ready poses only; while swimming the drawings already carry the motion.
6. **Tests and check.** Add tests for the distance-driven cycle, the minimum hold, the speed pulse, the eased turn and the transitions. Then record Sunmirror Lake again at 60 frames per second and compare it with the old video before committing.

## Game instructions for the coding AI

Read `AGENTS.md` first. Work on a branch, edit `dist/index.html` only with targeted replacements, and run `node --test tests/*.test.cjs` before every commit. Build the game side first; it should work with placeholder art (her current sprites, tinted blue, with simple drawn effects) until the underwater sheets exist, then switch to them automatically. Put every timing, speed and strength in one `UNDERWATER` object so it's easy to tune.

1. **Water zones.** Let a level mark areas as deep water (`water:{x0,x1,surface,floor}`). When Reina's head goes below the surface she enters the underwater form; when it comes back above, she leaves it. Levels with no water zones are unaffected.
2. **Swimming.** The d-pad moves her in eight directions with momentum: about her land walking speed (2.0 px per frame), slow acceleration and a gentle drift when nothing is held. No gravity. Tapping jump is a stroke, an impulse in the held direction (forward if none). Holding jump charges a surge for about 20 frames and releases into a glide of about half the screen, during which she can't attack until it slows. Holding up and tapping jump at the surface climbs her out.
3. **Gems.** On entering, pause the active gem's timer and switch to the underwater moveset; on leaving, resume it. Block gem activation and fusions underwater.
4. **Moves.** Add every move in the move list with its timing: the combo, Rising Current (forward, forward + attack, launching and stunning the enemy), the water palm (knockback and a short stun), arrows and powered arrows, the dart and the sway (each with its invulnerability window), Hurricane Spin (pulling enemies within range toward her before hitting) and Aqua Twister (holding enemies in its path and breaking walls marked `cracked`).
5. **Water resistance.** Sword moves can't be cancelled until their recovery starts. Heavy swings move her forward a little and she drifts back during recovery. The palm and arrows can be cancelled into a dodge.
6. **Arrows.** Underwater arrows travel half as far and slow down; the powered arrow pierces one enemy. Draw them with the arrow sheets, and play `arrow-hit` where they land.
7. **Effects.** Draw each move's `-fx` sheet on top of her, frame for frame, using its own `fxCell` when the manifest sets one. Add a brief white flash and a small screen shake when the palm, Rising Current and the last hit of Hurricane Spin connect.
8. **Getting hurt and knocked out.** Hits use `hurt` and `knockback`. When she's knocked out underwater, play `ko-back` if the blow came from in front of her and `ko-front` if it came from behind, let her drift limply, fade the screen to black over about 1.5 seconds, then send her back to the last checkpoint the way the game does on land. If she's hit with the sword sheathed, use the -sheathed versions of these sheets.
9. **Sword sheathed or drawn.** Track whether the sword is out. Swimming (d-pad movement, stroke, surge, entering and leaving the water) and about 3 seconds (180 frames) of idle after an attack sheathe it, playing `sheathe` over the first 6 frames of movement. A sword move pressed while sheathed plays `draw` (6 frames) first, then the move. The palm and arrows don't change the state. Her idle uses idle while the sword is sheathed and ready while it's out. Dodges and reactions use the `-sheathed` sheets while it's sheathed. Add tests for each of these.
10. **Enemies.** Give water enemies a swimming speed up to twice hers, and let them approach from above and below.
11. **Art hook.** When `dist/assets/reina/underwater/manifest.json` exists, load it like the Stage 1 atlases and use its sheets, centred on the cell middle (`pivot: center`) instead of a baseline. Update `tools/check-sprite-sheet.py` to accept `pivot: center`, effects sheets and `fxCell`.
12. **Tests.** Cover entering and leaving the water, the gem timer pausing and resuming, gems blocked underwater, each move's timing and invulnerability, sword moves that can't be cancelled early, the palm's knockback, Rising Current's launch, the twister breaking cracked walls, arrows' shorter range, and both knockout poses leading back to the checkpoint.
13. **Check in the game.** Build a small test pool in an existing level (behind a `?level=` test entry) with a few enemies and a cracked wall, and play it to check the feel. Don't judge it from a separate preview.

## Decisions and open questions

Decisions made here (change any of them):

- The air skin is unlimited, so there's no air meter. The danger comes from the enemies and the water's resistance, not from running out of air.
- An active gem's timer pauses underwater instead of running down.
- Which way she rolls when knocked out depends on where the final blow came from.
- Damage and timing numbers are starting points to tune in play.

Still open:

- Can she stand on the seabed, or does she always float?
- Does the skin come from a story source (a gift from a water spirit, for example), or is it simply part of her power?
- Should some very deep areas still need an air meter, as a later challenge?

## Sunmirror Lake swim quality revision (December 16)

The approved lake footage exposed a flying/running motion, unstable body angle, oversized air outline, abrupt posture changes and a discontinuous surge. This revision supersedes the original U1–U3 movement drawings, without replacing U4–U11 combat or sword-state art.

- **Swim:** twelve sequential drawings, both hands reach and pull together in a breaststroke, both legs and fins bend/kick together. Glide 0–1; pull 2–4; finish 5–6; recovery 7–8; kick 9–10; streamline 11. The thin film follows the individual silhouette; no solid sticker outline.
- **Stroke:** one stronger cycle, same streamline endpoints; matching separate wake aligned to the fins. **Surge:** level charge 0–5, double-fin release 6–7, glide 8–11; final drawing exactly matches swim 0. A long held charge breathes between the last two coil drawings instead of jumping back to a fully extended pose.
- **In-betweens:** six drawings each of idle-to-swim and swim-to-idle; shared exact endpoint drawings. Enter ends on swim 0. If not moving, the swimmer then finishes easing into upright idle.
- **Game timing:** ordinary swim advances by real post-clamp distance (100 px per full cycle, at least four ticks per drawing). Pull/kick phases move faster than glide/recovery; normalized over distance to preserve average cruise speed. At a stop, finish to streamline before changing posture. Jump input is buffered until streamline, then a stroke or a full 20-tick surge charge plays; a short release during charge unwinds back into streamline. A stroke pulses at pull and kick; surge ends at swim 0.
- **Orientation:** ease toward swim direction by 15% of remaining angle per tick, clamp to 35 degrees; a short eight-tick visual turn passes edge-on when reversing horizontal direction. Actual hit-facing semantics remain unchanged. Only true upright idle/ready use the small procedural bob; arrows originate at the matching non-bobbing wrist muzzle.
- Preserve gem pause, U4–U11 move timing, dodge windows, injury/reset, cracked wall and every existing level. Run the full regression suite and sprite checker, inspect the onion-skin reviews and record a real engine traversal at 60fps before committing code.


## Second Sunmirror Lake swim quality revision (December 16)

The second review approved the new breaststroke but identified rigid turning, low cruise speed and jitter in the upright poses. This revision keeps the combat and surge design intact.

- Directional swimming: `swim-up` and `swim-down` are twelve genuine curved drawings of the upward/downward breaststroke, with paired-fin dolphin kick. `bend-up` and `bend-down` have six articulated drawings each, with the same level and diagonal glide endpoints; play them backward to return to level. `turn` is twelve physical drawings from right-facing glide through tucked three-quarter/front view to left-facing glide, mirrored for the opposite reversal. Keep the left-hip scabbard and separate synchronized effects.
- Cruise is 2.0 px/tick, acceleration 0.18, stroke impulse 7.0; surge remains 19.8 px/tick on launch. Hostile water speed is multiplied by 2/1.26. Noncombat wildlife retain their independent species-specific speeds.
- A directional change finishes to a streamline, bends to the new bearing (using level as the intermediate between up/down), and uses the matching distance-driven twelve-drawing loop. A reversal first brakes and straightens, then plays all twelve turn drawings over 24 simulation ticks as velocity eases through zero. Only a residual ±15° pitch is applied around the chest, not the waist; vertical input uses a 45° drawn bearing plus residual tilt. No horizontal squash.
- Idle/tread and ready each hold twelve drawings for eight ticks (96 ticks, 1.6 seconds); the centered sequence supplies the only gentle bob. Bubbles rise and fade on separate FX sheets. Charged/combat loops keep their explicit timing, and arrow projectile frames retain their flight timing.
- Record actual lake traversal at 60 fps; test all directional atlas frames, reverse bends, turn directions, residual pitch, cruise/stroke/hostile speed and idle/ready holds. Preserve all earlier formations and levels.


## Fix: her size changes between poses

In the Crimson Piranha video she grows when she’s bitten, and her idle looks a little small. The game draws every underwater sheet at the same scale, so the difference is in the drawings. Measured in the 448×448 cells on main, her head (crown to chin) is about 20–22 pixels in the redrawn `idle` and `swim` sheets, about 33–37 pixels in `hurt`, `hurt-sheathed`, `ready`, `knockback`, `combo` and `palm`, and about 29 pixels in her land idle. So her idle and swimming drawings are too small, and the hurt and attack sheets about a quarter too big; that's why she grows when she's bitten.

**The rule:** her head is 29 pixels tall (27–31 allowed) in every underwater drawing, whatever the pose, the same as her land idle. Standing upright in `idle`, she measures 216 pixels from crown to ankle, with the fins below that. Curled, stretched or tumbling poses change her outline, not her size.

**How to fix it:**

1. For every underwater sheet, measure her head in each drawing and list the sheets and drawings outside 27–31 pixels.
2. Rescale those drawings around the centre point (224, 224) so her head is 29 pixels. As measured now, that's roughly: the redrawn movement sheets (`idle`, `swim`, `swim-up`, `swim-down`, `stroke`, `surge`, the bends, `turn` and the idle/swim transitions) up by about 30–45%, and `hurt`, `hurt-sheathed`, `ready`, `knockback`, `combo` and `palm` down by about 15–20%. Measure every sheet rather than relying on these figures. Rescale the matching effects sheets by the same amount so they still line up, and check that enlarged drawings still fit inside their cells (use a larger `fxCell` or cell margin rule from the art pipeline if not).
3. Redraw the air skin at its normal 4–6 pixel gap after rescaling (scaling makes it too thick or too thin), and keep the edges sharp.
4. Make a review sheet: drawing 0 of every sheet side by side with her land idle, with lines at crown and chin height, and check they all match.
5. Run the sprite checker and the tests, then play Sunmirror Lake and let a Crimson Piranha bite her: she must stay the same size from idle into hurt, knockback and back.

Add the head-size check to the review of every new underwater group.

## December 16 — consistent scale across underwater poses

Following the Crimson Piranha gameplay review, enforce the same 29 px crown-to-chin target (27–31 px tolerance) for each drawing of every underwater character sheet. Upright idle should measure approximately 216 px crown to ankle, excluding fins. Measure along the head's local axis in tilted and rolled poses; exclude the ponytail and air film. The visible skull silhouette is an estimate in rear-facing frames. Record each visual measurement and the uniform pivot-centered factor in `headScaleReview` in the manifest. Keep the 448×448 centered body grid and apply the corresponding factor to the synchronized FX cells about their own pivots; if an FX cell would clip, expand it and update fxCell/fxPivot. Recheck launcher muzzle landmarks after changes. Do not resize the world-space projectile atlas or change attack timing.

A review with numbered close-ups must accompany each new or redrawn underwater group. The checker validates that the review has one measured value/factor per drawing and the recorded resulting sizes meet tolerance; it does not automatically detect facial landmarks. In addition, inspect the actual rasters, transitions, and a real lake bite in-game, because a correct manifest alone is not proof of correct visual proportions. The thin translucent skin remains near the silhouette at a consistent gap, without filling gaps between limbs. Preserve matched posture endpoints, water effects, left-hip scabbard and left wrist launcher.

Aqua Twister's special case: scale the start of the free-travelling tunnel with its corresponding sword drawing, but preserve the active world-space tunnel reach (about half a screen). The detached far edge is remapped horizontally to the original reach, so the existing hitbox does not extend into invisible water.

## Fix: left-hip scabbard (December 16, revision 5)

All canonical underwater drawings face right except the intentional turning and spinning drawings. Reina's anatomical left hip is the far hip in a right-facing side view. The black lacquer scabbard with gold fittings and pink cord belongs behind the body and far thigh, not over the visible right thigh. Its capped end should peek behind the far thigh, and its mouth should show just ahead of the abdomen, below the waist sash. When sheathed, a single grip and guard project forward and slightly upward; when drawn, the mouth is empty. The belt crosses the abdomen to the far hip. Swimming keeps the scabbard close to the far thigh and the near thigh unobstructed. The existing mirrored renderer handles left-facing gameplay; the turn and spin retain physical intermediate views.

Draw and sheathe must show the near/right hand reaching across to the mouth, pulling the sword forward, and returning it to the same opening. Preserve the six-frame timing and the 29-pixel head-size review, centered 448px cells, character/FX synchronization, existing water controls, and land animation. Review all 456 unique active drawings, including the sheathed hit/knockout variants. `reina-underwater-scabbard-review.csv` records the review treatment per drawing. The current pass uses a mixture of generated replacement drawings and localized generated equipment parts, rather than replacing all of the approved fighting and swimming choreography. The review metadata is descriptive; it is not automatic proof of anatomical occlusion. Existing rear and full-turn silhouettes and any occluded grip should also receive human visual review.

## Fix: the scabbard is on the wrong hip

In the scale comparison video the scabbard hangs down the front of the thigh nearest the viewer. Every underwater drawing faces right, so that's her **right** hip. It belongs on her **left** hip, which is the far side of her body when she faces right.

**How it should look when she faces right:**

- **Mostly hidden.** The scabbard sits against the far side of her hip and thigh, so her body covers most of it.
- **The hilt shows in front.** The grip and guard stick out in front of her belly, angled forward and up, just below her waist sash, so her right hand reaches across her body to draw.
- **The end shows behind.** The lower end of the scabbard pokes out behind her far thigh and rear, angled back and down. When she's swimming level, it lies along the back of her far thigh, pointing toward her fins, and never crosses in front of her near leg.
- **Belt.** The strap that holds it runs across her front from her right side to the left hip, so it's visible across her belly.
- **Same details.** Black lacquer, gold fittings and a pink cord, inside the air skin. When the sword is out, the empty mouth of the scabbard shows just in front of her belly.

**How to fix it:**

1. Check every underwater sheet and list each drawing where the scabbard or its hilt is on her near (right) side.
2. Redraw the scabbard, hilt and belt strap in those drawings as described above. Keep her pose, size (29-pixel head), air skin and timing; where her near leg was drawn over the old scabbard, complete the leg.
3. Check `draw` and `sheathe`: her right hand must reach across her belly to the hilt at her left hip, pull the blade forward out of it, and put it back the same way.
4. Make a zoomed review sheet of her hips in every drawing and check the scabbard is on the far side in all of them, then play the sheets in the game, both facing right and facing left.

**Review of the first revision (December 16):** `idle`, `hurt-sheathed` and `knockback-sheathed` are right now. Still to fix:

- **`draw`:** the empty scabbard lies along the top of her near thigh, back to the edge of the frame. Move it behind her far thigh, with only its mouth showing in front of her belly.
- **`sheathe`:** her hand, the hilt and the scabbard are down at the front of her near thigh, which is still her right hip. Redraw it so her right hand reaches across her belly to the scabbard's mouth at her left hip and slides the blade in there.
- **Hilt angle:** it points up in `idle`, nearly straight down in `hurt-sheathed` and down and forward in `swim`. It's strapped to her belt, so keep it at the same angle to her hips in every drawing (forward and slightly up), turning only as her hips turn.
- **Hilt size:** it's smaller in `swim` than elsewhere; keep the grip and guard the same size in every drawing.
- **Air skin:** in these sheets it reads as a thick, soft glow. Bring it back to the thin film at a 4–6 pixel gap while the sheets are open.

When the game mirrors her to face left, the scabbard ends up on the near side of the picture, like her land sprites. That's expected; draw everything facing right.

### Revision 6 implementation and review

- Replaced all six draw poses and all six sheathe poses with far-hip equipment artwork. The insertion uses the inverse of the matching draw contact poses to target the same far-hip mouth; opening and closing have independent key art. Body pose varies slightly from the previous transition drawings. Existing timings, centered 448-pixel cells and separate synchronized FX are retained.
- Kept the approved upright idle grip as the visual reference. For the rebuilt belt-mounted grips the nominal asset is 26 × 11 pixels, with a 42-degree body-local forward rotation relative to the hip/headward axis. Physical turn drawings rotate and reverse that local angle; the normal runtime mirror is unchanged. The per-drawing manifest and CSV give tracked grips and angle, and identify hand-held or obscured equipment. The idle's baked grip varies by about five degrees; curled limbs can obscure part of the grip. These are nominal transforms, not proof of a constant projected visible silhouette in every drawing.
- Replaced the broad soft air-skin layers with a narrow translucent highlight 4–6 pixels from the opaque body mask. Entry/exit/knockout retain their opacity fades. Some older baked highlights and sheath tips remain in the body artwork, particularly in tumble/combat poses; they may still read as additional outlines. The separate film audit measures the identifiable new film, not those baked pixels.
- Reviewed 456 unique drawings from 38 body sheets, including every hip crop in the 43-page before/after review. Played every drawing through the actual game paint pipeline in both directions (912 rendered samples), plus 880 frames of real-input lake gameplay including draw, sheathe and Crimson Piranha reaction. The atlas-frame review uses fixed stepping for inspection, not normal move timing.
- Validation: sprite checker PASS; full Node suite 597/597; film spacing audit PASS for identifiable new film in all 456 drawings. The visual review is not a definitive anatomical-occlusion or hand-held-grip measurement; further hand-painted cleanup of baked remnants may be needed.

## Review of the V7 cleanup (December 16)

Size, left-facing versions, knockouts, effects and the thinner air skin are right now. Still to fix, checked against the full-size sheets:

- **Empty scabbard on show.** In sword-out drawings such as `combo` 3 and `palm` 9, the empty scabbard lies flat across her near hip, fully visible from front to back. Redraw it mostly hidden behind her far (left) hip, with only its mouth showing in front of her belly and the end peeking out behind her far thigh. Check every sword-out sheet: `combo`, `rising`, `palm`, `palm-drawn`, `shot-drawn`, `power-drawn`, `dart`, `sway`, `spin`, `twister`, `ready`, `hurt`, `knockback`, `ko-back`, `ko-front` and `draw`.
- **Hilt angle when swimming.** In `swim` the hilt hangs down under her belly. Keep it pointing forward along her body at the same angle to her hips as in `idle` and `hurt-sheathed`, in every swimming sheet (`swim`, `swim-up`, `swim-down`, `stroke`, `surge`, the bends, `turn` and the transitions).
- **Which hand.** Facing right, her right arm is the one nearer the viewer. The sword is always in her right (near) hand and the water palm always comes from her left (far) hand. `combo` 3 looks like the blade is raised in her far arm, and `palm` 9 like the palm is thrust with her near arm. Check every sword and palm drawing and redraw any with the wrong hand.

**Checks before committing:** make the zoomed hip and hand review sheets for every changed drawing, then record each move playing at game speed (not chosen single drawings), including `idle`, `swim`, `stroke`, `surge`, the turns and bends, `draw`, `sheathe` and the arrows, facing both ways.


### Revision 7 — baked artwork cleanup (recovered checkpoint)

- Reworked perimeter paint on 312 drawings across 23 older combat, ready, hurt, knockback and knockout body sheets. Bright baked outline pixels are subdued without shrinking the solid body mask, and the separate thin translucent film is recreated at the 4–6 pixel offset. Existing facial, fin, blade, and costume highlights are preserved where they read as material rather than film.
- Localized hip edits cover 121 drawings: 90 use pose-aligned generated repair artwork for older exposed scabbards and grips (palm, pressure shot, power, sheathed dart/sway, sheathed knockback and both sheathed knockout sheets); 31 use localized empty-sheath repairs on drawn hit and knockout poses, keeping the original hand-held sword. Knockback-sheathed drawing 3 also removes the detached red grip fragment. The frame-by-frame treatment log is `reina-underwater-cleanup-review.csv`.
- Keep original cell layout, pivot, scale, sword states, head-scale review, move sequence, gameplay timings and separate effects. The V6 hilt angle and dimensions stay as nominal design anchors; localized painted occlusion can change the visible portion. This pass is not a fresh anatomical redraw of every pose: some drawn-sword attack sheets still show a projecting empty-sheath silhouette, and some intentional baked edge highlights remain. Recheck these during any future full art redraw.
- The review uses the shipped game's rendering functions in a local harness, stepping all changed atlas drawings in both directions; the separate continuous input replay checks swimming, drawing, sheathing and piranha hit reactions. Frame-stepped playback is for visual inspection, not a recording of combat timing.
- QA result: sprite checker PASS; full Node suite 598/598; identifiable film gap audit PASS on 456 drawings; 312 corrected atlas drawings rendered in both directions (624 samples); 880 continuous gameplay frames with right/left draw, sheathe and piranha bite reactions.

### Revision 8 — equipment occlusion, swimming grip and hand review

- Recover the V7 cleanup checkpoint before applying V8. Compare all 456 unique body drawings against that checkpoint: 268 drawings changed. Review 228 drawings across the 16 sword-out/readiness/hit/transition sheets; 149 receive localized recessed empty-scabbard mouth/cap repairs. Remove the second exposed sheath projection in the final spin drawing.
- Review and correct swimming grip projection across 120 drawings in the 12 swim/transition sheets. Match the body-local forward grip direction with the established sheathed reference, retaining the body-relative tilt in rise and dive poses and keeping intentional occlusions. Use the original painted grip texture; the exit sequence receives localized generated single-grip replacement artwork.
- Check sword and palm hand continuity; use localized generated arm/shoulder repairs around the specified combo and palm drawings (three adjacent drawings each). Keep the right sword hand and left casting palm as the canonical design. This is a localized paint repair, not a complete anatomical redraw: overlapping far/near limbs and baked sheath edges can remain ambiguous, and the nominal hilt angles are not automatic pixel measurements.
- Preserve the 448px body grid, centered pivots, previously corrected scale and thin 4–6 px film, synchronized effects, projectile landmarks, movement/attack timing, and land art. See the equipmentRevision 8 manifest, per-raster review hashes in reina-underwater-v8-review.csv, and the representative zoomed hip/hand review in reina-underwater-review/v8-equipment-review.jpg.
- QA: sprite checker PASS; film spacing audit PASS on all 456 body drawings; all 456 review raster hashes match; 605/605 Node tests pass. Actual 60 Hz gameplay-clock replay renders both facings side by side; all 456 unique atlas drawings appear in each direction, across 2,205 video frames (4,410 sampled gameplay poses). See tools/review-underwater-game-speed.cjs and reina-underwater-review/v8-game-speed-coverage.json. Full numbered hip/hand contact sheets and MP4 are separate review artifacts.
