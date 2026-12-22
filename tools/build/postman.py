#!/usr/bin/env python3
"""
Dress the postman in khaki.

    node --env-file=.env tools/fetch/sketchfab.js 58027d132f814952adc9c8a9ee09d8b1 realpostman 1.72
    .tts/venv/bin/python tools/build/postman.py raw/realpostman
    npm run content:std realpostman

There is no free, realistic postman on Sketchfab: the ones there are cartoon characters
from television. An Indian postman is known by his khaki uniform, so this takes a
realistic man of the same family as the lesson's other people ("Indian Man In Party
Wear" by Nodeaxis Interactive, CC-BY: a green shirt and grey trousers) and dyes his
clothes khaki. Only the colour changes: the folds and the shading painted into the
cloth are kept, the shoes and the belt stay black, and the skin is another picture that
this does not touch.

The download is kept as outfit_baseColor.orig.jpeg beside the picture this writes, and
the script always starts from that copy.

Needs numpy and Pillow, which the voice tools' Python already has (.tts/venv).
"""
import os, shutil, sys
import numpy as np
from PIL import Image

folder = sys.argv[1] if len(sys.argv) > 1 else 'raw/realpostman'
picture = os.path.join(folder, 'textures', 'outfit_baseColor.jpeg')
orig = os.path.join(folder, 'textures', 'outfit_baseColor.orig.jpeg')
if not os.path.exists(orig):
    shutil.copyfile(picture, orig)

# The khaki of a postman's shirt, and his trousers a shade darker so the two can be told apart.
SHIRT = np.array([200, 170, 112], dtype=np.float32)
TROUSERS = np.array([172, 144, 92], dtype=np.float32)

rgb = np.asarray(Image.open(orig).convert('RGB')).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
light = 0.299 * r + 0.587 * g + 0.114 * b
spread = rgb.max(axis=-1) - rgb.min(axis=-1)

# The shoes and the belt are black, their trim nearly white: both are left as they are.
cloth = (light > 45) & (light < 175)
shirt = cloth & (g > r + 6) & (g > b + 4)          # the green shirt
trousers = cloth & ~shirt & (spread < 22)          # the grey trousers

out = rgb.copy()
for mask, colour in ((shirt, SHIRT), (trousers, TROUSERS)):
    if not mask.any():
        continue
    middle = float(np.median(light[mask]))
    shade = np.clip(light[mask] / middle, 0.45, 1.5)[:, None]
    out[mask] = np.clip(colour[None, :] * shade, 0, 255)

Image.fromarray(out.astype(np.uint8)).save(picture, quality=92)
print(f'{picture}: shirt {int(shirt.sum())} points and trousers {int(trousers.sum())} points dyed khaki')
