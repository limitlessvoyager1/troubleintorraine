# Wingcutter – AI and behaviours

Look, role and placement
Approved design revision: `dist/assets/windcutter/concept-wingcutter.png` is the emerald Wingcutter with a clean transparent silhouette (no white outline) and green wind ribbons around its wings. The combat atlases use this source, with the separate windtip effects retaining the wind-gauge feedback. The stable technical ID remains `windcutter`.
The Wingcutter is a wind-controlling falcon with a longer, streamlined torso, predominantly emerald-green plumage, dark jade blade-like wing feathers and a distinct swept-back crest. It keeps Reina at a
distance with blasts, whirlwinds and tracking crescents, but it has little health and is easy
to knock out of the air, so ranged attacks and good timing beat it.


             Wingcutter

 Based on    The hobby falcon in GT’s reference photo

 Where       Windswept Summit in Treetops (main home). Also
             in Duskrise Cliffs for variety.

 Role        A straightforward ranged attacker. It doesn’t hide
             or trick like the kestrels.

 Health      Low: about 52, against the kestrels’ 68

 Weak to     Earth

 Strong to   Storm


Look:

 • Keep the reference’s markings: streaked grey wings, dark head with a white cheek
    and black “moustache” stripe, and rust-red legs and under-tail.
 • Make the body a little longer than a real hobby’s so it matches the very wide
    wingspan. With wings spread it’s about twice Reina’s height across.
 • Give the grey feathers a green tint across the wings and back, strongest at the
    wingtips. The rust legs stay rust.
 • Faint green wind trails stream off its wingtips during every wind move.
 • Its wingtips glow brighter just before a crescent or blast. That’s its main tell, so its
    moves are easy to read.

Draw it facing right, at the same scale as Reina and the other birds.

Moves
The Wingcutter has three wind moves to keep Reina away and one physical rush. Each
wind move uses up part of its wind gauge (see Weaknesses).


Wind blast
It draws its wings back and thrusts them forward, firing a wall of wind that hurts Reina
and pushes her far back.

 1. Tell (20 frames): its wings sweep back behind its body and the wingtips glow. Air and
    leaves are sucked towards it.
 2. Blast (8 active frames): the wings thrust forward. A wide band of green wind about
    120 px tall rolls across the ground at Reina.
 3. Hit: moderate damage (about 8) and a strong push of about 260 px. She slides with
    her feet on the ground, but in the air she’s flung further.
 4. Recovery (20 frames): it beats its wings to stay level.

The wind travels the width of the screen and fades. Its main job is to stop her from getting
close.


Whirlwinds
It hovers in place and beats its wings very fast, sending out three or four small whirlwinds.

 • Tell: 16 frames of fast, blurring wing beats and a rising whistle.
 • Whirlwinds: each one is about 50 px tall and drifts along the ground towards her,
    spaced about 20 frames apart, weaving slightly up and down.
 • Hit: each one hits up to 3 times for small damage (about 2 a hit) with only a small push,
    so they chip away and interrupt her rather than shove her.
 • Lifetime: they fade after about 3 seconds or when they hit something.

Tracking crescents
It slashes with one wing and throws a glowing crescent of wind that bends to follow
Reina.

 • Tell (18 frames): one wing rises high and the crescent forms on its edge, glowing
    bright green. It’s easy to see coming.

 • Flight: the crescent starts at about 8 px a frame and turns towards Reina by up to 3
    degrees a frame, so it follows her as she moves. It’s hard to outrun, but a sharp change
    of direction close to it can make it miss.
 • Hit: heavy damage (about 12) and a small knockback. It vanishes after about 2.5
    seconds or one hit.
 • Pattern: one crescent, or two thrown 24 frames apart (one from each wing) when it’s
    at full wind.


Wing slice
Its one physical attack: it bursts forward and slices with its wings as it passes.

 • Tell (14 frames): it pulls its wings in tight and leans forward, and the wing edges glint.
 • Burst: it shoots forward about 400 px at around 22 px a frame, wings swept out like
    blades, at Reina’s height.
 • Hit: moderate damage (about 10) and a spin.
 • End: it pulls up at the end of the burst and needs about 30 frames to turn and climb.
    That’s a good moment to hit it.


Weaknesses
The Wingcutter is hard to approach but easy to break: its wind runs out, it falls when hit
hard, and long-range attacks get past its defences.


