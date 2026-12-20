# Statue Guardian (Ishimori) — animation overhaul
Overgrown Ruins and single/pair practice. Follow the original December 11
enemy specification; preserve the mossy elven stone body, green bronze sword
and shield, rune glow, guard/kneel/thermal rules, and all five attacks.

Use the 16 recovered December 19 body sheets, each with 12 different drawings:
idle, walk, awakening, three separate slash strokes, thrust, shield bash,
ground bash, stomp, hurt, guard break, kneel, rise, turn, and collapse. Preserve
the detached stones in the collapse sheets. Right-facing transparent 6x2
body atlas, constant registered ground pivot. Normalize source sheet scale by
standing body height, never resize individual moves' drawings independently.

These original source drawings are unarmed; reuse the existing isolated
bronze sword and shield art with per-drawing hand landmarks in the manifest.
Each independently follows its original simulation availability flag; a
shield lost by damage or magnetic pulling never reappears, and the sword
returns only on the existing timer. Keep original effects and player reactions.
The sword grip is composited under the stone fist and angled at the ground
where needed. The shield tracks the forward wrist. These are reconstructed
weapon attachments, not newly generated armed drawings.

Art timing follows actual attack windows, which already include difficulty
and chill modifiers: first horizontal slash, second downward slash, third
upward slash on Hard only. Four inter-hit follow-through ticks share the
unchanged following windup. Ground bash and stomp land on the first active
tick. Kneel descent and held loop play until the existing 30-tick rise.
Stagger and guard break duration follow actual timers. Dormant is awaken
drawing 0. The 60-tick death progresses to debris, then holds the collapsed
pose at the existing remains scale. Keep fallback legacy art on load failure.

Builder: node tools/build-statue-guardian-sheets.cjs <original-library-sheets>
The rig source in tools/statue-guardian-rig.cjs lists manual source-cell
wrist and eye landmarks; the build transforms those with the registered body.
