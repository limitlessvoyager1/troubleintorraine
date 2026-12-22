# Morwen, the Grimoire Witch — AI and art instructions

Source: Claude Doc "Morwen, the Grimoire Witch — AI and art instructions" (https://claude.ai/artifact/1N7peyaXLSKYdz8HfBW4bx), 21 December 2026.

## Who she is

Morwen, the Grimoire Witch, is a floating elite enemy who fights at range with a living spellbook. She is a named character, so she escapes in purple mist when beaten and turns up again later. The concept art is `art-briefs/morwen/concept.png`.

- **Look:** tattered purple and black layered robes with gold embroidery, a wide crooked hat with a crescent moon charm, long black and silver hair, pointed boots, potion vials on her belt, violet eyes.
- **The grimoire:** a black book with gold thorn tracery and a single violet eye on the cover. It floats beside her left hand and is drawn as its own layer.
- **Role:** an elite, not a boss. She has her own health bar with her name over it, like other elites, and no arena lock beyond the area she is placed in.
- **Health:** tune it so a Normal-form fight lasts 60 to 90 seconds.
- **Faction:** dark magic.

## Where she appears

At most one Morwen per area. She never appears underwater, because her mist and beams are land effects.

| Level | Area | Notes |
| --- | --- | --- |
| Enchanted Forest | Forsaken Witches’ Village | Her home and first appearance. The cobbled square matches the concept art. |
| Enchanted Forest | Whispering Graveyard | Spirit Summon is used more here. |
| Enchanted Forest | Arcane Caverns | Last forest appearance, at full strength. |
| Moonveil River | Weeping Willow Bend | Uses the Moonveil spirit variants. |
| Moonveil River | Glowcap Undercroft | Uses the Moonveil spirit variants. |

Keep her out of the underwater rooms (The Silent Depths and Moonfall Lake’s drowned tunnel).

## Movement and behaviour

Morwen hovers and keeps her distance. Reina has to close the gap, punish her casts, and break the grimoire’s spells.

- **Hover:** her feet float 70 px above the ground, with a slow bob of 6 px over 90 frames. Her robe hem and hair sway with the bob. Arrows and jumping attacks reach her; standing ground combos do not.
- **Sinking to the ground:** she drops to the ground (hem touching) while channelling Soul Siphon, Spirit Summon and Forbidden Chapter, and while staggered. That is the window for ground combos.
- **Keeping distance:** her preferred range is 300 to 520 px from Reina. Inside 300 px she drifts away at 1.6 px per frame. If Reina lands 3 hits within 90 frames, she uses Phantom Passage.
- **Facing:** she always faces Reina and turns within 8 frames.
- **The grimoire tell:** before every spell the book’s eye glows the spell’s color for the spell’s wind-up. Fire orange, ice pale blue, storm yellow-white, earth amber, arcane violet, curse and siphon a sickly green-violet.
- **The grimoire weak spot:** the book has its own small hitbox (about 60 × 70 px). Damage to the book counts double toward breaking a spell (see Breaking her spells).
- **Stagger:** a fully charged arrow pair or a form finisher makes her flinch while she isn’t casting. She can be staggered at most once every 240 frames.

## Breaking her spells

Dealing 6% of Morwen’s health during one grimoire spell cancels it and staggers her for 40 frames.

- **Counts during:** the spell’s wind-up and its active part, so it also stops a barrage already firing, a summon chant or a siphon tether.
- **Counting:** the damage count starts at 0 with each new spell. Damage to the book counts double, so 3% dealt to the book is enough.
- **Feedback:** a ring around the book fills as damage builds; when it breaks, the book slams shut with a crack of violet light.
- **Grimoire spells it cancels:** Elemental Barrage, Arcane Barrage, Spirit Summon, Binding Curse and Soul Siphon. Spheres, beams and chains already released stay; only what is left of the spell stops.
- **Not cancelled:** Blinding Mist (a vial, not the grimoire) and Phantom Passage. Forbidden Chapter can’t be cancelled, only weakened.
- **Blind:** missed hits do no damage, so they don’t count.

## Phases

1. **Phase 1, from 100% to 60% health:** Elemental Barrage, Arcane Barrage, Binding Curse and Phantom Passage.
2. **Phase 2, from 60% to 15%:** adds Spirit Summon, Soul Siphon, Blinding Mist and the combos (see AI decision logic). Her robe trails faint purple mist from here on.
3. **Phase 3, at 15% or below:** she casts Forbidden Chapter once, the first time she reaches it. Afterwards every cooldown is 25% shorter for the rest of the fight.

Soul Siphon can lift her back above 60% or 15%. She never drops back to an earlier phase, and Forbidden Chapter never repeats.

## Attacks

All timings are in frames at 60 per second. Damage is a share of Reina’s maximum health, and Morwen’s healing is a share of her own.

### Elemental Barrage

The grimoire fires a rapid series of beams of one element, each reaching the edge of the screen.

- **Wind-up:** 36 frames. The book opens, the eye glows the element’s color.
- **The element:** fire, ice, storm or earth. Half the time she picks the element opposed to Reina’s form (fire against ice, storm against earth); otherwise any of the four.
- **The series:** 3 beams in phase 1, 5 from phase 2. Each beam shows a thin aiming line for 14 frames, fires for 10 frames, then waits 12 frames.
- **Heights:** beams alternate between low (ankle height, jump over it) and chest height (dodge through it).
- **Damage:** 5% per beam.
- **Element effects:** fire leaves a 3-second burn of 2% per second. Ice slows Reina by 40% for 120 frames. Storm beams use an 8-frame aiming line instead of 14. Earth’s last beam knocks her down; the others don’t.

### Arcane Barrage

She fires a fan of homing violet spheres that explode on contact.

- **Wind-up:** 32 frames.
- **The spheres:** 5 in phase 1, 7 from phase 2, one every 8 frames. Each flies at 3.2 px per frame, turns at most 2.5° per frame, and pops after 240 frames.
- **Damage:** 6% per sphere, plus a small push.
- **Counterplay:** arrows pop a sphere. A dodge at the last moment makes spheres fly past. **A parry sends the sphere straight back at her** for 4% of her health; two reflected spheres in one barrage stagger her.

### Spirit Summon (phase 2)

She calls a spirit that already exists in the game to fight beside her.

- **Wind-up:** she sinks to the ground and chants for 60 frames, while a summoning circle glows where the spirit will appear. Breaking the spell (6% of her health) cancels the summon.
- **Which spirit:** the element that beats Reina’s current form (an Ice Spirit against Fire form, an Earth Spirit against Storm form, and so on). Against Normal or Magnetic form, a Hollow Spirit. A Shade only in phase 3, and only one.
- **Moonveil:** use the Moonveil variants through the level’s own `spawn`.
- **Limits:** at most 2 of her spirits at once; 900 frames between summons. All her spirits vanish in a puff of mist when she is beaten.

### Binding Curse

Spectral chains rise from the ground and hold Reina in place.

- **Wind-up:** a green-violet sigil appears under Reina. It follows her for 20 frames, then stays put; the chains rise at frame 48.
- **If caught:** 3% damage, then Bound for up to 120 frames (see Status effects).
- **Counterplay:** dodge or walk off the sigil after it stops following. It can’t be blocked.
- **Cooldown:** 600 frames.

### Soul Siphon (phase 2)

A purple tether drains Reina’s health into Morwen.

- **When:** while Reina is Bound or knocked down, or 250 to 600 px away with nothing between them.
- **Wind-up:** 24 frames, then the tether lasts up to 180 frames.
- **Drain:** 1.5% of Reina’s health every 20 frames (13.5% at most). Each drain heals Morwen 2% of her health, or 3% if Reina is Bleeding.
- **Never knocks Reina out:** the siphon stops at 1 HP.
- **Breaking it:** move more than 650 px away, dodge through the tether, or break the spell with 6% of her health in damage. It can’t be blocked.
- **Cooldown:** 720 frames.

### Phantom Passage

She vanishes into purple mist and reappears somewhere else.

- **Timing:** fades out over 18 frames, stays hidden for 40 frames, then fades back in over 16 frames. A small mist puff appears at the destination 30 frames before she does.
- **Where to:** the far side of Reina at 360 to 480 px, or the same side but higher (a 110 px hover). Never off screen or inside a wall.
- **When:** Reina lands 3 hits within 90 frames; Reina stays within 140 px for 60 frames; or to set up a combo.
- **While hidden:** she can’t be hit. Never used during Forbidden Chapter.
- **Cooldown:** 300 frames.

### Blinding Mist (phase 2)

She sprays dark mist that damages Reina and blinds her.

- **Wind-up:** 30 frames. She raises her free hand and uncorks a vial.
- **The spray:** a cone 260 px long and 45° wide, for 40 frames. 4% damage and Blind for 300 frames.
- **The cloud:** it lingers on the ground for 120 frames. Walking into it blinds Reina again but does no damage.
- **Counterplay:** blocking halves the damage and stops the Blind. Storm form’s wind clears the cloud and cures Blind.
- **Cooldown:** 840 frames.

### Forbidden Chapter (once, at 15% health)

The grimoire opens its forbidden pages and unleashes a screen-wide explosion.

- **The charge:** 180 frames. She rises to a 120 px hover, the book flies above her head and opens, and pages orbit her while a ring grows and a hum rises.
- **Weakening it:** dealing 8% of her health to the book during the charge cracks it and halves the blast.
- **The blast:** a white-violet flash at frame 180. 35% damage, or 17.5% if weakened. It can’t be blocked. A dodge within 8 frames of the flash avoids it completely.
- **Can knock Reina out:** a full hit defeats her at 35% health or less, a weakened hit at 17.5% or less.
- **Afterwards:** Morwen is exhausted for 180 frames, kneeling on the ground with the book shut, and takes 25% more damage.

## Status effects

Morwen adds two new statuses for Reina, Bound and Blind. Each shows an icon beside the health bar, like Bleeding.

### Bound

Spectral chains wrap Reina’s arms and legs and root her to the spot.

- **Length:** up to 120 frames.
- **While Bound:** she can’t move, attack, jump, dodge or block.
- **Struggling:** each press of attack or jump takes 6 frames off; in Earth form, 10 frames.
- **Breaking free:** the chains shatter into green-violet shards.
- **Afterwards:** another Binding Curse can’t catch her for 30 frames.
- **Other attackers:** hits from summoned spirits don’t break the chains.
- **Icon:** a broken chain link.

### Blind

Dark mist clouds Reina’s eyes, so half her attacks miss.

- **Length:** 300 frames. Being blinded again restarts the timer; it never stacks.
- **Effect:** every hit Reina lands, arrows included, has a 50% chance to miss. A miss does no damage, causes no hit pause and no flinch, and shows a grey “MISS” with a whiff sound.
- **Always land:** grabs and fusion attacks, so a full energy gauge is never wasted.
- **The screen:** the edges darken by about 35% while Blind lasts.
- **Cures:** the timer running out, or Storm form’s wind.
- **Icon:** an eye with a slash through it.

## Form matchups

Every form has a way in. Each form takes half damage from beams of its own element and 25% more from beams of the opposed element.

| Form | Strength against Morwen | Weakness |
| --- | --- | --- |
| Normal | Fastest arrows for popping spheres and hitting the book | None |
| Fire | Burns her spirits quickly; R2 flame reaches her hover | Ice beams; she summons Ice Spirits |
| Ice | Slows her drift, so she is easier to corner | Fire beams; she summons Fire Spirits |
| Storm | Wind clears Blinding Mist and cures Blind; fast enough to chase Phantom Passage | Earth beams and their knockdown |
| Magnetic | Floating sword reaches her hover and the book from a distance | None |
| Earth | Breaks out of Binding Curse fastest; high defence against the blast | Storm beams, which have the shortest tell |

## Blocking, parrying and dodging

| Attack | Block (L1) | Parry | Dodge |
| --- | --- | --- | --- |
| Elemental Barrage | Half damage, no element effect | Cancels that beam | Passes through chest-high beams |
| Arcane Barrage | Half damage | Sends the sphere back at her | Makes spheres fly past |
| Binding Curse | Can’t block | No | Leaves the sigil |
| Soul Siphon | Can’t block | No | Dodging through the tether breaks it |
| Blinding Mist | Half damage, no Blind | Cancels the spray for 20 frames | Leaves the cone |
| Forbidden Chapter | Can’t block | No | A dodge within 8 frames of the flash avoids it |
| Spirit attacks | As that spirit normally works | As that spirit normally works | As that spirit normally works |

Use `warnGuard` for the unblockable flash on Binding Curse, Soul Siphon and Forbidden Chapter, so they show the same warning as other unblockable attacks.

## AI decision logic

Morwen picks a new action whenever she is free: not casting, not staggered, and at least 50 frames after her last spell ended. She checks these rules in order and takes the first one that applies and is off cooldown.

1. **Forbidden Chapter:** at 15% health or below and not yet used.
2. **Escape:** Phantom Passage if Reina landed 3 hits within 90 frames, or has stayed within 140 px for 60 frames.
3. **Punish:** if Reina is Bound or knocked down, Soul Siphon (phase 2), otherwise Arcane Barrage.
4. **Heal:** below 50% health and Reina is 250 to 600 px away, Soul Siphon on a 40% chance.
5. **Reinforce:** in phase 2, fewer than 2 of her spirits alive and Reina farther than 300 px, Spirit Summon. In the Whispering Graveyard this is checked before rule 4.
6. **Combo:** in phase 2, on a 35% chance, start one of the combos below.
7. **Default:** pick by weight from what is off cooldown: Elemental Barrage 35, Arcane Barrage 30, Binding Curse 20, Blinding Mist 15 (phase 2). Never the same spell three times running.
8. **Nothing ready:** drift to her preferred range and hover.

### Combos (phase 2 and later)

| Combo | Sequence | Gap between parts |
| --- | --- | --- |
| Chain and drain | Binding Curse, then Soul Siphon if it caught Reina | 10 frames |
| Blind volley | Blinding Mist, then Arcane Barrage | 20 frames |
| Ambush beams | Phantom Passage to the screen edge, then Elemental Barrage across the screen | 12 frames |

A combo stops early if its first part misses, if she is staggered, or if Phantom Passage triggers.

### Fairness rules

- She never starts a spell while off screen or while Reina is in a cutscene, a grab or getting up.
- Only one of her spells is active at a time; her spirits act on their own.
- After Reina breaks free of Binding Curse or a Soul Siphon, Morwen waits at least 60 frames before her next spell.

### Defeat

At 0 health the grimoire snaps shut, she staggers and uses one last Phantom Passage. She leaves the area for good and drops a health pickup where she stood. Her spirits vanish. A placed Morwen stays gone until the area reloads from a checkpoint.

## Art needed

All art follows `ART-PIPELINE.md`: 12 or more drawings per move, one scale, one baseline, one centre, and a `manifest.json` in `dist/assets/morwen/`. Check every sheet with `python3 tools/check-sprite-sheet.py dist/assets/morwen/manifest.json` before committing.

- **Scale:** she stands a little taller than Reina, about 1.1 times Reina’s standing height including the hat.
- **Baseline:** draw every cell with her boot tips on the baseline. The game adds the 70 px hover, and lowers it to 0 for moves that sink to the ground, so the drawings never change height.
- **The grimoire:** drawn on its own sheet, without Morwen, so the game can place it beside her hand and tint the eye per spell.

### Morwen

| Move | Drawings | Notes |
| --- | --- | --- |
| Hover idle | 12, looping | Robe hem and hair sway; free hand curls |
| Drift | 12, looping | Leans away from the direction of travel |
| Cast forward | 12 | Barrages: arm sweeps toward Reina; tell 1–5, active 6–9 |
| Curse cast | 12 | Hand points at the ground, fingers clawed |
| Summon chant | 14 | Sinks to the ground, both arms raised, mist rising |
| Siphon channel | 12, looping | On the ground, palm out, pulling motion |
| Mist spray | 12 | Uncorks a vial and blows across it |
| Phantom out and in | 12 + 12 | Dissolves into mist from the hem upward; reforms the reverse way |
| Forbidden charge | 16, looping | Rises, arms wide, robes and hair blown outward |
| Exhausted | 12, looping | Kneeling, hat tipped, panting |
| Hit and stagger | 12 + 12 | Book jolts away from her hand on stagger |
| Defeat | 14 | Book snaps shut, she sways, then dissolves into mist |

### Grimoire

| Move | Drawings | Notes |
| --- | --- | --- |
| Float idle | 12, looping | Pages ripple; the eye blinks once per loop |
| Open and fire | 12 | Pages flip; the eye stares forward |
| Forbidden pages | 16, looping | Wide open, pages tearing loose and orbiting |
| Cracked | 12 | Splits along its spine when the blast is weakened |
| Snap shut | 12 | Used for defeat and exhaustion |

### Effects

- Beam cores and aiming lines for the four elements, arcane spheres and their bursts, summoning circle, binding sigil and chains, the siphon tether, the mist cone and lingering cloud, the Forbidden ring and flash. 12 or more drawings for each animated effect.

### Reina

- **Bound pose:** a new `bound` move for all six forms, in `dist/assets/reina/<form>/bound.png`. 12 drawings of a struggle loop, plus 12 of breaking free. The chains are a separate effect layer drawn over her, so this is not paired art.
- **Blind:** no new Reina art. It uses the screen-edge effect and the “MISS” text.
- Add the `bound` move as a group in `art-briefs/reina.md` so it is tracked with her other stages.

## Steps for the AI

Build in this order, one step per session, and run `node --test tests/*.test.cjs` before every commit.

1. **Art:** draw the sheets in Art needed, write `dist/assets/morwen/manifest.json`, and pass `python3 tools/check-sprite-sheet.py dist/assets/morwen/manifest.json`. Add `morwen` to `tools/enemy-roster.json` and check it with `python3 tools/audit-enemy-art.py morwen`.
2. **Module:** create `dist/morwen.js` with a frozen `MORWEN` table holding every number in this brief, a state machine for the actions, and frame picking from the manifest’s `tell`, `active` and `recover` ranges. Add its script tag to `dist/index.html` with a targeted replacement.
3. **Placement:** add Morwen to the five areas in Where she appears. Summons go through the level’s own `spawn(g,{type})`, so Moonveil gets its own spirit variants and the forest gets the shared spirit AI.
4. **Statuses:** add Bound and Blind for Reina: input lock and struggle for Bound; the 50% miss roll, “MISS” text and screen edges for Blind. Both need icons beside the health bar.
5. **Guard:** mark Binding Curse, Soul Siphon and Forbidden Chapter unblockable in `guardUnblockable`, warn with `warnGuard`, and reflect Arcane spheres through `parryReina`.
6. **Reina’s bound art:** draw the `bound` move for all six forms and wire it to the Bound status.
7. **Check in the game:** play each placement from `dist/index.html?level=enchanted-forest` and Moonveil River, starting at the Forsaken Witches’ Village.

## Tests

Add `tests/morwen.test.cjs` covering:

- [ ] Phase changes at 60% and 15%, and no return to an earlier phase after Soul Siphon heals her.
- [ ] Forbidden Chapter fires once only, is halved by 8% damage to the book, avoided by a dodge within 8 frames of the flash, and can knock Reina out.
- [ ] Soul Siphon stops at 1 HP, heals 2% per drain (3% while Reina is Bleeding), and breaks beyond 650 px, on a dodge through the tether and on any hit.
- [ ] Spirit Summon never has more than 2 spirits alive, picks the element that beats Reina’s form, and all spirits vanish when Morwen is beaten.
- [ ] Elemental Barrage only uses fire, ice, storm and earth, with half damage for the matching form and 25% more for the opposed form.
- [ ] Blind misses about half of 1,000 seeded hits; grabs and fusions always land; blocking the mist stops Blind; Storm form cures it.
- [ ] Bound lasts at most 120 frames, struggling shortens it (more in Earth form), and gives 30 frames of curse immunity.
- [ ] A parried sphere damages her, and two reflected spheres stagger her.
- [ ] 6% of her health in damage during a grimoire spell cancels it and staggers her; book damage counts double; Blinding Mist, Phantom Passage and Forbidden Chapter are never cancelled; missed hits don’t count.
- [ ] Morwen never appears in an underwater room, and escapes with a health pickup at 0 health.

## Decisions

- The grimoire holds only Reina’s four elements: fire, ice, storm and earth.
- Forbidden Chapter can knock Reina out.
- Morwen escapes each time she is beaten, so she can return later in the story.
