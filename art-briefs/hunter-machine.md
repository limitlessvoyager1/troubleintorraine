# E-Type-1000 “Eliminator” — hunter machine

Approved bulky gunmetal design with cyan visor, red-orange arm blade. Source: Hunter machine – AI, schedule and balance (GT, December 18, 2026).

Hunter machine – AI, schedule and balance
 Dec 18, 2026 · GT



What it is
The hunter machine is a recurring robot sent after Reina after the factory incident. From
Frostspire onwards it tracks her down wherever she is, four times. Each time it’s beaten it
collapses and fizzes, until a fifth, stronger form is destroyed for good.


                       Hunter machine

 Story                 Built by the factory’s makers to hunt Reina after
                       she wrecked their factory. It’s cold, precise and
                       never gives up.

 First appears         Frostspire, then anywhere after that

 Encounters            4 in its standard form, then a 5th in its final form

 Weapon                A laser sword, plus stun grenades stored in its
                       chest

 Special               A cancel wave that turns Reina back to Normal
                       form for several seconds

 Weak to               Magnetism and electrical overload

 Resists               Fire and Ice strongly, physical attacks moderately

 Defeat (first 4)      Drops to one knee, sparks and fizzes, then retreats

 Defeat (final form)   Explodes, gone for good


Name ideas (it needs one): Huntsman Unit, H-0 Tracker, Seeker-X, or the Pursuer. A name
in the same style as the factory’s A-Type-900 would tie it to them, for example H-Type-
1000 “Huntsman”.

Look:

 • Humanoid and about Reina’s height plus a head, built for speed rather than bulk. Its
    plating is dark gunmetal with cold blue lights, similar to the factory machines.
 • A single visor across its face, with a scanning light that sweeps left and right.




 • Its laser sword is a hilt on its right forearm. The blade hums when drawn and glows
    red-orange.
 • Its chest opens in two panels to reveal a grenade launcher and a glowing core.
 • Each time it returns it shows the damage from its last fight, patched with welds and
    spare plates. That tells the player it’s the same machine, repaired and back for more.


Moves
The hunter fights up close, overwhelming Reina with sword pressure. Its grenade sets up
a heavy takedown, and its cancel wave strips her elemental powers.


Laser sword combo
Its main attack: fast slashes that keep Reina on the defensive.

 • Pattern: a combo of 2–4 slashes (high, low, high, thrust). Each slash has a short tell of
    about 8 frames: the blade brightens and it shifts its weight.
 • Hit: about 5 damage per slash, with a small flinch.
 • Pressure: it steps forward with each slash, pushing her back towards a wall or an
    edge.
 • Openings: a guard blocks the slashes but chips about 1 damage each. A perfect guard
    on the last slash staggers it for about 40 frames. After a full combo it vents heat from
    its shoulders for about 30 frames: a good time to hit.


Stun grenade into sweep and chop
Its big combo: stun her with a grenade, knock her down, then chop down at her on the
ground.

 1. Chest opens (20 frames): the two chest panels split open and its core glows. This is
    also its weakest moment (see Reina’s options).
 2. Throw: it lobs a grenade in an arc to land near Reina. The grenade beeps and blinks for
    about 40 frames.
 3. Flash: it bursts in a bright white flash with a ring of sound. If Reina is within about 140
    px, she’s disoriented for about 90 frames: blurred vision, swaying stance, slower
    movement, and she can’t guard.
 4. Sweep slice (power attack): the hunter dashes in with a low, wide slash at her legs. If
    it hits, she falls on her back. About 12 damage.




 5. Downward chop: it raises the sword in both hands and chops down at her while she
    lies there. About 18 damage.

Fairness rules:

 • She can avoid the flash by moving away or by dodging as it goes off.
 • While disoriented she can still dodge, just more slowly, so the sweep isn’t guaranteed.
 • The chop has a 24-frame tell (it raises the sword high and the blade flares). A quick
    tap left or right rolls her out of the way.
 • The chop and the knockdown need paired art for each of her six forms.

Cancel wave
Its counter to her powers: a ring of energy that turns her back to Normal form.

 1. Tell (30 frames): it plants its feet, its visor flashes white and a pulse builds in its chest,
    with a rising hum.
 2. Wave: a ring of pale blue energy spreads out along the ground in both directions,
    about 40 px tall and across the whole screen.
 3. Effect: if it touches Reina while she’s in an elemental form, she’s turned back to
    Normal form at once. She’s cancelled for about 6 seconds: her gem icon shows a lock
    and a countdown, and she can’t change form until it ends.
 4. Avoiding it: jumping over the wave avoids it completely. It’s low enough to clear with a
    well-timed jump.
 5. After: it overheats for about 45 frames, steam pouring from its back.

