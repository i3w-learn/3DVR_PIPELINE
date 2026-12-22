#!/usr/bin/env python3
"""
Build a rangoli: a round pattern of coloured powder drawn on a courtyard floor.

    .tts/venv/bin/python tools/build/rangoli.py raw/realrangoli
    npm run content:std realrangoli

Nobody has put a coloured rangoli on Sketchfab under a free licence (the ones there are
white line drawings of kolams). A real rangoli is flat powder on the ground, so it is a
thing a picture can be exactly: this draws one and lays it on a thin scalloped sheet.

  the pattern  what a family draws at Diwali: a yellow middle, a flower of eight magenta
               petals on green, a ring of sixteen orange petals on blue, and a border of
               pink scallops, every shape edged in white the way the outline is drawn
               first in white powder and then filled.
  the powder   every colour is grainy and a little uneven, its edges wander by a few
               millimetres, and the white lines stand a hair above the fill; a bump
               picture carries the grain so a low sun rakes across it.
  the sheet    cut to the scalloped outline, so the floor shows between the scallops.

It writes scene.gltf, scene.bin and two pictures into the folder named. Needs numpy and
Pillow, which the voice tools' Python already has (.tts/venv).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

out = sys.argv[1]
os.makedirs(os.path.join(out, 'textures'), exist_ok=True)
rng = np.random.default_rng(7)

N = 1024               # the picture is N x N, and covers the one-metre square the rangoli lies in
LOBES = 16             # scallops round the edge, and petals in the outer ring
THICK = 0.004          # metres of powder


def smooth_noise(cells, lo=0.0, hi=1.0):
    """Soft random blotches: a small random picture blown up."""
    small = (rng.uniform(0, 1, (cells, cells)) * 255).astype(np.uint8)
    big = np.asarray(Image.fromarray(small).resize((N, N), Image.BICUBIC), dtype=np.float64) / 255
    return lo + (hi - lo) * big


def edge_of(theta):
    """How far out the scalloped edge is at this angle, where 1 is the widest."""
    return 0.86 + 0.14 * np.abs(np.cos(LOBES / 2 * theta)) ** 0.7


# ---------------------------------------------------------------- the pattern

ys, xs = np.mgrid[0:N, 0:N]
x = (xs + 0.5) / N - 0.5
z = (ys + 0.5) / N - 0.5
# A hand does not draw a perfect circle: every point is read from a few millimetres away.
x = x + (smooth_noise(24) - 0.5) * 0.012
z = z + (smooth_noise(24) - 0.5) * 0.012
r = np.hypot(x, z) * 2
theta = np.arctan2(z, x)

p8 = np.abs(np.cos(4 * theta)) ** 0.8                    # eight petals
p16 = np.abs(np.cos(LOBES / 2 * theta + np.pi / 2)) ** 0.8   # sixteen, set between the scallops
rim = edge_of(theta)

COLOURS = {
    'floor': None,
    'dot': '#c81e1e', 'middle': '#ffd21f', 'ring': '#f0591a',
    'petal': '#d81b72', 'heart': '#ffab0f', 'green': '#1c9440',
    'band': '#fff6e6', 'line': '#1d55c4',
    'flame': '#ff7a0a', 'glow': '#ffe23a', 'blue': '#2a44c8',
    'scallop': '#ff4f9e', 'bead': '#22a04a',
}
names = list(COLOURS)
region = np.zeros((N, N), dtype=np.int32)                # 0 is bare floor


def paint(name, where):
    region[where] = names.index(name)


paint('scallop', r < rim)
# A green bead in the middle of each scallop.
bead_angle = np.round(theta / (2 * np.pi / LOBES)) * (2 * np.pi / LOBES)
bead = np.hypot(r * np.cos(theta) - 0.885 * np.cos(bead_angle), r * np.sin(theta) - 0.885 * np.sin(bead_angle))
paint('bead', bead < 0.042)
paint('band', r < 0.80)
paint('blue', r < 0.765)
paint('flame', r < 0.50 + 0.245 * p16)
paint('glow', r < 0.50 + 0.14 * p16 ** 1.5)
paint('line', r < 0.50)
paint('band', r < 0.47)
paint('green', r < 0.425)
paint('petal', r < 0.14 + 0.265 * p8)
paint('heart', r < 0.14 + 0.15 * p8 ** 1.6)
paint('ring', r < 0.14)
paint('middle', r < 0.10)
paint('dot', r < 0.04)

# The white outline: wherever two colours meet, a line of white powder about a centimetre wide.
edges = np.zeros((N, N), dtype=bool)
for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
    edges |= region != np.roll(region, (dy, dx), axis=(0, 1))
outline = np.asarray(Image.fromarray((edges * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.6)), dtype=np.float64) / 255
outline = np.clip(outline * 1.5, 0, 1) * (r < rim + 0.02)


def rgb(text):
    return np.array([int(text[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float64) / 255


white = rgb('#fffaf0')
# Outside the pattern the picture is white too, so the sheet's last few millimetres read as the outline.
colour = np.tile(white, (N, N, 1))
for k, name in enumerate(names):
    if COLOURS[name]: colour[region == k] = rgb(COLOURS[name])
colour = colour * (1 - outline[..., None]) + white * outline[..., None]

# Powder: fine grain, soft blotches where it lies thicker, and a scatter of stray specks.
grain = rng.normal(0, 1, (N, N))
grain = np.asarray(Image.fromarray(((grain * 0.25 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)), dtype=np.float64) / 255 - 0.5
blotch = smooth_noise(40, 0.90, 1.06)
colour = np.clip(colour * blotch[..., None] * (1 + grain[..., None] * 0.34), 0, 1)
specks = rng.uniform(0, 1, (N, N)) > 0.992
colour[specks] = np.clip(colour[specks] * 1.25 + 0.05, 0, 1)

Image.fromarray((colour * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'rangoli_baseColor.png'))

# The bump picture: grain everywhere, and the white lines a little proud of the fill.
height = grain * 0.9 + outline * 1.4 + smooth_noise(60) * 0.5
gy, gx = np.gradient(height)
n = np.dstack([-gx * 2.2, gy * 2.2, np.ones_like(height)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'rangoli_normal.png'))


# ---------------------------------------------------------------- the sheet

RINGS, SPOKES = 5, 160      # flat, so only the scalloped outline needs the points
pos, uv, idx = [[0.0, THICK, 0.0]], [[0.5, 0.5]], []
for j in range(1, RINGS + 1):
    for i in range(SPOKES):
        a = 2 * np.pi * i / SPOKES
        # Out to the scalloped edge and a few millimetres beyond, for the outline round it.
        reach = (j / RINGS) * (edge_of(a) * 0.5 + 0.007)
        px, pz = reach * np.cos(a), reach * np.sin(a)
        # The outermost ring comes down to the floor, so the sheet has no edge standing in the air.
        pos.append([px, THICK if j < RINGS else 0.0005, pz])
        uv.append([px + 0.5, pz + 0.5])
at = lambda j, i: 1 + (j - 1) * SPOKES + (i % SPOKES)
for i in range(SPOKES):
    idx += [0, at(1, i + 1), at(1, i)]
for j in range(1, RINGS):
    for i in range(SPOKES):
        a, b, c, d = at(j, i), at(j + 1, i), at(j, i + 1), at(j + 1, i + 1)
        idx += [a, c, b, c, d, b]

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
    'asset': {'version': '2.0', 'generator': 'tools/build/rangoli.py'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'rangoli', 'mesh': 0}],
    'meshes': [{'name': 'rangoli', 'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2, 'material': 0}]}],
    'materials': [{'name': 'powder', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1},
                   'normalTexture': {'index': 1, 'scale': 0.8}}],
    'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}],
    'samplers': [{'wrapS': 33071, 'wrapT': 33071, 'magFilter': 9729, 'minFilter': 9987}],
    'images': [{'uri': 'textures/rangoli_baseColor.png'}, {'uri': 'textures/rangoli_normal.png'}],
    'buffers': [{'uri': 'scene.bin', 'byteLength': len(blob)}], 'bufferViews': views, 'accessors': accessors,
}
json.dump(gltf, open(os.path.join(out, 'scene.gltf'), 'w'))
print(f'{out}: {len(pos)} points, {len(idx) // 3} triangles')
