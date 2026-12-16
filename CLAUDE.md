# Instructions for AI agents working on Trouble in Torraine

Read these before changing anything in this repository.

1. **Art and animation:** any new or changed character, monster, boss or creature art follows `ART-PIPELINE.md`: 12 or more drawings per move, one scale, feet on one baseline, a manifest per creature, and paired art (both characters drawn together) for grabs and holds. Check sheets with `python3 tools/check-sprite-sheet.py <manifest>` before committing.
2. **Creature briefs:** if `art-briefs/` has a brief for the creature you're working on, follow it as well. Reina's redraw is staged in `art-briefs/reina.md`; her underwater form is in `art-briefs/reina-underwater.md` (do one group per session). Every enemy is listed in `tools/enemy-roster.json`; add new enemies there, and check progress with `python3 tools/audit-enemy-art.py`.
3. **Large files:** never rebuild a file from tool output that may be cut off. Edit `dist/index.html` and other big files with targeted replacements only.
4. **Before committing:** run `node --test tests/*.test.cjs`. All tests must pass, including `tests/file-integrity.test.cjs`, which catches truncated files.
5. **Checking your work:** judge gameplay and animation from the game itself (`dist/index.html?level=<level>&checkpoint=<n>`), not from a separate preview or mock-up.
