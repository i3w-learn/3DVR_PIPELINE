/**
 * "First to fifth: the race" as a toy play on one plain page
 * (tools/build/ordinal.js). The race is ALWAYS seen from the side and runs
 * from the child's left to their right, so at every moment it is plain who is
 * ahead.
 *
 *   racefairground   what never moves: a pale round of light, and a long low
 *                    stand of grass with one straight earth track along it
 *   racefair         everything else: the five racers (melarace-animals.js),
 *                    the little fair, the start line, the finish post with its
 *                    ribbon, the five numbered blocks; and when each written
 *                    word is shown
 *
 * The five gallop for about ten seconds, which is a longer way than a stand is
 * wide. So the track goes by under them (`ahead`: how many metres of it have
 * gone past), as if the child ran along beside; gaps open between them; then
 * the finish comes in from the right, the horse breaks the ribbon, and nothing
 * goes by any more. Everybody after him runs in from the left, behind the
 * blocks that are taken, and crosses the line at the very word that says so. A
 * block is not there until its own animal, named, is on its way to it.
 *
 * It is ONE play, not nine: where everybody is, is a pure sum of how long the
 * play has been going on (steps have fixed lengths), so nothing can jump
 * between steps, every headset shows the same moment, and Pause holds it.
 *
 * The four voices say the same line at different moments. The build tool hands
 * in the second of every acted word for each language (`times`).
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { makeRacer, moveRacer } from './melarace-animals.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2, DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / Math.max(1e-4, to - from));
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : (0.2 + 0.8 * smooth(u)) * (1 + 0.16 * Math.sin(Math.PI * u)); };
const hop = (t, at, high = 0.2, long = 0.5) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * 4 * u * (1 - u); };
/** Turn from one heading to another the short way round. */
const turn = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
/** The heading that looks the child in the eye from a place on the stage. */
const toEye = (x, z) => Math.atan2(-x, -z);

/* ----------------------------------------------------- the lay of the land -- */

/** The top of the stand. */
const TOP = 0.45;
/**
 * Behind the blocks the ground climbs a little, like the bank of a stadium:
 * the far lanes are seen over the near ones. (`rise`: how much, at a depth.)
 */
const BANK = -3, SLOPE = 0.22, BACK = -6.1;
const rise = (z) => Math.max(0, BANK - z) * SLOPE;
/** The finish line; and the lane behind the blocks, by which the later ones come in, so that nobody ever passes in front of a number. */
const FINISH = 2.32, BEHIND = -3.82;
const BLOCK = { x: [-2.98, -1.79, -0.6, 0.59, 1.78], z: -3.0, wide: 1.02, high: 0.3, deep: 0.9 };
/** How fast the track goes by, and how fast the later ones come in. */
const FAST = 3, DASH = 3.4, STOPPING = 0.6;
/**
 * The last sprint. All five stay well inside a headset's lens until step 2 is
 * as good as over; then, `LAST` seconds before the horse is home, the track goes
 * by at `SPRINT` and the other four are left standing. (The sprint is 6 m of
 * track, twice `EVERY`, so the ground comes to rest where it always did.)
 * `RUSH`: a later one comes in faster than `DASH` and slows to it at the line,
 * so that it is out of sight until just before its own step.
 */
const SPRINT = 7, LAST = 1.6, EASE = 0.4, RUSH = 1.2;

/**
 * The five in the order they finish. `tall`: metres on the page. `along`: its
 * place on the start line, in metres; `lane`: how far off it runs once they
 * are apart, and `lead` where it then is. `row`: its place in the parade of
 * step 1, which says nothing of who will win. `over`: how far off it crosses
 * the finish. `front`: where it stands when it is named.
 */
const RACERS = [
  { key: 'horse', tall: 1.55, along: 3.2, lane: -4.15, lead: 2.97, row: 1.09, over: -2.65, front: [1.5, -2.08], call: 4.0 },
  { key: 'camel', tall: 1.6, along: 4.7, lane: -4.4, lead: 0.47, row: 2.18, over: -2.95, front: [1.8, -2.4] },
  { key: 'donkey', tall: 1.42, along: 2.05, lane: -3.9, lead: -1.2, row: 0, over: -2.9, front: [1.2, -2.0], call: 4.0 },
  { key: 'goat', tall: 1.3, along: 1.02, lane: -3.65, lead: -2.47, row: -1.09, over: -2.95, front: [1.15, -1.93], call: 4.0 },
  { key: 'duck', tall: 1.08, along: 0, lane: -3.4, lead: -3.29, row: -2.18, over: -3.35, front: [1.45, -1.82] },
];
/**
 * The start is on the bend: the five stand side by side, all with their noses
 * on one straight line and all looking the way it faces (`BEND`), so nobody is
 * ahead, and every one of them is seen whole. At "go" they swing round into
 * the straight.
 */
const PARADE = -2.68, BEND = 24 * DEG, FIRST = [-2.2, -1.98];
const onLine = (along, ahead = 0) => [FIRST[0] + along * Math.cos(BEND) + ahead * Math.sin(BEND), FIRST[1] - along * Math.sin(BEND) + ahead * Math.cos(BEND)];

/** The way to a winner's own block: to the ground at its right side, never across its number, and up from there. */
function wayUp(i) {
  const [fx, fz] = RACERS[i].front, x = BLOCK.x[i] + [1.02, 1.16, 1.02, 1.02, 1.27][i], z = -2.98, long = Math.hypot(x - fx, z - fz);
  return { x, z, long, took: 0.45 + long / 3.1 };
}

/* --------------------------------------------------------------- shapes -- */

