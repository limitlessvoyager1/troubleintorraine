#!/usr/bin/env python3
"""Check a creature's sprite sheets against ART-PIPELINE.md before committing them.

Usage:  python3 tools/check-sprite-sheet.py dist/assets/frost-bear/manifest.json

Needs Pillow (pip install pillow). Prints one line per problem and exits 1 if any
rule is broken, so the art can be fixed before it reaches the game.
"""
import json, sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit('Pillow is needed: pip install pillow')

ALPHA = 32          # pixels at or below this alpha count as empty
EDGE_MARGIN = 4     # art must stay this many px inside its cell
FOOT_TOLERANCE = 4  # grounded frames must touch the baseline within this many px
MIN_FRAMES, MIN_SHORT = 12, 6   # every move needs 12 drawings; moves marked "short" need 6
FORMS = ('normal', 'fire', 'ice', 'storm', 'magnetic', 'earth')


def cell_boxes(img, cell_w, cell_h, cols, frames):
    for i in range(frames):
        x, y = (i % cols) * cell_w, (i // cols) * cell_h
        yield i, img.crop((x, y, x + cell_w, y + cell_h))


def check(manifest_path):
    path = Path(manifest_path)
    m = json.loads(path.read_text())
    cell_w, cell_h = m['cell']
    baseline, center_x, idle_h = m['baseline'], m['centerX'], m.get('idleHeight')
    problems, idle_heights = [], []
    moves = []
    for name, move in m['moves'].items():
        need = MIN_SHORT if move.get('short') else MIN_FRAMES
        if move['frames'] < need:
            problems.append(f'{name}: {move["frames"]} drawings, needs at least {need}')
        if move.get('paired') and '{form}' not in move['file']:
            problems.append(f'{name}: paired art needs one sheet per Reina form; name it like "{name}-{{form}}.png"')
        files = [move['file'].replace('{form}', f) for f in FORMS] if '{form}' in move['file'] else [move['file']]
        moves += [(name if len(files) == 1 else f'{name} ({f})', move, path.parent / f) for f in files]
    for name, move, file in moves:
        if not file.exists():
            problems.append(f'{name}: {file.name} is missing')
            continue
        img = Image.open(file)
        if img.mode != 'RGBA':
            problems.append(f'{name}: {file.name} must be RGBA with a transparent background (it is {img.mode})')
            img = img.convert('RGBA')
        frames, cols = move['frames'], move.get('cols', 6)
        rows = -(-frames // cols)
        if img.size != (cols * cell_w, rows * cell_h):
            problems.append(f'{name}: sheet is {img.size[0]}x{img.size[1]}, expected {cols * cell_w}x{rows * cell_h} '
                            f'({cols} columns x {rows} rows of {cell_w}x{cell_h} cells)')
            continue
        airborne = set(move.get('airborne', []))
        for i, cell in cell_boxes(img, cell_w, cell_h, cols, frames):
            alpha = cell.getchannel('A').point(lambda a: 255 if a > ALPHA else 0)
            box = alpha.getbbox()
            if not box:
                problems.append(f'{name} frame {i}: empty cell')
                continue
            x0, y0, x1, y1 = box
            if x0 < EDGE_MARGIN or y0 < EDGE_MARGIN or x1 > cell_w - EDGE_MARGIN or y1 > cell_h - EDGE_MARGIN:
                problems.append(f'{name} frame {i}: art touches the cell edge {box}; keep {EDGE_MARGIN}px clear')
            if i not in airborne and abs(y1 - baseline) > FOOT_TOLERANCE:
                problems.append(f'{name} frame {i}: lowest point is y={y1}, baseline is {baseline} '
                                f'(feet must sit on the baseline, or list the frame as airborne)')
            if i in airborne and y1 > baseline + FOOT_TOLERANCE:
                problems.append(f'{name} frame {i}: airborne frame drops below the baseline')
            if not move.get('shifts') and abs((x0 + x1) / 2 - center_x) > cell_w * .2:
                problems.append(f'{name} frame {i}: body centre x={(x0 + x1) / 2:.0f} is far from centreX {center_x}')
            if name in ('idle', 'walk') and not move.get('paired'):
                idle_heights.append(y1 - y0)
        corner = img.getpixel((0, 0))
        if corner[3] > ALPHA:
            problems.append(f'{name}: top-left pixel is not transparent; remove the background')
    if idle_heights:
        lo, hi = min(idle_heights), max(idle_heights)
        if hi > lo * 1.08:
            problems.append(f'idle/walk heights vary from {lo} to {hi}px; every frame must use one scale')
        if idle_h and not (idle_h * .92 <= sum(idle_heights) / len(idle_heights) <= idle_h * 1.08):
            problems.append(f'idle/walk average height {sum(idle_heights) / len(idle_heights):.0f}px, manifest says {idle_h}px')
    return problems


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    found = check(sys.argv[1])
    for p in found:
        print('FAIL', p)
    print('PASS' if not found else f'{len(found)} problem(s)')
    sys.exit(1 if found else 0)
