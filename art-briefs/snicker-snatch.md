# Snicker and Snatch — AI instructions

Source: Claude Doc "Snicker and Snatch — enemy brief" (https://claude.ai/artifact/AsrfXFvvcqv1za4i7ghkFW), 26 December 2026. Concept art: `art-briefs/snicker-snatch/concept.png`; Items menu: `art-briefs/snicker-snatch/items-menu.png`.

## Overview

Snicker and Snatch are a pair of mischievous imps who fight as one enemy with one shared life meter. They’re more playful than other enemies: they giggle, taunt, play tricks and steal from Reina’s pouch, then either run off with the loot, eat it, or use it against her.

- **Names:** Snicker (the tall red one) and Snatch (the short purple one). Roster id `snicker-and-snatch`.
- **Look:** the concept art is `art-briefs/snicker-snatch/concept.png`.
  - **Snicker:** tall, lanky and red, with long pointed ears with gold rings, black curved horns, messy black hair, yellow eyes, a long nose and a fanged grin, small torn bat wings, a long arrow-tipped tail, a patched black vest, a ragged leaf-and-cloth skirt, and a belt with a leather pouch, a feather and a little bell.
  - **Snatch:** short, round and purple, with big floppy torn ears, curled horns, yellow eyes and a toothy grin, small bat wings, an arrow-tipped tail, a black vest with straps, and a belt hung with stolen trinkets: a bell, keys, a locket and a little glass vial.
- **Where:** the Enchanted Forest: the Whispering Graveyard, the Forsaken Witches’ Village and scattered elsewhere in the forest. No faction.
- **Role:** elite. Their bleeding and burning chances use the elite rate (35%), and a fight takes about 45 to 60 seconds in Normal form.
- **Shared life meter:** one bar labelled “Snicker & Snatch”. A hit on either one drains it. When it empties, they both vanish in a puff of smoke together and drop everything they stole.
- **Elements:** Normal form does full damage; every element does ×0.5 and shows “RESIST”. Ice freezing either one stops its flipping and smoke-jumping for a moment; Storm stuns them briefly.

## Reina’s items and pouch

Reina doesn’t carry items yet. This brief adds a small pouch, the thing Snatch steals from. The pouch isn’t shown on screen during play; its contents appear in the Items menu (`art-briefs/snicker-snatch/items-menu.png` shows GT’s layout).

| Item | Effect | Suggested carry limit |
| --- | --- | --- |
| Red Berries | Restore 30% of her health | 3 |
| Blueberries | Restore 50% of her energy | 3 |
| Serum | Cures every status: poison, venom, bleeding, burning and Fear | 2 |
| Spare elemental gem | One gem of a chosen element, kept in reserve in the Spare Gem Slot; using it switches her to that form with a full gem timer | 1 (one slot) |

- **Getting items** (suggested): berries grow on bushes and drop from some enemies; Serum sits in chests and shrines; spare gems are found in the levels. Picking one up when she’s at the limit leaves it on the ground.
- **Using items** (suggested): an item button uses the selected item; another press cycles the selection. Using one takes about 20 frames and can be interrupted by a hit (the item isn’t used up). The Opti-eye’s Amnesia already has an “Items” lock that blocks this.
- **Serum and venom:** Serum is one of the ways to cure venom, alongside herbs, rest spots and antidote herbs. Update `dist/reina-status.js` so Serum cures all statuses.
- **Accessories:** GT will add accessories later. They live in the pouch too and can be stolen like items.
- **Code:** `p.pouch = {items: {redBerries, blueberries, serum}, spareGem: null | 'fire' | ...}` saved with checkpoints, and a small Items menu screen in GT’s style.

## Attacks

Damage is a share of Reina’s maximum health. Most of their hits are light; the danger is in the combinations.

| Attack | Who | Tell | Damage | Effect | How to avoid |
| --- | --- | --- | --- | --- | --- |
| Shin Kick and Snatch | Both | Snicker sneaks up giggling, 16 frames | 0.02 | Snicker kicks her shin; while she hops, Snatch darts in and steals an item | Dodge or hit Snicker before the kick |
| Leaping Snatch | Snatch | Crouches and wiggles his fingers, 24 frames (slow) | 0 | Steals an item | Must be dodged or jumped; guarding doesn’t stop a theft |
| Leaping Slap | Either | Hops with a hand raised, 12 frames | 0.02 | Turns Reina partly around | Guard or dodge |
| Toe Stomp | Snatch | Tiptoes up, 10 frames | 0.02 | Pins her in place for 40 frames | Dodge or jump |
| Run and Slide | Snicker | Crouches with a cackle, 18 frames | 0.05 | Knocks her off her feet | Jump over it or dodge |
| Double Foot Stomp | Snicker | Leaves the screen; a shadow grows under Reina for 40 frames | 0.07 | Lands on her head with both feet and bounces off; she’s dazed for 30 frames | Move out of the shadow |
| Magic Shot | Snicker | Pulls a glowing bomb from his pouch, 14 frames | 0.05 per blast | A small bomb that lands, fizzes for 30 frames and explodes (90 px) | Move away from where it lands |
| Bomb Frenzy | Snicker (Snatch pesters) | Rubs his hands, 20 frames | 0.05 per blast | 6 to 8 bombs in quick succession while Snatch slaps and stomps to hold her in place | Break away from Snatch, keep moving |
| Imp Ball | Both (super) | Snicker squeezes Snatch into a ball and charges him with magic, 40 frames | 0.15 | A supercharged ball thrown at Reina; if it misses, Snatch ricochets around the screen 3 times | Dodge; or bat it back with a well-timed attack |

### Slap teamwork

- A slap turns Reina partly around. When Snatch slaps her, Snicker can follow up with a slap from the other side that turns her back, and they take turns.
- At most four slaps in a row (suggested), then they back off, so it stays annoying without becoming a lock.

### Follow-ups

- After a Toe Stomp, Snicker can run in with the Run and Slide while she’s pinned. He also uses the slide on its own.
- The slaps and stomp can be used at any point in the fight, not only during a Bomb Frenzy.

### Imp Ball

- Used mostly when their shared health is below 33%.
- **Batting it back** (suggested): an attack landed in the last 8 frames before it reaches her knocks it back at Snicker for heavy damage to their shared meter, and Snatch lands dizzy for 60 frames.
- **Ricochet:** a miss sends Snatch bouncing off the edges of the screen three times (each bounce can hit for 0.05), then he lands dizzy for 40 frames, the best opening in the fight.

## Stealing, the countdown and getting items back

### What gets stolen

- A spare elemental gem is the most likely target: if she has one, it’s taken 60% of the time.
- Otherwise the theft picks from what she carries, weighted by how many she has; accessories (later) count as items.
- If her pouch is empty, Snatch grabs nothing, pulls a face and taunts.
- Snatch visibly holds what he stole (a glowing gem, berries or the Serum bottle) so the player knows what’s at stake.

### The countdown

- Once an item is stolen, a hidden 10-second countdown starts. There’s no timer on screen, but Snatch tosses the item faster and faster as it runs out.
- At the end of each 10 seconds, roll one of three outcomes (1 in 3 each):

| Outcome | What happens |
| --- | --- |
| Flee | Both imps vanish in smoke and leave the fight with the item. It’s gone until the next rest spot. |
| Consume | They use the item themselves (see below). |
| Keep fighting | Nothing happens; they keep the item and the countdown starts again. |

### Consuming

| Item | What they get |
| --- | --- |
| Red Berries | Their shared health goes up by 30% |
| Blueberries | They move and attack faster for 6 seconds |
| Serum | Clears anything affecting them (frozen, stunned, burning) |
| Spare elemental gem | They glow with its element and throw fast projectiles of it for about 6 seconds (fireballs, ice shards, lightning bolts, magnetic shards or rocks). Reina’s matching form shrugs them off. |

- Berries, Blueberries and Serum effects are suggestions; GT named health and gems.

### Getting it back

- **Knock it loose:** a heavy hit on Snatch, or any hit while he’s taunting, knocks the item out of his hand. It bounces on the ground and either Reina or Snicker can grab it.
- **Magnetic pull:** Magnetic form can pull a stolen gem straight out of Snatch’s hand.
- **Beating them** returns everything they stole that they haven’t eaten or fled with.
- If they flee, the item is lost until the next rest spot, where it’s back in her pouch.

## Evasion, deception and teamwork

### Evasion

- **Flipping away:** when Reina comes within about 140 px, the closer imp backflips away (about once every 2 seconds each, so a dash can still catch one).
- **Smoke jump:** Snatch vanishes in a puff of smoke and reappears anywhere on screen (a 20-frame puff before he goes), at most once every 6 seconds.
- Snicker’s Double Foot Stomp takes him off screen for a while, so sometimes only one imp is on screen.

### Deception (suggested)

- **Smoke decoy:** sometimes Snatch’s smoke jump leaves a fake Snatch behind. It giggles and waves, and pops harmlessly into smoke when hit, while the real one sneaks up for a Leaping Snatch.
- **Playing dead:** Snicker fakes being knocked out, tongue out. If Reina comes close, he springs up laughing with a kick. Hitting him while he’s “dead” works and makes him yelp.
- **Fake gem:** Snatch drops a sparkling fake gem. It’s one of Snicker’s bombs; if Reina picks it up, it explodes (0.05).
- **Taunts:** after landing a hit, they giggle, point and dance for about 40 frames. That’s an opening to punish them.

### Teamwork

- **Rescue:** when one is frozen, stunned or knocked down, the other rushes over to help: a slap to push Reina away, or dragging its partner out.
- **Distraction:** the Shin Kick and Snatch, the slap relay and the Bomb Frenzy all have one imp holding her attention while the other works.
- **Together to the end:** with one life meter, it doesn’t matter which one Reina hits; most of the skill is in catching either of them.

## AI

They decide together every 40 frames, as a pair, taking the first choice that applies:

1. Reina is within 140 px of either imp → that imp flips away (or Snatch smoke-jumps), unless a combination is under way.
2. One imp is frozen, stunned or down → the other rescues it.
3. They’re holding a stolen item and its 10 seconds are up → roll flee, consume or keep fighting.
4. Shared health below 33% and no Imp Ball in the last 12 seconds → Imp Ball (50%).
5. Reina’s pouch isn’t empty and they aren’t holding anything → Shin Kick and Snatch (35%) or Leaping Snatch (25%).
6. Reina is at mid range → Bomb Frenzy (20%), Magic Shot (30%), or Run and Slide (20%).
7. Reina is close to Snatch → Leaping Slap or Toe Stomp, with Snicker following up (a slap relay or a slide).
8. Otherwise → Double Foot Stomp (15%), a taunt, or a trick (decoy, playing dead, fake gem; 20% together), else hop around giggling.

- Never the same move three times in a row; at most four slaps in a row.
- They only hold one stolen item at a time.
- **Fairness:** no attacks while Reina is down or within 30 frames of her getting up, except a bomb already thrown; while she’s protected after a checkpoint, they only taunt and hop around.

### Defeat

Both imps freeze mid-giggle, look at each other, gulp, and vanish in one big puff of purple smoke, dropping everything they stole in a little shower of items.

## Art needed

Every move needs 12 or more drawings at one scale, feet on one baseline, with a manifest per imp, following `ART-PIPELINE.md`. Draw both facing right. Moves done together (the Shin Kick and Snatch, the Imp Ball) need paired art.

| Who | Art |
| --- | --- |
| Snicker | Idle (giggling, 12 loop), hop/run, backflip, Shin Kick, Leaping Slap, Run and Slide, leaving and dropping for the Double Foot Stomp (with the bounce), Magic Shot throw, Bomb Frenzy, playing dead, taunts, hurt (6), fall, down, rise, frozen, thaw, stunned, defeat |
| Snatch | Idle, hop, backflip, smoke out and in, Leaping Snatch (with a miss), Leaping Slap, Toe Stomp, holding a stolen item (tossing it, 12 loop), eating an item, fake gem drop, taunts, hurt (6), fall, down, rise, frozen, thaw, stunned, dizzy, defeat |
| Together | Shin Kick and Snatch (paired), Imp Ball squeeze and charge (paired), Snatch as a ball (12 loop), rescue drag, joint defeat |
| Effects | Magic bombs and their blasts, smoke puffs, the decoy pop, element glow and projectiles for each gem, item icons for stolen items |
| Items | Red Berries, Blueberries, Serum and spare gem icons and pickups, from GT’s Items screen |
| Reina | Hopping on one foot after the shin kick (12), dazed after the Double Foot Stomp (12), all six forms |

## Steps for the AI

One step per session, each on its own branch.

1. **Items and the pouch:** `p.pouch`, Red Berries, Blueberries, Serum, the Spare Gem Slot, pickups, the item button and the Items menu; Serum cures every status in `dist/reina-status.js`.
2. **Art:** both imps’ idle, hop, backflip, hurt and defeat sheets.
3. **The pair and their life meter:** one shared meter, flipping away, smoke jumps, elements.
4. **Attacks:** slaps, stomps, slide, Double Foot Stomp, Magic Shot and Bomb Frenzy.
5. **Stealing:** Shin Kick and Snatch, Leaping Snatch, the countdown with its three outcomes, consuming, getting items back.
6. **Imp Ball and the tricks:** the super, batting it back, the ricochet; the decoy, playing dead, the fake gem, taunts and rescues.
7. **Roster and placing:** add `snicker-and-snatch` to `tools/enemy-roster.json` marking each imp with `snicker: true` or `snatch: true` (both already listed in `eliteMarks` in `dist/reina-status.js`), add its row to `tests/pose-art-coverage.test.cjs`, and place them in the Whispering Graveyard, the Forsaken Witches’ Village and around the Enchanted Forest.

## Tests

Add `tests/snicker-snatch.test.cjs` (and `tests/pouch.test.cjs`); run `node --test tests/*.test.cjs` before every commit.

- One shared life meter; Normal does full damage, every element half.
- A spare gem is stolen 60% of the time when she has one; an empty pouch steals nothing.
- The Leaping Snatch must be dodged; guarding doesn’t stop it.
- Every 10 seconds the countdown rolls flee, consume or keep fighting, one in three each.
- Consuming Red Berries heals them 30%; a gem gives them that element’s projectiles for 6 seconds, which Reina’s matching form ignores.
- A heavy hit on Snatch drops the item; Magnetic pulls a gem out of his hand; beating them returns what’s left.
- At most four slaps in a row; the Imp Ball can be batted back and ricochets three times on a miss.
- No attacks on a downed Reina; only taunts during spawn protection.

## Decided

- Snicker and Snatch, elites in the Enchanted Forest, sharing one life meter, playful and deceptive, highly resistant to elements.
- The items: Red Berries (30% health), Blueberries (50% energy), Serum (cures statuses) and a Spare Gem Slot, carried in a pouch that isn’t shown on screen; accessories later.
- The moves GT gave, the spare gem as the favourite target, and the 10-second countdown with its 1-in-3 flee, consume or keep fighting.
- All suggestions kept: carry limits and how items are found and used, the theft weights, the visible loot and quickening toss, consume effects for berries and Serum, knocking items loose, the magnetic pull, four slaps at most, batting the Imp Ball back, the decoy, playing dead, the fake gem, taunts, rescues and all the numbers.