const box = (w, h, d, x, y, z, color, extra = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, extra), color });
const lump = (rx, ry, rz, x, y, z, color, extra = {}, shade = [0.9, 1.05]) => ({ geometry: new THREE.SphereGeometry(1, 12, 9), matrix: place(x, y, z, { sx: rx, sy: ry, sz: rz, ...extra }), color, shade });
const pole = (r, h, x, y, z, color, extra = {}, sides = 10) => ({ geometry: new THREE.CylinderGeometry(r, r, h, sides), matrix: place(x, y, z, extra), color });
function made(parts, { cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = cast; mesh.userData.receiveShadow = take;
  return mesh;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
/** A flat triangle flag, its top edge from `a` to `b`. */
function flag(a, b, drop, color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - drop, (a[2] + b[2]) / 2, ...b], 3));
  g.setIndex([0, 1, 2]);
  g.computeVertexNormals();
  return { geometry: g, color };
}
function rounded(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -HALF, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, HALF);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, HALF, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function canvasMap(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}

/* ---------------------------------------------------- what never moves -- */

AFRAME.registerComponent('racefairground', {
  schema: { light: { type: 'color', default: '#d3ecf8' } },
  init() {
    const root = new THREE.Group();
    const round = quiet(new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: this.data.light, fog: false, toneMapped: false })));
    round.scale.set(6.9, 4.55, 1); round.position.set(0, 0.97, -6.7);
    root.add(round);
    // A strip of ground from `near` to `far`, `up` over the stand, following the bank.
    const strip = (near, far, up, foot) => {
      const shape = new THREE.Shape(), y = (z) => TOP + rise(z) + up, soft = foot === 0 ? 0.07 : 0;
      shape.moveTo(-near, foot ?? y(near) - 0.03); shape.lineTo(-near, y(near) - soft);
      if (soft) shape.quadraticCurveTo(-near, y(near), -near + soft, y(near));
      if (near > BANK && far < BANK) shape.lineTo(-BANK, y(BANK));
      shape.lineTo(-far, y(far)); shape.lineTo(-far, foot ?? y(far) - 0.03);
      if (foot === undefined && near > BANK && far < BANK) shape.lineTo(-BANK, y(BANK) - 0.03);
      const g = new THREE.ExtrudeGeometry(shape, { depth: 16, bevelEnabled: false, curveSegments: 5 });
      g.translate(0, 0, -8); g.rotateY(HALF);
      return g;
    };
    const stand = [
      { geometry: strip(-1.4, BACK, 0, 0), color: '#7cc653', shade: [0.82, 1.02] },
      { geometry: strip(-1.69, -5.55, 0.006), color: '#e2925c' },
      { geometry: strip(-1.665, -1.715, 0.01), color: '#fff4df' }, { geometry: strip(-5.5, -5.58, 0.01), color: '#fff4df' },
    ];
    const mesh = made(stand, { cast: false, take: true });
    root.add(mesh);
    this.el.setObject3D('mesh', root);
  },
  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------------ the Hindi -- */

/**
 * A Hindi word straight on the page, a little bolder than the font has it. The
 * browser writes it, so every letter is joined as it should be.
 */
let face = null;
AFRAME.registerComponent('melahindi', {
  schema: { char: { type: 'string', default: '' }, height: { type: 'number', default: 0.5 }, ink: { type: 'color', default: '#333333' } },
  async init() {
    const { char, height, ink } = this.data, SIZE = 150, FONT = `${SIZE}px MelaDevanagari, sans-serif`;
    face ??= new FontFace('MelaDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => document.fonts.add(f)).catch((e) => console.warn('[melahindi]', e.message));
    await face;
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = FONT;
    const w = Math.ceil(pen.measureText(char).width) + 80, h = 256;
    const map = canvasMap(w, h, (c) => { c.font = FONT; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = ink; c.lineWidth = 5; c.fillText(char, w / 2, 176); c.strokeText(char, w / 2, 176); });
    this.mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry((height * w) / h, height), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })));
    this.mesh.renderOrder = 3;
    this.el.setObject3D('mesh', this.mesh);
  },
  remove() { this.mesh?.geometry.dispose(); this.mesh?.material.map.dispose(); this.mesh?.material.dispose(); this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------ what comes and goes -- */

const FLAGS = ['#e8383b', '#ffc22e', '#2f7fe0', '#35a552', '#8a4fc7', '#f07818'];

/** A line of flags sagging between two places. */
function bunting(a, b, sag, count, size) {
  const at = (k) => [mix(a[0], b[0], k), mix(a[1], b[1], k) - sag * 4 * k * (1 - k), mix(a[2], b[2], k)];
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const p = at(i / count), q = at((i + 1) / count), g = 0.12;
    parts.push(flag(p.map((v, j) => mix(v, q[j], g)), q.map((v, j) => mix(v, p[j], g)), size, FLAGS[i % FLAGS.length]));
    const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    parts.push(pole(0.008, long, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, '#fffaf0', { rz: Math.atan2(q[1] - p[1], q[0] - p[0]) - HALF }, 5));
  }
  return parts;
}

