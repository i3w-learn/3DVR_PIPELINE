/**
 * A toy model of the land and the water ("ज़मीन और पानी"), for the lesson
 * tools/build/landforms.js in the place app/stages/dhartinaksha.json.
 *
 * In front of the child is one big model like a relief map on a sloping
 * table, wide enough to lie round them: white-topped mountains at the back in
 * the middle, round green hills to the right, a flat plain with fields down
 * in front, a sandy desert at the far right, a blue river from the mountains
 * across the plain to the sea, a round lake, the sea on the left with an
 * island in it, and beyond the sea the deep blue ocean. Along the bottom runs
 * the top of a toy fort wall, and a girl stands in its corner, looking out.
 *
 * A step names one form. Its place on the model lights up warmly and rises a
 * little: that is WHERE it is. Then a big copy of it comes out of that place
 * and stands in the middle, near the child, with its word: that is WHAT it
 * is, and there it does what the voice says. Near the end it goes back.
 *
 * ## Time
 *
 * Everything is a plain sum of which step the class is on and how many
 * seconds into it (lesson-seconds.js), so every headset sees the same and the
 * teacher's Pause holds it. When each word is said is different in each
 * language: `times` has a table for each, and the one for the voice that is
 * playing is used.
 *
 * ## Where things are
 *
 * The model is drawn as the teacher's flat picture (1280 by 720) shows it:
 * `spot(px, py)` gives the place on the sloping table that is seen at that
 * dot. Everything is drawn from simple shapes; nothing is downloaded.
 */

import { drum, painted } from './habithome.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 once `takes` seconds have gone by after it. */
const ease = (t, from, takes) => smooth((t - from) / takes);
/** 1 between `from` and `to`, coming and going over `soft` seconds. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** From nothing to its size, a little past it and back. */
const popUp = (t) => (t <= 0 ? 0 : smooth(t / 0.45) * (1 + 0.12 * Math.sin(clamp01(t / 0.7) * Math.PI)));
/** A hop that begins at `from`: 0, up to 1, and 0 again. */
const hop = (t, from, takes = 0.6) => { const k = (t - from) / takes; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
/** The same whim for the same number every time, 0 to 1. */
const whim = (n) => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

/* -------------------------------------------------------------- colours -- */

const ROCK = '#8579b0', ROCK_LIGHT = '#9d93c4', ROCK_DARK = '#6f659d', SNOW = '#ffffff';
const GRASS = '#8fd15f', HILL = '#5fb850', HILL_LIGHT = '#79c95f', FIELD = '#5fb04a', GOLD = '#f4c33c', EARTH = '#c98f58';
const SAND = '#f5cf73', SAND_DARK = '#d39a45', BEACH = '#fbe6ab';
const RIVER = '#3fa9f0', SEA = '#4fb6ee', OCEAN = '#2560b8', FOAM = '#ffffff';
const TRAY = '#f7efe0', STONE = '#d9a066', STONE_LIGHT = '#e9bb83', STONE_DARK = '#bd8449';
const RED = '#e8443a', WHITE = '#fffaf0', WOOD = '#b9743c', WOOD_DARK = '#8f5529';
const INK = '#2b1d16', MOUTH = '#a8323d', CHEEK = '#f29a8e', HAIR = '#2e211c';
/** The warm light of a named place, and the one colour all the land and all the water turn in the last step. */
const WARM = new THREE.Color('#ffd27a'), BRIGHT = new THREE.Color('#5fdcff'), LANDS = new THREE.Color('#ffa51c'), WATERS = new THREE.Color('#168bff');

const GIRL = { skin: '#d9a070', frock: '#ef5873', trim: '#ffd23f', sleeve: '#ef5873', shoe: '#3f7fc0', ribbon: '#ffd23f', bunches: true };
const FARMER = { skin: '#b97a4c', shirt: '#fff6e0', shorts: '#fff6e0', trim: '#e8443a', sleeve: '#fff6e0', shoe: '#8f5529', turban: '#f0592a' };

/* ------------------------------------------------------------- measures -- */

const EYE = 1.25, F = 437;
/** A sloping table: how far off its front edge is, how high that edge is, and how steep it is. */
const table = (far, high, steep) => ({ far, high, steep, sin: Math.sin(steep), cos: Math.cos(steep) });
const MODEL = table(3.1, 0.08, 0.68);
/** The place on the model that the flat picture shows at a dot: metres across, metres up the slope. */
function spot(px, py) {
  const w = (py - 360) / F;
  const y = (EYE - MODEL.high - w * MODEL.far) / (MODEL.sin + w * MODEL.cos);
  return [((px - 640) / F) * (MODEL.far + y * MODEL.cos), y];
}

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 16, down = 10) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const slab = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
const moved = (parts, matrix) => parts.map((part) => ({ ...part, matrix: matrix.clone().multiply(part.matrix) }));

/** One thing of matte colour from its parts. `own` gives it a material of its own, so that it can light up or go pale. */
function made(parts, { own = false, casts = true, facets = false } = {}) {
  const material = own || facets ? flatMaterial().clone() : flatMaterial();
  if (facets) material.flatShading = true;
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A closed soft outline through these places; a place given twice makes a firm corner. */
function outline(points) {
  const shape = new THREE.Shape();
  const n = points.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const [sx, sy] = mid(points[n - 1], points[0]);
  shape.moveTo(sx, sy);
  points.forEach((p, i) => { const [x, y] = mid(p, points[(i + 1) % n]); shape.quadraticCurveTo(p[0], p[1], x, y); });
  return shape;
}
/** A round-cornered soft patch, a little uneven: half its width, half its height, its middle. */
function patch(rx, ry, cx = 0, cy = 0, { square = 2.6, uneven = 0.03, seed = 1, n = 28 } = {}) {
  const points = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a);
    const r = 1 / (Math.abs(c) ** square + Math.abs(s) ** square) ** (1 / square);
    const k = r * (1 + uneven * Math.sin(a * 3 + seed) + uneven * 0.7 * Math.sin(a * 5 + seed * 2.3));
    points.push([cx + rx * c * k, cy + ry * s * k]);
  }
  return points;
}

/** A flat piece cut to an outline, its top `top` over the table and `thick` deep, with a round edge. */
function tile(shape, top, thick, color, { map = null, side = null, bevel = 0.018, casts = false } = {}) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.002, thick - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: 5 });
  geometry.translate(0, 0, top - thick + bevel);
  const look = (c, m) => new THREE.MeshStandardMaterial({ color: c, map: m, roughness: 0.85, metalness: 0 });
  const mesh = new THREE.Mesh(geometry, [look(color, map), look(side ?? new THREE.Color(color).multiplyScalar(0.86), null)]);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** A gold edge round a flat piece, seen while the piece is named. */
function rim(shape, top) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.055, bevelSegments: 1, curveSegments: 5 });
  geometry.translate(0, 0, top);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#ffc21a', toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** The same gold edge for a thing that stands up: a little bigger than it is, and only its far side drawn. */
