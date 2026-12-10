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

Synced with the Sunny Glade Ringo Oni combat update, source commit `aee9a46c4f0a87f5e2c0bc7c9705f5ba5c3f4adc`.
