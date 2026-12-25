#!/usr/bin/env python3
"""Build the Battle Elf Warrior's disarmed (sword-less) sheets from the armed ones.

Reina's magnetism can rip the warrior's sword away. The disarmed sheets reuse the
approved drawings with the blade and hilt removed, so scale, baseline and timing
match the armed moves exactly. Run from the repository root:

    python3 tools/build-battle-elf-bare.py

It writes <move>-bare.png next to each armed sheet and adds "<move>Bare" entries
to the manifest. Counter and Swipe are sword attacks, so they have no bare sheet.
"""
import json
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent / 'dist/assets/battle-elf-warrior'
MOVES = ['guard', 'walk', 'block', 'bash', 'turn', 'tired', 'hit', 'defeat']


def strip_cell(cell):
    a = cell[:, :, 3]
    bgr = cell[:, :, :3].astype(np.int16)
    solid = (a > 40).astype(np.uint8)
    opened = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    thin = (solid > 0) & (opened == 0)
    mx, mn = bgr.max(2), bgr.min(2)
    grey = ((mx - mn) < 38) & (mx > 70)
    cand = cv2.dilate((thin & grey).astype(np.uint8), np.ones((3, 3), np.uint8)) & solid
    n, lab, st, _ = cv2.connectedComponentsWithStats(cand, 8)
    blade = np.zeros_like(cand)
    for i in range(1, n):
        _, _, w, h, area = st[i]
        if max(w, h) >= 55 and area >= 120:
            blade[lab == i] = 1
    kill = np.zeros(a.shape, bool)
    if blade.any():
        blade = cv2.dilate(blade, np.ones((5, 5), np.uint8)) & (thin.astype(np.uint8) | blade)
        ys, xs = np.nonzero(opened)
        cx, cy = xs.mean(), ys.mean()
        by, bx = np.nonzero(blade)
        j = ((bx - cx) ** 2 + (by - cy) ** 2).argmin()
        hx, hy = bx[j], by[j]
        b, g, r = bgr[:, :, 0], bgr[:, :, 1], bgr[:, :, 2]
        gold = (r > 120) & (g > 80) & (r - b > 45) & (r >= g)
        yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
        near = ((xx - hx) ** 2 + (yy - hy) ** 2) < 26 ** 2
        hilt = near & (gold | grey) & (solid > 0) & ~(cv2.erode(opened, np.ones((9, 9), np.uint8)) > 0)
        kill |= (blade > 0) | hilt
    # A sword planted upright in front of the legs (defeat kneel) isn't thin
    # against the body, so look for a tall, narrow steel strip below the waist.
    steel = ((mx - mn) < 40) & (mx > 95) & (a > 40) & ~kill
    steel[:215] = False
    n, lab, st, _ = cv2.connectedComponentsWithStats(steel.astype(np.uint8), 8)
    upright = np.zeros(a.shape, bool)
    for i in range(1, n):
        _, _, w, h, _ = st[i]
        if h >= 30 and w <= 30:
            m = cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            upright |= m & (np.abs(bgr[:, :, 2] - bgr[:, :, 0]) < 60)
    out = cell.copy()
    if upright.any():
        rest = ((a > 40) & ~upright & ~kill).astype(np.uint8)
        inside = cv2.morphologyEx(rest, cv2.MORPH_CLOSE, np.ones((1, 21), np.uint8)) > 0
        fill = upright & inside
        colour = cv2.inpaint(cell[:, :, :3], upright.astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
        out[fill, :3] = colour[fill]
        out[fill, 3] = 255
        out[upright & ~inside, 3] = 0
    out[kill, 3] = 0
    return out


def main():
    manifest_path = ROOT / 'manifest.json'
    m = json.loads(manifest_path.read_text())
    cw, ch = m['cell']
    for name in MOVES:
        move = m['moves'][name]
        img = cv2.imread(str(ROOT / move['file']), cv2.IMREAD_UNCHANGED)
        out = img.copy()
        for i in range(move['frames']):
            r, c = divmod(i, move['cols'])
            box = np.s_[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
            out[box] = strip_cell(img[box])
        file = name + '-bare.png'
        cv2.imwrite(str(ROOT / file), out)
        m['moves'][name + 'Bare'] = {k: v for k, v in move.items() if k != 'file'} | {'file': file}
        print('wrote', file)
    manifest_path.write_text(json.dumps(m, indent=2) + '\n')


if __name__ == '__main__':
    main()
