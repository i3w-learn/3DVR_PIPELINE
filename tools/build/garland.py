#!/usr/bin/env python3
"""
Build a marigold garland: a swag of orange and yellow flowers on a string, the kind
hung over every door and along every wall on a festival day.

    .tts/venv/bin/python tools/build/garland.py raw/realgarland
    npm run content:std realgarland

Nobody has put one on Sketchfab under a free licence. A garland is one simple thing many
times over, a marigold head threaded next to the last, so it is made here:

  the string   hangs between two nails 2.4 m apart and sags 45 cm in the middle, with a
               tail of flowers hanging straight down from each nail.
  the flowers  a ruffled ball each, a little squashed along the string where its
               neighbours press on it, no two quite the same size, orange and yellow in
               runs of five.
  the ruffles  painted: rows of petal edges, darker in the folds, so each ball reads as a
               marigold and not as an orange.

It writes scene.gltf, scene.bin and one picture into the folder named. Needs numpy and
Pillow, which the voice tools' Python already has (.tts/venv).
"""
import json, os, sys
import numpy as np
from PIL import Image

out = sys.argv[1]
os.makedirs(os.path.join(out, 'textures'), exist_ok=True)
rng = np.random.default_rng(5)

SPAN, SAG, TAIL = 2.4, 0.45, 0.5     # metres between the nails, of sag, and of each hanging tail
HEAD = 0.058                         # a flower's radius
STEP = 0.088                         # from one flower's middle to the next
AROUND, DOWN = 6, 3                  # points round a flower and from pole to pole: few, because it is seen from across a courtyard
TILE = 128


# ---------------------------------------------------------------- the petals

def petals(base, fold):
    """One flower's skin, unrolled: across is round the flower, down is from one pole to the other."""
    ys, xs = np.mgrid[0:TILE, 0:TILE]
    u, v = xs / TILE, ys / TILE
    rows = 7
    row = np.floor(v * rows)
    # Petal edges: scallops, each row set half a petal off the one above, as on a real head.
    scallop = np.abs(np.sin((u * 9 + row * 0.5) * np.pi))
    within = (v * rows) % 1
    shade = 0.62 + 0.38 * np.clip(within * 1.4 + scallop * 0.5 - 0.25, 0, 1)
    shade *= 0.93 + 0.07 * rng.uniform(0, 1, (TILE, TILE))
    colour = base[None, None, :] * shade[..., None] + fold[None, None, :] * (1 - shade[..., None])
    return np.clip(colour, 0, 1)


rgb = lambda text: np.array([int(text[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float64) / 255
sheet = np.concatenate([petals(rgb('#ff8a00'), rgb('#b33c00')), petals(rgb('#ffd000'), rgb('#c07a00'))], axis=1)
Image.fromarray((sheet * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'marigold_baseColor.png'))


# ---------------------------------------------------------------- the string of flowers

def along_swag():
    """Flower middles along the sagging string, a step apart, with the way the string runs at each."""
    xs = np.linspace(-SPAN / 2, SPAN / 2, 2000)
    ys = -SAG * (1 - (xs / (SPAN / 2)) ** 2)
    run = np.concatenate([[0], np.cumsum(np.hypot(np.diff(xs), np.diff(ys)))])
    marks = np.arange(STEP / 2, run[-1], STEP)
    px, py = np.interp(marks, run, xs), np.interp(marks, run, ys)
    slope = 2 * SAG * px / (SPAN / 2) ** 2
    return [((x, y, 0.0), np.array([1, s, 0]) / np.hypot(1, s)) for x, y, s in zip(px, py, slope)]


places = along_swag()
for end in (-SPAN / 2, SPAN / 2):
    places += [((end, -STEP * (k + 0.6), 0.0), np.array([0.0, 1.0, 0.0])) for k in range(int(TAIL / STEP))]

pos, uv, idx = [], [], []
for count, (middle, way) in enumerate(places):
    yellow = (count // 5) % 2 == 1
    radius = HEAD * rng.uniform(0.9, 1.1)
    # Two directions across the string, to build the ball on.
    side = np.cross(way, [0, 0, 1.0]); side /= np.linalg.norm(side)
    front = np.cross(side, way)
    spin = rng.uniform(0, 2 * np.pi)
    first = len(pos)
    for j in range(DOWN + 1):
        polar = np.pi * j / DOWN
        for i in range(AROUND + 1):
            a = 2 * np.pi * i / AROUND + spin
            p = (np.array(middle) + way * np.cos(polar) * radius * 0.8
                 + (side * np.cos(a) + front * np.sin(a)) * np.sin(polar) * radius)
            pos.append(p.tolist())
            uv.append([(i / AROUND) * 0.5 + (0.5 if yellow else 0.0), j / DOWN])
    at = lambda j, i: first + j * (AROUND + 1) + i
    for j in range(DOWN):
        for i in range(AROUND):
            a, b, c, d = at(j, i), at(j + 1, i), at(j, i + 1), at(j + 1, i + 1)
            if j > 0: idx += [a, b, c]
            if j < DOWN - 1: idx += [c, b, d]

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
    'asset': {'version': '2.0', 'generator': 'tools/build/garland.py'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'garland', 'mesh': 0}],
    'meshes': [{'name': 'garland', 'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2, 'material': 0}]}],
    'materials': [{'name': 'marigold', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.9}}],
    'textures': [{'source': 0, 'sampler': 0}],
    'samplers': [{'wrapS': 10497, 'wrapT': 33071, 'magFilter': 9729, 'minFilter': 9987}],
    'images': [{'uri': 'textures/marigold_baseColor.png'}],
    'buffers': [{'uri': 'scene.bin', 'byteLength': len(blob)}], 'bufferViews': views, 'accessors': accessors,
}
json.dump(gltf, open(os.path.join(out, 'scene.gltf'), 'w'))
print(f'{out}: {len(places)} flowers, {len(idx) // 3} triangles')
