#!/usr/bin/env python3
"""
Build a cauliflower: a head of ivory florets sitting in green leaves.

    .tts/venv/bin/python tools/build/cauliflower.py raw/realcauliflower7
    npm run content:std realcauliflower7

No free scan of a cauliflower shows what a child knows one by. The scans there are
either a lump of leaves, or untextured, or a cloud of dots too coarse to carry florets
(a skin drawn round those dots came out like a grey stone). So this one is made, with a
photograph of a real cauliflower as the thing to match:

  the head     a flattened ball covered in florets. Florets are domes with a dark crease
               between them, and every floret is itself covered in smaller domes. That is
               three sizes of "nearest seed" pattern on a ball: the two big ones push the
               surface in and out, and all three are painted on it as light and dark and
               as a bump picture, so the creases stay sharp from close by.
  the leaves   two rings of them wrapped round the head from underneath, each a bent sheet
               with a pale thick rib, the outer ones cut short the way a market trims them.
  the pose     lying back with the head towards whoever looks at it, as in the photograph.

It writes scene.gltf, scene.bin and three pictures into the folder named. Needs numpy,
scipy and Pillow, which the voice tools' Python already has (.tts/venv).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree

out = sys.argv[1]
os.makedirs(os.path.join(out, 'textures'), exist_ok=True)
rng = np.random.default_rng(11)

SQUASH = 0.80          # the head is wider than it is tall
HEAD_DOWN = 2.05       # the head's skin is modelled from the top down to this angle (radians); leaves hide the rest
SEEDS_DOWN = 2.3       # florets are scattered a little further than that, so the last ring is whole


# ---------------------------------------------------------------- florets

def scattered(count, down, jitter):
    """`count` directions spread evenly over the top of a ball, down to the angle `down`, each nudged a little."""
    i = np.arange(count) + 0.5
    phi = np.arccos(1 - i / count * (1 - np.cos(down)))
    theta = i * np.pi * (3 - np.sqrt(5))
    p = np.stack([np.sin(phi) * np.cos(theta), np.cos(phi), np.sin(phi) * np.sin(theta)], -1)
    p += rng.normal(0, jitter, p.shape)
    return p / np.linalg.norm(p, axis=1, keepdims=True)


def spacing(count, down):
    return np.sqrt(2 * np.pi * (1 - np.cos(down)) / count)


LEVELS = []
for count, jitter in ((150, 0.045), (1900, 0.011), (9000, 0.005)):
    seeds = scattered(count, SEEDS_DOWN, jitter)
    LEVELS.append({'tree': cKDTree(seeds), 'gap': spacing(count, SEEDS_DOWN), 'tint': rng.uniform(-1, 1, count)})


def domes(directions, level):
    """
    For each direction: how far up its dome it is (0 in the crease, 1 on the crown), and which dome.

    The crease is where the two nearest seeds are equally near; half the difference of the
    two distances is how far a point is from that crease.
    """
    far, which = LEVELS[level]['tree'].query(directions, k=2)
    from_crease = (far[:, 1] - far[:, 0]) / 2
    return np.clip(from_crease / (0.36 * LEVELS[level]['gap']), 0, 1) ** 0.5, which[:, 0]


BIG, SMALL, GRAIN = 0.062, 0.022, 0.008   # how high each size of dome stands, as a share of the head's radius


def florets(directions, grain=True):
    d1, which = domes(directions, 0)
    d2, _ = domes(directions, 1)
    d3 = domes(directions, 2)[0] if grain else np.ones_like(d1)
    height = BIG * d1 + SMALL * d2 * (0.45 + 0.55 * d1) + (GRAIN * d3 * (0.5 + 0.5 * d2) if grain else 0)
    return height, d1, d2, d3, which


def on_head(theta, phi, radius):
    return np.stack([radius * np.sin(phi) * np.cos(theta), SQUASH * radius * np.cos(phi), radius * np.sin(phi) * np.sin(theta)], -1)


def direction(theta, phi):
    return np.stack([np.sin(phi) * np.cos(theta), np.cos(phi), np.sin(phi) * np.sin(theta)], -1)


# ---------------------------------------------------------------- the head: mesh

AROUND, DOWNWARD = 112, 50
theta = np.linspace(0, 2 * np.pi, AROUND + 1)
phi = np.linspace(0, HEAD_DOWN, DOWNWARD + 1)
TH, PH = np.meshgrid(theta, phi)
height = florets(direction(TH.ravel(), PH.ravel()), grain=False)[0].reshape(TH.shape)
height[:, -1] = height[:, 0]                       # the seam closes on itself
height[0, :] = height[0, :].mean()                 # and the top is one point
head_pos = on_head(TH.ravel(), PH.ravel(), 1 - BIG + height.ravel())
head_uv = np.stack([TH.ravel() / (2 * np.pi), PH.ravel() / HEAD_DOWN], -1)
i, j = np.meshgrid(np.arange(AROUND), np.arange(DOWNWARD))
a = (j * (AROUND + 1) + i).ravel(); b = a + 1; c = a + AROUND + 1; d = c + 1
head_idx = np.stack([a, b, c, b, d, c], -1).reshape(-1, 3)      # wound so the faces look outwards


# ---------------------------------------------------------------- the head: pictures

TW, TH_ = 1024, 512
tu = (np.arange(TW) + 0.5) / TW * 2 * np.pi
tv = (np.arange(TH_) + 0.5) / TH_ * HEAD_DOWN
TU, TV = np.meshgrid(tu, tv)
H, d1, d2, d3, which = (x.reshape(TU.shape) for x in florets(direction(TU.ravel(), TV.ravel())))

# Light and dark: bright on the crowns, dark and a little yellow down in the creases.
lit = (0.12 + 0.88 * d1 ** 0.9) * (0.5 + 0.5 * d2 ** 0.9) * (0.84 + 0.16 * d3)
tint = LEVELS[0]['tint'][which] * 0.05
ivory = np.array([0.88, 0.83, 0.66])
deep = np.array([0.30, 0.235, 0.12])
mix = np.clip(lit, 0, 1)[..., None]
colour = (ivory * mix + deep * (1 - mix)) * (1 + tint[..., None])
colour = np.clip(colour, 0, 1) ** (1 / 2.2)        # stored for the eye, not for arithmetic
Image.fromarray((colour * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'head_baseColor.png'))

# The bump picture: which way each point of the skin leans, from how the height changes beside it.
along = np.gradient(H, axis=1) / (np.maximum(np.sin(TV), 0.08) * (2 * np.pi / TW))    # per unit of distance round the head
down = np.gradient(H, axis=0) / (HEAD_DOWN / TH_)                                     # per unit of distance down it
STRONG = 1.5
n = np.stack([-along * STRONG, down * STRONG, np.ones_like(H)], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'head_normal.png'))


# ---------------------------------------------------------------- the leaves

def leaf(turn, reach, open_, wide, cut, lean, phase):
    """
    One leaf, as a bent sheet.

    turn    where round the head it stands (radians)
    reach   how far up the head its tip comes (angle from the top; smaller is higher)
    open_   how far its tip stands off the head
    wide    half its width at the widest, in head radii
    cut     1 for a whole leaf; less, and it is trimmed off flat that far along
    lean    how far its tip drifts sideways as it goes up
    """
    ACROSS, ALONG = 10, 16
    u = np.linspace(-1, 1, ACROSS + 1)
    v = np.linspace(0, 1, ALONG + 1)
    U, V = np.meshgrid(u, v)
    L = V * cut                                              # how far along a whole leaf this is
    from_top = 2.82 - L * (2.82 - reach)                      # the leaf starts underneath and climbs
    half = 0.10 * (1 - L) + wide * np.sin(np.pi * np.clip(L, 0, 1) ** 0.8) ** 0.55 * (1 - 0.25 * L)
    shell = 1.035 + 0.02 * L + open_ * L ** 2.2
    # The edges stand off the head and ripple; the tip curls back.
    shell = shell + 0.07 * U ** 2 * (0.3 + L) + 0.035 * np.abs(U) ** 1.5 * np.sin(9 * np.pi * L + phase + U * 2) * L + 0.10 * np.clip(L - 0.78, 0, 1) ** 1.6 * 6
    round_ = turn + lean * L + U * half / np.maximum(shell * np.sin(from_top), 0.42)
    pos = on_head(round_.ravel(), from_top.ravel(), shell.ravel())
    uv = np.stack([(U.ravel() + 1) / 2, 1 - L.ravel()], -1)
    i, j = np.meshgrid(np.arange(ACROSS), np.arange(ALONG))
    a = (j * (ACROSS + 1) + i).ravel(); b = a + 1; c = a + ACROSS + 1; d = c + 1
    return pos, uv, np.stack([a, b, c, b, d, c], -1).reshape(-1, 3)


leaves = []
INNER, OUTER = 7, 6
# The head lies back towards whoever looks at it (they stand on +z), so the leaves on that
# side are the ones in front of its face. Those are trimmed short and splay outwards, as they
# do on a cauliflower lying on a table; the ones behind stand tall and frame the head.
def front(turn):
    return (np.sin(turn) + 1) / 2          # 1 for a leaf right in front of the face, 0 for one right behind

for k in range(INNER):      # leaves hugging the head
    turn = 2 * np.pi * k / INNER + rng.uniform(-0.12, 0.12); f = front(turn)
    leaves.append(leaf(turn=turn, reach=rng.uniform(0.62, 0.85) + 0.45 * f, open_=rng.uniform(0.06, 0.14) + 0.22 * f ** 2,
                       wide=rng.uniform(0.7, 0.85), cut=1 - 0.5 * f ** 1.5, lean=rng.uniform(-0.25, 0.25), phase=rng.uniform(0, 6)))
for k in range(OUTER):      # outer leaves, standing further off, trimmed short
    turn = 2 * np.pi * (k + 0.5) / OUTER + rng.uniform(-0.15, 0.15); f = front(turn)
    leaves.append(leaf(turn=turn, reach=rng.uniform(0.8, 1.0) + 0.25 * f, open_=rng.uniform(0.2, 0.32) + 0.3 * f ** 2,
                       wide=rng.uniform(0.66, 0.8), cut=rng.uniform(0.6, 0.8) - 0.25 * f, lean=rng.uniform(-0.2, 0.2), phase=rng.uniform(0, 6)))

leaf_pos, leaf_uv, leaf_idx, at = [], [], [], 0
for pos, uv, idx in leaves:
    leaf_pos.append(pos); leaf_uv.append(uv); leaf_idx.append(idx + at); at += len(pos)

# The stump the leaves grow from, closing the underside.
RING = 14
ring = np.linspace(0, 2 * np.pi, RING, endpoint=False)
top = np.stack([0.30 * np.cos(ring), np.full(RING, -SQUASH * 0.93), 0.30 * np.sin(ring)], -1)
bottom = np.stack([0.24 * np.cos(ring), np.full(RING, -SQUASH * 1.12), 0.24 * np.sin(ring)], -1)
centre = np.array([[0, -SQUASH * 1.12, 0]])
stump_pos = np.concatenate([top, bottom, centre])
stump_uv = np.concatenate([np.tile([[0.5, 0.97]], (RING, 1)), np.tile([[0.5, 0.99]], (RING + 1, 1))])
stump_idx = []
for k in range(RING):
    n_ = (k + 1) % RING
    stump_idx += [[k, n_, RING + k], [n_, RING + n_, RING + k], [RING + k, RING + n_, 2 * RING]]
leaf_pos.append(stump_pos); leaf_uv.append(stump_uv); leaf_idx.append(np.array(stump_idx) + at)
leaf_pos, leaf_uv, leaf_idx = np.concatenate(leaf_pos), np.concatenate(leaf_uv), np.concatenate(leaf_idx)

# The leaf's picture: green, a pale thick rib up the middle that thins to the tip, veins off it, pale at the foot.
LW = 512
x = (np.arange(LW) + 0.5) / LW * 2 - 1
y = (np.arange(LW) + 0.5) / LW                       # 0 at the tip (top of the picture), 1 at the foot
X, Y = np.meshgrid(x, y)
along_leaf = 1 - Y
green = np.array([0.105, 0.25, 0.045]); dark = np.array([0.04, 0.12, 0.02]); pale = np.array([0.50, 0.62, 0.30]); foot = np.array([0.72, 0.78, 0.52])
blotch = np.asarray(Image.fromarray((rng.uniform(0, 1, (32, 32)) * 255).astype(np.uint8)).resize((LW, LW), Image.BICUBIC), dtype=np.float64) / 255
base = green * (0.72 + 0.28 * blotch[..., None]) * (1 - 0.30 * np.abs(X[..., None]) ** 1.5) + dark * 0.18 * (np.abs(X[..., None]) ** 2)
rib_wide = 0.022 + 0.13 * (1 - along_leaf) ** 1.6
rib = np.clip(1 - np.abs(X) / rib_wide, 0, 1) ** 0.6
veins = Image.new('L', (LW, LW), 0); draw = ImageDraw.Draw(veins)
for k in range(9):
    y0 = LW * (0.93 - 0.1 * k)
    for side in (-1, 1):
        draw.line([(LW / 2, y0), (LW / 2 + side * LW * 0.46, y0 - LW * (0.16 + 0.012 * k))], fill=255, width=max(1, 4 - k // 3))
        draw.line([(LW / 2 + side * LW * 0.2, y0 - LW * 0.07), (LW / 2 + side * LW * 0.42, y0 - LW * 0.03)], fill=120, width=1)
veins = np.asarray(veins.filter(ImageFilter.GaussianBlur(1.3)), dtype=np.float64) / 255
leaf_colour = base * (1 - 0.5 * veins[..., None]) + pale * 0.5 * veins[..., None]
leaf_colour = leaf_colour * (1 - rib[..., None]) + pale * rib[..., None]
whiten = np.clip((Y - 0.86) / 0.12, 0, 1)[..., None] * 0.7
leaf_colour = leaf_colour * (1 - whiten) + foot * whiten
Image.fromarray((np.clip(leaf_colour, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(os.path.join(out, 'textures', 'leaf_baseColor.png'))


# ---------------------------------------------------------------- the pose, and the file

LIE_BACK = np.radians(50)      # tipped towards whoever looks at it (they stand on +z), head towards them
cos, sin = np.cos(LIE_BACK), np.sin(LIE_BACK)
tip = np.array([[1, 0, 0], [0, cos, -sin], [0, sin, cos]])
head_pos = head_pos @ tip.T
leaf_pos = leaf_pos @ tip.T
floor = min(head_pos[:, 1].min(), leaf_pos[:, 1].min())
head_pos[:, 1] -= floor; leaf_pos[:, 1] -= floor

parts = [np.asarray(x, dtype=t) for x, t in ((head_pos, np.float32), (head_uv, np.float32), (head_idx, np.uint32), (leaf_pos, np.float32), (leaf_uv, np.float32), (leaf_idx, np.uint32))]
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
    'asset': {'version': '2.0', 'generator': 'tools/build/cauliflower.py'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'cauliflower', 'mesh': 0}],
    'meshes': [{'name': 'cauliflower', 'primitives': [
        {'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2, 'material': 0},
        {'attributes': {'POSITION': 3, 'TEXCOORD_0': 4}, 'indices': 5, 'material': 1}]}],
    'materials': [
        {'name': 'head', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.95}, 'normalTexture': {'index': 1, 'scale': 1}},
        {'name': 'leaves', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 2}, 'metallicFactor': 0, 'roughnessFactor': 0.8}}],
    'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}, {'source': 2, 'sampler': 1}],
    'samplers': [{'wrapS': 10497, 'wrapT': 33071, 'magFilter': 9729, 'minFilter': 9987}, {'wrapS': 33071, 'wrapT': 33071, 'magFilter': 9729, 'minFilter': 9987}],
    'images': [{'uri': 'textures/head_baseColor.png'}, {'uri': 'textures/head_normal.png'}, {'uri': 'textures/leaf_baseColor.png'}],
    'buffers': [{'uri': 'scene.bin', 'byteLength': len(blob)}], 'bufferViews': views, 'accessors': accessors,
}
json.dump(gltf, open(os.path.join(out, 'scene.gltf'), 'w'))
size = np.concatenate([head_pos, leaf_pos]); size = size.max(0) - size.min(0)
print(f'cauliflower: head {len(head_idx):,} faces, leaves {len(leaf_idx):,} faces · size {size.round(2)}')
