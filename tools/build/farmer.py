#!/usr/bin/env python3
"""
Put the farmer's arms down.

    node --env-file=.env tools/fetch/sketchfab.js 86eff62c1efd45a3a5e73bef27b586c2 realfarmer 1.68
    .tts/venv/bin/python tools/build/farmer.py raw/realfarmer
    npm run content:std realfarmer

The farmer ("Indian village man character" by saksham12x, CC-BY) is the only free
figure found that looks like a farmer of an Indian village: an older man in a short
dhoti and sandals. He arrives standing like a scarecrow, arms straight out, and he has
no skeleton, so the converter's own `armsDown` (which turns two bones) has nothing to
turn. This bends the mesh itself: every point beyond the shoulder is turned about the
shoulder, down to the man's side, and the turn comes on gradually across the shoulder
so the sleeve bends and does not tear.

The download is kept as scene.orig.bin beside the file this writes, and the script
always starts from that copy, so it can be run again with other numbers.

Needs numpy, which the voice tools' Python already has (.tts/venv).
"""
import json, os, shutil, sys
import numpy as np

folder = sys.argv[1] if len(sys.argv) > 1 else 'raw/realfarmer'

# How far below the level the arms hang, in degrees. 90 would be straight down, and the
# hands would be inside the hips.
DOWN = 74.0
# Where the shoulder is, as parts of the man's height: how far out from the middle, and
# over how wide a band on each side of that the turn comes on.
SHOULDER_OUT = 0.108
BAND = 0.045
# The arm is a thin thing at shoulder height. A point this far above or below the line
# of the arm (again as parts of the height) is body, not arm, and is left alone.
ARM_THICK = 0.055
ARM_FADE = 0.035

gltf = json.load(open(os.path.join(folder, 'scene.gltf')))
bin_file = os.path.join(folder, gltf['buffers'][0]['uri'])
orig = os.path.join(folder, 'scene.orig.bin')
if not os.path.exists(orig):
    shutil.copyfile(bin_file, orig)
data = bytearray(open(orig, 'rb').read())


def view(index, width):
    """The numbers of one accessor, as rows of `width`, and where they sit in the file."""
    acc = gltf['accessors'][index]
    bv = gltf['bufferViews'][acc['bufferView']]
    start = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    stride = bv.get('byteStride', width * 4)
    rows = np.zeros((acc['count'], width), dtype=np.float32)
    for column in range(width):
        rows[:, column] = np.frombuffer(data, dtype=np.float32, count=acc['count'], offset=start + column * 4) if stride == 4 else \
            np.ndarray((acc['count'],), dtype=np.float32, buffer=data, offset=start + column * 4, strides=(stride,))
    return acc, start, stride, rows


def put(start, stride, rows):
    for column in range(rows.shape[1]):
        target = np.ndarray((rows.shape[0],), dtype=np.float32, buffer=data, offset=start + column * 4, strides=(stride,))
        target[:] = rows[:, column]


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


prim = gltf['meshes'][0]['primitives'][0]['attributes']
p_acc, p_start, p_stride, P = view(prim['POSITION'], 3)
n_acc, n_start, n_stride, N = view(prim['NORMAL'], 3)
has_tangent = 'TANGENT' in prim
if has_tangent:
    t_acc, t_start, t_stride, T = view(prim['TANGENT'], 4)

# In the file the man stands along z, his arms lie along x and he faces along y.
x, z = P[:, 0].copy(), P[:, 2].copy()
height = float(z.max() - z.min())
centre = float(np.median(x[np.abs(z - z.min()) > 0.8 * height]))   # the head is on the middle line
x -= centre
hands = np.abs(x) > 0.30 * height
level = float((z[hands].max() + z[hands].min()) / 2)                 # the height of the line of the arms

side = np.where(x >= 0, 1.0, -1.0)
out = side * x - SHOULDER_OUT * height                               # how far beyond the shoulder
weight = smooth((out + BAND * height) / (2 * BAND * height))
weight *= 1 - smooth((np.abs(z - level) - ARM_THICK * height) / (ARM_FADE * height))
# Well out along the arm everything is arm, the hand included, however thick.
weight = np.where(out > 0.09 * height, 1.0, weight)

angle = -side * np.radians(DOWN) * weight
cos, sin = np.cos(angle), np.sin(angle)
pivot_x = side * SHOULDER_OUT * height
dx, dz = x - pivot_x, z - level
P[:, 0] = centre + pivot_x + dx * cos - dz * sin
P[:, 2] = level + dx * sin + dz * cos

for V in ([N, T] if has_tangent else [N]):
    vx, vz = V[:, 0].copy(), V[:, 2].copy()
    V[:, 0] = vx * cos - vz * sin
    V[:, 2] = vx * sin + vz * cos

put(p_start, p_stride, P)
put(n_start, n_stride, N)
if has_tangent:
    put(t_start, t_stride, T)
p_acc['min'] = [float(v) for v in P.min(axis=0)]
p_acc['max'] = [float(v) for v in P.max(axis=0)]

open(bin_file, 'wb').write(data)
json.dump(gltf, open(os.path.join(folder, 'scene.gltf'), 'w'))
print(f'{folder}: arms turned {DOWN:.0f}° down about the shoulders ({int((weight > 0.5).sum())} of {len(P)} points); '
      f'now {P[:, 0].max() - P[:, 0].min():.2f} wide for {height:.2f} tall')
