#!/usr/bin/env python3
"""Build small cover thumbnails (public/covers) from the page-1 previews
(public/previews) and refresh src/data/coverIds.json.

Some previews are a full print spread (back cover, spine, front cover) instead
of the front cover alone. Those are cut down to the front cover, in place, so
both the preview and the small cover show the book as it looks on a shelf.

Run from the repo root after adding or changing previews:
    python3 scripts/buildCovers.py
Requires Pillow.
"""
import json
import os

from PIL import Image

SRC, DST, WIDTH = 'public/previews', 'public/covers', 240

# A spread is wider than tall; the front cover is its right half, after the spine.
FRONT_FROM, EDGE = 0.515, 0.012


def front_cover(im):
    """Return the front cover of a spread, or None when `im` is already one."""
    if im.width <= im.height:
        return None
    edge_x, edge_y = round(im.width * EDGE), round(im.height * EDGE)
    return im.crop((round(im.width * FRONT_FROM), edge_y, im.width - edge_x, im.height - edge_y))


os.makedirs(DST, exist_ok=True)
ids, cropped = [], 0
for name in sorted(os.listdir(SRC)):
    if not name.endswith('.jpg'):
        continue
    im = Image.open(os.path.join(SRC, name)).convert('RGB')
    front = front_cover(im)
    if front is not None:
        im = front
        im.save(os.path.join(SRC, name), 'JPEG', quality=88, optimize=True, progressive=True)
        cropped += 1
    height = round(im.height * WIDTH / im.width)
    im.resize((WIDTH, height), Image.LANCZOS).save(
        os.path.join(DST, name), 'JPEG', quality=70, optimize=True, progressive=True)
    ids.append(name[:-4])

with open('src/data/coverIds.json', 'w') as fh:
    json.dump(sorted(ids, key=int), fh)
print(f'{len(ids)} covers written to {DST}, {cropped} spreads cut down to the front cover')
