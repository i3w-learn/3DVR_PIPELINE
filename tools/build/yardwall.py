#!/usr/bin/env python3
"""
Build a length of courtyard wall: plastered brick, lime-washed yellow, with a band of red
ochre along the foot and a red coping on top, as the wall round a village house is.

    .tts/venv/bin/python tools/build/yardwall.py raw/realyardwall
    npm run content:std realyardwall

    .tts/venv/bin/python tools/build/yardwall.py raw/realmudwall mud
    npm run content:std realmudwall

A second word after the folder picks the paint. With none it is the yellow lime wash of a
town house; `mud` is the wall of a village yard: mud plaster, a dark band of geru (red
earth) along the foot and on the coping, and a white line of lime between.

The walls on Sketchfab are ruins, castle walls or brick garden walls from another country.
The wall of an Indian courtyard is a plain painted thing, so it is made here, and what
makes it read as real is in the paint: the wash is uneven, rain has run down it from under
the coping, damp has darkened the foot, and there are a few hairline cracks.

  the length   six metres of wall 2.1 m high, with a pillar at its left end, so lengths
               set end to end have a pillar every six metres.

It writes scene.gltf, scene.bin and one picture into the folder named. Needs numpy and
Pillow, which the voice tools' Python already has (.tts/venv).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1]
# The wash, the band along the foot (and the coping), and the brushed line between them.
PAINT = {
    'lime': ('#f3d27a', '#a8432a', '#f7efe0'),
    'mud': ('#c69a68', '#7d4a2e', '#f1e4cb'),
}[sys.argv[2] if len(sys.argv) > 2 else 'lime']
os.makedirs(os.path.join(out, 'textures'), exist_ok=True)
rng = np.random.default_rng(3)

LONG, HIGH, THICK = 6.0, 2.1, 0.26     # metres
COPING = 0.14                          # how thick the coping is
PILLAR = 0.42                          # the pillar is this square, and stands a little above the wall
W, H = 2048, 768                       # the picture: the top 5/6 is the wall's face, the bottom 1/6 the red coping
FACE = H * 5 // 6
FOOT = 0.46                            # metres of red ochre along the foot


def cloud(cells_x, cells_y, w=W, h=H):
    small = (rng.uniform(0, 1, (cells_y, cells_x)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC), dtype=np.float64) / 255


rgb = lambda text: np.array([int(text[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float64) / 255
ys, xs = np.mgrid[0:H, 0:W]
up = 1 - ys / FACE                                   # 0 at the wall's foot, 1 under the coping

wash, ochre, line = (rgb(text) for text in PAINT)
foot_edge = FOOT / (HIGH - COPING) + (cloud(60, 2) - 0.5) * 0.012       # the brush line wanders a little
colour = np.where((up < foot_edge)[..., None], ochre, wash)
colour = np.where((np.abs(up - foot_edge - 0.012) < 0.008)[..., None], line, colour)

# The wash went on in patches, some thicker than others.
colour = colour * (0.90 + 0.14 * cloud(22, 8))[..., None] * (0.96 + 0.06 * cloud(160, 60))[..., None]
# Rain runs down from under the coping in streaks, and damp rises from the ground.
streaks = np.clip(cloud(220, 1) * 1.6 - 0.75, 0, 1) * np.clip((up - 0.45) / 0.55, 0, 1) ** 1.5
damp = np.clip(1 - up / 0.2, 0, 1) ** 1.5 * (0.5 + 0.5 * cloud(40, 4))
colour *= (1 - 0.30 * streaks - 0.30 * damp)[..., None]
# A few hairline cracks.
cracks = Image.new('L', (W, H), 0); pen = ImageDraw.Draw(cracks)
for _ in range(9):
    x, y = rng.uniform(0, W), rng.uniform(0, FACE * 0.8)
    for _ in range(int(rng.uniform(8, 22))):
        nx, ny = x + rng.normal(0, 10), y + rng.uniform(4, 16)
        pen.line([(x, y), (nx, ny)], fill=255, width=1); x, y = nx, ny
cracks = np.asarray(cracks.filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float64) / 255
colour *= (1 - 0.45 * cracks)[..., None]
# Plaster is never smooth: a fine grain all over.
colour *= (0.97 + 0.06 * rng.uniform(0, 1, (H, W)))[..., None]

# The coping's strip: red ochre, weathered paler along its top edge.
strip = ochre * (0.88 + 0.2 * cloud(50, 6))[..., None] * (0.96 + 0.08 * rng.uniform(0, 1, (H, W)))[..., None]
colour = np.where((ys >= FACE)[..., None], strip, colour)
Image.fromarray((np.clip(colour, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'wall_baseColor.png'))


# ---------------------------------------------------------------- the boxes

pos, uv, idx = [], [], []
V_FACE, V_STRIP = (0.0, 5 / 6), (5 / 6 + 0.02, 1.0 - 0.02)      # which rows of the picture a box's sides take


def box(x0, x1, y0, y1, z0, z1, u, v_rows, tall):
    """A box whose four sides and top are painted from columns `u` of the picture; `tall` is the height those rows stand for."""
    v_top, v_bottom = v_rows
    rows = lambda y: v_bottom - (v_bottom - v_top) * (y / tall)        # the picture's row for a height above the ground
    def face(corners, us):
        first = len(pos)
        for (x, y, z), uu in zip(corners, us):
            pos.append([x, y, z]); uv.append([uu, rows(min(y, tall))])
        idx.extend([first, first + 1, first + 2, first, first + 2, first + 3])
    u0, u1 = u
    thin = u0 + (u1 - u0) * min(1.0, (z1 - z0) / max(x1 - x0, 1e-6))
    face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], [u0, u1, u1, u0])            # front
    face([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], [u0, u1, u1, u0])            # back
    face([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], [u0, thin, thin, u0])        # right end
    face([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], [u0, thin, thin, u0])        # left end
    first = len(pos)                                                                           # top
    for (x, z), uu in zip([(x0, z1), (x1, z1), (x1, z0), (x0, z0)], [u0, u1, u1, u0]):
        pos.append([x, y1, z]); uv.append([uu, (V_STRIP[0] + V_STRIP[1]) / 2])
    idx.extend([first, first + 1, first + 2, first, first + 2, first + 3])


body = HIGH - COPING
box(-LONG / 2, LONG / 2, 0, body, -THICK / 2, THICK / 2, (0, 1), V_FACE, body)                                        # the wall
box(-LONG / 2, LONG / 2, body, HIGH, -THICK / 2 - 0.06, THICK / 2 + 0.06, (0, 1), (V_STRIP[1], V_STRIP[0]), HIGH)     # its coping
box(-LONG / 2 - PILLAR / 2, -LONG / 2 + PILLAR / 2, 0, body + 0.1, -PILLAR / 2, PILLAR / 2, (0.02, 0.09), V_FACE, body)   # the pillar
box(-LONG / 2 - PILLAR / 2 - 0.05, -LONG / 2 + PILLAR / 2 + 0.05, body + 0.1, HIGH + 0.2, -PILLAR / 2 - 0.05, PILLAR / 2 + 0.05,
    (0.02, 0.09), (V_STRIP[1], V_STRIP[0]), HIGH + 0.2)                                                               # its cap

parts = [np.asarray(pos, dtype=np.float32), np.asarray(uv, dtype=np.float32), np.asarray(idx, dtype=np.uint32)]
views, accessors, blob = [], [], b''
for k, part in enumerate(parts):
    is_index = part.dtype == np.uint32
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': part.nbytes, 'target': 34963 if is_index else 34962})
    accessor = {'bufferView': k, 'componentType': 5125 if is_index else 5126, 'count': int(part.size if is_index else len(part)),
                'type': 'SCALAR' if is_index else ('VEC3' if part.shape[1] == 3 else 'VEC2')}
    if not is_index and part.shape[1] == 3: accessor.update(min=part.min(0).tolist(), max=part.max(0).tolist())
    accessors.append(accessor); blob += part.tobytes()
open(os.path.join(out, 'scene.bin'), 'wb').write(blob)

gltf = {
    'asset': {'version': '2.0', 'generator': 'tools/build/yardwall.py'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'yardwall', 'mesh': 0}],
    'meshes': [{'name': 'yardwall', 'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2, 'material': 0}]}],
    'materials': [{'name': 'plaster', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.95}}],
    'textures': [{'source': 0, 'sampler': 0}],
    'samplers': [{'wrapS': 33071, 'wrapT': 33071, 'magFilter': 9729, 'minFilter': 9987}],
    'images': [{'uri': 'textures/wall_baseColor.png'}],
    'buffers': [{'uri': 'scene.bin', 'byteLength': len(blob)}], 'bufferViews': views, 'accessors': accessors,
}
json.dump(gltf, open(os.path.join(out, 'scene.gltf'), 'w'))
print(f'{out}: {len(idx) // 3} triangles')