It only uses the wave when Reina is in an elemental form. It uses it most against Magnetic
and Storm, the forms that hurt it most. The wave has a long cooldown (see Balance
numbers).


How the AI picks its moves
It’s a methodical hunter. After each move it checks four conditions in order and uses the
first that fits, so its choices are readable once the player knows them.





hunter AI · four checks in priority order

  • Cancel first: it always cancels her powers if it can. It weights Magnetic and Storm
     forms highest, and if she’s charging its overload meter (see Reina’s options) it cancels
     immediately.
  • Grenade at mid range: it opens its chest only when she’s 140–400 px away, so the
     throw has room to land.
  • Sword up close: most of the fight is sword pressure, because it wants her in close.
  • Never idle: when nothing else fits, it closes in. It doesn’t wait or retreat, so it always
     feels like it’s hunting her.


Reina’s options
Magnetic and Storm are her best tools, which is exactly why it cancels them. Fire and Ice
barely work, and Normal form is a slow but reliable fallback.


 Form            Damage        What it does

 Magnetic        1.25×         Pulls it off balance and catches its grenades
                               (below)





 Form         Damage     What it does

 Storm        1.25×      Fills its overload meter (below)

 Earth        1×         Normal damage. A heavy Earth hit staggers it.

 Normal       0.6×       Its armour resists physical hits, but its weak spots
                         take full damage (below)

 Ice          0.2×       Almost useless, except for her Ice unique
                         technique (below)

 Fire         0.2×       Almost useless



Magnetism
 • Pull: Magnetic attacks drag it towards her, interrupting its sword combo and leaving it
   off balance for about 40 frames.
 • Catch the grenade: in Magnetic form she can catch a grenade in the air or on the
   ground before it goes off, then throw it back. If it bursts by the hunter, its sensors are
   scrambled: it’s stunned for about 3 seconds, then swings in the wrong direction for a
   few seconds after. This only works if it hasn’t cancelled her form.


Electrical overload
 • Storm hits fill an overload meter, shown as crackling lights across its plating. About 8
   Storm hits fill it.
 • When it’s full, the hunter overloads: it locks up, sparking, for about 4 seconds, and
   takes double damage.
 • The meter drains slowly if she stops. A cancel wave doesn’t empty it, so switching to
   Storm again after the cancel ends keeps her progress.


Ice unique technique
 • Her Ice unique technique freezes its legs in place for about 2 seconds before it breaks
   free, with a crack of ice.
 • While frozen it can’t advance or dodge, but can still swing at close range. She should
   hit it from a distance, or behind.
 • Ice’s normal attacks do little damage.





Normal form and weak spots
When it cancels her powers, physical attacks are her only option. They’re weak against its
armour, but its weak spots make them count:

 • The open chest: while its chest is open for a grenade, the core takes full damage (1×)
    and a hit closes the panels, cancelling the throw.
 • Vents after heat: after a sword combo or a cancel wave, the open vents on its back
    take full damage.
 • Perfect guard: staggers it, and the next hit does full damage.
That keeps the cancelled seconds tense but not hopeless.


Scheduled appearances and warning signs
The hunter arrives on a hidden timer with a random window, and a three-stage build-up
warns the player it’s coming. The player always knows it’s getting close, but never exactly
when it will arrive.


The timer
 • First encounter: scripted in Frostspire, as its story introduction.
 • After that: a hidden timer picks a random moment 8–14 minutes of play after the last
    encounter. It counts only time spent playing in levels, not menus, cutscenes or the
    map.
 • Minimum gap: never less than 8 minutes between encounters.

Where it’s allowed to appear
When the timer runs out, it waits for the next safe moment. It never appears:

 • in a boss fight, a chase, underwater, or a platforming section over a drop;
 • within 30 seconds of Reina respawning at a checkpoint;
 • when Reina is below 25% health (it waits until she’s healed or rested).
It arrives at the next open stretch of ground or the start of the next fight section, by
cutting through a wall, dropping from above or stepping out of a snowstorm, depending
on the level.





Warning signs
The signs build in three stages over the last 1–3 minutes before it appears. Each stage
lasts a random length, so the player can’t count down exactly.


 Stage         When                           Signs

 1. Distant    About 1–3 minutes before       Faint radio static crackles in the music. A small
                                              signal icon by Reina’s health bar pulses grey.

 2. Closer     About 40–90 seconds            A red scanning light sweeps across the
               before                         background. A scout drone sometimes flies
                                              past in the distance. Scorch marks or footprints
                                              appear. The icon pulses orange.

 3.            About 15–30 seconds            Heavy metallic footsteps echo. The music drops
 Imminent      before                         to a low pulse. Reina looks around, wary. The
                                              icon turns red.


