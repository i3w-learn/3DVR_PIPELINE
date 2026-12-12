#!/usr/bin/env python3
"""
Build a marigold: the orange genda of a garland, on its plant.

    .tts/venv/bin/python tools/build/marigold.py raw/realgenda
    npm run content:std realgenda

No free model shows the marigold a child in India knows. What a search finds is the
marsh marigold (a different plant: five flat yellow petals, round leaves) and daisies
called marigolds. The genda is a ball of crowded, frilled orange petals, and that is
easy to say in numbers, so this one is made:

  the head     some hundreds of petals set on a ball, row under row from the crown down.
               Each petal is a small sheet that leaves the middle of the ball, bends over
               outwards and ends in a frilled edge, so what is seen is frill over frill.
               Petals are painted dark at the root and golden at the edge.
  the cup      the green cup the head sits in, and the stalk under it.
  the plant    one tall stalk with the big flower, two side stalks with smaller ones, and
               the feathery leaves of a marigold: a rib with narrow leaflets in pairs.

It writes scene.gltf, scene.bin and one picture into the folder named. Needs numpy and
Pillow, which the voice tools' Python already has (.tts/venv).
"""
import json, os, sys
import numpy as np
from PIL import Image

out = sys.argv[1]
os.makedirs(os.path.join(out, 'textures'), exist_ok=True)
rng = np.random.default_rng(7)

GOLDEN = np.pi * (3 - np.sqrt(5))


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


class Part:
    """The triangles of one material."""

    def __init__(self):
        self.pos, self.nrm, self.uv, self.idx, self.count = [], [], [], [], 0

    def add(self, pos, nrm, uv, idx):
        self.pos.append(pos); self.nrm.append(nrm); self.uv.append(uv); self.idx.append(idx + self.count)
        self.count += len(pos)

    def sheet(self, grid, uv):
        """A sheet given as rows by columns of points."""
        rows, cols = grid.shape[:2]
        along = np.gradient(grid, axis=0); across = np.gradient(grid, axis=1)
        nrm = unit(np.cross(across, along) + 1e-12)
        i = np.arange(rows * cols).reshape(rows, cols)
        a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
        self.add(grid.reshape(-1, 3), nrm.reshape(-1, 3), uv.reshape(-1, 2), np.stack([a, b, c, b, d, c], 1).ravel())


def turn_to(axis):
    """The turn that takes straight up to `axis`."""
    axis = unit(axis)
    side = np.cross([0, 1, 0], axis)
    if np.linalg.norm(side) < 1e-6:
        return np.eye(3)
    side = unit(side)
    return np.stack([side, axis, np.cross(side, axis)], 1)  # columns: where x, y and z go


# ---------------------------------------------------------------- one head