Wind gauge
Every wind move uses wind, and when the gauge runs low it has to rest.


 Move               Wind used

 Wind blast         30

 Whirlwinds         25

 One crescent       20 (40 for two)

 Wing slice         0


 • The gauge holds 100. That’s 3–4 wind moves before it runs low.

 • Below 20 it must rest. It perches, or hovers low and still if there’s no perch, panting
    with its wings drooped, for about 2 seconds (120 frames). It can’t use wind moves
    while resting.
 • It refills slowly at other times, about 1 per 6 frames.
 • Show the gauge on the creature itself, not in the HUD: its wingtip glow fades as the
    gauge drops.


Grounded state
Any heavy hit knocks it out of the air: a charged attack, a powered arrow, a launcher, or
any Earth attack.

 • It crashes to the ground and lies grounded for about 3 seconds (180 frames), flapping
    weakly.
 • While grounded it can only use the wing slice, from a hop and at half range, and no
    wind moves.
 • It takes 1.5 times damage while grounded.
 • It then takes off with a strong flap that pushes Reina back slightly (no damage), so
    she can’t pin it forever.


It keeps its distance
It tries to stay about 350–500 px from Reina.

 • When she walks or dashes towards it, it flies backwards and uses a wind blast.
 • It only uses the wing slice when she’s far away, slowed, stuck in a whirlwind, or
    recovering from a blast.
 • At the edge of the area it can’t retreat further, so it turns to the wing slice to get past
    her. That’s another opening.


Arrows are the answer
Its wind beats close-range fighting but not ranged attacks.

 • Regular arrows are blown back by a wind blast, but they hit it normally at any other
    time.
 • Powered arrows pierce through its wind blast and whirlwinds, and they knock it to the
    ground (see Grounded state).
 • Arrows also hit it while it rests, so a player who keeps their distance can win cleanly.

How the AI picks its moves
The Wingcutter chooses mainly by how far away Reina is. It always tries to get back to
350–500 px away, and it opens up when it rests or is knocked down.




Wingcutter AI · one choice, four moves, two openings

Rules for choosing:

  1. If the wind gauge is below 20, it rests. This comes before everything else.
  2. If Reina is closer than 350 px, it flies backwards and uses a wind blast.
  3. If she’s 350–500 px away, it uses crescents (weight 3) or whirlwinds (weight 2). It
     never uses the same one three times in a row.
  4. If she’s over 500 px away, slowed, stuck in a whirlwind, recovering from a blast, or it’s
     cornered at the edge of the area, it uses the wing slice.
  5. Between moves it waits 30–50 frames, hovering and drifting to keep its distance.

It’s straightforward: no fakes and no hiding off the screen. Its pattern is readable, and the
challenge is getting through its wind.


Counterplay, affinities and tuning
Each of its attacks has a skilful answer, and its elemental affinities reward Earth and
punish Storm and Fire.

Skill answers
 • Cutting crescents: a sword swing timed as a crescent reaches her (a window of
    about 5 frames) splits it in two. Both halves fade harmlessly. Any Ice attack freezes a
    crescent so it drops and shatters on the ground.
 • Riding the wind: a dodge timed through a wind blast (about 6 frames as the wind
    reaches her) catapults Reina about 250 px forward instead of pushing her back, with a
    streak of green wind behind her. That’s the way to close the gap.
 • Whirlwinds: a jump clears one, a dodge passes through it, and a sword hit breaks it.
 • Wing slice: a guard blocks it fully. A jump over it leaves her behind it during its 30-
    frame turn.


Affinities
 • Weak to Earth: double damage, and any Earth hit grounds it at once. Earth also
    cancels a wind blast it’s charging.
 • Strong to Storm: half damage. Lightning hits also charge it: its next crescent is twice
    the size and does 1.5 times damage. This punishes using the wrong form.
 • Fire turns against her: its wind blast catches Reina’s fire projectiles and blows them
    back at her, so Fire is a risky choice. Fire melee hits do normal damage.
 • Ice: normal damage, plus it freezes crescents (above).
 • Magnetic: normal damage, no special effect.