Keeping it unpredictable:

 • False alarms: about 1 time in 4, stage 2 is only a scout drone passing. The signs fade,
     and the timer adds 1–2 minutes.
 • Destroying the drone: if Reina hits the scout drone with an arrow, the hunter is
     delayed by about 2 minutes. That gives players some control.
 • Variable stages: stage lengths are random within their ranges, and stage 3 can be
     short.

It also says something in text when it arrives, such as “Target located.” Each time, it’s
colder and more determined.


Encounters and the final form
The hunter returns four times in its standard form, a little sharper each time, then comes
back rebuilt for a final fight. Only the final form can be destroyed.


 Encounter     Where                         What’s new                                  Health

 1             Frostspire (scripted)         Sword combo, grenade combo, cancel          120
                                             wave (at most once per fight)





 Encounter      Where                        What’s new                                Health

 2              Anywhere after               Cancel wave on a normal cooldown.         140
                Frostspire                   Sword combos up to 4 slashes.

 3              Anywhere                     Adapts: takes 20% less damage from        160
                                             the form she used most against it last
                                             time. This pushes players to vary their
                                             forms.

 4              Anywhere                     Can throw two grenades in a row.          180
                                             Faster dash. More likely to join other
                                             fights (see below).

 5: final       Anywhere, with a longer      Rebuilt and upgraded (below)              300
 form           warning



Defeat in encounters 1–4
 1. It drops to one knee, its sword flickers out, and it sparks and fizzes with its visor
    dimming.
 2. After about 3 seconds, it says “Mission… incomplete”, fires a grappling line upward
    and is pulled away, or limps off out of sight.
 3. It drops a little scrap: a reward and a reminder that it’ll be back.

It’s never destroyed in these fights, so players know to expect it again.


Final form
After its fourth defeat, it’s rebuilt into a heavier, more dangerous machine.

 • Look: taller and broader, with heavier armour, its patched plates replaced by new
     ones, and red lights instead of blue. Two laser blades, one on each forearm.
 • Warning: stage 3 of the warning signs is longer and louder: the ground shakes and it
     announces itself (“Final protocol engaged.”).
 • Twin-blade combos: up to 6 slashes alternating blades.
 • Cancel burst: its cancel wave travels as two waves, a low one and then a higher one,
     so the player must jump the first and dodge the second.
 • Jet dash: it dashes across the screen to close distance and can follow straight into a
     combo.





 • Self-repair (once): at 50% health it kneels and repairs itself for about 3 seconds,
    regaining 15% health. Hitting its open chest during the repair stops it.
 • Destruction: at 0% it staggers, sparks and explodes in a big blast. It’s gone for good,
    and the warning signs never return.

Reward idea: its core gives Reina a permanent upgrade, such as shorter cancel effects
from any future enemies, or a new Magnetic technique.


Joining other fights
The hunter is most dangerous when it arrives during a fight with other enemies, but some
limits keep that tough rather than unfair.

How often: about 25% of its appearances in encounters 2 and 3 happen during a fight
with other enemies, and about 50% in encounter 4 and the final form. Otherwise it waits
for an empty stretch.

Limits:

 • At most 2 other enemies can be on the screen when it arrives. If there are more, it
    waits until some are defeated.
 • Never with a mini-boss or another enemy that grabs or holds Reina.
 • No stacked grabs: it doesn’t start the grenade combo while another enemy is
    attacking her, and other enemies don’t grab her while she’s knocked down by its
    sweep.
 • Cancel wave timing: it doesn’t use the cancel wave in the first 5 seconds after
    arriving, so the player has time to adjust.
 • Shared attack slots: other enemies attack less often while it’s attacking, about one
    attack per enemy every 2 seconds.

Other enemies and its moves:

 • Its grenade flash disorients other enemies within its range too, so a clever player can
    turn it against them.
 • Its laser sword can hit other enemies who get in the way.
 • Magnetic grenade throwbacks stun every enemy in the burst.
If Reina loses: she respawns at the last checkpoint and the hunter isn’t there. It returns
after a shorter timer, 3–5 minutes, with its health restored. The lost fight doesn’t count
towards its four encounters. This shorter timer is the only exception to the 8-minute





minimum.


Balance numbers
Start from these numbers and tune them in play. Damage is out of Reina’s 100 health, and
times are frames at 60 per second.


 Move             Damage                    Tell                Cooldown

 Sword slash      5 (1 through a guard)     8                   –
 (each)

 Grenade flash    none; disorients for 90   chest opens 20,     12 seconds
                                            grenade beeps 40

 Sweep slice      12 + knockdown            dash                after a grenade

 Downward         18                        24                  after a sweep
 chop

 Cancel wave      none; cancels form for    30                  20 seconds (once per
                  360 (6 seconds)                               fight in encounter 1)

 Final form jet   8                         12                  6 seconds
 dash


