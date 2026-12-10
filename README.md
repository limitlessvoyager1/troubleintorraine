# Trouble in Torraine

Sunny Glade is the current playable build. It includes Woodland Entrance, Streamside Clearing, and Sunmirror Lake.

## Run locally

Open `dist/index.html` in a browser with all of `dist/` available. For localhost playback, run `python3 -m http.server 8000`, then open `http://localhost:8000/dist/`.

## Project files

- `dist/index.html` contains the game, stage data, and UI.
- `dist/assets/` contains sprite and scenery bundles. New gameplay assets also live directly in `dist/`. The original image bytes are preserved.
- `src/elemental-effects.js` contains the source renderer for elemental auras and effects.
- `tools/build-elemental-effects.cjs` updates the elemental renderer in the playable build.
- `tests/sunny-glade.test.cjs` covers gameplay. Run `node --test tests/*.test.cjs`.
- `ELEMENTAL-EFFECTS.md` documents the current visual requirements.

Synced with Sunny Glade build **100**, source commit `02203f3b7a8a7afaaab95fae1a258037ae50b8b4`.
