# King Multromnus — the Magnus Sea super boss

Source: Claude Doc "King Multromnus — the Magnus Sea super boss" (https://claude.ai/artifact/9aoHq2YVVeYUJ78znSjJTu), 22 December 2026. Level context: `art-briefs/magnus-sea.md`.

## Overview

King Multromnus is the Magnus Sea’s super boss: a colossal living beast that roams the sea and can only be killed from inside, by destroying its three hearts.

- **An optional sea:** the whole Magnus Sea is optional and difficult, meant for the late game or after the story ends. It holds the game’s greatest treasures in return.
- **A super boss:** Multromnus is the sea’s main boss, harder than any story boss. Players aren’t expected to beat it on the first meeting.
- **Won over several trips:** Reina can leave and come back. Each heart she destroys stays destroyed.
- **Can’t be hurt from outside:** she dodges its tentacles and swims in through one of two openings, the beak or the mouth. Each leads down a different path.

### What changes from the current build

The current `dist/king-multromnus.js` is seven chambers in a row with one heart, reached only from its own test link. This brief keeps those chambers and their art, and changes the structure:

| Now | After this brief |
| --- | --- |
| Reached from `?level=multromnus` only | Met swimming in the Magnus Sea; the test link stays for development |
| One way in, through the Beak Gate | Two ways in: the beak and a separate feeding mouth |
| Seven chambers in one line | Two paths that meet at a vein, then the Heart Vault |
| One heart, guarded by predators | Three hearts, each with stronger defenses |
| Piranhas and lionfish inside | Piranhas, lionfish and Abyssal Crowns inside |
| One run from start to escape | Progress kept between trips |

## Where it roams

There is one Multromnus in the sea. Each time Reina enters the Magnus Sea, it is placed in one of the open areas, most often the abyssal plain or the vent field.

- **Starting area:** rolled on every entry to the sea, including a reload from a checkpoint. Abyssal plain 35%, vent field 35%, and the other 30% shared evenly by the remaining open areas.
- **Never inside:** it never appears in an interior (the sunken ship’s decks or the city buildings), or in an area too narrow for it, like the lighthouse shaft.
- **Moving on:** it swims a slow loop through its area. Every 2 to 3 minutes it drifts into a neighbouring open area, still favouring the abyssal plain and the vent field.
- **Finding it:** its three heart lights glow through its see-through body, so it is the brightest thing in dark water. From a neighbouring area, Reina hears a deep, whale-like call and the screen rumbles faintly.
- **Its size:** about eight times Reina’s height, with a body that fills most of the screen when it passes close. It swims in front of and behind the play area, and only attacks when it is in the play area.

### Fairness

- It is never placed within 900 px of where Reina enters an area.
- After it first comes into view, it waits 180 frames before attacking.
- It doesn’t follow Reina through a door into an interior, and it doesn’t chase her more than one area from where it is.

## Outside: dodging and getting in

Outside, Multromnus can’t be hurt. Reina’s goal is to dodge its tentacles and get into the beak or the mouth. Underwater she wears the Water suit, can’t block, and relies on dodging. Damage is a share of her maximum health; timings are frames at 60 per second.

- **Can’t be hurt:** hits on its body bounce off with a dull thud and a grey “no effect” spark.

### Attacks

| Attack | Warning | Effect | Counterplay |
| --- | --- | --- | --- |
| Tentacle sweep | Suckers glow along the tentacle for 40 frames | Sweeps across the play area at one height; 15% damage and a knockback | Dodge through it, or swim above or below it |
| Tentacle slam | A glowing marker where the tip will land, for 36 frames | 18% damage; a silt cloud hides that spot for 120 frames | Swim out from under the marker |
| Grab | The tentacle curls and glows for 30 frames | Holds Reina and drags her toward the beak for up to 150 frames, 3% damage every 30 frames | Mash attack or jump (each press takes 8 frames off); a sword hit on the tentacle counts as 4 presses |
| Ink cloud | It turns its head toward Reina and its siphon swells for 24 frames | A cloud 500 px wide for 360 frames; inside it her vision shrinks to a small circle | Swim out of it; enemies still see her inside |

- **Grab, if she doesn’t escape:** the beak chews her for 20% damage and spits her out. A grab never takes her inside.
- **Getting harder:** after the first heart is destroyed, every warning is 20% shorter. After the second, two tentacles attack at once.

### The beak

The beak is at the front of its head, on the underside. It leads to the beak path.

- **Rhythm:** it stays open for 90 frames, then snaps shut in 20 frames and stays shut for 60. A faint glow inside shows when it’s open.
- **Getting caught:** a snap on Reina does 30% damage and throws her out.
- **Going in:** swimming into the open beak starts a screen transition to the Beak Gate.

### The mouth

The mouth is a separate feeding mouth on the underside of its body, behind the head. It leads to the mouth path.

- **Feeding:** every 600 to 900 frames it opens for 240 frames and sucks in water.
- **The suction:** a current pulls toward the mouth from up to 450 px away. Reina can still swim against it, at half speed.
- **Fish:** the current pulls in nearby fish and piranhas. Piranhas pulled in are added to the Gullet.
- **Going in:** swimming into the open mouth starts a screen transition to the Gullet.

## Inside: two paths and the Heart Vault

The beak and the mouth lead to two separate paths, each ending at a side heart. A vein joins the two heart chambers, and the Heart Vault opens once both side hearts are destroyed. Seven chambers already exist; four are new.

| Path | Chambers in order | Ends at |
| --- | --- | --- |
| Beak path | Beak Gate → Ink Sac → Spiral Labyrinth → **Left Heart** (new) | The left heart |
| Mouth path | **Gullet** (new) → Siphon Chamber → Wreck Garden → **Right Heart** (new) | The right heart |
| Between them | **The Great Vein** (new), joining the Left Heart and Right Heart chambers | Either side heart |
| The end | Heart Vault (reached from the Great Vein) → The Escape | The central heart |

- **The Gullet:** a ribbed throat lined with half-digested wrecks and bones. Piranhas pulled in by the mouth’s suction swim here. A slow digestive current pushes Reina deeper.
- **The Left and Right Heart chambers:** each built around one huge heart in a cage of arteries, using the existing Heart Vault art as a base but flipped and recoloured, left cooler violet, right warmer red.
- **The Great Vein:** a long, pulsing blood vessel with a strong current that flows with each heartbeat. It is always open, so Reina can reach the other side heart without going back outside.
- **The Heart Vault:** its entrance from the Great Vein is sealed by a muscular valve until both side hearts are destroyed. The valve then tears open.
- **The Escape and the descent:** unchanged. They start when the central heart is destroyed.
- **Checkpoints:** every chamber stays a checkpoint, as it is now.

## The three hearts

Each heart has stronger defenses than the last. The two side hearts can be fought in either order: the first one fought has tier 1 defenses, and the other side heart has tier 2 once one is gone. The central heart always has tier 3.

- **Damaging a heart:** melee and ranged hits both count, but only while its valves are open.
- **Health:** tune each heart so it takes 60 to 90 seconds of steady damage. The central heart has 1.5 times a side heart’s health.

| Tier | Heart | Heartbeat | Defenses |
| --- | --- | --- | --- |
| 1 | First side heart | Every 120 frames | Valves; contraction shockwave; two piranhas at 50% health |
| 2 | Second side heart | Every 100 frames | Everything in tier 1, plus immune polyps and acid squirts |
| 3 | Central heart | Every 80 frames | Everything in tier 2, plus a guard to clear first, tentacles through the walls, regrowth and an Abyssal Crown guardian |

### The defenses

- **Valves:** armoured valves cover each heart. They open for 40 frames right after each beat and are shut the rest of the time. Hits on shut valves bounce off.
- **Contraction shockwave:** every beat sends out a ring that grows to 600 px. It does 10% damage; dodging through it or staying beyond its reach avoids it.
- **Piranhas:** at 50% health, two piranhas burst out of the artery walls.
- **Immune polyps:** three polyps on the walls each release a swarm of six homing cells every 300 frames (3% damage per cell). A polyp has 20 HP and grows back 900 frames after it’s destroyed.
- **Acid squirts:** on every second beat a wall squirts acid at Reina. A marker shows the spot for 30 frames. It does 8% damage and leaves an acid patch for 180 frames.
- **The guard (central heart only):** keep the current rule. The heart can’t be damaged until the vault’s guard is defeated.
- **Tentacles through the walls (central heart only):** the sweep and slam from outside, with the same warnings.
- **Regrowth (central heart only):** if it takes no damage for 300 frames, it regains 1% of its health per second, but never above the last quarter mark it dropped below (75%, 50% or 25%).
- **Abyssal Crown guardian (central heart only):** one Abyssal Crown hides among harmless glowing gut jellies, as it does in the jellyfish bloom. It returns once, when the heart reaches 50%.

### When a heart is destroyed

- The heart bursts and its chamber floods red for a moment.
- The whole beast convulses. Every chamber shakes, the acid pools grow 15%, and the Great Vein’s current reverses for 600 frames.
- Outside, that heart’s light goes dark and Multromnus lets out a long, pained call.
- Each destroyed heart makes it more dangerous outside (see Getting harder).

## Leaving and coming back

Reina doesn’t have to destroy all three hearts in one trip. Destroyed hearts stay destroyed, in the save file, for good.

- **Ways out:** gill vents in the Left Heart, Right Heart and Great Vein chambers, plus the way she came in (the beak or the mouth, when open). Leaving puts her outside beside the beast, safe from attacks for 120 frames.
- **Dying inside:** she restarts at that chamber’s checkpoint, as she does now. Choosing to leave the sea instead puts her back at the Magnus Sea checkpoint, outside.

| Kept between trips | Reset each trip |
| --- | --- |
| Which hearts are destroyed | Damage to a heart that wasn’t destroyed (it heals fully when she leaves) |
| The Heart Vault’s torn-open valve | Enemies inside, including polyps and the Abyssal Crown guardian |
| Treasure and pickups already collected inside | Where Multromnus is in the sea (rolled again on each entry) |
| How dangerous it is outside, by hearts destroyed | Acid pool sizes (back to normal plus 15% per destroyed heart) |

- **Save data:** store it as `magnus.multromnus.hearts = {left, right, center}` (true once destroyed), plus the Heart Vault valve and any collected treasure.
- **Coming back:** the heart lights outside show progress at a glance: lit for a living heart, dark for a destroyed one.

## Enemies inside

Crimson Piranhas, Lionfish and Abyssal Crowns live inside, swallowed along with everything else.

| Chamber | Enemies |
| --- | --- |
| Beak Gate | Piranhas (as now) |
| Ink Sac | An Abyssal Crown hiding among glowing gut jellies; piranhas |
| Spiral Labyrinth | Lionfish |
| Gullet | Piranhas, plus up to 4 more pulled in by the mouth’s suction |
| Siphon Chamber | Piranhas |
| Wreck Garden | Lionfish |
| Great Vein | Piranhas riding the current; one Abyssal Crown |
| Left and Right Heart | The heart’s defenses (see The three hearts) |
| Heart Vault | The current guard, then the heart’s defenses |
| The Escape | Piranhas (as now) |

- **Abyssal Crowns inside:** use the normal Abyssal Crown from `art-briefs/magnus-sea.md`, with the stinging decoy jellies recoloured as pale gut jellies.
- **Doors:** keep the current rule that a predator locks a chamber’s exit until it is defeated.

## Defeat and rewards

When the central heart bursts, The Escape and the descent play as they do now. Afterwards:

- **The carcass:** Multromnus sinks to the trench floor and stays there for good, as a landmark. Its ribcage becomes a shortcut through the trench.
- **No more roaming:** it is gone from the sea after its defeat.
- **Treasure inside:** chests in the swallowed wreck in the Wreck Garden, and behind the pearl shelf in the Spiral Labyrinth.
- **Heart rewards (suggested):** each side heart drops a heart shard that raises Reina’s maximum health. The central heart drops the sea’s greatest treasure (still to be decided).
- **The trench floor:** with Multromnus as the sea’s main boss, the trench floor is where its body comes to rest. It no longer needs a boss of its own.

## Art needed

New art follows `ART-PIPELINE.md`: 12 or more drawings per move, one scale, and entries in `dist/assets/king-multromnus/manifest.json`. Check with `python3 tools/check-sprite-sheet.py dist/assets/king-multromnus/manifest.json`. Keep the existing chamber art and defeat sheet.

| Art | Drawings | Notes |
| --- | --- | --- |
| Body, swimming | 16, looping | Translucent; three heart lights drawn as a separate layer so each can go dark |
| Tentacles: sweep, slam, grab | 12 each | Separate sheets, so several can attack at once |
| Grab, paired with Reina | 12 hold + 12 escape | Water suit only, since she has no other form underwater |
| Beak: open, snap | 12 + 12 | Faint inner glow while open |
| Mouth: open to feed, close | 12 + 12 | Lamprey-like rings of teeth on its underside |
| Ink squirt, pained call | 12 each |  |
| Heart: beat, valves open and shut, burst | 12 + 12 + 16 | One sheet, recoloured for the left, right and central hearts |
| Immune polyp: idle, release | 12 + 12 | Plus a small sheet for the homing cells |
| Effects | 12 each | Shockwave ring, acid squirt and patch, silt cloud, the valve tearing open |
| New chambers | 1 each | Gullet, Left Heart, Right Heart, Great Vein, at 1920 × 1080 like the others |
| The carcass | 1 | A trench floor piece with a ribcage Reina can swim through |

## Steps for the AI

Build in this order, one step per session. Run `node --test tests/*.test.cjs` before every commit, and check each step in the game.

1. **Outside art:** the body, tentacles, beak, mouth and heart lights.
2. **Roaming and the outside fight:** place it in the Magnus Sea with the area weights, add the tentacle attacks and ink, and make it immune to damage. Swimming into the beak or the mouth starts the transition inside.
3. **The two paths:** reorder the chambers into the beak path and the mouth path, and add the Gullet, the Left and Right Heart chambers, the Great Vein and the Heart Vault’s sealed valve.
4. **The hearts:** the three tiers of defenses and what happens when each heart is destroyed.
5. **Leaving and coming back:** gill vents, the save data, and what is kept or reset.
6. **Enemies, defeat and rewards:** Abyssal Crowns inside, the carcass on the trench floor, the treasure and the heart rewards.
7. **Update `tools/enemy-roster.json`:** Multromnus’s `where` becomes “Magnus Sea (roams; favours the abyssal plain and vent field)”.

## Tests

Add these to `tests/king-multromnus.test.cjs`:

- [ ] Over 1,000 entries to the sea, it starts in the abyssal plain or the vent field about 70% of the time, never in an interior, and never within 900 px of Reina’s entry point.
- [ ] Every attack on its body outside does no damage.
- [ ] The beak leads to the Beak Gate and the mouth to the Gullet; a grab never takes Reina inside.
- [ ] The Heart Vault stays sealed until both side hearts are destroyed, in either order.
- [ ] The first side heart fought has tier 1 defenses and the other has tier 2.
- [ ] Hearts only take damage while their valves are open.
- [ ] The central heart regrows only up to its last quarter mark.
- [ ] A destroyed heart stays destroyed after leaving the beast and after reloading the save; a damaged one heals fully.
- [ ] Outside, warnings are 20% shorter after one heart and two tentacles attack after two.
- [ ] After defeat, it no longer roams and its carcass is on the trench floor.