function halo(parts) {
  const mesh = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ color: '#ffc21a', side: THREE.BackSide, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A flat ribbon along a line of places, `wide` metres (or a width for each place), its picture running along it. */
function ribbon(points, wide, top, material, steps = 90) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const long = curve.getLength(), position = [], uv = [], index = [], normal = [];
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps, p = curve.getPointAt(k), d = curve.getTangentAt(k), w = (typeof wide === 'function' ? wide(k) : wide) / 2;
    position.push(p.x - d.y * w, p.y + d.x * w, top, p.x + d.y * w, p.y - d.x * w, top);
    uv.push(k, 1, k, 0);
    normal.push(0, 0, 1, 0, 0, 1);
    if (i < steps) { const a = i * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.userData.long = long;
  return mesh;
}

/** The band between two outlines with the same number of places, that can be lit little by little all the way round. */
function band(outer, inner, top, color, turns = 0.25) {
  const n = outer.length, position = [], index = [];
  const start = Math.round(n * turns);
  for (let i = 0; i <= n; i += 1) {
    const a = outer[(i + start) % n], b = inner[(i + start) % n];
    position.push(a[0], a[1], top, b[0], b[1], top);
    if (i < n) { const v = i * 2; index.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.userData.pieces = n;
  mesh.renderOrder = 2;
  return mesh;
}
function lightRound(mesh, k, beat = 0, strong = 0.72) {
  mesh.visible = k > 0.005;
  mesh.geometry.setDrawRange(0, Math.round(clamp01(k) * mesh.userData.pieces) * 6);
  mesh.material.opacity = strong + (0.92 - strong) * beat;
}

/* ------------------------------------------------------------ paintings -- */

/** Soft wave marks on a colour that the material gives: repeats every way. */
function ripplePaint(strength = 0.5) {
  const map = painted(256, 256, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(20,60,120,0.10)';
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = `rgba(255,255,255,${strength})`;
    c.lineWidth = 7;
    c.lineCap = 'round';
    for (const [x, y] of [[40, 50], [168, 114], [40, 178], [168, 242]]) {
      for (const dx of [-256, 0, 256]) {
        c.beginPath();
        c.arc(x + dx, y, 24, Math.PI * 0.15, Math.PI * 0.85);
        c.arc(x + dx + 44, y, 24, Math.PI * 0.85, Math.PI * 0.15, true);
        c.stroke();
      }
    }
  });
  return map;
}
/** Small waves that run along a river. */
function flowPaint() {
  return painted(128, 64, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = 'rgba(20,70,140,0.12)';
    c.fillRect(0, 0, 128, 64);
    c.strokeStyle = 'rgba(255,255,255,0.95)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    for (const [x, y] of [[20, 20], [84, 42]]) {
      c.beginPath(); c.moveTo(x, y - 9); c.quadraticCurveTo(x + 16, y, x, y + 9); c.stroke();
    }
  });
}
/** One soft bright patch in the middle of a long strip: the light that runs down the river. */
function runnerPaint() {
  const map = painted(256, 8, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.38, 'rgba(255,244,170,0.35)');
    g.addColorStop(0.5, 'rgba(255,252,220,1)'); g.addColorStop(0.56, 'rgba(255,244,170,0.4)'); g.addColorStop(0.64, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 8);
  });
  map.wrapS = THREE.ClampToEdgeWrapping;
  return map;
}
function glowPaint() {
  return painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(0.75, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
}
/** A four-pointed sparkle. */
function sparkPaint() {
  return painted(64, 64, (c) => {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(32, 0);
    for (const [cx, cy, x, y] of [[35, 29, 64, 32], [35, 35, 32, 64], [29, 35, 0, 32], [29, 29, 32, 0]]) c.quadraticCurveTo(cx, cy, x, y);
    c.fill();
  });
}
function card(w, h, map, more = {}) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ------------------------------------------------------------ the forms -- */

const FACES = 11;
/** How far out a mountain's side is at height `k` of it (0 foot, 1 top), on side `i`. */
const flank = (seed, i, k) => (1 - k) ** 1.12 * (1 + 0.2 * (whim(seed * 17 + (i % FACES)) - 0.5) * 2 * (1 - k * 0.6)) + 0.012;
/** One mountain, its foot at 0: `r` metres to the side and `h` high, in flat faces like cut wood. */
function peakParts(r, h, seed, x = 0, z = 0, color = ROCK) {
  const LEVELS = [0, 0.22, 0.46, 0.7, 0.88, 1], corners = [], triangles = [];
  const at = (i, l) => {
    const k = LEVELS[l], a = ((i + (l % 2) * 0.5) / FACES) * TAU, w = r * flank(seed + l * 3, i, k);
    return [Math.sin(a) * w, h * k, Math.cos(a) * w];
  };
  for (let l = 0; l < LEVELS.length - 1; l += 1) {
    for (let i = 0; i < FACES; i += 1) {
      const a = at(i, l), b = at(i + 1, l), c = at(i, l + 1), d = at(i + 1, l + 1);
      if (l % 2 === 0) triangles.push([a, b, c], [b, d, c]); else triangles.push([a, b, d], [a, d, c]);
    }
  }
  const parts = [];
  // Three shades of the rock, face by face, so that it reads as cut and not as moulded.
  [[color, 0], [ROCK_LIGHT, 1], [ROCK_DARK, 2]].forEach(([tone, which]) => {
    corners.length = 0;
    triangles.forEach((tri, n) => { if (Math.floor(whim(seed * 5 + n) * 3) === which) corners.push(...tri.flat()); });
    if (!corners.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...corners], 3));
    parts.push({ geometry, matrix: place(x, 0, z), color: tone, flat: true });
  });
  return parts;
}
/** The snow on it: a cap that lies just over the rock and hangs down in points. Its top is at 0, so it can grow from there. */
function snowParts(r, h, seed, down = 0.42, x = 0, y = 0, z = 0) {
  const n = 22, corners = [], RINGS = 4;
  const low = (i) => down * ((i % n) % 2 ? 0.6 + 0.12 * whim(seed + (i % n)) : 0.92 + 0.16 * whim(seed + (i % n)));
  const at = (i, ring) => {
    const k = 1 - low(i) * (ring / RINGS), a = (i / n) * TAU;
    const w = r * (1 - k) ** 1.12 * (ring === RINGS ? 1.13 : 1.24) + 0.03 * (h > 1 ? 1 : h);
    return [Math.sin(a) * w, h * (k - 1) + (ring === 0 ? h * 0.018 : 0), Math.cos(a) * w];
  };
  for (let i = 0; i < n; i += 1) for (let ring = 0; ring < RINGS; ring += 1) {
    const a = at(i, ring + 1), b = at(i + 1, ring + 1), c = at(i, ring), d = at(i + 1, ring);
    corners.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  return [{ geometry, matrix: place(x, y, z), color: SNOW, flat: true }];
}

/** A round hill, half a ball: its foot at 0. */
const dome = (r, h, x, z, color, deep = 0.8) => ({ geometry: new THREE.SphereGeometry(1, 30, 14, 0, TAU, 0, Math.PI / 2), matrix: place(x, 0, z, { sx: r, sy: h, sz: r * deep }), color, shade: [0.82, 1.08] });
const treeParts = (x, y, z, s = 1) => moved([
  drum(0.025, 0.035, 0.14, 0, 0.07, 0, WOOD, {}, 8),
  ball(0.1, 0, 0.2, 0, '#3f9a45', {}, [0.8, 1.1], 12, 9), ball(0.07, 0.05, 0.28, 0.01, '#52ad51', {}, [0.85, 1.1], 10, 8),
], place(x, y, z, { sx: s, sy: s, sz: s }));

/** Low dunes: a round patch of sand whose top is pushed up in long curved ridges, soft on one side and steep on the other. */
const DUNES = [[-0.5, 0.86, 0.5, 0.3], [0.55, 0.98, 0.56, 0.3], [-0.05, 1.3, 0.62, 0.3], [-0.95, 1.2, 0.4, 0.24], [0.98, 1.24, 0.4, 0.24]];
function duneUp(x, y, ridges = DUNES) {
  let up = 0;
  for (const [cx, cy, high, wide] of ridges) {
    const bend = (x - cx) * 0.9, line = cy + 0.28 * bend * bend, d = y - line;
    const across = Math.exp(-(((x - cx) / (wide * 2.4)) ** 2));
    up = Math.max(up, high * across * Math.exp(-((d / (d > 0 ? wide * 0.34 : wide)) ** 2)));
  }
  return up;
}
function dunePatch(rx, ry, cx, cy, up, color) {
  const rings = 40, around = 90, position = [], index = [], tint = [], light = new THREE.Color(color), dark = new THREE.Color(SAND_DARK), tone = new THREE.Color();
  const edge = patch(rx, ry, cx, cy, { n: around, uneven: 0.02, square: 2.4 });
  for (let r = 0; r <= rings; r += 1) {
    for (let i = 0; i <= around; i += 1) {
      const [ex, ey] = edge[i % around], k = r / rings, x = lerp(cx, ex, k), y = lerp(cy, ey, k);
      const high = up(x, y), left = up(x - 0.05, y), front = up(x, y - 0.04);
      position.push(x, y, high * smooth((1 - k) / 0.16));
      // The side that falls away to the right is in shade, and small ripples run over the flat sand.
      tone.copy(light).lerp(dark, clamp01((left - high) * 9 + (front - high) * 4) * 0.95 + 0.1 * (0.5 + 0.5 * Math.sin(y * 60 + 5 * Math.sin(x * 3))) * (1 - clamp01(high * 5)));
      tint.push(tone.r, tone.g, tone.b);
      if (r < rings && i < around) { const a = r * (around + 1) + i; index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2); }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }));
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** One board of toy-theatre waves: pointed crests, round hollows, a white line of foam along the top. */
function waveRow(wide, high, color, crest = 0.36) {
  const n = Math.round(wide / crest), w = wide / n, deep = 0.1;
  const top = (shape, lift, back = false) => {
    for (let i = 0; i < n; i += 1) {
      const k = back ? n - i : i, a = -wide / 2 + k * w, b = a + (back ? -w : w);
      shape.quadraticCurveTo((a + b) / 2, high - deep * 1.9 + lift, b, high + lift);
    }
  };
  const board = new THREE.Shape();
  board.moveTo(-wide / 2 - 0.16, -0.12); board.quadraticCurveTo(-wide / 2 - 0.13, high * 0.75, -wide / 2, high); top(board, 0); board.quadraticCurveTo(wide / 2 + 0.13, high * 0.75, wide / 2 + 0.16, -0.12); board.closePath();
  const foam = new THREE.Shape();
  foam.moveTo(-wide / 2, high - 0.035); foam.lineTo(-wide / 2, high + 0.012); top(foam, 0.012); foam.lineTo(wide / 2, high - 0.035); top(foam, -0.035, true); foam.closePath();
  const cut = (shape, depth, z, tone) => ({ geometry: new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 7 }), matrix: place(0, 0, z), color: tone });
  return made([cut(board, 0.04, -0.02, color), cut(foam, 0.02, 0.012, FOAM)], { own: true, casts: false });
}

/* ------------------------------------------------- living things, boats -- */

function headParts(kid) {
  const parts = [
    ball(0.165, 0, 0, 0, kid.skin, {}, [0.9, 1.04], 22, 16),
    ball(0.027, -0.1, -0.04, 0.125, CHEEK, { sy: 0.8, sz: 0.35 }, [1, 1], 10, 8),
    ball(0.027, 0.1, -0.04, 0.125, CHEEK, { sy: 0.8, sz: 0.35 }, [1, 1], 10, 8),
    { geometry: new THREE.TorusGeometry(0.05, 0.009, 6, 16, Math.PI * 0.72), matrix: place(0, -0.026, 0.153, { rx: 0.18, rz: Math.PI * 1.14 }), color: MOUTH },
  ];
  for (const side of [-1, 1]) {
    parts.push(ball(0.023, side * 0.06, 0.014, 0.149, INK, { sz: 0.5 }, [1, 1], 12, 10), ball(0.0075, side * 0.06 + 0.009, 0.024, 0.16, '#ffffff', {}, [1, 1], 8, 6));
    if (kid.bunches) parts.push(ball(0.072, side * 0.19, 0.075, -0.03, HAIR, {}, [0.9, 1.25], 14, 10), ball(0.026, side * 0.152, 0.118, 0.012, kid.ribbon, {}, [0.95, 1.05], 10, 8));
    else parts.push(ball(0.03, side * 0.162, -0.008, 0, kid.skin, {}, [0.92, 1.03], 10, 8));
  }
  if (kid.turban) {
    parts.push(
      ball(0.17, 0, 0.09, -0.01, kid.turban, { sx: 1.08, sy: 0.72 }, [0.85, 1.08], 20, 12),
      { geometry: new THREE.TorusGeometry(0.135, 0.05, 8, 24), matrix: place(0, 0.075, -0.005, { rx: Math.PI / 2 - 0.12 }), color: new THREE.Color(kid.turban).offsetHSL(0.02, 0, 0.06) },
      ball(0.05, 0.02, 0.2, 0.02, kid.turban, {}, [0.95, 1.1], 12, 8),
    );
  } else parts.push({ geometry: new THREE.SphereGeometry(0.174, 24, 12, 0, TAU, 0, 1.25), matrix: place(0, 0.004, -0.008, { rx: -0.42 }), color: HAIR, shade: [0.9, 1.25] });
  return parts;
}
/** A person a metre tall, from round shapes: head, arms and legs turn about their own joints. */
function makeKid(kid) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const torso = kid.frock
    ? [{ ...drum(0.092, 0.205, 0.37, 0, 0.475, 0, kid.frock, {}, 22), shade: [0.84, 1.04] }, drum(0.21, 0.21, 0.03, 0, 0.3, 0, kid.trim, {}, 22)]
    : [{ ...drum(0.105, 0.15, 0.32, 0, 0.5, 0, kid.shirt, {}, 20), shade: [0.88, 1.04] }, { ...drum(0.13, 0.135, 0.2, 0, 0.32, 0, kid.shorts, {}, 20), shade: [0.84, 1.0] }, slab(0.06, 0.3, 0.03, 0.09, 0.5, 0.125, kid.trim, { rz: 0.1, rx: -0.1 })];
  torso.push(ball(0.1, 0, 0.655, 0, kid.trim, { sy: 0.3 }, [1, 1], 14, 8));
  body.add(made(torso));
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  head.add(made(moved(headParts(kid), place(0, 0.16, 0))));
  body.add(head);
  const arm = (side) => {
    const group = new THREE.Group();
    group.position.set(side * 0.118, 0.625, 0);
    group.add(made([rod([0, 0, 0], [0, -0.1, 0], 0.043, kid.sleeve, 8), rod([0, -0.08, 0], [0, -0.255, 0], 0.032, kid.skin, 8), ball(0.045, 0, -0.275, 0, kid.skin, {}, [0.95, 1.02], 10, 8)]));
    body.add(group);
    return group;
  };
  const leg = (side) => {
    const group = new THREE.Group();
    group.position.set(side * 0.068, 0.33, 0);
    group.add(made([rod([0, 0, 0], [0, -0.285, 0], 0.04, kid.skin, 8), ball(0.056, 0, -0.295, 0.022, kid.shoe, { sy: 0.62, sz: 1.45 }, [0.9, 1.05], 10, 8)]));
    root.add(group);
    return group;
  };
  return { root, body, head, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1) };
}
/** Pose a person: arms as [forwards, outwards]. */
function pose(kid, { yaw = 0, stride = 0, going = 0, armL = [0, 0.14], armR = [0, 0.14], look = [0, 0], now = 0 }) {
  const swing = Math.sin(stride) * going;
  kid.root.rotation.y = yaw;
  kid.body.position.y = 0.02 * Math.abs(swing);
  kid.body.rotation.z = 0.02 * Math.sin(now * 1.3);
  kid.legL.rotation.x = 0.6 * swing; kid.legR.rotation.x = -0.6 * swing;
  kid.armL.rotation.set(armL[0] - 0.5 * swing, 0, -armL[1]);
  kid.armR.rotation.set(armR[0] + 0.5 * swing, 0, armR[1]);
  kid.head.rotation.set(look[1], look[0], 0.05 * Math.sin(now * 0.9));
}