/** The village fair: a striped tent on the left, a big wheel on the right, flags from one to the other. */
function fair() {
  const group = new THREE.Group(), parts = [], z = -5.3, X = 6;
  for (let i = 0; i < 12; i += 1) {
    const color = i % 2 ? '#ffd25e' : '#ea4a48';
    parts.push({ geometry: new THREE.CylinderGeometry(0.56, 0.6, 0.72, 3, 1, true, (i / 12) * TAU, TAU / 12), matrix: place(-X, TOP + 0.36, z), color, shade: [0.9, 1.02] });
    parts.push({ geometry: new THREE.CylinderGeometry(0.02, 0.76, 0.62, 3, 1, true, (i / 12) * TAU, TAU / 12), matrix: place(-X, TOP + 1.03, z), color, shade: [0.92, 1.04] });
  }
  parts.push(pole(0.02, 0.5, -X, TOP + 1.5, z, '#b9793f'), flag([-X, TOP + 1.76, z], [-X, TOP + 1.54, z], -0.001, '#ffc22e'));
  parts.push({ geometry: new THREE.CircleGeometry(0.2, 16), matrix: place(-X, TOP + 0.2, z + 0.6, { sy: 1.6 }), color: '#8c3a34' });
  const top = TOP + 0.98;
  for (const s of [-1, 1]) parts.push(pole(0.03, 1.02, X + s * 0.24, TOP + 0.48, z - 0.06, '#8a4fc7', { rz: s * 0.45 }));
  for (const s of [-1, 1]) parts.push(pole(0.022, 2.4, s * (X + 0.72), TOP + 1.2, z - 0.1, '#b9793f'), lump(0.05, 0.05, 0.05, s * (X + 0.72), TOP + 2.42, z - 0.1, '#ffc22e'));
  parts.push(...bunting([-X - 0.72, TOP + 2.36, z - 0.1], [X + 0.72, TOP + 2.36, z - 0.1], 0.12, 26, 0.17));
  group.add(made(parts, { cast: false }));
  const wheel = new THREE.Group();
  wheel.position.set(X, top, z);
  const spokes = [{ geometry: new THREE.TorusGeometry(0.66, 0.03, 6, 36), color: '#ffc22e' }, { geometry: new THREE.TorusGeometry(0.4, 0.016, 5, 28), color: '#fff6e6' }, lump(0.09, 0.09, 0.09, 0, 0, 0.02, '#ea4a48')];
  for (let i = 0; i < 4; i += 1) spokes.push(pole(0.014, 1.3, 0, 0, 0, '#fff6e6', { rz: (i / 4) * Math.PI }, 6));
  wheel.add(made(spokes, { cast: false }));
  const cars = [];
  for (let i = 0; i < 8; i += 1) {
    const car = made([lump(0.115, 0.09, 0.09, 0, -0.1, 0.03, FLAGS[i % 6]), box(0.2, 0.025, 0.12, 0, -0.045, 0.03, '#fff6e6')], { cast: false });
    cars.push(car); wheel.add(car);
  }
  group.add(wheel);
  return { group, wheel, cars, turn(T) { wheel.rotation.z = -T * 0.35; cars.forEach((c, i) => { const a = (i / 8) * TAU; c.position.set(Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0); c.rotation.z = -wheel.rotation.z; }); } };
}

/** Dashes between the lanes, tufts and flowers beside the track: they show that the ground goes by. Every `EVERY` metres it is the same again. */
const EVERY = 3;
function ground() {
  const parts = [], dashes = [];
  for (let k = -3; k <= 3; k += 1) {
    const x0 = k * EVERY;
    for (let j = 0; j < 4; j += 1) for (const z of [-2.05, -2.5, -2.98, -3.6, -4.5]) dashes.push(box(0.36, 0.014, 0.035, x0 + j * 0.75, TOP + rise(z) + 0.009, z, '#ffd9ae'));
    [[0.3, -1.5], [1.25, -1.56], [2.2, -1.47], [0.8, -5.75], [2.05, -5.8]].forEach(([dx, z], i) => {
      for (const s of [-1, 0, 1]) parts.push({ geometry: new THREE.ConeGeometry(0.022, 0.13, 5), matrix: place(x0 + dx + s * 0.032, TOP + rise(z) + 0.055, z, { rz: -s * 0.35 }), color: '#4f9f3a' });
      if (i % 2 === 0) for (let p = 0; p < 6; p += 1) { const a = (p / 5) * TAU, r = p < 5 ? 0.03 : 0; parts.push({ geometry: new THREE.SphereGeometry(p < 5 ? 0.022 : 0.02, 6, 5), matrix: place(x0 + dx + 0.13 + Math.cos(a) * r, TOP + rise(z) + 0.1 + Math.sin(a) * r, z + (p < 5 ? 0 : 0.012)), color: p < 5 ? '#ffffff' : '#ffb21f' }); }
    });
  }
  return { tufts: made(parts, { cast: false }), dashes: made(dashes, { cast: false }) };
}

/** The start line. */
function startLine() {
  const parts = [], bar = (a, b, wide, up, color) => {
    const [x0, z0] = a, [x1, z1] = b, y0 = TOP + rise(z0) + up, y1 = TOP + rise(z1) + up, long = Math.hypot(x1 - x0, z1 - z0), nx = ((z1 - z0) / long) * wide / 2, nz = (-(x1 - x0) / long) * wide / 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x0 - nx, y0, z0 - nz, x0 + nx, y0, z0 + nz, x1 - nx, y1, z1 - nz, x1 + nx, y1, z1 + nz], 3));
    g.setIndex([0, 1, 2, 2, 1, 3]); g.computeVertexNormals();
    parts.push({ geometry: g, color });
  };
  for (let j = 0; j < 14; j += 1) bar(onLine(-0.55 + j * 0.42, 0.06), onLine(-0.55 + (j + 1) * 0.42, 0.06), 0.1, 0.014, '#ffffff');
  return made(parts, { cast: false });
}

