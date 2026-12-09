#!/usr/bin/env python3
"""Build small cover thumbnails (public/covers) from the page-1 previews
(public/previews) and refresh src/data/coverIds.json.

Run from the repo root after adding or changing previews:
    python3 scripts/buildCovers.py
Requires Pillow.
"""
import json
import os

from PIL import Image

SRC, DST, WIDTH = 'public/previews', 'public/covers', 240

os.makedirs(DST, exist_ok=True)
ids = []
for name in sorted(os.listdir(SRC)):
    if not name.endswith('.jpg'):
        continue
    im = Image.open(os.path.join(SRC, name)).convert('RGB')
    height = round(im.height * WIDTH / im.width)
    im.resize((WIDTH, height), Image.LANCZOS).save(
        os.path.join(DST, name), 'JPEG', quality=70, optimize=True, progressive=True)
    ids.append(name[:-4])

with open('src/data/coverIds.json', 'w') as fh:
    json.dump(sorted(ids, key=int), fh)
print(f'{len(ids)} covers written to {DST}')