def head(petals, where, axis, radius, count, rows=4):
    """A ball of petals `radius` across the half, its middle at `where`, its crown towards `axis`."""
    frame = turn_to(axis)
    reach_down = 2.15  # petals are set from the crown down to this angle (radians); the cup hides the rest
    cols = 5
    s = np.linspace(0, 1, rows)[:, None]
    v = np.linspace(-1, 1, cols)[None, :]
    uv = np.stack([np.broadcast_to((v + 1) / 2, (rows, cols)), np.broadcast_to(s, (rows, cols))], -1)
    for i in range(count):
        height = 1 - (i + 0.5) / count * (1 - np.cos(reach_down))
        polar = np.arccos(height); around = i * GOLDEN
        d = np.array([np.sin(polar) * np.cos(around), np.cos(polar), np.sin(polar) * np.sin(around)])
        downhill = np.array([np.cos(polar) * np.cos(around), -np.sin(polar), np.cos(polar) * np.sin(around)])
        # Not every petal bends straight down the ball: turned a little about its own line, the frills cross.
        twist = rng.normal(0, 0.5)
        u = downhill * np.cos(twist) + np.cross(d, downhill) * np.sin(twist)
        w = np.cross(d, u)
        open_ = min(1.0, polar / 0.9)                      # the crown is tight, the sides are open
        far = radius * (0.8 + 0.2 * open_) * rng.uniform(0.93, 1.05)
        near = radius * 0.28
        droop = (0.12 + 0.42 * open_) * rng.uniform(0.8, 1.2)
        wide = radius * 0.36 * rng.uniform(0.75, 1.1)
        frill = radius * 0.07 * rng.uniform(0.7, 1.3)
        phase = rng.uniform(0, 2 * np.pi)

        reach = s * (1 - 0.18 * v ** 2)                    # a rounded end
        bend = reach * np.pi / 2
        out_ = near + (far - near) * np.sin(bend)
        over = droop * radius * (1 - np.cos(bend))
        half = wide * (0.2 + 0.8 * reach ** 0.6)
        # Square to the petal where it is: for the frill, and for the cupping of its edges.
        t_out, t_over = (far - near) * np.cos(bend), droop * radius * np.sin(bend)
        square = unit(-t_over[..., None] * d + t_out[..., None] * u)
        lift = frill * reach * np.sin(v * np.pi * 1.6 + phase) - radius * 0.05 * reach * v ** 2
        grid = out_[..., None] * d + over[..., None] * u + (v * half)[..., None] * w + lift[..., None] * square
        grid[..., 1] *= 0.86                               # a marigold is a little flatter than a ball
        petals[i % len(petals)].sheet(grid @ frame.T + where, uv)

    # A ball in the middle, the colour of a petal's root, so that no sky shows between the petals.
    lat, lon = np.meshgrid(np.linspace(0, np.pi, 9), np.linspace(0, 2 * np.pi, 13), indexing='ij')
    ball = np.stack([np.sin(lat) * np.cos(lon), np.cos(lat) * 0.86, np.sin(lat) * np.sin(lon)], -1) * radius * 0.5
    petals[0].sheet(ball @ frame.T + where, np.zeros(ball.shape[:2] + (2,)) + [0.5, 0.02])


def tube(part, points, radius, sides=7):
    """A round stalk through `points`, `radius` thick (one number, or one for each point)."""
    points = np.asarray(points, dtype=float)
    radius = np.broadcast_to(np.asarray(radius, dtype=float), (len(points),))
    along = unit(np.gradient(points, axis=0))
    ref = np.array([0, 0, 1.0])
    side = unit(np.cross(along, ref) + 1e-9); up = np.cross(side, along)
    ring = np.linspace(0, 2 * np.pi, sides + 1)
    grid = points[:, None, :] + radius[:, None, None] * (np.cos(ring)[None, :, None] * side[:, None, :] + np.sin(ring)[None, :, None] * up[:, None, :])
    uv = np.zeros(grid.shape[:2] + (2,)) + 0.5
    part.sheet(grid[:, ::-1], uv)


def cup(part, where, axis, radius):
    """The green cup a head sits in: narrow at the stalk, wide under the petals."""
    frame = turn_to(axis)
    profile = [(-1.0, 0.16), (-0.8, 0.3), (-0.45, 0.52), (-0.12, 0.6)]   # (along the axis, across), in head radii
    ring = np.linspace(0, 2 * np.pi, 13)
    grid = np.array([[[across * np.cos(a), along, across * np.sin(a)] for a in ring] for along, across in profile]) * radius
    part.sheet(grid[:, ::-1] @ frame.T + where, np.zeros(grid.shape[:2] + (2,)) + 0.5)