function chequers(x, columns, near, far, dark) {
  const parts = [], size = 0.13, count = Math.round((near - far) / size);
  for (let i = 0; i < count; i += 1) for (let j = 0; j < columns; j += 1) parts.push(box(size, 0.016, size, x + (j - (columns - 1) / 2) * size, TOP + rise(near - size * (i + 0.5)) + 0.012, near - size * (i + 0.5), (i + j) % 2 ? dark : '#ffffff'));
  return parts;
}

/** The finish: a chequered line, a tall post beyond it with a chequered flag, a low peg this side, and the ribbon between them. */
function finish() {
  const group = new THREE.Group(), far = -3.75, near = -2.05, high = 0.62;
  const parts = [...chequers(FINISH, 2, -1.72, -5.5, '#33363f')];
  for (let i = 0; i < 8; i += 1) parts.push(pole(0.042, 0.22, FINISH, TOP + 0.21 + i * 0.22, far, i % 2 ? '#ffffff' : '#e8383b', {}, 12));
  parts.push(lump(0.065, 0.065, 0.065, FINISH, TOP + 1.9, far, '#ffc22e'));
  for (let i = 0; i < 5; i += 1) for (let j = 0; j < 3; j += 1) parts.push(box(0.12, 0.12, 0.012, FINISH + 0.1 + i * 0.12, TOP + 1.78 - j * 0.12, far, (i + j) % 2 ? '#ffffff' : '#33363f'));
  group.add(made(parts));
  const peg = new THREE.Group();
  peg.position.set(FINISH, TOP, near);
  peg.add(made([pole(0.03, high + 0.06, 0, (high + 0.06) / 2, 0, '#ffffff'), lump(0.045, 0.045, 0.045, 0, high + 0.08, 0, '#e8383b')]));
  group.add(peg);
  // Two halves, each a strip whose points are laid afresh every moment.
  const COUNT = 12, halves = [0, 1].map(() => {
    const g = new THREE.BufferGeometry(), index = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((COUNT + 1) * 6), 3));
    for (let j = 0; j < COUNT; j += 1) { const a = j, b = j + 1, c = COUNT + 1 + j, d = c + 1; index.push(a, c, b, b, c, d); }
    g.setIndex(index);
    const m = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f0304a', side: THREE.DoubleSide, toneMapped: false })));
    m.frustumCulled = false; group.add(m);
    return m;
  });
  /** `u`: seconds since it broke; less than nothing, it is whole. */
  group.userData.lay = (u, T) => {
    const k = clamp01(u / 0.9), fall = smooth(k), fly = Math.sin(Math.PI * clamp01(u / 0.8));
    const down = ramp(u, 0.1, 0.8), top = high * (1 - down); // the low peg goes into the ground, out of everybody's way
    peg.position.y = TOP - (high + 0.14) * down; peg.visible = down < 1; halves[1].visible = u < 1.5;
    halves.forEach((m, h) => {
      const at = m.geometry.getAttribute('position'), long = ((near - far) / 2) * (h ? 1 - ramp(u, 0.9, 1.5) : 1), wide = 0.075;
      for (let j = 0; j <= COUNT; j += 1) {
        const s = j / COUNT;
        let x = FINISH, y = TOP + high - 0.03 * Math.sin(Math.PI * (h ? 0.5 + 0.5 * (1 - s) : 0.5 * s)), z;
        if (h === 0) {
          z = mix(far + 0.04 + long * s, far + 0.05 + 0.05 * Math.sin(s * 7), fall);
          x += fly * 0.75 * s * s + fall * (0.03 * Math.sin(s * 8 + T * 1.6) + 0.04 * s); y = mix(y, TOP + high - long * 0.98 * s, fall) + 0.3 * fly * s * s;
        } else {
          const lx = FINISH, ly = TOP + top;
          z = mix(near - long * s, near + 0.02 - 0.12 * s, fall);
          x = mix(FINISH, lx + long * s, k > 0 ? Math.min(1, k * 2) : 0) + 0.3 * fly * s * s; y = mix(y, Math.max(ly, TOP + 0.02), Math.min(1, k * 2)) + 0.2 * fly * s;
        }
        at.setXYZ(j, x, Math.max(TOP + 0.03, y + (h && k > 0.5 ? 0.01 : wide)), z + (h ? wide * fall : 0));
        at.setXYZ(COUNT + 1 + j, x, Math.max(TOP + 0.02, y - (h && k > 0.5 ? 0 : wide)), z - (h ? wide * fall : 0));
      }
      at.needsUpdate = true;
    });
  };
  return group;
}

/** A winner's block, its place in white on its front. */
function block(i, ink, name) {
  const group = new THREE.Group();
  const g = new THREE.ExtrudeGeometry(rounded(BLOCK.wide - 0.06, BLOCK.high - 0.06, 0.03), { depth: BLOCK.deep - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, BLOCK.high / 2, -(BLOCK.deep - 0.06) / 2);
  const body = made([{ geometry: g, color: ink }], { take: true });
  body.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, toneMapped: false, emissive: ink, emissiveIntensity: 0 });
  const [number, letters] = [name[0], name.slice(1)];
  const map = canvasMap(512, 256, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.textBaseline = 'alphabetic';
    c.font = '900 230px "Arial Rounded MT Bold", Arial, sans-serif'; const a = c.measureText(number).width;
    c.font = '900 150px "Arial Rounded MT Bold", Arial, sans-serif'; const b = c.measureText(letters).width;
    let x = (w - a - b - 8) / 2;
    c.font = '900 230px "Arial Rounded MT Bold", Arial, sans-serif'; c.fillText(number, x, h / 2 + 82); x += a + 8;
    c.font = '900 150px "Arial Rounded MT Bold", Arial, sans-serif'; c.fillText(letters, x, h / 2 + 82);
  });
  const label = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false })));
  label.position.set(0, BLOCK.high / 2, BLOCK.deep / 2 + 0.008);
  label.renderOrder = 2;
  group.add(body, label);
  return { group, body, label };
}

