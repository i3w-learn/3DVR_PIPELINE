#!/usr/bin/env python3
"""
Build a bunch of tamarind pods (imli), for "इ से इमली" in the Hindi vowels lesson.

    .tts/venv/bin/python tools/build/imli.py raw/realimli
    npm run content:std realimli

Nobody has put a tamarind pod on Sketchfab under a free licence (a search for "tamarind"
finds a cathedral, a town and a sweet). Imli is the word every Hindi primer gives for इ,
and a pod is a simple thing: a long brown bean, bent like a bow, with a bump for every
seed inside it. So this builds three of them on one twig.

  the pod    a tube along a bent line, fat where a seed is and pinched between seeds,
             a little flatter than it is wide, coming to a blunt point at each end.
  the skin   a dry, dusty brown, paler on the bumps and darker in the pinches, with
             fine speckles and a few scuffs, as the shell of a ripe pod is.
  the twig   a short woody stalk the three pods hang from, each on its own thin stem.

The bunch lies flat, as it would on a table: the lesson tips it up to face the child.
It writes scene.gltf, scene.bin and one picture into the folder named. Needs numpy and
Pillow, which the voice tools' Python already has (.tts/venv).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

out = sys.argv[1]
os.makedirs(os.path.join(out, 'textures'), exist_ok=True)
rng = np.random.default_rng(11)

ALONG = 72      # rings along a pod
ROUND = 20      # points round a ring


def tube(centre, radius, flat=1.0, u0=0.0, u1=1.0, v0=0.0, v1=1.0):
    """A tube along `centre` (n x 3), `radius` (n) wide and `flat` times that thick; lying in the x-z plane."""
    n = len(centre)
    tangent = np.gradient(centre, axis=0)
    tangent /= np.linalg.norm(tangent, axis=1, keepdims=True)
    up = np.array([0.0, 1.0, 0.0])
    side = np.cross(up, tangent)
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    angles = np.linspace(0, 2 * np.pi, ROUND + 1)
    points, uvs = [], []
    for i in range(n):
        for k, a in enumerate(angles):
            points.append(centre[i] + side[i] * np.cos(a) * radius[i] + up * np.sin(a) * radius[i] * flat)
            uvs.append([u0 + (u1 - u0) * i / (n - 1), v0 + (v1 - v0) * k / ROUND])
    faces = []
    for i in range(n - 1):
        for k in range(ROUND):
            a = i * (ROUND + 1) + k
            b = a + ROUND + 1
            faces += [[a, a + 1, b], [a + 1, b + 1, b]]
    return np.array(points), np.array(uvs), np.array(faces)


def pod(length, bend, seeds, start, heading, band):
    """One pod: `length` long, bent through `bend` radians, with `seeds` bumps, leaving `start` towards `heading`."""
    t = np.linspace(0, 1, ALONG)
    # The bent line: an arc of a circle, walked from the stem end.
    turn = heading + bend * (t - 0.15)
    step = length / (ALONG - 1)
    line = np.cumsum(np.stack([np.cos(turn), np.zeros(ALONG), np.sin(turn)], axis=1) * step, axis=0)
    line = line - line[0] + start
    # Fat at a seed, pinched between two; a blunt point at each end.
    bump = (0.5 + 0.5 * np.cos(2 * np.pi * (seeds * t - 0.5))) ** 0.7
    ends = np.clip(np.sin(np.pi * np.clip(t, 0.004, 0.996)), 0, 1) ** 0.42
    radius = 0.0155 * (0.72 + 0.28 * bump) * ends
    return tube(line, radius, flat=0.8, v0=band, v1=band + 0.3)


def stalk(a, b, thick, band):
    """A woody stem from a to b."""
    t = np.linspace(0, 1, 8)[:, None]
    line = a + (b - a) * t
    return tube(line, np.full(8, thick), flat=1.0, u0=0.0, u1=0.25, v0=band, v1=band + 0.08)


parts = []
twig_a = np.array([-0.012, 0.0, -0.052])
twig_b = np.array([0.006, 0.0, -0.012])
parts.append(stalk(twig_a, twig_b, 0.0026, 0.92))
# Three pods fanned from the end of the twig: the long one in the middle.
for length, bend, seeds, heading, band, off in [
    (0.125, 1.0, 6, np.radians(94), 0.0, np.array([0.0, 0.0, 0.0])),
    (0.105, -0.9, 5, np.radians(50), 0.31, np.array([0.006, 0.004, -0.002])),
    (0.092, 0.75, 4, np.radians(146), 0.62, np.array([-0.006, -0.003, -0.002])),
]:
    start = twig_b + off + np.array([np.cos(heading), 0, np.sin(heading)]) * 0.012
    parts.append(stalk(twig_b, start, 0.0014, 0.92))
    parts.append(pod(length, bend, seeds, start, heading, band))

positions, uvs, faces, base = [], [], [], 0
for p, uv, f in parts:
    positions.append(p)
    uvs.append(uv)
    faces.append(f + base)
    base += len(p)
positions = np.concatenate(positions).astype(np.float32)
uvs = np.concatenate(uvs).astype(np.float32)
faces = np.concatenate(faces).astype(np.uint32)
# Resting on the table: the lowest point at y = 0.
positions[:, 1] -= positions[:, 1].min()

# ------------------------------------------------------------------ the skin
W, H = 1024, 512
ys, xs = np.mgrid[0:H, 0:W]
u = xs / W
v = ys / H


def blotches(cw, ch):
    small = (rng.uniform(0, 1, (ch, cw)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(small).resize((W, H), Image.BICUBIC), dtype=np.float64) / 255


# Colours as the eye sees them (the picture is saved as it is, with no brightening).
shell = np.array([0.40, 0.25, 0.14])      # dry tamarind brown
pale = np.array([0.52, 0.36, 0.22])       # dusty, on the bumps
dark = np.array([0.22, 0.13, 0.07])       # in the pinches and the scuffs
mix = blotches(40, 20)[..., None]
colour = shell * (1 - mix * 0.45) + pale * (mix * 0.45)
# Darker in the pinches between seeds: five or six along a pod.
pinch = (0.5 - 0.5 * np.cos(2 * np.pi * (5.5 * u - 0.5)))[..., None] ** 2
colour = colour * (0.72 + 0.28 * pinch)
# Fine speckles and a few scuffs.
speck = (rng.uniform(0, 1, (H, W)) > 0.985).astype(np.float64)
speck = np.asarray(Image.fromarray((speck * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float64)[..., None] / 255
colour = colour * (1 - speck * 0.5) + dark * (speck * 0.5)
scuff = (blotches(14, 30) > 0.8)[..., None] * 0.22
colour = colour * (1 - scuff) + dark * scuff
# The twig and the stems: grey-brown wood, in the last strip of the picture.
wood = np.array([0.30, 0.22, 0.14]) * (0.85 + 0.3 * blotches(60, 10)[..., None])
colour = np.where((v > 0.9)[..., None], wood, colour)
Image.fromarray((np.clip(colour, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'imli_baseColor.png'))

# ------------------------------------------------------------------ the file
blob = positions.tobytes() + uvs.tobytes() + faces.tobytes()
gltf = {
    'asset': {'version': '2.0', 'generator': 'tools/build/imli.py'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'imli'}],
    'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2, 'material': 0}]}],
    'materials': [{'name': 'pod', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.9}}],
    'textures': [{'source': 0}],
    'images': [{'uri': 'textures/imli_baseColor.png'}],
    'buffers': [{'uri': 'scene.bin', 'byteLength': len(blob)}],
    'bufferViews': [
        {'buffer': 0, 'byteOffset': 0, 'byteLength': positions.nbytes, 'target': 34962},
        {'buffer': 0, 'byteOffset': positions.nbytes, 'byteLength': uvs.nbytes, 'target': 34962},
        {'buffer': 0, 'byteOffset': positions.nbytes + uvs.nbytes, 'byteLength': faces.nbytes, 'target': 34963},
    ],
    'accessors': [
        {'bufferView': 0, 'componentType': 5126, 'count': len(positions), 'type': 'VEC3',
         'min': positions.min(axis=0).tolist(), 'max': positions.max(axis=0).tolist()},
        {'bufferView': 1, 'componentType': 5126, 'count': len(uvs), 'type': 'VEC2'},
        {'bufferView': 2, 'componentType': 5125, 'count': faces.size, 'type': 'SCALAR'},
    ],
}
open(os.path.join(out, 'scene.bin'), 'wb').write(blob)
json.dump(gltf, open(os.path.join(out, 'scene.gltf'), 'w'))
size = positions.max(axis=0) - positions.min(axis=0)
print(f'{out}: {len(positions)} points, {len(faces)} faces, {size[0]:.3f} x {size[1]:.3f} x {size[2]:.3f} m')
