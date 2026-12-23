/**
 * Eight toy houses that can be built in front of a child: the hut, the pucca
 * house, the flats, the houseboat, the igloo, the tent, the stilt house and
 * the tree house of the "types of houses" walk (gharsair.js).
 *
 * All made by one hand: plain round shapes, a wooden frame round every door
 * and window, a warm light inside, and a little smiling family of peg dolls.
 * Each stands on its own zero, faces +z, and is about 1.9 m tall, so that at
 * two and a half metres it is half as tall as the picture.
 *
 * Every maker gives back `{ group, whole(), ... }`. `whole()` puts it as it is
 * when it is finished (that is how it is shown small, on the first and the last
 * step); the other functions each move one thing by an amount from 0 to 1.
 * All of them are pure sums of what they are given, so a paused or a repeated
 * step is drawn the same on every headset.
 *
 * Registers nothing.
 */

import { mergeParts, place } from './terrain.js';
import { peg } from './gharfolk.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (k) => { const c = clamp(k); return c * c * (3 - 2 * c); };
/** Arrive with a small bounce past the end. */
export const spring = (k) => { const c = clamp(k); return c >= 1 ? 1 : 1 - (1 - c) ** 3 * Math.cos(c * 5.2); };

const WOOD = '#a8673a', WOOD_DARK = '#7d4825', WOOD_PALE = '#cf935c';

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 16, up = 11) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 16, shade = [0.88, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
const box = (w, h, d, x, y, z, color, turn = {}, shade = [0.95, 1.03]) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color, shade });
/** A straight stick from one point to another. */
function stick(a, b, r, color, sides = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), long = D.length();
  const matrix = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1));
  return { geometry: new THREE.CylinderGeometry(r, r, long, sides), matrix, color, shade: [0.92, 1.04] };
}
/** A flat plate cut to a shape, `deep` thick, its back at z. */
function plate(shape, deep, x, y, z, color, turn = {}, shade = [0.94, 1.03]) {
  return { geometry: new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 14 }), matrix: place(x, y, z, turn), color, shade };
}
const arch = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  return s;
};
const gable = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return s; };

export function paint(more = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide, ...more });
}
export function mesh(parts, material, shadow = true) {
  const m = new THREE.Mesh(mergeParts(parts), material);
  m.userData.castShadow = shadow;
  m.userData.receiveShadow = shadow;
  return m;
}
/** A group that grows out of its own foot, and is gone at 0. */
const grow = (thing, k, y = k) => { thing.visible = k > 0.002; const c = Math.max(0.002, k); thing.scale.set(c, Math.max(0.002, y), c); };

/**
 * Many copies of one shape, laid one after another: bricks, blocks of ice,
 * bundles of straw. `lay(k)` has them all in place at 1; each comes down from
 * above to its own place in its turn.
 */
class Pile {
  constructor(geometry, material, items, { drop = 0.9, each = 0.16 } = {}) {
    this.items = items;
    this.drop = drop;
    this.each = each;
    this.mesh = new THREE.InstancedMesh(geometry, material, items.length);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = true;
    this.mesh.userData.receiveShadow = true;
    const tint = new THREE.Color();
    items.forEach((item, i) => this.mesh.setColorAt(i, tint.set(item.color ?? '#ffffff')));
    this.last = -1;
    this.m = new THREE.Matrix4();
    this.p = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.lay(1);
  }