/* ------------------------------------------------------------ the play -- */

function spoken(known) {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return known[lang] ? lang : 'en';
}

/** All that is worked out once for a language: when, in seconds of the whole play, each thing happens. */
function planned(W, lengths) {
  const start = [0]; // start[n]: the second at which step n begins
  start[1] = 0;
  for (let n = 1; n <= lengths.length; n += 1) start[n + 1] = start[n] + lengths[n - 1];
  const P = { W, start, lengths, go: start[2] + W[1].go };
  P.cross = RACERS.map((r, i) => start[i + 3] + W[i + 2].cross);
  P.stop = P.cross[0];
  P.named = RACERS.map((r, i) => start[i + 3] + W[i + 2].name);
  P.leaves = RACERS.map((r, i) => Math.max(P.named[i] + (i === 4 ? 1.1 : 1.15), r.call ? start[i + 3] + r.call + 0.95 : 0));
  P.clear = P.named[4] + 0.4; // the finish goes, and makes room for the fifth block
  P.pan = [start[8] - 1.05, start[8] - 0.1];
  return P;
}

/** How many metres of track have gone by. It gets going in 0.8 s, sprints at the end, and comes to rest in the last `STOPPING` seconds before the horse is home. */
function gone(P, T) {
  const from = P.go, till = P.stop, full = till - LAST + EASE, long = 1.2;
  const f = (T1) => {
    const u = T1 - from, v = T1 - (full - long);
    if (u <= 0) return 0;
    const more = v <= 0 ? 0 : v < long ? (v * v) / (2 * long) : v - long / 2;
    return (u < 0.8 ? (FAST * u * u) / 1.6 : FAST * (u - 0.4)) + (SPRINT - FAST) * more;
  };
  if (T <= till - STOPPING) return f(T);
  const left = clamp01((till - T) / STOPPING);
  return f(till - STOPPING) + (SPRINT * STOPPING * (1 - left * left)) / 2;
}

/** How far the other four have been left behind: never faster than the track goes by, so nobody runs backwards. */
function behind(P, T) {
  const u = T - (P.stop - LAST), slow = LAST - STOPPING;
  if (u <= 0) return 0;
  const f = (v) => (v < EASE ? (v * v) / (2 * EASE) : v - EASE / 2);
  if (u <= slow) return SPRINT * f(u);
  const left = clamp01((P.stop - T) / STOPPING);
  return SPRINT * (f(slow) + (STOPPING * (1 - left * left)) / 2);
}

const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), P3 = new THREE.Vector3(), OUT = new THREE.Vector3();
function bend(k, out) {
  const j = 1 - k;
  out.set(0, 0, 0).addScaledVector(P0, j * j * j).addScaledVector(P1, 3 * j * j * k).addScaledVector(P2, 3 * j * k * k).addScaledVector(P3, k * k * k);
}
const LOOP = 1.3, EAST = 76 * DEG;

