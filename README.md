# Trouble in Torraine

Sunny Glade is the current playable build. It includes Woodland Entrance, Streamside Clearing, and Sunmirror Lake.

## Run locally

Open `dist/index.html` in a browser with the `dist/assets/` directory alongside it. For localhost playback, run `python3 -m http.server 8000`, then open `http://localhost:8000/dist/`.

## Project files

- `dist/index.html` contains the game, stage data, and UI.
- `dist/assets/` contains the current sprite and scenery bundles. The original image bytes are preserved.
- `src/elemental-effects.js` contains the source renderer for elemental auras and effects.
- `tools/build-elemental-effects.cjs` updates the elemental renderer in the playable build.
- `tests/sunny-glade.test.cjs` covers gameplay. Run `node --test tests/*.test.cjs`.
- `ELEMENTAL-EFFECTS.md` documents the current visual requirements.

Imported from Sunny Glade source commit `3ed6be00b2ce50613d3772a6506ec2bff060d25e`.