  lay(k) {
    if (k === this.last) return;
    this.last = k;
    const n = this.items.length;
    this.mesh.visible = k > 0;
    this.items.forEach((item, i) => {
      const own = clamp((k - (i / n) * (1 - this.each)) / this.each), up = (1 - own) ** 2 * this.drop;
      this.p.copy(item.p); this.p.y += up;
      this.s.copy(item.s).multiplyScalar(own <= 0 ? 0.0001 : Math.min(1, own * 3));
      this.mesh.setMatrixAt(i, this.m.compose(this.p, item.q, this.s));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const white = (geometry) => mergeParts([{ geometry, color: '#ffffff', shade: [0.88, 1.03] }]);
const turnTo = (rx, ry, rz) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));

/** A window with a warm light behind it, its frame and its sill. Its middle is at x, y; it stands on the wall at z. */
function windowParts(w, h, x, y, z, frame, bar = 0.035) {
  return [
    box(w + bar * 2, bar, 0.06, x, y + h / 2 + bar / 2, z + 0.02, frame),
    box(bar, h, 0.06, x - w / 2 - bar / 2, y, z + 0.02, frame),
    box(bar, h, 0.06, x + w / 2 + bar / 2, y, z + 0.02, frame),
    box(w + bar * 3.4, bar * 1.5, 0.15, x, y - h / 2 - bar * 0.7, z + 0.055, frame),
  ];
}

export function makeHouses() {
  const shared = paint();
  const light = paint({ emissive: new THREE.Color('#ffa630'), emissiveIntensity: 0.42 });
  const materials = [shared, light];
  const own = (more) => { const m = paint(more); materials.push(m); return m; };
  const lit = (w, h, x, y, z, color = '#ffd486', shape = null) => mesh([shape ? plate(shape, 0.02, x, y, z, color) : box(w, h, 0.02, x, y, z, color)], light, false);
  const family = (group, list) => list.map(([kind, size, x, y, z, turn = 0, top]) => {
    const doll = peg(kind, size, shared, top);
    doll.group.position.set(x, y, z);
    doll.group.rotation.y = turn;
    group.add(doll.group);
    doll.home = new THREE.Vector3(x, y, z);
    return doll;
  });
  const waves = (dolls, t, much = 1) => dolls.forEach((doll) => doll.wave(t, much));

  /* ---------------------------------------------------------------- hut -- */
  function hut() {
    const group = new THREE.Group(), mud = own({ emissive: new THREE.Color('#c4702a'), emissiveIntensity: 0 });
    const wall = new THREE.Group(), WALL = 0.86;
    wall.add(mesh([
      tube(0.66, 0.72, WALL, 0, WALL / 2, 0, '#bf7c47', {}, 36, [0.86, 1.05]),
      tube(0.74, 0.78, 0.09, 0, 0.045, 0, '#9c5c30', {}, 36),
    ], mud));
    // White dots and a line painted round it with a finger, as village walls are.
    const art = [];
    for (let i = 0; i < 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      art.push(ball(0.017, Math.sin(a) * 0.709, 0.2, Math.cos(a) * 0.709, '#fff3df', {}, [1, 1], 7, 5));
    }
    art.push({ geometry: new THREE.CylinderGeometry(0.708, 0.71, 0.018, 36, 1, true), matrix: place(0, 0.26, 0), color: '#fff3df' });
    wall.add(mesh(art, shared, false));
    const DOOR = 0.72;
    wall.add(mesh([
      plate(arch(0.5, 0.74), 0.24, 0, 0.0, DOOR - 0.15, WOOD),
    ], shared));
    wall.add(mesh([plate(arch(0.39, 0.67), 0.02, 0, 0.0, DOOR + 0.082, '#5b3118')], shared, false));
    group.add(wall);

    // Two little hands that pat the mud smooth.
    const hand = (s) => {
      const h = mesh([
        ball(0.1, 0, 0, 0, '#f3c39a', { sz: 0.5 }),
        ...[-1.5, -0.5, 0.5, 1.5].map((f) => ({ geometry: new THREE.CapsuleGeometry(0.024, 0.085, 4, 8), matrix: place(f * 0.047, 0.11 - Math.abs(f) * 0.012, 0, { rz: -f * 0.12 }), color: '#f3c39a', shade: [0.95, 1.05] })),
        { geometry: new THREE.CapsuleGeometry(0.026, 0.06, 4, 8), matrix: place(-s * 0.105, 0.02, 0, { rz: s * 0.8 }), color: '#f3c39a' },
        tube(0.06, 0.085, 0.16, 0, -0.14, 0, '#2fa39b', {}, 14),
      ], shared);
      group.add(h);
      return h;
    };
    const hands = [hand(-1), hand(1)];

    // The straw: bundles laid up the roof in four rows, a tied knot on the top.
    const items = [], straw = ['#e9bd57', '#dda943', '#f2cd70', '#d29b38'];
    const RISE = 1.0, WIDE = 1.02, slope = Math.atan2(WIDE, RISE);
    [[0.1, 34, 1.0], [0.32, 27, 1.0], [0.54, 20, 0.95], [0.76, 12, 0.9]].forEach(([up, n, size], row) => {
      for (let i = 0; i < n; i += 1) {
        const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2, r = WIDE * (1 - up) + 0.01;
        items.push({
          p: new THREE.Vector3(Math.sin(a) * r, WALL - 0.1 + RISE * up, Math.cos(a) * r),
          q: turnTo(-slope, a, 0),
          s: new THREE.Vector3(size * (row > 1 ? 0.92 : 1.12), size, size * 0.75),
          color: straw[(i * 7 + row * 3) % 4], a,
        });
      }
    });
    // Each row is laid from the back round to the front, so the last to land are the ones a child sees.
    const stalks = [];
    for (let i = 0; i < 11; i += 1) {
      const a = i * 2.4, r = 0.026 * Math.sqrt(i), long = 0.42 + 0.1 * ((i * 0.618) % 1);
      stalks.push({ geometry: new THREE.CylinderGeometry(0.012, 0.024, long, 5), matrix: place(Math.cos(a) * r * 1.15, 0.2 - long / 2, Math.sin(a) * r * 0.7, { rz: Math.cos(a) * r * 1.5 }), color: ['#ffffff', '#f3e2c4', '#fff6e0'][i % 3], shade: [0.78, 1.04] });
    }
    stalks.push({ geometry: new THREE.CylinderGeometry(0.095, 0.1, 0.028, 9), matrix: place(0, 0.05, 0, { sz: 0.75 }), color: '#c79a5a' });
    const bundle = mergeParts(stalks);
    const roof = new Pile(bundle, shared, items, { drop: 0.8, each: 0.1 });
    group.add(roof.mesh);
    const under = mesh([{ geometry: new THREE.ConeGeometry(WIDE * 0.95, RISE * 0.97, 30), matrix: place(0, WALL + RISE * 0.45, 0), color: '#b98832', shade: [0.8, 1] }], shared);
    const knot = mesh([ball(0.13, 0, 0, 0, '#e2b04a', { sy: 0.8 }), { geometry: new THREE.ConeGeometry(0.1, 0.2, 10), matrix: place(0, 0.14, 0), color: '#f2cd70' }, { geometry: new THREE.TorusGeometry(0.1, 0.02, 6, 16), matrix: place(0, 0.05, 0, { rx: Math.PI / 2 }), color: '#a8673a' }], shared);
    knot.position.y = WALL + RISE * 0.9;
    group.add(under, knot);

    const dolls = family(group, [['woman', 0.52, -0.02, 0, 0.9], ['girl', 0.52, 0.36, 0, 0.85, 0.15]]);
    const one = {
      group, dolls, wide: 2,
      straw(k) { roof.lay(k); under.visible = k > 0.93; grow(knot, spring((k - 0.93) / 0.07)); },
      /** The hands: `much` in sight, at time `t`, patting left and right by turns. */
      pat(t, much) {
        hands.forEach((h, i) => {
          grow(h, spring(much));
          const s = i ? 1 : -1, near = Math.abs(Math.sin(t * 5.5 + (i ? Math.PI / 2 : 0)));
          const a = s * (0.62 + 0.16 * Math.sin(t * 1.9)), r = 0.8 + 0.12 * near;
          h.position.set(Math.sin(a) * r, 0.5 + 0.16 * Math.sin(t * 2.3 + i), Math.cos(a) * r);
          h.rotation.set(0, a, -s * 0.35);
        });
        mud.emissiveIntensity = 0.24 * smooth(much);
      },
      people(k, t) { dolls.forEach((d) => grow(d.group, d.size * spring(k))); waves(dolls, t, k); },
      whole(t = 0) { one.straw(1); one.pat(0, 0); one.people(1, t); },
    };
    return one;
  }

  /* --------------------------------------------------------------- pucca -- */
  function pucca() {
    const group = new THREE.Group();
    const W = 1.46, D = 0.92, H = 1.42, BASE = 0.1, CH = 0.101, CW = 0.2;
    group.add(mesh([box(W + 0.16, BASE, D + 0.16, 0, BASE / 2, 0, '#b9b4ac'), box(0.62, 0.05, 0.2, 0, 0.025, D / 2 + 0.17, '#c8c3ba')], shared));
    const reds = ['#c5482f', '#b83f2a', '#d2563a', '#c04a35'];
    const items = [], courses = Math.round(H / CH);
    for (let c = 0; c < courses; c += 1) {
      const y = BASE + (c + 0.5) * CH, shift = c % 2 ? 0.5 : 0;
      const n = Math.round(W / CW), nd = Math.round(D / CW);
      const lay = (x, z, ry, long) => items.push({ p: new THREE.Vector3(x, y, z), q: turnTo(0, ry, 0), s: new THREE.Vector3(long, 1, 1), color: reds[(items.length * 5 + c) % 4] });
      for (let i = 0; i < nd; i += 1) lay(-W / 2 + 0.05, D / 2 - (i + 0.5) * (D / nd), Math.PI / 2, 1);
      for (let i = 0; i < n + (shift ? 1 : 0); i += 1) {
        const step = W / n, half = shift && (i === 0 || i === n);
        const x = shift ? (i === 0 ? -W / 2 + step / 4 : i === n ? W / 2 - step / 4 : -W / 2 + i * step) : -W / 2 + (i + 0.5) * step;
        lay(x, D / 2 - 0.05, 0, half ? 0.46 : 1);
      }
      for (let i = 0; i < nd; i += 1) lay(W / 2 - 0.05, D / 2 - (i + 0.5) * (D / nd), Math.PI / 2, 1);
    }
    const walls = new Pile(white(new THREE.BoxGeometry(CW - 0.012, CH - 0.02, 0.1)), shared, items, { drop: 0.7, each: 0.07 });
    group.add(walls.mesh);
    const cement = mesh([box(W - 0.02, H, D - 0.02, 0, H / 2, 0, '#d9d6cf', {}, [1, 1])], shared);
    cement.position.y = BASE;
    group.add(cement);
    const fittings = new THREE.Group(), Z = D / 2 + 0.005;
    fittings.add(mesh([
      box(0.44, 0.84, 0.05, 0, BASE + 0.42, Z, '#1f8a8c'), box(0.36, 0.78, 0.03, 0, BASE + 0.39, Z + 0.025, '#2fa9a8'),
      box(0.26, 0.26, 0.02, 0, BASE + 0.56, Z + 0.04, '#1f8a8c'), box(0.26, 0.22, 0.02, 0, BASE + 0.2, Z + 0.04, '#1f8a8c'),
      ball(0.025, 0.13, BASE + 0.37, Z + 0.06, '#ffd166'),
      box(0.6, 0.05, 0.24, 0, BASE + 0.95, Z + 0.1, '#e4e0d8'),
      ...[-1, 1].flatMap((s) => [...windowParts(0.34, 0.36, s * 0.49, BASE + 0.72, Z, '#1f8a8c'), box(0.46, 0.045, 0.2, s * 0.49, BASE + 0.985, Z + 0.08, '#e4e0d8')]),
    ], shared));
    for (const s of [-1, 1]) fittings.add(lit(0.34, 0.36, s * 0.49, BASE + 0.72, Z + 0.008));
    group.add(fittings);
    const roof = mesh([
      box(W + 0.22, 0.11, D + 0.22, 0, 0.055, 0, '#dad6ce'),
      box(W + 0.14, 0.18, 0.07, 0, 0.2, D / 2 + 0.035, '#f0ece3'), box(W + 0.14, 0.18, 0.07, 0, 0.2, -D / 2 - 0.035, '#f0ece3'),
      box(0.07, 0.18, D + 0.1, -W / 2 - 0.035, 0.2, 0, '#e8e3d9'), box(0.07, 0.18, D + 0.1, W / 2 + 0.035, 0.2, 0, '#e8e3d9'),
      box(W + 0.2, 0.035, 0.12, 0, 0.305, D / 2 + 0.035, '#1f8a8c'),
    ], shared);
    group.add(roof);
    const inside = new THREE.Group();
    group.add(inside);
    const dolls = family(inside, [['man', 0.42, -0.49, BASE + 0.5, D / 2 + 0.07], ['woman', 0.42, 0.42, BASE + 0.5, D / 2 + 0.07], ['girl', 0.38, 0.59, BASE + 0.5, D / 2 + 0.09]]);
    const one = {
      group, dolls, wide: 1.7,
      bricks(k) { walls.lay(k); },
      cement(k) { cement.visible = k > 0.01; cement.scale.y = Math.max(0.01, k); },
      roof(k) { roof.visible = k > 0; roof.position.y = BASE + H + (1 - smooth(k)) * 0.75; roof.scale.setScalar(Math.max(0.01, Math.min(1, k * 4))); },
      fittings(k) { const s = spring(k); fittings.visible = k > 0; fittings.scale.set(Math.max(0.01, s), Math.max(0.01, s), 1); },
      people(k, t) { dolls.forEach((d) => { d.group.visible = k > 0.02; d.group.position.y = d.home.y; d.group.scale.setScalar(d.size * Math.max(0.01, spring(k))); }); waves(dolls, t, k); },
      whole(t = 0) { one.bricks(1); one.cement(1); one.roof(1); one.fittings(1); one.people(1, t); },
    };
    return one;
  }

  /* --------------------------------------------------------------- flats -- */
  function flats() {
    const group = new THREE.Group(), W = 1.3, D = 0.86, F = 0.435, BASE = 0.07;
    group.add(mesh([box(W + 0.2, BASE, D + 0.2, 0, BASE / 2, 0, '#c9c4bb')], shared));
    const colours = ['#f39a6b', '#f7cf6a', '#8ecfae', '#a9b8ec'];
    const people = [
      [['man', -0.08], ['woman', 0.14]],
      [['gran', -0.14], ['girl', 0.06], ['man', 0.22, '#7a55b8']],
      [['woman', -0.1, '#2b9c93'], ['boy', 0.14, '#e4572e']],
      [['man', -0.2, '#d9643a'], ['boy', 0.0], ['woman', 0.2, '#c23b8f']],
    ];
    const Z = D / 2;
    const floors = colours.map((color, i) => {
      const floor = new THREE.Group();
      floor.position.y = BASE + i * F;
      group.add(floor);
      const wx = 0.16, wy = 0.235, w = 0.74, h = 0.29;
      const parts = [
        box(W, F, D, 0, F / 2, 0, color), box(W + 0.07, 0.045, D + 0.07, 0, F - 0.02, 0, '#fff6e6'),
        ...windowParts(w, h, wx, wy, Z, '#fff6e6', 0.03),
      ];
      if (i === 0) parts.push(box(0.27, 0.36, 0.03, -0.45, 0.18, Z, '#fff6e6'), box(0.21, 0.32, 0.03, -0.45, 0.16, Z + 0.012, '#9a5a34'), ball(0.018, -0.38, 0.16, Z + 0.035, '#ffd166'));
      else parts.push(...windowParts(0.2, 0.2, -0.45, 0.25, Z, '#fff6e6', 0.025), box(0.2, 0.2, 0.02, -0.45, 0.25, Z + 0.004, '#7fb6c9'), tube(0.05, 0.035, 0.07, -0.45, 0.17, Z + 0.1, '#c8643c', {}, 10), ball(0.06, -0.45, 0.235, Z + 0.1, '#4da35c', {}, [0.86, 1.06], 10, 7));
      floor.add(mesh(parts, shared));
      const dark = mesh([box(w, h, 0.02, wx, wy, Z + 0.004, '#5f7f96')], shared, false);
      const glow = lit(w, h, wx, wy, Z + 0.008);
      floor.add(dark, glow);
      const dolls = family(floor, people[i].map(([kind, x, top]) => [kind, kind === 'boy' || kind === 'girl' ? 0.36 : 0.33, wx + x * 1.15, wy - h / 2 - 0.06, Z + 0.07, 0, top]));
      return { floor, glow, dolls };
    });
    const roof = mesh([box(W + 0.12, 0.05, D + 0.12, 0, 0.025, 0, '#fff6e6'), box(0.4, 0.13, 0.36, -0.32, 0.1, -0.1, '#e9a27a'), tube(0.12, 0.12, 0.17, 0.33, 0.13, -0.05, '#4a5560', {}, 18), tube(0.05, 0.05, 0.03, 0.33, 0.23, -0.05, '#4a5560', {}, 12)], shared);
    roof.position.y = BASE + 4 * F;
    group.add(roof);
    const one = {
      group, wide: 1.5,
      /** Floor `i` comes down on the one below it. */
      floor(i, k) { const f = floors[i].floor; f.visible = k > 0; f.position.y = BASE + i * F + (1 - smooth(k)) * 0.6; f.scale.setScalar(Math.max(0.01, Math.min(1, k * 3))); },
      roof(k) { roof.visible = k > 0; roof.position.y = BASE + 4 * F + (1 - smooth(k)) * 0.5; },
      /** The family of floor `i` comes to its window and the light goes on. */
      home(i, k, t) {
        const f = floors[i];
        f.glow.visible = k > 0.02;
        f.dolls.forEach((d) => { d.group.visible = k > 0.02; d.group.position.y = d.home.y; d.group.scale.setScalar(d.size * Math.max(0.01, spring(k))); });
        waves(f.dolls, t + i * 0.4, k);
      },
      whole(t = 0) { for (let i = 0; i < 4; i += 1) { one.floor(i, 1); one.home(i, 1, t); } one.roof(1); },
    };
    return one;
  }

  /* ----------------------------------------------------------- houseboat -- */
  function boat() {
    const group = new THREE.Group(), body = new THREE.Group();
    group.add(body);
    // The hull: a long wooden boat, its two ends rising high and curling in.
    const L = 1.12, hull = new THREE.BufferGeometry(), pos = [], index = [], N = 30, M = 8;
    for (let i = 0; i <= N; i += 1) {
      const u = (i / N) * 2 - 1, wide = 0.42 * (1 - Math.abs(u) ** 3.2) + 0.012, top = 0.3 + 0.46 * Math.abs(u) ** 7, deep = -0.12 + 0.62 * u ** 6;
      for (let j = 0; j <= M; j += 1) {
        const a = (j / M) * Math.PI, y = deep + (top - deep) * (1 - Math.sin(a) ** 0.8);
        pos.push(u * L, y, Math.cos(a) * wide * (0.72 + 0.28 * (y - deep) / (top - deep)));
      }
    }
    for (let i = 0; i < N; i += 1) for (let j = 0; j < M; j += 1) { const a = i * (M + 1) + j, b = a + M + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hull.setIndex(index);
    hull.computeVertexNormals();
    const edge = (s) => { const pts = []; for (let i = 0; i <= 24; i += 1) { const u = (i / 24) * 2 - 1; pts.push(new THREE.Vector3(u * L, 0.3 + 0.46 * Math.abs(u) ** 7, s * (0.42 * (1 - Math.abs(u) ** 3.2) + 0.012))); } return { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.024, 6), color: '#f2b24c' }; };
    body.add(mesh([
      edge(-1), edge(1),
      box(1.66, 0.03, 0.62, 0, 0.27, 0, WOOD_PALE),
    ], shared));
    // A curved hull drawn with its own shadow on it comes out speckled: it throws one and takes none.
    const planks = mesh([{ geometry: hull, color: '#8a4b27', shade: [0.8, 1.12] }], shared);
    planks.userData.receiveShadow = false;
    body.add(planks);
    // The cabin walls, woven like a mat, and the cane roof bent over them.
    const WX = 0.72, WZ = 0.33, WH = 0.42, FL = 0.28;
    const cabin = [box(WX * 2 - 0.14, WH, WZ * 2 - 0.02, 0, FL + WH / 2, 0, '#e3b572')];
    for (let i = 1; i < 5; i += 1) cabin.push(box(WX * 2 - 0.12, 0.012, WZ * 2, 0, FL + (WH * i) / 5, 0, '#c48f4c'));
    for (const x of [-0.65, 0.65]) for (const z of [-1, 1]) cabin.push(tube(0.024, 0.024, WH, x, FL + WH / 2, z * WZ, WOOD_DARK, {}, 8));
    body.add(mesh(cabin, shared));
    const roofParts = [], RH = 0.76, arcAt = (u) => { const c = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3.4)); return 0.62 + 0.38 * c; };
    const roof = new THREE.BufferGeometry(), rp = [], ri = [], RN = 22, RM = 14, RL = 0.8;
    for (let i = 0; i <= RN; i += 1) {
      const u = (i / RN) * 2 - 1, k = arcAt(u);
      for (let j = 0; j <= RM; j += 1) { const a = (j / RM) * Math.PI; rp.push(u * RL, FL + WH - 0.08 + Math.sin(a) * RH * k, Math.cos(a) * 0.43 * (0.9 + 0.1 * k)); }
    }
    for (let i = 0; i < RN; i += 1) for (let j = 0; j < RM; j += 1) { const a = i * (RM + 1) + j, b = a + RM + 1; ri.push(a, a + 1, b, b, a + 1, b + 1); }
    roof.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    roof.setIndex(ri);
    roof.computeVertexNormals();
    roofParts.push({ geometry: roof, color: '#d9a04e', shade: [0.86, 1.08] });
    // The ribs of the cane, and the rods along it.
    for (let i = 0; i <= 8; i += 1) {
      const u = (i / 8) * 2 - 1, k = arcAt(u), pts = [];
      for (let j = 0; j <= 12; j += 1) { const a = (j / 12) * Math.PI; pts.push(new THREE.Vector3(u * RL, FL + WH - 0.08 + Math.sin(a) * (RH * k + 0.008), Math.cos(a) * (0.43 * (0.9 + 0.1 * k) + 0.008))); }
      roofParts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, i === 0 || i === 8 ? 0.028 : 0.015, 6), color: i === 0 || i === 8 ? '#8a5a2c' : '#a9702f' });
    }
    for (const a of [0.12, 0.3, 0.48, 0.66]) {
      const pts = [];
      for (let i = 0; i <= 14; i += 1) { const u = (i / 14) * 2 - 1, k = arcAt(u), b = a * Math.PI * 0.75; pts.push(new THREE.Vector3(u * RL, FL + WH - 0.08 + Math.sin(b) * (RH * k + 0.006), Math.cos(b) * (0.43 * (0.9 + 0.1 * k) + 0.006))); }
      roofParts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.009, 5), color: '#b87d38' });
    }
    body.add(mesh(roofParts, shared));
    // One wide window; its two shutters fold back.
    const Z = 0.425, WY = FL + 0.27, w = 0.7, h = 0.34;
    body.add(mesh([box(w + 0.1, h + 0.1, 0.1, 0, WY, Z - 0.05, WOOD_DARK), ...windowParts(w, h, 0, WY, Z, WOOD, 0.035)], shared));
    body.add(lit(w, h, 0, WY, Z + 0.006));
    const shutters = [-1, 1].map((s) => {
      const hinge = new THREE.Group();
      hinge.position.set((s * w) / 2, WY, Z + 0.05);
      const slats = [box(w / 2, h, 0.02, (-s * w) / 4, 0, 0, '#2f9c95')];
      for (let i = 0; i < 5; i += 1) slats.push(box(w / 2 - 0.05, 0.02, 0.03, (-s * w) / 4, -h / 2 + 0.05 + i * 0.06, 0, '#64c4b8'));
      hinge.add(mesh(slats, shared));
      body.add(hinge);
      return { hinge, s };
    });
    const dolls = family(body, [['man', 0.42, -0.215, WY - h / 2 - 0.08, Z + 0.075, 0, '#e4572e'], ['girl', 0.42, 0.0, WY - h / 2 - 0.06, Z + 0.09], ['woman', 0.42, 0.215, WY - h / 2 - 0.08, Z + 0.075]]);
    // A pot on a little stove at the open end of the deck, and its steam.
    const pot = mesh([tube(0.075, 0.09, 0.08, 0, 0.04, 0, '#b5533a', {}, 14), ball(0.095, 0, 0.14, 0, '#5a6570', { sy: 0.8 }), tube(0.075, 0.075, 0.02, 0, 0.215, 0, '#7a8691', {}, 14), ball(0.018, 0, 0.235, 0, '#2c343b')], shared);
    pot.position.set(-0.88, 0.3, 0.12);
    body.add(pot);
    const fog = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    materials.push(fog);
    const puffs = Array.from({ length: 6 }, () => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 9), fog.clone()); materials.push(p.material); p.userData.castShadow = false; body.add(p); return p; });
    const one = {
      group, body, dolls, wide: 2.1,
      bob(t, much = 1) { body.position.y = (0.03 * Math.sin(t * 2.1)) * much; body.rotation.z = 0.032 * Math.sin(t * 1.6 + 0.6) * much; body.rotation.x = 0.02 * Math.sin(t * 1.3) * much; },
      open(k) { shutters.forEach(({ hinge, s }) => { hinge.rotation.y = s * 2.75 * smooth(k); }); },
      people(k, t) { dolls.forEach((d) => { d.group.visible = k > 0.05; d.group.position.y = d.home.y; d.group.scale.setScalar(d.size * Math.max(0.01, spring(k))); }); waves(dolls, t, k); },
      steam(t, much) {
        puffs.forEach((p, i) => {
          const k = ((t * 0.55 + i / 6) % 1 + 1) % 1;
          p.visible = much > 0.02;
          p.position.set(-0.9 + 0.05 * Math.sin(k * 7 + i) - 0.16 * k, 0.6 + k * 0.7, 0.13);
          p.scale.setScalar((0.55 + 1.3 * k) * Math.max(0.01, much));
          p.material.opacity = 0.85 * (1 - k) * Math.min(1, k * 6) * much;
        });
      },
      whole(t = 0) { one.bob(0, 0); one.open(1); one.people(1, t); one.steam(0, 0); },
    };
    return one;
  }

  /* --------------------------------------------------------------- igloo -- */
  function igloo() {
    const group = new THREE.Group(), RX = 0.98, RY = 1.36, ROWS = 8;
    const items = [], ice = ['#d3ebfa', '#b4dbf4', '#e9f6fd', '#9fcfee'];
    const profile = (y) => { const k = clamp(y / RY); return RX * Math.sqrt(1 - k ** 2.1); };
    for (let row = 0; row < ROWS; row += 1) {
      const y0 = (RY * 0.955 * row) / ROWS, y1 = (RY * 0.955 * (row + 1)) / ROWS, ym = (y0 + y1) / 2, r = profile(ym);
      const n = Math.max(5, Math.round((Math.PI * 2 * r) / 0.4)), lean = Math.atan2(profile(y0) - profile(y1), y1 - y0), tall = Math.hypot(profile(y0) - profile(y1), y1 - y0);
      for (let i = 0; i < n; i += 1) {
        const a = Math.PI + ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
        // No blocks where the way in is.
        if (row < 3 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.36) continue;
        items.push({
          p: new THREE.Vector3(Math.sin(a) * (r - 0.05), ym, Math.cos(a) * (r - 0.05)), q: turnTo(-lean, a, 0),
          s: new THREE.Vector3(((Math.PI * 2 * r) / n - 0.022), tall - 0.02, 1), color: ice[(i * 3 + row * 5) % 4],
        });
      }
    }
    items.push({ p: new THREE.Vector3(0, RY * 0.965, 0), q: turnTo(0, 0, 0), s: new THREE.Vector3(0.34, 0.12, 3), color: '#f3fbff' });
    const block = white(new THREE.BoxGeometry(1, 1, 0.16, 1, 1, 1));
    const ice1 = own({ roughness: 0.45, emissive: new THREE.Color('#7fb9e6'), emissiveIntensity: 0.1 });
    const dome = new Pile(block, ice1, items, { drop: 0.9, each: 0.08 });
    group.add(dome.mesh);
    const joints = mesh([{ geometry: new THREE.LatheGeometry(Array.from({ length: 17 }, (_, i) => new THREE.Vector2(Math.max(0, profile((RY * i) / 16) - 0.045), (RY * 0.97 * i) / 16)), 40), color: '#4f92c6', shade: [0.92, 1] }], shared);
    group.add(joints);
    // The low way in: a short round passage of blocks, dark inside.
    const door = new THREE.Group(), DR = 0.36, zin = 0.78, zout = 1.1;
    const passage = [];
    for (let i = 0; i < 7; i += 1) {
      const a = ((i + 0.5) / 7) * Math.PI, r = DR + 0.09;
      passage.push(box(0.19, 0.17, zout - zin, Math.cos(a) * r, Math.sin(a) * r * 1.12 + 0.02, (zin + zout) / 2, ice[(i * 2) % 4], { rz: a - Math.PI / 2 }));
    }
    door.add(mesh(passage, ice1));
    door.add(mesh([plate(arch(0.74, 0.5), 0.02, 0, 0, zin + 0.12, '#3b74a6')], shared, false));
    group.add(door);
    const dolls = family(group, [['snow', 0.66, 0, 0.0, 1.2]]);
    const [child] = dolls;
    const one = {
      group, dolls, wide: 2,
      blocks(k) { dome.lay(k); joints.visible = k > 0.97; },
      door(k) { grow(door, spring(k)); },
      /** The child in the fur hood: 0 inside, 1 out at the door. */
      people(k, t) { const s = smooth(k); child.group.visible = k > 0.01; child.group.position.set(0.02, 0.0, 0.93 + 0.27 * s); child.group.scale.setScalar(child.size * (0.75 + 0.25 * s)); child.group.rotation.y = 0; child.wave(t, k); },
      whole(t = 0) { one.blocks(1); one.door(1); one.people(1, t); },
    };
    return one;
  }

  /* ---------------------------------------------------------------- tent -- */
  function tent() {
    const group = new THREE.Group(), W = 0.74, H = 1.42, D = 0.52;
    // Two crossed poles at each end and a ridge pole.
    const poles = mesh([
      ...[-1, 1].flatMap((z) => [stick([-W * 1.0, 0, z * D], [0.07, H + 0.13, z * D], 0.022, WOOD_DARK), stick([W * 1.0, 0, z * D], [-0.07, H + 0.13, z * D], 0.022, WOOD_DARK)]),
      stick([0, H, -D - 0.07], [0, H, D + 0.07], 0.024, WOOD_DARK),
    ], shared);
    group.add(poles);
    // The cloth: each side is one long piece with a roll of what is left at its foot.
    const clothPaint = own({ roughness: 0.95 });
    const STRIPES = 7, sides = [-1, 1].map((s) => {
      const parts = [];
      for (let i = 0; i < STRIPES; i += 1) {
        const z0 = -D - 0.03 + (i / STRIPES) * (2 * D + 0.06), z = z0 + (D + 0.03) / STRIPES;
        parts.push(box(0.018, 1, (2 * D + 0.06) / STRIPES, 0, -0.5, z, i % 2 ? '#fff0d0' : '#ee6b2f', {}, [1, 1]));
      }
      const hinge = new THREE.Group(), long = Math.hypot(W, H);
      hinge.position.set(s * 0.012, H + 0.02, 0);
      hinge.rotation.z = s * Math.atan2(W, H);
      const sheet = mesh(parts, clothPaint);
      const roll = mesh([tube(1, 1, 2 * D + 0.06, 0, 0, 0, '#e25a22', { rx: Math.PI / 2 }, 16), tube(0.62, 0.62, 2 * D + 0.07, 0, 0, 0, '#fff0d0', { rx: Math.PI / 2 }, 14)], clothPaint);
      hinge.add(sheet, roll);
      group.add(hinge);
      return { sheet, roll, long, s };
    });
    // The front: two flaps, tied back so the way in is open; the back is closed.
    const flap = (s) => { const f = new THREE.Shape(); f.moveTo(0, H - 0.01); f.lineTo(s * (W - 0.02), 0); f.lineTo(s * W * 0.56, 0); f.quadraticCurveTo(s * W * 0.34, H * 0.42, 0, H - 0.01); return f; };
    const ends = new THREE.Group();
    ends.add(mesh([
      plate(flap(-1), 0.014, 0, 0.0, D - 0.005, '#f7b733'), plate(flap(1), 0.014, 0, 0.0, D - 0.005, '#f7b733'),
      plate(gable(W * 1.96, H), 0.014, 0, 0, -D + 0.01, '#d98f2a'),
      ...[-1, 1].map((s) => ball(0.035, s * W * 0.42, H * 0.37, D + 0.02, '#c23b2f')),
    ], clothPaint));
    ends.add(lit(0, 0, 0, 0, -D + 0.05, '#ffe2a0', gable(W * 1.6, H * 0.82)));
    group.add(ends);
    // Four pegs and their ropes.
    const pegs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
      const p = new THREE.Group();
      p.add(mesh([
        stick([sx * (W + 0.17), -0.04, sz * (D + 0.1)], [sx * (W + 0.21), 0.12, sz * (D + 0.12)], 0.024, WOOD),
        stick([sx * (W + 0.2), 0.09, sz * (D + 0.115)], [sx * W * 0.62, H * 0.4, sz * D], 0.008, '#fff6e6', 5),
      ], shared));
      group.add(p);
      return p;
    });
    const dolls = family(group, [['woman', 0.6, -0.12, 0, D - 0.06], ['boy', 0.62, 0.17, 0, D - 0.02]]);
    const one = {
      group, dolls, wide: 2,
      poles(k) { grow(poles, spring(k)); },
      cloth(k) {
        const c = clamp(k);
        sides.forEach(({ sheet, roll, long, s }) => {
          sheet.visible = c > 0.01; sheet.scale.y = Math.max(0.01, c * long); sheet.position.x = 0;
          const r = 0.095 * Math.sqrt(1 - c * 0.985);
          roll.visible = k > 0 && c < 0.995; roll.position.set(s * r * 0.8, -c * long, 0); roll.scale.set(r, r, 1); roll.rotation.z = -s * c * 14;
        });
      },
      ends(k) { ends.visible = k > 0.01; ends.scale.set(1, Math.max(0.01, smooth(k)), 1); },
      pegs(k) { pegs.forEach((p, i) => { const c = clamp(k * 2.2 - i * 0.4); p.visible = c > 0; p.position.y = 0.3 * (1 - smooth(c)) ** 2; }); },
      people(k, t) { dolls.forEach((d) => grow(d.group, d.size * spring(k))); waves(dolls, t, k); },
      whole(t = 0) { one.poles(1); one.cloth(1); one.ends(1); one.pegs(1); one.people(1, t); },
    };
    return one;
  }

  /** The tent packed up: the cloth rolled round its poles and tied with two ropes. It lies along x. */
  function bundle() {
    const group = new THREE.Group();
    const parts = [tube(0.022, 0.022, 0.98, 0, 0.06, 0, WOOD_DARK, { rz: Math.PI / 2 }, 8), tube(0.022, 0.022, 0.98, 0, -0.02, 0.06, WOOD_DARK, { rz: Math.PI / 2 }, 8)];
    for (let i = 0; i < 7; i += 1) parts.push(tube(0.17, 0.17, 0.1, -0.3 + i * 0.1, 0, 0, i % 2 ? '#fff0d0' : '#ee6b2f', { rz: Math.PI / 2 }, 22, [1, 1]));
    for (const s of [-1, 1]) {
      parts.push({ geometry: new THREE.TorusGeometry(0.175, 0.02, 6, 24), matrix: place(s * 0.2, 0, 0, { ry: Math.PI / 2 }), color: '#8a5a2c' });
      parts.push({ geometry: new THREE.TorusGeometry(0.11, 0.028, 6, 18), matrix: place(s * 0.35, 0, 0, { ry: Math.PI / 2 }), color: '#fff0d0' });
    }
    group.add(mesh(parts, shared));
    return group;
  }

  /* --------------------------------------------------------- stilt house -- */
  function stilt() {
    const group = new THREE.Group(), TALL = 0.86, W = 1.3, D = 0.86;
    const polePaint = own({ emissive: new THREE.Color('#ff9a3c'), emissiveIntensity: 0 });
    const poles = new THREE.Group();
    poles.add(mesh([-1, 0, 1].flatMap((x) => [-1, 1].map((z) => tube(0.045, 0.052, 1, x * (W / 2 - 0.08), 0.5, z * (D / 2 - 0.06), '#b06a36', {}, 12))), polePaint));
    group.add(poles);
    const up = new THREE.Group();
    group.add(up);
    // The floor with its porch in front, the woven walls, and a steep thatched roof.
    const HW = 0.98, HH = 0.5, HD = 0.5, HZ = -0.16, Z = HZ + HD / 2;
    const parts = [
      box(W + 0.06, 0.055, D + 0.06, 0, 0.027, 0, WOOD_PALE),
      ...Array.from({ length: 9 }, (_, i) => box(0.012, 0.058, D + 0.064, -W / 2 + 0.07 + i * (W / 9.2), 0.028, 0, WOOD)),
      box(HW, HH, HD, 0, 0.055 + HH / 2, HZ, '#e6bd7c'),
      ...[-0.4, -0.2, 0.2, 0.4].map((x) => box(0.02, HH, 0.02, x, 0.055 + HH / 2, Z + 0.005, '#bb8446')),
      plate(arch(0.26, 0.42), 0.03, 0, 0.055, Z, WOOD_DARK),
      ...windowParts(0.18, 0.18, -0.31, 0.36, Z, '#2f9c95', 0.024), ...windowParts(0.18, 0.18, 0.31, 0.36, Z, '#2f9c95', 0.024),
    ];
    // The rail of the porch, open where the ladder comes up.
    const rz = D / 2, rail = 0.2;
    for (const x of [-W / 2, -0.28, 0.12, W / 2]) parts.push(tube(0.018, 0.018, rail, x, 0.055 + rail / 2, rz, WOOD, {}, 8));
    for (const [a, b] of [[-W / 2, -0.62], [-0.28, W / 2]]) parts.push(stick([a, 0.055 + rail, rz], [b, 0.055 + rail, rz], 0.018, WOOD));
    for (const s of [-1, 1]) parts.push(stick([(s * W) / 2, 0.055 + rail, rz], [(s * W) / 2, 0.055 + rail, 0], 0.018, WOOD), tube(0.026, 0.026, 0.62, (s * W) / 2, 0.36, rz, WOOD_DARK, {}, 8));
    up.add(mesh(parts, shared));
    for (const s of [-1, 1]) up.add(lit(0.18, 0.18, s * 0.31, 0.36, Z + 0.006));
    const roof = [], RW = W + 0.3, RH = 0.5, RD = 0.62, ry = 0.055 + HH + 0.06;
    for (let i = 0; i < 5; i += 1) {
      // Rows of straw, each a little over the one below.
      const k0 = i / 5, z0 = RD * (1 - k0) + 0.02, y0 = ry + RH * k0 - 0.03;
      for (const s of [-1, 1]) roof.push(box(RW - i * 0.1, 0.05, RD / 5 + 0.11, 0, y0 + RH / 10, s * (z0 - RD / 10), ['#c78d3b', '#d49c48', '#dfab57', '#e8b966', '#f0c678'][i], { rx: s * Math.atan2(RH, RD) }));
    }
    roof.push(tube(0.05, 0.05, RW - 0.42, 0, ry + RH + 0.02, 0, '#b07a32', { rz: Math.PI / 2 }, 12));
    for (const s of [-1, 1]) roof.push(plate(gable(RD * 1.7, RH * 0.94), 0.02, s * (HW / 2 + 0.06), ry - 0.02, 0, '#d9a75c', { ry: Math.PI / 2 }));
    const thatch = mesh(roof, shared);
    thatch.position.z = -0.03;
    up.add(thatch);
    const ladder = new THREE.Group();
    const run = 0.34, rungs = [stick([-0.09, 0, run], [-0.09, 1.12, -0.03], 0.02, WOOD_DARK), stick([0.09, 0, run], [0.09, 1.12, -0.03], 0.02, WOOD_DARK)];
    for (let i = 1; i < 6; i += 1) rungs.push(stick([-0.09, (i * 1.12) / 6.5, run - (0.37 * i) / 6.5], [0.09, (i * 1.12) / 6.5, run - (0.37 * i) / 6.5], 0.016, WOOD_PALE));
    ladder.add(mesh(rungs, shared));
    ladder.position.set(-0.45, 0, D / 2);
    group.add(ladder);
    const dolls = family(up, [['man', 0.46, 0.28, 0.055, 0.28, 0, '#4a7fd0'], ['woman', 0.46, 0.0, 0.055, 0.28], ['boy', 0.46, 0.5, 0.055, 0.3]]);
    const one = {
      group, dolls, wide: 1.7, tall: TALL,
      /** How far the poles have grown: at 0.4 of their height the house is low, at 1 it is high up. */
      raise(k) { const h = TALL * k; poles.scale.y = Math.max(0.01, h); up.position.y = h; ladder.scale.y = Math.max(0.01, k); },
      glow(k) { polePaint.emissiveIntensity = 0.55 * k; },
      people(k, t) { dolls.forEach((d) => grow(d.group, d.size * spring(k))); waves(dolls, t, k); },
      whole(t = 0) { one.raise(1); one.glow(0); one.people(1, t); },
    };
    return one;
  }

  /* ---------------------------------------------------------- tree house -- */
  function tree() {
    const group = new THREE.Group(), DECK = 1.02;
    const trunk = [tube(0.17, 0.27, DECK + 0.1, 0, (DECK + 0.1) / 2, -0.12, '#8b5a34', {}, 16, [0.82, 1.05])];
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2 + 0.3; trunk.push(tube(0.05, 0.11, 0.3, Math.cos(a) * 0.25, 0.09, -0.12 + Math.sin(a) * 0.25, '#7e4f2c', { rz: Math.cos(a) * 0.75, rx: -Math.sin(a) * 0.75 }, 9)); }
    trunk.push(stick([0, 0.72, -0.1], [-0.72, 1.32, -0.3], 0.075, '#8b5a34', 10), stick([0, 0.72, -0.1], [0.74, 1.36, -0.3], 0.075, '#8b5a34', 10), stick([0, 1, -0.15], [0.05, 1.9, -0.45], 0.11, '#8b5a34', 10));
    trunk.push(stick([0, 0.6, 0.02], [-0.45, DECK, 0.22], 0.04, WOOD_DARK), stick([0, 0.6, 0.02], [0.45, DECK, 0.22], 0.04, WOOD_DARK));
    group.add(mesh(trunk, shared));
    const greens = ['#58a94f', '#6bbb58', '#4c9a49', '#7cc765'];
    group.add(mesh([
      [-0.86, 1.42, -0.42, 0.36], [0.95, 1.4, -0.3, 0.36], [-0.74, 1.84, -0.5, 0.42], [0.92, 1.86, -0.42, 0.44], [-0.32, 2.14, -0.52, 0.44], [0.44, 2.2, -0.42, 0.46], [0, 1.75, -0.72, 0.6],
      [-1.02, 1.68, -0.55, 0.27], [1.2, 1.64, -0.4, 0.3], [0.0, 2.33, -0.5, 0.32],
    ].map(([x, y, z, r], i) => ({ geometry: new THREE.SphereGeometry(r, 18, 13), matrix: place(x, y, z), color: greens[i % 4], shade: [0.72, 1.1], lumpy: 0 })), shared));
    // The deck and the little wooden house on its right half.
    const home = new THREE.Group();
    home.position.y = DECK;
    group.add(home);
    const HX = 0.27, HW = 0.74, HH = 0.55, Z = 0.2, D = 0.5;
    const parts = [box(1.5, 0.06, 0.8, 0, 0.03, 0.02, WOOD_PALE), ...Array.from({ length: 10 }, (_, i) => box(0.012, 0.063, 0.804, -0.68 + i * 0.15, 0.031, 0.02, WOOD))];
    for (let i = 0; i < 5; i += 1) parts.push(box(HW, HH / 5 - 0.012, D, HX, 0.06 + (i + 0.5) * (HH / 5), Z - D / 2, i % 2 ? '#d99a5b' : '#e6ac6c'));
    parts.push(box(HW - 0.03, HH, D - 0.03, HX, 0.06 + HH / 2, Z - D / 2, WOOD));
    parts.push(plate(gable(HW - 0.02, 0.32), D - 0.02, HX, 0.06 + HH, Z - D + 0.01, '#e6ac6c'));
    for (const s of [-1, 1]) parts.push(box(0.56, 0.05, D + 0.2, HX + s * 0.225, 0.06 + HH + 0.165, Z - D / 2, '#d8503a', { rz: -s * Math.atan2(0.32, HW / 2) }));
    parts.push(...windowParts(0.3, 0.27, HX - 0.13, 0.36, Z, '#fff0d0', 0.03), box(0.2, 0.42, 0.03, HX + 0.22, 0.27, Z + 0.005, '#2f9c95'), ball(0.017, HX + 0.16, 0.27, Z + 0.03, '#ffd166'));
    // A rail at the two ends.
    for (const x of [-0.73, 0.73]) parts.push(tube(0.018, 0.018, 0.26, x, 0.19, 0.4, WOOD, {}, 8), tube(0.018, 0.018, 0.26, x, 0.19, -0.3, WOOD, {}, 8), stick([x, 0.31, 0.4], [x, 0.31, -0.3], 0.018, WOOD));
    home.add(mesh(parts, shared));
    home.add(lit(0.3, 0.27, HX - 0.13, 0.36, Z + 0.006));
    const dolls = family(home, [['girl', 0.46, HX - 0.13, 0.17, Z + 0.07]]);
    const ladder = new THREE.Group(), rungs = [];
    for (const s of [-1, 1]) rungs.push(stick([s * 0.13, 0.03, 0], [s * 0.13, -DECK, 0.05], 0.014, '#f3e2bd', 6));
    for (let i = 1; i < 8; i += 1) rungs.push(stick([-0.16, (-i * DECK) / 8, 0.006 * i], [0.16, (-i * DECK) / 8, 0.006 * i], 0.02, WOOD_DARK));
    ladder.add(mesh(rungs, shared));
    ladder.position.set(-0.42, DECK, 0.44);
    group.add(ladder);
    const one = {
      group, dolls, wide: 2.2, deck: DECK + 0.06, ladderX: -0.42, ladderZ: 0.44,
      /** The house comes down among the branches. */
      build(k) { home.visible = k > 0; home.position.y = DECK + 0.6 * (1 - smooth(k)); home.scale.setScalar(Math.max(0.01, Math.min(1, k * 3))); },
      ladder(k) { ladder.visible = k > 0.01; ladder.scale.y = Math.max(0.01, spring(k)); },
      people(k, t) { dolls.forEach((d) => { d.group.visible = k > 0.05; d.group.position.y = d.home.y; d.group.scale.setScalar(d.size * Math.max(0.01, spring(k))); }); waves(dolls, t, k); },
      whole(t = 0) { one.build(1); one.ladder(1); one.people(1, t); },
    };
    return one;
  }

  const houses = { hut: hut(), pucca: pucca(), flats: flats(), boat: boat(), igloo: igloo(), tent: tent(), stilt: stilt(), tree: tree() };
  return { houses, bundle: bundle(), shared, light, materials };
}