Tuning numbers
Start here and tune in play. Damage is out of Reina’s 100 health, and times are frames at 60
per second.


 Move                    Damage                 Tell   Push     Wind used

 Wind blast              8                      20     260 px   30

 Whirlwinds (each hit)   2, up to 3 hits each   16     small    25

 Crescent                12                     18     small    20 each

 Wing slice              10                     14     spin     0


 • Health: 52.
 • Grounded: 180 frames, 1.5 times damage taken.

 • Rest: 120 frames.
 • Preferred range: 350–500 px from Reina.


Combos, environment and mixed groups
Its main pattern is “push and punish”: blow Reina back, then hit her while she’s far away.
The level and other enemies make that pattern more dangerous.


Push and punish
 1. A wind blast pushes her back.
 2. While she’s sliding or just recovering, it throws a crescent, or two when its gauge is
    full.
 3. If she’s still far away and slowed, it finishes with a wing slice.

This uses 50–70 wind, so a full combo is usually followed by a rest soon after. Leave at least
24 frames between each step so the player can react.


Environment
 • Wind you can see: blasts and whirlwinds push leaves, embers, sand and loose objects
    along their path, so the player can always see the wind’s direction and reach.
 • Branch gaps in Treetops: on Windswept Summit’s narrow branches, a wind blast can
    push Reina towards a gap. For fairness, leaves and grass always show where it’s
    pushing her, and it never fires a blast when she’s within 80 px of a gap edge and facing
    away from it.
 • Duskrise Cliffs: blasts kick up dust and small stones, and can push her towards the
    cliff edge, with the same rule as the branch gaps.


Mixed groups
 • With a Treetops Kestrel: the Wingcutter keeps Reina at range while the kestrel
    pesters her. They never attack in the same 30 frames: when the kestrel’s warning
    arrow shows, the Wingcutter holds its next wind move.
 • With ground enemies: it can blow ground enemies, or their projectiles, towards Reina.
    Only weaker enemies are affected, and they take no damage from it.
 • At most one Wingcutter on the screen at a time. Two would make the screen too hard
    to approach.

Art groups and build steps for GT’s AI
The Wingcutter is a new enemy with its own module and art. Follow ART-PIPELINE.md for
every group: 12 or more drawings per move, one scale, a manifest, and the wind effects as
their own sheets.


 Group            Moves

 W1 Flight        hover, cruise, fly backwards, turn, perch

 W2 Wind blast    wings drawn back with glowing tips, thrust
                  forward, recovery

 W3 Whirlwinds    fast wing-beat hover, release

 W4 Crescents     wing raised with the crescent forming, slash and
                  throw (each wing)

 W5 Wing slice    tuck and lean, burst with wings swept, pull up and
                  turn

 W6 Rest          land, pant with drooped wings, take off

 W7 Grounded      crash, flap weakly on the ground, hop slice, strong
                  take-off flap

 W8 Reactions     hurt, frozen chill, burned, defeat

 W9 Effects       wind blast band, whirlwind, crescent (normal and
                  storm-charged), split crescent halves, frozen
                  crescent shatter, wingtip trails, blown leaves and
                  dust, Reina’s wind-ride streak


Build steps:

 1. Save these rules as art-briefs/windcutter.md . Add a windcutter entry to
    tools/enemy-roster.json with “where” set to “Treetops (Windswept Summit);
    Duskrise Cliffs”.
 2. Create dist/windcutter.js with its state machine, wind gauge, range keeping and
    move choice from “How the AI picks its moves”.
 3. Add the four moves, then the rest and grounded states.
 4. Add the counterplay: crescent cutting and freezing, wind riding, arrows blown back
    by blasts, and powered arrows piercing wind and grounding it.

5. Add the affinities: Earth grounds it, Storm charges its crescents, and blasts reflect
   fire projectiles.
6. Place it in Windswept Summit and one Duskrise Cliffs area. Add the gap-edge safety
  rule and the shared timing with a Treetops Kestrel.
7. Draw the art groups, starting with W1, W2 and W4. Run python3 tools/check-
   sprite-sheet.py on its manifest.
8. Add tests:
    ◦ it rests when its gauge falls below 20;
    ◦ any heavy hit or Earth hit grounds it;
    ◦ a timed dodge through a blast moves Reina forward;
    ◦ a timed sword swing splits a crescent;
    ◦ it never fires a blast with Reina by a gap edge facing away;
    ◦ no wind move during a kestrel’s warning arrow.
9. Run node --test tests/*.test.cjs , play it in every form, push a branch and give GT
   a playtest link. Don’t merge into main until GT approves.