/** Where racer `i` is, and what it is doing, at second `T` of the play. */
function racer(P, i, T) {
  const r = RACERS[i], scale = r.tall / r.pet.tall, nose = r.pet.nose * scale * Math.sin(EAST);
  const s = { x: 0, y: TOP, z: r.over, yaw: EAST, run: 0, gone: 0, side: 0, up: 0, open: 0, low: 0, cheer: 0, on: true, light: 0, scale };
  const W = P.W, home = P.cross[i], [lx, lz] = onLine(r.along, -r.pet.nose * scale), glance = Math.max(-0.6, Math.min(0.6, toEye(lx, lz) - BEND)) * 0.8;

  /* Step 1: the parade, and then to the start line. */
  if (T < P.start[2]) {
    const w = W[0], order = [-2.18, -1.09, 0, 1.09, 2.18].indexOf(r.row);
    const from = w.run + 0.75 + [0.3, 0.4, 0.2, 0.1, 0][i], took = 1.85, k = ramp(T, from, from + took);
    s.x = mix(r.row, lx, k); s.z = mix(PARADE, lz, k);
    const face = toEye(r.row, PARADE) + (r.row > 0.1 ? -0.55 : 0.55), west = lx < r.row ? -EAST : EAST;
    s.yaw = turn(face, west, ramp(T, from - 0.15, from + 0.3));
    s.yaw = mix(s.yaw, BEND, ramp(T, from + took - 0.5, from + took + 0.2));
    s.run = 0.8 * during(T, from, from + took, 0.25); s.gone = Math.abs(s.x - r.row);
    const mine = w.five + order * 0.24;
    s.y += hop(T, 0.35 + order * 0.06, 0.12) + hop(T, mine, 0.26, 0.5) + hop(T, w.run + 0.05, 0.12, 0.4);
    s.light = during(T, mine - 0.05, mine + 0.6, 0.2); s.side = r.row > 0.1 ? 0.4 : -0.4;
    s.open = Math.max(during(T, 0.3, 1.2) * 0.8, during(T, mine, mine + 0.6) * 0.8); s.cheer = Math.max(during(T, 0.2, 1.4), s.light);
    s.side = mix(s.side, glance, ramp(T, from + took - 0.4, from + took + 0.2));
    return s;
  }

  /* Step 2, and for the horse until he is home: the race. */
  if (T < P.stop) {
    const w = W[1], t = T - P.start[2], u = P.stop - T;
    const apart = ramp(T, P.go + 0.1, P.go + [3.8, 5.2, 5.6, 5.9, 6][i]);
    s.z = mix(lz, r.lane, apart); s.x = mix(lx, r.lead, apart);
    s.yaw = mix(BEND, EAST, ramp(T, P.go, P.go + 0.9)); s.gone = gone(P, T) + s.x;
    s.low = 0.55 * during(t, w.ready, w.steady + 0.05, 0.2) + during(t, w.steady, w.go + 0.05, 0.16);
    s.run = ramp(T, P.go, P.go + 0.4);
    s.y += hop(T, P.go, 0.14, 0.45);
    s.side = mix(glance, -0.39, s.run); s.open = s.run * (0.35 + 0.2 * Math.sin(T * 5 + i));
    if (i === 0) {
      const xc = FINISH - nose, surge = xc - FAST * STOPPING / 2;
      const near = 1 - ramp(u, STOPPING, 2.05), closer = 1 - ramp(u, STOPPING, 1.8);
      s.x = u < STOPPING ? xc - FAST * u + (FAST * u * u) / (2 * STOPPING) : mix(s.x, surge, near);
      s.z = mix(s.z, r.over, closer);
    } else s.x -= behind(P, T);
    s.on = s.x > -7.3;
    return s;
  }

  /* Before its own turn: out of sight; then in from the left, behind the blocks that are taken, and over the line at its word. */
  const xc = FINISH - nose;
  if (T < home) {
    const past = BLOCK.x[i - 1] + BLOCK.wide / 2 - 0.1, come = (T1) => { const left = home - T1, x = xc - DASH * left - RUSH * left * left; return [x, mix(BEHIND, r.over, ramp(x, past, xc))]; };
    const [x0, z0] = come(T - 0.01);
    [s.x, s.z] = come(T); s.on = s.x > -6.4;
    s.yaw = EAST - 0.75 * Math.atan2(s.z - z0, s.x - x0); s.run = 1; s.gone = s.x; s.side = -0.35; s.open = 0.45;
    return s;
  }

  /* Home! Past the post, round, and back to the front to be named. */
  const [fx, fz] = r.front, facing = toEye(fx, fz) - 0.52;
  if (T < P.leaves[i]) {
    P0.set(xc, 0, r.over); P1.set(xc + 0.3, 0, r.over); P2.set(fx + 0.5, 0, fz + 0.3); P3.set(fx, 0, fz);
    const k = clamp01((T - home) / LOOP), e = 1 - (1 - k) ** 1.7;
    bend(e, OUT);
    s.x = OUT.x; s.z = OUT.z;
    // It turns about by way of looking at the child.
    s.yaw = mix(mix(EAST, -EAST, ramp(k, i < 2 ? 0.05 : 0.1, i < 2 ? 0.46 : 0.52)), facing, ramp(k, 0.62, 1));
    s.run = 1 - ramp(k, 0.7, 1); s.gone = xc + 1.9 * e; s.side = -0.3 * (1 - k) + 0.42 * ramp(k, 0.7, 1);
    const n = P.named[i];
    s.y += hop(T, n, 0.24, 0.5) + hop(T, n + 0.52, 0.13, 0.4);
    s.light = Math.max(during(T, home + 0.8, P.leaves[i] + 0.1, 0.35) * 0.55, during(T, n - 0.05, n + 1.1, 0.25));
    s.open = Math.max(0.5 * (1 - k), during(T, n, n + 0.9) * 0.9); s.cheer = during(T, n - 0.1, n + 1.2);
    if (r.call) { const c = during(T, P.start[i + 3] + r.call - 0.1, P.start[i + 3] + r.call + 0.85, 0.18); s.open = Math.max(s.open, c * (0.8 + 0.2 * Math.sin(T * 22))); s.up = 0.2 * c; }
    return s;
  }

  /* To its own block, and up. */
  const bx = BLOCK.x[i], bz = BLOCK.z, { x: ex, z: edge, long, took } = wayUp(i), u = T - P.leaves[i];
  const onBlock = toEye(bx, bz) + 0.4;
  if (u < took + 0.5) {
    const k = clamp01(u / took), e = smooth(k), j = clamp01((u - took) / 0.5);
    s.x = mix(mix(fx, ex, e), bx, smooth(j)); s.z = mix(mix(fz, edge, e), bz, smooth(j));
    s.y = TOP + BLOCK.high * smooth(j * 1.3) + 0.42 * 4 * j * (1 - j);
    const way = Math.atan2(ex - fx, edge - fz);
    s.yaw = turn(turn(facing, way, clamp01((long - 0.7) / 0.9) * ramp(k, 0, 0.3)), onBlock, Math.max(0.5 * ramp(k, 0.8, 1), ramp(j, 0, 0.9)));
    s.run = during(u, 0, took, 0.2) * 0.9; s.gone = 7 + long * e; s.side = mix(0.42, -0.42, ramp(u, took * 0.6, took + 0.5)); s.open = 0.3; s.cheer = during(u, took, took + 0.6);
    return s;
  }
  s.x = bx; s.z = bz; s.y = TOP + BLOCK.high; s.yaw = onBlock;
  s.cheer = 1 - ramp(u, took + 0.7, took + 1.2); s.light = 0.8 * (1 - ramp(u, took + 0.8, took + 1.3)); s.open = 0.7 * s.cheer; s.side = -0.42;
  // While another comes in, it looks that way; when that one is up on its block, everybody is glad.
  for (let j = i + 1; j < 5; j += 1) {
    const looks = during(T, P.cross[j] - 1.6, P.leaves[j] + 1.5, 0.5);
    s.side = Math.max(s.side, mix(-0.42, -0.2, looks * ramp(T, P.cross[j] - 1, P.cross[j])));
    s.y += hop(T, P.named[j] + 0.1 + i * 0.05, 0.05, 0.35);
  }

  /* Steps 8 and 9: a hop and a light at each name. */
  const mark = (at, high = 0.24, long = 0.75) => { s.y += hop(T, at, high, 0.45); s.light = Math.max(s.light, during(T, at - 0.05, at + long, 0.18)); s.open = Math.max(s.open, during(T, at, at + 0.6) * 0.85); s.cheer = Math.max(s.cheer, during(T, at, at + 0.8)); };
  const e = W[7], f = W[8];
  if (i === 0) { mark(P.start[8] + e.first, 0.12, 1.0); mark(P.start[8] + e.first2, 0.12, 0.6); }
  if (i === 4) { mark(P.start[8] + e.last, 0.2, 1.0); mark(P.start[8] + e.last2, 0.17, 0.9); }
  if (i === 0 || i === 4) mark(P.start[8] + e.last2 + 1.5, 0.12, 1.2);
  mark(P.start[9] + f.each[i], i ? 0.15 : 0.12, 0.55);
  const well = P.start[9] + f.well;
  if (T > well) for (let n = 0; n < 6; n += 1) mark(well + n * 0.72 + i * 0.09, n ? 0.1 : 0.14, 0.6);
  return s;
}