/** A kind camel with one hump, about a metre high, walking to the right (+x). */
function makeCamel() {
  const FUR = '#cf9450', PALE = '#e4b577', DARK = '#8a5a2c';
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const neck = [[0.26, 0.6], [0.4, 0.56], [0.49, 0.66], [0.52, 0.8], [0.54, 0.9]];
  body.add(made([
    ball(1, 0, 0.6, 0, FUR, { sx: 0.36, sy: 0.19, sz: 0.17 }, [0.84, 1.06], 22, 14),
    ball(1, -0.02, 0.73, 0, FUR, { sx: 0.2, sy: 0.19, sz: 0.13 }, [0.88, 1.08], 18, 12),
    ...neck.slice(1).map((p, i) => rod([...neck[i], 0], [...p, 0], 0.078 - i * 0.006, FUR, 12)), ...neck.map(([x, y], i) => ball(0.079 - i * 0.006, x, y, 0, FUR, {}, [0.95, 1.03], 12, 8)),
    // A bright cloth over the back, with a yellow hem.
    ball(1, -0.02, 0.655, 0, '#e8443a', { sx: 0.23, sy: 0.16, sz: 0.182 }, [0.92, 1.04], 20, 12), { geometry: new THREE.TorusGeometry(0.2, 0.016, 6, 30), matrix: place(-0.02, 0.6, 0, { rx: Math.PI / 2, sy: 0.88 }), color: '#ffd23f' },
    rod([-0.34, 0.64, 0], [-0.41, 0.44, 0], 0.014, FUR, 6), ball(0.03, -0.415, 0.42, 0, DARK, {}, [1, 1], 8, 6),
  ]));
  head.position.set(0.55, 0.92, 0);
  head.add(made([
    ball(1, 0.03, 0.02, 0, FUR, { sx: 0.12, sy: 0.09, sz: 0.085 }, [0.9, 1.05], 16, 12), ball(1, 0.145, -0.015, 0, PALE, { sx: 0.085, sy: 0.064, sz: 0.068 }, [0.92, 1.04], 14, 10),
    ball(0.06, -0.03, 0.09, 0, DARK, { sx: 1.1, sy: 0.6 }, [0.9, 1.1], 10, 8),
    ...[-1, 1].flatMap((s) => [
      ball(0.024, 0.055, 0.05, s * 0.074, INK, { sz: 0.6 }, [1, 1], 12, 8), ball(0.009, 0.063, 0.06, s * 0.09, '#ffffff', {}, [1, 1], 8, 6),
      ball(0.024, 0.1, 0.0, s * 0.072, CHEEK, { sy: 0.7, sz: 0.3 }, [1, 1], 8, 6),
      ball(0.03, -0.055, 0.1, s * 0.062, FUR, { sy: 1.4, sz: 0.6 }, [0.9, 1.05], 10, 8),
      { geometry: new THREE.TorusGeometry(0.05, 0.007, 5, 12, Math.PI * 0.6), matrix: place(0.14, -0.005, s * 0.066, { rz: Math.PI * 1.2 }), color: MOUTH },
    ]),
  ]));
  const legs = [[0.21, 0.08], [0.21, -0.08], [-0.21, 0.08], [-0.21, -0.08]].map(([x, z]) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.52, z);
    leg.add(made([rod([0, 0.04, 0], [0, -0.26, 0], 0.046, FUR, 9), ball(0.044, 0, -0.26, 0, PALE, {}, [1, 1], 10, 8), rod([0, -0.26, 0], [0, -0.49, 0], 0.031, FUR, 9), ball(0.05, 0.012, -0.5, 0, PALE, { sy: 0.45, sx: 1.2 }, [1, 1], 10, 8)]));
    root.add(leg);
    return leg;
  });
  root.add(body, head);
  return { root, body, head, legs };
}
function walkCamel(camel, stride, going, now) {
  const { legs, body, head } = camel, w = 0.42 * going;
  legs.forEach((leg, i) => { leg.rotation.z = w * Math.sin(stride + [0, Math.PI, Math.PI, 0][i]); });
  body.position.y = 0.014 * going * Math.sin(stride * 2);
  head.position.y = 0.92 + 0.02 * going * Math.sin(stride * 2) + 0.006 * Math.sin(now * 1.4);
  head.rotation.set(0, -0.5, 0.05 * Math.sin(stride) * going);
}

/** A hull seen from the side: `long` from end to end, `high` from keel to rail, both ends sweeping up. */
function hull(long, high, deep, color, x = 0, y = 0) {
  const shape = new THREE.Shape(), a = long / 2;
  shape.moveTo(-a, high); shape.quadraticCurveTo(0, high * 0.78, a, high * 1.1); shape.quadraticCurveTo(a * 0.86, 0, a * 0.55, 0); shape.lineTo(-a * 0.62, 0); shape.quadraticCurveTo(-a * 0.92, 0, -a, high);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: deep - 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
  geometry.translate(0, 0, -deep / 2 + 0.015);
  return { geometry, matrix: place(x, y, 0), color, shade: [0.84, 1.05] };
}
const rowBoatParts = () => [
  hull(0.8, 0.2, 0.3, RED), slab(0.66, 0.03, 0.31, 0, 0.165, 0, '#ffd23f'), slab(0.56, 0.02, 0.22, 0, 0.19, 0, WOOD_DARK),
  slab(0.07, 0.03, 0.26, -0.13, 0.205, 0, WOOD), slab(0.07, 0.03, 0.26, 0.15, 0.205, 0, WOOD),
  rod([-0.1, 0.3, 0.02], [0.12, 0.02, 0.27], 0.012, WOOD, 6), ball(1, 0.145, -0.01, 0.295, WOOD, { sx: 0.03, sy: 0.075, sz: 0.012, rx: -0.6, rz: 0.4 }, [1, 1], 10, 6),
];
function sail(points, color, z = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  points.slice(1).forEach((p) => (p.length === 4 ? shape.quadraticCurveTo(...p) : shape.lineTo(...p)));
  return { geometry: new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false, curveSegments: 8 }), matrix: place(0, 0, z), color };
}
const sailBoatParts = (color, stripe) => [
  hull(0.72, 0.17, 0.22, color), slab(0.62, 0.025, 0.23, 0, 0.14, 0, WHITE), rod([-0.02, 0.12, 0], [-0.02, 0.92, 0], 0.013, WOOD, 7),
  sail([[0.01, 0.2], [0.36, 0.22], [0.26, 0.6, 0.01, 0.88], [0.01, 0.2]], WHITE), sail([[-0.05, 0.22], [-0.05, 0.8], [-0.24, 0.5, -0.31, 0.22], [-0.05, 0.22]], stripe),
  sail([[-0.02, 0.9], [0.12, 0.94], [-0.02, 0.98], [-0.02, 0.9]], RED),
];
const shipParts = () => [
  hull(1.7, 0.36, 0.34, '#274a7d'), slab(1.36, 0.05, 0.345, -0.05, 0.05, 0, RED), slab(1.5, 0.03, 0.35, 0, 0.325, 0, WHITE),
  slab(1.0, 0.13, 0.28, -0.1, 0.41, 0, WHITE), slab(0.76, 0.12, 0.24, -0.12, 0.53, 0, '#f4ead6'), slab(0.24, 0.12, 0.24, 0.1, 0.65, 0, WHITE), slab(0.3, 0.02, 0.27, 0.1, 0.715, 0, RED),
  ...[-0.48, -0.32, -0.16, 0, 0.16, 0.3].map((x) => ball(0.03, x, 0.41, 0.142, '#3f8fd0', { sz: 0.3 }, [1, 1], 10, 6)), ...[-0.38, -0.24, -0.1, 0.04, 0.18].map((x) => slab(0.07, 0.05, 0.01, x, 0.535, 0.122, '#3f8fd0')), slab(0.17, 0.05, 0.01, 0.1, 0.66, 0.122, '#3f8fd0'),
  ...[-0.36, -0.12].flatMap((x) => [drum(0.062, 0.068, 0.26, x, 0.71, 0, RED, {}, 14), drum(0.064, 0.064, 0.05, x, 0.84, 0, '#33363f', {}, 14), drum(0.066, 0.067, 0.05, x, 0.75, 0, WHITE, {}, 14)]),
  rod([0.62, 0.34, 0], [0.62, 0.72, 0], 0.01, WOOD, 6), sail([[0.62, 0.62], [0.76, 0.665], [0.62, 0.71], [0.62, 0.62]], '#ffd23f'),
];
function makeShip() {
  const root = new THREE.Group();
  root.add(made(shipParts()));
  const puffs = [0, 1, 2, 3, 4, 5].map(() => { const puff = made([ball(0.09, 0, 0, 0, '#f3f5f8', {}, [0.85, 1.02], 12, 8)], { casts: false }); root.add(puff); return puff; });
  return { root, puffs };
}
function steam(ship, now) {
  ship.puffs.forEach((puff, i) => {
    const p = (now * 0.35 + i / 6) % 1, x = i % 2 ? -0.36 : -0.12;
    puff.position.set(x - 0.32 * p, 0.9 + 0.42 * p, 0);
    puff.scale.setScalar(Math.max(0.01, (0.4 + 1.1 * p) * smooth((1 - p) / 0.3)));
  });
}
/** A lighthouse a metre high, in bands of red and white; its lamp room is on top and its light turns. */
function makeLighthouse(glow) {
  const root = new THREE.Group(), r = (y) => 0.15 - 0.065 * (y / 0.72), parts = [drum(0.19, 0.21, 0.05, 0, 0.025, 0, '#d9cbb4', {}, 24)];
  for (let i = 0; i < 6; i += 1) { const y = 0.05 + i * 0.112; parts.push(drum(r(y + 0.112), r(y), 0.112, 0, y + 0.056, 0, i % 2 ? WHITE : RED, {}, 24)); }
  parts.push(
    drum(0.125, 0.115, 0.03, 0, 0.735, 0, '#4a4f5c', {}, 24), drum(0.066, 0.066, 0.12, 0, 0.81, 0, '#fff2a0', {}, 16), { geometry: new THREE.ConeGeometry(0.1, 0.1, 20), matrix: place(0, 0.92, 0), color: RED }, ball(0.018, 0, 0.98, 0, '#ffd23f', {}, [1, 1], 8, 6),
    ...[0, 1, 2, 3, 4, 5].map((i) => rod([Math.sin(i * 1.047) * 0.068, 0.75, Math.cos(i * 1.047) * 0.068], [Math.sin(i * 1.047) * 0.068, 0.87, Math.cos(i * 1.047) * 0.068], 0.006, '#4a4f5c', 5)),
    slab(0.075, 0.13, 0.02, 0, 0.11, 0.145, WOOD_DARK, { rx: -0.09 }), slab(0.045, 0.06, 0.02, 0, 0.34, 0.121, '#3f6f9f', { rx: -0.09 }), slab(0.045, 0.06, 0.02, 0, 0.56, 0.1, '#3f6f9f', { rx: -0.09 }),
  );
  root.add(made(parts));
  const lamp = card(0.5, 0.5, glow, { color: '#ffe24a' });
  lamp.position.set(0, 0.81, 0.08);
  const beams = new THREE.Group();
  beams.position.set(0, 0.81, 0);
  for (const side of [0, Math.PI]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.2, 1.1, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe46a', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    beam.geometry.rotateZ(Math.PI / 2); beam.geometry.translate(0.58, 0, 0);
    beam.rotation.y = side;
    beam.userData.castShadow = false; beam.userData.receiveShadow = false;
    beams.add(beam);
  }
  root.add(lamp, beams);
  return { root, lamp, beams };
}
/** A plump orange fish, side on, smiling, going to the right. */
const fishParts = () => [
  ball(1, 0, 0, 0, '#ff8a2c', { sx: 0.2, sy: 0.125, sz: 0.08 }, [0.95, 1.08], 20, 14), ball(1, 0.03, -0.035, 0, '#ffd08a', { sx: 0.15, sy: 0.085, sz: 0.081 }, [1, 1], 16, 10),
  sail([[-0.15, 0], [-0.34, 0.13], [-0.27, 0, -0.34, -0.13], [-0.15, 0]], '#f0592a', -0.007), sail([[-0.09, 0.09], [-0.03, 0.2, 0.09, 0.1], [-0.09, 0.09]], '#f0592a', -0.007),
  ball(0.034, 0.1, 0.03, 0.062, '#ffffff', { sz: 0.5 }, [1, 1], 12, 8), ball(0.019, 0.108, 0.032, 0.08, INK, { sz: 0.5 }, [1, 1], 10, 8), ball(0.02, 0.075, -0.02, 0.074, CHEEK, { sz: 0.3 }, [1, 1], 8, 6),
  { geometry: new THREE.TorusGeometry(0.036, 0.007, 5, 12, Math.PI * 0.66), matrix: place(0.13, -0.018, 0.062, { rz: Math.PI * 1.15, ry: 0.35 }), color: MOUTH },
];
function palmParts(x, y, z, s, lean = 0.12) {
  const top = [lean, 0.42, 0], parts = [rod([0, 0, 0], [lean * 0.4, 0.22, 0], 0.026, WOOD, 8), rod([lean * 0.4, 0.2, 0], top, 0.021, WOOD, 8)];
  for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU; parts.push(ball(1, top[0] + Math.cos(a) * 0.12, top[1] - 0.015, Math.sin(a) * 0.12, i % 2 ? '#3f9a45' : '#57b04f', { sx: 0.15, sy: 0.018, sz: 0.045, ry: -a, rz: -0.35 }, [0.9, 1.1], 10, 6)); }
  return moved(parts, place(x, y, z, { sx: s, sy: s, sz: s }));
}