Openings:





 Opening                        Length    Damage taken

 Vents after a sword combo      30        full (1×) on its back

 Overheat after a cancel wave   45        full on its back

 Open chest during a grenade    20 + 40   full on its core

 Magnetic pull off balance      40        form multiplier

 Returned grenade stun          180       form multiplier

 Overload lock-up               240       double

 Ice leg freeze                 120       form multiplier

 Perfect guard stagger          40        full on the next hit


Balance targets:

 • A skilled player beats an encounter in about 60–90 seconds; an average player in
   about 2–3 minutes.
 • No combo of its attacks takes more than about 35% of Reina’s health. The grenade
   combo (sweep and chop) is the most it can do in one go, at 30.
 • A cancelled Reina in Normal form should still be able to deal about a quarter of its
   health during the 6 seconds by using its weak spots.
 • Health per encounter: 120, 140, 160, 180, then 300 for the final form.


Art groups and build steps for GT’s AI
The hunter needs its own module, a game-wide scheduler, two sets of art (standard and
final form), and paired art for the takedown.

Art groups: follow ART-PIPELINE.md for each one: 12 or more drawings per move, one
scale, a manifest, and paired art where both characters are in contact.


 Group                                       What to draw

 H1 Movement                                 idle with scanning visor, walk, dash, turn, arrival
                                             (cut through a wall, drop, step out of snow)

 H2 Sword                                    draw blade, 4 slash types, vent heat





 Group                                     What to draw

 H3 Grenade                                chest opens, throw, chest closes, hit in the
                                           chest

 H4 Takedown (paired, each of Reina’s 6    sweep slice knocking her down, downward
 forms)                                    chop on her, her roll away

 H5 Cancel wave                            plant and charge, release, overheat with steam

 H6 Reactions                              hurt, Magnetic pull, scrambled sensors,
                                           overload lock-up, ice-frozen legs, perfect-
                                           guard stagger

 H7 Defeat                                 drop to one knee, fizz and spark, grapple-line
                                           exit, limp away

 H8 Final form                             everything above redrawn for the larger body
                                           with twin blades, plus jet dash, double cancel
                                           wave, self-repair and the explosion

 H9 Repairs                                patched welds and plates that build up over
                                           encounters 2–4

 H10 Reina                                 disoriented stance, cancelled pose with the
                                           gem lock, catching and throwing a grenade in
                                           Magnetic form

 H11 Effects                               laser blade glow and trails, grenade beep and
                                           flash, cancel ring, overload lights, scanning
                                           light, scout drone, scorch marks, sparks and
                                           smoke


Build steps:

 1. Save these rules as art-briefs/hunter-machine.md and add it to tools/enemy-
    roster.json (“where”: “Frostspire onwards, on a schedule”).
 2. Create dist/hunter-machine.js with its state machine, the move choice from “How
    the AI picks its moves”, and the per-encounter settings.
 3. Add a game-wide hunter scheduler that persists in the save: encounter count, timer,
    the next allowed appearance, adapted form, and whether it’s destroyed.
 4. Add the three-stage warning signs, false alarms and the scout drone delay.





 5. Add Reina’s cancelled state (gem lock and countdown), the disoriented state, and the
    takedown with its roll-away.
 6. Add the affinities: Magnetic pull and grenade catch, Storm overload meter, Ice leg
   freeze, weak spots, and the Fire and Ice resistances.
 7. Add the defeat exits for encounters 1–4, then the final form with its new moves and
    the permanent destruction.
 8. Add the rules for joining other fights.
 9. Draw the art groups, starting with H1, H2 and H5 so encounter 1 is playable. Run
    python3 tools/check-sprite-sheet.py on each manifest.
10. Add tests:
     ◦ the scheduler never spawns it in a boss fight, a chase, underwater, or within 30
       seconds of a respawn;
     ◦ the gap between encounters is at least 8 minutes (except after a loss);
     ◦ jumping over the cancel wave avoids it, and the cancel lasts 6 seconds;
     ◦ a Magnetic grenade catch only works when she isn’t cancelled;
     ◦ the overload meter survives a cancel;
     ◦ encounters 1–4 end in the kneel-and-fizz exit, and only the final form explodes;
     ◦ after the final form it never spawns again.
11. Run node --test tests/*.test.cjs , play an encounter in every form, push a branch
    and give GT a playtest link. Don’t merge into main until GT approves.