AFRAME.registerComponent('racefair', {
  schema: {
    lengths: { type: 'string', default: '[]' },
    times: { type: 'string', default: '{}' },
    /** What is written: { id, step, key } the word's things, its step, and which spoken word brings it; `each` for the five of the last step. */
    words: { type: 'string', default: '[]' },
    inks: { type: 'string', default: '[]' },
    calls: { type: 'string', default: '{}' },
  },

  init() {
    const read = (key) => JSON.parse(this.data[key]);
    this.lengths = read('lengths'); this.words = read('words'); this.calls = read('calls');
    this.plans = Object.fromEntries(Object.entries(read('times')).map(([lang, W]) => [lang, planned(W, this.lengths)]));
    const root = (this.root = new THREE.Group()), inks = read('inks');
    const { tufts, dashes } = ground(); this.ground = tufts; this.dashes = dashes; this.fair = fair();
    this.line = startLine();
    this.finish = finish();
    root.add(this.ground, this.dashes, this.fair.group, this.line, this.finish);
    this.blocks = ['1st', '2nd', '3rd', '4th', '5th'].map((name, i) => { const b = block(i, inks[i], name); root.add(b.group); return b; });
    this.racers = RACERS.map((r) => { const pet = makeRacer(r.key); r.pet = pet; root.add(pet.root); return pet; });

    const map = canvasMap(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    this.lights = RACERS.map(() => { const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#ffe066', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }))); s.renderOrder = -1; root.add(s); return s; });

    // Dust behind running feet, and petals for a winner.
    this.puffs = Array.from({ length: 14 }, () => { const m = quiet(new THREE.Mesh(this.puffShape ??= new THREE.SphereGeometry(1, 9, 7), this.puffStuff ??= new THREE.MeshBasicMaterial({ color: '#fdebd4', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }))); root.add(m); return m; });
    const PETALS = 70;
    this.petals = quiet(new THREE.InstancedMesh(new THREE.CircleGeometry(0.045, 7), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), PETALS));
    this.petals.frustumCulled = false;
    this.seeds = Array.from({ length: PETALS }, (_, j) => { const q = (n) => { const v = Math.sin((j + 1) * n) * 43758.5453; return v - Math.floor(v); }; this.petals.setColorAt(j, new THREE.Color(FLAGS[j % 6])); return [q(12.9898), q(78.233), q(37.719), q(4.581)]; });
    root.add(this.petals);
    this.dummy = new THREE.Object3D();
    root.traverse((o) => { if (o.isMesh) { o.castShadow = Boolean(o.userData.castShadow); o.receiveShadow = Boolean(o.userData.receiveShadow); } });
    this.el.setObject3D('mesh', root);
    this.el.emit('model-loaded', { format: 'built', model: root }, false);
  },

  tick() {
    const n = Math.min(Math.max(1, stepNumber()), this.lengths.length), t = stepSeconds();
    const P = this.plans[spoken(this.plans)], T = P.start[n] + (n < this.lengths.length ? Math.min(t, this.lengths[n - 1] - 0.001) : t);
    const S = gone(P, T), end = gone(P, P.stop + 1);
    const pan = ramp(T, ...P.pan), dx = 0.6 * pan, dz = 0.27 * pan;

    /* The ground goes by, and what stands on it. */
    this.ground.position.x = -(S % EVERY);
    this.dashes.position.x = S < 12 ? 12 - S : -(S % EVERY); // they begin where the bend ends
    this.fair.group.visible = this.line.visible = S < 12;
    this.fair.group.position.x = this.line.position.x = -S;
    if (this.fair.group.visible) this.fair.turn(T);
    const come = end - S; // how far away the finish still is
    const away = ramp(T, P.clear, P.clear + 1.15);
    this.finish.visible = come < 6 && away < 0.99;
    this.finish.position.set(come + away * 4.2, 0, 0);
    if (this.finish.visible) this.finish.userData.lay(T - P.stop, T);

    /* The racers, their lights, their dust. */
    let puff = 0;
    const states = RACERS.map((r, i) => {
      const s = racer(P, i, T), pet = this.racers[i];
      const up = n >= 3 && T > P.leaves[i] ? 1 : 0;
      s.y += rise(s.z);
      if (i === 4) s.open = Math.max(s.open, during(T, P.start[7] + 5.1, P.start[7] + 6.05, 0.18) * (0.8 + 0.2 * Math.sin(T * 22))); // its own voice
      s.x += dx * up; s.z += dz * up;
      pet.root.visible = s.on;
      if (s.on) {
        pet.root.position.set(s.x, s.y, s.z); pet.root.rotation.y = s.yaw; pet.root.scale.setScalar(s.scale);
        moveRacer(pet, { T, seed: i * 1.3, gone: s.gone / s.scale, run: s.run, side: s.side, up: s.up, open: s.open, low: s.low, cheer: s.cheer });
      }
      const g = this.lights[i];
      g.visible = s.on && s.light > 0.01;
      if (g.visible) { const back = new THREE.Vector3(s.x, s.y + r.tall * 0.5, s.z).multiplyScalar(1); const d = Math.hypot(back.x, back.z), far = Math.min(d + 3, (6.5 * d) / -back.z) / d; g.position.set(back.x * far, 1.25 + (back.y - 1.25) * far, back.z * far); const w = r.tall * 1.65 * far; g.scale.set(w, w, 1); g.material.opacity = 0.95 * s.light; }
      if (s.on && s.run > 0.6 && puff < this.puffs.length) for (let j = 0; j < 2; j += 1) {
        const m = this.puffs[puff++], u = (T * 1.9 + j / 2 + i * 0.37) % 1, ahead = Math.sin(s.yaw);
        m.visible = true;
        m.position.set(s.x - ahead * (r.tall * 0.42 + 0.5 * u), TOP + rise(s.z) + 0.05 + 0.12 * u, s.z - Math.cos(s.yaw) * 0.4);
        m.scale.setScalar(Math.max(0.001, 0.085 * Math.sin(Math.PI * Math.min(1, 0.15 + u)) * s.run));
      }
      return s;
    });
    for (; puff < this.puffs.length; puff += 1) this.puffs[puff].visible = false;

    /*
     * The blocks: each is under the ground until its own animal, named, is on
     * its way to it. So nobody is ever seen at a number that is not its own.
     */
    this.blocks.forEach((b, i) => {
      const { took } = wayUp(i), there = P.leaves[i] + took, up = ramp(T, there - 0.65, there - 0.1);
      b.group.visible = up > 0;
      if (!b.group.visible) return;
      b.group.position.set(BLOCK.x[i] + dx, TOP - (BLOCK.high + 0.02) * (1 - up), BLOCK.z + dz);
      const lands = there + 0.5;
      const beat = Math.max(during(T, lands - 0.05, lands + 0.7, 0.15), n >= 8 ? states[i].light : 0);
      b.body.material.emissiveIntensity = 0.45 * beat;
      b.label.scale.setScalar(1 + 0.16 * beat);
    });

    /* Petals: a burst as each one crosses the line, and a shower at the end. */
    const well = P.start[9] + P.W[8].well;
    let from = -1, shower = false;
    for (const at of P.cross) if (T >= at && T < at + 1.9) from = T - at;
    if (T > well) { from = T - well; shower = true; }
    this.petals.visible = from >= 0;
    if (this.petals.visible) {
      this.seeds.forEach(([a, b, c, d], j) => {
        const o = this.dummy;
        if (shower) {
          const age = from - a * 1.6, u = age <= 0 ? -1 : (age % 2.8) / 2.8;
          o.position.set((b - 0.5) * 6.4 + 0.12 * Math.sin(T * 2 + j), mix(3.1, TOP + 0.02, u), -3.75 + 0.35 * c);
          o.scale.setScalar(u < 0 ? 0.0001 : 1.25 * smooth(u / 0.08) * smooth((1 - u) / 0.1));
        } else {
          const u = from, way = a * TAU, fast = 0.5 + 1.1 * b;
          o.position.set(FINISH + Math.cos(way) * fast * Math.min(u, 0.9) * 0.9, Math.max(TOP + 0.03, TOP + 0.9 + (0.9 + 1.5 * c) * u - 2.1 * u * u), -3.1 + Math.sin(way) * 0.4 * u);
          o.scale.setScalar(Math.max(0.0001, smooth(u / 0.1) * smooth((1.8 - u) / 0.3)));
        }
        o.rotation.set(T * (2 + 2 * c) + j, T * (1.5 + d) + j, T + j);
        o.updateMatrix(); this.petals.setMatrixAt(j, o.matrix);
      });
      this.petals.instanceMatrix.needsUpdate = true;
    }

    /* The written words, each as it is spoken; a little bigger when it is said again. */
    const now = T - P.start[n];
    for (const { ids, step, key, again } of this.words) {
      if (step !== n) continue;
      const w = P.W[n - 1], at = (k) => (k.startsWith('each') ? w.each[Number(k.slice(4))] : w[k]);
      const size = pop(now, at(key)) * (1 + (again ? 0.14 * during(now, at(again) - 0.05, at(again) + 0.7, 0.2) : 0));
      for (const id of ids) { const o = document.getElementById(id)?.object3D; if (o) o.scale.setScalar(Math.max(0.0001, size)); }
    }

    /* Their own voices, at the moments they always had. */
    const call = this.calls[n];
    if (call && t >= call.at && t - call.at < 0.4) { if (this.called !== n) { this.called = n; this.el.emit('performer-calls', { id: call.id }); } } else if (this.called === n && (!call || t < call.at)) this.called = 0;
    if (this.called && this.called !== n) this.called = 0;
  },

  remove() {
    this.root.traverse((o) => { if (o.isMesh || o.isSprite) o.geometry?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});
