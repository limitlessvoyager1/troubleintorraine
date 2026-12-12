# Trouble in Torraine

The playtest includes Sunny Glade, Sunmirror Lake, Overgrown Ruins, Mirkmire Marsh, the four-screen Treetops level, and Duskrise Cliffs. Mirkmire Marsh includes the Carnivorous Plant and Poisonous Plant encounters.

## Run locally

Open `dist/index.html` in a browser with all of `dist/` available. For localhost playback, run `python3 -m http.server 8000`, then open `http://localhost:8000/dist/`.

Open `dist/?level=treetops&checkpoint=1` from the local server to start Treetops, or choose it from the developer panel. Checkpoint 3 starts the Terror-dactyl encounter in Crown Crossing.

Use the **Duskrise Cliffs** link from the playtest or open `dist/?level=duskrise` from the local server. The Mountain Ram patrols the first shelf in **The Ascent**. The Duskrise Kestrel hunts in **Windcut Traverse** (`dist/?level=duskrise&checkpoint=2`). For testing its elemental reactions with the full combat controls, select **Duskrise Kestrel** under **Practice enemy** in the developer panel.

## Project files

- `dist/index.html` contains the game, stage data, and UI.
- `dist/assets/` holds bundled assets. The game also reads art and gameplay modules directly from `dist/`.
- `src/elemental-effects.js` contains the source renderer for elemental auras and effects.
- `tools/build-elemental-effects.cjs` updates the elemental renderer in the playable build.
- `tests/sunny-glade.test.cjs` covers gameplay. Run `node --test tests/*.test.cjs`.
- `ELEMENTAL-EFFECTS.md` documents the current visual requirements.

Treetops and the Terror-dactyl encounter were synced from playtest build 141.