/* ------------------------------------------------------------ the model -- */

/** Where each form is on the model: the dot its big copy comes out of. */
const HOMES = { mountain: [640, 330], hill: [850, 380], plain: [650, 495], desert: [1030, 440], river: [580, 435], lake: [700, 462], sea: [330, 480], island: [335, 445], ocean: [210, 375] };
/** How much of a full rise each place takes: a flat piece only a little, or it would cover its neighbours; and what each stands on. */
const RISE = { mountain: 1, hill: 1, island: 1, desert: 0.5, plain: 0.25, river: 0.35, lake: 0.5, sea: 0.3, ocean: 0.25 };
const ON = { mountain: 'plain', hill: 'plain', river: 'plain', lake: 'plain', island: 'sea' };
const ups = {};
const LAND = ['mountain', 'hill', 'plain', 'desert', 'island'], WATER = ['river', 'lake', 'sea', 'ocean'];
const NAMES = [...LAND, ...WATER];
/** The order they come up in when the lesson begins, from the back to the front, with the second each begins to rise. */
const RISES = { mountain: 0.2, ocean: 0.75, hill: 1.3, desert: 1.8, sea: 2.3, island: 2.9, plain: 1.05, lake: 3.4, river: 3.9 };

const px = (list) => list.map(([x, y]) => spot(x, y));
const RIVER_LINE = [[646, 388], [672, 404], [640, 420], [580, 424], [548, 441], [580, 462], [560, 483], [505, 478], [440, 470]];

