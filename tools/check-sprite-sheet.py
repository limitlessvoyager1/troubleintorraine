#!/usr/bin/env python3
"""Check a creature's sprite sheets against ART-PIPELINE.md before committing them.

Usage:  python3 tools/check-sprite-sheet.py dist/assets/frost-bear/manifest.json

Needs Pillow (pip install pillow). Prints one line per problem and exits 1 if any
rule is broken, so the art can be fixed before it reaches the game.
"""
import json, sys, base64, io, math
from pathlib import Path

try:
    from PIL import Image, ImageChops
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
    centered = m.get('pivot') == 'center' or m.get('grounded') is False
    baseline, center_x, idle_h = m.get('baseline', cell_h // 2), m.get('centerX', cell_w // 2), m.get('idleHeight')
    problems, idle_heights = [], []
    moves = []
    for name, move in m['moves'].items():
        # Underwater Reina's head is the scale anchor for every pose. Measurements
        # are artist-reviewed estimates, not inferred from the full silhouette.
        if m.get('headHeightTarget') is not None:
            review = move.get('headScaleReview', {})
            before, scales = review.get('estimatedBefore'), review.get('appliedScale')
            bounds = m.get('headHeightTolerance', [27, 31])
            if not (review.get('target') == m['headHeightTarget'] and isinstance(before, list) and isinstance(scales, list)
                    and len(before) == len(scales) == move['frames']):
                problems.append(f'{name}: head-scale review needs one estimated crown-to-chin measurement and applied scale per drawing')
            else:
                for i, (h, scale) in enumerate(zip(before, scales)):
                    if not isinstance(h, (int,float)) or not isinstance(scale, (int,float)) or h <= 0 or scale <= 0 or not bounds[0] <= h*scale <= bounds[1]:
                        problems.append(f'{name} frame {i}: reviewed head height outside {bounds[0]}–{bounds[1]}px')
        need = MIN_SHORT if move.get('short') else MIN_FRAMES
        if move['frames'] < need:
            problems.append(f'{name}: {move["frames"]} drawings, needs at least {need}')
        if 'fxPivot' in move:
            pivot = move['fxPivot']
            cell = move.get('fxCell', [cell_w, cell_h])
            if not (move.get('fx') or move.get('fxPages')) or not isinstance(pivot, list) or len(pivot) != 2 or not isinstance(cell, list) or len(cell) != 2 or any(not isinstance(v, (int, float)) or not isinstance(size, (int, float)) or not 0 <= v < size for v, size in zip(pivot, cell)):
                problems.append(f'{name}: fxPivot must be inside the effects cell')
        if move.get('fx'):
            fxmove = dict(move, _fx=True)
            moves.append((name + ' effects', fxmove, path.parent / move['fx']))
        if 'fxPages' in move:
            pages = move['fxPages']
            if move.get('fx') or not isinstance(pages, list) or not pages:
                problems.append(f'{name}: use either a single fx sheet or nonempty fxPages')
            else:
                total = 0
                for j, page in enumerate(pages):
                    if not isinstance(page, dict) or not isinstance(page.get('frames'), int) or page['frames'] < 1 or not isinstance(page.get('cols'), int) or page['cols'] < 1 or not isinstance(page.get('file'), str) or not page['file']:
                        problems.append(f'{name}: invalid effects page {j + 1}')
                        continue
                    total += page['frames']
                    fxmove = dict(move, _fx=True, _fxpage=True, frames=page['frames'], cols=page['cols'])
                    moves.append((f'{name} effects page {j + 1}', fxmove, path.parent / page['file']))
                if total != move['frames']:
                    problems.append(f'{name}: fxPages cover {total} drawings, expected {move["frames"]}')
        # Submerged grabs use the single Water suit. Still check the full
        # sheet, including every cell, just as for each land variant.
        if move.get('paired') and move.get('reinaForm') == 'water':
            if not centered or m.get('grounded') is not False or m.get('pivot') != 'center':
                problems.append(f'{name}: Water suit pairs require a floating, centered manifest')
            if '{form}' in move['file'] or not move['file'].endswith('.png'):
                problems.append(f'{name}: Water suit pairs need a single PNG')
            if not isinstance(move.get('reinaX'), (int, float)) or not 0 <= move['reinaX'] < move.get('cell', m['cell'])[0]:
                problems.append(f'{name}: Water suit pair needs reinaX inside the cell')
        elif move.get('paired') and '{form}' not in move['file']:
            problems.append(f'{name}: paired art needs one sheet per Reina form; name it like "{name}-{{form}}.png"')
        files = [move['file'].replace('{form}', f) for f in FORMS] if '{form}' in move['file'] else [move['file']]
        moves += [(name if len(files) == 1 else f'{name} ({f})', move, path.parent / f) for f in files]
    # Independent projectile grids use their own cell and pivot, not the
    # character's scale check or grounded baseline. Each is a short animation.
    for name, move in m.get('projectiles', {}).items():
        if move['frames'] < MIN_SHORT:
            problems.append(f'{name}: {move["frames"]} drawings, needs at least {MIN_SHORT}')
        cell = move.get('cell')
        pivot = move.get('pivot')
        if not isinstance(cell, list) or len(cell) != 2 or any(not isinstance(v, int) or v <= 0 for v in cell):
            problems.append(f'{name}: projectile requires a positive [width, height] cell')
            continue
        if not isinstance(pivot, list) or len(pivot) != 2 or any(not isinstance(v, (int, float)) or not 0 <= v < size for v, size in zip(pivot, cell)):
            problems.append(f'{name}: projectile pivot must be inside its own cell')
        moves.append((name, dict(move, _projectile=True), path.parent / move['file']))
    for name, move, file in moves:
        if not file.exists():
            problems.append(f'{name}: {file.name} is missing')
            continue
        img = Image.open(io.BytesIO(base64.b64decode(file.read_text()))) if file.suffix == ".b64" else Image.open(file)
        if img.mode != 'RGBA':
            problems.append(f'{name}: {file.name} must be RGBA with a transparent background (it is {img.mode})')
            img = img.convert('RGBA')
        cw, ch = move['cell'] if move.get('_projectile') else move.get('fxCell', [cell_w, cell_h]) if move.get('_fx') else move.get('cell', [cell_w, cell_h])
        frame_baseline = move.get('baseline', baseline)
        frame_center = move.get('centerX', center_x)
        if not move.get('_fx') and not move.get('_projectile') and (not 0 <= frame_baseline < ch or not 0 <= frame_center < cw):
            problems.append(f'{name}: baseline and centerX must be inside the move cell')
            continue
        frames, cols = move['frames'], move.get('cols', 6)
        rows = -(-frames // cols)
        if move.get('_fxpage') and max(cols * cw, rows * ch) > 4096:
            problems.append(f'{name}: effects texture exceeds 4096px')
        if img.size != (cols * cw, rows * ch):
            problems.append(f'{name}: sheet is {img.size[0]}x{img.size[1]}, expected {cols * cw}x{rows * ch} '
                            f'({cols} columns x {rows} rows of {cw}x{ch} cells)')
            continue
        airborne = set(move.get('airborne', []))
        outlines = []
        for i, cell in cell_boxes(img, cw, ch, cols, frames):
            alpha = cell.getchannel('A').point(lambda a: 255 if a > ALPHA else 0)
            box = alpha.getbbox()
            if not box:
                if move.get('_fx'):
                    continue
                problems.append(f'{name} frame {i}: empty cell')
                continue
            x0, y0, x1, y1 = box
            if (m.get('motionCheck') or move.get('motionCheck')) and not move.get('_fx') and not move.get('_projectile'):
                # Tight-cropping removes translation. Binary outlines retain actual limb articulation.
                outlines.append((i, alpha.crop(box)))
            if x0 < EDGE_MARGIN or y0 < EDGE_MARGIN or x1 > cw - EDGE_MARGIN or y1 > ch - EDGE_MARGIN:
                problems.append(f'{name} frame {i}: art touches the cell edge {box}; keep {EDGE_MARGIN}px clear')
            if move.get('_fx') or move.get('_projectile'):
                continue
            if not centered and move.get('slope') is not None:
                # Drawn on a slope: the lowest foot sits on the slope line, which passes
                # through (centerX, slopeAnchor) at `slope` degrees (positive rises right).
                anchor = move.get('slopeAnchor', m.get('slopeAnchor', frame_baseline - 32))
                rise = math.tan(math.radians(move['slope']))
                # For each column, how far its lowest pixel sits below the line (negative = above).
                # Something must touch the line, and nothing may sink below it.
                px = alpha.load()
                depth, at = -10**9, x0
                for x in range(x0, x1):
                    for y in range(y1 - 1, y0 - 1, -1):
                        if px[x, y]:
                            d = y + 1 - (anchor - rise * (x - frame_center))
                            if d > depth:
                                depth, at = d, x
                            break
                if i not in airborne and abs(depth) > FOOT_TOLERANCE + 2:
                    problems.append(f'{name} frame {i}: lowest foot is {depth:+.0f}px from the slope line at x={at} '
                                    f'(feet must sit on the {move["slope"]}° line through ({frame_center}, {anchor}): '
                                    f'none sinking below it, none floating, or list the frame as airborne)')
                if i in airborne and depth > FOOT_TOLERANCE + 2:
                    problems.append(f'{name} frame {i}: airborne frame drops below the slope line')
            elif not centered and i not in airborne and abs(y1 - frame_baseline) > FOOT_TOLERANCE:
                problems.append(f'{name} frame {i}: lowest point is y={y1}, baseline is {frame_baseline} '
                                f'(feet must sit on the baseline, or list the frame as airborne)')
            elif not centered and i in airborne and y1 > frame_baseline + FOOT_TOLERANCE:
                problems.append(f'{name} frame {i}: airborne frame drops below the baseline')
            if not centered and not move.get('shifts') and abs((x0 + x1) / 2 - frame_center) > cw * .2:
                problems.append(f'{name} frame {i}: body centre x={(x0 + x1) / 2:.0f} is far from centreX {frame_center}')
            if not centered and name in ('idle', 'walk') and not move.get('paired'):
                idle_heights.append(y1 - y0)
        if len(outlines) >= MIN_SHORT:
            # Reject translated copies and sequences with virtually identical normalized outlines.
            # Compare at their original scale (no stretching); center crop on a common work canvas.
            masks=[]
            for frame, mask in outlines:
                canvas=Image.new('L',(cw,ch));canvas.paste(mask,((cw-mask.width)//2,(ch-mask.height)//2));masks.append((frame,canvas))
            distinct=[]
            for frame,mask in masks:
                area=mask.histogram()[255]
                for _,prev in distinct:
                    overlap=ImageChops.multiply(mask,prev).histogram()[255]
                    union=area+prev.histogram()[255]-overlap
                    if union and overlap/union >= .987:
                        break
                else:distinct.append((frame,mask))
            if len(distinct) < min(len(outlines), max(MIN_SHORT, round(len(outlines)*.75))):
                problems.append(f'{name}: only {len(distinct)} of {len(outlines)} distinct aligned outlines; translated or near-identical drawings are not animation')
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