def leaf(part, rib_part, base, towards, length):
    """A marigold leaf: a rib, with narrow leaflets in pairs along it and one at the end."""
    towards = unit(towards)
    flat = unit(np.cross(towards, [0, 1, 0]) + 1e-9)        # across the leaf
    face = np.cross(flat, towards)                          # square to the leaf
    t = np.linspace(0, 1, 7)
    rib = base + towards * (t * length)[:, None] - face * (0.16 * length * t ** 2)[:, None]   # it arches over
    tube(rib_part, rib, np.linspace(0.0022, 0.001, len(t)), sides=4)

    def leaflet(root, along, size):
        x = np.linspace(0, 1, 6)[:, None]
        half = size * 0.27 * np.sin(np.pi * x ** 0.8) ** 0.9
        v = np.array([-1.0, 0.0, 1.0])[None, :]
        side = unit(np.cross(face, along))
        grid = root + (x * size)[..., None] * along + (v * half)[..., None] * side - (0.25 * size * x ** 2 + 0.06 * size * np.abs(v))[..., None] * face
        uv = np.zeros(grid.shape[:2] + (2,)) + 0.5
        part.sheet(grid, uv)

    pairs = 6
    for k in range(1, pairs + 1):
        f = k / (pairs + 1)
        j = f * (len(t) - 1); lo = int(np.floor(j)); at = rib[lo] + (rib[min(lo + 1, len(t) - 1)] - rib[lo]) * (j - lo)
        size = length * 0.34 * (1 - 0.35 * f) * rng.uniform(0.9, 1.1)
        for hand in (-1, 1):
            along = unit(towards * 0.62 + hand * flat * 0.78)
            leaflet(at, along, size)
    leaflet(rib[-1], unit(rib[-1] - rib[-2]), length * 0.3)


# ---------------------------------------------------------------- the plant

petals = [Part(), Part(), Part()]
green, leaves = Part(), Part()


def stalk(points, thick):
    points = np.asarray(points, dtype=float)
    # Smooth the corners: a stalk bends, it does not fold.
    fine = np.linspace(0, len(points) - 1, 14)
    lo = np.clip(np.floor(fine).astype(int), 0, len(points) - 2); f = (fine - lo)[:, None]
    f = f * f * (3 - 2 * f)
    path = points[lo] * (1 - f) + points[lo + 1] * f
    tube(green, path, np.linspace(thick, thick * 0.75, len(path)))
    return path


# The tall stalk, and the big flower on it, tipped towards whoever looks at it (they stand on +z).
main = stalk([[0, 0, 0], [0.006, 0.11, 0.004], [-0.004, 0.22, 0.0], [0.0, 0.32, 0.012]], 0.0065)
BIG = 0.072
big_axis = unit([0.0, 0.86, 0.5])
big_at = main[-1] + big_axis * BIG * 0.95
cup(green, big_at, big_axis, BIG)
head(petals, big_at, big_axis, BIG, 250)

# Two side stalks with smaller flowers.
for start, tip, size, count in (
    (0.34, [-0.17, 0.23, 0.05], 0.05, 130),
    (0.5, [0.16, 0.27, 0.03], 0.043, 110),
):
    root = main[int(start * (len(main) - 1))]
    tip = np.array(tip)
    mid = root + (tip - root) * 0.55 + np.array([0, -0.025, 0])
    path = stalk([root, mid, tip], 0.0048)
    axis = unit(unit(path[-1] - path[-2]) * 0.55 + np.array([0, 0.5, 0.45]))
    at = path[-1] + axis * size * 0.95
    cup(green, at, axis, size)
    head(petals, at, axis, size, count)

# Leaves up the tall stalk, each turned further round it than the last.
for k, f in enumerate(np.linspace(0.1, 0.86, 11)):
    root = main[int(f * (len(main) - 1))]
    around = k * 2.4 + 0.6
    towards = [np.cos(around), 0.55, np.sin(around)]
    leaf(leaves, green, root, towards, 0.17 * (1.05 - 0.4 * f))


# ---------------------------------------------------------------- the petal's paint