function buildModel(maps) {
  const group = new THREE.Group(), forms = {};
  group.position.set(0, MODEL.high, -MODEL.far);
  group.rotation.x = MODEL.steep - Math.PI / 2;
  const form = (name, ...meshes) => { const g = new THREE.Group(); g.add(...meshes); group.add(g); forms[name] = g; return g; };
  const flat = (name, shape, top, ...rest) => { const edge = rim(shape, top - 0.03); form(name, tile(shape, top, ...rest), edge).userData.rim = edge; };
  /** Stand something upright on the slope at a dot of the picture. */
  const upright = (thing, x, y, up = 0) => { const [a, b] = spot(x, y); thing.position.set(a, b, up); thing.rotation.x = Math.PI / 2 - MODEL.steep; return thing; };
  const corners = (list) => outline(px(list));

  const tray = tile(corners([[100, 536], [100, 536], [116, 440], [126, 340], [126, 340], [400, 334], [640, 332], [880, 334], [1116, 340], [1116, 340], [1132, 440], [1146, 536], [1146, 536], [900, 528], [640, 522], [380, 528]]), -0.05, 0.12, TRAY);
  group.add(tray);

  flat('ocean', corners([[114, 528], [114, 528], [126, 440], [136, 347], [136, 347], [320, 342], [540, 340], [560, 400], [500, 470], [320, 526], [320, 526]]), 0.03, 0.09, OCEAN, { map: maps.sea });
  flat('sea', corners([[224, 527], [224, 527], [206, 494], [232, 462], [226, 430], [270, 408], [330, 402], [380, 384], [440, 378], [560, 376], [560, 516], [560, 516]]), 0.07, 0.09, SEA, { map: maps.sea });
  flat('plain', corners([[474, 341], [640, 338], [800, 338], [990, 341], [990, 341], [985, 440], [985, 526], [985, 526], [800, 519], [640, 515], [520, 519], [452, 525], [452, 525], [432, 498], [452, 470], [424, 444], [456, 414], [474, 384], [448, 362]]), 0.15, 0.17, GRASS, { side: '#c98f58' });
  flat('desert', corners([[950, 340], [1040, 342], [1108, 347], [1108, 347], [1122, 440], [1134, 530], [1134, 530], [1040, 529], [930, 525], [930, 525], [908, 492], [934, 452], [916, 412], [946, 376]]), 0.19, 0.2, SAND, { side: SAND_DARK });

  // The fields: neat strips of green and gold down in front, with rows in them.
  const rows = [];
  for (const [x0, x1, y0, y1, a, b] of [[590, 672, 488, 510, FIELD, '#8fd15f'], [684, 772, 488, 511, GOLD, '#e0a526'], [784, 884, 476, 513, FIELD, '#a5dc6e'], [476, 540, 498, 517, GOLD, '#e0a526'], [470, 530, 392, 410, FIELD, '#8fd15f']]) {
    const [ax, ay] = spot(x0, y1), [bx] = spot(x1, y1), [, by] = spot(x0, y0), n = 6, w = bx - ax;
    rows.push(slab(w + 0.04, by - ay + 0.04, 0.03, (ax + bx) / 2, (ay + by) / 2, 0.15, EARTH));
    for (let i = 0; i < n; i += 1) rows.push({ geometry: new THREE.CapsuleGeometry((by - ay) / n / 2.4, w - 0.06, 3, 8), matrix: place((ax + bx) / 2, ay + ((i + 0.5) / n) * (by - ay), 0.17, { rz: Math.PI / 2 }), color: i % 2 ? b : a });
  }
  forms.plain.add(made(rows, { own: true, casts: false }));

  // The mountains: five, the tallest in the middle.
  const range = [], caps = [];
  range.edge = [];
  for (const [x, y, r, h, seed] of [[566, 362, 0.72, 1.35, 4], [742, 362, 0.78, 1.5, 9], [800, 366, 0.55, 0.95, 13], [645, 372, 0.86, 2.0, 2], [512, 366, 0.5, 0.82, 21], [700, 378, 0.5, 0.95, 17]]) {
    const [a, b] = spot(x, y), at = (up) => new THREE.Matrix4().makeTranslation(a, b, 0.1).multiply(place(0, 0, 0, { rx: Math.PI / 2 - MODEL.steep })).multiply(place(0, up, 0));
    range.push(...moved(peakParts(r, h, seed), at(0)));
    range.edge.push(...moved(peakParts(r + 0.06, h + 0.13, seed), at(0)));
    caps.push(...moved(snowParts(r, h, seed, 0.36), at(h)));
  }
  form('mountain', halo(range.edge), made(range, { facets: true }), made(caps, { facets: true }));

  forms.mountain.userData.rim = forms.mountain.children[0];

  const hills = [], hillEdge = [];
  for (const [x, y, r, h, color] of [[884, 392, 0.56, 0.74, HILL], [812, 402, 0.46, 0.6, HILL_LIGHT], [850, 428, 0.5, 0.62, HILL], [918, 424, 0.36, 0.42, HILL_LIGHT]]) {
    const [a, b] = spot(x, y);
    hillEdge.push(...moved([dome(r + 0.045, h + 0.05, 0, 0, HILL)], new THREE.Matrix4().makeTranslation(a, b, 0.13).multiply(place(0, 0, 0, { rx: Math.PI / 2 - MODEL.steep }))));
    hills.push(...moved([dome(r, h, 0, 0, color), ...treesOn(r, h, 0, 0, 0.8, [[h > 0.6 ? -0.3 : 0.3, 0.3, 0.8]])], new THREE.Matrix4().makeTranslation(a, b, 0.13).multiply(place(0, 0, 0, { rx: Math.PI / 2 - MODEL.steep }))));
  }
  form('hill', halo(hillEdge), made(hills, { own: true })).userData.rim = forms.hill.children[0];

  // The desert's dunes.
  const [dx, dy] = spot(1025, 440), dunes = [];
  for (const [x, y, r, h] of [[985, 392, 0.5, 0.3], [1070, 386, 0.44, 0.24], [1030, 432, 0.5, 0.3], [1085, 470, 0.42, 0.26], [985, 478, 0.42, 0.24]]) {
    const [a, b] = spot(x, y);
    dunes.push(...moved([{ ...dome(r, h, 0, 0, SAND, 0.62), shade: [0.8, 1.04] }], new THREE.Matrix4().makeTranslation(a, b, 0.17).multiply(place(0, 0, 0, { rx: Math.PI / 2 - MODEL.steep }))));
  }
  forms.desert.add(made(dunes, { own: true }));
  forms.desert.userData.middle = [dx, dy];

  // The river, wider as it goes, with pale banks; and the light that runs down it.
  const line = px(RIVER_LINE), wide = (k) => lerp(0.13, 0.26, k);
  maps.flow.repeat.set(14, 1);
  form('river', ribbon(line, (k) => wide(k) + 0.07, 0.162, new THREE.MeshStandardMaterial({ color: BEACH, roughness: 0.9 })), ribbon(line, wide, 0.172, new THREE.MeshStandardMaterial({ color: RIVER, map: maps.flow, roughness: 0.7 })));
  const runner = ribbon(line, (k) => wide(k) + 0.1, 0.185, new THREE.MeshBasicMaterial({ map: maps.runModel, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  runner.renderOrder = 3;
  forms.river.add(runner);

  forms.river.add(forms.river.userData.rim = ribbon(line, (k) => wide(k) + 0.17, 0.158, new THREE.MeshBasicMaterial({ color: '#ffc21a', toneMapped: false, fog: false })));

  const [lx, ly] = spot(700, 456);
  form('lake', rim(outline(patch(0.52, 0.2, lx, ly, { square: 2, uneven: 0.02 })), 0.15), tile(outline(patch(0.52, 0.2, lx, ly, { square: 2, uneven: 0.02 })), 0.165, 0.05, BEACH, { bevel: 0.01 }), tile(outline(patch(0.46, 0.165, lx, ly, { square: 2, uneven: 0.02 })), 0.18, 0.04, RIVER, { map: maps.lake, bevel: 0.008 }));

  forms.lake.userData.rim = forms.lake.children[0];
  const [ix, iy] = spot(335, 448);
  const isle = new THREE.Group();
  isle.add(made([dome(0.26, 0.17, 0, 0, HILL_LIGHT, 0.7), ...palmParts(0.12, 0.12, 0.04, 0.62), ...palmParts(-0.14, 0.1, 0.02, 0.5, -0.1)], { own: true, casts: false }));
  upright(isle, 335, 446, 0.1);
  form('island', rim(outline(patch(0.36, 0.16, ix, iy, { square: 2, uneven: 0.04 })), 0.09), tile(outline(patch(0.36, 0.16, ix, iy, { square: 2, uneven: 0.04 })), 0.115, 0.06, BEACH, { bevel: 0.012 }), isle);

  forms.island.userData.rim = forms.island.children[0];

  // What each step has shown stays on the model, small.
  const small = {};
  const keep = (name, thing, x, y, up, size, yaw = 0) => { const g = new THREE.Group(); const t = new THREE.Group(); t.add(thing); t.rotation.y = yaw; t.scale.setScalar(size); g.add(t); upright(g, x, y, up); forms[name].add(g); small[name] = g; return g; };
  const camel = makeCamel(); walkCamel(camel, 0, 0, 0);
  keep('desert', camel.root, 1030, 494, 0.19, 0.46, Math.PI);
  keep('lake', made(rowBoatParts()), 700, 460, 0.17, 0.42);
  keep('sea', made(sailBoatParts('#e8443a', '#ffd23f')), 288, 502, 0.05, 0.42);
  small.sea.add(...[made(sailBoatParts('#2f8f6a', '#ff9d5c'))].map((b) => { b.scale.setScalar(0.4); const [a, y] = spot(396, 428), [c, z] = spot(288, 502); b.position.set(a - c, (y - z) * MODEL.sin, -(y - z) * MODEL.cos); return b; }));
  const house = makeLighthouse(maps.glow); house.beams.visible = false; house.lamp.visible = false;
  keep('island', house.root, 330, 446, 0.24, 0.42);
  const ship = makeShip(); ship.puffs.forEach((p) => { p.visible = false; });
  keep('ocean', ship.root, 236, 372, 0.02, 0.36);
  return { group, forms, runner, small, tray };
}

/* ------------------------------------------------------- the big copies -- */

/** A big copy stands on a sloping piece of its own in front of the model. */
function stand(steep, { x = 0, far = 2.15, high = 0.46 } = {}) {
  const root = new THREE.Group(), slope = new THREE.Group();
  slope.rotation.x = steep - Math.PI / 2;
  root.add(slope);
  root.userData = { home: new THREE.Vector3(x, high, -far), steep };
  /** Stand a thing upright at metres across and up the slope. */
  const put = (thing, a, b, up = 0) => { thing.position.set(a, b * Math.sin(steep) + up, -b * Math.cos(steep)); return thing; };
  return { root, slope, put };
}

function bigMountain() {
  const s = stand(0.3, { far: 2.45, high: 0.36 });
  const grow = new THREE.Group(), R = 0.92, H = 2.5;
  grow.add(made([...peakParts(R, H, 2), ...peakParts(0.6, 1.25, 9, 0.62, 0.05), ...peakParts(0.55, 1.05, 4, -0.66, 0.08)], { facets: true }));
  const caps = [[R, H, 2, 0, 0, 0.4], [0.6, 1.25, 9, 0.62, 0.05, 0.36], [0.55, 1.05, 4, -0.66, 0.08, 0.34]].map(([r, h, seed, x, z, down]) => {
    const cap = made(snowParts(r, h, seed, down), { facets: true });
    cap.position.set(x, h, z);
    grow.add(cap);
    return cap;
  });
  s.root.add(grow, made([dome(1.3, 0.1, 0, 0, GRASS, 0.4)]));
  const paints = [];
  grow.traverse((o) => { if (o.isMesh) paints.push(o.material); });
  return { ...s, grow, caps, paints };
}

/** Stand trees on a round hill: each [across, towards us, size] in shares of its half width. */
const treesOn = (r, h, x, z, deep, list) => list.flatMap(([a, c, s]) => treeParts(x + a * r, h * Math.sqrt(Math.max(0, 1 - a * a - c * c)) - 0.015, z + c * r * deep, s));

function bigHill() {
  const s = stand(0.3, { x: 0.86, far: 2.4, high: 0.38 });
  const hills = new THREE.Group();
  hills.add(made([dome(0.86, 1.18, 0, 0, HILL_LIGHT, 0.5), dome(0.6, 0.74, 0.62, 0.12, HILL, 0.6), ...treesOn(0.86, 1.18, 0, 0, 0.5, [[-0.3, 0.4, 1.15], [0.12, 0.2, 1.1], [-0.6, 0.5, 1]]), ...treesOn(0.6, 0.74, 0.62, 0.12, 0.6, [[0.1, 0.4, 1.1], [0.5, 0.45, 0.95]])]));
  s.root.add(hills);
  return { ...s, hills };
}

function bigPlain() {
  const s = stand(0.5, { far: 2.05, high: 0.44 });
  const land = new THREE.Group();
  land.add(tile(outline(patch(1.75, 0.74, 0, 0.74, { square: 5, uneven: 0.006 })), 0, 0.14, GRASS, { side: EARTH, casts: true }));
  s.slope.add(land);
  const beds = [];
  for (let r = 0; r < 4; r += 1) beds.push({ geometry: new THREE.CapsuleGeometry(0.06, 2.7, 3, 10), matrix: place(0, 0.5 + r * 0.26, 0.0, { rz: Math.PI / 2, sz: 0.5 }), color: EARTH });
  const soil = made(beds, { casts: false });
  s.slope.add(soil);
  // Each clump is one of many: three leaves, or three ears of gold.
  const sheaf = (gold) => mergeParts([-0.045, 0, 0.045].flatMap((x, i) => [
    rod([x, 0, 0], [x * 1.5, 0.2 + 0.03 * (i % 2), 0], 0.009, gold ? '#c9a13a' : FIELD, 5),
    gold ? ball(1, x * 1.6, 0.25 + 0.03 * (i % 2), 0, GOLD, { sx: 0.022, sy: 0.06, sz: 0.022, rz: -x * 3 }, [0.95, 1.1], 8, 6) : ball(1, x * 1.9, 0.17 + 0.05 * (i % 2), 0, i % 2 ? '#6fc255' : '#4fa642', { sx: 0.03, sy: 0.085, sz: 0.014, rz: -x * 9 }, [0.9, 1.1], 8, 6),
  ]));
  const N = 17, crops = [false, true].map((gold) => {
    const mesh = new THREE.InstancedMesh(sheaf(gold), flatMaterial(), N * 2);
    mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
    s.root.add(mesh);
    return mesh;
  });
  const farmer = makeKid(FARMER);
  s.root.add(farmer.root);
  return { ...s, land, soil, crops, count: N, farmer };
}

function bigDesert() {
  const s = stand(0.52, { far: 2.05, high: 0.42 });
  s.slope.add(tile(outline(patch(1.4, 0.8, 0, 0.8, { square: 2.4, uneven: 0.02 })), 0, 0.14, SAND, { side: SAND_DARK, casts: true }), dunePatch(1.4, 0.8, 0, 0.8, (x, y) => duneUp(x, y) + 0.002, SAND));
  const cactus = made([
    drum(0.06, 0.066, 0.36, 0, 0.18, 0, '#4fa35a', {}, 12), ball(0.06, 0, 0.36, 0, '#4fa35a', {}, [1, 1.05], 12, 8),
    rod([0, 0.17, 0], [0.12, 0.17, 0], 0.034, '#4fa35a', 9), ball(0.034, 0.12, 0.17, 0, '#4fa35a'), rod([0.12, 0.17, 0], [0.12, 0.28, 0], 0.034, '#4fa35a', 9), ball(0.034, 0.12, 0.28, 0, '#5bb266'),
    rod([0, 0.23, 0], [-0.11, 0.23, 0], 0.03, '#4fa35a', 9), ball(0.03, -0.11, 0.23, 0, '#4fa35a'), rod([-0.11, 0.23, 0], [-0.11, 0.32, 0], 0.03, '#4fa35a', 9), ball(0.03, -0.11, 0.32, 0, '#5bb266'), ball(0.032, 0.01, 0.43, 0.02, '#ff6f91'),
  ]);
  const pool = tile(outline(patch(0.17, 0.08, 0, 0, { square: 2, uneven: 0.03 })), 0.012, 0.02, RIVER, { bevel: 0.004 });
  s.slope.add(pool);
  s.root.add(cactus);
  const camel = makeCamel();
  s.root.add(camel.root);
  const prints = Array.from({ length: 22 }, () => { const m = made([ball(1, 0, 0, 0, '#cf9d4a', { sx: 0.034, sy: 0.022, sz: 0.008 }, [1, 1], 10, 6)], { casts: false }); s.slope.add(m); return m; });
  return { ...s, cactus, pool, camel, prints };
}

const BIG_RIVER = [[0.62, 1.4], [0.86, 1.2], [0.52, 1.02], [0.02, 1.04], [-0.12, 0.8], [0.34, 0.64], [0.4, 0.42], [-0.1, 0.32], [-0.52, 0.44], [-0.98, 0.36]];
function bigRiver(maps) {
  const s = stand(0.85, { x: 1.16, far: 2.25, high: 0.42 });
  s.slope.add(
    tile(outline(patch(1.3, 0.8, 0, 0.8, { square: 4, uneven: 0.012 })), 0, 0.14, GRASS, { side: EARTH, casts: true }),
    tile(outline([[-1.29, 0.12], [-1.24, 0.0], [-0.86, 0.02], [-0.8, 0.2], [-0.9, 0.42], [-0.82, 0.64], [-0.98, 0.82], [-1.3, 0.8]]), 0.02, 0.05, SEA, { map: maps.sea, bevel: 0.008 }),
  );
  const wide = (k) => lerp(0.13, 0.32, k);
  const water = ribbon(BIG_RIVER, wide, 0.034, new THREE.MeshStandardMaterial({ color: RIVER, map: maps.flowBig, roughness: 0.7 }));
  const runner = ribbon(BIG_RIVER, (k) => wide(k) + 0.06, 0.05, new THREE.MeshBasicMaterial({ map: maps.runBig, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  runner.renderOrder = 3;
  s.slope.add(ribbon(BIG_RIVER, (k) => wide(k) + 0.1, 0.02, new THREE.MeshStandardMaterial({ color: BEACH, roughness: 0.9 })), water, runner);
  const rock = new THREE.Group();
  rock.add(made([...peakParts(0.36, 0.86, 2), ...peakParts(0.28, 0.6, 9, 0.36, 0.02), ...peakParts(0.26, 0.5, 4, -0.34, 0.02)], { facets: true }), made([...snowParts(0.36, 0.86, 2, 0.4, 0, 0.86), ...snowParts(0.28, 0.6, 9, 0.36, 0.36, 0.6, 0.02), ...snowParts(0.26, 0.5, 4, 0.34, -0.34, 0.5, 0.02)], { facets: true }));
  s.put(rock, 0.58, 1.42);
  const trees = new THREE.Group();
  for (const [x, y] of [[-0.62, 1.2], [-0.42, 1.36], [1.02, 0.5], [0.86, 0.3], [-0.5, 0.72]]) { const t = made(treeParts(0, 0, 0, 0.9)); s.put(t, x, y); trees.add(t); }
  s.root.add(rock, trees);
  return { ...s, water, runner };
}

function bigLake(maps) {
  const s = stand(0.85, { far: 2.15, high: 0.42 });
  const n = 72, outer = patch(1.12, 0.74, 0, 0.74, { n, square: 2.3, uneven: 0.02 }), inner = patch(0.72, 0.44, 0, 0.72, { n, square: 2.1, uneven: 0.025, seed: 2 });
  const land = outline(outer);
  land.holes.push(new THREE.Path(outline(inner).getPoints(4)));
  const water = tile(outline(patch(0.78, 0.5, 0, 0.72, { square: 2.1 })), -0.04, 0.05, RIVER, { map: maps.lake, bevel: 0.004 });
  s.slope.add(tile(land, 0, 0.15, GRASS, { side: EARTH, casts: true }), water);
  const shore = band(patch(0.77, 0.485, 0, 0.72, { n, square: 2.1, uneven: 0.025, seed: 2 }), inner, 0.004, BEACH);
  shore.material.opacity = 1; shore.renderOrder = 1;
  s.slope.add(shore);
  const round = band(outer, inner, 0.012, '#ffc21a');
  s.slope.add(round);
  for (const [x, y, k] of [[-0.93, 1.02, 1.2], [-0.72, 1.24, 1.1], [0.86, 1.14, 1.25], [0.98, 0.86, 1], [0.62, 1.3, 1]]) s.root.add(s.put(made(treeParts(0, 0, 0, k)), x, y));
  const boat = new THREE.Group();
  boat.add(made(rowBoatParts()));
  s.root.add(boat);
  return { ...s, water, round, boat };
}

function bigIsland(maps) {
  const s = stand(0.85, { far: 2.15, high: 0.42 });
  const n = 72, outer = patch(1.12, 0.74, 0, 0.74, { n, square: 2.3, uneven: 0.02 }), inner = patch(0.6, 0.34, 0, 0.68, { n, square: 2.1, uneven: 0.03, seed: 2 });
  const water = tile(outline(outer), 0, 0.15, SEA, { map: maps.sea, side: '#3d9fdb', casts: true });
  const beach = tile(outline(patch(0.58, 0.32, 0, 0.68, { square: 2.1, uneven: 0.03, seed: 2 })), 0.05, 0.08, BEACH, { bevel: 0.02 });
  s.slope.add(water, beach);
  const round = band(outer, inner, 0.012, '#ffc21a');
  s.slope.add(round);
  const land = new THREE.Group();
  land.add(made([dome(0.48, 0.24, 0, 0, HILL_LIGHT, 0.55), ...palmParts(0.32, 0.12, 0.1, 1.05), ...palmParts(-0.34, 0.12, 0.08, 0.95, -0.1), ...palmParts(-0.2, 0.17, 0.12, 0.7, -0.06)]));
  s.put(land, 0, 0.66, 0.03);
  const house = makeLighthouse(maps.glow);
  s.put(house.root, 0.05, 0.66, 0.24);
  s.root.add(land, house.root);
  return { ...s, water, beach, land, round, house };
}

function rowsOfWaves(s, count, wide, long, high, tones, wider = 0) {
  return Array.from({ length: count }, (_, i) => {
    const row = waveRow(wide + wider * i, high, tones[i % tones.length]);
    s.put(row, 0, (i / (count - 1)) * long);
    s.root.add(row);
    row.userData.home = row.position.clone();
    return row;
  });
}
function bigSea() {
  const s = stand(0.72, { far: 2.1, high: 0.4 });
  const rows = rowsOfWaves(s, 5, 2.9, 1.25, 0.24, ['#3fa6e4', '#4fb6ee', '#66c3f3', '#4fb6ee', '#66c3f3'], 0.12);
  const boats = [['#e8443a', '#ffd23f'], ['#2f8f6a', '#ff9d5c']].map(([a, b]) => { const g = new THREE.Group(); g.add(made(sailBoatParts(a, b))); s.root.add(g); return g; });
  const fish = new THREE.Group();
  fish.add(made(fishParts()));
  s.root.add(fish);
  const drops = Array.from({ length: 10 }, () => { const d = made([ball(0.02, 0, 0, 0, '#ffffff', {}, [1, 1], 8, 6)], { casts: false }); s.root.add(d); return d; });
  return { ...s, rows, boats, fish, drops };
}
function bigOcean() {
  const s = stand(0.8, { far: 2.1, high: 0.4 });
  const tones = ['#4fb6ee', '#3f93dc', '#2f74c8', '#2560b8', '#2c69c0', '#2057ab', '#2866bd'];
  const rows = rowsOfWaves(s, 7, 3.95, 1.65, 0.26, tones, 0.36);
  const ship = makeShip();
  s.root.add(ship.root);
  return { ...s, rows, ship };
}

/* ------------------------------------------------------------- the fort -- */

function fortWall() {
  const parts = [], far = 1.72, top = 0.585, tones = [STONE, STONE_LIGHT, STONE_DARK];
  parts.push(slab(5.2, 0.5, 0.08, 0, top - 0.36, 0, STONE), slab(5.2, 0.018, 0.11, 0, top - 0.105, 0, STONE_DARK));
  for (let i = -4; i <= 4; i += 1) {
    // Each battlement is three stones and a flat cap.
    const x = i * 0.56, y = top - 0.05;
    parts.push(slab(0.175, 0.095, 0.08, x - 0.09, y, 0.002, tones[Math.abs(i) % 2]), slab(0.175, 0.095, 0.08, x + 0.09, y, 0, tones[(Math.abs(i) + 1) % 2]), slab(0.39, 0.024, 0.1, x, top + 0.01, 0, STONE_LIGHT));
  }
  const wall = made(parts, { casts: false });
  wall.position.z = -far;
  return wall;
}

/* ------------------------------------------------------------ the story -- */

const STEPS = ['hello', 'mountain', 'hill', 'plain', 'desert', 'river', 'lake', 'sea', 'island', 'ocean', 'all'];
const CALLS = { hello: 0, all: 11 };
const PAGE = new THREE.Color();
const LANGS = ['en', 'hi', 'mr', 'or'];
/** The language the class is hearing: from the clip that is playing, or the page. */
function language() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return LANGS.includes(lang) ? lang : 'en';
}
const from = new THREE.Vector3(), clump = new THREE.Object3D(), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3();

AFRAME.registerComponent('bhoomimodel', {
  schema: {
    /** The page's colour: what a place on the model goes towards while another is being shown. */
    page: { type: 'color', default: '#d3ebf8' },
    /** When each word is said: { step: { en: { word: second } } }, as JSON. */
    times: { type: 'string', default: '{}' },
    /** How long each step is, in seconds, as JSON. */
    lengths: { type: 'string', default: '[]' },
    /** The words: [{ step, rows: [[text, colour]], hindi, on, off }], as JSON; `on` and `off` are words of `times`. */
    words: { type: 'string', default: '[]' },
    /** How the words are set, as JSON: { x, y, z, letter, depth, card, gap, row, spacing }. */
    set: { type: 'string', default: '{}' },
  },

  init() {
    PAGE.set(this.data.page);
    this.times = JSON.parse(this.data.times);
    this.lengths = JSON.parse(this.data.lengths);
    const maps = { sea: ripplePaint(0.45), lake: ripplePaint(0.4), flow: flowPaint(), flowBig: flowPaint(), runModel: runnerPaint(), runBig: runnerPaint(), glow: glowPaint(), spark: sparkPaint() };
    maps.sea.repeat.set(2.4, 2.4); maps.lake.repeat.set(2.6, 2.6); maps.flowBig.repeat.set(16, 1);
    this.maps = maps;
    this.root = new THREE.Group();
    this.model = buildModel(maps);
    this.big = { mountain: bigMountain(), hill: bigHill(), plain: bigPlain(), desert: bigDesert(), river: bigRiver(maps), lake: bigLake(maps), sea: bigSea(), island: bigIsland(maps), ocean: bigOcean() };
    this.root.add(this.model.group, fortWall());
    for (const one of Object.values(this.big)) this.root.add(one.root);
    this.girl = makeKid(GIRL);
    this.girl.root.position.set(2.6, 0.36, -2.15);
    this.girl.root.scale.setScalar(0.84);
    this.root.add(this.girl.root);

    // Snow that falls on the big mountain, and the sparkles on it.
    this.flakes = Array.from({ length: 36 }, () => { const f = card(0.05, 0.05, maps.glow, { color: '#ffffff' }); this.root.add(f); return f; });
    this.sparks = Array.from({ length: 9 }, () => { const f = card(0.2, 0.2, maps.spark, { color: '#fff6b8' }); f.renderOrder = 5; this.root.add(f); return f; });

    // Every colour of the model, so that a place can light up or go pale.
    this.kept = {};
    for (const [name, thing] of Object.entries(this.model.small)) {
      const mine = flatMaterial().clone();
      this.kept[name] = [mine];
      thing.traverse((o) => { if (o.isMesh && o.material === flatMaterial()) { o.material = mine; o.userData.castShadow = false; } });
    }
    this.paints = {};
    for (const name of NAMES) {
      const list = this.paints[name] = [];
      this.model.forms[name].traverse((o) => {
        if (!o.isMesh || o === this.model.runner) return;
        for (const m of [].concat(o.material)) if (m.emissive && m !== flatMaterial() && !Object.values(this.kept).some(([k]) => k === m) && !list.some((l) => l.m === m)) list.push({ m, own: m.color.clone() });
      });
    }
    this.trayPaint = [].concat(this.model.tray.material).map((m) => ({ m, own: m.color.clone() }));
    this.el.setObject3D('life', this.root);
    this.write();
  },

  /** The words: solid letters with a Hindi card under them, in one place. */
  write() {
    const set = this.set = JSON.parse(this.data.set);
    this.words = JSON.parse(this.data.words).map((word) => {
      const holder = document.createElement('a-entity');
      holder.setAttribute('position', `${set.x} ${set.y} ${set.z}`);
      // A word hangs in the sky: its shadow must not fall on the land.
      const shadeless = () => holder.object3D.traverse((o) => { o.castShadow = false; o.userData.castShadow = false; });
      holder.addEventListener('object3dset', shadeless);
      word.rows.forEach((row, r) => {
        for (const [char, color, x] of row) {
          const letters = document.createElement('a-entity');
          letters.setAttribute('letter3d', { char, color, height: set.letter, depth: set.depth, spacing: set.spacing, drop: 0, float: false, shadow: false });
          letters.setAttribute('position', `${x} ${set.card + set.gap + (word.rows.length - 1 - r) * set.row} 0`);
          letters.addEventListener('model-loaded', shadeless); // it does not bubble
          holder.appendChild(letters);
        }
      });
      const hindi = document.createElement('a-entity');
      hindi.setAttribute('glyph', { char: ` ${word.hindi} `, height: set.card, card: '#fff7dc' });
      holder.appendChild(hindi);
      holder.object3D.visible = false;
      this.el.appendChild(holder);
      return { ...word, holder };
    });
  },

  tick() {
    const step = Math.min(STEPS.length, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    const act = STEPS[step - 1], end = this.lengths[step - 1] ?? 10;
    const at = this.times[act]?.[language()] ?? this.times[act]?.en ?? {};
    const { maps } = this;
    maps.sea.offset.set(0.04 * Math.sin(now * 0.7), now * 0.03 % 1);
    maps.lake.offset.set(0.05 * Math.sin(now * 0.8), 0.02 * Math.sin(now * 0.6));
    maps.flow.offset.x = -(now * 0.5) % 1; maps.flowBig.offset.x = -(now * 0.5) % 1;

    // How far the big copy is out, and so how pale the rest of the model is.
    const out = CALLS[act] === undefined ? ease(t, at.name, 0.9) * (1 - ease(t, end - 1.25, 0.95)) : 0;
    this.light(act, t, at, end, out);
    this.stay(step, act, out);
    for (const [name, big] of Object.entries(this.big)) {
      big.root.visible = name === act && out > 0.002;
      if (!big.root.visible) continue;
      const [hx, hy] = spot(...HOMES[name]);
      from.set(hx, MODEL.high + hy * MODEL.sin + 0.25, -MODEL.far - hy * MODEL.cos);
      big.root.position.copy(from).lerp(big.root.userData.home, out);
      big.root.position.y += 0.22 * Math.sin(out * Math.PI);
      big.root.scale.setScalar(0.1 + 0.9 * out);
      this[name](big, t, at, end, now);
    }
    this.snow(act, t, at, out, now);
    this.run(act, t, at, end);
    this.watch(act, t, at, end, now);
    for (const word of this.words) {
      const on = at[word.on] ?? 0.4, off = word.off ? at[word.off] : end + 1;
      const k = word.step === step ? popUp(t - on) * (1 - ease(t, off - 0.2, 0.2)) : 0;
      word.holder.object3D.visible = k > 0.01;
      word.holder.object3D.scale.setScalar(Math.max(0.01, k));
    }
  },

  /** Give every place on the model its light: warm while it is named, pale while another is, gold or blue in the last step. */
  light(act, t, at, end, out) {
    for (const name of NAMES) {
      const form = this.model.forms[name];
      let warm = 0, up = 0, pale = 0, grown = 1, tint = LAND.includes(name) ? WARM : BRIGHT, colour = 0;
      if (act === 'hello') {
        grown = popUp(t - RISES[name]);
        const call = LAND.includes(name) ? at.land : at.water;
        warm = 0.5 * during(t, call, call + 1.1, 0.35);
        up = 0.09 * hop(t, call, 0.8);
      } else if (act === 'all') {
        const said = at[name], land = LAND.includes(name);
        tint = land ? LANDS : WATERS;
        colour = 0.84 * ease(t, said, 0.3);
        up = 0.16 * hop(t, said, 0.6) + 0.1 * hop(t, land ? at.saysLand : at.saysWater, 0.6) + 0.08 * hop(t, at.well, 0.6) + 0.08 * hop(t, at.well + 0.7, 0.6);
      } else if (name === act) {
        const lit = during(t, at.look, end - 0.15, 0.4);
        warm = lit * (0.5 + 0.12 * Math.sin((t - at.look) * 5) * (1 - out));
        up = 0.1 * lit;
      } else {
        pale = 0.62 * out;
        // The river's story: the mountains, the plain and the sea light up as its water passes them.
        const passes = act === 'river' ? { mountain: [at.from, at.across], plain: [at.across, at.sea], sea: [at.sea, at.done + 0.8] }[name] : null;
        if (passes) { const lit = during(t, passes[0] - 0.1, passes[1] + 0.2, 0.35); warm = 0.45 * lit; pale *= 1 - lit; }
      }
      form.visible = grown > 0.01;
      form.scale.set(1, 1, Math.max(0.01, grown));
      ups[name] = up * RISE[name];
      form.position.z = -0.35 * (1 - clamp01(grown));
      if (form.userData.rim) form.userData.rim.visible = act === name && warm > 0.05;
      const k = colour || warm;
      for (const { m, own } of this.paints[name]) {
        // Named: light is added and the thing keeps its own colour. In the last step it turns into the one colour.
        m.color.copy(own).multiplyScalar((1 - pale) * (1 - (colour ? k : 0)));
        m.emissive.copy(PAGE).multiplyScalar(pale).add(glow.copy(tint).multiplyScalar(k * (colour ? 0.95 : name === 'mountain' ? 0.32 : 0.55)));
      }
    }
    // A place that rises carries what stands on it.
    for (const name of NAMES) this.model.forms[name].position.z += ups[name] + (ON[name] ? ups[ON[name]] : 0);
    for (const { m, own } of this.trayPaint) { m.color.copy(own).multiplyScalar(1 - 0.5 * out); m.emissive.copy(PAGE).multiplyScalar(0.5 * out); }
  },

  /** What earlier steps have shown stays on the model, small. */
  stay(step, act, out) {
    for (const [name, thing] of Object.entries(this.model.small)) {
      const s = STEPS.indexOf(name) + 1;
      thing.visible = step > s;
      const pale = name === act ? 0 : 0.62 * out;
      for (const m of this.kept[name]) { m.color.setScalar(1 - pale); m.emissive.copy(PAGE).multiplyScalar(pale); }
    }
  },

  /** The big mountain as a pale shape (1) or in its own colours (0). */
  fade(big, k) {
    for (const m of big.paints) { m.color.setScalar(1 - k); m.emissive.copy(PAGE).multiplyScalar(k); }
  },

  mountain(big, t, at) {
    this.fade(big, 0);
    const grow = ease(t, at.high, 1.5);
    big.grow.scale.set(lerp(0.86, 1, grow), lerp(0.5, 1, grow) * (1 + 0.03 * Math.sin(clamp01((t - at.high - 1.4) / 0.5) * Math.PI)), 0.62 * lerp(0.86, 1, grow));
    big.caps.forEach((cap, i) => {
      const k = ease(t, at.snow + i * 0.25, 0.9);
      cap.visible = k > 0.01;
      cap.scale.set(lerp(0.4, 1, k), Math.max(0.01, k), lerp(0.4, 1, k));
    });
  },

  snow(act, t, at, out, now) {
    const on = act === 'mountain' && out > 0.9 ? during(t, at.snow - 0.35, at.snow + 3.2, 0.4) : 0;
    this.flakes.forEach((flake, i) => {
      flake.visible = on > 0.02;
      if (!flake.visible) return;
      const p = (now * 0.32 + whim(i)) % 1, x = (whim(i + 50) - 0.5) * 1.5;
      flake.position.set(x + 0.08 * Math.sin(now * 2 + i), 3.15 - 1.5 * p, -1.95 + 0.2 * whim(i + 9));
      flake.scale.setScalar(1 + whim(i + 3));
      flake.material.opacity = on * smooth((1 - p) / 0.3);
    });
    const shine = act === 'mountain' && out > 0.9 ? ease(t, at.snow + 0.7, 0.4) : 0;
    this.sparks.forEach((spark, i) => {
      const p = 0.5 + 0.5 * Math.sin(now * 3.2 + i * 2.1);
      spark.visible = shine * p > 0.05;
      const y = 2.75 - 0.9 * whim(i + 4), w = 0.12 + (2.86 - y) * 0.26;
      spark.position.set((whim(i + 14) - 0.5) * 2 * w, y, -1.95);
      spark.scale.setScalar(Math.max(0.01, shine * p));
      spark.rotation.z = 0.3 * Math.sin(now + i);
    });
  },

  hill(big, t, at) {
    big.hills.scale.setScalar(1);
    big.hills.position.y = 0.1 * hop(t, at.small, 0.5) + 0.07 * hop(t, at.small + 0.6, 0.5);
    // The mountain it is measured by: a pale shape first, its colours at the word.
    const m = this.big.mountain, on = ease(t, at.name + 0.7, 0.7) * (1 - ease(t, this.lengths[2] - 1.4, 0.6));
    this.fade(m, 0.6 * (1 - ease(t, at.small, 0.5)));
    m.root.visible = on > 0.01;
    m.root.position.set(-0.42, 0.36, -2.62);
    m.root.scale.setScalar(0.9 * Math.max(0.01, on));
    m.grow.scale.set(1, 1, 0.55);
    m.caps.forEach((cap) => { cap.visible = true; cap.scale.setScalar(1); });
  },

  plain(big, t, at, end, now) {
    const wide = ease(t, at.flat, 1.1);
    const sx = lerp(0.62, 1, wide);
    big.land.scale.set(sx, 1, 1);
    const soil = ease(t, at.flat + 0.9, 0.6);
    big.soil.visible = soil > 0.01;
    big.soil.scale.set(sx, 1, Math.max(0.01, soil));
    // The farmer walks from the left to the right; what he has passed springs up.
    const from0 = -1.5, to0 = 1.42, go = clamp01((t - at.farm + 0.5) / 4.0), x = lerp(from0, to0, 1 - (1 - go) ** 1.4), { farmer } = big;
    farmer.root.visible = t > at.farm - 0.5;
    big.put(farmer.root, x, 0.2, 0.0);
    farmer.root.scale.setScalar(1.05 * Math.max(0.01, ease(t, at.farm - 0.5, 0.35)));
    const walking = go > 0 && go < 1 ? 1 : 0, sow = Math.sin(t * 5);
    pose(farmer, { yaw: lerp(0.2, 0.75, walking * smooth((1 - go) / 0.1)), stride: x * 9, going: walking, armR: walking ? [-0.9 + 0.35 * sow, 0.3] : [0, 2.35 + 0.3 * Math.sin(t * 8)], armL: [0, 0.18], now });
    big.crops.forEach((mesh, which) => {
      for (let i = 0; i < mesh.count; i += 1) {
        const c = i % big.count, row = which * 2 + (i >= big.count ? 1 : 0), cx = lerp(-1.36, 1.36, c / (big.count - 1));
        const k = popUp((t - at.crop) - Math.max(0, (cx + 1.5) / 3) * 2.2 - row * 0.12);
        big.put(clump, cx, 0.5 + row * 0.26, 0.02);
        turn.setFromEuler(euler.set(0, whim(i) * 0.6 - 0.3, 0.05 * Math.sin(now * 1.6 + cx * 2)));
        mesh.setMatrixAt(i, matrix.compose(clump.position, turn, size.setScalar(Math.max(0.001, k * 1.12))));
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  },

  desert(big, t, at, end, now) {
    const few = popUp(t - at.water);
    big.cactus.visible = few > 0.01; big.pool.visible = few > 0.01;
    big.put(big.cactus, 1.14, 0.7, 0.02); big.cactus.scale.setScalar(Math.max(0.01, few * 1.15));
    big.pool.position.set(1.08, 0.46, duneUp(1.08, 0.46) + 0.006); big.pool.scale.setScalar(Math.max(0.01, few));
    // The camel comes over the sand from the left, and its feet leave marks.
    const go = clamp01((t - at.camel + 0.35) / 4.4), x = lerp(-1.18, 0.16, 1 - (1 - go) ** 1.3), y = 0.24, { camel } = big;
    camel.root.visible = t > at.camel - 0.35;
    big.put(camel.root, x, y, duneUp(x, y) / Math.cos(0.52) + 0.01);
    camel.root.scale.setScalar(1.12 * Math.max(0.01, ease(t, at.camel - 0.35, 0.4)));
    const walking = go > 0 && go < 1 ? smooth((1 - go) / 0.12) : 0;
    walkCamel(camel, x * 13, walking, now);
    big.prints.forEach((print, i) => {
      const fx = -1.16 + i * 0.075, fy = y - 0.075 + (i % 2) * 0.07;
      print.visible = camel.root.visible && fx < x - 0.2;
      print.position.set(fx, fy, duneUp(fx, fy) + 0.008);
    });
  },

  /** The light that runs from the mountains, across the plain, into the sea: on the model and on the big copy together. */
  run(act, t, at, end) {
    const { runner } = this.model, big = this.big.river.runner;
    const on = act === 'river' && t > at.from - 0.1 && t < end - 1.3;
    runner.visible = on; big.visible = on;
    if (!on) return;
    let k = lerp(0, 0.34, ease(t, at.from, at.across - at.from)) + 0.33 * ease(t, at.across, at.sea - at.across) + 0.36 * ease(t, at.sea, at.done - at.sea);
    // Once the words are done it runs again, quicker.
    if (t > at.done + 0.2) k = clamp01((t - at.done - 0.2) / 1.5);
    const shift = 0.5 - k;
    this.maps.runModel.offset.x = shift; this.maps.runBig.offset.x = shift;
  },
  river() {},

  lake(big, t, at, end, now) {
    lightRound(big.round, ease(t, at.round, 1.1) * (1 - ease(t, at.boat - 0.1, 0.4)), Math.sin(t * 6));
    const m = big.water.material[0], k = 0.3 * during(t, at.water, at.water + 0.9, 0.3);
    m.emissive.set('#bfe8ff').multiplyScalar(k);
    const boat = popUp(t - at.boat + 0.1), x = 0.12 * Math.sin((t - at.boat) * 0.9);
    big.boat.visible = boat > 0.01;
    big.put(big.boat, x, 0.6, 0.0 + 0.022 * Math.sin(now * 2.4));
    big.boat.scale.setScalar(Math.max(0.01, boat * 1.02));
    big.boat.rotation.set(0, 0.14, 0.05 * Math.sin(now * 2.0));
  },

  island(big, t, at, end, now) {
    lightRound(big.round, ease(t, at.round, 1.1) * (1 - ease(t, at.house - 0.1, 0.4)), Math.sin(t * 6), 0.86);
    const up = 0.09 * hop(t, at.land, 0.7);
    big.put(big.land, 0, 0.66, 0.03 + up);
    big.beach.position.z = up;
    const k = popUp(t - at.house), { root, lamp, beams } = big.house;
    root.visible = k > 0.01;
    root.scale.set(1.02 * clamp01(k * 1.5), Math.max(0.01, 1.02 * k), 1.02 * clamp01(k * 1.5));
    const lit = ease(t, at.house + 0.6, 0.4);
    lamp.material.opacity = lit * (0.75 + 0.25 * Math.sin(now * 5)); lamp.visible = lit > 0.01;
    beams.visible = lit > 0.01; beams.rotation.y = (t - at.house) * 1.5;
    // A beam that points at the child would be a flat disc: it fades there, and the lamp shines brighter.
    const side = Math.abs(Math.cos(beams.rotation.y));
    beams.children.forEach((b) => { b.material.opacity = 0.5 * lit * smooth((side - 0.3) / 0.5); });
    lamp.scale.setScalar(1.5 - 0.5 * side);
  },

  waves(rows, t, now, wide, high = 1) {
    rows.forEach((row, i) => {
      row.position.copy(row.userData.home);
      row.position.x += (i % 2 ? 1 : -1) * 0.09 * Math.sin(now * 1.15 + i * 0.7);
      row.position.y += 0.022 * Math.sin(now * 1.7 + i * 1.3);
      row.scale.set(wide, high, 1);
    });
  },

  sea(big, t, at, end, now) {
    const wide = lerp(0.52, 1, ease(t, at.big, 1.1));
    this.waves(big.rows, t, now, wide, lerp(1, 1.18, hop(t, at.big, 1.6)));
    // The fish: out of the water, over, and in again; twice.
    const jump = (start) => clamp01((t - start) / 1.15), one = jump(at.salty - 0.15), two = jump(at.salty + 1.2), p = one < 1 ? one : two, second = one >= 1;
    big.fish.visible = p > 0 && p < 1;
    const s = second ? 0.35 : -0.35;
    big.put(big.fish, s + lerp(-0.42, 0.42, p), 0.5, -0.05 + 0.85 * Math.sin(p * Math.PI));
    big.fish.rotation.z = lerp(0.9, -0.9, p);
    big.fish.scale.setScalar(1.25);
    big.drops.forEach((d, i) => {
      const q = clamp01((t - (second ? at.salty + 1.2 : at.salty - 0.15) - 0.05) / 0.7);
      d.visible = q > 0 && q < 1;
      big.put(d, s - 0.42 + (i - 4.5) * 0.06 * q, 0.42, 0.16 + (0.2 + 0.2 * whim(i)) * Math.sin(q * Math.PI));
    });
    big.boats.forEach((boat, i) => {
      const go = clamp01((t - at.boats + 0.35 - i * 0.35) / 5), side = i ? 1 : -1;
      const x = side * lerp(1.3, -0.95, 1 - (1 - go) ** 1.3);
      boat.visible = go > 0;
      big.put(boat, x, i ? 1.09 : 0.46, 0.05 + 0.03 * Math.sin(now * 1.9 + i * 2));
      boat.rotation.set(0, i ? Math.PI : 0, 0.05 * Math.sin(now * 1.6 + i));
      boat.scale.setScalar(1.12 * Math.max(0.01, ease(t, at.boats - 0.35 + i * 0.35, 0.4)));
    });
  },

  ocean(big, t, at, end, now) {
    // First only the sea in front; then row behind row of deeper blue comes up; then it spreads wider than the sea did.
    const wide = lerp(0.62, 1, ease(t, at.big, 1.3));
    this.waves(big.rows, t, now, wide, lerp(1, 1.18, hop(t, at.big, 1.8)));
    big.rows.forEach((row, i) => { const k = i < 2 ? 1 : popUp(t - at.name - 0.45 - i * 0.16); row.visible = k > 0.01; row.scale.y *= Math.max(0.01, k); row.position.y -= 0.2 * (1 - Math.min(1, k)); });
    const go = clamp01((t - at.ship + 0.4) / 5), { root } = big.ship;
    root.visible = go > 0;
    big.put(root, lerp(-1.5, 0.75, 1 - (1 - go) ** 1.3), 0.95, -0.03 + 0.025 * Math.sin(now * 1.5));
    root.rotation.z = 0.025 * Math.sin(now * 1.3);
    root.scale.setScalar(1.05 * Math.max(0.01, ease(t, at.ship - 0.4, 0.4)));
    steam(big.ship, now);
  },

  /** The girl in the corner of the fort: she waves, looks out, points as a place is named, and cheers. */
  watch(act, t, at, end, now) {
    let yaw = -0.85, armL = [0, 0.14], armR = [0, 0.14], look = [-0.15, 0], up = 0;
    if (act === 'hello') {
      const greet = 1 - ease(t, 2.4, 0.6);
      yaw = lerp(-0.85, -0.45, greet);
      armL = [0, lerp(0.14, 2.45 + 0.3 * Math.sin(t * 9), greet)];
      const see = during(t, at.land - 0.4, end, 0.4);
      armL = [armL[0] - 0.2 * see, lerp(armL[1], 1.5, see)];
    } else if (act === 'all') {
      const joy = ease(t, at.well, 0.35);
      yaw = lerp(-0.85, -0.35, joy);
      armL = [0, lerp(0.14, 2.5 + 0.14 * Math.sin(now * 9), joy)]; armR = [0, lerp(0.14, 2.5 - 0.14 * Math.sin(now * 9), joy)];
      up = joy * 0.07 * Math.abs(Math.sin((t - at.well) * 5));
    } else {
      const show = during(t, at.look, at.name + 1.1, 0.4);
      armL = [-0.15 * show, lerp(0.14, 1.55, show)];
    }
    pose(this.girl, { yaw, armL, armR, look, now });
    this.girl.root.position.y = 0.36 + up;
  },

  remove() {
    const shared = flatMaterial(), maps = new Set(Object.values(this.maps));
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [].concat(o.material)) if (m !== shared) { if (m.map) maps.add(m.map); m.dispose(); }
    });
    maps.forEach((map) => map.dispose());
    this.words.forEach(({ holder }) => holder.remove());
    this.el.removeObject3D('life');
  },
});
const glow = new THREE.Color(), euler = new THREE.Euler();