W, H = 64, 128
ys = np.linspace(0, 1, H)[:, None]; xs = np.linspace(0, 1, W)[None, :]
stops = [(0.0, (0.72, 0.20, 0.02)), (0.3, (0.93, 0.42, 0.02)), (0.7, (1.0, 0.56, 0.04)), (1.0, (1.0, 0.70, 0.12))]
paint = np.zeros((H, W, 3))
for (a, ca), (b, cb) in zip(stops, stops[1:]):
    inside = ((ys >= a) & (ys <= b))[..., None]
    mix = np.clip((ys - a) / (b - a), 0, 1)[..., None]
    paint = np.where(inside, np.array(ca) * (1 - mix) + np.array(cb) * mix, paint)
veins = 1 - 0.07 * (0.5 + 0.5 * np.cos(xs * np.pi * 9)) * (0.4 + 0.6 * ys)
paint = np.clip(paint * veins[..., None], 0, 1)
# v runs from the root of the petal (0) to its edge (1); a picture's first row is its top.
Image.fromarray((paint[::-1] * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'petal_baseColor.png'))


# ---------------------------------------------------------------- the file

def linear(hex_):
    rgb = np.array([int(hex_[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return [*np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4).round(4).tolist(), 1]


parts = [*petals, green, leaves]
floor = min(np.concatenate(p.pos)[:, 1].min() for p in parts)
views, accessors, blob, primitives = [], [], b'', []
for m, part in enumerate(parts):
    pos = np.concatenate(part.pos).astype(np.float32); pos[:, 1] -= floor
    nrm = np.concatenate(part.nrm).astype(np.float32)
    uv = np.concatenate(part.uv).astype(np.float32)
    idx = np.concatenate(part.idx).astype(np.uint32)
    first = len(accessors)
    for data in (pos, nrm, uv, idx):
        is_index = data.dtype == np.uint32
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': data.nbytes, 'target': 34963 if is_index else 34962})
        accessor = {'bufferView': len(views) - 1, 'componentType': 5125 if is_index else 5126, 'count': int(data.size if is_index else len(data)),
                    'type': 'SCALAR' if is_index else ('VEC3' if data.shape[1] == 3 else 'VEC2')}
        if data is pos: accessor.update(min=pos.min(0).tolist(), max=pos.max(0).tolist())
        accessors.append(accessor); blob += data.tobytes()
    primitives.append({'attributes': {'POSITION': first, 'NORMAL': first + 1, 'TEXCOORD_0': first + 2}, 'indices': first + 3, 'material': m})
open(os.path.join(out, 'scene.bin'), 'wb').write(blob)

petal = lambda name, tint: {'name': name, 'doubleSided': True,
                            'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'baseColorFactor': tint, 'metallicFactor': 0, 'roughnessFactor': 0.85}}
plain = lambda name, colour: {'name': name, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorFactor': linear(colour), 'metallicFactor': 0, 'roughnessFactor': 0.8}}
gltf = {
    'asset': {'version': '2.0', 'generator': 'tools/build/marigold.py'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'marigold', 'mesh': 0}],
    'meshes': [{'name': 'marigold', 'primitives': primitives}],
    'materials': [petal('petal', [1, 1, 1, 1]), petal('petal_deep', [1, 0.86, 0.72, 1]), petal('petal_gold', [1, 1, 0.82, 1]),
                  plain('stalk', '#5f9130'), plain('leaf', '#3f7d24')],
    'textures': [{'source': 0, 'sampler': 0}],
    'samplers': [{'wrapS': 33071, 'wrapT': 33071, 'magFilter': 9729, 'minFilter': 9987}],
    'images': [{'uri': 'textures/petal_baseColor.png'}],
    'buffers': [{'uri': 'scene.bin', 'byteLength': len(blob)}], 'bufferViews': views, 'accessors': accessors,
}
json.dump(gltf, open(os.path.join(out, 'scene.gltf'), 'w'))
everything = np.concatenate([np.concatenate(p.pos) for p in parts]); size = everything.max(0) - everything.min(0)
faces = sum(len(np.concatenate(p.idx)) for p in parts) // 3
print(f'marigold: {faces:,} faces · size {size.round(3)}')
